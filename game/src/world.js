// BREAKSHIFT — simulation. One job: the rules of the arena (no drawing here).
'use strict';
const VIEW_W = 960, VIEW_H = 640, HUD_H = 54;
// Arena inner faces (walls the bodies collide with). Rim is drawn by render.js.
const WALL = { l: 52, r: 908, t: 96, b: 588 };
const PLATE = { y0: 296, y1: 388, lw: 64, rw: 896 }; // rebound plates on left/right walls
const HIT_RANGE = 96;          // punch reach, player centre to enemy centre
const PUNCH = { windup: 0.09, strike: 0.07, recover: 0.15 };
const THROW_SPEED = 830, KO_SPEED = 330;
const BLAST_R = 115;           // Volatile explosion radius
const WAVES = [
  ['runner', 'runner', 'runner'],
  ['runner', 'gunner', 'runner', 'gunner'],
  ['runner', 'bulwark', 'gunner', 'runner'],
  ['runner', 'volatile', 'gunner', 'volatile', 'runner'],
  ['gunner', 'bulwark', 'runner', 'volatile', 'gunner', 'volatile'],
  [], // wave 6: THE FOREMAN
];
const KIND_SCORE = { runner: 100, gunner: 150, bulwark: 200, volatile: 150 };

function createWorld() {
  return {
    mode: 'title',           // title | play | pause | over | win
    time: 0, freezeT: 0,
    shake: { t: 0, dur: 0.001, x: 0, y: 0 },
    flags: { shake: 1, flash: 1 },   // Tahap 6 accessibility: shake scale, flash on/off
    score: 0, best: 0, chain: 0, mult: 1, maxChain: 0,
    wave: 1, queue: [], waveClean: true, banner: null, clearT: 0, coreHintT: 0, playerDown: false,
    player: {
      x: 300, y: 350, vx: 0, vy: 0, aim: 0, lives: 3,
      phase: 'ready', punchT: 0, punchCount: 0, didHit: false,
      dashT: 0, dashCd: 0, invulnT: 0, flashT: 0,
    },
    runners: [], fx: [], parts: [], bolts: [], boss: null,
    spawnT: 0, plateFlashL: 0, plateFlashR: 0, debugHold: null,
  };
}
function addFx(w, fx) { w.fx.push(fx); }
// ---- Comic callouts (visual polish pass, Rancangan Visual Terarah §6) ----
// Purely cosmetic fx entries: a callout never touches score, chain, timers,
// hitboxes or knockback. It is added only where a real event resolves, and
// the anti-clutter rules live here so no caller can stack text: boss status
// popups win their space, at most two callouts within ~150 px, at most
// three large ones in the arena, and a word never repeats on top of itself.
const CALLOUT_PRIO = { 'BOOM!': 5, 'KRAK!': 4, 'BAM!': 3, 'POW!': 2, 'CLANG!': 2 };
const CALLOUT_SIZE = { 'POW!': 26, 'CLANG!': 28, 'BAM!': 30, 'KRAK!': 32, 'BOOM!': 40 };
function isBossStatus(text) {
  return text === 'POD DOWN' || text === 'CORE EXPOSED!' || text === 'CORE SEALED'
    || text.indexOf('CORE HIT') === 0 || text === 'CORE LOCKED' || text.indexOf('CLEAN WAVE') === 0;
}
function addCallout(w, word, x, y) {
  const prio = CALLOUT_PRIO[word] || 1;
  x = Math.max(110, Math.min(850, x)); y = Math.max(118, Math.min(545, y)); // the whole burst stays inside the floor, clear of rim and HUD
  let near = 0, total = 0, weakest = null;
  for (const f of w.fx) {
    if (f.kind === 'popup' && prio <= 3 && isBossStatus(f.text) && Math.hypot(f.x - x, f.y - y) < 110) return;
    if (f.kind !== 'callout') continue;
    total++;
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < 72) {
      // one event point carries ONE label: a bigger word (a collision's
      // BAM over the punch's POW) replaces the smaller; anything else is
      // dropped — two bursts on one spot read as a smudge, not emphasis
      if (prio > f.prio) { w.fx.splice(w.fx.indexOf(f), 1); total--; }
      else return;
      continue;
    }
    if (d < 150) {
      near++;
      if (f.word === word) return; // never the same word twice on one spot
      if (!weakest || f.prio < weakest.prio) weakest = f;
    }
  }
  if (near >= 2) return;
  if (total >= 3) {
    if (prio < 4 || !weakest) return;
    w.fx.splice(w.fx.indexOf(weakest), 1); // a BOOM/KRAK may evict the weakest nearby word
  }
  addFx(w, { kind: 'callout', word, x, y, t: 0, life: word === 'BOOM!' ? 0.5 : 0.4,
    size: CALLOUT_SIZE[word] || 26, prio, tilt: (((x * 7 + y * 13) % 9) - 4) * Math.PI / 180 });
}
function burst(w, x, y, col) { // KO: body breaks into blocks
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (x % 7) * 0.1;
    w.parts.push({ x, y, vx: Math.cos(a) * (90 + (i * 37) % 80), vy: Math.sin(a) * (90 + (i * 53) % 80),
      rot: a, vr: (i % 2 ? 6 : -6), t: 0, life: 0.55, col, s: 7 + (i * 29) % 7 });
  }
  addFx(w, { kind: 'star', x, y, t: 0, life: 0.22, r: 40 });
  addFx(w, { kind: 'sparks', x, y, t: 0, life: 0.18, seed: (x * 7 + y) | 0, col: 'spark' });
}
function shake(w, mag, ang) {
  const s = w.flags.shake;
  if (s <= 0) return;
  w.shake = { t: 0, dur: 0.16, x: Math.cos(ang) * mag * s, y: Math.sin(ang) * mag * s };
}
function makeUnit(kind, x, y) {
  return { kind, x, y, vx: 0, vy: 0, state: 'aim', stateT: 0, spin: 0, spinV: 0,
    flashT: 0, hops: 0, lockX: 0, lockY: 0,
    face: Math.PI, aimA: 0, burstN: 0, burstT: 0, // gunner / bulwark
    primed: false, fuse: 0, ticked: 0 };          // volatile
}
function spawnUnit(w, kind) {
  const left = (w.spawnedCount = (w.spawnedCount || 0) + 1) % 2 === 0;
  const u = makeUnit(kind, left ? WALL.l + 34 : WALL.r - 34, 170 + ((w.time * 97) % 260));
  if (kind === 'gunner') u.state = 'track';
  if (kind === 'bulwark') u.state = 'advance';
  if (kind === 'volatile') u.state = 'wander';
  w.runners.push(u);
  return u;
}
function startWave(w, n) {
  w.wave = n; w.waveClean = true;
  w.clearT = 0; // a pending wave-clear timer belongs to the old wave only
  w.queue = WAVES[n - 1].slice();
  w.spawnT = 0.4;
  w.banner = { text: n === 6 ? 'THE FOREMAN' : 'WAVE ' + n + '/06', sub: n === 6 ? 'THROW ENEMIES INTO BOTH PODS' : '', t: 0, life: 1.6 };
  if (n === 6) {
    w.boss = { x: 480, y: 158, dir: 1, pods: { l: { hp: 1, broken: false }, r: { hp: 1, broken: false } },
      coreExposedT: 0, coreHits: 0, clampT: 2.6, clamp: null, spawnT: 3.5, down: false };
  }
}
function startGame(w) {
  // A new run starts from a clean slate: score, timers, flashes, shake and
  // dev holds from the old run never leak into it. Kept on purpose: best
  // score and the player's accessibility/sound preferences (w.flags).
  w.mode = 'play'; w.score = 0; w.chain = 0; w.mult = 1; w.maxChain = 0; w.time = 0;
  w.clearT = 0; w.coreHintT = 0; w.playerDown = false;
  w.flashT = 0; w.plateFlashL = 0; w.plateFlashR = 0; w.banner = null; w.debugHold = null;
  w.shake.t = 999; w.shake.mag = 0;
  const p = w.player;
  p.lives = 3; p.x = 300; p.y = 380; p.invulnT = 0; p.phase = 'ready'; p.dashT = 0; p.dashCd = 0;
  p.punchT = 0; p.punchCount = 0; p.flashT = 0; p.dashDx = 1; p.dashDy = 0;
  w.runners = []; w.fx = []; w.parts = []; w.bolts = []; w.boss = null; w.freezeT = 0;
  w.spawnedCount = 0;
  startWave(w, 1);
}
function scoreKO(w, u) {
  const banked = u.hops > 0;
  const pts = (KIND_SCORE[u.kind] || 100) * w.mult + (banked ? 50 : 0);
  w.score += pts;
  addFx(w, { kind: 'popup', x: u.x, y: u.y - 30, t: 0, life: 0.8, text: '+' + pts });
}
function koUnit(w, u) {
  // The unit list mutates while frames process (explosions remove other
  // units), so an index passed in by a caller can be stale or the unit
  // already gone. Always resolve the unit's own position, and treat an
  // absent unit as already handled — never splice blind, never score twice.
  const idx = w.runners.indexOf(u);
  if (idx < 0) return;
  if (u.kind === 'volatile' && u.primed) { explode(w, u); return; }
  scoreKO(w, u);
  burst(w, u.x, u.y, '#FF5364');
  w.freezeT = Math.max(w.freezeT, 0.05);
  shake(w, 4, Math.atan2(u.vy, u.vx));
  w.runners.splice(idx, 1);
  if (window.__bsAudio) window.__bsAudio.ko();
}
function explode(w, u) {
  // Volatile detonation, processed as a queue of generations — never
  // recursively. A blast can set a second Volatile off inside the same
  // event; the old recursive call let that inner blast shrink w.runners
  // under the outer blast's index loop, which then read past the end of
  // the shortened list (Gate D re-audit repro: Runner + two primed
  // Volatiles on one spot, TypeError reading 'x').
  //
  // The chain rule, deliberately: each generation is ONE chain step.
  // The detonating unit scores at the multiplier standing when its
  // generation starts; the chain then advances once (mult = 1 + chain,
  // cap 8) and every unit that blast destroys scores at that stepped
  // multiplier — the whole blast shares the step, so the event's total
  // never depends on the order units happen to sit in the list. A
  // primed Volatile caught with fuse > 0.15 is fuse-cut to 0.15 and
  // survives the event (it goes off on its own fuse, as a new event);
  // with fuse <= 0.15 it joins the queue as the next generation. The
  // seen set gives every unit at most one fate per event: queued,
  // fuse-cut, or destroyed — scored exactly once.
  const queue = [u];
  const seen = new Set(queue);
  while (queue.length) {
    const v = queue.shift();
    if (!w.runners.includes(v)) continue; // already removed by an earlier generation
    scoreKO(w, v);
    burst(w, v.x, v.y, '#FF5364');
    addFx(w, { kind: 'boom', x: v.x, y: v.y, t: 0, life: 0.34, r: BLAST_R });
    addCallout(w, 'BOOM!', v.x, v.y);
    addFx(w, { kind: 'ring', x: v.x, y: v.y, t: 0, life: 0.3, col: 'coral' });
    w.freezeT = Math.max(w.freezeT, 0.06);
    shake(w, 7, 0.7);
    if (window.__bsAudio) window.__bsAudio.boom();
    w.runners.splice(w.runners.indexOf(v), 1);
    const p = w.player;
    if (p.invulnT <= 0 && p.dashT <= 0 && Math.hypot(p.x - v.x, p.y - v.y) < BLAST_R) hitPlayer(w);
    w.chain++; w.mult = Math.min(1 + w.chain, 8); w.maxChain = Math.max(w.maxChain, w.chain);
    // The victim set is fixed at this instant, as references: the list
    // may shrink while victims are processed, a reference cannot go stale.
    const victims = w.runners.filter(o => Math.hypot(o.x - v.x, o.y - v.y) < BLAST_R);
    for (const o of victims) {
      if (seen.has(o) || !w.runners.includes(o)) continue;
      seen.add(o);
      if (o.kind === 'volatile' && o.primed && o.fuse > 0.15) { o.fuse = 0.15; continue; }
      if (o.kind === 'volatile' && o.primed) { queue.push(o); continue; }
      koUnit(w, o);
    }
  }
}
function hitPlayer(w) {
  if (w.mode !== 'play' || w.playerDown) return; // one terminal outcome per run
  const p = w.player;
  p.lives--; p.invulnT = 1.6; p.flashT = 0.25;
  w.chain = 0; w.mult = 1; w.waveClean = false;
  w.freezeT = Math.max(w.freezeT, 0.06);
  shake(w, 6, 2.4);
  if (window.__bsAudio) window.__bsAudio.hurt();
  // Death is only flagged here. stepWorld resolves it once, at the end of
  // the frame, with priority over a same-frame win or wave advance: if
  // the player falls in the frame the boss falls, the shift is lost.
  if (p.lives <= 0) w.playerDown = true;
}
function startPunch(w) {
  const p = w.player;
  if (p.phase !== 'ready' || w.mode !== 'play') return;
  p.phase = 'windup'; p.punchT = 0; p.didHit = false; p.punchCount++;
}
function throwUnit(w, u, ang, speed, spinV) {
  u.state = 'thrown'; u.stateT = 0; u.hops = 0;
  u.vx = Math.cos(ang) * speed; u.vy = Math.sin(ang) * speed;
  u.spinV = spinV == null ? 9 : spinV; u.flashT = 0.14;
}
function resolvePunchHit(w) { // called once, at the strike moment
  const p = w.player;
  // Boss core first: it is the point of the fight.
  const b = w.boss;
  if (b && !b.down && b.coreExposedT > 0) {
    const cx = b.x, cy = b.y + 16;
    const d = Math.hypot(cx - p.x, cy - p.y);
    let da = Math.atan2(cy - p.y, cx - p.x) - p.aim;
    while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    if (d < HIT_RANGE + 46 && Math.abs(da) < 0.7) {
      b.coreHits++;
      p.didHit = true;
      w.freezeT = Math.max(w.freezeT, 0.07);
      shake(w, 6, p.aim);
      addFx(w, { kind: 'star', x: cx, y: cy, t: 0, life: 0.2, r: 44 });
      addFx(w, { kind: 'popup', x: cx, y: cy - 44, t: 0, life: 0.9, text: 'CORE HIT ' + b.coreHits + '/3' });
      if (window.__bsAudio) window.__bsAudio.coreHit();
      if (b.coreHits >= 3) {
        b.down = true;
        burst(w, cx, cy, '#F4C64E'); burst(w, b.x - 70, b.y, '#FF5364'); burst(w, b.x + 70, b.y, '#FF5364');
        w.score += 1000;
        addFx(w, { kind: 'popup', x: cx, y: cy - 70, t: 0, life: 1.2, text: '+1000' });
        if (window.__bsAudio) window.__bsAudio.boom();
      } else {
        b.coreExposedT = 0; // pods repair; one clamp is wrecked for good
        b.pods.l.broken = false; b.pods.l.hp = 1; b.pods.r.broken = false; b.pods.r.hp = 1;
      }
      return;
    }
  }
  let bestR = null, bestD = 1e9;
  for (const r of w.runners) {
    if (r.state === 'thrown') continue;
    const dx = r.x - p.x, dy = r.y - p.y, d = Math.hypot(dx, dy);
    if (d > HIT_RANGE) continue;
    let da = Math.atan2(dy, dx) - p.aim;
    while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > 0.65) continue;
    if (d < bestD) { bestD = d; bestR = r; }
  }
  if (!bestR) {
    // Punching the FOREMAN's closed core answers CORE LOCKED (throttled):
    // the player learns the phase from the game, not from a manual.
    const bb = w.boss;
    if (bb && !bb.down && bb.coreExposedT <= 0 && w.coreHintT <= 0) {
      const cx = bb.x, cy = bb.y + 16;
      const d = Math.hypot(cx - p.x, cy - p.y);
      let da = Math.atan2(cy - p.y, cx - p.x) - p.aim;
      while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      if (d < HIT_RANGE + 46 && Math.abs(da) < 0.7) {
        w.coreHintT = 1.2; p.didHit = true;
        addFx(w, { kind: 'popup', x: cx, y: cy - 44, t: 0, life: 0.8, text: 'CORE LOCKED' });
        addFx(w, { kind: 'sparks', x: cx, y: cy, t: 0, life: 0.14, seed: (cx + cy) | 0, col: 'steel' });
        if (window.__bsAudio) window.__bsAudio.clang();
        return;
      }
    }
    if (window.__bsAudio) window.__bsAudio.whiff(); return;
  }
  const r = bestR;
  // Bulwark's shield eats punches from the front: clang, no throw.
  if (r.kind === 'bulwark') {
    let rel = Math.atan2(p.y - r.y, p.x - r.x) - r.face;
    while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) < 1.05) {
      p.didHit = true;
      w.freezeT = Math.max(w.freezeT, 0.02);
      shake(w, 2, p.aim);
      r.vx = Math.cos(p.aim) * 70; r.vy = Math.sin(p.aim) * 70; // shoved, not thrown
      addFx(w, { kind: 'sparks', x: r.x - Math.cos(r.face) * -20, y: r.y, t: 0, life: 0.14, seed: (r.x + r.y) | 0, col: 'steel' });
      // a steel ring on the shield face: a block must look different from a hit
      addFx(w, { kind: 'ring', x: r.x + Math.cos(r.face) * 26, y: r.y, t: 0, life: 0.3, col: 'steel' });
      addFx(w, { kind: 'popup', x: r.x, y: r.y - 36, t: 0, life: 0.6, text: 'BLOCKED' });
      addCallout(w, 'CLANG!', r.x + Math.cos(r.face) * 30, r.y);
      if (window.__bsAudio) window.__bsAudio.clang();
      return;
    }
  }
  const speed = r.kind === 'bulwark' ? THROW_SPEED * 0.6 : THROW_SPEED;
  throwUnit(w, r, p.aim, speed);
  if (r.kind === 'volatile' && !r.primed) { r.primed = true; r.fuse = 1.15; r.ticked = 0; }
  p.didHit = true;
  w.freezeT = Math.max(w.freezeT, 0.045);
  shake(w, 3.5, p.aim);
  // Impact star on the visible contact surface, dead fast (Gate B note).
  const cd = (88 + bestD) / 2;
  addFx(w, { kind: 'star', x: p.x + Math.cos(p.aim) * cd, y: p.y + Math.sin(p.aim) * cd, t: 0, life: 0.10, r: 27, shrink: 1 });
  addFx(w, { kind: 'sparks', x: r.x, y: r.y, t: 0, life: 0.12, seed: (r.x * 3 + r.y) | 0, col: 'spark' });
  addCallout(w, 'POW!', p.x + Math.cos(p.aim) * cd, p.y + Math.sin(p.aim) * cd);
  if (window.__bsAudio) window.__bsAudio.thud();
}
function stepPlayer(w, dt, input) {
  const p = w.player;
  if (p.phase !== 'ready') {
    if (!(w.debugHold === p.phase)) p.punchT += dt;
    if (p.phase === 'windup' && p.punchT >= PUNCH.windup) {
      p.phase = 'strike'; p.punchT = 0; resolvePunchHit(w);
    } else if (p.phase === 'strike' && p.punchT >= PUNCH.strike) {
      p.phase = 'recover'; p.punchT = 0;
    } else if (p.phase === 'recover' && p.punchT >= PUNCH.recover) {
      p.phase = 'ready'; p.punchT = 0;
    }
  }
  p.aim = Math.atan2(input.my - p.y, input.mx - p.x);
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
  let speed = 252;
  if (p.phase === 'windup' || p.phase === 'strike') speed *= 0.25;
  else if (p.phase === 'recover') speed *= 0.7;
  p.dashCd = Math.max(0, p.dashCd - dt);
  if (input.dash && p.dashCd <= 0 && p.dashT <= 0) {
    p.dashT = 0.14; p.dashCd = 1.1;
    // One vector, chosen whole: the movement direction when moving (it is
    // already normalised above), the aim direction when standing still.
    // Never a per-axis mix — that produced diagonal dashes 41% too fast.
    let dvx = mx, dvy = my;
    if (dvx === 0 && dvy === 0) { dvx = Math.cos(p.aim); dvy = Math.sin(p.aim); }
    const dl = Math.hypot(dvx, dvy) || 1;
    p.dashDx = dvx / dl; p.dashDy = dvy / dl;
    if (window.__bsAudio) window.__bsAudio.dash();
  }
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += p.dashDx * 640 * dt; p.y += p.dashDy * 640 * dt;
    addFx(w, { kind: 'ghost', x: p.x, y: p.y, t: 0, life: 0.18, aim: p.aim });
  } else {
    p.x += mx * speed * dt; p.y += my * speed * dt;
  }
  p.x = Math.max(WALL.l + 20, Math.min(WALL.r - 20, p.x));
  p.y = Math.max(WALL.t + 22, Math.min(WALL.b - 18, p.y));
  // the boss body is solid
  const b = w.boss;
  if (b && !b.down && p.y < b.y + 52 && p.y > b.y - 30 && Math.abs(p.x - b.x) < 108) {
    p.y = b.y + 52;
  }
  p.invulnT = Math.max(0, p.invulnT - dt);
  p.flashT = Math.max(0, p.flashT - dt);
}
function stepThrown(w, r, dt) {
  r.x += r.vx * dt; r.y += r.vy * dt; r.spin += r.spinV * dt;
  const sp = Math.hypot(r.vx, r.vy);
  let onPlate = false;
  if (r.x < PLATE.lw && r.y > PLATE.y0 && r.y < PLATE.y1 && r.vx < 0) {
    r.x = PLATE.lw + 15; r.vx = Math.abs(r.vx) * 0.92; r.hops++; onPlate = true;
    w.plateFlashL = 0.25;
    addFx(w, { kind: 'ring', x: PLATE.lw - 8, y: r.y, t: 0, life: 0.3, col: 'cyan' });
    addFx(w, { kind: 'sparks', x: PLATE.lw, y: r.y, t: 0, life: 0.16, seed: (r.y * 5) | 0, col: 'cyan' });
    addCallout(w, 'CLANG!', PLATE.lw + 16, r.y);
    if (window.__bsAudio) window.__bsAudio.plate();
  } else if (r.x > PLATE.rw && r.y > PLATE.y0 && r.y < PLATE.y1 && r.vx > 0) {
    r.x = PLATE.rw - 15; r.vx = -Math.abs(r.vx) * 0.92; r.hops++; onPlate = true;
    w.plateFlashR = 0.25;
    addFx(w, { kind: 'ring', x: PLATE.rw + 8, y: r.y, t: 0, life: 0.3, col: 'cyan' });
    addFx(w, { kind: 'sparks', x: PLATE.rw, y: r.y, t: 0, life: 0.16, seed: (r.y * 5) | 0, col: 'cyan' });
    addCallout(w, 'CLANG!', PLATE.rw - 16, r.y);
    if (window.__bsAudio) window.__bsAudio.plate();
  }
  // boss pods: a thrown unit is the key that opens the press
  const b = w.boss;
  if (b && !b.down) {
    for (const side of ['l', 'r']) {
      const pod = b.pods[side], px = b.x + (side === 'l' ? -95 : 95), py = b.y + 6;
      if (!pod.broken && Math.hypot(r.x - px, r.y - py) < 34) {
        pod.hp--;
        r.vx *= -0.35; r.vy = Math.abs(r.vy) * 0.3 + 60;
        addFx(w, { kind: 'star', x: px, y: py, t: 0, life: 0.16, r: 30, shrink: 1 });
        if (window.__bsAudio) window.__bsAudio.clang();
        if (pod.hp <= 0) {
          pod.broken = true;
          addCallout(w, 'KRAK!', px, py);
          burst(w, px, py, '#52616B');
          if (b.pods.l.broken && b.pods.r.broken) {
            b.coreExposedT = 6;
            // One boss status at a time: CORE EXPOSED replaces a POD DOWN
            // popup that is still on screen, never stacks on top of it.
            w.fx = w.fx.filter(f => !(f.kind === 'popup' && f.text === 'POD DOWN'));
            addFx(w, { kind: 'popup', x: b.x, y: b.y - 46, t: 0, life: 1.1, text: 'CORE EXPOSED!' });
            if (window.__bsAudio) window.__bsAudio.coreOpen();
          } else {
            addFx(w, { kind: 'popup', x: px, y: py - 42, t: 0, life: 0.9, text: 'POD DOWN' });
          }
        }
        return null;
      }
    }
    if (Math.abs(r.x - b.x) < 100 && Math.abs(r.y - (b.y + 10)) < 44) { // boss body: bounce off
      r.vy = Math.abs(r.vy) * 0.4 + 80; r.vx *= 0.5; r.y = b.y + 54;
    }
  }
  if (!onPlate && (r.x < WALL.l + 15 || r.x > WALL.r - 15 || r.y < WALL.t + 15 || r.y > WALL.b - 15)) {
    if (sp > KO_SPEED) return 'ko';
    r.x = Math.max(WALL.l + 15, Math.min(WALL.r - 15, r.x));
    r.y = Math.max(WALL.t + 15, Math.min(WALL.b - 15, r.y));
    if (r.x <= WALL.l + 15 || r.x >= WALL.r - 15) r.vx *= -0.42;
    if (r.y <= WALL.t + 15 || r.y >= WALL.b - 15) r.vy *= -0.42;
    r.state = 'dazed'; r.stateT = 0; r.spin = 0;
    addFx(w, { kind: 'sparks', x: r.x, y: r.y, t: 0, life: 0.14, seed: (r.x + r.y) | 0, col: 'spark' });
  }
  r.vx *= Math.exp(-0.8 * dt); r.vy *= Math.exp(-0.8 * dt);
  if (Math.hypot(r.vx, r.vy) < 60 && r.state === 'thrown') {
    r.state = 'dazed'; r.stateT = 0; r.spin = 0; r.vx = r.vy = 0;
  }
  return null;
}
function stepUnit(w, r, dt) {
  const p = w.player;
  r.stateT += dt; r.flashT = Math.max(0, r.flashT - dt);
  // a primed Volatile counts down in every state; the fuse is the threat
  if (r.kind === 'volatile' && r.primed && r.state !== 'gone') {
    r.fuse -= dt;
    const stage = r.fuse < 0.35 ? 3 : r.fuse < 0.7 ? 2 : 1;
    if (stage > r.ticked) { r.ticked = stage; if (window.__bsAudio) window.__bsAudio.tick(); }
    if (r.fuse <= 0) { if (w.runners.includes(r)) explode(w, r); return 'gone'; }
  }
  if (r.state === 'thrown') return stepThrown(w, r, dt);
  if (r.state === 'dazed') {
    r.x += r.vx * dt; r.y += r.vy * dt;
    r.vx *= Math.exp(-6 * dt); r.vy *= Math.exp(-6 * dt);
    if (r.stateT >= 0.9) {
      r.stateT = 0; r.vx = r.vy = 0;
      r.state = r.kind === 'runner' ? 'aim' : r.kind === 'gunner' ? 'track' : r.kind === 'bulwark' ? 'advance' : 'wander';
    }
    return null;
  }
  if (r.kind === 'runner') {
    if (r.state === 'aim') {
      r.lockX = p.x; r.lockY = p.y;
      if (r.stateT >= 0.75) { r.state = 'charge'; r.stateT = 0;
        const a = Math.atan2(r.lockY - r.y, r.lockX - r.x);
        r.vx = Math.cos(a) * 435; r.vy = Math.sin(a) * 435; }
    } else if (r.state === 'charge') {
      r.x += r.vx * dt; r.y += r.vy * dt;
      if (r.x < WALL.l + 16 || r.x > WALL.r - 16 || r.y < WALL.t + 16 || r.y > WALL.b - 16
          || r.stateT > 1.4) { r.state = 'tired'; r.stateT = 0; r.vx = r.vy = 0; }
      r.x = Math.max(WALL.l + 14, Math.min(WALL.r - 14, r.x));
      r.y = Math.max(WALL.t + 14, Math.min(WALL.b - 14, r.y));
      if (p.invulnT <= 0 && p.dashT <= 0 && Math.hypot(p.x - r.x, p.y - r.y) < 34) {
        hitPlayer(w); r.state = 'dazed'; r.stateT = 0;
      }
    } else if (r.state === 'tired') {
      if (r.stateT >= 1.3) { r.state = 'aim'; r.stateT = 0; }
    }
  } else if (r.kind === 'gunner') {
    r.aimA = Math.atan2(p.y - r.y, p.x - r.x);
    if (r.state === 'track') {
      const d = Math.hypot(p.x - r.x, p.y - r.y);
      const want = d > 360 ? 1 : d < 240 ? -1 : 0; // keep a firing band
      if (want) { r.x += Math.cos(r.aimA) * 62 * want * dt; r.y += Math.sin(r.aimA) * 62 * want * dt; }
      r.x = Math.max(WALL.l + 18, Math.min(WALL.r - 18, r.x));
      r.y = Math.max(WALL.t + 18, Math.min(WALL.b - 18, r.y));
      if (r.stateT >= 1.15) { r.state = 'windup'; r.stateT = 0; }
    } else if (r.state === 'windup') {
      if (r.stateT >= 0.35) { r.state = 'fire'; r.stateT = 0; r.burstN = 3; r.burstT = 0; }
    } else if (r.state === 'fire') {
      r.burstT -= dt;
      if (r.burstN > 0 && r.burstT <= 0) {
        r.burstN--; r.burstT = 0.12;
        w.bolts.push({ x: r.x + Math.cos(r.aimA) * 26, y: r.y + Math.sin(r.aimA) * 26,
          vx: Math.cos(r.aimA) * 545, vy: Math.sin(r.aimA) * 545, t: 0 });
        if (window.__bsAudio) window.__bsAudio.shot();
      }
      if (r.burstN <= 0) { r.state = 'cool'; r.stateT = 0; }
    } else if (r.state === 'cool') {
      if (r.stateT >= 1.5) { r.state = 'track'; r.stateT = 0; }
    }
  } else if (r.kind === 'bulwark') {
    // advance: slow walk, shield face turns toward the player
    const want = Math.atan2(p.y - r.y, p.x - r.x);
    let da = want - r.face;
    while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    r.face += Math.max(-1.6 * dt, Math.min(1.6 * dt, da));
    r.x += Math.cos(r.face) * 82 * dt; r.y += Math.sin(r.face) * 82 * dt;
    r.x = Math.max(WALL.l + 24, Math.min(WALL.r - 24, r.x));
    r.y = Math.max(WALL.t + 24, Math.min(WALL.b - 24, r.y));
    if (p.invulnT <= 0 && p.dashT <= 0 && Math.hypot(p.x - r.x, p.y - r.y) < 40) {
      hitPlayer(w); r.state = 'dazed'; r.stateT = 0; // shove contact costs a life
    }
  } else if (r.kind === 'volatile') {
    // wander: slow drift toward the player, swaying
    const a = Math.atan2(p.y - r.y, p.x - r.x) + Math.sin(w.time * 1.7 + r.x * 0.05) * 0.5;
    r.x += Math.cos(a) * 42 * dt; r.y += Math.sin(a) * 42 * dt;
    r.x = Math.max(WALL.l + 18, Math.min(WALL.r - 18, r.x));
    r.y = Math.max(WALL.t + 18, Math.min(WALL.b - 18, r.y));
  }
  return null;
}
function stepBoss(w, dt) {
  const b = w.boss, p = w.player;
  if (!b || b.down) return;
  const speed = b.coreHits >= 1 ? 88 : 55;   // phase 2: faster, one clamp wrecked
  b.x += b.dir * speed * dt;
  if (b.x < 300) { b.x = 300; b.dir = 1; }
  if (b.x > 660) { b.x = 660; b.dir = -1; }
  if (b.coreExposedT > 0) {
    b.coreExposedT -= dt;
    if (b.coreExposedT <= 0) {
      // The window was missed: the pods come back online so the cycle can
      // be run again. Without this the boss locks forever — both pods stay
      // broken and no thrown unit can ever reopen the core.
      b.pods.l.broken = false; b.pods.l.hp = 1; b.pods.r.broken = false; b.pods.r.hp = 1;
      addFx(w, { kind: 'popup', x: b.x, y: b.y - 46, t: 0, life: 1.1, text: 'CORE SEALED' });
      if (window.__bsAudio) window.__bsAudio.clang();
    }
  }
  // clamp slams: telegraphed zone under a clamp, then a slam
  b.clampT -= dt;
  if (!b.clamp && b.clampT <= 0) {
    b.clamp = { x: p.x, t: 0, phase: 'tele' };
  }
  if (b.clamp) {
    b.clamp.t += dt;
    if (b.clamp.phase === 'tele' && b.clamp.t >= 0.65) {
      b.clamp.phase = 'slam'; b.clamp.t = 0;
      if (window.__bsAudio) window.__bsAudio.clampSlam();
      shake(w, 4, Math.PI / 2);
      if (Math.abs(p.x - b.clamp.x) < 46 && p.y > b.y && p.y < b.y + 215 && p.invulnT <= 0 && p.dashT <= 0) hitPlayer(w);
    } else if (b.clamp.phase === 'slam' && b.clamp.t >= 0.3) {
      b.clamp = null; b.clampT = b.coreHits >= 1 ? 2.3 : 3.1;
    }
  }
  // the press keeps feeding runners into the fight
  b.spawnT -= dt;
  if (b.spawnT <= 0 && w.runners.length < 2) { spawnUnit(w, 'runner'); b.spawnT = 4.5; }
}
function ageFx(w, dt) {
  for (let i = w.fx.length - 1; i >= 0; i--) { w.fx[i].t += dt; if (w.fx[i].t >= w.fx[i].life) w.fx.splice(i, 1); }
  for (let i = w.parts.length - 1; i >= 0; i--) {
    const q = w.parts[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt;
    q.vx *= Math.exp(-3 * dt); q.vy *= Math.exp(-3 * dt); q.rot += q.vr * dt;
    if (q.t >= q.life) w.parts.splice(i, 1);
  }
}
function stepWorld(w, dt, input) {
  // Hitstop policy (Tahap 6): freezeT merges by MAX with a hard cap, so a
  // short effect never cuts a longer one; while frozen the simulation and
  // fx timers hold still, rendering and the HUD keep running, and input is
  // still accepted (a punch pressed now starts its windup on the first
  // unfrozen frame). Session time is game time: it stops during hitstop.
  if (w.freezeT > 0) { w.freezeT -= dt; return; }
  // End screens: no new combat messages are made, and the ones still in
  // flight age out behind the results layer instead of freezing there.
  if (w.mode === 'win' || w.mode === 'over') { ageFx(w, dt); return; }
  if (w.mode !== 'play') return;
  w.time += dt;
  w.coreHintT = Math.max(0, w.coreHintT - dt);
  w.plateFlashL = Math.max(0, (w.plateFlashL || 0) - dt);
  w.plateFlashR = Math.max(0, (w.plateFlashR || 0) - dt);
  w.shake.t += dt;
  if (w.banner) { w.banner.t += dt; if (w.banner.t >= w.banner.life) w.banner = null; }
  stepPlayer(w, dt, input);
  stepBoss(w, dt);
  // wave spawner: drip the queue in, at most 3 on the field
  w.spawnT -= dt;
  if (w.queue.length && w.runners.length < 3 && w.spawnT <= 0) {
    spawnUnit(w, w.queue.shift()); w.spawnT = 1.1;
  }
  // Iterate a snapshot: a unit's step can explode a Volatile, which
  // removes other units mid-loop. Anything already gone is skipped, and
  // removals resolve their own index (see koUnit), so no step ever reads
  // a unit that is no longer there.
  for (const r of [...w.runners]) {
    if (!w.runners.includes(r)) continue;
    const res = stepUnit(w, r, dt);
    if (res === 'ko') { koUnit(w, r); continue; }
    if (res === 'gone') continue; // a primed Volatile removed itself by exploding
    if (r.state === 'thrown' && w.runners.includes(r)) {
      for (const o of w.runners) {
        if (o === r || o.state === 'thrown') continue;
        if (Math.hypot(o.x - r.x, o.y - r.y) < 36) {
          const keep = o.kind === 'bulwark' ? 0.9 : 0.8;
          const oSpeed = Math.hypot(r.vx, r.vy) * keep * (o.kind === 'bulwark' ? 0.75 : 1);
          const ang = Math.atan2(r.vy, r.vx);
          throwUnit(w, o, ang, oSpeed, -8);
          if (o.kind === 'volatile' && !o.primed) { o.primed = true; o.fuse = 1.15; o.ticked = 0; }
          o.hops = r.hops;
          r.vx *= 0.45; r.vy *= 0.45;
          w.chain++; w.mult = Math.min(1 + w.chain, 8); w.maxChain = Math.max(w.maxChain, w.chain);
          w.freezeT = Math.max(w.freezeT, 0.03);
          addFx(w, { kind: 'star', x: (r.x + o.x) / 2, y: (r.y + o.y) / 2, t: 0, life: 0.10, r: 25, shrink: 1 });
          addCallout(w, 'BAM!', (r.x + o.x) / 2, (r.y + o.y) / 2);
          if (window.__bsAudio) window.__bsAudio.thud();
          break;
        }
      }
    }
  }
  // bolts
  for (let i = w.bolts.length - 1; i >= 0; i--) {
    const bo = w.bolts[i];
    bo.x += bo.vx * dt; bo.y += bo.vy * dt; bo.t += dt;
    let dead = bo.t > 2.2 || bo.x < WALL.l || bo.x > WALL.r || bo.y < WALL.t || bo.y > WALL.b;
    if (!dead && w.player.invulnT <= 0 && w.player.dashT <= 0
        && Math.hypot(w.player.x - bo.x, w.player.y - bo.y) < 21) {
      hitPlayer(w); dead = true;
    }
    if (dead) w.bolts.splice(i, 1);
  }
  // Terminal resolution, once per frame, ahead of any wave advance or
  // win: a player who fell this frame loses the shift, even if the boss
  // fell in the same frame. Nothing spawns or pays out after this.
  if (w.playerDown) {
    w.mode = 'over'; w.best = Math.max(w.best, w.score); w.fx = [];
  } else if (w.clearT > 0) {
    w.clearT -= dt;
    if (w.clearT <= 0) {
      if (w.waveClean) {
        w.score += 250;
        addFx(w, { kind: 'popup', x: 480, y: 300, t: 0, life: 1.1, text: 'CLEAN WAVE +250' });
      }
      if (window.__bsAudio) window.__bsAudio.waveClear();
      if (w.wave < 6) startWave(w, w.wave + 1); // wave 6 ends in the win check below, never an advance
    }
  } else if (!w.queue.length && w.runners.length === 0) {
    if (w.wave < 6) w.clearT = 0.6;
    else if (w.boss && w.boss.down) {
      w.fx = []; // the results layer starts clean
      w.mode = 'win'; w.best = Math.max(w.best, w.score);
      if (window.__bsAudio) window.__bsAudio.win();
    }
  }
  ageFx(w, dt);
}

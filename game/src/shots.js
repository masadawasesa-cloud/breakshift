// BREAKSHIFT — dev hooks for tests and screenshots (window.__bs).
// Staging helpers only; the game itself never calls these.
'use strict';
window.__bs = {
  get world() { return window.__BS_WORLD; },
  get frame() { return window.__BS_FRAME || 0; },
  state() {
    const w = window.__BS_WORLD, p = w.player;
    return {
      mode: w.mode, score: w.score, chain: w.chain, mult: w.mult, time: w.time,
      wave: w.wave, queued: w.queue.length, flags: { ...w.flags },
      player: { x: p.x, y: p.y, phase: p.phase, punchT: p.punchT, punchCount: p.punchCount,
                lives: p.lives, invulnT: p.invulnT, dashCd: p.dashCd, aim: p.aim },
      runners: w.runners.map(r => ({ kind: r.kind, x: r.x, y: r.y, state: r.state, vx: r.vx, vy: r.vy,
                hops: r.hops, face: r.face, primed: r.primed, fuse: r.fuse })),
      bolts: w.bolts.length,
      boltList: w.bolts.map(b => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy })),
      boss: w.boss ? { x: w.boss.x, y: w.boss.y, down: w.boss.down, coreHits: w.boss.coreHits,
                coreExposedT: w.boss.coreExposedT,
                pods: { l: { ...w.boss.pods.l }, r: { ...w.boss.pods.r } },
                clamp: w.boss.clamp ? w.boss.clamp.phase : null,
                clampX: w.boss.clamp ? w.boss.clamp.x : null } : null,
      plateFlashL: w.plateFlashL || 0, plateFlashR: w.plateFlashR || 0,
      fx: w.fx.length,
      fxList: w.fx.map(f => ({ kind: f.kind, text: f.text || null, word: f.word || null, col: f.col || null, x: f.x, y: f.y })),
    };
  },
  stage: {
    start() { startGame(window.__BS_WORLD); },
    // Deterministic staging for tests: fresh game, no wave spawns,
    // player idle and vulnerable at a known spot.
    reset(x, y) {
      const w = window.__BS_WORLD;
      startGame(w);
      w.runners = []; w.fx = []; w.parts = []; w.bolts = []; w.boss = null;
      w.queue = []; w.freezeT = 0; w.spawnT = 9999; w.banner = null;
      w.score = 0; w.chain = 0; w.mult = 1;
      const p = w.player;
      p.x = x; p.y = y; p.phase = 'ready'; p.punchT = 0; p.invulnT = 0; p.dashT = 0; p.dashCd = 0;
    },
    recordPhases() {
      const w = window.__BS_WORLD, out = [];
      let last = '';
      const iv = setInterval(() => {
        const ph = w.player.phase;
        if (ph !== last) { out.push(ph); last = ph; }
        if (out.length > 8 || w.mode !== 'play') clearInterval(iv);
      }, 4);
      window.__BS_PHASES = out;
    },
    phases() { return window.__BS_PHASES || []; },
    holdPhase(ph) { window.__BS_WORLD.debugHold = ph; },
    release() { window.__BS_WORLD.debugHold = null; },
    placeRunner(x, y, state, vx = 0, vy = 0) {
      return this.placeUnit('runner', x, y, state, vx, vy);
    },
    placeUnit(kind, x, y, state, vx = 0, vy = 0) {
      const w = window.__BS_WORLD;
      const u = makeUnit(kind, x, y);
      u.state = state; u.vx = vx; u.vy = vy;
      u.lockX = w.player.x; u.lockY = w.player.y;
      w.runners.push(u);
      return w.runners.length - 1;
    },
    clearRunners() { window.__BS_WORLD.runners = []; },
    setPlayer(x, y) { const p = window.__BS_WORLD.player; p.x = x; p.y = y; },
    setLives(n) { window.__BS_WORLD.player.lives = n; },
    setWave(n) {
      const w = window.__BS_WORLD;
      w.runners = []; w.bolts = []; w.boss = null;
      startWave(w, n);
      w.queue = []; w.spawnT = 9999; w.banner = null;
    },
    punch() { startPunch(window.__BS_WORLD); },
    killAll() {
      const w = window.__BS_WORLD;
      for (let i = w.runners.length - 1; i >= 0; i--) koUnit(w, w.runners[i], i);
    },
  },
};

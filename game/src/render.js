// BREAKSHIFT — rendering. One job: draw the world (no rules here).
// Palette, outline and pose rules: ART_DIRECTION.md.
'use strict';
const P = {
  bg: '#101923', floor: '#263442', seam: '#1D2936', steel: '#52616B',
  steelD: '#3A4750', ivory: '#E9E0C8', ivoryD: '#C9BB98', yellow: '#F4C64E',
  fist: '#F16B3A', fistD: '#C24E24', coral: '#FF5364', coralD: '#C93347',
  cyan: '#65D9E6', ink: '#0B0E13', spark: '#FFF3C4',
};
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function poly(c, pts) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}
function fs(c, fill, lw) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.strokeStyle = P.ink; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
function shadowC(c, x, y, w) {
  c.save(); c.fillStyle = 'rgba(5,8,12,0.35)';
  c.beginPath(); c.ellipse(x + 5, y + 5, w / 2, w / 5, 0, 0, Math.PI * 2); c.fill(); c.restore();
}
function bakeHalftone() {
  const cv = document.createElement('canvas'); cv.width = 960; cv.height = 640;
  const c = cv.getContext('2d'); c.fillStyle = 'rgba(0,0,0,0.20)';
  const zones = [[26, 70, 280, 130], [680, 484, 254, 130], [26, 500, 200, 114]];
  for (const [zx, zy, zw, zh] of zones)
    for (let y = zy + 9; y < zy + zh; y += 13)
      for (let x = zx + 9; x < zx + zw; x += 13) {
        c.beginPath(); c.arc(x, y, 2.4, 0, Math.PI * 2); c.fill();
      }
  return cv;
}
let HT = null, FLAGS = { shake: 1, flash: 1 };
// Floor-interior clip: telegraph and blast rings belong to the play field —
// they must never bleed into the HUD strip or over the rim (review fix:
// a primed Volatile near the top wall painted its dashed ring into the HUD).
function clipFloor(c) { c.beginPath(); c.rect(32, 76, 896, 532); c.clip(); }
const WAVE_TINT = ['#263442', '#27384A', '#2A3644', '#2C3440', '#2E3242', '#222A37'];
function drawArena(c, w) {
  c.fillStyle = P.bg; c.fillRect(0, 0, 960, 640);
  const m = 26, top = 70, bot = 614, ch = 30;
  poly(c, [[m + ch, top], [960 - m - ch, top], [960 - m, top + ch], [960 - m, bot - ch],
           [960 - m - ch, bot], [m + ch, bot], [m, bot - ch], [m, top + ch]]);
  c.fillStyle = WAVE_TINT[w.wave - 1] || P.floor; c.fill();
  c.strokeStyle = P.steel; c.lineWidth = 10; c.lineJoin = 'round'; c.stroke();
  c.strokeStyle = P.ink; c.lineWidth = 3; c.stroke();
  c.save(); c.clip();
  c.strokeStyle = P.seam; c.lineWidth = 2;
  for (let x = m + 118; x < 960 - m; x += 118) { c.beginPath(); c.moveTo(x, top); c.lineTo(x, bot); c.stroke(); }
  for (let y = top + 100; y < bot; y += 100) { c.beginPath(); c.moveTo(m, y); c.lineTo(960 - m, y); c.stroke(); }
  c.strokeStyle = 'rgba(233,224,200,0.10)'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(180, 250); c.lineTo(238, 264); c.stroke();
  c.beginPath(); c.moveTo(620, 540); c.lineTo(694, 528); c.stroke();
  if (!HT) HT = bakeHalftone();
  c.drawImage(HT, 0, 0);
  // directed pass §5: a very soft edge vignette (depth without darkening
  // any actor — it lives on the floor layer only), rim rivets, and one
  // quiet service grate on the top rim. Nothing decorative mid-floor.
  const vg = c.createRadialGradient(480, 342, 300, 480, 342, 640);
  vg.addColorStop(0, 'rgba(5,8,12,0)');
  vg.addColorStop(1, 'rgba(5,8,12,0.20)');
  c.fillStyle = vg; c.fillRect(m, top, 960 - 2 * m, bot - top);
  c.fillStyle = 'rgba(11,14,19,0.35)';
  for (let x = m + 59; x < 960 - m - 20; x += 118) {
    c.beginPath(); c.arc(x, top + 9, 3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x, bot - 9, 3, 0, Math.PI * 2); c.fill();
  }
  c.save(); c.globalAlpha = 0.5; c.fillStyle = P.seam;
  for (let i = 0; i < 5; i++) c.fillRect(742 + i * 16, top + 4, 9, 12);
  c.restore();
  c.restore();
  drawPlate(c, 40, 342, 1, w.plateFlashL > 0);
  drawPlate(c, 920, 342, -1, w.plateFlashR > 0);
}
function drawPlate(c, x, y, flip, flash) {
  c.save(); c.translate(x, y); c.scale(flip, 1);
  if (flash) { c.fillStyle = 'rgba(101,217,230,0.35)';
    c.beginPath(); c.ellipse(0, 0, 26, 58, 0, 0, Math.PI * 2); c.fill(); }
  rr(c, -10, -46, 20, 92, 8); fs(c, P.steelD, 3);
  rr(c, -6, -38, 12, 76, 6); fs(c, flash ? '#DFFBFF' : P.cyan, 2);
  c.fillStyle = P.ink; poly(c, [[-1, -14], [5, 0], [-1, 14]]); c.fill();
  // two small chevrons just off the face, pointing back into the arena:
  // the rebound direction reads at thumbnail size (§5), without promising
  // any particular trajectory
  c.fillStyle = flash ? '#DFFBFF' : P.cyan;
  for (const cy of [-24, 24]) { poly(c, [[13, cy - 8], [21, cy], [13, cy + 8], [16, cy]]); c.fill(); }
  c.restore();
}
function drawStar(c, x, y, r, rot, alpha) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.globalAlpha = alpha == null ? 1 : alpha;
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, rad = (i % 2) ? r * 0.42 : r;
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  poly(c, pts); fs(c, P.spark, 2.5);
  c.beginPath(); c.arc(0, 0, r * 0.30, 0, Math.PI * 2); fs(c, P.yellow, 2);
  c.restore();
}
function drawSparks(c, x, y, seed, col) {
  c.save(); c.strokeStyle = col === 'cyan' ? P.cyan : col === 'steel' ? '#C7D0D8' : P.spark;
  c.lineWidth = 3; c.lineCap = 'round';
  let s = seed || 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 7; i++) {
    const a = rnd() * Math.PI * 2, d = 14 + rnd() * 16;
    c.beginPath(); c.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.stroke();
  }
  c.restore();
}
// ---- BOLT-07: the three punch phases differ in body AND hand pose ----
// windup : crouch + twist away, fist pulled back, fingers OPEN (split blocks)
// strike : lunge + twist in, fist at full reach, knuckles CLENCHED (tight lines), smear
// recover: fist returns drooping, hand RELAXED (plain block), body settles upright
function punchPose(p) {
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  if (p.phase === 'windup') {
    const k = ease(Math.min(1, p.punchT / PUNCH.windup));
    return { ext: 8 - 11 * k, scale: 0.94, fistRot: -0.28 * k, crouch: 3.5 * k,
             twist: -0.30 * k, hand: 'open', counter: -14 * k, lunge: 0, smear: 0 };
  }
  if (p.phase === 'strike') {
    const k = ease(Math.min(1, p.punchT / PUNCH.strike));
    // The strike frame IS the contact frame: the resolver fires when the
    // strike begins, so the fist starts at full reach and settles — the
    // hit, the star, the sound and the hitstop all land on this pose,
    // never on a fist still travelling (audit fix, 2 Dec).
    return { ext: 48 - 6 * k, scale: 1.14, fistRot: 0, crouch: 1,
             twist: 0.16, hand: 'clenched', counter: 10, lunge: 5, smear: 1 - 0.4 * k };
  }
  if (p.phase === 'recover') {
    const k = Math.min(1, p.punchT / PUNCH.recover);
    return { ext: 42 - 34 * k, scale: 1.0, fistRot: 0.22 * (1 - k), crouch: 1 - k,
             twist: 0.16 * (1 - k), hand: 'relaxed', counter: 10 * (1 - k), lunge: 5 * (1 - k), smear: 0 };
  }
  return { ext: 8, scale: 1, fistRot: 0, crouch: 0, twist: 0, hand: 'relaxed', counter: 0, lunge: 0, smear: 0 };
}
function drawBolt(c, p) {
  if (p.invulnT > 0 && Math.floor(p.invulnT * 14) % 2 === 0 && p.flashT <= 0) {
    // invulnerability blink: draw at half alpha
    c.save(); c.globalAlpha = 0.45; drawBoltBody(c, p); c.restore(); return;
  }
  drawBoltBody(c, p);
}
function drawBoltBody(c, p) {
  const pose = punchPose(p);
  shadowC(c, p.x, p.y + 26, 52);
  c.save(); c.translate(p.x, p.y); c.rotate(p.aim);
  c.translate(pose.lunge, pose.crouch);
  // boots: wider stance while winding/striking
  const spread = (p.phase === 'windup' || p.phase === 'strike') ? 4 : 0;
  rr(c, -6, 14, 17, 12, 4); fs(c, P.steelD, 2.5);
  rr(c, -24 - spread, 14, 17, 12, 4); fs(c, P.steelD, 2.5);
  c.rotate(pose.twist);
  // counter arm (left, behind torso): swings back on windup, forward on strike
  c.save(); c.translate(-20, -8); c.rotate(pose.counter * 0.03);
  rr(c, -12, -5, 11, 24, 5); fs(c, P.steel, 2.5); c.restore();
  // torso
  rr(c, -23, -26, 46, 44, 10); fs(c, P.ivory, 3);
  poly(c, [[3, -26], [23, -16], [23, 18], [3, 18]]); c.fillStyle = P.ivoryD; c.fill();
  rr(c, -14, 2, 28, 10, 4); fs(c, P.yellow, 2);
  // head
  rr(c, -13, -46, 26, 22, 8); fs(c, P.steel, 3);
  rr(c, -9, -38, 18, 7, 3); c.fillStyle = P.yellow; c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 1.5; c.stroke();
  // piston arm + fist
  const sx = 18, sy = -14, fx = sx + 14 + pose.ext;
  if (pose.smear > 0.4) { // motion smear behind the fist
    c.save(); c.fillStyle = 'rgba(241,107,58,0.30)';
    rr(c, fx - 34, sy - 13, 30, 26, 8); c.fill(); c.restore();
  }
  rr(c, sx, sy - 6, 14 + pose.ext, 12, 5); fs(c, P.steel, 2.5);
  c.fillStyle = P.ink;
  c.fillRect(sx + 5, sy - 6, 3, 12); c.fillRect(sx + 11 + pose.ext * 0.5, sy - 6, 3, 12);
  c.save(); c.translate(fx + 15, sy + 1); c.rotate(pose.fistRot); c.scale(pose.scale, pose.scale);
  rr(c, -15, -16, 30, 32, 7); fs(c, P.fist, 3);
  poly(c, [[2, -16], [15, -9], [15, 16], [2, 16]]); c.fillStyle = P.fistD; c.fill();
  if (pose.hand === 'clenched') {
    c.strokeStyle = P.ink; c.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(8, -9 + i * 9); c.lineTo(14, -9 + i * 9); c.stroke(); }
  } else if (pose.hand === 'open') { // fingers spread: three separate blocks past the fist face
    for (let i = 0; i < 3; i++) { rr(c, 15, -13 + i * 10, 8, 7, 2); fs(c, P.fist, 2); }
  }
  c.restore();
  c.restore();
  if (p.flashT > 0 && FLAGS.flash) { // hurt flash
    c.save(); c.globalAlpha = Math.min(0.7, p.flashT * 3); c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(p.x, p.y - 4, 30, 0, Math.PI * 2); c.fill(); c.restore();
  }
  // dash pip under the player
  const frac = 1 - p.dashCd / 1.1;
  c.save(); c.strokeStyle = 'rgba(101,217,230,0.35)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.arc(p.x, p.y + 40, 13, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = P.cyan;
  c.beginPath(); c.arc(p.x, p.y + 40, 13, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); c.stroke();
  c.restore();
}
// ---- Runner: readable in every state ----
// aim: dashed lane + lean + glowing eye · charge: speed lines + stretch
// thrown: spin + tucked legs · dazed: wobble + orbiting stars · hit: white flash + (star fx in world)
function drawRunner(c, r, time) {
  if (r.state === 'aim') { // telegraph lane toward the locked point
    c.save();
    c.fillStyle = 'rgba(255,83,100,0.13)';
    const a = Math.atan2(r.lockY - r.y, r.lockX - r.x);
    c.translate(r.x, r.y); c.rotate(a);
    c.fillRect(10, -15, Math.hypot(r.lockX - r.x, r.lockY - r.y) - 10, 30);
    c.strokeStyle = P.coral; c.lineWidth = 2; c.setLineDash([9, 7]);
    c.strokeRect(10, -15, Math.hypot(r.lockX - r.x, r.lockY - r.y) - 10, 30);
    c.restore();
  }
  shadowC(c, r.x, r.y + 20, 40);
  c.save(); c.translate(r.x, r.y);
  if (r.state === 'thrown') c.rotate(r.spin);
  else if (r.state === 'dazed') c.rotate(Math.sin(time * 10 + r.x) * 0.14);
  else if (r.state === 'aim') c.rotate(Math.atan2(r.lockY - r.y, r.lockX - r.x) + Math.PI / 2);
  else if (r.state === 'charge') {
    c.rotate(Math.atan2(r.vy, r.vx) + Math.PI / 2);
    // speed lines trailing behind the body (local +y = behind)
    c.save(); c.strokeStyle = 'rgba(233,224,200,0.5)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      c.beginPath(); c.moveTo(i * 11, 26); c.lineTo(i * 11, 52); c.stroke();
    }
    c.restore();
  }
  if (r.state === 'tired') c.translate(0, 3);
  const stretch = r.state === 'charge' ? 1.12 : 1;
  c.scale(1, stretch);
  if (r.state !== 'thrown') { rr(c, -8, 8, 9, 14, 3); fs(c, P.coralD, 2); rr(c, 6, 8, 9, 14, 3); fs(c, P.coralD, 2); }
  else { rr(c, -12, 2, 9, 12, 3); fs(c, P.coralD, 2); rr(c, 4, 2, 9, 12, 3); fs(c, P.coralD, 2); }
  poly(c, [[-15, -14], [13, -18], [17, 8], [-13, 12]]); fs(c, P.coral, 3);
  poly(c, [[4, -18], [13, -18], [17, 8], [6, 8]]); c.fillStyle = P.coralD; c.fill();
  poly(c, [[10, -30], [24, -22], [16, -10], [6, -14]]); fs(c, P.coral, 2.5);
  c.fillStyle = (r.state === 'aim') ? P.yellow : P.spark;
  c.beginPath(); c.arc(15, -20, r.state === 'aim' ? 3.6 : 2.6, 0, Math.PI * 2); c.fill();
  c.restore();
  if (r.flashT > 0 && FLAGS.flash) { // the hit flash: white silhouette flash
    c.save(); c.globalAlpha = Math.min(0.9, r.flashT / 0.14);
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(r.x, r.y - 4, 24, 0, Math.PI * 2); c.fill(); c.restore();
  }
  if (r.state === 'dazed') { // orbiting stars
    c.save(); c.fillStyle = P.yellow;
    for (let i = 0; i < 2; i++) {
      const a = time * 4 + i * Math.PI + r.x;
      c.beginPath(); c.arc(r.x + Math.cos(a) * 16, r.y - 30 + Math.sin(a) * 4, 3, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
}
function unitFlash(c, r, rad) {
  if (r.flashT > 0 && FLAGS.flash) {
    c.save(); c.globalAlpha = Math.min(0.9, r.flashT / 0.14);
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(r.x, r.y - 4, rad, 0, Math.PI * 2); c.fill(); c.restore();
  }
}
function drawGunner(c, r, time) {
  shadowC(c, r.x, r.y + 22, 44);
  c.save(); c.translate(r.x, r.y);
  if (r.state === 'thrown') c.rotate(r.spin);
  else if (r.state === 'dazed') c.rotate(Math.sin(time * 10 + r.x) * 0.14);
  rr(c, -16, 10, 11, 14, 3); fs(c, P.steelD, 2);
  rr(c, 6, 10, 11, 14, 3); fs(c, P.steelD, 2);
  rr(c, -19, -20, 38, 34, 9); fs(c, P.steel, 3);
  poly(c, [[10, -20], [19, -12], [19, 14], [10, 14]]); c.fillStyle = P.steelD; c.fill();
  rr(c, -11, -36, 22, 18, 7); fs(c, P.coral, 2.5);
  c.fillStyle = P.spark; c.beginPath(); c.arc(0, -27, 3, 0, Math.PI * 2); c.fill();
  c.restore();
  // barrel on its own pivot, so it tracks the player
  c.save(); c.translate(r.x, r.y - 4); c.rotate(r.aimA + (r.state === 'cool' ? 0.45 : 0));
  rr(c, 8, -5, 24, 10, 4); fs(c, P.steelD, 2);
  if (r.state === 'windup') { // muzzle flash grows through the telegraph
    const k = Math.min(1, r.stateT / 0.35);
    c.fillStyle = P.yellow; c.beginPath(); c.arc(34, 0, 3 + 5 * k, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = 1.5; c.stroke();
  }
  c.restore();
  unitFlash(c, r, 26);
}
function drawBulwark(c, r, time) {
  shadowC(c, r.x, r.y + 24, 58);
  c.save(); c.translate(r.x, r.y);
  if (r.state === 'thrown') c.rotate(r.spin);
  else { c.rotate(r.face); if (r.state === 'dazed') c.rotate(Math.sin(time * 10 + r.x) * 0.12); }
  // feet behind the shield
  rr(c, -20, 16, 11, 13, 3); fs(c, P.steelD, 2);
  rr(c, -4, 16, 11, 13, 3); fs(c, P.steelD, 2);
  // coral head peeking over the shield's top-back edge (silhouette fix:
  // enemy-coloured, offset back, clear of the shield outline)
  rr(c, -26, -46, 15, 12, 4); fs(c, P.steelD, 2); // neck post
  c.beginPath(); c.arc(-18, -40, 12, 0, Math.PI * 2); fs(c, P.coral, 2.5);
  c.fillStyle = P.spark; c.beginPath(); c.arc(-14, -42, 3, 0, Math.PI * 2); c.fill();
  // the shield (front = local +x)
  rr(c, -2, -30, 34, 62, 9); fs(c, P.steel, 3);
  rr(c, 3, -23, 24, 48, 6); c.strokeStyle = P.coral; c.lineWidth = 3; c.stroke();
  poly(c, [[8, 14], [15, 4], [22, 14], [22, 20], [15, 10], [8, 20]]);
  c.fillStyle = P.yellow; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = P.ink;
  for (const [rx, ry] of [[3, -24], [27, -24], [3, 24], [27, 24]]) {
    c.beginPath(); c.arc(rx, ry, 2.2, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  unitFlash(c, r, 30);
}
function drawVolatile(c, r, time) {
  if (r.primed) { // blast ring: the whole point of the telegraph
    c.save(); clipFloor(c); c.strokeStyle = P.coral; c.lineWidth = 2; c.setLineDash([8, 7]);
    // reduced-flash mode: a steady ring, not a pulsing one (§7 check)
    c.globalAlpha = FLAGS.flash ? 0.35 + 0.25 * Math.sin(time * 9) : 0.5;
    c.beginPath(); c.arc(r.x, r.y, BLAST_R, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  shadowC(c, r.x, r.y + 20, 42);
  c.save(); c.translate(r.x, r.y);
  if (r.state === 'thrown') c.rotate(r.spin);
  let body = P.coral;
  if (r.primed && FLAGS.flash) { // escalating blink: faster as the fuse burns down
    const rate = r.fuse < 0.35 ? 15 : r.fuse < 0.7 ? 9 : 4.5;
    if (Math.sin(time * rate * Math.PI) > 0) body = P.yellow;
  } else if (r.primed) {
    // reduced flash: the body colour stays stable; urgency is carried by a
    // slow, gentle pulse ring around the cap instead of a strobe swap
    c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(time * 3);
    c.strokeStyle = P.yellow; c.lineWidth = 2;
    c.beginPath(); c.arc(0, -2, 25, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  c.beginPath(); c.arc(0, -2, 20, 0, Math.PI * 2); fs(c, body, 3);
  c.beginPath(); c.arc(6, 4, 15, -0.6, 1.9); c.fillStyle = P.coralD; c.fill();
  rr(c, -7, -30, 14, 12, 5); fs(c, P.steelD, 2);
  c.fillStyle = r.primed ? P.coral : P.yellow;
  c.beginPath(); c.arc(0, -24, 3.4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 1.5; c.stroke();
  c.restore();
  unitFlash(c, r, 24);
}
function drawBoss(c, b, time) {
  // clamp telegraph / slam zone first (under everything)
  if (b.clamp) {
    c.save();
    if (b.clamp.phase === 'tele') {
      c.fillStyle = 'rgba(255,83,100,0.13)';
      c.fillRect(b.clamp.x - 46, b.y + 40, 92, 175);
      c.strokeStyle = P.coral; c.lineWidth = 2; c.setLineDash([9, 7]);
      c.strokeRect(b.clamp.x - 46, b.y + 40, 92, 175);
    } else {
      rr(c, b.clamp.x - 42, b.y + 128, 84, 62, 8); fs(c, P.steelD, 3);
      c.fillStyle = 'rgba(255,243,196,0.5)';
      c.fillRect(b.clamp.x - 42, b.y + 186, 84, 5);
    }
    c.restore();
  }
  shadowC(c, b.x, b.y + 44, 220);
  c.save(); c.translate(b.x, b.y);
  // top beam + hazard edge
  rr(c, -118, -54, 236, 20, 6); fs(c, P.steelD, 3);
  // clamp arms down to the pods (left one hangs wrecked after core hit 1)
  if (b.coreHits >= 1) {
    c.save(); c.translate(-95, -34); c.rotate(0.5);
    rr(c, -6, 0, 12, 34, 4); fs(c, P.steelD, 2); c.restore();
  } else { rr(c, -101, -34, 12, 30, 4); fs(c, P.steelD, 2); }
  rr(c, 89, -34, 12, 30, 4); fs(c, P.steelD, 2);
  // main press body
  rr(c, -108, -32, 216, 68, 10); fs(c, P.steel, 3);
  poly(c, [[20, -32], [108, -18], [108, 36], [20, 36]]); c.fillStyle = P.steelD; c.fill();

  // pods
  for (const side of [-1, 1]) {
    const pod = side < 0 ? b.pods.l : b.pods.r, px = side * 95;
    c.beginPath(); c.arc(px, 6, 26, 0, Math.PI * 2);
    fs(c, pod.broken ? '#232A31' : P.steelD, 3);
    if (pod.broken) {
      c.strokeStyle = P.ink; c.lineWidth = 2;
      c.beginPath(); c.moveTo(px - 12, -6); c.lineTo(px + 10, 16);
      c.moveTo(px + 12, -6); c.lineTo(px - 10, 16); c.stroke();
    } else {
      c.beginPath(); c.arc(px, 6, 10, 0, Math.PI * 2); fs(c, P.coral, 2);
      // an intact pod is live: a slow coral pulse ring says "break me"
      c.save();
      c.globalAlpha = 0.35 + 0.25 * Math.sin(time * 4 + side);
      c.strokeStyle = P.coral; c.lineWidth = 2;
      c.beginPath(); c.arc(px, 6, 31, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
  }
  // core: plated shut, or glowing when exposed
  if (b.coreExposedT > 0) {
    const pulse = 1 + Math.sin(time * 7) * 0.12;
    c.beginPath(); c.arc(0, 16, 21 * pulse, 0, Math.PI * 2); fs(c, P.fist, 3);
    c.beginPath(); c.arc(0, 16, 12 * pulse, 0, Math.PI * 2); fs(c, P.yellow, 2);
    c.beginPath(); c.arc(0, 16, 5, 0, Math.PI * 2); c.fillStyle = '#FFFFFF'; c.fill();
  } else {
    rr(c, -20, 0, 40, 32, 6); fs(c, P.steelD, 3);
    c.fillStyle = P.ink;
    for (const [bx, by] of [[-13, 7], [13, 7], [-13, 25], [13, 25]]) {
      c.beginPath(); c.arc(bx, by, 2.4, 0, Math.PI * 2); c.fill();
    }
  }
  // nameplate last, on its own plaque ABOVE the chassis (directed pass §9):
  // it used to sit on the press body where pods, popups and the core all
  // competed for the same pixels. The plaque follows b.x, keeps clear of
  // the HUD, and never shares space with a phase message.
  rr(c, -52, -84, 104, 24, 6); fs(c, P.ink, 2);
  c.fillStyle = P.yellow; c.font = '900 13px Arial, sans-serif'; c.textAlign = 'center';
  c.fillText('FOREMAN', 0, -66);
  c.restore();
}
// Comic callouts (§6 of the directed visual pass): a spiked burst, an ink
// outline, a coloured offset shadow in the event's colour, and the word.
// POW = punch (orange), BAM = body collision (coral), CLANG = steel/plate
// (cyan), KRAK = pod break (yellow), BOOM = explosion (coral burst, ivory
// word). They rise a little, settle fast, and never blink.
const CALLOUT_LOOK = {
  'POW!':   { fill: '#E9E0C8', text: '#0B0E13', off: '#F16B3A', wide: 1.15 },
  'BAM!':   { fill: '#E9E0C8', text: '#0B0E13', off: '#FF5364', wide: 1.30 },
  'CLANG!': { fill: '#E9E0C8', text: '#0B0E13', off: '#65D9E6', wide: 1.50 },
  'KRAK!':  { fill: '#F4C64E', text: '#0B0E13', off: '#0B0E13', wide: 1.35 },
  'BOOM!':  { fill: '#FF5364', text: '#E9E0C8', off: '#0B0E13', wide: 1.30 },
};
function burstPath(c, rx, ry) {
  c.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2, rad = (i % 2) ? 0.70 : 1;
    const px = Math.cos(a) * rx * rad, py = Math.sin(a) * ry * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
}
function drawCallout(c, f, k) {
  const look = CALLOUT_LOOK[f.word] || CALLOUT_LOOK['POW!'];
  let s;
  if (k < 0.22) s = 0.3 + (k / 0.22) * 0.82;              // fast pop-in with a slight overshoot
  else s = 1.12 - 0.12 * Math.min(1, (k - 0.22) / 0.2);   // then settle to 1
  c.save();
  c.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
  c.translate(f.x, f.y - 14 * k);
  c.rotate(f.tilt || 0);
  c.scale(s, s);
  // the burst is sized from the measured word, so the letters always sit
  // INSIDE the burst (first capture round: a fixed radius left 900-weight
  // text overflowing the burst on every side, unreadable at any size)
  c.font = '900 ' + f.size + 'px Arial, sans-serif';
  const rx = c.measureText(f.word).width / 2 + f.size * 0.55, ry = f.size * 0.74;
  c.save(); c.translate(3.5, 3.5); burstPath(c, rx, ry); c.fillStyle = look.off; c.fill(); c.restore();
  burstPath(c, rx, ry); fs(c, look.fill, 3.5);
  c.fillStyle = look.text;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(f.word, 0, 2);
  c.restore();
}
// Short motion streaks behind a thrown unit, from its real velocity —
// never a predicted path. Ivory/coral for a plain throw; a cyan accent
// once the unit has truly rebounded off a plate (hops > 0).
function drawTrails(c, w) {
  for (const r of w.runners) {
    if (r.state !== 'thrown') continue;
    const sp = Math.hypot(r.vx, r.vy);
    if (sp < 200) continue;
    const ux = r.vx / sp, uy = r.vy / sp, px = -uy, py = ux;
    c.save();
    c.strokeStyle = r.hops > 0 ? 'rgba(101,217,230,0.55)' : 'rgba(233,224,200,0.40)';
    c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 1; i <= 3; i++) {
      const bx = r.x - ux * (16 + i * 13), by = r.y - uy * (16 + i * 13);
      const off = (i % 2 ? 1 : -1) * (5 + i * 2);
      c.globalAlpha = 0.5 - i * 0.12;
      c.beginPath();
      c.moveTo(bx + px * off, by + py * off);
      c.lineTo(bx + px * off - ux * 13, by + py * off - uy * 13);
      c.stroke();
    }
    c.restore();
  }
}
function drawBolts(c, w) {
  for (const bo of w.bolts) {
    const a = Math.atan2(bo.vy, bo.vx);
    c.save(); c.translate(bo.x, bo.y); c.rotate(a);
    c.strokeStyle = 'rgba(255,83,100,0.45)'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-20, 0); c.lineTo(-5, 0); c.stroke();
    c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); fs(c, P.coral, 2);
    c.beginPath(); c.arc(0, 0, 2.4, 0, Math.PI * 2); c.fillStyle = '#FFFFFF'; c.fill();
    c.restore();
  }
}
function drawBanner(c, w) {
  const bn = w.banner; if (!bn) return;
  const t = bn.t, life = bn.life;
  const a = t < 0.18 ? t / 0.18 : t > life - 0.4 ? Math.max(0, (life - t) / 0.4) : 1;
  c.save(); c.globalAlpha = a; c.textAlign = 'center';
  c.fillStyle = P.ink; c.font = '900 46px Arial, sans-serif';
  c.fillText(bn.text, 482, 224);
  c.fillStyle = P.ivory; c.fillText(bn.text, 480, 221);
  if (bn.sub) {
    c.font = '900 19px Arial, sans-serif'; c.fillStyle = P.yellow;
    c.fillText(bn.sub, 480, 254);
  }
  c.restore();
}
function drawFx(c, w) {
  for (const f of w.fx) {
    const k = f.t / f.life;
    if (f.kind === 'star') drawStar(c, f.x, f.y, f.r * (FLAGS.flash ? 1 : 0.6) * (f.shrink ? (1 - 0.5 * k) : (0.6 + 0.4 * k)), k * 0.6, 1 - k);
    else if (f.kind === 'boom') {
      c.save(); clipFloor(c);
      c.globalAlpha = (1 - k) * 0.55; c.fillStyle = P.coral;
      c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + 0.7 * k), 0, Math.PI * 2); c.fill();
      c.globalAlpha = (1 - k) * 0.85; c.fillStyle = P.spark;
      c.beginPath(); c.arc(f.x, f.y, f.r * 0.5 * (0.3 + 0.7 * k), 0, Math.PI * 2); c.fill();
      c.restore();
    }
    else if (f.kind === 'sparks') { c.save(); c.globalAlpha = 1 - k; drawSparks(c, f.x, f.y, f.seed, f.col); c.restore(); }
    else if (f.kind === 'ring') {
      c.save(); c.strokeStyle = f.col === 'coral' ? P.coral : f.col === 'steel' ? '#C7D0D8' : P.cyan; c.lineWidth = 3; c.globalAlpha = 1 - k;
      c.beginPath(); c.arc(f.x, f.y, 10 + 34 * k, 0, Math.PI * 2); c.stroke(); c.restore();
    } else if (f.kind === 'callout') {
      drawCallout(c, f, k);
    } else if (f.kind === 'popup') {
      c.save(); c.globalAlpha = 1 - k * k; c.fillStyle = P.yellow;
      c.font = '900 19px Arial, sans-serif'; c.textAlign = 'center';
      c.fillText(f.text, f.x, f.y - 26 * k); c.restore();
    } else if (f.kind === 'ghost') {
      c.save(); c.globalAlpha = 0.18 * (1 - k); c.translate(f.x, f.y); c.rotate(f.aim);
      rr(c, -23, -26, 46, 44, 10); c.fillStyle = P.cyan; c.fill(); c.restore();
    }
  }
  for (const q of w.parts) {
    c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.globalAlpha = 1 - q.t / q.life;
    rr(c, -q.s / 2, -q.s / 2, q.s, q.s, 2); fs(c, q.col, 1.5); c.restore();
  }
}
function drawHUD(c, w) {
  c.save();
  c.fillStyle = '#0B0E13'; c.fillRect(0, 0, 960, HUD_H);
  c.fillStyle = P.yellow; c.fillRect(0, HUD_H - 3, 960, 3);
  // lives: a named label and always three slots, so a lost life reads as
  // an empty slot instead of a shorter row (directed pass §8)
  c.fillStyle = P.ivoryD; c.font = '900 10px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('LIVES', 74, 8);
  for (let i = 0; i < 3; i++) {
    c.save(); c.translate(40 + i * 34, 31);
    if (i < w.player.lives) {
      rr(c, -11, -10, 22, 19, 6); fs(c, P.ivory, 2);
      rr(c, -7, -4, 14, 6, 3); c.fillStyle = P.yellow; c.fill();
    } else {
      rr(c, -11, -10, 22, 19, 6); fs(c, P.steelD, 2);
    }
    c.restore();
  }
  c.fillStyle = P.ivory; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 24px Arial, sans-serif';
  c.fillText('SCORE ' + w.score, 480, 21);
  c.font = '900 14px Arial, sans-serif'; c.fillStyle = P.yellow;
  c.fillText(w.mult > 1 ? 'CHAIN ×' + w.mult : 'PUNCH ENEMIES INTO EACH OTHER', 480, 42);
  c.fillStyle = P.ivory; c.font = '900 19px Arial, sans-serif'; c.textAlign = 'right';
  c.fillText('WAVE ' + w.wave + '/06', 928, 21);
  c.font = '700 13px Arial, sans-serif'; c.fillStyle = P.ivoryD;
  c.fillText('BEST ' + Math.max(w.best, w.score), 928, 42);
  c.restore();
}
function drawOverlay(c, w) {
  c.save(); c.textAlign = 'center';
  if (w.mode === 'title') {
    c.fillStyle = 'rgba(5,8,12,0.72)'; c.fillRect(0, HUD_H, 960, 640 - HUD_H);
    // a steel-edged placard carries the words; the arena stays visible around it
    rr(c, 196, 176, 568, 292, 14); fs(c, 'rgba(11,14,19,0.66)', 3);
    c.fillStyle = P.ivory; c.font = '900 64px Arial, sans-serif';
    c.fillText('BREAKSHIFT', 480, 262);
    c.fillStyle = P.fist; c.font = '900 25px Arial, sans-serif';
    c.fillText('CLOCK OUT. HIT BACK.', 480, 304);
    c.fillStyle = P.yellow; c.font = '900 17px Arial, sans-serif';
    c.fillText('PUNCH • LAUNCH • REBOUND • CHAIN', 480, 338);
    c.fillStyle = P.ivory; c.font = '700 19px Arial, sans-serif';
    c.fillText('WASD move · Mouse aim · Click punch · Space dash', 480, 376);
    c.font = '700 15px Arial, sans-serif'; c.fillStyle = P.ivoryD;
    c.fillText('V shake: ' + (w.flags.shake === 1 ? 'FULL' : w.flags.shake > 0 ? 'LOW' : 'OFF')
      + ' · F flash: ' + (w.flags.flash ? 'ON' : 'REDUCED') + ' · M sound', 480, 402);
    c.fillStyle = P.yellow; c.font = '900 21px Arial, sans-serif';
    c.fillText('CLICK TO START', 480, 440);
  } else if (w.mode === 'win' || w.mode === 'over') {
    // Results panel (§9): only statistics the world truly keeps — score,
    // wave reached, run time, best, and the MAX MULTIPLIER actually paid
    // (w.maxChain counts chain steps; the multiplier it produced is
    // min(1 + steps, 8), and the label must say so). No invented KOs.
    const win = w.mode === 'win';
    c.fillStyle = 'rgba(5,8,12,0.60)'; c.fillRect(0, HUD_H, 960, 640 - HUD_H);
    rr(c, 180, 158, 600, 330, 14); fs(c, 'rgba(11,14,19,0.90)', 3);
    c.fillStyle = win ? P.yellow : P.coral; c.fillRect(196, 158, 568, 5);
    c.fillStyle = win ? P.yellow : P.coral; c.font = '900 50px Arial, sans-serif';
    c.fillText(win ? 'SHIFT COMPLETE' : 'SHIFT OVER', 480, 232);
    c.fillStyle = P.ivoryD; c.font = '900 15px Arial, sans-serif';
    c.fillText('FINAL SCORE', 480, 272);
    c.fillStyle = P.ivory; c.font = '900 40px Arial, sans-serif';
    c.fillText('' + w.score, 480, 316);
    const mm = Math.floor(w.time / 60), ss = Math.floor(w.time % 60);
    const stats = [
      ['WAVE REACHED', w.wave + '/06'],
      ['TIME', mm + ':' + String(ss).padStart(2, '0')],
      ['MAX MULTIPLIER', '×' + Math.min(1 + w.maxChain, 8)],
      ['BEST', '' + Math.max(w.best, w.score)],
    ];
    c.font = '900 19px Arial, sans-serif';
    stats.forEach(([label, val], i) => {
      const gx = i % 2 === 0 ? 330 : 630, gy = 362 + Math.floor(i / 2) * 40;
      c.fillStyle = P.ivoryD; c.font = '700 13px Arial, sans-serif';
      c.fillText(label, gx, gy - 14);
      c.fillStyle = P.ivory; c.font = '900 21px Arial, sans-serif';
      c.fillText(val, gx, gy + 12);
    });
    if (win) {
      c.fillStyle = P.yellow; c.font = '900 17px Arial, sans-serif';
      c.fillText('LIVES LEFT ' + w.player.lives, 480, 452 - 14);
    }
    c.fillStyle = P.yellow; c.font = '900 20px Arial, sans-serif';
    c.fillText('PRESS R TO WORK AGAIN', 480, win ? 470 : 456);
  } else if (w.mode === 'pause') {
    c.fillStyle = 'rgba(5,8,12,0.55)'; c.fillRect(0, HUD_H, 960, 640 - HUD_H);
    c.fillStyle = P.ivory; c.font = '900 40px Arial, sans-serif';
    c.fillText('PAUSED', 480, 330);
  }
  c.restore();
}
function render(c, w) {
  FLAGS = w.flags;
  c.save();
  if (w.shake.t < w.shake.dur) {
    const k = 1 - w.shake.t / w.shake.dur;
    c.translate(w.shake.x * k, w.shake.y * k);
  }
  drawArena(c, w);
  if (w.boss && !w.boss.down) drawBoss(c, w.boss, w.time);
  drawTrails(c, w);
  const actors = [...w.runners].sort((a, b) => a.y - b.y);
  for (const r of actors) {
    if (r.kind === 'runner') drawRunner(c, r, w.time);
    else if (r.kind === 'gunner') drawGunner(c, r, w.time);
    else if (r.kind === 'bulwark') drawBulwark(c, r, w.time);
    else if (r.kind === 'volatile') drawVolatile(c, r, w.time);
  }
  drawBolt(c, w.player);
  drawBolts(c, w);
  drawFx(c, w);
  c.restore();
  drawHUD(c, w);
  drawBanner(c, w);
  drawOverlay(c, w);
}

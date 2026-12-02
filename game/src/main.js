// BREAKSHIFT — boot, input, game loop. Canvas 960x640 letterboxed.
'use strict';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = createWorld();
// Debug exposure is opt-in only: the world/frame globals exist solely so
// the local test harness (shots.js, injected by the suites) can observe
// the game. They are set ONLY when the page URL carries ?devhooks — the
// public build at its plain URL exposes no state hooks at all.
const DEV_HOOKS = new URLSearchParams(location.search).has('devhooks');
if (DEV_HOOKS) window.__BS_WORLD = world;
const input = { left: 0, right: 0, up: 0, down: 0, mx: 480, my: 320, dash: false };
let punchQueued = false, mouseDown = false;

function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (960 / r.width), y: (e.clientY - r.top) * (640 / r.height) };
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.code;
  if (k === 'KeyA' || k === 'ArrowLeft') input.left = 1;
  else if (k === 'KeyD' || k === 'ArrowRight') input.right = 1;
  else if (k === 'KeyW' || k === 'ArrowUp') input.up = 1;
  else if (k === 'KeyS' || k === 'ArrowDown') input.down = 1;
  else if (k === 'Space') { input.dash = true; e.preventDefault(); }
  else if (k === 'KeyM') window.__bsAudio.toggleMute();
  else if (k === 'KeyV') { // shake: FULL -> LOW -> OFF
    world.flags.shake = world.flags.shake === 1 ? 0.45 : world.flags.shake > 0 ? 0 : 1;
  }
  else if (k === 'KeyF') { world.flags.flash = world.flags.flash ? 0 : 1; }
  else if (k === 'Escape') {
    if (world.mode === 'play') world.mode = 'pause';
    else if (world.mode === 'pause') world.mode = 'play';
  } else if (k === 'KeyR') {
    // Restart from every end state the overlays promise it on: game over
    // AND the win screen (PRESS R TO WORK AGAIN) — win was missing here.
    if (world.mode === 'over' || world.mode === 'win' || world.mode === 'play' || world.mode === 'pause') {
      mouseDown = false; punchQueued = false;
      startGame(world);
    }
  }
  window.__bsAudio.init();
});
addEventListener('keyup', (e) => {
  const k = e.code;
  if (k === 'KeyA' || k === 'ArrowLeft') input.left = 0;
  else if (k === 'KeyD' || k === 'ArrowRight') input.right = 0;
  else if (k === 'KeyW' || k === 'ArrowUp') input.up = 0;
  else if (k === 'KeyS' || k === 'ArrowDown') input.down = 0;
  else if (k === 'Space') input.dash = false;
});
// Focus policy: a key released while the window is unfocused never sends
// its keyup here, so held keys would stick. On blur, drop every held
// input; when the tab is hidden, also pause the run. Nothing resumes by
// itself — the player unpauses with Escape.
function clearHeldInput() {
  input.left = input.right = input.up = input.down = 0;
  input.dash = false; mouseDown = false; punchQueued = false;
}
addEventListener('blur', clearHeldInput);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearHeldInput();
    if (world.mode === 'play') world.mode = 'pause';
  }
});
canvas.addEventListener('mousemove', (e) => {
  const p = toWorld(e); input.mx = p.x; input.my = p.y;
});
canvas.addEventListener('mousedown', (e) => {
  window.__bsAudio.init();
  const p = toWorld(e); input.mx = p.x; input.my = p.y;
  mouseDown = true;
  if (world.mode === 'title') { startGame(world); return; }
  if (world.mode === 'play') punchQueued = true;
});
addEventListener('mouseup', () => { mouseDown = false; });
function fit() {
  const s = Math.min(innerWidth / 960, innerHeight / 640);
  canvas.style.width = (960 * s) + 'px';
  canvas.style.height = (640 * s) + 'px';
}
addEventListener('resize', fit); fit();

let last = performance.now(), frame = 0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.033, (now - last) / 1000); last = now;
  frame++;
  // a click queues one punch; holding the mouse repeats at the punch cadence
  // (startPunch itself refuses unless the previous punch fully recovered)
  if (punchQueued || mouseDown) startPunch(world);
  punchQueued = false;
  stepWorld(world, dt, input);
  render(ctx, world);
  if (DEV_HOOKS) window.__BS_FRAME = frame;
}
requestAnimationFrame(loop);

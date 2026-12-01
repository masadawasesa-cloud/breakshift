// BREAKSHIFT — tiny synthesized audio (no assets, WebAudio only).
'use strict';
window.__bsAudio = (() => {
  let ctx = null, master = null, muted = false;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    } catch { ctx = null; }
  }
  function tone(freq0, freq1, dur, type, vol, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, (dur * ctx.sampleRate) | 0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }
  return {
    init,
    toggleMute() { muted = !muted; return muted; },
    whiff() { noise(0.09, 0.25, 1800); },
    thud() { tone(160, 45, 0.13, 'sine', 0.7); noise(0.07, 0.4, 500); },
    plate() { tone(740, 1180, 0.12, 'triangle', 0.4); tone(1180, 1560, 0.1, 'triangle', 0.25, 0.03); },
    ko() { tone(520, 90, 0.22, 'square', 0.3); noise(0.16, 0.35, 900); },
    hurt() { tone(220, 70, 0.2, 'sawtooth', 0.4); },
    dash() { noise(0.08, 0.15, 2600); },
    shot() { tone(920, 240, 0.08, 'square', 0.22); },
    clang() { tone(2350, 1900, 0.07, 'triangle', 0.3); tone(1650, 1300, 0.09, 'triangle', 0.2, 0.02); },
    tick() { tone(1250, 1250, 0.04, 'square', 0.14); },
    boom() { tone(130, 28, 0.42, 'sine', 0.85); noise(0.34, 0.5, 320); },
    clampSlam() { tone(110, 40, 0.16, 'sine', 0.6); noise(0.1, 0.3, 420); },
    coreOpen() { tone(520, 780, 0.1, 'triangle', 0.3); tone(780, 1170, 0.12, 'triangle', 0.3, 0.09); },
    coreHit() { tone(300, 940, 0.16, 'square', 0.32); noise(0.12, 0.3, 1400); },
    waveClear() { tone(587, 587, 0.09, 'triangle', 0.3); tone(880, 880, 0.14, 'triangle', 0.3, 0.09); },
    win() { tone(523, 523, 0.12, 'triangle', 0.32); tone(659, 659, 0.12, 'triangle', 0.32, 0.12); tone(784, 784, 0.22, 'triangle', 0.32, 0.24); },
  };
})();

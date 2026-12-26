'use strict';
// Every sound is synthesised, so there is nothing to download.
VA.audio = (() => {
  let ac, out, noise;
  const last = {};
  function unlock() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      const comp = ac.createDynamicsCompressor();
      out = ac.createGain(); out.gain.value = 0.5;
      out.connect(comp); comp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f0, f1, dur, vol, type, delay = 0) {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur);
  }
  function hiss(freq, q, dur, vol, type = 'bandpass', sweep) {
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, dur + 0.02);
  }
  const S = {
    shoot: [45, () => { const r = 0.9 + Math.random() * 0.2; tone(240 * r, 90, 0.09, 0.16, 'triangle'); hiss(2600 * r, 1.2, 0.09, 0.12, 'bandpass', 900); }],
    heavy: [80, () => { tone(130, 45, 0.25, 0.4, 'triangle'); hiss(900, 1, 0.2, 0.25, 'bandpass', 300); }],
    hit: [35, () => { hiss(500 + Math.random() * 300, 1.5, 0.06, 0.22); }],
    head: [50, () => { tone(900, 1500, 0.09, 0.1, 'square'); hiss(1200, 2, 0.06, 0.2); }],
    clank: [60, () => { tone(1500 + Math.random() * 400, 900, 0.08, 0.06, 'square'); }],
    deploy: [60, () => { tone(196, 294, 0.14, 0.12, 'sawtooth'); hiss(420, 1, 0.12, 0.2, 'lowpass', 120); }],
    boom: [70, () => { hiss(900, 0.5, 0.5, 0.5, 'lowpass', 60); tone(110, 30, 0.4, 0.4, 'sine'); }],
    zap: [70, () => { tone(1600, 200, 0.14, 0.09, 'sawtooth'); hiss(4000, 2, 0.1, 0.1); }],
    void: [150, () => { tone(70, 220, 0.6, 0.25, 'sine'); tone(300, 60, 0.6, 0.06, 'sawtooth'); }],
    freeze: [150, () => { tone(1800, 500, 0.5, 0.1, 'triangle'); hiss(6000, 1, 0.5, 0.12, 'highpass'); }],
    wall: [140, () => { hiss(300, 0.8, 0.18, 0.4, 'lowpass', 90); }],
    horn: [500, () => { for (const [f, d] of [[146, 0], [220, 0.02], [146, 0.5], [294, 0.52]]) tone(f, f * 0.99, 0.55, 0.13, 'sawtooth', d); }],
    win: [500, () => { [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.35, 0.13, 'triangle', i * 0.12)); }],
    lose: [500, () => { [330, 262, 208, 131].forEach((f, i) => tone(f, f * 0.96, 0.5, 0.16, 'sawtooth', i * 0.22)); }],
    buy: [50, () => { tone(880, 880, 0.08, 0.1, 'square'); tone(1320, 1320, 0.16, 0.1, 'square', 0.07); }],
    click: [30, () => { tone(520, 380, 0.05, 0.1, 'triangle'); }],
    combo: [200, () => { tone(660, 990, 0.18, 0.1, 'triangle'); tone(990, 1320, 0.2, 0.07, 'triangle', 0.08); }],
  };
  return {
    unlock,
    play(name) {
      if (!ac || VA.save.settings.mute || ac.state !== 'running') return;
      const now = performance.now();
      if (now - (last[name] || 0) < S[name][0]) return;
      last[name] = now; S[name][1]();
    },
  };
})();

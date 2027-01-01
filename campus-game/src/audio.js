/* Small sounds made in the browser. Nothing plays until the player presses Play. */
export function makeAudio() {
  let ac, out, noise, on = true;
  const ready = () => ac && on;
  const tone = (f0, f1, len, vol, type = "sine", at = 0) => {
    if (!ready()) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
  };
  const hiss = (freq, len, vol, q = 1) => {
    if (!ready()) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len);
  };
  return {
    start() {
      if (ac) { ac.resume(); return; }
      try { ac = new AudioContext(); } catch { return; }
      out = ac.createGain(); out.gain.value = .6; out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    },
    toggle() { on = !on; return on; },
    hide(h) { if (ac) h ? ac.suspend() : ac.resume(); },
    click() { tone(900, 600, .05, .08, "triangle"); },
    beep() { tone(1100, 1100, .12, .06, "square"); },
    step(run) { hiss(run ? 520 : 380, .07, run ? .09 : .05); },
    jump() { tone(260, 420, .14, .06); },
    leaf() { hiss(2400, .25, .06); },
    crash(k = 4) { hiss(1500, .3, .05 * k, .6); tone(1900, 900, .35, .02 * k, "triangle"); },
    goose() { tone(420, 300, .16, .09, "sawtooth"); tone(470, 320, .2, .09, "sawtooth", .2); },
    found() { [523, 659, 784].forEach((f, i) => tone(f, f, .35, .08, "triangle", i * .09)); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .6, .09, "triangle", i * .13)); },
  };
}

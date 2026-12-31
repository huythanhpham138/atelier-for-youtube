// Volume boost and loudness levelling. The audio graph is attached only when one of them is in use.
RN.modules.push((() => {
  const graphs = new WeakMap();
  let timer;
  const curve = Float32Array.from({ length: 2048 }, (_, i) => { // linear to 0.8, then eases toward 1
    const x = (i / 1023.5 - 1) * 1.6, a = Math.abs(x);
    return Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2));
  });
  function graph(v) {
    if (graphs.has(v)) return graphs.get(v);
    const ctx = new AudioContext(), g = { ctx };
    const source = ctx.createMediaElementSource(v);
    g.meter = ctx.createAnalyser(); g.meter.fftSize = 2048;
    g.level = ctx.createGain(); g.boost = ctx.createGain();
    const pre = ctx.createGain(); pre.gain.value = 1 / 1.6; // maps the shaper's input range
    const clip = ctx.createWaveShaper(); clip.curve = curve;
    source.connect(g.meter); source.connect(g.level); g.level.connect(g.boost).connect(pre).connect(clip).connect(ctx.destination);
    v.addEventListener('play', () => ctx.resume());
    graphs.set(v, g);
    return g;
  }
  function measure(g, v) {
    if (v.paused) return;
    const buf = new Float32Array(g.meter.fftSize);
    g.meter.getFloatTimeDomainData(buf);
    const rms = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
    if (rms < 0.004) return; // silence: hold the current gain
    // Undo the player's own volume so turning it down is not "corrected".
    g.avg = (g.avg ?? rms) * 0.93 + rms * 0.07;
    const target = Math.min(3, Math.max(0.35, 0.1 * Math.max(v.volume, 0.05) / g.avg));
    g.level.gain.setTargetAtTime(target, g.ctx.currentTime, 0.8);
  }
  function apply() {
    const v = RN.video(), s = RN.state.settings;
    clearInterval(timer);
    if (!v) return;
    const active = s.boost > 100 || s.level;
    if (!active && !graphs.has(v)) return;
    // An AudioContext made before any click stays suspended and would mute the video.
    if (!navigator.userActivation?.hasBeenActive) {
      for (const ev of ['pointerup', 'keyup']) addEventListener(ev, apply, { once: true, capture: true });
      return;
    }
    let g;
    try { g = graph(v); } catch { return; }
    g.ctx.resume();
    g.boost.gain.setTargetAtTime(s.boost / 100, g.ctx.currentTime, 0.05);
    if (s.level) { g.avg = undefined; timer = setInterval(measure, 250, g, v); }
    else g.level.gain.setTargetAtTime(1, g.ctx.currentTime, 0.2);
  }
  return { ready: apply, change(keys) { if (keys.includes('boost') || keys.includes('level')) apply(); } };
})());

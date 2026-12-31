// Samples the video into a tiny canvas and shows it, blurred, behind the player.
RN.modules.push((() => {
  const W = 48, H = 27, FRAME_MS = 66;
  let layer, back, inner, video, last = 0, barsAt = 0, bars = 0, token = 0, resizer;
  const src = document.createElement('canvas');
  src.width = W; src.height = H;
  const sctx = src.getContext('2d', { willReadFrequently: true });
  const probe = document.createElement('canvas');
  probe.width = 16; probe.height = 90;
  const pctx = probe.getContext('2d', { willReadFrequently: true });
  let lastMean = [0, 0, 0];

  // Fraction of the frame height taken by the top black bar (assumes symmetric bars).
  function findBars() {
    pctx.drawImage(video, 0, 0, 16, 90);
    const d = pctx.getImageData(0, 0, 16, 90).data;
    const dark = (y) => { for (let x = 0; x < 16; x++) { const i = (y * 16 + x) * 4; if (d[i] + d[i + 1] + d[i + 2] > 54) return false; } return true; };
    let n = 0;
    while (n < 22 && dark(n) && dark(89 - n)) n++;
    return n >= 22 ? bars : n < 3 ? 0 : (n + 1) / 90; // a fully dark frame tells us nothing
  }

  function draw(now) {
    if (now - last < FRAME_MS || !video.videoWidth) return;
    last = now;
    if (RN.state.settings.glowCrop && now - barsAt > 1500) { barsAt = now; bars = findBars(); }
    const cut = RN.state.settings.glowCrop ? bars * video.videoHeight : 0;
    const d = sctx.getImageData(0, 0, W, H).data, before = [0, 0, 0];
    for (let i = 0; i < d.length; i += 16) { before[0] += d[i]; before[1] += d[i + 1]; before[2] += d[i + 2]; }
    // Ease between frames, but jump on a scene cut.
    const moved = before.reduce((s, v, i) => s + Math.abs(v - lastMean[i]), 0) / (d.length / 16);
    lastMean = before;
    sctx.globalAlpha = moved > 24 ? 0.8 : 0.22;
    sctx.drawImage(video, 0, cut, video.videoWidth, video.videoHeight - cut * 2, 0, 0, W, H);
    for (const c of [back, inner]) c.getContext('2d').drawImage(src, 0, 0);
  }

  // requestVideoFrameCallback stops by itself while paused or in a hidden tab.
  function loop(id) {
    if (id !== token) return;
    video.requestVideoFrameCallback((now) => {
      if (id !== token) return;
      try { draw(now); } catch { return stop(); } // protected video cannot be read
      loop(id);
    });
  }

  function place() {
    const host = layer?.parentElement, p = RN.player();
    if (!host || !p) return;
    const a = host.getBoundingClientRect(), b = p.getBoundingClientRect();
    Object.assign(back.style, { left: `${b.left - a.left}px`, top: `${b.top - a.top}px`, width: `${b.width}px`, height: `${b.height}px` });
  }

  function stop() {
    token++;
    layer?.remove(); inner?.remove(); resizer?.disconnect();
    layer = back = inner = null;
    RN.flag('glow', false);
  }

  function start() {
    const s = RN.state.settings, host = document.querySelector('ytd-watch-flexy'), p = RN.player(), v = RN.video();
    if (!s.glowOn || !RN.isWatch() || !host || !p || !v) return stop();
    if (!layer?.isConnected || v !== video) {
      stop();
      video = v;
      back = RN.h('canvas', { width: W, height: H });
      inner = RN.h('canvas', { class: 'rn-glow-inner', width: W, height: H });
      layer = RN.h('div', { class: 'rn-glow', 'aria-hidden': 'true' }, back);
      host.prepend(layer); p.prepend(inner);
      resizer = new ResizeObserver(place);
      resizer.observe(p); resizer.observe(host);
      RN.flag('glow', true);
      loop(++token);
    }
    RN.styleGlow(back, s, 1);
    RN.styleGlow(inner, s, 1, true);
    RN.flag('glow-boost', s.glowTheater);
    place();
  }
  const dim = () => RN.flag('dim', RN.state.settings.dimPage && RN.isWatch() && RN.video() && !RN.video().paused);
  return {
    init() { for (const ev of ['play', 'pause']) document.addEventListener(ev, dim, true); },
    ready() { start(); dim(); }, change() { start(); dim(); }, leave() { stop(); dim(); },
  };
})());

// Sample only the local player, on demand. The tab never records or stores frames.
RN.previewFrame = (() => {
  const canvas = RN.h('canvas', { width: 448, height: 252 });
  const ctx = canvas.getContext('2d', { alpha: false });
  return () => {
    const video = RN.video();
    if (!RN.isWatch() || RN.inAd() || !video?.videoWidth || video.readyState < 2 || video.mediaKeys) return null;
    const scale = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
    const w = video.videoWidth * scale;
    const h = video.videoHeight * scale;
    try {
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      const captions = RN.player().querySelector('.rn-subs:not([hidden])');
      return {
        image: canvas.toDataURL('image/jpeg', .78),
        time: RN.clock(video.currentTime),
        speed: video.playbackRate,
        original: captions?.querySelector('.rn-sub-orig')?.textContent,
        translation: captions?.querySelector('.rn-sub-tr')?.textContent,
      };
    } catch {
      // A cross-origin video can taint the canvas until its bitmap is reset.
      canvas.width = 448;
      return null;
    }
  };
})();

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id === chrome.runtime.id && message?.type === 'previewFrame') reply(RN.previewFrame());
});

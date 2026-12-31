// Skips crowd-marked segments (SponsorBlock data, CC BY-NC-SA 4.0, https://sponsor.ajay.app).
RN.modules.push((() => {
  let list = [], run = 0, skipped = new Set(), hooked = null;
  const wanted = () => Object.keys(RN.DEFAULTS).filter((k) => k.startsWith('skip_') && RN.state.settings[k]).map((k) => k.slice(5));
  function check() {
    const v = RN.video();
    if (!v || v.paused || !list.length || RN.inAd()) return;
    const t = v.currentTime, seg = list.find((s) => t >= s.start && t < s.end - 0.3 && !skipped.has(s));
    if (!seg) return;
    skipped.add(seg); // once per visit, so going back plays it
    v.currentTime = Math.min(seg.end, v.duration || seg.end);
    RN.toast(RN.t('skipped', { c: RN.t(`skip_${seg.category}`) }), { label: RN.t('undo'), run: () => { v.currentTime = seg.start; } });
  }
  function marks() {
    document.querySelector('.rn-marks')?.remove();
    const v = RN.video(), bar = document.querySelector('#movie_player .ytp-progress-bar');
    if (!list.length || !bar || !(v?.duration > 0) || RN.inAd()) return;
    const pc = (x) => `${Math.min(100, (x / v.duration) * 100)}%`;
    bar.append(RN.h('div', { class: 'rn-marks' }, list.map((s) => {
      const m = RN.h('i'); m.style.left = pc(s.start); m.style.width = pc(s.end - s.start); return m;
    })));
  }
  async function load() {
    const me = ++run;
    list = []; skipped = new Set(); marks();
    const categories = wanted(), { settings, videoId, info } = RN.state;
    if (!settings.skipOn || !categories.length || !videoId || !info || info.live || RN.allowed()) return;
    try {
      const got = await RN.ask({ type: 'segments', videoId, categories });
      if (me === run) { list = got; marks(); }
    } catch { /* offline or service down: play normally */ }
  }
  return {
    ready() {
      const v = RN.video();
      if (v !== hooked) { v.addEventListener('timeupdate', check); v.addEventListener('durationchange', marks); hooked = v; }
      load();
    },
    change(keys) { if (keys.some((k) => k.startsWith('skip') || k === 'allowlist')) load(); },
    leave() { run++; list = []; marks(); }, adEnd: marks,
  };
})());

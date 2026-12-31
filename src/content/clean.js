// Page tidying is CSS behind flags on <html>; see content.css. Dislikes and ad help live here too.
RN.modules.push((() => {
  let watcher, mutedByUs = false, onAd = false, voteRun = 0;
  // Last known state of the real video, so it can be put back after an ad.
  const content = { at: 0, rate: 1 };
  let rescue = null, reloadedFor = null;

  // For ads that get past the filter, including ones stitched into the stream by the server.
  // Those share the video's own timeline and cannot be removed, only passed quickly.
  function rescueStep() {
    const v = RN.video(), info = RN.state.info;
    if (!RN.inAd()) return ads();
    if (!v || !info || info.live) return; // live: muting is all that is safe
    const known = Number.isFinite(v.duration) && v.duration > 0;
    const separate = known && info.length > 0 && Math.abs(v.duration - info.length) > 2;
    if (separate) {
      // The ad is its own clip: jump to its end, once per clip.
      const clip = `${v.currentSrc}|${v.duration.toFixed(1)}`;
      if (rescue.clip !== clip && v.readyState > 0) { rescue.clip = clip; v.currentTime = Math.max(0, v.duration - 0.1); }
    } else if (known && v.playbackRate !== 8) v.playbackRate = 8; // faster would overshoot into the video
    if (Date.now() - rescue.since > 7000 && reloadedFor !== info.videoId) {
      reloadedFor = info.videoId; // once per video, so it can never loop
      RN.page('reload', { videoId: info.videoId, at: content.at });
    }
  }
  function endRescue() {
    if (!rescue) return;
    clearInterval(rescue.timer);
    rescue = null;
    const v = RN.video();
    if (v && v.playbackRate !== content.rate) v.playbackRate = content.rate;
  }
  function flags() {
    const s = RN.state.settings;
    RN.flag('no-shorts', s.hideShorts); RN.flag('no-end', s.hideEnd);
    // adfilter.js runs before extension storage can be read, so leave it a copy.
    try {
      const allow = s.allowlist.toLowerCase().split(/[\s,]+/).filter(Boolean);
      if (s.blockAds) localStorage.setItem('rn-ads', JSON.stringify({ on: true, allow }));
      else localStorage.removeItem('rn-ads');
    } catch { /* storage blocked */ }
    RN.flag('focus', s.focus); RN.flag('no-ad-tiles', s.hideFeedAds);
  }
  function ads() {
    const v = RN.video(), ad = RN.inAd();
    if (!v) return;
    const { adAssist, blockAds } = RN.state.settings, act = ad && !RN.allowed();
    if (act && (adAssist || blockAds)) {
      if (!v.muted) { v.muted = true; mutedByUs = true; }
      document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button')?.click();
    }
    if (act && blockAds && !rescue) { rescue = { since: Date.now(), timer: setInterval(rescueStep, 250) }; rescueStep(); }
    if (!act || !blockAds) endRescue();
    if (mutedByUs && (!act || !(adAssist || blockAds))) { v.muted = false; mutedByUs = false; }
    if (onAd && !ad) RN.modules.forEach((m) => m.adEnd?.());
    onAd = ad;
  }
  async function dislikes() {
    const me = ++voteRun;
    document.querySelectorAll('.rn-votes').forEach((x) => x.remove());
    const { settings, videoId } = RN.state;
    if (!settings.dislikes || !videoId || !RN.isWatch()) return;
    try {
      const n = await RN.ask({ type: 'votes', videoId });
      if (n == null) return;
      for (let i = 0; i < 20 && me === voteRun; i++) {
        const btn = document.querySelector('ytd-watch-metadata dislike-button-view-model button');
        if (btn) {
          btn.append(RN.h('span', { class: 'rn-votes' }, new Intl.NumberFormat(document.documentElement.lang || undefined, { notation: 'compact' }).format(n)));
          return;
        }
        await new Promise((r) => setTimeout(r, 500));
      }
    } catch { /* service unavailable: leave the button as it is */ }
  }
  return {
    init() {
      flags();
      document.addEventListener('timeupdate', (e) => {
        if (e.target !== RN.video() || RN.inAd() || rescue) return;
        content.at = e.target.currentTime; content.rate = e.target.playbackRate;
      }, true);
    },
    ready() {
      watcher?.disconnect();
      watcher = new MutationObserver(ads);
      watcher.observe(RN.player(), { attributes: true, attributeFilter: ['class'] });
      const slot = RN.player().querySelector('.video-ads');
      if (slot) watcher.observe(slot, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
      ads(); dislikes();
    },
    change(keys) { flags(); if (keys.includes('dislikes')) dislikes(); if (keys.some((k) => ['adAssist', 'blockAds', 'allowlist'].includes(k))) ads(); },
    leave() { voteRun++; endRescue(); content.at = 0; },
  };
})());

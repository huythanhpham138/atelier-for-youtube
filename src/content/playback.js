// Resolution, speed, fill-window, player-bar buttons and the "still watching?" prompt.
RN.playback = (() => {
  let touchedSpeed = false, lastInput = Date.now();
  const STEPS = [1, 1.25, 1.5, 1.75, 2];
  const speedKey = () => (RN.isMusic() ? 'speedMusic' : RN.isPodcast() ? 'speedPodcast' : 'speed');
  const round = (x) => Math.round(x * 100) / 100;

  function quality() {
    const s = RN.state.settings;
    if (RN.listen?.on && s.listenSaveData) RN.page('quality', { want: 'tiny' });
    else if (s.quality !== 'auto' || quality.changed) RN.page('quality', { want: s.quality });
    quality.changed = true;
  }
  function speed() {
    const v = RN.video(), want = RN.state.settings[speedKey()];
    if (!v || RN.state.info?.live || RN.inAd()) return;
    if (want === 1 && !touchedSpeed) return; // leave YouTube's own speed menu in charge
    touchedSpeed = true;
    v.playbackRate = want;
  }
  function setSpeed(x) {
    const key = speedKey(), i = RN.ITEMS[key];
    touchedSpeed = true;
    RN.save({ [key]: Math.min(i.max, Math.max(i.min, round(x))) });
  }

  function fill(on = !document.documentElement.hasAttribute('data-rn-fill')) {
    if (on && !RN.isWatch()) return false;
    RN.flag('fill', on);
    if (on) scrollTo(0, 0);
    for (const ms of [0, 250]) setTimeout(() => dispatchEvent(new Event('resize')), ms); // makes the player re-measure
    return true;
  }

  const ICONS = {
    listen: 'M4 21V12a8 8 0 0 1 16 0v9h-5v-7h2v-2a5 5 0 0 0-10 0v2h2v7z',
    pip: 'M3 5h18v14H3zM5 7v10h14V7zM12 11h6v5h-6z',
    fill: 'M3 4h7v2H5v5H3zM14 18h5v-5h2v7h-7z',
  };
  const icon = (d) => RN.svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, RN.svg('path', { d, fill: 'currentColor', 'fill-rule': 'evenodd' }));
  function button(id, label, run, body) {
    return RN.h('button', { class: `ytp-button rn-btn rn-btn-${id}`, 'aria-label': label, title: label, onclick: (e) => { e.stopPropagation(); run(); } }, body || icon(ICONS[id]));
  }
  function buttons() {
    const bar = document.querySelector('#movie_player .ytp-right-controls');
    const old = document.querySelector('.rn-buttons');
    if (!RN.state.settings.playerButtons || !bar) return old?.remove();
    if (old?.isConnected && bar.contains(old)) return label();
    old?.remove();
    const rate = button('speed', RN.t('btnSpeed'), () => {
      const now = RN.video()?.playbackRate || 1;
      setSpeed(STEPS.find((x) => x > now + 0.01) || STEPS[0]);
    }, RN.h('span', {}, '1×'));
    rate.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); setSpeed((RN.video()?.playbackRate || 1) + (e.deltaY < 0 ? 0.05 : -0.05)); }, { passive: false });
    bar.prepend(RN.h('div', { class: 'rn-buttons' }, rate,
      button('listen', RN.t('btnListen'), () => RN.listen.toggle()),
      button('pip', RN.t('btnPip'), pip),
      button('fill', RN.t('btnFill'), () => fill()),
      button('panel', RN.t('btnPanel'), () => RN.drawer.toggle(), RN.brandIcon())));
    label();
  }
  function label() {
    const el = document.querySelector('.rn-btn-speed span');
    if (el && RN.video() && !RN.inAd()) el.textContent = `${round(RN.video().playbackRate)}×`;
  }
  async function pip() {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await RN.video()?.requestPictureInPicture();
    } catch { /* not allowed for this video */ }
  }

  // Only answers the prompt when the video stopped without anyone touching the page,
  // so other confirmation dialogs (delete, block…) are never pressed.
  function stillWatching() {
    if (!RN.state.settings.antiIdle || !RN.isWatch() || Date.now() - lastInput < 60000) return;
    let n = 0;
    const id = setInterval(() => {
      const d = [...document.querySelectorAll('ytd-popup-container yt-confirm-dialog-renderer')].find((x) => x.offsetParent);
      if (d && Date.now() - lastInput >= 60000 && RN.video()?.paused) { d.querySelector('#confirm-button button, #confirm-button')?.click(); RN.page('play'); clearInterval(id); }
      if (++n > 10) clearInterval(id);
    }, 500);
  }

  RN.modules.push({
    init() {
      for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(ev, () => { lastInput = Date.now(); }, { capture: true, passive: true });
      document.addEventListener('ratechange', label, true);
      document.addEventListener('pause', stillWatching, true);
      document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) RN.flag('fill', false); });
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.documentElement.hasAttribute('data-rn-fill')) fill(false); });
    },
    ready() { quality(); speed(); buttons(); },
    change(keys) {
      if (keys.includes('quality') || keys.includes('listenSaveData')) quality();
      if (keys.includes(speedKey())) { touchedSpeed = true; speed(); }
      if (keys.includes('uiLang')) document.querySelector('.rn-buttons')?.remove();
      if (keys.includes('playerButtons') || keys.includes('uiLang')) buttons();
    },
    leave() { if (!RN.isWatch()) RN.flag('fill', false); },
    adEnd() { speed(); },
    keys: { KeyW: () => fill() },
  });
  return { quality, icon, ICONS };
})();

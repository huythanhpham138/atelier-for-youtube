// Lifecycle: settings load -> video opens (ready) -> settings change (change) -> video closes (leave).
(async () => {
  const each = (hook, ...a) => { for (const m of RN.modules) { try { m[hook]?.(...a); } catch (e) { console.warn('[Atelier]', hook, e); } } };
  [RN.state.stored, RN.state.license] = await Promise.all([RN.loadSettings(), RN.loadLicense()]);
  RN.state.settings = RN.gate(RN.state.stored, RN.pro());
  each('init');
  // Paid settings switch off when the licence or the trial ends, and back on when a key is entered.
  const regate = () => {
    const next = RN.gate(RN.state.stored, RN.pro());
    const keys = Object.keys(next).filter((k) => next[k] !== RN.state.settings[k]);
    for (const k of keys) RN.state.settings[k] = next[k];
    if (!RN.pro()) RN.arrange?.stop();
    return keys;
  };
  const relicense = async () => {
    RN.state.license = await RN.loadLicense();
    const keys = regate();
    if (keys.length) each('change', keys);
  };
  if (RN.state.license.status !== 'off') chrome.runtime.sendMessage({ type: 'license' }).catch(() => {});
  // A trial can run out, and the calendar theme can change, while the tab stays open.
  setInterval(relicense, 3600000);

  document.addEventListener('rn:info', (e) => {
    let info;
    try { info = JSON.parse(e.detail); } catch { return; }
    // On a cold load the player exists before YouTube has built the page around it.
    let tries = 0;
    const begin = () => {
      if (info.videoId !== RN.state.videoId || RN.state.info) return;
      // A slow connection can take far longer than a few seconds, so keep looking, less often, for two minutes.
      if (!RN.video() || !document.querySelector('ytd-watch-flexy #movie_player')) { if (tries++ < 320) setTimeout(begin, tries < 100 ? 100 : 500); return; }
      RN.state.info = info;
      each('ready');
    };
    begin();
  });
  function navigate() {
    const id = RN.isWatch() ? new URLSearchParams(location.search).get('v') : null;
    if (id === RN.state.videoId) return;
    if (RN.state.info) each('leave');
    RN.state.videoId = id; RN.state.info = null;
    if (id) RN.page('info', { videoId: id });
  }
  document.addEventListener('yt-navigate-finish', navigate);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', navigate, { once: true });
  else navigate();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (RN.LICENSE_KEYS.some((k) => k in changes)) relicense();
    const stored = Object.keys(changes).filter((k) => k in RN.DEFAULTS);
    for (const k of stored) {
      const v = changes[k].newValue;
      RN.state.stored[k] = RN.validSetting(k, v) ? v : RN.DEFAULTS[k];
    }
    const keys = regate();
    if (keys.includes('uiLang')) RN.setLocale(RN.state.settings.uiLang);
    if (keys.length) each('change', keys);
  });

  // e.code, not e.key: on a Mac, Option+letter types a symbol.
  addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
    const t = e.composedPath()[0];
    if (t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName) && t.type !== 'checkbox' && t.type !== 'range') return;
    const m = RN.modules.find((x) => x.keys?.[e.code]);
    if (m && m.keys[e.code]() !== false) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
})();

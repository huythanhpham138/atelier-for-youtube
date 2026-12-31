// Two-language subtitles, built from the caption tracks the player itself offers.
RN.subs = (() => {
  let cues = [], box, index = -1, timer, run = 0, pausedAt = -1, hoverPaused = false, translator = null;
  // Some sessions need a token only the player can mint, others need none.
  // So let the player ask first, and copy whatever extra parameters it used.
  const seen = new Map();
  const note = (list) => {
    for (const e of list) {
      if (!e.name.includes('/api/timedtext')) continue;
      const u = new URL(e.name);
      const v = u.searchParams.get('v');
      if (u.searchParams.get('pot') || !seen.has(v)) seen.set(v, u);
    }
  };
  try { new PerformanceObserver((l) => note(l.getEntries())).observe({ type: 'resource', buffered: true }); } catch { /* unsupported */ }

  const wait = async (test, ms) => {
    for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 150))) { const v = test(); if (v) return v; }
    return null;
  };
  const same = (a, b) => a === b || a.split('-')[0] === b.split('-')[0] && !(a.startsWith('zh') && a !== b && a.includes('-') && b.includes('-'));

  async function getTrack(track, minted, tlang) {
    const u = new URL(track.url, location.origin);
    for (const k of ['pot', 'potc', 'c', 'cver', 'cplayer', 'cbr', 'cos']) { const v = minted?.searchParams.get(k); if (v) u.searchParams.set(k, v); }
    u.searchParams.set('fmt', 'json3');
    if (tlang) u.searchParams.set('tlang', tlang);
    const r = await fetch(u);
    const body = r.ok ? await r.text() : '';
    if (!body) return [];
    return (JSON.parse(body).events || [])
      .filter((e) => e.segs && !e.aAppend)
      .map((e) => ({ s: e.tStartMs / 1000, e: (e.tStartMs + (e.dDurationMs || 2000)) / 1000, text: e.segs.map((x) => x.utf8 || '').join('').replace(/\s+/g, ' ').trim() }))
      .filter((e) => e.text);
  }

  // Joins caption fragments into sentences: stop at end punctuation, a pause, or a length cap.
  function toSentences(ev) {
    const out = [];
    let cur = null;
    ev.forEach((e, i) => {
      const next = ev[i + 1];
      const end = next ? Math.min(e.e, next.s) : e.e;
      if (cur) { cur.text += ' ' + e.text; cur.e = end; } else cur = { s: e.s, e: end, text: e.text, tr: '' };
      if (!next || /[.!?…。！？]["'”’)]*$/.test(cur.text) || next.s - end > 0.9 || cur.text.length > 90 || cur.e - cur.s > 8) { out.push(cur); cur = null; }
    });
    return out;
  }
  function attach(list, tr, sameTiming) {
    let i = 0;
    for (const e of tr) {
      const at = sameTiming ? e.s + 0.05 : (e.s + e.e) / 2;
      while (i + 1 < list.length && list[i + 1].s <= at) i++;
      if (list[i]) list[i].tr += (list[i].tr ? ' ' : '') + e.text;
    }
  }

  // Loads captions once per video; listening mode uses the same data.
  let cache = { id: null, promise: null };
  function load(withTranslation) {
    const { videoId, info, settings } = RN.state;
    const key = `${videoId}|${withTranslation ? settings.subsLang : ''}`;
    if (cache.id !== key) cache = { id: key, promise: fetchAll(info, withTranslation && settings.subsLang) };
    const p = cache.promise;
    p.catch(() => { if (cache.promise === p) cache = { id: null }; });
    return p;
  }
  async function fetchAll(info, target) {
    if (!info?.tracks.length) return { cues: [] };
    const spoken = info.tracks.find((t) => t.auto)?.lang;
    const others = target ? info.tracks.filter((t) => !same(t.lang, target)) : info.tracks;
    const pick = (l) => l.find((t) => !t.auto && spoken && same(t.lang, spoken)) || l.find((t) => t.auto) || l[0];
    const track = pick(others) || pick(info.tracks);
    if (!seen.has(info.videoId)) RN.page('captionsOn');
    const minted = await wait(() => seen.get(info.videoId), 7000);
    const list = toSentences(await getTrack(track, minted));
    if (!list.length) throw new Error('empty captions');
    let translated = !target || same(track.lang, target);
    if (!translated) {
      const human = info.tracks.find((t) => !t.auto && same(t.lang, target));
      const tr = await getTrack(human || track, minted, human ? null : target).catch(() => []);
      attach(list, tr, !human);
      translated = tr.length > 0;
    }
    return { cues: list, lang: track.lang, translated };
  }

  // Fallback: Chrome's on-device translator, one sentence at a time.
  async function deviceTranslator(from, to) {
    if (!('Translator' in globalThis)) return null;
    const pair = { sourceLanguage: from.split('-')[0], targetLanguage: to };
    try { return (await Translator.availability(pair)) === 'unavailable' ? null : await Translator.create(pair); } catch { return null; }
  }

  function build() {
    const orig = RN.h('div', { class: 'rn-sub-orig' }), tr = RN.h('div', { class: 'rn-sub-tr' });
    box = RN.h('div', { class: 'rn-subs' }, RN.h('div', { class: 'rn-sub-box' }, orig, tr));
    const inner = box.firstChild;
    for (const ev of ['click', 'dblclick', 'mousedown']) inner.addEventListener(ev, (e) => e.stopPropagation());
    inner.addEventListener('mouseenter', () => { const v = RN.video(); if (RN.state.settings.subsHoverPause && v && !v.paused) { v.pause(); hoverPaused = true; } });
    inner.addEventListener('mouseleave', () => { if (hoverPaused) { hoverPaused = false; RN.video()?.play(); } });
    RN.player().append(box);
    look();
  }
  function look() {
    if (!box) return;
    const s = RN.state.settings;
    box.dataset.look = s.subsStyle;
    box.toggleAttribute('data-blur', s.subsBlur);
    box.style.setProperty('--rn-sub-scale', s.subsSize / 100);
  }
  const at = (t) => { let lo = 0, hi = cues.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (cues[m].s <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; };

  function tick() {
    const v = RN.video();
    if (!v || !box) return;
    if (RN.inAd()) { box.hidden = true; return; }
    const i = at(v.currentTime), cue = cues[i];
    if (RN.state.settings.subsStepPause && index >= 0 && !v.paused && pausedAt !== index && v.currentTime >= cues[index].e - 0.06 && i - index <= 1 && i >= index) {
      pausedAt = index; v.pause(); return;
    }
    const show = cue && v.currentTime <= cue.e + 0.25;
    box.hidden = !show;
    if (!show) return;
    if (i !== index) { index = i; if (pausedAt !== i) pausedAt = -1; }
    const [o, t] = box.firstChild.children;
    if (o.textContent !== cue.text) o.textContent = cue.text;
    if (t.textContent !== cue.tr) t.textContent = cue.tr;
    if (!cue.tr && translator && !cue.asked) { cue.asked = true; translator.translate(cue.text).then((x) => { cue.tr = x; }, () => {}); }
  }

  function stop() {
    run++; clearInterval(timer); box?.remove(); box = null; cues = []; index = pausedAt = -1; translator = null;
    RN.flag('subs', false);
  }
  async function start() {
    stop();
    const me = run;
    if (!RN.state.settings.subsOn || !RN.state.info || !RN.isWatch()) return;
    if (!RN.state.info.tracks.length) return RN.toast(RN.t('subsNone'));
    try {
      const got = await load(true);
      if (me !== run) return;
      cues = got.cues;
      if (!got.translated) {
        translator = await deviceTranslator(got.lang, RN.state.settings.subsLang);
        if (me !== run) return;
        if (!translator) RN.toast(RN.t('subsNoTr'));
      }
      build();
      RN.flag('subs', true);
      timer = setInterval(tick, 90);
    } catch { if (me === run) RN.toast(RN.t('subsFail')); }
  }
  function step(d) {
    const v = RN.video();
    if (!v || !cues.length) return false;
    const i = Math.min(cues.length - 1, Math.max(0, at(v.currentTime - (pausedAt >= 0 ? 0.1 : 0)) + d));
    index = -1; pausedAt = -1;
    v.currentTime = cues[i].s + 0.01;
    v.play();
    return true;
  }
  // Adds an on/off row to the player's own settings menu.
  function menuRow() {
    const menu = document.querySelector('#movie_player .ytp-settings-menu .ytp-panel-menu');
    if (!menu || menu.querySelector('.rn-menu') || !menu.querySelector('.ytp-menuitem')) return;
    const item = RN.h('div', { class: 'ytp-menuitem rn-menu', role: 'menuitemcheckbox', tabindex: '0', 'aria-checked': String(RN.state.settings.subsOn), onclick: () => RN.save({ subsOn: !RN.state.settings.subsOn }) },
      RN.h('div', { class: 'ytp-menuitem-icon' }), RN.h('div', { class: 'ytp-menuitem-label' }, RN.t('subsOn')),
      RN.h('div', { class: 'ytp-menuitem-content' }, RN.h('div', { class: 'ytp-menuitem-toggle-checkbox' })));
    menu.prepend(item);
  }
  RN.modules.push({
    init() { document.addEventListener('click', (e) => { if (e.target.closest?.('.ytp-settings-button')) setTimeout(menuRow, 60); }, true); },
    ready: start, leave: stop,
    change(keys) { document.querySelector('.rn-menu')?.setAttribute('aria-checked', String(RN.state.settings.subsOn)); if (keys.some((k) => k === 'subsOn' || k === 'subsLang')) start(); else look(); },
    keys: {
      KeyB: () => { RN.save({ subsBlur: !RN.state.settings.subsBlur }); return true; },
      KeyJ: () => step(-1), KeyK: () => step(0), KeyL: () => step(1),
    },
  });
  return { load, toSentences, attach };
})();

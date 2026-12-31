// Listening mode: a cinema arch whose bulbs light up as the video plays. Drag along the bulbs to seek.
RN.listen = (() => {
  const ARCH = 'M24 316V150A126 126 0 0 1 276 150V316', BULBS = 61;
  let root, bulbs = [], points = [], timer, tab = 'text', sleepAt = 0, sleepEnd = false, lines = [], dismissed = null, lit = -1;
  const api = { on: false, toggle, close };

  function chapters(desc) {
    const out = [];
    for (const line of (desc || '').split('\n')) {
      const m = line.match(/(?:^|[\s([])((?:\d{1,2}:)?\d{1,2}:\d{2})(?=$|[\s)\]\-–—:|.])/);
      if (!m) continue;
      const s = m[1].split(':').reduce((a, x) => a * 60 + +x, 0);
      const title = line.replace(m[1], '').replace(/^[\s()[\]\-–—:|.•]+|[\s()[\]\-–—:|]+$/g, '');
      if (title && (!out.length || s > out.at(-1).s)) out.push({ s, title });
    }
    return out.length > 1 ? out : [];
  }
  // "Artist - Title (Official Video)" -> { artist, title }
  function song(info) {
    const clean = (x) => x.replace(/[([【][^)\]】]*(official|video|audio|lyrics?|mv|m\/v|visuali[sz]er|hd|4k|remaster(ed)?)[^)\]】]*[)\]】]/gi, '').replace(/\s+/g, ' ').trim();
    const parts = clean(info.title).split(/\s+[-–—|]\s+/);
    const channel = info.author.replace(/\s*-\s*Topic$|VEVO$/i, '').trim();
    return parts.length > 1 ? { artist: parts[0], title: parts[1] } : { artist: channel, title: parts[0] };
  }
  const parseLrc = (t) => t.split('\n').flatMap((l) => {
    const text = l.replace(/\[[^\]]*\]/g, '').trim();
    return text ? [...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)].map((m) => ({ s: m[1] * 60 + +m[2], text })) : [];
  }).sort((a, b) => a.s - b.s);
  async function findLyrics() {
    const { info, settings } = RN.state, v = RN.video();
    if (!settings.lyrics || !RN.isMusic() || !Number.isFinite(v?.duration)) return null;
    const got = await RN.ask({ type: 'lyrics', ...song(info), duration: v.duration }).catch(() => null);
    if (!got) return null;
    const timed = parseLrc(got.synced);
    return timed.length ? { timed } : got.plain ? { plain: got.plain.split('\n').filter((x) => x.trim()) } : null;
  }
  function upNext() {
    const list = [...document.querySelectorAll('ytd-watch-flexy ytd-playlist-panel-video-renderer')];
    if (list.length) {
      const i = list.findIndex((x) => x.hasAttribute('selected'));
      return list.slice(i + 1, i + 21).map((x) => ({ link: x.querySelector('a#wc-endpoint, a[href*="/watch"]'), title: x.querySelector('#video-title')?.textContent.trim() })).filter((x) => x.link && x.title);
    }
    const seen = new Set(), out = [];
    for (const a of document.querySelectorAll('#related a[href^="/watch"]')) {
      const id = new URL(a.href).searchParams.get('v');
      const title = (a.getAttribute('title') || a.closest('h3')?.textContent || '').trim();
      if (!title || seen.has(id)) continue;
      seen.add(id); out.push({ link: a, title });
      if (out.length >= 15) break;
    }
    return out;
  }

  function seekFrom(e) {
    const svg = root.querySelector('.rn-arch'), r = svg.getBoundingClientRect(), v = RN.video();
    if (!(v?.duration > 0) || !Number.isFinite(v.duration)) return;
    const x = ((e.clientX - r.left) / r.width) * 300, y = ((e.clientY - r.top) / r.height) * 330;
    let best = 0, dist = Infinity;
    points.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < dist) { dist = d; best = i; } });
    v.currentTime = (best / (BULBS - 1)) * v.duration;
    tick();
  }

  function list(items, empty) {
    return items.length ? RN.h('ol', {}, items) : RN.h('p', { class: 'rn-l-empty' }, RN.t(empty));
  }
  function row(time, text, run) {
    return RN.h('li', {}, RN.h('button', { onclick: run }, time != null && RN.h('time', {}, RN.clock(time)), RN.h('span', {}, text)));
  }
  async function pane() {
    if (!root) return;
    const box = root.querySelector('.rn-l-pane'), v = RN.video(), mine = tab, id = RN.state.videoId;
    root.querySelectorAll('[role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    lines = [];
    const jump = (s) => () => { v.currentTime = s; v.play(); };
    if (tab === 'chapters') {
      lines = chapters(RN.state.info?.description);
      box.replaceChildren(list(lines.map((c) => row(c.s, c.title, jump(c.s))), 'noChapters'));
    } else if (tab === 'next') {
      box.replaceChildren(list(upNext().map((x) => row(null, x.title, () => x.link.click())), 'noNext'));
    } else {
      box.replaceChildren(RN.h('p', { class: 'rn-l-empty' }, RN.t('subsLoading')));
      const words = await findLyrics();
      if (!root || tab !== mine || id !== RN.state.videoId) return;
      if (words) {
        lines = words.timed || [];
        const rows = words.timed ? lines.map((c) => row(null, c.text, jump(c.s))) : words.plain.map((x) => RN.h('li', {}, RN.h('p', {}, x)));
        box.replaceChildren(list(rows, 'noText'), RN.h('p', { class: 'rn-l-empty' }, RN.t('lyricsFrom')));
        return;
      }
      let failed = false;
      const got = await RN.subs.load(false).catch(() => { failed = true; return { cues: [] }; });
      if (!root || tab !== mine || id !== RN.state.videoId) return;
      lines = got.cues;
      box.replaceChildren(list(lines.map((c) => row(null, c.text, jump(c.s + 0.01))), failed ? 'subsFail' : 'noText'));
    }
  }

  function tick() {
    const v = RN.video();
    if (!root || !v) return;
    const live = !Number.isFinite(v.duration), done = live ? 1 : v.currentTime / (v.duration || 1);
    const n = Math.round(done * (BULBS - 1));
    if (n !== lit) { lit = n; bulbs.forEach((b, i) => b.setAttribute('class', i < n ? 'on' : i === n ? 'on now' : '')); }
    root.querySelector('.rn-l-time').textContent = live ? RN.clock(v.currentTime) : `${RN.clock(v.currentTime)} / ${RN.clock(v.duration)}`;
    const rail = root.querySelector('.rn-arch');
    rail.setAttribute('aria-valuenow', String(Math.round(done * 100)));
    if (lines.length) {
      let i = lines.length - 1;
      while (i > 0 && lines[i].s > v.currentTime) i--;
      const rows = root.querySelectorAll('.rn-l-pane li'), cur = root.querySelector('.rn-l-pane li.now');
      if (rows[i] && rows[i] !== cur) {
        cur?.classList.remove('now'); rows[i].classList.add('now');
        const box = root.querySelector('.rn-l-pane');
        if (!box.matches(':hover')) box.scrollTo({ top: rows[i].offsetTop - box.clientHeight / 2 + rows[i].clientHeight / 2, behavior: 'smooth' });
      }
    }
  }
  function sleepCheck() {
    const v = RN.video();
    if (!v) return;
    const due = sleepAt && Date.now() >= sleepAt || sleepEnd && !RN.inAd() && v.duration - v.currentTime < 1.2 * Math.max(1, v.playbackRate); // stop before autoplay moves on
    if (!due) return;
    v.pause(); sleepAt = 0; sleepEnd = false;
    const sel = root?.querySelector('select'); if (sel) sel.value = '0';
    RN.toast(RN.t('sleepDone'));
  }

  function applyTheme() {
    const settings = RN.state.settings, key = settings.theme;
    const theme = RN.THEMES[key], colors = RN.palette(settings);
    root.dataset.rnTheme = key;
    // This screen is drawn light on dark, so a light custom background is not used here.
    root.style.setProperty('--rn-ink', colors.light ? RN.THEMES.noir.bg : colors.bg);
    root.style.setProperty('--rn-silver', colors.light ? RN.THEMES.noir.accent : colors.accent);
    const backdrop = root.querySelector('.rn-l-bg');
    const art = theme.custom ? settings.wallImage : chrome.runtime.getURL(`src/ui/themes/${key}.jpg`);
    backdrop.hidden = !art;
    if (art) backdrop.src = art;
    backdrop.style.objectPosition = `center ${theme.horizon}`;
  }

  function open() {
    const p = RN.player(), { info, videoId } = RN.state;
    if (!p || !videoId || !RN.isWatch()) return;
    close(true);
    const art = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    const path = RN.svg('path', { d: ARCH, fill: 'none', stroke: 'none' });
    const rail = RN.svg('svg', { class: 'rn-arch', viewBox: '0 0 300 330', role: 'slider', tabindex: '0', 'aria-label': RN.t('seek'), 'aria-valuemin': '0', 'aria-valuemax': '100' }, path);
    const tabs = [['text', 'tabText'], ['chapters', 'tabChapters'], ['next', 'tabNext']].map(([id, label]) =>
      RN.h('button', { role: 'tab', 'data-tab': id, onclick: () => { tab = id; pane(); } }, RN.t(label)));
    const sleep = RN.h('select', { onchange: (e) => { const x = e.target.value; sleepEnd = x === 'end'; sleepAt = +x > 0 ? Date.now() + x * 60000 : 0; } },
      ['0', '15', '30', '60', 'end'].map((x) => RN.h('option', { value: x }, RN.t(`sleep_${x}`))));
    root = RN.h('div', { class: 'rn-listen' },
      RN.h('img', { class: 'rn-l-bg', alt: '' }),
      RN.h('div', { class: 'rn-l-stage' },
        RN.h('div', { class: 'rn-l-arch' }, RN.h('div', { class: 'rn-l-art' }, RN.h('img', { src: art, alt: '' })), rail),
        RN.h('div', { class: 'rn-l-meta' },
          RN.h('strong', {}, info?.title || ''), RN.h('span', {}, info?.author || ''), RN.h('span', { class: 'rn-l-time' }))),
      RN.h('div', { class: 'rn-l-side' },
        RN.h('div', { class: 'rn-l-tabs', role: 'tablist' }, tabs),
        RN.h('div', { class: 'rn-l-pane' }),
        RN.h('div', { class: 'rn-l-foot' }, RN.h('label', {}, RN.t('sleep'), sleep), RN.h('button', { onclick: () => toggle() }, RN.t('exitListen')))));
    for (const ev of ['click', 'dblclick', 'mousedown', 'wheel']) root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    if (sleepEnd) sleep.value = 'end';
    applyTheme();
    p.append(root);
    const len = path.getTotalLength();
    points = Array.from({ length: BULBS }, (_, i) => path.getPointAtLength((i / (BULBS - 1)) * len));
    bulbs = points.map((q) => RN.svg('circle', { cx: q.x, cy: q.y, r: 3.6 }));
    rail.append(...bulbs);
    rail.addEventListener('pointerdown', (e) => { rail.setPointerCapture(e.pointerId); seekFrom(e); });
    rail.addEventListener('pointermove', (e) => { if (e.buttons & 1) seekFrom(e); });
    rail.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key], v = RN.video();
      if (d && v) { e.preventDefault(); e.stopPropagation(); v.currentTime += d; tick(); }
    });
    api.on = true; lit = -1;
    RN.flag('listening', true);
    timer = setInterval(tick, 250);
    tick(); pane(); RN.playback.quality();
  }
  function close(keep) {
    if (!root) return;
    clearInterval(timer); root.remove(); root = null;
    api.on = false;
    RN.flag('listening', false);
    if (!keep) RN.playback.quality();
  }
  function toggle() {
    if (api.on) { dismissed = RN.state.videoId; close(); } else open();
    return true;
  }
  let stay = false;
  RN.modules.push({
    init() { setInterval(sleepCheck, 500); },
    change(keys) { if (root && ['theme', 'customBg', 'customAccent', 'wallImage'].some((k) => keys.includes(k))) applyTheme(); },
    ready() {
      const auto = RN.state.settings.listenAuto && (RN.isMusic() || RN.isPodcast()) && dismissed !== RN.state.videoId;
      if (stay || auto) open();
      stay = false;
    },
    leave() { stay = api.on && !RN.state.settings.listenAuto; close(true); },
    keys: { KeyM: toggle },
  });
  Object.assign(api, { chapters, song, parseLrc });
  return api;
})();

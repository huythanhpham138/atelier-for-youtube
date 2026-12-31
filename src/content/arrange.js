// Page editor. Every listed part of YouTube can be dragged anywhere, resized and hidden; that is plain CSS on the
// part. The large blocks of the watch page can also be docked: moved between the area under the player and the side
// column so the page reflows around them. A marker remembers where each docked block came from.
RN.arrange = (() => {
  const IDS = ['info', 'comments', 'chat', 'playlist', 'related'];
  const HOME = { info: 'below', comments: 'below', chat: 'side', playlist: 'side', related: 'side' };
  const FIND = {
    info: 'ytd-watch-metadata.ytd-watch-flexy', comments: 'ytd-comments#comments', chat: '#chat-container.ytd-watch-flexy',
    playlist: 'ytd-playlist-panel-renderer#playlist', related: '#related.ytd-watch-flexy',
  };
  const ZONES = ['below', 'side'];
  // Near its one-column layout YouTube moves these blocks itself, so below this width they are left alone.
  const WIDE = 1100;

  const flexy = () => document.querySelector('ytd-watch-flexy:not([hidden])');
  const zoneEl = (zone) => flexy()?.querySelector(zone === 'below' ? '#below' : '#secondary-inner');
  const moved = new Map(); // id -> { el, mark }
  const block = (id) => moved.get(id)?.el || flexy()?.querySelector(FIND[id]);

  function parse(text) {
    let raw = {};
    try { raw = JSON.parse(text) || {}; } catch { /* empty or damaged: the default layout */ }
    const seen = new Set();
    const take = (list) => (Array.isArray(list) ? list : []).filter((id) => IDS.includes(id) && !seen.has(id) && seen.add(id));
    const out = { below: take(raw.below), side: take(raw.side) };
    for (const id of IDS) if (!seen.has(id)) out[HOME[id]].push(id);
    out.hidden = IDS.filter((id) => Array.isArray(raw.hidden) && raw.hidden.includes(id));
    out.flip = raw.flip === true;
    return out;
  }
  const isDefault = (l) => !l.flip && !l.hidden.length && l.below.join() === 'info,comments' && l.side.join() === 'chat,playlist,related';
  const current = () => parse(RN.state.settings.layout);
  const usable = () => {
    const f = flexy();
    return RN.isWatch() && !!f && innerWidth >= WIDE && f.hasAttribute('is-two-columns_');
  };

  function restore() {
    for (const { el, mark } of moved.values()) {
      el.removeAttribute('data-rn-hidden');
      if (mark.isConnected) mark.replaceWith(el);
    }
    moved.clear();
  }

  function apply() {
    const layout = current();
    const on = usable() && !isDefault(layout);
    RN.flag('flip', on && layout.flip);
    const sideEmpty = on && layout.side.every((id) => layout.hidden.includes(id));
    if (sideEmpty !== document.documentElement.hasAttribute('data-rn-side-empty')) {
      RN.flag('side-empty', sideEmpty);
      // YouTube sizes the video in script, so tell it the room around the player changed.
      setTimeout(() => dispatchEvent(new Event('resize')), 50);
    }
    if (!on) return restore();
    for (const zone of ZONES) {
      const host = zoneEl(zone);
      if (!host) continue;
      const want = [];
      for (const id of layout[zone]) {
        const el = block(id);
        if (!el) continue;
        if (!moved.has(id)) {
          const mark = document.createComment(`rn:${id}`);
          el.before(mark);
          moved.set(id, { el, mark });
        }
        el.toggleAttribute('data-rn-hidden', layout.hidden.includes(id));
        want.push(el);
      }
      // Re-inserting an element reloads any frame inside it (live chat), so only move when the order is wrong.
      const have = [...host.children].slice(-want.length);
      if (want.some((el, i) => el !== have[i])) host.append(...want);
    }
  }

  // ---- parts: free position, size and visibility
  // size: false = fixed, 'player' and 'side' scale a width, anything else zooms. hide: false = always shown.
  const PARTS = {
    masthead: { sel: '#masthead-container.ytd-app', size: false },
    menuBtn: { sel: 'ytd-masthead #guide-button' },
    logo: { sel: 'ytd-masthead #start ytd-topbar-logo-renderer' },
    search: { sel: 'ytd-masthead #center' },
    topButtons: { sel: 'ytd-masthead #end' },
    guide: { sel: 'ytd-app[guide-persistent-and-visible] tp-yt-app-drawer#guide' },
    miniGuide: { sel: 'ytd-app[mini-guide-visible] ytd-mini-guide-renderer' },
    chips: { sel: 'ytd-rich-grid-renderer > #header' },
    shelves: { sel: 'ytd-rich-section-renderer' },
    pageHead: { sel: 'ytd-browse yt-page-header-renderer' },
    tabs: { sel: 'ytd-tabbed-page-header #tabsContainer' },
    // The lists themselves, not the column around them: zooming the column would pull the sticky chips under the top bar.
    content: { sel: 'ytd-browse ytd-rich-grid-renderer > #contents, ytd-browse ytd-section-list-renderer:not(:has(ytd-rich-grid-renderer)) > #contents, ytd-search ytd-section-list-renderer > #contents', size: 'fluid', hide: false },
    searchHead: { sel: 'ytd-search-header-renderer' },
    shortsNav: { sel: 'ytd-shorts .navigation-container' },
    player: { sel: 'ytd-watch-flexy #player', size: 'player', hide: false },
    title: { sel: 'ytd-watch-metadata #above-the-fold > #title-row' },
    owner: { sel: 'ytd-watch-metadata #owner' },
    actions: { sel: 'ytd-watch-metadata #actions' },
    description: { sel: 'ytd-watch-metadata #bottom-row' },
    sidebar: { sel: 'ytd-watch-flexy[is-two-columns_] #secondary', size: 'side', hide: false },
    ...Object.fromEntries(IDS.map((id) => [id, { sel: FIND[id], dock: true }])),
  };
  const RANGE = { zoom: [50, 200], fluid: [50, 100], player: [40, 100], side: [60, 180] };
  const kindOf = (id) => (PARTS[id].size === false ? null : PARTS[id].size || 'zoom');
  const label = (id) => RN.t(PARTS[id].dock ? `blk_${id}` : id === 'sidebar' ? 'zone_side' : `part_${id}`);
  const SIZE_CSS = {
    zoom: (sel, k) => `${sel}{zoom:${k}!important}`,
    // A list that fills its column would only reflow when zoomed, so its width shrinks along with it. It cannot grow past
    // the column; larger cards come from the "videos per row" setting.
    fluid: (sel, k) => `${sel}{zoom:${k}!important;width:calc(100%*${k})!important;box-sizing:border-box!important}`,
    player: (sel, k) => `html:root ytd-watch-flexy:not([theater]):not([fullscreen]) #player{width:${k * 100}%!important}html:root ytd-watch-flexy:not([theater]):not([fullscreen]) #player-container-outer{min-width:0!important}`,
    side: (sel, k) => `${sel}{width:calc(var(--ytd-watch-flexy-sidebar-width, 402px)*${k})!important;min-width:0!important}`,
  };
  // What the rest of the page needs when a part goes away or changes size.
  const HIDDEN_CSS = {
    masthead: 'html:root ytd-page-manager#page-manager{margin-top:0!important}',
    guide: 'html:root ytd-app[guide-persistent-and-visible] ytd-page-manager#page-manager{margin-left:0!important}',
    miniGuide: 'html:root ytd-app[mini-guide-visible] ytd-page-manager#page-manager{margin-left:0!important}',
  };
  const SIZED_CSS = {
    guide: (k) => `html:root ytd-app[guide-persistent-and-visible] ytd-page-manager#page-manager{margin-left:${Math.round(240 * k)}px!important}`,
  };

  // Saved as { id: [x, y, size %, hidden, layer, positioned] }, only for parts that differ from YouTube's own page.
  // layer 1-9 lifts a part above the rest of the page, the top bar included. positioned records that the part had no
  // position of its own when the layer was set: z-index does nothing without one.
  function parseParts(text) {
    let raw = {};
    try { raw = JSON.parse(text) || {}; } catch { /* empty or damaged: nothing changed */ }
    const out = {};
    for (const id of Object.keys(PARTS)) {
      const v = raw[id];
      if (!Array.isArray(v)) continue;
      const num = (n, lo, hi, or) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : or);
      const kind = kindOf(id);
      const s = { x: num(v[0], -6000, 6000, 0), y: num(v[1], -6000, 6000, 0), z: kind ? num(v[2], ...RANGE[kind], 100) : 100,
        h: v[3] === 1 && PARTS[id].hide !== false && !PARTS[id].dock, l: num(v[4], 0, 9, 0), p: v[5] === 1 };
      if (!s.l) s.p = false;
      if (s.x || s.y || s.z !== 100 || s.h || s.l) out[id] = s;
    }
    return out;
  }
  const packParts = (state) => {
    // Always in the order of the table above, so the same arrangement is always the same text.
    const rows = Object.keys(PARTS).filter((id) => state[id]).map((id) => [id, state[id]]).filter(([, s]) => s.x || s.y || s.z !== 100 || s.h || s.l)
      .map(([id, s]) => [id, s.l ? [s.x, s.y, s.z, s.h ? 1 : 0, s.l, s.p ? 1 : 0] : [s.x, s.y, s.z, s.h ? 1 : 0]]);
    return rows.length ? JSON.stringify(Object.fromEntries(rows)) : '';
  };
  const partsNow = () => parseParts(RN.state.settings.parts);
  const blank = () => ({ x: 0, y: 0, z: 100, h: false, l: 0, p: false });
  const LAYER_BASE = 3000; // above YouTube's own top bar and menus

  function partsCss(state) {
    let css = '', layered = false, moved = false;
    for (const [id, s] of Object.entries(state)) {
      const sel = `html:root :is(${PARTS[id].sel})`, kind = kindOf(id), k = s.z / 100;
      if (s.h) { css += `${sel}{display:none!important}${HIDDEN_CSS[id] || ''}`; continue; }
      // A zoomed element measures its own offset in zoomed pixels, so divide to keep the distance on screen.
      const own = kind === 'zoom' || kind === 'fluid' ? k : 1;
      if (s.x || s.y || s.l) moved = true;
      if (s.x || s.y) css += `${sel}{translate:${(s.x / own).toFixed(1)}px ${(s.y / own).toFixed(1)}px!important}`;
      if (s.z !== 100 && kind) css += SIZE_CSS[kind](sel, k) + (SIZED_CSS[id]?.(k) || '');
      if (s.l) { layered = true; css += `${sel}{z-index:${LAYER_BASE + s.l}!important${s.p ? ';position:relative!important' : ''}}`; }
    }
    // YouTube stacks the results page and the two watch columns apart from the rest of the site (the columns through
    // the names they carry for its layout animation). Left alone, that keeps every part in them under the top bar.
    if (layered) css += 'html:root ytd-search{z-index:auto!important}html:root ytd-watch-flexy :is(#below,#secondary){view-transition-name:none!important}';
    // The browse and results pages cut off whatever leaves their own box, and the tab strip does the same to its tabs.
    // Open them so a part can sit over the top bar or the side menu; the app clips sideways instead, so no scrollbar appears.
    if (moved) css += 'html:root :is(ytd-browse,ytd-search,ytd-tabbed-page-header tp-yt-paper-tabs){overflow:visible!important}html:root ytd-app{overflow-x:clip!important}';
    return css;
  }
  const sheet = RN.h('style', { id: 'rn-parts' });
  let roomKey = '';
  function paintParts(state = partsNow()) {
    if (!sheet.isConnected) document.documentElement.append(sheet);
    const css = partsCss(state);
    if (sheet.textContent !== css) sheet.textContent = css;
    // YouTube sizes the video in script, so tell it when the room around the player changed.
    const room = ['player', 'sidebar', 'guide', 'miniGuide', 'masthead'].map((id) => `${state[id]?.z ?? 100}${state[id]?.h ? 'h' : ''}`).join();
    if (room !== roomKey) { roomKey = room; setTimeout(() => dispatchEvent(new Event('resize')), 60); }
  }

  // ---- editor
  let ui = null;

  function commit(layout) {
    const text = isDefault(layout) ? '' : JSON.stringify(layout);
    RN.state.settings.layout = RN.state.stored.layout = text;
    apply();
    refresh();
    RN.save({ layout: text });
  }
  function commitParts(state) {
    const text = packParts(state);
    RN.state.settings.parts = RN.state.stored.parts = text;
    paintParts();
    refresh();
    RN.save({ parts: text });
  }
  // Switches to a ready-made arrangement, to YouTube's own ('default') or back to the hand-made one ('mine').
  function usePreset(id) {
    const patch = RN.presetPatch(id, RN.state.stored);
    if (!patch) return;
    const layout = parse(patch.layout);
    const next = { ...patch, layout: isDefault(layout) ? '' : JSON.stringify(layout), parts: packParts(parseParts(patch.parts)) };
    Object.assign(RN.state.settings, next);
    Object.assign(RN.state.stored, next);
    setActive(null);
    apply();
    paintParts();
    refresh();
    RN.save(next);
    say(RN.t(`preset_${id}`));
  }
  function place(id, zone, before) {
    const layout = current();
    for (const z of ZONES) layout[z] = layout[z].filter((other) => other !== id);
    const at = before ? layout[zone].indexOf(before) : -1;
    if (at < 0) layout[zone].push(id);
    else layout[zone].splice(at, 0, id);
    layout.hidden = layout.hidden.filter((other) => other !== id);
    commit(layout);
    const list = shown(current(), zone);
    say(`${label(id)}: ${RN.t(`zone_${zone}`)} ${list.indexOf(id) + 1}/${list.length}`);
  }
  function hide(id, hidden) {
    if (PARTS[id].hide === false) return;
    if (PARTS[id].dock) {
      const layout = current();
      layout.hidden = layout.hidden.filter((other) => other !== id);
      if (hidden) layout.hidden.push(id);
      commit(layout);
    } else {
      const state = partsNow();
      state[id] = { ...(state[id] || blank()), h: hidden };
      commitParts(state);
    }
    if (hidden) setActive(null);
  }
  function resize(id, step) {
    const kind = kindOf(id);
    if (!kind) return;
    const state = partsNow(), s = state[id] || blank();
    const z = Math.min(RANGE[kind][1], Math.max(RANGE[kind][0], s.z + step));
    state[id] = { ...s, z };
    commitParts(state);
    say(`${label(id)}: ${z}%`);
  }
  function layer(id, step) {
    const state = partsNow(), s = state[id] || blank();
    const l = Math.min(9, Math.max(0, s.l + step));
    const el = partEls(id)[0];
    // Once this rule gives the part a position it no longer reads as unpositioned, so keep what was found the first time.
    state[id] = { ...s, l, p: l > 0 && (s.p || (!!el && getComputedStyle(el).position === 'static')) };
    commitParts(state);
    say(`${label(id)}: ${RN.t('partLayer', { n: l })}`);
  }
  function nudge(id, dx, dy) {
    const state = partsNow(), s = state[id] || blank();
    state[id] = { ...s, x: s.x + dx, y: s.y + dy };
    commitParts(state);
  }
  function resetPart(id) {
    const state = partsNow();
    delete state[id];
    commitParts(state);
  }
  const shown = (layout, zone, except) => layout[zone].filter((id) => id !== except && ui.present.has(id) && !layout.hidden.includes(id));
  const say = (text) => { ui.live.textContent = text; };
  // YouTube keeps the pages you left in the document, hidden. Only the page on screen is edited.
  const onPage = (el) => !el.closest('ytd-page-manager > [hidden]');
  const partEls = (id) => (PARTS[id].dock ? [block(id)].filter(Boolean) : [...document.querySelectorAll(PARTS[id].sel)]).filter(onPage);

  // Labels what is on the page now. Pages load in pieces, so this runs again while the editor is open.
  function refresh() {
    if (!ui) return;
    const layout = current(), state = partsNow(), docking = usable();
    // What this video actually has: no playlist block without a playlist, no chat without a live chat.
    ui.present = new Set(IDS.filter((id) => {
      const el = docking && block(id);
      return el && !el.hidden && (el.hasAttribute('data-rn-hidden') || (el.firstElementChild && el.offsetHeight > 0));
    }));
    const hidden = [];
    for (const id of Object.keys(PARTS)) {
      const els = partEls(id).filter((el) => !PARTS[id].dock || ui.present.has(id) || !docking);
      if (els.length && (PARTS[id].dock ? docking && layout.hidden.includes(id) : state[id]?.h)) hidden.push(id);
      for (const el of els) {
        if (el.dataset.rnPart === id) continue;
        el.dataset.rnPart = id;
        if (!el.hasAttribute('tabindex')) { el.tabIndex = 0; el.dataset.rnTabbed = ''; }
        el.setAttribute('aria-roledescription', RN.t('arrangeTitle'));
      }
    }
    for (const zone of ZONES) {
      if (docking) zoneEl(zone)?.setAttribute('data-rn-zone', RN.t(`zone_${zone}`));
      else zoneEl(zone)?.removeAttribute('data-rn-zone');
    }
    const chips = hidden.map((id) => RN.h('button', { type: 'button', class: 'rn-button rn-button-small', 'data-part': id, onclick: () => hide(id, false) }, label(id)));
    ui.tray.hidden = !chips.length;
    ui.tray.replaceChildren(RN.h('span', {}, RN.t('arrangeHidden')), ...chips);
    ui.flip.hidden = !docking;
    ui.flip.setAttribute('aria-pressed', String(layout.flip));
    const using = RN.presetOf(RN.state.stored);
    for (const b of ui.presets.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.preset === using));
    ui.mine.hidden = using !== 'mine' && !RN.mineOf(RN.state.stored);
    drawChip();
  }

  // The small bar that follows the part under the pointer or with the focus.
  function setActive(el) {
    if (!ui || ui.active === el) return;
    ui.active?.removeAttribute('data-rn-active');
    ui.active = el;
    el?.setAttribute('data-rn-active', '');
    drawChip();
  }
  function drawChip() {
    const el = ui.active, id = el?.dataset.rnPart;
    if (!id) { ui.chip.hidden = true; return; }
    const kind = kindOf(id), s = partsNow()[id] || blank();
    ui.chipName.textContent = label(id);
    ui.chipSize.textContent = kind ? `${s.z}%` : '';
    ui.chipLayer.textContent = s.l || '';
    ui.chipLayer.title = RN.t('partLayer', { n: s.l });
    ui.forward.disabled = s.l >= 9;
    ui.backward.disabled = s.l <= 0;
    ui.smaller.disabled = !kind || s.z <= RANGE[kind][0];
    ui.bigger.disabled = !kind || s.z >= RANGE[kind][1];
    ui.hideBtn.disabled = PARTS[id].hide === false;
    ui.resetBtn.disabled = !s.x && !s.y && s.z === 100 && !s.l;
    ui.parentBtn.disabled = !el.parentElement?.closest('[data-rn-part]');
  }
  function follow() {
    if (!ui) return;
    const el = ui.active;
    if (el?.isConnected && el.getClientRects().length) {
      const r = el.getBoundingClientRect(), chip = ui.chip;
      chip.hidden = false;
      const w = chip.offsetWidth, h = chip.offsetHeight;
      // Above the part, below a small one near the top edge, otherwise just inside its top.
      let top = r.top - h - 2;
      if (top < 2) top = r.height < 160 && r.bottom + h + 2 < innerHeight ? r.bottom + 2 : Math.max(r.top, 2) + 2;
      top = Math.min(top, innerHeight - h - 2);
      const left = Math.min(Math.max(r.left, 2), innerWidth - w - 2);
      chip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    } else if (el) setActive(null);
    requestAnimationFrame(follow);
  }

  // Where a dragged block would dock: the column under the pointer, before the first block whose middle is below it.
  function locate(x, y, id) {
    const side = zoneEl('side').getBoundingClientRect();
    const zone = x >= side.left && x <= side.right ? 'side' : 'below';
    const box = zoneEl(zone).getBoundingClientRect();
    let before = null, line = null;
    for (const other of shown(current(), zone, id)) {
      const r = block(other).getBoundingClientRect();
      if (y < r.top + r.height / 2) { before = other; line ??= r.top - 7; break; }
      line = r.bottom + 5;
    }
    return { zone, before, top: line ?? box.top + 34, left: box.left, width: box.width };
  }
  // Zoom on the elements around a part scales every pixel inside them, a dragged distance included.
  const zoomAround = (el) => {
    let k = 1;
    for (let n = el.parentElement; n; n = n.parentElement) k *= parseFloat(getComputedStyle(n).zoom) || 1;
    return k;
  };

  const ours = (e) => e.composedPath().includes(ui.host);
  // While editing, the page is a picture of itself: nothing on it should open, play or navigate.
  function mute(e) {
    if (ours(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  // The part under the pointer. YouTube lays see-through layers over some of them, so look beneath when the top element is no part.
  function partAt(e) {
    const direct = e.target.closest?.('[data-rn-part]');
    if (direct) return direct;
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const part = el.closest('[data-rn-part]');
      if (part) return part;
    }
    return null;
  }
  // A part picked by a press or the keyboard stays picked while the pointer is on it or on its bar,
  // even when another part is drawn over it. Otherwise a part moved behind another could never be reached.
  function pin(el) {
    setActive(el);
    ui.pinned = el;
  }
  function onPinned(e) {
    const el = ui.pinned;
    if (!el || el !== ui.active || !el.isConnected) return false;
    const inside = (r) => e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6;
    return inside(el.getBoundingClientRect()) || inside(ui.chip.getBoundingClientRect());
  }
  function onOver(e) {
    if (ui.pressed || ui.dragging || ours(e)) return;
    const el = partAt(e);
    // A smaller part inside the picked one can still be reached by pointing at it.
    if (onPinned(e) && !(el && el !== ui.pinned && ui.pinned.contains(el))) return;
    ui.pinned = null;
    if (el) setActive(el);
  }
  function onDown(e) {
    if (ours(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const el = partAt(e);
    if (!el || e.button !== 0) return;
    pin(el);
    ui.pressed = true;
    el.focus({ preventScroll: true });
    const id = el.dataset.rnPart, from = { x: e.clientX, y: e.clientY };
    // Large blocks dock into a column. Holding Alt places them freely like everything else.
    const docking = PARTS[id].dock && !e.altKey && ui.present.has(id);
    const base = partsNow(), start = base[id] || blank(), around = zoomAround(el);
    let target = null, draft = null;
    const move = (ev) => {
      if (!ui.dragging && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 6) return;
      if (!ui.dragging) {
        ui.dragging = true;
        el.setAttribute('data-rn-dragging', '');
        if (docking) { ui.ghost.textContent = label(id); ui.ghost.hidden = false; }
      }
      if (docking) {
        ui.ghost.style.transform = `translate(${ev.clientX + 14}px, ${ev.clientY + 16}px)`;
        target = locate(ev.clientX, ev.clientY, id);
        Object.assign(ui.line.style, { top: `${target.top}px`, left: `${target.left}px`, width: `${target.width}px` });
        ui.line.hidden = false;
      } else {
        draft = { ...base, [id]: { ...start, x: Math.round(start.x + (ev.clientX - from.x) / around), y: Math.round(start.y + (ev.clientY - from.y) / around) } };
        paintParts(draft);
      }
    };
    const end = (ev) => {
      removeEventListener('pointermove', move, true);
      removeEventListener('pointerup', end, true);
      removeEventListener('pointercancel', end, true);
      el.removeAttribute('data-rn-dragging');
      if (!ui) return;
      const dragged = ui.dragging;
      ui.dragging = ui.pressed = false;
      ui.ghost.hidden = ui.line.hidden = true;
      if (!dragged) return;
      if (ev.type !== 'pointerup') paintParts();
      else if (docking && target) place(id, target.zone, target.before);
      else if (draft) commitParts(parseParts(packParts(draft)));
      if (el.isConnected) pin(el);
    };
    addEventListener('pointermove', move, true);
    addEventListener('pointerup', end, true);
    addEventListener('pointercancel', end, true);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return stop(); }
    if (ours(e)) return;
    const el = e.target.closest?.('[data-rn-part]');
    if (!el || e.altKey || e.ctrlKey || e.metaKey || e.target !== el) return;
    const id = el.dataset.rnPart, arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (arrow && PARTS[id].dock && !e.shiftKey && ui.present.has(id)) {
      const layout = current(), zone = layout.below.includes(id) ? 'below' : 'side';
      const list = shown(layout, zone), at = list.indexOf(id);
      if (e.key === 'ArrowUp' && at > 0) place(id, zone, list[at - 1]);
      else if (e.key === 'ArrowDown' && at < list.length - 1) place(id, zone, list[at + 2] || null);
      else if (arrow[0]) place(id, zone === 'below' ? 'side' : 'below', null);
    } else if (arrow) {
      // Blocks that dock use Shift for a free move; for the rest Shift is the fine step.
      const step = PARTS[id].dock || !e.shiftKey ? 10 : 1;
      nudge(id, arrow[0] * step, arrow[1] * step);
    } else if (e.key === '+' || e.key === '=') resize(id, 10);
    else if (e.key === '-' || e.key === '_') resize(id, -10);
    else if (e.key === ']') layer(id, 1);
    else if (e.key === '[') layer(id, -1);
    else if (e.key === '0') resetPart(id);
    else if (e.key === 'Delete' || e.key === 'Backspace') hide(id, true);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
    partEls(id)[0]?.focus({ preventScroll: true });
  }
  const onFocus = (e) => { if (e.target.dataset?.rnPart) pin(e.target); };
  const MUTED = ['click', 'dblclick', 'auxclick', 'mousedown', 'mouseup', 'contextmenu', 'submit'];

  function start() {
    if (ui) return true;
    if (!document.querySelector('ytd-app')) return false;
    RN.drawer?.close();
    if (!RN.pro()) {
      RN.toast(RN.t('proToast'), { label: RN.t('proUnlock'), run: () => chrome.runtime.sendMessage({ type: 'options', section: 'license' }) });
      return true;
    }
    const button = (key, run, extra = '') => RN.h('button', { type: 'button', class: `rn-button rn-button-small ${extra}`, onclick: run }, RN.t(key));
    const tool = (key, glyph, run) => RN.h('button', { type: 'button', class: 'rn-button', title: RN.t(key), 'aria-label': RN.t(key),
      onclick: () => { const id = ui.active?.dataset.rnPart; if (id) run(id, ui.active); } }, glyph);
    const flip = button('arrangeFlip', () => { const l = current(); l.flip = !l.flip; commit(l); });
    const tray = RN.h('div', { class: 'rn-tray', hidden: true });
    const pick = (id) => RN.h('button', { type: 'button', class: 'rn-button rn-button-small', 'data-preset': id, 'aria-pressed': 'false',
      title: RN.t(`presetHint_${id}`), onclick: () => usePreset(id) }, RN.t(`preset_${id}`));
    const mine = pick('mine');
    const presets = RN.h('div', { class: 'rn-arrange-presets', role: 'group', 'aria-label': RN.t('layoutPreset') },
      RN.h('span', {}, RN.t('layoutPreset')), ...RN.PRESETS.map((p) => pick(p.id)), mine);
    const live = RN.h('span', { class: 'rn-live', 'aria-live': 'polite' });
    const bar = RN.h('div', { class: 'rn-ui rn-arrange-bar', role: 'toolbar', 'aria-label': RN.t('arrangeTitle'), lang: RN.LOCALES[RN.locale] },
      RN.h('div', { class: 'rn-arrange-text' }, RN.h('strong', {}, RN.t('arrangeTitle')), RN.h('span', {}, RN.t('arrangeHint'))),
      tray, RN.h('div', { class: 'rn-arrange-actions' }, flip,
        button('arrangeReset', () => usePreset('default')), button('arrangeDone', stop, 'rn-button-primary')), presets, live);
    const chipName = RN.h('strong', {}), chipSize = RN.h('output', {}), chipLayer = RN.h('output', { class: 'rn-chip-layer' });
    const backward = tool('partBackward', RN.panelIcon('layerDown'), (id) => layer(id, -1)), forward = tool('partForward', RN.panelIcon('layerUp'), (id) => layer(id, 1));
    const smaller = tool('partSmaller', '−', (id) => resize(id, -10)), bigger = tool('partBigger', '+', (id) => resize(id, 10));
    const hideBtn = tool('arrangeHide', RN.panelIcon('close'), (id) => hide(id, true));
    const resetBtn = tool('partReset', RN.panelIcon('reset'), (id) => resetPart(id));
    const parentBtn = tool('partParent', '↑', (id, el) => { const up = el.parentElement?.closest('[data-rn-part]'); if (up) { pin(up); up.focus({ preventScroll: true }); } });
    const chip = RN.h('div', { class: 'rn-ui rn-chip', role: 'toolbar', hidden: true, lang: RN.LOCALES[RN.locale] }, chipName, smaller, chipSize, bigger,
      RN.h('span', { class: 'rn-chip-gap' }), backward, chipLayer, forward, RN.h('span', { class: 'rn-chip-gap' }), hideBtn, resetBtn, parentBtn);
    for (const box of [bar, chip]) {
      box.dataset.rnTheme = RN.state.settings.theme;
      RN.paintTheme(box, RN.state.settings);
    }
    const host = RN.h('div', { class: 'rn-arrange-host' });
    host.attachShadow({ mode: 'open' }).append(RN.h('style', {}, RN.PANEL_CSS + BAR_CSS), bar, chip);
    for (const type of ['keydown', 'keypress', 'keyup']) host.addEventListener(type, (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
    const ghost = RN.h('div', { class: 'rn-ghost', hidden: true });
    const line = RN.h('div', { class: 'rn-drop', hidden: true });
    document.documentElement.append(host, ghost, line);
    ui = { host, ghost, line, tray, flip, live, presets, mine, chip, chipName, chipSize, chipLayer, smaller, bigger, forward, backward, hideBtn, resetBtn, parentBtn, present: new Set(), active: null, pinned: null, pressed: false, dragging: false };
    RN.flag('arrange', true);
    refresh();
    ui.timer = setInterval(refresh, 1500);
    requestAnimationFrame(follow);
    addEventListener('pointerdown', onDown, true);
    addEventListener('pointermove', onOver, true);
    addEventListener('keydown', onKey, true);
    addEventListener('focusin', onFocus, true);
    for (const type of MUTED) addEventListener(type, mute, true);
    return true;
  }

  function stop() {
    if (!ui) return true;
    removeEventListener('pointerdown', onDown, true);
    removeEventListener('pointermove', onOver, true);
    removeEventListener('keydown', onKey, true);
    removeEventListener('focusin', onFocus, true);
    for (const type of MUTED) removeEventListener(type, mute, true);
    clearInterval(ui.timer);
    RN.flag('arrange', false);
    for (const el of document.querySelectorAll('[data-rn-part]')) {
      if (el.hasAttribute('data-rn-tabbed')) el.removeAttribute('tabindex');
      for (const name of ['data-rn-part', 'data-rn-tabbed', 'data-rn-active', 'data-rn-dragging', 'aria-roledescription']) el.removeAttribute(name);
    }
    for (const el of document.querySelectorAll('[data-rn-zone]')) el.removeAttribute('data-rn-zone');
    ui.host.remove(); ui.ghost.remove(); ui.line.remove();
    ui = null;
    paintParts();
    return true;
  }

  const BAR_CSS = `
.rn-arrange-bar { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
  inline-size: max-content; max-inline-size: min(980px, calc(100vw - 32px)); padding: 12px 14px 12px 20px;
  border: 1px solid var(--accent-line); border-radius: 16px; background: var(--bg); box-shadow: 0 18px 50px #000a; }
.rn-arrange-text { display: grid; gap: 2px; flex: 1 1 280px; min-inline-size: 0; }
.rn-arrange-text strong { font: 600 18px/1.2 var(--display-face); }
.rn-arrange-text span { color: var(--muted); font-size: 12.5px; }
.rn-arrange-actions { display: flex; flex: none; gap: 8px; margin-inline-start: auto; }
.rn-arrange-actions [hidden] { display: none; }
.rn-arrange-presets { display: flex; flex: 1 1 100%; flex-wrap: wrap; align-items: center; gap: 6px; padding-block-start: 10px; border-block-start: 1px solid var(--line);
  color: var(--muted); font-size: 12.5px; }
.rn-arrange-presets span { margin-inline-end: 4px; }
.rn-arrange-presets [hidden] { display: none; }
.rn-tray { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--muted); font-size: 12.5px; }
.rn-ui .rn-button[aria-pressed=true] { border-color: var(--accent); color: var(--accent); }
.rn-live { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
.rn-ui.rn-chip { position: fixed; left: 0; top: 0; display: flex; align-items: center; gap: 4px; inline-size: max-content; padding: 4px 5px 4px 10px;
  border: 1px solid var(--accent-line); border-radius: 10px; background: var(--bg); color: var(--text); box-shadow: 0 6px 20px #0009; font-size: 12.5px; white-space: nowrap; }
.rn-ui.rn-chip[hidden] { display: none; }
.rn-chip strong { max-inline-size: 190px; margin-inline-end: 4px; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
.rn-chip output { min-inline-size: 40px; text-align: center; font-variant-numeric: tabular-nums; color: var(--muted); }
.rn-chip output:empty { display: none; }
.rn-chip output.rn-chip-layer { min-inline-size: 14px; }
.rn-chip-gap { inline-size: 1px; block-size: 18px; margin-inline: 3px; background: var(--line); }
.rn-ui.rn-chip .rn-button { inline-size: 26px; min-block-size: 26px; padding: 0; border-radius: 7px; font-size: 16px; line-height: 1; }
.rn-ui.rn-chip .rn-button:disabled { opacity: .35; cursor: default; }
.rn-chip .rn-icon { inline-size: 14px; block-size: 14px; }
`;

  // Runs before YouTube's own resize handling: hand the blocks back before it rearranges them for one column.
  let settle;
  addEventListener('resize', () => {
    if (innerWidth < WIDE) { restore(); RN.flag('flip', false); RN.flag('side-empty', false); }
    clearTimeout(settle);
    settle = setTimeout(() => { apply(); refresh(); }, 250);
  }, true);
  document.addEventListener('yt-navigate-finish', () => setTimeout(refresh, 400));

  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg?.type === 'arrange') reply({ ok: start() });
  });

  RN.modules.push({
    init() { paintParts(); },
    ready() { apply(); setTimeout(apply, 1500); }, // some blocks arrive a moment after the player
    change(keys) {
      if (keys.includes('layout')) apply();
      if (keys.includes('parts') && !ui?.dragging) paintParts();
      if (keys.includes('layout') || keys.includes('parts')) refresh();
    },
    keys: { KeyE: () => (ui ? stop() : start()) },
  });
  return { start, stop, parse, isDefault, parseParts };
})();

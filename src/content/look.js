// The theme on YouTube itself, the wallpaper, and the home grid.
// Everything visual is CSS behind flags and variables on <html>; see content.css.
RN.modules.push((() => {
  const root = document.documentElement;
  const KEYS = ['ytTheme', 'ytPanels', 'ytWall', 'ytWallDim', 'wallImage', 'theme', 'customBg', 'customAccent', 'gridCols'];
  const VARS = ['bg', 'surface', 'accent', 'text', 'dim', 'horizon'];
  let ownSource = '', ownUrl = '';

  function paint(look) {
    RN.flag('yt-theme', look.on);
    RN.flag('yt-light', look.on && look.light);
    RN.flag('yt-panels', look.on && look.panels);
    RN.flag('yt-mono', look.on && look.mono);
    RN.flag('yt-deco', look.on && look.panels && !!look.deco);
    if (look.on && look.panels && look.deco) root.style.setProperty('--rn-t-deco', `url("${look.deco}")`);
    else root.style.removeProperty('--rn-t-deco');
    for (const name of VARS) {
      if (look.on) root.style.setProperty(`--rn-t-${name}`, look[name]);
      else root.style.removeProperty(`--rn-t-${name}`);
    }
    if (look.on && look.art) root.style.setProperty('--rn-t-art', `url("${look.art}")`);
    else root.style.removeProperty('--rn-t-art');
    RN.flag('grid', !!look.grid);
    if (look.grid) root.style.setProperty('--rn-grid', look.grid);
    else root.style.removeProperty('--rn-grid');
  }

  function wallpaper(url, kind) {
    if (url) {
      root.style.setProperty('--rn-t-wall', `url("${url}")`);
      root.dataset.rnYtWall = kind;
    } else {
      root.style.removeProperty('--rn-t-wall');
      delete root.dataset.rnYtWall;
    }
  }

  // The user's picture is stored as a data URL; the page gets a short blob address instead.
  async function ownWallpaper(source) {
    if (source !== ownSource) {
      if (ownUrl) URL.revokeObjectURL(ownUrl);
      ownSource = source;
      ownUrl = URL.createObjectURL(await (await fetch(source)).blob());
    }
    return ownUrl;
  }

  // ---- recolouring YouTube's palette
  // YouTube names its colour variables differently from build to build, so nothing here goes by name.
  // Every variable its dark palette defines is read from the stylesheets and mapped by what the colour is:
  // greys land on the theme's background-to-text ramp, YouTube's blues become the accent, the rest stay.
  const parseColor = (text) => {
    const v = text.trim().toLowerCase();
    let m = v.match(/^#([0-9a-f]{3,8})$/);
    if (m && [3, 4, 6, 8].includes(m[1].length)) {
      const h = m[1].length < 6 ? [...m[1]].map((c) => c + c).join('') : m[1];
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 };
    }
    m = v.match(/^(rgb|hsl)a?\(([^()]+)\)$/);
    if (!m) return null;
    const n = m[2].split(/[\s,/]+/).filter(Boolean).map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)));
    if (n.length < 3 || n.some(Number.isNaN)) return null;
    const a = n[3] ?? 1;
    if (m[1] === 'rgb') return { r: n[0], g: n[1], b: n[2], a };
    const [h, s, l] = [((n[0] % 360) + 360) % 360, n[1], n[2]];
    const f = (k) => { const x = (k + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(x - 3, 9 - x, 1))); };
    return { r: f(0), g: f(8), b: f(4), a };
  };
  const withAlpha = (hex, a) => (a >= 1 ? hex : `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ')} / ${+a.toFixed(3)})`);
  function recolor(c, p) {
    const max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b);
    const luma = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
    if (max - min < 14) {
      if (c.a < 1) return luma > 0.5 ? withAlpha(p.text, c.a) : null; // a light veil takes the text colour; dark scrims stay
      if (luma < 0.03 || luma > 0.97) return null; // true black and white stay
      if (luma <= 0.06) return p.bg;
      if (luma <= 0.13) return RN.mix(p.bg, p.surface, (luma - 0.06) / 0.07);
      return RN.mix(p.surface, p.text, Math.min(1, (luma - 0.13) / 0.815));
    }
    let hue = max === c.r ? ((c.g - c.b) / (max - min)) % 6 : max === c.g ? (c.b - c.r) / (max - min) + 2 : (c.r - c.g) / (max - min) + 4;
    hue = (hue * 60 + 360) % 360;
    if (hue < 195 || hue > 235) return null; // reds, greens and yellows carry meaning; leave them
    const light = (max + min) / 510;
    return withAlpha(light < 0.62 ? RN.mix(p.accent, p.bg, Math.min(0.85, (0.62 - light) / 0.62)) : RN.mix(p.accent, p.text, Math.min(1, (light - 0.62) / 0.38)), c.a);
  }

  const isDarkScope = (selector) => selector.split(',').some((part) => /^(html)?\[dark\]$/.test(part.trim()));
  function readPalette() {
    const found = new Map();
    const walk = (rules) => {
      for (const rule of rules) {
        if (rule.cssRules?.length && !rule.style) { walk(rule.cssRules); continue; }
        if (!rule.style || !rule.selectorText || !rule.selectorText.includes('[dark]') || !isDarkScope(rule.selectorText)) continue;
        for (const name of rule.style) if (name.startsWith('--')) found.set(name, rule.style.getPropertyValue(name));
      }
    };
    for (const sheet of document.styleSheets) {
      if (sheet.ownerNode === tokens) continue;
      try { walk(sheet.cssRules); } catch { /* a stylesheet from another origin */ }
    }
    return found;
  }

  const tokens = RN.h('style', { id: 'rn-yt-tokens' });
  let scanTimer;
  function recolorPage() {
    const s = RN.state.settings;
    if (!s.ytTheme) { tokens.remove(); return; }
    const p = RN.palette(s);
    const lines = [];
    const palette = readPalette();
    for (const [name, value] of palette) {
      const color = parseColor(value);
      const mapped = color && recolor(color, p);
      if (mapped) lines.push(`${name}:${mapped}!important`);
    }
    if (!lines.length) return; // stylesheets not in yet: keep what the last page load left
    const css = `html:root[data-rn-yt-theme],html:root[data-rn-yt-theme] [dark]{${lines.join(';')}}`;
    if (tokens.textContent !== css) tokens.textContent = css;
    if (!tokens.isConnected) root.append(tokens);
    try { localStorage.setItem('rn-look-css', css); } catch { /* storage may be blocked */ }
  }
  // YouTube adds stylesheets as it goes, so look again whenever one arrives.
  const rescan = () => { clearTimeout(scanTimer); scanTimer = setTimeout(recolorPage, 120); };
  const watchHead = () => {
    rescan();
    new MutationObserver((records) => {
      if (records.some((r) => [...r.addedNodes].some((n) => n.nodeName === 'STYLE' || n.nodeName === 'LINK'))) rescan();
    }).observe(document.head, { childList: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchHead, { once: true });
  else watchHead();
  addEventListener('load', rescan);
  document.addEventListener('yt-navigate-finish', rescan);

  async function apply() {
    const s = RN.state.settings;
    const theme = RN.THEMES[s.theme] || RN.THEMES.noir;
    const p = RN.palette(s);
    const art = theme.custom ? '' : chrome.runtime.getURL(`src/ui/themes/${s.theme}.jpg`);
    const look = { on: s.ytTheme, panels: s.ytPanels, light: p.light, mono: s.theme === 'noir', art,
      deco: theme.deco ? chrome.runtime.getURL(`src/ui/themes/deco/${s.theme}.svg`) : '',
      bg: p.bg, surface: p.surface, accent: p.accent, text: p.text, dim: `${s.ytWallDim}%`, horizon: theme.horizon,
      grid: s.gridCols === 'auto' ? '' : s.gridCols };
    paint(look);
    recolorPage();
    // A copy for the next page load, which paints before extension storage can answer.
    try { localStorage.setItem('rn-look', JSON.stringify(look)); } catch { /* storage may be blocked */ }

    const own = s.ytWall === 'own' && s.wallImage;
    if (!s.ytTheme || s.ytWall === 'off' || (!own && !art)) return wallpaper('');
    if (!own) return wallpaper(art, 'art');
    const source = s.wallImage;
    const url = await ownWallpaper(source).catch(() => '');
    if (RN.state.settings.wallImage === source && RN.state.settings.ytWall === 'own' && RN.state.settings.ytTheme) wallpaper(url || art, url ? 'own' : 'art');
  }

  try {
    const cached = JSON.parse(localStorage.getItem('rn-look'));
    if (cached && typeof cached === 'object') paint(cached);
    const css = cached?.on && localStorage.getItem('rn-look-css');
    if (css) { tokens.textContent = css; root.append(tokens); }
  } catch { /* nothing cached yet */ }

  return {
    init: apply,
    change(keys) { if (keys.some((key) => KEYS.includes(key))) apply(); },
  };
})());

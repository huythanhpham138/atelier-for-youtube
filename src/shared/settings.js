// Settings schema. Defaults, the settings UI and import validation all derive from it.
var RN = globalThis.RN || (globalThis.RN = {});

RN.THEMES = {
  noir:   { name: 'Noir',   bg: '#0c0c0c', surface: '#181818', accent: '#f3f3f3', horizon: '34%', fx: ['petals', '#f2f2f2', '#cfcfcf', '#ffffff'], sound: 'lake' },
  sakura: { name: 'Sakura', bg: '#180e19', surface: '#291829', accent: '#ffaacb', horizon: '40%', fx: ['petals', '#ffb7cf', '#ff8fb3', '#ffd9e6'], sound: 'chimes' },
  ocean:  { name: 'Ocean',  bg: '#061322', surface: '#0c2239', accent: '#72dcff', horizon: '36%', fx: ['bubbles', '#9fe8ff', '#72dcff', '#d9f6ff'], sound: 'sea' },
  dune:   { name: 'Dune',   bg: '#190e09', surface: '#2b1b12', accent: '#ffbd71', horizon: '41%', fx: ['dust', '#ffd9a0', '#ffbd71', '#fff0d2'], sound: 'desert' },
  aurora: { name: 'Aurora', bg: '#051814', surface: '#0d2926', accent: '#7bf6c3', horizon: '42%', fx: ['fireflies', '#7bf6c3', '#b9ffe3', '#9be7ff'], sound: 'arctic' },
  luna:   { name: 'Luna',   bg: '#100d20', surface: '#211b37', accent: '#d0abff', horizon: '34%', fx: ['stars', '#ffffff', '#e3ccff', '#d0abff'], sound: 'space' },
  // Vietnam's seasons and days. Their names are translated (theme_<key>). deco: a corner ornament in
  // src/ui/themes/deco/ for the panels wrapped around the parts of YouTube.
  // fx: the moving effect drawn by content/fx.js, its kind and then its colours.
  xuan:      { name: 'Xuân',       group: 'season', deco: true, bg: '#0c1a14', surface: '#172b22', accent: '#ffa8ba', horizon: '60%', fx: ['petals', '#ffb3c6', '#ff8fab', '#ffd6e0'], sound: 'birds' },
  ha:        { name: 'Hạ',         group: 'season', deco: true, bg: '#06181d', surface: '#0e2a31', accent: '#ff8a66', horizon: '62%', fx: ['fireflies', '#ffe98a', '#ffd166', '#fff3c4'], sound: 'cicadas' },
  thu:       { name: 'Thu',        group: 'season', deco: true, bg: '#171106', surface: '#2a2010', accent: '#f6c544', horizon: '66%', fx: ['leaves', '#f4c430', '#e8a020', '#ffd75e', '#d9822b'], sound: 'leaves' },
  dong:      { name: 'Đông',       group: 'season', deco: true, bg: '#0b1117', surface: '#17222c', accent: '#bcd9ee', horizon: '78%', fx: ['rain', '#dcebf5'], sound: 'rain' },
  tet:       { name: 'Tết',        group: 'day',    deco: true, bg: '#1c0608', surface: '#33100f', accent: '#ffd166', horizon: '18%', fx: ['fireworks', '#ffd166', '#ff5c7a', '#ff6b4a', '#fff1a8', '#7dffc0', '#c9a0ff'], sound: 'fireworks' },
  trungthu:  { name: 'Trung Thu',  group: 'day',    deco: true, bg: '#080b1e', surface: '#151a3c', accent: '#ffbe55', horizon: '34%', fx: ['lanterns', '#ffb347', '#ff9a3c', '#ffc766'], sound: 'drums' },
  quockhanh: { name: 'Quốc khánh', group: 'day',    deco: true, bg: '#220608', surface: '#3d0d10', accent: '#ffe14d', horizon: '42%', fx: ['fireworks', '#ffe14d', '#ff4b3a', '#fff1a8', '#ff8a3c', '#ffffff'], sound: 'fireworks' },
  noel:      { name: 'Giáng sinh', group: 'day',    deco: true, bg: '#05130e', surface: '#0d271d', accent: '#ff8a80', horizon: '78%', fx: ['snow', '#ffffff', '#eaf6ff'], sound: 'bells' },
  // Colours come from the customBg and customAccent settings; these are only the starting point.
  custom: { name: 'Custom', bg: '#101418', surface: '#1b2129', accent: '#7ad7ff', horizon: '50%', custom: true, fx: ['fireflies'], sound: 'night' }, // drawn in the chosen accent colour
};

RN.SCHEMA = [
  { id: 'ads', items: [
    { key: 'blockAds', type: 'toggle', def: false },
    { key: 'hideFeedAds', type: 'toggle', def: true },
    { key: 'adAssist', type: 'toggle', def: false },
  ] },
  { id: 'theme', optionsOnly: true, items: [
    { key: 'theme', type: 'select', def: 'noir', options: Object.keys(RN.THEMES), watch: ['themeAuto'] },
    { key: 'themeAuto', type: 'toggle', def: false },
  ] },
  { id: 'glow', items: [
    { key: 'glowOn', type: 'toggle', def: true },
    { key: 'glowPreset', type: 'select', def: 'hall', options: ['soft', 'hall', 'wide', 'vivid', 'ink', 'midnight'] },
    { key: 'glowArea', type: 'select', def: 'around', options: ['around', 'sides', 'room', 'wall'] },
    { key: 'glowReach', type: 'range', def: 100, min: 40, max: 200, step: 10, unit: '%' },
    { key: 'glowCrop', type: 'toggle', def: true },
    { key: 'glowTheater', type: 'toggle', def: false },
    { key: 'dimPage', type: 'toggle', def: false },
  ] },
  { id: 'look', pro: true, items: [
    { key: 'ytTheme', type: 'toggle', def: false },
    { key: 'ytPanels', type: 'toggle', def: true, needs: 'ytTheme' },
    { key: 'ytWall', type: 'select', def: 'art', options: ['off', 'art', 'own'], needs: 'ytTheme' },
    { key: 'ytWallDim', type: 'range', def: 60, min: 20, max: 90, step: 5, unit: '%', needs: 'ytTheme' },
    { key: 'ytFx', type: 'toggle', def: true, needs: 'ytTheme' },
    { key: 'ytFxAmount', type: 'range', def: 60, min: 20, max: 100, step: 20, unit: '%', needs: 'ytTheme' },
    { key: 'ytFxSound', type: 'toggle', def: true, needs: 'ytFx' },
    { key: 'ytFxVolume', type: 'range', def: 40, min: 10, max: 100, step: 10, unit: '%', needs: 'ytFxSound' },
    { key: 'wallImage', type: 'image', def: '', max: 3500000 },
    { key: 'customBg', type: 'color', def: '#101418' },
    { key: 'customAccent', type: 'color', def: '#7ad7ff' },
    { key: 'gridCols', type: 'select', def: 'auto', options: ['auto', '1', '2', '3', '4', '5', '6'], labels: 'plain' },
    { key: 'layoutPreset', type: 'presets', watch: ['layout', 'parts', 'layoutMine'] },
    { key: 'arrange', type: 'action' },
  ] },
  { id: 'subs', items: [
    { key: 'subsOn', type: 'toggle', def: false },
    { key: 'subsLang', type: 'select', def: 'vi', options: ['vi', 'en', 'ja', 'ko', 'zh-Hans', 'zh-Hant', 'fr', 'de', 'es', 'pt', 'ru', 'th', 'id', 'it'], labels: 'lang' },
    { key: 'subsStyle', type: 'select', def: 'plate', options: ['plate', 'outline', 'paper', 'contrast'] },
    { key: 'subsSize', type: 'range', def: 100, min: 70, max: 160, step: 10, unit: '%' },
    { key: 'subsBlur', type: 'toggle', def: false },
    { key: 'subsHoverPause', type: 'toggle', def: false },
    { key: 'subsStepPause', type: 'toggle', def: false },
  ] },
  { id: 'listen', items: [
    { key: 'listenAuto', type: 'toggle', def: false },
    { key: 'listenSaveData', type: 'toggle', def: true },
    { key: 'lyrics', type: 'toggle', def: false },
    { key: 'speedMusic', type: 'range', def: 1, min: 0.5, max: 2, step: 0.05, unit: '×' },
    { key: 'speedPodcast', type: 'range', def: 1, min: 0.5, max: 3, step: 0.05, unit: '×' },
  ] },
  { id: 'play', items: [
    { key: 'quality', type: 'select', def: 'auto', options: ['auto', 'max', 'hd2160', 'hd1440', 'hd1080', 'hd720'] },
    { key: 'speed', type: 'range', def: 1, min: 0.25, max: 4, step: 0.05, unit: '×' },
    { key: 'boost', type: 'range', def: 100, min: 100, max: 300, step: 10, unit: '%' },
    { key: 'level', type: 'toggle', def: false },
    { key: 'playerButtons', type: 'toggle', def: true },
    { key: 'antiIdle', type: 'toggle', def: true },
  ] },
  { id: 'clean', items: [
    { key: 'hideShorts', type: 'toggle', def: false },
    { key: 'hideEnd', type: 'toggle', def: false },
    { key: 'focus', type: 'toggle', def: false },
    { key: 'dislikes', type: 'toggle', def: false },
  ] },
  { id: 'skip', items: [
    { key: 'skipOn', type: 'toggle', def: false },
    { key: 'skip_sponsor', type: 'toggle', def: true, needs: 'skipOn' },
    { key: 'skip_selfpromo', type: 'toggle', def: true, needs: 'skipOn' },
    { key: 'skip_interaction', type: 'toggle', def: true, needs: 'skipOn' },
    { key: 'skip_intro', type: 'toggle', def: false, needs: 'skipOn' },
    { key: 'skip_outro', type: 'toggle', def: false, needs: 'skipOn' },
    { key: 'skip_filler', type: 'toggle', def: false, needs: 'skipOn' },
    { key: 'skip_music_offtopic', type: 'toggle', def: false, needs: 'skipOn' },
    { key: 'allowlist', type: 'text', def: '' },
  ] },
  { id: 'app', optionsOnly: true, items: [
    { key: 'uiLang', type: 'select', def: 'auto', options: ['auto', 'vi', 'en', 'ja', 'ko', 'zh-Hans', 'zh-Hant', 'fr', 'de', 'es', 'pt', 'ru', 'th', 'id', 'it'], labels: 'lang' },
  ] },
];

// Match the light spread in the player and its miniature preview.
const glowPresets = {
  soft:   { blur: 60, sat: 1.0, light: 0.8, alpha: 0.5 },
  hall:   { blur: 70, sat: 1.35, light: 1.0, alpha: 0.75 },
  wide:   { blur: 110, sat: 1.4, light: 1.0, alpha: 0.8 },
  ink:    { blur: 45, sat: 1.6, light: 0.7, alpha: 0.85 },
  vivid:  { blur: 50, sat: 1.9, light: 1.15, alpha: 0.95 },
  midnight: { blur: 90, sat: 1.1, light: 0.5, alpha: 0.7 },
};
const glowAreas = {
  around: [0.12, 0.16, 1], sides: [0.3, 0, 1], room: [0.7, 0.9, 1.6], wall: [0.02, 0.03, 0.4],
};

RN.styleGlow = (layer, settings, scale, inner = false) => {
  const preset = glowPresets[settings.glowPreset];
  const reach = settings.glowReach / 100;
  const [x, y, softness] = glowAreas[settings.glowArea];
  const blur = Math.round(preset.blur * reach * scale * (inner ? 1 : softness));
  layer.style.filter = `blur(${blur}px) saturate(${preset.sat}) brightness(${preset.light})`;
  layer.style.opacity = preset.alpha;
  if (!inner) layer.style.transform = `scale(${1 + x * reach}, ${1 + y * reach})`;
};

// Stored like any setting but edited on the page itself: where the watch-page blocks dock, and each part's position, size and visibility.
// layoutMine keeps the arrangement the user made by hand while a ready-made one is in use.
RN.HIDDEN = [{ key: 'layout', type: 'data', def: '', max: 2000, pro: true }, { key: 'parts', type: 'data', def: '', max: 6000, pro: true },
  { key: 'layoutMine', type: 'data', def: '', max: 8200, pro: true }];

// Ready-made arrangements. Each one is a whole arrangement: what it does not mention stays as YouTube has it.
// They only dock, hide and flip, nothing is placed by pixels, so they fit any window. Written the way the editor
// saves (see arrange.js), which is how the one in use is recognised. art: the page its small picture shows.
RN.PRESETS = [
  { id: 'cinema', art: 'watch', layout: { below: ['info', 'playlist', 'chat', 'comments', 'related'], side: [], hidden: [], flip: false }, parts: {} },
  { id: 'focus', art: 'watch', layout: { below: ['info', 'playlist', 'chat', 'comments'], side: ['related'], hidden: ['comments', 'related'], flip: false },
    parts: { chips: [0, 0, 100, 1], shelves: [0, 0, 100, 1] } },
  { id: 'discuss', art: 'watch', layout: { below: ['info', 'related'], side: ['chat', 'playlist', 'comments'], hidden: [], flip: false }, parts: {} },
  { id: 'mirror', art: 'watch', layout: { below: ['info', 'comments'], side: ['chat', 'playlist', 'related'], hidden: [], flip: true }, parts: {} },
  { id: 'minimal', art: 'home', layout: null, parts: { guide: [0, 0, 100, 1], miniGuide: [0, 0, 100, 1], chips: [0, 0, 100, 1], shelves: [0, 0, 100, 1] } },
];
RN.presetText = (preset) => ({ layout: preset.layout ? JSON.stringify(preset.layout) : '',
  parts: Object.keys(preset.parts).length ? JSON.stringify(preset.parts) : '' });
// Which arrangement the settings hold: 'default' (YouTube's own), a preset id, or 'mine'.
RN.presetOf = (settings) => {
  if (!settings.layout && !settings.parts) return 'default';
  return RN.PRESETS.find((preset) => {
    const text = RN.presetText(preset);
    return text.layout === settings.layout && text.parts === settings.parts;
  })?.id || 'mine';
};
RN.mineOf = (settings) => {
  try {
    const kept = JSON.parse(settings.layoutMine);
    if (typeof kept.layout === 'string' && typeof kept.parts === 'string' && (kept.layout || kept.parts)) return { layout: kept.layout, parts: kept.parts };
  } catch { /* nothing kept */ }
  return null;
};
// The settings to save for switching to an arrangement, or null when there is nothing to do.
// Leaving a hand-made arrangement keeps it, so it can be picked again as 'mine'.
RN.presetPatch = (id, settings) => {
  const now = RN.presetOf(settings);
  if (id === now) return null;
  const preset = RN.PRESETS.find((p) => p.id === id);
  const patch = id === 'mine' ? RN.mineOf(settings) : id === 'default' ? { layout: '', parts: '' } : preset && RN.presetText(preset);
  if (!patch) return null;
  if (now === 'mine') patch.layoutMine = JSON.stringify({ layout: settings.layout, parts: settings.parts });
  return patch;
};
// An item without a default (a button) has nothing to store.
RN.ITEMS = Object.fromEntries([...RN.SCHEMA.flatMap((s) => s.items), ...RN.HIDDEN].filter((i) => 'def' in i).map((i) => [i.key, i]));
RN.DEFAULTS = Object.fromEntries(Object.values(RN.ITEMS).map((i) => [i.key, i.def]));

// What the paid version adds. Without it these settings stay saved but act as their defaults.
RN.PRO_KEYS = [...RN.SCHEMA.filter((s) => s.pro).flatMap((s) => s.items), ...RN.HIDDEN.filter((i) => i.pro)].filter((i) => 'def' in i).map((i) => i.key);
RN.gate = (settings, pro) => {
  const out = { ...settings };
  if (!pro) {
    for (const key of RN.PRO_KEYS) out[key] = RN.DEFAULTS[key];
    if (RN.THEMES[out.theme]?.custom) out.theme = RN.DEFAULTS.theme;
  }
  // "Follow the calendar" picks the theme; the one chosen by hand stays saved for when it is switched off.
  if (out.themeAuto) out.theme = RN.themeOfDay();
  return out;
};

// The theme that fits a date in Vietnam: a holiday during its days, otherwise the season as the north counts it.
// Tet and Mid-Autumn follow the lunar calendar, read from the browser's own; around a new moon near midnight that
// can be a day off, which these week-long spans absorb.
RN.themeOfDay = (now = new Date()) => {
  const read = (calendar) => {
    try {
      const parts = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { timeZone: 'Asia/Ho_Chi_Minh', month: 'numeric', day: 'numeric' }).formatToParts(now);
      const month = parts.find((part) => part.type === 'month').value;
      return { month: parseInt(month, 10), day: +parts.find((part) => part.type === 'day').value, leap: /\D/.test(month) };
    } catch { return { month: 0, day: 0, leap: false }; }
  };
  const solar = read('gregory'), lunar = read('chinese');
  const m = solar.month, d = solar.day;
  if (!lunar.leap && ((lunar.month === 12 && lunar.day >= 23) || (lunar.month === 1 && lunar.day <= 10))) return 'tet'; // from the Kitchen Gods' day
  if ((m === 8 && d >= 28) || (m === 9 && d <= 3)) return 'quockhanh';
  if (!lunar.leap && lunar.month === 8 && lunar.day >= 8 && lunar.day <= 16) return 'trungthu';
  if (m === 12 && d >= 15 && d <= 25) return 'noel';
  return m >= 2 && m <= 4 ? 'xuan' : m >= 5 && m <= 7 ? 'ha' : m >= 8 && m <= 10 ? 'thu' : 'dong';
};
RN.themeName = (key) => { const theme = RN.THEMES[key]; return theme.custom || theme.group ? RN.t(`theme_${key}`) : theme.name; };
RN.LICENSE_KEYS = ['license', 'trialStart'];
RN.loadLicense = async () => {
  if (!RN.SHOP.productIds.length) return RN.licenseState();
  const { license, trialStart } = await chrome.storage.local.get({ license: null, trialStart: null });
  return RN.licenseState(license, trialStart);
};

RN.validSetting = (key, value) => {
  const item = RN.ITEMS[key];
  if (!item) return false;
  if (item.type === 'toggle') return typeof value === 'boolean';
  if (item.type === 'select') return item.options.includes(value);
  if (item.type === 'range') return typeof value === 'number' && value >= item.min && value <= item.max;
  if (item.type === 'color') return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  if (item.type === 'image') return typeof value === 'string' && value.length <= item.max && (!value || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value));
  if (item.type === 'data') return typeof value === 'string' && value.length <= item.max;
  return typeof value === 'string' && value.length <= 20000;
};

RN.loadSettings = async () => {
  const stored = await chrome.storage.local.get(Object.keys(RN.DEFAULTS));
  const out = { ...RN.DEFAULTS };
  for (const [k, v] of Object.entries(stored)) if (RN.validSetting(k, v)) out[k] = v;
  RN.setLocale(out.uiLang);
  return out;
};
RN.save = (patch) => chrome.storage.local.set(patch);

// The colours of the chosen theme, for the panels and for YouTube itself.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
RN.mix = (a, b, t) => '#' + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');
RN.palette = (settings) => {
  const theme = RN.THEMES[settings.theme] || RN.THEMES.noir;
  if (!theme.custom) return { bg: theme.bg, surface: theme.surface, accent: theme.accent, text: RN.mix('#ffffff', theme.accent, 0.15), light: false };
  const bg = settings.customBg;
  const luma = (hex) => { const [r, g, b] = rgb(hex); return (r * 299 + g * 587 + b * 114) / 1000; };
  const light = luma(bg) > 150;
  // Links and switches use the accent, so keep it apart from the background the user picked.
  let accent = settings.customAccent;
  for (let i = 0; i < 4 && Math.abs(luma(accent) - luma(bg)) < 80; i++) accent = RN.mix(accent, light ? '#000000' : '#ffffff', 0.3);
  return { bg, accent, light, surface: RN.mix(bg, light ? '#000000' : '#ffffff', 0.07), text: light ? '#14161a' : RN.mix('#ffffff', accent, 0.12) };
};

// Tiny DOM builder. Text always goes in as text nodes, never as HTML.
RN.h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  RN.assign(el, props, kids);
  return el;
};
RN.svg = (tag, props = {}, ...kids) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  RN.assign(el, props, kids);
  return el;
};
RN.assign = (el, props, kids) => {
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
};

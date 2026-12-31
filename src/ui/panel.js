// Shared controls and styling for the popup, drawer, and options page.
RN.PANEL_CSS = `
:host { all: initial; }
${Object.entries(RN.THEMES).map(([key, theme]) => `
[data-rn-theme="${key}"] {
  --bg: ${theme.bg};
  --surface: ${theme.surface};
  --accent: ${theme.accent};
  --art: ${theme.custom ? 'linear-gradient(135deg, var(--accent), var(--bg) 78%)' : `url("${chrome.runtime.getURL('src/ui/themes/' + key + '.jpg')}")`};
  --horizon: ${theme.horizon};
}`).join('')}
.rn-ui {
  --surface-hover: color-mix(in srgb, var(--surface), var(--accent) 9%);
  --line: color-mix(in srgb, var(--surface), var(--accent) 13%);
  --text: color-mix(in srgb, white, var(--accent) 15%);
  --muted: color-mix(in srgb, var(--text), var(--surface) 30%);
  --accent-hover: color-mix(in srgb, var(--accent), var(--bg) 12%);
  --accent-text: var(--bg);
  --accent-surface: color-mix(in srgb, var(--surface), var(--accent) 10%);
  --accent-line: color-mix(in srgb, var(--surface), var(--accent) 28%);
  --display-face: Baskerville, Georgia, "Times New Roman", serif;
  font: 400 14px/1.45 system-ui, "Segoe UI", sans-serif;
  color: var(--text);
  color-scheme: dark;
}
.rn-ui, .rn-ui *, .rn-ui *::before, .rn-ui *::after { box-sizing: border-box; }
.rn-ui [hidden] { display: none !important; }
.rn-ui :where(button, input, select, textarea) { font: inherit; color: inherit; }
.rn-ui :where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.rn-ui button { cursor: pointer; }
.rn-ui button:disabled { opacity: .6; cursor: default; }
.rn-ui .rn-icon { inline-size: 18px; block-size: 18px; flex: none; display: block; }
.rn-ui .rn-brand { display: flex; align-items: center; gap: 11px; min-inline-size: 0; }
.rn-ui .rn-brand-mark {
  display: grid;
  place-items: center;
  inline-size: 42px;
  block-size: 42px;
  flex: none;
  color: var(--accent);
  border: 1px solid var(--accent-line);
  border-radius: 10px;
  background: linear-gradient(145deg, var(--accent-surface), var(--bg) 72%);
  box-shadow: inset 0 1px 0 #ffffff36, 0 3px 7px #00000011;
}
.rn-ui .rn-brand-mark svg { inline-size: 34px; block-size: 34px; }
.rn-ui .rn-brand h1 {
  margin: 0;
  font: 500 22px/1.1 var(--display-face);
  letter-spacing: -.04em;
}
.rn-ui .rn-brand p { margin: 5px 0 0; color: var(--accent); font-size: 10px; font-weight: 550; letter-spacing: .16em; text-transform: uppercase; }
.rn-ui .rn-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-block-size: 38px;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  font-weight: 600;
  text-align: start;
  transition: background .15s, border-color .15s;
}
.rn-ui .rn-button:hover { background: var(--surface-hover); border-color: var(--accent-line); }
.rn-ui .rn-button-primary { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
.rn-ui .rn-button-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
.rn-ui .rn-button-danger { font-weight: 700; }
.rn-ui .rn-button-icon { inline-size: 36px; min-block-size: 36px; padding: 0; flex: none; }

.rn-ui.rn-panel { display: flex; flex-direction: column; overflow: hidden; background: var(--bg); }
.rn-ui.popup { inline-size: 412px; block-size: 596px; }
.rn-ui.drawer {
  inline-size: min(412px, 100vw);
  block-size: 100%;
  overflow-y: auto;
  border-inline-start: 1px solid var(--line);
  box-shadow: -12px 0 48px #0000003b;
}
.rn-ui.drawer .rn-panel-body { min-block-size: 125px; }
.rn-ui .rn-banner {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  text-shadow: 0 1px 5px #000b;
}
.rn-ui .rn-banner::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(90deg, var(--bg) 4%, transparent 82%),
    linear-gradient(0deg, var(--bg), transparent 48%),
    var(--art) right var(--horizon) / 72% auto no-repeat;
  mask-image: linear-gradient(90deg, transparent 28%, black 55%);
}
.rn-ui[data-rn-theme=noir] .rn-banner::before { filter: grayscale(1); }
.rn-ui .rn-panel-head { flex: none; min-height: 94px; padding: 12px 16px; align-items: end; }
.rn-ui .rn-panel-head::before {
  background-image: linear-gradient(90deg, var(--bg) 24%, transparent 90%),
    linear-gradient(0deg, var(--bg), transparent 72%), var(--art);
}
.rn-ui .rn-banner h1 { text-shadow: 0 1px 4px #000, 0 1px 12px #000b; }
.rn-ui .rn-tools { display: flex; gap: 5px; align-self: flex-start; }
.rn-ui .rn-tools .rn-button {
  background: color-mix(in srgb, var(--bg) 84%, transparent);
  border-color: #ffffff40;
  color: var(--text);
  backdrop-filter: blur(8px);
  min-block-size: 32px;
  inline-size: 32px;
}
.rn-ui .rn-tools .rn-button:hover { color: var(--accent); border-color: var(--accent); }
.rn-ui .rn-theme-menu {
  position: fixed;
  inset: 54px 14px auto auto;
  margin: 0;
  width: min(384px, calc(100vw - 28px));
  max-height: calc(100vh - 68px);
  padding: 14px;
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--accent-line);
  border-radius: 16px;
  box-shadow: 0 18px 50px #000b;
  overscroll-behavior: contain;
}
.rn-ui .rn-theme-menu::backdrop { background: #0006; }
.rn-ui .rn-theme-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.rn-ui .rn-theme-head h2 { margin: 0; font: 600 22px/1.1 var(--display-face); }
.rn-ui .rn-themes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.rn-ui .rn-theme {
  display: flex;
  flex-direction: column;
  position: relative;
  border: 1px solid color-mix(in srgb, var(--accent) 23%, var(--surface));
  border-radius: 11px;
  overflow: hidden;
  background: var(--surface);
  cursor: pointer;
  color: var(--accent);
}
.rn-ui .rn-theme-group { grid-column: 1 / -1; margin-block-start: 8px; color: var(--muted); font-size: 11.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
.rn-ui .rn-theme-auto { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-block-end: 12px; padding: 10px 12px;
  border: 1px solid var(--line); border-radius: 11px; background: var(--surface); cursor: pointer; }
.rn-ui .rn-theme-auto .rn-row-title { display: block; }
.rn-ui .rn-theme-auto .rn-hint { margin-block-start: 3px; }
.rn-ui .rn-theme:hover { border-color: var(--accent); }
.rn-ui .rn-theme:has(:checked) { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.rn-ui .rn-theme:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 3px; }
.rn-ui .rn-theme-art { aspect-ratio: 1.85; background: var(--art) center var(--horizon) / cover; }
.rn-ui .rn-theme[data-rn-theme=noir] .rn-theme-art { filter: grayscale(1); }
.rn-ui .rn-theme-label { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 8px 10px; font-weight: 600; }
.rn-ui .rn-theme input {
  appearance: none;
  margin: 0;
  inline-size: 16px;
  block-size: 16px;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--accent) 50%, var(--surface));
  cursor: pointer;
}
.rn-ui .rn-theme input:checked {
  background: var(--accent);
  border-color: var(--accent);
  box-shadow: inset 0 0 0 3px var(--surface);
}
.rn-ui .rn-theme input:focus-visible { outline: none; }
.rn-ui.popup .rn-preview { height: 116px; }
.rn-ui.popup .rn-preview-frame { width: min(55%, 165px); }
.rn-ui .rn-ad-bar { flex: none; margin: 0 16px 4px; background: linear-gradient(115deg, var(--accent-surface), var(--surface)); }
.rn-ui .rn-ad-bar .rn-feature { padding-block: 4px; min-block-size: 46px; }
.rn-ui .rn-ad-bar .rn-feature .rn-row-title { flex: 1; }
.rn-ui .rn-ad-bar:has(.rn-feature input:checked) { border-color: var(--accent); }
.rn-ui .rn-ad-bar .rn-feature .rn-icon { width: 21px; height: 21px; }
.rn-ui .rn-ad-actions { display: flex; align-items: center; }
.rn-ui .rn-ad-actions .rn-feature { flex: 1; gap: 10px; }
.rn-ui .rn-ad-actions button { background: none; border: 0; border-left: 1px solid var(--accent-line); border-radius: 0; width: 44px; min-height: 30px; }
.rn-ui .rn-ad-actions button[aria-expanded=true] svg { transform: rotate(180deg); }
.rn-ui .rn-ad-extra { border-top: 1px solid var(--line); }
.rn-ui .rn-ad-extra .rn-row { font-size: 13px; }
.rn-ui .rn-reload { padding: 0 14px 10px; margin: 0; font-size: 12px; color: var(--muted); }
.rn-ui .rn-reload:empty { display: none; }
.rn-ui .rn-tabs {
  display: grid;
  grid-template-columns: repeat(var(--rn-tab-count, 6), minmax(0, 1fr));
  padding: 0 12px;
  border-block-end: 1px solid var(--line);
}
.rn-ui .rn-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-block-size: 54px;
  padding: 6px 1px 8px;
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.25;
  overflow-wrap: anywhere;
  transition: color .15s, border-color .15s;
}
.rn-ui .rn-tab .rn-icon { inline-size: 20px; block-size: 20px; }
.rn-ui .rn-tab:hover { color: var(--text); }
.rn-ui .rn-tab[aria-selected="true"] { border-color: var(--accent); color: var(--accent); }
.rn-ui .rn-tabs.rn-wrap { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.rn-ui .rn-wrap .rn-tab { flex-direction: row; min-block-size: 36px; padding: 4px; }
.rn-ui .rn-wrap .rn-icon { inline-size: 16px; block-size: 16px; }
.rn-ui .rn-panel-body {
  flex: 1;
  min-block-size: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--accent-line) transparent;
  padding: 10px 16px;
}
.rn-ui .rn-card { border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
.rn-ui .rn-extra { margin-block-start: 8px; }
.rn-ui .rn-extra summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-block-size: 38px;
  gap: 12px;
  padding: 6px 14px;
  border-radius: 11px;
  color: var(--muted);
  font-weight: 600;
  cursor: pointer;
}
.rn-ui .rn-extra summary::-webkit-details-marker { display: none; }
.rn-ui .rn-extra summary:hover { background: var(--surface-hover); color: var(--accent); }
.rn-ui .rn-extra summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.rn-ui .rn-extra[open] summary { border-block-end: 1px solid var(--line); border-end-start-radius: 0; border-end-end-radius: 0; }
.rn-ui .rn-extra[open] summary .rn-icon { transform: rotate(180deg); }
.rn-ui .rn-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-block-size: 44px;
  padding: 6px 14px;
}
.rn-ui .rn-row:not([hidden]) ~ .rn-row:not([hidden]) { border-block-start: 1px solid var(--line); }
.rn-ui .rn-row:first-child { border-start-start-radius: 11px; border-start-end-radius: 11px; }
.rn-ui .rn-row:last-child { border-end-start-radius: 11px; border-end-end-radius: 11px; }
.rn-ui .rn-feature { min-block-size: 46px; font-size: 15px; font-weight: 600; }
.rn-ui .rn-row-title { min-inline-size: 0; overflow-wrap: anywhere; }
.rn-ui .rn-row:focus-within, .rn-ui label.rn-row:hover { background: var(--surface-hover); }
.rn-ui label.rn-toggle-row, .rn-ui label.rn-select-row { cursor: pointer; }
.rn-ui .rn-row.rn-sub { padding-inline-start: 25px; }
.rn-ui .rn-row.rn-off { color: var(--muted); cursor: default; }
.rn-ui .rn-row.rn-off:hover { background: transparent; }
.rn-ui .rn-row.rn-off .rn-switch { opacity: .55; cursor: default; }
.rn-ui .rn-switch {
  appearance: none;
  position: relative;
  flex: none;
  margin: 0;
  inline-size: 37px;
  block-size: 22px;
  border: 1px solid color-mix(in srgb, var(--accent), var(--surface) 53%);
  border-radius: 999px;
  background: var(--accent-line);
  cursor: pointer;
  transition: background .15s;
}
.rn-ui .rn-switch::before {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  inline-size: 16px;
  block-size: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px #00000033;
  transition: transform .15s;
}
.rn-ui .rn-switch:checked { background: var(--accent); border-color: var(--accent); }
.rn-ui .rn-switch:checked::before { transform: translateX(15px); background: var(--accent-text); }
.rn-ui :where(.rn-select, .rn-text) { background: var(--bg); border: 1px solid var(--accent-line); border-radius: 8px; }
.rn-ui .rn-select { max-inline-size: min(54%, 260px); min-block-size: 30px; padding: 4px 8px; cursor: pointer; background: var(--surface-hover); border-color: var(--accent-line); font-size: 13px; }
.rn-ui .rn-row.rn-stack { display: block; padding-block: 9px; }
.rn-ui .rn-row-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.rn-ui .rn-presets { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; margin-block-start: 10px; }
.rn-ui .rn-preset { display: flex; flex-direction: column; gap: 6px; padding: 7px 7px 8px; border: 1px solid var(--line); border-radius: 10px;
  background: var(--bg); color: var(--text); font: inherit; font-size: 12px; font-weight: 600; line-height: 1.25; text-align: start; cursor: pointer; }
.rn-ui .rn-preset[hidden] { display: none; }
.rn-ui .rn-preset:hover { border-color: var(--accent); }
.rn-ui .rn-preset[aria-pressed=true] { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); color: var(--accent); }
.rn-ui .rn-preset:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.rn-ui .rn-preset-art { display: block; inline-size: 100%; border-radius: 5px; background: color-mix(in srgb, var(--text) 7%, transparent); color: var(--text); }
.rn-ui .rn-preset-art rect { fill: currentColor; opacity: .3; }
.rn-ui .rn-preset-art .bar { opacity: .16; }
.rn-ui .rn-preset-art .line { opacity: .5; }
.rn-ui .rn-preset-art .play { fill: var(--accent); opacity: .9; }
.rn-ui .rn-preset-art .tri { fill: var(--bg); }
.rn-ui .rn-preset-art .free { fill: none; stroke: var(--accent); stroke-width: 1.2; stroke-dasharray: 2.5 2; opacity: 1; }
.rn-ui .rn-button-small { min-block-size: 30px; padding: 4px 10px; border-radius: 8px; font-size: 13px; white-space: nowrap; }
.rn-ui .rn-button-small .rn-icon { inline-size: 16px; block-size: 16px; }
.rn-ui .rn-thumb { inline-size: 48px; block-size: 30px; border: 1px solid var(--accent-line); border-radius: 6px; background: center / cover no-repeat; }
.rn-ui .rn-color { appearance: none; flex: none; inline-size: 46px; block-size: 28px; padding: 0; border: 1px solid var(--accent-line); border-radius: 8px; background: none; cursor: pointer; }
.rn-ui .rn-color::-webkit-color-swatch-wrapper { padding: 2px; }
.rn-ui .rn-color::-webkit-color-swatch { border: 0; border-radius: 5px; }
.rn-ui .rn-hint:empty { display: none; }
.rn-ui .rn-pill { flex: none; padding: 2px 7px; border-radius: 999px; background: var(--accent); color: var(--accent-text); font-size: 11px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
.rn-ui .rn-pro-note { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-block-end: 10px; padding: 10px 12px; border: 1px solid var(--accent-line); border-radius: 12px; background: var(--surface); font-size: 13px; }
.rn-ui .rn-pro-note[hidden] { display: none; }
.rn-ui .rn-pro-text { flex: 1 1 180px; min-inline-size: 0; }
.rn-ui .rn-row[inert] { opacity: .5; }
.rn-ui .rn-theme.rn-locked .rn-theme-label::after { content: 'Pro'; margin-inline-start: 6px; padding: 1px 6px; border-radius: 999px; background: var(--accent); color: var(--accent-text); font-size: 10px; font-weight: 700; }
.rn-ui .rn-license { padding: 14px 16px; display: grid; gap: 12px; }
.rn-ui .rn-license p { margin: 0; }
.rn-ui .rn-license-entry { display: flex; flex-wrap: wrap; gap: 8px; }
.rn-ui .rn-license-entry[hidden], .rn-ui .rn-license .rn-actions[hidden] { display: none; }
.rn-ui .rn-key { flex: 1 1 260px; min-inline-size: 0; min-block-size: 36px; padding: 6px 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); color: var(--text); font: 14px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; }
.rn-ui .rn-key:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.rn-ui .rn-key-shown { align-self: center; margin-inline-end: auto; font: 14px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--muted); }
.rn-ui a.rn-button { text-decoration: none; }
.rn-ui .rn-text { display: block; padding: 8px; inline-size: 100%; min-block-size: 76px; resize: vertical; margin-block-start: 8px; }
.rn-ui .rn-hint { display: block; color: var(--muted); font-size: 12px; margin-block-start: 6px; }
.rn-ui .rn-range-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.rn-ui .rn-value {
  min-inline-size: 46px;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--accent-surface);
  color: var(--accent);
  text-align: center;
  font-size: 12px;
  font-weight: 670;
  font-variant-numeric: tabular-nums;
}
.rn-ui .rn-range {
  appearance: none;
  display: block;
  inline-size: 100%;
  block-size: 18px;
  background: transparent;
  accent-color: var(--accent);
  margin: 4px 0 0;
  cursor: pointer;
}
.rn-ui .rn-range::-webkit-slider-runnable-track {
  block-size: 5px;
  border-radius: 5px;
  background: linear-gradient(to right, var(--accent) 0 var(--fill, 0%), var(--accent-line) var(--fill, 0%) 100%);
}
.rn-ui .rn-range::-webkit-slider-thumb {
  appearance: none;
  inline-size: 15px;
  block-size: 15px;
  margin-block-start: -5px;
  border: 2px solid var(--accent);
  border-radius: 50%;
  background: var(--surface);
}
.rn-ui .rn-range:active::-webkit-slider-thumb { background: var(--accent); }

.rn-ui .rn-preview {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  overflow: hidden;
  height: 136px;
  margin: 0 0 10px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--bg), black 48%);
  box-shadow: inset 0 0 0 1px #ffffff14;
  color: white;
}
.rn-ui .rn-preview-frame {
  position: relative;
  width: min(63%, 190px);
  aspect-ratio: 16/9;
}
.rn-ui[data-rn-theme=noir] .rn-preview-frame { filter: grayscale(1); }
.rn-ui .rn-preview-frame:has(.rn-preview-screen[src$="alpine.jpg"])::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 5px;
  background: var(--accent);
  mix-blend-mode: color;
  opacity: .65;
  pointer-events: none;
}
.rn-ui .rn-preview img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 5px;
  pointer-events: none;
}
.rn-ui .rn-preview-aura { transition: filter .16s, transform .16s, opacity .16s; }
.rn-ui .rn-preview[data-enabled="false"] .rn-preview-aura { opacity: 0 !important; }
.rn-ui .rn-preview-screen {
  background: #000;
  box-shadow: 0 0 0 1px #ffffff38, 0 6px 20px #0008;
}
.rn-ui .rn-preview-label, .rn-ui .rn-preview-time {
  position: absolute;
  bottom: 10px;
  font: 500 10px/1.4 system-ui, sans-serif;
  color: #eee;
  text-shadow: 0 1px 4px #000;
  font-variant-numeric: tabular-nums;
}
.rn-ui .rn-preview-label { left: 12px; }
.rn-ui .rn-preview-time { right: 12px; }
.rn-ui .rn-caption {
  position: absolute;
  left: 50%;
  bottom: 8%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 94%;
  padding: .25em .55em;
  text-align: center;
  background: #000c;
  border-radius: 4px;
  line-height: 1.3;
}
.rn-ui .rn-caption span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.rn-ui .rn-caption span + span { opacity: .84; font-size: .92em; }
.rn-ui .rn-caption[data-look=paper] { background: #fafafa; color: #151515; }
.rn-ui .rn-caption[data-look=outline] { background: transparent; font-weight: 600; paint-order: stroke fill; -webkit-text-stroke: 2px #000; }
.rn-ui .rn-caption[data-look=contrast] { background: #000; font-weight: 700; }
.rn-ui .rn-caption[data-blur]:not(:hover) span + span { filter: blur(3px); }
@media (max-width: 375px) {
  .rn-ui .rn-panel-head, .rn-ui .rn-tabs, .rn-ui .rn-panel-body { padding-inline: 10px; }
  .rn-ui .rn-brand h1 { font-size: 20px; }
  .rn-ui .rn-tab { font-size: 10.5px; }
}
@media (forced-colors: active) {
  .rn-ui .rn-switch, .rn-ui .rn-theme input { appearance: auto; }
  .rn-ui .rn-switch::before { display: none; }
  .rn-ui .rn-range, .rn-ui .rn-range::-webkit-slider-thumb { appearance: auto; }
  .rn-ui .rn-range::-webkit-slider-runnable-track { background: CanvasText; }
  .rn-ui .rn-tab[aria-selected="true"] { border: 2px solid Highlight; }
}
@media (prefers-reduced-motion: reduce) { .rn-ui *, .rn-ui *::before { transition: none; } }
`;

const panelIcons = {
  theme: 'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.6-3.2A2.5 2.5 0 0 1 16.6 14H18a3 3 0 0 0 3-3c0-4.4-4-8-9-8z M7 12h.5M9 8.5h.5M13 7.5h.5M16.5 10h.5',
  ads: 'M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5zM9 9l6 6m0-6-6 6',
  glow: 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  subs: 'M3 5h18v14H3zM6 12h4m4 0h4M6 15h7m3 0h2',
  listen: 'M4 14v-2a8 8 0 0 1 16 0v2M4 13h3a1 1 0 0 1 1 1v5H6a2 2 0 0 1-2-2zm16 0h-3a1 1 0 0 0-1 1v5h2a2 2 0 0 0 2-2z',
  play: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM10 8.5l5.5 3.5-5.5 3.5z',
  clean: 'M4 6h16v12H4zM4 10h16M14 10v8',
  skip: 'M5 6l10 6-10 6zm13 0v12',
  look: 'M5 19 16 8m-2-2 4 4M6 3v4M4 5h4m9 9v4m-2-2h4',
  layerUp: 'M4 15l8 3.5 8-3.5M4 19l8 3.5 8-3.5M12 12V2.5m-4 4 4-4 4 4',
  layerDown: 'M4 5.500l8-3.5 8 3.5M4 9.500l8-3.5 8 3.5M12 12v9.500m-4-4 4 4 4-4',
  license: 'M20 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM13.2 10.8 4 20m2.5-2.5L9 20m.5-5.5L12 17',
  arrange: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  app: 'M3 4h18v16H3zM6 16l3-7 3 7m-5-2h4m4-4h4m-2-2v2m1 0c0 2-1 4-3 5m0-3 4 4',
  shortcuts: 'M3 6h18v12H3zM6 10h1m3 0h1m3 0h1m3 0h.1M7 14h10',
  backup: 'M4 8h16v12H4zM3 4h18v4H3zm7 8h4',
  close: 'M6 6l12 12M18 6 6 18',
  settings: 'M4 7h8m4 0h4M4 17h3m4 0h9M16 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm-5 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  chevron: 'm6 9 6 6 6-6',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-1.7 4.3L20 20',
  download: 'M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4',
  upload: 'M12 16V4m-4 4 4-4 4 4M5 16v4h14v-4',
  reset: 'M4 4v5h5m-5 0a8 8 0 1 1 0 6',
};

RN.panelIcon = (name) => RN.svg('svg', { class: 'rn-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', fill: 'none',
  stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
RN.svg('path', { d: panelIcons[name] }));

// A page laid out in tiles, the large one holding a play mark. Shared by the player and extension panels.
RN.brandIcon = () => RN.svg('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true' },
  RN.svg('path', { fill: 'currentColor', 'fill-rule': 'evenodd',
    d: 'M7 5h9a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z M9.2 11.2v9.6l8-4.8z M24.7 5h2.1a2.2 2.2 0 0 1 2.2 2.2v5.1a2.2 2.2 0 0 1-2.2 2.2h-2.1a2.2 2.2 0 0 1-2.2-2.2V7.2A2.2 2.2 0 0 1 24.7 5z M24.7 17.5h2.1a2.2 2.2 0 0 1 2.2 2.2v5.1a2.2 2.2 0 0 1-2.2 2.2h-2.1a2.2 2.2 0 0 1-2.2-2.2v-5.1a2.2 2.2 0 0 1 2.2-2.2z' }));

RN.brand = () => RN.h('div', { class: 'rn-brand' },
  RN.h('span', { class: 'rn-brand-mark' }, RN.brandIcon()),
  RN.h('div', {}, RN.h('h1', {}, RN.t('appName')), RN.h('p', {}, 'for YouTube')));

// Where a panel keeps what it needs to show the paid features as locked or on trial.
const PRO = Symbol('pro');
const proState = (refs) => (refs[PRO] ??= { notes: [], locked: false, theme: RN.DEFAULTS.theme });
const openLicense = () => {
  if (location.protocol === 'chrome-extension:' && location.pathname.endsWith('/options.html')) {
    location.hash = 'rn-section-license';
    document.getElementById('rn-license-key')?.focus();
    return;
  }
  chrome.runtime.sendMessage({ type: 'options', section: 'license' });
  if (location.protocol === 'chrome-extension:' && location.pathname.endsWith('/popup.html')) window.close();
};
function proNote(refs, section) {
  const text = RN.h('span', { class: 'rn-pro-text' });
  const action = RN.h('button', { type: 'button', class: 'rn-button rn-button-small rn-button-primary', onclick: openLicense });
  const note = RN.h('div', { class: 'rn-pro-note', hidden: true }, RN.h('span', { class: 'rn-pill' }, 'Pro'), text, action);
  proState(refs).notes.push({ note, text, action, keys: section.items.map((item) => item.key) });
  return note;
}

function themePicker(refs) {
  const item = RN.ITEMS.theme;
  const choice = (value) => {
    // Choosing a theme by hand ends "follow the calendar".
    const radio = RN.h('input', { type: 'radio', name: 'theme', value, onchange: () => {
      const pro = proState(refs);
      if (!RN.THEMES[value].custom || !pro.locked) return RN.save({ theme: value, themeAuto: false });
      refs.theme.set(pro.theme);
      openLicense();
    } });
    return RN.h('label', { class: 'rn-theme', 'data-rn-theme': value },
      RN.h('span', { class: 'rn-theme-art' }), RN.h('span', { class: 'rn-theme-label' }, RN.themeName(value), radio));
  };
  const group = (name) => item.options.filter((value) => RN.THEMES[value].group === name);
  const heading = (name) => RN.h('div', { class: 'rn-theme-group' }, RN.t(`themeGroup_${name}`));
  const row = RN.h('div', { class: 'rn-themes', role: 'radiogroup', 'aria-label': RN.t('sec_theme') },
    group(undefined).map(choice), heading('season'), group('season').map(choice), heading('day'), group('day').map(choice));
  refs.theme = { item, row, set(value) {
    row.closest('.rn-ui').dataset.rnTheme = value;
    row.querySelector(`input[value="${value}"]`).checked = true;
  } };
  const auto = RN.h('input', { class: 'rn-switch', type: 'checkbox', role: 'switch', 'aria-describedby': 'rn-theme-auto-hint',
    onchange: () => RN.save({ themeAuto: auto.checked }) });
  const autoRow = RN.h('label', { class: 'rn-theme-auto' },
    RN.h('span', {}, RN.h('span', { class: 'rn-row-title' }, RN.t('themeAuto')), RN.h('span', { class: 'rn-hint', id: 'rn-theme-auto-hint' }, RN.t('themeAutoHint'))), auto);
  refs.themeAuto = { item: RN.ITEMS.themeAuto, row: autoRow, control: auto, set(value) { auto.checked = value; } };
  return RN.h('div', { class: 'rn-theme-picker' }, autoRow, row);
}

// A small picture of the page an arrangement gives, drawn from the arrangement itself.
function presetArt(id, preset) {
  const W = 72, H = 46, shapes = [];
  const flip = preset?.layout?.flip === true;
  const box = (x, y, w, h, cls = '', r = 1.5) => shapes.push(RN.svg('rect', { x: flip ? W - x - w : x, y, width: w, height: h, rx: r, class: cls }));
  const lines = (x, y, w, n) => { for (let i = 0; i < n; i++) box(x, y + i * 4, w * (i % 2 ? 0.55 : 0.8), 2.2, 'line', 1); };
  box(0, 0, W, 5, 'bar', 0);
  if (id === 'mine') {
    box(5, 11, 34, 19, 'free', 2); box(44, 9, 22, 8, 'free', 2); box(30, 34, 36, 7, 'free', 2); box(6, 35, 16, 5, 'line', 1);
  } else if (preset?.art === 'home') {
    const gone = (part) => preset.parts[part]?.[3] === 1;
    const left = gone('guide') ? 3 : 15;
    if (!gone('guide')) for (let i = 0; i < 6; i++) box(3, 9 + i * 6, 8, 2.6, 'line', 1);
    let top = 9;
    if (!gone('chips')) { for (let i = 0; i < 4; i++) box(left + i * 10, top, 8, 3, 'line', 1.5); top += 6; }
    const cols = gone('guide') ? 4 : 3, w = (W - left - 3 - (cols - 1) * 3) / cols;
    for (let row = 0; row < 3; row++) for (let c = 0; c < cols; c++) box(left + c * (w + 3), top + row * 13, w, 9);
  } else {
    const layout = preset?.layout || { below: ['info', 'comments'], side: ['related'], hidden: [] };
    // Chat and playlist only exist on some videos, so the picture leaves them out.
    const seen = (zone) => layout[zone].filter((b) => ['info', 'comments', 'related'].includes(b) && !layout.hidden.includes(b));
    const side = seen('side'), mainW = side.length ? 43 : 66, playH = side.length ? 21 : 23;
    box(3, 8, mainW, playH, 'play', 2);
    const cx = (flip ? W - 3 - mainW : 3) + mainW / 2, cy = 8 + playH / 2;
    shapes.push(RN.svg('path', { d: `M${cx - 2.5} ${cy - 3.5}v7l6-3.5z`, class: 'tri' }));
    let y = 8 + playH + 3;
    for (const b of seen('below')) {
      if (b === 'related') { const n = side.length ? 3 : 5, w = (mainW - (n - 1) * 2) / n; for (let i = 0; i < n; i++) box(3 + i * (w + 2), y, w, 7); y += 10; }
      else { lines(3, y, mainW * (b === 'info' ? 0.75 : 0.6), 2); y += 9.5; }
    }
    if (side.length) {
      const x = 3 + mainW + 3, w = W - x - 3;
      let sy = 8;
      for (const b of side) {
        if (b === 'related') for (let i = 0; i < 5; i++, sy += 8) { box(x, sy, 9, 6); box(x + 11, sy + 1, w - 11, 2, 'line', 1); }
        else { lines(x, sy, w, 8); sy += 34; }
      }
    }
  }
  return RN.svg('svg', { class: 'rn-preset-art', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, shapes);
}

// Gives a panel the chosen theme. The custom theme has no stylesheet colours, so they are set inline.
RN.paintTheme = (root, settings, always = false) => {
  const custom = always || settings.theme === 'custom';
  const p = RN.palette({ ...settings, theme: 'custom' });
  const vars = { '--bg': p.bg, '--surface': p.surface, '--accent': p.accent, '--text': p.text,
    '--art': settings.wallImage ? `url("${settings.wallImage}")` : null };
  for (const [name, value] of Object.entries(vars)) {
    if (custom && value) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
  root.style.colorScheme = custom && p.light ? 'light' : '';
};

// Fits a picture into the storage budget as a JPEG data URL.
RN.shrinkImage = async (file, max) => {
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(1, 1920 / bitmap.width, 1200 / bitmap.height);
  for (let quality = 0.84; quality > 0.35; quality -= 0.12, scale *= 0.85) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', quality);
    if (url.length <= max) return url;
  }
  throw new Error('Image too large');
};

const inPopup = location.protocol === 'chrome-extension:' && location.pathname.endsWith('/popup.html');
const openLookOptions = () => chrome.tabs.create({ url: chrome.runtime.getURL('src/ui/options.html#rn-section-look') });

// Starts the layout editor: directly on YouTube, or in a YouTube tab when asked from the popup or options page.
async function startArrange() {
  if (RN.arrange) return RN.arrange.start();
  const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const watching = await chrome.tabs.query({ url: 'https://www.youtube.com/*' });
  for (const tab of [active, ...watching]) {
    if (!tab?.id) continue;
    const reply = await chrome.tabs.sendMessage(tab.id, { type: 'arrange' }).catch(() => null);
    if (!reply?.ok) continue;
    if (tab.id !== active?.id) {
      await chrome.tabs.update(tab.id, { active: true });
      await chrome.windows.update(tab.windowId, { focused: true });
    }
    return true;
  }
  return false;
}

const glowPreviewKeys = ['glowOn', 'glowPreset', 'glowArea', 'glowReach'];

RN.renderSection = (section, refs, compact = false) => {
  if (section.id === 'theme') return themePicker(refs);
  const rows = section.items.map((item, index) => {
    const { key, type } = item;
    const label = RN.t(key);
    const title = RN.h('span', { class: 'rn-row-title' }, label);
    let row, control, set;

    if (type === 'toggle') {
      control = RN.h('input', { class: 'rn-switch', type: 'checkbox', role: 'switch',
        onchange: () => RN.save({ [key]: control.checked }) });
      const modifier = item.needs ? ' rn-sub' : index === 0 ? ' rn-feature' : '';
      row = RN.h('label', { class: 'rn-row rn-toggle-row' + modifier }, title, control);
      set = (value) => { control.checked = value; };
    } else if (type === 'select') {
      const options = item.options.map((value) => RN.h('option', { value },
        (item.labels === 'lang' && RN.LANG[value]) || (item.labels === 'plain' && /^\d/.test(value) && value) || RN.t(`${key}_${value}`)));
      control = RN.h('select', { class: 'rn-select', onchange: () => RN.save({ [key]: control.value }) }, options);
      row = RN.h('label', { class: 'rn-row rn-select-row' }, title, control);
      set = (value) => { control.value = value; };
    } else if (type === 'range') {
      const out = RN.h('span', { class: 'rn-value', 'aria-hidden': 'true' });
      const formatter = new Intl.NumberFormat(RN.LOCALES[RN.locale], { maximumFractionDigits: 2 });
      const print = () => {
        const value = +control.value;
        out.textContent = formatter.format(value) + item.unit;
        control.style.setProperty('--fill', `${(value - item.min) * 100 / (item.max - item.min)}%`);
        control.setAttribute('aria-valuetext', out.textContent);
      };
      let pending;
      let saving = 0;
      const save = async () => {
        clearTimeout(pending);
        if (pending === undefined) return;
        pending = undefined;
        saving++;
        try { await RN.save({ [key]: +control.value }); }
        finally { saving--; }
      };
      control = RN.h('input', { class: 'rn-range', type: 'range', min: item.min, max: item.max, step: item.step,
        'aria-label': label, onchange: save, oninput: () => {
          print();
          clearTimeout(pending);
          pending = setTimeout(save, 60);
        } });
      row = RN.h('div', { class: 'rn-row rn-stack' }, RN.h('div', { class: 'rn-range-head' }, title, out), control);
      set = (value) => {
        if (pending !== undefined || saving) return;
        control.value = value;
        print();
      };
    } else if (type === 'color') {
      let pending;
      // Picking a colour is choosing the custom theme.
      const save = () => RN.save({ [key]: control.value, theme: 'custom', themeAuto: false });
      control = RN.h('input', { class: 'rn-color', type: 'color', onchange: save, oninput: () => {
        clearTimeout(pending);
        pending = setTimeout(save, 80);
      } });
      row = RN.h('label', { class: 'rn-row rn-select-row' }, title, control);
      set = (value) => { if (control.value !== value) control.value = value; };
    } else if (type === 'image') {
      const note = RN.h('span', { class: 'rn-hint', role: 'status' });
      const thumb = RN.h('span', { class: 'rn-thumb', hidden: true });
      const file = RN.h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, onchange: async () => {
        const [picked] = file.files;
        if (!picked) return;
        try {
          // Choosing a picture means wanting to see it.
          await RN.save({ [key]: await RN.shrinkImage(picked, item.max), ytWall: 'own', ytTheme: true });
          note.textContent = '';
        } catch { note.textContent = RN.t('wallBad'); }
        file.value = '';
      } });
      // A file dialog opened from the toolbar popup closes the popup, so that case goes to the options page.
      control = RN.h('button', { type: 'button', class: 'rn-button rn-button-small',
        onclick: () => (inPopup ? openLookOptions() : file.click()) }, RN.t('wallPick'));
      const clear = RN.h('button', { type: 'button', class: 'rn-button rn-button-small', hidden: true,
        onclick: () => RN.save({ [key]: '' }) }, RN.t('wallClear'));
      row = RN.h('div', { class: 'rn-row rn-stack' },
        RN.h('div', { class: 'rn-range-head' }, title, RN.h('span', { class: 'rn-row-actions' }, thumb, control, clear)), file, note);
      set = (value) => {
        thumb.hidden = clear.hidden = !value;
        thumb.style.backgroundImage = value ? `url("${value}")` : '';
      };
    } else if (type === 'presets') {
      const note = RN.h('span', { class: 'rn-hint', role: 'status' });
      let shown = {};
      const card = (id, preset) => RN.h('button', { type: 'button', class: 'rn-preset', 'data-preset': id, 'aria-pressed': 'false', title: RN.t(`presetHint_${id}`),
        onclick: () => { const patch = RN.presetPatch(id, shown); if (patch) RN.save(patch); } }, presetArt(id, preset), RN.h('span', {}, RN.t(`preset_${id}`)));
      const mine = card('mine');
      const cards = [card('default'), ...RN.PRESETS.map((preset) => card(preset.id, preset)), mine];
      control = RN.h('div', { class: 'rn-presets', role: 'group', 'aria-label': label }, cards);
      row = RN.h('div', { class: 'rn-row rn-stack' }, title, control, note);
      set = (value, view) => {
        shown = view;
        const using = RN.presetOf(view);
        for (const c of cards) c.setAttribute('aria-pressed', String(c.dataset.preset === using));
        mine.hidden = using !== 'mine' && !RN.mineOf(view);
        note.textContent = RN.t(`presetHint_${using}`);
      };
    } else if (type === 'action') {
      const note = RN.h('span', { class: 'rn-hint', role: 'status' });
      control = RN.h('button', { type: 'button', class: 'rn-button rn-button-small', onclick: async () => {
        note.textContent = '';
        const started = await startArrange().catch(() => false);
        if (!started) note.textContent = RN.t('arrangeNeedsVideo');
        else if (inPopup) window.close();
      } }, RN.panelIcon('arrange'), RN.t(`${key}Btn`));
      row = RN.h('div', { class: 'rn-row rn-stack' }, RN.h('div', { class: 'rn-range-head' }, title, control), note);
      set = () => {};
    } else {
      const hintId = `rn-${key}-hint`;
      control = RN.h('textarea', { id: `rn-${key}`, class: 'rn-text', spellcheck: 'false', maxlength: 20000, placeholder: '@',
        'aria-describedby': hintId, oninput: () => RN.save({ [key]: control.value }) });
      row = RN.h('div', { class: 'rn-row rn-stack' }, RN.h('label', { for: `rn-${key}`, class: 'rn-row-title' }, label),
        control, RN.h('span', { id: hintId, class: 'rn-hint' }, RN.t(`${key}Hint`)));
      set = (value) => {
        if (control !== control.getRootNode().activeElement) control.value = value;
      };
    }
    refs[key] = { set, row, item, control };
    return row;
  });
  const preview = ['glow', 'subs', 'play'].includes(section.id) && RN.makePreview(section.id);
  if (preview) refs[section.items[0].key].preview = preview;
  if (section.id === 'ads') {
    const notice = RN.h('p', { class: 'rn-reload', role: 'status' });
    refs.blockAds.control.addEventListener('change', () => { notice.textContent = RN.t('reloadAds'); });
    if (!compact) return RN.h('div', { class: 'rn-card' }, rows[0], notice, rows.slice(1));

    const extra = RN.h('div', { class: 'rn-ad-extra', id: 'rn-ad-extra', hidden: true }, rows.slice(1));
    const expand = RN.h('button', { class: 'rn-button rn-button-icon', 'aria-controls': extra.id,
      title: RN.t('sec_ads'), 'aria-label': RN.t('sec_ads'), 'aria-expanded': 'false', onclick: () => {
        extra.hidden = !extra.hidden;
        expand.setAttribute('aria-expanded', String(!extra.hidden));
      } }, RN.panelIcon('chevron'));
    rows[0].prepend(RN.panelIcon('ads'));
    return RN.h('section', { class: 'rn-ad-bar rn-card', 'aria-label': RN.t('sec_ads') },
      RN.h('div', { class: 'rn-ad-actions' }, rows[0], expand), notice, extra);
  }
  if (!preview) {
    const card = RN.h('div', { class: 'rn-card' }, rows);
    return section.pro ? RN.h('div', {}, proNote(refs, section), card) : card;
  }
  if (!compact || section.id !== 'glow') {
    return RN.h('div', {}, preview, RN.h('div', { class: 'rn-card' }, rows));
  }
  const primary = rows.filter((_, index) => glowPreviewKeys.includes(section.items[index].key));
  const more = rows.filter((_, index) => !glowPreviewKeys.includes(section.items[index].key));
  return RN.h('div', {},
    preview, RN.h('div', { class: 'rn-card' }, primary),
    RN.h('details', { class: 'rn-card rn-extra' }, RN.h('summary', {},
      RN.h('span', {}, RN.t('moreSettings')), RN.panelIcon('chevron')), more));
};

RN.watchPanel = (refs, initialSettings) => {
  const settings = { ...initialSettings };
  const previews = RN.watchPreviews(refs);
  // Until the saved licence has been read nothing is shown as locked.
  let license = RN.licenseState(), licensed = RN.SHOP.productIds.length === 0;
  const pro = proState(refs);
  const sync = (changes) => {
    // Locked settings show their defaults, which is how they behave.
    const view = RN.gate(settings, license.pro || !licensed);
    pro.locked = licensed && !license.pro;
    pro.theme = view.theme;
    for (const [key, { set, row, item, control }] of Object.entries(refs)) {
      if (!changes || key in changes || item.watch?.some((watched) => watched in changes)) set(view[key], view);
      if (item.needs && (!changes || item.needs in changes)) {
        control.disabled = !view[item.needs];
        row.classList.toggle('rn-off', control.disabled);
      }
    }
    for (const { note, text, action, keys } of pro.notes) {
      note.hidden = !pro.locked && license.status !== 'trial';
      text.textContent = pro.locked ? RN.t('proLocked') : RN.t('proTrial', { n: license.daysLeft });
      action.textContent = RN.t(pro.locked ? 'proUnlock' : 'licBuy');
      for (const key of keys) refs[key].row.inert = pro.locked;
    }
    if (refs.theme) {
      const picker = refs.theme.row;
      const card = picker.querySelector('[data-rn-theme=custom]');
      if (card) {
        RN.paintTheme(card, settings, true);
        card.classList.toggle('rn-locked', pro.locked);
      }
      RN.paintTheme(picker.closest('.rn-ui'), view);
    }
    previews.sync();
  };
  const relicense = async () => {
    license = await RN.loadLicense();
    licensed = true;
    sync();
  };
  const onChange = (changes, area) => {
    if (area !== 'local') return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (!Object.hasOwn(RN.DEFAULTS, key)) continue;
      settings[key] = RN.validSetting(key, newValue) ? newValue : RN.DEFAULTS[key];
    }
    if (RN.LICENSE_KEYS.some((key) => key in changes)) relicense();
    else sync(changes);
  };
  sync();
  if (!licensed) relicense();
  chrome.storage.onChanged.addListener(onChange);
  return () => {
    previews.stop();
    chrome.storage.onChanged.removeListener(onChange);
  };
};

RN.renderPanel = (root, { settings, onClose, openOptions }) => {
  const refs = {};
  const ads = RN.renderSection(RN.SCHEMA.find(section => section.id === 'ads'), refs, true);
  const sections = RN.SCHEMA.filter(section => !section.optionsOnly && section.id !== 'ads');
  const compact = !onClose || window.innerHeight < 760;
  const panels = sections.map((section) => RN.h('div', {
    class: 'rn-panel-body', id: `rn-panel-${section.id}`, role: 'tabpanel', 'aria-labelledby': `rn-tab-${section.id}`,
  }, RN.renderSection(section, refs, compact)));
  const tabs = sections.map(({ id }, index) => RN.h('button', {
    type: 'button', class: 'rn-tab', id: `rn-tab-${id}`, role: 'tab', 'aria-controls': `rn-panel-${id}`,
    onclick: () => select(index),
  }, RN.panelIcon(id), RN.h('span', {}, RN.t(`sec_${id}`))));

  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    RN.lastTab = sections[index].id;
  }

  const tablist = RN.h('div', { class: 'rn-tabs', role: 'tablist', 'aria-label': RN.t('allSettings'), onkeydown: (event) => {
    const index = tabs.indexOf(event.target.closest('[role=tab]'));
    if (index < 0) return;
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
    if (tablist.classList.contains('rn-wrap')) {
      targets.ArrowUp = index - 4;
      targets.ArrowDown = index + 4;
    }
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const next = (targets[event.key] + tabs.length) % tabs.length;
    select(next);
    tabs[next].focus();
  } }, tabs);

  const tool = (key, icon, action) => RN.h('button', { type: 'button', class: 'rn-button rn-button-icon',
    'aria-label': RN.t(key), title: RN.t(key), onclick: action }, RN.panelIcon(icon));
  const menu = RN.h('div', { class: 'rn-theme-menu', id: 'rn-theme-menu', popover: 'auto' },
    RN.h('div', { class: 'rn-theme-head' }, RN.h('h2', {}, RN.t('sec_theme')),
      tool('close', 'close', () => menu.hidePopover())), themePicker(refs));
  const chooseTheme = RN.h('button', { type: 'button', class: 'rn-button rn-button-icon',
    'aria-label': RN.t('sec_theme'), title: RN.t('sec_theme'), popovertarget: menu.id }, RN.panelIcon('theme'));
  root.append(RN.h('header', { class: 'rn-panel-head rn-banner' }, RN.brand(),
    RN.h('div', { class: 'rn-tools' }, chooseTheme, tool('allSettings', 'settings', openOptions),
      onClose && tool('close', 'close', onClose))), menu, ads, tablist, ...panels);
  tablist.style.setProperty('--rn-tab-count', tabs.length);
  if (tabs.some(tab => tab.textContent.length > 9)) tablist.classList.add('rn-wrap');
  root.lang = RN.LOCALES[RN.locale];
  select(Math.max(0, sections.findIndex(({ id }) => id === RN.lastTab)));
  return RN.watchPanel(refs, settings);
};

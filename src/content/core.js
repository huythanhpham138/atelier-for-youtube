// Shared state and helpers for the content modules.
RN.modules = [];
// settings is what the modules act on; stored is what the user saved, before the licence is taken into account.
RN.state = { settings: { ...RN.DEFAULTS }, stored: { ...RN.DEFAULTS }, license: RN.licenseState(), videoId: null, info: null };
RN.pro = () => RN.state.license.pro;
RN.video = () => document.querySelector('#movie_player video.html5-main-video');
RN.player = () => document.getElementById('movie_player');
RN.inAd = () => !!RN.player()?.classList.contains('ad-showing');
RN.isWatch = () => location.pathname === '/watch';
RN.page = (cmd, args = {}) => document.dispatchEvent(new CustomEvent('rn:cmd', { detail: JSON.stringify({ cmd, ...args }) }));
RN.flag = (name, on) => document.documentElement.toggleAttribute(`data-rn-${name}`, !!on);
RN.clock = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
RN.isMusic = () => RN.state.info?.category === 'Music';
// YouTube exposes no podcast flag on the watch page, so go by the wording of title, channel and playlist.
RN.isPodcast = () => {
  const i = RN.state.info;
  const list = document.querySelector('ytd-watch-flexy ytd-playlist-panel-renderer:not([hidden]) .title')?.textContent || '';
  return !!i && !RN.isMusic() && /\bpodcasts?\b/i.test(`${i.title} ${i.author} ${list}`);
};
RN.allowed = () => {
  const i = RN.state.info;
  if (!i) return false;
  const list = RN.state.settings.allowlist.toLowerCase().split(/[\s,]+/).filter(Boolean);
  return list.includes(i.channelId?.toLowerCase()) || list.includes(i.handle?.toLowerCase()) || list.includes(i.handle?.toLowerCase().replace(/^@/, ''));
};
RN.ask = async (msg) => {
  const r = await chrome.runtime.sendMessage(msg);
  if (!r || r.error) throw new Error(r?.error || 'no reply');
  return r.data;
};
RN.toast = (text, action) => {
  const p = RN.player();
  if (!p) return;
  p.querySelector('.rn-toast')?.remove();
  const box = RN.h('div', { class: 'rn-toast', role: 'status' }, text,
    action && RN.h('button', { onclick: (e) => { e.stopPropagation(); action.run(); box.remove(); } }, action.label));
  p.append(box);
  setTimeout(() => box.remove(), 4500);
};

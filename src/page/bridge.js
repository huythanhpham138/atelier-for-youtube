// Runs in the page's own world, because the player API is not visible to content scripts.
// It only reads public player data and calls player methods; it holds no extension privileges.
(() => {
  const player = () => document.getElementById('movie_player');
  const send = (name, data) => document.dispatchEvent(new CustomEvent(`rn:${name}`, { detail: JSON.stringify(data) }));
  const text = (t) => t?.simpleText || t?.runs?.map((r) => r.text).join('') || '';
  const LADDER = ['highres', 'hd2880', 'hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];

  const commands = {
    info({ videoId }) {
      let tries = 0;
      const poll = () => {
        const r = player()?.getPlayerResponse?.();
        const d = r?.videoDetails;
        if (d?.videoId === videoId) {
          const m = r.microformat?.playerMicroformatRenderer;
          send('info', {
            videoId, title: d.title, author: d.author, channelId: d.channelId, live: !!d.isLive, length: +d.lengthSeconds || 0,
            handle: (m?.ownerProfileUrl || '').split('/').pop(),
            category: m?.category || '', description: d.shortDescription || '',
            tracks: (r.captions?.playerCaptionsTracklistRenderer?.captionTracks || []).map((t) => ({
              url: t.baseUrl, lang: t.languageCode, auto: t.kind === 'asr', name: text(t.name),
            })),
          });
        } else if (tries++ < 60) setTimeout(poll, 250);
      };
      poll();
    },
    quality({ want }) {
      const p = player();
      if (!p?.setPlaybackQualityRange) return;
      if (want === 'auto') return p.setPlaybackQualityRange('auto', 'auto');
      const have = (p.getAvailableQualityLevels?.() || []).filter((q) => q !== 'auto');
      if (!have.length) return;
      const from = want === 'max' ? 0 : LADDER.indexOf(want);
      const pick = LADDER.slice(from).find((q) => have.includes(q)) || have[have.length - 1];
      p.setPlaybackQualityRange(pick, pick);
    },
    captionsOn() {
      const btn = document.querySelector('#movie_player .ytp-subtitles-button');
      if (btn?.getAttribute('aria-pressed') === 'true') {
        // Already on but we missed the request: switch off and on so the player asks again.
        btn.click(); setTimeout(() => btn.click(), 150);
      } else btn?.click();
    },
    play() { player()?.playVideo?.(); },
    reload({ videoId, at }) { player()?.loadVideoById?.({ videoId, startSeconds: Math.max(0, +at || 0) }); },
  };
  document.addEventListener('rn:cmd', (e) => {
    try {
      const { cmd, ...args } = JSON.parse(e.detail);
      if (Object.hasOwn(commands, cmd)) commands[cmd](args);
    } catch { /* malformed event from the page, ignore */ }
  });
})();

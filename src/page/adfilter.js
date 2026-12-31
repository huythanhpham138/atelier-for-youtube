// Removes ad slots from player data before the player reads it.
// Settings live in extension storage, which is async, so clean.js mirrors them to localStorage.
(() => {
  let cfg;
  try { cfg = JSON.parse(localStorage.getItem('rn-ads') || 'null'); } catch { /* storage blocked */ }
  if (!cfg?.on) return;
  const KEYS = ['adPlacements', 'adSlots', 'playerAds', 'adBreakHeartbeatParams'];
  const allowed = (r) => {
    const handle = (r.microformat?.playerMicroformatRenderer?.ownerProfileUrl || '').split('/').pop().toLowerCase();
    const ids = [r.videoDetails?.channelId?.toLowerCase(), handle, handle.replace(/^@/, '')].filter(Boolean);
    return ids.some((x) => cfg.allow.includes(x));
  };
  const prune = (data) => {
    if (!data || typeof data !== 'object') return data;
    for (const r of [data, data.playerResponse, ...(Array.isArray(data) ? data.map((x) => x?.playerResponse) : [])]) {
      if (r && typeof r === 'object' && KEYS.some((k) => k in r) && !allowed(r)) for (const k of KEYS) delete r[k];
    }
    return data;
  };
  const parse = JSON.parse;
  JSON.parse = function (...a) { return prune(parse.apply(this, a)); };
  const json = Response.prototype.json;
  Response.prototype.json = function () { return json.call(this).then(prune); };
  let first;
  try {
    Object.defineProperty(window, 'ytInitialPlayerResponse', { configurable: true, get: () => first, set: (v) => { first = prune(v); } });
  } catch { /* already defined */ }
})();

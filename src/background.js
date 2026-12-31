// The only place that talks to third-party services. No cookies, no referrer.
importScripts('shared/shop.js');
const get = async (url) => {
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};
const VIDEO_ID = /^[\w-]{11}$/;

// SponsorBlock gets a 4-character hash prefix, so it never learns which video is playing.
async function segments({ videoId, categories }) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(videoId));
  const prefix = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 4);
  const q = new URLSearchParams({ categories: JSON.stringify(categories), actionTypes: '["skip"]' });
  const list = await get(`https://sponsor.ajay.app/api/skipSegments/${prefix}?${q}`);
  const hit = (list || []).find((v) => v.videoID === videoId);
  return (hit?.segments || []).map((s) => ({ start: s.segment[0], end: s.segment[1], category: s.category }));
}
async function votes({ videoId }) {
  const v = await get(`https://returnyoutubedislikeapi.com/votes?videoId=${videoId}`);
  return Number.isFinite(v?.dislikes) ? v.dislikes : null;
}

// Returns timed lines when LRCLIB has them for a recording of about the same length.
async function lyrics({ title, artist, duration }) {
  if (typeof title !== 'string' || !title || title.length > 200) return null;
  const q = new URLSearchParams({ track_name: title, artist_name: String(artist || '').slice(0, 200) });
  const found = (await get(`https://lrclib.net/api/search?${q}`)) || [];
  const near = found.map((x) => ({ x, d: Math.abs(x.duration - duration) })).filter((e) => e.d <= 8 && (e.x.syncedLyrics || e.x.plainLyrics));
  near.sort((a, b) => !a.x.syncedLyrics - !b.x.syncedLyrics || a.d - b.d);
  const best = near[0]?.x;
  return best ? { synced: best.syncedLyrics || '', plain: best.plainLyrics || '' } : null;
}

// Network rules follow the "block video ads" setting.
const syncRules = async () => {
  const { blockAds } = await chrome.storage.local.get({ blockAds: false });
  await chrome.declarativeNetRequest.updateEnabledRulesets(blockAds === true ? { enableRulesetIds: ['ads'] } : { disableRulesetIds: ['ads'] });
};
chrome.runtime.onInstalled.addListener(syncRules);
chrome.runtime.onStartup.addListener(syncRules);
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.blockAds) syncRules(); });

// Licence keys are checked with the shop's public licence endpoints: only the key and a device label are sent.
const shop = async (path, body) => {
  const r = await fetch(RN.SHOP.api + path, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, ok: r.ok, data: await r.json().catch(() => null) };
};
const readLicense = async () => (await chrome.storage.local.get({ license: null })).license;
const startTrial = async () => {
  if (!RN.SHOP.productIds.length) return;
  const { trialStart } = await chrome.storage.local.get({ trialStart: null });
  if (!Number.isFinite(trialStart)) await chrome.storage.local.set({ trialStart: Date.now() });
};
const release = (license) => shop('/licenses/deactivate', { license_key: license.key, license_key_instance_id: license.instanceId });

const licenseJobs = {
  async activate({ key }) {
    key = typeof key === 'string' ? key.trim() : '';
    if (!key || key.length > 200) return { error: 'notFound' };
    const old = await readLicense();
    if (old?.key === key && old.instanceId) return licenseJobs.check({ force: true });
    const r = await shop('/licenses/activate', { license_key: key, name: `Chrome, ${navigator.userAgentData?.platform || 'desktop'}` });
    if (!r.ok) return { error: { 404: 'notFound', 422: 'limit', 403: 'revoked' }[r.status] || 'network' };
    const license = { key, instanceId: r.data?.id, productId: r.data?.product?.product_id, valid: true, checkedAt: Date.now() };
    if (typeof license.instanceId !== 'string' || !RN.SHOP.productIds.includes(license.productId)) {
      // The shop finds a key by its value alone, so one bought for another product activates too. Hand the seat back.
      if (typeof license.instanceId === 'string') await release(license).catch(() => {});
      return { error: 'product' };
    }
    if (old?.key && old.instanceId) await release(old).catch(() => {});
    await chrome.storage.local.set({ license });
    return { ok: true };
  },
  // Asks the shop whether the saved key still stands. A failed request changes nothing; the offline allowance covers it.
  async check({ force } = {}) {
    const license = await readLicense();
    if (!license?.key) return { ok: true };
    if (!force && Date.now() - license.checkedAt < RN.RECHECK_AFTER) return { ok: true };
    const r = await shop('/licenses/validate', { license_key: license.key, license_key_instance_id: license.instanceId });
    const gone = r.status === 403 || r.status === 404;
    if (!gone && typeof r.data?.valid !== 'boolean') return { error: 'network' };
    await chrome.storage.local.set({ license: { ...license, valid: !gone && r.data.valid, checkedAt: Date.now() } });
    return { ok: true };
  },
  async deactivate() {
    const license = await readLicense();
    if (!license?.key) return { ok: true };
    const r = await release(license);
    // 403 and 404 mean the shop no longer has this seat, which is what was asked for.
    if (!r.ok && r.status !== 403 && r.status !== 404) return { error: 'network' };
    await chrome.storage.local.remove('license');
    return { ok: true };
  },
};
// One licence request at a time.
let licenseQueue = Promise.resolve();
const licenseJob = (name, msg) => (licenseQueue = licenseQueue.then(() => startTrial()).then(() => licenseJobs[name](msg)).catch(() => ({ error: 'network' })));
chrome.runtime.onInstalled.addListener(() => licenseJob('check'));
chrome.runtime.onStartup.addListener(() => licenseJob('check'));

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (msg.type === 'options') {
    if (msg.section === 'license') chrome.tabs.create({ url: chrome.runtime.getURL('src/ui/options.html#rn-section-license') });
    else chrome.runtime.openOptionsPage();
    return;
  }
  if (msg.type === 'license') {
    // Web pages only get the daily recheck. Entering or removing a key belongs to the extension's own pages.
    const ownPage = sender.origin === location.origin;
    const job = ownPage && Object.hasOwn(licenseJobs, msg.job) ? msg.job : 'check';
    if (!RN.SHOP.productIds.length) { reply({ ok: true }); return; }
    licenseJob(job, job === 'check' ? { force: ownPage && msg.force === true } : msg).then(reply);
    return true;
  }
  const job = { segments, votes, lyrics }[msg.type];
  if (!job || (msg.type !== 'lyrics' && !VIDEO_ID.test(msg.videoId))) return;
  job(msg).then((data) => reply({ data }), (e) => reply({ error: String(e.message || e) }));
  return true;
});

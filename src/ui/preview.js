// Popup and options request a small image from the YouTube content script.
// The in-page panel can sample its own player directly.
async function readPreview() {
  if (RN.previewFrame) return RN.previewFrame();
  const tabs = await chrome.tabs.query({ currentWindow: true, url: 'https://www.youtube.com/watch*' });
  const source = tabs.find(tab => tab.active) || tabs.find(tab => tab.audible) ||
    tabs.filter(tab => !tab.discarded).sort((a, b) => b.lastAccessed - a.lastAccessed)[0];
  if (!source) return null;
  return chrome.tabs.sendMessage(source.id, { type: 'previewFrame' }, { frameId: 0 });
}

RN.makePreview = (id) => {
  const sample = chrome.runtime.getURL('src/ui/alpine.jpg');
  const image = (className) => RN.h('img', { class: className, src: sample, alt: '', draggable: 'false' });
  return RN.h('div', { class: 'rn-preview', 'data-section': id, 'aria-hidden': 'true' },
    RN.h('div', { class: 'rn-preview-frame' },
      id === 'glow' && image('rn-preview-aura'),
      image('rn-preview-screen'),
      id === 'subs' && RN.h('div', { class: 'rn-caption' }, RN.h('span'), RN.h('span'))),
    RN.h('span', { class: 'rn-preview-label' }, RN.t('preview')),
    RN.h('span', { class: 'rn-preview-time' }));
};

RN.watchPreviews = (refs) => {
  const previews = Object.values(refs).map(ref => ref.preview).filter(Boolean);
  const glow = refs.glowOn.preview;
  const subs = refs.subsOn.preview;
  const sample = chrome.runtime.getURL('src/ui/alpine.jpg');
  const visible = new Set();
  let timer, busy = false, frame = null;

  function updateLighting() {
    const { glowOn, glowPreset, glowArea, glowReach } = refs;
    glow.dataset.enabled = String(glowOn.control.checked);
    glow.dataset.preset = glowPreset.control.value;
    glow.dataset.area = glowArea.control.value;
    RN.styleGlow(glow.querySelector('.rn-preview-aura'), {
      glowPreset: glowPreset.control.value,
      glowArea: glowArea.control.value,
      glowReach: Number(glowReach.control.value),
    }, .2);
  }

  function updateCaptions() {
    const caption = subs.querySelector('.rn-caption');
    caption.dataset.look = refs.subsStyle.control.value;
    caption.style.fontSize = 11 * refs.subsSize.control.value / 100 + 'px';
    caption.toggleAttribute('data-blur', refs.subsBlur.control.checked);
    const lang = refs.subsLang.control.value;
    caption.firstChild.textContent = frame?.original || RN.STR.captionExample[lang === 'en' ? 0 : 1];
    const sampleCaption = RN.STR.captionExample[RN.LOCALES.indexOf(lang)];
    caption.lastChild.textContent = frame?.original ? frame.translation || '' : sampleCaption;
  }

  function paint(preview) {
    const src = frame?.image || sample;
    for (const image of preview.querySelectorAll('img')) {
      if (image.src !== src) image.src = src;
    }
    const playback = preview.dataset.section === 'play';
    preview.querySelector('.rn-preview-label').textContent = frame ? 'YouTube' : RN.t('preview');
    preview.querySelector('.rn-preview-time').textContent = frame
      ? (playback ? frame.speed + '× · ' : '') + frame.time : '';
    if (preview === subs) updateCaptions();
  }

  async function refresh() {
    clearTimeout(timer);
    if (busy || !visible.size || document.hidden) return;
    busy = true;
    try { frame = await readPreview(); }
    catch { frame = null; } // Unloaded tab, or a page opened before the extension was installed.
    busy = false;
    if (!visible.size || document.hidden) return;
    for (const preview of visible) paint(preview);
    timer = setTimeout(refresh, frame ? 250 : 1600);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    refresh();
  });
  for (const preview of previews) observer.observe(preview);
  document.addEventListener('visibilitychange', refresh);
  refs.glowReach.control.addEventListener('input', updateLighting);
  refs.subsSize.control.addEventListener('input', updateCaptions);
  return {
    sync() { updateLighting(); updateCaptions(); },
    stop() {
      observer.disconnect();
      visible.clear();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    },
  };
};

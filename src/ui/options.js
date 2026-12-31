(async () => {
  const settings = await RN.loadSettings();
  document.head.prepend(RN.h('style', {}, RN.PANEL_CSS));
  document.documentElement.lang = RN.LOCALES[RN.locale];

  const app = document.getElementById('app');
  const refs = {};
  const status = RN.h('p', { class: 'rn-status', role: 'status' });
  const empty = RN.h('p', { class: 'rn-empty', role: 'status' });
  const say = (key, vars, error = false) => {
    status.toggleAttribute('data-error', error);
    status.textContent = RN.t(key, vars);
  };
  const lastNotice = sessionStorage.getItem('rn-options-notice');
  if (lastNotice) {
    sessionStorage.removeItem('rn-options-notice');
    say(...JSON.parse(lastNotice));
  }

  const keys = [['Alt+P', 'k_panel'], ['Alt+M', 'k_listen'], ['Alt+W', 'k_fill'], ['Alt+E', 'arrangeTitle'], ['Alt+B', 'k_blur'], ['Alt+J / K / L', 'k_jkl']];
  const button = (key, icon, run, modifier = '') => RN.h('button', {
    type: 'button', class: `rn-button ${modifier}`, onclick: run,
  }, icon && RN.panelIcon(icon), RN.t(key));

  async function exportFile() {
    try {
      const data = { app: 'rap-nho', version: 1, settings: await RN.loadSettings() };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      RN.h('a', { href: url, download: 'atelier-for-youtube-settings.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = '';
    } catch { say('backupFailed', undefined, true); }
  }

  async function applyPatch(patch, key, vars) {
    try {
      if (Object.hasOwn(patch, 'uiLang') && patch.uiLang !== (await RN.loadSettings()).uiLang) {
        sessionStorage.setItem('rn-options-notice', JSON.stringify([key, vars]));
      }
      await RN.save(patch);
      say(key, vars);
    } catch {
      sessionStorage.removeItem('rn-options-notice');
      say('backupFailed', undefined, true);
    }
  }

  const picker = RN.h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const [file] = picker.files;
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data?.app !== 'rap-nho' || !data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
        throw new Error('Invalid backup');
      }
      const entries = Object.entries(data.settings).filter(([key, value]) =>
        Object.hasOwn(RN.DEFAULTS, key) && RN.validSetting(key, value));
      await applyPatch(Object.fromEntries(entries), 'imported', { n: entries.length });
    } catch { say('importBad', undefined, true); }
    finally { picker.value = ''; }
  } });

  const reset = RN.h('dialog', { class: 'rn-confirm', 'aria-labelledby': 'rn-reset-title', 'aria-describedby': 'rn-reset-detail' },
    RN.h('h2', { id: 'rn-reset-title' }, RN.t('resetBtn')),
    RN.h('p', { id: 'rn-reset-detail' }, RN.t('resetDetail')),
    RN.h('form', { class: 'rn-actions', method: 'dialog' },
      RN.h('button', { class: 'rn-button', value: 'cancel', autofocus: true }, RN.t('cancelBtn')),
      RN.h('button', { class: 'rn-button rn-button-primary', value: 'reset' }, RN.t('resetBtn'))));
  reset.addEventListener('close', () => {
    if (reset.returnValue === 'reset') applyPatch(RN.DEFAULTS, 'resetDone');
  });

  function section(id, title, content, items = []) {
    const target = `rn-section-${id}`;
    return {
      target, title, items,
      link: RN.h('a', { href: `#${target}` }, RN.panelIcon(id), RN.h('span', {}, title)),
      element: RN.h('section', { id: target, class: 'rn-options-section rn-card', 'aria-labelledby': `${target}-title` },
        RN.h('header', { class: 'rn-options-section-head' }, RN.panelIcon(id),
          RN.h('h2', { id: `${target}-title` }, title)), content),
    };
  }

  // Entering, checking and removing the licence key. The background worker does the talking to the shop.
  function licenseCard() {
    const state = RN.h('p', { role: 'status' });
    const note = RN.h('p', { class: 'rn-status', role: 'status' });
    const input = RN.h('input', { id: 'rn-license-key', class: 'rn-key', type: 'text', autocomplete: 'off', spellcheck: 'false',
      maxlength: 200, placeholder: RN.t('licKey'), 'aria-label': RN.t('licKey') });
    const shown = RN.h('code', { class: 'rn-key-shown' });
    const errors = { notFound: 'licErrNotFound', limit: 'licErrLimit', revoked: 'licStatusRevoked', product: 'licErrProduct', network: 'licErrNetwork' };
    const card = RN.h('div', { class: 'rn-card rn-license' });
    const run = async (job, extra, doneKey) => {
      card.inert = true;
      note.removeAttribute('data-error');
      note.textContent = RN.t('licWorking');
      const reply = await chrome.runtime.sendMessage({ type: 'license', job, ...extra }).catch(() => null);
      card.inert = false;
      note.toggleAttribute('data-error', !reply?.ok);
      note.textContent = reply?.ok ? (doneKey ? RN.t(doneKey) : '') : RN.t(errors[reply?.error] || 'licErrNetwork');
      if (reply?.ok && job === 'activate') input.value = '';
      await refresh();
    };
    const entry = RN.h('form', { class: 'rn-license-entry', onsubmit: (event) => {
      event.preventDefault();
      if (input.value.trim()) run('activate', { key: input.value });
    } }, input, RN.h('button', { class: 'rn-button rn-button-primary' }, RN.t('licActivate')));
    const hint = RN.h('p', { class: 'rn-hint' }, RN.t('licKeyHint'));
    const buy = /^https:\/\//.test(RN.SHOP.checkoutUrl) && RN.h('a', { class: 'rn-button', href: RN.SHOP.checkoutUrl, target: '_blank', rel: 'noopener noreferrer' }, RN.t('licBuy'));
    const owned = RN.h('div', { class: 'rn-actions' }, shown,
      button('licRecheck', 'reset', () => run('check', { force: true })),
      button('licDeactivate', null, () => run('deactivate', {}, 'licRemoved'), 'rn-button-danger'));
    const shop = RN.h('div', { class: 'rn-actions' }, buy);
    card.append(state, owned, entry, hint, shop, note);
    async function refresh() {
      const { license, trialStart } = await chrome.storage.local.get({ license: null, trialStart: null });
      const now = RN.licenseState(license, trialStart);
      const lines = [];
      if (now.status === 'pro') lines.push(RN.t('licStatusPro'));
      if (now.problem) lines.push(RN.t(now.problem === 'stale' ? 'licStatusStale' : 'licStatusRevoked'));
      if (now.status === 'trial') lines.push(RN.t('proTrial', { n: now.daysLeft }));
      if (now.status === 'free' && !now.problem) lines.push(RN.t('licStatusFree'));
      state.textContent = lines.join(' ');
      const has = typeof license?.key === 'string' && !!license.key;
      owned.hidden = !has;
      shown.textContent = has ? `••••${license.key.slice(-4)}` : '';
      // A key that no longer works can be replaced without removing it first.
      entry.hidden = hint.hidden = has && now.problem !== 'revoked';
      shop.hidden = !buy || now.status === 'pro';
    }
    refresh();
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && RN.LICENSE_KEYS.some((key) => key in changes)) refresh();
    });
    chrome.runtime.sendMessage({ type: 'license' }).catch(() => {});
    return card;
  }

  const sections = RN.SCHEMA.map((group) => section(group.id, RN.t(`sec_${group.id}`), RN.renderSection(group, refs), group.items));
  if (RN.SHOP.productIds.length) sections.unshift(section('license', RN.t('sec_license'), licenseCard()));
  const shortcutList = RN.h('dl', { class: 'rn-card rn-keys' }, keys.map(([chord, description]) => RN.h('div', {},
    RN.h('dt', {}, RN.h('kbd', {}, chord)), RN.h('dd', {}, RN.t(description)))));
  sections.push(
    section('shortcuts', RN.t('shortcuts'), shortcutList),
    section('backup', RN.t('backup'), [
      RN.h('div', { class: 'rn-actions' },
        button('exportBtn', 'download', exportFile),
        button('importBtn', 'upload', () => picker.click()),
        button('resetBtn', 'reset', () => { reset.returnValue = ''; reset.showModal(); }, 'rn-button-danger')),
      picker, status, reset,
    ]),
  );

  const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').replace(/đ/g, 'd');
  const searchLabel = RN.t('searchSettings');
  const search = RN.h('input', { type: 'search', placeholder: searchLabel, 'aria-label': searchLabel, oninput: filter });
  function filter() {
    const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    const matches = (text) => terms.every((term) => normalize(text).includes(term));
    let visible = false;
    for (const { title, items, element, link } of sections) {
      const wholeSection = matches(title);
      const shownKeys = new Set(items.filter(({ key }) => {
        const label = key === 'theme' ? Object.keys(RN.THEMES).map(RN.themeName).join(' ') : RN.t(key);
        return matches(`${title} ${key} ${label}`);
      }).map(({ key }) => key));
      for (const { key, needs } of items) {
        if (needs && shownKeys.has(key)) shownKeys.add(needs);
      }
      for (const { key } of items) refs[key].row.hidden = !wholeSection && !shownKeys.has(key);
      element.hidden = link.hidden = !wholeSection && shownKeys.size === 0;
      visible ||= !element.hidden;
    }
    empty.textContent = visible ? '' : RN.t('noSettingsFound');
    if (window.scrollY > search.offsetHeight) window.scrollTo(0, 0);
  }
  function updateLocation() {
    for (const { target, link } of sections) {
      if (location.hash === `#${target}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  app.append(RN.h('header', { class: 'rn-options-header rn-banner' }, RN.brand()),
    RN.h('div', { class: 'rn-options-layout' },
      RN.h('aside', { class: 'rn-options-sidebar rn-card' },
        RN.h('div', { class: 'rn-search' }, RN.panelIcon('search'), search),
        RN.h('nav', { class: 'rn-options-nav', 'aria-label': RN.t('allSettings') }, sections.map(({ link }) => link))),
      RN.h('main', { class: 'rn-options-main' }, empty, sections.map(({ element }) => element))));

  updateLocation();
  addEventListener('hashchange', updateLocation);
  RN.watchPanel(refs, settings);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.uiLang) location.reload();
  });
})();

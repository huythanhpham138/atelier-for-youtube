// Keep the in-page settings isolated from YouTube's styles and shortcuts.
RN.drawer = (() => {
  let host, unwatch, returnFocus;
  const outside = (event) => {
    if (!event.composedPath().includes(host) && !event.target.closest?.('.rn-btn-panel')) close();
  };
  const escape = (event) => {
    if (event.key !== 'Escape' || host.shadowRoot.querySelector(':popover-open')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    close(true);
  };

  function close(restoreFocus = false) {
    if (!host) return;
    unwatch();
    host.remove();
    host = null;
    removeEventListener('pointerdown', outside, true);
    removeEventListener('keydown', escape, true);
    if (restoreFocus && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function toggle() {
    if (host) {
      close(true);
      return true;
    }
    returnFocus = document.activeElement === document.body
      ? document.querySelector('.rn-btn-panel') : document.activeElement;
    host = RN.h('div', { class: 'rn-drawer' });
    const shadow = host.attachShadow({ mode: 'open' });
    const root = RN.h('div', { class: 'rn-ui rn-panel drawer', role: 'dialog', 'aria-label': RN.t('quickSettings') });
    shadow.append(RN.h('style', {}, RN.PANEL_CSS), root);
    unwatch = RN.renderPanel(root, {
      settings: RN.state.stored,
      onClose: () => close(true),
      openOptions: () => chrome.runtime.sendMessage({ type: 'options' }),
    });
    for (const type of ['keydown', 'keypress', 'keyup']) {
      host.addEventListener(type, (event) => { if (!event.altKey) event.stopPropagation(); });
    }
    (document.fullscreenElement || document.documentElement).append(host);
    root.querySelector('[role=tab][aria-selected=true]').focus();
    addEventListener('pointerdown', outside, true);
    addEventListener('keydown', escape, true);
    return true;
  }

  document.addEventListener('fullscreenchange', () => close());
  RN.modules.push({ keys: { KeyP: toggle } });
  return { toggle, close };
})();

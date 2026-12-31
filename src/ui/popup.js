(async () => {
  document.head.append(RN.h('style', {}, RN.PANEL_CSS));
  const settings = await RN.loadSettings();
  document.documentElement.lang = RN.LOCALES[RN.locale];
  RN.renderPanel(document.getElementById('app'), {
    settings,
    openOptions: async () => {
      await chrome.runtime.openOptionsPage();
      window.close();
    },
  });
})();

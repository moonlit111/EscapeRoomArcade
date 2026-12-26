// Entry point for Doors & Rooms v1.9.4 Web Edition
(function () {
  window.addEventListener('DOMContentLoaded', function () {
    window.DR.init();
    window.DR_UI.init();
    // Optional URL hash shortcut e.g. index.html#1-1 or index.html#menu
    if (location.hash && /^#\d+-\d+$/.test(location.hash)) {
      var parts = location.hash.slice(1).split('-');
      var ch = parseInt(parts[0], 10);
      var st = parseInt(parts[1], 10);
      if (window.DR_DATA && window.DR_DATA.stages[ch + '-' + st]) {
        window.DR.loadStage(ch, st);
        return;
      }
    } else if (location.hash === '#menu') {
      window.DR.setScene('menu');
      return;
    } else if (location.hash === '#intro') {
      window.DR.setScene('intro');
      return;
    }
    // Start with the authentic GAMEDAY LogoLayer -> IntroLayer -> MainMenuLayer flow
    window.DR.setScene('logo');
  });
})();

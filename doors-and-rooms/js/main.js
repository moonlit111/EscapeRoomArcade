// Entry point for Doors & Rooms v1.9.4 Web Edition
(function () {
  window.addEventListener('DOMContentLoaded', async function () {
    window.DR_UI.init();
    window.loadingTitleArt = true;
    const images = [window.DR_SCREENS.preloadMenu(), window.titleArtReady];
    if (!/^#\d+-\d+$/.test(location.hash) && location.hash !== '#menu') {
      const intro = ['title_bg.png', window.DR_UI.getLang().logo, 'title_start.png'];
      for (const name of intro) {
        const image = window.DR.getImg(name);
        if (image.decode) images.push(image.decode().catch(() => {}));
      }
    }
    await Promise.all(images);
    window.loadingTitleArt = false;
    window.DR.init();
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

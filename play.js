(() => {
  const button = document.querySelector('#player-bar button');
  const loading = document.getElementById('player-loading');
  const state = document.getElementById('player-state');
  const root = document.documentElement;
  const isDoors = !!document.getElementById('game-canvas');
  const credit = document.getElementById('translator');
  window.titleArtReady = Promise.all([...document.querySelectorAll('#translator img')].map(img =>
    img.decode ? img.decode().catch(() => {}) : Promise.resolve()
  ));
  window.showTranslator = visible => {
    if (credit && credit.hidden === visible) credit.hidden = !visible;
  };
  if (!document.fullscreenEnabled) button.hidden = true;
  button.addEventListener('click', async () => {
    try { await root.requestFullscreen(); }
    catch { button.hidden = true; }
  });
  if (isDoors) window.addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.altKey || e.metaKey || e.repeat || button.hidden) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else button.click();
  });

  // One retry per image for a dropped connection. No duplicate low-resolution pack.
  window.retryTexture = function (img, onFailure) {
    img.onerror = () => {
      img.onerror = onFailure || null;
      const src = img.src;
      setTimeout(() => { img.src = src; }, 350);
    };
  };
  function showError() {
    root.classList.remove('stage-loading');
    state.textContent = '加载未完成，请检查网络后';
    const retry = document.createElement('a');
    retry.href = location.href;
    retry.textContent = '重新加载';
    retry.onclick = event => { event.preventDefault(); location.reload(); };
    state.append(retry);
  }
  window.addEventListener('error', e => {
    if (e.target instanceof HTMLScriptElement || e.error) showError();
  }, true);
  window.addEventListener('load', () => {
    const boot = Date.now();
    const id = setInterval(() => {
      const started = !isDoors && typeof ready !== 'undefined' && ready;
      const displayed = started && (typeof hasPainted === 'undefined' || hasPainted);
      if (isDoors ? !window.loadingTitleArt && window.DR && window.DR_UI && window.DR_SCREENS && DR.getScene() : displayed) {
        clearInterval(id);
        loading.hidden = true;
      } else if ((!started && !window.loadingTitleArt && Date.now() - boot > 15000) || (!isDoors && typeof failed !== 'undefined' && failed)) {
        clearInterval(id);
        showError();
      }
    }, 60);
  });
})();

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
    loading.hidden = false;
    state.textContent = '加载未完成，请检查网络后';
    const retry = document.createElement('a');
    retry.href = location.href;
    retry.textContent = '重新加载';
    retry.onclick = event => { event.preventDefault(); location.reload(); };
    state.append(retry);
  }
  const error = document.createElement('div');
  error.className = 'stage-error';
  error.hidden = true;
  error.innerHTML = '<span role="status"></span><button type="button">重试</button>';
  document.body.append(error);
  const retry = error.querySelector('button');
  const meter = document.querySelector('#stage-progress .stage-meter');
  function progress(value) {
    if (!meter || meter.getAttribute('aria-valuenow') === String(value)) return;
    meter.setAttribute('aria-valuenow', value);
    meter.querySelector('.stage-track div').style.width = value + '%';
    meter.querySelector('span').textContent = value + '%';
  }
  // Count completed assets once, even when a failed download needs several attempts.
  window.stageProgress = {
    async load(jobs) {
      const total = jobs.length;
      let done = 0;
      progress(total ? 0 : 100);
      root.classList.add('stage-loading');
      if (!isDoors) loading.hidden = true;
      window.showTranslator(false);
      while (jobs.length) {
        const failed = [];
        async function worker() {
          while (jobs.length) {
            const job = jobs.shift();
            try { await job(); }
            catch { failed.push(job); continue; }
            progress(Math.floor(++done * 100 / total));
          }
        }
        await Promise.all(Array.from({ length: 12 }, worker));
        if (!failed.length) break;
        error.querySelector('span').textContent = `${failed.length} 个文件加载失败`;
        error.hidden = false;
        await new Promise(resolve => retry.addEventListener('click', resolve, { once: true }));
        error.hidden = true;
        jobs = failed;
      }
    },
    finish() {
      loading.hidden = true;
      root.classList.remove('stage-loading');
    },
    fail: showError
  };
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
        // A direct stage link has no previous frame. Keep the startup icon
        // until the first room is ready, just as on a normal launch.
        if (!isDoors || DR.getScene() !== 'loading') loading.hidden = true;
      } else if ((!started && !window.loadingTitleArt && Date.now() - boot > 15000) || (!isDoors && typeof failed !== 'undefined' && failed)) {
        clearInterval(id);
        showError();
      }
    }, 60);
  });
})();

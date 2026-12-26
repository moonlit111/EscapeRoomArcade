// Audio Manager for Doors & Rooms v1.9.4 (file:// compatible, autoplay unlock)
window.DR_AUDIO = (function () {
  var muted = false;
  try {
    muted = localStorage.getItem('dr_muted') === '1';
  } catch (e) {}

  var activeSfx = {};
  var bgmEl = null;
  var bgmSrc = null;
  var bgmVol = 0.45;
  var pendingBgm = null;
  var unlocked = false;

  function normPath(name) {
    if (!name) return '';
    var s = String(name).trim().replace(/\\/g, '/');
    s = s.replace(/\.mp3$/i, '').replace(/\.ogg$/i, '');
    if (s.indexOf('assets/') === 0) return s + '.ogg';
    if (s.indexOf('Sound/') === 0) return 'assets/' + s + '.ogg';
    return 'assets/Sound/' + s + '.ogg';
  }

  function unlock() {
    unlocked = true;
    if (!muted && pendingBgm) {
      var info = pendingBgm;
      pendingBgm = null;
      startBgmInternal(info.src, info.vol);
    } else if (!muted && bgmEl && bgmEl.paused) {
      try {
        var p = bgmEl.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
  }

  function startBgmInternal(src, vol) {
    try {
      var a = new Audio(src);
      a.loop = true;
      a.volume = vol;
      bgmEl = a;
      bgmSrc = src;
      bgmVol = vol;
      var p = a.play();
      if (p && p.catch) {
        p.catch(function () {
          // Blocked by browser autoplay policy until first user gesture
          pendingBgm = { src: src, vol: vol };
        });
      }
    } catch (e) {}
  }

  function play(name, volume) {
    if (muted || !name) return;
    var src = normPath(name);
    if (!src) return;
    try {
      var a = new Audio(src);
      a.volume = typeof volume === 'number' ? volume : 0.85;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
      if (!activeSfx[src]) activeSfx[src] = [];
      activeSfx[src].push(a);
      a.onended = function () {
        var list = activeSfx[src];
        if (!list) return;
        var idx = list.indexOf(a);
        if (idx !== -1) list.splice(idx, 1);
      };
    } catch (e) {}
  }

  function stop(name) {
    if (!name) return;
    var src = normPath(name);
    var list = activeSfx[src];
    if (list) {
      for (var i = 0; i < list.length; i++) {
        try {
          list[i].pause();
          list[i].currentTime = 0;
        } catch (e) {}
      }
      activeSfx[src] = [];
    }
    if (bgmSrc === src) stopBgm();
  }

  function stopAllSfx() {
    for (var k in activeSfx) {
      var list = activeSfx[k];
      for (var i = 0; i < list.length; i++) {
        try {
          list[i].pause();
          list[i].currentTime = 0;
        } catch (e) {}
      }
    }
    activeSfx = {};
  }

  function playBgm(name, volume) {
    var src = normPath(name);
    var vol = typeof volume === 'number' ? volume : 0.45;
    if (!src) return;
    if (bgmSrc === src && bgmEl && !bgmEl.paused) return;
    stopBgm();
    bgmSrc = src;
    bgmVol = vol;
    if (muted) return;
    startBgmInternal(src, vol);
  }

  function stopBgm() {
    pendingBgm = null;
    if (bgmEl) {
      try {
        bgmEl.pause();
        bgmEl.currentTime = 0;
      } catch (e) {}
      bgmEl = null;
    }
    bgmSrc = null;
  }

  function isMuted() { return muted; }

  function setMuted(val) {
    muted = !!val;
    try { localStorage.setItem('dr_muted', muted ? '1' : '0'); } catch (e) {}
    if (muted) {
      stopAllSfx();
      if (bgmEl) {
        try { bgmEl.pause(); } catch (e) {}
      }
    } else if (bgmSrc) {
      var s = bgmSrc;
      var v = bgmVol;
      bgmEl = null;
      startBgmInternal(s, v);
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  return {
    play: play,
    stop: stop,
    stopAllSfx: stopAllSfx,
    playBgm: playBgm,
    stopBgm: stopBgm,
    unlock: unlock,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute
  };
})();

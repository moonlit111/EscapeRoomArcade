// Doors & Rooms v1.9.4 — Faithful 1:1 Cocos2d-x Canvas Screens
// Ports LogoLayer, IntroLayer, MainMenuLayer (Depth 0 & Depth 1), EndingLayer, CreditLayer, GameEndingLayer
window.DR_SCREENS = (function () {
  var VIEW_W = 800;
  var VIEW_H = 480;

  // Exact static layout tables extracted from libMyGame.so
  var MAX_STAGE = [0, 14, 14, 8, 11, 6, 10, 3];
  var PAGE_STAGE = [0, 3, 3, 3, 4, 2, 4, 1];
  // STAGE_MENUPOS[ch] = [x0, y0, halfW, halfH]
  var STAGE_MENUPOS = [
    [0, 0, 0, 0],
    [34, 175, 73, 108],
    [34, 175, 73, 108],
    [60, 110, 110, 120],
    [60, 105, 130, 120],
    [60, 135, 130, 120],
    [60, 135, 130, 120],
    [60, 135, 130, 120]
  ];
  var STAGE_MENU_MAG = [
    [0, 0],
    [146, 127],
    [146, 127],
    [221, 0],
    [221, 0],
    [221, 0],
    [221, 0],
    [221, 0]
  ];
  // Exact [x, y, halfW, halfH] inside each stage button from libMyGame.so (drawn centered at x+halfW, y+halfH!)
  var STAGE_FONTPOS = [
    [0, 0, 0, 0], [48, 157, 8, 15], [46, 46, 13, 19], [64, 110, 35, 42],
    [30, 75, 35, 42], [35, 55, 35, 42], [15, 65, 35, 42], [35, 45, 35, 42]
  ];
  var STAGE_FONTPOS_HIPONE = [
    [0, 0, 0, 0], [63, 157, 8, 15], [68, 46, 13, 19], [89, 110, 35, 42],
    [55, 75, 35, 42], [60, 55, 35, 42], [40, 65, 35, 42], [60, 50, 35, 42]
  ];
  var STAGE_FONTPOS_STAGE = [
    [0, 0, 0, 0], [78, 157, 8, 15], [87, 46, 13, 19], [115, 110, 35, 42],
    [80, 75, 35, 42], [85, 55, 35, 42], [65, 65, 30, 42], [85, 55, 35, 42]
  ];
  var STAGE_FONTPOS_STAGE2 = [
    [0, 0, 0, 0], [82, 157, 8, 15], [108, 46, 13, 19], [115, 110, 35, 42],
    [85, 75, 35, 42], [90, 55, 35, 42], [0, 65, 0, 42], [90, 55, 35, 42]
  ];
  // Bonus stage thresholds (uses c{ch}_button_2.png and gold keys)
  var SILVER_COUNT = [0, 10, 10, 7, 10, 5, 10, 3];

  // Exact Top Bar digit positions relative to intro_menu_top.png bottom-left (0, 414)
  var COIN_POS = [
    [700, 30], [684, 30], [668, 30], [648, 30], [632, 30], [658, 31]
  ];
  var TIME_POS = [
    [119, 28], [103, 28], [80, 28], [63, 28], [40, 28], [25, 28]
  ];
  // Smooth ping-pong glow across the 5 matching GET NOW frames (clt_6 is an unrelated legacy sprite)
  var CLT_PULSE_FRAMES = [1, 2, 3, 4, 5, 4, 3, 2];

  // ===== Scene States =====
  var logoState = { t: 0, done: false };
  var introState = { t: 0 };

  var menuState = {
    depth: 0,           // 0 = Chapter Carousel (gl_iMenu=1), 1 = Stage Select (gl_iMenu=2)
    curChap: 1,         // 0=GAMEDAY, 1..7=Chapters 1..7, 8=Coming Soon
    chapOffset: 1,      // Smooth animated offset
    chapFrom: 1,
    chapTo: 1,
    chapAnimT: 1,
    chapAnimDur: 0.2,
    entryScale: 0,      // 0 -> 1 over 0.5s on Depth enter

    stagePage: 0,       // Current page in Depth 1
    pageOffset: 0,
    pageFrom: 0,
    pageTo: 0,
    pageAnimT: 1,
    pageAnimDur: 0.2,

    dragActive: false,
    dragStartX: 0,
    dragDx: 0,

    // Release zoom+fade animation before entering Depth 1 or Stage
    releasing: null,    // { kind:'chap'|'stage', index, t, onDone }

    // Settings slide-up drawer
    settingOpen: false,
    settingY: 44 - 170,
    settingFromY: 44 - 170,
    settingToY: 44 - 170,
    settingAnimT: 1,

    // Button pressed highlight state
    pressedBtn: null,

    // Top bar collect button animation & flying coins
    cltTimer: 0,
    flyingCoins: [],    // { phase, t, x, y, sx, opacity, delay, sndPlayed }

    // Popups inside MainMenu: 'ch4_warn' | 'update_c8' | null
    popup: null,
    popupScale: 0
  };

  var endingState = {
    phase: 'bg_fade',   // 'bg_fade' -> 'frames' -> 'delay' -> 'popup'
    t: 0,
    bgAlpha: 0,
    frameIdx: 0,        // 0..5 -> gameover_1..6.png
    popupScale: 0,
    pressedBtn: null
  };

  var creditState = {
    scrollY: 0,
    minY: 0,
    maxY: 0,
    pressedBack: false
  };

  var gameEndingState = { t: 0, done: false };

  function hitRect(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  // ===== Scene Enter Hooks =====
  function onSceneEnter(name) {
    window.showTranslator(name === 'intro');
    if (name === 'logo') {
      logoState.t = 0;
      logoState.done = false;
    } else if (name === 'intro') {
      introState.t = 0;
      window.DR_AUDIO.playBgm('Sound/tmp');
    } else if (name === 'menu') {
      window.DR_AUDIO.playBgm('Sound/tmp');
      menuState.releasing = null;
      menuState.dragActive = false;
      menuState.dragDx = 0;
      menuState.pressedBtn = null;
      menuState.entryScale = 0;
      menuState.chapOffset = menuState.curChap;
      menuState.chapAnimT = 1;
      menuState.pageOffset = menuState.stagePage;
      menuState.pageAnimT = 1;
    } else if (name === 'ending') {
      window.DR_AUDIO.stopBgm();
      window.DR_AUDIO.playBgm('Sound/snd_e10', 0.75);
      endingState.phase = 'bg_fade';
      endingState.t = 0;
      endingState.bgAlpha = 0;
      endingState.frameIdx = 0;
      endingState.popupScale = 0;
      endingState.pressedBtn = null;
    } else if (name === 'credit') {
      creditState.scrollY = 0;
      creditState.pressedBack = false;
    } else if (name === 'game_ending') {
      gameEndingState.t = 0;
      gameEndingState.done = false;
    }
  }

  async function preloadMenu() {
    // Include the offscreen cards, both states of every progress key and
    // all stage pages. Settings can swap the art while the menu is open.
    const pending = [];
    const menu = /^Menu\/(intro_(c\d_logo|bg\.|arrow\.|menu_|top_)|Key\/|c[1-7]_button|coin\.|new\.|p[01]\.|update_c8\.)/;
    const overlay = /^Inventory\/(side|inven_attn3|button_close_[01])\.png$/;
    for (const [path, spec] of Object.entries(window.DR_HD)) {
      if (!menu.test(path) && !overlay.test(path)) continue;
      pending.push([path, false]);
      if (spec[2] & 2) pending.push([path, true]);
    }
    const state = document.getElementById('player-state');
    const loadingText = state.textContent;
    while (pending.length) {
      const failed = [];
      async function worker() {
        while (pending.length) {
          const job = pending.shift();
          try { await window.DR.preloadMenuImage(...job); }
          catch { failed.push(job); }
        }
      }
      await Promise.all(Array.from({ length: 12 }, worker));
      if (!failed.length) break;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = '重试';
      state.replaceChildren('章节图片加载失败 ', retry);
      await new Promise(resolve => retry.addEventListener('click', resolve, { once: true }));
      state.textContent = loadingText;
      pending.push(...failed);
    }
  }

  function openMenuAt(ch, depth) {
    if (typeof ch === 'number') {
      menuState.curChap = Math.max(0, Math.min(8, ch));
      menuState.chapOffset = menuState.curChap;
    }
    menuState.depth = depth ? 1 : 0;
    menuState.stagePage = 0;
    menuState.pageOffset = 0;
    menuState.popup = null;
    window.DR.setScene('menu', 0.25);
  }

  // ===== Helpers for MainMenu =====
  function startChapSlide(newChap) {
    newChap = Math.max(0, Math.min(8, newChap));
    if (newChap === menuState.curChap && Math.abs(menuState.dragDx) < 1) return;
    menuState.chapFrom = menuState.chapOffset;
    menuState.curChap = newChap;
    menuState.chapTo = newChap;
    menuState.chapAnimT = 0;
    menuState.chapAnimDur = 0.2;
    window.DR_AUDIO.play('snd_e19', 0.75);
  }

  function startPageSlide(newPage) {
    var maxP = Math.max(1, PAGE_STAGE[menuState.curChap] || 1) - 1;
    newPage = Math.max(0, Math.min(maxP, newPage));
    if (newPage === menuState.stagePage && Math.abs(menuState.dragDx) < 1) return;
    menuState.pageFrom = menuState.pageOffset;
    menuState.stagePage = newPage;
    menuState.pageTo = newPage;
    menuState.pageAnimT = 0;
    menuState.pageAnimDur = 0.2;
    window.DR_AUDIO.play('snd_e19', 0.75);
  }

  function toggleSettings() {
    window.DR_AUDIO.play('snd_e02', 0.7);
    menuState.settingOpen = !menuState.settingOpen;
    menuState.settingFromY = menuState.settingY;
    menuState.settingToY = menuState.settingOpen ? 44 : (44 - 170);
    menuState.settingAnimT = 0;
  }

  function spawnCoinCollectAni(amount) {
    for (var i = 0; i < 4; i++) {
      menuState.flyingCoins.push({
        delay: i * 0.12,
        phase: 0, // 0: wait, 1: 140->300 (0.2s), 2: 300->600 (0.5s), 3: burst scale 2 + fadeOut (0.5s)
        t: 0,
        x: 140,
        y: 414 + 23,
        sx: 1,
        opacity: 1,
        amount: i === 3 ? amount : 0
      });
    }
  }

  function getStageBtnCenter(ch, idx, pageOff) {
    var mp = STAGE_MENUPOS[ch] || [34, 175, 73, 108];
    var mag = STAGE_MENU_MAG[ch] || [146, 127];
    if (ch === 1 || ch === 2) {
      var page = Math.floor(idx / 5);
      var col = idx % 5;
      var bx = (page - pageOff) * VIEW_W + mp[0] + col * mag[0] + mp[2];
      var by = (col % 2 === 0) ? (mp[1] + mag[1]) : (mp[1] - mag[1] + mp[3]);
      return { x: bx, y: by, page: page };
    } else {
      var page = Math.floor(idx / 3);
      var col = idx % 3;
      var bx = (page - pageOff) * VIEW_W + mp[0] + col * mag[0] + mp[2];
      var by = mp[1] + mp[3];
      return { x: bx, y: by, page: page };
    }
  }

  function isBonusStage(ch, st) {
    if (ch === 1 || ch === 2) return st >= 11;
    if (ch === 3) return st >= 8;
    if (ch === 4) return st >= 11;
    if (ch === 5) return st >= 6;
    return false;
  }

  function getStageBtnImg(ch, st) {
    if (isBonusStage(ch, st) && ch <= 5) {
      return 'Menu/c' + ch + '_button_2.png';
    }
    return 'Menu/c' + ch + '_button_1.png';
  }

  // ===== UPDATE =====
  function update(dt, scene) {
    if (scene === 'logo') {
      logoState.t += dt;
      if (logoState.t >= 5.0 && !logoState.done) {
        logoState.done = true;
        window.DR.setScene('intro', 0.25);
      }
      return;
    }

    if (scene === 'intro') {
      introState.t += dt;
      return;
    }

    if (scene === 'menu') {
      menuState.cltTimer += dt;
      if (menuState.entryScale < 1) {
        menuState.entryScale = Math.min(1, menuState.entryScale + dt / 0.5);
      }
      if (menuState.chapAnimT < 1) {
        menuState.chapAnimT = Math.min(1, menuState.chapAnimT + dt / menuState.chapAnimDur);
        var et = window.DR.EASE.easeOut2(menuState.chapAnimT);
        menuState.chapOffset = lerp(menuState.chapFrom, menuState.chapTo, et);
      } else if (!menuState.dragActive) {
        menuState.chapOffset = menuState.curChap;
      }

      if (menuState.pageAnimT < 1) {
        menuState.pageAnimT = Math.min(1, menuState.pageAnimT + dt / menuState.pageAnimDur);
        var pt = window.DR.EASE.easeOut2(menuState.pageAnimT);
        menuState.pageOffset = lerp(menuState.pageFrom, menuState.pageTo, pt);
      } else if (!menuState.dragActive) {
        menuState.pageOffset = menuState.stagePage;
      }

      if (menuState.settingAnimT < 1) {
        menuState.settingAnimT = Math.min(1, menuState.settingAnimT + dt / 0.3);
        var st = window.DR.EASE.easeOut2(menuState.settingAnimT);
        menuState.settingY = lerp(menuState.settingFromY, menuState.settingToY, st);
      }

      if (menuState.popup && menuState.popupScale < 1) {
        menuState.popupScale = Math.min(1, menuState.popupScale + dt / 0.3);
      }

      // Flying coin animation (CoinAniCreate / CoinAniPlay_1..4)
      if (menuState.flyingCoins.length > 0) {
        var keep = [];
        for (var i = 0; i < menuState.flyingCoins.length; i++) {
          var fc = menuState.flyingCoins[i];
          if (fc.phase === 0) {
            fc.delay -= dt;
            if (fc.delay <= 0) { fc.phase = 1; fc.t = 0; }
            keep.push(fc);
          } else if (fc.phase === 1) {
            fc.t += dt;
            var u = Math.min(1, fc.t / 0.2);
            fc.x = lerp(140, 300, u);
            if (u >= 1) { fc.phase = 2; fc.t = 0; }
            keep.push(fc);
          } else if (fc.phase === 2) {
            fc.t += dt;
            var u = Math.min(1, fc.t / 0.5);
            fc.x = lerp(300, 600, u);
            if (u >= 1) {
              fc.phase = 3;
              fc.t = 0;
              window.DR_AUDIO.play('snd_s25_07', 0.8);
              if (fc.amount > 0 && window.DR_UI && window.DR_UI.addCoins) {
                window.DR_UI.addCoins(fc.amount);
              }
            }
            keep.push(fc);
          } else if (fc.phase === 3) {
            fc.t += dt;
            var u = Math.min(1, fc.t / 0.5);
            fc.sx = lerp(1, 2.0, u);
            fc.opacity = 1 - u;
            if (u < 1) keep.push(fc);
          }
        }
        menuState.flyingCoins = keep;
      }

      // Release() zoom + fade animation (ScaleTo(0.1,1.05) -> ScaleTo(0.1,1.0) -> Spawn(ScaleTo(0.5,5.0), FadeOut(0.5)))
      if (menuState.releasing) {
        menuState.releasing.t += dt;
        if (menuState.releasing.t >= 0.7) {
          var cb = menuState.releasing.onDone;
          menuState.releasing = null;
          if (cb) cb();
        }
      }
      return;
    }

    if (scene === 'ending') {
      endingState.t += dt;
      if (endingState.phase === 'bg_fade') {
        endingState.bgAlpha = Math.min(1, endingState.t / 1.5);
        if (endingState.t >= 1.5) {
          endingState.phase = 'frames';
          endingState.t = 0;
          endingState.frameIdx = 0;
        }
      } else if (endingState.phase === 'frames') {
        var idx = Math.floor(endingState.t / 0.6);
        if (idx >= 6) {
          endingState.frameIdx = 5;
          endingState.phase = 'delay';
          endingState.t = 0;
        } else {
          endingState.frameIdx = idx;
        }
      } else if (endingState.phase === 'delay') {
        if (endingState.t >= 1.0) {
          endingState.phase = 'popup';
          endingState.t = 0;
          endingState.popupScale = 0;
          window.DR_AUDIO.play('snd_e12', 0.85);
        }
      } else if (endingState.phase === 'popup') {
        endingState.popupScale = Math.min(1, endingState.t / 0.3);
      }
      return;
    }

    if (scene === 'game_ending') {
      gameEndingState.t += dt;
      if (gameEndingState.t >= 5.0 && !gameEndingState.done) {
        gameEndingState.done = true;
        openMenuAt(7, 0);
      }
    }
  }

  // ===== RENDER =====
  function renderLogoLike(c, elapsed) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    var op = 0;
    if (elapsed < 3.0) op = elapsed / 3.0;
    else if (elapsed < 5.0) op = Math.max(0, 1 - (elapsed - 3.0) / 2.0);
    // logo.png is 768x1024, rotated -90 deg, scaled to fill 800x480
    window.DR.drawImgCocos(c, 'logo.png', VIEW_W / 2, VIEW_H / 2, {
      ax: 0.5, ay: 0.5,
      rot: -90,
      sx: VIEW_H / 768,
      sy: VIEW_W / 1024,
      opacity: op
    });
  }

  function renderIntro(c) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    window.DR.drawImgCocos(c, 'title_bg.png', VIEW_W / 2, VIEW_H / 2, {
      ax: 0.5, ay: 0.5, w: VIEW_W, h: VIEW_H
    });
    var lang = window.DR_UI ? window.DR_UI.getLang() : { logo: 'title_logo_ch.png' };
    window.DR.drawImgCocos(c, lang.logo, 165, 349, { ax: 0, ay: 0 });
    // RepeatForever(Sequence(FadeIn(1.5), FadeOut(1.0)))
    var cyc = introState.t % 2.5;
    var op = cyc < 1.5 ? (cyc / 1.5) : (1 - (cyc - 1.5) / 1.0);
    window.DR.drawImgCocos(c, 'title_start.png', 294, 116, { ax: 0, ay: 0, opacity: op });
  }

  function getReleaseTransform(isTarget) {
    var rel = menuState.releasing;
    if (!rel) return { scale: menuState.entryScale, opacity: 1 };
    if (!isTarget) {
      // Other items fade out quickly during release
      var opOther = Math.max(0, 1 - rel.t / 0.35);
      return { scale: 1, opacity: opOther };
    }
    var t = rel.t;
    if (t < 0.1) return { scale: lerp(1.0, 1.05, t / 0.1), opacity: 1 };
    if (t < 0.2) return { scale: lerp(1.05, 1.0, (t - 0.1) / 0.1), opacity: 1 };
    var u = Math.min(1, (t - 0.2) / 0.5);
    return { scale: lerp(1.0, 5.0, u), opacity: 1 - u };
  }

  function renderTopBar(c) {
    var topY = VIEW_H - 66; // 414
    window.DR.drawImgCocos(c, 'Menu/intro_menu_top.png', 0, VIEW_H, { ax: 0, ay: 1 });

    // Left TIME BONUS button / cooldown
    var cd = window.DR_UI ? window.DR_UI.getBonusCooldownSec() : 0;
    if (cd <= 0) {
      var frame = menuState.pressedBtn === 'collect'
        ? 1
        : CLT_PULSE_FRAMES[Math.floor(menuState.cltTimer / 0.15) % CLT_PULSE_FRAMES.length];
      var cltIm = window.DR.getImg('Menu/intro_top_clt_' + frame + '.png');
      if (!cltIm || !cltIm.complete || cltIm.naturalWidth <= 0) {
        cltIm = window.DR.getImg('Menu/intro_top_clt_1.png');
      }
      window.DR.drawImgCocos(c, cltIm, 9, topY + 20, { ax: 0, ay: 0 });
    } else {
      window.DR.drawImgCocos(c, 'Menu/intro_top_bar_bg.png', 8, topY + 12, { ax: 0, ay: 0 });
      var frac = Math.max(0, Math.min(1, 1 - cd / 60));
      var barIm = window.DR.getImg('Menu/intro_top_bar.png');
      if (barIm && barIm.complete && barIm.naturalWidth > 0) {
        c.save();
        c.beginPath();
        c.rect(5, 0, Math.round(150 * frac), VIEW_H);
        c.clip();
        window.DR.drawImgCocos(c, barIm, 5, topY + 15, { ax: 0, ay: 0 });
        c.restore();
      }
      var mins = Math.floor(cd / 60);
      var secs = Math.floor(cd % 60);
      var digs = [
        secs % 10, Math.floor(secs / 10),
        mins % 10, Math.floor(mins / 10),
        0, 0
      ];
      for (var d = 0; d < 6; d++) {
        window.DR.drawImgCocos(c, 'Menu/intro_menu_n' + digs[d] + '.png', TIME_POS[d][0], topY + TIME_POS[d][1], { ax: 0, ay: 0 });
      }
    }

    // Right Coin Counter (exact Coin_Pos)
    var coins = window.DR_UI ? window.DR_UI.getCoins() : 1000;
    coins = Math.max(0, Math.min(99999, Math.floor(coins)));
    var str = String(coins);
    for (var k = 0; k < str.length && k < 5; k++) {
      var chDigit = str[str.length - 1 - k];
      window.DR.drawImgCocos(c, 'Menu/intro_menu_n' + chDigit + '.png', COIN_POS[k][0], topY + COIN_POS[k][1], { ax: 0, ay: 0 });
    }
    if (coins >= 1000) {
      window.DR.drawImgCocos(c, 'Menu/intro_menu_comma.png', COIN_POS[5][0], topY + COIN_POS[5][1], { ax: 0, ay: 0 });
    }

    // Top-right Buy button
    var buyImg = menuState.pressedBtn === 'buy' ? 'Menu/intro_top_over_buy_2.png' : 'Menu/intro_top_over_buy.png';
    window.DR.drawImgCocos(c, buyImg, 720, topY + 18, { ax: 0, ay: 0 });

    // Flying coins animation
    for (var i = 0; i < menuState.flyingCoins.length; i++) {
      var fc = menuState.flyingCoins[i];
      if (fc.phase === 0) continue;
      window.DR.drawImgCocos(c, 'Menu/coin.png', fc.x, fc.y, {
        ax: 0.5, ay: 0.5, sx: fc.sx, sy: fc.sx, opacity: fc.opacity
      });
    }
  }

  function renderBottomBar(c) {
    // Slide-up settings bar (rendered behind setting_bg mask and above intro_menu_bottom!)
    window.DR.drawImgCocos(c, 'Menu/intro_menu_bottom.png', 0, 0, { ax: 0, ay: 0 });

    if (menuState.settingY > 44 - 169) {
      var sy = menuState.settingY;
      window.DR.drawImgCocos(c, 'Menu/intro_menu_bottom_setting_bar.png', 726, sy, { ax: 0, ay: 0 });
      var muted = window.DR_AUDIO.isMuted();
      var sndImg;
      if (muted) {
        sndImg = menuState.pressedBtn === 'sound' ? 'Menu/intro_menu_bottom_sound_2_2.png' : 'Menu/intro_menu_bottom_sound_2.png';
      } else {
        sndImg = menuState.pressedBtn === 'sound' ? 'Menu/intro_menu_bottom_sound_1_2.png' : 'Menu/intro_menu_bottom_sound_1.png';
      }
      window.DR.drawImgCocos(c, sndImg, 726 + 15, sy + 35, { ax: 0, ay: 0 });

      var lang = window.DR_UI ? window.DR_UI.getLang() : { flag: 'Menu/intro_menu_bottom_setting_c.png' };
      window.DR.drawImgCocos(c, lang.flag, 726 + 15, sy + 100, { ax: 0, ay: 0 });
    }

    // Mask over bottom of drawer (exact x=722, y=0)
    window.DR.drawImgCocos(c, 'Menu/intro_menu_bottom_setting_bg.png', 722, 0, { ax: 0, ay: 0 });

    // Back button (10, 5)
    var backImg = menuState.pressedBtn === 'back' ? 'Menu/intro_menu_bottom_back2.png' : 'Menu/intro_menu_bottom_back.png';
    window.DR.drawImgCocos(c, backImg, 10, 5, { ax: 0, ay: 0 });

    // Settings gear button (800 - 37 - 17 = 746, 5)
    var setImg = (menuState.pressedBtn === 'setting' || menuState.settingOpen)
      ? 'Menu/intro_menu_bottom_setting_2.png'
      : 'Menu/intro_menu_bottom_setting_1.png';
    window.DR.drawImgCocos(c, setImg, 746, 5, { ax: 0, ay: 0 });
  }

  function renderPageDots(c, total, activeIdx) {
    if (total <= 1) return;
    var baseX = 406 - Math.floor(total / 2) * 25;
    if (total % 2 === 0) baseX += 12;
    for (var i = 0; i < total; i++) {
      var img = (i === activeIdx) ? 'Menu/p1.png' : 'Menu/p0.png';
      window.DR.drawImgCocos(c, img, baseX + i * 25, 416, { ax: 0.5, ay: 0.5 });
    }
  }

  function renderChapterCarousel(c) {
    var effOff = menuState.chapOffset - (menuState.dragActive ? menuState.dragDx / 450 : 0);
    for (var i = 0; i <= 8; i++) {
      var cx = VIEW_W / 2 + (i - effOff) * 450;
      if (cx < -300 || cx > VIEW_W + 300) continue;
      var isTarget = menuState.releasing && menuState.releasing.kind === 'chap' && menuState.releasing.index === i;
      var tf = getReleaseTransform(isTarget);
      if (tf.scale <= 0.001 || tf.opacity <= 0.001) continue;

      var logoPath;
      if (i === 7) {
        logoPath = window.DR.hasStage('7-1') ? 'Menu/intro_c7_logo_2.png' : 'Menu/intro_c7_logo.png';
      } else {
        logoPath = 'Menu/intro_c' + i + '_logo.png';
      }

      var cardW = 350;
      var cardH = 314;
      c.save();
      c.globalAlpha = tf.opacity;
      c.translate(cx, VIEW_H - 240);
      c.scale(tf.scale, tf.scale);

      // Draw chapter logo centered
      var im = window.DR.getImg(logoPath);
      if (im && im.complete && im.naturalWidth > 0) {
        c.drawImage(im, -cardW / 2, -cardH / 2, cardW, cardH);
      }

      // Draw Keys (Key_Load) & NEW badge on chapters 1..7
      if (i >= 1 && i <= 7) {
        var totalSt = MAX_STAGE[i];
        var silverN = SILVER_COUNT[i];
        var startOff = -Math.floor(totalSt / 2) * 15;
        var hasUnclearPlayable = false;
        for (var s = 1; s <= totalSt; s++) {
          var cleared = window.DR_UI && window.DR_UI.isCleared(i, s);
          if (!cleared && window.DR.hasStage(i + '-' + s)) hasUnclearPlayable = true;
          var isSilver = (s <= silverN);
          var keyPath = 'Menu/Key/intro_menu_key_' + (isSilver ? 'silver_' : 'gold_') + (cleared ? '2' : '1') + '.png';
          var kim = window.DR.getImg(keyPath);
          if (kim && kim.complete && kim.naturalWidth > 0) {
            // Cocos local (cardW/2 + startOff + (s-1)*15 + 10, 310) -> relative to card center:
            var kx = startOff + (s - 1) * 15 + 10;
            var ky = -(310 - cardH / 2);
            c.drawImage(kim, kx - DR.logicalW(kim) / 2, ky - DR.logicalH(kim) / 2, DR.logicalW(kim), DR.logicalH(kim));
          }
        }
        if (hasUnclearPlayable) {
          var nim = window.DR.getImg('Menu/new.png');
          if (nim && nim.complete && nim.naturalWidth > 0) {
            // Cocos local (-7, 263) anchor (0,0) -> relative to card center:
            var nx = -cardW / 2 - 7;
            var ny = (cardH / 2) - 263 - DR.logicalH(nim);
            c.drawImage(nim, nx, ny, DR.logicalW(nim), DR.logicalH(nim));
          }
        }
      }
      c.restore();
    }

    // Left / Right navigation arrows (intro_arrow.png points LEFT naturally)
    if (!menuState.releasing && !menuState.popup) {
      if (menuState.curChap > 0) {
        window.DR.drawImgCocos(c, 'Menu/intro_arrow.png', 48, 240, { ax: 0.5, ay: 0.5 });
      }
      if (menuState.curChap < 8) {
        window.DR.drawImgCocos(c, 'Menu/intro_arrow.png', 752, 240, { ax: 0.5, ay: 0.5, flipX: true });
      }
    }
  }

  function drawStageNumbers(c, ch, st, btnW, btnH, tint) {
    var chPos = STAGE_FONTPOS[ch];
    var hpPos = STAGE_FONTPOS_HIPONE[ch];
    var stPos = STAGE_FONTPOS_STAGE[ch];
    var st2Pos = STAGE_FONTPOS_STAGE2[ch];
    var tintArg = tint ? { tint: tint } : null;

    // Exact libMyGame.so LoadStageObject positioning: Cocos2d anchor (0.5, 0.5) at (cx, cy) = (pos[0]+pos[2], pos[1]+pos[3])!
    function drawCenteredLocal(path, cxLocal, cyLocal) {
      var im = window.DR.getImg(path);
      if (!im || !im.complete || im.naturalWidth <= 0) return 0;
      var dx = -btnW / 2 + cxLocal - DR.logicalW(im) / 2;
      var dy = btnH / 2 - cyLocal - DR.logicalH(im) / 2;
      if (tintArg) {
        c.save();
        c.filter = 'brightness(0.42)';
        c.drawImage(im, dx, dy, DR.logicalW(im), DR.logicalH(im));
        c.restore();
      } else {
        c.drawImage(im, dx, dy, DR.logicalW(im), DR.logicalH(im));
      }
      return DR.logicalW(im);
    }

    function drawFullCardOverlay(path) {
      var fullIm = window.DR.getImg(path);
      if (fullIm && fullIm.complete && fullIm.naturalWidth > 0) {
        if (tintArg) {
          c.save();
          c.filter = 'brightness(0.42)';
          c.drawImage(fullIm, -btnW / 2, -btnH / 2, btnW, btnH);
          c.restore();
        } else {
          c.drawImage(fullIm, -btnW / 2, -btnH / 2, btnW, btnH);
        }
      }
    }

    // Chapter 1 (1..14) and Chapter 2 bonus (11..14) use full-card c{ch}_button_number_{st}.png overlays
    if (ch === 1 || (ch === 2 && st >= 11)) {
      drawFullCardOverlay('Menu/c' + ch + '_button_number_' + st + '.png');
      return;
    }
    // Bonus stages 3-8, 4-11, 5-6 use dedicated full-card c{ch}_button2_number_{st}.png overlays!
    if ((ch === 3 && st === 8) || (ch === 4 && st === 11) || (ch === 5 && st === 6)) {
      drawFullCardOverlay('Menu/c' + ch + '_button2_number_' + st + '.png');
      return;
    }

    // Chapters 2 (1..10) and 3..7 compose Ch digit + '-' + Stage digits centered at (pos[0]+pos[2], pos[1]+pos[3])
    drawCenteredLocal('Menu/c' + ch + '_button_number_' + ch + '.png', chPos[0] + chPos[2], chPos[1] + chPos[3]);
    drawCenteredLocal('Menu/c' + ch + '_button_number_-.png', hpPos[0] + hpPos[2], hpPos[1] + hpPos[3]);

    var sx1 = stPos[0] + stPos[2];
    var sy1 = stPos[1] + stPos[3];
    if (st <= 9) {
      drawCenteredLocal('Menu/c' + ch + '_button_number_' + st + '.png', sx1, sy1);
    } else {
      var tens = Math.floor(st / 10);
      var ones = st % 10;
      var tw = drawCenteredLocal('Menu/c' + ch + '_button_number_' + tens + '.png', sx1, sy1);
      var sx2 = (st2Pos && st2Pos[0] > stPos[0] + 10)
        ? (st2Pos[0] + st2Pos[2])
        : (sx1 + Math.max(22, tw * 0.85));
      var sy2 = st2Pos ? (st2Pos[1] + st2Pos[3]) : sy1;
      drawCenteredLocal('Menu/c' + ch + '_button_number_' + ones + '.png', sx2, sy2);
    }
  }

  function renderStageSelect(c) {
    var ch = menuState.curChap;
    var total = MAX_STAGE[ch] || 0;
    var pages = PAGE_STAGE[ch] || 1;
    var effPage = menuState.pageOffset - (menuState.dragActive ? menuState.dragDx / VIEW_W : 0);

    // Find the first un-cleared main stage in this chapter so NEW badge only highlights current progress & bonus
    var firstUnclearMain = -1;
    for (var scan = 1; scan <= total; scan++) {
      if (isBonusStage(ch, scan)) continue;
      if (window.DR.hasStage(ch + '-' + scan) && !(window.DR_UI && window.DR_UI.isCleared(ch, scan))) {
        firstUnclearMain = scan;
        break;
      }
    }

    for (var idx = 0; idx < total; idx++) {
      var st = idx + 1;
      var pos = getStageBtnCenter(ch, idx, effPage);
      if (pos.x < -220 || pos.x > VIEW_W + 220) continue;

      var isTarget = menuState.releasing && menuState.releasing.kind === 'stage' && menuState.releasing.index === st;
      var tf = getReleaseTransform(isTarget);
      if (tf.scale <= 0.001 || tf.opacity <= 0.001) continue;

      var key = ch + '-' + st;
      var playable = window.DR.hasStage(key);
      var cleared = window.DR_UI && window.DR_UI.isCleared(ch, st);

      var btnPath = getStageBtnImg(ch, st);
      var bim = window.DR.getImg(btnPath);
      var bw = (bim && DR.logicalW(bim)) ? DR.logicalW(bim) : 146;
      var bh = (bim && DR.logicalH(bim)) ? DR.logicalH(bim) : 217;

      c.save();
      c.globalAlpha = tf.opacity;
      c.translate(pos.x, VIEW_H - pos.y);
      c.scale(tf.scale, tf.scale);

      if (bim && bim.complete && bim.naturalWidth > 0) {
        if (!playable) {
          c.save();
          c.filter = 'brightness(0.42)';
          c.drawImage(bim, -bw / 2, -bh / 2, bw, bh);
          c.restore();
        } else {
          c.drawImage(bim, -bw / 2, -bh / 2, bw, bh);
        }
      }

      drawStageNumbers(c, ch, st, bw, bh, !playable);

      if (playable && !cleared && (st === firstUnclearMain || isBonusStage(ch, st))) {
        // Original NEW badge positioned cleanly from LoadStageObject local coords
        var nim = window.DR.getImg('Menu/new.png');
        if (nim && nim.complete && nim.naturalWidth > 0) {
          var newLocalY = (ch <= 2) ? 189 : (ch === 3 ? 184 : 206);
          var newLocalX = (ch <= 3) ? 4 : 5;
          var dyNew = Math.max(-bh / 2 - 4, bh / 2 - newLocalY - DR.logicalH(nim));
          c.drawImage(nim, -bw / 2 + newLocalX, dyNew, DR.logicalW(nim), DR.logicalH(nim));
        }
      } else if (playable && cleared) {
        // Lit original key icon showing stage cleared
        var kPath = isBonusStage(ch, st) ? 'Menu/Key/intro_menu_key_gold_2.png' : 'Menu/Key/intro_menu_key_silver_2.png';
        var kim = window.DR.getImg(kPath);
        if (kim && kim.complete && kim.naturalWidth > 0) {
          c.drawImage(kim, bw / 2 - DR.logicalW(kim) - 10, bh / 2 - DR.logicalH(kim) - 10, DR.logicalW(kim), DR.logicalH(kim));
        }
      }

      c.restore();
    }

    // Arrows if multiple pages (intro_arrow.png points LEFT naturally)
    if (pages > 1 && !menuState.releasing && !menuState.popup) {
      if (menuState.stagePage > 0) {
        window.DR.drawImgCocos(c, 'Menu/intro_arrow.png', 28, 240, { ax: 0.5, ay: 0.5, sx: 0.85, sy: 0.85 });
      }
      if (menuState.stagePage < pages - 1) {
        window.DR.drawImgCocos(c, 'Menu/intro_arrow.png', 772, 240, { ax: 0.5, ay: 0.5, flipX: true, sx: 0.85, sy: 0.85 });
      }
    }

    renderPageDots(c, pages, menuState.stagePage);
  }

  function renderMenuPopup(c) {
    if (!menuState.popup) return;
    c.fillStyle = 'rgba(0, 0, 0, ' + (200 / 255) + ')';
    c.fillRect(0, 0, VIEW_W, VIEW_H);

    var sc = menuState.popupScale;
    if (menuState.popup === 'ch4_warn') {
      window.DR.drawImgCocos(c, 'Inventory/inven_attn3.png', VIEW_W / 2, VIEW_H / 2, {
        ax: 0.5, ay: 0.5, sx: sc, sy: sc
      });
      if (sc > 0.7) {
        var langCode = window.DR_UI ? window.DR_UI.getLang().code : 'cn';
        var msg = langCode === 'cn'
          ? '警告：本章节包含惊悚与恐怖元素。儿童、老人及孕妇不建议游玩本章节。'
          : (langCode === 'kr'
            ? '경고 : 본 챕터에는 공포 및 잔혹한 요소가 포함되어 있습니다. 어린이, 노약자, 임산부는 이용을 삼가해 주십시오.'
            : 'WARNING : This chapter contains violent or horror contents. Children, seniors or pregnant women are not recommend to play this chapter.');
        c.save();
        c.fillStyle = '#ffffff';
        c.font = 'bold 20px "Courier New", "Microsoft YaHei", sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        drawWrappedText(c, msg, VIEW_W / 2, VIEW_H / 2 + 22, 420, 28);
        c.restore();
      }
    } else if (menuState.popup === 'update_c8') {
      window.DR.drawImgCocos(c, 'Menu/update_c8.png', VIEW_W / 2, VIEW_H / 2, {
        ax: 0.5, ay: 0.5, sx: sc * 0.95, sy: sc * 0.95
      });
    }

    // Close button at top-right (795, 475), anchor (1,1), scale 0.57
    var clsImg = menuState.pressedBtn === 'popup_close' ? 'Inventory/button_close_1.png' : 'Inventory/button_close_0.png';
    window.DR.drawImgCocos(c, clsImg, 795, 475, { ax: 1, ay: 1, sx: 0.57, sy: 0.57 });
  }

  function drawWrappedText(c, text, cx, cy, maxW, lineH) {
    var lines = [];
    var hasSpaces = text.indexOf(' ') !== -1 && text.length > 20 && /[a-zA-Z]/.test(text);
    if (hasSpaces) {
      var words = text.split(' ');
      var cur = '';
      for (var i = 0; i < words.length; i++) {
        var test = cur ? (cur + ' ' + words[i]) : words[i];
        if (c.measureText(test).width > maxW && cur) {
          lines.push(cur);
          cur = words[i];
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);
    } else {
      var cur = '';
      for (var i = 0; i < text.length; i++) {
        var test = cur + text[i];
        if (c.measureText(test).width > maxW && cur) {
          lines.push(cur);
          cur = text[i];
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);
    }
    var startY = cy - ((lines.length - 1) * lineH) / 2;
    for (var j = 0; j < lines.length; j++) {
      c.fillText(lines[j], cx, startY + j * lineH);
    }
  }

  function renderMenu(c) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, VIEW_W, VIEW_H);

    // Background
    window.DR.drawImgCocos(c, 'Menu/intro_bg.png', VIEW_W / 2, VIEW_H / 2, {
      ax: 0.5, ay: 0.5, w: VIEW_W, h: VIEW_H
    });

    // Content (Depth 0 or Depth 1)
    if (menuState.depth === 0) {
      renderChapterCarousel(c);
    } else {
      renderStageSelect(c);
    }

    // Side shadow frames (exact Bg_Load Inventory/side.png left + flippedX right)
    window.DR.drawImgCocos(c, 'Inventory/side.png', 0, 0, { ax: 0, ay: 0 });
    window.DR.drawImgCocos(c, 'Inventory/side.png', VIEW_W, 0, { ax: 1, ay: 0, flipX: true });

    // Top bar & Bottom bar
    renderTopBar(c);
    renderBottomBar(c);

    // Modal popups (Ch4 warning / Update C8)
    renderMenuPopup(c);
  }

  function renderEnding(c) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/gameover_bg.png', VIEW_W / 2, VIEW_H / 2, {
      ax: 0.5, ay: 0.5, w: VIEW_W, h: VIEW_H, opacity: endingState.bgAlpha
    });
    if (endingState.phase !== 'bg_fade') {
      var fnum = Math.max(1, Math.min(6, endingState.frameIdx + 1));
      window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/gameover_' + fnum + '.png', VIEW_W / 2, VIEW_H / 2, {
        ax: 0.5, ay: 0.5
      });
    }
    if (endingState.phase === 'popup') {
      var sc = endingState.popupScale;
      var pw = 488;
      var ph = 223;
      c.save();
      c.translate(VIEW_W / 2, VIEW_H / 2);
      c.scale(sc, sc);
      var aim = window.DR.getImg('Inventory/inven_attn2.png');
      if (aim && aim.complete && aim.naturalWidth > 0) {
        c.drawImage(aim, -pw / 2, -ph / 2, pw, ph);
      }
      // button_y at local (70, 21) anchor (0,0), button_n at (285, 21) anchor (0,0)
      var yImg = window.DR.getImg(endingState.pressedBtn === 'yes' ? 'Inventory/Inv_hint/button_y_2.png' : 'Inventory/Inv_hint/button_y.png');
      var nImg = window.DR.getImg(endingState.pressedBtn === 'no' ? 'Inventory/Inv_hint/button_n_2.png' : 'Inventory/Inv_hint/button_n.png');
      if (yImg && yImg.complete && yImg.naturalWidth > 0) {
        c.drawImage(yImg, -pw / 2 + 70, ph / 2 - 21 - DR.logicalH(yImg), DR.logicalW(yImg), DR.logicalH(yImg));
      }
      if (nImg && nImg.complete && nImg.naturalWidth > 0) {
        c.drawImage(nImg, -pw / 2 + 285, ph / 2 - 21 - DR.logicalH(nImg), DR.logicalW(nImg), DR.logicalH(nImg));
      }
      c.restore();
    }
  }

  function renderCredit(c) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    var im = window.DR.getImg('Game/Chapter7/S3/R1/c7_s3_moniter_2.png');
    if (im && im.complete && im.naturalWidth > 0) {
      creditState.maxY = Math.max(0, DR.logicalH(im) - 400);
      creditState.scrollY = Math.max(0, Math.min(creditState.maxY, creditState.scrollY));
      // Centered horizontally, scrollable vertically
      var x = (VIEW_W - DR.logicalW(im)) / 2;
      c.drawImage(im, x, 40 - creditState.scrollY, DR.logicalW(im), DR.logicalH(im));
    }
    var bImg = creditState.pressedBack ? 'Inventory/button_back2.png' : 'Inventory/button_back.png';
    window.DR.drawImgCocos(c, bImg, 10, 410, { ax: 0, ay: 0 });
  }

  function render(c, scene) {
    if (scene === 'logo') renderLogoLike(c, logoState.t);
    else if (scene === 'intro') renderIntro(c);
    else if (scene === 'menu') renderMenu(c);
    else if (scene === 'ending') renderEnding(c);
    else if (scene === 'credit') renderCredit(c);
    else if (scene === 'game_ending') renderLogoLike(c, gameEndingState.t);
  }

  // ===== INPUT (Cocos coords: x [0..800], y [0..480] bottom-up!) =====
  function onDown(scene, x, y) {
    if (scene === 'logo') return;
    if (scene === 'intro') return;

    if (scene === 'menu') {
      if (menuState.releasing) return;
      if (menuState.popup) {
        if (hitRect(x, y, 795 - 57, 475 - 57, 57, 57)) {
          menuState.pressedBtn = 'popup_close';
        }
        return;
      }
      // Check fixed top/bottom buttons first
      if (hitRect(x, y, 10, 5, 45, 42)) { menuState.pressedBtn = 'back'; return; }
      if (hitRect(x, y, 740, 5, 50, 42)) { menuState.pressedBtn = 'setting'; return; }
      if (hitRect(x, y, 720, 432, 79, 42)) { menuState.pressedBtn = 'buy'; return; }
      if (hitRect(x, y, 9, 434, 135, 32)) { menuState.pressedBtn = 'collect'; return; }

      if (menuState.settingOpen) {
        var sy = menuState.settingY;
        if (hitRect(x, y, 726 + 10, sy + 30, 52, 42)) { menuState.pressedBtn = 'sound'; return; }
        if (hitRect(x, y, 726 + 10, sy + 95, 52, 48)) { menuState.pressedBtn = 'lang'; return; }
      }

      // Start swipe drag on carousel / stage pages
      menuState.dragActive = true;
      menuState.dragStartX = x;
      menuState.dragDx = 0;
      return;
    }

    if (scene === 'ending') {
      if (endingState.phase === 'popup' && endingState.popupScale >= 0.9) {
        var ox = (VIEW_W - 488) / 2;
        var oy = (VIEW_H - 223) / 2;
        if (hitRect(x, y, ox + 70, oy + 21, 142, 78)) endingState.pressedBtn = 'yes';
        else if (hitRect(x, y, ox + 285, oy + 21, 142, 78)) endingState.pressedBtn = 'no';
      }
      return;
    }

    if (scene === 'credit') {
      if (hitRect(x, y, 10, 410, 57, 59)) creditState.pressedBack = true;
    }
  }

  function onMove(scene, x, y, dx, dyCocos) {
    if (scene === 'menu' && menuState.dragActive) {
      menuState.dragDx = x - menuState.dragStartX;
    } else if (scene === 'credit') {
      creditState.scrollY += dyCocos;
    }
  }

  function onCancel(scene) {
    if (scene === 'menu') {
      menuState.pressedBtn = null;
      menuState.dragActive = false;
      menuState.dragDx = 0;
    } else if (scene === 'credit') creditState.pressedBack = false;
    else if (scene === 'ending') endingState.pressedBtn = null;
  }

  function onUp(scene, x, y, wasDrag) {
    if (scene === 'logo') {
      if (!logoState.done) {
        logoState.done = true;
        window.DR.setScene('intro', 0.25);
      }
      return;
    }

    if (scene === 'intro') {
      window.DR_AUDIO.play('snd_e02', 0.7);
      menuState.depth = 0;
      window.DR.setScene('menu', 0.25);
      return;
    }

    if (scene === 'game_ending') {
      if (!gameEndingState.done) {
        gameEndingState.done = true;
        openMenuAt(7, 0);
      }
      return;
    }

    if (scene === 'credit') {
      var wasBack = creditState.pressedBack;
      creditState.pressedBack = false;
      if (wasBack && !wasDrag && hitRect(x, y, 10, 410, 57, 59)) {
        window.DR_AUDIO.play('snd_e20', 0.75);
        window.DR.setScene('menu', 0.25);
      }
      return;
    }

    if (scene === 'ending') {
      if (endingState.phase !== 'popup') {
        // Allow tapping to skip gameover animation straight to Restart dialog
        endingState.bgAlpha = 1;
        endingState.frameIdx = 5;
        endingState.phase = 'popup';
        endingState.t = 0;
        endingState.popupScale = 0;
        window.DR_AUDIO.play('snd_e12', 0.85);
        return;
      }
      var btn = endingState.pressedBtn;
      endingState.pressedBtn = null;
      var ox = (VIEW_W - 488) / 2;
      var oy = (VIEW_H - 223) / 2;
      if (btn === 'yes' && hitRect(x, y, ox + 70, oy + 21, 142, 78)) {
        window.DR_AUDIO.stopBgm();
        window.DR_AUDIO.play('snd_e02', 0.7);
        var last = window.DR_UI ? window.DR_UI.getLastStage() : { ch: 1, st: 1 };
        window.DR.loadStage(last.ch, last.st, 0.25);
      } else if (btn === 'no' && hitRect(x, y, ox + 285, oy + 21, 142, 78)) {
        window.DR_AUDIO.stopBgm();
        window.DR_AUDIO.play('snd_e02', 0.7);
        openMenuAt(menuState.curChap, 1);
      }
      return;
    }

    if (scene === 'menu') {
      var pbtn = menuState.pressedBtn;
      menuState.pressedBtn = null;

      if (menuState.releasing) return;

      // Modal popup close
      if (menuState.popup) {
        if ((pbtn === 'popup_close' && hitRect(x, y, 795 - 57, 475 - 57, 57, 57)) ||
            !hitRect(x, y, (VIEW_W - 488) / 2, (VIEW_H - 290) / 2, 488, 290)) {
          window.DR_AUDIO.play('snd_e02', 0.7);
          menuState.popup = null;
        }
        return;
      }

      // Fixed UI button clicks
      if (pbtn === 'back' && hitRect(x, y, 10, 5, 45, 42)) {
        window.DR_AUDIO.play('snd_e20', 0.8);
        if (menuState.settingOpen) toggleSettings();
        if (menuState.depth === 1) {
          menuState.depth = 0;
          menuState.entryScale = 0;
        } else {
          window.DR.setScene('intro', 0.25);
        }
        return;
      }
      if (pbtn === 'setting' && hitRect(x, y, 740, 5, 50, 42)) {
        toggleSettings();
        return;
      }
      if (pbtn === 'sound' && menuState.settingOpen) {
        var nowMuted = window.DR_AUDIO.toggleMute();
        if (!nowMuted) {
          window.DR_AUDIO.play('snd_e02', 0.7);
          window.DR_AUDIO.playBgm('Sound/tmp');
        }
        return;
      }
      if (pbtn === 'lang' && menuState.settingOpen) {
        window.DR_AUDIO.play('snd_e02', 0.7);
        if (window.DR_UI && window.DR_UI.cycleLang) window.DR_UI.cycleLang();
        return;
      }
      if (pbtn === 'collect' && hitRect(x, y, 9, 434, 135, 32)) {
        if (window.DR_UI && window.DR_UI.getBonusCooldownSec() <= 0) {
          window.DR_UI.triggerBonusCooldown();
          spawnCoinCollectAni(50);
        } else {
          window.DR_AUDIO.play('snd_e07', 0.5);
        }
        return;
      }
      if (pbtn === 'buy' && hitRect(x, y, 720, 432, 79, 42)) {
        window.DR_AUDIO.play('snd_e02', 0.7);
        spawnCoinCollectAni(100);
        return;
      }

      // End drag & evaluate swipe vs tap
      var dragDx = menuState.dragDx;
      menuState.dragActive = false;
      menuState.dragDx = 0;

      if (menuState.settingOpen && !hitRect(x, y, 722, 0, 80, 220)) {
        toggleSettings();
        return;
      }

      if (menuState.depth === 0) {
        if (wasDrag && Math.abs(dragDx) > 45) {
          menuState.chapOffset = menuState.curChap - dragDx / 450;
          startChapSlide(menuState.curChap + (dragDx < 0 ? 1 : -1));
          return;
        }
        // Snap back if small drag
        if (Math.abs(dragDx) > 5) {
          menuState.chapOffset = menuState.curChap - dragDx / 450;
          menuState.chapFrom = menuState.chapOffset;
          menuState.chapTo = menuState.curChap;
          menuState.chapAnimT = 0;
          return;
        }
        // Left / Right arrows
        if (menuState.curChap > 0 && hitRect(x, y, 16, 200, 68, 80)) {
          startChapSlide(menuState.curChap - 1);
          return;
        }
        if (menuState.curChap < 8 && hitRect(x, y, 716, 200, 68, 80)) {
          startChapSlide(menuState.curChap + 1);
          return;
        }
        // Center chapter card click (350x314 centered at 400, 240)
        if (hitRect(x, y, VIEW_W / 2 - 175, 240 - 157, 350, 314)) {
          var ch = menuState.curChap;
          if (ch === 0) {
            window.DR_AUDIO.play('snd_e17', 0.8);
            window.DR.setScene('credit', 0.25);
            return;
          }
          if (ch === 8) {
            window.DR_AUDIO.play('snd_e12', 0.8);
            menuState.popup = 'update_c8';
            menuState.popupScale = 0;
            return;
          }
          // Authentic Release() zoom+fade into Depth 1 Stage Select
          window.DR_AUDIO.play('snd_e17', 0.85);
          menuState.releasing = {
            kind: 'chap',
            index: ch,
            t: 0,
            onDone: function () {
              menuState.depth = 1;
              menuState.stagePage = 0;
              menuState.pageOffset = 0;
              menuState.entryScale = 0;
              // MainMenuLayer::LoadStageObject, 0x29a00c. Chapter IDs start at 1.
              if (ch === 4) {
                menuState.popup = 'ch4_warn';
                menuState.popupScale = 0;
                window.DR_AUDIO.play('snd_e12', 0.8);
              }
            }
          };
        }
      } else {
        // Depth 1 — Stage Select
        var ch = menuState.curChap;
        var pages = PAGE_STAGE[ch] || 1;
        if (wasDrag && Math.abs(dragDx) > 45 && pages > 1) {
          menuState.pageOffset = menuState.stagePage - dragDx / VIEW_W;
          startPageSlide(menuState.stagePage + (dragDx < 0 ? 1 : -1));
          return;
        }
        if (Math.abs(dragDx) > 5) {
          menuState.pageOffset = menuState.stagePage - dragDx / VIEW_W;
          menuState.pageFrom = menuState.pageOffset;
          menuState.pageTo = menuState.stagePage;
          menuState.pageAnimT = 0;
          return;
        }
        // Page arrows
        if (pages > 1 && menuState.stagePage > 0 && hitRect(x, y, 0, 200, 56, 80)) {
          startPageSlide(menuState.stagePage - 1);
          return;
        }
        if (pages > 1 && menuState.stagePage < pages - 1 && hitRect(x, y, 744, 200, 56, 80)) {
          startPageSlide(menuState.stagePage + 1);
          return;
        }
        // Check stage buttons on current page
        var total = MAX_STAGE[ch] || 0;
        for (var idx = 0; idx < total; idx++) {
          var st = idx + 1;
          var pos = getStageBtnCenter(ch, idx, menuState.stagePage);
          var bim = window.DR.getImg(getStageBtnImg(ch, st));
          var bw = (bim && DR.logicalW(bim)) ? DR.logicalW(bim) : 146;
          var bh = (bim && DR.logicalH(bim)) ? DR.logicalH(bim) : 217;
          if (hitRect(x, y, pos.x - bw / 2, pos.y - bh / 2, bw, bh)) {
            if (!window.DR.hasStage(ch + '-' + st)) {
              window.DR_AUDIO.play('snd_e07', 0.65);
              return;
            }
            window.DR_AUDIO.play('snd_e17', 0.85);
            (function (chosenCh, chosenSt) {
              menuState.releasing = {
                kind: 'stage',
                index: chosenSt,
                t: 0,
                onDone: function () {
                  window.DR.loadStage(chosenCh, chosenSt, 0.25);
                }
              };
            })(ch, st);
            return;
          }
        }
      }
    }
  }

  function onWheel(scene, deltaY) {
    if (scene === 'credit') {
      creditState.scrollY += deltaY * 0.6;
      return true;
    }
    if (scene === 'menu' && !menuState.popup && !menuState.releasing) {
      if (menuState.depth === 0) {
        startChapSlide(menuState.curChap + (deltaY > 0 ? 1 : -1));
      } else {
        startPageSlide(menuState.stagePage + (deltaY > 0 ? 1 : -1));
      }
      return true;
    }
    return false;
  }

  function onKeyDown(scene, code) {
    if (scene === 'logo') {
      if (code === 'Space' || code === 'Enter' || code === 'Escape') {
        onUp('logo', 400, 240, false);
      }
      return;
    }
    if (scene === 'intro') {
      if (code === 'Space' || code === 'Enter') {
        onUp('intro', 400, 240, false);
      }
      return;
    }
    if (scene === 'menu' && !menuState.releasing) {
      if (code === 'Escape') {
        if (menuState.popup) { menuState.popup = null; window.DR_AUDIO.play('snd_e02', 0.7); return; }
        if (menuState.depth === 1) { menuState.depth = 0; menuState.entryScale = 0; window.DR_AUDIO.play('snd_e20', 0.8); return; }
        window.DR_AUDIO.play('snd_e20', 0.8);
        window.DR.setScene('intro', 0.25);
      } else if (code === 'ArrowLeft') {
        if (menuState.depth === 0) startChapSlide(menuState.curChap - 1);
        else startPageSlide(menuState.stagePage - 1);
      } else if (code === 'ArrowRight') {
        if (menuState.depth === 0) startChapSlide(menuState.curChap + 1);
        else startPageSlide(menuState.stagePage + 1);
      }
    } else if (scene === 'credit' && code === 'Escape') {
      window.DR_AUDIO.play('snd_e20', 0.75);
      window.DR.setScene('menu', 0.25);
    }
  }

  return {
    preloadMenu: preloadMenu,
    onSceneEnter: onSceneEnter,
    openMenuAt: openMenuAt,
    update: update,
    render: render,
    onDown: onDown,
    onMove: onMove,
    onCancel: onCancel,
    onUp: onUp,
    onWheel: onWheel,
    onKeyDown: onKeyDown,
    _getMenuState: function () { return menuState; },
    _getEndingState: function () { return endingState; }
  };
})();

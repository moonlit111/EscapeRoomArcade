// Doors & Rooms v1.9.4 — Faithful 1:1 Cocos2d-x Canvas UILayer, InvenLayer, InAppLayer & EventLayer
// Shared original coordinates, localized image packs and native Canvas animations.
window.DR_UI = (function () {
  var VIEW_W = 800;
  var VIEW_H = 480;
  var UI_SCALE = 0.57; // Exact UILayer::createUI scale at 800x480 (100x100 -> 57x57)

  // Exact 6 original languages from MainMenuLayer
  var LANGS = [
    { id: 4, code: 'cn',  logo: 'title_logo_ch.png',  flag: 'Menu/intro_menu_bottom_setting_c.png' },
    { id: 2, code: 'en',  logo: 'title_logo.png',     flag: 'Menu/intro_menu_bottom_setting_e.png' },
    { id: 1, code: 'kr',  logo: 'title_logo_kor.png', flag: 'Menu/intro_menu_bottom_setting_k.png' },
    { id: 3, code: 'jp',  logo: 'title_logo_jp.png',  flag: 'Menu/intro_menu_bottom_setting_j.png' },
    { id: 5, code: 'ita', logo: 'title_logo.png',     flag: 'Menu/intro_menu_bottom_setting_it.png' },
    { id: 6, code: 'rus', logo: 'title_logo.png',     flag: 'Menu/intro_menu_bottom_setting_ru.png' }
  ];

  // Exact IMG_BOXCOORID[0..17] extracted from libMyGame.so (Cocos bottom-left coords)
  var INVEN_BOX_X = [68, 177, 286, 395, 504, 613];
  var INVEN_BOX_Y = [331, 222, 113]; // row 0 (top), row 1 (mid), row 2 (bot)
  var INVEN_BOX_W = 109;
  var INVEN_BOX_H = 109;

  // Exact IMG_COORDINATE extracted from libMyGame.so
  var COORD_GRID_BG   = [75, 118];  // Inventory/inven_box_default.png (646x318)
  var COORD_OBS_BG    = [65, 118];  // Inventory/inven_base_abser_base.png (670x330)
  var COORD_BTN_USE   = [61, 2];    // Inventory/inven_use_1.png & _2.png (166x108)
  var COORD_BTN_CBN   = [231, 1];   // Inventory/inven_cbn_1.png & _2.png (166x108)
  var COORD_BTN_DIS   = [402, 1];   // Inventory/inven_dis_1.png & _2.png (166x108)
  var COORD_BTN_OBS   = [572, 1];   // Inventory/inven_abserve_1.png & _2.png (166x108)
  var COORD_BTN_BACK  = [3, 410];   // Inventory/button_back.png (57x59) — TOP-LEFT
  var COORD_BTN_HOME  = [744, 410]; // Inventory/button_home.png (57x59) — TOP-RIGHT

  // Exact InAppLayer hint panel origin: 650x468 centered at (400, 240)
  var HINT_OX = 75;
  var HINT_OY = 6;
  var HINT_W = 650;
  var HINT_H = 468;

  // ===== Persistent State =====
  var langIdx = 0;
  var clearedMap = {};
  var coins = 1000;
  var bonusUntilMs = 0;
  var lastStage = { ch: 1, st: 1 };

  // ===== In-Game Layer States =====
  var startEvent = null; // { ch, st, phase:'fade'|'in'|'out', t, ghostT }
  var clearEvent = null; // { ch, st, t, ghostPlayed, ghostT, finished }
  var pickupFx = null;   // { icon, t, dur }
  var useFx = null;      // { icon, x, y, t, dur }

  var invenOpen = false;
  var selSlot1 = -1;
  var selSlot2 = -1;
  var obsItem = null;
  var obsHeartDigits = [0, 0, 0, 0];
  var obsHeartSolveT = -1;
  var homeConfirm = false;
  var homeConfirmScale = 0;
  var invenAnim = null;  // { phase:1|2, t, outItems:[{slot,icon}], inIds:[id] }

  var hintOpen = false;
  var hintLevel = 0;
  var hintScrollY = 0;
  var hintMaxScroll = 0;
  var hintDragging = false;

  var pressedBtn = null;

  function loadSave() {
    try {
      var raw = localStorage.getItem('dr_cleared');
      if (raw) clearedMap = JSON.parse(raw) || {};
      var l = localStorage.getItem('dr_lang');
      if (l) {
        for (var i = 0; i < LANGS.length; i++) {
          if (LANGS[i].code === l) langIdx = i;
        }
      }
      var c = localStorage.getItem('dr_coins');
      if (c !== null && !isNaN(parseInt(c, 10))) coins = Math.max(0, parseInt(c, 10));
      var b = localStorage.getItem('dr_bonus_until');
      if (b !== null && !isNaN(parseInt(b, 10))) bonusUntilMs = parseInt(b, 10);
      var ls = localStorage.getItem('dr_last_stage');
      if (ls) {
        var parsed = JSON.parse(ls);
        if (parsed && parsed.ch && parsed.st) lastStage = parsed;
      }
    } catch (e) {}
  }

  function saveState() {
    try {
      localStorage.setItem('dr_cleared', JSON.stringify(clearedMap));
      localStorage.setItem('dr_lang', LANGS[langIdx].code);
      localStorage.setItem('dr_coins', String(coins));
      localStorage.setItem('dr_bonus_until', String(bonusUntilMs));
      localStorage.setItem('dr_last_stage', JSON.stringify(lastStage));
    } catch (e) {}
  }

  function hitRect(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function slotRect(slotIdx) {
    var col = slotIdx % 6;
    var row = Math.floor(slotIdx / 6);
    return { x: INVEN_BOX_X[col], y: INVEN_BOX_Y[row], w: INVEN_BOX_W, h: INVEN_BOX_H };
  }

  // ===== Public Settings & Progress Helpers (called by screens.js) =====
  function getLang() { return LANGS[langIdx]; }

  function cycleLang() {
    langIdx = (langIdx + 1) % LANGS.length;
    saveState();
    return LANGS[langIdx];
  }

  function isCleared(ch, st) {
    return !!clearedMap[ch + '-' + st];
  }

  function getCoins() { return coins; }

  function addCoins(n) {
    coins = Math.max(0, Math.min(99999, Math.floor(coins + n)));
    saveState();
    return coins;
  }

  function getBonusCooldownSec() {
    var rem = (bonusUntilMs - Date.now()) / 1000;
    return rem > 0 ? rem : 0;
  }

  function triggerBonusCooldown() {
    bonusUntilMs = Date.now() + 60 * 1000;
    saveState();
  }

  function getLastStage() {
    return { ch: lastStage.ch, st: lastStage.st };
  }

  // ===== Stage Lifecycle Hooks (called by engine.js) =====
  function onStageLoaded(stageCtx) {
    lastStage = { ch: stageCtx.ch, st: stageCtx.st };
    saveState();

    invenOpen = false;
    selSlot1 = -1;
    selSlot2 = -1;
    obsItem = null;
    obsHeartSolveT = -1;
    homeConfirm = false;
    homeConfirmScale = 0;
    invenAnim = null;
    hintOpen = false;
    hintLevel = 0;
    hintScrollY = 0;
    hintDragging = false;
    pickupFx = null;
    useFx = null;
    pressedBtn = null;
    clearEvent = null;

    // Preload pickup shine frames and stage item icons to avoid first-frame pop-in
    for (var ef = 1; ef <= 10; ef++) {
      window.DR.getImg('Inventory/Inv_Effect/item_effect1_' + ef + '.png');
    }
    if (stageCtx && stageCtx.items) {
      for (var ik in stageCtx.items) {
        if (stageCtx.items[ik] && stageCtx.items[ik].icon) {
          window.DR.getImg(stageCtx.items[ik].icon);
        }
      }
    }

    // Authentic EventLayer::StartEvent_Load (2.0s black fade -> 1.0s EaseOut3 slide in -> snd_e18 + 0.6s ghost -> 1.0s EaseIn3 slide out)
    startEvent = {
      ch: stageCtx.ch,
      st: stageCtx.st,
      phase: 'fade',
      t: 0,
      ghostT: -1
    };
  }

  function refreshHUD() {
    // Canvas HUD reads stageCtx directly every frame
  }

  function setPopupOpen() {
    // Canvas HUD checks stageCtx.isPopupOpen() directly every frame
  }

  function onStageCleared(ch, st) {
    clearedMap[ch + '-' + st] = true;
    saveState();
    invenOpen = false;
    obsItem = null;
    hintOpen = false;
    homeConfirm = false;
    startEvent = null;
    pressedBtn = null;

    // Authentic EventLayer::ClearEvent_Load
    clearEvent = {
      ch: ch,
      st: st,
      t: 0,
      ghostPlayed: false,
      ghostT: -1,
      finished: false
    };
  }

  function onGameOver() {
    invenOpen = false;
    obsItem = null;
    hintOpen = false;
    homeConfirm = false;
    startEvent = null;
    clearEvent = null;
    pressedBtn = null;
    window.DR.setScene('ending', 0.25);
  }

  function playItemPickupAnim(item) {
    if (!item || !item.icon) return;
    pickupFx = { icon: item.icon, t: 0, dur: 1.0 };
  }

  function playItemUseAnim(item, screenX, screenYCocos) {
    if (!item || !item.icon) return;
    useFx = {
      icon: item.icon,
      x: typeof screenX === 'number' ? screenX : VIEW_W / 2,
      y: typeof screenYCocos === 'number' ? screenYCocos : VIEW_H / 2,
      t: 0,
      dur: 1.0
    };
  }

  function isBlockingInput() {
    return !!(startEvent || clearEvent || invenOpen || hintOpen);
  }

  // ===== Open / Close Modals =====
  function openInven(stageCtx) {
    if (!stageCtx || startEvent || clearEvent || stageCtx.clearing || stageCtx.dead) return;
    if (stageCtx.isPopupOpen()) return;
    hintOpen = false;
    invenOpen = true;
    pickupFx = null;
    obsItem = null;
    obsHeartSolveT = -1;
    homeConfirm = false;
    homeConfirmScale = 0;
    invenAnim = null;
    selSlot1 = -1;
    selSlot2 = -1;
    pressedBtn = null;
    window.DR_AUDIO.play('snd_e02', 0.7);
  }

  function closeInven() {
    invenOpen = false;
    obsItem = null;
    obsHeartSolveT = -1;
    homeConfirm = false;
    invenAnim = null;
    selSlot1 = -1;
    selSlot2 = -1;
    pressedBtn = null;
  }

  function toggleInven(stageCtx) {
    if (invenOpen) {
      window.DR_AUDIO.play('snd_e02', 0.7);
      closeInven();
    } else {
      openInven(stageCtx);
    }
  }

  function openObserve(it) {
    obsItem = it;
    obsHeartSolveT = -1;
    if (it.childText === 'abserve_heartBox' && it.obsObjs) {
      obsHeartDigits = [0, 0, 0, 0];
      for (var d = 0; d < 4; d++) {
        for (var k = 0; k < 10; k++) {
          var idx = d * 10 + k;
          if (it.obsObjs[idx]) it.obsObjs[idx].vis = (k === 0);
        }
      }
      if (it.obsObjs[40]) it.obsObjs[40].vis = false;
      if (it.obsObjs[41]) it.obsObjs[41].vis = false;
    }
    window.DR_AUDIO.play('snd_e02', 0.7);
  }

  function openHint(stageCtx) {
    if (!stageCtx || startEvent || clearEvent || stageCtx.clearing || stageCtx.dead) return;
    if (stageCtx.isPopupOpen()) return;
    closeInven();
    hintOpen = true;
    hintLevel = 0;
    hintScrollY = 0;
    hintDragging = false;
    pressedBtn = null;
    window.DR_AUDIO.play('snd_e02', 0.7);
  }

  function closeHint() {
    hintOpen = false;
    hintDragging = false;
    pressedBtn = null;
  }

  function toggleHint(stageCtx) {
    if (hintOpen) {
      window.DR_AUDIO.play('snd_e02', 0.7);
      closeHint();
    } else {
      openHint(stageCtx);
    }
  }

  function closeTopModal() {
    if (homeConfirm) {
      window.DR_AUDIO.play('snd_e02', 0.7);
      homeConfirm = false;
      return true;
    }
    if (obsItem) {
      window.DR_AUDIO.play('snd_e02', 0.7);
      obsItem = null;
      obsHeartSolveT = -1;
      return true;
    }
    if (invenOpen) {
      window.DR_AUDIO.play('snd_e02', 0.7);
      closeInven();
      return true;
    }
    if (hintOpen) {
      window.DR_AUDIO.play('snd_e02', 0.7);
      closeHint();
      return true;
    }
    return false;
  }

  function finishClearEvent() {
    if (!clearEvent || clearEvent.finished) return;
    clearEvent.finished = true;
    var ch = clearEvent.ch;
    var st = clearEvent.st;
    clearEvent = null;

    if (ch === 7 && st === 3) {
      window.DR.setScene('game_ending', 0.25);
      return;
    }
    var chInfo = window.DR_DATA && window.DR_DATA.chapters[String(ch)];
    var maxSt = chInfo ? chInfo.stages : 0;
    var nextCh = ch;
    var nextSt = st + 1;
    if (nextSt > maxSt) {
      nextCh = ch + 1;
      nextSt = 1;
    }
    var nextKey = nextCh <= 7 ? (nextCh + '-' + nextSt) : null;
    if (nextKey && window.DR.hasStage(nextKey)) {
      window.DR.loadStage(nextCh, nextSt, 0.25);
    } else if (window.DR_SCREENS && window.DR_SCREENS.openMenuAt) {
      window.DR_SCREENS.openMenuAt(ch, 1);
    }
  }

  // ===== UPDATE =====
  function update(dt, stageCtx) {
    // 1. StartEvent timeline
    if (startEvent) {
      startEvent.t += dt;
      if (startEvent.ghostT >= 0) {
        startEvent.ghostT += dt;
        if (startEvent.ghostT >= 0.6) startEvent.ghostT = -1;
      }
      if (startEvent.phase === 'fade') {
        if (startEvent.t >= 2.0) {
          startEvent.phase = 'in';
          startEvent.t = 0;
        }
      } else if (startEvent.phase === 'in') {
        if (startEvent.t >= 1.0) {
          startEvent.phase = 'out';
          startEvent.t = 0;
          startEvent.ghostT = 0;
          window.DR_AUDIO.play('snd_e18', 0.85);
        }
      } else if (startEvent.phase === 'out') {
        if (startEvent.t >= 1.0) {
          startEvent = null;
        }
      }
    }

    // 2. ClearEvent timeline
    if (clearEvent) {
      clearEvent.t += dt;
      if (!clearEvent.ghostPlayed && clearEvent.t >= 0.25) {
        clearEvent.ghostPlayed = true;
        clearEvent.ghostT = 0;
      }
      if (clearEvent.ghostT >= 0) {
        clearEvent.ghostT += dt;
        if (clearEvent.ghostT >= 0.5) clearEvent.ghostT = -1;
      }
      if (clearEvent.t >= 3.25) {
        finishClearEvent();
      }
    }

    // 3. Pickup & Use FX
    if (pickupFx) {
      pickupFx.t += dt;
      if (pickupFx.t >= pickupFx.dur) pickupFx = null;
    }
    if (useFx) {
      useFx.t += dt;
      if (useFx.t >= useFx.dur) useFx = null;
    }

    // 4. Home confirm dialog ScaleTo(0.3s, 1.0)
    if (homeConfirm && homeConfirmScale < 1) {
      homeConfirmScale = Math.min(1, homeConfirmScale + dt / 0.3);
    }

    // 5. Inventory Combine / Divide 2-phase 720-deg animation (0.8s out + 0.8s in)
    if (invenAnim) {
      invenAnim.t += dt;
      if (invenAnim.phase === 1 && invenAnim.t >= 0.8) {
        invenAnim.phase = 2;
        invenAnim.t = 0;
      } else if (invenAnim.phase === 2 && invenAnim.t >= 0.8) {
        invenAnim = null;
      }
    }

    // 6. Ch3 S5 HeartBox solve delay -> close observer & divide item
    if (obsHeartSolveT >= 0 && obsItem) {
      obsHeartSolveT += dt;
      if (obsHeartSolveT >= 0.65) {
        var solvedId = obsItem.id;
        obsHeartSolveT = -1;
        obsItem = null;
        if (stageCtx) {
          triggerDivide(stageCtx, solvedId, true);
        }
      }
    }
  }

  // ===== Inventory Helpers =====
  function getInvenActionState(stageCtx) {
    if (!stageCtx || obsItem || invenAnim) {
      return { use: false, combine: false, divide: false, observe: false, it1: null, it2: null };
    }
    var id1 = selSlot1 >= 0 ? stageCtx.inventory[selSlot1] : -1;
    var id2 = selSlot2 >= 0 ? stageCtx.inventory[selSlot2] : -1;
    var it1 = id1 > 0 ? stageCtx.items[id1] : null;
    var it2 = id2 > 0 ? stageCtx.items[id2] : null;
    var single = !!(it1 && !it2);
    var pair = !!(it1 && it2);
    return {
      it1: it1,
      it2: it2,
      use: single && !!(it1.canUse || it1.useCount > 0),
      combine: pair,
      divide: single && !!(it1.divItems && it1.divItems.length > 0 && it1.childText !== 'abserve_heartBox'),
      observe: single && !!it1.obsImg
    };
  }

  function triggerCombine(stageCtx, slotA, slotB) {
    var id1 = stageCtx.inventory[slotA];
    var id2 = stageCtx.inventory[slotB];
    var it1 = stageCtx.items[id1];
    var it2 = stageCtx.items[id2];
    if (!it1 || !it2) return;

    var outSnap = [
      { slot: slotA, icon: it1.icon },
      { slot: slotB, icon: it2.icon }
    ];
    var resId = stageCtx.combineItems(id1, id2);
    selSlot1 = -1;
    selSlot2 = -1;
    if (!resId) {
      window.DR_AUDIO.play('snd_e07', 0.65);
      return;
    }
    invenAnim = { phase: 1, t: 0, outItems: outSnap, inIds: [resId] };
  }

  function triggerDivide(stageCtx, itemId, skipOutSlot) {
    var slotIdx = stageCtx.inventory.indexOf(itemId);
    var it = stageCtx.items[itemId];
    if (!it) return;
    var outSnap = (!skipOutSlot && slotIdx >= 0) ? [{ slot: slotIdx, icon: it.icon }] : [];
    var newIds = stageCtx.divideItem(itemId);
    selSlot1 = -1;
    selSlot2 = -1;
    if (!newIds || newIds.length === 0) {
      window.DR_AUDIO.play('snd_e07', 0.65);
      return;
    }
    invenAnim = {
      phase: outSnap.length > 0 ? 1 : 2,
      t: 0,
      outItems: outSnap,
      inIds: newIds
    };
  }

  // ===== Helper: Draw Fitted Icon Centered in Box =====
  function drawFittedIcon(c, imgPath, cx, cyCocos, maxW, maxH, opts) {
    var im = window.DR.getImg(imgPath);
    if (!im || !im.complete || im.naturalWidth <= 0) return;
    var sc = Math.min(maxW / DR.logicalW(im), maxH / DR.logicalH(im), 1.0);
    var o = opts || {};
    var extraS = o.scale !== undefined ? o.scale : 1;
    window.DR.drawImgCocos(c, im, cx, cyCocos, {
      ax: 0.5, ay: 0.5,
      sx: sc * extraS,
      sy: sc * extraS,
      rot: o.rot || 0,
      opacity: o.opacity !== undefined ? o.opacity : 1
    });
  }

  // ===== RENDER =====
  function renderHUD(c, stageCtx) {
    if (startEvent || clearEvent || invenOpen || hintOpen || stageCtx.clearing || stageCtx.dead) {
      return;
    }

    var popupOpen = stageCtx.isPopupOpen();

    // Top-left slot (exact UILayer::vMainProc 0x2b4cb8, 0x2b5280..0x2b557c & itemAniFinish 0x2b4268):
    // While item pickup animation (g_isItemAni) plays, Inventory_I and CursorBox/CursorImg are HIDDEN
    // so the picked-up item never overlaps the inventory button, and the animation renders immediately
    // even while a popup is open.
    if (pickupFx) {
      window.DR.drawImgCocos(c, pickupFx.icon, 5, 475, {
        ax: 0, ay: 1, sx: UI_SCALE, sy: UI_SCALE
      });
      var fIdx = Math.min(10, Math.floor(pickupFx.t / 0.1) + 1);
      window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/item_effect1_' + fIdx + '.png', 5, 475, {
        ax: 0, ay: 1, sx: UI_SCALE, sy: UI_SCALE
      });
    } else if (!popupOpen) {
      // Top-left Inventory / Equipped Item Slot (exact UILayer::createUI & UILayer::UseItem)
      var eqId = stageCtx.equipped;
      var eqItem = (eqId > 0 && stageCtx.items[eqId]) ? stageCtx.items[eqId] : null;
      if (eqItem) {
        window.DR.drawImgCocos(c, 'Inventory/inven_box_selcet.png', 5, 475, {
          ax: 0, ay: 1, sx: UI_SCALE, sy: UI_SCALE
        });
        var boxW = 112 * UI_SCALE;
        var boxH = 110 * UI_SCALE;
        drawFittedIcon(c, eqItem.icon, 5 + boxW / 2, 475 - boxH / 2, boxW - 10, boxH - 10);
      } else {
        var invImg = pressedBtn === 'hud_inven' ? 'Inventory/button_menu_inven_2.png' : 'Inventory/button_menu_inven_1.png';
        window.DR.drawImgCocos(c, invImg, 5, 475, { ax: 0, ay: 1, sx: UI_SCALE, sy: UI_SCALE });
      }
    }

    // Top-right button: Close (when popup open) or Hint (when in room)
    if (popupOpen && stageCtx.getPopup().canDismiss) {
      var clsImg = pressedBtn === 'popup_close' ? 'Inventory/button_close_1.png' : 'Inventory/button_close_0.png';
      window.DR.drawImgCocos(c, clsImg, 795, 475, { ax: 1, ay: 1, sx: UI_SCALE, sy: UI_SCALE });
    } else if (!popupOpen) {
      var hImg = pressedBtn === 'hud_hint' ? 'Inventory/button_menu_hint_2.png' : 'Inventory/button_menu_hint_1.png';
      window.DR.drawImgCocos(c, hImg, 795, 475, { ax: 1, ay: 1, sx: UI_SCALE, sy: UI_SCALE });
    }

    // Item Use FX at tap location (scale 0.38, FadeOut 1.0s)
    if (useFx) {
      var uu = Math.min(1, useFx.t / useFx.dur);
      drawFittedIcon(c, useFx.icon, useFx.x, useFx.y, 44, 44, { opacity: 1 - uu });
    }
  }

  function getObserverMetrics(baseImg) {
    var frameX = COORD_OBS_BG[0];
    var frameY = COORD_OBS_BG[1];
    var frameW = 670;
    var frameH = 330;
    var bw = (baseImg && DR.logicalW(baseImg)) ? DR.logicalW(baseImg) : 400;
    var bh = (baseImg && DR.logicalH(baseImg)) ? DR.logicalH(baseImg) : 300;
    var sc = Math.min((frameW - 24) / bw, (frameH - 24) / bh, 1.0);
    // Cocos bottom-left of scaled image inside observer frame
    var ox = frameX + (frameW - bw * sc) / 2;
    var oy = frameY + (frameH - bh * sc) / 2;
    return { bw: bw, bh: bh, sc: sc, ox: ox, oy: oy };
  }

  function renderObserver(c, stageCtx) {
    window.DR.drawImgCocos(c, 'Inventory/inven_base_abser_base.png', COORD_OBS_BG[0], COORD_OBS_BG[1], {
      ax: 0, ay: 0
    });
    if (!obsItem || !obsItem.obsImg) return;

    var baseImg = window.DR.getImg(obsItem.obsImg);
    var m = getObserverMetrics(baseImg);
    if (baseImg && baseImg.complete && baseImg.naturalWidth > 0) {
      window.DR.drawImgCocos(c, baseImg, m.ox, m.oy, { ax: 0, ay: 0, sx: m.sc, sy: m.sc });
    }

    // Special case: Ch1 S7 live bomb countdown digits
    if (obsItem.childText === 'abserve_boom' && obsItem.obsObjs && obsItem.obsObjs.length >= 16) {
      var rem = (stageCtx && typeof stageCtx.vars.bombTime === 'number')
        ? Math.max(0, Math.ceil(stageCtx.vars.bombTime)) : 30;
      var secs = rem % 60;
      var sTen = Math.floor(secs / 10);
      var sOne = secs % 10;
      for (var i = 0; i < obsItem.obsObjs.length; i++) {
        var oo = obsItem.obsObjs[i];
        var show = false;
        if (oo.id === 1 || oo.id === 2) show = true;
        else if (oo.id >= 3 && oo.id <= 6) show = (oo.id - 3 === Math.min(3, sTen));
        else if (oo.id >= 7 && oo.id <= 16) show = (oo.id - 7 === sOne);
        if (show) {
          window.DR.drawImgCocos(c, oo.img, m.ox + oo.x * m.sc, m.oy + oo.y * m.sc, {
            ax: 0, ay: 0, sx: m.sc, sy: m.sc
          });
        }
      }
    } else if (obsItem.obsObjs && obsItem.obsObjs.length > 0) {
      for (var i = 0; i < obsItem.obsObjs.length; i++) {
        var oo = obsItem.obsObjs[i];
        if (!oo.vis) continue;
        window.DR.drawImgCocos(c, oo.img, m.ox + oo.x * m.sc, m.oy + oo.y * m.sc, {
          ax: 0, ay: 0, sx: m.sc, sy: m.sc
        });
      }
    }
  }

  function renderInven(c, stageCtx) {
    if (!invenOpen) return;

    // Dark scrim + original full-screen copper frame (800x480)
    c.fillStyle = 'rgba(0, 0, 0, 0.68)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    window.DR.drawImgCocos(c, 'Inventory/inven_base_1.png', 0, 0, { ax: 0, ay: 0 });

    if (obsItem) {
      renderObserver(c, stageCtx);
    } else {
      // 6x3 Item Grid Background
      window.DR.drawImgCocos(c, 'Inventory/inven_box_default.png', COORD_GRID_BG[0], COORD_GRID_BG[1], {
        ax: 0, ay: 0
      });

      // Draw inventory items
      for (var i = 0; i < 18; i++) {
        var iid = stageCtx.inventory[i];
        if (!iid) continue;
        var it = stageCtx.items[iid];
        if (!it || !it.icon) continue;

        // If this item is part of Combine/Divide animation, handle separately
        if (invenAnim && invenAnim.inIds.indexOf(iid) !== -1) {
          if (invenAnim.phase === 1) continue; // Hidden until Phase 2
          var rIn = slotRect(i);
          var uIn = Math.min(1, invenAnim.t / 0.8);
          drawFittedIcon(c, it.icon, rIn.x + rIn.w / 2, rIn.y + rIn.h / 2, 92, 92, {
            scale: uIn,
            rot: uIn * 720,
            opacity: uIn
          });
          var fIn = Math.min(10, Math.floor(invenAnim.t / 0.08) + 1);
          window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/item_effect1_' + fIn + '.png',
            rIn.x + rIn.w / 2, rIn.y + rIn.h / 2, { ax: 0.5, ay: 0.5 });
          continue;
        }

        var r = slotRect(i);
        drawFittedIcon(c, it.icon, r.x + r.w / 2, r.y + r.h / 2, 92, 92);
      }

      // Draw outgoing Phase 1 spinning items (Combine / Divide)
      if (invenAnim && invenAnim.phase === 1) {
        var uOut = Math.min(1, invenAnim.t / 0.8);
        var fOut = Math.min(10, Math.floor(invenAnim.t / 0.08) + 1);
        for (var k = 0; k < invenAnim.outItems.length; k++) {
          var oi = invenAnim.outItems[k];
          var rOut = slotRect(oi.slot);
          drawFittedIcon(c, oi.icon, rOut.x + rOut.w / 2, rOut.y + rOut.h / 2, 92, 92, {
            scale: 1 - uOut,
            rot: uOut * 720,
            opacity: 1 - uOut
          });
          window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/item_effect1_' + fOut + '.png',
            rOut.x + rOut.w / 2, rOut.y + rOut.h / 2, { ax: 0.5, ay: 0.5 });
        }
      }

      // Selection borders (up to 2)
      if (!invenAnim) {
        if (selSlot1 >= 0 && selSlot1 < 18) {
          var r1 = slotRect(selSlot1);
          window.DR.drawImgCocos(c, 'Inventory/inven_box_selcet.png', r1.x, r1.y, { ax: 0, ay: 0 });
        }
        if (selSlot2 >= 0 && selSlot2 < 18) {
          var r2 = slotRect(selSlot2);
          window.DR.drawImgCocos(c, 'Inventory/inven_box_selcet.png', r2.x, r2.y, { ax: 0, ay: 0 });
        }
      }

      // Bottom 4 Action Buttons (bright glowing sprite when active; native dark bronze buttons baked into inven_base_1.png)
      var act = getInvenActionState(stageCtx);
      var btnDefs = [
        { en: act.use,     key: 'inv_use', img1: 'Inventory/inven_use_1.png',     img2: 'Inventory/inven_use_2.png',     pos: COORD_BTN_USE },
        { en: act.combine, key: 'inv_cbn', img1: 'Inventory/inven_cbn_1.png',     img2: 'Inventory/inven_cbn_2.png',     pos: COORD_BTN_CBN },
        { en: act.divide,  key: 'inv_dis', img1: 'Inventory/inven_dis_1.png',     img2: 'Inventory/inven_dis_2.png',     pos: COORD_BTN_DIS },
        { en: act.observe, key: 'inv_obs', img1: 'Inventory/inven_abserve_1.png', img2: 'Inventory/inven_abserve_2.png', pos: COORD_BTN_OBS }
      ];
      for (var bi = 0; bi < btnDefs.length; bi++) {
        var bd = btnDefs[bi];
        if (bd.en) {
          var bImg = pressedBtn === bd.key ? bd.img2 : bd.img1;
          window.DR.drawImgCocos(c, bImg, bd.pos[0], bd.pos[1], { ax: 0, ay: 0 });
        }
      }
    }

    // Top-LEFT Back button (3, 410) & Top-RIGHT Home button (744, 410) — exact libMyGame.so coordinates
    var backImg = pressedBtn === 'inv_back' ? 'Inventory/button_back2.png' : 'Inventory/button_back.png';
    window.DR.drawImgCocos(c, backImg, COORD_BTN_BACK[0], COORD_BTN_BACK[1], { ax: 0, ay: 0 });

    var homeImg = pressedBtn === 'inv_home' ? 'Inventory/button_home2.png' : 'Inventory/button_home.png';
    window.DR.drawImgCocos(c, homeImg, COORD_BTN_HOME[0], COORD_BTN_HOME[1], { ax: 0, ay: 0 });

    // Home Confirmation Popup (Inventory/inven_attn.png + button_y + button_n)
    if (homeConfirm) {
      c.fillStyle = 'rgba(0, 0, 0, ' + (200 / 255) + ')';
      c.fillRect(0, 0, VIEW_W, VIEW_H);

      var sc = homeConfirmScale;
      var pw = 488;
      var ph = 223;
      c.save();
      c.translate(VIEW_W / 2, VIEW_H / 2);
      c.scale(sc, sc);
      var aim = window.DR.getImg('Inventory/inven_attn.png');
      if (aim && aim.complete && aim.naturalWidth > 0) {
        c.drawImage(aim, -pw / 2, -ph / 2, pw, ph);
      }
      var yImg = window.DR.getImg(pressedBtn === 'home_yes' ? 'Inventory/Inv_hint/button_y_2.png' : 'Inventory/Inv_hint/button_y.png');
      var nImg = window.DR.getImg(pressedBtn === 'home_no' ? 'Inventory/Inv_hint/button_n_2.png' : 'Inventory/Inv_hint/button_n.png');
      if (yImg && yImg.complete && yImg.naturalWidth > 0) {
        c.drawImage(yImg, -pw / 2 + 70, ph / 2 - 21 - DR.logicalH(yImg), DR.logicalW(yImg), DR.logicalH(yImg));
      }
      if (nImg && nImg.complete && nImg.naturalWidth > 0) {
        c.drawImage(nImg, -pw / 2 + 285, ph / 2 - 21 - DR.logicalH(nImg), DR.logicalW(nImg), DR.logicalH(nImg));
      }
      c.restore();
    }
  }

  // ===== Word Wrap Helper for Hint Modal =====
  function wrapParagraphs(c, text, maxW) {
    var out = [];
    var paras = String(text || '').replace(/\r\n/g, '\n').split('\n');
    for (var p = 0; p < paras.length; p++) {
      var line = paras[p];
      if (!line) {
        out.push('');
        continue;
      }
      var cur = '';
      var i = 0;
      while (i < line.length) {
        // Group ASCII words together so English words don't split mid-word
        var ch = line[i];
        var token = ch;
        if (/[A-Za-z0-9''\-]/.test(ch)) {
          var j = i + 1;
          while (j < line.length && /[A-Za-z0-9''\-,.:;!?]/.test(line[j])) j++;
          token = line.slice(i, j);
          i = j;
        } else {
          i++;
        }
        var test = cur + token;
        if (c.measureText(test).width > maxW && cur && !/^[。！？，、；：）”』]/.test(token)) {
          out.push(cur.replace(/\s+$/, ''));
          cur = token.replace(/^\s+/, '');
        } else {
          cur = test;
        }
      }
      if (cur) out.push(cur.replace(/\s+$/, ''));
    }
    return out;
  }

  // Preserve all input strings (PUSH, PLEDGE, NEW SENSE, etc.) used by puzzles.
  function renderHintModal(c, stageCtx) {
    if (!hintOpen) return;

    // Dark scrim (exact alpha 150/255)
    c.fillStyle = 'rgba(0, 0, 0, ' + (150 / 255) + ')';
    c.fillRect(0, 0, VIEW_W, VIEW_H);

    // Base hint frame (650x468 at 75, 6)
    window.DR.drawImgCocos(c, 'Inventory/Inv_hint/hint_bg.png', HINT_OX, HINT_OY, { ax: 0, ay: 0 });
    // Active tab highlight overlay (650x468 aligned directly on top!)
    window.DR.drawImgCocos(c, 'Inventory/Inv_hint/hint_tap_lv1_' + (hintLevel + 1) + '.png', HINT_OX, HINT_OY, {
      ax: 0, ay: 0
    });
    // Crumpled parchment note (625x375)
    window.DR.drawImgCocos(c, 'Inventory/Inv_hint/hint_bg_' + (hintLevel + 1) + '.png', HINT_OX + 12, HINT_OY + 15, {
      ax: 0, ay: 0
    });

    // Coin counter inside top-left pill of hint_bg.png
    var coinStr = String(Math.max(0, Math.min(99999, Math.floor(coins))));
    var cxRight = HINT_OX + 122;
    var cyPill = HINT_OY + 423;
    for (var k = 0; k < coinStr.length && k < 5; k++) {
      var dig = coinStr[coinStr.length - 1 - k];
      var extraCommaGap = (k >= 3) ? 6 : 0;
      window.DR.drawImgCocos(c, 'Menu/intro_menu_n' + dig + '.png',
        cxRight - k * 14 - extraCommaGap, cyPill, { ax: 0, ay: 0, sx: 0.85, sy: 0.85 });
    }
    if (coins >= 1000) {
      window.DR.drawImgCocos(c, 'Menu/intro_menu_comma.png',
        cxRight - 3 * 14 + 4, cyPill + 1, { ax: 0, ay: 0, sx: 0.85, sy: 0.85 });
    }

    // Hint text clipped neatly inside crumpled parchment
    var sdata = window.DR_DATA && window.DR_DATA.stages[stageCtx.key];
    var code = LANGS[langIdx].code;
    var hintsArr = (sdata && sdata.hints && (sdata.hints[code] || sdata.hints.cn || sdata.hints.en)) || ['', '', ''];
    var hintText = hintsArr[hintLevel] || (code === 'cn' ? '暂无提示' : 'No hint available.');

    var clipX = HINT_OX + 66;
    var clipY = VIEW_H - (HINT_OY + 15 + 326); // ~133 canvas Y (cleanly inset inside crumpled paper)
    var clipW = 518;
    var clipH = 294;

    c.save();
    c.beginPath();
    c.rect(clipX, clipY, clipW, clipH);
    c.clip();

    c.fillStyle = '#1b1b1b';
    c.font = 'bold 20px "Microsoft YaHei", "Malgun Gothic", "Hiragino Kaku Gothic Pro", sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'top';

    var lineH = 32;
    var lines = wrapParagraphs(c, hintText, clipW - 14);
    var totalH = lines.length * lineH;
    hintMaxScroll = Math.max(0, totalH - clipH + 12);
    hintScrollY = Math.max(0, Math.min(hintMaxScroll, hintScrollY));

    var startY = clipY + 6 - hintScrollY;
    for (var i = 0; i < lines.length; i++) {
      var ly = startY + i * lineH;
      if (ly + lineH < clipY || ly > clipY + clipH) continue;
      c.fillText(lines[i], clipX + 4, ly);
    }

    // Subtle scroll indicator if text overflows
    if (hintMaxScroll > 0) {
      var thumbH = Math.max(30, (clipH / totalH) * clipH);
      var thumbY = clipY + (hintScrollY / hintMaxScroll) * (clipH - thumbH);
      c.fillStyle = 'rgba(0, 0, 0, 0.28)';
      c.fillRect(clipX + clipW - 6, thumbY, 4, thumbH);
    }
    c.restore();

    // Top-right Close button (exact 795, 475, anchor 1,1, scale 0.57)
    var clsImg = pressedBtn === 'hint_close' ? 'Inventory/button_close_1.png' : 'Inventory/button_close_0.png';
    window.DR.drawImgCocos(c, clsImg, 795, 475, { ax: 1, ay: 1, sx: UI_SCALE, sy: UI_SCALE });
  }

  function renderStartEvent(c) {
    if (!startEvent) return;

    if (startEvent.phase === 'fade') {
      var alpha = Math.max(0, 1 - startEvent.t / 2.0);
      c.fillStyle = 'rgba(0, 0, 0, ' + alpha + ')';
      c.fillRect(0, 0, VIEW_W, VIEW_H);
      return;
    }

    var barX, txtX;
    if (startEvent.phase === 'in') {
      var e = window.DR.EASE.easeOut3(Math.min(1, startEvent.t / 1.0));
      barX = lerp(-800, 400, e);
      txtX = lerp(948.5, 400, e);
    } else {
      var e = window.DR.EASE.easeIn3(Math.min(1, startEvent.t / 1.0));
      barX = lerp(400, 2400, e);
      txtX = lerp(400, -297, e);
    }

    window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/start_bar.png', barX, 240, { ax: 0.5, ay: 0.5 });

    var basePath = 'Inventory/Inv_Effect/start_stage.png';
    var chPath = 'Inventory/Inv_Effect/start_stage_c' + startEvent.ch + '.png';
    var stPath = 'Inventory/Inv_Effect/start_stage_s' + startEvent.st + '.png';
    window.DR.drawImgCocos(c, basePath, txtX, 240, { ax: 0.5, ay: 0.5 });
    window.DR.drawImgCocos(c, chPath, txtX, 240, { ax: 0.5, ay: 0.5 });
    window.DR.drawImgCocos(c, stPath, txtX, 240, { ax: 0.5, ay: 0.5 });

    // num2Action ghost burst: Spawn(ScaleTo(0.6s, 2.0), FadeOut(0.6s))
    if (startEvent.ghostT >= 0) {
      var gu = Math.min(1, startEvent.ghostT / 0.6);
      var gsc = lerp(1.0, 2.0, gu);
      var gop = 1 - gu;
      window.DR.drawImgCocos(c, basePath, 400, 240, { ax: 0.5, ay: 0.5, sx: gsc, sy: gsc, opacity: gop });
      window.DR.drawImgCocos(c, chPath, 400, 240, { ax: 0.5, ay: 0.5, sx: gsc, sy: gsc, opacity: gop });
      window.DR.drawImgCocos(c, stPath, 400, 240, { ax: 0.5, ay: 0.5, sx: gsc, sy: gsc, opacity: gop });
    }
  }

  function renderClearEvent(c) {
    if (!clearEvent) return;

    c.fillStyle = '#000';
    c.fillRect(0, 0, VIEW_W, VIEW_H);

    var t = clearEvent.t;
    // Two stageclear_bar.png streaks sweeping horizontally over 0.5s
    if (t <= 0.55) {
      var u = Math.min(1, t / 0.5);
      var b1x = lerp(-190.5, 1181, u);
      var b2x = lerp(990.5, -381, u);
      window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/stageclear_bar.png', b1x, 260, { ax: 0.5, ay: 0.5 });
      window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/stageclear_bar.png', b2x, 220, { ax: 0.5, ay: 0.5 });
    }

    // stageclear.png: FadeIn(0.25s) -> Delay(2.5s) -> FadeOut(0.5s)
    var op = 1;
    if (t < 0.25) op = t / 0.25;
    else if (t > 2.75) op = Math.max(0, 1 - (t - 2.75) / 0.5);
    window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/stageclear.png', 400, 240, {
      ax: 0.5, ay: 0.5, opacity: op
    });

    // num2Action_Clear ghost burst: Spawn(ScaleTo(0.5s, 2.0), FadeOut(0.5s))
    if (clearEvent.ghostT >= 0) {
      var gu = Math.min(1, clearEvent.ghostT / 0.5);
      var gsc = lerp(1.0, 2.0, gu);
      window.DR.drawImgCocos(c, 'Inventory/Inv_Effect/stageclear.png', 400, 240, {
        ax: 0.5, ay: 0.5, sx: gsc, sy: gsc, opacity: 1 - gu
      });
    }
  }

  function render(c, stageCtx) {
    renderHUD(c, stageCtx);
    renderInven(c, stageCtx);
    renderHintModal(c, stageCtx);
    renderStartEvent(c);
    renderClearEvent(c);
  }

  // ===== INPUT (Cocos coords: x [0..800], y [0..480] bottom-up!) =====
  // Return true when UI consumes the pointer event so the room underneath does not receive it
  function onDown(x, y, stageCtx) {
    if (clearEvent) return true;
    if (startEvent) return true;

    // 1. Hint Modal
    if (hintOpen) {
      if (hitRect(x, y, 795 - 60, 475 - 60, 65, 65)) {
        pressedBtn = 'hint_close';
        return true;
      }
      if (hitRect(x, y, HINT_OX + 40, HINT_OY + 30, 570, 345)) {
        hintDragging = true;
      }
      return true;
    }

    // 2. Inventory / Observer Modal
    if (invenOpen) {
      if (homeConfirm) {
        if (homeConfirmScale >= 0.9) {
          var ox = (VIEW_W - 488) / 2;
          var oy = (VIEW_H - 223) / 2;
          if (hitRect(x, y, ox + 70, oy + 21, 142, 78)) pressedBtn = 'home_yes';
          else if (hitRect(x, y, ox + 285, oy + 21, 142, 78)) pressedBtn = 'home_no';
        }
        return true;
      }
      if (invenAnim) return true;

      if (hitRect(x, y, COORD_BTN_BACK[0], COORD_BTN_BACK[1], 57, 59)) {
        pressedBtn = 'inv_back';
        return true;
      }
      if (hitRect(x, y, COORD_BTN_HOME[0], COORD_BTN_HOME[1], 57, 59)) {
        pressedBtn = 'inv_home';
        return true;
      }
      if (!obsItem) {
        var act = getInvenActionState(stageCtx);
        if (act.use && hitRect(x, y, COORD_BTN_USE[0], COORD_BTN_USE[1], 166, 108)) pressedBtn = 'inv_use';
        else if (act.combine && hitRect(x, y, COORD_BTN_CBN[0], COORD_BTN_CBN[1], 166, 108)) pressedBtn = 'inv_cbn';
        else if (act.divide && hitRect(x, y, COORD_BTN_DIS[0], COORD_BTN_DIS[1], 166, 108)) pressedBtn = 'inv_dis';
        else if (act.observe && hitRect(x, y, COORD_BTN_OBS[0], COORD_BTN_OBS[1], 166, 108)) pressedBtn = 'inv_obs';
      }
      return true;
    }

    // 3. In-Game HUD buttons
    if (stageCtx.clearing || stageCtx.dead) return false;
    if (stageCtx.isPopupOpen()) {
      if (hitRect(x, y, 795 - 60, 475 - 60, 65, 65)) {
        pressedBtn = 'popup_close';
        return true;
      }
      return false;
    }

    if (hitRect(x, y, 0, 475 - 64, 68, 69)) {
      pressedBtn = pickupFx ? 'hud_inven_blocked' : 'hud_inven';
      return true;
    }
    if (hitRect(x, y, 795 - 64, 475 - 64, 69, 69)) {
      pressedBtn = 'hud_hint';
      return true;
    }
    return false;
  }

  function onMove(x, y, dx, dyCocos) {
    if (clearEvent || startEvent) return true;
    if (hintOpen) {
      if (hintDragging) {
        hintScrollY += dyCocos;
      }
      return true;
    }
    if (invenOpen) return true;
    if (pressedBtn) return true;
    return false;
  }

  function handleObserverTap(x, y) {
    if (!obsItem || obsItem.childText !== 'abserve_heartBox' || obsHeartSolveT >= 0) return;
    var baseImg = window.DR.getImg(obsItem.obsImg);
    var m = getObserverMetrics(baseImg);
    var lx = (x - m.ox) / m.sc;
    var ly = (y - m.oy) / m.sc;

    var changed = false;
    for (var d = 0; d < 4; d++) {
      var baseId = d * 10 + 1;
      var refObj = obsItem.obsObjs[baseId - 1];
      if (!refObj) continue;
      var refIm = window.DR.getImg(refObj.img);
      var rw = (refIm && DR.logicalW(refIm)) ? DR.logicalW(refIm) : 44;
      var rh = (refIm && DR.logicalH(refIm)) ? DR.logicalH(refIm) : 60;
      if (lx >= refObj.x - 6 && lx <= refObj.x + rw + 6 && ly >= refObj.y - 6 && ly <= refObj.y + rh + 6) {
        var oldIdx = baseId - 1 + obsHeartDigits[d];
        if (obsItem.obsObjs[oldIdx]) obsItem.obsObjs[oldIdx].vis = false;
        obsHeartDigits[d] = (obsHeartDigits[d] + 1) % 10;
        var newIdx = baseId - 1 + obsHeartDigits[d];
        if (obsItem.obsObjs[newIdx]) obsItem.obsObjs[newIdx].vis = true;
        window.DR_AUDIO.play('snd_e02', 0.7);
        changed = true;
        break;
      }
    }

    if (changed && obsHeartDigits[0] === 9 && obsHeartDigits[1] === 0 && obsHeartDigits[2] === 7 && obsHeartDigits[3] === 5) {
      if (obsItem.obsObjs[40]) obsItem.obsObjs[40].vis = true;
      if (obsItem.obsObjs[41]) obsItem.obsObjs[41].vis = true;
      window.DR_AUDIO.play('snd_e05', 0.85);
      obsHeartSolveT = 0;
    }
  }

  function onUp(x, y, wasDrag, stageCtx) {
    var pbtn = pressedBtn;
    pressedBtn = null;

    if (clearEvent) {
      if (clearEvent.t >= 0.8) finishClearEvent();
      return true;
    }
    if (startEvent) return true;

    // 1. Hint Modal
    if (hintOpen) {
      hintDragging = false;
      if (pbtn === 'hint_close' && hitRect(x, y, 795 - 60, 475 - 60, 65, 65)) {
        window.DR_AUDIO.play('snd_e02', 0.7);
        closeHint();
        return true;
      }
      if (!wasDrag) {
        // LV1 / LV2 / LV3 tabs (exact INAPP_TAP_POS relative to hint_bg)
        if (hitRect(x, y, HINT_OX + 228, HINT_OY + 402, 138, 58)) {
          if (hintLevel !== 0) { hintLevel = 0; hintScrollY = 0; window.DR_AUDIO.play('snd_e02', 0.7); }
          return true;
        }
        if (hitRect(x, y, HINT_OX + 367, HINT_OY + 402, 138, 58)) {
          if (hintLevel !== 1) { hintLevel = 1; hintScrollY = 0; window.DR_AUDIO.play('snd_e02', 0.7); }
          return true;
        }
        if (hitRect(x, y, HINT_OX + 507, HINT_OY + 402, 138, 58)) {
          if (hintLevel !== 2) { hintLevel = 2; hintScrollY = 0; window.DR_AUDIO.play('snd_e02', 0.7); }
          return true;
        }
        // Tap outside hint_bg closes modal
        if (!hitRect(x, y, HINT_OX, HINT_OY, HINT_W, HINT_H)) {
          window.DR_AUDIO.play('snd_e02', 0.7);
          closeHint();
          return true;
        }
      }
      return true;
    }

    // 2. Inventory / Observer Modal
    if (invenOpen) {
      if (homeConfirm) {
        var ox = (VIEW_W - 488) / 2;
        var oy = (VIEW_H - 223) / 2;
        if (pbtn === 'home_yes' && hitRect(x, y, ox + 70, oy + 21, 142, 78)) {
          window.DR_AUDIO.play('snd_e02', 0.7);
          var ch = stageCtx.ch;
          closeInven();
          if (window.DR_SCREENS && window.DR_SCREENS.openMenuAt) {
            window.DR_SCREENS.openMenuAt(ch, 1);
          }
          return true;
        }
        if (pbtn === 'home_no' && hitRect(x, y, ox + 285, oy + 21, 142, 78)) {
          window.DR_AUDIO.play('snd_e02', 0.7);
          homeConfirm = false;
          return true;
        }
        return true;
      }

      if (invenAnim) return true;

      if (pbtn === 'inv_back' && hitRect(x, y, COORD_BTN_BACK[0], COORD_BTN_BACK[1], 57, 59)) {
        window.DR_AUDIO.play('snd_e02', 0.7);
        if (obsItem) {
          obsItem = null;
          obsHeartSolveT = -1;
        } else {
          closeInven();
        }
        return true;
      }
      if (pbtn === 'inv_home' && hitRect(x, y, COORD_BTN_HOME[0], COORD_BTN_HOME[1], 57, 59)) {
        window.DR_AUDIO.play('snd_e12', 0.8);
        homeConfirm = true;
        homeConfirmScale = 0;
        return true;
      }

      if (obsItem) {
        if (!wasDrag) handleObserverTap(x, y);
        return true;
      }

      var act = getInvenActionState(stageCtx);
      if (pbtn === 'inv_use' && act.use && hitRect(x, y, COORD_BTN_USE[0], COORD_BTN_USE[1], 166, 108)) {
        stageCtx.equipItem(act.it1.id);
        window.DR_AUDIO.play('snd_e02', 0.7);
        closeInven();
        return true;
      }
      if (pbtn === 'inv_cbn' && act.combine && hitRect(x, y, COORD_BTN_CBN[0], COORD_BTN_CBN[1], 166, 108)) {
        triggerCombine(stageCtx, selSlot1, selSlot2);
        return true;
      }
      if (pbtn === 'inv_dis' && act.divide && hitRect(x, y, COORD_BTN_DIS[0], COORD_BTN_DIS[1], 166, 108)) {
        triggerDivide(stageCtx, act.it1.id, false);
        return true;
      }
      if (pbtn === 'inv_obs' && act.observe && hitRect(x, y, COORD_BTN_OBS[0], COORD_BTN_OBS[1], 166, 108)) {
        openObserve(act.it1);
        return true;
      }

      // Tap on one of the 18 inventory slots
      if (!wasDrag) {
        for (var i = 0; i < 18; i++) {
          var r = slotRect(i);
          if (hitRect(x, y, r.x, r.y, r.w, r.h)) {
            if (!stageCtx.inventory[i]) return true;
            window.DR_AUDIO.play('snd_e02', 0.6);
            if (selSlot1 === i) {
              selSlot1 = selSlot2;
              selSlot2 = -1;
            } else if (selSlot2 === i) {
              selSlot2 = -1;
            } else if (selSlot1 === -1) {
              selSlot1 = i;
            } else if (selSlot2 === -1) {
              selSlot2 = i;
            } else {
              selSlot1 = i;
              selSlot2 = -1;
            }
            return true;
          }
        }
      }
      return true;
    }

    // 3. In-Game HUD buttons
    if (pbtn === 'popup_close') {
      if (hitRect(x, y, 795 - 60, 475 - 60, 65, 65)) {
        stageCtx.dismissPopup(0.7);
      }
      return true;
    }
    if (pbtn === 'hud_inven_blocked') {
      return true;
    }
    if (pbtn === 'hud_inven') {
      if (hitRect(x, y, 0, 475 - 64, 68, 69)) openInven(stageCtx);
      return true;
    }
    if (pbtn === 'hud_hint') {
      if (hitRect(x, y, 795 - 64, 475 - 64, 69, 69)) openHint(stageCtx);
      return true;
    }
    return false;
  }

  function onWheel(deltaY) {
    if (hintOpen) {
      hintScrollY += deltaY * 0.5;
      return true;
    }
    return false;
  }

  function init() {
    loadSave();
  }

  return {
    init: init,
    // Settings & persistence API (used by screens.js)
    getLang: getLang,
    cycleLang: cycleLang,
    isCleared: isCleared,
    getCoins: getCoins,
    addCoins: addCoins,
    getBonusCooldownSec: getBonusCooldownSec,
    triggerBonusCooldown: triggerBonusCooldown,
    getLastStage: getLastStage,
    // Stage & engine hooks
    onStageLoaded: onStageLoaded,
    refreshHUD: refreshHUD,
    setPopupOpen: setPopupOpen,
    onStageCleared: onStageCleared,
    onGameOver: onGameOver,
    playItemPickupAnim: playItemPickupAnim,
    playItemUseAnim: playItemUseAnim,
    isBlockingInput: isBlockingInput,
    // Frame & input hooks
    update: update,
    render: render,
    onDown: onDown,
    onMove: onMove,
    onUp: onUp,
    onWheel: onWheel,
    toggleInven: toggleInven,
    toggleHint: toggleHint,
    closeTopModal: closeTopModal,
    // Test / inspection helpers
    skipStartEvent: function () {
      startEvent = null;
    },
    _getState: function () {
      return {
        startEvent: startEvent,
        clearEvent: clearEvent,
        invenOpen: invenOpen,
        obsItem: obsItem,
        hintOpen: hintOpen,
        hintLevel: hintLevel,
        homeConfirm: homeConfirm,
        invenAnim: invenAnim,
        selSlot1: selSlot1,
        selSlot2: selSlot2
      };
    }
  };
})();

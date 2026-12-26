// Chapter 3 Stages (Doors & Rooms v1.9.4 — Stages 3-1 through 3-8)
// Faithfully ported from libMyGame.so disassembly & game_data.js
(function () {
  var DR = window.DR;

  function hitRect(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  // Shared 3x3 numeric keypad helper for Ch3 popups
  function setupKeypad(pop, rects, onDigit) {
    pop._kpRects = rects;
    pop._kpOnDigit = onDigit;
  }

  // Authentic Cocos2d ClippingNode vertical rolling tumbler strip (S1_KeyLayer / KeyLayer)
  // Uses Game/Chapter3/S3/R1/popup_usbbox2.png (108x920, digits 1..9,0 at 92px each)
  var TUMBLER_STRIP = 'Game/Chapter3/S3/R1/popup_usbbox2.png';
  var TUMBLER_XS = [43, 173, 309, 442]; // CH3S1R1P2_ObjPos / CH3S3R1P2_ObjPos
  function initTumbler(pop, digits) {
    pop._tumblerImg = DR.getImg(TUMBLER_STRIP);
    pop._tCur = [digits[0] * 92, digits[1] * 92, digits[2] * 92, digits[3] * 92];
    pop._tTarget = pop._tCur.slice();
    pop._tAnim = [false, false, false, false];
  }
  function updateTumbler(pop, dt) {
    if (!pop._tCur) return;
    var speed = 92 / 0.10; // 92px in 0.10s (MoveBy(0.10f, Vec2(0, 92)))
    for (var i = 0; i < 4; i++) {
      if (pop._tCur[i] < pop._tTarget[i]) {
        pop._tCur[i] = Math.min(pop._tTarget[i], pop._tCur[i] + speed * dt);
        if (pop._tCur[i] >= pop._tTarget[i]) {
          pop._tCur[i] = pop._tTarget[i] % 920;
          pop._tTarget[i] = pop._tCur[i];
          pop._tAnim[i] = false;
        }
      }
    }
  }
  function renderTumbler(pop, c) {
    var img = pop._tumblerImg || DR.getImg(TUMBLER_STRIP);
    if (!img || !img.complete || img.naturalWidth <= 0 || !pop._tCur) return;
    c.save();
    // Stencil clip rect matching Ch3Stage1PopupLayer / Ch3Stage3PopupLayer (40..548, Cocos 86..300 = canvas 100..314)
    c.beginPath();
    c.rect(40, 100, 508, 214);
    c.clip();
    for (var i = 0; i < 4; i++) {
      var off = ((pop._tCur[i] % 920) + 920) % 920;
      var y0 = 260 - off;
      while (y0 > 100) y0 -= 920;
      while (y0 + 920 < 100) y0 += 920;
      c.drawImage(img, TUMBLER_XS[i], y0, 108, 920);
      c.drawImage(img, TUMBLER_XS[i], y0 + 920, 108, 920);
    }
    // Subtle cylindrical top/bottom bevel shading matching physical combination lock drums
    var grad = c.createLinearGradient(0, 100, 0, 314);
    grad.addColorStop(0, 'rgba(0,0,0,0.45)');
    grad.addColorStop(0.22, 'rgba(0,0,0,0.0)');
    grad.addColorStop(0.78, 'rgba(0,0,0,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = grad;
    for (var j = 0; j < 4; j++) {
      c.fillRect(TUMBLER_XS[j], 100, 108, 214);
    }
    c.restore();
  }
  function hitTumblerCol(px, py) {
    for (var i = 0; i < 4; i++) {
      if (hitRect(px, py, TUMBLER_XS[i], 86, 111, 226)) return i;
    }
    return -1;
  }

  // =========================================================================
  // Stage 3-1 (Ch3Stage1Layer): Hospital Parking Lot — Ambulance
  // 1. Open toolbox (objs[1]->objs[2]), take MB-41 degreaser (item 2).
  // 2. Spray dirty license plate (objs[7] / Popup 1) -> reveals "5728".
  // 3. Enter 5728 on ambulance rear lock (Popup 2) -> opens trunk (objs[4]), take puller (item 1).
  // 4. Use puller on front cab door (objs[3]), open ignition popup (Popup 0) -> start engine -> taillights (objs[5]).
  // 5. Enter color code Yellow, Green, Red, Blue ([3,1,2,0]) on door keypad (Popup 4) -> unlock & escape!
  // =========================================================================
  DR.registerStage('3-1', {
    init: function (ctx) {
      ctx.vars.boxOpen = false;
      ctx.vars.plateClean = false;
      ctx.vars.trunkOpen = false;
      ctx.vars.cabOpen = false;
      ctx.vars.carStarted = false;
      ctx.vars.doorOpen = false;
      ctx.vars.lockDigits = [0, 0, 0, 0];
      ctx.vars.colorCode = [4, 4, 4, 4]; // 4=white, 0=blue, 1=green, 2=red, 3=yellow
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_s31_11');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, true);
          ctx.play('snd_s33_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2 || mapId === 21) {
        if (!ctx.vars.boxOpen) {
          ctx.vars.boxOpen = true;
          ctx.setVis(1, false);
          ctx.setVis(2, true);
          ctx.play('snd_s36_01');
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }
      if (mapId === 3 || mapId === 8) {
        if (!ctx.vars.cabOpen) {
          if (ctx.isEquipped(1)) {
            ctx.vars.cabOpen = true;
            ctx.useItem(1);
            ctx.setVis(3, true);
            ctx.play('snd_s36_05');
            return true;
          }
          ctx.play('snd_s36_01');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 5) {
        if (!ctx.vars.plateClean && ctx.isEquipped(2)) {
          ctx.vars.plateClean = true;
          ctx.useItem(2);
          ctx.setVis(7, true);
          ctx.play('snd_s36_02');
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 4 || mapId === 6 || mapId === 22) {
        if (!ctx.vars.trunkOpen) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 7) {
        ctx.play('snd_e12');
        ctx.openPopup(4);
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: Ambulance Ignition Key (Ch3Stage1PopupLayer exact pos: 303, 167; snd_s36_03)
      0: {
        bg: 'Game/Chapter3/S1/R1/c3_s1_carkey_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('key_off', 'Game/Chapter3/S1/R1/c3_s1_carkey_2.png', 303, 167, { vis: !ctx.vars.carStarted });
          ctx.addPopupSprite('key_on', 'Game/Chapter3/S1/R1/c3_s1_carkey_3.png', 303, 167, { vis: ctx.vars.carStarted });
        },
        onTap: function (ctx, pop, px, py) {
          if (!ctx.vars.carStarted && hitRect(px, py, 285, 150, 160, 155)) {
            ctx.vars.carStarted = true;
            ctx.setVis(5, true);
            pop.sprites.forEach(function (s) {
              if (s.key === 'key_off') s.vis = false;
              if (s.key === 'key_on') s.vis = true;
            });
            ctx.play('snd_s36_03');
            ctx.after(0.8, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 1: Dirty License Plate (numberplate2_1 = dirty oil, numberplate2_2 = cleaned 5728; snd_s36_02)
      1: {
        bg: 'Game/Chapter3/S1/R1/c3_s1_numberplate2_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('clean', 'Game/Chapter3/S1/R1/c3_s1_numberplate2_2.png', 0, 0, {
            vis: ctx.vars.plateClean, opacity: ctx.vars.plateClean ? 1 : 0, w: 600, h: 400
          });
        },
        onTap: function (ctx, pop, px, py) {
          if (!ctx.vars.plateClean && ctx.isEquipped(2)) {
            ctx.vars.plateClean = true;
            ctx.useItem(2);
            ctx.setVis(7, true);
            ctx.play('snd_s36_02');
            pop.sprites.forEach(function (s) {
              if (s.key === 'clean') {
                s.vis = true;
                s.opacity = 0;
                ctx.tween(s, { opacity: 1 }, 0.5);
              }
            });
          } else if (ctx.vars.plateClean) {
            ctx.closePopup();
          }
        }
      },
      // Popup 2: 4-Digit Ambulance Rear Lock (S1_KeyLayer vertical rolling strip; Answer: 5728)
      2: {
        bg: 'Game/Chapter3/S1/R1/c3_s1_lock_bg.png',
        init: function (ctx, pop) {
          initTumbler(pop, ctx.vars.lockDigits);
          ctx.addPopupSprite('led_err', 'Game/Chapter3/S1/R1/c3_s1_lock_1.png', 228, 328, { vis: !ctx.vars.trunkOpen, z: 4 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter3/S1/R1/c3_s1_lock_2.png', 228, 328, { vis: ctx.vars.trunkOpen, z: 4 });
        },
        onUpdate: function (ctx, pop, dt) {
          updateTumbler(pop, dt);
        },
        onRender: function (ctx, pop, c) {
          renderTumbler(pop, c);
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.trunkOpen) return;
          var col = hitTumblerCol(px, py);
          if (col >= 0) {
            ctx.vars.lockDigits[col] = (ctx.vars.lockDigits[col] + 1) % 10;
            pop._tTarget[col] = pop._tTarget[col] + 92;
            pop._tAnim[col] = true;
            ctx.play('snd_s31_02');
            if (ctx.vars.lockDigits.join('') === '5728') {
              ctx.vars.trunkOpen = true;
              ctx.setVis(6, false);
              ctx.setVis(4, true);
              pop.sprites.forEach(function (s) {
                if (s.key === 'led_err') s.vis = false;
                if (s.key === 'led_ok') s.vis = true;
              });
              ctx.play('snd_s31_01');
              ctx.after(0.7, function () {
                ctx.play('snd_e03');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 4: Exit Door Color Keypad (Answer: Yellow=3, Green=1, Red=2, Blue=0)
      4: {
        bg: 'Game/Chapter3/S1/R1/c3_s1_password.png',
        init: function (ctx, pop) {
          var xs = [41, 176, 311, 446];
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('c_' + i, 'Game/Chapter3/S1/R1/c3_s1_password_' + ctx.vars.colorCode[i] + '.png', xs[i], 75, { z: 2 });
          }
          // LCD OPEN letters (shown upon solving)
          var openImgs = ['c3_s7_lcd_0.png', 'c3_s7_lcd_P.png', 'c3_s7_lcd_E.png', 'c3_s7_lcd_N.png'];
          var lx = [274, 305, 336, 367];
          for (var k = 0; k < 4; k++) {
            ctx.addPopupSprite('open_' + k, 'Game/Chapter3/S7/R1/' + openImgs[k], lx[k], 302, { vis: ctx.unlocked, z: 3 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          var xs = [41, 176, 311, 446];
          for (var i = 0; i < 4; i++) {
            if (hitRect(px, py, xs[i], 75, 111, 90)) {
              ctx.vars.colorCode[i] = (ctx.vars.colorCode[i] + 1) % 5;
              var sp = pop.sprites[i];
              sp.imgPath = 'Game/Chapter3/S1/R1/c3_s1_password_' + ctx.vars.colorCode[i] + '.png';
              sp.img = DR.getImg(sp.imgPath);
              ctx.play('snd_s31_06');
              if (ctx.vars.colorCode[0] === 3 && ctx.vars.colorCode[1] === 1 &&
                  ctx.vars.colorCode[2] === 2 && ctx.vars.colorCode[3] === 0) {
                ctx.unlocked = true;
                ctx.play('snd_e13');
                pop.sprites.forEach(function (s) {
                  if (s.key && s.key.indexOf('open_') === 0) s.vis = true;
                });
                ctx.after(0.8, function () { ctx.closePopup(); });
              }
              return;
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 3-2 (Ch3Stage2Layer): Doctor's Office — Spreadsheet & Safe
  // 1. Pick up CD case (item 1), dismantle -> CD (item 3) + case (item 4).
  // 2. Insert CD into computer (mapId 8) -> shows C4+A3+B1-E3 = 1221+1983+2485-2012 = 3677.
  // 3. Enter 3677 on wall safe (Popup 4) -> opens safe (objs[4]->objs[5]), pick up Key (item 2).
  // 4. Use Key on exit door (mapId 1) -> open door (objs[0]) & escape!
  // =========================================================================
  DR.registerStage('3-2', {
    init: function (ctx) {
      ctx.vars.cdInserted = false;
      ctx.vars.safeOpen = false;
      ctx.vars.doorOpen = false;
      ctx.vars.safeDigits = [0, 0, 0, 0];
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          if (ctx.isEquipped(2)) {
            ctx.unlocked = true;
            ctx.useItem(2);
            ctx.play('snd_e03');
            return true;
          }
          ctx.play('snd_s31_11');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, true);
          ctx.play('snd_s31_08');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 7 || mapId === 22) {
        if (!ctx.vars.safeOpen) {
          ctx.play('snd_e12');
          ctx.openPopup(4);
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }
      if (mapId === 8) {
        if (!ctx.vars.cdInserted && ctx.isEquipped(3)) {
          ctx.vars.cdInserted = true;
          ctx.useItem(3);
          ctx.setVis(2, false);
          ctx.setVis(3, true);
          ctx.play('snd_s37_01');
        }
        ctx.play('snd_e12');
        ctx.openPopup(5);
        return true;
      }
      if (mapId === 21 && ctx.items[1] && ctx.items[1].state === 0) {
        ctx.pickupItem(1);
        return true;
      }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter3/S2/R1/c3_s2_hint_1.png', onTap: function (ctx) { ctx.closePopup(); } },
      1: { bg: 'Game/Chapter3/S2/R1/c3_s2_hint_2.png', onTap: function (ctx) { ctx.closePopup(); } },
      2: { bg: 'Game/Chapter3/S2/R1/c3_s2_hint_4.png', onTap: function (ctx) { ctx.closePopup(); } },
      3: { bg: 'Game/Chapter3/S2/R1/c3_s7_hint_3.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 4: Wall Safe 4-digit Lock (CH3S2R1P4_ObjPos y=77, handle c3_s2_safe_2/3, LEDs 364/421,210; Answer: 3677)
      4: {
        bg: 'Game/Chapter3/S2/R1/c3_s2_safe_1.png',
        init: function (ctx, pop) {
          var xs = [132, 220, 307, 394];
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S5/R1/c3_s5_heart_' + ctx.vars.safeDigits[i] + '.png', xs[i], 77, { z: 2 });
          }
          ctx.addPopupSprite('handle_closed', 'Game/Chapter3/S2/R1/c3_s2_safe_2.png', 0, 0, { vis: !ctx.vars.safeOpen, z: 3 });
          ctx.addPopupSprite('handle_open', 'Game/Chapter3/S2/R1/c3_s2_safe_3.png', 0, 0, { vis: ctx.vars.safeOpen, z: 3 });
          ctx.addPopupSprite('led_err', 'Game/Chapter3/S6/R1/frame_led1.png', 364, 210, { vis: !ctx.vars.safeOpen, z: 4 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter3/S6/R1/frame_led2.png', 421, 210, { vis: ctx.vars.safeOpen, z: 4 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.safeOpen) return;
          var xs = [132, 220, 307, 394];
          for (var i = 0; i < 4; i++) {
            if (hitRect(px, py, xs[i] - 5, 65, 84, 150)) {
              ctx.vars.safeDigits[i] = (ctx.vars.safeDigits[i] + 1) % 10;
              var sp = pop.sprites[i];
              sp.imgPath = 'Game/Chapter3/S5/R1/c3_s5_heart_' + ctx.vars.safeDigits[i] + '.png';
              sp.img = DR.getImg(sp.imgPath);
              ctx.play('snd_s31_02');
              if (ctx.vars.safeDigits.join('') === '3677') {
                ctx.vars.safeOpen = true;
                ctx.setVis(4, false);
                ctx.setVis(5, true);
                pop.sprites.forEach(function (s) {
                  if (s.key === 'handle_closed' || s.key === 'led_err') s.vis = false;
                  if (s.key === 'handle_open' || s.key === 'led_ok') s.vis = true;
                });
                ctx.play('snd_e13');
                ctx.play('snd_s31_01');
                ctx.after(0.7, function () {
                  ctx.play('snd_e03');
                  ctx.closePopup();
                });
              }
              return;
            }
          }
        }
      },
      // Popup 5: Computer Monitor (before/after CD inserted)
      5: {
        bg: 'Game/Chapter3/S2/R1/c3_s2_monitor2_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('sheet', 'Game/Chapter3/S2/R1/c3_s2_monitor2_2.png', 0, 0, {
            vis: ctx.vars.cdInserted, w: 600, h: 400
          });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.cdInserted && ctx.isEquipped(3)) {
            ctx.vars.cdInserted = true;
            ctx.useItem(3);
            ctx.setVis(2, false);
            ctx.setVis(3, true);
            ctx.play('snd_s37_01');
            pop.sprites[0].vis = true;
          } else {
            ctx.closePopup();
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 3-3 (Ch3Stage3Layer): Conference Room — Surgery Crossword & Spine Shadow
  // 1. Pick up patient chart (item 1) & open drawer (objs[4]) for namecard (item 3, "1485").
  // 2. Enter 1485 on desk USB safe (Popup 2) -> opens objs[8]->objs[9], take USB (item 2).
  // 3. Insert USB into projector (mapId 5 / Popup 1) -> turns on projector (objs[2]).
  // 4. Solve 8x5 wall modelbox crossword (Popup 4: BRAIN, STOMACH, LIVER, LUNG) -> opens objs[5]->objs[6], take bone model (item 4).
  // 5. Place bone model on podium (mapId 9) -> projector casts spine shadow "31371" (objs[3]).
  // 6. Enter 31371 on exit door keypad (Popup 3) -> unlocks & escape!
  // =========================================================================
  var S3_GRID_ANS = [
    0, 0, 0, 0, 1, 0, 0, 0,
    0, 0, 0, 0, 1, 0, 0, 0,
    1, 1, 1, 1, 1, 1, 1, 0,
    0, 0, 0, 1, 1, 1, 1, 1,
    0, 0, 1, 1, 1, 1, 0, 0
  ];
  var S3_GRID_LETTERS = [
    2, 4, 1, 9, 2, 4, 1, 12,
    7, 1, 4, 1, 12, 1, 12, 4,
    13, 14, 11, 9, 1, 3, 6, 3,
    11, 4, 9, 8, 7, 16, 4, 12,
    10, 12, 8, 15, 10, 5, 4, 9
  ];
  var S3_GRID_POS = [
    105, 226, 161, 226, 217, 226, 273, 226, 329, 226, 385, 226, 441, 226, 497, 226,
    105, 170, 161, 170, 217, 170, 273, 170, 329, 170, 385, 170, 441, 170, 497, 170,
    105, 114, 161, 114, 217, 114, 273, 114, 329, 114, 385, 114, 441, 114, 497, 114,
    105, 58, 161, 58, 217, 58, 273, 58, 329, 58, 385, 58, 441, 58, 497, 58,
    105, 2, 161, 2, 217, 2, 273, 2, 329, 2, 385, 2, 441, 2, 497, 2
  ];

  DR.registerStage('3-3', {
    init: function (ctx) {
      ctx.vars.drawerOpen = false;
      ctx.vars.usbBoxOpen = false;
      ctx.vars.usbInserted = false;
      ctx.vars.modelBoxOpen = false;
      ctx.vars.modelPlaced = false;
      ctx.vars.doorOpen = false;
      ctx.vars.usbDigits = [0, 0, 0, 0];
      ctx.vars.doorInput = [];
      ctx.vars.gridSel = new Array(40).fill(0);
      // Native Ch3Stage3Layer::createItemEv (0x307156): chart item[1] sits at z=0 behind projector/usbbox objs (z=1)
      if (ctx.items[1] && ctx.items[1].sprite) ctx.items[1].sprite.z = 5;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_s31_11');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, true);
          ctx.setVis(1, false);
          ctx.play('snd_s31_08');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2 || mapId === 3 || mapId === 21) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(4, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) {
          ctx.pickupItem(3);
          return true;
        }
        return true;
      }
      if (mapId === 4) {
        if (ctx.vars.usbInserted) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
        }
        return true;
      }
      if (mapId === 5) {
        if (!ctx.vars.usbInserted && ctx.isEquipped(2)) {
          ctx.vars.usbInserted = true;
          ctx.useItem(2);
          ctx.setVis(10, true);
          ctx.setVis(2, true);
          ctx.setVis(3, ctx.vars.modelPlaced);
          ctx.play('snd_s31_10');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 6 || mapId === 20) {
        if (!ctx.vars.usbBoxOpen) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }
      if (mapId === 7) {
        ctx.play('snd_e12');
        ctx.openPopup(3);
        return true;
      }
      if (mapId === 8 || mapId === 23) {
        if (!ctx.vars.modelBoxOpen) {
          ctx.play('snd_e12');
          ctx.openPopup(4);
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) {
          ctx.pickupItem(4);
          return true;
        }
        return true;
      }
      if (mapId === 9) {
        if (!ctx.vars.modelPlaced && ctx.isEquipped(4)) {
          ctx.vars.modelPlaced = true;
          ctx.useItem(4);
          ctx.play('snd_s31_10');
          if (ctx.vars.usbInserted) {
            // Native Ch3Stage3Layer::onTouchEnded (0x3067c0): ObjDrawChange(-1, 3) overlays spine shadow ON TOP of bg_projecter1
            ctx.setVis(2, true);
            ctx.setVis(3, true);
          }
          return true;
        }
        return true;
      }
      if (mapId === 22 && ctx.items[1] && ctx.items[1].state === 0) {
        ctx.pickupItem(1);
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: Projector Screen Clue
      0: { bg: 'Game/Chapter3/S3/R1/popup_projecter.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 1: Projector USB Slot
      1: {
        bg: 'Game/Chapter3/S3/R1/popup_usb1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('usb_in', 'Game/Chapter3/S3/R1/popup_usb2.png', 0, 0, {
            vis: ctx.vars.usbInserted, w: 600, h: 400
          });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.usbInserted && ctx.isEquipped(2)) {
            ctx.vars.usbInserted = true;
            ctx.useItem(2);
            ctx.setVis(10, true);
            ctx.setVis(2, true);
            ctx.setVis(3, ctx.vars.modelPlaced);
            pop.sprites[0].vis = true;
            ctx.play('snd_s31_03');
            ctx.after(0.6, function () {
              ctx.play('snd_s31_04');
              ctx.closePopup();
            });
          } else {
            ctx.closePopup();
          }
        }
      },
      // Popup 2: USB Safe Box (KeyLayer vertical rolling strip + sliding latch popup_usbbox_a; Answer: 1485)
      2: {
        bg: 'Game/Chapter3/S3/R1/popup_usbbox.png',
        init: function (ctx, pop) {
          initTumbler(pop, ctx.vars.usbDigits);
          ctx.addPopupSprite('latch', 'Game/Chapter3/S3/R1/popup_usbbox_a.png', ctx.vars.usbBoxOpen ? 290 : 185, 321, { z: 4 });
        },
        onUpdate: function (ctx, pop, dt) {
          updateTumbler(pop, dt);
        },
        onRender: function (ctx, pop, c) {
          renderTumbler(pop, c);
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.usbBoxOpen) return;
          var col = hitTumblerCol(px, py);
          if (col >= 0) {
            ctx.vars.usbDigits[col] = (ctx.vars.usbDigits[col] + 1) % 10;
            pop._tTarget[col] = pop._tTarget[col] + 92;
            pop._tAnim[col] = true;
            ctx.play('snd_s31_02');
            if (ctx.vars.usbDigits.join('') === '1485') {
              ctx.vars.usbBoxOpen = true;
              ctx.setVis(8, false);
              ctx.setVis(9, true);
              var latch = pop.get('latch');
              if (latch) ctx.tween(latch, { x: 290 }, 0.35);
              ctx.play('snd_s31_01');
              ctx.after(0.7, function () {
                ctx.play('snd_e03');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 3: Door 5-Digit Keypad (CH3S3R1P3_ObjPos + password_key2 + LEDs 451,198 / 451,23; Answer: 31371)
      3: {
        bg: 'Game/Chapter3/S3/R1/popup_door_pw1.png',
        init: function (ctx, pop) {
          var kp = [
            [74, 207], [196, 207], [318, 207],
            [74, 107], [196, 107], [318, 107],
            [74, 7],   [196, 7],   [318, 7]
          ];
          for (var i = 0; i < 9; i++) {
            ctx.addPopupSprite('k_' + (i + 1), 'Game/Chapter3/S3/R1/password_' + (i + 1) + '.png', kp[i][0], kp[i][1], { z: 2 });
          }
          // Native Ch3Stage3PopupLayer::createObj (0x3091ec/0x309298): password_key2 at z=5 BEHIND password_%d digits at z=6
          ctx.addPopupSprite('key_flash', 'Game/Chapter3/S3/R1/password_key2.png', 74, 207, { vis: false, z: 1 });
          ctx.addPopupSprite('led_err', 'Game/Chapter3/S3/R1/popup_door_pw2.png', 451, 198, { vis: !ctx.unlocked, z: 2 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter3/S3/R1/popup_door_pw3.png', 451, 23, { vis: ctx.unlocked, z: 2 });
          var dxs = [105, 165, 230, 290, 355];
          for (var d = 0; d < 5; d++) {
            ctx.addPopupSprite('disp_' + d, 'Game/Chapter3/S3/R1/passtable_1.png', dxs[d], 330, { vis: false, z: 3 });
          }
          ctx.vars.doorInput = [];
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var kp = [
            [74, 207], [196, 207], [318, 207],
            [74, 107], [196, 107], [318, 107],
            [74, 7],   [196, 7],   [318, 7]
          ];
          for (var i = 0; i < 9; i++) {
            if (hitRect(px, py, kp[i][0], kp[i][1], 112, 93)) {
              var digit = i + 1;
              ctx.play('snd_s31_06');
              var kf = pop.get('key_flash');
              if (kf) {
                kf.x = kp[i][0]; kf.y = kp[i][1]; kf.vis = true;
                ctx.after(0.12, function () { if (kf) kf.vis = false; });
              }
              var idx = ctx.vars.doorInput.length;
              if (idx < 5) {
                ctx.vars.doorInput.push(digit);
                var ds = pop.get('disp_' + idx);
                if (ds) {
                  ds.imgPath = 'Game/Chapter3/S3/R1/passtable_' + digit + '.png';
                  ds.img = DR.getImg(ds.imgPath);
                  ds.vis = true;
                }
              }
              if (ctx.vars.doorInput.length === 5) {
                if (ctx.vars.doorInput.join('') === '31371') {
                  ctx.unlocked = true;
                  ctx.setVis(11, false);
                  ctx.setVis(12, true);
                  var le = pop.get('led_err'), lo = pop.get('led_ok');
                  if (le) le.vis = false;
                  if (lo) lo.vis = true;
                  ctx.play('snd_e13');
                  ctx.after(0.8, function () { ctx.closePopup(); });
                } else {
                  pop._locked = true;
                  ctx.play('snd_e14');
                  ctx.after(0.6, function () {
                    if (ctx.getPopup() !== pop) return;
                    ctx.vars.doorInput = [];
                    for (var d = 0; d < 5; d++) {
                      var dSp = pop.get('disp_' + d);
                      if (dSp) dSp.vis = false;
                    }
                    pop._locked = false;
                  });
                }
              }
              return;
            }
          }
        }
      },
      // Popup 4: Wall Model Box 8x5 Crossword Grid (BRAIN, STOMACH, LIVER, LUNG)
      // Native Ch3Stage3PopupLayer::createObj (0x309422..0x3094c2):
      //   popup_modelbox4.png (opaque lit button backing) is z=5, vis=0 (UNDERNEATH)
      //   Safe_password_%d.png (transparent black letter) is z=6, vis=0 (ON TOP)
      // Tapping a button illuminates both its lit backing and its letter on top.
      4: {
        bg: 'Game/Chapter3/S3/R1/popup_modelbox1.png',
        init: function (ctx, pop) {
          for (var i = 0; i < 40; i++) {
            var x = S3_GRID_POS[i * 2];
            var y = S3_GRID_POS[i * 2 + 1];
            var lit = !!ctx.vars.gridSel[i];
            ctx.addPopupSprite('sel_' + i, 'Game/Chapter3/S3/R1/popup_modelbox4.png', x, y, { vis: lit, z: 2 });
            ctx.addPopupSprite('cell_' + i, 'Game/Chapter3/S3/R1/Safe_password_' + S3_GRID_LETTERS[i] + '.png', x, y, { vis: lit, z: 3 });
          }
          ctx.addPopupSprite('led_err', 'Game/Chapter3/S3/R1/popup_modelbox2.png', 133, 335, { vis: !ctx.vars.modelBoxOpen, z: 4 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter3/S3/R1/popup_modelbox3.png', 330, 335, { vis: ctx.vars.modelBoxOpen, z: 4 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.modelBoxOpen || pop._locked) return;
          for (var i = 0; i < 40; i++) {
            var x = S3_GRID_POS[i * 2];
            var y = S3_GRID_POS[i * 2 + 1];
            if (hitRect(px, py, x, y, 54, 54)) {
              ctx.vars.gridSel[i] = ctx.vars.gridSel[i] ? 0 : 1;
              var lit = !!ctx.vars.gridSel[i];
              var selSp = pop.get('sel_' + i);
              var cellSp = pop.get('cell_' + i);
              if (selSp) selSp.vis = lit;
              if (cellSp) cellSp.vis = lit;
              ctx.play('snd_s31_06');
              var match = true, count = 0;
              for (var k = 0; k < 40; k++) {
                if (ctx.vars.gridSel[k]) count++;
                if (ctx.vars.gridSel[k] !== S3_GRID_ANS[k]) match = false;
              }
              if (match) {
                ctx.vars.modelBoxOpen = true;
                // Show green LED on closed safe briefly, then hide BOTH closed safe & green LED when door swings open
                ctx.setVis(13, false);
                ctx.setVis(14, true);
                var le = pop.get('led_err'), lo = pop.get('led_ok');
                if (le) le.vis = false;
                if (lo) lo.vis = true;
                ctx.play('snd_e13');
                ctx.after(0.8, function () {
                  ctx.setVis(5, false);
                  ctx.setVis(14, false);
                  ctx.setVis(6, true);
                  ctx.play('snd_e03');
                  ctx.closePopup();
                });
              } else if (count >= 18) {
                // Native 0x309e84: 18 wrong tiles -> error sound, blink red LED, reset grid
                pop._locked = true;
                // Only this panel keeps the rejected selection during the blink.
                ctx.vars.gridSel.fill(0);
                ctx.play('snd_e14');
                var errLed = pop.get('led_err');
                if (errLed) {
                  errLed.opacity = 1;
                  ctx.tween(errLed, { opacity: 0 }, 0.2, function () {
                    if (errLed) ctx.tween(errLed, { opacity: 1 }, 0.2);
                  });
                }
                ctx.after(0.45, function () {
                  if (ctx.getPopup() !== pop) return;
                  for (var j = 0; j < 40; j++) {
                    var sSp = pop.get('sel_' + j), cSp = pop.get('cell_' + j);
                    if (sSp) sSp.vis = false;
                    if (cSp) cSp.vis = false;
                  }
                  if (errLed) errLed.opacity = 1;
                  pop._locked = false;
                });
              }
              return;
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 3-4 (Ch3Stage4Layer): Lounge — Billiard Cue, Vending Machine & Switchboard
  // 1. Take trash (item 10) -> dismantle -> Blue Chalk E (item 5) + Paper (item 12).
  // 2. Take cue halves (items 6 & 7) -> combine -> Billiard Cue (item 11).
  // 3. Use cue on ceiling vent (mapId 29) -> coin falls (item 9); pick up coin (mapId 27).
  // 4. Use coin on vending machine (mapId 11) -> drink can (item 8) drops (mapId 26).
  // 5. Open switchboard (mapId 9 -> Popup 0) and connect:
  //    Left->Mid: 1->White(4), 2->Yellow(2), 3->Blue(0), 4->Purple(3), 5->Red(1)
  //    Mid->Right: Blue(0)->E(4), Red(1)->B(1), Yellow(2)->A(0), Purple(3)->C(2), White(4)->D(3)
  // 6. TV turns on (objs[8] -> Popup 2). Enter 43158 on door keypad (Popup 1) -> escape!
  // =========================================================================
  var S4_LEFT_ANS = [4, 2, 0, 3, 1]; // left row 0..4 -> mid row
  var S4_MID_ANS  = [4, 1, 0, 2, 3]; // mid row 0..4 -> right row
  var S4_ROW_Y = [339, 261, 186, 110, 34];

  DR.registerStage('3-4', {
    init: function (ctx) {
      ctx.vars.mwaveOpen = false;
      ctx.vars.coinDropped = false;
      ctx.vars.drinkDropped = false;
      ctx.vars.sboardOpen = false;
      ctx.vars.sboardSolved = false;
      ctx.vars.doorOpen = false;
      ctx.vars.leftConn = [-1, -1, -1, -1, -1];
      ctx.vars.midConn = [-1, -1, -1, -1, -1];
      ctx.vars.pwInput = [];
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_s35_03');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(1, false);
          ctx.setVis(2, true);
          ctx.play('snd_e01');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 3) {
        if (!ctx.vars.sboardSolved) {
          ctx.play('snd_s35_03');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 6 || mapId === 7 || mapId === 22) {
        if (!ctx.vars.mwaveOpen) {
          ctx.vars.mwaveOpen = true;
          ctx.setVis(6, false);
          ctx.setVis(7, true);
          ctx.play('snd_s32_01');
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) {
          ctx.pickupItem(3);
          return true;
        }
        return true;
      }
      if (mapId === 8) {
        if (ctx.vars.sboardSolved) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
        }
        return true;
      }
      if (mapId === 9) {
        if (!ctx.vars.sboardOpen) {
          ctx.vars.sboardOpen = true;
          ctx.setVis(9, false);
          ctx.setVis(10, true);
          ctx.play('snd_s32_06');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 11) {
        if (!ctx.vars.drinkDropped && ctx.isEquipped(9)) {
          ctx.vars.drinkDropped = true;
          ctx.useItem(9);
          ctx.play('snd_s32_03');
          if (ctx.items[8]) {
            ctx.items[8].state = 0;
            if (ctx.items[8].sprite) ctx.items[8].sprite.vis = true;
          }
          return true;
        }
        if (!ctx.vars.drinkDropped) ctx.play('snd_s32_07');
        return true;
      }
      if (mapId === 29) {
        if (!ctx.vars.coinDropped && ctx.isEquipped(11)) {
          ctx.vars.coinDropped = true;
          ctx.useItem(11);
          ctx.setVis(12, false);
          ctx.play('snd_s32_02');
          if (ctx.items[9]) {
            ctx.items[9].state = 0;
            if (ctx.items[9].sprite) ctx.items[9].sprite.vis = true;
          }
          return true;
        }
        return true;
      }
      // Direct room item pickups (native Ch3Stage4Layer SWITCH_TABLE: mapId 26 = drink item 8, mapId 27 = coin item 9)
      var mapToItem = { 20: 1, 21: 2, 23: 4, 24: 6, 25: 7, 26: 8, 27: 9, 28: 10 };
      if (mapToItem[mapId]) {
        var iid = mapToItem[mapId];
        if (ctx.items[iid] && ctx.items[iid].state === 0) {
          ctx.pickupItem(iid);
          return true;
        }
      }
      return false;
    },
    popups: {
      // Popup 0: Switchboard Wire Connection Puzzle (Popup_obj_CH3S4P0 + Popup_Line_CH3S4P0 + Popup_Button_CH3S4P0)
      0: {
        bg: 'Game/Chapter3/S4/R1/c3_s4_sboard1.png',
        init: function (ctx, pop) {
          pop._sel = null; // { col: 0|1|2, row: 0..4 }
          var wirePos = [
            [167, 209], [167, 132], [167, 56], [167, 3], [167, 0],
            [387, 208], [387, 132], [387, 55], [392, 3], [394, 0]
          ];
          var btnY = [337, 261, 184, 107, 31];
          for (var w = 0; w < 10; w++) {
            var wImg = (w === 3 || w === 8) ? 'c3_s4_sboard_wire2.png'
              : (w === 4 || w === 9) ? 'c3_s4_sboard_wire3.png'
              : 'c3_s4_sboard_wire1.png';
            ctx.addPopupSprite('wire_' + w, 'Game/Chapter3/S4/R1/' + wImg, wirePos[w][0], wirePos[w][1], {
              z: 1.5, flipX: w >= 5
            });
          }
          // Connected wire slots (authentic c3_s4_sboard_wire4..8.png at Popup_Line_CH3S4P0)
          for (var r = 0; r < 5; r++) {
            ctx.addPopupSprite('connL_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_wire4.png', 167, 54, { vis: false, z: 3.5 });
            ctx.addPopupSprite('connR_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_wire4.png', 345, 54, { vis: false, z: 3.5 });
          }
          for (var r = 0; r < 5; r++) {
            ctx.addPopupSprite('btnL_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_button_1.png', 93, btnY[r], { z: 2 });
            ctx.addPopupSprite('btnL2_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_button_2.png', 93, btnY[r], { vis: false, z: 2 });
            ctx.addPopupSprite('numL_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_button_num' + (r + 1) + '.png', 93, btnY[r], { z: 3 });
            ctx.addPopupSprite('btnR_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_button_1.png', 448, btnY[r], { z: 2 });
            ctx.addPopupSprite('btnR2_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_button_2.png', 448, btnY[r], { vis: false, z: 2 });
            ctx.addPopupSprite('numR_' + r, 'Game/Chapter3/S4/R1/c3_s4_sboard_button_num' + (r + 6) + '.png', 448, btnY[r], { z: 3 });
          }
          ctx.addPopupSprite('sb_err', 'Game/Chapter3/S4/R1/c3_s4_sboard2.png', 0, 0, { vis: !ctx.vars.sboardSolved, z: 4 });
          ctx.addPopupSprite('sb_ok', 'Game/Chapter3/S4/R1/c3_s4_sboard3.png', 0, 0, { vis: ctx.vars.sboardSolved, z: 4 });

          pop._syncWires = function () {
            var lineY = [54, -23, -100, -177, -254];
            var rightUsed = [false, false, false, false, false];
            for (var r = 0; r < 5; r++) {
              var lm = ctx.vars.leftConn[r];
              var wl = pop.get('wire_' + r);
              if (wl) wl.vis = (lm < 0);
              var cl = pop.get('connL_' + r);
              if (cl) {
                if (lm >= 0) {
                  var dL = Math.abs(lm - r);
                  cl.imgPath = 'Game/Chapter3/S4/R1/c3_s4_sboard_wire' + (4 + dL) + '.png';
                  cl.img = DR.getImg(cl.imgPath);
                  cl.x = 167;
                  cl.y = lineY[Math.min(r, lm)];
                  cl.flipX = (lm < r);
                  cl.vis = true;
                } else {
                  cl.vis = false;
                }
              }
              var mr = ctx.vars.midConn[r];
              if (mr >= 0) rightUsed[mr] = true;
              var cr = pop.get('connR_' + r);
              if (cr) {
                if (mr >= 0) {
                  var dR = Math.abs(mr - r);
                  cr.imgPath = 'Game/Chapter3/S4/R1/c3_s4_sboard_wire' + (4 + dR) + '.png';
                  cr.img = DR.getImg(cr.imgPath);
                  cr.x = 345;
                  cr.y = lineY[Math.min(r, mr)];
                  cr.flipX = (mr < r);
                  cr.vis = true;
                } else {
                  cr.vis = false;
                }
              }
            }
            for (var r2 = 0; r2 < 5; r2++) {
              var wr = pop.get('wire_' + (5 + r2));
              if (wr) wr.vis = !rightUsed[r2];
            }
          };
          pop._syncWires();
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.sboardSolved) return;
          var colX = [97, 273, 451];
          var hitCol = -1, hitRow = -1;
          for (var c = 0; c < 3; c++) {
            for (var r = 0; r < 5; r++) {
              if (hitRect(px, py, colX[c] - 8, S4_ROW_Y[r] - 8, 74, 62)) {
                hitCol = c;
                hitRow = r;
                break;
              }
            }
          }
          if (hitCol < 0) return;

          function syncSelButtons() {
            for (var r2 = 0; r2 < 5; r2++) {
              var selL = !!(pop._sel && pop._sel.col === 0 && pop._sel.row === r2);
              var selR = !!(pop._sel && pop._sel.col === 2 && pop._sel.row === r2);
              var bL1 = pop.get('btnL_' + r2), bL2 = pop.get('btnL2_' + r2);
              var bR1 = pop.get('btnR_' + r2), bR2 = pop.get('btnR2_' + r2);
              if (bL1) bL1.vis = !selL;
              if (bL2) bL2.vis = selL;
              if (bR1) bR1.vis = !selR;
              if (bR2) bR2.vis = selR;
            }
          }

          if (!pop._sel) {
            pop._sel = { col: hitCol, row: hitRow };
            syncSelButtons();
            ctx.play('snd_s32_04');
            return;
          }
          var s = pop._sel;
          pop._sel = null;
          if (s.col === hitCol) {
            // Re-select within same column
            if (s.row !== hitRow) {
              pop._sel = { col: hitCol, row: hitRow };
              ctx.play('snd_s32_04');
            }
            syncSelButtons();
            return;
          }
          syncSelButtons();
          // Connect adjacent columns (0<->1 or 1<->2)
          if (Math.abs(s.col - hitCol) === 1) {
            var cMin = Math.min(s.col, hitCol);
            var rA = s.col < hitCol ? s.row : hitRow;
            var rB = s.col < hitCol ? hitRow : s.row;
            if (cMin === 0) {
              // Ensure unique target in mid
              for (var k = 0; k < 5; k++) if (ctx.vars.leftConn[k] === rB) ctx.vars.leftConn[k] = -1;
              ctx.vars.leftConn[rA] = rB;
            } else {
              for (var k = 0; k < 5; k++) if (ctx.vars.midConn[k] === rB) ctx.vars.midConn[k] = -1;
              ctx.vars.midConn[rA] = rB;
            }
            if (pop._syncWires) pop._syncWires();
            ctx.play('snd_s26_01');

            // Check completion
            var ok = true;
            for (var i = 0; i < 5; i++) {
              if (ctx.vars.leftConn[i] !== S4_LEFT_ANS[i] || ctx.vars.midConn[i] !== S4_MID_ANS[i]) {
                ok = false;
                break;
              }
            }
            if (ok) {
              ctx.vars.sboardSolved = true;
              ctx.setVis(10, false);
              ctx.setVis(11, true);
              ctx.setVis(8, true); // TV turns on
              // Native Ch3Stage4Layer: keep wall keypad housing objs[3] visible under red/green LED bars objs[4]/objs[5]
              ctx.setVis(4, true); // Door keypad powered (red LED bar on top of housing)
              var sErr = pop.get('sb_err'), sOk = pop.get('sb_ok');
              if (sErr) sErr.vis = false;
              if (sOk) sOk.vis = true;
              ctx.play('snd_e13');
              ctx.after(0.8, function () {
                ctx.play('snd_s32_05');
                ctx.closePopup();
              });
            }
          }
        },
        onRender: function (ctx, pop, c) {
          if (pop._sel && pop._sel.col === 1) {
            var sx = 273;
            var syTop = 400 - S4_ROW_Y[pop._sel.row] - 47;
            c.save();
            c.strokeStyle = '#ffdd44';
            c.lineWidth = 4;
            c.strokeRect(sx - 2, syTop - 2, 62, 51);
            c.restore();
          }
        }
      },
      // Popup 1: Door Keypad (Popup_Button_CH3S4P1 + password_key1/2; Answer: 43158)
      1: {
        bg: 'Game/Chapter3/S4/R1/c3_s4_password1.png',
        init: function (ctx, pop) {
          var kp = [
            [115, 229], [235, 229], [355, 229],
            [115, 121], [235, 121], [355, 121],
            [115, 15],  [235, 15],  [355, 15]
          ];
          for (var i = 0; i < 9; i++) {
            ctx.addPopupSprite('kb_' + (i + 1), 'Game/Chapter3/S4/R1/c3_s4_password_key1.png', kp[i][0], kp[i][1], { z: 2 });
            ctx.addPopupSprite('k_' + (i + 1), 'Game/Chapter3/S4/R1/c3_s4_password_' + (i + 1) + '.png', kp[i][0], kp[i][1], { z: 3 });
          }
          ctx.addPopupSprite('key_flash', 'Game/Chapter3/S4/R1/c3_s4_password_key2.png', 115, 229, { vis: false, z: 2 });
          ctx.addPopupSprite('led_err', 'Game/Chapter3/S4/R1/c3_s4_password2.png', -10, -8, { vis: !ctx.unlocked, z: 4 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter3/S4/R1/c3_s4_password3.png', -10, -8, { vis: ctx.unlocked, z: 4 });
          ctx.vars.pwInput = [];
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var kp = [
            [115, 229], [235, 229], [355, 229],
            [115, 121], [235, 121], [355, 121],
            [115, 15],  [235, 15],  [355, 15]
          ];
          for (var i = 0; i < 9; i++) {
            if (hitRect(px, py, kp[i][0], kp[i][1], 112, 93)) {
              ctx.play('snd_s31_06');
              var kf = pop.get('key_flash');
              if (kf) {
                kf.x = kp[i][0]; kf.y = kp[i][1]; kf.vis = true;
                ctx.after(0.12, function () { if (kf) kf.vis = false; });
              }
              ctx.vars.pwInput.push(i + 1);
              if (ctx.vars.pwInput.length === 5) {
                if (ctx.vars.pwInput.join('') === '43158') {
                  ctx.unlocked = true;
                  ctx.setVis(4, false);
                  ctx.setVis(5, true);
                  var le = pop.get('led_err'), lo = pop.get('led_ok');
                  if (le) le.vis = false;
                  if (lo) lo.vis = true;
                  ctx.play('snd_e13');
                  ctx.after(0.8, function () { ctx.closePopup(); });
                } else {
                  pop._locked = true;
                  ctx.play('snd_e14');
                  ctx.after(0.5, function () {
                    if (ctx.getPopup() !== pop) return;
                    ctx.vars.pwInput = [];
                    pop._locked = false;
                  });
                }
              }
              return;
            }
          }
        }
      },
      // Popup 2: TV Color Sequence Clue
      2: { bg: 'Game/Chapter3/S4/R1/c3_s4_tv.png', onTap: function (ctx) { ctx.closePopup(); } }
    }
  });

  // =========================================================================
  // Stage 3-5 (Ch3Stage5Layer): Operating Room — Bear HeartBox & X-Ray "PUSH"
  // 1. Pick up X-ray film (item 5) and Scalpel (item 1).
  // 2. Lift fabric (objs[14]->objs[15]), cut bear with scalpel -> Heart Box (9075 from heartbeat monitor: red avg 90, yellow avg 75).
  // 3. Solve Heart Box (9075) -> obtain Card-Key (item 4).
  // 4. Swipe Card-Key on door keypad (mapId 6) -> activates keypad (objs[5]->objs[6], objs[2]->objs[3]).
  // 5. Place X-ray film on viewer (mapId 4/5) -> shows "PUSH".
  // 6. Select P(13), U(2), S(15), H(3) on Popup 2 4x4 grid -> unlocks door & escape!
  // =========================================================================
  DR.registerStage('3-5', {
    init: function (ctx) {
      ctx.vars.fabricOpen = false;
      ctx.vars.bearCut = false;
      ctx.vars.heartSolved = false;
      ctx.vars.xrayPlaced = false;
      ctx.vars.cardUsed = false;
      ctx.vars.doorOpen = false;
      ctx.vars.heartDigits = [0, 0, 0, 0];
      ctx.vars.pushSel = new Array(16).fill(0);
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 8) {
        if (!ctx.unlocked) {
          ctx.play('snd_s35_03');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, true);
          ctx.play('snd_s33_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 1 || mapId === 2 || mapId === 22) {
        if (!ctx.vars.fabricOpen) {
          ctx.vars.fabricOpen = true;
          ctx.setVis(14, false);
          ctx.setVis(15, true);
          ctx.play('snd_s34_01');
          return true;
        }
        if (!ctx.vars.bearCut) {
          if (ctx.isEquipped(1)) {
            ctx.vars.bearCut = true;
            ctx.useItem(1);
            ctx.setVis(12, true);
            ctx.play('snd_s33_01');
            return true;
          }
          return true;
        }
        if (!ctx.vars.heartSolved) {
          ctx.play('snd_e12');
          ctx.openPopup(3);
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) {
          ctx.pickupItem(4);
          return true;
        }
        return true;
      }
      if (mapId === 3) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 4 || mapId === 5) {
        if (!ctx.vars.xrayPlaced && ctx.isEquipped(5)) {
          ctx.vars.xrayPlaced = true;
          ctx.useItem(5);
          ctx.setVis(9, true);
          ctx.play('snd_s33_03');
          return true;
        }
        if (ctx.vars.xrayPlaced) {
          ctx.play('snd_e12');
          ctx.openPopup(1);
        }
        return true;
      }
      if (mapId === 6) {
        if (!ctx.vars.cardUsed) {
          if (ctx.isEquipped(4)) {
            ctx.vars.cardUsed = true;
            ctx.useItem(4);
            // Native Ch3Stage5Layer: ObjDrawChange(-1, 6) keeps wall card-reader housing objs[5] visible under red/green LED objs[6]/objs[7]
            ctx.setVis(6, true);
            // Native Ch3Stage5Layer: ObjDrawChange(-1, 3) overlays red "8888" ON TOP of silver LCD housing objs[2]
            ctx.setVis(3, true);
            ctx.play('snd_s33_04');
            return true;
          }
          ctx.play('snd_s35_03');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(2);
        return true;
      }
      if (mapId === 20 && ctx.items[5] && ctx.items[5].state === 0) {
        ctx.pickupItem(5);
        return true;
      }
      if (mapId === 21 && ctx.items[1] && ctx.items[1].state === 0) {
        ctx.pickupItem(1);
        return true;
      }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter3/S5/R1/c3_s5_heartbeat.png', onTap: function (ctx) { ctx.closePopup(); } },
      1: { bg: 'Game/Chapter3/S5/R1/c3_s5_x-ray-film.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 2: 4x4 Letter Grid (Answer: P=13, U=2, S=15, H=3)
      2: {
        bg: 'Game/Chapter3/S5/R1/c3_s5_card-pw1.png',
        init: function (ctx, pop) {
          for (var i = 0; i < 16; i++) {
            var col = i % 4;
            var row = Math.floor(i / 4);
            var x = 113 + col * 80;
            var y = 250 - row * 80;
            ctx.addPopupSprite('bg_' + i, 'Game/Chapter3/S5/R1/c3_s5_card-pw_button' + (ctx.vars.pushSel[i] ? 2 : 1) + '.png', x, y, { z: 2 });
            ctx.addPopupSprite('ch_' + i, 'Game/Chapter3/S5/R1/c3_s5_card-pw_' + i + '.png', x, y, { z: 3 });
          }
          ctx.addPopupSprite('led_err', 'Game/Chapter3/S5/R1/c3_s5_card-pw2.png', 0, 0, { vis: !ctx.unlocked, z: 3 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter3/S5/R1/c3_s5_card-pw3.png', 0, 0, { vis: ctx.unlocked, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          for (var i = 0; i < 16; i++) {
            var col = i % 4;
            var row = Math.floor(i / 4);
            var x = 113 + col * 80;
            var y = 250 - row * 80;
            if (hitRect(px, py, x, y, 79, 78)) {
              ctx.vars.pushSel[i] = ctx.vars.pushSel[i] ? 0 : 1;
              var bsp = pop.sprites[i * 2];
              bsp.imgPath = 'Game/Chapter3/S5/R1/c3_s5_card-pw_button' + (ctx.vars.pushSel[i] ? 2 : 1) + '.png';
              bsp.img = DR.getImg(bsp.imgPath);
              ctx.play('snd_s31_06');

              var cnt = 0;
              for (var k = 0; k < 16; k++) cnt += ctx.vars.pushSel[k];
              if (cnt === 4) {
                if (ctx.vars.pushSel[13] && ctx.vars.pushSel[2] && ctx.vars.pushSel[15] && ctx.vars.pushSel[3]) {
                  ctx.unlocked = true;
                  ctx.setVis(6, false);
                  ctx.setVis(7, true);
                  ctx.setVis(3, false);
                  ctx.setVis(4, true);
                  pop.sprites[32].vis = false;
                  pop.sprites[33].vis = true;
                  ctx.play('snd_e13');
                  ctx.after(0.8, function () {
                    ctx.play('snd_s32_05');
                    ctx.closePopup();
                  });
                } else {
                  pop._locked = true;
                  ctx.play('snd_e14');
                  ctx.vars.pushSel.fill(0);
                  ctx.after(0.6, function () {
                    if (ctx.getPopup() !== pop) return;
                    for (var j = 0; j < 16; j++) {
                      pop.sprites[j * 2].imgPath = 'Game/Chapter3/S5/R1/c3_s5_card-pw_button1.png';
                      pop.sprites[j * 2].img = DR.getImg(pop.sprites[j * 2].imgPath);
                    }
                    pop._locked = false;
                  });
                }
              }
              return;
            }
          }
        }
      },
      // Popup 3: Heart Box inside Teddy Bear (Answer: 9075)
      3: {
        bg: 'Game/Chapter3/S5/R1/c3_s5_c3_s5_heart.png',
        init: function (ctx, pop) {
          var xs = [112, 209, 319, 413];
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('h_' + i, 'Game/Chapter3/S5/R1/c3_s5_heart_' + ctx.vars.heartDigits[i] + '.png', xs[i], 197, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.heartSolved) return;
          var xs = [112, 209, 319, 413];
          for (var i = 0; i < 4; i++) {
            if (hitRect(px, py, xs[i], 197, 76, 71)) {
              ctx.vars.heartDigits[i] = (ctx.vars.heartDigits[i] + 1) % 10;
              var sp = pop.sprites[i];
              sp.imgPath = 'Game/Chapter3/S5/R1/c3_s5_heart_' + ctx.vars.heartDigits[i] + '.png';
              sp.img = DR.getImg(sp.imgPath);
              ctx.play('snd_s210_01');
              if (ctx.vars.heartDigits.join('') === '9075') {
                ctx.vars.heartSolved = true;
                ctx.setVis(12, false);
                ctx.setVis(13, true);
                ctx.play('snd_e13');
                ctx.after(0.7, function () {
                  ctx.play('snd_s33_02');
                  ctx.closePopup();
                });
              }
              return;
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 3-6 (Ch3Stage6Layer): Hospital Ward — Painting Safe, Laptop & Window Rope
  // 1. Take blind cord (item 1), attach to blinds (mapId 2) -> raises blinds (reveals PLEDGE).
  // 2. Move pillow (mapId 13) -> take RGB note (item 4). Open drawer -> take cutter (item 2).
  // 3. Take cleaner (item 5) + cotton (item 6) -> combine -> sponge (item 8).
  // 4. Use sponge on painting (mapId 10 / Popup 1) -> erases red roof (X), use cutter -> reveals safe (objs[11]).
  // 5. Type PLEDGE on laptop (Popup 0) -> shows "(^^)" -> 9660.
  // 6. Enter 9660 on painting safe (Popup 2) -> opens safe (objs[15]), take key (item 3).
  // 7. Take escape rope (item 7), unlock window with key (mapId 1), tie rope to radiator (mapId 14), tap window -> escape!
  // =========================================================================
  var S6_KEYS = [
    // Row 0: 1..0 (indices 0..9)
    { ch: '1', x: 4, y: 193 }, { ch: '2', x: 64, y: 193 }, { ch: '3', x: 124, y: 193 }, { ch: '4', x: 184, y: 193 }, { ch: '5', x: 244, y: 193 },
    { ch: '6', x: 304, y: 193 }, { ch: '7', x: 364, y: 193 }, { ch: '8', x: 424, y: 193 }, { ch: '9', x: 484, y: 193 }, { ch: '0', x: 544, y: 193 },
    // Row 1: Q..P (indices 10..19)
    { ch: 'Q', x: 4, y: 133 }, { ch: 'W', x: 64, y: 133 }, { ch: 'E', x: 124, y: 133 }, { ch: 'R', x: 184, y: 133 }, { ch: 'T', x: 244, y: 133 },
    { ch: 'Y', x: 304, y: 133 }, { ch: 'U', x: 364, y: 133 }, { ch: 'I', x: 424, y: 133 }, { ch: 'O', x: 484, y: 133 }, { ch: 'P', x: 544, y: 133 },
    // Row 2: A..L (indices 20..28)
    { ch: 'A', x: 31, y: 73 }, { ch: 'S', x: 91, y: 73 }, { ch: 'D', x: 151, y: 73 }, { ch: 'F', x: 211, y: 73 }, { ch: 'G', x: 271, y: 73 },
    { ch: 'H', x: 331, y: 73 }, { ch: 'J', x: 391, y: 73 }, { ch: 'K', x: 451, y: 73 }, { ch: 'L', x: 511, y: 73 },
    // Row 3: Z..M + Backspace (indices 29..36)
    { ch: 'Z', x: 61, y: 11 }, { ch: 'X', x: 121, y: 11 }, { ch: 'C', x: 181, y: 11 }, { ch: 'V', x: 241, y: 11 }, { ch: 'B', x: 301, y: 11 },
    { ch: 'N', x: 361, y: 11 }, { ch: 'M', x: 421, y: 11 }, { ch: 'BS', x: 480, y: 10, w: 112 }
  ];

  // libMyGame.so 0x873d6c: four (x,y,w,h) entries, then six text positions.
  var S6_SAFE_X = [88, 171, 257, 343];
  var S6_TEXT_X = [178, 218, 258, 298, 339, 381];
  DR.registerStage('3-6', {
    init: function (ctx) {
      ctx.vars.blindsUp = false;
      ctx.vars.windowOpen = false;
      ctx.vars.ropeTied = false;
      ctx.vars.drawerOpen = false;
      ctx.vars.pillowMoved = false;
      ctx.vars.frameState = 0; // 0=intact, 1=erased(X), 2=cut(safe), 3=safe open
      ctx.vars.laptopSolved = false;
      ctx.vars.laptopReport = false;
      ctx.vars.laptopText = '';
      ctx.vars.safeDigits = [0, 0, 0, 0];
      // Native Ch3Stage6Layer::createObjEv (0x31389c) & createItemEv (0x313a5c):
      // bg_light overlay objs[13] at z=3 above items (z=2); note item[4] at z=0 behind pillow objs[12] (z=1)
      if (ctx.objs[13]) ctx.objs[13].z = 40;
      // Note under pillow starts hidden until pillow moved
      if (ctx.items[4] && ctx.items[4].sprite) {
        ctx.items[4]._visOverride = true;
        ctx.items[4].sprite.vis = false;
        ctx.items[4].sprite.z = 5;
      }
      // Key inside safe starts hidden until safe opened
      if (ctx.items[3] && ctx.items[3].sprite) {
        ctx.items[3]._visOverride = true;
        ctx.items[3].sprite.vis = false;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.blindsUp) {
          ctx.play('snd_s34_06');
          return true;
        }
        if (!ctx.vars.windowOpen) {
          if (ctx.isEquipped(3)) {
            ctx.vars.windowOpen = true;
            ctx.useItem(3);
            ctx.setVis(0, false);
            ctx.setVis(1, true);
            ctx.play('snd_e03');
            return true;
          }
          ctx.play('snd_s34_06');
          return true;
        }
        if (ctx.vars.ropeTied) {
          ctx.unlocked = true;
          ctx.clearStage();
        } else {
          ctx.play('snd_s34_07');
        }
        return true;
      }
      if (mapId === 2) {
        if (!ctx.vars.blindsUp && ctx.isEquipped(1)) {
          ctx.vars.blindsUp = true;
          ctx.useItem(1);
          ctx.setVis(2, false);
          ctx.setVis(3, false);
          ctx.setVis(4, true);
          ctx.setVis(5, true);
          ctx.setVis(13, false);
          ctx.play('snd_s34_02');
          return true;
        }
        ctx.play('snd_s34_03');
        return true;
      }
      if (mapId === 7) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 8 || mapId === 9 || mapId === 21) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(7, false);
          ctx.setVis(8, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }
      if (mapId === 10 || mapId === 11 || mapId === 22) {
        if (ctx.vars.frameState === 0) {
          if (ctx.isEquipped(8)) {
            ctx.vars.frameState = 1;
            ctx.useItem(8);
            // Native Ch3Stage6Layer (0x312d38): keep painting objs[9] visible, overlay wiped-roof 'X' objs[15] (bg_frame4)
            ctx.setVis(15, true);
            ctx.play('snd_s34_09');
            return true;
          }
          ctx.play('snd_e12');
          ctx.openPopup(1);
          return true;
        }
        if (ctx.vars.frameState === 1) {
          if (ctx.isEquipped(2)) {
            ctx.vars.frameState = 2;
            ctx.useItem(2);
            // Native Ch3Stage6Layer (0x312d70): hide wiped-roof objs[15], overlay cut hole w/ closed safe objs[10] (bg_frame2) on painting objs[9]
            ctx.setVis(15, false);
            ctx.setVis(10, true);
            ctx.play('snd_s34_05');
            return true;
          }
          ctx.play('snd_e12');
          ctx.openPopup(1);
          return true;
        }
        if (ctx.vars.frameState === 2) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
          return true;
        }
        if (ctx.vars.frameState === 3 && ctx.items[3] && ctx.items[3].state === 0) {
          ctx.pickupItem(3);
          return true;
        }
        return true;
      }
      if (mapId === 13 || mapId === 23) {
        if (!ctx.vars.pillowMoved) {
          ctx.vars.pillowMoved = true;
          ctx.setVis(12, false);
          if (ctx.items[4] && ctx.items[4].sprite) ctx.items[4].sprite.vis = true;
          ctx.play('snd_s34_01');
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) {
          ctx.pickupItem(4);
          return true;
        }
        return true;
      }
      if (mapId === 14) {
        if (!ctx.vars.ropeTied && ctx.isEquipped(7)) {
          ctx.vars.ropeTied = true;
          ctx.useItem(7);
          ctx.setVis(14, true);
          ctx.play('snd_s34_08');
          return true;
        }
        return true;
      }
      var mapToItem = { 20: 1, 24: 5, 25: 6, 26: 7 };
      if (mapToItem[mapId]) {
        var iid = mapToItem[mapId];
        if (ctx.items[iid] && ctx.items[iid].state === 0) {
          ctx.pickupItem(iid);
          return true;
        }
      }
      return false;
    },
    popups: {
      // Popup 0: Laptop Keyboard (Ch3Stage6PopupLayer exact pos: notebook2/3 141,280; notebook4/5 0,262; notebook_%d)
      0: {
        bg: 'Game/Chapter3/S6/R1/notebook1.png',
        init: function (ctx, pop) {
          // PLEDGE reveals the keyboard clue (^^). The red screen belongs to a separate code.
          ctx.addPopupSprite('hdr_pw', 'Game/Chapter3/S6/R1/c3_s6_notebook4.png', 0, 262, { vis: false, z: 4 });
          ctx.addPopupSprite('hdr_ok', 'Game/Chapter3/S6/R1/c3_s6_notebook5.png', 0, 262, { vis: ctx.vars.laptopReport, z: 4 });
          ctx.addPopupSprite('box_pw', 'Game/Chapter3/S6/R1/notebook2.png', 141, 280, { vis: !ctx.vars.laptopSolved && !ctx.vars.laptopReport, z: 2 });
          ctx.addPopupSprite('box_ok', 'Game/Chapter3/S6/R1/notebook3.png', 141, 280, { vis: ctx.vars.laptopSolved, z: 2 });
          ctx.vars.laptopText = '';
          pop._charIdxs = [];
          for (var d = 0; d < 6; d++) {
            ctx.addPopupSprite('ch_' + d, 'Game/Chapter3/S6/R1/notebook_1.png', S6_TEXT_X[d], 284, { vis: false, z: 3 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.laptopSolved || ctx.vars.laptopReport || pop._locked) return;
          for (var i = 0; i < S6_KEYS.length; i++) {
            var k = S6_KEYS[i];
            var kw = k.w || 56;
            if (hitRect(px, py, k.x, k.y, kw, 56)) {
              ctx.play('snd_s34_04');
              if (k.ch === 'BS') {
                ctx.vars.laptopText = ctx.vars.laptopText.slice(0, -1);
                if (pop._charIdxs.length > 0) {
                  pop._charIdxs.pop();
                  var delSp = pop.get('ch_' + pop._charIdxs.length);
                  if (delSp) delSp.vis = false;
                }
                return;
              }
              if (ctx.vars.laptopText.length < 6) {
                var posIdx = ctx.vars.laptopText.length;
                ctx.vars.laptopText += k.ch;
                pop._charIdxs.push(i + 1);
                var csp = pop.get('ch_' + posIdx);
                if (csp) {
                  csp.imgPath = 'Game/Chapter3/S6/R1/notebook_' + (i + 1) + '.png';
                  csp.img = DR.getImg(csp.imgPath);
                  csp.vis = true;
                }
              }
              if (ctx.vars.laptopText.length === 6) {
                // 0x3154da compares zero-based keyboard indexes 7,2,9,4,1,9.
                if (ctx.vars.laptopText === 'PLEDGE' || ctx.vars.laptopText === '830520') {
                  ctx.vars.laptopSolved = ctx.vars.laptopText === 'PLEDGE';
                  ctx.vars.laptopReport = !ctx.vars.laptopSolved;
                  ctx.setVis(16, ctx.vars.laptopReport);
                  pop.get('box_pw').vis = false;
                  pop.get('box_ok').vis = ctx.vars.laptopSolved;
                  if (ctx.vars.laptopReport) {
                    pop.get('hdr_pw').vis = true;
                    ctx.after(1, function () {
                      pop.get('hdr_pw').vis = false;
                      pop.get('hdr_ok').vis = true;
                    });
                  }
                  for (var d = 0; d < 6; d++) pop.get('ch_' + d).vis = false;
                  ctx.play('snd_s34_11');
                } else {
                  pop._locked = true;
                  ctx.play('snd_e14');
                  ctx.after(0.6, function () {
                    if (ctx.getPopup() !== pop) return;
                    ctx.vars.laptopText = '';
                    pop._charIdxs = [];
                    for (var d = 0; d < 6; d++) {
                      var s = pop.get('ch_' + d);
                      if (s) s.vis = false;
                    }
                    pop._locked = false;
                  });
                }
              }
              return;
            }
          }
        }
      },
      // Popup 1: Painting Close-up (Ch3Stage6PopupLayer exact pos: frame_2 at 390, 120)
      1: {
        bg: 'Game/Chapter3/S6/R1/frame.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('erased', 'Game/Chapter3/S6/R1/frame_2.png', 390, 120, { vis: ctx.vars.frameState >= 1, z: 2 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.frameState === 0 && ctx.isEquipped(8)) {
            ctx.vars.frameState = 1;
            ctx.useItem(8);
            ctx.setVis(15, true);
            pop.sprites[0].vis = true;
            ctx.play('snd_s34_09');
            return;
          }
          if (ctx.vars.frameState === 1 && ctx.isEquipped(2)) {
            ctx.vars.frameState = 2;
            ctx.useItem(2);
            ctx.setVis(15, false);
            ctx.setVis(10, true);
            ctx.play('snd_s34_05');
            ctx.after(0.5, function () { ctx.closePopup(); });
            return;
          }
          ctx.closePopup();
        }
      },
      // Popup 2: Hidden Wall Safe behind Painting (exact LED pos 453,292 / 510,292; Answer: 9660)
      2: {
        bg: 'Game/Chapter3/S6/R1/frame2.png',
        init: function (ctx, pop) {
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S4/R1/c3_s4_password_' + ctx.vars.safeDigits[i] + '.png', S6_SAFE_X[i], 158, { z: 2 });
          }
          ctx.addPopupSprite('led_red', 'Game/Chapter3/S6/R1/frame_led1.png', 453, 292, { vis: ctx.vars.frameState < 3, z: 3 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter3/S6/R1/frame_led2.png', 510, 292, { vis: ctx.vars.frameState >= 3, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.frameState >= 3) return;
          for (var i = 0; i < 4; i++) {
            if (hitRect(px, py, S6_SAFE_X[i] + 20, 158, 67, 103)) {
              ctx.vars.safeDigits[i] = (ctx.vars.safeDigits[i] + 1) % 10;
              var sp = pop.sprites[i];
              sp.imgPath = 'Game/Chapter3/S4/R1/c3_s4_password_' + ctx.vars.safeDigits[i] + '.png';
              sp.img = DR.getImg(sp.imgPath);
              ctx.play('snd_s31_02');
              if (ctx.vars.safeDigits.join('') === '9660') {
                ctx.vars.frameState = 3;
                // Native Ch3Stage6Layer (0x312da6): replace closed safe objs[10] with open safe door objs[11] (bg_frame3) on top of painting objs[9]
                ctx.setVis(10, false);
                ctx.setVis(11, true);
                pop.get('led_red').vis = false;
                if (ctx.items[3] && ctx.items[3].sprite) ctx.items[3].sprite.vis = true;
                var lo = pop.get('led_ok');
                if (lo) lo.vis = true;
                ctx.play('snd_e13');
                ctx.after(0.7, function () {
                  ctx.play('snd_s31_01');
                  ctx.play('snd_e08');
                  ctx.closePopup();
                });
              }
              return;
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 3-7 (Ch3Stage7Layer): Clinical Pathology Lab — Blood Types & Microscope
  // 1. Collect Anti-A/B/D (items 1,2,3), Lens & Light-Lens (items 4,5), Memo (item 6), Blood (item 7).
  // 2. Apply Anti-A/B/D to blood glass (Popup 3), assemble microscope (mapId 15) & inspect 6 slides (Popup 2).
  // 3. Enter 697956 on exit door keypad (Popup 0) -> unlock & escape!
  // =========================================================================
  // The two native LCDs hold the final digit for 1s, then flash a left-aligned
  // result twice (DrawOPEN/DrawERROR). Timers belong to this particular panel.
  function enterDoorDigit(ctx, pop, digit, answer) {
    var input = ctx.vars.pwInput;
    var index = input.length;
    if (pop._locked || index >= answer.length) return;
    function setGlyph(i, glyph) {
      var sp = pop.get('lcd_' + i);
      sp.vis = !!glyph;
      sp.opacity = 1;
      if (glyph) {
        sp.imgPath = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + glyph + '.png';
        sp.img = DR.getImg(sp.imgPath);
      }
    }
    input.push(digit);
    setGlyph(index, digit);
    if (input.length !== answer.length) return;
    pop._locked = true;
    var ok = input.join('') === answer;
    if (ok) ctx.unlocked = true;
    ctx.after(1, function () {
      if (ctx.getPopup() !== pop) return;
      var word = ok ? 'OPEN' : 'ERROR';
      ctx.play(ok ? 'snd_e13' : 'snd_e14');
      for (var i = 0; i < answer.length; i++) setGlyph(i, word[i]);
      function blink(step) {
        if (ctx.getPopup() !== pop) return;
        if (step === 4) {
          if (ok) {
            if (answer.length === 9) ctx.play('snd_e03');
            ctx.closePopup();
          } else {
            input.length = 0;
            for (var j = 0; j < word.length; j++) setGlyph(j, '');
            pop._locked = false;
          }
          return;
        }
        for (var k = 0; k < word.length; k++) {
          ctx.tween(pop.get('lcd_' + k), { opacity: step % 2 }, 0.3);
        }
        ctx.after(0.3, function () { blink(step + 1); });
      }
      blink(0);
    });
  }

  DR.registerStage('3-7', {
    init: function (ctx) {
      ctx.vars.cupboardOpen = false;
      ctx.vars.d1Open = false;
      ctx.vars.d2Open = false;
      ctx.vars.d3Open = false;
      ctx.vars.fridgeOpen = false;
      ctx.vars.hasLens = false;
      ctx.vars.hasLight = false;
      ctx.vars.hasBlood = false;
      ctx.vars.glassDrops = [false, false, false];
      ctx.vars.slideIdx = 0;
      ctx.vars.doorOpen = false;
      ctx.vars.pwInput = [];
      // Native Ch3Stage7Layer::createObjEv (0x317c88, 0x317cae):
      // upper drawer3 (objs[11..12]) at z=0 behind drawer2 (z=1); microscope top lens (objs[15]) at z=2 over blood slide (objs[16])
      if (ctx.objs[11]) ctx.objs[11].z = 5;
      if (ctx.objs[12]) ctx.objs[12].z = 5.01;
      if (ctx.objs[15]) ctx.objs[15].z = 15;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_s35_03');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, true);
          // Native Ch3Stage7Layer (0x316eec): hide closed-door keypad objs[19] when door swings open
          ctx.setVis(19, false);
          ctx.play('snd_e01');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) {
        if (ctx.vars.doorOpen) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 3) {
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 4 || mapId === 5 || mapId === 20) {
        if (!ctx.vars.cupboardOpen) {
          ctx.vars.cupboardOpen = true;
          ctx.setVis(3, false);
          ctx.setVis(4, true);
          ctx.play('snd_s35_03');
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) {
          ctx.pickupItem(3);
          return true;
        }
        return true;
      }
      if (mapId === 6 || mapId === 7 || mapId === 24) {
        if (!ctx.vars.d1Open) {
          ctx.vars.d1Open = true;
          ctx.setVis(7, false);
          ctx.setVis(8, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) {
          ctx.pickupItem(4);
          return true;
        }
        return true;
      }
      if (mapId === 8 || mapId === 9 || mapId === 23) {
        if (!ctx.vars.d2Open) {
          ctx.vars.d2Open = true;
          ctx.setVis(9, false);
          ctx.setVis(10, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[5] && ctx.items[5].state === 0) {
          ctx.pickupItem(5);
          return true;
        }
        return true;
      }
      if (mapId === 10 || mapId === 11 || mapId === 21) {
        if (!ctx.vars.d3Open) {
          ctx.vars.d3Open = true;
          ctx.setVis(11, false);
          ctx.setVis(12, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }
      if (mapId === 12 || mapId === 13 || mapId === 26) {
        if (!ctx.vars.fridgeOpen) {
          ctx.vars.fridgeOpen = true;
          ctx.setVis(17, false);
          ctx.setVis(18, true);
          ctx.play('snd_s35_04');
          return true;
        }
        if (ctx.items[7] && ctx.items[7].state === 0) {
          ctx.pickupItem(7);
          return true;
        }
        return true;
      }
      if (mapId === 14) {
        ctx.play('snd_e12');
        ctx.openPopup(3);
        return true;
      }
      if (mapId === 15) {
        if (!ctx.vars.hasLens && ctx.isEquipped(4)) {
          ctx.vars.hasLens = true;
          ctx.useItem(4);
          // Both lenses are transparent overlays, not replacements for the body.
          ctx.setVis(15, true);
          ctx.play('snd_s35_02');
          return true;
        }
        if (!ctx.vars.hasLight && ctx.isEquipped(5)) {
          ctx.vars.hasLight = true;
          ctx.useItem(5);
          ctx.setVis(14, true);
          ctx.play('snd_s35_02');
          return true;
        }
        if (!ctx.vars.hasBlood && ctx.isEquipped(7)) {
          ctx.vars.hasBlood = true;
          ctx.useItem(7);
          ctx.setVis(16, true);
          ctx.play('snd_s35_02');
          return true;
        }
        if (ctx.vars.hasLens && ctx.vars.hasLight) {
          ctx.play('snd_e12');
          ctx.openPopup(ctx.vars.hasBlood ? 2 : 4);
        } else {
          ctx.play('snd_e15');
        }
        return true;
      }
      if (mapId === 22 && ctx.items[1] && ctx.items[1].state === 0) {
        ctx.pickupItem(1);
        return true;
      }
      if (mapId === 25 && ctx.items[6] && ctx.items[6].state === 0) {
        ctx.pickupItem(6);
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: 6-Digit Door Keypad (c3_s7_button1/2 + LCD; Answer: 697956)
      0: {
        bg: 'Game/Chapter3/S7/R1/c3_s7_password1.png',
        init: function (ctx, pop) {
          var kp = [
            [92, 199], [189, 199], [285, 199],
            [92, 106], [189, 106], [285, 106],
            [92, 13],  [189, 13],  [285, 13]
          ];
          for (var i = 0; i < 9; i++) {
            ctx.addPopupSprite('kb_' + (i + 1), 'Game/Chapter3/S7/R1/c3_s7_button1.png', kp[i][0], kp[i][1], { z: 2 });
            ctx.addPopupSprite('k_' + (i + 1), 'Game/Chapter3/S7/R1/c3_s7_button_' + (i + 1) + '.png', kp[i][0], kp[i][1], { z: 3 });
          }
          ctx.addPopupSprite('key_flash', 'Game/Chapter3/S7/R1/c3_s7_button2.png', 92, 199, { vis: false, z: 2 });
          var lxs = [139, 174, 206, 241, 275, 309];
          for (var d = 0; d < 6; d++) {
            ctx.addPopupSprite('lcd_' + d, 'Game/Chapter3/S7/R1/c3_s7_lcd_1.png', lxs[d], 318, { vis: false, z: 4 });
          }
          ctx.vars.pwInput = [];
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var kp = [
            [92, 199], [189, 199], [285, 199],
            [92, 106], [189, 106], [285, 106],
            [92, 13],  [189, 13],  [285, 13]
          ];
          for (var i = 0; i < 9; i++) {
            if (hitRect(px, py, kp[i][0], kp[i][1], 83, 83)) {
              var dig = i + 1;
              ctx.play('snd_s31_06');
              var kf = pop.get('key_flash');
              if (kf) {
                kf.x = kp[i][0]; kf.y = kp[i][1]; kf.vis = true;
                ctx.after(0.12, function () { if (kf) kf.vis = false; });
              }
              enterDoorDigit(ctx, pop, dig, '697956');
              return;
            }
          }
        }
      },
      // Popup 1: Blood Type Reference Poster
      1: { bg: 'Game/Chapter3/S7/R1/c3_s7_poster.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 4 is the empty microscope before the sample is inserted.
      4: {
        bg: 'Game/Chapter3/S7/R1/c3_s7_microscope_bg.png',
        init: function (ctx, pop) {
          pop.add('btnL', 'Game/Chapter3/S7/R1/c3_s7_microscope_button.png', 30, 150, { z: 3 });
          pop.add('btnR', 'Game/Chapter3/S7/R1/c3_s7_microscope_button.png', 527, 150, { z: 3, flipX: true });
        }
      },
      // Popup_Button_CH3S7P2 + 0x20 places each full-size slide at (0,0).
      2: {
        bg: 'Game/Chapter3/S7/R1/c3_s7_microscope_bg.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('slide', 'Game/Chapter3/S7/R1/c3_s7_microscope_' + ctx.vars.slideIdx + '.png', 0, 0, { z: 2 });
          ctx.addPopupSprite('btnL', 'Game/Chapter3/S7/R1/c3_s7_microscope_button.png', 30, 150, { z: 3 });
          ctx.addPopupSprite('btnR', 'Game/Chapter3/S7/R1/c3_s7_microscope_button.png', 527, 150, { z: 3, flipX: true });
        },
        onTap: function (ctx, pop, px, py) {
          if (hitRect(px, py, 20, 140, 70, 120)) {
            ctx.vars.slideIdx = (ctx.vars.slideIdx + 5) % 6;
            pop.sprites[0].imgPath = 'Game/Chapter3/S7/R1/c3_s7_microscope_' + ctx.vars.slideIdx + '.png';
            pop.sprites[0].img = DR.getImg(pop.sprites[0].imgPath);
            ctx.play('snd_s35_05');
            return;
          }
          if (hitRect(px, py, 515, 140, 70, 120)) {
            ctx.vars.slideIdx = (ctx.vars.slideIdx + 1) % 6;
            pop.sprites[0].imgPath = 'Game/Chapter3/S7/R1/c3_s7_microscope_' + ctx.vars.slideIdx + '.png';
            pop.sprites[0].img = DR.getImg(pop.sprites[0].imgPath);
            ctx.play('snd_s35_05');
            return;
          }
        }
      },
      // Popup 3: Blood Glass Slide (apply Anti-A, Anti-B, Anti-D over c3_s7_glass_2 base drops)
      3: {
        bg: 'Game/Chapter3/S7/R1/c3_s7_glass_1.png',
        init: function (ctx, pop) {
          var xs = [214, 318, 420];
          var imgs = ['c3_s7_glass_3.png', 'c3_s7_glass_4.png', 'c3_s7_glass_5.png'];
          for (var i = 0; i < 3; i++) {
            ctx.addPopupSprite('raw_' + i, 'Game/Chapter3/S7/R1/c3_s7_glass_2.png', xs[i], 10, {
              vis: !ctx.vars.glassDrops[i], z: 2
            });
            ctx.addPopupSprite('col_' + i, 'Game/Chapter3/S7/R1/' + imgs[i], xs[i], 10, {
              vis: ctx.vars.glassDrops[i], z: 3
            });
          }
        },
        onTap: function (ctx, pop, px, py) {
          var xs = [214, 318, 420];
          for (var i = 0; i < 3; i++) {
            if (hitRect(px, py, xs[i] - 10, 10, 74, 340)) {
              var reqItem = i + 1; // 1=Anti-A, 2=Anti-B, 3=Anti-D
              if (!ctx.vars.glassDrops[i] && ctx.isEquipped(reqItem)) {
                ctx.vars.glassDrops[i] = true;
                ctx.useItem(reqItem);
                var rawSp = pop.get('raw_' + i), colSp = pop.get('col_' + i);
                if (rawSp) rawSp.vis = false;
                if (colSp) colSp.vis = true;
                ctx.play('snd_s35_06');
                return;
              }
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 3-8 (Ch3Stage8Layer — Bonus): Hospital Lobby & Christmas Tree
  // 1. Get flashlight (item 6) from body/bag (Popup 2), uncover bedsheet (objs[3]->objs[4]) -> parcel (item 2) -> dismantle -> video tape (item 10).
  // 2. Insert video tape into TV (Popup 0) -> shows ELSI News ("1573").
  // 3. Enter 1573 on Teddy Bear HeartBox (Popup 1) -> reveals screwdriver set (item 1) -> dismantle -> minus(11), plus(12), star2(13).
  // 4. Shine flashlight under 'T' on reception desk (Popup 7) -> get star1 screwdriver (item 14).
  // 5. Dismantle flashlight (6->7+9, 7->8+3) -> 1 battery (item 3).
  //    Use minus screwdriver (11) on wheelchair (Popup 6) -> 3 batteries (item 5).
  //    Use plus screwdriver (12) on toy robot (Popup 3) -> 2 batteries (item 4).
  // 6. Insert all 6 batteries into Christmas tree box (Popup 8) -> tree lights flash 9-color sequence!
  // 7. Use star1 screwdriver (14) on door keypad cover (Popup 4) -> remove cover, enter 583271496 -> unlock & escape!
  // =========================================================================
  // Tree flash sequence (objs[9..17]: 9=black, 10=blue, 11=green, 12=orange, 13=purple, 14=red, 15=skyblue, 16=white, 17=yellow)
  var S8_TREE_SEQ = [17, 9, 15, 12, 13, 10, 14, 16, 11]; // 5,8,3,2,7,1,4,9,6 color order

  // The background is an empty compartment. Map 2 targets screws, 3 the cells.
  // Ch3Stage8PopupLayer::onTouchEnded treats removing screws and lifting the lid separately.
  function batteryCompartment(state, base, x, y, cells, bx, by, tool, item) {
    var path = 'Game/Chapter3/S8/R1/c3_s8_';
    function sync(ctx, pop) {
      var step = ctx.vars[state];
      pop.get('screws').vis = step === 0;
      pop.get('cover').vis = step < 2;
      pop.get('bat').vis = step === 2 && ctx.items[item].state === 0;
      if (item === 4) ctx.setVis(19, step < 2); // small lid over the robot body
    }
    return {
      bg: path + base + '_1.png',
      init: function (ctx, pop) {
        pop.add('bat', path + cells + '.png', bx, by, { z: 1 });
        pop.add('cover', path + base + '_2.png', x, y, { z: 2 });
        pop.add('screws', path + base + '_3.png', x, y, { z: 3 });
        sync(ctx, pop);
      },
      onTap: function (ctx, pop, px, py) {
        var zone = pop.mapId(px, py);
        if (zone < 1 || zone > 3) return;
        var step = ctx.vars[state];
        if (step === 0 && zone === 2 && ctx.isEquipped(tool)) {
          ctx.vars[state] = 1;
          ctx.play('snd_s43_03');
        } else if (step === 1) {
          ctx.vars[state] = 2;
          ctx.play('snd_s31_01');
        } else if (step === 2 && zone === 3 && ctx.items[item].state === 0) {
          ctx.vars[state] = 3;
          ctx.pickupItem(item);
          ctx.after(0.5, function () { if (ctx.getPopup() === pop) ctx.closePopup(); });
        }
        sync(ctx, pop);
      }
    };
  }

  DR.registerStage('3-8', {
    init: function (ctx) {
      // Allow equipping flashlight (item 6) to illuminate reception desk 'T' before dismantling it
      if (ctx.items[6]) ctx.items[6].canUse = true;
      // Hide all tree color light overlays initially until 6 batteries inserted
      for (var i = 8; i <= 17; i++) ctx.setVis(i, false);
      ctx.setVis(19, true);
      ctx.vars.coversOpen = false;
      ctx.vars.tvOn = false;
      ctx.vars.videoIn = false;
      ctx.vars.bearOpen = false;
      ctx.vars.bearDigits = [0, 0, 0, 0];
      ctx.vars.toyStep = 0; // 0=closed, 1=unscrewed, 2=open, 3=taken
      ctx.vars.wchairStep = 0; // 0=closed, 1=unscrewed, 2=open, 3=taken
      ctx.vars.deskLit = false;
      ctx.vars.treeBat = [false, false, false]; // item 3 (1), item 4 (2), item 5 (3)
      ctx.vars.treeActive = false;
      ctx.vars.treeTimer = 0;
      ctx.vars.treeStep = 0;
      ctx.vars.pwUnscrewed = false;
      ctx.vars.pwCoverRemoved = false;
      ctx.vars.pwInput = [];
      ctx.vars.doorOpen = false;
    },
    onExit: function (ctx) {
      ctx.stopSound('snd_s38_01');
    },
    onUpdate: function (ctx, dt) {
      if (!ctx.vars.treeActive) return;
      ctx.vars.treeTimer += dt;
      if (ctx.vars.treeTimer >= 0.75) {
        ctx.vars.treeTimer = 0;
        for (var i = 9; i <= 17; i++) ctx.setVis(i, false);
        var cur = ctx.vars.treeStep;
        if (cur < S8_TREE_SEQ.length) {
          ctx.setVis(S8_TREE_SEQ[cur], true);
          ctx.vars.treeStep++;
        } else {
          ctx.vars.treeStep = 0; // Brief dark pause before repeating
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_s7_05');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, true);
          ctx.play('snd_s33_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(0); return true; } // TV
      if (mapId === 3 || mapId === 20) {
        if (!ctx.vars.bearOpen) {
          ctx.play('snd_e12');
          ctx.openPopup(1);
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 4 || mapId === 21) {
        if (!ctx.vars.coversOpen) {
          ctx.vars.coversOpen = true;
          ctx.setVis(3, false);
          ctx.setVis(4, true);
          ctx.play('snd_s34_01');
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(2); return true; } // Vincent body
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(3); return true; } // Toy robot
      if (mapId === 7) { ctx.play('snd_e12'); ctx.openPopup(4); return true; } // Door keypad
      if (mapId === 8) { ctx.play('snd_e12'); ctx.openPopup(5); return true; } // Guide map
      if (mapId === 9) { ctx.play('snd_e12'); ctx.openPopup(8); return true; } // Christmas tree battery box
      if (mapId === 10) { ctx.play('snd_e12'); ctx.openPopup(6); return true; } // Wheelchair
      if (mapId === 11) { ctx.play('snd_e12'); ctx.openPopup(7); return true; } // Reception desk 'T'
      return false;
    },
    popups: {
      // Popup 0: TV (Ch3Stage8PopupLayer exact pos: tv2_2 25,17; tv2_3 191,182; tv2_5 14,59; video 220,15)
      0: {
        bg: 'Game/Chapter3/S8/R1/c3_s8_tv2_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('pwr', 'Game/Chapter3/S8/R1/c3_s8_tv2_2.png', 25, 17, { vis: ctx.vars.tvOn, z: 2 });
          ctx.addPopupSprite('static', 'Game/Chapter3/S8/R1/c3_s8_tv2_3.png', 191, 182, { vis: ctx.vars.tvOn && !ctx.vars.videoIn, z: 2 });
          ctx.addPopupSprite('news', 'Game/Chapter3/S8/R1/c3_s8_tv2_5.png', 14, 59, { vis: ctx.vars.tvOn && ctx.vars.videoIn, z: 3 });
          ctx.addPopupSprite('tape', 'Game/Chapter3/S8/R1/c3_s8_tv2_video.png', 220, 15, { vis: ctx.vars.videoIn, z: 2 });
        },
        onTap: function (ctx, pop, px, py) {
          var pm = ctx.popupMapAt(px, py);
          if (pm === 1 || hitRect(px, py, 16, 8, 60, 50)) {
            ctx.vars.tvOn = !ctx.vars.tvOn;
            ctx.setVis(6, ctx.vars.tvOn && !ctx.vars.videoIn);
            ctx.setVis(7, ctx.vars.tvOn && ctx.vars.videoIn);
            pop.sprites[0].vis = ctx.vars.tvOn;
            pop.sprites[1].vis = ctx.vars.tvOn && !ctx.vars.videoIn;
            pop.sprites[2].vis = ctx.vars.tvOn && ctx.vars.videoIn;
            ctx.play(ctx.vars.tvOn ? 'snd_s32_05' : 'snd_s32_04');
            return;
          }
          if ((pm === 2 || hitRect(px, py, 210, 0, 175, 58)) && ctx.vars.tvOn && !ctx.vars.videoIn && ctx.isEquipped(10)) {
            ctx.vars.videoIn = true;
            ctx.vars.tvOn = true;
            ctx.useItem(10);
            ctx.setVis(6, false);
            ctx.setVis(7, true);
            pop.sprites[0].vis = true;
            pop.sprites[1].vis = false;
            pop.sprites[2].vis = true;
            pop.sprites[3].vis = true;
            ctx.play('snd_s23_03');
            return;
          }
        }
      },
      // Popup 1: Teddy Bear HeartBox (Answer: 1573)
      1: {
        bg: 'Game/Chapter3/S8/R1/c3_s8_bear2_1.png',
        init: function (ctx, pop) {
          var xs = [116, 208, 314, 410];
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S5/R1/c3_s5_heart_' + ctx.vars.bearDigits[i] + '.png', xs[i], 219, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.bearOpen) return;
          var pm = ctx.popupMapAt(px, py);
          var idx = (pm >= 1 && pm <= 4) ? (pm - 1) : -1;
          if (idx < 0) {
            var xs = [116, 208, 314, 410];
            for (var i = 0; i < 4; i++) if (hitRect(px, py, xs[i], 200, 82, 85)) idx = i;
          }
          if (idx >= 0) {
            ctx.vars.bearDigits[idx] = (ctx.vars.bearDigits[idx] + 1) % 10;
            var sp = pop.sprites[idx];
            sp.imgPath = 'Game/Chapter3/S5/R1/c3_s5_heart_' + ctx.vars.bearDigits[idx] + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s210_01');
            if (ctx.vars.bearDigits.join('') === '1573') {
              ctx.vars.bearOpen = true;
              ctx.setVis(2, true);
              ctx.play('snd_e13');
              ctx.after(0.7, function () {
                ctx.play('snd_s31_01');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 2: Body/Bag — Pick up Flashlight (exact pos 213, 10)
      2: {
        bg: 'Game/Chapter3/S8/R1/c3_s8_vincent1_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('light', 'Game/Chapter3/S8/R1/c3_s8_vincent1_light set.png', 213, 10, {
            vis: ctx.items[6] && ctx.items[6].state === 0, z: 2
          });
        },
        onTap: function (ctx, pop, px, py) {
          var pm = ctx.popupMapAt(px, py);
          if ((pm === 1 || hitRect(px, py, 170, 0, 150, 85)) && ctx.items[6] && ctx.items[6].state === 0) {
            ctx.pickupItem(6);
            pop.sprites[0].vis = false;
            ctx.after(0.5, function () { ctx.closePopup(); });
          }
        }
      },
      3: batteryCompartment('toyStep', 'toy2', 216, 154, 'toy2_battery_2', 259, 168, 12, 4),
      // Popup 4: Door 9-Digit Keypad (star1 screwdriver item 14 removes screws+cover -> enter 583271496)
      4: {
        bg: 'Game/Chapter3/S8/R1/c3_s8_password2_1.png',
        init: function (ctx, pop) {
          var kp = [
            [166, 206], [258, 206], [350, 206],
            [166, 117], [258, 117], [350, 117],
            [166, 27],  [258, 27],  [350, 27]
          ];
          for (var i = 0; i < 9; i++) {
            ctx.addPopupSprite('k_' + (i + 1), 'Game/Chapter3/S7/R1/c3_s7_button_' + (i + 1) + '.png', kp[i][0], kp[i][1], { z: 2 });
          }
          // Opaque blue highlight sits BEHIND transparent button digits
          ctx.addPopupSprite('key_flash', 'Game/Chapter3/S8/R1/c3_s8_password2_2.png', 166, 206, { vis: false, z: 1 });
          var lxs = [190, 216, 241, 266, 290, 316, 342, 366, 392];
          for (var d = 0; d < 9; d++) {
            ctx.addPopupSprite('lcd_' + d, 'Game/Chapter3/S7/R1/c3_s7_lcd_1.png', lxs[d], 310, { vis: false, z: 4 });
          }
          ctx.addPopupSprite('cover', 'Game/Chapter3/S8/R1/c3_s8_password2_3.png', 107, 0, {
            vis: !ctx.vars.pwCoverRemoved, z: 5
          });
          ctx.addPopupSprite('screws', 'Game/Chapter3/S8/R1/c3_s8_password2_4.png', 118, 0, {
            vis: !ctx.vars.pwUnscrewed, z: 6
          });
          ctx.vars.pwInput = [];
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var pm = ctx.popupMapAt(px, py);
          if (!ctx.vars.pwUnscrewed) {
            if (pm === 10 && ctx.isEquipped(14)) {
              ctx.vars.pwUnscrewed = true;
              pop.get('screws').vis = false;
              ctx.play('snd_s43_03');
            }
            return;
          }
          if (!ctx.vars.pwCoverRemoved) {
            if (!pm) return;
            ctx.vars.pwCoverRemoved = true;
            ctx.setVis(5, false);
            pop.get('cover').vis = false;
            ctx.play('snd_e08');
            return;
          }
          var dig = (pm >= 1 && pm <= 9) ? pm : 0;
          var kp = [
            [166, 206], [258, 206], [350, 206],
            [166, 117], [258, 117], [350, 117],
            [166, 27],  [258, 27],  [350, 27]
          ];
          if (!dig) {
            for (var i = 0; i < 9; i++) if (hitRect(px, py, kp[i][0], kp[i][1], 84, 84)) dig = i + 1;
          }
          if (dig >= 1 && dig <= 9) {
            ctx.play('snd_s6_01');
            var kf = pop.get('key_flash');
            if (kf) {
              kf.x = kp[dig - 1][0]; kf.y = kp[dig - 1][1]; kf.vis = true;
              ctx.after(0.12, function () { if (kf) kf.vis = false; });
            }
            enterDoorDigit(ctx, pop, dig, '583271496');
          }
        }
      },
      // Popup 5: Askari Hospital Guide Map
      5: { bg: 'Game/Chapter3/S8/R1/c3_s8_guide-map.png', onTap: function (ctx) { ctx.closePopup(); } },
      6: batteryCompartment('wchairStep', 'wchair1', 182, 107, 'popup_battery3', 209, 129, 11, 5),
      // Popup 7: Under Reception Desk 'T' (exact pos: table1_2 77,0; star1 231,86)
      7: {
        bg: 'Game/Chapter3/S8/R1/c3_s8_table1_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('lit', 'Game/Chapter3/S8/R1/c3_s8_table1_2.png', 77, 0, { vis: ctx.vars.deskLit, z: 2 });
          ctx.addPopupSprite('star', 'Game/Chapter3/S8/R1/c3_s8_table1_button_star1.png', 231, 86, {
            vis: ctx.vars.deskLit && ctx.items[14] && ctx.items[14].state === 0, z: 3
          });
        },
        onTap: function (ctx, pop, px, py) {
          var zone = pop.mapId(px, py);
          if (!zone) return;
          if (!ctx.vars.deskLit && ctx.isEquipped(6)) {
            ctx.vars.deskLit = true;
            pop.sprites[0].vis = true;
            pop.sprites[1].vis = ctx.items[14] && ctx.items[14].state === 0;
            ctx.play('snd_s5_02');
            return;
          }
          if (zone === 2 && ctx.vars.deskLit && ctx.items[14] && ctx.items[14].state === 0) {
            ctx.pickupItem(14);
            pop.sprites[1].vis = false;
            ctx.after(0.5, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 8: Christmas Tree Battery Box (exact pos: bat1 108,263; bat2 108,164; bat3 321,164)
      8: {
        bg: 'Game/Chapter3/S8/R1/c3_s8_tree2.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('b1', 'Game/Chapter3/S8/R1/c3_s8_popup_battery1.png', 108, 263, { vis: ctx.vars.treeBat[0], z: 2 });
          ctx.addPopupSprite('b2', 'Game/Chapter3/S8/R1/c3_s8_popup_battery2.png', 108, 164, { vis: ctx.vars.treeBat[1], z: 2 });
          ctx.addPopupSprite('b3', 'Game/Chapter3/S8/R1/c3_s8_popup_battery3.png', 321, 164, { vis: ctx.vars.treeBat[2], z: 2 });
        },
        onTap: function (ctx, pop, px, py) {
          if (pop.mapId(px, py) !== 1) return;
          var changed = false;
          if (!ctx.vars.treeBat[0] && ctx.isEquipped(3)) {
            ctx.vars.treeBat[0] = true; ctx.useItem(3); pop.sprites[0].vis = true; changed = true;
          } else if (!ctx.vars.treeBat[1] && ctx.isEquipped(4)) {
            ctx.vars.treeBat[1] = true; ctx.useItem(4); pop.sprites[1].vis = true; changed = true;
          } else if (!ctx.vars.treeBat[2] && ctx.isEquipped(5)) {
            ctx.vars.treeBat[2] = true; ctx.useItem(5); pop.sprites[2].vis = true; changed = true;
          }
          if (changed) {
            ctx.play('snd_s31_03');
            if (ctx.vars.treeBat[0] && ctx.vars.treeBat[1] && ctx.vars.treeBat[2]) {
              ctx.vars.treeActive = true;
              ctx.setVis(8, true);
              ctx.play('snd_s38_01');
              ctx.after(0.8, function () { ctx.closePopup(); });
            }
          }
        }
      }
    }
  });
})();

// Chapter 7 Stages (Doors & Rooms v1.9.4 — Stages 7-1 through 7-3 + Final Escape)
// Faithfully ported from libMyGame.so disassembly & game_data.js
(function () {
  var DR = window.DR;

  function setSpImg(sp, path) {
    if (!sp) return;
    sp.imgPath = path;
    sp.img = DR.getImg(path);
  }

  function flashButton(ctx, sprite) {
    // A repeat press extends this button's highlight, even across a fast retry.
    var press = sprite.pressId = (sprite.pressId || 0) + 1;
    sprite.vis = true;
    ctx.after(0.12, function () {
      if (sprite.pressId === press) sprite.vis = false;
    });
  }

  // =========================================================================
  // Stage 7-1 (Ch7Stage1Layer): Control Room 1
  // 1. Nametag(1) + Driver(2) -> 7 -> divide -> 8 (code 121013).
  // 2. Touch Terminal (Popup 0): 121013 -> unlocks Monitor 1 (4 shapes -> 48612).
  // 3. Touch Terminal (Popup 0): 48612 -> unlocks Monitor Profile (59837) & dispenses Card(9).
  // 4. Stand (Popup 2) / Door Password (Popup 3): swipe Card(9), enter 59837 -> door opens!
  // =========================================================================
  var S71_P0_BTNS = [
    [129, 170], [201, 170], [273, 170], [345, 170], [417, 170],
    [129, 103], [201, 103], [273, 103], [345, 103], [417, 103]
  ];
  var S71_P0_SIX_X = [182, 226, 269, 311, 355, 397];
  var S71_P0_FIVE_X = [200, 243, 286, 330, 373];
  var S71_P3_BTNS = [
    [178, 209], [257, 209], [335, 209],
    [178, 140], [257, 140], [335, 140],
    [178, 72],  [257, 72],  [335, 72]
  ];
  var S71_P3_DISP_X = [182, 225, 268, 312, 355];

  function s71RenderTouch(ctx, pop) {
    var p = 'Game/Chapter7/S1/R1/';
    var phase = ctx.vars.touchPhase; // 0=need 121013, 1=need 48612, 2=done/card out
    if (pop.get('bg5')) pop.get('bg5').vis = (phase >= 1);
    pop.get('hdr1').vis = (phase === 0);
    pop.get('hdr2').vis = (phase >= 1);
    pop.get('card').vis = (phase >= 2 && !ctx.vars.cardTaken);
    pop.get('passBanner').vis = (ctx.vars.touchBanner === 'pass');
    pop.get('failBanner').vis = (ctx.vars.touchBanner === 'fail');
    var xs = (phase === 0) ? S71_P0_SIX_X : S71_P0_FIVE_X;
    for (var i = 0; i < 6; i++) {
      var sp = pop.get('d' + i);
      if (ctx.vars.touchBanner || phase >= 2 || i >= xs.length || i >= ctx.vars.touchCode.length) {
        sp.vis = false;
      } else {
        sp.vis = true;
        sp.x = xs[i];
        setSpImg(sp, p + 'c7_s1_number_' + ctx.vars.touchCode[i] + '.png');
      }
    }
  }

  function s71RenderDoorPad(ctx, pop) {
    var p = 'Game/Chapter7/S1/R1/';
    pop.get('cover').vis = !ctx.vars.doorCardSwiped;
    pop.get('okBanner').vis = (ctx.vars.doorBanner === 'ok');
    pop.get('failBanner').vis = (ctx.vars.doorBanner === 'fail');
    for (var i = 0; i < 5; i++) {
      var sp = pop.get('d' + i);
      if (!ctx.vars.doorCardSwiped || ctx.vars.doorBanner || i >= ctx.vars.doorCode.length) {
        sp.vis = false;
      } else {
        sp.vis = true;
        setSpImg(sp, p + 'c7_s1_number_' + ctx.vars.doorCode[i] + '.png');
      }
    }
  }

  DR.registerStage('7-1', {
    init: function (ctx) {
      ctx.vars.touchPhase = 0; // 0->1 (121013) ->2 (48612, card out)
      ctx.vars.touchCode = [];
      ctx.vars.touchBanner = null;
      ctx.vars.cardTaken = false;
      ctx.vars.cardInStand = false;
      ctx.vars.doorCardSwiped = false;
      ctx.vars.doorCode = [];
      ctx.vars.doorBanner = null;
      ctx.vars.doorOpen = false;
      // Allow keycard(9) to be used at stand & door keypad
      if (ctx.items[9]) { ctx.items[9].canUse = true; ctx.items[9].keep = 1; }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (ctx.vars.doorOpen) {
          ctx.clearStage();
        } else {
          ctx.play('snd_s7_05');
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 20 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 21 && ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
      if (mapId === 22 && ctx.items[6] && ctx.items[6].state === 0) { ctx.pickupItem(6); return true; }
      if (mapId === 23 && ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
      if (mapId === 24 && ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
      if (mapId === 25 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      return false;
    },
    popups: {
      // Popup 0: Touch Terminal (121013 -> 48612 -> Card 9)
      0: {
        bg: 'Game/Chapter7/S1/R1/c7_s1_touch_2_4.png',
        init: function (ctx, pop) {
          var p = 'Game/Chapter7/S1/R1/';
          ctx.addPopupSprite('bg5', p + 'c7_s1_touch_2_1.png', 0, 0, { vis: ctx.vars.touchPhase >= 1, z: 1 });
          ctx.addPopupSprite('hdr1', p + 'c7_s1_touch_2_2.png', 157, 336, { z: 2 });
          ctx.addPopupSprite('hdr2', p + 'c7_s1_touch_2_3.png', 157, 336, { vis: false, z: 2 });
          for (var b = 0; b < 10; b++) {
            var digit = b; // These ten-key panels start at 0, unlike the nine-key locks.
            ctx.addPopupSprite('btnBg' + b, p + 'c7_s1_button_1.png', S71_P0_BTNS[b][0], S71_P0_BTNS[b][1], { z: 2 });
            ctx.addPopupSprite('btnHi' + b, p + 'c7_s1_button_2.png', S71_P0_BTNS[b][0], S71_P0_BTNS[b][1], { vis: false, z: 2.5 });
            ctx.addPopupSprite('btnNum' + b, p + 'c7_s1_button_number_' + digit + '.png', S71_P0_BTNS[b][0], S71_P0_BTNS[b][1], { z: 3 });
          }
          for (var i = 0; i < 6; i++) {
            ctx.addPopupSprite('d' + i, p + 'c7_s1_number_0.png', S71_P0_SIX_X[i], 264, { vis: false, z: 4 });
          }
          ctx.addPopupSprite('passBanner', p + 'c7_s1_touch_2_pass.png', 67, 267, { vis: false, z: 5 });
          ctx.addPopupSprite('failBanner', p + 'c7_s1_touch_2_fail.png', 67, 267, { vis: false, z: 5 });
          ctx.addPopupSprite('card', p + 'c7_s1_touch_2_card.png', 238, 32, { vis: false, z: 5 });
          s71RenderTouch(ctx, pop);
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (mid === 11 && ctx.vars.touchPhase >= 2 && !ctx.vars.cardTaken) {
            ctx.vars.cardTaken = true;
            ctx.setVis(5, false);
            pop.get('card').vis = false;
            ctx.giveItem(9);
            ctx.play('snd_s33_04');
            return;
          }
          if (ctx.vars.touchPhase >= 2) return;
          if (mid >= 1 && mid <= 10) {
            flashButton(ctx, pop.get('btnHi' + (mid - 1)));
            if (ctx.vars.touchBanner) {
              ctx.vars.touchBanner = null;
              ctx.vars.touchCode = [];
            }
            var dig = mid - 1;
            ctx.vars.touchCode.push(dig);
            ctx.play('snd_s31_09');
            var needLen = (ctx.vars.touchPhase === 0) ? 6 : 5;
            if (ctx.vars.touchCode.length === needLen) {
              var code = ctx.vars.touchCode.join('');
              if (ctx.vars.touchPhase === 0 && code === '121013') {
                ctx.vars.touchPhase = 1;
                ctx.vars.touchCode = [];
                ctx.vars.touchBanner = 'pass';
                ctx.setVis(1, true);
                ctx.play('snd_e13');
                ctx.after(0.8, function () {
                  if (ctx.vars.touchPhase !== 1 || ctx.vars.touchBanner !== 'pass') return;
                  ctx.vars.touchBanner = null;
                  var cp = ctx.getPopup();
                  if (cp && cp.id === 0) s71RenderTouch(ctx, cp);
                });
              } else if (ctx.vars.touchPhase === 1 && code === '48612') {
                ctx.vars.touchPhase = 2;
                ctx.vars.touchCode = [];
                ctx.vars.touchBanner = 'pass';
                ctx.setVis(1, false);
                ctx.setVis(2, true);
                ctx.setVis(5, true);
                ctx.play('snd_e13');
              } else {
                ctx.vars.touchCode = [];
                ctx.vars.touchBanner = 'fail';
                ctx.play('snd_e14');
              }
            }
            s71RenderTouch(ctx, pop);
          }
        }
      },
      // Popup 1: Monitor Display
      1: {
        bg: 'Game/Chapter7/S1/R1/c7_s1_monitor_2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter7/S1/R1/';
          ctx.addPopupSprite('scr1', p + 'c7_s1_monitor_2_2.png', 19, 37, { vis: ctx.vars.touchPhase === 1, z: 2 });
          ctx.addPopupSprite('scr2', p + 'c7_s1_monitor_2_3.png', 19, 37, { vis: ctx.vars.touchPhase >= 2, z: 2 });
        }
      },
      // Popup 2: Card Stand
      2: {
        bg: 'Game/Chapter7/S1/R1/c7_s1_stand_2_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('card', 'Game/Chapter7/S1/R1/c7_s1_stand_2_card.png', 185, 37, { vis: ctx.vars.cardInStand, z: 2 });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.cardInStand && ctx.isEquipped(9)) {
            ctx.vars.cardInStand = true;
            pop.get('card').vis = true;
            ctx.setVis(4, true);
            ctx.play('snd_s33_04');
          }
        }
      },
      // Popup 3: Door Password (Swipe Card 9 -> Enter 59837)
      3: {
        bg: 'Game/Chapter7/S1/R1/c7_s1_password_2_1.png',
        init: function (ctx, pop) {
          var p = 'Game/Chapter7/S1/R1/';
          for (var b = 0; b < 9; b++) {
            ctx.addPopupSprite('btnBg' + b, p + 'c7_s1_button_1.png', S71_P3_BTNS[b][0], S71_P3_BTNS[b][1], { z: 2 });
            ctx.addPopupSprite('btnHi' + b, p + 'c7_s1_button_2.png', S71_P3_BTNS[b][0], S71_P3_BTNS[b][1], { vis: false, z: 2.5 });
            ctx.addPopupSprite('btnNum' + b, p + 'c7_s1_button_number_' + (b + 1) + '.png', S71_P3_BTNS[b][0], S71_P3_BTNS[b][1], { z: 3 });
          }
          for (var i = 0; i < 5; i++) {
            ctx.addPopupSprite('d' + i, p + 'c7_s1_number_0.png', S71_P3_DISP_X[i], 295, { vis: false, z: 4 });
          }
          ctx.addPopupSprite('okBanner', p + 'c7_s1_password_2_success.png', 155, 297, { vis: false, z: 5 });
          ctx.addPopupSprite('failBanner', p + 'c7_s1_password_2_fail.png', 155, 297, { vis: false, z: 5 });
          ctx.addPopupSprite('cover', p + 'c7_s1_password_2_2.png', 147, 24, { vis: !ctx.vars.doorCardSwiped, z: 6 });
          s71RenderDoorPad(ctx, pop);
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.doorOpen) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid === 10 && !ctx.vars.doorCardSwiped && ctx.isEquipped(9)) {
            ctx.vars.doorCardSwiped = true;
            ctx.setVis(3, true);
            ctx.play('snd_s71_03');
            s71RenderDoorPad(ctx, pop);
            return;
          }
          if (!ctx.vars.doorCardSwiped) return;
          if (mid >= 1 && mid <= 9) {
            flashButton(ctx, pop.get('btnHi' + (mid - 1)));
            if (ctx.vars.doorBanner) {
              ctx.vars.doorBanner = null;
              ctx.vars.doorCode = [];
            }
            ctx.vars.doorCode.push(mid);
            ctx.play('snd_s31_09');
            if (ctx.vars.doorCode.length === 5) {
              if (ctx.vars.doorCode.join('') === '59837') {
                ctx.vars.doorOpen = true;
                ctx.unlocked = true;
                ctx.vars.doorBanner = 'ok';
                ctx.setVis(0, true);
                ctx.play('snd_e13');
                ctx.play('snd_e03');
                ctx.play('snd_s71_02');
                ctx.play('snd_s71_01');
              } else {
                ctx.vars.doorCode = [];
                ctx.vars.doorBanner = 'fail';
                ctx.play('snd_e14');
              }
            }
            s71RenderDoorPad(ctx, pop);
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 7-2 (Ch7Stage2Layer): Control Room 2
  // 1. Touch 1 (Popup 1): 14756 -> Monitor 1 switches to 4-2 O/X Maze.
  // 2. Safe (Popup 4): 15-step path [2,3,3,2,2,1,2,2,3,3,4,3,3,2,2] -> Card(3).
  // 3. Touch 2 (Popup 3): insert Card(3) -> Monitor 2 shows OPEN (T=2).
  // 4. Hammer(2) -> break glass at Fire Extinguisher(mapId 7) -> item 5 -> divide -> 6, 7 (Serial 860804).
  // 5. Door Password (Popup 5): Serial 860804 -> Password 7958 -> door opens!
  // =========================================================================
  var S72_P1_BTNS = [
    [62, 192], [125, 192], [188, 192],
    [62, 132], [125, 132], [188, 132],
    [62, 72],  [125, 72],  [188, 72]
  ];
  var S72_P1_DISP_X = [55, 99, 142, 185, 228];
  var S72_P4_ANS = [2, 3, 3, 2, 2, 1, 2, 2, 3, 3, 4, 3, 3, 2, 2];
  var S72_P4_LEDS = [
    [259, 218], [259, 192], [259, 167], [259, 141], [259, 116],
    [296, 218], [296, 192], [296, 167], [296, 141], [296, 116],
    [332, 218], [332, 192], [332, 167], [332, 141], [332, 116]
  ];
  var S72_P5_BTNS = [
    [129, 140], [201, 140], [273, 140], [345, 140], [417, 140],
    [129, 73],  [201, 73],  [273, 73],  [345, 73],  [417, 73]
  ];
  var S72_P5_SIX_X = [182, 226, 269, 311, 355, 397];
  var S72_P5_FOUR_X = [225, 268, 312, 354];

  function s72RenderP1(ctx, pop) {
    var p1 = 'Game/Chapter7/S1/R1/';
    pop.get('okBanner').vis = (ctx.vars.t1Banner === 'ok');
    pop.get('failBanner').vis = (ctx.vars.t1Banner === 'fail');
    for (var i = 0; i < 5; i++) {
      var sp = pop.get('d' + i);
      if (ctx.vars.t1Banner || ctx.vars.t1Solved || i >= ctx.vars.t1Code.length) {
        sp.vis = false;
      } else {
        sp.vis = true;
        setSpImg(sp, p1 + 'c7_s1_number_' + ctx.vars.t1Code[i] + '.png');
      }
    }
  }

  function s72RenderP5(ctx, pop) {
    var p1 = 'Game/Chapter7/S1/R1/';
    var phase = ctx.vars.doorPhase; // 0=need 860804, 1=need 7958, 2=unlocked
    pop.get('hdr1').vis = (phase === 0);
    pop.get('hdr2').vis = (phase >= 1);
    pop.get('pass6').vis = (ctx.vars.doorBanner === 'pass6');
    pop.get('fail6').vis = (ctx.vars.doorBanner === 'fail6');
    pop.get('pass4').vis = (ctx.vars.doorBanner === 'pass4');
    pop.get('fail4').vis = (ctx.vars.doorBanner === 'fail4');
    var xs = (phase === 0) ? S72_P5_SIX_X : S72_P5_FOUR_X;
    for (var i = 0; i < 6; i++) {
      var sp = pop.get('d' + i);
      if (ctx.vars.doorBanner || phase >= 2 || i >= xs.length || i >= ctx.vars.doorCode.length) {
        sp.vis = false;
      } else {
        sp.vis = true;
        sp.x = xs[i];
        setSpImg(sp, p1 + 'c7_s1_number_' + ctx.vars.doorCode[i] + '.png');
      }
    }
  }

  DR.registerStage('7-2', {
    init: function (ctx) {
      ctx.vars.fireBurning = true; // objs[1] animated burning flame over hint paper item[1]
      ctx.vars.fireTimer = 0;
      ctx.vars.fireFrame = 0;
      ctx.vars.fireBroken = false;
      ctx.vars.fireTaken = false;
      ctx.vars.t1Code = [];
      ctx.vars.t1Banner = null;
      ctx.vars.t1Solved = false;
      ctx.vars.safeStep = 0;
      ctx.vars.safeOpen = false;
      ctx.vars.cardTaken = false;
      ctx.vars.cardInserted = false;
      ctx.vars.doorPhase = 0; // 0=860804, 1=7958, 2=open
      ctx.vars.doorCode = [];
      ctx.vars.doorBanner = null;
      ctx.vars.doorOpen = false;
      if (ctx.items[2]) { ctx.items[2].canUse = true; ctx.items[2].keep = 1; }
      // Native Ch7Stage2Layer::createObj (0x395cc2): objs[1] (burning fire) at z=3 above world items, animated 1..3 @ 0.5s
      if (ctx.objs[1]) ctx.objs[1].z = 35;
      ctx.hideWorldItem(1);
      // Ch7Stage2Layer::init starts ambient fire BGM loop
      ctx.playBgm('snd_s72_03');
    },
    onUpdate: function (ctx, dt) {
      if (ctx.vars.fireBurning) {
        ctx.vars.fireTimer += dt;
        if (ctx.vars.fireTimer >= 0.5) {
          ctx.vars.fireTimer -= 0.5;
          ctx.vars.fireFrame = (ctx.vars.fireFrame + 1) % 3;
          ctx.setObjImg(1, 'Game/Chapter7/S2/R1/c7_s2_hint_' + (ctx.vars.fireFrame + 1) + '.png');
        }
      }
    },
    onExit: function (ctx) {
      ctx.stopBgm();
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (ctx.vars.doorOpen) {
          ctx.clearStage();
        } else {
          ctx.play('snd_s35_03');
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 7) {
        // Native Ch7Stage2Layer::onTouchEnded (0x3955d0..0x39563c):
        // 1st tap w/ Hammer(2): break glass -> objs[2] (broken glass + extinguisher) + snd_s72_02
        // 2nd tap: pickup extinguisher(5) -> objs[3] (empty cabinet overlay, keeping glass shards on floor)
        if (!ctx.vars.fireBroken) {
          if (ctx.isEquipped(2)) {
            ctx.vars.fireBroken = true;
            ctx.setVis(2, true);
            ctx.play('snd_s72_02');
          }
          return true;
        }
        if (!ctx.vars.fireTaken) {
          ctx.vars.fireTaken = true;
          ctx.setVis(3, true);
          ctx.giveItem(5);
        }
        return true;
      }
      if (mapId === 8) {
        // Native Ch7Stage2Layer::onTouchEnded (0x395402..0x395466):
        // Equip Fire Extinguisher (item 6 from dividing item 5) to put out burning paper (objs[1]), stop fire BGM, reveal hint paper (item 1)
        if (ctx.vars.fireBurning) {
          if (ctx.isEquipped(6)) {
            ctx.useItem(6);
            ctx.vars.fireBurning = false;
            ctx.setVis(1, false);
            ctx.showWorldItem(1);
            ctx.stopBgm();
            ctx.play('snd_s72_01');
          }
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
        }
        return true;
      }
      if (mapId === 9) { ctx.play('snd_e12'); ctx.openPopup(5); return true; }
      if (mapId === 20 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      return false;
    },
    popups: {
      // Popup 0: Monitor 1 (Ambulance 3-1 -> O/X Maze 4-2)
      0: {
        bg: 'Game/Chapter7/S2/R1/c7_s2_monitor1_2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter7/S2/R1/';
          ctx.addPopupSprite('m1', p + 'c7_s2_monitor1_2_2.png', 50, 140, { vis: !ctx.vars.t1Solved, z: 2 });
          ctx.addPopupSprite('m2', p + 'c7_s2_monitor1_2_3.png', 50, 140, { vis: ctx.vars.t1Solved, z: 2 });
        }
      },
      // Popup 1: Touch 1 Keypad (14756)
      1: {
        bg: 'Game/Chapter7/S2/R1/c7_s2_touch1_1.png',
        init: function (ctx, pop) {
          var p1 = 'Game/Chapter7/S1/R1/';
          for (var b = 0; b < 9; b++) {
            ctx.addPopupSprite('btnBg' + b, p1 + 'c7_s1_button_1.png', S72_P1_BTNS[b][0], S72_P1_BTNS[b][1], { z: 2 });
            ctx.addPopupSprite('btnHi' + b, p1 + 'c7_s1_button_2.png', S72_P1_BTNS[b][0], S72_P1_BTNS[b][1], { vis: false, z: 2.5 });
            ctx.addPopupSprite('btnNum' + b, p1 + 'c7_s1_button_number_' + (b + 1) + '.png', S72_P1_BTNS[b][0], S72_P1_BTNS[b][1], { z: 3 });
          }
          for (var i = 0; i < 5; i++) {
            ctx.addPopupSprite('d' + i, p1 + 'c7_s1_number_0.png', S72_P1_DISP_X[i], 277, { vis: false, z: 4 });
          }
          ctx.addPopupSprite('okBanner', p1 + 'c7_s1_password_2_success.png', 25, 279, { vis: false, z: 5 });
          ctx.addPopupSprite('failBanner', p1 + 'c7_s1_password_2_fail.png', 25, 279, { vis: false, z: 5 });
          s72RenderP1(ctx, pop);
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.t1Solved) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 9) {
            flashButton(ctx, pop.get('btnHi' + (mid - 1)));
            if (ctx.vars.t1Banner) {
              ctx.vars.t1Banner = null;
              ctx.vars.t1Code = [];
            }
            ctx.vars.t1Code.push(mid);
            ctx.play('snd_s31_09');
            if (ctx.vars.t1Code.length === 5) {
              if (ctx.vars.t1Code.join('') === '14756') {
                ctx.vars.t1Solved = true;
                ctx.vars.t1Banner = 'ok';
                ctx.setVis(4, false);
                ctx.setVis(5, true);
                ctx.play('snd_e13');
              } else {
                ctx.vars.t1Code = [];
                ctx.vars.t1Banner = 'fail';
                ctx.play('snd_e14');
              }
            }
            s72RenderP1(ctx, pop);
          }
        }
      },
      // Popup 2: Monitor 2 (CANNOT CONNECT -> OPEN T=2)
      2: {
        bg: 'Game/Chapter7/S2/R1/c7_s2_monitor2_2_2.png',
        init: function (ctx) {
          ctx.addPopupSprite('connected', 'Game/Chapter7/S2/R1/c7_s2_monitor2_2_1.png', 0, 0, { vis: ctx.vars.cardInserted, z: 2 });
        }
      },
      // Popup 3: Touch 2 Card Slot
      3: {
        bg: 'Game/Chapter7/S2/R1/c7_s2_touch2_2_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('card', 'Game/Chapter7/S1/R1/c7_s1_touch_2_card.png', 240, 29, { vis: ctx.vars.cardInserted, z: 2 });
          ctx.addPopupSprite('ok', 'Game/Chapter7/S1/R1/c7_s1_password_2_success.png', 175, 163, { vis: ctx.vars.cardInserted, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.cardInserted && (mid === 1 || py < 120) && ctx.isEquipped(3)) {
            ctx.useItem(3);
            ctx.vars.cardInserted = true;
            pop.get('card').vis = true;
            pop.get('ok').vis = true;
            ctx.setVis(6, true);
            ctx.play('snd_e13');
          }
        }
      },
      // Popup 4: Safe (15-step O/X directional path -> Card 3)
      4: {
        bg: 'Game/Chapter7/S2/R1/c7_s2_safe_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter7/S2/R1/';
          ctx.addPopupSprite('btn1', p + 'c7_s2_safe_button_1.png', 247, 272, { vis: false, z: 3 });
          ctx.addPopupSprite('btn2', p + 'c7_s2_safe_button_2.png', 400, 119, { vis: false, z: 3 });
          ctx.addPopupSprite('btn3', p + 'c7_s2_safe_button_3.png', 247, 25, { vis: false, z: 3 });
          ctx.addPopupSprite('btn4', p + 'c7_s2_safe_button_4.png', 151, 119, { vis: false, z: 3 });
          ctx.addPopupSprite('cover', p + 'c7_s2_safe_2.png', 118, 0, { vis: !ctx.vars.safeOpen, z: 2 });
          ctx.addPopupSprite('card', p + 'c7_s2_safe_card.png', 209, 105, { vis: ctx.vars.safeOpen && !ctx.vars.cardTaken, z: 1 });
          for (var i = 0; i < 15; i++) {
            var on = i < ctx.vars.safeStep;
            ctx.addPopupSprite('led' + i, p + 'c7_s2_safe_3.png',
              S72_P4_LEDS[i][0], S72_P4_LEDS[i][1], { vis: !ctx.vars.safeOpen && on, z: 3 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          var p = 'Game/Chapter7/S2/R1/';
          var mid = ctx.popupMapAt(px, py);
          if (ctx.vars.safeOpen) {
            if (!ctx.vars.cardTaken && mid === 5) {
              ctx.vars.cardTaken = true;
              pop.get('card').vis = false;
              ctx.giveItem(3);
            }
            return;
          }
          if (mid >= 1 && mid <= 4) {
            flashButton(ctx, pop.get('btn' + mid));
            if (pop.vars.errorFlash) pop.vars.errorFlash();
            if (mid === S72_P4_ANS[ctx.vars.safeStep]) {
              var lsp = pop.get('led' + ctx.vars.safeStep);
              setSpImg(lsp, p + 'c7_s2_safe_3.png');
              lsp.vis = true;
              ctx.vars.safeStep++;
              ctx.play('snd_s31_09');
              if (ctx.vars.safeStep >= S72_P4_ANS.length) {
                ctx.vars.safeOpen = true;
                for (var b = 1; b <= 4; b++) pop.get('btn' + b).vis = false;
                for (var k = 0; k < 15; k++) pop.get('led' + k).vis = false;
                pop.get('cover').vis = false;
                pop.get('card').vis = true;
                ctx.play('snd_s71_03');
              }
            } else {
              ctx.vars.safeStep = 0;
              for (var r = 0; r < 15; r++) {
                var rsp = pop.get('led' + r);
                setSpImg(rsp, p + 'c7_s2_safe_4.png');
                rsp.vis = true;
              }
              ctx.play('snd_e14');
              // Stop the red flash before accepting the next direction. Its
              // timer must never clear green LEDs earned on another attempt.
              function clearError() {
                if (pop.vars.errorFlash !== clearError) return;
                pop.vars.errorFlash = null;
                for (var rr = 0; rr < 15; rr++) pop.get('led' + rr).vis = false;
              }
              pop.vars.errorFlash = clearError;
              ctx.after(0.45, clearError);
            }
          }
        }
      },
      // Popup 5: Door Password (Serial 860804 -> Password 7958)
      5: {
        bg: 'Game/Chapter7/S2/R1/c7_s2_password_1.png',
        init: function (ctx, pop) {
          var p1 = 'Game/Chapter7/S1/R1/';
          var p2 = 'Game/Chapter7/S2/R1/';
          ctx.addPopupSprite('hdr1', p2 + 'c7_s2_password_2.png', 132, 225, { z: 2 });
          ctx.addPopupSprite('hdr2', p2 + 'c7_s2_password_3.png', 132, 225, { vis: false, z: 2 });
          for (var b = 0; b < 10; b++) {
            var digit = b; // These ten-key panels start at 0, unlike the nine-key locks.
            ctx.addPopupSprite('btnBg' + b, p1 + 'c7_s1_button_1.png', S72_P5_BTNS[b][0], S72_P5_BTNS[b][1], { z: 2 });
            ctx.addPopupSprite('btnHi' + b, p1 + 'c7_s1_button_2.png', S72_P5_BTNS[b][0], S72_P5_BTNS[b][1], { vis: false, z: 2.5 });
            ctx.addPopupSprite('btnNum' + b, p1 + 'c7_s1_button_number_' + digit + '.png', S72_P5_BTNS[b][0], S72_P5_BTNS[b][1], { z: 3 });
          }
          for (var i = 0; i < 6; i++) {
            ctx.addPopupSprite('d' + i, p1 + 'c7_s1_number_0.png', S72_P5_SIX_X[i], 235, { vis: false, z: 4 });
          }
          ctx.addPopupSprite('pass6', p1 + 'c7_s1_touch_2_pass.png', 67, 237, { vis: false, z: 5 });
          ctx.addPopupSprite('fail6', p1 + 'c7_s1_touch_2_fail.png', 67, 237, { vis: false, z: 5 });
          ctx.addPopupSprite('pass4', p1 + 'c7_s1_password_2_success.png', 170, 237, { vis: false, z: 5 });
          ctx.addPopupSprite('fail4', p1 + 'c7_s1_password_2_fail.png', 170, 237, { vis: false, z: 5 });
          s72RenderP5(ctx, pop);
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.doorPhase >= 2) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 10) {
            flashButton(ctx, pop.get('btnHi' + (mid - 1)));
            if (ctx.vars.doorBanner) {
              ctx.vars.doorBanner = null;
              ctx.vars.doorCode = [];
            }
            var dig = mid - 1;
            ctx.vars.doorCode.push(dig);
            ctx.play('snd_s31_09');
            var needLen = (ctx.vars.doorPhase === 0) ? 6 : 4;
            if (ctx.vars.doorCode.length === needLen) {
              var code = ctx.vars.doorCode.join('');
              if (ctx.vars.doorPhase === 0 && code === '860804') {
                ctx.vars.doorPhase = 1;
                ctx.vars.doorCode = [];
                ctx.vars.doorBanner = 'pass6';
                ctx.play('snd_e13');
                ctx.after(0.8, function () {
                  if (ctx.vars.doorPhase !== 1 || ctx.vars.doorBanner !== 'pass6') return;
                  ctx.vars.doorBanner = null;
                  var cp = ctx.getPopup();
                  if (cp && cp.id === 5) s72RenderP5(ctx, cp);
                });
              } else if (ctx.vars.doorPhase === 1 && code === '7958') {
                ctx.vars.doorPhase = 2;
                ctx.vars.doorOpen = true;
                ctx.unlocked = true;
                ctx.vars.doorCode = [];
                ctx.vars.doorBanner = 'pass4';
                ctx.setVis(0, false);
                ctx.play('snd_e13');
                ctx.play('snd_e03');
                ctx.play('snd_s71_01');
              } else {
                ctx.vars.doorCode = [];
                ctx.vars.doorBanner = (ctx.vars.doorPhase === 0) ? 'fail6' : 'fail4';
                ctx.play('snd_e14');
              }
            }
            s72RenderP5(ctx, pop);
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 7-3 (Ch7Stage3Layer): Final Server Room -> Game Ending!
  // 1. Monitor (Popup 0): scrollable 2039px story/clue log (c7_s3_moniter_2.png).
  // 2. Final Password (Popup 1): QWERTY keyboard, 17-letter cipher:
  //    [14, 25, 20, 34, 27, 15, 18, 16, 18, 13, 19, 28, 20, 15, 17, 34, 24]
  //    -> Opens Final Exit Door -> Clear triggers GameEndingLayer!
  // =========================================================================
  var S73_ANS = [14, 25, 20, 34, 27, 15, 18, 16, 18, 13, 19, 28, 20, 15, 17, 34, 24];
  var S73_DISP_X = [18, 45, 72, 99, 127, 180, 207, 234, 316, 342, 396, 423, 450, 478, 505, 532, 558];
  // 37 keyboard buttons (1..36 = 1-0, Q-P, A-L, Z-M; 37 = Backspace)
  var S73_KEYS = [
    [4, 193, 56, 56], [64, 193, 56, 56], [124, 193, 56, 56], [184, 193, 56, 56], [244, 193, 56, 56],
    [304, 193, 56, 56], [364, 193, 56, 56], [424, 193, 56, 56], [484, 193, 56, 56], [544, 193, 56, 56],
    [4, 133, 56, 56], [64, 133, 56, 56], [124, 133, 56, 56], [184, 133, 56, 56], [244, 133, 56, 56],
    [304, 133, 56, 56], [364, 133, 56, 56], [424, 133, 56, 56], [484, 133, 56, 56], [544, 133, 56, 56],
    [31, 73, 56, 56], [91, 73, 56, 56], [151, 73, 56, 56], [211, 73, 56, 56], [271, 73, 56, 56],
    [331, 73, 56, 56], [391, 73, 56, 56], [451, 73, 56, 56], [511, 73, 56, 56],
    [61, 11, 56, 56], [121, 11, 56, 56], [181, 11, 56, 56], [241, 11, 56, 56], [301, 11, 56, 56],
    [361, 11, 56, 56], [421, 11, 56, 56], [480, 10, 114, 58]
  ];

  function s73RenderPad(ctx, pop) {
    var p = 'Game/Chapter7/S3/R1/';
    pop.get('okBanner').vis = (ctx.vars.banner === 'ok');
    pop.get('failBanner').vis = (ctx.vars.banner === 'fail');
    for (var i = 0; i < 17; i++) {
      var sp = pop.get('c' + i);
      if (ctx.vars.banner || i >= ctx.vars.chars.length) {
        sp.vis = false;
      } else {
        sp.vis = true;
        setSpImg(sp, p + 'c7_s3_password_num_' + ctx.vars.chars[i] + '.png');
      }
    }
  }

  DR.registerStage('7-3', {
    init: function (ctx) {
      ctx.vars.scrollY = 0; // 0..1720px scroll offset in monitor log
      ctx.vars.chars = [];
      ctx.vars.banner = null;
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (ctx.vars.doorOpen) {
          ctx.clearStage();
        } else {
          ctx.play('snd_s35_03');
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      return false;
    },
    popups: {
      // Popup 0: Scrollable Story Terminal (c7_s3_moniter_2.png, 428x2039)
      0: {
        bg: 'Game/Chapter7/S3/R1/c7_s3_moniter_1.png',
        onRender: function (ctx, pop, g) {
          var logImg = DR.getImg('Game/Chapter7/S3/R1/c7_s3_moniter_2.png');
          if (!logImg || !logImg.complete || !logImg.naturalWidth) return;
          var vx = 86, vy = 16, vw = 428, vh = 368;
          g.save();
          g.beginPath();
          g.rect(vx, vy, vw, vh);
          g.clip();
          g.drawImage(logImg, vx, vy - ctx.vars.scrollY, DR.logicalW(logImg), DR.logicalH(logImg));
          g.restore();
        },
        onMove: function (ctx, pop, px, py, dx, dyCocos) {
          ctx.vars.scrollY = Math.max(0, Math.min(2039 - 320, ctx.vars.scrollY + dyCocos));
        },
        onTap: function (ctx, pop, px, py) {
          if (py < 200) {
            ctx.vars.scrollY = Math.min(2039 - 320, ctx.vars.scrollY + 260);
          } else {
            ctx.vars.scrollY = Math.max(0, ctx.vars.scrollY - 260);
          }
          ctx.play('snd_s31_09');
        }
      },
      // Popup 1: Final 17-Char QWERTY Password
      1: {
        bg: 'Game/Chapter7/S3/R1/c7_s3_password_1.png',
        init: function (ctx, pop) {
          var p3 = 'Game/Chapter7/S3/R1/';
          var p1 = 'Game/Chapter7/S1/R1/';
          for (var i = 0; i < 17; i++) {
            ctx.addPopupSprite('c' + i, p3 + 'c7_s3_password_num_1.png', S73_DISP_X[i], 285, { vis: false, z: 2 });
          }
          ctx.addPopupSprite('okBanner', p1 + 'c7_s1_password_2_success.png', 174, 281, { vis: false, z: 4 });
          ctx.addPopupSprite('failBanner', p1 + 'c7_s1_password_2_fail.png', 174, 281, { vis: false, z: 4 });
          s73RenderPad(ctx, pop);
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.doorOpen) return;
          var keyId = 0;
          for (var i = 0; i < S73_KEYS.length; i++) {
            var k = S73_KEYS[i];
            if (px >= k[0] && px <= k[0] + k[2] && py >= k[1] && py <= k[1] + k[3]) {
              keyId = i + 1;
              break;
            }
          }
          if (!keyId) return;
          if (keyId === 37) {
            // Backspace
            if (ctx.vars.banner) {
              ctx.vars.banner = null;
              ctx.vars.chars = [];
            } else {
              ctx.vars.chars.pop();
            }
            ctx.play('snd_s34_04');
            s73RenderPad(ctx, pop);
            return;
          }
          if (ctx.vars.banner) {
            ctx.vars.banner = null;
            ctx.vars.chars = [];
          }
          ctx.vars.chars.push(keyId);
          ctx.play('snd_s31_09');
          if (ctx.vars.chars.length === 17) {
            var ok = true;
            for (var j = 0; j < 17; j++) {
              if (ctx.vars.chars[j] !== S73_ANS[j]) { ok = false; break; }
            }
            if (ok) {
              ctx.vars.doorOpen = true;
              ctx.unlocked = true;
              ctx.vars.banner = 'ok';
              ctx.setVis(0, false);
              ctx.setVis(1, true);
              ctx.play('snd_e13');
              ctx.play('snd_e03');
              ctx.play('snd_s71_01');
            } else {
              ctx.vars.chars = [];
              ctx.vars.banner = 'fail';
              ctx.play('snd_e14');
            }
          }
          s73RenderPad(ctx, pop);
        }
      }
    }
  });
})();

// Chapter 6 Stages (Doors & Rooms v1.9.4 — Stages 6-1 through 6-10)
// Faithfully ported from libMyGame.so disassembly & game_data.js
(function () {
  var DR = window.DR;

  function hitRect(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  function setSpImg(sp, path) {
    if (!sp) return;
    sp.imgPath = path;
    sp.img = DR.getImg(path);
  }

  // =========================================================================
  // Stage 6-1 (Ch6Stage1Layer): Dartboard Room (Red=27, Yellow=16, Green=50 -> 5286)
  // =========================================================================
  var S61_P3_NUM = [
    [183, 185], [253, 185], [324, 185], [394, 185]
  ];
  var S61_ANS = [5, 2, 8, 6];

  DR.registerStage('6-1', {
    init: function (ctx) {
      ctx.vars.curtainOpen = false;
      ctx.vars.potDug = false;
      ctx.vars.leverTaken = false;
      ctx.vars.leverInstalled = false;
      ctx.vars.leverPulled = false;
      ctx.vars.boxOpen = false;
      ctx.vars.keyTaken = false;
      ctx.vars.digits = [0, 0, 0, 0];
      ctx.vars.doorUnlocked = false;
      ctx.vars.doorOpen = false;
      ctx.setVis(5, false);
      ctx.setVis(6, false);
      ctx.hideWorldItem(1);
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.doorUnlocked) {
          if (ctx.isEquipped(4)) {
            ctx.useItem(4);
            ctx.vars.doorUnlocked = true;
            ctx.unlocked = true;
            ctx.play('snd_e03');
          } else {
            ctx.play('snd_s35_03');
          }
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(1, false);
          ctx.setVis(2, true);
          ctx.play('snd_s31_08');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2 || mapId === 3) {
        if (!ctx.vars.curtainOpen) {
          ctx.vars.curtainOpen = true;
          ctx.setVis(3, false);
          ctx.setVis(4, true);
          ctx.showWorldItem(1);
          ctx.play('snd_s34_01');
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 6 || mapId === 7) {
        if (ctx.vars.leverPulled) { ctx.play('snd_e12'); ctx.openPopup(3); }
        return true;
      }
      if (mapId === 8) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 9 && ctx.items[2] && ctx.items[2].state === 0) {
        ctx.pickupItem(2);
        return true;
      }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter6/S1/R1/c6_s1_flowerpot_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S1/R1/';
          ctx.addPopupSprite('soil', p + 'c6_s1_flowerpot_2.png', 78, 80, { vis: !ctx.vars.potDug, z: 2 });
          ctx.addPopupSprite('lever', p + 'c6_s1_flowerpot_lever.png', 78, 80, { vis: ctx.vars.potDug && !ctx.vars.leverTaken, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.potDug) {
            if ((mid === 1 || mid === 2) && ctx.isEquipped(1)) {
              ctx.useItem(1);
              ctx.vars.potDug = true;
              pop.get('soil').vis = false;
              pop.get('lever').vis = true;
              ctx.play('snd_s47_01');
            }
          } else if (!ctx.vars.leverTaken && (mid === 1 || mid === 2)) {
            ctx.vars.leverTaken = true;
            pop.get('lever').vis = false;
            ctx.giveItem(3);
          }
        }
      },
      1: {
        bg: 'Game/Chapter6/S1/R1/c6_s1_dart.png'
      },
      2: {
        bg: 'Game/Chapter6/S1/R1/c6_s1_lever2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S1/R1/';
          ctx.addPopupSprite('up', p + 'c6_s1_lever2_2.png', 233, 180, { vis: ctx.vars.leverInstalled && !ctx.vars.leverPulled, z: 2 });
          ctx.addPopupSprite('down', p + 'c6_s1_lever2_3.png', 233, 0, { vis: ctx.vars.leverPulled, z: 2 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.leverInstalled) {
            if ((mid === 1 || mid === 2) && ctx.isEquipped(3)) {
              ctx.useItem(3);
              ctx.vars.leverInstalled = true;
              pop.get('up').vis = true;
              ctx.setVis(9, true);
              ctx.play('snd_s43_02');
            }
          } else if (!ctx.vars.leverPulled && (mid === 1 || mid === 2)) {
            ctx.vars.leverPulled = true;
            pop.get('up').vis = false;
            pop.get('down').vis = true;
            ctx.setVis(9, false);
            ctx.setVis(10, true);
            ctx.setVis(7, false);
            ctx.setVis(8, true);
            ctx.setVis(5, true);
            ctx.play('snd_s23_03');
            ctx.play('snd_s31_01');
          }
        }
      },
      3: {
        bg: 'Game/Chapter6/S1/R1/c6_s1_box2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S1/R1/';
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d' + i, p + 'c6_s1_box2_number_' + ctx.vars.digits[i] + '.png',
              S61_P3_NUM[i][0], S61_P3_NUM[i][1], { vis: !ctx.vars.boxOpen, z: 2 });
          }
          ctx.addPopupSprite('closed', p + 'c6_s1_box2_2.png', 54, 77, { vis: !ctx.vars.boxOpen, z: 1 });
          ctx.addPopupSprite('lid', p + 'c6_s1_box2_3.png', 67, 330, { vis: ctx.vars.boxOpen, z: 4 });
          ctx.addPopupSprite('key', p + 'c6_s1_box2_key.png', 250, 109, { vis: ctx.vars.boxOpen && !ctx.vars.keyTaken, z: 5 });
        },
        onTap: function (ctx, pop, px, py) {
          var p = 'Game/Chapter6/S1/R1/';
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.boxOpen) {
            if (mid >= 1 && mid <= 4) {
              var idx = mid - 1;
              ctx.vars.digits[idx] = (ctx.vars.digits[idx] + 1) % 10;
              setSpImg(pop.get('d' + idx), p + 'c6_s1_box2_number_' + ctx.vars.digits[idx] + '.png');
              ctx.play('snd_s26_01');
            } else if (mid === 5) {
              var ok = true;
              for (var k = 0; k < 4; k++) {
                if (ctx.vars.digits[k] !== S61_ANS[k]) { ok = false; break; }
              }
              if (ok) {
                ctx.vars.boxOpen = true;
                for (var j = 0; j < 4; j++) pop.get('d' + j).vis = false;
                pop.get('closed').vis = false;
                pop.get('lid').vis = true;
                pop.get('key').vis = true;
                ctx.setVis(5, false);
                ctx.setVis(6, true);
                ctx.play('snd_e03');
              } else {
                ctx.play('snd_s26_01');
              }
            }
          } else if (!ctx.vars.keyTaken && hitRect(px, py, 180, 60, 240, 180)) {
            ctx.vars.keyTaken = true;
            pop.get('key').vis = false;
            ctx.giveItem(4);
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-2 (Ch6Stage2Layer): Kitchen — Frozen Fish, Stove & Jan 17 Tile
  // =========================================================================
  // 0x371c1e / 0x371cda test room object 12 for BOTH versions of the pot.
  // The four lever3 sprites are the contents. Crossfade 5 -> 6 -> 7 over
  // two one-second intervals, then replace the fish with water on pickup.
  function syncStove(ctx, pop) {
    var v = ctx.vars, on = v.stoveOn, pot = v.potOnStove;
    ctx.setVis(12, pot);
    ctx.setVis(13, pot && !v.fishTaken);
    ctx.setVis(14, v.fishTaken);
    ctx.setVis(15, on);
    if (!pop || pop.id !== 1) return;
    pop.get('knobOff').vis = !on;
    pop.get('knobOn').vis = on;
    pop.get('flame').vis = on;
    pop.get('potOff').vis = pot && !on;
    pop.get('potOn').vis = pot && on;
    var t = v.cookTimer;
    var alpha = [Math.max(0, 1 - t), 1 - Math.abs(1 - t), Math.max(0, t - 1)];
    for (var i = 0; i < 3; i++) {
      var fish = pop.get('fish' + i);
      fish.vis = pot && !v.fishTaken && alpha[i] > 0;
      fish.opacity = alpha[i];
    }
    pop.get('water').vis = v.fishTaken;
  }

  DR.registerStage('6-2', {
    init: function (ctx) {
      ctx.vars.pipeConnected = false;
      ctx.vars.fridgeOpen = false;
      ctx.vars.cupboardOpen = false;
      ctx.vars.drawerOpen = false;
      ctx.vars.boxOpen = false;
      ctx.vars.stoveOn = false;
      ctx.vars.potOnStove = false;
      ctx.vars.fishCooked = false;
      ctx.vars.fishTaken = false;
      ctx.vars.tilePulled = false;
      ctx.vars.doorUnlocked = false;
      ctx.vars.doorOpen = false;
      ctx.vars.cookTimer = 0;
      // Native Ch6Stage2Layer::createObj (0x36fc2c) places burner flame objs[15] at z=0 behind pot/fish (z=1)
      if (ctx.objs[15]) ctx.objs[15].z = 9;
      [1, 2, 3, 4, 5].forEach(function (id) { ctx.hideWorldItem(id); });
    },
    onUpdate: function (ctx, dt) {
      var v = ctx.vars;
      if (v.stoveOn && v.potOnStove && !v.fishCooked) {
        v.cookTimer = Math.min(2, v.cookTimer + dt);
        if (v.cookTimer >= 2) {
          v.fishCooked = true;
          ctx.play('snd_e03');
        }
        syncStove(ctx, ctx.getPopup());
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.doorUnlocked) {
          if (ctx.isEquipped(4)) {
            ctx.useItem(4);
            ctx.vars.doorUnlocked = true;
            ctx.unlocked = true;
            ctx.play('snd_e03');
          } else {
            ctx.play('snd_s35_03');
          }
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(1, false);
          ctx.setVis(2, true);
          ctx.play('snd_s31_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 4 || mapId === 23) {
        if (!ctx.vars.boxOpen) {
          if (ctx.isEquipped(8)) {
            ctx.useItem(8);
            ctx.vars.boxOpen = true;
            ctx.setVis(10, false);
            ctx.setVis(11, true);
            ctx.showWorldItem(3);
            ctx.play('snd_s31_05');
          } else {
            ctx.play('snd_s35_03');
          }
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 5 || mapId === 24) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(3, true);
          ctx.showWorldItem(2);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
        return true;
      }
      if (mapId === 6 || mapId === 22) {
        if (!ctx.vars.fridgeOpen) {
          ctx.vars.fridgeOpen = true;
          ctx.setVis(5, false);
          ctx.setVis(6, true);
          ctx.showWorldItem(5);
          ctx.play('snd_s55_04');
          return true;
        }
        if (ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
        return true;
      }
      if (mapId === 8 || mapId === 25) {
        if (!ctx.vars.cupboardOpen) {
          ctx.vars.cupboardOpen = true;
          ctx.setVis(8, false);
          ctx.setVis(9, true);
          ctx.showWorldItem(1);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
        return true;
      }
      if (mapId === 9) {
        if (!ctx.vars.pipeConnected && ctx.isEquipped(6)) {
          ctx.useItem(6);
          ctx.vars.pipeConnected = true;
          ctx.setVis(7, true);
          ctx.play('snd_s34_02');
        }
        return true;
      }
      if (mapId === 10) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 7 || mapId === 20) {
        if (!ctx.vars.tilePulled) {
          if (ctx.isEquipped(3)) {
            ctx.useItem(3);
            ctx.vars.tilePulled = true;
            ctx.setVis(4, true);
            ctx.showWorldItem(4);
            ctx.play('snd_s34_02');
          }
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
        return true;
      }
      if (mapId === 21 && ctx.items[6] && ctx.items[6].state === 0) {
        ctx.pickupItem(6);
        return true;
      }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter6/S2/R1/c6_s2_popup_calender.png' },
      1: {
        bg: 'Game/Chapter6/S2/R1/c6_s2_popup_gasrange_bg.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S2/R1/';
          ctx.addPopupSprite('knobOff', p + 'c6_s2_popup_gasrange_lever1_1.png', 478, 21, { vis: !ctx.vars.stoveOn, z: 2 });
          ctx.addPopupSprite('knobOn', p + 'c6_s2_popup_gasrange_lever2_1.png', 478, 21, { vis: ctx.vars.stoveOn, z: 2 });
          ctx.addPopupSprite('flame', p + 'c6_s2_popup_gasrange_lever2_2.png', 120, 81, { vis: ctx.vars.stoveOn, z: 3 });
          ctx.addPopupSprite('potOff', p + 'c6_s2_popup_gasrange_lever1_2.png', 60, 120, { z: 4 });
          ctx.addPopupSprite('potOn', p + 'c6_s2_popup_gasrange_lever2_3.png', 60, 120, { z: 4 });
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite(i === 3 ? 'water' : 'fish' + i, p + 'c6_s2_popup_gasrange_lever3_' + (i + 1) + '.png', 142, 161, { z: 5 });
          }
          syncStove(ctx, ctx.getPopup());
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.stoveOn && ctx.vars.potOnStove && !ctx.vars.fishCooked) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid === 1) {
            if (!ctx.vars.pipeConnected) {
              ctx.play('snd_s35_04');
              return;
            }
            ctx.vars.stoveOn = !ctx.vars.stoveOn;
            syncStove(ctx, pop);
            ctx.play('snd_s62_01');
          } else if (mid === 2 || mid === 3) {
            if (!ctx.vars.potOnStove) {
              if (ctx.isEquipped(10)) {
                ctx.useItem(10);
                ctx.vars.potOnStove = true;
                syncStove(ctx, pop);
                ctx.play('snd_s35_04');
              }
            } else if (ctx.vars.fishCooked && !ctx.vars.fishTaken) {
              ctx.vars.fishTaken = true;
              syncStove(ctx, pop);
              ctx.giveItem(9);
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-3 (Ch6Stage3Layer): Mouse Chimney & Boiling Cheese
  // =========================================================================
  DR.registerStage('6-3', {
    init: function (ctx) {
      ctx.vars.needleTaken = false;
      ctx.vars.dollSewn = false;
      ctx.vars.cheeseCount = 0;
      ctx.vars.keyDropped = false;
      ctx.vars.keyGrabbed = false;
      ctx.vars.faucetOn = false;
      ctx.vars.doorUnlocked = false;
      ctx.vars.doorOpen = false;
      ctx.vars.animTimer = 0;
      ctx.vars.animFrame = 0;
      ctx.vars.mouseWalking = false;
      ctx.vars.mouseDir = 1;
      ctx.hideWorldItem(5);
    },
    onUpdate: function (ctx, dt) {
      var p = 'Game/Chapter6/S3/R1/';
      if (ctx.vars.mouseWalking && ctx.objs[7]) {
        var m = ctx.objs[7];
        m.x += ctx.vars.mouseDir * 200 * dt;
        if (m.x >= 402) { m.x = 402; ctx.vars.mouseDir = -1; m.flipX = true; }
        else if (m.x <= 202) { m.x = 202; ctx.vars.mouseDir = 1; m.flipX = false; }
      }
      ctx.vars.animTimer += dt;
      if (ctx.vars.animTimer >= 0.18) {
        ctx.vars.animTimer = 0;
        ctx.vars.animFrame = (ctx.vars.animFrame + 1) % 3;
        if (ctx.vars.mouseWalking) {
          ctx.setObjImg(7, p + 'c6_s3_mouse_' + (11 + ctx.vars.animFrame) + '.png');
        }
        if (ctx.vars.cheeseCount >= 1) {
          ctx.setVis(9, true);
          ctx.setObjImg(9, p + 'c6_s3_bg_smoke_' + (ctx.vars.animFrame + 1) + '.png');
        }
        if (ctx.vars.cheeseCount >= 2) {
          ctx.setVis(10, true);
          ctx.setObjImg(10, p + 'c6_s3_bg_smoke_' + (((ctx.vars.animFrame + 1) % 3) + 1) + '.png');
        }
        if (ctx.vars.cheeseCount >= 3) {
          ctx.setVis(11, true);
          ctx.setObjImg(11, p + 'c6_s3_bg_smoke_' + (((ctx.vars.animFrame + 2) % 3) + 1) + '.png');
        }
        var pop = ctx.getPopup();
        if (pop && pop.id === 0 && pop.get('fire')) {
          setSpImg(pop.get('fire'), p + 'c6_s3_bowl_' + (ctx.vars.animFrame + 2) + '.png');
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.doorUnlocked) {
          if (ctx.isEquipped(10)) {
            ctx.useItem(10);
            ctx.vars.doorUnlocked = true;
            ctx.unlocked = true;
            ctx.play('snd_e03');
          } else {
            ctx.play('snd_s35_03');
          }
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(1, false);
          ctx.setVis(2, true);
          ctx.play('snd_s31_08');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 3) {
        if (ctx.vars.dollSewn && ctx.items[5] && ctx.items[5].state === 0) {
          ctx.pickupItem(5);
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 4) {
        if (!ctx.vars.faucetOn) {
          ctx.vars.faucetOn = true;
          ctx.setVis(3, true);
          ctx.setVis(4, true);
          ctx.play('snd_s51_02');
        }
        return true;
      }
      if (mapId === 5) {
        if (ctx.vars.faucetOn && ctx.isEquipped(8)) {
          ctx.useItem(8);
          ctx.giveItem(9);
          ctx.play('snd_s63_04');
        }
        return true;
      }
      if (mapId === 20 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 21 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      if (mapId === 22 && ctx.vars.dollSewn && ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
      if (mapId === 23 && ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
      if (mapId === 24 && ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter6/S3/R1/c6_s3_bowl_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S3/R1/';
          ctx.playBgm('snd_s63_01');
          ctx.addPopupSprite('fire', p + 'c6_s3_bowl_2.png', 30, 10, { z: 2 });
          ctx.addPopupSprite('c1', p + 'c6_s3_bowl_cheese_1.png', 313, 275, { vis: ctx.vars.cheeseCount >= 1, z: 3 });
          ctx.addPopupSprite('c2', p + 'c6_s3_bowl_cheese_2.png', 164, 273, { vis: ctx.vars.cheeseCount >= 2, z: 3 });
          ctx.addPopupSprite('c3', p + 'c6_s3_bowl_cheese_3.png', 232, 232, { vis: ctx.vars.cheeseCount >= 3, z: 3 });
          ctx.addPopupSprite('key', p + 'c6_s3_bowl_key.png', 75, 111, { vis: ctx.vars.keyDropped && !ctx.vars.keyGrabbed, z: 4 });
        },
        onClose: function (ctx) {
          ctx.stopBgm();
        },
        onTap: function (ctx, pop, px, py) {
          var p = 'Game/Chapter6/S3/R1/';
          var mid = ctx.popupMapAt(px, py);
          if (mid === 1 && ctx.vars.cheeseCount < 3) {
            if (ctx.isEquipped(1) || ctx.isEquipped(2) || ctx.isEquipped(5)) {
              ctx.useItem();
              ctx.vars.cheeseCount++;
              pop.get('c1').vis = (ctx.vars.cheeseCount >= 1);
              pop.get('c2').vis = (ctx.vars.cheeseCount >= 2);
              pop.get('c3').vis = (ctx.vars.cheeseCount >= 3);
              ctx.play('snd_s63_03');
              if (ctx.vars.cheeseCount >= 3 && !ctx.vars.keyDropped) {
                ctx.vars.keyDropped = true;
                for (var mf = 2; mf <= 13; mf++) {
                  (function (frame, delay) {
                    ctx.after(delay, function () {
                      ctx.setObjImg(7, p + 'c6_s3_mouse_' + frame + '.png');
                      if (frame === 13) ctx.vars.mouseWalking = true;
                    });
                  })(mf, (mf - 2) * 0.06);
                }
                ctx.setVis(8, false);
                pop.get('key').vis = true;
                ctx.play('snd_e03');
              }
            }
          } else if (mid === 2 && ctx.vars.keyDropped && !ctx.vars.keyGrabbed) {
            if (ctx.isEquipped(4)) {
              ctx.useItem(4);
              ctx.vars.keyGrabbed = true;
              pop.get('key').vis = false;
              ctx.giveItem(8);
              ctx.play('snd_s32_02');
            }
          }
        }
      },
      1: {
        bg: 'Game/Chapter6/S3/R1/c6_s3_doll2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S3/R1/';
          ctx.addPopupSprite('sad', p + 'c6_s3_doll2_2.png', 246, 232, { vis: !ctx.vars.dollSewn, z: 2 });
          ctx.addPopupSprite('sewn', p + 'c6_s3_doll2_3.png', 246, 232, { vis: ctx.vars.dollSewn, z: 2 });
          ctx.addPopupSprite('cotton', p + 'c6_s3_doll2_cotton.png', 222, 34, { vis: !ctx.vars.dollSewn, z: 3 });
          ctx.addPopupSprite('needle', p + 'c6_s3_doll2_needle.png', 159, 123, { vis: !ctx.vars.needleTaken, z: 4 });
        },
        onTap: function (ctx, pop, px, py) {
          var p = 'Game/Chapter6/S3/R1/';
          var mid = ctx.popupMapAt(px, py);
          if (mid === 1 && !ctx.vars.needleTaken) {
            ctx.vars.needleTaken = true;
            pop.get('needle').vis = false;
            ctx.giveItem(6);
          } else if (mid === 2 && !ctx.vars.dollSewn && ctx.isEquipped(7)) {
            ctx.useItem(7);
            ctx.vars.dollSewn = true;
            pop.get('sad').vis = false;
            pop.get('cotton').vis = false;
            pop.get('sewn').vis = true;
            ctx.setVis(6, false);
            ctx.setObjImg(5, p + 'c6_s3_doll1_2.png');
            ctx.after(0.10, function () { ctx.setObjImg(5, p + 'c6_s3_doll1_3.png'); });
            ctx.after(0.20, function () { ctx.setObjImg(5, p + 'c6_s3_doll1_4.png'); });
            ctx.after(0.30, function () { ctx.setObjImg(5, p + 'c6_s3_doll1_1.png'); });
            // Native Ch6Stage3Layer::DrawObject (0x3737a2): cheese fades in & drops from (560,344) -> (560,190) into mapId 22
            ctx.showWorldItem(5);
            if (ctx.items[5] && ctx.items[5].sprite) {
              ctx.items[5].sprite.opacity = 0;
              ctx.tween(ctx.items[5].sprite, { opacity: 1, x: 560, y: 190 }, 0.5);
            }
            ctx.play('snd_s63_02');
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-4 (Ch6Stage4Layer): Two Robots — Traffic Light & 9-Button Sequence
  // =========================================================================
  var S64_P1_ANS = [2, 1, 3, 5, 9, 7, 4, 6, 8];
  var S64_P1_BTN = [
    [202, 147], [266, 147], [330, 147],
    [330, 85], [330, 23], [266, 23],
    [202, 23], [202, 85], [266, 85]
  ];
  var S64_P2_BTN_Y = [157, 82, 10];

  DR.registerStage('6-4', {
    init: function (ctx) {
      ctx.vars.drawerOpen = false;
      ctx.vars.botAStep = 0;
      ctx.vars.botABtns = [1, 1, 1]; // 1=Red, 2=Blue, 3=Green
      ctx.vars.botAArms = [0, 0];    // [viewerLeftUp, viewerRightUp]
      ctx.vars.headTaken = false;
      ctx.vars.botBHead = false;
      ctx.vars.botBLeft = false;
      ctx.vars.botBRight = false;
      ctx.vars.botBSeq = [];
      ctx.vars.botBSolved = false;
      ctx.vars.keyTaken = false;
      ctx.vars.doorUnlocked = false;
      ctx.vars.doorOpen = false;
      ctx.hideWorldItem(3);
      ctx.hideWorldItem(5);
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.doorUnlocked) {
          if (ctx.isEquipped(5)) {
            ctx.useItem(5);
            ctx.vars.doorUnlocked = true;
            ctx.unlocked = true;
            ctx.play('snd_e03');
          } else {
            ctx.play('snd_s35_03');
          }
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, true);
          ctx.play('snd_s31_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 3) {
        if (ctx.vars.botBSolved && ctx.items[5] && ctx.items[5].state === 0) {
          ctx.pickupItem(5);
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 5 || mapId === 21) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(1, true);
          ctx.showWorldItem(3);
          ctx.play('snd_s35_04');
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 20 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      if (mapId === 22 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 23 && ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter6/S4/R1/c6_s4_box.png' },
      1: {
        bg: 'Game/Chapter6/S4/R1/c6_s4_robot_b_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S4/R1/';
          ctx.addPopupSprite('head', p + 'c6_s4_robot_a_3_1.png', 186, 250, { vis: ctx.vars.botBHead, z: 2 });
          ctx.addPopupSprite('larm', p + 'c6_s4_robota2_arm_left.png', 9, 9, { vis: ctx.vars.botBLeft, z: 2 });
          ctx.addPopupSprite('rarm', p + 'c6_s4_robota2_arm_right.png', 425, 9, { vis: ctx.vars.botBRight, z: 2 });
          var allParts = !!(ctx.vars.botBHead && ctx.vars.botBLeft && ctx.vars.botBRight);
          for (var i = 0; i < 9; i++) {
            ctx.addPopupSprite('b' + (i + 1), p + 'c6_s4_robot_b_b' + (i + 1) + '.png',
              S64_P1_BTN[i][0], S64_P1_BTN[i][1], { vis: allParts && !ctx.vars.botBSolved, z: 3 });
          }
          ctx.addPopupSprite('open', p + 'c6_s4_robot_b_1_1.png', 35, 8, { vis: ctx.vars.botBSolved, z: 4 });
          ctx.addPopupSprite('key', p + 'c6_s4_robot_b_1_2.png', 268, 57, { vis: ctx.vars.botBSolved && !ctx.vars.keyTaken, z: 5 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (ctx.vars.botBSolved) {
            if (!ctx.vars.keyTaken && hitRect(px, py, 180, 30, 240, 220)) {
              ctx.vars.keyTaken = true;
              pop.get('key').vis = false;
              ctx.pickupItem(5);
            }
            return;
          }
          if (mid === 10 && !ctx.vars.botBHead && ctx.isEquipped(6)) {
            ctx.useItem(6);
            ctx.vars.botBHead = true;
            pop.get('head').vis = true;
            ctx.setVis(3, true);
            ctx.play('snd_s34_02');
            if (ctx.vars.botBHead && ctx.vars.botBLeft && ctx.vars.botBRight) {
              for (var k1 = 1; k1 <= 9; k1++) pop.get('b' + k1).vis = true;
            }
          } else if (mid === 11 && !ctx.vars.botBLeft && ctx.isEquipped(4)) {
            ctx.useItem(4);
            ctx.vars.botBLeft = true;
            pop.get('larm').vis = true;
            ctx.setVis(4, true);
            ctx.play('snd_s34_02');
            if (ctx.vars.botBHead && ctx.vars.botBLeft && ctx.vars.botBRight) {
              for (var k2 = 1; k2 <= 9; k2++) pop.get('b' + k2).vis = true;
            }
          } else if (mid === 12 && !ctx.vars.botBRight && ctx.isEquipped(1)) {
            ctx.useItem(1);
            ctx.vars.botBRight = true;
            pop.get('rarm').vis = true;
            ctx.setVis(5, true);
            ctx.play('snd_s34_02');
            if (ctx.vars.botBHead && ctx.vars.botBLeft && ctx.vars.botBRight) {
              for (var k3 = 1; k3 <= 9; k3++) pop.get('b' + k3).vis = true;
            }
          } else if (mid >= 1 && mid <= 9) {
            if (!ctx.vars.botBHead || !ctx.vars.botBLeft || !ctx.vars.botBRight) {
              ctx.play('snd_s34_04');
              return;
            }
            var bsp = pop.get('b' + mid);
            if (bsp) {
              bsp.vis = false;
              ctx.after(0.12, function () { if (bsp && !ctx.vars.botBSolved) bsp.vis = true; });
            }
            var expected = S64_P1_ANS[ctx.vars.botBSeq.length];
            if (mid === expected) {
              ctx.vars.botBSeq.push(mid);
              ctx.play('snd_s55_04');
              if (ctx.vars.botBSeq.length === 9) {
                ctx.vars.botBSolved = true;
                for (var i = 1; i <= 9; i++) pop.get('b' + i).vis = false;
                pop.get('open').vis = true;
                pop.get('key').vis = true;
                ctx.setVis(6, true);
                ctx.showWorldItem(5);
                ctx.play('snd_e03');
              }
            } else {
              ctx.vars.botBSeq = [];
              ctx.play('snd_s34_04');
            }
          }
        }
      },
      2: {
        bg: 'Game/Chapter6/S4/R1/c6_s4_robot_a_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S4/R1/';
          var headIdx = Math.min(4, ctx.vars.botAStep + 1);
          ctx.addPopupSprite('head', p + 'c6_s4_robot_a_3_' + headIdx + '.png', 186, 250, { vis: !ctx.vars.headTaken, z: 2 });
          for (var j = 0; j < 3; j++) {
            ctx.addPopupSprite('c' + j, p + 'c6_s4_robot_a_b' + ctx.vars.botABtns[j] + '.png', 265, S64_P2_BTN_Y[j], { z: 3 });
          }
          ctx.addPopupSprite('larm', p + 'c6_s4_robota2_arm_left.png', 89, 191, {
            ax: 0.5, ay: 0.5, flipY: !ctx.vars.botAArms[0], z: 3
          });
          ctx.addPopupSprite('rarm', p + 'c6_s4_robota2_arm_right.png', 505, 191, {
            ax: 0.5, ay: 0.5, flipY: !ctx.vars.botAArms[1], z: 3
          });
        },
        onTap: function (ctx, pop, px, py) {
          var p = 'Game/Chapter6/S4/R1/';
          var mid = ctx.popupMapAt(px, py);
          if (mid === 6 && ctx.vars.botAStep >= 3 && !ctx.vars.headTaken) {
            ctx.vars.headTaken = true;
            pop.get('head').vis = false;
            ctx.setVis(2, false);
            ctx.giveItem(6);
            ctx.play('snd_s9_01');
            return;
          }
          if (ctx.vars.botAStep >= 3) return;
          if (mid >= 1 && mid <= 3) {
            var bIdx = mid - 1;
            ctx.vars.botABtns[bIdx] = (ctx.vars.botABtns[bIdx] % 3) + 1;
            var csp = pop.get('c' + bIdx);
            setSpImg(csp, p + 'c6_s4_robot_a_b' + ctx.vars.botABtns[bIdx] + '.png');
            if (csp) {
              csp.vis = false;
              ctx.after(0.08, function () { if (csp) csp.vis = true; });
            }
            ctx.play('snd_s52_02');
          } else if (mid === 4) {
            ctx.vars.botAArms[0] = ctx.vars.botAArms[0] ? 0 : 1;
            pop.get('larm').flipY = !ctx.vars.botAArms[0];
            ctx.setVis(7, !ctx.vars.botAArms[0]);
            ctx.setVis(8, !!ctx.vars.botAArms[0]);
            ctx.play('snd_s23_03');
          } else if (mid === 5) {
            ctx.vars.botAArms[1] = ctx.vars.botAArms[1] ? 0 : 1;
            pop.get('rarm').flipY = !ctx.vars.botAArms[1];
            ctx.setVis(9, !ctx.vars.botAArms[1]);
            ctx.setVis(10, !!ctx.vars.botAArms[1]);
            ctx.play('snd_s23_03');
          } else {
            return;
          }
          var b = ctx.vars.botABtns;
          var a = ctx.vars.botAArms;
          var matched = false;
          if (ctx.vars.botAStep === 0 && b[0] === 2 && b[1] === 3 && b[2] === 3 && a[0] === 0 && a[1] === 0) matched = true;
          else if (ctx.vars.botAStep === 1 && b[0] === 1 && b[1] === 2 && b[2] === 3 && a[0] === 1 && a[1] === 0) matched = true;
          else if (ctx.vars.botAStep === 2 && b[0] === 2 && b[1] === 3 && b[2] === 1 && a[0] === 0 && a[1] === 1) matched = true;
          if (matched) {
            ctx.vars.botAStep++;
            setSpImg(pop.get('head'), p + 'c6_s4_robot_a_3_' + (ctx.vars.botAStep + 1) + '.png');
            ctx.play('snd_e03');
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-5 (Ch6Stage5Layer): Treehouse — Antenna Clock, Phone & Termites
  // =========================================================================
  var S65_P0_ANS = [2, 8, 6, 4];
  var S65_P0_X = [209, 260, 312, 364];
  var S65_P3_NUM_X = [214, 244, 274, 304, 334, 364];
  var S65_ANT_ANGLES = [-90, -60, -30, 0, 30, 60, 90];

  function s65GetTvChannel(hIdx, mIdx) {
    if (hIdx === 2 && mIdx === 6) return 'insecticide'; // 11:15
    if (hIdx === 0 && mIdx === 3) return 'tonic';       // 9:00
    if (hIdx === 6 && mIdx === 0) return 'key';         // 3:45
    return null;
  }

  DR.registerStage('6-5', {
    init: function (ctx) {
      ctx.vars.bugsKilled = false;
      ctx.vars.rootsGrown = false;
      ctx.vars.rootCut = [false, false, false];
      ctx.vars.ladderFixed = [false, false, false];
      ctx.vars.parcelBugDelivered = false;
      ctx.vars.parcelTonicDelivered = false;
      ctx.vars.hourIdx = 3;
      ctx.vars.minIdx = 3;
      ctx.vars.tvChan = null;
      ctx.vars.phoneDigits = [];
      ctx.vars.doorDigits = [0, 0, 0, 0];
      ctx.vars.doorUnlocked = false;
      ctx.vars.doorOpen = false;
      ctx.vars.bugTimer = 0;
      ctx.vars.bugFrame = 0;
      ctx.hideWorldItem(2);
      ctx.hideWorldItem(3);
    },
    onUpdate: function (ctx, dt) {
      var pop = ctx.getPopup();
      if (!ctx.vars.bugsKilled && pop && pop.id === 1) {
        ctx.vars.bugTimer += dt;
        if (ctx.vars.bugTimer >= 0.22) {
          ctx.vars.bugTimer = 0;
          ctx.vars.bugFrame = ctx.vars.bugFrame ? 0 : 1;
          var p = 'Game/Chapter6/S5/R1/';
          var f = ctx.vars.bugFrame + 1;
          setSpImg(pop.get('b1'), p + 'c6_s5_ladder_bug_1_' + f + '.png');
          setSpImg(pop.get('b2'), p + 'c6_s5_ladder_bug_2_' + f + '.png');
          setSpImg(pop.get('b3'), p + 'c6_s5_ladder_bug_3_' + f + '.png');
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      var allFixed = ctx.vars.ladderFixed[0] && ctx.vars.ladderFixed[1] && ctx.vars.ladderFixed[2];
      if (mapId === 1) {
        if (!allFixed) return false;
        if (!ctx.vars.doorUnlocked) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(17, false);
          ctx.setVis(18, true);
          ctx.play('snd_s31_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId >= 2 && mapId <= 5) {
        if (!ctx.vars.bugsKilled) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
        if (mapId >= 2 && mapId <= 4) {
          var rungIdx = mapId - 2;
          if (!ctx.vars.ladderFixed[rungIdx] && (ctx.isEquipped(7) || ctx.isEquipped(8) || ctx.isEquipped(9))) {
            ctx.useItem();
            ctx.vars.ladderFixed[rungIdx] = true;
            ctx.setVis(13 + rungIdx, true);
            ctx.play('snd_s31_10');
          }
        }
        return true;
      }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId >= 7 && mapId <= 10) {
        if (!ctx.vars.rootsGrown) {
          if (ctx.isEquipped(6)) {
            ctx.useItem(6);
            ctx.vars.rootsGrown = true;
            ctx.setVis(2, false);
            ctx.setVis(3, true);
            ctx.setVis(5, true);
            ctx.setVis(7, true);
            ctx.setVis(9, true);
            ctx.play('snd_s51_11');
          }
          return true;
        }
        if (mapId >= 8 && mapId <= 10) {
          var rIdx = mapId - 8;
          if (!ctx.vars.rootCut[rIdx] && ctx.isEquipped(1)) {
            ctx.vars.rootCut[rIdx] = true;
            ctx.setVis(5 + rIdx * 2, false);
            ctx.setVis(4 + rIdx * 2, true);
            ctx.giveItem(7 + rIdx);
            ctx.play('snd_s51_11');
          }
        }
        return true;
      }
      if (mapId === 11) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 12) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 20 && ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
      if (mapId === 21 && ctx.vars.parcelBugDelivered && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      if (mapId === 22 && ctx.vars.parcelTonicDelivered && ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
      if (mapId === 23 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter6/S5/R1/c6_s5_door2_1.png',
        init: function (ctx) {
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d' + i, 'Game/Chapter6/S1/R1/c6_s1_box2_number_' + ctx.vars.doorDigits[i] + '.png', S65_P0_X[i], 23, { z: 2 });
          }
          ctx.addPopupSprite('wheel', 'Game/Chapter6/S5/R1/c6_s5_door2_2.png', 301, 256, { ax: 0.5, ay: 0.5, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.doorUnlocked && mid >= 1 && mid <= 4) {
            var idx = mid - 1;
            ctx.vars.doorDigits[idx] = (ctx.vars.doorDigits[idx] + 1) % 10;
            setSpImg(pop.get('d' + idx), 'Game/Chapter6/S1/R1/c6_s1_box2_number_' + ctx.vars.doorDigits[idx] + '.png');
            ctx.play('snd_s31_02');
            var ok = true;
            for (var i = 0; i < 4; i++) {
              if (ctx.vars.doorDigits[i] !== S65_P0_ANS[i]) { ok = false; break; }
            }
            if (ok) {
              ctx.vars.doorUnlocked = true;
              ctx.unlocked = true;
              ctx.tween(pop.get('wheel'), { rot: 720 }, 1.5);
              ctx.play('snd_e03');
            }
          }
        }
      },
      1: {
        bg: 'Game/Chapter6/S5/R1/c6_s5_ladder_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S5/R1/';
          if (!ctx.vars.bugsKilled) ctx.playBgm('snd_s65_06');
          ctx.addPopupSprite('b1', p + 'c6_s5_ladder_bug_1_1.png', 63, 312, { vis: !ctx.vars.bugsKilled, z: 3 });
          // 0x37deee reads X at +0x50, not the adjacent +8 entry in the position table.
          ctx.addPopupSprite('b2', p + 'c6_s5_ladder_bug_2_1.png', 229, 315, { vis: !ctx.vars.bugsKilled, z: 2 });
          ctx.addPopupSprite('b3', p + 'c6_s5_ladder_bug_3_1.png', 137, 92, { vis: !ctx.vars.bugsKilled, z: 2 });
          ctx.addPopupSprite('kill', p + 'c6_s5_ladder_bug_kill.png', 64, 85, { vis: ctx.vars.bugsKilled, z: 3 });
        },
        onClose: function (ctx) {
          ctx.stopBgm();
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.bugsKilled && ctx.isEquipped(5)) {
            ctx.useItem(5);
            ctx.vars.bugsKilled = true;
            ctx.stopBgm();
            pop.get('b1').vis = false;
            pop.get('b2').vis = false;
            pop.get('b3').vis = false;
            pop.get('kill').vis = true;
            ctx.setVis(0, false);
            ctx.setVis(1, true);
            ctx.play('snd_s65_04');
          }
        }
      },
      2: {
        bg: 'Game/Chapter6/S5/R1/c6_s5_antenna_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S5/R1/';
          // Native Ch6Stage5PopupLayer::createObj: hour hand (antenna_2) at z=7 ABOVE minute hand (antenna_3) at z=6
          ctx.addPopupSprite('hour', p + 'c6_s5_antenna_2.png', 306, 175, { ax: 0.5, ay: 0.5, rot: S65_ANT_ANGLES[ctx.vars.hourIdx], z: 3 });
          ctx.addPopupSprite('min', p + 'c6_s5_antenna_3.png', 307, 175, { ax: 0.5, ay: 0.5, rot: S65_ANT_ANGLES[ctx.vars.minIdx], z: 2 });
          ctx.addPopupSprite('btnH', p + 'c6_s5_antenna_button.png', 268, 130, { ax: 0.5, ay: 0.5, rot: S65_ANT_ANGLES[ctx.vars.hourIdx], z: 4 });
          ctx.addPopupSprite('btnM', p + 'c6_s5_antenna_button.png', 348, 130, { ax: 0.5, ay: 0.5, rot: S65_ANT_ANGLES[ctx.vars.minIdx], z: 4 });
          ctx.addPopupSprite('tvBug', p + 'c6_s5_antenna_insecticide.png', 67, 0, { vis: ctx.vars.tvChan === 'insecticide', z: 5 });
          ctx.addPopupSprite('tvKey', p + 'c6_s5_antenna_key.png', 67, 0, { vis: ctx.vars.tvChan === 'key', z: 5 });
          ctx.addPopupSprite('tvTonic', p + 'c6_s5_antenna_tonic.png', 67, 0, { vis: ctx.vars.tvChan === 'tonic', z: 5 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (mid === 1 || mid === 2) {
            if (mid === 1) {
              ctx.vars.hourIdx = (ctx.vars.hourIdx + 1) % 7;
              pop.get('btnH').rot = pop.get('hour').rot = S65_ANT_ANGLES[ctx.vars.hourIdx];
            } else {
              ctx.vars.minIdx = (ctx.vars.minIdx + 1) % 7;
              pop.get('btnM').rot = pop.get('min').rot = S65_ANT_ANGLES[ctx.vars.minIdx];
            }
            ctx.play('snd_s22_02');
            ctx.vars.tvChan = s65GetTvChannel(ctx.vars.hourIdx, ctx.vars.minIdx);
            pop.get('tvBug').vis = (ctx.vars.tvChan === 'insecticide');
            pop.get('tvKey').vis = (ctx.vars.tvChan === 'key');
            pop.get('tvTonic').vis = (ctx.vars.tvChan === 'tonic');
            ctx.setVis(10, ctx.vars.tvChan === 'insecticide');
            ctx.setVis(11, ctx.vars.tvChan === 'key');
            ctx.setVis(12, ctx.vars.tvChan === 'tonic');
            if (ctx.vars.tvChan) ctx.play('snd_s36_02');
          }
        }
      },
      3: {
        bg: 'Game/Chapter6/S5/R1/c6_s5_phone_1.png',
        init: function (ctx) {
          for (var j = 0; j < 6; j++) {
            var dig = ctx.vars.phoneDigits[j];
            ctx.addPopupSprite('n' + j, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + (dig !== undefined ? dig : 0) + '.png',
              S65_P3_NUM_X[j], 306, { vis: dig !== undefined, z: 2 });
          }
          var keyPos = [
            [273, 14, '0'], [186, 218, '1'], [273, 218, '2'], [361, 218, '3'],
            [186, 150, '4'], [273, 150, '5'], [361, 150, '6'],
            [186, 82, '7'], [273, 82, '8'], [361, 82, '9'],
            [186, 14, 'back'], [361, 14, 'call']
          ];
          for (var k = 0; k < keyPos.length; k++) {
            ctx.addPopupSprite('k_' + (k + 1), 'Game/Chapter6/S5/R1/c6_s5_phone_button_' + keyPos[k][2] + '.png',
              keyPos[k][0], keyPos[k][1], { vis: true, z: 3 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 12) {
            var ksp = pop.get('k_' + mid);
            if (ksp) {
              ksp.vis = false;
              ctx.after(0.12, function () { if (ksp) ksp.vis = true; });
            }
          }
          if (mid >= 1 && mid <= 10) {
            var dig = (mid === 1) ? 0 : (mid - 1);
            if (ctx.vars.phoneDigits.length < 6) {
              ctx.vars.phoneDigits.push(dig);
              for (var k = 0; k < 6; k++) {
                var sp = pop.get('n' + k);
                if (k < ctx.vars.phoneDigits.length) {
                  sp.vis = true;
                  setSpImg(sp, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + ctx.vars.phoneDigits[k] + '.png');
                } else {
                  sp.vis = false;
                }
              }
            }
            ctx.play('snd_s65_02');
          } else if (mid === 11) {
            ctx.vars.phoneDigits.pop();
            for (var b = 0; b < 6; b++) {
              var spb = pop.get('n' + b);
              if (b < ctx.vars.phoneDigits.length) {
                spb.vis = true;
                setSpImg(spb, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + ctx.vars.phoneDigits[b] + '.png');
              } else {
                spb.vis = false;
              }
            }
            ctx.play('snd_s65_02');
          } else if (mid === 12) {
            var code = ctx.vars.phoneDigits.join('');
            if (code === '570990' && !ctx.vars.parcelBugDelivered) {
              ctx.vars.parcelBugDelivered = true;
              ctx.showWorldItem(2);
              ctx.play('snd_s65_01');
              ctx.play('snd_s65_05');
            } else if (code === '430696' && !ctx.vars.parcelTonicDelivered) {
              ctx.vars.parcelTonicDelivered = true;
              ctx.showWorldItem(3);
              ctx.play('snd_s65_01');
              ctx.play('snd_s65_05');
            } else {
              ctx.play('snd_s65_03');
            }
            ctx.vars.phoneDigits = [];
            for (var c = 0; c < 6; c++) pop.get('n' + c).vis = false;
          }
        }
      },
      4: {
        bg: 'Game/Chapter6/S5/R1/c6_s5_tv2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S5/R1/';
          ctx.addPopupSprite('tvBug', p + 'c6_s5_tv2_insecticide.png', 63, 45, { vis: ctx.vars.tvChan === 'insecticide', z: 2 });
          ctx.addPopupSprite('tvKey', p + 'c6_s5_tv2_key.png', 63, 45, { vis: ctx.vars.tvChan === 'key', z: 2 });
          ctx.addPopupSprite('tvTonic', p + 'c6_s5_tv2_tonic.png', 63, 45, { vis: ctx.vars.tvChan === 'tonic', z: 2 });
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-6 (Ch6Stage6Layer): Temple Cipher — Tracing Paper & 6831
  // =========================================================================
  var S66_P1_X = [135, 229, 343, 435];
  var S66_ANS = [6, 8, 3, 1];

  DR.registerStage('6-6', {
    init: function (ctx) {
      ctx.vars.penPulled = false;
      ctx.vars.penTaken = false;
      ctx.vars.paperOnStele = false;
      ctx.vars.paperCopied = false;
      ctx.vars.paperTaken = false;
      ctx.vars.paperInAltar = false;
      ctx.vars.altarClosed = false;
      ctx.vars.statueOpen = false;
      ctx.vars.emeraldPlaced = false;
      ctx.vars.doorOpen = false;
      ctx.vars.digits = [0, 0, 0, 0];
      ctx.vars.fireTimer = 0;
      ctx.vars.fireFrame = 0;
      // Native Ch6Stage6Layer::createObjEv (0x380f4e): split statue halves objs[8..9] at z=2 over scratchback/emerald items (z=1)
      if (ctx.objs[8]) ctx.objs[8].z = 35;
      if (ctx.objs[9]) ctx.objs[9].z = 35;
      ctx.hideWorldItem(4);
      ctx.hideWorldItem(5);
    },
    onUpdate: function (ctx, dt) {
      ctx.vars.fireTimer += dt;
      if (ctx.vars.fireTimer >= 0.16) {
        ctx.vars.fireTimer = 0;
        ctx.vars.fireFrame = (ctx.vars.fireFrame + 1) % 3;
        var img = 'Game/Chapter6/S6/R1/c6_s6_bg_fire_' + (ctx.vars.fireFrame + 1) + '.png';
        ctx.setObjImg(11, img);
        ctx.setObjImg(12, img);
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1 || mapId === 2) {
        if (!ctx.vars.emeraldPlaced) {
          if (ctx.isEquipped(5)) {
            ctx.useItem(5);
            ctx.vars.emeraldPlaced = true;
            ctx.unlocked = true;
            ctx.setVis(2, true);
            ctx.play('snd_s45_03');
          } else {
            ctx.play('snd_s47_05');
          }
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(2, false);
          ctx.setVis(1, true);
          ctx.play('snd_s41_01');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 4 || mapId === 23) {
        if (ctx.vars.statueOpen) {
          if (ctx.items[5] && ctx.items[5].state === 0) ctx.pickupItem(5);
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 20 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 21 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      if ((mapId === 22 || mapId === 24) && ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter6/S6/R1/c6_s6_hole2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S6/R1/';
          ctx.addPopupSprite('penFar', p + 'c6_s6_hole2_pen_1.png', 291, 176, { vis: !ctx.vars.penPulled, z: 2 });
          ctx.addPopupSprite('penNear', p + 'c6_s6_hole2_pen_2.png', 240, 49, { vis: ctx.vars.penPulled && !ctx.vars.penTaken, z: 3 });
          ctx.addPopupSprite('hand', p + 'c6_s6_hole2_scratchback.png', 334, 0, { vis: ctx.vars.penPulled, z: 2 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.penPulled) {
            if ((mid === 1 || mid === 2) && ctx.isEquipped(3)) {
              ctx.useItem(3);
              ctx.vars.penPulled = true;
              pop.get('penFar').vis = false;
              pop.get('penNear').vis = true;
              pop.get('hand').vis = true;
              ctx.setVis(10, true);
              ctx.play('snd_s5_02');
            }
          } else if (!ctx.vars.penTaken && (mid === 1 || mid === 2)) {
            ctx.vars.penTaken = true;
            pop.get('penNear').vis = false;
            ctx.pickupItem(4);
          }
        }
      },
      1: {
        bg: 'Game/Chapter6/S6/R1/c6_s6_statue2.png',
        init: function (ctx) {
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d' + i, 'Game/Chapter6/S1/R1/c6_s1_box2_number_' + ctx.vars.digits[i] + '.png', S66_P1_X[i], 174, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.statueOpen && mid >= 1 && mid <= 4) {
            var idx = mid - 1;
            ctx.vars.digits[idx] = (ctx.vars.digits[idx] + 1) % 10;
            setSpImg(pop.get('d' + idx), 'Game/Chapter6/S1/R1/c6_s1_box2_number_' + ctx.vars.digits[idx] + '.png');
            ctx.play('snd_s22_02');
            var ok = true;
            for (var i = 0; i < 4; i++) {
              if (ctx.vars.digits[i] !== S66_ANS[i]) { ok = false; break; }
            }
            if (ok) {
              ctx.vars.statueOpen = true;
              // Native Ch6Stage6Layer::DrawObject (0x380656): MoveBy(1.0s, +-50, 0) on statue halves + uncollected item 3
              ctx.moveObj(8, ctx.objs[8].x - 50, ctx.objs[8].y, 1.0);
              ctx.moveObj(9, ctx.objs[9].x + 50, ctx.objs[9].y, 1.0);
              if (ctx.items[3] && ctx.items[3].state === 0 && ctx.items[3].sprite) {
                ctx.tween(ctx.items[3].sprite, { x: ctx.items[3].sprite.x - 50 }, 1.0);
              }
              ctx.showWorldItem(5);
              ctx.play('snd_e03');
              ctx.play('snd_s44_01');
              ctx.closePopup();
            }
          }
        }
      },
      2: {
        bg: 'Game/Chapter6/S6/R1/c6_s6_stele2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S6/R1/';
          ctx.addPopupSprite('p1', p + 'c6_s6_stele2_paper1.png', 118, 80, { vis: ctx.vars.paperOnStele && !ctx.vars.paperCopied, z: 2 });
          ctx.addPopupSprite('p2', p + 'c6_s6_stele2_paper2.png', 118, 80, { vis: ctx.vars.paperCopied && !ctx.vars.paperTaken, z: 3 });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.paperOnStele) {
            if (ctx.isEquipped(6)) {
              ctx.useItem(6);
              ctx.vars.paperOnStele = true;
              pop.get('p1').vis = true;
              ctx.setVis(6, true);
              ctx.play('snd_s33_03');
            }
          } else if (!ctx.vars.paperCopied) {
            if (ctx.isEquipped(8)) {
              ctx.useItem(8);
              ctx.vars.paperCopied = true;
              pop.get('p1').vis = false;
              pop.get('p2').vis = true;
              ctx.setVis(6, false);
              ctx.setVis(7, true);
              ctx.play('snd_s66_01');
            }
          } else if (!ctx.vars.paperTaken) {
            ctx.vars.paperTaken = true;
            pop.get('p2').vis = false;
            ctx.setVis(7, false);
            ctx.giveItem(7);
          }
        }
      },
      3: {
        bg: 'Game/Chapter6/S6/R1/c6_s6_altar2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S6/R1/';
          ctx.addPopupSprite('paper', p + 'c6_s6_altar2_paper2.png', 132, 26, { vis: ctx.vars.paperInAltar, z: 2 });
          ctx.addPopupSprite('lidOpen', p + 'c6_s6_altar2_3.png', 523, 17, { vis: !ctx.vars.altarClosed, z: 3 });
          ctx.addPopupSprite('lidClosed', p + 'c6_s6_altar2_2.png', 109, 15, { vis: ctx.vars.altarClosed, z: 4 });
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (mid === 1 && !ctx.vars.altarClosed && !ctx.vars.paperInAltar && ctx.isEquipped(7)) {
            ctx.useItem(7);
            ctx.vars.paperInAltar = true;
            pop.get('paper').vis = true;
            ctx.setVis(4, true);
            ctx.play('snd_s33_03');
          } else if (mid === 2 || (ctx.vars.altarClosed && mid === 1)) {
            ctx.vars.altarClosed = !ctx.vars.altarClosed;
            pop.get('lidOpen').vis = !ctx.vars.altarClosed;
            pop.get('lidClosed').vis = ctx.vars.altarClosed;
            ctx.setVis(3, !ctx.vars.altarClosed);
            ctx.setVis(5, ctx.vars.altarClosed);
            ctx.play('snd_s47_05');
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-7 (Ch6Stage7Layer): Clock Tower — Sleeping Dog & 4 Minute Rings
  // =========================================================================
  var S67_ANS = [3, 10, 16, 21]; // 90m(Green), 300m(Yellow), 480m(Blue), 630m(Red)
  var S67_CENTERS = [[303, 202], [304, 203], [304, 203], [304, 202]];

  DR.registerStage('6-7', {
    init: function (ctx) {
      ctx.vars.drawerOpen = false;
      ctx.vars.dogAsleep = false;
      ctx.vars.watchTaken = false;
      ctx.vars.rings = [0, 0, 0, 0];
      ctx.vars.gearSolved = false;
      ctx.vars.dogTimer = 0;
      ctx.vars.dogFrame = 0;
      ctx.vars.gearTimer = 0;
      ctx.vars.gearFrame = 0;
      // Native Ch6Stage7Layer::createObj (0x38538a):
      // objs[4] (exterior clock face) at z=2 above room; objs[5] (giant minute hand at 605,760) with ax=0.5, ay=0.95, z=2
      if (ctx.objs[4]) ctx.objs[4].z = 40;
      if (ctx.objs[5]) {
        ctx.objs[5].ax = 0.5;
        ctx.objs[5].ay = 0.95;
        ctx.objs[5].z = 41;
      }
      ctx.hideWorldItem(3);
    },
    onUpdate: function (ctx, dt) {
      var p = 'Game/Chapter6/S7/R1/';
      ctx.vars.dogTimer += dt;
      if (ctx.vars.dogTimer >= 0.25) {
        ctx.vars.dogTimer = 0;
        ctx.vars.dogFrame++;
        if (!ctx.vars.dogAsleep) {
          var f = (ctx.vars.dogFrame % 4) + 1;
          ctx.setObjImg(2, p + 'c6_s7_dog_' + f + '.png');
        } else {
          var sf = (ctx.vars.dogFrame % 3);
          ctx.setObjImg(2, p + 'c6_s7_dog_' + (ctx.vars.watchTaken ? (20 + sf) : (17 + sf)) + '.png');
          if (!ctx.vars.watchTaken) {
            ctx.setObjImg(3, p + 'c6_s7_dog_pocketwatch_' + (sf + 1) + '.png');
          }
        }
      }
      if (ctx.vars.gearSolved) {
        ctx.vars.gearTimer += dt;
        if (ctx.vars.gearTimer >= 0.16) {
          ctx.vars.gearTimer = 0;
          ctx.vars.gearFrame = (ctx.vars.gearFrame + 1) % 3;
          ctx.setObjImg(0, p + 'c6_s7_cogwheel_' + (ctx.vars.gearFrame + 1) + '.png');
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (ctx.vars.gearSolved) { ctx.clearStage(); return true; }
        return false;
      }
      if (mapId === 2 || mapId === 22) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(1, true);
          ctx.showWorldItem(3);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 3) {
        if (!ctx.vars.dogAsleep) {
          if (ctx.isEquipped(4)) {
            ctx.useItem(4);
            ctx.vars.dogAsleep = true;
            ctx.setVis(3, true);
            ctx.play('snd_s67_03');
            ctx.play('snd_s67_02');
          } else {
            ctx.play('snd_s67_01');
          }
          return true;
        }
        if (!ctx.vars.watchTaken) {
          ctx.vars.watchTaken = true;
          ctx.setVis(3, false);
          ctx.giveItem(5);
        }
        return true;
      }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 20 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 21 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter6/S7/R1/c6_s7_grandclock.png' },
      1: {
        bg: 'Game/Chapter6/S7/R1/c6_s7_tableclock_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('led', 'Game/Chapter6/S7/R1/c6_s7_tableclock_2.png', 296, 173, { z: 2 });
        },
        onUpdate: function (ctx, pop) {
          var led = pop.get('led');
          if (led) led.opacity = 0.5 + 0.5 * Math.cos(ctx.elapsed * Math.PI * 2);
        }
      },
      2: {
        bg: 'Game/Chapter6/S7/R1/c6_s7_puzzle_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S7/R1/';
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('r' + i, p + 'c6_s7_puzzle_' + (i + 2) + '.png',
              S67_CENTERS[i][0], S67_CENTERS[i][1], {
                ax: 0.5, ay: 0.5, rot: ctx.vars.rings[i] * 15, z: 2 + i
              });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.gearSolved) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 4) {
            var idx = mid - 1;
            ctx.vars.rings[idx] = (ctx.vars.rings[idx] + 1) % 24;
            pop.get('r' + idx).rot = ctx.vars.rings[idx] * 15;
            ctx.play('snd_s26_01');
            var ok = true;
            for (var i = 0; i < 4; i++) {
              if (ctx.vars.rings[i] !== S67_ANS[i]) { ok = false; break; }
            }
            if (ok) {
              ctx.vars.gearSolved = true;
              ctx.unlocked = true;
              // Native Ch6Stage7Layer::DrawObject (0x384904): RotateTo(2.0s, 60deg) on minute hand + FadeIn(2.0s) on clock face
              ctx.rotObj(5, 60, 2.0);
              if (ctx.objs[4]) ctx.objs[4].opacity = 0;
              ctx.fadeObj(4, 1, 2.0);
              ctx.play('snd_e03');
              ctx.play('snd_s43_04');
              ctx.closePopup();
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-8 (Ch6Stage8Layer): Magician's Room — Red & Green Wands
  // =========================================================================
  var S68_BOXA_ANS = [2, 3, 1, 0, 2, 0]; // Col 0=Y, 1=B, 2=R, 3=G
  // Ch6Stage8PopupLayer::createObj at 0x38aac0 uses 122+108*col, 271-50*row.
  var S68_COL_X = [122, 230, 338, 446];
  var S68_ROW_Y = [271, 221, 171, 121, 71, 21];

  DR.registerStage('6-8', {
    init: function (ctx) {
      ctx.vars.jackOpen = false;
      ctx.vars.boxSolved = false;
      ctx.vars.sliders = [0, 0, 0, 0, 0, 0];
      ctx.vars.ropeCut = false;
      ctx.vars.sackOpened = false;
      ctx.vars.cageOpen = false;
      ctx.vars.magicSlot = null;
      ctx.vars.doorUnlocked = false;
      ctx.vars.doorOpen = false;
      if (ctx.items[3]) { ctx.items[3].canUse = true; ctx.items[3].keep = 1; }
      if (ctx.items[4]) { ctx.items[4].canUse = true; ctx.items[4].keep = 1; }
      if (ctx.items[11]) { ctx.items[11].canUse = true; ctx.items[11].keep = 1; }
      // Native Ch6Stage8Layer::createObjEv (0x388832): cage door objs[8..9] at z=2 in front of cage memo item[6] (z=1)
      if (ctx.objs[8]) ctx.objs[8].z = 35;
      if (ctx.objs[9]) ctx.objs[9].z = 35;
      [2, 3, 4, 5].forEach(function (id) { ctx.hideWorldItem(id); });
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.doorUnlocked) {
          if (ctx.isEquipped(10)) {
            ctx.useItem(10);
            ctx.vars.doorUnlocked = true;
            ctx.unlocked = true;
            ctx.play('snd_e03');
          } else {
            ctx.play('snd_s35_03');
          }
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
      if (mapId === 4 || mapId === 23) {
        if (!ctx.vars.boxSolved) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
        if (ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 5) {
        if (!ctx.vars.ropeCut && ctx.isEquipped(11)) {
          ctx.vars.ropeCut = true;
          ctx.setVis(5, false);
          ctx.setVis(6, false);
          ctx.setVis(10, true);
          ctx.play('snd_s33_04');
          ctx.play('snd_s34_08');
        }
        return true;
      }
      if (mapId === 6 || mapId === 22) {
        if (!ctx.vars.ropeCut) return true;
        if (!ctx.vars.sackOpened) {
          ctx.vars.sackOpened = true;
          ctx.setVis(10, false);
          ctx.setVis(11, true);
          ctx.showWorldItem(4);
          ctx.showWorldItem(5);
          ctx.play('snd_s34_01');
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
        if (ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
        return true;
      }
      if (mapId === 7 || mapId === 21) {
        if (!ctx.vars.cageOpen) {
          ctx.vars.cageOpen = true;
          ctx.setVis(8, false);
          ctx.setVis(9, true);
          ctx.showWorldItem(6);
          ctx.play('snd_s31_01');
          return true;
        }
        if (ctx.items[6] && ctx.items[6].state === 0) { ctx.pickupItem(6); return true; }
        return true;
      }
      if (mapId === 20 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter6/S8/R1/c6_s8_desk1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S8/R1/';
          ctx.addPopupSprite('sword1', p + 'c6_s8_desk1_sward1.png', 115, 144, { vis: ctx.vars.magicSlot === 'sword1', z: 2 });
          ctx.addPopupSprite('sword2', p + 'c6_s8_desk1_sward2.png', 186, 144, { vis: ctx.vars.magicSlot === 'sword2', z: 2 });
          ctx.addPopupSprite('dove1', p + 'c6_s8_desk1_dove1.png', 165, 144, { vis: ctx.vars.magicSlot === 'dove1', z: 2 });
          ctx.addPopupSprite('dove2', p + 'c6_s8_desk1_dove2.png', 222, 144, { vis: ctx.vars.magicSlot === 'dove2', z: 2 });
          ctx.addPopupSprite('key1', p + 'c6_s8_desk1_key1.png', 165, 144, { vis: ctx.vars.magicSlot === 'key1', z: 2 });
          ctx.addPopupSprite('key2', p + 'c6_s8_desk1_key2.png', 255, 144, { vis: ctx.vars.magicSlot === 'key2', z: 2 });
        },
        onTap: function (ctx, pop) {
          var slot = ctx.vars.magicSlot;
          if (!slot) {
            if (ctx.isEquipped(1)) {
              ctx.useItem(1);
              ctx.vars.magicSlot = 'sword1';
              pop.get('sword1').vis = true;
              ctx.play('snd_s31_10');
            } else if (ctx.isEquipped(6)) {
              ctx.useItem(6);
              ctx.vars.magicSlot = 'dove1';
              pop.get('dove1').vis = true;
              ctx.play('snd_s33_03');
            } else if (ctx.isEquipped(9)) {
              ctx.useItem(9);
              ctx.vars.magicSlot = 'key1';
              pop.get('key1').vis = true;
              ctx.play('snd_s33_03');
            }
          } else if (slot === 'sword1' && ctx.isEquipped(3)) {
            ctx.vars.magicSlot = 'sword2';
            pop.get('sword1').vis = false;
            pop.get('sword2').vis = true;
            ctx.play('snd_s68_01');
            ctx.play('snd_e06');
          } else if (slot === 'sword2') {
            ctx.vars.magicSlot = null;
            pop.get('sword2').vis = false;
            ctx.giveItem(11);
          } else if (slot === 'dove1' && ctx.isEquipped(4)) {
            ctx.vars.magicSlot = 'dove2';
            pop.get('dove1').vis = false;
            pop.get('dove2').vis = true;
            ctx.play('snd_s68_01');
            ctx.play('snd_e06');
          } else if (slot === 'dove2') {
            ctx.vars.magicSlot = null;
            pop.get('dove2').vis = false;
            ctx.giveItem(7);
          } else if (slot === 'key1' && ctx.isEquipped(4)) {
            ctx.vars.magicSlot = 'key2';
            pop.get('key1').vis = false;
            pop.get('key2').vis = true;
            ctx.play('snd_s68_01');
            ctx.play('snd_e06');
          } else if (slot === 'key2') {
            ctx.vars.magicSlot = null;
            pop.get('key2').vis = false;
            ctx.giveItem(10);
          }
        }
      },
      1: {
        bg: 'Game/Chapter6/S8/R1/c6_s8_jackbox1_1.png',
        init: function (ctx) {
          // Frame 2 covers the empty hole until the box is opened.
          var frame = ctx.vars.jackOpen ? 5 : 2;
          ctx.addPopupSprite('clown', 'Game/Chapter6/S8/R1/c6_s8_jackbox1_' + frame + '.png', 0, 0, { z: 2 });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.jackOpen) {
            ctx.vars.jackOpen = true;
            var cl = pop.get('clown');
            setSpImg(cl, 'Game/Chapter6/S8/R1/c6_s8_jackbox1_3.png');
            ctx.after(0.3, function () { setSpImg(cl, 'Game/Chapter6/S8/R1/c6_s8_jackbox1_4.png'); });
            ctx.after(0.6, function () { setSpImg(cl, 'Game/Chapter6/S8/R1/c6_s8_jackbox1_5.png'); });
            ctx.setVis(1, false);
            ctx.setVis(2, true);
            ctx.play('snd_s68_02');
          }
        }
      },
      2: {
        bg: 'Game/Chapter6/S8/R1/c6_s8_boxa_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S8/R1/';
          for (var r = 0; r < 6; r++) {
            ctx.addPopupSprite('s' + r, p + 'c6_s8_boxa_2.png', S68_COL_X[ctx.vars.sliders[r]], S68_ROW_Y[r], { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.boxSolved) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 24) {
            var row = Math.floor((mid - 1) / 4);
            var col = (mid - 1) % 4;
            ctx.vars.sliders[row] = col;
            pop.get('s' + row).x = S68_COL_X[col];
            ctx.play('snd_s26_01');
            var ok = true;
            for (var i = 0; i < 6; i++) {
              if (ctx.vars.sliders[i] !== S68_BOXA_ANS[i]) { ok = false; break; }
            }
            if (ok) {
              ctx.vars.boxSolved = true;
              ctx.setVis(3, false);
              ctx.setVis(4, true);
              ctx.showWorldItem(2);
              ctx.showWorldItem(3);
              ctx.play('snd_e03');
              ctx.play('snd_s31_05');
              ctx.closePopup();
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-9 (Ch6Stage9Layer): Secret Lab — Fly, Spider, 5x4 Bulbs & 5749
  // =========================================================================
  var S69_LEVER = [16, 3, 5, 2, 19, 13, 1, 5, 15, 20, 15, 20, 5, 13, 1, 8, 17, 5, 15, 16];
  var S69_BULB = [
    0,0,0,0,0, 1,0,0,0,0, 1,1,0,0,0, 1,1,1,0,0, 1,1,1,1,0, 1,1,1,1,1,
    0,0,0,0,1, 0,0,0,1,1, 0,0,1,1,1, 0,1,1,1,1, 1,0,0,0,1, 0,1,1,1,0,
    0,1,0,1,0, 1,0,1,0,1, 1,1,0,1,1, 0,0,1,0,0, 1,1,1,0,1, 1,0,1,1,1,
    1,1,0,0,1, 1,0,0,1,1, 1,0,1,0,0, 0,0,1,0,1
  ];
  var S69_P2_X = [143, 256, 368, 480];
  var S69_P2_Y = [32, 98, 165, 233, 300];
  var S69_P3_LCD_X = [300, 330, 360, 390];
  var S69_FAIL_IMG = [
    'Game/Chapter3/S5/R1/c3_s5_lcd_F.png',
    'Game/Chapter3/S5/R1/c3_s5_lcd_A.png',
    'Game/Chapter3/S5/R1/c3_s5_lcd_I.png',
    'Game/Chapter3/S5/R1/c3_s5_lcd_L.png'
  ];

  function s69UpdateBulbs(ctx) {
    // DrawObject (0x38bf14) gates only the three missing center bulbs.
    for (var c = 0; c < 4; c++) {
      var lvPos = ctx.vars.levers[c];
      var bIdx = S69_LEVER[c * 5 + lvPos];
      for (var r = 0; r < 5; r++) {
        var present = r !== 2 || c === 3 || ctx.isVis(8 + c);
        ctx.setVis(11 + c * 5 + r, present && !!S69_BULB[bIdx * 5 + r]);
      }
    }
  }

  DR.registerStage('6-9', {
    init: function (ctx) {
      ctx.vars.flyCaught = false;
      ctx.vars.flyOnWeb = false;
      ctx.vars.cocoonTaken = false;
      ctx.vars.basementOpen = false;
      ctx.vars.basementUnlocked = false;
      // bg3 is an opaque mask for the downstairs room, including its collectibles.
      ctx.objs[32].z = 49;
      ctx.hideWorldItem(4);
      ctx.hideWorldItem(5);
      ctx.vars.bulbsInstalled = 0;
      ctx.vars.levers = [0, 0, 0, 0];
      s69UpdateBulbs(ctx);
      ctx.vars.code = [];
      ctx.vars.failShow = false;
      ctx.vars.exitUnlocked = false;
      ctx.vars.exitOpen = false;
      ctx.vars.flyTimer = 0;
      ctx.vars.flyFrame = 0;
      if (ctx.items[1]) { ctx.items[1].canUse = true; ctx.items[1].keep = 1; }
    },
    onUpdate: function (ctx, dt) {
      ctx.vars.flyTimer += dt;
      if (ctx.vars.flyTimer >= 0.16) {
        ctx.vars.flyTimer = 0;
        ctx.vars.flyFrame = (ctx.vars.flyFrame + 1) % 3;
        var pop = ctx.getPopup();
        var p = 'Game/Chapter6/S9/R1/';
        if (pop && pop.id === 0 && !ctx.vars.flyCaught && pop.get('fly')) {
          setSpImg(pop.get('fly'), p + 'c6_s9_bread_b' + (ctx.vars.flyFrame + 1) + '.png');
        }
        if (pop && pop.id === 1 && pop.get('spider') && !ctx.vars.spiderCrawling) {
          setSpImg(pop.get('spider'), p + (ctx.vars.flyOnWeb ? 'c6_s9_web_act2_8.png' : ('c6_s9_web_act1_' + (ctx.vars.flyFrame + 1) + '.png')));
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.basementUnlocked) {
          if (ctx.isEquipped(7)) {
            ctx.useItem(7);
            ctx.vars.basementUnlocked = true;
            ctx.play('snd_e03');
          }
          return true;
        }
        if (!ctx.vars.basementOpen) {
          ctx.vars.basementOpen = true;
          ctx.swapObj(0, 1);
          ctx.showWorldItem(4);
          ctx.showWorldItem(5);
          ctx.fadeObj(32, 0, 0.5);
          ctx.play('snd_s31_08');
        }
        return true;
      }
      if (!ctx.vars.basementOpen && [2, 5, 6, 7, 22, 23].indexOf(mapId) !== -1) return true;
      if (mapId === 2) {
        if (!ctx.vars.exitUnlocked) return false;
        if (!ctx.vars.exitOpen) {
          ctx.vars.exitOpen = true;
          ctx.setVis(6, false);
          ctx.setVis(7, true);
          ctx.play('snd_s33_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 5) {
        if (ctx.vars.bulbsInstalled < 3 && (ctx.isEquipped(3) || ctx.isEquipped(4) || ctx.isEquipped(5))) {
          ctx.setVis(8 + ctx.equipped - 3, true);
          ctx.useItem();
          ctx.vars.bulbsInstalled++;
          s69UpdateBulbs(ctx);
          ctx.play('snd_s45_03');
        }
        return true;
      }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 7) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 20 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 21 && ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
      if (mapId === 22 && ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
      if (mapId === 23 && ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
      if (mapId === 24 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter6/S9/R1/c6_s9_bread_a1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S9/R1/';
          if (!ctx.vars.flyCaught) ctx.playBgm('snd_s69_01');
          ctx.addPopupSprite('fly', p + (ctx.vars.flyCaught ? 'c6_s9_bread_b4.png' : 'c6_s9_bread_b1.png'), 182, 199, { vis: !ctx.vars.flyCaught, z: 2 });
        },
        onClose: function (ctx) {
          ctx.stopBgm();
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.flyCaught && mid === 1 && ctx.isEquipped(1)) {
            ctx.vars.flyCaught = true;
            ctx.stopBgm();
            pop.get('fly').vis = false;
            ctx.setVis(5, false);
            ctx.giveItem(8);
            ctx.play('snd_s69_02');
          }
        }
      },
      1: {
        bg: 'Game/Chapter6/S9/R1/c6_s9_web.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S9/R1/';
          ctx.addPopupSprite('cocoon', p + 'c6_s9_web_cocoon1.png', 65, 104, { vis: !ctx.vars.cocoonTaken, z: 2 });
          ctx.addPopupSprite('fly', p + 'c6_s9_web_fly1.png', 416, 185, { vis: ctx.vars.flyOnWeb, z: 2 });
          ctx.addPopupSprite('spider', p + (ctx.vars.flyOnWeb ? 'c6_s9_web_act2_8.png' : 'c6_s9_web_act1_1.png'),
            ctx.vars.flyOnWeb ? 358 : 64, ctx.vars.flyOnWeb ? 236 : 186, { z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          var p = 'Game/Chapter6/S9/R1/';
          var mid = ctx.popupMapAt(px, py);
          if (!ctx.vars.flyOnWeb && ctx.isEquipped(8)) {
            ctx.useItem(8);
            ctx.vars.flyOnWeb = true;
            ctx.vars.spiderCrawling = true;
            pop.get('fly').vis = true;
            var sp = pop.get('spider');
            ctx.tween(sp, { x: 358, y: 236 }, 0.56);
            for (var sf = 1; sf <= 8; sf++) {
              (function (frame, delay) {
                ctx.after(delay, function () {
                  if (sp) setSpImg(sp, p + 'c6_s9_web_act2_' + frame + '.png');
                  if (frame === 8) ctx.vars.spiderCrawling = false;
                });
              })(sf, (sf - 1) * 0.08);
            }
            ctx.setVis(3, true);
            ctx.objs[2].x = 345;
            ctx.play('snd_s63_02');
          } else if (ctx.vars.flyOnWeb && !ctx.vars.cocoonTaken && (mid === 1 || hitRect(px, py, 50, 80, 200, 160))) {
            ctx.vars.cocoonTaken = true;
            pop.get('cocoon').vis = false;
            ctx.setVis(4, false);
            ctx.giveItem(6);
          }
        }
      },
      2: {
        bg: 'Game/Chapter6/S9/R1/c6_s9_musicsheet2_1.png',
        init: function (ctx) {
          for (var c = 0; c < 4; c++) {
            ctx.addPopupSprite('lv' + c, 'Game/Chapter6/S9/R1/c6_s9_musicsheet2_2.png', S69_P2_X[c], S69_P2_Y[ctx.vars.levers[c]], { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 20) {
            var col = Math.floor((mid - 1) / 5);
            // Tap IDs run top to bottom. Lever_POS and CH6S9_laver run bottom to top.
            var row = 4 - ((mid - 1) % 5);
            ctx.vars.levers[col] = row;
            pop.get('lv' + col).y = S69_P2_Y[row];
            s69UpdateBulbs(ctx);
            ctx.play('snd_s31_03');
          }
        }
      },
      3: {
        bg: 'Game/Chapter6/S9/R1/c6_s9_door_2_a1.png',
        init: function (ctx) {
          for (var i = 0; i < 4; i++) {
            var dig = ctx.vars.code[i];
            ctx.addPopupSprite('d' + i, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + (dig !== undefined ? dig : 0) + '.png',
              S69_P3_LCD_X[i], 336, { vis: dig !== undefined, z: 2 });
          }
          ctx.addPopupSprite('keyFlash', 'Game/Chapter6/S9/R1/c6_s9_door_2_a2.png', 175, 239, { vis: false, z: 3 });
          ctx.addPopupSprite('okFlash', 'Game/Chapter6/S9/R1/c6_s9_door_2_a3.png', 265, 8, { vis: false, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.exitUnlocked) return;
          var mid = ctx.popupMapAt(px, py);
          var kPos = [
            [175, 239], [266, 239], [354, 239],
            [175, 162], [266, 162], [354, 162],
            [175, 84],  [266, 84],  [355, 84],
            [175, 8]
          ];
          if (mid >= 1 && mid <= 10) {
            var kf = pop.get('keyFlash');
            if (kf) {
              kf.x = kPos[mid - 1][0]; kf.y = kPos[mid - 1][1]; kf.vis = true;
              ctx.after(0.12, function () { if (kf) kf.vis = false; });
            }
            if (ctx.vars.failShow) {
              ctx.vars.failShow = false;
              ctx.vars.code = [];
            }
            var digit = (mid === 10) ? 0 : mid;
            if (ctx.vars.code.length < 4) {
              ctx.vars.code.push(digit);
              for (var i = 0; i < 4; i++) {
                var dsp = pop.get('d' + i);
                if (i < ctx.vars.code.length) {
                  dsp.vis = true;
                  setSpImg(dsp, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + ctx.vars.code[i] + '.png');
                } else {
                  dsp.vis = false;
                }
              }
            }
            ctx.play('snd_s31_06');
          } else if (mid === 11) {
            var okf = pop.get('okFlash');
            if (okf) {
              okf.vis = true;
              ctx.after(0.12, function () { if (okf) okf.vis = false; });
            }
            if (ctx.vars.code.join('') === '5749') {
              ctx.vars.exitUnlocked = true;
              ctx.vars.exitOpen = true;
              ctx.unlocked = true;
              ctx.setVis(6, false);
              ctx.setVis(7, true);
              ctx.play('snd_e13');
              ctx.play('snd_s33_05');
              ctx.closePopup();
            } else {
              ctx.vars.failShow = true;
              ctx.vars.code = [];
              for (var f = 0; f < 4; f++) {
                var fsp = pop.get('d' + f);
                fsp.vis = true;
                setSpImg(fsp, S69_FAIL_IMG[f]);
              }
              ctx.play('snd_e14');
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 6-10 (Ch6Stage10Layer): Spaceship — Monitor 3852, RGB & 4371562
  // =========================================================================
  var S610_P0_LCD_X = [219, 245, 271, 298];

  function s610UpdateRgb(ctx, pop) {
    var p = 'Game/Chapter6/S10/R1/';
    // Native Ch6Stage10PopupLayer (CH6S10R1P3_Obj): 7 layered ray sprites (R, G, B base cones + RG/RB/GB/RGB intersection wedges)
    // ONLY Red requires the Ruby; Green & Blue work immediately.
    var r = !!(ctx.vars.rubyIn && ctx.vars.rgb[0]);
    var g = !!ctx.vars.rgb[1];
    var b = !!ctx.vars.rgb[2];
    if (pop.get('ray_R'))   pop.get('ray_R').vis   = r;
    if (pop.get('ray_G'))   pop.get('ray_G').vis   = g;
    if (pop.get('ray_B'))   pop.get('ray_B').vis   = b;
    if (pop.get('ray_RG'))  pop.get('ray_RG').vis  = r && g;
    if (pop.get('ray_RB'))  pop.get('ray_RB').vis  = r && b;
    if (pop.get('ray_GB'))  pop.get('ray_GB').vis  = g && b;
    if (pop.get('ray_RGB')) pop.get('ray_RGB').vis = r && g && b;
    var num = pop.get('rayNum');
    var key = (r ? 'R' : '') + (g ? 'G' : '') + (b ? 'B' : '');
    if (ctx.vars.filmIn && key === 'RG') {
      num.vis = true; setSpImg(num, p + 'c6_s10_machine_ray_3.png');
    } else if (ctx.vars.filmIn && key === 'RB') {
      num.vis = true; setSpImg(num, p + 'c6_s10_machine_ray_5.png');
    } else if (ctx.vars.filmIn && key === 'GB') {
      num.vis = true; setSpImg(num, p + 'c6_s10_machine_ray_6.png');
    } else {
      num.vis = false;
    }
  }

  DR.registerStage('6-10', {
    init: function (ctx) {
      // Native CH6S10P1_OPACITY starts bright (255); pressing Brightness DOWN (mid=1) reduces white glare to reveal 3852
      ctx.vars.brightness = 4;
      ctx.vars.rockerSwitches = [false, false, false];
      ctx.vars.boxCode = [];
      ctx.vars.boxFail = false;
      ctx.vars.boxOpen = false;
      ctx.vars.rubyIn = false;
      ctx.vars.filmIn = false;
      ctx.vars.rgb = [false, false, false];
      ctx.vars.doorCode = [];
      ctx.vars.doorFail = false;
      ctx.vars.doorUnlocked = false;
      ctx.vars.doorOpen = false;
      ctx.hideWorldItem(3);
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.vars.doorUnlocked) { ctx.play('snd_s7_05'); return true; }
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
      if (mapId === 2 || mapId === 22) {
        if (!ctx.vars.boxOpen) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 7) { ctx.play('snd_e12'); ctx.openPopup(5); return true; }
      if (mapId === 20 && ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 21 && ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter6/S10/R1/c6_s10_box2_1.png',
        init: function (ctx) {
          for (var i = 0; i < 4; i++) {
            var dig = ctx.vars.boxCode[i];
            ctx.addPopupSprite('d' + i, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + (dig !== undefined ? dig : 0) + '.png',
              S610_P0_LCD_X[i], 338, { vis: dig !== undefined, z: 2 });
          }
          ctx.addPopupSprite('keyFlash', 'Game/Chapter6/S10/R1/c6_s10_box2_number_1.png', 116, 227, { vis: false, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.boxOpen) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 9) {
            var kPos = [
              [116, 227], [232, 227], [346, 227],
              [116, 131], [232, 131], [346, 131],
              [116, 37],  [232, 37],  [346, 37]
            ];
            var kf = pop.get('keyFlash');
            if (kf) {
              kf.x = kPos[mid - 1][0]; kf.y = kPos[mid - 1][1];
              setSpImg(kf, 'Game/Chapter6/S10/R1/c6_s10_box2_number_' + mid + '.png');
              kf.vis = true;
              ctx.after(0.12, function () { if (kf) kf.vis = false; });
            }
            if (ctx.vars.boxFail) {
              ctx.vars.boxFail = false;
              ctx.vars.boxCode = [];
            }
            ctx.vars.boxCode.push(mid);
            for (var i = 0; i < 4; i++) {
              var sp = pop.get('d' + i);
              if (i < ctx.vars.boxCode.length) {
                sp.vis = true;
                setSpImg(sp, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + ctx.vars.boxCode[i] + '.png');
              } else {
                sp.vis = false;
              }
            }
            ctx.play('snd_s31_06');
            if (ctx.vars.boxCode.length === 4) {
              if (ctx.vars.boxCode.join('') === '3852') {
                ctx.vars.boxOpen = true;
                ctx.setVis(2, false);
                ctx.setVis(3, true);
                ctx.showWorldItem(3);
                ctx.play('snd_e13');
                ctx.closePopup();
              } else {
                ctx.vars.boxFail = true;
                ctx.vars.boxCode = [];
                for (var f = 0; f < 4; f++) {
                  var fsp = pop.get('d' + f);
                  fsp.vis = true;
                  setSpImg(fsp, S69_FAIL_IMG[f]);
                }
                ctx.play('snd_e14');
              }
            }
          }
        }
      },
      1: {
        bg: 'Game/Chapter6/S10/R1/c6_s10_monitor2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S10/R1/';
          // Native CH6S10R1P1_Obj: [0] password underneath, [1] bright white glare mask on top (opacity=brightness*0.25)
          ctx.addPopupSprite('pass', p + 'c6_s10_monitor2_password.png', 131, 167, { opacity: 1, z: 2 });
          ctx.addPopupSprite('screen', p + 'c6_s10_monitor2_2.png', 2, 56, { opacity: Math.min(1, ctx.vars.brightness * 0.25), z: 3 });
          // Exact CH6S10R1P1_Obj[2..12] button press highlights
          var btns = [
            ['mb_1', 'c6_s10_monitor2_button_down.png', 530, 293],
            ['mb_2', 'c6_s10_monitor2_button_up.png',   467, 295],
            ['mb_3', 'c6_s10_monitor2_button_down.png', 530, 37],
            ['mb_4', 'c6_s10_monitor2_button_up.png',   467, 37],
            ['mb_5', 'c6_s10_monitor2_button1.png',     497, 235],
            ['mb_6', 'c6_s10_monitor2_button1.png',     497, 176],
            ['mb_7', 'c6_s10_monitor2_button1.png',     497, 117],
            ['mb_8', 'c6_s10_monitor2_button2.png',     45,  3],
            ['mb_9', 'c6_s10_monitor2_button2.png',     152, 3],
            ['mb_10', 'c6_s10_monitor2_button2.png',    259, 3],
            ['mb_11', 'c6_s10_monitor2_button2.png',    364, 3]
          ];
          for (var b = 0; b < btns.length; b++) {
            var opts = { vis: true, z: 4 };
            if (b >= 4 && b <= 6) opts.flipX = !!(ctx.vars.rockerSwitches && ctx.vars.rockerSwitches[b - 4]);
            ctx.addPopupSprite(btns[b][0], p + btns[b][1], btns[b][2], btns[b][3], opts);
          }
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 5 && mid <= 7) {
            var rIdx = mid - 5;
            if (!ctx.vars.rockerSwitches) ctx.vars.rockerSwitches = [false, false, false];
            ctx.vars.rockerSwitches[rIdx] = !ctx.vars.rockerSwitches[rIdx];
            var rsp = pop.get('mb_' + mid);
            if (rsp) rsp.flipX = ctx.vars.rockerSwitches[rIdx];
          } else if (mid >= 1 && mid <= 11) {
            var bsp = pop.get('mb_' + mid);
            if (bsp) {
              bsp.vis = false;
              ctx.after(0.14, function () { if (bsp) bsp.vis = true; });
            }
          }
          if (mid === 1 || mid === 2) {
            // mid=1 is DOWN (lowers brightness glare 4->0 revealing 3852); mid=2 is UP (raises glare 0->4)
            ctx.vars.brightness = Math.max(0, Math.min(4, ctx.vars.brightness + (mid === 2 ? 1 : -1)));
            pop.get('screen').opacity = ctx.vars.brightness * 0.25;
            if (ctx.vars.brightness === 0) ctx.setVis(4, true);
            ctx.play('snd_s31_03');
          } else if (mid >= 3 && mid <= 11) {
            ctx.play('snd_s35_02');
          }
        }
      },
      2: { bg: 'Game/Chapter6/S10/R1/c6_s10_monitor2.png' },
      3: {
        bg: 'Game/Chapter6/S10/R1/c6_s10_machine_1.png',
        init: function (ctx, pop) {
          var p = 'Game/Chapter6/S10/R1/';
          ctx.addPopupSprite('btnR', p + 'c6_s10_machine_button.png', 107, 327, { vis: true, z: 2 });
          ctx.addPopupSprite('btnG', p + 'c6_s10_machine_button.png', 286, 353, { vis: true, z: 2 });
          ctx.addPopupSprite('btnB', p + 'c6_s10_machine_button.png', 461, 328, { vis: true, z: 2 });
          ctx.addPopupSprite('film', p + 'c6_s10_machine_part.png', 180, 12, { vis: ctx.vars.filmIn, z: 3 });
          ctx.addPopupSprite('ray_R',   p + 'c6_s10_machine_ray_R.png',   171, 51, { vis: false, z: 4.1 });
          ctx.addPopupSprite('ray_G',   p + 'c6_s10_machine_ray_G.png',   171, 51, { vis: false, z: 4.2 });
          ctx.addPopupSprite('ray_B',   p + 'c6_s10_machine_ray_B.png',   171, 51, { vis: false, z: 4.3 });
          ctx.addPopupSprite('ray_RG',  p + 'c6_s10_machine_ray_RG.png',  171, 51, { vis: false, z: 4.4 });
          ctx.addPopupSprite('ray_RB',  p + 'c6_s10_machine_ray_RB.png',  171, 51, { vis: false, z: 4.5 });
          ctx.addPopupSprite('ray_GB',  p + 'c6_s10_machine_ray_GB.png',  171, 51, { vis: false, z: 4.6 });
          ctx.addPopupSprite('ray_RGB', p + 'c6_s10_machine_ray_RGB.png', 171, 51, { vis: false, z: 4.7 });
          ctx.addPopupSprite('rayNum',  p + 'c6_s10_machine_ray_3.png',   283, 68, { vis: false, z: 5 });
          s610UpdateRgb(ctx, pop);
        },
        onTap: function (ctx, pop, px, py) {
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 3) {
            var btnName = ['btnR', 'btnG', 'btnB'][mid - 1];
            var bsp = pop.get(btnName);
            if (bsp) {
              bsp.vis = false;
              ctx.after(0.12, function () { if (bsp) bsp.vis = true; });
            }
            ctx.vars.rgb[mid - 1] = !ctx.vars.rgb[mid - 1];
            s610UpdateRgb(ctx, pop);
            ctx.play('snd_s31_02');
          } else if (mid === 4 && !ctx.vars.filmIn && ctx.isEquipped(3)) {
            ctx.useItem(3);
            ctx.vars.filmIn = true;
            pop.get('film').vis = true;
            s610UpdateRgb(ctx, pop);
            ctx.play('snd_s45_03');
          }
        }
      },
      4: {
        bg: 'Game/Chapter6/S10/R1/c6_s10_machinebody2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S10/R1/';
          ctx.addPopupSprite('glow', p + 'c6_s10_machinebody2_2.png', 158, 151, { vis: true, z: 2 });
          ctx.addPopupSprite('ruby', p + 'c6_s10_machinebody2_ruby.png', 128, 154, { vis: ctx.vars.rubyIn, z: 3 });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.rubyIn && ctx.isEquipped(5)) {
            ctx.useItem(5);
            ctx.vars.rubyIn = true;
            pop.get('ruby').vis = true;
            ctx.setVis(5, true);
            ctx.play('snd_s45_03');
            ctx.play('snd_e03');
          }
        }
      },
      5: {
        bg: 'Game/Chapter6/S10/R1/c6_s10_door2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter6/S10/R1/';
          ctx.addPopupSprite('okLed', p + 'c6_s10_door2_open.png', 155, 18, { vis: ctx.vars.doorUnlocked, z: 2 });
          ctx.addPopupSprite('failLed', p + 'c6_s10_door2_fail.png', 376, 18, { vis: ctx.vars.doorFail, z: 2 });
          ctx.addPopupSprite('keyFlash', p + 'c6_s10_door2_number.png', 155, 249, { vis: false, z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.doorUnlocked) return;
          var mid = ctx.popupMapAt(px, py);
          if (mid >= 1 && mid <= 10) {
            var kPos = [
              [155, 249], [266, 249], [376, 249],
              [155, 172], [266, 172], [376, 172],
              [155, 94],  [266, 94],  [376, 94],
              [266, 18]
            ];
            var kf = pop.get('keyFlash');
            if (kf) {
              kf.x = kPos[mid - 1][0]; kf.y = kPos[mid - 1][1]; kf.vis = true;
              ctx.after(0.12, function () { if (kf) kf.vis = false; });
            }
            ctx.vars.doorFail = false;
            pop.get('failLed').vis = false;
            var d = (mid === 10) ? 0 : mid;
            ctx.vars.doorCode.push(d);
            ctx.play('snd_s31_06');
            if (ctx.vars.doorCode.length === 7) {
              if (ctx.vars.doorCode.join('') === '4371562') {
                ctx.vars.doorUnlocked = true;
                ctx.vars.doorOpen = true;
                ctx.unlocked = true;
                pop.get('okLed').vis = true;
                ctx.setVis(0, false);
                ctx.setVis(1, true);
                ctx.play('snd_e03');
                ctx.play('snd_s33_05');
                ctx.closePopup();
              } else {
                ctx.vars.doorCode = [];
                ctx.vars.doorFail = true;
                pop.get('failLed').vis = true;
                ctx.play('snd_e14');
              }
            }
          } else if (mid === 11) {
            if (ctx.vars.doorCode.join('') === '4371562') {
              ctx.vars.doorUnlocked = true;
              ctx.vars.doorOpen = true;
              ctx.unlocked = true;
              pop.get('okLed').vis = true;
              ctx.setVis(0, false);
              ctx.setVis(1, true);
              ctx.play('snd_e03');
              ctx.play('snd_s33_05');
              ctx.closePopup();
            } else {
              ctx.vars.doorCode = [];
              ctx.vars.doorFail = true;
              pop.get('failLed').vis = true;
              ctx.play('snd_e14');
            }
          } else if (mid === 12) {
            ctx.vars.doorCode = [];
            ctx.vars.doorFail = false;
            pop.get('failLed').vis = false;
            ctx.play('snd_s31_06');
          }
        }
      }
    }
  });
})();

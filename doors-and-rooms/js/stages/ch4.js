// Chapter 4 Stages (Doors & Rooms v1.9.4 — Stages 4-1 through 4-11)
// Faithfully ported from libMyGame.so disassembly & game_data.js
(function () {
  var DR = window.DR;

  function hitRect(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  // =========================================================================
  // Stage 4-1 (Ch4Stage1Layer): 5x5 Crushing Ceiling Coordinate Floor Grid
  // Hint on wall (mapId 26 -> Popup 0): 1524334251 -> (1,5),(2,4),(3,3),(4,2),(5,1)
  // Exact correct mapIds: 16 (1-5), 12 (2-4), 8 (3-3), 4 (4-2), 25 (5-1)
  // Wrong tile lowers ceiling (objs[52..54]); 3 wrong -> Bad Ending!
  // =========================================================================
  var S41_CORRECT = { 16: true, 12: true, 8: true, 4: true, 25: true };

  DR.registerStage('4-1', {
    init: function (ctx) {
      ctx.vars.pressed = {};
      ctx.vars.goodCount = 0;
      ctx.vars.wrongCount = 0;
      ctx.vars.doorOpen = false;
      for (var i = 52; i <= 54; i++) {
        if (ctx.objs[i]) ctx.objs[i].z = 40 + i * 0.01;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 27) {
        if (!ctx.unlocked) {
          ctx.play('snd_e15');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, true);
          ctx.play('snd_e01');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 26) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId >= 1 && mapId <= 25 && !ctx.unlocked) {
        if (ctx.vars.pressed[mapId]) return true;
        ctx.vars.pressed[mapId] = true;
        // Toggle tile sprite: objs[1 + mapId] -> objs[26 + mapId]
        ctx.setVis(1 + mapId, false);
        ctx.setVis(26 + mapId, true);
        if (S41_CORRECT[mapId]) {
          ctx.vars.goodCount++;
          ctx.play('snd_s41_01');
          if (ctx.vars.goodCount >= 5) {
            ctx.unlocked = true;
            ctx.vars.doorOpen = true;
            ctx.setVis(0, false);
            ctx.setVis(1, true);
            ctx.play('snd_e01');
          }
        } else {
          ctx.vars.wrongCount++;
          ctx.play('snd_s5_01');
          var blk = 51 + ctx.vars.wrongCount;
          if (blk > 52) ctx.setVis(blk - 1, false);
          if (blk >= 52 && blk <= 54) ctx.setVis(blk, true);
          if (ctx.vars.wrongCount >= 3) {
            ctx.gameOver();
          }
        }
        return true;
      }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter4/S1/R1/c4_s1_hint.png', onTap: function (ctx) { ctx.closePopup(); } }
    }
  });

  // =========================================================================
  // Stage 4-2 (Ch4Stage2Layer): O/X Maze Path Trap
  // 1. Pick up hammer (1) & skull (2) -> combine -> bone powder (3).
  // 2. Apply bone powder to wall graffiti (mapId 2 / Popup 0) -> reveals O/X grid.
  // 3. Enter 15-move path on keypad (mapId 3 -> Popup 1):
  //    Buttons: 0=Down, 1=Left, 2=Up, 3=Right
  //    Path: → ↓↓ →→ ↑ →→ ↓↓ ← ↓↓ →→ = [3,0,0,3,3,2,3,3,0,0,1,0,0,3,3]
  //    Wrong step -> Bad Ending!
  // =========================================================================
  var S42_PATH = [3, 0, 0, 3, 3, 2, 3, 3, 0, 0, 1, 0, 0, 3, 3];

  DR.registerStage('4-2', {
    init: function (ctx) {
      ctx.vars.powdered = false;
      ctx.vars.step = 0;
      ctx.vars.doorOpen = false;
      // Ensure bg_1/bg_2 sit behind door/objects properly
      if (ctx.objs[0]) ctx.objs[0].z = 1;
      if (ctx.objs[1]) ctx.objs[1].z = 1.5;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_e15');
          return true;
        }
        ctx.clearStage();
        return true;
      }
      if (mapId === 2) {
        if (!ctx.vars.powdered && ctx.isEquipped(3)) {
          ctx.vars.powdered = true;
          ctx.useItem(3);
          ctx.setVis(3, false);
          ctx.setVis(4, true);
          ctx.play('snd_s34_09');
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
      if (mapId === 10 && ctx.items[2] && ctx.items[2].state === 0) {
        ctx.pickupItem(2);
        return true;
      }
      if (mapId === 11 && ctx.items[1] && ctx.items[1].state === 0) {
        ctx.pickupItem(1);
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: Wall O/X Graffiti
      0: {
        bg: 'Game/Chapter4/S2/R1/c4_s2_hint_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('ox', 'Game/Chapter4/S2/R1/c4_s2_hint_2.png', 0, 0, {
            vis: ctx.vars.powdered, w: 600, h: 400, z: 2
          });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.powdered && ctx.isEquipped(3)) {
            ctx.vars.powdered = true;
            ctx.useItem(3);
            ctx.setVis(3, false);
            ctx.setVis(4, true);
            pop.sprites[0].vis = true;
            ctx.play('snd_s34_09');
          } else {
            ctx.closePopup();
          }
        }
      },
      // Popup 1: 4-Arrow Maze Input (CH4S2R1P1_ObjPos & ObjPos2: full-screen button_0..3 at (0,0), X.Y LCD at (308,301),(341,301) + dot (333,301))
      1: {
        bg: 'Game/Chapter4/S2/R1/c4_s2_password2.png',
        init: function (ctx, pop) {
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('btn_' + i, 'Game/Chapter4/S2/R1/c4_s2_password2_button_' + i + '.png', 0, 0, {
              vis: true, z: 2
            });
          }
          var px0 = 0, py0 = 0;
          for (var s = 0; s < ctx.vars.step && s < S42_PATH.length; s++) {
            var d = S42_PATH[s];
            if (d === 0) py0++; else if (d === 1) px0--; else if (d === 2) py0--; else if (d === 3) px0++;
          }
          ctx.addPopupSprite('cnt_x', 'Game/Chapter3/S7/R1/c3_s7_lcd_' + Math.max(0, Math.min(9, px0)) + '.png', 308, 301, { z: 3 });
          ctx.addPopupSprite('cnt_dot', 'Game/Chapter2/S9/R1/c2_s9_dot.png', 333, 301, { z: 3 });
          ctx.addPopupSprite('cnt_y', 'Game/Chapter3/S7/R1/c3_s7_lcd_' + Math.max(0, Math.min(9, py0)) + '.png', 341, 301, { z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var bpos = [[34, 113], [167, 113], [301, 113], [436, 113]];
          for (var i = 0; i < 4; i++) {
            if (hitRect(px, py, bpos[i][0], bpos[i][1], 133, 129)) {
              ctx.play('snd_s10_01');
              var bsp = pop.get('btn_' + i);
              if (bsp) {
                bsp.vis = false;
                ctx.after(0.15, function () { if (bsp) bsp.vis = true; });
              }

              if (S42_PATH[ctx.vars.step] === i) {
                ctx.vars.step++;
                var cx = 0, cy = 0;
                for (var s = 0; s < ctx.vars.step && s < S42_PATH.length; s++) {
                  var d = S42_PATH[s];
                  if (d === 0) cy++; else if (d === 1) cx--; else if (d === 2) cy--; else if (d === 3) cx++;
                }
                var sx = pop.get('cnt_x'), sy = pop.get('cnt_y');
                if (sx) { sx.imgPath = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + Math.max(0, Math.min(9, cx)) + '.png'; sx.img = DR.getImg(sx.imgPath); }
                if (sy) { sy.imgPath = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + Math.max(0, Math.min(9, cy)) + '.png'; sy.img = DR.getImg(sy.imgPath); }

                if (ctx.vars.step >= S42_PATH.length) {
                  ctx.unlocked = true;
                  ctx.vars.doorOpen = true;
                  ctx.setVis(2, true);
                  ctx.setVis(5, false);
                  ctx.setVis(6, true);
                  ctx.play('snd_e13');
                  ctx.after(0.7, function () {
                    ctx.play('snd_e01');
                    ctx.closePopup();
                  });
                }
              } else {
                // Stepped on X -> Spike Trap Bad Ending!
                pop._locked = true;
                ctx.setVis(7, true);
                ctx.closePopup();
                ctx.gameOver();
              }
              return;
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 4-3 (Ch4Stage3Layer): Saw Wall Gear Machine
  // 1. Collect hammer (1), pipe (2, mapId 18/19), memo (3), purple gear (4), blue gear (5), yellow gear (8).
  // 2. Shake corpse (mapId 2 -> objs[2]->objs[3]) -> collect red gear (6, mapId 14) & green gear (7, mapId 13).
  // 3. Combine hammer (1) + pipe (2) -> hex pipe (11). Use hex pipe on ceiling gear (mapId 3 / Popup 0) -> drops black gear (9) at mapId 12!
  // 4. Combine blue (5) + yellow (8) -> mixed green gear (10). (Dismantling fragile green gear 7 breaks it!)
  // 5. Install gears in wall device (mapId 4 -> Popup 1, native Ch4Stage3PopupLayer::init [6, 10, 9]):
  //    Slot 0 / pm 1 (top-left "18"): Red gear (item 6)
  //    Slot 1 / pm 2 (bottom-mid "green"): Mixed blue+yellow gear (item 10)
  //    Slot 2 / pm 3 (top-right "Hexagon"): Black gear (item 9)
  //    Once all 3 gears are installed, all 6 gears spin; wrong combo -> Saw Trap Bad Ending!
  // =========================================================================
  DR.registerStage('4-3', {
    init: function (ctx) {
      ctx.vars.manShaken = false;
      ctx.vars.blackDropped = false;
      ctx.vars.slots = [0, 0, 0]; // itemId installed in slots 0, 1, 2
      ctx.vars.doorOpen = false;
      // Native Ch4Stage3Layer::createObjEv (0x330a6e) & createItemEv (0x330c46):
      // crushing spiked wall objs[5] at z=3 above everything; all world items at z=0 behind room objs (z=1)
      if (ctx.objs[5]) ctx.objs[5].z = 40;
      for (var i = 1; i <= 9; i++) {
        if (ctx.items[i] && ctx.items[i].sprite) ctx.items[i].sprite.z = 5 + i * 0.01;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      // Pipe (item 2) leans on right wall across mapId 18 & 19 before door is revealed
      if ((mapId === 18 || mapId === 19) && !ctx.unlocked && ctx.items[2] && ctx.items[2].state === 0) {
        ctx.pickupItem(2);
        return true;
      }
      if (mapId === 1 || mapId === 18 || (mapId === 19 && ctx.unlocked)) {
        if (!ctx.unlocked) {
          ctx.play('snd_e15');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, true);
          ctx.play('snd_e01');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) {
        if (!ctx.vars.manShaken) {
          ctx.vars.manShaken = true;
          ctx.setVis(2, false);
          ctx.setVis(3, true);
          ctx.play('snd_s43_01');
        }
        return true;
      }
      if (mapId === 3) {
        if (ctx.vars.blackDropped) return true;
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 4) {
        if (ctx.unlocked) return true;
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      // Room items (exact native Ch4Stage3Layer::onTouchEnded switch table)
      if (mapId === 12 && ctx.vars.blackDropped && ctx.items[9] && ctx.items[9].state === 0) {
        ctx.pickupItem(9);
        return true;
      }
      var mapToItem = { 10: 1, 11: 5, 13: 7, 14: 6, 15: 3, 16: 8, 17: 4 };
      if (mapToItem[mapId]) {
        var iid = mapToItem[mapId];
        if (ctx.items[iid] && ctx.items[iid].state === 0) {
          if ((iid === 6 || iid === 7) && !ctx.vars.manShaken) return true;
          ctx.pickupItem(iid);
          return true;
        }
      }
      return false;
    },
    popups: {
      // Popup 0: Ceiling Hex Bolt holding Black Gear (item 9)
      // c4_s3_ceiling.png has the hex bolt; c4_s3_ceiling_1.png is the bolt-removed overlay (native vis=0 -> 1).
      0: {
        bg: 'Game/Chapter4/S3/R1/c4_s3_ceiling.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('bolt', 'Game/Chapter4/S3/R1/c4_s3_ceiling_1.png', 0, 0, {
            vis: ctx.vars.blackDropped, z: 2
          });
        },
        onTap: function (ctx, pop) {
          if (pop._busy) return;
          if (!ctx.vars.blackDropped && ctx.isEquipped(11)) {
            pop._busy = true;
            ctx.vars.blackDropped = true;
            ctx.popupClear[0] = 1;
            ctx.useItem(11);
            ctx.setVis(4, false);
            if (ctx.items[9]) {
              ctx.items[9].state = 0;
              if (ctx.items[9].sprite) ctx.items[9].sprite.vis = true;
            }
            var bsp = pop.get('bolt');
            if (bsp) bsp.vis = true;
            ctx.play('snd_s43_03');
            ctx.after(0.45, function () { ctx.closePopup(); });
          } else {
            ctx.closePopup();
          }
        }
      },
      // Popup 1: Wall 3-Gear Device (CH4S3R1P4_ObjPos; native answer [6, 10, 9])
      1: {
        bg: 'Game/Chapter4/S3/R1/c4_s3_device_bg_1.png',
        init: function (ctx, pop) {
          var fixedPos = [[158, 126], [295, 302], [446, 148]];
          for (var f = 0; f < 3; f++) {
            ctx.addPopupSprite('fix_' + f, 'Game/Chapter4/S3/R1/c4_s3_device_2.png', fixedPos[f][0], fixedPos[f][1], {
              ax: 0.5, ay: 0.5, z: 3
            });
          }
          var spos = [[136, 254], [284, 126], [466, 271]];
          var gearImg = {
            4: 'c4_s3_device_4.png',
            5: 'c4_s3_device_5.png',
            6: 'c4_s3_device_6.png',
            7: 'c4_s3_device_7.png',
            8: 'c4_s3_device_8.png',
            9: 'c4_s3_device_9.png',
            10: 'c4_s3_device_10.png'
          };
          for (var i = 0; i < 3; i++) {
            var iid = ctx.vars.slots[i];
            ctx.addPopupSprite('slot_' + i, 'Game/Chapter4/S3/R1/' + (gearImg[iid] || 'c4_s3_device_2.png'), spos[i][0], spos[i][1], {
              ax: 0.5, ay: 0.5, vis: iid > 0, z: 2
            });
          }
          ctx.addPopupSprite('frame', 'Game/Chapter4/S3/R1/c4_s3_device_bg_2.png', 0, 0, { z: 4 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._busy) return;
          var pm = ctx.popupMapAt(px, py);
          var slot = (pm >= 1 && pm <= 3) ? (pm - 1) : -1;
          if (slot < 0) return;
          var eq = ctx.equipped;
          if (!eq || eq < 4 || eq > 10) return;
          if (ctx.vars.slots[slot] > 0) return;

          var gearImg = {
            4: 'c4_s3_device_4.png', 5: 'c4_s3_device_5.png', 6: 'c4_s3_device_6.png',
            7: 'c4_s3_device_7.png', 8: 'c4_s3_device_8.png', 9: 'c4_s3_device_9.png', 10: 'c4_s3_device_10.png'
          };
          ctx.vars.slots[slot] = eq;
          ctx.useItem(eq);
          var sp = pop.get('slot_' + slot);
          sp.imgPath = 'Game/Chapter4/S3/R1/' + gearImg[eq];
          sp.img = DR.getImg(sp.imgPath);
          sp.vis = true;
          ctx.play('snd_s43_02');

          // Evaluate only once all 3 gear slots are filled (native Ch4Stage3PopupLayer::onTouchEnded 0x332538)
          if (ctx.vars.slots[0] > 0 && ctx.vars.slots[1] > 0 && ctx.vars.slots[2] > 0) {
            pop._busy = true;
            var ok = (ctx.vars.slots[0] === 6 && ctx.vars.slots[1] === 10 && ctx.vars.slots[2] === 9);
            for (var g = 0; g < 3; g++) {
              ctx.tween(pop.get('fix_' + g), { rot: 360 }, 1.2);
              ctx.tween(pop.get('slot_' + g), { rot: -360 }, 1.2);
            }
            ctx.play('snd_s43_04');
            if (ok) {
              ctx.unlocked = true;
              ctx.popupClear[1] = 1;
              ctx.setVis(0, true);
              ctx.setVis(1, false);
              ctx.after(1.2, function () {
                ctx.play('snd_s43_05');
                ctx.closePopup();
              });
            } else {
              // Wrong combination -> crushing saw trap Bad Ending!
              ctx.after(1.2, function () {
                ctx.setVis(5, true);
                ctx.play('snd_e10');
                ctx.closePopup();
                ctx.gameOver();
              });
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 4-4 (Ch4Stage4Layer): 4 Binary Blades — Password {8, 5, 3, 4} (any order)
  // Native escalating trap: Round 1 (1 btn), Round 2 (2 btns), Round 3 (3 btns),
  // Round 4 (4 btns -> all 4 blades shut -> Bad Ending).
  // Native createObj negates knife_4 y (94 -> -94) and uses exact retract/extend tables.
  // =========================================================================
  DR.registerStage('4-4', {
    init: function (ctx) {
      var RETRACT = [[65, 204], [351, 676], [936, 159], [333, -94]];
      for (var k = 0; k < 4; k++) {
        if (ctx.objs[4 + k]) {
          ctx.objs[4 + k].x = RETRACT[k][0];
          ctx.objs[4 + k].y = RETRACT[k][1];
        }
      }
      // Preserve native draw order: door (0..3) < knives (4..7) < bg2 (8) < buttons (9..16)
      ctx.vars.RETRACT = RETRACT;
      ctx.vars.EXTEND = [[334, 204], [351, 436], [606, 159], [333, 159]];
      ctx.vars.round = 0;      // 0..3 -> triggers on 1, 2, 3, 4 buttons
      ctx.vars.pressed = [];   // selected blade indices (0..3) in current round
      ctx.vars.busy = false;
      ctx.vars.pwInput = [];
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.busy) return true;
      if (mapId === 1) {
        if (ctx.unlocked) {
          if (!ctx.vars.doorOpen) {
            ctx.vars.doorOpen = true;
            ctx.setVis(0, false);
            ctx.setVis(2, false);
            ctx.setVis(3, false);
            ctx.fadeObj(1, 1, 0.5);
            ctx.play('snd_e01');
          } else {
            ctx.clearStage();
          }
          return true;
        }
        // Native blocks keypad while round buttons are mid-selection
        if (ctx.vars.pressed.length > 0) return true;
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId >= 2 && mapId <= 5) {
        var idx = mapId - 2;
        if (ctx.vars.round > 3) return true;
        if (ctx.vars.pressed.indexOf(idx) !== -1) return true;
        ctx.vars.pressed.push(idx);
        ctx.setVis(9 + idx * 2, false);
        ctx.setVis(10 + idx * 2, true);
        ctx.play('snd_s41_01');

        var needed = ctx.vars.round + 1;
        if (ctx.vars.pressed.length === needed) {
          ctx.vars.round++;
          ctx.vars.busy = true;
          var active = ctx.vars.pressed.slice();
          var EXTEND = ctx.vars.EXTEND;
          var RETRACT = ctx.vars.RETRACT;
          ctx.play('snd_s44_01');

          if (needed >= 4) {
            // 4th round: all 4 blades close inward -> Bad Ending
            for (var i = 0; i < active.length; i++) {
              var b = active[i];
              ctx.moveObj(4 + b, EXTEND[b][0], EXTEND[b][1], 1.5, i === active.length - 1 ? function () {
                ctx.gameOver();
              } : null);
            }
          } else {
            // Rounds 1..3: slide selected blades in (1.5s), hold 5.0s, retract (1.5s)
            for (var j = 0; j < active.length; j++) {
              (function (b, isLast) {
                ctx.moveObj(4 + b, EXTEND[b][0], EXTEND[b][1], 1.5, function () {
                  ctx.after(5.0, function () {
                    if (isLast) ctx.play('snd_s44_01');
                    ctx.moveObj(4 + b, RETRACT[b][0], RETRACT[b][1], 1.5, function () {
                      ctx.setVis(9 + b * 2, true);
                      ctx.setVis(10 + b * 2, false);
                      if (isLast) {
                        ctx.vars.pressed = [];
                        ctx.vars.busy = false;
                      }
                    });
                  });
                });
              })(active[j], j === active.length - 1);
            }
          }
        }
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: 4-Digit Binary Answer Keypad ({8, 5, 3, 4} in any order)
      0: {
        bg: 'Game/Chapter4/S4/R1/c4_s4_password1.png',
        init: function (ctx, pop) {
          var kp = [
            [159, 232], [245, 232], [331, 232],
            [159, 144], [245, 144], [331, 144],
            [159, 56],  [245, 56],  [331, 56]
          ];
          pop.vars.kp = kp;
          pop.vars.pressedKey = -1;
          // Native z-order: btn_flash at z=5 (BEHIND digits), digits k_0..k_8 at z=6, LEDs at z=9
          ctx.addPopupSprite('btn_flash', 'Game/Chapter4/S4/R1/c4_s4_password_button.png', 159, 232, { vis: false, z: 5 });
          for (var i = 0; i < 9; i++) {
            ctx.addPopupSprite('k_' + i, 'Game/Chapter4/S4/R1/c4_s4_password_' + i + '.png', kp[i][0], kp[i][1], { z: 6 });
          }
          ctx.addPopupSprite('led_err', 'Game/Chapter4/S4/R1/c4_s4_password2.png', 0, 0, { vis: !ctx.unlocked, z: 9 });
          ctx.addPopupSprite('led_ok', 'Game/Chapter4/S4/R1/c4_s4_password3.png', 0, 0, { vis: ctx.unlocked, z: 9 });
          ctx.vars.pwInput = [];
        },
        onDown: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var kp = pop.vars.kp;
          if (pop.vars.pressedKey >= 0) {
            var prev = pop.get('k_' + pop.vars.pressedKey);
            if (prev) prev.y = kp[pop.vars.pressedKey][1];
            pop.vars.pressedKey = -1;
            var pbf = pop.get('btn_flash');
            if (pbf) pbf.vis = false;
          }
          for (var i = 0; i < 9; i++) {
            if (hitRect(px, py, kp[i][0], kp[i][1], 69, 69)) {
              pop.vars.pressedKey = i;
              var sp = pop.get('k_' + i);
              if (sp) sp.y = kp[i][1] - 10;
              var bf = pop.get('btn_flash');
              if (bf) { bf.x = kp[i][0]; bf.y = kp[i][1]; bf.vis = true; }
              return;
            }
          }
        },
        onUp: function (ctx, pop, px, py) {
          var i = pop.vars.pressedKey;
          if (i < 0) return;
          pop.vars.pressedKey = -1;
          var kp = pop.vars.kp;
          var sp = pop.get('k_' + i);
          if (sp) sp.y = kp[i][1];
          var bf = pop.get('btn_flash');
          if (bf) bf.vis = false;
          if (ctx.unlocked || pop._locked) return;

          ctx.play('snd_s10_01');
          ctx.vars.pwInput.push(i + 1);
          if (ctx.vars.pwInput.length === 4) {
            // Native checks multiset equality with {8, 5, 3, 4} (order-independent)
            var sorted = ctx.vars.pwInput.slice().sort(function (a, b) { return a - b; }).join('');
            if (sorted === '3458') {
              ctx.unlocked = true;
              pop._locked = true;
              // Unlock shows green LED on still-closed hatch; tapping hatch opens it
              ctx.setVis(2, false);
              ctx.setVis(3, true);
              pop.get('led_err').vis = false;
              pop.get('led_ok').vis = true;
              ctx.play('snd_e13');
              ctx.after(0.5, function () {
                ctx.closePopup();
              });
            } else {
              pop._locked = true;
              ctx.play('snd_e14');
              var errLed = pop.get('led_err');
              if (errLed) {
                var blink = function (n) {
                  if (n <= 0) {
                    errLed.opacity = 1;
                    ctx.vars.pwInput = [];
                    pop._locked = false;
                    return;
                  }
                  ctx.tween(errLed, { opacity: 0 }, 0.1, function () {
                    ctx.tween(errLed, { opacity: 1 }, 0.1, function () { blink(n - 1); });
                  });
                };
                blink(3);
              } else {
                ctx.after(0.6, function () {
                  ctx.vars.pwInput = [];
                  pop._locked = false;
                });
              }
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 4-5 (Ch4Stage5Layer): Poison Gas Pipe, Teddy Bear Emerald & Abacus 389465
  // 1. Collect water (1), spanner (2), match (3), teddy bear (4).
  // 2. Dismantle teddy bear (4 -> 7,9,10,11,12,15); dismantle 7 -> emerald (6); dismantle 12 -> cotton (13).
  // 3. Combine water (1) + cotton (13) -> wet cotton (14).
  // 4. Use spanner (2) on pipe (mapId 14) -> collect pipe (5), starts poison gas leak (objs[5], 30s timer -> Bad Ending if unplugged!).
  // 5. Plug gas leak (mapId 14) with wet cotton (14) -> stops leak (objs[1] vis).
  // 6. Light candle (mapId 3) with match (3), place pipe (5), place emerald (6) -> projects "389465" (objs[3]).
  // 7. Set abacus (mapId 2 -> Popup 0) to 3-8-9-4-6-5 -> unlocks door (objs[0])!
  // =========================================================================
  var S45_COL_X = [62, 140, 220, 300, 377, 457];
  var S45_ANS = [3, 8, 9, 4, 6, 5];

  DR.registerStage('4-5', {
    init: function (ctx) {
      ctx.vars.candleLit = false;
      ctx.vars.pipePlaced = false;
      ctx.vars.emeraldPlaced = false;
      ctx.vars.pipeRemoved = false;
      ctx.vars.gasPlugged = false;
      ctx.vars.gasTimer = 0;
      ctx.vars.abTop = [0, 0, 0, 0, 0, 0]; // 0 or 1 (worth 5)
      ctx.vars.abBot = [0, 0, 0, 0, 0, 0]; // 0..4 (worth 1 each)
    },
    onUpdate: function (ctx, dt) {
      if (ctx.vars.pipeRemoved && !ctx.vars.gasPlugged && !ctx.dead) {
        ctx.vars.gasTimer += dt;
        // Gentle gas pulse
        if (ctx.objs[5]) ctx.objs[5].opacity = 0.55 + Math.sin(ctx.elapsed * 4) * 0.25;
        if (ctx.vars.gasTimer >= 35) {
          ctx.gameOver();
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_e15');
          return true;
        }
        ctx.clearStage();
        return true;
      }
      if (mapId === 2) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 3) {
        if (!ctx.vars.candleLit && ctx.isEquipped(3)) {
          ctx.vars.candleLit = true;
          ctx.useItem(3);
          ctx.setVis(4, true);
          ctx.play('snd_s45_01');
          return true;
        }
        if (ctx.vars.candleLit && !ctx.vars.pipePlaced && ctx.isEquipped(5)) {
          ctx.vars.pipePlaced = true;
          ctx.useItem(5);
          // Native Ch4Stage5Layer::onTouchEnded (0x337fde..0x337fe8): hides lit candle (objs[4]) and shows pipe over it (objs[2])
          ctx.setVis(4, false);
          ctx.setVis(2, true);
          ctx.play('snd_s31_10');
          return true;
        }
        if (ctx.vars.pipePlaced && !ctx.vars.emeraldPlaced && ctx.isEquipped(6)) {
          ctx.vars.emeraldPlaced = true;
          ctx.useItem(6);
          ctx.setVis(3, true);
          ctx.play('snd_s45_03');
          return true;
        }
        return true;
      }
      if (mapId === 14) {
        if (!ctx.vars.pipeRemoved) {
          if (ctx.isEquipped(2)) {
            ctx.vars.pipeRemoved = true;
            ctx.useItem(2);
            ctx.pickupItem(5);
            ctx.setVis(5, true);
            ctx.play('snd_s45_02');
            return true;
          }
          return true;
        }
        if (!ctx.vars.gasPlugged && ctx.isEquipped(14)) {
          ctx.vars.gasPlugged = true;
          ctx.useItem(14);
          ctx.setVis(5, false);
          ctx.setVis(1, true);
          ctx.play('snd_s31_10');
          return true;
        }
        return true;
      }
      var mapToItem = { 10: 1, 11: 2, 12: 4, 13: 3 };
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
      // Popup 0: 6-Column Abacus (Target: 3 8 9 4 6 5; native MoveBy: top -65 -> 295, bot +102 over 0.3s)
      0: {
        bg: 'Game/Chapter4/S5/R1/c4_s5_popup_abaus.png',
        init: function (ctx, pop) {
          var baseBotY = [122, 84, 46, 8];
          for (var c = 0; c < 6; c++) {
            // Top bead (5): 360 (up=0) <-> 295 (down=1)
            ctx.addPopupSprite('top_' + c, 'Game/Chapter4/S5/R1/c4_s5_popup_abaus2.png', S45_COL_X[c], ctx.vars.abTop[c] ? 295 : 360, { z: 2 });
            // 4 Bottom beads (1 each, top-most is index 0): baseBotY[b] + (up ? 102 : 0)
            for (var b = 0; b < 4; b++) {
              var up = b < ctx.vars.abBot[c];
              ctx.addPopupSprite('bot_' + c + '_' + b, 'Game/Chapter4/S5/R1/c4_s5_popup_abaus2.png', S45_COL_X[c], baseBotY[b] + (up ? 102 : 0), { z: 2 });
            }
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          var baseBotY = [122, 84, 46, 8];
          for (var c = 0; c < 6; c++) {
            if (px >= S45_COL_X[c] - 4 && px <= S45_COL_X[c] + 72) {
              if (py >= 275) {
                // Toggle top 5-bead (360 <-> 295)
                ctx.vars.abTop[c] = ctx.vars.abTop[c] ? 0 : 1;
                var tsp = pop.get('top_' + c);
                if (tsp) {
                  tsp.tweens = [];
                  ctx.tween(tsp, { y: ctx.vars.abTop[c] ? 295 : 360 }, 0.25);
                }
              } else {
                // Real-abacus bead hit test: tapping bead b pushes 0..b up if down, or b..3 down if up
                var hitB = -1;
                for (var b = 0; b < 4; b++) {
                  var by = baseBotY[b] + (b < ctx.vars.abBot[c] ? 102 : 0);
                  if (py >= by && py <= by + 38) { hitB = b; break; }
                }
                if (hitB >= 0) {
                  ctx.vars.abBot[c] = (hitB < ctx.vars.abBot[c]) ? hitB : (hitB + 1);
                } else {
                  ctx.vars.abBot[c] = (ctx.vars.abBot[c] + 1) % 5;
                }
                for (var b2 = 0; b2 < 4; b2++) {
                  var bsp = pop.get('bot_' + c + '_' + b2);
                  if (bsp) {
                    bsp.tweens = [];
                    ctx.tween(bsp, { y: baseBotY[b2] + (b2 < ctx.vars.abBot[c] ? 102 : 0) }, 0.25);
                  }
                }
              }
              ctx.play('snd_s26_01');
              // Verify 389465
              var ok = true;
              for (var k = 0; k < 6; k++) {
                var val = ctx.vars.abTop[k] * 5 + ctx.vars.abBot[k];
                if (val !== S45_ANS[k]) { ok = false; break; }
              }
              if (ok) {
                ctx.unlocked = true;
                ctx.setVis(0, true);
                ctx.setVis(7, true);
                ctx.play('snd_e03');
                ctx.after(0.8, function () {
                  ctx.play('snd_e01');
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
  // Stage 4-6 (Ch4Stage6Layer): Cursed Doll, Magic Circle & Typewriter "HELP" = 851216
  // 1. Pick up lighter (9) at mapId 28, light candle (mapId 3) -> room brightens!
  // 2. Collect nipper (1), board (2), paper (3), 5 potions (4=Red, 5=Blue, 6=Green, 7=Purple, 8=Yellow).
  // 3. Pour potions on magic circle (mapId 6) in star order: Red(4), Yellow(8), Green(6), Blue(5), Purple(7)!
  //    (Pouring wrong order revives evil doll -> Bad Ending!)
  // 4. Open doll (mapId 11 -> Popup 2), use nipper (1) to cut wire -> collect keys (E,I,L,N,S,T).
  // 5. Enter HELP = 851216 on door lock (mapId 2 -> Popup 3) -> unlocks door & escape!
  // =========================================================================
  var S46_POTION_ORDER = [4, 8, 6, 5, 7];

  DR.registerStage('4-6', {
    init: function (ctx) {
      if (ctx.items[1]) { ctx.items[1].canUse = true; ctx.items[1].keep = true; } // Nipper cuts 5 wires on doll mouth
      ctx.vars.roomLit = false;
      // Ch4Stage6Layer::createItem puts the lighter's sparkle above the
      // initial opaque layer. All other scenery and pickups stay behind it.
      ctx.addSprite('blackout', null, 0, 0, {
        w: ctx.bgW, h: ctx.bgH, color: '#000', z: 40
      });
      ctx.items[9].sprite.z = 41;
      ctx.vars.magicOrder = []; // native Ch4Stage6Layer::onTouchEnded (0x33b686): records all 5 poured potion IDs
      ctx.vars.greenCircle = false; // true iff magicOrder === [4, 8, 6, 5, 7] (objs[9] green vs objs[10] red)
      ctx.vars.wiresCut = [false, false, false, false, false];
      ctx.vars.dollCut = false;
      ctx.vars.keysTaken = false;
      ctx.vars.lockInput = [];
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (!ctx.vars.roomLit) {
        var darkness = ctx.getSprite('blackout');
        if (mapId === 28 && ctx.items[9] && ctx.items[9].state === 0) {
          ctx.pickupItem(9);
          return true;
        }
        if (mapId === 3 && ctx.isEquipped(9)) {
          ctx.vars.roomLit = true;
          darkness.vis = false;
          darkness.tweens.length = 0;
          ctx.setVis(3, true);
          // Native ObjDrawChange(11, 12) at 0x33b482: candle light shifts deer skull wall shadow
          ctx.setVis(11, false);
          ctx.setVis(12, true);
          ctx.play('snd_s45_01');
          return true;
        }
        if (ctx.isEquipped(9)) {
          // 0x33b438 / 0x33b444: FadeTo(0.5, 170) then FadeTo(0.5, 255).
          darkness.tweens.length = 0;
          ctx.tween(darkness, { opacity: 170 / 255 }, 0.5, function () {
            ctx.tween(darkness, { opacity: 1 }, 0.5);
          });
          ctx.play('snd_s46_04');
          return true;
        }
        return true;
      }
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_e15');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false); ctx.setVis(1, false); ctx.setVis(2, true);
          ctx.play('snd_e01');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 4) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 6) {
        var eq = ctx.equipped;
        if (eq >= 4 && eq <= 8 && ctx.vars.magicOrder.length < 5) {
          // Native Ch4Stage6Layer::onTouchEnded (0x33b686..0x33b776):
          // Never triggers instant Game Over on wrong potion! Shows matching splatter objs[eq],
          // and once all 5 potions are poured shows objs[9] (green) if [4,8,6,5,7] else objs[10] (red).
          ctx.useItem(eq);
          ctx.setVis(eq, true);
          ctx.vars.magicOrder.push(eq);
          ctx.play('snd_s46_01');
          if (ctx.vars.magicOrder.length === 5) {
            ctx.play('snd_s47_04');
            var ok = true;
            for (var k = 0; k < 5; k++) {
              if (ctx.vars.magicOrder[k] !== S46_POTION_ORDER[k]) { ok = false; break; }
            }
            if (ok) {
              ctx.vars.greenCircle = true;
              ctx.setVis(9, true);  // Green protective magic circle (c4_s6_magic_6.png)
            } else {
              ctx.setVis(10, true); // Red evil magic circle (c4_s6_magic_7.png)
            }
          }
          return true;
        }
        return true;
      }
      if (mapId === 11) {
        ctx.play('snd_e12');
        ctx.openPopup(2);
        return true;
      }
      var mapToItem = { 20: 1, 21: 2, 22: 3, 23: 4, 24: 5, 25: 6, 26: 7, 27: 8, 28: 9 };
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
      0: {
        bg: 'Game/Chapter4/S6/R1/c4_s6__typewriter_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('paper', 'Game/Chapter4/S6/R1/c4_s6__typewriter_2.png', 0, 0, { vis: ctx.items[3].state === 0, z: 2 });
        },
        onTap: function (ctx, pop, px, py) {
          if (pop.get('paper').vis && hitRect(px, py, 125, 340, 400, 60)) {
            ctx.pickupItem(3);
            pop.get('paper').vis = false;
          }
        }
      },
      1: { bg: 'Game/Chapter4/S6/R1/c4_s6_magichint.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 2: Cursed Doll Mouth (native 5 intact/cut wires doll_5..14@(253,95); CH4S6R1P2_ObjPos rects)
      2: {
        bg: 'Game/Chapter4/S6/R1/c4_s6_doll_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('mouth', 'Game/Chapter4/S6/R1/c4_s6_doll_2.png', 0, 0, {
            vis: ctx.vars.dollCut, z: 2
          });
          ctx.addPopupSprite('keys', 'Game/Chapter4/S6/R1/c4_s6_doll_4.png', 264, 83, {
            vis: ctx.vars.dollCut && !ctx.vars.keysTaken, z: 3
          });
          for (var w = 0; w < 5; w++) {
            var isCut = !!ctx.vars.wiresCut[w];
            ctx.addPopupSprite('w_on_' + w, 'Game/Chapter4/S6/R1/c4_s6_doll_' + (5 + w * 2) + '.png', 253, 95, {
              vis: !ctx.vars.dollCut && !isCut, z: 3
            });
            ctx.addPopupSprite('w_cut_' + w, 'Game/Chapter4/S6/R1/c4_s6_doll_' + (6 + w * 2) + '.png', 253, 95, {
              vis: !ctx.vars.dollCut && isCut, z: 3
            });
          }
          ctx.addPopupSprite('eyes', 'Game/Chapter4/S6/R1/c4_s6_doll_3.png', 0, 0, {
            vis: false, z: 4
          });
        },
        onTap: function (ctx, pop, px, py) {
          if (pop._locked) return;
          if (!ctx.vars.dollCut && ctx.isEquipped(1)) {
            var rects = [[252,94,18,40],[270,94,22,40],[292,94,18,40],[310,94,22,40],[332,94,20,40]];
            var hitW = -1;
            for (var w = 0; w < 5; w++) {
              if (!ctx.vars.wiresCut[w] && hitRect(px, py, rects[w][0], rects[w][1], rects[w][2], rects[w][3])) {
                hitW = w; break;
              }
            }
            if (hitW < 0 && hitRect(px, py, 235, 75, 135, 75)) {
              for (var w2 = 0; w2 < 5; w2++) {
                if (!ctx.vars.wiresCut[w2]) { hitW = w2; break; }
              }
            }
            if (hitW >= 0) {
              ctx.vars.wiresCut[hitW] = true;
              pop.get('w_on_' + hitW).vis = false;
              pop.get('w_cut_' + hitW).vis = true;
              ctx.play('snd_s46_02');
              var allCut = ctx.vars.wiresCut[0] && ctx.vars.wiresCut[1] && ctx.vars.wiresCut[2] && ctx.vars.wiresCut[3] && ctx.vars.wiresCut[4];
              if (allCut) {
                for (var k = 0; k < 5; k++) pop.get('w_cut_' + k).vis = false;
                if (!ctx.vars.greenCircle) {
                  // Native 0x33d844..0x33d98e: cutting all 5 wires without green circle (objs[9]) -> red eyes & doll grabs player!
                  pop._locked = true;
                  pop.get('mouth').vis = true;
                  pop.get('eyes').vis = true;
                  ctx.play('snd_s46_05');
                  ctx.setVis(13, false); ctx.setVis(14, true);
                  ctx.after(1.0, function () {
                    ctx.closePopup();
                    ctx.gameOver();
                  });
                } else {
                  ctx.vars.dollCut = true;
                  pop.get('mouth').vis = true;
                  pop.get('keys').vis = true;
                }
              }
            }
            return;
          }
          if (ctx.vars.dollCut && !ctx.vars.keysTaken && hitRect(px, py, 240, 65, 125, 70)) {
            ctx.vars.keysTaken = true;
            var ks = pop.get('keys');
            if (ks) ks.vis = false;
            for (var id = 10; id <= 15; id++) ctx.giveItem(id);
            ctx.after(0.5, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 3: 6-Ring Vertical Combination Padlock (Ch4Stage6PopupLayer: x=335, y=s*45+22, shackle vis=!unlocked; Answer top-to-bottom: 851216)
      3: {
        bg: 'Game/Chapter4/S6/R1/c4_s6_lock_1.png',
        init: function (ctx, pop) {
          if (!ctx.vars.lockDigits) ctx.vars.lockDigits = [0, 0, 0, 0, 0, 0];
          ctx.addPopupSprite('shackle', 'Game/Chapter4/S6/R1/c4_s6_lock_2.png', 0, 0, { vis: !ctx.unlocked, z: 2 });
          for (var s = 0; s < 6; s++) {
            ctx.addPopupSprite('dig_' + s, 'Game/Chapter4/S6/R1/c4_s6_lock_number_' + ctx.vars.lockDigits[s] + '.png', 335, s * 45 + 22, { z: 3 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var ans = [6, 1, 2, 1, 5, 8]; // s=0 (bottom) to s=5 (top) -> reads 8-5-1-2-1-6 top-to-bottom
          for (var s = 0; s < 6; s++) {
            if (hitRect(px, py, 332, s * 45 + 15, 145, 47)) {
              ctx.play('snd_s31_02');
              ctx.vars.lockDigits[s] = (ctx.vars.lockDigits[s] + 1) % 10;
              var sp = pop.get('dig_' + s);
              if (sp) {
                sp.imgPath = 'Game/Chapter4/S6/R1/c4_s6_lock_number_' + ctx.vars.lockDigits[s] + '.png';
                sp.img = DR.getImg(sp.imgPath);
              }
              var ok = true;
              for (var k = 0; k < 6; k++) {
                if (ctx.vars.lockDigits[k] !== ans[k]) { ok = false; break; }
              }
              if (ok) {
                pop._locked = true;
                ctx.unlocked = true;
                ctx.vars.doorOpen = true;
                ctx.setVis(0, false); ctx.setVis(1, false); ctx.setVis(2, true);
                var sh = pop.get('shackle');
                if (sh) sh.vis = false;
                ctx.play('snd_e04');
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
  // Stage 4-7 (Ch4Stage7Layer): Four Graves, Sarcophagus Pendants & Clock 1035
  // 1. Pick up shovel (5) at mapId 25.
  // 2. Dig all 4 graves (mapId 5..8, 4 soil layers each) -> take 4 pendants (items 1..4).
  // 3. Place 4 pendants on sarcophagus altar (mapId 2 -> Popup 0) -> activates door keypad (objs[0], objs[3], objs[4]).
  // 4. Inspect door skeletons (12:20 - 1:45 = 10:35) & enter 1035 on keypad (mapId 3 -> Popup 1) -> open door!
  // =========================================================================
  DR.registerStage('4-7', {
    init: function (ctx) {
      ctx.vars.dig = [0, 0, 0, 0]; // 0..4 digs per grave
      ctx.vars.altarSlots = [0, 0, 0, 0]; // itemId (1..4) in sockets 0..3; native answer: [4, 3, 1, 2]
      ctx.vars.altarDone = false;
      ctx.vars.pwDigits = [0, 0, 0, 0];
      ctx.vars.doorOpen = false;
      ctx.vars.trapTimer = -1;
      // Hide pendants in ground until dug up; native createItemEv (0x340156) puts items at z=0 behind soil objs (z=1)
      for (var i = 1; i <= 4; i++) {
        if (ctx.items[i] && ctx.items[i].sprite) {
          ctx.items[i]._visOverride = true;
          ctx.items[i].sprite.vis = false;
          ctx.items[i].sprite.z = 5 + i * 0.01;
        }
      }
    },
    onUpdate: function (ctx, dt) {
      if (ctx.vars.trapTimer > 0 && !ctx.unlocked && !ctx.clearing && !ctx.dead) {
        ctx.vars.trapTimer -= dt;
        if (ctx.vars.trapTimer <= 0) {
          ctx.vars.trapTimer = 0;
          ctx.play('snd_s47_06');
          ctx.gameOver();
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_e12');
          ctx.openPopup(2); // Door skeleton hands close-up
          return true;
        }
        ctx.clearStage();
        return true;
      }
      if (mapId === 2) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 3) {
        if (!ctx.vars.altarDone) {
          ctx.play('snd_s47_05');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      // 4 gravestones
      if (mapId >= 9 && mapId <= 12) {
        ctx.play('snd_e12');
        ctx.openPopup(3 + (mapId - 9));
        return true;
      }
      // Digging graves 1..4 (mapId 5..8 or 26..29)
      if ((mapId >= 5 && mapId <= 8) || (mapId >= 26 && mapId <= 29)) {
        var g = mapId <= 8 ? (mapId - 5) : (mapId - 26);
        if (ctx.vars.dig[g] < 4) {
          if (ctx.isEquipped(5)) {
            var k = ctx.vars.dig[g];
            ctx.setVis(5 + g * 4 + k, false);
            ctx.setVis(21 + g * 4 + k, true);
            ctx.vars.dig[g]++;
            ctx.play('snd_s47_01');
            if (ctx.vars.trapTimer < 0) ctx.vars.trapTimer = 180.0;
            if (ctx.vars.dig[g] === 4) {
              var pid = g + 1;
              if (ctx.items[pid] && ctx.items[pid].sprite) ctx.items[pid].sprite.vis = true;
            }
          }
          return true;
        }
        var pid2 = g + 1;
        if (ctx.items[pid2] && ctx.items[pid2].state === 0) {
          ctx.pickupItem(pid2);
          return true;
        }
        return true;
      }
      if (mapId === 25 && ctx.items[5] && ctx.items[5].state === 0) {
        ctx.pickupItem(5);
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: Sarcophagus Altar (4 cross sockets pmapId 1..4; native answer: [4, 3, 1, 2] so rubies face rubies)
      0: {
        bg: 'Game/Chapter4/S7/R1/c4_s7_altar2.png',
        init: function (ctx, pop) {
          var pos = [[204, 197], [312, 144], [258, 37], [151, 91]];
          for (var i = 0; i < 4; i++) {
            var iid = ctx.vars.altarSlots[i];
            ctx.addPopupSprite('p_' + i, 'Game/Chapter4/S7/R1/c4_s7_altar2_' + (iid || 1) + '.png', pos[i][0], pos[i][1], {
              vis: iid > 0, z: 2
            });
          }
          ctx.addPopupSprite('glow', 'Game/Chapter4/S7/R1/c4_s7_altar2_5.png', 0, 0, {
            vis: ctx.vars.altarDone, w: 600, h: 400, z: 3
          });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.altarDone) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm < 1 || pm > 4) return;
          var s = pm - 1;
          var cur = ctx.vars.altarSlots[s];
          if (cur > 0) {
            // Pick misplaced pendant back up into inventory
            ctx.vars.altarSlots[s] = 0;
            pop.get('p_' + s).vis = false;
            var it = ctx.items[cur];
            if (it) { it.state = 0; it.useCount = 1; }
            ctx.giveItem(cur);
            return;
          }
          var eq = ctx.equipped;
          if (eq >= 1 && eq <= 4) {
            ctx.vars.altarSlots[s] = eq;
            ctx.useItem(eq);
            var sp = pop.get('p_' + s);
            sp.imgPath = 'Game/Chapter4/S7/R1/c4_s7_altar2_' + eq + '.png';
            sp.img = DR.getImg(sp.imgPath);
            sp.vis = true;
            ctx.play('snd_s32_05');
            if (ctx.vars.altarSlots[0] === 4 && ctx.vars.altarSlots[1] === 3 &&
                ctx.vars.altarSlots[2] === 1 && ctx.vars.altarSlots[3] === 2) {
              ctx.vars.altarDone = true;
              pop.get('glow').vis = true;
              ctx.setVis(0, true);
              ctx.setVis(2, false);
              ctx.setVis(3, true);
              ctx.setVis(4, true);
              ctx.play('snd_e17');
              ctx.after(0.8, function () {
                ctx.play('snd_s41_01');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 1: 4-Digit Clock Keypad (Answer: 1035)
      1: {
        bg: 'Game/Chapter4/S7/R1/c4_s7_password2_1.png',
        init: function (ctx, pop) {
          var xs = [203, 291, 380, 468];
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S4/R1/c3_s4_password_' + ctx.vars.pwDigits[i] + '.png', xs[i], 162, { z: 2 });
          }
          ctx.addPopupSprite('ok', 'Game/Chapter4/S7/R1/c4_s7_password2_2.png', 0, 0, {
            vis: ctx.unlocked, w: 600, h: 400, z: 3
          });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          var pm = ctx.popupMapAt(px, py);
          var idx = (pm >= 1 && pm <= 4) ? (pm - 1) : -1;
          if (idx < 0) {
            var xs = [203, 291, 380, 468];
            for (var i = 0; i < 4; i++) if (hitRect(px, py, xs[i] - 5, 140, 88, 100)) idx = i;
          }
          if (idx >= 0) {
            ctx.vars.pwDigits[idx] = (ctx.vars.pwDigits[idx] + 1) % 10;
            var sp = pop.sprites[idx];
            sp.imgPath = 'Game/Chapter3/S4/R1/c3_s4_password_' + ctx.vars.pwDigits[idx] + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s22_02');
            if (ctx.vars.pwDigits.join('') === '1035') {
              ctx.unlocked = true;
              ctx.vars.doorOpen = true;
              ctx.setVis(1, true);
              pop.sprites[4].vis = true;
              ctx.play('snd_e03');
              ctx.after(0.8, function () {
                ctx.play('snd_s41_01');
                ctx.closePopup();
              });
            }
          }
        }
      },
      2: {
        bg: 'Game/Chapter4/S7/R1/c4_s7_door3.png',
        init: function (ctx) { ctx.play('snd_s47_03'); },
        onTap: function (ctx) { ctx.closePopup(); }
      },
      3: { bg: 'Game/Chapter4/S7/R1/c4_s7gravestone.png', init: function (ctx) { ctx.addPopupSprite('g', 'Game/Chapter4/S7/R1/c4_s7gravestone_1140.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } },
      4: { bg: 'Game/Chapter4/S7/R1/c4_s7gravestone.png', init: function (ctx) { ctx.addPopupSprite('g', 'Game/Chapter4/S7/R1/c4_s7gravestone_0320.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } },
      5: { bg: 'Game/Chapter4/S7/R1/c4_s7gravestone.png', init: function (ctx) { ctx.addPopupSprite('g', 'Game/Chapter4/S7/R1/c4_s7gravestone_1235.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } },
      6: { bg: 'Game/Chapter4/S7/R1/c4_s7gravestone.png', init: function (ctx) { ctx.addPopupSprite('g', 'Game/Chapter4/S7/R1/c4_s7gravestone_0230.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } }
    }
  });

  // =========================================================================
  // Stage 4-8 (Ch4Stage8Layer): Electrified Water, Insulating Tape & Calendar 9273
  // 1. Take pen (2), open drawer -> take screwdriver bit (1).
  // 2. Dismantle pen (2 -> 6,7); combine bit (1) + pen end (7) -> screwdriver (8).
  // 3. Open switchbox (mapId 6/7 -> Popup 1) with screwdriver (8) -> flip power OFF!
  // 4. Open water (mapId 9 -> Popup 2): take key (5). (Touching while power ON -> Electrocution Bad Ending!)
  // 5. Unlock safe box (mapId 4) with key (5) -> take note (3) & insulating tape (4).
  // 6. Tape wire in water (Popup 2) with tape (4), flip power back ON in Popup 1 -> powers door keypad!
  // 7. Enter 9273 on door keypad (mapId 8 -> Popup 3) -> open door & escape!
  // =========================================================================
  DR.registerStage('4-8', {
    init: function (ctx) {
      ctx.vars.drawerOpen = false;
      ctx.vars.safeOpen = false;
      ctx.vars.switchUnscrewed = false;
      ctx.vars.switchUncovered = false;
      ctx.vars.powerOn = true;
      ctx.vars.wireTaped = false;
      ctx.vars.doorOpen = false;
      ctx.vars.pwInput = [];
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_e15');
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, true);
          ctx.play('snd_e01');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2 || mapId === 3 || mapId === 21) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(2, false);
          ctx.setVis(3, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 4 || mapId === 22 || mapId === 23) {
        if (!ctx.vars.safeOpen) {
          if (ctx.isEquipped(5)) {
            ctx.vars.safeOpen = true;
            ctx.useItem(5);
            ctx.setVis(4, false);
            ctx.setVis(6, true);
            ctx.play('snd_e03');
            ctx.play('snd_s31_05');
          } else {
            ctx.play('snd_s32_06');
          }
          return true;
        }
        if (mapId === 22 && ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
        if (mapId === 23 && ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        if (ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
      if (mapId === 6 || mapId === 7) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 8) {
        if (!ctx.vars.powerOn || !ctx.vars.wireTaped) {
          ctx.play('snd_e15');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(3);
        return true;
      }
      if (mapId === 9) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 20 && ctx.items[2] && ctx.items[2].state === 0) {
        ctx.pickupItem(2);
        return true;
      }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter4/S8/R1/c4_s8_calendar.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 1: Wall Power Switch Box (Ch4Stage8PopupLayer: cover=switch2_2, screws=switch2_3, sw_on=4, sw_off=5, led=6/7@(352,200))
      1: {
        bg: 'Game/Chapter4/S8/R1/c4_s8_switch2_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('cover', 'Game/Chapter4/S8/R1/c4_s8_switch2_2.png', 0, 0, {
            vis: !ctx.vars.switchUncovered, z: 4
          });
          ctx.addPopupSprite('screws', 'Game/Chapter4/S8/R1/c4_s8_switch2_3.png', 0, 0, {
            vis: !ctx.vars.switchUnscrewed, z: 5
          });
          ctx.addPopupSprite('sw_on', 'Game/Chapter4/S8/R1/c4_s8_switch2_5.png', 0, 0, {
            vis: ctx.vars.switchUncovered && ctx.vars.powerOn, z: 2
          });
          ctx.addPopupSprite('sw_off', 'Game/Chapter4/S8/R1/c4_s8_switch2_4.png', 0, 0, {
            vis: ctx.vars.switchUncovered && !ctx.vars.powerOn, z: 2
          });
          ctx.addPopupSprite('led_off', 'Game/Chapter4/S8/R1/c4_s8_switch2_6.png', 352, 200, {
            vis: ctx.vars.switchUncovered && !ctx.vars.powerOn, z: 3
          });
          ctx.addPopupSprite('led_on', 'Game/Chapter4/S8/R1/c4_s8_switch2_7.png', 352, 200, {
            vis: ctx.vars.switchUncovered && ctx.vars.powerOn, z: 3
          });
        },
        onTap: function (ctx, pop, px, py) {
          if (!ctx.vars.switchUnscrewed) {
            if (ctx.isEquipped(8) && hitRect(px, py, 150, 0, 300, 400)) {
              ctx.vars.switchUnscrewed = true;
              ctx.setVis(8, false);
              pop.get('screws').vis = false;
              ctx.play('snd_s43_03');
            }
            return;
          }
          if (!ctx.vars.switchUncovered) {
            if (!hitRect(px, py, 150, 0, 300, 400)) return;
            ctx.vars.switchUncovered = true;
            ctx.setVis(7, false);
            pop.get('cover').vis = false;
            ctx.play('snd_s7_02');
          } else {
            if (!hitRect(px, py, 200, 30, 150, 350)) return;
            ctx.vars.powerOn = !ctx.vars.powerOn;
            ctx.play('snd_e08');
          }
          pop.get('sw_on').vis = ctx.vars.powerOn;
          pop.get('sw_off').vis = !ctx.vars.powerOn;
          pop.get('led_on').vis = ctx.vars.powerOn;
          pop.get('led_off').vis = !ctx.vars.powerOn;
          ctx.setVis(9, !ctx.vars.powerOn);
          ctx.setVis(10, ctx.vars.powerOn);
          ctx.setVis(11, !ctx.vars.powerOn);
          ctx.setVis(12, ctx.vars.powerOn);
          ctx.setVis(14, ctx.vars.powerOn && ctx.vars.wireTaped);
        }
      },
      // Popup 2: Flooded Floor Water (take Key item 5, apply Tape item 4)
      2: {
        bg: 'Game/Chapter4/S8/R1/c4_s8_water.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('key', 'Game/Chapter4/S8/R1/c4_s8_water_key.png', 0, 0, {
            vis: ctx.items[5] && ctx.items[5].state === 0, z: 2
          });
          ctx.addPopupSprite('tape', 'Game/Chapter4/S8/R1/c4_s8_water_tape.png', 0, 0, {
            vis: ctx.vars.wireTaped, z: 3
          });
        },
        onTap: function (ctx, pop) {
          if (ctx.vars.powerOn && !ctx.vars.wireTaped) {
            ctx.play('snd_s48_01');
            ctx.closePopup();
            ctx.gameOver();
            return;
          }
          if (ctx.items[5] && ctx.items[5].state === 0) {
            ctx.pickupItem(5);
            pop.sprites[0].vis = false;
            return;
          }
          if (!ctx.vars.wireTaped && ctx.isEquipped(4)) {
            ctx.vars.wireTaped = true;
            ctx.useItem(4);
            ctx.setVis(13, true);
            pop.sprites[1].vis = true;
            ctx.play('snd_s33_01');
            ctx.after(0.6, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 3: 4-Digit Door Keypad (c3_s7_button1/2 + OPEN/ERROR LCD; Answer: 9273)
      3: {
        bg: 'Game/Chapter4/S8/R1/c4_s8_password_1.png',
        init: function (ctx, pop) {
          var kp = [
            [168, 203], [259, 203], [350, 203],
            [168, 113], [259, 113], [350, 113],
            [168, 23],  [259, 23],  [350, 23]
          ];
          for (var i = 0; i < 9; i++) {
            ctx.addPopupSprite('kb_' + (i + 1), 'Game/Chapter3/S7/R1/c3_s7_button1.png', kp[i][0], kp[i][1], { z: 2 });
            ctx.addPopupSprite('k_' + (i + 1), 'Game/Chapter3/S7/R1/c3_s7_button_' + (i + 1) + '.png', kp[i][0], kp[i][1], { z: 3 });
          }
          ctx.addPopupSprite('key_flash', 'Game/Chapter3/S7/R1/c3_s7_button2.png', 168, 203, { vis: false, z: 2 });
          var lxs = [205, 239, 274, 309, 344, 379];
          for (var d = 0; d < 6; d++) {
            ctx.addPopupSprite('lcd_' + d, 'Game/Chapter3/S7/R1/c3_s7_lcd_1.png', lxs[d], 317, { vis: false, z: 4 });
          }
          ctx.vars.pwInput = [];
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var kp = [
            [168, 203], [259, 203], [350, 203],
            [168, 113], [259, 113], [350, 113],
            [168, 23],  [259, 23],  [350, 23]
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
              var idx = ctx.vars.pwInput.length;
              if (idx < 4) {
                ctx.vars.pwInput.push(dig);
                var lsp = pop.get('lcd_' + idx);
                if (lsp) {
                  lsp.imgPath = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + dig + '.png';
                  lsp.img = DR.getImg(lsp.imgPath);
                  lsp.vis = true;
                }
              }
              if (ctx.vars.pwInput.length === 4) {
                if (ctx.vars.pwInput.join('') === '9273') {
                  ctx.unlocked = true;
                  // Native Ch4Stage8Layer: ObjDrawChange(-1, 15) keeps backlit keypad objs[14] visible under green LED objs[15]
                  ctx.setVis(15, true);
                  ctx.play('snd_e13');
                  var word = ['O', 'P', 'E', 'N'];
                  for (var d = 0; d < 4; d++) {
                    var wsp = pop.get('lcd_' + d);
                    wsp.imgPath = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + word[d] + '.png';
                    wsp.img = DR.getImg(wsp.imgPath);
                    wsp.vis = true;
                  }
                  ctx.after(0.8, function () { ctx.closePopup(); });
                } else {
                  pop._locked = true;
                  ctx.play('snd_e14');
                  var err = ['E', 'R', 'R', 'O', 'R'];
                  for (var d = 0; d < 5; d++) {
                    var esp = pop.get('lcd_' + d);
                    esp.imgPath = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + err[d] + '.png';
                    esp.img = DR.getImg(esp.imgPath);
                    esp.vis = true;
                  }
                  ctx.after(0.6, function () {
                    ctx.vars.pwInput = [];
                    for (var d = 0; d < 6; d++) pop.get('lcd_' + d).vis = false;
                    pop._locked = false;
                  });
                }
              }
              return;
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 4-9 (Ch4Stage9Layer): 20-Minute Time Bomb & 4 Portraits — 75945745
  // 1. Pick up poster (1) ("A New Sense of Lady" -> N E W S E N S E).
  // 2. Inspect 4 wall portraits (mapId 1..4): North=7, East=5, South=4, West=9.
  // 3. Enter 75945745 + Enter on Bomb (mapId 5 -> Popup 4) -> defuses bomb & unlocks door!
  //    Wrong code deducts 180s; timer <= 0 -> Bomb Explosion Bad Ending!
  // =========================================================================
  function portrait49(beads) {
    var base = 'Game/Chapter4/S9/R1/c4_s9_frame';
    return {
      bg: base + '.png',
      init: function (ctx) {
        ctx.addPopupSprite('p', base + '_' + beads + '.png', 0, 0, { z: 2 });
      },
      onTap: function (ctx) { ctx.closePopup(); }
    };
  }

  DR.registerStage('4-9', {
    init: function (ctx) {
      ctx.vars.timeLeft = 1200; // 20:00
      ctx.vars.bombDigits = [0, 0, 0, 0, 0, 0, 0, 0];
      ctx.vars.doorOpen = false;
      // Native Ch4Stage9Layer::createItemEv (0x3484a2): poster item[1] sits at z=0 behind foreground objs[0] (z=1)
      if (ctx.items[1] && ctx.items[1].sprite) ctx.items[1].sprite.z = 5;
      ctx.playBgm('snd_s49_01');
    },
    onExit: function (ctx) {
      ctx.stopBgm();
    },
    onUpdate: function (ctx, dt) {
      if (ctx.unlocked || ctx.dead) return;
      ctx.vars.timeLeft -= dt;
      var pop = ctx.getPopup();
      if (pop && pop.id === 4 && pop.get('t0')) {
        var rem = Math.max(0, Math.ceil(ctx.vars.timeLeft));
        var m = Math.floor(rem / 60), s = rem % 60;
        var ds = [Math.floor(m / 10), m % 10, Math.floor(s / 10), s % 10];
        for (var k = 0; k < 4; k++) {
          var tsp = pop.get('t' + k);
          var p = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + ds[k] + '.png';
          if (tsp && tsp.imgPath !== p) {
            tsp.imgPath = p;
            tsp.img = DR.getImg(p);
          }
        }
      }
      if (ctx.vars.timeLeft <= 0) {
        ctx.vars.timeLeft = 0;
        ctx.stopBgm();
        ctx.play('snd_s7_01');
        ctx.gameOver();
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 6) {
        if (!ctx.unlocked) {
          // Native: forcing door open while bomb is still armed triggers explosion Bad Ending!
          ctx.setVis(1, false);
          ctx.setVis(2, true);
          ctx.play('snd_e01');
          ctx.stopBgm();
          ctx.gameOver();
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
      if (mapId >= 1 && mapId <= 4) { ctx.play('snd_e12'); ctx.openPopup(mapId - 1); return true; }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 10 && ctx.items[1] && ctx.items[1].state === 0) {
        ctx.pickupItem(1);
        return true;
      }
      return false;
    },
    popups: {
      // Room N points left. Hotspots 1..4 are top, left, bottom, right.
      0: portrait49(5), 1: portrait49(7), 2: portrait49(9), 3: portrait49(4),
      4: {
        bg: 'Game/Chapter4/S9/R1/c4_s9_bg_bomb.png',
        init: function (ctx, pop) {
          var xs = [45, 114, 181, 250, 319, 386, 454, 522];
          for (var i = 0; i < 8; i++) {
            var d = ctx.vars.bombDigits[i];
            var imgNum = d === 0 ? 10 : d;
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S6/R1/notebook_' + imgNum + '.png', xs[i], 275, { z: 2 });
          }
          ctx.addPopupSprite('enter', 'Game/Chapter4/S9/R1/c4_s9_bg_bomb_enter.png', 444, 186, { vis: false, z: 2 });
          ctx.addPopupSprite('led_r', 'Game/Chapter4/S9/R1/c4_s9_bg_bomb_R.png', 122, 357, { vis: !ctx.unlocked, z: 2 });
          ctx.addPopupSprite('led_g', 'Game/Chapter4/S9/R1/c4_s9_bg_bomb_G.png', 122, 357, { vis: ctx.unlocked, z: 2 });
          var rem = Math.max(0, Math.ceil(ctx.vars.timeLeft));
          var m = Math.floor(rem / 60), s = rem % 60;
          var ds = [Math.floor(m / 10), m % 10, Math.floor(s / 10), s % 10];
          var txs = [250, 276, 313, 339];
          for (var k = 0; k < 4; k++) {
            ctx.addPopupSprite('t' + k, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + ds[k] + '.png', txs[k], 345, { z: 3 });
          }
          ctx.addPopupSprite('colon', 'Game/Chapter4/S9/R1/c4_s9_time.png', 303, 349, { z: 3 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 8) {
            var idx = pm - 1;
            ctx.vars.bombDigits[idx] = (ctx.vars.bombDigits[idx] + 1) % 10;
            var d = ctx.vars.bombDigits[idx];
            var sp = pop.get('d_' + idx);
            sp.imgPath = 'Game/Chapter3/S6/R1/notebook_' + (d === 0 ? 10 : d) + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s8_01');
            return;
          }
          if (pm === 9 || hitRect(px, py, 440, 184, 130, 66)) {
            ctx.play('snd_s8_01');
            var esp = pop.get('enter');
            if (esp) {
              esp.vis = true;
              ctx.after(0.12, function () { if (esp) esp.vis = false; });
            }
            if (ctx.vars.bombDigits.join('') === '75945745') {
              ctx.unlocked = true;
              ctx.stopBgm();
              pop.get('led_r').vis = false;
              pop.get('led_g').vis = true;
              ctx.play('snd_e13');
              ctx.after(0.8, function () { ctx.closePopup(); });
            } else {
              ctx.vars.timeLeft = Math.max(0, ctx.vars.timeLeft - 180);
              ctx.play('snd_e14');
              if (ctx.vars.timeLeft <= 0) {
                ctx.stopBgm();
                ctx.play('snd_s7_01');
                ctx.closePopup();
                ctx.gameOver();
              }
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 4-10 (Ch4Stage10Layer): Starlight Clock — Answer 8:15 (8, 1, 5 dots)
  // Stars (mapId 2..11) flash star rays & lower floor trap (4 clicks -> Bad Ending!).
  // Roman numeral wall clues (mapId 12..15 -> Popups 0..3): IX, XVIII, XXVII, XXIV.
  // Door clock keypad (mapId 16 -> Popup 4): 12h + 5x10m + 9x1m dot toggle -> 8, 1, 5!
  // =========================================================================
  var S410_DOTS = [
    // Group 0: 12 hour dots (indices 0..11)
    [66,248],[112,248],[158,248],[66,202],[112,202],[158,202],[66,155],[112,155],[158,155],[66,109],[112,109],[158,109],
    // Group 1: 5 tens-of-minute dots (indices 12..16)
    [278,178],[278,225],[324,178],[278,132],[232,178],
    // Group 2: 9 ones-of-minute dots (indices 17..25)
    [397,225],[443,225],[489,225],[397,178],[443,178],[489,178],[397,132],[443,132],[489,132]
  ];

  DR.registerStage('4-10', {
    init: function (ctx) {
      ctx.vars.trapStep = 0;
      ctx.vars.dots = new Array(26).fill(0);
      ctx.play('snd_s22_02');
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_s35_03');
          return true;
        }
        ctx.clearStage();
        return true;
      }
      if (mapId >= 2 && mapId <= 11) {
        if (ctx.vars.starBusy) return true;
        var idx = mapId - 2;
        // Native blink counts: 1,2,4,5,6,7,9,10,11,12 (missing 3 & 8 => 8:15!)
        var BLINKS = [1, 2, 4, 5, 6, 7, 9, 10, 11, 12];
        var cnt = BLINKS[idx];
        ctx.vars.starBusy = true;
        ctx.play('snd_s410_01');
        ctx.vars.trapStep++;
        if (ctx.vars.trapStep <= 3) {
          ctx.setVis(ctx.vars.trapStep, false);
          ctx.setVis(ctx.vars.trapStep + 1, true);
        } else {
          ctx.setVis(4, false);
          ctx.after(0.5, function () { ctx.gameOver(); });
          return true;
        }
        var starObj = 7 + idx;
        var doBlink = function (rem) {
          if (rem <= 0) {
            ctx.setVis(starObj, false);
            ctx.vars.starBusy = false;
            return;
          }
          ctx.setVis(starObj, true);
          ctx.after(0.25, function () {
            ctx.setVis(starObj, false);
            ctx.after(0.25, function () { doBlink(rem - 1); });
          });
        };
        ctx.after(0.5, function () { doBlink(cnt); });
        return true;
      }
      if (mapId >= 12 && mapId <= 15) {
        ctx.play('snd_e12');
        ctx.openPopup(mapId - 12);
        return true;
      }
      if (mapId === 16) {
        ctx.play('snd_e12');
        ctx.openPopup(4);
        return true;
      }
      return false;
    },
    popups: {
      0: { bg: 'Game/Chapter4/S10/R1/c4_s10_hint_bg.png', init: function (ctx) { ctx.addPopupSprite('h', 'Game/Chapter4/S10/R1/c4_s10_hint_IX.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } },
      1: { bg: 'Game/Chapter4/S10/R1/c4_s10_hint_bg.png', init: function (ctx) { ctx.addPopupSprite('h', 'Game/Chapter4/S10/R1/c4_s10_hint_XVIII.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } },
      2: { bg: 'Game/Chapter4/S10/R1/c4_s10_hint_bg.png', init: function (ctx) { ctx.addPopupSprite('h', 'Game/Chapter4/S10/R1/c4_s10_hint_XXVII.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } },
      3: { bg: 'Game/Chapter4/S10/R1/c4_s10_hint_bg.png', init: function (ctx) { ctx.addPopupSprite('h', 'Game/Chapter4/S10/R1/c4_s10_hint_XXIV.png', 0, 0, { z: 2 }); }, onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 4: 26-Dot Starlight Clock Input (8 hours, 1 ten-min, 5 one-min = 8:15)
      4: {
        bg: 'Game/Chapter4/S10/R1/c4_s10_password_1.png',
        init: function (ctx, pop) {
          for (var i = 0; i < 26; i++) {
            var img = i < 12 ? 'c4_s10_password_3.png' : (i < 17 ? 'c4_s10_password_4.png' : 'c4_s10_password_5.png');
            ctx.addPopupSprite('d_' + i, 'Game/Chapter4/S10/R1/' + img, S410_DOTS[i][0], S410_DOTS[i][1], {
              vis: !!ctx.vars.dots[i], z: 2
            });
          }
          ctx.addPopupSprite('eyes', 'Game/Chapter4/S10/R1/c4_s10_password_2.png', 0, 0, {
            vis: ctx.unlocked, w: 600, h: 400, z: 3
          });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          for (var i = 0; i < 26; i++) {
            if (hitRect(px, py, S410_DOTS[i][0], S410_DOTS[i][1], 43, 43)) {
              ctx.vars.dots[i] = ctx.vars.dots[i] ? 0 : 1;
              pop.sprites[i].vis = !!ctx.vars.dots[i];
              ctx.play('snd_s31_06');
              var c0 = 0, c1 = 0, c2 = 0;
              for (var k = 0; k < 12; k++) c0 += ctx.vars.dots[k];
              for (var k = 12; k < 17; k++) c1 += ctx.vars.dots[k];
              for (var k = 17; k < 26; k++) c2 += ctx.vars.dots[k];
              if (c0 === 8 && c1 === 1 && c2 === 5) {
                ctx.unlocked = true;
                ctx.setVis(0, true);
                ctx.setVis(6, true);
                pop.sprites[26].vis = true;
                ctx.play('snd_s47_04');
                ctx.after(0.8, function () {
                  ctx.play('snd_s41_01');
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
  // Stage 4-11 (Ch4Stage11Layer — Bonus): Winch & 7-Segment "8" Removal — 6539
  // 1. Collect battery (1), screwdriver (2), gears (3), memo (4), gear rod (5).
  // 2. Combine gears (3) + gear rod (5) -> assembled gear (6).
  // 3. Open gear box (mapId 3 -> Popup 1): unscrew with screwdriver (2), install gear (6).
  // 4. Open battery winch (mapId 4 -> Popup 2): insert battery (1) -> powers keypad!
  // 5. Enter 6539 + Enter on door keypad (mapId 2 -> Popup 0) -> unlocks & opens door!
  // =========================================================================
  DR.registerStage('4-11', {
    init: function (ctx) {
      ctx.vars.gearUnscrewed = false;
      ctx.vars.gearBoxOpen = false;
      ctx.vars.gearInstalled = false;
      ctx.vars.batInstalled = false;
      ctx.vars.pwInput = [];
      ctx.vars.doorOpen = false;
      // Native Ch4Stage11Layer::createObjEv (0x328f2a): crushing ceiling objs[13..14] at z=3 above all items (z=2)
      if (ctx.objs[13]) ctx.objs[13].z = 40;
      if (ctx.objs[14]) ctx.objs[14].z = 41;
      ctx.play('snd_s22_02');
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1) {
        if (!ctx.unlocked) {
          ctx.play('snd_e12');
          ctx.openPopup(4); // Door hint
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, true);
          ctx.play('snd_s47_02');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2) {
        if (!ctx.vars.gearInstalled || !ctx.vars.batInstalled) {
          ctx.play('snd_e08');
          return true;
        }
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 4) {
        if (ctx.isVis(7)) {
          ctx.swapObj(7, 8);
          ctx.play('snd_e08');
        } else {
          ctx.play('snd_e12');
          ctx.openPopup(2);
        }
        return true;
      }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      var mapToItem = { 10: 1, 11: 4, 12: 3, 13: 5, 14: 2 };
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
      // Popup 0: 4-Digit Door Keypad (CH4S11R1P0_ObjPos exact digits 0..9 + ENTER + press highlights; Answer: 6539 + Enter)
      0: {
        bg: 'Game/Chapter4/S11/R1/c4_s11_p_locked.png',
        init: function (ctx, pop) {
          var bpos = [
            [206, 20],
            [204, 227], [274, 227], [342, 227],
            [204, 158], [274, 158], [342, 158],
            [204, 89],  [274, 89],  [342, 89]
          ];
          for (var i = 0; i < 10; i++) {
            ctx.addPopupSprite('k_' + i, 'Game/Chapter4/S11/R1/c4_s11_password_' + i + '.png', bpos[i][0], bpos[i][1], { z: 3 });
          }
          ctx.addPopupSprite('k_enter', 'Game/Chapter4/S11/R1/c4_s4_password_start.png', 283, 38, { z: 3 });
          ctx.addPopupSprite('btn1_flash', 'Game/Chapter4/S11/R1/c4_s11_password_bttn_1.png', 206, 20, { vis: false, z: 2 });
          ctx.addPopupSprite('btn2_flash', 'Game/Chapter4/S11/R1/c4_s11_password_bttn_2.png', 273, 20, { vis: false, z: 2 });
          var lxs = [222, 267, 311, 357];
          for (var d = 0; d < 4; d++) {
            ctx.addPopupSprite('led_' + d, 'Game/Chapter4/S11/R1/c4_s11_led_n1.png', lxs[d], 310, { vis: false, z: 4 });
          }
          ctx.addPopupSprite('ok', 'Game/Chapter4/S11/R1/c4_s11_p_locked_cofig.png', 204, 379, { vis: ctx.unlocked, z: 4 });
          ctx.addPopupSprite('err', 'Game/Chapter4/S11/R1/c4_s11_p_locked_err.png', 204, 379, { vis: false, z: 4 });
          ctx.vars.pwInput = [];
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || pop._locked) return;
          var bpos = [
            [206, 20],
            [204, 227], [274, 227], [342, 227],
            [204, 158], [274, 158], [342, 158],
            [204, 89],  [274, 89],  [342, 89]
          ];
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 10) {
            var dig = pm === 1 ? 0 : (pm - 1);
            ctx.play('snd_s8_01');
            var bf = pop.get('btn1_flash');
            if (bf) {
              bf.x = bpos[dig][0]; bf.y = bpos[dig][1]; bf.vis = true;
              ctx.after(0.12, function () { if (bf) bf.vis = false; });
            }
            if (ctx.vars.pwInput.length < 4) {
              var idx = ctx.vars.pwInput.length;
              ctx.vars.pwInput.push(dig);
              var lsp = pop.get('led_' + idx);
              lsp.imgPath = 'Game/Chapter4/S11/R1/c4_s11_led_n' + dig + '.png';
              lsp.img = DR.getImg(lsp.imgPath);
              lsp.vis = true;
            }
            return;
          }
          if (pm === 11) {
            ctx.play('snd_s8_01');
            var bf2 = pop.get('btn2_flash');
            if (bf2) {
              bf2.vis = true;
              ctx.after(0.12, function () { if (bf2) bf2.vis = false; });
            }
            if (ctx.vars.pwInput.join('') === '6539') {
              ctx.unlocked = true;
              ctx.vars.doorOpen = true;
              ctx.setVis(0, false);
              ctx.setVis(1, true);
              ctx.setVis(11, false);
              ctx.setVis(12, true);
              pop.get('ok').vis = true;
              ctx.play('snd_e13');
              ctx.after(0.8, function () {
                ctx.play('snd_s47_02');
                ctx.closePopup();
              });
            } else {
              // Native: wrong code triggers ceiling-crush Bad Ending via winch animation!
              pop._locked = true;
              pop.get('err').vis = true;
              ctx.play('snd_e14');
              ctx.after(1.0, function () {
                ctx.closePopup();
                ctx.lockedInput = true;
                ctx.play('snd_s43_04');
                ctx.setVis(9, true);
                var frame = 0;
                var stepWire = function () {
                  frame++;
                  ctx.setVis(9, frame % 2 === 0);
                  ctx.setVis(10, frame % 2 === 1);
                  if (frame < 10) ctx.after(0.3, stepWire);
                };
                ctx.after(0.3, stepWire);
                ctx.after(1.0, function () { ctx.setVis(13, true); });
                ctx.after(2.5, function () { ctx.setVis(14, true); });
                ctx.after(3.0, function () {
                  ctx.lockedInput = false;
                  ctx.gameOver();
                });
              });
            }
          }
        }
      },
      // The base is the empty winch. _1 adds gears, _2 covers it, _3 is the lifted lid.
      1: {
        bg: 'Game/Chapter4/S11/R1/c4_s11_p_gear_0.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('screw1', 'Game/Chapter4/S11/R1/c4_s11_p_gear_2_1.png', 320, 13, { vis: !ctx.vars.gearUnscrewed, z: 2 });
          ctx.addPopupSprite('screw2', 'Game/Chapter4/S11/R1/c4_s11_p_gear_2_2.png', 477, 216, { vis: !ctx.vars.gearUnscrewed, z: 2 });
          ctx.addPopupSprite('gear', 'Game/Chapter4/S11/R1/c4_s11_p_gear_1.png', 0, 0, { vis: ctx.vars.gearInstalled, z: 1 });
          ctx.addPopupSprite('cover', 'Game/Chapter4/S11/R1/c4_s11_p_gear_2.png', 0, 0, { vis: !ctx.vars.gearBoxOpen, z: 1 });
          ctx.addPopupSprite('open', 'Game/Chapter4/S11/R1/c4_s11_p_gear_3.png', 0, 0, { vis: ctx.vars.gearBoxOpen, z: 2 });
        },
        onTap: function (ctx, pop, px, py) {
          var zone = pop.mapId(px, py);
          if (!ctx.vars.gearUnscrewed) {
            if (zone === 2 && ctx.isEquipped(2)) {
              ctx.vars.gearUnscrewed = true;
              ctx.setVis(3, false);
              pop.get('screw1').vis = false;
              pop.get('screw2').vis = false;
              ctx.play('snd_s43_03');
            }
            return;
          }
          if (!zone) return;
          if (!ctx.vars.gearBoxOpen) {
            ctx.vars.gearBoxOpen = true;
            ctx.swapObj(2, 5);
            pop.get('cover').vis = false;
            pop.get('open').vis = true;
            ctx.play('snd_e08');
            return;
          }
          if (!ctx.vars.gearInstalled && ctx.isEquipped(6)) {
            ctx.vars.gearInstalled = true;
            ctx.useItem(6);
            ctx.setVis(4, true);
            pop.get('gear').vis = true;
            ctx.play('snd_s43_02');
            if (ctx.vars.batInstalled) {
              ctx.setVis(9, true); ctx.setVis(11, true);
              ctx.play('snd_s43_04');
            }
            ctx.after(0.6, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 2: Winch Battery Box (insert battery 1)
      2: {
        bg: 'Game/Chapter4/S11/R1/c4_s11_p_battery_0.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('bat', 'Game/Chapter4/S11/R1/c4_s11_p_battery_1.png', 0, 0, { vis: ctx.vars.batInstalled, w: 600, h: 400, z: 2 });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.batInstalled && ctx.isEquipped(1)) {
            ctx.vars.batInstalled = true;
            ctx.useItem(1);
            ctx.setVis(6, true);
            pop.sprites[0].vis = true;
            ctx.play('snd_s23_03');
            if (ctx.vars.gearInstalled) {
              ctx.setVis(9, true); ctx.setVis(11, true);
              ctx.play('snd_s43_04');
            }
            ctx.after(0.6, function () { ctx.closePopup(); });
          }
        }
      },
      3: { bg: 'Game/Chapter4/S11/R1/c4_s11_p_wall_hint.png', onTap: function (ctx) { ctx.closePopup(); } },
      4: { bg: 'Game/Chapter4/S11/R1/c4_s11_p_door_hint.png', onTap: function (ctx) { ctx.closePopup(); } }
    }
  });
})();

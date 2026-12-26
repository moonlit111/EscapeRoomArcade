// Chapter 1 Stages (Doors & Rooms v1.9.4)
// Faithfully ported from libMyGame.so disassembly & game_data.js
(function () {
  var DR = window.DR;

  // =========================================================================
  // Stage 1-1 (Stage1Layer): Open the unlocked door and walk out
  // Objs: [0] base_door1, [1] base_door2, [2] exit2, [3] bg_1
  // Map: 1 = door
  // =========================================================================
  DR.registerStage('1-1', {
    init: function (ctx) {
      ctx.vars.animating = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId !== 1) return false;
      if (ctx.vars.animating) return true;
      if (ctx.isVis(0)) {
        ctx.vars.animating = true;
        ctx.play('snd_e01');
        ctx.swapObj(0, 1, 0.3);
        ctx.after(0.32, function () { ctx.vars.animating = false; });
        return true;
      }
      if (ctx.isVis(1)) {
        ctx.clearStage();
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 1-2 (Stage2Layer + Stage2PopupLayer): Unlock bottom latch, then open door
  // Objs: [0] base_door1, [1] base_door2, [2] exit2,
  //       [3] lock_1 (locked), [4] lock_2 (unlocked closed), [5] lock_3 (unlocked open),
  //       [6] bg_drum, [7] bg_pipe3, [8] bg_pipe1
  // Map: 1 = door, 3 = latch at bottom of door
  // =========================================================================
  DR.registerStage('1-2', {
    init: function (ctx) {
      ctx.vars.animating = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId !== 1 && mapId !== 3) return false;
      if (ctx.vars.animating) return true;

      // Latch still locked?
      if (ctx.isVis(3)) {
        if (mapId === 3) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
        } else {
          ctx.play('snd_e15');
          ctx.toast('门被下方的门栓锁住了');
        }
        return true;
      }

      // Latch unlocked, door closed -> open door
      if (ctx.isVis(0)) {
        ctx.vars.animating = true;
        ctx.play('snd_e01');
        ctx.swapObj(0, 1, 0.3);
        ctx.swapObj(4, 5, 0.3);
        ctx.after(0.32, function () { ctx.vars.animating = false; });
        return true;
      }

      // Door open -> escape
      if (ctx.isVis(1)) {
        ctx.clearStage();
        return true;
      }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter1/S2/R1/popup_base.png',
        init: function (ctx, popup) {
          popup.vars.done = false;
          popup.add('lock0', 'Game/Chapter1/S2/R1/popup_lock0.png', 35, 99, { vis: true, z: 6 });
          popup.add('lock1', 'Game/Chapter1/S2/R1/popup_lock1.png', 35, 99, { vis: false, z: 6 });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.done) return;
          if (popup.hit('lock0', px, py)) {
            popup.vars.done = true;
            ctx.play('snd_s2_01');
            popup.get('lock0').vis = false;
            popup.get('lock1').vis = true;
            ctx.popupClear[0] = 1;
            ctx.setVis(3, false);
            ctx.setVis(4, true);
            ctx.after(0.8, function () {
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-3 (Stage3Layer): Pick up hammer -> smash glass case -> take key -> unlock door
  // Objs: [0] base_door1, [1] base_door2, [2] exit2 (green), [3] exit1 (red),
  //       [4] case_1 (intact), [5] case_2 (broken),
  //       [6] bg_pipe1, [7] bg_spiderweb (flippedY), [8] bg_pipe4 (-100,-350), [9] bg_pipe3 (-50,0)
  // Items: 1 = key (inside case, owner=5), 2 = hammer (on floor, keep=1)
  // Map: 1 = door, 3 = hammer, 4 = key, 5 = glass case
  // =========================================================================
  DR.registerStage('1-3', {
    init: function (ctx) {
      ctx.vars.animating = false;
      // Stage3Layer::DrawItemEv uses 0-indexed g_Obj[ownerObj], whereas engine.js uses 1-indexed objs[ownerObj-1]
      if (ctx.item(1)) ctx.item(1).ownerObj = 6;
      // Match Stage3Layer::createObj exact adjustments from libMyGame.so
      if (ctx.objs[7]) ctx.objs[7].flipY = true;
      if (ctx.objs[8]) { ctx.objs[8].x = -100; ctx.objs[8].y = -350; }
      if (ctx.objs[9]) { ctx.objs[9].x = -50; }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      // 1. Door
      if (mapId === 1) {
        if (ctx.isEquipped(1) && ctx.isVis(0) && !ctx.unlocked) {
          ctx.unlocked = true;
          ctx.play('snd_e03');
          ctx.swapObj(3, 2, 0.3); // Red EXIT -> Green EXIT
          ctx.useItem(1);
          ctx.toast('门锁已打开！');
          return true;
        }
        if (ctx.isVis(0) && ctx.unlocked) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        ctx.toast('门被锁住了，需要钥匙');
        return true;
      }

      // 2. Hammer on floor
      if (mapId === 3) {
        if (ctx.item(2) && ctx.item(2).state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return false;
      }

      // 3. Glass case & Key inside
      if (mapId === 4 || mapId === 5) {
        if (!ctx.isVis(4)) {
          // Glass is already broken -> pick up key
          if (ctx.item(1) && ctx.item(1).state === 0 && (mapId === 4 || DR.hitTestSprite(ctx.item(1).sprite, rx, ry, 10))) {
            ctx.pickupItem(1);
            return true;
          }
          return false;
        }
        // Glass intact -> smash with hammer
        if (ctx.isEquipped(2)) {
          ctx.vars.animating = true;
          ctx.play('snd_s3_01');
          ctx.swapObj(4, 5, 0.25);
          ctx.showWorldItem(1);
          ctx.useItem(2);
          ctx.after(0.28, function () { ctx.vars.animating = false; });
          return true;
        }
        ctx.play('snd_e07');
        ctx.toast('玻璃罩里有把钥匙，需要工具砸开');
        return true;
      }

      return false;
    }
  });

  // =========================================================================
  // Stage 1-4 (Stage4Layer): Open drawer -> take capsule -> divide -> unlock door
  // Objs: [0] door1, [1] door2, [2] exit2, [3] exit1,
  //       [4] drawer_01 (closed), [5] drawer_02 (open), [6] bg_drum, [7] bg_pipe1, [8] bg_pipe4
  // Items: 1 = capsule (owner=6 -> objs[5], div -> [2,3,4]), 4 = key
  // Map: 1 = door, 2/3/10 = drawer & capsule
  // =========================================================================
  DR.registerStage('1-4', {
    init: function (ctx) {
      ctx.vars.animating = false;
      if (ctx.objs[6]) ctx.objs[6].y = -140;
      if (ctx.objs[8]) ctx.objs[8].flipX = true;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      if (mapId === 1) {
        if (ctx.isEquipped(4) && ctx.isVis(0) && !ctx.unlocked) {
          ctx.unlocked = true;
          ctx.play('snd_e03');
          ctx.swapObj(3, 2, 0.3);
          ctx.useItem(4);
          return true;
        }
        if (ctx.isVis(0) && ctx.unlocked) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        return true;
      }

      if (mapId === 2 || mapId === 3 || mapId === 10) {
        if (ctx.isVis(4)) {
          ctx.setVis(4, false);
          ctx.setVis(5, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.isVis(5)) {
          if (mapId === 10 && ctx.item(1) && ctx.item(1).state === 0) {
            ctx.pickupItem(1);
            return true;
          }
          if (mapId === 3 || !ctx.item(1) || ctx.item(1).state !== 0) {
            ctx.setVis(5, false);
            ctx.setVis(4, true);
            ctx.play('snd_s4_01');
            return true;
          }
          return true;
        }
      }

      return false;
    }
  });

  // =========================================================================
  // Stage 1-5 (Stage5Layer): Pick up remote & battery -> combine -> use on hole -> toy train -> key
  // Objs: [0] door1, [1] door2, [2] exit2, [3] exit1,
  //       [4] hole_1, [5] toy_1 (with key), [6] toy_2 (without key), [7] bg_spiderweb2, [8] bg_1
  // Items: 1 = remote, 3 = battery, combine(1+3)->2 = powered remote (keep=1), 4 = key
  // Map: 1 = door, 2 = toy train, 3 = hole, 10 = remote, 11 = battery
  // =========================================================================
  DR.registerStage('1-5', {
    init: function (ctx) {
      ctx.vars.animating = false;
      if (ctx.objs[7]) {
        ctx.objs[7].flipX = true;
        ctx.objs[7].x = -50;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      if (mapId === 1) {
        if (ctx.isEquipped(4) && ctx.isVis(0) && !ctx.unlocked) {
          ctx.unlocked = true;
          ctx.play('snd_e03');
          ctx.swapObj(3, 2, 0.3);
          ctx.useItem(4);
          return true;
        }
        if (ctx.isVis(0) && ctx.unlocked) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        return true;
      }

      if (mapId === 10) {
        if (ctx.item(1) && ctx.item(1).state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return false;
      }

      if (mapId === 11) {
        if (ctx.item(3) && ctx.item(3).state === 0) {
          ctx.pickupItem(3);
          return true;
        }
        return false;
      }

      if (mapId === 3) {
        if (ctx.isEquipped(2) && !ctx.isVis(5) && !ctx.isVis(6)) {
          ctx.vars.animating = true;
          ctx.play('snd_s5_01');
          ctx.useItem(2);
          ctx.play('snd_s5_02');
          var toy = ctx.objs[5];
          toy.vis = true;
          toy.x = 188;
          toy.y = 236;
          toy.sx = 0.5;
          toy.sy = 0.5;
          toy.opacity = 0;
          ctx.tween(toy, { x: 188, y: 158, sx: 1, sy: 1, opacity: 1 }, 1.0, function () {
            ctx.vars.animating = false;
          });
          return true;
        }
        return false;
      }

      if (mapId === 2) {
        if (ctx.isVis(5)) {
          ctx.giveItem(4);
          ctx.setVis(5, false);
          ctx.setVis(6, true);
          return true;
        }
        return false;
      }

      return false;
    }
  });

  // =========================================================================
  // Stage 1-6 (Stage6Layer + Stage6PopupLayer): Memo "2531" -> Safe keypad -> Key -> Door
  // Objs: [0] door1, [1] door2, [2] exit2, [3] exit1,
  //       [4] bg_safe2 (closed), [5] bg_safe1 (open interior), [6] bg_safe3 (open door)
  // Items: 1 = key (owner=6 -> objs[5]), 2 = memo (observe -> "2531")
  // Map: 1 = door, 2 = memo, 3 = safe, 10 = key inside open safe
  // =========================================================================
  var S6_BTN_POS = [
    [122, 289], [218, 289], [313, 289],
    [122, 200], [218, 200], [313, 200],
    [122, 110], [218, 110], [313, 110],
    [122, 20],  [218, 20],  [313, 20]
  ];
  // Exact mapping from Stage6PopupLayer::createObj: popup_number_{0..11} -> button index
  var S6_NUM_TO_BTN = [10, 0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 9];
  // Exact Stage6PopupLayer::init answer bitmask (buttons 0,1,2,4 = digits 1,2,3,5 -> "2531")
  var S6_ANSWER = [1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0];

  DR.registerStage('1-6', {
    init: function (ctx) {
      ctx.vars.animating = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      if (mapId === 1) {
        if (ctx.isEquipped(1) && ctx.isVis(0) && !ctx.unlocked) {
          ctx.unlocked = true;
          ctx.play('snd_e03');
          ctx.swapObj(3, 2, 0.3);
          ctx.useItem(1);
          return true;
        }
        if (ctx.isVis(0) && ctx.unlocked) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        return true;
      }

      if (mapId === 2) {
        if (ctx.item(2) && ctx.item(2).state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return false;
      }

      if (mapId === 3 || mapId === 10) {
        if (ctx.isVis(4) && !ctx.popupClear[2]) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
          return true;
        }
        if (mapId === 10 && ctx.item(1) && ctx.item(1).state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return false;
      }

      return false;
    },
    popups: {
      2: {
        bg: 'Game/Chapter1/S6/R1/safe1.png',
        init: function (ctx, popup) {
          popup.vars.pressed = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
          popup.vars.count = 0;
          popup.vars.busy = false;
          for (var i = 0; i < 12; i++) {
            var p = S6_BTN_POS[i];
            popup.add('btn_' + i, 'Game/Chapter1/S6/R1/safe_buttom1.png', p[0], p[1], { z: 6 });
            popup.add('lit_' + i, 'Game/Chapter1/S6/R1/safe_buttom2.png', p[0], p[1], { z: 7, vis: false, opacity: 100 / 255 });
          }
          for (var n = 0; n < 12; n++) {
            var bp = S6_BTN_POS[S6_NUM_TO_BTN[n]];
            popup.add('num_' + n, 'Game/Chapter1/S10/R1/popup_number_' + n + '.png', bp[0] + 44, bp[1] + 40, {
              ax: 0.5, ay: 0.5, sx: 0.7, sy: 0.7, z: 8
            });
          }
          popup.add('red', 'Game/Chapter1/S6/R1/safe2.png', 0, 0, { z: 9, vis: true });
          popup.add('green', 'Game/Chapter1/S6/R1/safe3.png', 0, 0, { z: 9, vis: false });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy) return;
          var hitIdx = -1;
          for (var i = 0; i < 12; i++) {
            if (popup.hit('btn_' + i, px, py)) { hitIdx = i; break; }
          }
          if (hitIdx < 0 || popup.vars.pressed[hitIdx]) return;

          ctx.play('snd_s6_01');
          popup.vars.pressed[hitIdx] = 1;
          popup.get('lit_' + hitIdx).vis = true;
          popup.vars.count++;

          if (popup.vars.count < 4) return;

          var ok = true;
          for (var j = 0; j < 12; j++) {
            if (popup.vars.pressed[j] !== S6_ANSWER[j]) { ok = false; break; }
          }

          popup.vars.busy = true;
          if (ok) {
            ctx.play('snd_e13');
            popup.get('red').vis = false;
            popup.get('green').vis = true;
            ctx.popupClear[2] = 1;
            ctx.setVis(4, false);
            ctx.setVis(5, true);
            ctx.setVis(6, true);
            ctx.after(1.0, function () {
              if (ctx.isPopupOpen()) ctx.closePopup();
              ctx.play('snd_e08');
            });
          } else {
            ctx.play('snd_e14');
            var red = popup.get('red');
            popup.tween(red, { opacity: 0 }, 0.2, function () {
              popup.tween(red, { opacity: 1 }, 0.2, function () {
                for (var k = 0; k < 12; k++) {
                  popup.vars.pressed[k] = 0;
                  popup.get('lit_' + k).vis = false;
                }
                popup.vars.count = 0;
                popup.vars.busy = false;
              });
            });
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-7 (Stage7Layer + Stage7PopupLayer): 30s Timed Bomb — Pick up nippers -> Cut R, G, Y wires
  // Objs: [0] door1, [1] door2, [2] exit2, [3] exit1,
  //       [4] boom1_1, [5] boom1_2 (armed), [6] boom1_3 (defused), [7] hint
  // Items: 1 = nippers (keep=1)
  // Map: 1 = door, 2 = bomb, 10 = nippers
  // =========================================================================
  var S7_WIRE_INFO = [
    { id: 1, col: 'R', x: 69, y: 286 },
    { id: 2, col: 'B', x: 69, y: 221 },
    { id: 3, col: 'G', x: 69, y: 156 },
    { id: 4, col: 'Y', x: 69, y: 91 },
    { id: 5, col: 'P', x: 69, y: 26 }
  ];

  DR.registerStage('1-7', {
    init: function (ctx) {
      ctx.vars.animating = false;
      ctx.vars.bombTime = 30.0;
      ctx.vars.cutWires = [];
      ctx.vars.failed = false;
    },
    onUpdate: function (ctx, dt) {
      if (ctx.unlocked || ctx.clearing || ctx.dead || ctx.vars.failed) return;
      // Pause countdown only while stage entrance banner is still playing
      var uiSt = window.DR_UI && window.DR_UI._getState ? window.DR_UI._getState() : null;
      if (uiSt && uiSt.startEvent) return;
      ctx.vars.bombTime -= dt;
      if (ctx.vars.bombTime <= 0) {
        ctx.vars.bombTime = 0;
        ctx.vars.failed = true;
        ctx.gameOver();
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating || ctx.vars.failed) return true;

      if (mapId === 1) {
        if (!ctx.isVis(1) && ctx.unlocked) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        return true;
      }

      if (mapId === 10) {
        if (ctx.item(1) && ctx.item(1).state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return false;
      }

      if (mapId === 2) {
        if (ctx.isVis(5)) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        return false;
      }

      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter1/S7/R1/c1_s7_boom2_1.png',
        init: function (ctx, popup) {
          popup.vars.busy = false;
          for (var i = 0; i < S7_WIRE_INFO.length; i++) {
            var w = S7_WIRE_INFO[i];
            var isCut = ctx.vars.cutWires.indexOf(w.id) !== -1;
            popup.add('w' + w.id + '_intact', 'Game/Chapter1/S7/R1/c1_s7_boom2_line_' + w.col + '_1.png', w.x, w.y, {
              vis: !isCut, z: 6
            });
            popup.add('w' + w.id + '_cut', 'Game/Chapter1/S7/R1/c1_s7_boom2_line_' + w.col + '_2.png', w.x, w.y, {
              vis: isCut, z: 6
            });
          }
          popup.add('led_fail', 'Game/Chapter1/S7/R1/c1_s7_boom2_2.png', 444, 289, { vis: false, z: 7 });
          popup.add('led_ok', 'Game/Chapter1/S7/R1/c1_s7_boom2_3.png', 444, 289, { vis: false, z: 7 });
        },
        onUpdate: function (ctx, popup) {
          // Five 0.1 s fade-out / fade-in pairs in Stage7PopupLayer (0x2da33c).
          if (popup.vars.failedAt !== undefined) {
            var phase = (ctx.elapsed - popup.vars.failedAt) * 10;
            popup.get('led_fail').opacity = Math.abs(phase % 2 - 1);
          }
        },
        onTap: function (ctx, popup, px, py, pmapId) {
          if (popup.vars.busy || ctx.vars.failed) return;
          var wid = (pmapId >= 1 && pmapId <= 5) ? pmapId : 0;
          if (!wid) {
            for (var i = 0; i < S7_WIRE_INFO.length; i++) {
              if (popup.hit('w' + S7_WIRE_INFO[i].id + '_intact', px, py)) {
                wid = S7_WIRE_INFO[i].id;
                break;
              }
            }
          }
          if (!wid) return;
          if (!ctx.isEquipped(1)) {
            ctx.play('snd_e07');
            return;
          }
          if (ctx.vars.cutWires.indexOf(wid) !== -1) return;

          ctx.play('snd_s46_02');
          popup.get('w' + wid + '_intact').vis = false;
          popup.get('w' + wid + '_cut').vis = true;
          ctx.vars.cutWires.push(wid);

          if (ctx.vars.cutWires.length < 3) return;

          popup.vars.busy = true;
          // Exact Stage7PopupLayer answer: {1 (R), 3 (G), 4 (Y)} in any order
          var ok = ctx.vars.cutWires.indexOf(1) !== -1 &&
                   ctx.vars.cutWires.indexOf(3) !== -1 &&
                   ctx.vars.cutWires.indexOf(4) !== -1;

          if (ok) {
            ctx.play('snd_e13');
            ctx.setVis(5, false);
            ctx.setVis(6, true);
            ctx.unlocked = true;
            ctx.swapObj(3, 2, 0.3);
            popup.get('led_fail').vis = false;
            popup.get('led_ok').vis = true;
            ctx.popupClear[0] = 1;
            ctx.after(1.0, function () {
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          } else {
            ctx.play('snd_e14');
            ctx.vars.failed = true;
            popup.get('led_fail').vis = true;
            popup.vars.failedAt = ctx.elapsed;
            // Closing the panel stops sprite updates. The outcome belongs to the stage.
            ctx.after(1, function () { ctx.gameOver(); });
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-8 (Stage8Layer + Stage8PopupLayer): Floor tile shows "E" -> Toggle 3x5 matrix to "E"
  // Objs: [0] door1, [1] door2, [2] exit2, [3] exit1,
  //       [4] bg_buttom, [5] bg_buttom_2 (green), [6] bg_buttom_1 (red), [7] bg_tile ("E")
  // Map: 1 = door, 4 = wall button panel
  // =========================================================================
  var S8_ANSWER = [
    1, 1, 1,
    1, 0, 0,
    1, 1, 1,
    1, 0, 0,
    1, 1, 1
  ];

  DR.registerStage('1-8', {
    init: function (ctx) {
      ctx.vars.animating = false;
      ctx.vars.grid = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      if (ctx.objs[9]) ctx.objs[9].flipX = true;
      if (ctx.objs[10]) ctx.objs[10].flipX = true;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      if (mapId === 1) {
        if (ctx.isVis(0) && ctx.unlocked && !ctx.isVis(6)) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1) && !ctx.isVis(6)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        return true;
      }

      if (mapId === 4) {
        if (!ctx.popupClear[0]) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        return false;
      }

      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter1/S8/R1/bgg_buttom_bg.png',
        init: function (ctx, popup) {
          popup.vars.busy = false;
          var idx = 0;
          for (var row = 0; row < 5; row++) {
            var y = 317 - row * 77;
            for (var col = 0; col < 3; col++) {
              var x = 102 + col * 103;
              var on = !!ctx.vars.grid[idx];
              popup.add('off_' + idx, 'Game/Chapter1/S8/R1/bgg_buttom_1.png', x, y, { vis: !on, z: 6 });
              popup.add('on_' + idx, 'Game/Chapter1/S8/R1/bgg_buttom_2.png', x, y, { vis: on, z: 6 });
              idx++;
            }
          }
          popup.add('led_off', 'Game/Chapter1/S8/R1/bgg_buttom_3.png', 415, 234, { vis: true, z: 7 });
          popup.add('led_on', 'Game/Chapter1/S8/R1/bgg_buttom_4.png', 415, 74, { vis: false, z: 7 });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy) return;
          var hit = -1;
          for (var i = 0; i < 15; i++) {
            if (popup.hit('off_' + i, px, py) || popup.hit('on_' + i, px, py)) {
              hit = i;
              break;
            }
          }
          if (hit < 0) return;

          ctx.play('snd_s8_01');
          ctx.vars.grid[hit] = ctx.vars.grid[hit] ? 0 : 1;
          popup.get('off_' + hit).vis = !ctx.vars.grid[hit];
          popup.get('on_' + hit).vis = !!ctx.vars.grid[hit];

          var ok = true;
          for (var k = 0; k < 15; k++) {
            if (ctx.vars.grid[k] !== S8_ANSWER[k]) { ok = false; break; }
          }
          if (ok) {
            popup.vars.busy = true;
            ctx.play('snd_e13');
            popup.get('led_off').vis = false;
            popup.get('led_on').vis = true;
            ctx.popupClear[0] = 1;
            ctx.setVis(6, false);
            ctx.setVis(5, true);
            ctx.unlocked = true;
            ctx.swapObj(3, 2, 0.3);
            ctx.after(1.0, function () {
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-9 (Stage9Layer): Press 4 floor buttons in secret order -> lowers chained key -> unlock door
  // Objs: [0] door1, [1] door2, [2] exit2, [3] exit1, [4] buttom_base,
  //       [5..8] buttom_1..4 (off), [9..12] buttom_1-2..4-2 (on),
  //       [13] bg_key_chain (242,633), [14] bg_hole, [15] spiderweb, [16] pipe2, [17] pipe3
  // Items: 1 = key (241,613)
  // Map: 1 = door, 2..5 = buttons 0..3, 10 = lowered key
  // =========================================================================
  var S9_KEY_Y = [590, 547, 504, 461];

  DR.registerStage('1-9', {
    init: function (ctx) {
      ctx.vars.animating = false;
      ctx.vars.step = 0;
      // Random permutation of [0, 1, 2, 3] (exact Stage9Layer::init behavior)
      var ord = [0, 1, 2, 3];
      for (var i = ord.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = ord[i]; ord[i] = ord[j]; ord[j] = tmp;
      }
      ctx.vars.order = ord;
      if (ctx.objs[15]) ctx.objs[15].flipY = true;
      if (ctx.objs[16]) ctx.objs[16].flipX = true;
      if (ctx.objs[17]) ctx.objs[17].flipX = true;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      if (mapId === 1) {
        if (ctx.isEquipped(1) && ctx.isVis(0) && !ctx.unlocked) {
          ctx.unlocked = true;
          ctx.play('snd_e03');
          ctx.swapObj(3, 2, 0.3);
          ctx.useItem(1);
          return true;
        }
        if (ctx.isVis(0) && ctx.unlocked) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        return true;
      }

      if (mapId >= 2 && mapId <= 5) {
        var b = mapId - 2;
        if (!ctx.isVis(5 + b)) return true; // Already lit
        if (ctx.vars.order[ctx.vars.step] === b) {
          ctx.swapObj(5 + b, 9 + b, 0.2);
          ctx.play('snd_s31_06');
          ctx.vars.step++;
          var targetY = S9_KEY_Y[ctx.vars.step - 1];
          var chain = ctx.objs[13];
          var keySp = ctx.item(1) ? ctx.item(1).sprite : null;
          if (chain) { chain.tweens = []; ctx.tween(chain, { x: 242, y: targetY }, 1.0); }
          if (keySp && ctx.item(1).state === 0) {
            keySp.tweens = [];
            ctx.tween(keySp, { x: 242, y: targetY - 20 }, 1.0);
          }
        } else {
          // Wrong button -> PuzzleInit: reset lights & pull chain back up
          ctx.play('snd_s9_02');
          ctx.vars.step = 0;
          for (var k = 0; k < 4; k++) {
            ctx.setVis(5 + k, true);
            ctx.setVis(9 + k, false);
          }
          var chain = ctx.objs[13];
          var keySp = ctx.item(1) ? ctx.item(1).sprite : null;
          if (chain) { chain.tweens = []; ctx.tween(chain, { x: 242, y: 633 }, 1.0); }
          if (keySp && ctx.item(1).state === 0) {
            keySp.tweens = [];
            ctx.tween(keySp, { x: 241, y: 613 }, 1.0);
          }
        }
        return true;
      }

      if (mapId === 10) {
        if (ctx.vars.step === 4 && ctx.item(1) && ctx.item(1).state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return false;
      }

      return false;
    }
  });

  // =========================================================================
  // Stage 1-10 (Stage10Layer + Stage10PopupLayer): Card suit counts -> "7239" ("4444" = trap!)
  // Objs: [0] door_1, [1] door_2, [2] exit1 (dark, vis=1), [3] exit2 (lit, vis=0),
  //       [4] pad, [5] pad_led, [6] bg_2, [7] bg_1, [8] hint1_1, [9] hint1_2
  // Map: 1 = door, 2 = card clue poster, 5 = keypad
  // =========================================================================
  var S10_BTN_POS  = [[12, 26], [156, 26], [300, 26], [444, 26]];
  var S10_CARD_POS = [[38, 45], [183, 45], [328, 45], [470, 45]];
  var S10_BOX_POS  = [[25, 180], [167, 180], [312, 180], [456, 180]];
  var S10_DIG_POS  = [[55, 210], [200, 210], [345, 210], [490, 210]];

  DR.registerStage('1-10', {
    init: function (ctx) {
      ctx.vars.animating = false;
      ctx.vars.digits = [0, 0, 0, 0];
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      if (mapId === 1) {
        if (ctx.isVis(5) && ctx.isVis(0) && ctx.unlocked) {
          ctx.vars.animating = true;
          ctx.play('snd_e01');
          ctx.swapObj(0, 1, 0.3);
          ctx.after(0.32, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_e15');
        return true;
      }

      if (mapId === 2) {
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }

      if (mapId === 5) {
        if (!ctx.popupClear[0]) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        return false;
      }

      return false;
    },
    popups: {
      1: {
        bg: 'Game/Chapter1/S10/R1/c1_s10_hint2_1.png'
      },
      0: {
        bg: 'Game/Chapter1/popup_bg.png',
        init: function (ctx, popup) {
          popup.vars.busy = false;
          popup.vars.pressedIdx = -1;
          for (var i = 0; i < 4; i++) {
            popup.add('btn1_' + i, 'Game/Chapter1/S10/R1/popup_buttom_1.png', S10_BTN_POS[i][0], S10_BTN_POS[i][1], { z: 6 });
            popup.add('btn2_' + i, 'Game/Chapter1/S10/R1/popup_buttom_2.png', S10_BTN_POS[i][0], S10_BTN_POS[i][1], { vis: false, z: 6 });
            popup.add('card_' + i, 'Game/Chapter1/S10/R1/popup_buttom_card' + (i + 1) + '.png', S10_CARD_POS[i][0], S10_CARD_POS[i][1], { z: 7 });
            popup.add('box_' + i, 'Game/Chapter1/S10/R1/popup_number.png', S10_BOX_POS[i][0], S10_BOX_POS[i][1], { z: 6 });
            popup.add('dig_' + i, 'Game/Chapter1/S10/R1/popup_number_' + ctx.vars.digits[i] + '.png', S10_DIG_POS[i][0], S10_DIG_POS[i][1], { z: 7 });
          }
          popup.add('sign_off', 'Game/Chapter1/S10/R1/popup_sign1.png', 209, 323, { vis: true, z: 7 });
          popup.add('sign_on', 'Game/Chapter1/S10/R1/popup_sign2.png', 209, 323, { vis: false, z: 7 });
        },
        onDown: function (ctx, popup, px, py) {
          if (popup.vars.busy) return;
          popup.vars.pressedIdx = -1;
          for (var i = 0; i < 4; i++) {
            if (popup.hit('btn1_' + i, px, py)) {
              popup.vars.pressedIdx = i;
              popup.get('btn1_' + i).vis = false;
              popup.get('btn2_' + i).vis = true;
              popup.get('card_' + i).sx = 0.9;
              popup.get('card_' + i).sy = 0.9;
              break;
            }
          }
        },
        onUp: function (ctx, popup, px, py) {
          var idx = popup.vars.pressedIdx;
          popup.vars.pressedIdx = -1;
          if (idx < 0 || popup.vars.busy) return;

          popup.get('btn2_' + idx).vis = false;
          popup.get('btn1_' + idx).vis = true;
          popup.get('card_' + idx).sx = 1;
          popup.get('card_' + idx).sy = 1;

          ctx.play('snd_s10_01');
          ctx.vars.digits[idx] = (ctx.vars.digits[idx] + 1) % 12;
          var dSp = popup.get('dig_' + idx);
          dSp.imgPath = 'Game/Chapter1/S10/R1/popup_number_' + ctx.vars.digits[idx] + '.png';
          dSp.img = DR.getImg(dSp.imgPath);

          var d = ctx.vars.digits;
          if (d[0] === 7 && d[1] === 2 && d[2] === 3 && d[3] === 9) {
            popup.vars.busy = true;
            ctx.play('snd_e13');
            popup.get('sign_off').vis = false;
            popup.get('sign_on').vis = true;
            ctx.popupClear[0] = 1;
            ctx.setVis(5, true);
            ctx.unlocked = true;
            ctx.swapObj(2, 3, 0.3);
            ctx.after(1.0, function () {
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          } else if (d[0] === 4 && d[1] === 4 && d[2] === 4 && d[3] === 4) {
            // Exact Stage10PopupLayer skull-number trap -> Bad Ending!
            popup.vars.busy = true;
            ctx.play('snd_s7_04');
            ctx.after(1.0, function () {
              ctx.gameOver();
            });
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-11 (Stage11Layer + Stage11PopupLayer) — Bonus 1: Bathroom Escape
  // Objs: [0] bg_2, [1] door (vis=0), [2] door2_1 (stall closed), [3] door2_2 (stall open),
  //       [4] lock (stall lock), [5] mirror_1, [6] mirror_2
  // Items: 1=cork/chain, 2=hammer (inside stall, keep=1), 3=tissue (div->10,11; 11 obs="217453"),
  //        4=purse (comb 5->9, div 9->6 magnet), 5=mirror shard, 6=magnet (comb 1->7),
  //        7=magnet+chain (keep=1), 8=key
  // =========================================================================
  DR.registerStage('1-11', {
    init: function (ctx) {
      // Stage11Layer::DrawItemEv uses 0-indexed g_Obj[ownerObj]; adjust to engine.js 1-indexed objs[ownerObj-1]
      if (ctx.item(2)) ctx.item(2).ownerObj = 4; // objs[3] = c1_s11_door2_2.png
      if (ctx.item(5)) ctx.item(5).ownerObj = 7; // objs[6] = c1_s11_mirror_2.png
    },
    onTap: function (ctx, rx, ry, mapId) {
      // 1. Exit door
      if (mapId === 1) {
        if (ctx.isVis(1)) {
          ctx.clearStage();
          return true;
        }
        if (!ctx.unlocked) {
          if (ctx.isEquipped(8)) {
            ctx.unlocked = true;
            ctx.play('snd_e03');
            ctx.useItem(8);
            return true;
          }
          ctx.play('snd_e15');
          return true;
        }
        ctx.play('snd_e01');
        ctx.setVis(1, true);
        return true;
      }

      // 2. Mirror -> smash with hammer (item 2)
      if (mapId === 2) {
        if (ctx.isEquipped(2) && !ctx.isVis(5)) {
          ctx.play('snd_s3_01');
          ctx.setVis(5, true);
          ctx.setVis(6, true);
          return true;
        }
        return false;
      }

      // 3/5/24. Stall lock, stall door, hammer inside stall
      if (mapId === 3 || mapId === 5 || mapId === 24) {
        if (ctx.isVis(4)) {
          if (mapId === 3) {
            ctx.play('snd_e12');
            ctx.openPopup(0);
          } else {
            ctx.play('snd_e15');
          }
          return true;
        }
        if (ctx.isVis(2)) {
          ctx.play('snd_s31_08');
          ctx.swapObj(2, 3, 0.2);
          return true;
        }
        if (mapId === 24 && ctx.item(2) && ctx.item(2).state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }

      // 4. Plughole / sink drain
      if (mapId === 4) {
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }

      // World item pickups
      if (mapId === 20 && ctx.item(4) && ctx.item(4).state === 0) {
        ctx.pickupItem(4);
        return true;
      }
      if (mapId === 21 && ctx.item(1) && ctx.item(1).state === 0) {
        ctx.pickupItem(1);
        return true;
      }
      if (mapId === 22 && ctx.isVis(5) && ctx.item(5) && ctx.item(5).state === 0) {
        ctx.pickupItem(5);
        return true;
      }
      if (mapId === 23 && ctx.item(3) && ctx.item(3).state === 0) {
        ctx.pickupItem(3);
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: 6-digit combination padlock (answer top-to-bottom: 2,1,7,4,5,3 -> slot 0..5 bottom-to-top: 3,5,4,7,1,2)
      0: {
        bg: 'Game/Chapter1/S11/R1/c1_s11_lock2_1.png',
        init: function (ctx, popup) {
          popup.vars.digits = [0, 0, 0, 0, 0, 0];
          popup.vars.busy = false;
          popup.add('shackle', 'Game/Chapter1/S11/R1/c1_s11_lock2_2.png', 0, 0, { z: 5, vis: true });
          for (var s = 0; s < 6; s++) {
            popup.add('dig_' + s, 'Game/Chapter4/S6/R1/c4_s6_lock_number_0.png', 333, s * 45 + 22, { z: 10 });
          }
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy) return;
          var ans = [3, 5, 4, 7, 1, 2];
          for (var s = 0; s < 6; s++) {
            if (popup.hitRect(332, s * 45 + 15, 142, 47, px, py)) {
              ctx.play('snd_s31_02');
              popup.vars.digits[s] = (popup.vars.digits[s] + 1) % 10;
              var sp = popup.get('dig_' + s);
              sp.imgPath = 'Game/Chapter4/S6/R1/c4_s6_lock_number_' + popup.vars.digits[s] + '.png';
              sp.img = DR.getImg(sp.imgPath);

              var ok = true;
              for (var k = 0; k < 6; k++) {
                if (popup.vars.digits[k] !== ans[k]) { ok = false; break; }
              }
              if (ok) {
                popup.vars.busy = true;
                ctx.play('snd_e04');
                popup.get('shackle').vis = false;
                ctx.after(1.0, function () {
                  ctx.setVis(4, false); // remove stall lock
                  ctx.popupClear[0] = 1;
                  if (ctx.isPopupOpen()) ctx.closePopup();
                });
              }
              return;
            }
          }
        }
      },
      // Popup 1: Sink drain plughole with key inside
      1: {
        bg: 'Game/Chapter1/S11/R1/c1_s11_plughole.png',
        init: function (ctx, popup) {
          var hasKey = ctx.item(8) && ctx.item(8).state === 3;
          popup.add('key', 'Game/Chapter1/S11/R1/c1_s11_plughole_key.png', 0, 0, { z: 10, vis: hasKey });
        },
        onTap: function (ctx, popup, px, py) {
          var keySp = popup.get('key');
          if (keySp && keySp.vis && ctx.isEquipped(7)) {
            ctx.useItem(7);
            ctx.pickupItem(8);
            keySp.vis = false;
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-12 (Stage12Layer + Stage12PopupLayer) — Bonus 2: Fluorescent Arrows
  // Objs: [0..5] button_1..6 (vis=0), [6] door, [7] door_open, [8] handle, [9] hint,
  //       [10] item_1 (hanging rope at 212,589), [11] bg_2, [12] wire
  // Items: 1=glass bottle (at 212,589, div->2,3,4), 2=glass, 3=capsule (div->5 memo),
  //        4=switch handle, 5=memo
  // =========================================================================
  var S12_KEY_Y = [557, 525, 493, 461, 429, 400];
  var S12_BTN_RECTS = [
    [162, 197, 86, 83], [258, 197, 86, 83], [353, 197, 86, 83],
    [162, 105, 86, 83], [258, 105, 86, 83], [353, 105, 86, 83],
    [162,  14, 86, 83], [258,  14, 86, 83], [353,  14, 86, 83]
  ];
  var S12_NUM_POS = [
    [175, 205], [271, 205], [366, 205],
    [175, 113], [271, 113], [366, 113],
    [175,  22], [271,  22], [366,  22]
  ];
  var S12_LCD_POS = [
    [205, 317], [239, 317], [274, 317], [309, 317], [344, 317], [379, 317]
  ];

  DR.registerStage('1-12', {
    init: function (ctx) {
      var order = [0, 1, 2, 3, 4, 5];
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
      ctx.vars.order = order;
      ctx.vars.step = 0;
      ctx.vars.animating = false;
      ctx.vars.pwdClear = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;

      // 1. Exit door
      if (mapId === 1) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        ctx.play('snd_s31_11');
        return true;
      }

      // 2..7. Six floor buttons (objs[0..5])
      if (mapId >= 2 && mapId <= 7) {
        var btn = mapId - 2;
        if (ctx.isVis(btn)) return true;
        if (ctx.vars.order[ctx.vars.step] === btn) {
          ctx.setVis(btn, true);
          ctx.play('snd_s31_06');
          ctx.vars.step++;
          var targetY = S12_KEY_Y[ctx.vars.step - 1];
          ctx.vars.animating = true;
          if (ctx.objs[10]) ctx.tween(ctx.objs[10], { y: targetY }, 0.45);
          var it1 = ctx.item(1);
          if (it1 && it1.state === 0 && it1.sprite) {
            ctx.tween(it1.sprite, { y: targetY }, 0.45);
          }
          ctx.after(0.46, function () { ctx.vars.animating = false; });
        } else {
          ctx.play('snd_s9_02');
          ctx.vars.step = 0;
          for (var i = 0; i < 6; i++) ctx.setVis(i, false);
          ctx.vars.animating = true;
          if (ctx.objs[10]) ctx.tween(ctx.objs[10], { y: 589 }, 0.45);
          var it1b = ctx.item(1);
          if (it1b && it1b.state === 0 && it1b.sprite) {
            ctx.tween(it1b.sprite, { y: 589 }, 0.45);
          }
          ctx.after(0.46, function () { ctx.vars.animating = false; });
        }
        return true;
      }

      // 8. Wall switch -> attach handle (item 4) to turn on fluorescent arrow hint
      if (mapId === 8) {
        if (ctx.isEquipped(4)) {
          ctx.play('snd_s43_02');
          ctx.useItem(4);
          ctx.setVis(8, true);
          ctx.setVis(9, true);
          return true;
        }
        return false;
      }

      // 9. Password keypad popup
      if (mapId === 9) {
        if (!ctx.vars.pwdClear) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
        }
        return true;
      }

      // 20. Lowered glass bottle (item 1)
      if (mapId === 20) {
        if (ctx.vars.step === 6 && ctx.item(1) && ctx.item(1).state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: 3x3 LCD keypad, answer = 7 2 3 9
      0: {
        bg: 'Game/Chapter1/S12/R1/c1_s12_password.png',
        init: function (ctx, popup) {
          popup.vars.input = [];
          popup.vars.busy = false;
          popup.vars.pressed = -1;
          for (var i = 0; i < 9; i++) {
            popup.add('num_' + i, 'Game/Chapter1/S10/R1/popup_number_' + (i + 1) + '.png',
              S12_NUM_POS[i][0], S12_NUM_POS[i][1], { z: 10 });
          }
          popup.add('hl', 'Game/Chapter1/S12/R1/c1_s12_password_button.png', 0, 0, { z: 8, vis: false });
        },
        onDown: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.vars.pwdClear) return;
          for (var i = 0; i < 9; i++) {
            var r = S12_BTN_RECTS[i];
            if (popup.hitRect(r[0], r[1], r[2], r[3], px, py)) {
              popup.vars.pressed = i;
              var hl = popup.get('hl');
              hl.x = r[0]; hl.y = r[1]; hl.vis = true;
              break;
            }
          }
        },
        onUp: function (ctx, popup, px, py) {
          var idx = popup.vars.pressed;
          popup.vars.pressed = -1;
          var hl = popup.get('hl');
          if (hl) hl.vis = false;
          if (idx < 0 || popup.vars.busy || ctx.vars.pwdClear) return;

          var d = idx + 1;
          ctx.play('snd_s31_06');
          var slot = popup.vars.input.length;
          if (slot < 4) {
            popup.vars.input.push(d);
            popup.add('lcd_' + slot, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + d + '.png',
              S12_LCD_POS[slot][0], S12_LCD_POS[slot][1], { z: 12 });
          }
          if (popup.vars.input.length === 4) {
            popup.vars.busy = true;
            var inp = popup.vars.input;
            var ok = (inp[0] === 7 && inp[1] === 2 && inp[2] === 3 && inp[3] === 9);
            // Stage12PopupLayer hides its close button before DrawOPEN (0x2c1bc2).
            if (ok) popup.canDismiss = false;
            ctx.after(0.4, function () {
              if (ctx.getPopup() !== popup) return;
              for (var k = 0; k < 5; k++) popup.remove('lcd_' + k);
              var chars = ok ? ['O', 'P', 'E', 'N'] : ['E', 'R', 'R', 'O', 'R'];
              ctx.play(ok ? 'snd_e13' : 'snd_e14');
              var sps = [];
              for (var c = 0; c < chars.length; c++) {
                sps.push(popup.add('lcd_' + c, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + chars[c] + '.png',
                  S12_LCD_POS[c][0], S12_LCD_POS[c][1], { z: 12 }));
              }
              // Blink twice (0.3s fade out/in x 2)
              var blink = function (step) {
                if (ctx.getPopup() !== popup) return;
                if (step >= 4) {
                  if (ok) {
                    ctx.vars.pwdClear = true;
                    ctx.popupClear[0] = 1;
                    ctx.unlocked = true;
                    ctx.play('snd_e01');
                    ctx.setVis(6, true);
                    ctx.setVis(7, true);
                    ctx.closePopup();
                  } else {
                    for (var m = 0; m < 5; m++) popup.remove('lcd_' + m);
                    popup.vars.input = [];
                    popup.vars.busy = false;
                  }
                  return;
                }
                var targetOp = (step % 2 === 0) ? 0 : 1;
                for (var s = 0; s < sps.length; s++) popup.tween(sps[s], { opacity: targetOp }, 0.28);
                ctx.after(0.3, function () { blink(step + 1); });
              };
              blink(0);
            });
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-13 (Ch1Stage13Layer + Ch1Stage13PopupLayer) — Bonus 3: Workshop Dial Lock
  // Objs: [0] door1_1, [1] door1_plate, [2] bvent2,
  //       [3..5] cabinetG1_1/2/3, [6..8] cabinetR1_1/2/3, [9..10] cabinetY1_1/2,
  //       [11..15] detergent_1..5, [16..17] safe1_1/2, [18] hint,
  //       [19..22] switch1_1/2/3/handle
  // Items: 1=plate (G cab), 2=driver (R cab, keep=1), 3=key_Y (Y cab, comb 7->12 key_G),
  //        4=sponge1 (Y cab), 5=dice1 (comb 10->9 dice2), 6=handle (safe),
  //        7=key_B (safe, comb 3->12), 8=nipper (keep=1), 9=dice2, 10=sponge2,
  //        11=key_R (vent), 12=key_G
  // =========================================================================
  var S13_P0_LED_POS = [[177, 360], [246, 360], [314, 360], [383, 360]];
  var S13_P0_INIT_ARR = [1, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 0];
  var S13_P0_ANSWERS = [
    [1, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0], // R3
    [0, 0, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0], // L5 (net -2)
    [0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0], // L2 (net -4)
    [1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0, 1]  // R6 (net +2)
  ];
  // CH1S13R1P1_ObjPos follows the four hot zones clockwise from the top.
  var S13_P6_NUM_POS = [[374, 271], [479, 167], [370, 58], [266, 162]];

  function resetDial(ctx) {
    ctx.vars.p0Arr = S13_P0_INIT_ARR.slice();
    ctx.vars.p0TouchCnt = 0;
    ctx.vars.p0Sum = 16;
    ctx.vars.p0Step = 0;
    ctx.vars.p0Clears = [0, 0, 0, 0];
  }

  DR.registerStage('1-13', {
    init: function (ctx) {
      resetDial(ctx);
      // createbg_Rect / vMainProc: opaque black at z=100 in room coordinates.
      // Only the X/Y writing and the switch's red locator sit above it.
      ctx.addSprite('blackout', null, 0, 0, {
        w: ctx.bgW, h: ctx.bgH, color: '#000', z: 100, vis: ctx.isVis(21)
      });
      ctx.objs[18].z = ctx.objs[21].z = 101;
    },
    onTap: function (ctx, rx, ry, mapId) {
      // Ch1Stage13Layer::onTouchBegan (0x2c20dc) accepts only the switch in darkness.
      if (ctx.isVis(21) && mapId !== 7) return true;

      // 1/2. Exit door
      if (mapId === 1 || mapId === 2) {
        if (!ctx.unlocked) {
          // All four dial checks passed. Do not start a fifth during the door delay.
          if (ctx.vars.p0Step === S13_P0_ANSWERS.length) return true;
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        ctx.clearStage();
        return true;
      }

      // 3. Vent -> Popup 1
      if (mapId === 3) {
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }

      // 4/22/23. Yellow cabinet (objs[9] closed -> objs[10] open; items 4=sponge1, 3=key_Y)
      if (mapId === 4 || mapId === 22 || mapId === 23) {
        if (ctx.isVis(9)) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
          return true;
        }
        if (ctx.isVis(10)) {
          if (mapId === 22 && ctx.item(4) && ctx.item(4).state === 0) ctx.pickupItem(4);
          if (mapId === 23 && ctx.item(3) && ctx.item(3).state === 0) ctx.pickupItem(3);
        }
        return true;
      }

      // 5/24. Green cabinet (objs[3] closed -> objs[5] open; item 1=iron plate)
      if (mapId === 5 || mapId === 24) {
        if (ctx.isVis(3)) {
          ctx.play('snd_e12');
          ctx.openPopup(3);
          return true;
        }
        if (ctx.isVis(5) && mapId === 24 && ctx.item(1) && ctx.item(1).state === 0) {
          ctx.pickupItem(1);
        }
        return true;
      }

      // 6/25. Red cabinet (objs[6] closed -> objs[8] open; item 2=screwdriver)
      if (mapId === 6 || mapId === 25) {
        if (ctx.isVis(6)) {
          ctx.play('snd_e12');
          ctx.openPopup(4);
          return true;
        }
        if (ctx.isVis(8) && mapId === 25 && ctx.item(2) && ctx.item(2).state === 0) {
          ctx.pickupItem(2);
        }
        return true;
      }

      // 7. Wall power switch -> Popup 5
      if (mapId === 7) {
        ctx.play('snd_e12');
        ctx.openPopup(5);
        return true;
      }

      // 8. Detergent bottle -> knock over & spill puddle
      if (mapId === 8) {
        if (ctx.isVis(11)) {
          ctx.play('snd_s113_01');
          ctx.setVis(11, false);
          ctx.setVis(12, true);
          ctx.setVis(13, true);
          ctx.setVis(14, true);
        }
        return true;
      }

      // 9. Detergent puddle -> soak dry sponge (item 4) -> wet sponge (item 10)
      if (mapId === 9) {
        if (ctx.isVis(14) && ctx.isEquipped(4)) {
          ctx.useItem(4);
          ctx.giveItem(10);
          ctx.setVis(14, false);
          ctx.setVis(15, true);
        }
        return true;
      }

      // 10/26/27. Safe (objs[16] closed -> objs[17] open; items 6=handle, 7=key_B)
      if (mapId === 10 || mapId === 26 || mapId === 27) {
        if (ctx.isVis(16)) {
          ctx.play('snd_e12');
          ctx.openPopup(6);
          return true;
        }
        if (ctx.isVis(17)) {
          if (mapId === 26 && ctx.item(6) && ctx.item(6).state === 0) ctx.pickupItem(6);
          if (mapId === 27 && ctx.item(7) && ctx.item(7).state === 0) ctx.pickupItem(7);
        }
        return true;
      }

      // 20. Dirty dice (item 5)
      if (mapId === 20 && ctx.item(5) && ctx.item(5).state === 0) {
        ctx.pickupItem(5);
        return true;
      }

      // 21. Nippers (item 8)
      if (mapId === 21 && ctx.item(8) && ctx.item(8).state === 0) {
        ctx.pickupItem(8);
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: Door dial lock (mount plate item 1 -> 16-move dial sequence R3, L5, L2, R6)
      0: {
        bg: 'Game/Chapter1/S13/R1/c1_s13_door2_1.png',
        init: function (ctx, popup) {
          var hasPlate = ctx.isVis(1);
          popup.vars.busy = false;
          popup.add('btn_c', 'Game/Chapter1/S13/R1/c1_s13_door2_2.png', 256, 134, { z: 12, vis: hasPlate });
          popup.add('btn_l', 'Game/Chapter1/S13/R1/c1_s13_door2_3.png',  41, 110, { z: 12, vis: hasPlate });
          popup.add('btn_r', 'Game/Chapter1/S13/R1/c1_s13_door2_4.png', 489, 110, { z: 12, vis: hasPlate });
          for (var i = 0; i < 4; i++) {
            popup.add('led_g_' + i, 'Game/Chapter1/S13/R1/c1_s13_door2_5.png',
              S13_P0_LED_POS[i][0], S13_P0_LED_POS[i][1], { z: 14, vis: !!ctx.vars.p0Clears[i] });
          }
          popup.add('led_r', 'Game/Chapter1/S13/R1/c1_s13_door2_6.png',
            S13_P0_LED_POS[0][0], S13_P0_LED_POS[0][1], { z: 15, vis: false });
          popup.add('plate', 'Game/Chapter1/S13/R1/c1_s13_door2_plate.png', 300, 179, {
            ax: 0.5, ay: 0.5, z: 10, vis: hasPlate, rot: ctx.vars.p0TouchCnt * 30
          });
          // LCD move counter (tens at 497,320, ones at 526,320)
          popup.add('lcd_t', 'Game/Chapter3/S7/R1/c3_s7_lcd_1.png', 497, 320, { z: 14, vis: ctx.vars.p0Sum >= 10 });
          popup.add('lcd_o', 'Game/Chapter3/S7/R1/c3_s7_lcd_' + (Math.max(0, ctx.vars.p0Sum) % 10) + '.png', 526, 320, { z: 14, vis: true });

          popup.vars.updateLcd = function () {
            var s = Math.max(0, ctx.vars.p0Sum);
            popup.get('lcd_t').vis = (s >= 10);
            var spO = popup.get('lcd_o');
            spO.imgPath = 'Game/Chapter3/S7/R1/c3_s7_lcd_' + (s % 10) + '.png';
            spO.img = DR.getImg(spO.imgPath);
          };
          popup.vars.resetPuzzle = function () {
            var rotated = ctx.vars.p0TouchCnt !== 0;
            if (rotated) ctx.play('snd_s44_01');
            resetDial(ctx);
            for (var k = 0; k < 4; k++) popup.get('led_g_' + k).vis = false;
            popup.get('led_r').vis = false;
            popup.vars.updateLcd();
            var pl = popup.get('plate');
            if (rotated) {
              popup.tween(pl, { rot: 0 }, 0.6, function () { popup.vars.busy = false; });
            } else {
              pl.rot = 0;
              popup.vars.busy = false;
            }
          };
        },
        onClose: function (ctx, popup) {
          // A rejected attempt must reset once even when its blink is interrupted.
          if (popup.get('led_r').vis || ctx.vars.p0Sum < 0) resetDial(ctx);
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[0]) return;
          var pm = popup.mapId(px, py);

          // Mount iron plate if not mounted yet (pm===4 or center area)
          if (!ctx.isVis(1)) {
            if ((pm === 4 || popup.hitRect(180, 70, 240, 220, px, py)) && ctx.isEquipped(1)) {
              ctx.play('snd_s43_02');
              ctx.useItem(1);
              ctx.setVis(1, true);
              popup.get('plate').vis = true;
              popup.get('btn_c').vis = true;
              popup.get('btn_l').vis = true;
              popup.get('btn_r').vis = true;
            }
            return;
          }

          // Left rotate button (pm===2 or hit btn_l): ArraySort(2) left-shift, dial -30 deg
          if (pm === 2 || popup.hit('btn_l', px, py, 8)) {
            popup.vars.busy = true;
            var btnL = popup.get('btn_l');
            if (btnL) { btnL.vis = false; ctx.after(0.12, function () { if (btnL) btnL.vis = true; }); }
            ctx.play('snd_s10_01');
            ctx.play('snd_s41_01');
            ctx.vars.p0TouchCnt--;
            ctx.vars.p0Sum--;
            var a = ctx.vars.p0Arr;
            a.push(a.shift());
            popup.vars.updateLcd();
            if (ctx.vars.p0Sum >= 0) ctx.play('snd_s44_01');
            var plL = popup.get('plate');
            popup.tween(plL, { rot: plL.rot - 30 }, 0.28, function () {
              if (ctx.vars.p0Sum < 0) {
                popup.vars.resetPuzzle();
              } else {
                popup.vars.busy = false;
              }
            });
            return;
          }

          // Right rotate button (pm===3 or hit btn_r): ArraySort(3) right-shift, dial +30 deg
          if (pm === 3 || popup.hit('btn_r', px, py, 8)) {
            popup.vars.busy = true;
            var btnR = popup.get('btn_r');
            if (btnR) { btnR.vis = false; ctx.after(0.12, function () { if (btnR) btnR.vis = true; }); }
            ctx.play('snd_s10_01');
            ctx.play('snd_s41_01');
            ctx.vars.p0TouchCnt++;
            ctx.vars.p0Sum--;
            var aR = ctx.vars.p0Arr;
            aR.unshift(aR.pop());
            popup.vars.updateLcd();
            if (ctx.vars.p0Sum >= 0) ctx.play('snd_s44_01');
            var plR = popup.get('plate');
            popup.tween(plR, { rot: plR.rot + 30 }, 0.28, function () {
              if (ctx.vars.p0Sum < 0) {
                popup.vars.resetPuzzle();
              } else {
                popup.vars.busy = false;
              }
            });
            return;
          }

          // Center check button (pm===1 or hit btn_c)
          if (pm === 1 || popup.hit('btn_c', px, py, 8)) {
            var btnC = popup.get('btn_c');
            if (btnC) { btnC.vis = false; ctx.after(0.12, function () { if (btnC) btnC.vis = true; }); }
            ctx.play('snd_s10_01');
            var st = ctx.vars.p0Step;
            var target = S13_P0_ANSWERS[st];
            var ok = true;
            for (var i = 0; i < 12; i++) {
              if (ctx.vars.p0Arr[i] !== target[i]) { ok = false; break; }
            }
            if (ok) {
              ctx.vars.p0Clears[st] = 1;
              popup.get('led_g_' + st).vis = true;
              ctx.vars.p0Step++;
              if (ctx.vars.p0Step === 4) {
                popup.vars.busy = true;
                ctx.after(0.8, function () {
                  ctx.popupClear[0] = 1;
                  ctx.unlocked = true;
                  ctx.play('snd_e01');
                  ctx.setVis(0, false);
                  ctx.setVis(1, false);
                  if (ctx.isPopupOpen()) ctx.closePopup();
                });
              }
            } else {
              // Wrong alignment -> red LED blinks twice at current step & resets puzzle
              popup.vars.busy = true;
              ctx.play('snd_e14');
              var red = popup.get('led_r');
              red.x = S13_P0_LED_POS[st][0];
              red.y = S13_P0_LED_POS[st][1];
              red.vis = true; red.opacity = 1;
              var blinkErr = function (k) {
                if (ctx.getPopup() !== popup) return;
                if (k >= 4) {
                  popup.vars.resetPuzzle();
                  return;
                }
                popup.tween(red, { opacity: (k % 2 === 0) ? 0 : 1 }, 0.18);
                ctx.after(0.2, function () { blinkErr(k + 1); });
              };
              blinkErr(0);
            }
          }
        }
      },
      // Popup 1: Air vent (cut with nippers item 8 -> take red key item 11)
      1: {
        bg: 'Game/Chapter1/S13/R1/c1_s13_bvent1_1.png',
        init: function (ctx, popup) {
          var isCut = ctx.isVis(2);
          var hasKey = isCut && ctx.item(11) && ctx.item(11).state === 0;
          popup.add('cut', 'Game/Chapter1/S13/R1/c1_s13_bvent1_2.png', 135, 35, { z: 10, vis: isCut });
          popup.add('key', 'Game/Chapter1/S13/R1/c1_s13_bvent1_key_R.png', 135, 35, { z: 12, vis: hasKey });
        },
        onTap: function (ctx, popup, px, py) {
          var pm = popup.mapId(px, py);
          if (!ctx.isVis(2)) {
            if ((pm === 1 || pm === 2) && ctx.isEquipped(8)) {
              ctx.play('snd_s46_02');
              ctx.setVis(2, true);
              popup.get('cut').vis = true;
              popup.get('key').vis = true;
            }
          } else if ((pm === 2 || popup.hit('key', px, py)) && ctx.item(11) && ctx.item(11).state === 0) {
            ctx.pickupItem(11);
            popup.get('key').vis = false;
            ctx.popupClear[1] = 1;
          }
        }
      },
      // Popup 2: Yellow cabinet lock (unscrew with screwdriver item 2)
      2: {
        bg: 'Game/Chapter1/S13/R1/c1_s13_cabinet_bg.png',
        init: function (ctx, popup) {
          popup.vars.busy = false;
          popup.add('lock', 'Game/Chapter1/S13/R1/c1_s13_cabinet_lockY_1.png', 233, 232, { z: 10 });
          popup.add('screw', 'Game/Chapter1/S13/R1/c1_s13_cabinet_screw1.png', 49, 25, { z: 12 });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[2]) return;
          var pm = popup.mapId(px, py);
          if ((pm === 1 || popup.hit('screw', px, py, 20)) && ctx.isEquipped(2)) {
            popup.vars.busy = true;
            ctx.play('snd_s43_03');
            popup.get('screw').vis = false;
            ctx.after(0.8, function () {
              ctx.popupClear[2] = 1;
              ctx.play('snd_s31_05');
              ctx.setVis(9, false);
              ctx.setVis(10, true);
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          }
        }
      },
      // Popup 3: Green cabinet lock (unlock with green key item 12)
      3: {
        bg: 'Game/Chapter1/S13/R1/c1_s13_cabinet_bg.png',
        init: function (ctx, popup) {
          popup.vars.busy = false;
          popup.add('lock1', 'Game/Chapter1/S13/R1/c1_s13_cabinet_lockG_1.png', 233, 232, { z: 10, vis: true });
          popup.add('lock2', 'Game/Chapter1/S13/R1/c1_s13_cabinet_lockG_2.png', 233, 232, { z: 10, vis: false });
          popup.add('screw', 'Game/Chapter1/S13/R1/c1_s13_cabinet_screw2.png', 49, 25, { z: 12 });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[3]) return;
          var pm = popup.mapId(px, py);
          if ((pm === 1 || popup.hit('lock1', px, py, 10)) && ctx.isEquipped(12)) {
            popup.vars.busy = true;
            ctx.play('snd_e03');
            ctx.useItem(12);
            popup.get('lock1').vis = false;
            popup.get('lock2').vis = true;
            ctx.after(0.8, function () {
              ctx.popupClear[3] = 1;
              ctx.play('snd_s31_05');
              ctx.setVis(3, false);
              ctx.setVis(4, false);
              ctx.setVis(5, true);
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          }
        }
      },
      // Popup 4: Red cabinet lock (unlock with red key item 11)
      4: {
        bg: 'Game/Chapter1/S13/R1/c1_s13_cabinet_bg.png',
        init: function (ctx, popup) {
          popup.vars.busy = false;
          popup.add('lock1', 'Game/Chapter1/S13/R1/c1_s13_cabinet_lockR_1.png', 233, 232, { z: 10, vis: true });
          popup.add('lock2', 'Game/Chapter1/S13/R1/c1_s13_cabinet_lockR_2.png', 233, 232, { z: 10, vis: false });
          popup.add('screw', 'Game/Chapter1/S13/R1/c1_s13_cabinet_screw2.png', 49, 25, { z: 12 });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[4]) return;
          var pm = popup.mapId(px, py);
          if ((pm === 1 || popup.hit('lock1', px, py, 10)) && ctx.isEquipped(11)) {
            popup.vars.busy = true;
            ctx.play('snd_e03');
            ctx.useItem(11);
            popup.get('lock1').vis = false;
            popup.get('lock2').vis = true;
            ctx.after(0.8, function () {
              ctx.popupClear[4] = 1;
              ctx.play('snd_s31_05');
              ctx.setVis(6, false);
              ctx.setVis(7, false);
              ctx.setVis(8, true);
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          }
        }
      },
      // Popup 5: Wall power switch (unscrew cover -> open cover -> attach handle item 6 -> toggle lights)
      5: {
        bg: 'Game/Chapter1/S13/R1/c1_s13_switch2_1.png',
        init: function (ctx, popup) {
          popup.add('cover',  'Game/Chapter1/S13/R1/c1_s13_switch2_2.png', 160, 0, { z: 10, vis: ctx.isVis(19) });
          popup.add('screw',  'Game/Chapter1/S13/R1/c1_s13_switch2_3.png', 160, 0, { z: 12, vis: ctx.isVis(20) });
          popup.add('dark',   'Game/Chapter1/S13/R1/c1_s13_switch2_4.png',   0, 0, { z: 14, vis: ctx.isVis(21) });
          popup.add('handle', 'Game/Chapter1/S13/R1/c1_s13_switch2_handle.png', 202, 200, {
            z: 11, vis: ctx.isVis(22) && !ctx.isVis(21)
          });
        },
        onTap: function (ctx, popup, px, py) {
          var pm = popup.mapId(px, py);
          // 1. Cover closed & screw intact -> remove screw with screwdriver (item 2)
          if (ctx.isVis(19) && ctx.isVis(20)) {
            if (pm === 1 && ctx.isEquipped(2)) {
              ctx.play('snd_s43_03');
              ctx.setVis(20, false);
              popup.get('screw').vis = false;
            }
            return;
          }
          // 2. Cover closed & screw removed -> open cover
          if (ctx.isVis(19) && !ctx.isVis(20)) {
            ctx.play('snd_s7_02');
            ctx.setVis(19, false);
            popup.get('cover').vis = false;
            return;
          }
          // 3. Cover open & handle not yet attached -> attach handle (item 6)
          if (!ctx.isVis(19) && !ctx.isVis(22)) {
            if (ctx.isEquipped(6)) {
              ctx.play('snd_s43_02');
              ctx.useItem(6);
              ctx.setVis(22, true);
              popup.get('handle').vis = true;
            }
            return;
          }
          // 4. Cover open & handle attached -> toggle power switch (lights off reveals wall hint objs[18])
          if (pm === 2) {
            ctx.play('snd_e08');
            var turnOff = !ctx.isVis(21);
            ctx.setVis(21, turnOff);
            ctx.setVis(18, turnOff);
            ctx.getSprite('blackout').vis = turnOff;
            popup.get('dark').vis = turnOff;
            popup.get('handle').vis = !turnOff;
          }
        }
      },
      // Popup 6: 4-digit dice safe (answer = 4, 2, 3, 5)
      6: {
        bg: 'Game/Chapter1/S13/R1/c1_s13_safe2_1.png',
        init: function (ctx, popup) {
          popup.vars.digits = [0, 0, 0, 0];
          popup.vars.busy = false;
          for (var i = 0; i < 4; i++) {
            popup.add('dig_' + i, 'Game/Chapter1/S10/R1/popup_number_0.png',
              S13_P6_NUM_POS[i][0], S13_P6_NUM_POS[i][1], { z: 10 });
          }
          popup.add('latch1', 'Game/Chapter1/S13/R1/c1_s13_safe2_2.png', 20, 64, { z: 10, vis: true });
          popup.add('latch2', 'Game/Chapter1/S13/R1/c1_s13_safe2_3.png', 20, 64, { z: 10, vis: false });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[6]) return;
          var pm = popup.mapId(px, py);
          var slot = -1;
          if (pm >= 1 && pm <= 4) {
            slot = pm - 1;
          } else {
            for (var i = 0; i < 4; i++) {
              if (popup.hit('dig_' + i, px, py, 6)) { slot = i; break; }
            }
          }
          if (slot < 0) return;

          ctx.play('snd_s210_01');
          popup.vars.digits[slot] = (popup.vars.digits[slot] + 1) % 10;
          var sp = popup.get('dig_' + slot);
          sp.imgPath = 'Game/Chapter1/S10/R1/popup_number_' + popup.vars.digits[slot] + '.png';
          sp.img = DR.getImg(sp.imgPath);

          var d = popup.vars.digits;
          if (d[0] === 4 && d[1] === 2 && d[2] === 3 && d[3] === 5) {
            popup.vars.busy = true;
            ctx.play('snd_s31_01');
            popup.get('latch1').vis = false;
            popup.get('latch2').vis = true;
            ctx.after(0.8, function () {
              ctx.popupClear[6] = 1;
              ctx.play('snd_s31_05');
              ctx.setVis(16, false);
              ctx.setVis(17, true);
              if (ctx.isPopupOpen()) ctx.closePopup();
            });
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 1-14 (Ch1Stage14Layer + Ch1Stage14PopupLayer) — Bonus 4: Dark Mine
  // Objs: [0] door1_1, [1] door1_2, [2] helmet_1, [3] helmet_2, [4] hint2_1,
  //       [5] lamp_2 (unlit), [6] lamp_3 (lit), [7] safe1_1, [8] safe1_2,
  //       [9..13] switch1_1..5, [14] bg_2 (darkness overlay)
  // Items: 1=knife1 (div->7 knife2 keep=1), 2=lamp1 (comb 10->8 lamp2), 3=lighter,
  //        4=pipe (comb 6->9 pickax2 keep=1), 5=rope1 (oil->10 rope2), 6=pickax (safe),
  //        7=knife2, 8=lamp2, 9=pickax2, 10=rope2
  // =========================================================================
  var S14_P1_POS = [
    null,
    [140, 299], [205, 299], [270, 299], [335, 299], [400, 299],
    [140, 234], [205, 234], [270, 234], [335, 234], [400, 234],
    [140, 170], [205, 170], [270, 170], [335, 170], [400, 170],
    [140, 104], [205, 104], [270, 104], [335, 104], [400, 104],
    [140,  39], [205,  39], [270,  39], [335,  39], [400,  39]
  ];
  var S14_P1_ANSWER = [22, 23, 18, 17, 16, 11, 6, 1, 2, 3, 8, 7, 12, 13, 14, 19, 24, 25, 20, 15, 10, 5, 4, 9];
  var S14_P2_WIRE_POS = [
    [170, 291], [170, 245], [170, 201], [170, 156], [170, 111], [170, 66], [170, 21]
  ];
  var S14_P3_NUM_POS = [
    [321, 251], [417, 251], [512, 251],
    [321, 160], [417, 160], [512, 160],
    [321,  68], [417,  68], [512,  68]
  ];
  var S14_P3_LCD_POS = [
    [336, 327], [370, 327], [406, 327], [439, 327], [473, 327]
  ];

  DR.registerStage('1-14', {
    init: function (ctx) {
      ctx.vars.p2Cut = {};
      ctx.vars.p2Order = [];
      // Native Ch1Stage14Layer::createObjEv (0x2c8ae2): dark mine overlay (objs[14]) at z=2 above world items (z=1)
      if (ctx.objs[14]) ctx.objs[14].z = 40;
    },
    onTap: function (ctx, rx, ry, mapId) {
      // 1/2. Exit door
      if (mapId === 1 || mapId === 2) {
        if (!ctx.unlocked) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        if (ctx.isVis(0)) {
          ctx.play('snd_e01');
          ctx.setVis(0, false);
          return true;
        }
        ctx.clearStage();
        return true;
      }

      // 3. Electrical wall box (break wall with pickax2 item 9 -> Popup 1 circuit -> Popup 2 wires)
      if (mapId === 3) {
        if (!ctx.isVis(9)) {
          if (ctx.isEquipped(9)) {
            ctx.play('snd_s114_02');
            ctx.setVis(9, true);
            ctx.setVis(10, true);
          }
          return true;
        }
        if (ctx.isVis(10)) {
          ctx.play('snd_e12');
          ctx.openPopup(1);
          return true;
        }
        if (ctx.isVis(12)) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
          return true;
        }
        return true;
      }

      // 4/21. Safe (Popup 3 LCD -> open safe -> pickup pickax head item 6)
      if (mapId === 4 || mapId === 21) {
        if (ctx.isVis(7)) {
          ctx.play('snd_e12');
          ctx.openPopup(3);
          return true;
        }
        if (mapId === 21 && ctx.item(6) && ctx.item(6).state === 0) {
          ctx.pickupItem(6);
        }
        return true;
      }

      // 5. Helmet / lantern hook -> knock helmet down -> hang lamp2 (item 8) -> light with lighter (item 3)
      if (mapId === 5) {
        if (ctx.isVis(2)) {
          ctx.play('snd_s114_01');
          ctx.setVis(2, false);
          ctx.setVis(3, true);
          return true;
        }
        if (!ctx.isVis(5) && !ctx.isVis(6)) {
          if (ctx.isEquipped(8)) {
            ctx.play('snd_s47_05');
            ctx.useItem(8);
            ctx.setVis(5, true);
          }
          return true;
        }
        if (ctx.isVis(5) && ctx.isEquipped(3)) {
          ctx.play('snd_s45_01');
          ctx.play('snd_s46_04');
          ctx.useItem(3);
          ctx.setVis(5, false);
          ctx.setVis(6, true);
          // Fade out darkness overlay objs[14]
          if (ctx.objs[14]) {
            ctx.tween(ctx.objs[14], { opacity: 0 }, 0.5, function () {
              ctx.setVis(14, false);
              if (ctx.objs[14]) ctx.objs[14].opacity = 1;
            });
          }
          return true;
        }
        return true;
      }

      // 6. Wall poster / hint2 (only when lit, !objs[14].vis)
      if (mapId === 6) {
        if (ctx.isVis(14)) return false;
        if (!ctx.isVis(4)) {
          ctx.play('snd_s114_02');
          ctx.setVis(4, true);
        } else {
          ctx.play('snd_e12');
          ctx.openPopup(4);
        }
        return true;
      }

      // 7. Oil barrel -> soak dry rope (item 5) -> oiled rope (item 10)
      if (mapId === 7) {
        if (ctx.isEquipped(5)) {
          ctx.play('snd_s114_03');
          ctx.useItem(5);
          ctx.giveItem(10);
          return true;
        }
        return false;
      }

      // 8. Hint 1 on lit wall -> Popup 5
      if (mapId === 8) {
        if (ctx.isVis(14)) return false;
        ctx.play('snd_e12');
        ctx.openPopup(5);
        return true;
      }

      // World item pickups
      if (mapId === 20 && ctx.item(1) && ctx.item(1).state === 0) { ctx.pickupItem(1); return true; }
      if (mapId === 22 && ctx.item(3) && ctx.item(3).state === 0) { ctx.pickupItem(3); return true; }
      if (mapId === 23 && ctx.item(5) && ctx.item(5).state === 0) { ctx.pickupItem(5); return true; }
      if (mapId === 24 && !ctx.isVis(14) && ctx.item(4) && ctx.item(4).state === 0) { ctx.pickupItem(4); return true; }
      if (mapId === 25 && ctx.item(2) && ctx.item(2).state === 0) { ctx.pickupItem(2); return true; }
      return false;
    },
    popups: {
      // Popup 0: Locked door close-up
      0: {
        bg: 'Game/Chapter1/S14/R1/c1_s14_door2.png'
      },
      // Popup 1: 5x5 one-stroke path puzzle (24 cells in exact S14_P1_ANSWER order, cell 21 pre-lit)
      1: {
        bg: 'Game/Chapter1/S14/R1/c1_s14_switch2_1.png',
        init: function (ctx, popup) {
          popup.vars.seq = [];
          popup.vars.lit = { 21: true };
          popup.vars.busy = false;
          popup.add('board', 'Game/Chapter1/S14/R1/c1_s14_switch2_7.png', 116, 2, { z: 8 });
          popup.add('led_r', 'Game/Chapter1/S14/R1/c1_s14_switch2_9.png', 151, 50, { z: 12, vis: true });
          popup.add('led_g', 'Game/Chapter1/S14/R1/c1_s14_switch2_10.png', 151, 50, { z: 12, vis: false });
          for (var i = 1; i <= 25; i++) {
            popup.add('cell_' + i, 'Game/Chapter1/S14/R1/c1_s14_switch2_8.png',
              S14_P1_POS[i][0], S14_P1_POS[i][1], { z: 10, vis: (i === 21) });
          }
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[1]) return;
          var pm = popup.mapId(px, py);
          var cell = (pm >= 1 && pm <= 25) ? pm : -1;
          if (cell < 0) {
            for (var i = 1; i <= 25; i++) {
              if (popup.hitRect(S14_P1_POS[i][0], S14_P1_POS[i][1], 60, 60, px, py)) {
                cell = i; break;
              }
            }
          }
          if (cell < 1 || cell > 25 || popup.vars.lit[cell]) return;

          ctx.play('snd_s10_01');
          popup.vars.lit[cell] = true;
          popup.get('cell_' + cell).vis = true;
          popup.vars.seq.push(cell);

          if (popup.vars.seq.length === 24) {
            popup.vars.busy = true;
            var ok = true;
            for (var k = 0; k < 24; k++) {
              if (popup.vars.seq[k] !== S14_P1_ANSWER[k]) { ok = false; break; }
            }
            if (ok) {
              ctx.play('snd_e13');
              popup.get('led_r').vis = false;
              popup.get('led_g').vis = true;
              ctx.setVis(10, false);
              ctx.setVis(11, true);
              ctx.setVis(12, true);
              ctx.after(0.9, function () {
                ctx.popupClear[1] = 1;
                ctx.play('snd_e08');
                if (ctx.isPopupOpen()) ctx.closePopup();
              });
            } else {
              ctx.play('snd_e14');
              var red = popup.get('led_r');
              var blinkErr = function (step) {
                if (!ctx.isPopupOpen()) return;
                if (step >= 4) {
                  red.opacity = 1;
                  popup.vars.seq = [];
                  popup.vars.lit = { 21: true };
                  for (var j = 1; j <= 25; j++) {
                    popup.get('cell_' + j).vis = (j === 21);
                  }
                  popup.vars.busy = false;
                  return;
                }
                popup.tween(red, { opacity: (step % 2 === 0) ? 0 : 1 }, 0.25);
                ctx.after(0.28, function () { blinkErr(step + 1); });
              };
              blinkErr(0);
            }
          }
        }
      },
      // Popup 2: 7 wires -> cut 3 wires with open knife (item 7); answer {2, 4, 7}, wrong -> Bad Ending!
      2: {
        bg: 'Game/Chapter1/S14/R1/c1_s14_switch2_1.png',
        init: function (ctx, popup) {
          popup.vars.busy = false;
          for (var w = 1; w <= 7; w++) {
            var pos = S14_P2_WIRE_POS[w - 1];
            var isCut = !!ctx.vars.p2Cut[w];
            popup.add('w_on_' + w,  'Game/Chapter1/S14/R1/c1_s14_switch2_2.png', pos[0], pos[1], { z: 10, vis: !isCut });
            popup.add('w_cut_' + w, 'Game/Chapter1/S14/R1/c1_s14_switch2_3.png', pos[0], pos[1], { z: 10, vis: isCut });
          }
          popup.add('cover', 'Game/Chapter1/S14/R1/c1_s14_switch2_6.png', 472, 0, { z: 12 });
          popup.add('led_r', 'Game/Chapter1/S14/R1/c1_s14_switch2_4.png', 322, 336, { z: 14, vis: true });
          popup.add('led_g', 'Game/Chapter1/S14/R1/c1_s14_switch2_5.png', 213, 336, { z: 14, vis: false });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[2]) return;
          if (!ctx.isEquipped(7)) return; // must equip open knife (knife2, id=7)

          var pm = popup.mapId(px, py);
          var w = (pm >= 1 && pm <= 7) ? pm : -1;
          if (w < 0) {
            for (var i = 1; i <= 7; i++) {
              if (popup.hit('w_on_' + i, px, py, 2)) { w = i; break; }
            }
          }
          if (w < 1 || w > 7 || ctx.vars.p2Cut[w]) return;

          ctx.play('snd_s46_02');
          ctx.vars.p2Cut[w] = true;
          ctx.vars.p2Order.push(w);
          popup.get('w_on_' + w).vis = false;
          popup.get('w_cut_' + w).vis = true;

          if (ctx.vars.p2Order.length === 3) {
            popup.vars.busy = true;
            var ok = !!(ctx.vars.p2Cut[2] && ctx.vars.p2Cut[4] && ctx.vars.p2Cut[7]);
            if (ok) {
              ctx.play('snd_e13');
              popup.get('led_r').vis = false;
              popup.get('led_g').vis = true;
              ctx.after(0.9, function () {
                ctx.popupClear[2] = 1;
                ctx.unlocked = true;
                ctx.play('snd_e03');
                ctx.setVis(12, false);
                ctx.setVis(1, false);
                ctx.setVis(13, true);
                if (ctx.isPopupOpen()) ctx.closePopup();
              });
            } else {
              // Wrong 3 wires -> blink red LED then Bad Ending!
              ctx.play('snd_e14');
              var red = popup.get('led_r');
              var blinkBad = function (step) {
                if (step >= 4) {
                  ctx.gameOver();
                  return;
                }
                popup.tween(red, { opacity: (step % 2 === 0) ? 0 : 1 }, 0.25);
                ctx.after(0.28, function () { blinkBad(step + 1); });
              };
              blinkBad(0);
            }
          }
        }
      },
      // Popup 3: Safe LCD keypad (answer = 1, 7, 2, 4)
      3: {
        bg: 'Game/Chapter1/S14/R1/c1_s14_safe2.png',
        init: function (ctx, popup) {
          popup.vars.input = [];
          popup.vars.busy = false;
          for (var i = 0; i < 9; i++) {
            popup.add('num_' + i, 'Game/Chapter1/S10/R1/popup_number_' + (i + 1) + '.png',
              S14_P3_NUM_POS[i][0], S14_P3_NUM_POS[i][1], { ax: 0.5, ay: 0.5, z: 10 });
          }
          popup.add('hl', 'Game/Chapter1/S12/R1/c1_s12_password_button.png', 0, 0, { ax: 0.5, ay: 0.5, z: 8, vis: false });
        },
        onTap: function (ctx, popup, px, py) {
          if (popup.vars.busy || ctx.popupClear[3]) return;
          var pm = popup.mapId(px, py);
          var digit = (pm >= 1 && pm <= 9) ? pm : -1;
          if (digit < 0) {
            for (var i = 0; i < 9; i++) {
              if (popup.hit('num_' + i, px, py, 10)) { digit = i + 1; break; }
            }
          }
          if (digit < 1 || digit > 9) return;

          ctx.play('snd_s210_01');
          var slot = popup.vars.input.length;
          if (slot < 4) {
            popup.vars.input.push(digit);
            popup.add('lcd_' + slot, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + digit + '.png',
              S14_P3_LCD_POS[slot][0], S14_P3_LCD_POS[slot][1], { z: 12 });
          }
          if (popup.vars.input.length === 4) {
            popup.vars.busy = true;
            var inp = popup.vars.input;
            var ok = (inp[0] === 1 && inp[1] === 7 && inp[2] === 2 && inp[3] === 4);
            // Ch1Stage14PopupLayer does the same for the safe (0x2cb4c2).
            if (ok) popup.canDismiss = false;
            ctx.after(0.4, function () {
              if (ctx.getPopup() !== popup) return;
              for (var k = 0; k < 5; k++) popup.remove('lcd_' + k);
              var chars = ok ? ['O', 'P', 'E', 'N'] : ['E', 'R', 'R', 'O', 'R'];
              ctx.play(ok ? 'snd_e13' : 'snd_e14');
              var sps = [];
              for (var c = 0; c < chars.length; c++) {
                sps.push(popup.add('lcd_' + c, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + chars[c] + '.png',
                  S14_P3_LCD_POS[c][0], S14_P3_LCD_POS[c][1], { z: 12 }));
              }
              var blink = function (step) {
                if (ctx.getPopup() !== popup) return;
                if (step >= 4) {
                  if (ok) {
                    ctx.popupClear[3] = 1;
                    ctx.play('snd_s31_05');
                    ctx.setVis(7, false);
                    ctx.setVis(8, true);
                    ctx.closePopup();
                  } else {
                    for (var m = 0; m < 5; m++) popup.remove('lcd_' + m);
                    popup.vars.input = [];
                    popup.vars.busy = false;
                  }
                  return;
                }
                var targetOp = (step % 2 === 0) ? 0 : 1;
                for (var s = 0; s < sps.length; s++) popup.tween(sps[s], { opacity: targetOp }, 0.28);
                ctx.after(0.3, function () { blink(step + 1); });
              };
              blink(0);
            });
          }
        }
      },
      // Popup 4: Wall poster hint 2
      4: {
        bg: 'Game/Chapter1/S14/R1/c1_s14_hint2_2.png'
      },
      // Popup 5: Wall note hint 1
      5: {
        bg: 'Game/Chapter1/S14/R1/c1_s14_hint1.png'
      }
    }
  });
})();

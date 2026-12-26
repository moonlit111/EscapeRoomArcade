// Chapter 2 Stages (Doors & Rooms v1.9.4 — Stages 2-1 through 2-14)
// Faithfully ported from libMyGame.so disassembly & game_data.js
(function () {
  var DR = window.DR;

  // =========================================================================
  // Shared Chapter 2 Helpers
  // Every Chapter 2 room bg (800x600 RGBA) has an alpha=0 doorway cutout.
  // Rendering order:
  //   z = 0      : Open exit doorway backdrop (door_2 / door2 / door_3)
  //   z = 1..3.9 : Sliding door + door-mounted buttons/numbers/reels/lights
  //   z = 4      : Room wall mask (c2_s*_bg.png) — clips sliding doors & reels
  //   z = 5..    : Wall-mounted foreground objects (stones, torches, levers, vials, popups)
  // =========================================================================
  function setupCh2Layers(ctx, opts) {
    opts = opts || {};
    var stageData = window.DR_DATA && window.DR_DATA.stages && window.DR_DATA.stages[ctx.key];
    var wallBg = opts.wallBg || (stageData ? stageData.bg : null);
    var frontSet = {};
    var frontList = opts.frontObjs || [];
    for (var i = 0; i < frontList.length; i++) frontSet[frontList[i]] = true;

    ctx.bgImg = null;

    if (opts.exitImg && ctx.objs[0]) {
      var ex = opts.exitX !== undefined ? opts.exitX : ctx.objs[0].x;
      var ey = opts.exitY !== undefined ? opts.exitY : ctx.objs[0].y;
      ctx.addSprite('_exit', opts.exitImg, ex, ey, { z: 0 });
    }

    for (var i = 0; i < ctx.objs.length; i++) {
      if (frontSet[i]) {
        ctx.objs[i].z = 5 + i * 0.01;
      } else {
        ctx.objs[i].z = 1 + i * 0.01;
      }
    }
    for (var i = 0; i < ctx.itemList.length; i++) {
      if (ctx.itemList[i].sprite) {
        ctx.itemList[i].sprite.z = 5.6 + i * 0.01;
      }
    }

    if (wallBg) {
      ctx.addSprite('_wallMask', wallBg, 0, 0, { z: 4, w: 800, h: 600 });
    }
  }

  function slideDoorUp(ctx, doorObjIndices, extraKeys, onDone) {
    ctx.vars.animating = true;
    var dy = 480;
    for (var i = 0; i < doorObjIndices.length; i++) {
      var sp = ctx.obj(doorObjIndices[i]);
      if (sp) ctx.moveObj(doorObjIndices[i], sp.x, sp.y + dy, 1.0, null, DR.EASE.linear);
    }
    if (extraKeys) {
      for (var k = 0; k < extraKeys.length; k++) {
        var esp = ctx.getSprite(extraKeys[k]);
        if (esp) ctx.tween(esp, { x: esp.x, y: esp.y + dy }, 1.0, null, DR.EASE.linear);
      }
    }
    ctx.after(1.0, function () {
      ctx.unlocked = true;
      ctx.vars.animating = false;
      if (onDone) onDone();
    });
  }

  // Authentic Cocos2d ParticleFire emitter (orange/red additive flames using Particle_fire.png mask)
  var _fireSprites = null;
  function getFireSprites() {
    if (_fireSprites) return _fireSprites;
    var base = DR.getImg('Game/Chapter2/Particle_fire.png');
    if (!base || !base.complete || base.naturalWidth <= 0) return null;
    var cols = ['#ff3b08', '#ff8814', '#ffdd55'];
    var out = [];
    try {
      for (var i = 0; i < cols.length; i++) {
        var off = document.createElement('canvas');
        off.width = base.naturalWidth;
        off.height = base.naturalHeight;
        var oc = off.getContext('2d');
        oc.drawImage(base, 0, 0);
        oc.globalCompositeOperation = 'source-in';
        oc.fillStyle = cols[i];
        oc.fillRect(0, 0, off.width, off.height);
        out.push(off);
      }
      _fireSprites = out;
      return out;
    } catch (e) {
      return null;
    }
  }

  function addTorches(ctx, positions) {
    ctx.vars._torches = [];
    for (var i = 0; i < positions.length; i++) {
      var p = positions[i];
      var parts = [];
      for (var k = 0; k < 22; k++) {
        var life = 0.55 + Math.random() * 0.45;
        parts.push({
          age: Math.random() * life,
          life: life,
          ox: (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 14,
          vy: 42 + Math.random() * 34,
          size: 28 + Math.random() * 22,
          colIdx: k % 3
        });
      }
      ctx.vars._torches.push({ x: p[0], y: p[1], parts: parts });
    }
  }

  function updateTorches(ctx, dt) {
    var list = ctx.vars._torches;
    if (!list) return;
    var step = typeof dt === 'number' ? dt : 0.016;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      for (var k = 0; k < t.parts.length; k++) {
        var p = t.parts[k];
        p.age += step;
        if (p.age >= p.life) {
          p.age = 0;
          p.life = 0.55 + Math.random() * 0.45;
          p.ox = (Math.random() - 0.5) * 18;
          p.vx = (Math.random() - 0.5) * 14;
          p.vy = 42 + Math.random() * 34;
          p.size = 28 + Math.random() * 22;
        }
      }
    }
  }

  function renderTorches(ctx, c) {
    var list = ctx.vars._torches;
    if (!list) return;
    var sprites = getFireSprites();
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      // Warm ambient torch glow on wall
      var gx = t.x;
      var gy = ctx.bgH - (t.y + 12);
      var grad = c.createRadialGradient(gx, gy, 4, gx, gy, 62);
      grad.addColorStop(0, 'rgba(255, 160, 45, 0.34)');
      grad.addColorStop(0.55, 'rgba(230, 70, 10, 0.14)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(gx, gy, 62, 0, Math.PI * 2);
      c.fill();

      for (var k = 0; k < t.parts.length; k++) {
        var p = t.parts[k];
        var u = Math.min(1, p.age / p.life);
        var px = t.x + p.ox + p.vx * p.age;
        var py = t.y + p.vy * p.age;
        var sz = p.size * (1 - u * 0.62);
        var alpha = u < 0.18 ? (u / 0.18) * 0.85 : (1 - (u - 0.18) / 0.82) * 0.85;
        if (alpha <= 0.01 || sz <= 1) continue;
        c.globalAlpha = alpha;
        if (sprites) {
          var ci = u < 0.28 ? 2 : (u < 0.65 ? 1 : 0);
          c.drawImage(sprites[ci], px - sz / 2, (ctx.bgH - py) - sz / 2, sz, sz);
        } else {
          c.fillStyle = u < 0.4 ? '#ffbb33' : '#ff4400';
          c.beginPath();
          c.arc(px, ctx.bgH - py, sz * 0.4, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    c.restore();
  }

  // =========================================================================
  // Stage 2-1 (Ch2Stage1Layer): 4-Column "O P E N" Sliding Shutter Puzzle
  // CH2S1R1_Puzzle:
  //   btn 0 (mapId 1) -> toggles cols 1,2,3 (P,E,N)
  //   btn 1 (mapId 2) -> toggles cols 0,3   (O,N)
  //   btn 2 (mapId 3) -> toggles cols 2,3   (E,N)
  //   btn 3 (mapId 4) -> toggles cols 0,2,3 (O,E,N)
  // Solution: press buttons 0, 2, 3 (mapId 1, 3, 4) -> all 4 open!
  // =========================================================================
  DR.registerStage('2-1', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S1/R1/c2_s1_door_2.png'
      });
      ctx.vars.open = [0, 0, 0, 0];
      ctx.vars.animating = false;
      ctx.vars.downBtn = -1;
      ctx.vars.table = [
        [0, 1, 1, 1],
        [1, 0, 0, 1],
        [0, 0, 1, 1],
        [1, 0, 1, 1]
      ];
      ctx.vars.colX = [260, 330, 400, 470];
      ctx.vars.topIdx = [3, 7, 11, 15];
      ctx.vars.botIdx = [4, 8, 12, 16];
    },
    onDown: function (ctx, rx, ry, mapId) {
      if (ctx.unlocked || ctx.vars.animating) return;
      if (mapId >= 1 && mapId <= 4) {
        var b = mapId - 1;
        ctx.vars.downBtn = b;
        ctx.setVis(17 + b, false);
        ctx.setVis(21 + b, true);
      }
    },
    onUp: function (ctx) {
      var b = ctx.vars.downBtn;
      if (b >= 0) {
        ctx.setVis(17 + b, true);
        ctx.setVis(21 + b, false);
        ctx.vars.downBtn = -1;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId >= 1 && mapId <= 5) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 1 && mapId <= 4) {
          var b = mapId - 1;
          ctx.play('snd_s21_02');
          var row = ctx.vars.table[b];
          for (var c = 0; c < 4; c++) {
            if (!row[c]) continue;
            ctx.vars.open[c] = ctx.vars.open[c] ? 0 : 1;
            var x = ctx.vars.colX[c];
            if (ctx.vars.open[c]) {
              ctx.moveObj(ctx.vars.topIdx[c], x, 340, 0.3);
              ctx.moveObj(ctx.vars.botIdx[c], x, 286, 0.3);
            } else {
              ctx.moveObj(ctx.vars.topIdx[c], x, 312, 0.3);
              ctx.moveObj(ctx.vars.botIdx[c], x, 312, 0.3);
            }
          }
          if (ctx.vars.open[0] && ctx.vars.open[1] && ctx.vars.open[2] && ctx.vars.open[3]) {
            ctx.vars.animating = true;
            ctx.play('snd_s21_01');
            ctx.after(0.5, function () {
              var all = [];
              for (var i = 0; i < ctx.objs.length; i++) all.push(i);
              slideDoorUp(ctx, all);
            });
          }
          return true;
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-2 (Ch2Stage7Layer): Move Stones to Find Hidden Key + Unlock Door
  // Objs: [0] door_1, [1] stone_1, [2] stone_2, [3] stone_3, [4] stone_5, [5] stone_4
  // Item 1: Key at (150, 88) hidden behind left stones (mapId 10)
  // =========================================================================
  DR.registerStage('2-2', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S7/R1/c2_s7_door_2.png',
        frontObjs: [1, 2, 3, 4, 5]
      });
      // Key sprite sits behind stones 1,2,3 (at z = 5.005 so stones at 5.01..5.03 cover it)
      if (ctx.items[1] && ctx.items[1].sprite) {
        ctx.items[1].sprite.z = 5.005;
      }
      addTorches(ctx, [[74, 395], [730, 395]]);
      ctx.vars.leftStep = 0;
      ctx.vars.rightStep = 0;
      ctx.vars.animating = false;
    },
    onUpdate: function (ctx, dt) {
      updateTorches(ctx, dt);
    },
    onRender: function (ctx, c) {
      renderTorches(ctx, c);
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 1 || mapId === 2) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId === 2 && ctx.isEquipped(1)) {
          ctx.vars.animating = true;
          ctx.play('snd_e03');
          ctx.useItem(1);
          ctx.play('snd_s21_01');
          ctx.after(0.5, function () {
            slideDoorUp(ctx, [0]);
          });
          return true;
        }
        return true;
      }
      if (mapId === 3 || mapId === 10) {
        if (ctx.vars.leftStep === 0) {
          ctx.vars.leftStep = 1;
          ctx.vars.animating = true;
          ctx.play('snd_s21_02');
          ctx.moveObj(3, 241, 14, 0.5, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.vars.leftStep === 1) {
          ctx.vars.leftStep = 2;
          ctx.vars.animating = true;
          ctx.play('snd_s21_02');
          ctx.moveObj(2, 82, 17, 0.5, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.vars.leftStep === 2) {
          ctx.vars.leftStep = 3;
          ctx.vars.animating = true;
          ctx.play('snd_s21_02');
          ctx.moveObj(1, 44, 57, 0.5, function () { ctx.vars.animating = false; });
          return true;
        }
        if (mapId === 10 && ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 4) {
        if (ctx.vars.rightStep === 0) {
          ctx.vars.rightStep = 1;
          ctx.vars.animating = true;
          ctx.play('snd_s21_02');
          ctx.moveObj(5, 460, 5, 0.5, function () { ctx.vars.animating = false; });
          return true;
        }
        if (ctx.vars.rightStep === 1) {
          ctx.vars.rightStep = 2;
          ctx.vars.animating = true;
          ctx.play('snd_s21_02');
          ctx.moveObj(4, 650, 67, 0.5, function () { ctx.vars.animating = false; });
          return true;
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-3 (Ch2Stage2Layer + Ch2Stage2PopupLayer): Calendar Date Button
  // Press button 2 (top-right, mapId=2) 19 times without pressing 1, 3, or 4!
  // mapId 6: Calendar clue popup (c2_s2_popup_calender.png)
  // =========================================================================
  DR.registerStage('2-3', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S2/R1/c2_s2_door2.png',
        frontObjs: [5, 6]
      });
      ctx.vars.count = 0;
      ctx.vars.downId = 0;
      ctx.vars.animating = false;
    },
    onDown: function (ctx, rx, ry, mapId) {
      if (ctx.unlocked || ctx.vars.animating) return;
      if (mapId >= 1 && mapId <= 4) {
        ctx.vars.downId = mapId;
        ctx.setVis(mapId, true);
      }
    },
    onUp: function (ctx) {
      if (ctx.vars.downId >= 1 && ctx.vars.downId <= 4) {
        ctx.setVis(ctx.vars.downId, false);
        ctx.vars.downId = 0;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 6) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId >= 1 && mapId <= 5) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId === 2) {
          ctx.play('snd_s22_02');
          ctx.vars.count++;
        } else if (mapId !== 5) {
          ctx.play('snd_s22_02');
          ctx.vars.count = 0;
        }
        if (ctx.vars.count === 19) {
          ctx.vars.count = 0;
          ctx.vars.animating = true;
          ctx.play('snd_s22_01');
          ctx.setVis(5, false);
          ctx.setVis(6, true);
          ctx.play('snd_s21_01');
          ctx.after(0.5, function () {
            slideDoorUp(ctx, [0, 1, 2, 3, 4]);
          });
        }
        return true;
      }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter2/S2/R1/c2_s2_popup_calender.png',
        onTap: function (ctx) {
          ctx.closePopup();
        }
      }
    }
  });

  // =========================================================================
  // Stage 2-4 (Ch2Stage3Layer): 3-Reel Slot Machine Door
  // Objs: [0] door_1, [1] lever_1, [2] lever_2, [3] door_2,
  //       [4..18] 15 reel icons (3 reels x 5), [19] dummy owner for coin item 1,
  //       [20..23] door lights 1..3
  // Map: 1 = door, 2 = lever, 20 = coin pickup
  // =========================================================================
  DR.registerStage('2-4', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S3/R1/c2_s3_door_3.png',
        frontObjs: [1, 2]
      });
      // Exact internal door z-stacking (matches Ch2Stage3Layer::createObjEv):
      // door_2 grey reel backplate (1.0) < 15 reel icons (2.0) < door_1 "Your luck?" mask frame (3.0) < lights (3.5) < wallMask (4.0) < lever/coin (5.0+)
      ctx.objs[3].z = 1.0;
      for (var i = 4; i <= 18; i++) ctx.objs[i].z = 2.0 + i * 0.01;
      ctx.objs[0].z = 3.0;
      for (var i = 20; i <= 23; i++) ctx.objs[i].z = 3.5 + (i - 20) * 0.05;
      ctx.objs[19].z = 1.0; // offscreen (450, 2000) owner for item 1

      // Reels: each array lists the 5 obj indices ordered by icon 1..5 -> wait:
      // CH2S3R1_Puzzle1 = [4, 7, 10, 13, 16] (x=290, icon 1,2,3,4,5)
      // CH2S3R1_Puzzle2 = [8, 14, 5, 17, 11] (x=370, icon 2,4,1,5,3 -> iconIdx: 0->5, 1->8, 2->11, 3->14, 4->17)
      // CH2S3R1_Puzzle3 = [12, 6, 15, 9, 18] (x=450, icon 3,1,4,2,5 -> iconIdx: 0->6, 1->9, 2->12, 3->15, 4->18)
      ctx.vars.reels = [
        { x: 290, objs: [4, 7, 10, 13, 16], iconToPos: [0, 1, 2, 3, 4] },
        { x: 370, objs: [8, 14, 5, 17, 11], iconToPos: [2, 0, 4, 1, 3] },
        { x: 450, objs: [12, 6, 15, 9, 18], iconToPos: [1, 3, 0, 2, 4] }
      ];
      ctx.vars.spinning = false;
      ctx.vars.reelState = [null, null, null];
      ctx.vars.maxRand = 100;
      ctx.vars.targets = [0, 0, 0];
      ctx.vars.animating = false;
    },
    onUpdate: function (ctx, dt) {
      if (!ctx.vars.spinning) return;
      var allStopped = true;
      for (var r = 0; r < 3; r++) {
        var st = ctx.vars.reelState[r];
        if (!st || st.done) continue;
        allStopped = false;
        st.elapsed += dt;
        var reel = ctx.vars.reels[r];
        if (st.elapsed >= st.stopAt) {
          // Snap reel cleanly so target icon sits at y = 240
          var winSlot = reel.iconToPos[ctx.vars.targets[r]];
          for (var k = 0; k < 5; k++) {
            var offset = (k - winSlot + 5) % 5;
            ctx.objs[reel.objs[k]].y = 240 + offset * 90;
          }
          st.done = true;
          if (r === 2) ctx.stopSound('snd_s23_02');
          ctx.play('snd_s23_03');
        } else {
          // Smooth downward spin
          for (var k = 0; k < 5; k++) {
            var sp = ctx.objs[reel.objs[k]];
            sp.y -= 920 * dt;
            while (sp.y < 150) sp.y += 450;
          }
        }
      }
      if (allStopped) {
        ctx.vars.spinning = false;
        // Return lever up
        ctx.setVis(1, true);
        ctx.setVis(2, false);
        // Blink lights & evaluate result (PuzzleCheck)
        ctx.vars.animating = true;
        var blinkLight = function (idx, delay) {
          ctx.after(delay, function () {
            var sp = ctx.obj(idx);
            if (!sp) return;
            sp.vis = true;
            sp.opacity = 1;
            ctx.tween(sp, { opacity: 0 }, 0.2, function () {
              ctx.tween(sp, { opacity: 1 }, 0.2, function () {
                sp.vis = false;
              });
            });
          });
        };
        blinkLight(21, 0);
        blinkLight(22, 0.12);
        blinkLight(23, 0.24);

        var t = ctx.vars.targets;
        if (t[0] === t[1] && t[1] === t[2]) {
          if (t[0] === 0) {
            // JACKPOT! Open door! (Ch2Stage3Layer::PuzzleCheck plays snd_s23_06)
            ctx.play('snd_s23_06');
            ctx.after(0.5, function () {
              var doorObjs = [0, 3, 20, 21, 22, 23];
              for (var i = 4; i <= 18; i++) doorObjs.push(i);
              slideDoorUp(ctx, doorObjs);
            });
          } else if (t[0] === 1) {
            // COIN REWARD!
            ctx.play('snd_s23_04');
            ctx.setVis(19, true);
            ctx.after(0.6, function () { ctx.vars.animating = false; });
          } else {
            ctx.play('snd_s23_05');
            ctx.after(0.6, function () { ctx.vars.animating = false; });
          }
        } else {
          ctx.play('snd_s23_05');
          ctx.after(0.6, function () { ctx.vars.animating = false; });
        }
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating || ctx.vars.spinning) return true;
      if (mapId === 1 || mapId === 20) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId === 20 && ctx.isWorldItemVis(1)) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 2) {
        if (ctx.unlocked) return true;
        ctx.play('snd_s23_01');
        ctx.play('snd_s23_02');
        ctx.setVis(1, false);
        ctx.setVis(2, true);
        // Roll 3 reels with decreasing maxRand (guaranteed jackpot once maxRand <= 30)
        var mr = Math.max(10, ctx.vars.maxRand);
        for (var r = 0; r < 3; r++) {
          var v = Math.floor(Math.random() * mr);
          var icon = 4;
          if (v <= 30) icon = 0;
          else if (v <= 50) icon = 1;
          else if (v <= 65) icon = 2;
          else if (v <= 80) icon = 3;
          ctx.vars.targets[r] = icon;
        }
        ctx.vars.maxRand = Math.max(10, ctx.vars.maxRand - 10);
        ctx.vars.reelState = [
          { elapsed: 0, stopAt: 0.7, done: false },
          { elapsed: 0, stopAt: 1.15, done: false },
          { elapsed: 0, stopAt: 1.6, done: false }
        ];
        ctx.vars.spinning = true;
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-5 (Ch2Stage8Layer): 4-Digit Coin Year Code (Answer: 1 9 5 3)
  // On init, inserts 6 coins (items 1, 5, 7, 9, 10, 11) into inventory!
  // Map: 1 = door, 2..5 = 4 digit buttons
  // =========================================================================
  DR.registerStage('2-5', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S8/R1/c2_s8_door_2.png'
      });
      ctx.vars.digits = [0, 0, 0, 0];
      ctx.vars.answer = [1, 9, 5, 3];
      ctx.vars.animating = false;
      // Original initEv inserts exact 6 coin items silently into inventory
      var initCoins = [1, 5, 7, 9, 10, 11];
      for (var i = 0; i < initCoins.length; i++) {
        ctx.giveItem(initCoins[i], true);
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId >= 1 && mapId <= 5) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 2 && mapId <= 5) {
          var idx = mapId - 2;
          ctx.vars.digits[idx] = (ctx.vars.digits[idx] + 1) % 10;
          var num = ctx.vars.digits[idx];
          ctx.setObjImg(5 + idx, 'Game/Chapter2/S8/R1/c2_s8_number_' + num + '.png');
          ctx.play('snd_s28_01');

          var ok = true;
          for (var i = 0; i < 4; i++) {
            if (ctx.vars.digits[i] !== ctx.vars.answer[i]) { ok = false; break; }
          }
          if (ok) {
            ctx.vars.animating = true;
            ctx.play('snd_s21_01');
            ctx.after(0.5, function () {
              slideDoorUp(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
            });
          }
          return true;
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-6 (Ch2Stage9Layer): 3.0-Second Stopwatch Button
  // First tap mapId=2 starts counting from 0.0 upward; second tap stops it.
  // Stop at exactly 3.0 (3.00s <= t < 3.10s) to unlock the door!
  // =========================================================================
  DR.registerStage('2-6', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S9/R1/c2_s9_door_2.png',
        frontObjs: [4, 5, 6]
      });
      ctx.vars.running = false;
      ctx.vars.elapsedMs = 0;
      ctx.vars.animating = false;
      ctx.vars.lastSec = -1;
      ctx.vars.lastTenth = -1;
    },
    onUpdate: function (ctx, dt) {
      if (!ctx.vars.running) return;
      ctx.vars.elapsedMs += dt * 1000;
      var tenthsTotal = Math.floor(ctx.vars.elapsedMs / 100);
      var sec = Math.floor(tenthsTotal / 10);
      var tenth = tenthsTotal % 10;
      if (sec > 9) {
        // Overflow -> reset stopwatch
        ctx.vars.running = false;
        ctx.vars.elapsedMs = 0;
        ctx.removeSprite('_lcdSec');
        ctx.removeSprite('_lcdTenth');
        ctx.setVis(2, true);
        ctx.setVis(3, false);
        ctx.setVis(5, true);
        ctx.setVis(6, true);
        return;
      }
      if (sec !== ctx.vars.lastSec) {
        ctx.vars.lastSec = sec;
        ctx.addSprite('_lcdSec', 'Game/Chapter3/S7/R1/c3_s7_lcd_' + sec + '.png', 370, 438, { z: 5.5 });
      }
      if (tenth !== ctx.vars.lastTenth) {
        ctx.vars.lastTenth = tenth;
        ctx.addSprite('_lcdTenth', 'Game/Chapter3/S7/R1/c3_s7_lcd_' + tenth + '.png', 413, 438, { z: 5.5 });
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 1 || mapId === 2) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId !== 2) return true;

        if (!ctx.vars.running) {
          ctx.play('snd_s29_01');
          ctx.setVis(2, false);
          ctx.setVis(3, true);
          ctx.setVis(5, false);
          ctx.setVis(6, false);
          ctx.vars.elapsedMs = 0;
          ctx.vars.lastSec = -1;
          ctx.vars.lastTenth = -1;
          ctx.vars.running = true;
          ctx.addSprite('_lcdSec', 'Game/Chapter3/S7/R1/c3_s7_lcd_0.png', 370, 438, { z: 5.5 });
          ctx.addSprite('_lcdTenth', 'Game/Chapter3/S7/R1/c3_s7_lcd_0.png', 413, 438, { z: 5.5 });
        } else {
          ctx.vars.running = false;
          ctx.vars.animating = true;
          ctx.play('snd_s29_01');
          var tenthsTotal = Math.floor(ctx.vars.elapsedMs / 100);
          var sec = Math.floor(tenthsTotal / 10);
          var tenth = tenthsTotal % 10;
          var spS = ctx.addSprite('_lcdSec', 'Game/Chapter3/S7/R1/c3_s7_lcd_' + Math.min(9, sec) + '.png', 370, 438, { z: 5.5 });
          var spT = ctx.addSprite('_lcdTenth', 'Game/Chapter3/S7/R1/c3_s7_lcd_' + tenth + '.png', 413, 438, { z: 5.5 });

          if (sec === 3 && tenth === 0) {
            ctx.play('snd_s21_01');
            ctx.after(0.5, function () {
              slideDoorUp(ctx, [0, 1, 2, 3]);
            });
          } else {
            // Blink stopped digits twice, then reset to 3.0
            ctx.after(0.5, function () {
              var blink = function (sp, onEnd) {
                ctx.tween(sp, { opacity: 0 }, 0.1, function () {
                  ctx.tween(sp, { opacity: 1 }, 0.1, function () {
                    ctx.tween(sp, { opacity: 0 }, 0.1, function () {
                      ctx.tween(sp, { opacity: 1 }, 0.1, onEnd);
                    });
                  });
                });
              };
              blink(spT, null);
              blink(spS, function () {
                ctx.removeSprite('_lcdSec');
                ctx.removeSprite('_lcdTenth');
                ctx.setVis(2, true);
                ctx.setVis(3, false);
                ctx.setVis(5, true);
                ctx.setVis(6, true);
                ctx.after(0.25, function () { ctx.vars.animating = false; });
              });
            });
          }
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-7 (Ch2Stage5Layer): 7 Colored Musical Vials (Ascending Scale)
  // Exact mapId sequence: [8, 3, 4, 5, 6, 7, 2]
  // Sounds: 8->01, 3->02, 4->03, 5->04, 6->05, 7->06, 2->07
  // =========================================================================
  DR.registerStage('2-7', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S5/R1/c2_s5_door2.png',
        frontObjs: [1, 2, 3, 4, 5, 6, 7]
      });
      ctx.vars.colors = ['red', 'ygreen', 'green', 'purple', 'blue', 'yell', 'em'];
      ctx.vars.sounds = {
        8: 'snd_s25_01',
        3: 'snd_s25_02',
        4: 'snd_s25_03',
        5: 'snd_s25_04',
        6: 'snd_s25_05',
        7: 'snd_s25_06',
        2: 'snd_s25_07'
      };
      ctx.vars.answer = [8, 3, 4, 5, 6, 7, 2];
      ctx.vars.progress = 0;
      ctx.vars.animating = false;
      ctx.vars.vialSeq = [0, 0, 0, 0, 0, 0, 0];
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId >= 1 && mapId <= 8) {
        if (ctx.unlocked && (mapId === 1 || (mapId >= 3 && mapId <= 7))) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 2 && mapId <= 8) {
          if (ctx.vars.sounds[mapId]) ctx.play(ctx.vars.sounds[mapId]);
          if (ctx.unlocked) {
            if (mapId === 1) ctx.clearStage();
            return true;
          }
          // Ripple animation on vial objs[mapId - 1]
          var vIdx = mapId - 1; // 1..7
          var color = ctx.vars.colors[vIdx - 1];
          var frames = [
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_1_5.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_2_4.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_3.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_2_4.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_1_5.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_6_8.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_7.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_6_8.png',
            'Game/Chapter2/S5/R1/c2_s5_' + color + '_1_5.png'
          ];
          var token = ++ctx.vars.vialSeq[vIdx - 1];
          for (var f = 0; f < frames.length; f++) {
            (function (fi) {
              ctx.after(fi * 0.1, function () {
                if (ctx.vars.vialSeq[vIdx - 1] === token) {
                  ctx.setObjImg(vIdx, frames[fi]);
                }
              });
            })(f);
          }

          // Check sequence
          if (mapId === ctx.vars.answer[ctx.vars.progress]) {
            ctx.vars.progress++;
          } else {
            ctx.vars.progress = (mapId === ctx.vars.answer[0]) ? 1 : 0;
          }
          if (ctx.vars.progress === 7) {
            ctx.vars.animating = true;
            ctx.play('snd_s21_01');
            ctx.after(0.5, function () {
              slideDoorUp(ctx, [0]);
            });
          }
          return true;
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-8 (Ch2Stage4Layer): 4-Digit LCD Code + Wall Light Switch
  // Exact answer: [2, 7, 3, 5]
  // Map: 1 = door, 2..5 = 4 digit buttons, 6 = light switch (toggles dark room + glowing clue objs[7])
  // =========================================================================
  DR.registerStage('2-8', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S4/R1/c2_s4_door_2.png',
        frontObjs: [5, 6, 7]
      });
      // Ch2Stage4Layer::createbg_Rect / createObj: only the blue switch
      // and the luminous diagram are above the opaque room layer.
      ctx.addSprite('_darkRoom', null, 0, 0, {
        w: ctx.bgW, h: ctx.bgH, color: '#000', vis: false, z: 6
      });
      ctx.objs[6].z = ctx.objs[7].z = 7;
      ctx.vars.digits = [0, 0, 0, 0];
      ctx.vars.answer = [2, 7, 3, 5];
      ctx.vars.lightOff = false;
      ctx.vars.animating = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 6) {
        // The switch is handled before the exit check (0x2f1b30).
        ctx.play('snd_s24_01');
        ctx.vars.lightOff = !ctx.vars.lightOff;
        ctx.setVis(5, !ctx.vars.lightOff);
        ctx.setVis(6, ctx.vars.lightOff);
        ctx.setVis(7, ctx.vars.lightOff);
        var dark = ctx.getSprite('_darkRoom');
        if (dark) dark.vis = ctx.vars.lightOff;
        return true;
      }
      if (mapId >= 1 && mapId <= 5) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        // Each digit checks the clue flag before accepting a press (0x2f1bdc).
        if (ctx.vars.lightOff) return true;
        if (mapId >= 2 && mapId <= 5) {
          var idx = mapId - 2;
          ctx.vars.digits[idx] = (ctx.vars.digits[idx] + 1) % 10;
          var num = ctx.vars.digits[idx];
          ctx.setObjImg(8 + idx, 'Game/Chapter3/S7/R1/c3_s7_lcd_' + num + '.png');
          ctx.play('snd_s6_01');

          var ok = true;
          for (var i = 0; i < 4; i++) {
            if (ctx.vars.digits[i] !== ctx.vars.answer[i]) { ok = false; break; }
          }
          if (ok) {
            ctx.vars.animating = true;
            ctx.play('snd_s21_01');
            ctx.after(0.5, function () {
              slideDoorUp(ctx, [0, 1, 2, 3, 4, 8, 9, 10, 11]);
            });
          }
          return true;
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-9 (Ch2Stage6Layer + Ch2Stage6PopupLayer): 4-Digit Code + Hint Note
  // Exact answer: [5, 2, 9, 3]
  // Map: 1 = door, 2..5 = 4 digit buttons, 6 = wall/door hint popup (c2_s6_hint.png)
  // =========================================================================
  DR.registerStage('2-9', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S6/R1/c2_s6_door_2.png'
      });
      addTorches(ctx, [[98, 364], [702, 364]]);
      ctx.vars.digits = [0, 0, 0, 0];
      ctx.vars.answer = [5, 2, 9, 3];
      ctx.vars.downIdx = -1;
      ctx.vars.animating = false;
    },
    onUpdate: function (ctx, dt) {
      updateTorches(ctx, dt);
    },
    onRender: function (ctx, c) {
      renderTorches(ctx, c);
    },
    onDown: function (ctx, rx, ry, mapId) {
      if (ctx.unlocked || ctx.vars.animating) return;
      if (mapId >= 2 && mapId <= 5) {
        var idx = mapId - 2;
        ctx.vars.downIdx = idx;
        ctx.setVis(2 + idx, false);
        ctx.setVis(6 + idx, true);
      }
    },
    onUp: function (ctx) {
      var idx = ctx.vars.downIdx;
      if (idx >= 0) {
        ctx.setVis(2 + idx, true);
        ctx.setVis(6 + idx, false);
        ctx.vars.downIdx = -1;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 6) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId >= 1 && mapId <= 5) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 2 && mapId <= 5) {
          var idx = mapId - 2;
          ctx.vars.digits[idx] = (ctx.vars.digits[idx] + 1) % 10;
          var num = ctx.vars.digits[idx];
          ctx.setObjImg(10 + idx, 'Game/Chapter2/S8/R1/c2_s8_number_' + num + '.png');
          ctx.play('snd_s26_01');

          var ok = true;
          for (var i = 0; i < 4; i++) {
            if (ctx.vars.digits[i] !== ctx.vars.answer[i]) { ok = false; break; }
          }
          if (ok) {
            ctx.vars.animating = true;
            ctx.play('snd_s21_01');
            ctx.after(0.5, function () {
              slideDoorUp(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
            });
          }
          return true;
        }
        return true;
      }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter2/S6/R1/c2_s6_hint.png',
        onTap: function (ctx) {
          ctx.closePopup();
        }
      }
    }
  });

  // =========================================================================
  // Stage 2-10 (Ch2Stage10Layer + Ch2Stage10PopupLayer): 5-Button Press Order
  // Answer values at buttons [0..4] (mapId 2..6): [3, 5, 1, 2, 4]
  // So press order is mapIds: 4 -> 5 -> 2 -> 6 -> 3!
  // Map: 1 = door, 2..6 = 5 buttons, 7 = clue popup (c2_s10_popup_door2.png)
  // =========================================================================
  DR.registerStage('2-10', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S10/R1/c2_s10_door2.png'
      });
      ctx.vars.vals = [0, 0, 0, 0, 0];
      ctx.vars.answer = [3, 5, 1, 2, 4];
      ctx.vars.step = 0;
      ctx.vars.animating = false;
      ctx.vars.btnPos = [
        [258, 237], [337, 237], [381, 190], [424, 190], [503, 190]
      ];
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 7) {
        ctx.play('snd_e12');
        ctx.openPopup(0);
        return true;
      }
      if (mapId >= 1 && mapId <= 6) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 2 && mapId <= 6) {
          var idx = mapId - 2;
          if (ctx.vars.vals[idx] !== 0) return true;
          ctx.vars.step++;
          var n = ctx.vars.step;
          ctx.vars.vals[idx] = n;
          ctx.setVis(1 + idx, true);
          ctx.setVis(6 + idx, false);
          var pos = ctx.vars.btnPos[idx];
          ctx.addSprite('_btnNum_' + idx, 'Game/Chapter2/S10/R1/c2_s10_button_n' + n + '.png', pos[0], pos[1], {
            z: 2.5 + idx * 0.01
          });
          ctx.play('snd_s210_01');

          if (ctx.vars.step === 5) {
            ctx.vars.animating = true;
            var ok = true;
            for (var i = 0; i < 5; i++) {
              if (ctx.vars.vals[i] !== ctx.vars.answer[i]) { ok = false; break; }
            }
            if (ok) {
              ctx.play('snd_s21_01');
              ctx.after(0.5, function () {
                var extras = ['_btnNum_0', '_btnNum_1', '_btnNum_2', '_btnNum_3', '_btnNum_4'];
                slideDoorUp(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], extras);
              });
            } else {
              ctx.after(1.0, function () {
                ctx.play('snd_s210_01');
                ctx.vars.vals = [0, 0, 0, 0, 0];
                ctx.vars.step = 0;
                for (var i = 0; i < 5; i++) {
                  ctx.setVis(1 + i, false);
                  ctx.setVis(6 + i, true);
                  ctx.removeSprite('_btnNum_' + i);
                }
                ctx.vars.animating = false;
              });
            }
          }
          return true;
        }
        return true;
      }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter2/S10/R1/c2_s10_popup_door2.png',
        onTap: function (ctx) {
          ctx.closePopup();
        }
      }
    }
  });

  // =========================================================================
  // Stage 2-11 (Ch2Stage11Layer): 3-Digit Bulls & Cows Mastermind (Answer: 5 3 8)
  // Objs: [0] door1, [1] enter_1, [2] enter_2, [3] bg_neon,
  //       [4,5] ylight (bulls), [6,7,8] glight (cows),
  //       [9..18] col0 0..9, [19..28] col1 0..9, [29..38] col2 0..9
  // Map: 1 = door, 2 = enter, 3/4/5 = digits 0/1/2
  // =========================================================================
  DR.registerStage('2-11', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S11/R1/c2_s11_door2.png',
        frontObjs: [1, 2, 3]
      });
      ctx.vars.digits = [0, 0, 0];
      ctx.vars.answer = [5, 3, 8];
      ctx.vars.animating = false;
      ctx.vars.enterDown = false;
    },
    onDown: function (ctx, rx, ry, mapId) {
      if (ctx.unlocked || ctx.vars.animating) return;
      if (mapId === 2) {
        ctx.vars.enterDown = true;
        ctx.setVis(1, false);
        ctx.setVis(2, true);
      }
    },
    onUp: function (ctx) {
      if (ctx.vars.enterDown) {
        ctx.setVis(1, true);
        ctx.setVis(2, false);
        ctx.vars.enterDown = false;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 2) {
        if (ctx.unlocked) return true;
        ctx.play('snd_s10_01');
        ctx.setVis(1, true);
        ctx.setVis(2, false);
        // Clear lights
        for (var i = 4; i <= 8; i++) ctx.setVis(i, false);

        var bulls = 0, cows = 0;
        var g = ctx.vars.digits;
        var a = ctx.vars.answer;
        for (var ai = 0; ai < 3; ai++) {
          for (var gi = 0; gi < 3; gi++) {
            if (a[ai] === g[gi]) {
              if (ai === gi) bulls++;
              else cows++;
            }
          }
        }
        if (bulls > 0 || cows > 0) ctx.play('snd_s31_06');
        for (var b = 0; b < Math.min(2, bulls); b++) ctx.setVis(4 + b, true);
        for (var c = 0; c < Math.min(3, cows); c++) ctx.setVis(6 + c, true);

        if (g[0] === a[0] && g[1] === a[1] && g[2] === a[2]) {
          ctx.vars.animating = true;
          for (var i = 4; i <= 8; i++) ctx.setVis(i, false);
          // Fade in neon sign (objs[3]), play unlock sound, slide door up
          ctx.objs[3].opacity = 0;
          ctx.setVis(3, true);
          ctx.play('snd_s21_01');
          ctx.fadeObj(3, 1, 0.5, function () {
            ctx.after(0.5, function () {
              var doorObjs = [0];
              for (var i = 4; i <= 38; i++) doorObjs.push(i);
              slideDoorUp(ctx, doorObjs);
            });
          });
        }
        return true;
      }
      if (mapId === 1 || (mapId >= 3 && mapId <= 5)) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 3 && mapId <= 5) {
          var col = mapId - 3;
          ctx.vars.digits[col] = (ctx.vars.digits[col] + 1) % 10;
          var base = 9 + col * 10;
          for (var d = 0; d < 10; d++) {
            ctx.setVis(base + d, d === ctx.vars.digits[col]);
          }
          ctx.play('snd_s210_01');
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-12 (Ch2Stage12Layer): Ancient Angle Numbers 1..9 Sequence
  // Press mapIds 2, 3, 4, 5, 6, 7, 8, 9, 10 in ascending order (1..9)!
  // =========================================================================
  DR.registerStage('2-12', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S12/R1/c2_s12_door2.png'
      });
      ctx.vars.entered = [];
      ctx.vars.answer = [2, 3, 4, 5, 6, 7, 8, 9, 10];
      ctx.vars.animating = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId >= 1 && mapId <= 10) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 2 && mapId <= 10) {
          var objIdx = mapId - 1;
          if (ctx.isVis(objIdx)) return true;
          ctx.play('snd_s47_04');
          ctx.setVis(objIdx, true);
          ctx.vars.entered.push(mapId);

          if (ctx.vars.entered.length === 9) {
            ctx.vars.animating = true;
            var ok = true;
            for (var i = 0; i < 9; i++) {
              if (ctx.vars.entered[i] !== ctx.vars.answer[i]) { ok = false; break; }
            }
            if (ok) {
              ctx.play('snd_s21_01');
              ctx.after(0.5, function () {
                for (var i = 1; i <= 9; i++) ctx.setVis(i, false);
                slideDoorUp(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
              });
            } else {
              ctx.after(0.5, function () {
                ctx.vars.entered = [];
                for (var i = 1; i <= 9; i++) ctx.setVis(i, false);
                ctx.vars.animating = false;
              });
            }
          }
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-13 (Ch2Stage14Layer / S14): 5 Layered Sliding Doors + 6 Side Buttons
  // Objs: [0] door5_2, [1] door5_1, [2] door4_2, [3] door4_1, [4] door3_2, [5] door3_1,
  //       [6] door2_2, [7] door2_1, [8] door1_2, [9] door1_1,
  //       [10..12] left butt0..2, [13..15] right butt0..2 (flipX!)
  // CH2S14PuzzleAnswer: 6 buttons x 5 doors -> solution: mapId 2, 4, 6
  // Map: 1..6 = 6 side buttons, 7 = open doorway exit
  // =========================================================================
  DR.registerStage('2-13', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        // objs[0] IS c2_s14_door5_2.png (backmost open exit frame), no separate exit needed!
        frontObjs: [10, 11, 12, 13, 14, 15]
      });
      // Original createObj flips right-side buttons (objs[13..15]) horizontally
      ctx.objs[13].flipX = true;
      ctx.objs[14].flipX = true;
      ctx.objs[15].flipX = true;

      ctx.vars.doorOpen = [0, 0, 0, 0, 0];
      // Door index 0..4 maps to objs[9], objs[7], objs[5], objs[3], objs[1] (door1_1 .. door5_1)
      ctx.vars.doorObjIdx = [9, 7, 5, 3, 1];
      ctx.vars.table = [
        [1, 1, 1, 1, 0], // mapId 1
        [1, 0, 1, 0, 1], // mapId 2
        [0, 1, 0, 1, 1], // mapId 3
        [1, 1, 1, 0, 0], // mapId 4
        [1, 1, 0, 0, 1], // mapId 5
        [1, 0, 1, 1, 0]  // mapId 6
      ];
      ctx.vars.downBtn = 0;
      ctx.vars.animating = false;
    },
    onDown: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return;
      if (mapId >= 1 && mapId <= 6) {
        ctx.vars.downBtn = mapId;
        ctx.setVis(9 + mapId, false);
      }
    },
    onUp: function (ctx) {
      if (ctx.vars.downBtn >= 1 && ctx.vars.downBtn <= 6) {
        ctx.setVis(9 + ctx.vars.downBtn, true);
        ctx.vars.downBtn = 0;
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 7) {
        if (ctx.unlocked) {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId >= 1 && mapId <= 6) {
        var btn = mapId - 1;
        var row = ctx.vars.table[btn];
        var moved = false;
        for (var d = 0; d < 5; d++) {
          if (!row[d]) continue;
          moved = true;
          var oIdx = ctx.vars.doorObjIdx[d];
          ctx.vars.doorOpen[d] = ctx.vars.doorOpen[d] ? 0 : 1;
          var targetY = ctx.vars.doorOpen[d] ? (127 + 304 + 10) : 127;
          ctx.moveObj(oIdx, 243, targetY, 0.5);
        }
        if (moved) {
          ctx.play('snd_s10_01');
          ctx.play('snd_s21_01');
          ctx.vars.animating = true;
          var allOpen = true;
          for (var d = 0; d < 5; d++) {
            if (!ctx.vars.doorOpen[d]) { allOpen = false; break; }
          }
          if (allOpen && !ctx.unlocked) {
            ctx.after(0.5, function () {
              ctx.unlocked = true;
              ctx.vars.animating = false;
            });
          } else {
            ctx.after(0.52, function () {
              ctx.vars.animating = false;
            });
          }
        }
        return true;
      }
      return false;
    }
  });

  // =========================================================================
  // Stage 2-14 (Ch2Stage13Layer / S13): 3x3 Toggle Grid + Pull-Down Hint Shutter
  // Answer grid: [0, 0, 0, 1, 1, 0, 1, 1, 1] -> turn ON mapIds 4, 5, 7, 8, 9!
  // Hold mapId=10 (cord objs[10]) to pull down hint banner objs[11] from y=600 -> y=300!
  // =========================================================================
  DR.registerStage('2-14', {
    init: function (ctx) {
      setupCh2Layers(ctx, {
        exitImg: 'Game/Chapter2/S13/R1/c2_s13_door2.png',
        frontObjs: [10, 11]
      });
      ctx.vars.grid = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      ctx.vars.answer = [0, 0, 0, 1, 1, 0, 1, 1, 1];
      ctx.vars.holdingCord = false;
      ctx.vars.animating = false;
    },
    onDown: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return;
      if (mapId === 10) {
        ctx.vars.holdingCord = true;
        ctx.objs[11].tweens = [];
        ctx.moveObj(11, 120, 260, 0.8);
      }
    },
    onUp: function (ctx) {
      if (ctx.vars.holdingCord) {
        ctx.vars.holdingCord = false;
        ctx.play('snd_s34_01');
        ctx.objs[11].tweens = [];
        ctx.moveObj(11, 120, 600, 0.8);
      }
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (ctx.vars.animating) return true;
      if (mapId === 10) return true;
      if ((mapId >= 1 && mapId <= 9) || mapId === 11) {
        if (ctx.unlocked) {
          ctx.clearStage();
          return true;
        }
        if (mapId >= 1 && mapId <= 9) {
          var idx = mapId - 1;
          ctx.vars.grid[idx] = ctx.vars.grid[idx] ? 0 : 1;
          ctx.setVis(mapId, !!ctx.vars.grid[idx]);
          ctx.play('snd_s26_01');

          var ok = true;
          for (var i = 0; i < 9; i++) {
            if (ctx.vars.grid[i] !== ctx.vars.answer[i]) { ok = false; break; }
          }
          if (ok) {
            ctx.vars.animating = true;
            ctx.play('snd_s21_01');
            ctx.after(0.5, function () {
              slideDoorUp(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
            });
          }
        }
        return true;
      }
      return false;
    }
  });
})();

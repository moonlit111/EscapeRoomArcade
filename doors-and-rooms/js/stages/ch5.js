// Chapter 5 Stages (Doors & Rooms v1.9.4 — Stages 5-1 through 5-6)
// Faithfully ported from libMyGame.so disassembly & game_data.js
(function () {
  var DR = window.DR;

  function hitRect(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  // =========================================================================
  // Stage 5-1 (Ch5Stage1Layer): Wine Cellar, Piano & 3-vs-3 Jump Swap Puzzle
  // 1. Collect sword(6), mace(5), clover nail(10); open drawer -> faucet(7).
  // 2. Smash box with mace -> axe head(4); pry floorboard with sword -> axe handle(2); combine -> Axe(11).
  // 3. Cut carpet with sword -> music sheet(1): "Do La Fa Re Fa Do" = [1,6,4,2,4,1].
  // 4. Attach faucet(7) to wine barrel -> pour wine -> ballerina doll(3).
  // 5. Place clover nail(10) & doll(3) on jewelbox -> music key(9).
  // 6. Unlock piano with music key(9), play [1,6,4,2,4,1] -> Ring(8).
  // 7. Chop planks blocking door with Axe(11), insert Ring(8) into Door Puzzle (Popup 2),
  //    swap [1,1,1,0,2,2,2] -> [2,2,2,0,1,1,1] -> unlock & escape!
  // =========================================================================
  var S51_PIANO_ANS = [1, 6, 4, 2, 4, 1];
  var S51_SLOT_X = [96, 154, 213, 272, 331, 390, 448];

  DR.registerStage('5-1', {
    init: function (ctx) {
      if (ctx.items[5]) ctx.items[5].canUse = true;  // mace
      if (ctx.items[6]) ctx.items[6].canUse = true;  // sword
      if (ctx.items[11]) ctx.items[11].canUse = true; // axe
      // Axe handle (item 2) is hidden under floorboard (objs[19]) until pried open
      if (ctx.items[2] && ctx.items[2].sprite) {
        ctx.items[2]._visOverride = true;
        ctx.items[2].sprite.vis = false;
      }
      ctx.vars.woodChopped = false;
      ctx.vars.carpetCut = false;
      ctx.vars.boardPried = false;
      ctx.vars.boxSmashed = false;
      ctx.vars.drawerOpen = false;
      ctx.vars.jewelStep = 0; // 0=closed, 1=nail, 2=doll -> open
      ctx.vars.wineStep = 0;  // 0=none, 1=faucet, 2=poured -> doll
      ctx.vars.pianoStep = 0; // 0=locked, 1=open, 2=solved -> ring
      ctx.vars.pianoSeq = [];
      ctx.vars.ringIn = false;
      ctx.vars.board = [1, 1, 1, 0, 2, 2, 2];
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1 || mapId === 2 || mapId === 3) {
        if (!ctx.vars.woodChopped) {
          if (ctx.isEquipped(11)) {
            ctx.vars.woodChopped = true;
            ctx.setVis(2, false);
            ctx.setVis(3, true);
            ctx.play('snd_s51_12');
          } else {
            ctx.play('snd_s31_11');
          }
          return true;
        }
        if (!ctx.unlocked) {
          ctx.play('snd_e12');
          ctx.openPopup(2);
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          // Hide closed-door lock overlays (objs[0], objs[20]) when double doors swing open (objs[1])
          ctx.setVis(0, false);
          ctx.setVis(20, false);
          ctx.setVis(1, true);
          ctx.play('snd_s31_08');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 4 || mapId === 20) {
        if (!ctx.vars.carpetCut) {
          if (ctx.isEquipped(6)) {
            ctx.vars.carpetCut = true;
            ctx.setVis(4, false);
            ctx.setVis(5, true);
            ctx.play('snd_s33_01');
          }
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 5 || mapId === 29) {
        if (!ctx.vars.boardPried) {
          if (ctx.isEquipped(6)) {
            ctx.vars.boardPried = true;
            ctx.setVis(19, false);
            if (ctx.items[2] && ctx.items[2].sprite) ctx.items[2].sprite.vis = true;
            ctx.play('snd_s51_11');
          }
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) {
          ctx.pickupItem(2);
          return true;
        }
        return true;
      }
      if (mapId === 6 || mapId === 28) {
        if (!ctx.vars.boxSmashed) {
          if (ctx.isEquipped(5)) {
            ctx.vars.boxSmashed = true;
            ctx.setVis(6, false);
            ctx.setVis(7, true);
            ctx.play('snd_s51_01');
          }
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) {
          ctx.pickupItem(4);
          return true;
        }
        return true;
      }
      if (mapId === 7 || mapId === 23) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(8, true);
          ctx.play('snd_s4_01');
          return true;
        }
        if (ctx.items[7] && ctx.items[7].state === 0) {
          ctx.pickupItem(7);
          return true;
        }
        return true;
      }
      if (mapId === 8 || mapId === 9 || mapId === 24) {
        if (ctx.vars.jewelStep === 0) {
          if (ctx.isEquipped(10)) {
            ctx.vars.jewelStep = 1;
            ctx.useItem(10);
            ctx.setVis(9, false);
            ctx.setVis(10, true);
            ctx.play('snd_s26_01');
          } else {
            ctx.play('snd_e12');
            ctx.openPopup(0);
          }
          return true;
        }
        if (ctx.vars.jewelStep === 1) {
          if (ctx.isEquipped(3)) {
            ctx.vars.jewelStep = 2;
            ctx.useItem(3);
            // Native Ch5Stage1Layer (0x34bf1c/0x34be7a): keep open lid objs[10] visible, show ballerina objs[11] + open drawer objs[12]
            ctx.setVis(11, true);
            ctx.setVis(12, true);
            ctx.play('snd_e03');
          }
          return true;
        }
        if (ctx.items[9] && ctx.items[9].state === 0) {
          ctx.pickupItem(9);
          return true;
        }
        return true;
      }
      if (mapId === 10 || mapId === 25) {
        if (ctx.vars.pianoStep === 0) {
          if (ctx.isEquipped(9)) {
            ctx.vars.pianoStep = 1;
            ctx.useItem(9);
            ctx.setVis(16, false);
            ctx.setVis(17, true);
            ctx.play('snd_e03');
          } else {
            ctx.play('snd_s7_05');
          }
          return true;
        }
        if (ctx.vars.pianoStep === 1) {
          ctx.play('snd_e12');
          ctx.openPopup(1);
          return true;
        }
        if (ctx.items[8] && ctx.items[8].state === 0) {
          ctx.pickupItem(8);
          return true;
        }
        return true;
      }
      if (mapId === 11 || mapId === 21) {
        if (ctx.vars.wineStep === 0) {
          if (ctx.isEquipped(7)) {
            ctx.vars.wineStep = 1;
            ctx.useItem(7);
            ctx.setVis(13, true);
            ctx.play('snd_s34_02');
          }
          return true;
        }
        if (ctx.vars.wineStep === 1) {
          ctx.vars.wineStep = 2;
          ctx.setVis(13, false);
          ctx.setVis(14, true);
          ctx.setVis(15, true);
          ctx.play('snd_s51_02');
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) {
          ctx.pickupItem(3);
          return true;
        }
        return true;
      }
      var direct = { 22: 10, 26: 6, 27: 5 };
      if (direct[mapId]) {
        var iid = direct[mapId];
        if (ctx.items[iid] && ctx.items[iid].state === 0) {
          ctx.pickupItem(iid);
          return true;
        }
      }
      return false;
    },
    popups: {
      0: {
        bg: 'Game/Chapter5/S1/R1/c5_s1_jewelbox2.png',
        onTap: function (ctx) {
          if (ctx.vars.jewelStep === 0 && ctx.isEquipped(10)) {
            ctx.vars.jewelStep = 1; ctx.useItem(10); ctx.setVis(9, false); ctx.setVis(10, true); ctx.play('snd_e03');
            ctx.closePopup();
          } else {
            ctx.closePopup();
          }
        }
      },
      // Popup 1: Piano Keyboard (Answer: Do La Fa Re Fa Do = [1, 6, 4, 2, 4, 1])
      1: {
        bg: 'Game/Chapter5/S1/R1/c5_s1_piano2.png',
        init: function (ctx) {
          ctx.vars.pianoSeq = [];
          var kPos = [[86, 90], [138, 89], [192, 89], [248, 90], [300, 89], [354, 89], [406, 89], [462, 90]];
          var kNum = [1, 2, 3, 1, 2, 2, 3, 1];
          for (var i = 0; i < 8; i++) {
            ctx.addPopupSprite('pk_' + (i + 1), 'Game/Chapter5/S1/R1/c5_s1_piano2_' + kNum[i] + '.png', kPos[i][0], kPos[i][1], { vis: false, z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.pianoStep >= 2) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 8) {
            var pSnds = ['snd_s51_03','snd_s51_04','snd_s51_05','snd_s51_06','snd_s51_07','snd_s51_08','snd_s51_09','snd_s51_10'];
            ctx.play(pSnds[pm - 1]);
            var ksp = pop.get('pk_' + pm);
            if (ksp) {
              ksp.vis = true;
              ctx.after(0.14, function () { if (ksp) ksp.vis = false; });
            }
            ctx.vars.pianoSeq.push(pm);
            if (ctx.vars.pianoSeq.length > 6) ctx.vars.pianoSeq.shift();
            if (ctx.vars.pianoSeq.length === 6 && ctx.vars.pianoSeq.join(',') === S51_PIANO_ANS.join(',')) {
              ctx.vars.pianoStep = 2;
              // Native Ch5Stage1Layer (0x34c436): ObjDrawChange(-1, 18) keeps open piano lid objs[17] visible under inner compartment objs[18]
              ctx.setVis(18, true);
              ctx.play('snd_s31_01');
              ctx.after(0.8, function () { ctx.closePopup(); });
            }
          }
        }
      },
      // Popup 2: 7-Slot Toads & Frogs Swap Puzzle (Insert Ring item 8 -> swap L/R blocks)
      2: {
        bg: 'Game/Chapter5/S1/R1/c5_s1_puzzle_1.png',
        init: function (ctx, pop) {
          // Native IDs 7/8/9: stationary tiles, inserted ring, turned ring.
          // Reopening reconstructs the tiles while retaining the installed ring.
          ctx.vars.board = ctx.unlocked ? [2,2,2,0,1,1,1] : [1,1,1,0,2,2,2];
          ctx.addPopupSprite('tiles', 'Game/Chapter5/S1/R1/c5_s1_puzzle_2.png', 1, 1, { vis: !ctx.vars.ringIn, z: 2 });
          ctx.addPopupSprite('ring', 'Game/Chapter5/S1/R1/c5_s1_puzzle_4.png', 0, 0, { vis: ctx.vars.ringIn && !ctx.unlocked, z: 2 });
          for (var i = 0; i < 7; i++) {
            var v = ctx.vars.board[i];
            var img = v === 1 ? 'c5_s1_puzzle_3.png' : 'c5_s1_puzzle_6.png';
            ctx.addPopupSprite('slot_' + i, 'Game/Chapter5/S1/R1/' + img, S51_SLOT_X[i], 80, {
              vis: ctx.vars.ringIn && v !== 0, z: 3
            });
          }
          ctx.addPopupSprite('solved', 'Game/Chapter5/S1/R1/c5_s1_puzzle_5.png', 0, 0, { vis: ctx.unlocked, z: 4 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          if (!ctx.vars.ringIn) {
            if (ctx.isEquipped(8)) {
              ctx.vars.ringIn = true;
              ctx.useItem(8);
              ctx.setVis(0, true);
              ctx.play('snd_s43_02');
              pop.get('tiles').vis = false;
              pop.get('ring').vis = true;
              for (var i = 0; i < 7; i++) {
                var v = ctx.vars.board[i];
                var sp = pop.get('slot_' + i);
                sp.imgPath = 'Game/Chapter5/S1/R1/' + (v === 1 ? 'c5_s1_puzzle_3.png' : 'c5_s1_puzzle_6.png');
                sp.img = DR.getImg(sp.imgPath);
                sp.vis = v !== 0;
              }
            }
            return;
          }
          // Click one of 7 slots
          var b = ctx.vars.board;
          for (var i = 0; i < 7; i++) {
            if (hitRect(px, py, S51_SLOT_X[i] - 4, 70, 58, 120)) {
              var piece = b[i];
              var moved = false;
              if (piece === 1) {
                if (i + 1 < 7 && b[i + 1] === 0) { b[i + 1] = 1; b[i] = 0; moved = true; }
                else if (i + 2 < 7 && b[i + 2] === 0 && b[i + 1] === 2) { b[i + 2] = 1; b[i] = 0; moved = true; }
              } else if (piece === 2) {
                if (i - 1 >= 0 && b[i - 1] === 0) { b[i - 1] = 2; b[i] = 0; moved = true; }
                else if (i - 2 >= 0 && b[i - 2] === 0 && b[i - 1] === 1) { b[i - 2] = 2; b[i] = 0; moved = true; }
              }
              if (moved) {
                ctx.play('snd_s26_01');
                for (var k = 0; k < 7; k++) {
                  var sp = pop.get('slot_' + k);
                  sp.imgPath = 'Game/Chapter5/S1/R1/' + (b[k] === 1 ? 'c5_s1_puzzle_3.png' : 'c5_s1_puzzle_6.png');
                  sp.img = DR.getImg(sp.imgPath);
                  sp.vis = b[k] !== 0;
                }
                if (b.join('') === '2220111') {
                  ctx.unlocked = true;
                  ctx.setVis(0, false);
                  ctx.setVis(20, true);
                  pop.get('ring').vis = false;
                  pop.get('solved').vis = true;
                  ctx.play('snd_e03');
                  ctx.after(0.8, function () { ctx.closePopup(); });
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
  // Stage 5-2 (Ch5Stage2Layer): Banquet Hall — Fireplace 3795 & 5-Gem Cross Slide
  // 1. Cut turkey (mapId 3) with knife(4) -> memo(6).
  // 2. Smash flower pot (mapId 4) with mace(5), scoop dirt with helmet(2) -> dirt-helmet(3).
  // 3. Extinguish fireplace (mapId 5 / Popup 1) with dirt-helmet(3) -> reveals I, II, III, IV.
  // 4. Combine wine(7) + opener(10) -> dismantle -> cork clue.
  // 5. Enter 3795 on fireplace box (mapId 6 -> Popup 3) -> take Pendant(1).
  // 6. Insert Pendant(1) into Door Puzzle (Popup 0) -> rotate 4 quadrants so 5 red gems form center '+'!
  // =========================================================================
  // 5x5 gem positions (CH5S2R1P0_ObjPos2)
  var S52_CELL_X = [125, 197, 265, 336, 406];
  var S52_CELL_Y = [300, 230, 160, 90, 20];
  // 4 quadrant rings (clockwise order of 8 cells around each pivot button):
  var S52_RINGS = [
    [[0,0],[0,1],[0,2],[1,2],[2,2],[2,1],[2,0],[1,0]], // Top-left pivot (pmap 1)
    [[0,2],[0,3],[0,4],[1,4],[2,4],[2,3],[2,2],[1,2]], // Top-right pivot (pmap 2)
    [[2,0],[2,1],[2,2],[3,2],[4,2],[4,1],[4,0],[3,0]], // Bot-left pivot (pmap 3)
    [[2,2],[2,3],[2,4],[3,4],[4,4],[4,3],[4,2],[3,2]]  // Bot-right pivot (pmap 4)
  ];
  function s52RotateRing(grid, ringIdx, cw) {
    var ring = S52_RINGS[ringIdx];
    var vals = ring.map(function (rc) { return grid[rc[0] * 5 + rc[1]]; });
    for (var i = 0; i < ring.length; i++) {
      var from = cw ? (i + ring.length - 1) % ring.length : (i + 1) % ring.length;
      grid[ring[i][0] * 5 + ring[i][1]] = vals[from];
    }
  }
  function s52MakeInitialGrid() {
    // createBg, 0x3512c8..0x351320. The four pivots have no gem.
    return [1,0,0,0,1, 0,-1,0,-1,0, 1,0,0,0,0, 0,-1,0,-1,0, 1,0,0,0,1];
  }

  DR.registerStage('5-2', {
    init: function (ctx) {
      ctx.vars.turkeyCut = false;
      ctx.vars.potStep = 0; // 0=intact, 1=broken, 2=scooped
      ctx.vars.fireOut = false;
      ctx.vars.boxOpen = false;
      ctx.vars.boxDigits = [0, 0, 0, 0];
      ctx.vars.pendantIn = false;
      ctx.vars.gemGrid = s52MakeInitialGrid();
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1 || mapId === 2) {
        if (!ctx.unlocked) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false);
          ctx.setVis(1, false);
          ctx.setVis(2, true);
          ctx.play('snd_s52_03');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 3 || mapId === 28) {
        if (!ctx.vars.turkeyCut) {
          if (ctx.isEquipped(4)) {
            ctx.vars.turkeyCut = true;
            ctx.setVis(5, false);
            ctx.setVis(6, true);
            ctx.play('snd_s52_01');
          }
          return true;
        }
        if (ctx.items[6] && ctx.items[6].state === 0) {
          ctx.pickupItem(6);
          return true;
        }
        return true;
      }
      if (mapId === 4) {
        if (ctx.vars.potStep === 0 && ctx.isEquipped(5)) {
          ctx.vars.potStep = 1;
          ctx.setVis(7, false);
          // Native Ch5Stage2Layer (0x34ff24..0x34ff30): show BOTH smashed pot objs[8] AND scoopable dirt pile objs[9]
          ctx.setVis(8, true);
          ctx.setVis(9, true);
          ctx.play('snd_s3_01');
          return true;
        }
        if (ctx.vars.potStep === 1 && ctx.isEquipped(2)) {
          ctx.vars.potStep = 2;
          ctx.useItem(2);
          ctx.giveItem(3); // dirt-filled helmet
          // Native Ch5Stage2Layer (0x34ff60): scoop removes dirt pile objs[9] while smashed pot objs[8] stays on floor
          ctx.setVis(9, false);
          ctx.play('snd_s47_01');
          return true;
        }
        return true;
      }
      if (mapId === 5) {
        if (!ctx.vars.fireOut && ctx.isEquipped(3)) {
          ctx.vars.fireOut = true;
          ctx.useItem(3);
          ctx.setVis(10, false);
          ctx.play('snd_s47_01');
        }
        ctx.play('snd_e12');
        ctx.openPopup(1);
        return true;
      }
      if (mapId === 6 || mapId === 27) {
        if (!ctx.vars.boxOpen) {
          ctx.play('snd_e12');
          ctx.openPopup(3);
          return true;
        }
        if (ctx.items[1] && ctx.items[1].state === 0) {
          ctx.pickupItem(1);
          return true;
        }
        return true;
      }
      if (mapId === 7) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      var direct = { 20: 2, 21: 5, 22: 8, 23: 10, 24: 9, 25: 4, 26: 7 };
      if (direct[mapId]) {
        var iid = direct[mapId];
        if (ctx.items[iid] && ctx.items[iid].state === 0) {
          ctx.pickupItem(iid);
          return true;
        }
      }
      return false;
    },
    popups: {
      // Popup 0: 5-Gem Cross Rotating Quadrant Door Puzzle (CH5S2R1P0_ObjPos + ObjPos2)
      0: {
        bg: 'Game/Chapter5/S2/R1/c5_s2_puzzle_1.png',
        init: function (ctx, pop) {
          if (!ctx.unlocked) { ctx.vars.gemGrid = s52MakeInitialGrid(); }
          ctx.addPopupSprite('cover', 'Game/Chapter5/S2/R1/c5_s2_puzzle_2.png', 124, 11, { vis: !ctx.vars.pendantIn, z: 5 });
          ctx.addPopupSprite('pend', 'Game/Chapter5/S2/R1/c5_s2_puzzle_3.png', 11, 0, { vis: ctx.vars.pendantIn && !ctx.unlocked, z: 2 });
          ctx.addPopupSprite('pendLit', 'Game/Chapter5/S2/R1/c5_s2_puzzle_4.png', 11, 0, { vis: ctx.unlocked, z: 3 });
          var piv = [[230, 266], [372, 266], [230, 126], [372, 126]];
          for (var p = 0; p < 4; p++) {
            ctx.addPopupSprite('piv_' + p, 'Game/Chapter5/S2/R1/c5_s2_puzzle_5.png', piv[p][0], piv[p][1], { ax: 0.5, ay: 0.5, vis: ctx.vars.pendantIn, z: 3 });
          }
          for (var i = 0; i < 25; i++) {
            var r = Math.floor(i / 5), col = i % 5;
            if ((r === 1 || r === 3) && (col === 1 || col === 3)) continue; // pivot holes
            var gImg = ctx.vars.gemGrid[i] === 1 ? 'c5_s2_puzzle_7.png' : 'c5_s2_puzzle_6.png';
            ctx.addPopupSprite('gem_' + i, 'Game/Chapter5/S2/R1/' + gImg, S52_CELL_X[col], S52_CELL_Y[r], {
              vis: ctx.vars.pendantIn, z: 4
            });
          }
          ctx.addPopupSprite('solved', 'Game/Chapter5/S2/R1/c5_s2_puzzle_8.png', 0, 0, { vis: ctx.unlocked, z: 6 });
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          if (!ctx.vars.pendantIn) {
            if (ctx.isEquipped(1)) {
              ctx.vars.pendantIn = true;
              ctx.useItem(1);
              ctx.setVis(0, false);
              ctx.setVis(1, true);
              pop.get('cover').vis = false;
              pop.get('pend').vis = true;
              for (var p = 0; p < 4; p++) pop.get('piv_' + p).vis = true;
              for (var i = 0; i < 25; i++) {
                var sp = pop.get('gem_' + i);
                if (sp) {
                  sp.imgPath = 'Game/Chapter5/S2/R1/' + (ctx.vars.gemGrid[i] === 1 ? 'c5_s2_puzzle_7.png' : 'c5_s2_puzzle_6.png');
                  sp.img = DR.getImg(sp.imgPath);
                  sp.vis = true;
                }
              }
              ctx.play('snd_s43_02');
            }
            return;
          }
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 4) {
            // Opposite corners rotate together, as in Box_PlacePosNum.
            var clockwise = pm === 1 || pm === 4;
            s52RotateRing(ctx.vars.gemGrid, pm - 1, clockwise);
            var pivot = pop.get('piv_' + (pm - 1));
            ctx.tween(pivot, { rot: pivot.rot + (clockwise ? 90 : -90) }, 0.2);
            ctx.play('snd_s52_02');
            for (var i = 0; i < 25; i++) {
              var sp = pop.get('gem_' + i);
              if (sp) {
                sp.imgPath = 'Game/Chapter5/S2/R1/' + (ctx.vars.gemGrid[i] === 1 ? 'c5_s2_puzzle_7.png' : 'c5_s2_puzzle_6.png');
                sp.img = DR.getImg(sp.imgPath);
              }
            }
            var g = ctx.vars.gemGrid;
            if (g[7] && g[11] && g[12] && g[13] && g[17]) {
              ctx.unlocked = true;
              pop.get('pend').vis = false;
              pop.get('pendLit').vis = true;
              pop.get('solved').vis = true;
              ctx.play('snd_e03');
              ctx.after(0.8, function () { ctx.closePopup(); });
            }
          }
        }
      },
      1: {
        bg: 'Game/Chapter5/S2/R1/c5_s2_fireplace2_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('out', 'Game/Chapter5/S2/R1/c5_s2_fireplace2_2.png', 0, 0, {
            vis: ctx.vars.fireOut, w: 600, h: 400, z: 2
          });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.fireOut && ctx.isEquipped(3)) {
            ctx.vars.fireOut = true;
            ctx.useItem(3);
            ctx.setVis(10, false);
            pop.sprites[0].vis = true;
            ctx.play('snd_s47_01');
          } else {
            ctx.closePopup();
          }
        }
      },
      // Popup 3: Fireplace Box 4-Digit Lock (Answer: 3795)
      3: {
        bg: 'Game/Chapter5/S2/R1/c5_s2_box2.png',
        init: function (ctx) {
          var pos = [[214, 274], [376, 218], [268, 162], [322, 106]];
          for (var i = 0; i < 4; i++) {
            var d = ctx.vars.boxDigits[i];
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S6/R1/notebook_' + (d === 0 ? 10 : d) + '.png', pos[i][0], pos[i][1], { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.boxOpen) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 4) {
            var idx = pm - 1;
            ctx.vars.boxDigits[idx] = (ctx.vars.boxDigits[idx] + 1) % 10;
            var d = ctx.vars.boxDigits[idx];
            var sp = pop.sprites[idx];
            sp.imgPath = 'Game/Chapter3/S6/R1/notebook_' + (d === 0 ? 10 : d) + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s22_02');
            if (ctx.vars.boxDigits.join('') === '3795') {
              ctx.vars.boxOpen = true;
              ctx.setVis(3, false);
              ctx.setVis(4, true);
              ctx.play('snd_e03');
              ctx.after(0.7, function () {
                ctx.play('snd_s31_01');
                ctx.closePopup();
              });
            }
          }
        }
      },
      4: { bg: 'Game/Chapter5/S2/R1/c5_s2_frame.png', onTap: function (ctx) { ctx.closePopup(); } }
    }
  });

  // =========================================================================
  // Stage 5-3 (Ch5Stage3Layer): Stained Glass, Ruby Mask & 4x4 Lights-Out
  // 1. Drawer -> acid(3) -> melt chandelier(mapId 7) -> statue(2) -> div -> spade key(9).
  // 2. Eagle claw(Popup 3) -> scissor1(4); quilt -> clay doll(5) -> div -> scissor2(10); combine -> Scissors(11).
  // 3. Mannequin(Popup 4) + Scissors -> heart(13); combine 9+13 -> Ruby(15).
  // 4. Bed pillar(Popup 2) -> key(18) -> unlock door cover -> take Mask(17); combine 15+17 -> Ruby Mask(16).
  // 5. Place Ruby Mask(16) on window(Popup 6) -> carpet projects [7,3,0,4] (Popup 5).
  // 6. Box under bed(Popup 1): enter [7,3,0,4] -> Wand(1) -> div -> Wand Head(7).
  // 7. Door Puzzle(Popup 0): insert Wand Head(7) -> toggle 4x4 row+col lights-out until all 16 red!
  // =========================================================================
  var S53_INIT_GRID = [
    1, 0, 0, 0,
    0, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0
  ];
  var S53_CELL_POS = [
    [92,282],[164,282],[235,282],[307,282],
    [92,205],[164,205],[235,205],[307,205],
    [92,129],[164,129],[235,129],[307,129],
    [92,52], [164,52], [235,52], [307,52]
  ];

  function s53MakeGrid() {
    // CH5S3R1P0_AnswerArray, omitting unused slot zero.
    return [1,0,0,0, 0,0,0,0, 0,1,0,0, 0,0,1,0];
  }

  DR.registerStage('5-3', {
    init: function (ctx) {
      ctx.vars.drawerOpen = false;
      ctx.vars.quiltOpen = false;
      ctx.vars.chandelierDown = false;
      ctx.vars.pillarStep = 0;
      ctx.vars.mannequinCut = false;
      ctx.vars.doorCoverOpen = false;
      ctx.vars.maskPlaced = false;
      ctx.vars.boxOpen = false;
      ctx.vars.boxSyms = [0, 0, 0, 0];
      ctx.vars.wandIn = false;
      ctx.vars.grid = s53MakeGrid();
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1 || mapId === 11 || mapId === 21) {
        if (!ctx.vars.doorCoverOpen) {
          if (ctx.isEquipped(18)) {
            ctx.vars.doorCoverOpen = true;
            ctx.useItem(18);
            ctx.setVis(0, true);
            ctx.setVis(2, true);
            ctx.play('snd_e03');
          } else {
            ctx.play('snd_s52_03');
          }
          return true;
        }
        if (ctx.items[17] && ctx.items[17].state === 0) {
          ctx.pickupItem(17);
          return true;
        }
        if (!ctx.unlocked) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          // Hide closed-door outer cover (objs[0]) and puzzle plaques (objs[2], objs[3]) when door swings open (objs[1])
          ctx.setVis(0, false);
          ctx.setVis(2, false);
          ctx.setVis(3, false);
          ctx.setVis(1, true);
          ctx.play('snd_s52_03');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2 || mapId === 24) {
        if (!ctx.vars.boxOpen) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
        if (ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
        return true;
      }
      if (mapId === 3 || mapId === 22) {
        if (!ctx.vars.drawerOpen) {
          ctx.vars.drawerOpen = true;
          ctx.setVis(8, false);
          ctx.setVis(9, true);
          ctx.play('snd_s55_03');
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 4 || mapId === 23) {
        if (!ctx.vars.quiltOpen) {
          ctx.vars.quiltOpen = true;
          ctx.setVis(13, true);
          ctx.play('snd_s34_01');
          return true;
        }
        if (ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
        return true;
      }
      if (mapId === 5) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 6) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 7 || mapId === 20) {
        if (!ctx.vars.chandelierDown) {
          if (ctx.isEquipped(3)) {
            ctx.vars.chandelierDown = true;
            ctx.useItem(3);
            ctx.setVis(6, false);
            ctx.setVis(7, true);
            ctx.play('snd_s53_01');
            ctx.after(0.4, function () { ctx.play('snd_s53_02'); });
          }
          return true;
        }
        if (ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
        return true;
      }
      if (mapId === 8) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 9) { ctx.play('snd_e12'); ctx.openPopup(6); return true; }
      if (mapId === 10) {
        if (ctx.vars.maskPlaced) { ctx.play('snd_e12'); ctx.openPopup(5); }
        return true;
      }
      return false;
    },
    popups: {
      // Popup 0: 4x4 Row+Col Lights-Out Door Puzzle
      0: {
        bg: 'Game/Chapter5/S3/R1/c5_s3_puzzle_1.png',
        init: function (ctx) {
          if (!ctx.unlocked) { ctx.vars.grid = s53MakeGrid(); }
          ctx.addPopupSprite('cover', 'Game/Chapter5/S3/R1/c5_s3_puzzle_2.png', 76, 36, { vis: !ctx.vars.wandIn, z: 2 });
          ctx.addPopupSprite('wand', 'Game/Chapter5/S3/R1/c5_s3_puzzle_wand_1.png', 428, 135, { vis: ctx.vars.wandIn && !ctx.unlocked, z: 2 });
          ctx.addPopupSprite('wandLit', 'Game/Chapter5/S3/R1/c5_s3_puzzle_wand_2.png', 428, 135, { vis: ctx.unlocked, z: 3 });
          for (var i = 0; i < 16; i++) {
            var img = ctx.vars.grid[i] ? 'c5_s3_puzzle_button_1.png' : 'c5_s3_puzzle_button_2.png';
            ctx.addPopupSprite('c_' + i, 'Game/Chapter5/S3/R1/' + img, S53_CELL_POS[i][0], S53_CELL_POS[i][1], {
              vis: ctx.vars.wandIn, z: 3
            });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          var pm = ctx.popupMapAt(px, py);
          if (!ctx.vars.wandIn) {
            if (ctx.isEquipped(7)) {
              ctx.vars.wandIn = true;
              ctx.useItem(7);
              pop.get('cover').vis = false;
              pop.get('wand').vis = true;
              for (var i = 0; i < 16; i++) pop.get('c_' + i).vis = true;
              ctx.play('snd_s43_02');
            }
            return;
          }
          if (pm >= 1 && pm <= 16) {
            var idx = pm - 1;
            var r = Math.floor(idx / 4), c = idx % 4;
            for (var k = 0; k < 4; k++) {
              ctx.vars.grid[r * 4 + k] ^= 1;
              ctx.vars.grid[k * 4 + c] ^= 1;
            }
            ctx.vars.grid[r * 4 + c] ^= 1;
            ctx.play('snd_s26_01');
            var allRed = true;
            for (var i = 0; i < 16; i++) {
              var sp = pop.get('c_' + i);
              sp.imgPath = 'Game/Chapter5/S3/R1/' + (ctx.vars.grid[i] ? 'c5_s3_puzzle_button_1.png' : 'c5_s3_puzzle_button_2.png');
              sp.img = DR.getImg(sp.imgPath);
              if (!ctx.vars.grid[i]) allRed = false;
            }
            if (allRed) {
              ctx.unlocked = true;
              ctx.setVis(2, false);
              ctx.setVis(3, true);
              pop.get('wand').vis = false;
              pop.get('wandLit').vis = true;
              ctx.play('snd_e03');
              ctx.after(0.8, function () { ctx.closePopup(); });
            }
          }
        }
      },
      // Popup 1: 4-Symbol Bedside Box (Answer: [7, 3, 0, 4])
      1: {
        bg: 'Game/Chapter5/S3/R1/c5_s3_box2.png',
        init: function (ctx) {
          var xs = [28, 169, 313, 455];
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('s_' + i, 'Game/Chapter5/S3/R1/c5_s3_box2_' + ctx.vars.boxSyms[i] + '.png', xs[i], 131, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.boxOpen) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 4) {
            var idx = pm - 1;
            ctx.vars.boxSyms[idx] = (ctx.vars.boxSyms[idx] + 1) % 10;
            var sp = pop.sprites[idx];
            sp.imgPath = 'Game/Chapter5/S3/R1/c5_s3_box2_' + ctx.vars.boxSyms[idx] + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s26_01');
            if (ctx.vars.boxSyms.join(',') === '7,3,0,4') {
              ctx.vars.boxOpen = true;
              ctx.setVis(4, false);
              ctx.setVis(5, true);
              ctx.play('snd_e03');
              ctx.after(0.7, function () {
                ctx.play('snd_s31_01');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 2: Bed Pillar Twist (frames 2->3->4->5 at exact 142,82) -> Key (item 18)
      2: {
        bg: 'Game/Chapter5/S3/R1/c5_s3_pillar1_1.png',
        init: function (ctx) {
          var frame = Math.min(5, ctx.vars.pillarStep + 2);
          ctx.addPopupSprite('pillar', 'Game/Chapter5/S3/R1/c5_s3_pillar1_' + frame + '.png', 142, 82, { z: 2 });
          ctx.addPopupSprite('key', 'Game/Chapter5/S3/R1/c5_s3_pillar1_key.png', 142, 82, {
            vis: ctx.vars.pillarStep >= 3 && ctx.items[18] && ctx.items[18].state === 0, z: 3
          });
        },
        onTap: function (ctx, pop) {
          if (ctx.vars.pillarStep < 3) {
            ctx.vars.pillarStep++;
            var frame = Math.min(5, ctx.vars.pillarStep + 2);
            var sp = pop.get('pillar');
            sp.imgPath = 'Game/Chapter5/S3/R1/c5_s3_pillar1_' + frame + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s26_01');
            if (ctx.vars.pillarStep === 3) {
              ctx.setVis(12, true);
              pop.get('key').vis = (ctx.items[18] && ctx.items[18].state === 0);
            }
            return;
          }
          if (ctx.items[18] && ctx.items[18].state === 0) {
            ctx.pickupItem(18);
            pop.get('key').vis = false;
            ctx.after(0.5, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 3: Eagle Claw -> Scissor Half (item 4)
      3: {
        bg: 'Game/Chapter5/S3/R1/c5_s3_eagle2.png',
        init: function (ctx) {
          ctx.addPopupSprite('sc', 'Game/Chapter5/S3/R1/c5_s3_eagle2_scissors_2.png', 170, 177, {
            vis: ctx.items[4] && ctx.items[4].state === 0, z: 2
          });
        },
        onTap: function (ctx, pop) {
          if (ctx.items[4] && ctx.items[4].state === 0) {
            ctx.pickupItem(4);
            ctx.setVis(15, false);
            pop.sprites[0].vis = false;
            ctx.after(0.5, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 4: Mannequin -> cut with Scissors(11) -> Heart Model(13)
      4: {
        bg: 'Game/Chapter5/S3/R1/c5_s3_mannequin2_1.png',
        init: function (ctx) {
          var hasHeart = ctx.items[13] && ctx.items[13].state === 0;
          ctx.addPopupSprite('cloth', 'Game/Chapter5/S3/R1/c5_s3_mannequin2_2.png', 140, 45, { vis: !ctx.vars.mannequinCut, z: 3 });
          ctx.addPopupSprite('cut', 'Game/Chapter5/S3/R1/c5_s3_mannequin2_3.png', 140, 45, { vis: ctx.vars.mannequinCut, z: 3 });
          ctx.addPopupSprite('heart', 'Game/Chapter5/S3/R1/c5_s3_mannequin2_heart.png', 140, 45, {
            vis: hasHeart, z: 2
          });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.mannequinCut) {
            if (ctx.isEquipped(11)) {
              ctx.vars.mannequinCut = true;
              ctx.setVis(10, false);
              ctx.setVis(11, true);
              pop.get('cloth').vis = false;
              pop.get('cut').vis = true;
              ctx.play('snd_s34_05');
            }
            return;
          }
          if (ctx.items[13] && ctx.items[13].state === 0) {
            ctx.pickupItem(13);
            pop.get('heart').vis = false;
            ctx.after(0.5, function () { ctx.closePopup(); });
          }
        }
      },
      5: { bg: 'Game/Chapter5/S3/R1/c5_s3_carpet.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 6: Stained Glass Window -> place Ruby Mask(16)
      6: {
        bg: 'Game/Chapter5/S3/R1/c5_s3_window1_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('mask', 'Game/Chapter5/S3/R1/c5_s3_window1_2.png', 223, 0, {
            vis: ctx.vars.maskPlaced, z: 2
          });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.maskPlaced && ctx.isEquipped(16)) {
            ctx.vars.maskPlaced = true;
            ctx.useItem(16);
            ctx.setVis(14, true);
            pop.sprites[0].vis = true;
            ctx.play('snd_s34_02');
            ctx.after(0.7, function () { ctx.closePopup(); });
          } else {
            ctx.closePopup();
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 5-4 (Ch5Stage4Layer): Chess Salon — Harp, Safe Zone X57X1X32 & 5x5 Flip
  // 1. Feed bear fish(9) -> bear drawer -> Queen(3); kettle(8)->div->Bishop(10); carpet->Knight(2); pot->King(6).
  // 2. Pluck Harp (Popup 2): [5,1,4,2,5,3] -> Key(7) -> drawer -> scroll(4) & Rook(5).
  // 3. Chest (Popup 1): enter X 5 7 X 1 X 3 2 ([0,5,7,0,1,0,3,2]) -> Short Sword(1) -> div -> Blade(12).
  // 4. Door Puzzle (Popup 0): insert Blade(12) -> 5x5 Lights-Out in <= 9 moves -> unlock & escape!
  // =========================================================================
  var S54_HARP_ANS = [5, 1, 4, 2, 5, 3];
  var S54_BOX_ANS = [0, 5, 7, 0, 1, 0, 3, 2]; // 0 = X (crossed swords)
  var S54_CELL_POS = [];
  var S54_CELL_X = [174, 240, 305, 371, 436];
  var S54_CELL_Y = [297, 232, 167, 102, 38];
  for (var _r = 0; _r < 5; _r++) {
    for (var _c = 0; _c < 5; _c++) {
      S54_CELL_POS.push([S54_CELL_X[_c], S54_CELL_Y[_r]]);
    }
  }
  function s54FlipCross(g, r, c) {
    var d = [[0,0],[-1,0],[1,0],[0,-1],[0,1]];
    for (var i = 0; i < d.length; i++) {
      var nr = r + d[i][0], nc = c + d[i][1];
      if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) g[nr * 5 + nc] ^= 1;
    }
  }
  function s54MakeBoard() {
    // CH5S4R1P0_AnswerArray, omitting unused slot zero.
    return [0,0,1,0,1, 1,1,0,0,0, 0,1,0,0,0, 1,0,0,1,0, 0,1,1,0,1];
  }

  DR.registerStage('5-4', {
    init: function (ctx) {
      ctx.vars.carpetOpen = false;
      ctx.vars.bearFed = false;
      ctx.vars.draw1Open = false;
      ctx.vars.draw2Open = false;
      ctx.vars.harpDone = false;
      ctx.vars.harpSeq = [];
      ctx.vars.boxOpen = false;
      ctx.vars.boxVals = [0, 0, 0, 0, 0, 0, 0, 0];
      ctx.vars.swordIn = false;
      ctx.vars.grid = s54MakeBoard();
      ctx.vars.movesLeft = 9;
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1 || mapId === 2) {
        if (!ctx.unlocked) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          ctx.setVis(0, false); ctx.setVis(1, false); ctx.setVis(2, true);
          ctx.play('snd_s52_03');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 3 || mapId === 20) {
        if (!ctx.vars.carpetOpen) { ctx.vars.carpetOpen = true; ctx.setVis(5, true); ctx.play('snd_s34_01'); return true; }
        if (ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
        return true;
      }
      if (mapId === 4 || mapId === 21) {
        if (!ctx.vars.draw2Open) {
          if (ctx.isEquipped(7)) {
            ctx.vars.draw2Open = true;
            ctx.useItem(7);
            ctx.setVis(7, true);
            ctx.play('snd_s4_01');
          }
          return true;
        }
        if (ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
        if (ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
        return true;
      }
      if (mapId === 5 || mapId === 22) {
        if (!ctx.vars.draw1Open) {
          if (ctx.vars.bearFed) {
            ctx.vars.draw1Open = true;
            ctx.setVis(6, true);
            ctx.play('snd_s4_01');
          }
          return true;
        }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 6 || mapId === 23) {
        if (!ctx.vars.boxOpen) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
        if (ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
        return true;
      }
      if (mapId === 7) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
      if (mapId === 8) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 9 || mapId === 25) {
        if (ctx.vars.harpDone && ctx.items[7] && ctx.items[7].state === 0) { ctx.pickupItem(7); return true; }
        ctx.play('snd_e12');
        ctx.openPopup(3);
        return true;
      }
      if (mapId === 10) {
        if (!ctx.vars.bearFed && ctx.isEquipped(9)) {
          ctx.vars.bearFed = true;
          ctx.useItem(9);
          ctx.setVis(10, true);
          ctx.play('snd_s35_02');
        }
        return true;
      }
      if (mapId === 11) { ctx.play('snd_e12'); ctx.openPopup(5); return true; }
      var direct = { 24: 8, 26: 9, 27: 6 };
      if (direct[mapId]) {
        var iid = direct[mapId];
        if (ctx.items[iid] && ctx.items[iid].state === 0) { ctx.pickupItem(iid); return true; }
      }
      return false;
    },
    popups: {
      // Popup 0: 5x5 9-Click Cross-Flip Door Puzzle (CH5S4R1P0_ObjPos1 & ObjPos2)
      0: {
        bg: 'Game/Chapter5/S4/R1/c5_s4_popup1_0.png',
        init: function (ctx) {
          if (!ctx.unlocked) { ctx.vars.grid = s54MakeBoard(); ctx.vars.movesLeft = 9; }
          ctx.addPopupSprite('sw', 'Game/Chapter5/S4/R1/c5_s4_popup1_3.png', 0, 137, { vis: ctx.vars.swordIn && !ctx.unlocked, z: 2 });
          ctx.addPopupSprite('swLit', 'Game/Chapter5/S4/R1/c5_s4_popup1_4.png', 0, 137, { vis: ctx.unlocked, z: 3 });
          for (var i = 0; i < 25; i++) {
            ctx.addPopupSprite('g_' + i, 'Game/Chapter5/S4/R1/c5_s4_popup1_2.png', S54_CELL_POS[i][0], S54_CELL_POS[i][1], {
              vis: ctx.vars.swordIn && ctx.vars.grid[i] === 1, z: 3
            });
          }
          for (var m = 0; m < 9; m++) {
            ctx.addPopupSprite('pip_' + m, 'Game/Chapter5/S4/R1/c5_s4_popup1_1.png', 520, 340 - m * 40, {
              vis: ctx.vars.swordIn && m < ctx.vars.movesLeft, z: 3
            });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked || ctx.vars.movesLeft === 0) return;
          var pm = ctx.popupMapAt(px, py);
          if (!ctx.vars.swordIn) {
            if (ctx.isEquipped(12)) {
              ctx.vars.swordIn = true;
              ctx.useItem(12);
              pop.get('sw').vis = true;
              for (var i = 0; i < 25; i++) pop.get('g_' + i).vis = ctx.vars.grid[i] === 1;
              for (var m = 0; m < 9; m++) pop.get('pip_' + m).vis = m < ctx.vars.movesLeft;
              ctx.play('snd_s43_02');
            }
            return;
          }
          if (pm >= 1 && pm <= 25) {
            var idx = pm - 1;
            s54FlipCross(ctx.vars.grid, Math.floor(idx / 5), idx % 5);
            ctx.vars.movesLeft--;
            ctx.play('snd_s26_01');
            var allOpen = true;
            for (var i = 0; i < 25; i++) {
              pop.get('g_' + i).vis = ctx.vars.grid[i] === 1;
              if (!ctx.vars.grid[i]) allOpen = false;
            }
            for (var m = 0; m < 9; m++) pop.get('pip_' + m).vis = m < ctx.vars.movesLeft;
            if (allOpen) {
              ctx.unlocked = true;
              pop.get('sw').vis = false;
              pop.get('swLit').vis = true;
              ctx.play('snd_e03');
              ctx.after(0.8, function () { ctx.closePopup(); });
            } else if (ctx.vars.movesLeft <= 0) {
              ctx.play('snd_s54_06');
              for (var n = 0; n < 25; n++) pop.get('g_' + n).vis = false;
              ctx.after(1, function () {
                if (ctx.getPopup() !== pop) return;
                ctx.vars.grid = s54MakeBoard();
                ctx.vars.movesLeft = 9;
                for (var i = 0; i < 25; i++) pop.get('g_' + i).vis = ctx.vars.grid[i] === 1;
                for (var m = 0; m < 9; m++) pop.get('pip_' + m).vis = true;
              });
            }
          }
        }
      },
      // Popup 1: Chess Safe Zone Chest (CH5S4R1P3_ObjPos1 for backplate popup3_1, ObjPos2 for 112x93 digits/X; Answer: X 5 7 X 1 X 3 2)
      1: {
        bg: 'Game/Chapter5/S4/R1/c5_s4_popup3_0.png',
        init: function (ctx) {
          var bgXs = [4, 78, 153, 227, 302, 376, 451, 525];
          var digXs = [-15, 58, 133, 208, 282, 356, 431, 505];
          for (var i = 0; i < 8; i++) {
            ctx.addPopupSprite('bg_' + i, 'Game/Chapter5/S4/R1/c5_s4_popup3_1.png', bgXs[i], 185, { vis: false, z: 1.5 });
            var v = ctx.vars.boxVals[i];
            var path = v === 0 ? 'Game/Chapter5/S4/R1/c5_s4_popup3_2.png' : ('Game/Chapter3/S4/R1/c3_s4_password_' + v + '.png');
            ctx.addPopupSprite('b_' + i, path, digXs[i], 185, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.boxOpen) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 8) {
            var idx = pm - 1;
            var bgSp = pop.get('bg_' + idx);
            if (bgSp) {
              bgSp.vis = true;
              ctx.after(0.12, function () { if (bgSp) bgSp.vis = false; });
            }
            ctx.vars.boxVals[idx] = (ctx.vars.boxVals[idx] + 1) % 10;
            var v = ctx.vars.boxVals[idx];
            var sp = pop.get('b_' + idx);
            sp.imgPath = v === 0 ? 'Game/Chapter5/S4/R1/c5_s4_popup3_2.png' : ('Game/Chapter3/S4/R1/c3_s4_password_' + v + '.png');
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s26_01');
            if (ctx.vars.boxVals.join(',') === S54_BOX_ANS.join(',')) {
              ctx.vars.boxOpen = true;
              ctx.setVis(3, false);
              ctx.setVis(4, true);
              ctx.play('snd_e03');
              ctx.after(0.7, function () {
                ctx.play('snd_s31_01');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 2: 5-String Harp (Answer: 5, 1, 4, 2, 5, 3; CH5S4R1P5_ObjPos)
      2: {
        bg: 'Game/Chapter5/S4/R1/c5_s4_popup5_0.png',
        init: function (ctx) {
          ctx.vars.harpSeq = [];
          var hx = [125, 195, 265, 335, 405];
          for (var i = 0; i < 5; i++) {
            ctx.addPopupSprite('hs_' + (i + 1), 'Game/Chapter5/S4/R1/c5_s4_popup5_1_1.png', hx[i], 0, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.harpDone) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 5) {
            var hSnds = ['snd_s54_01','snd_s54_02','snd_s54_03','snd_s54_04','snd_s54_05'];
            ctx.play(hSnds[pm - 1]);
            var hsp = pop.get('hs_' + pm);
            if (hsp) {
              var strike = hsp.strike = (hsp.strike || 0) + 1;
              function frame(n) {
                if (strike !== hsp.strike) return;
                hsp.imgPath = 'Game/Chapter5/S4/R1/c5_s4_popup5_1_' + n + '.png';
                hsp.img = DR.getImg(hsp.imgPath);
              }
              frame(2);
              ctx.after(0.4, function () { frame(3); });
              ctx.after(0.8, function () { frame(4); });
            }
            ctx.vars.harpSeq.push(pm);
            if (ctx.vars.harpSeq.length > 6) ctx.vars.harpSeq.shift();
            if (ctx.vars.harpSeq.length === 6 && ctx.vars.harpSeq.join(',') === S54_HARP_ANS.join(',')) {
              ctx.vars.harpDone = true;
              ctx.setVis(8, false);
              ctx.setVis(9, true);
              ctx.play('snd_s31_01');
              ctx.after(0.7, function () { ctx.closePopup(); });
            }
          }
        }
      },
      // Popup 3: Harp Melody Clue Painting (c5_s4_popup2_0.png)
      3: { bg: 'Game/Chapter5/S4/R1/c5_s4_popup2_0.png', onTap: function (ctx) { ctx.closePopup(); } },
      4: { bg: 'Game/Chapter5/S4/R1/c5_s4_popup4_0.png', onTap: function (ctx) { ctx.closePopup(); } },
      5: { bg: 'Game/Chapter5/S4/R1/c5_s4_popup6_0.png', onTap: function (ctx) { ctx.closePopup(); } }
    }
  });

  // =========================================================================
  // Stage 5-5 (Ch5Stage5Layer): Observatory — 6479, 4 Zodiac Plaques & 4x4 Shift
  // 1. Collect 4 memos (items 2,4,5,6); telescope(Popup 5) -> 6479.
  // 2. Drawer(Popup 1): enter 6479 -> wood bundle(3) -> div -> 8 zodiac plaques(7..14).
  // 3. Chest(Popup 2): place Aqu(7), Ari(8), Lib(11), Tau(13) -> Book(1).
  // 4. Bookshelf(Popup 0): insert Book(1) -> unlocks 4x4 row/col shift puzzle (Popup 6)!
  //    Align 16 pieces to 1..16 -> unlocks secret door & escape!
  // =========================================================================
  var S55_ZODIAC_ANS = [7, 8, 11, 13]; // Aqu, Ari, Lib, Tau
  var S55_TILE_POS = [
    [282,250],[340,250],[398,250],[456,250],
    [282,182],[340,182],[398,182],[456,182],
    [282,114],[340,114],[398,114],[456,114],
    [282,46], [340,46], [398,46], [456,46]
  ];
  function s55ShiftCol(arr, col) {
    // Top arrows shift the column up. Right arrows shift the row right.
    var tmp = arr[col];
    arr[col] = arr[4 + col];
    arr[4 + col] = arr[8 + col];
    arr[8 + col] = arr[12 + col];
    arr[12 + col] = tmp;
  }
  function s55ShiftRow(arr, row) {
    var base = row * 4;
    var tmp = arr[base + 3];
    arr[base + 3] = arr[base + 2];
    arr[base + 2] = arr[base + 1];
    arr[base + 1] = arr[base];
    arr[base] = tmp;
  }
  function s55MakeInitialTiles() {
    // CH5S5R1P6_3_ObjPos, copied at 0x35f014.
    return [9,10,7,11, 13,14,1,16, 12,4,15,3, 8,5,6,2];
  }

  DR.registerStage('5-5', {
    init: function (ctx) {
      ctx.vars.bookOpen = false;
      ctx.vars.chairOpen = false;
      ctx.vars.helmetOpen = false;
      ctx.vars.drawerOpen = false;
      ctx.vars.drawerDigits = [0, 0, 0, 0];
      ctx.vars.boxSlots = [0, 0, 0, 0];
      ctx.vars.boxOpen = false;
      ctx.vars.bookPlaced = false;
      ctx.vars.tiles = s55MakeInitialTiles();
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1 || mapId === 7 || mapId === 11) {
        if (!ctx.vars.bookPlaced) {
          ctx.play('snd_e12');
          ctx.openPopup(0);
          return true;
        }
        if (!ctx.unlocked) {
          ctx.play('snd_e12');
          ctx.openPopup(6);
          return true;
        }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          // Hide closed bookshelf puzzle desk (objs[2], objs[3]) and show open secret passage (objs[1])
          ctx.setVis(0, false);
          ctx.setVis(2, false);
          ctx.setVis(3, false);
          ctx.setVis(1, true);
          ctx.play('snd_s55_05');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 2 || mapId === 20) {
        if (!ctx.vars.bookOpen) { ctx.vars.bookOpen = true; ctx.setVis(6, false); ctx.setVis(7, true); ctx.play('snd_s55_01'); return true; }
        if (ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
        return true;
      }
      if (mapId === 3 || mapId === 21) {
        if (!ctx.vars.chairOpen) { ctx.vars.chairOpen = true; ctx.setVis(12, false); ctx.setVis(13, true); ctx.play('snd_s51_11'); return true; }
        if (ctx.items[5] && ctx.items[5].state === 0) { ctx.pickupItem(5); return true; }
        return true;
      }
      if (mapId === 4 || mapId === 22) {
        if (!ctx.vars.drawerOpen) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
        if (ctx.items[3] && ctx.items[3].state === 0) { ctx.pickupItem(3); return true; }
        return true;
      }
      if (mapId === 5 || mapId === 23) {
        if (!ctx.vars.helmetOpen) { ctx.vars.helmetOpen = true; ctx.setVis(8, false); ctx.setVis(9, true); ctx.play('snd_s55_02'); return true; }
        if (ctx.items[4] && ctx.items[4].state === 0) { ctx.pickupItem(4); return true; }
        return true;
      }
      if (mapId === 6 || mapId === 24) {
        if (!ctx.vars.boxOpen) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
        if (ctx.items[1] && ctx.items[1].state === 0) { ctx.pickupItem(1); return true; }
        return true;
      }
      if (mapId === 8) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
      if (mapId === 9) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 10) { ctx.play('snd_e12'); ctx.openPopup(5); return true; }
      if (mapId === 25 && ctx.items[6] && ctx.items[6].state === 0) { ctx.pickupItem(6); return true; }
      return false;
    },
    popups: {
      // Popup 0: Bookshelf (insert Book item 1)
      0: {
        bg: 'Game/Chapter5/S5/R1/c5_s5_bookcase_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('bk', 'Game/Chapter5/S5/R1/c5_s5_bookcase_2.png', 182, 98, { vis: ctx.vars.bookPlaced, z: 2 });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.bookPlaced && ctx.isEquipped(1)) {
            ctx.vars.bookPlaced = true;
            ctx.useItem(1);
            ctx.setVis(3, true);
            ctx.setVis(2, true);
            pop.sprites[0].vis = true;
            ctx.play('snd_s43_02');
            ctx.after(0.6, function () {
              ctx.play('snd_s21_02');
              ctx.closePopup();
            });
          } else {
            ctx.closePopup();
          }
        }
      },
      // Popup 1: Star Drawer (Answer: 6479)
      1: {
        bg: 'Game/Chapter5/S5/R1/c5_s5_drawer2.png',
        init: function (ctx) {
          var xs = [187, 252, 316, 379];
          for (var i = 0; i < 4; i++) {
            var d = ctx.vars.drawerDigits[i];
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S6/R1/notebook_' + (d === 0 ? 10 : d) + '.png', xs[i], 177, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.drawerOpen) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 4) {
            var idx = pm - 1;
            ctx.vars.drawerDigits[idx] = (ctx.vars.drawerDigits[idx] + 1) % 10;
            var d = ctx.vars.drawerDigits[idx];
            var sp = pop.sprites[idx];
            sp.imgPath = 'Game/Chapter3/S6/R1/notebook_' + (d === 0 ? 10 : d) + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s31_02');
            if (ctx.vars.drawerDigits.join('') === '6479') {
              ctx.vars.drawerOpen = true;
              ctx.setVis(10, false);
              ctx.setVis(11, true);
              ctx.play('snd_e03');
              ctx.after(0.7, function () {
                ctx.play('snd_s55_03');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 2: 4-Zodiac Treasure Chest (Aqu=7, Ari=8, Lib=11, Tau=13)
      2: {
        bg: 'Game/Chapter5/S5/R1/c5_s5_box2_1.png',
        init: function (ctx) {
          var xs = [18, 158, 300, 442];
          for (var i = 0; i < 4; i++) {
            var iid = ctx.vars.boxSlots[i];
            ctx.addPopupSprite('z_' + i, 'Game/Chapter5/S5/R1/c5_s5_box2_' + (iid || 7) + '.png', xs[i], 101, {
              vis: iid > 0, z: 2
            });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.boxOpen) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 4) {
            var slot = pm - 1;
            var eq = ctx.equipped;
            if (eq >= 7 && eq <= 14) {
              // Return previous plaque in this slot if any
              if (ctx.vars.boxSlots[slot] > 0) ctx.giveItem(ctx.vars.boxSlots[slot]);
              ctx.vars.boxSlots[slot] = eq;
              ctx.useItem(eq);
              var sp = pop.sprites[slot];
              sp.imgPath = 'Game/Chapter5/S5/R1/c5_s5_box2_' + eq + '.png';
              sp.img = DR.getImg(sp.imgPath);
              sp.vis = true;
              ctx.play('snd_s26_01');
              if (ctx.vars.boxSlots.join(',') === S55_ZODIAC_ANS.join(',')) {
                ctx.vars.boxOpen = true;
                ctx.setVis(4, false);
                ctx.setVis(5, true);
                ctx.play('snd_e03');
                ctx.after(0.7, function () {
                  ctx.play('snd_s31_01');
                  ctx.closePopup();
                });
              }
            } else if (ctx.vars.boxSlots[slot] > 0) {
              // Tap occupied slot empty-handed to take plaque back
              ctx.giveItem(ctx.vars.boxSlots[slot]);
              ctx.vars.boxSlots[slot] = 0;
              pop.sprites[slot].vis = false;
              ctx.play('snd_s26_01');
            }
          }
        }
      },
      3: { bg: 'Game/Chapter5/S5/R1/c5_s5_worldmap.png', onTap: function (ctx) { ctx.closePopup(); } },
      4: { bg: 'Game/Chapter5/S5/R1/c5_s5_poster.png', onTap: function (ctx) { ctx.closePopup(); } },
      5: { bg: 'Game/Chapter5/S5/R1/c5_s5_telescope.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 6: 4x4 Column/Row Shift Picture Puzzle
      6: {
        bg: 'Game/Chapter5/S5/R1/c5_s5_puzzle_1.png',
        init: function (ctx) {
          if (!ctx.unlocked) { ctx.vars.tiles = s55MakeInitialTiles(); }
          for (var i = 0; i < 16; i++) {
            var n = ctx.vars.tiles[i];
            ctx.addPopupSprite('t_' + i, 'Game/Chapter5/S5/R1/c5_s5_puzzle_piece_' + n + '.png', S55_TILE_POS[i][0], S55_TILE_POS[i][1], { z: 2 });
          }
          var colPos = [[282, 339], [342, 339], [401, 339], [460, 339]];
          var rowPos = [[536, 256], [536, 187], [536, 119], [536, 50]];
          for (var c = 0; c < 4; c++) {
            ctx.addPopupSprite('cb_' + c, 'Game/Chapter5/S5/R1/c5_s5_puzzle_2.png', colPos[c][0], colPos[c][1], { vis: false, z: 3 });
            ctx.addPopupSprite('rb_' + c, 'Game/Chapter5/S5/R1/c5_s5_puzzle_3.png', rowPos[c][0], rowPos[c][1], { vis: false, z: 3 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 8) {
            var bsp = pm <= 4 ? pop.get('cb_' + (pm - 1)) : pop.get('rb_' + (pm - 5));
            if (bsp) {
              bsp.vis = true;
              ctx.after(0.12, function () { if (bsp) bsp.vis = false; });
            }
            if (pm <= 4) s55ShiftCol(ctx.vars.tiles, pm - 1);
            else s55ShiftRow(ctx.vars.tiles, pm - 5);
            ctx.play('snd_s26_01');
            var ok = true;
            for (var i = 0; i < 16; i++) {
              var n = ctx.vars.tiles[i];
              var sp = pop.sprites[i];
              sp.imgPath = 'Game/Chapter5/S5/R1/c5_s5_puzzle_piece_' + n + '.png';
              sp.img = DR.getImg(sp.imgPath);
              if (n !== i + 1) ok = false;
            }
            if (ok) {
              ctx.unlocked = true;
              ctx.play('snd_e17');
              ctx.after(0.8, function () {
                ctx.play('snd_e03');
                ctx.closePopup();
              });
            }
          }
        }
      }
    }
  });

  // =========================================================================
  // Stage 5-6 (Ch5Stage6Layer — Bonus): Alchemy Lab — Philosopher's Stone & Gold Coin
  // 1. Flints (1+2 -> 24), Straw(3) in furnace -> ignite with flint(24).
  // 2. Combine beakers: Sun(4)+Ore(8)->17, Tree(5)+Mushroom(9)->19, Moon(6)+Fruit(7)->15.
  // 3. Boil in furnace (Popup 4): 17->18(Red), 19->20(Green), 15->16(Blue).
  // 4. Pour 18, 20, 16 into Cauldron (Popup 6), scoop with empty flask(14) -> Black Potion(21).
  // 5. Apply Red(18) & Blue(16) to Buffalo eyes (Popup 3) -> Philosopher's Stone(11).
  // 6. Combine 21+11 -> 22, boil in furnace -> Gold Potion(23).
  // 7. Box (Popup 2): enter 2035 -> Upper Mold(10).
  // 8. Lower Mold (Popup 1): pour Gold Potion(23) + Upper Mold(10) -> Molded Plate(12) -> div -> Gold Coin(25)!
  // 9. Door Puzzle (Popup 0): insert Gold Coin(25) -> solve 6x6 tile swap map -> open door & escape!
  // =========================================================================
  function s56MakeMapRots() {
    // Ch5Stage6Layer::init, 0x361c74: CH5S6P0_ARRAY[i] = i & 3.
    var r = new Array(36);
    for (var i = 0; i < r.length; i++) r[i] = i & 3;
    return r;
  }

  DR.registerStage('5-6', {
    init: function (ctx) {
      // Allow boiled potions (16=Blue, 18=Red, 20=Green) to be reused for both Cauldron and Buffalo eyes
      if (ctx.items[16]) ctx.items[16].keep = 1;
      if (ctx.items[18]) ctx.items[18].keep = 1;
      if (ctx.items[20]) ctx.items[20].keep = 1;
      ctx.vars.drawerOpen = false;
      ctx.vars.strawIn = false;
      ctx.vars.fireLit = false;
      ctx.vars.potColors = { sun: false, tree: false, moon: false };
      ctx.vars.blackScooped = false;
      ctx.vars.cowEyes = [0, 0]; // 18=Red(sun) left, 16=Blue(moon) right
      ctx.vars.cowOpen = false;
      ctx.vars.boxOpen = false;
      ctx.vars.boxDigits = [0, 0, 0, 0];
      ctx.vars.moldStep = 0; // 0=empty, 1=gold poured, 2=pressed -> take item 12
      ctx.vars.coinIn = false;
      ctx.vars.mapRots = s56MakeMapRots();
      ctx.vars.doorOpen = false;
    },
    onTap: function (ctx, rx, ry, mapId) {
      if (mapId === 1 || mapId === 2) {
        if (!ctx.unlocked) { ctx.play('snd_e12'); ctx.openPopup(0); return true; }
        if (!ctx.vars.doorOpen) {
          ctx.vars.doorOpen = true;
          // Hide closed-door map-lock plaques (objs[1], objs[2]) when exit door opens (objs[0])
          ctx.setVis(1, false);
          ctx.setVis(2, false);
          ctx.setVis(0, true);
          ctx.play('snd_s52_03');
        } else {
          ctx.clearStage();
        }
        return true;
      }
      if (mapId === 3) { ctx.play('snd_e12'); ctx.openPopup(1); return true; }
      if (mapId === 4 || mapId === 21) {
        if (!ctx.vars.drawerOpen) { ctx.vars.drawerOpen = true; ctx.setVis(3, true); ctx.play('snd_s4_01'); return true; }
        if (ctx.items[2] && ctx.items[2].state === 0) { ctx.pickupItem(2); return true; }
        return true;
      }
      if (mapId === 5 || mapId === 29) {
        if (!ctx.vars.boxOpen) { ctx.play('snd_e12'); ctx.openPopup(2); return true; }
        if (ctx.items[10] && ctx.items[10].state === 0) { ctx.pickupItem(10); return true; }
        return true;
      }
      if (mapId === 6 || mapId === 30) {
        if (!ctx.vars.cowOpen) { ctx.play('snd_e12'); ctx.openPopup(3); return true; }
        if (ctx.items[11] && ctx.items[11].state === 0) { ctx.pickupItem(11); return true; }
        return true;
      }
      if (mapId === 7) { ctx.play('snd_e12'); ctx.openPopup(4); return true; }
      if (mapId === 8) {
        if (!ctx.vars.strawIn && ctx.isEquipped(3)) {
          ctx.vars.strawIn = true; ctx.useItem(3); ctx.setVis(11, true); ctx.play('snd_s34_08'); return true;
        }
        if (ctx.vars.strawIn && !ctx.vars.fireLit && ctx.isEquipped(24)) {
          ctx.vars.fireLit = true; ctx.setVis(11, false); ctx.setVis(12, true);
          ctx.setVis(8, false); ctx.setVis(9, true);
          ctx.play('snd_s45_01'); return true;
        }
        return true;
      }
      if (mapId === 9) { ctx.play('snd_e12'); ctx.openPopup(5); return true; }
      if (mapId === 10) { ctx.play('snd_e12'); ctx.openPopup(6); return true; }
      var direct = { 20: 1, 22: 3, 23: 4, 24: 5, 25: 6, 26: 7, 27: 8, 28: 9, 31: 13, 32: 14 };
      if (direct[mapId]) {
        var iid = direct[mapId];
        if (ctx.items[iid] && ctx.items[iid].state === 0) { ctx.pickupItem(iid); return true; }
      }
      return false;
    },
    popups: {
      // Popup 0: 6x6 Gold Coin Door Rotating Tile Puzzle (CH5S6R1P0_ObjNum + 0x363700..0x363830)
      0: {
        bg: 'Game/Chapter5/S6/R1/c5_s6_door2_1.png',
        init: function (ctx, pop) {
          ctx.addPopupSprite('cover', 'Game/Chapter5/S6/R1/c5_s6_door2_2.png', 2, 16, { vis: !ctx.vars.coinIn, z: 5 });
          ctx.addPopupSprite('coin', 'Game/Chapter5/S6/R1/c5_s6_door2_3.png', 14, 153, { vis: ctx.vars.coinIn && !ctx.unlocked, z: 2 });
          ctx.addPopupSprite('coinLit', 'Game/Chapter5/S6/R1/c5_s6_door2_4.png', 14, 153, { vis: ctx.unlocked, z: 3 });
          for (var i = 0; i < 36; i++) {
            var r = Math.floor(i / 6), col = i % 6;
            ctx.addPopupSprite('m_' + i, 'Game/Chapter5/S6/R1/c5_s6_door2_puzzle_' + (i + 1) + '.png', 150 + col * 60, 350 - r * 60, {
              vis: ctx.vars.coinIn, ax: 0.5, ay: 0.5, rot: ctx.vars.mapRots[i] * 90, z: 3
            });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.unlocked) return;
          if (!ctx.vars.coinIn) {
            if (ctx.isEquipped(25)) {
              ctx.vars.coinIn = true;
              ctx.useItem(25);
              ctx.setVis(1, true);
              pop.get('cover').vis = false;
              pop.get('coin').vis = true;
              for (var i = 0; i < 36; i++) pop.get('m_' + i).vis = true;
              ctx.play('snd_s43_02');
            }
            return;
          }
          for (var i = 0; i < 36; i++) {
            var r = Math.floor(i / 6), col = i % 6;
            if (hitRect(px, py, 120 + col * 60, 320 - r * 60, 60, 60)) {
              ctx.vars.mapRots[i] = (ctx.vars.mapRots[i] + 1) % 4;
              var sp = pop.get('m_' + i);
              if (sp) sp.rot = ctx.vars.mapRots[i] * 90;
              ctx.play('snd_s26_01');
              var ok = true;
              for (var k = 0; k < 36; k++) {
                if (ctx.vars.mapRots[k] !== 0) { ok = false; break; }
              }
              if (ok) {
                ctx.unlocked = true;
                ctx.setVis(1, false);
                ctx.setVis(2, true);
                pop.get('coin').vis = false;
                pop.get('coinLit').vis = true;
                ctx.play('snd_e03');
                ctx.after(0.8, function () { ctx.closePopup(); });
              }
              return;
            }
          }
        }
      },
      // Popup 1: Iron Coin Mold (pour Gold Potion 23 -> press Upper Mold 10 -> take Plate 12)
      1: {
        bg: 'Game/Chapter5/S6/R1/c5_s6_ironmold2_1.png',
        init: function (ctx) {
          ctx.addPopupSprite('gold', 'Game/Chapter5/S6/R1/c5_s6_ironmold2_2.png', 242, 236, { vis: ctx.vars.moldStep >= 1, z: 2 });
          ctx.addPopupSprite('top', 'Game/Chapter5/S6/R1/c5_s6_ironmold2_3.png', 36, 158, { vis: ctx.vars.moldStep === 2, z: 3 });
        },
        onTap: function (ctx, pop) {
          if (ctx.vars.moldStep === 0 && ctx.isEquipped(23)) {
            ctx.vars.moldStep = 1; ctx.useItem(23); pop.sprites[0].vis = true; ctx.play('snd_s51_02'); return;
          }
          if (ctx.vars.moldStep === 1 && ctx.isEquipped(10)) {
            ctx.vars.moldStep = 2; ctx.useItem(10); ctx.setVis(10, true); pop.sprites[1].vis = true; ctx.play('snd_s47_05'); return;
          }
          if (ctx.vars.moldStep === 2) {
            ctx.vars.moldStep = 3;
            ctx.setVis(10, false);
            ctx.giveItem(12);
            pop.sprites[1].vis = false;
            ctx.after(0.5, function () { ctx.closePopup(); });
          }
        }
      },
      // Popup 2: Alchemy Chest 4-Digit Lock (Answer: 2035)
      2: {
        bg: 'Game/Chapter5/S6/R1/c5_s6_box2_1.png',
        init: function (ctx) {
          var xs = [116, 200, 285, 370];
          for (var i = 0; i < 4; i++) {
            ctx.addPopupSprite('d_' + i, 'Game/Chapter3/S4/R1/c3_s4_password_' + ctx.vars.boxDigits[i] + '.png', xs[i], 86, { z: 2 });
          }
        },
        onTap: function (ctx, pop, px, py) {
          if (ctx.vars.boxOpen) return;
          var pm = ctx.popupMapAt(px, py);
          if (pm >= 1 && pm <= 4) {
            var idx = pm - 1;
            ctx.vars.boxDigits[idx] = (ctx.vars.boxDigits[idx] + 1) % 10;
            var sp = pop.sprites[idx];
            sp.imgPath = 'Game/Chapter3/S4/R1/c3_s4_password_' + ctx.vars.boxDigits[idx] + '.png';
            sp.img = DR.getImg(sp.imgPath);
            ctx.play('snd_s22_02');
            if (ctx.vars.boxDigits.join('') === '2035') {
              ctx.vars.boxOpen = true;
              ctx.setVis(4, false);
              ctx.setVis(5, true);
              ctx.play('snd_e03');
              ctx.play('snd_s31_01');
              ctx.after(0.7, function () {
                ctx.play('snd_s55_04');
                ctx.closePopup();
              });
            }
          }
        }
      },
      // Popup 3: Buffalo Head (native CH5S6P3_COW: left eye Red=16 moon, right eye Blue=18 sun with flipX:true -> purple cow2_open + opens mouth -> Philosopher's Stone 11)
      3: {
        bg: 'Game/Chapter5/S6/R1/c5_s6_cow2_1.png',
        init: function (ctx) {
          var hasStone = ctx.items[11] && ctx.items[11].state === 0;
          var eyeImg = { 16: 'c5_s6_cow2_moon.png', 18: 'c5_s6_cow2_sun.png', 20: 'c5_s6_cow2_tree.png' };
          var imgL = ctx.vars.cowOpen ? 'c5_s6_cow2_open.png' : (eyeImg[ctx.vars.cowEyes[0]] || 'c5_s6_cow2_moon.png');
          var imgR = ctx.vars.cowOpen ? 'c5_s6_cow2_open.png' : (eyeImg[ctx.vars.cowEyes[1]] || 'c5_s6_cow2_sun.png');
          ctx.addPopupSprite('eyeL', 'Game/Chapter5/S6/R1/' + imgL, 170, 156, { vis: ctx.vars.cowOpen || !!eyeImg[ctx.vars.cowEyes[0]], z: 2 });
          ctx.addPopupSprite('eyeR', 'Game/Chapter5/S6/R1/' + imgR, 300, 156, { vis: ctx.vars.cowOpen || !!eyeImg[ctx.vars.cowEyes[1]], flipX: true, z: 2 });
          ctx.addPopupSprite('mouth', 'Game/Chapter5/S6/R1/c5_s6_cow2_2.png', 175, 0, { vis: !ctx.vars.cowOpen, z: 3 });
          ctx.addPopupSprite('mouthOpen', 'Game/Chapter5/S6/R1/c5_s6_cow2_3.png', 175, 0, { vis: ctx.vars.cowOpen, z: 3 });
          ctx.addPopupSprite('stone', 'Game/Chapter5/S6/R1/c5_s6_cow2_phstone.png', 175, 0, {
            vis: ctx.vars.cowOpen && hasStone, z: 4
          });
        },
        onTap: function (ctx, pop, px, py) {
          var pm = ctx.popupMapAt(px, py);
          if (ctx.vars.cowOpen) {
            if (ctx.items[11] && ctx.items[11].state === 0) {
              ctx.pickupItem(11);
              pop.get('stone').vis = false;
              ctx.after(0.5, function () { ctx.closePopup(); });
            }
            return;
          }
          var eyeImg = { 16: 'c5_s6_cow2_moon.png', 18: 'c5_s6_cow2_sun.png', 20: 'c5_s6_cow2_tree.png' };
          if ((pm === 1 || pm === 2) && eyeImg[ctx.equipped]) {
            var slot = pm - 1;
            ctx.vars.cowEyes[slot] = ctx.equipped;
            var esp = pop.get(slot === 0 ? 'eyeL' : 'eyeR');
            esp.imgPath = 'Game/Chapter5/S6/R1/' + eyeImg[ctx.equipped];
            esp.img = DR.getImg(esp.imgPath);
            esp.vis = true;
            ctx.play('snd_s51_02');
          }
          if (ctx.vars.cowEyes[0] === 16 && ctx.vars.cowEyes[1] === 18) {
            ctx.vars.cowOpen = true;
            ctx.setVis(6, false);
            ctx.setVis(7, true);
            var eL = pop.get('eyeL'), eR = pop.get('eyeR');
            var openPath = 'Game/Chapter5/S6/R1/c5_s6_cow2_open.png';
            if (eL) { eL.imgPath = openPath; eL.img = DR.getImg(openPath); eL.vis = true; }
            if (eR) { eR.imgPath = openPath; eR.img = DR.getImg(openPath); eR.vis = true; }
            pop.get('mouth').vis = false;
            pop.get('mouthOpen').vis = true;
            pop.get('stone').vis = true;
            ctx.play('snd_e03');
          }
        }
      },
      // Popup 4: Alchemy Furnace (CH5S6R1P4_ObjNum; boil 17->18, 19->20, 15->16, 22->23 when fireLit!)
      4: {
        bg: 'Game/Chapter5/S6/R1/c5_s6_oven2_1.png',
        init: function (ctx) {
          var p = 'Game/Chapter5/S6/R1/';
          ctx.addPopupSprite('lit', p + 'c5_s6_oven2_2.png', 91, 128, { vis: ctx.vars.fireLit, z: 2 });
          ctx.addPopupSprite('beaker', p + 'c5_s6_oven2_beaker1_sun3.png', 240, 164, { vis: false, z: 3 });
          ctx.addPopupSprite('doorClosed', p + 'c5_s6_oven2_door1.png', 86, 123, { vis: !ctx.vars.fireLit, z: 4 });
          ctx.addPopupSprite('doorOpen', p + 'c5_s6_oven2_door2.png', 505, 106, { vis: ctx.vars.fireLit, z: 4 });
        },
        onTap: function (ctx, pop) {
          if (!ctx.vars.fireLit) { ctx.play('snd_e08'); return; }
          var boilMap = { 17: 18, 19: 20, 15: 16, 22: 23 };
          var beakerImg = {
            17: ['c5_s6_oven2_beaker1_sun3.png', 240, 164],
            19: ['c5_s6_oven2_beaker1_tree3.png', 240, 164],
            15: ['c5_s6_oven2_beaker1_moon3.png', 240, 164],
            22: ['c5_s6_oven2_beaker2_gold.png', 220, 159]
          };
          var eq = ctx.equipped;
          if (boilMap[eq]) {
            var b = pop.get('beaker');
            if (b && beakerImg[eq]) {
              b.imgPath = 'Game/Chapter5/S6/R1/' + beakerImg[eq][0];
              b.img = DR.getImg(b.imgPath);
              b.x = beakerImg[eq][1];
              b.y = beakerImg[eq][2];
              b.vis = true;
              ctx.after(0.6, function () { if (b) b.vis = false; });
            }
            ctx.useItem(eq);
            ctx.giveItem(boilMap[eq]);
            ctx.play('snd_s45_03');
          }
        }
      },
      5: { bg: 'Game/Chapter5/S6/R1/c5_s6_popup_alchemy.png', onTap: function (ctx) { ctx.closePopup(); } },
      // Popup 6: Cauldron (pour 18, 20, 16 -> 1: blue pot_sun, 2: purple pot_moon, 3: black pot_tree -> scoop with flask 14 -> Black Potion 21)
      6: {
        bg: 'Game/Chapter5/S6/R1/c5_s6_pot_1.png',
        init: function (ctx) {
          var cnt = (ctx.vars.potColors.sun ? 1 : 0) + (ctx.vars.potColors.tree ? 1 : 0) + (ctx.vars.potColors.moon ? 1 : 0);
          ctx.addPopupSprite('sun', 'Game/Chapter5/S6/R1/c5_s6_pot_sun.png', 113, 120, { vis: cnt === 1, z: 2 });
          ctx.addPopupSprite('moon', 'Game/Chapter5/S6/R1/c5_s6_pot_moon.png', 113, 120, { vis: cnt === 2, z: 2 });
          ctx.addPopupSprite('tree', 'Game/Chapter5/S6/R1/c5_s6_pot_tree.png', 113, 120, { vis: cnt === 3, z: 2 });
        },
        onTap: function (ctx, pop) {
          var syncLiquid = function () {
            var cnt = (ctx.vars.potColors.sun ? 1 : 0) + (ctx.vars.potColors.tree ? 1 : 0) + (ctx.vars.potColors.moon ? 1 : 0);
            pop.get('sun').vis = cnt === 1;
            pop.get('moon').vis = cnt === 2;
            pop.get('tree').vis = cnt === 3;
          };
          if (ctx.isEquipped(18) && !ctx.vars.potColors.sun) {
            ctx.vars.potColors.sun = true; syncLiquid(); ctx.play('snd_s51_02'); return;
          }
          if (ctx.isEquipped(20) && !ctx.vars.potColors.tree) {
            ctx.vars.potColors.tree = true; syncLiquid(); ctx.play('snd_s51_02'); return;
          }
          if (ctx.isEquipped(16) && !ctx.vars.potColors.moon) {
            ctx.vars.potColors.moon = true; syncLiquid(); ctx.play('snd_s51_02'); return;
          }
          if (ctx.vars.potColors.sun && ctx.vars.potColors.tree && ctx.vars.potColors.moon &&
              !ctx.vars.blackScooped && ctx.isEquipped(14)) {
            ctx.vars.blackScooped = true;
            ctx.useItem(14);
            ctx.giveItem(21); // Black Potion
            ctx.play('snd_s53_01');
            ctx.after(0.6, function () { ctx.closePopup(); });
          }
        }
      }
    }
  });
})();

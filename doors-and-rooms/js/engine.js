// Doors & Rooms v1.9.4 — Faithful Cocos2d-x HTML5 Canvas Engine & Scene Director
window.DR = (function () {
  var VIEW_W = 800;
  var VIEW_H = 480;
  var POPUP_W = 600;
  var POPUP_H = 400;
  var POPUP_OX = (VIEW_W - POPUP_W) / 2; // 100
  var POPUP_OY = (VIEW_H - POPUP_H) / 2; // 40

  var stageHandlers = {};
  // The source coordinate system drives anchors, hit masks, dragging and tweens.
  // Byte-packed textures may have different resolutions, even for the same object.
  var imgCache = new Map();
  // A stage can fill the rotating cache. Its eviction must never cause a
  // chapter card to be requested again on the swipe back to the menu.
  var menuImages = new Map();
  var stageImages = new Map();
  var tintCache = {};
  var cachedPixels = 0;
  function logicalW(im) { return im && (im.gameW || im.naturalWidth) || 0; }
  function logicalH(im) { return im && (im.gameH || im.naturalHeight) || 0; }

  function imageSource(path, spec, chinese) {
    var flags = spec ? spec[2] : 0;
    var pack = chinese && (flags & 2) ? 'zh/' : (flags & 1) ? 'hd/' : '';
    return 'assets/' + pack + (pack ? path.replace(/\.png$/, '.webp') : path);
  }

  function makeImage(spec) {
    var im = new Image();
    if (spec) {
      im.gameW = spec[0];
      im.gameH = spec[1];
    }
    return im;
  }

  async function preloadImage(cache, path, chinese) {
    const spec = window.DR_HD[path];
    const src = imageSource(path, spec, chinese);
    if (menuImages.has(src) || cache.has(src)) return;
    const im = makeImage(spec);
    await new Promise((resolve, reject) => {
      window.retryTexture(im, reject);
      im.onload = resolve;
      im.src = src;
    });
    im.onload = im.onerror = null;
    if (im.decode) await im.decode();
    cache.set(src, im);
  }

  // Some puzzles borrow number strips and buttons from other rooms.
  const lcd = '3/S7/R1/c3_s7_lcd_', buttons = '3/S7/R1/c3_s7_button';
  const digits = '1/S10/R1/popup_number_', lock = '3/S4/R1/c3_s4_password_';
  const notes = '3/S6/R1/notebook_', box = '6/S1/R1/c6_s1_box2_number_';
  const borrowed = {
    '1-6': [digits], '1-11': ['4/S6/R1/c4_s6_lock_number_'],
    '1-12': [digits, lcd], '1-13': [digits, lcd],
    '1-14': [digits, lcd, '1/S12/R1/c1_s12_password_button.png'],
    '2-6': [lcd], '2-8': [lcd], '2-9': ['2/S8/R1/c2_s8_number'],
    '3-1': ['3/S3/R1/popup_usbbox2.png'],
    '3-2': ['3/S5/R1/c3_s5_heart', '3/S6/R1/frame_led'],
    '3-6': [lock, lcd], '3-8': ['3/S5/R1/c3_s5_heart', buttons, lcd],
    '4-2': [lcd, '2/S9/R1/c2_s9_dot.png'], '4-7': [lock],
    '4-8': [buttons, lcd, '4/S9/R1/c4_s9_frame'], '4-9': [notes, lcd],
    '5-2': [notes], '5-4': [lock], '5-5': [notes], '5-6': [lock],
    '6-5': [lcd, box], '6-6': [box], '6-8': ['3/S5/R1/c3_s5_lcd_'],
    '6-9': [lcd], '6-10': [lcd],
    '7-2': ['7/S1/R1/c7_s1_password_2_success', '7/S1/R1/c7_s1_touch_2_card']
  };
  function stageJobs(key, data) {
    const paths = new Set([data.bg, 'sand.png']);
    for (const obj of data.objs) paths.add(obj.img);
    for (const item of data.items) {
      paths.add(item.icon);
      paths.add(item.obsImg);
      paths.add(item.worldImg);
      for (const obj of item.obsObjs || []) paths.add(obj.img);
    }
    // Chapter 2's menu order differs from the on-disk room numbers.
    const chapter = 'Game/Chapter' + data.ch + '/';
    const room = data.bg.match(/^Game\/Chapter\d+\/S\d+\//)?.[0] || chapter + 'S' + data.st + '/';
    const prefixes = [room, ...(borrowed[key] || []).map(p => 'Game/Chapter' + p)];
    const hud = /^Inventory\/([^/]+|Inv_Effect\/(item_effect1_\d+|stageclear(_bar)?|start_bar|start_stage)|Inv_hint\/(button_[yn](_2)?|hint_bg(_\d)?|hint_tap_lv1_\d))\.png$/;
    for (const path of Object.keys(window.DR_HD)) {
      if (prefixes.some(prefix => path.startsWith(prefix)) || hud.test(path) ||
          (path.startsWith(chapter) && !path.slice(chapter.length).includes('/'))) paths.add(path);
    }
    paths.add('Inventory/Inv_Effect/start_stage_c' + data.ch + '.png');
    paths.add('Inventory/Inv_Effect/start_stage_s' + data.st + '.png');
    const chinese = window.DR_UI.getLang().code === 'cn';
    const jobs = [];
    const next = new Map();
    for (const path of paths) {
      if (!path) continue;
      const src = imageSource(path, window.DR_HD[path], chinese);
      if (menuImages.has(src)) continue;
      if (stageImages.has(src)) next.set(src, stageImages.get(src));
      else jobs.push(() => preloadImage(next, path, chinese));
    }
    stageImages = next;
    return jobs;
  }

  function getImg(relPath) {
    if (!relPath) return null;
    var path = relPath.replace(/^assets\//, '');
    var spec = window.DR_HD && window.DR_HD[path];
    var src = imageSource(path, spec, !window.DR_UI || window.DR_UI.getLang().code === 'cn');
    var prepared = menuImages.get(src) || stageImages.get(src);
    if (prepared) return prepared;
    var im = imgCache.get(src);
    if (im) {
      imgCache.delete(src);
      imgCache.set(src, im);
      return im;
    }
    im = makeImage(spec);
    if (spec && spec[2]) window.retryTexture(im);
    // Bound retained decoded images during long sessions. Active sprites keep their own references.
    im.onload = function () {
      if (imgCache.get(src) !== im) return;
      im.cost = im.naturalWidth * im.naturalHeight;
      cachedPixels += im.cost;
      while (cachedPixels > 48 * 1024 * 1024 && imgCache.size > 1) {
        var first = imgCache.keys().next().value;
        cachedPixels -= imgCache.get(first).cost || 0;
        imgCache.delete(first);
      }
    };
    imgCache.set(src, im);
    im.src = src;
    return im;
  }

  // Produce a dark-tinted cached canvas for Cocos setColor(Color3B(100,100,100))
  function getTintedImage(img, srcKey, tint) {
    if (!img || !img.complete || img.naturalWidth <= 0) return img;
    var key = (img.src || srcKey) + '|' + tint;
    if (tintCache[key]) return tintCache[key];
    try {
      var off = document.createElement('canvas');
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      var oc = off.getContext('2d');
      oc.drawImage(img, 0, 0);
      oc.globalCompositeOperation = 'multiply';
      oc.fillStyle = tint;
      oc.fillRect(0, 0, off.width, off.height);
      oc.globalCompositeOperation = 'destination-in';
      oc.drawImage(img, 0, 0);
      if (Object.keys(tintCache).length >= 24) tintCache = {};
      tintCache[key] = off;
      return off;
    } catch (e) {
      return img;
    }
  }

  function expandRLE(rle) {
    if (!rle) return null;
    var total = 0;
    for (var i = 1; i < rle.length; i += 2) total += rle[i];
    var out = new Uint8Array(total);
    var pos = 0;
    for (var i = 0; i < rle.length; i += 2) {
      var val = rle[i];
      var cnt = rle[i + 1];
      out.fill(val, pos, pos + cnt);
      pos += cnt;
    }
    return out;
  }

  // Cocos2d-x easing curves (EaseIn / EaseOut rate = 3.0)
  var EASE = {
    linear: function (t) { return t; },
    easeIn3: function (t) { return t * t * t; },
    easeOut3: function (t) { var u = 1 - t; return 1 - u * u * u; },
    easeOut2: function (t) { var u = 1 - t; return 1 - u * u; }
  };

  // Sprite node with Cocos2d-compatible bottom-left coords & anchor
  function createSprite(opts) {
    return {
      id: opts.id || 0,
      key: opts.key || null,
      imgPath: opts.img || null,
      img: opts.img ? getImg(opts.img) : null,
      x: opts.x || 0,
      y: opts.y || 0,
      ax: opts.ax !== undefined ? opts.ax : 0,
      ay: opts.ay !== undefined ? opts.ay : 0,
      sx: opts.sx !== undefined ? opts.sx : 1,
      sy: opts.sy !== undefined ? opts.sy : 1,
      rot: opts.rot || 0, // degrees clockwise (Cocos2d setRotation is clockwise)
      flipX: !!opts.flipX,
      flipY: !!opts.flipY,
      opacity: opts.opacity !== undefined ? opts.opacity : 1,
      vis: opts.vis !== undefined ? !!opts.vis : true,
      z: opts.z !== undefined ? opts.z : 1,
      w: opts.w || 0,
      h: opts.h || 0,
      color: opts.color || null,
      tint: opts.tint || null,
      blend: opts.blend || null,
      text: opts.text !== undefined ? opts.text : null,
      font: opts.font || 'bold 20px sans-serif',
      textColor: opts.textColor || '#fff',
      tag: opts.tag !== undefined ? opts.tag : 0,
      tweens: []
    };
  }

  function getSpriteSize(sp) {
    var w = sp.w || logicalW(sp.img);
    var h = sp.h || logicalH(sp.img);
    return { w: w, h: h };
  }

  function getSpriteRectCocos(sp) {
    var sz = getSpriteSize(sp);
    var w = sz.w * Math.abs(sp.sx);
    var h = sz.h * Math.abs(sp.sy);
    return {
      x: sp.x - w * sp.ax,
      y: sp.y - h * sp.ay,
      w: w,
      h: h
    };
  }

  function hitTestSprite(sp, px, pyCocos, pad) {
    if (!sp || !sp.vis) return false;
    var r = getSpriteRectCocos(sp);
    if (r.w <= 0 || r.h <= 0) return false;
    var p = pad || 0;
    return px >= r.x - p && px <= r.x + r.w + p && pyCocos >= r.y - p && pyCocos <= r.y + r.h + p;
  }

  function drawSprite(ctx, sp, parentH) {
    if (!sp || !sp.vis || sp.opacity <= 0.001) return;
    var sz = getSpriteSize(sp);
    var w = sz.w;
    var h = sz.h;
    var cx = sp.x;
    var cy = parentH - sp.y;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, sp.opacity));
    if (sp.blend) ctx.globalCompositeOperation = sp.blend;
    ctx.translate(cx, cy);
    if (sp.rot) ctx.rotate(sp.rot * Math.PI / 180);
    if (sp.sx !== 1 || sp.sy !== 1) ctx.scale(sp.sx, sp.sy);
    var dx = -w * sp.ax;
    var dy = -h * (1 - sp.ay);
    if (sp.flipX || sp.flipY) {
      ctx.translate(dx + w / 2, dy + h / 2);
      ctx.scale(sp.flipX ? -1 : 1, sp.flipY ? -1 : 1);
      dx = -w / 2;
      dy = -h / 2;
    }
    if (sp.img && sp.img.complete && sp.img.naturalWidth > 0) {
      var drawSrc = sp.tint ? getTintedImage(sp.img, sp.imgPath || sp.img.src, sp.tint) : sp.img;
      ctx.drawImage(drawSrc, dx, dy, w, h);
    } else if (sp.color && w > 0 && h > 0) {
      ctx.fillStyle = sp.color;
      ctx.fillRect(dx, dy, w, h);
    }
    if (sp.text !== null && sp.text !== undefined) {
      ctx.font = sp.font;
      ctx.fillStyle = sp.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sp.text), 0, 0);
    }
    ctx.restore();
  }

  // Helper to draw an image directly in Cocos coords (bottom-left origin)
  function drawImgCocos(c, imgPath, x, y, opts) {
    var im = typeof imgPath === 'string' ? getImg(imgPath) : imgPath;
    if (!im || !im.complete || im.naturalWidth <= 0) return null;
    var o = opts || {};
    var w = o.w || logicalW(im);
    var h = o.h || logicalH(im);
    var ax = o.ax !== undefined ? o.ax : 0;
    var ay = o.ay !== undefined ? o.ay : 0;
    var sx = o.sx !== undefined ? o.sx : 1;
    var sy = o.sy !== undefined ? o.sy : 1;
    var rot = o.rot || 0;
    var op = o.opacity !== undefined ? o.opacity : 1;
    if (op <= 0.001) return { w: w, h: h };
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, op));
    c.translate(x, VIEW_H - y);
    if (rot) c.rotate(rot * Math.PI / 180);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
    var dx = -w * ax;
    var dy = -h * (1 - ay);
    if (o.flipX || o.flipY) {
      c.translate(dx + w / 2, dy + h / 2);
      c.scale(o.flipX ? -1 : 1, o.flipY ? -1 : 1);
      dx = -w / 2;
      dy = -h / 2;
    }
    var src = o.tint ? getTintedImage(im, typeof imgPath === 'string' ? imgPath : im.src, o.tint) : im;
    c.drawImage(src, dx, dy, w, h);
    c.restore();
    return { w: w, h: h };
  }

  function updateTweens(sp, dt) {
    if (!sp.tweens || sp.tweens.length === 0) return;
    // Completion callbacks may start the next fade on the same sprite.
    // Only advance tweens that were present at the start of this frame.
    var active = sp.tweens;
    sp.tweens = [];
    for (var i = 0; i < active.length; i++) {
      var tw = active[i];
      tw.elapsed += dt;
      var t = tw.dur <= 0 ? 1 : Math.min(1, tw.elapsed / tw.dur);
      var et = tw.ease ? tw.ease(t) : t;
      for (var k in tw.to) {
        if (tw.from[k] === undefined) tw.from[k] = sp[k];
        sp[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * et;
      }
      if (t >= 1) {
        if (tw.onDone) tw.onDone(sp);
      } else {
        sp.tweens.push(tw);
      }
    }
  }

  function tweenSprite(sp, props, dur, onDone, easeFn) {
    if (!sp) { if (onDone) onDone(); return; }
    var from = {};
    for (var k in props) from[k] = sp[k];
    if (!dur || dur <= 0) {
      for (var k in props) sp[k] = props[k];
      if (onDone) onDone(sp);
      return;
    }
    var fn = typeof easeFn === 'string' ? (EASE[easeFn] || EASE.linear) : easeFn;
    sp.tweens.push({ from: from, to: props, dur: dur, elapsed: 0, onDone: onDone, ease: fn });
  }

  // ===== Touch Particle System (faithful to assets/effect_3.plist + sand.png) =====
  var particles = [];
  var sandImg = null;
  function spawnTouchParticles(sx, syCanvas) {
    if (!sandImg) sandImg = getImg('sand.png');
    var cy = VIEW_H - syCanvas; // Cocos Y
    for (var i = 0; i < 20; i++) {
      var life = 0.08 + Math.random() * 0.52; // 0..0.6s
      var ang = (Math.random() * 80 - 40) * Math.PI / 180; // 0 +/- 40 deg
      var spd = Math.max(0, 10 + (Math.random() * 2 - 1) * 98.7);
      particles.push({
        x: sx,
        y: cy,
        vx: Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1),
        vy: Math.sin(ang) * spd,
        age: 0,
        life: life,
        startSize: Math.max(8, 40 + (Math.random() * 2 - 1) * 20),
        endSize: Math.max(12, 70 + (Math.random() * 2 - 1) * 30),
        rot: 20
      });
    }
  }
  function updateParticles(dt) {
    if (particles.length === 0) return;
    var next = [];
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.age += dt;
      if (p.age >= p.life) continue;
      p.vy += 100 * dt; // gravityy = 100 (Cocos up)
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      next.push(p);
    }
    particles = next;
  }
  function renderParticles(c) {
    if (particles.length === 0 || !sandImg || !sandImg.complete || sandImg.naturalWidth <= 0) return;
    c.save();
    c.globalCompositeOperation = 'lighter'; // Cocos SRC_ALPHA + ONE additive blend
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var t = p.age / p.life;
      var sz = (p.startSize + (p.endSize - p.startSize) * t) * 0.55;
      var alpha = (1 - t) * 0.7;
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.translate(p.x, VIEW_H - p.y);
      c.rotate((p.rot * (1 - t)) * Math.PI / 180);
      c.drawImage(sandImg, -sz / 2, -sz / 2, sz, sz);
      c.restore();
    }
    c.restore();
  }

  // ===== Scene Director + CrossFade Transition =====
  var canvas = null;
  var ctx = null;
  var activeScene = 'logo'; // 'logo' | 'intro' | 'menu' | 'loading' | 'game' | 'ending' | 'credit' | 'game_ending'
  var transition = null;    // { snapCanvas, elapsed, dur }
  var curStageKey = null;
  var curStageData = null;
  var curHandler = null;
  var ctxObj = null;
  var rafId = null;
  var lastTime = 0;

  // Pointer & Camera Pan State
  var activePointer = null;
  var pointerStart = { x: 0, y: 0 };
  var pointerLast = { x: 0, y: 0 };
  var pointerDragged = false;
  var lastTapScreen = { x: 400, y: 240 }; // Cocos coords of last room tap
  var keysHeld = {};

  function snapshotCanvas() {
    if (!canvas) return null;
    try {
      var snap = document.createElement('canvas');
      snap.width = canvas.width;
      snap.height = canvas.height;
      snap.getContext('2d').drawImage(canvas, 0, 0);
      return snap;
    } catch (e) {
      return null;
    }
  }

  function unloadStage() {
    if (ctxObj) {
      if (ctxObj.isPopupOpen && ctxObj.isPopupOpen()) ctxObj.closePopup();
      if (curHandler && curHandler.onExit) curHandler.onExit(ctxObj);
    }
    if (window.DR_AUDIO && window.DR_AUDIO.stopBgm) window.DR_AUDIO.stopBgm();
    if (window.DR_AUDIO && window.DR_AUDIO.stopAllSfx) window.DR_AUDIO.stopAllSfx();
    curStageKey = null;
    curStageData = null;
    curHandler = null;
    ctxObj = null;
    particles = [];
  }

  function setScene(name, crossFadeDur) {
    if (crossFadeDur && crossFadeDur > 0 && canvas) {
      var snap = snapshotCanvas();
      if (snap) {
        transition = { snap: snap, elapsed: 0, dur: crossFadeDur };
      }
    }
    activeScene = name;
    activePointer = null;
    pointerDragged = false;
    if (name !== 'game') {
      unloadStage();
      stageImages.clear();
    }
    if (window.DR_SCREENS && window.DR_SCREENS.onSceneEnter) {
      window.DR_SCREENS.onSceneEnter(name);
    }
  }

  function getScene() { return activeScene; }

  // ===== Stage Context Factory =====
  function createStageContext(stageKey, stageData, handler) {
    var bgW = stageData.bgSize[0];
    var bgH = stageData.bgSize[1];
    var scale;
    if (stageData.ch === 2) {
      scale = 1.0;
    } else if (stageData.ch === 4) {
      scale = 0.8;
    } else {
      scale = 0.88;
    }
    var minX = Math.min(0, VIEW_W - bgW * scale);
    var minY = Math.min(0, VIEW_H - bgH * scale);
    var camX = minX / 2;
    var camY = minY / 2;

    var mapGrid = expandRLE(stageData.map);
    var mapCols = Math.ceil(bgW / 8);
    var mapRows = Math.ceil(bgH / 8);

    var popupMaps = {};
    for (var pk in stageData.pmaps) {
      popupMaps[pk] = expandRLE(stageData.pmaps[pk]);
    }

    var objs = stageData.objs.map(function (o, idx) {
      // Chapter 6 dark rounded storybook frame overlays (c6_s*_bg2.png / bg_2.png, vis=1) must render above room props & items
      var isCh6Frame = (stageData.ch === 6 && o.vis === 1 && /bg_?2\.png$/i.test(o.img));
      return createSprite({
        id: o.id,
        key: 'obj_' + idx,
        img: o.img,
        x: o.x,
        y: o.y,
        vis: o.vis === 1,
        z: isCh6Frame ? 50 : (10 + idx * 0.01)
      });
    });

    var items = {};
    var itemList = [];
    stageData.items.forEach(function (it) {
      var itemObj = {
        id: it.id,
        icon: it.icon,
        obsImg: it.obsImg,
        hasChild: it.hasChild,
        childText: it.childText,
        obsObjs: (it.obsObjs || []).map(function (oo) {
          return { id: oo.id, img: oo.img, vis: oo.vis === 1, x: oo.x, y: oo.y };
        }),
        worldImg: it.worldImg,
        useCount: it.useCount,
        canUse: it.canUse > 0,
        combineWith: it.combineWith,
        combineRes: it.combineRes,
        divCount: it.divCount,
        divItems: it.divItems ? it.divItems.slice() : [],
        keep: it.keep === 1,
        state: it.initState,
        hasWorld: it.hasWorld > 0,
        ownerObj: it.ownerObj,
        x: it.x,
        y: it.y,
        sprite: null
      };
      if (itemObj.hasWorld && itemObj.worldImg) {
        itemObj.sprite = createSprite({
          id: it.id,
          key: 'item_' + it.id,
          img: itemObj.worldImg,
          x: it.x,
          y: it.y,
          vis: (itemObj.state === 0 && itemObj.ownerObj === 0),
          z: 30 + it.id * 0.01
        });
      }
      items[it.id] = itemObj;
      itemList.push(itemObj);
    });

    var bgImg = getImg(stageData.bg);
    var extraSprites = [];
    var extraByKey = {};
    var timers = [];
    var timerPopup = null;
    var popup = null;

    var api = {
      key: stageKey,
      ch: stageData.ch,
      st: stageData.st,
      bgW: bgW,
      bgH: bgH,
      scale: scale,
      camX: camX,
      camY: camY,
      minX: minX,
      minY: minY,
      bgImg: bgImg,
      objs: objs,
      items: items,
      itemList: itemList,
      inventory: [],
      equipped: -1,
      popupClear: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      unlocked: false,
      clearing: false,
      dead: false,
      blackAlpha: 0,
      lockedInput: false,
      vars: {},
      elapsed: 0,
      extraSprites: extraSprites,

      setBg: function (imgPath) {
        this.bgImg = getImg(imgPath);
      },

      clampCam: function () {
        this.minX = Math.min(0, VIEW_W - this.bgW * this.scale);
        this.minY = Math.min(0, VIEW_H - this.bgH * this.scale);
        if (this.camX > 0) this.camX = 0;
        if (this.camX < this.minX) this.camX = this.minX;
        if (this.camY > 0) this.camY = 0;
        if (this.camY < this.minY) this.camY = this.minY;
      },
      panBy: function (dxScreen, dyScreen) {
        this.camX += dxScreen;
        this.camY -= dyScreen;
        this.clampCam();
      },

      screenToRoom: function (sx, sy) {
        var glY = VIEW_H - sy;
        var rx = (sx - this.camX) / this.scale;
        var ryCocos = (glY - this.camY) / this.scale;
        return { x: rx, y: ryCocos, yTop: this.bgH - ryCocos };
      },
      screenToPopup: function (sx, sy) {
        var px = sx - POPUP_OX;
        var pyTop = sy - POPUP_OY;
        var pyCocos = POPUP_H - pyTop;
        return { x: px, y: pyCocos, yTop: pyTop };
      },

      getMapId: function (rx, ryCocos) {
        if (!mapGrid) return 0;
        var col = Math.floor(rx / 8);
        var row = Math.floor((this.bgH - ryCocos) / 8);
        if (col < 0 || col >= mapCols || row < 0 || row >= mapRows) return 0;
        return mapGrid[row * mapCols + col] || 0;
      },
      getPopupMapId: function (px, pyCocos) {
        if (!popup || !popup.mapGrid) return 0;
        var col = Math.floor(px / 8);
        var row = Math.floor((POPUP_H - pyCocos) / 8);
        if (col < 0 || col >= 75 || row < 0 || row >= 50) return 0;
        return popup.mapGrid[row * 75 + col] || 0;
      },

      obj: function (idx) { return this.objs[idx] || null; },
      isVis: function (idx) { return !!(this.objs[idx] && this.objs[idx].vis); },
      setVis: function (idx, v) { if (this.objs[idx]) this.objs[idx].vis = !!v; },
      swapObj: function (hideIdx, showIdx, dur) {
        var a = this.objs[hideIdx];
        var b = this.objs[showIdx];
        if (dur && dur > 0) {
          if (a) tweenSprite(a, { opacity: 0 }, dur, function () { a.vis = false; a.opacity = 1; });
          if (b) { b.vis = true; b.opacity = 0; tweenSprite(b, { opacity: 1 }, dur); }
        } else {
          if (a) a.vis = false;
          if (b) { b.vis = true; b.opacity = 1; }
        }
      },
      setObjImg: function (idx, imgPath) {
        if (this.objs[idx]) {
          this.objs[idx].imgPath = imgPath;
          this.objs[idx].img = getImg(imgPath);
        }
      },
      moveObj: function (idx, x, y, dur, onDone, ease) {
        if (this.objs[idx]) tweenSprite(this.objs[idx], { x: x, y: y }, dur || 0, onDone, ease);
      },
      rotObj: function (idx, deg, dur, onDone, ease) {
        if (this.objs[idx]) tweenSprite(this.objs[idx], { rot: deg }, dur || 0, onDone, ease);
      },
      fadeObj: function (idx, alpha, dur, onDone) {
        var sp = this.objs[idx];
        if (!sp) return;
        if (alpha > 0) sp.vis = true;
        tweenSprite(sp, { opacity: alpha }, dur || 0, function () {
          if (alpha <= 0) sp.vis = false;
          if (onDone) onDone(sp);
        });
      },
      hitObj: function (idx, rx, ryCocos, pad) {
        return hitTestSprite(this.objs[idx], rx, ryCocos, pad);
      },

      addSprite: function (key, imgPath, x, y, opts) {
        var o = Object.assign({ key: key, img: imgPath, x: x, y: y, z: 40 }, opts || {});
        var sp = createSprite(o);
        if (extraByKey[key]) {
          var i = extraSprites.indexOf(extraByKey[key]);
          if (i !== -1) extraSprites.splice(i, 1);
        }
        extraByKey[key] = sp;
        extraSprites.push(sp);
        return sp;
      },
      getSprite: function (key) { return extraByKey[key] || null; },
      removeSprite: function (key) {
        var sp = extraByKey[key];
        if (sp) {
          var i = extraSprites.indexOf(sp);
          if (i !== -1) extraSprites.splice(i, 1);
          delete extraByKey[key];
        }
      },

      item: function (id) { return this.items[id] || null; },
      isWorldItemVis: function (id) {
        var it = this.items[id];
        return !!(it && it.state === 0 && it.sprite && it.sprite.vis);
      },
      showWorldItem: function (id) {
        var it = this.items[id];
        if (it && it.state === 0 && it.sprite) {
          it._visOverride = true;
          it.sprite.vis = true;
        }
      },
      hideWorldItem: function (id) {
        var it = this.items[id];
        if (it && it.sprite) {
          it._visOverride = true;
          it.sprite.vis = false;
        }
      },
      pickupItem: function (id, silent) {
        var it = this.items[id];
        if (!it || it.state === 1) return false;
        if (this.inventory.indexOf(id) !== -1) return false;
        it.state = 1;
        if (it.canUse && it.useCount <= 0) it.useCount = 1;
        if (it.sprite) it.sprite.vis = false;
        this.inventory.push(id);
        if (!silent) {
          this.play('snd_e06');
          if (window.DR_UI && window.DR_UI.playItemPickupAnim) {
            window.DR_UI.playItemPickupAnim(it);
          }
        }
        if (window.DR_UI && window.DR_UI.refreshHUD) window.DR_UI.refreshHUD();
        return true;
      },
      giveItem: function (id, silent) {
        return this.pickupItem(id, silent);
      },
      hasItem: function (id) {
        return this.inventory.indexOf(id) !== -1;
      },
      isEquipped: function (id) {
        return this.equipped === id;
      },
      equipItem: function (id) {
        this.equipped = id;
        if (window.DR_UI && window.DR_UI.refreshHUD) window.DR_UI.refreshHUD();
      },
      useItem: function (id) {
        var targetId = id !== undefined ? id : this.equipped;
        var it = this.items[targetId];
        if (!it) return false;
        // Original UILayer item-use fade animation at tap point
        if (window.DR_UI && window.DR_UI.playItemUseAnim) {
          window.DR_UI.playItemUseAnim(it, lastTapScreen.x, lastTapScreen.y);
        }
        if (!it.keep) {
          it.useCount = Math.max(0, it.useCount - 1);
          if (this.equipped === targetId) this.equipped = -1;
          if (it.useCount <= 0) {
            it.state = 2;
            var idx = this.inventory.indexOf(targetId);
            if (idx !== -1) this.inventory.splice(idx, 1);
          }
        } else {
          it.state = 1;
        }
        if (window.DR_UI && window.DR_UI.refreshHUD) window.DR_UI.refreshHUD();
        return true;
      },
      removeItem: function (id) {
        var it = this.items[id];
        if (it) it.state = 3;
        var idx = this.inventory.indexOf(id);
        if (idx !== -1) this.inventory.splice(idx, 1);
        if (this.equipped === id) this.equipped = -1;
        if (window.DR_UI && window.DR_UI.refreshHUD) window.DR_UI.refreshHUD();
      },
      combineItems: function (id1, id2) {
        var a = this.items[id1];
        var b = this.items[id2];
        if (!a || !b) return false;
        var resId = 0;
        if (a.combineWith === id2 && a.combineRes > 0) resId = a.combineRes;
        else if (b.combineWith === id1 && b.combineRes > 0) resId = b.combineRes;
        if (!resId || !this.items[resId]) return false;
        this.removeItem(id1);
        this.removeItem(id2);
        this.giveItem(resId, true);
        this.play('snd_e04');
        return resId;
      },
      divideItem: function (id) {
        var a = this.items[id];
        if (!a || !a.divItems || a.divItems.length === 0) return false;
        this.removeItem(id);
        var self = this;
        a.divItems.forEach(function (did) {
          if (self.items[did]) self.giveItem(did, true);
        });
        this.play('snd_e05');
        return a.divItems.slice();
      },

      openPopup: function (popupId, opts) {
        if (this.clearing || this.dead) return;
        var pHandler = (handler && handler.popups && handler.popups[popupId]) ? handler.popups[popupId] : null;
        var bgPath = (opts && opts.bg) || (pHandler && pHandler.bg) || ('Game/Chapter' + this.ch + '/popup_bg.png');
        var pMap = popupMaps[String(popupId)] || null;
        var self = this;
        popup = {
          id: popupId,
          canDismiss: true,
          bgImg: bgPath ? getImg(bgPath) : null,
          sprites: [],
          byKey: {},
          mapGrid: pMap,
          handler: pHandler,
          vars: {},
          setBg: function (p) { this.bgImg = p ? getImg(p) : null; },
          add: function (key, imgPath, x, y, sopts) {
            var o = Object.assign({ key: key, img: imgPath, x: x, y: y, z: 10 }, sopts || {});
            var sp = createSprite(o);
            if (this.byKey[key]) {
              var idx = this.sprites.indexOf(this.byKey[key]);
              if (idx !== -1) this.sprites.splice(idx, 1);
            }
            this.byKey[key] = sp;
            this.sprites.push(sp);
            return sp;
          },
          get: function (key) { return this.byKey[key] || null; },
          remove: function (key) {
            var sp = this.byKey[key];
            if (sp) {
              var idx = this.sprites.indexOf(sp);
              if (idx !== -1) this.sprites.splice(idx, 1);
              delete this.byKey[key];
            }
          },
          clearSprites: function () { this.sprites = []; this.byKey = {}; },
          hit: function (key, px, pyCocos, pad) {
            return hitTestSprite(this.byKey[key], px, pyCocos, pad);
          },
          hitRect: function (x, y, w, h, px, pyCocos) {
            return px >= x && px <= x + w && pyCocos >= y && pyCocos <= y + h;
          },
          mapId: function (px, pyCocos) {
            return self.getPopupMapId(px, pyCocos);
          },
          tween: tweenSprite,
          close: function () { if (popup === this) self.closePopup(); }
        };
        if (pHandler && pHandler.init) {
          pHandler.init(this, popup);
        }
        if (window.DR_UI && window.DR_UI.setPopupOpen) window.DR_UI.setPopupOpen(true);
      },
      getPopup: function () { return popup; },
      isPopupOpen: function () { return !!popup; },
      addPopupSprite: function (key, imgPath, x, y, sopts) {
        return popup ? popup.add(key, imgPath, x, y, sopts) : null;
      },
      popupMapAt: function (px, pyCocos) {
        return this.getPopupMapId(px, pyCocos);
      },
      // Player-initiated exits share a guard. A puzzle may still close its
      // own panel when the success animation ends.
      dismissPopup: function (volume) {
        if (!popup || !popup.canDismiss) return;
        this.play('snd_e02', volume);
        this.closePopup();
      },
      closePopup: function () {
        if (!popup) return;
        // A delayed completion still updates the room, but only dismisses
        // the panel that scheduled it, even if the same panel was reopened.
        if (timerPopup && popup !== timerPopup) return;
        if (popup.handler && popup.handler.onClose) {
          popup.handler.onClose(this, popup);
        }
        popup = null;
        if (window.DR_UI && window.DR_UI.setPopupOpen) window.DR_UI.setPopupOpen(false);
      },

      after: function (sec, fn) {
        timers.push({ rem: sec, fn: fn, owner: timerPopup || popup });
      },
      play: function (snd, vol) {
        window.DR_AUDIO.play(snd, vol);
      },
      stopSound: function (snd) {
        window.DR_AUDIO.stop(snd);
      },
      playBgm: function (snd, vol) {
        window.DR_AUDIO.playBgm(snd, vol);
      },
      stopBgm: function () {
        window.DR_AUDIO.stopBgm();
      },
      tween: tweenSprite,
      toast: function () { /* Original game uses pure visual & audio feedback */ },

      // Faithful original Door Escape -> 2.5s Black FadeIn -> EventLayer ClearEvent
      clearStage: function () {
        if (this.clearing || this.dead) return;
        this.clearing = true;
        this.closePopup();
        window.DR_AUDIO.stopBgm();
        this.play('snd_e09');
        var self = this;
        var fadeTime = 2.5;
        var elapsed = 0;
        this._clearStep = function (dt) {
          elapsed += dt;
          self.blackAlpha = Math.min(1, elapsed / fadeTime);
          if (elapsed >= fadeTime) {
            self._clearStep = null;
            if (window.DR_UI && window.DR_UI.onStageCleared) {
              window.DR_UI.onStageCleared(self.ch, self.st);
            }
          }
        };
      },

      // Faithful original Bad Ending -> snd_e10 + 3.0s Black FadeIn -> EndingLayer
      gameOver: function () {
        if (this.dead || this.clearing) return;
        this.dead = true;
        this.closePopup();
        window.DR_AUDIO.stopBgm();
        this.play('snd_e10');
        var self = this;
        var fadeTime = 3.0;
        var elapsed = 0;
        this._clearStep = function (dt) {
          elapsed += dt;
          self.blackAlpha = Math.min(1, elapsed / fadeTime);
          if (elapsed >= fadeTime) {
            self._clearStep = null;
            if (window.DR_UI && window.DR_UI.onGameOver) {
              window.DR_UI.onGameOver();
            }
          }
        };
      },

      _update: function (dt) {
        this.elapsed += dt;
        var overlayBlocking = window.DR_UI && window.DR_UI.isBlockingInput && window.DR_UI.isBlockingInput();
        if (!popup && !this.clearing && !this.dead && !overlayBlocking) {
          var panSpeed = 420 * dt;
          if (keysHeld.ArrowLeft || keysHeld.KeyA) this.panBy(panSpeed, 0);
          if (keysHeld.ArrowRight || keysHeld.KeyD) this.panBy(-panSpeed, 0);
          if (keysHeld.ArrowUp || keysHeld.KeyW) this.panBy(0, panSpeed);
          if (keysHeld.ArrowDown || keysHeld.KeyS) this.panBy(0, -panSpeed);
        }
        if (timers.length > 0) {
          var nextT = [];
          var fired = [];
          for (var i = 0; i < timers.length; i++) {
            timers[i].rem -= dt;
            if (timers[i].rem <= 0) fired.push(timers[i]);
            else nextT.push(timers[i]);
          }
          timers = nextT;
          for (var j = 0; j < fired.length; j++) {
            var previousPopup = timerPopup;
            timerPopup = fired[j].owner;
            try { fired[j].fn(); } finally { timerPopup = previousPopup; }
          }
        }
        for (var i = 0; i < this.objs.length; i++) updateTweens(this.objs[i], dt);
        for (var i = 0; i < this.itemList.length; i++) {
          var it = this.itemList[i];
          if (it.sprite) {
            if (it.state !== 0) {
              it.sprite.vis = false;
            } else if (it.ownerObj > 0 && !it._visOverride) {
              var own = this.objs[it.ownerObj - 1];
              it.sprite.vis = !!(own && own.vis);
            }
            updateTweens(it.sprite, dt);
          }
        }
        for (var i = 0; i < extraSprites.length; i++) updateTweens(extraSprites[i], dt);
        if (popup) {
          for (var i = 0; popup && i < popup.sprites.length; i++) updateTweens(popup.sprites[i], dt);
          if (popup && popup.handler && popup.handler.onUpdate) popup.handler.onUpdate(this, popup, dt);
        }
        if (handler && handler.onUpdate) handler.onUpdate(this, dt);
        if (this._clearStep) this._clearStep(dt);
      },

      _render: function (c) {
        c.clearRect(0, 0, VIEW_W, VIEW_H);
        c.fillStyle = '#000';
        c.fillRect(0, 0, VIEW_W, VIEW_H);

        // 1. Room Layer
        c.save();
        var topY = VIEW_H - this.camY - this.bgH * this.scale;
        c.translate(this.camX, topY);
        c.scale(this.scale, this.scale);

        if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
          c.drawImage(this.bgImg, 0, 0, this.bgW, this.bgH);
        }

        var drawList = [];
        for (var i = 0; i < this.objs.length; i++) {
          if (this.objs[i].vis) drawList.push(this.objs[i]);
        }
        for (var i = 0; i < this.itemList.length; i++) {
          var sp = this.itemList[i].sprite;
          if (sp && sp.vis) drawList.push(sp);
        }
        for (var i = 0; i < extraSprites.length; i++) {
          if (extraSprites[i].vis) drawList.push(extraSprites[i]);
        }
        drawList.sort(function (a, b) { return a.z - b.z; });
        for (var i = 0; i < drawList.length; i++) {
          drawSprite(c, drawList[i], this.bgH);
        }
        if (handler && handler.onRender) handler.onRender(this, c);
        c.restore();

        // 2. Stage Close-up Popup Layer (600x400 centered)
        if (popup) {
          c.save();
          c.fillStyle = 'rgba(0, 0, 0, 0.65)';
          c.fillRect(0, 0, VIEW_W, VIEW_H);
          c.translate(POPUP_OX, POPUP_OY);
          c.fillStyle = '#111';
          c.fillRect(0, 0, POPUP_W, POPUP_H);
          if (popup.bgImg && popup.bgImg.complete && popup.bgImg.naturalWidth > 0) {
            c.drawImage(popup.bgImg, 0, 0, POPUP_W, POPUP_H);
          }
          var ps = popup.sprites.slice().sort(function (a, b) { return a.z - b.z; });
          for (var i = 0; i < ps.length; i++) {
            drawSprite(c, ps[i], POPUP_H);
          }
          if (popup.handler && popup.handler.onRender) popup.handler.onRender(this, popup, c);
          c.restore();
        }

        // 3. Touch particle burst (effect_3.plist / sand.png)
        renderParticles(c);

        // 4. Escape / Death fade curtain
        if (this.blackAlpha > 0) {
          c.fillStyle = 'rgba(0, 0, 0, ' + this.blackAlpha + ')';
          c.fillRect(0, 0, VIEW_W, VIEW_H);
        }

        // 5. UILayer + InvenLayer + InAppLayer + EventLayer (all rendered natively on canvas!)
        if (window.DR_UI && window.DR_UI.render) {
          window.DR_UI.render(c, this);
        }
      },

      _onPointerDown: function (sx, sy) {
        if (this.clearing || this.dead || this.lockedInput) return;
        if (popup) {
          var pp = this.screenToPopup(sx, sy);
          if (pp.x < 0 || pp.x > POPUP_W || pp.yTop < 0 || pp.yTop > POPUP_H) {
            this.dismissPopup();
            return;
          }
          if (popup.handler && popup.handler.onDown) {
            popup.handler.onDown(this, popup, pp.x, pp.y, this.getPopupMapId(pp.x, pp.y));
          }
          return;
        }
        var rp = this.screenToRoom(sx, sy);
        if (handler && handler.onDown) {
          handler.onDown(this, rp.x, rp.y, this.getMapId(rp.x, rp.y));
        }
      },

      _onPointerMove: function (sx, sy, dx, dy) {
        if (this.clearing || this.dead || this.lockedInput) return;
        if (popup) {
          var pp = this.screenToPopup(sx, sy);
          if (popup.handler && popup.handler.onMove) {
            popup.handler.onMove(this, popup, pp.x, pp.y, dx, -dy);
          }
          return;
        }
        var rp = this.screenToRoom(sx, sy);
        var handled = false;
        if (handler && handler.onMove) {
          handled = handler.onMove(this, rp.x, rp.y, dx / this.scale, -dy / this.scale) === true;
        }
        if (!handled) {
          this.panBy(dx, dy);
        }
      },

      _onPointerUp: function (sx, sy, wasDrag) {
        if (this.clearing || this.dead || this.lockedInput) return;
        lastTapScreen.x = sx;
        lastTapScreen.y = VIEW_H - sy;
        if (popup) {
          var pp = this.screenToPopup(sx, sy);
          if (pp.x >= 0 && pp.x <= POPUP_W && pp.yTop >= 0 && pp.yTop <= POPUP_H) {
            if (popup.handler && popup.handler.onUp) {
              popup.handler.onUp(this, popup, pp.x, pp.y, this.getPopupMapId(pp.x, pp.y), wasDrag);
            } else if (!wasDrag && popup.handler && popup.handler.onTap) {
              popup.handler.onTap(this, popup, pp.x, pp.y, this.getPopupMapId(pp.x, pp.y));
            }
          }
          return;
        }
        var rp = this.screenToRoom(sx, sy);
        if (handler && handler.onUp) {
          handler.onUp(this, rp.x, rp.y, this.getMapId(rp.x, rp.y), wasDrag);
        }
        if (!wasDrag) {
          spawnTouchParticles(sx, sy);
          var mid = this.getMapId(rp.x, rp.y);
          var consumed = false;
          if (handler && handler.onTap) {
            consumed = handler.onTap(this, rp.x, rp.y, mid) === true;
          }
          if (!consumed) {
            this.stopSound('snd_e07');
            this.play('snd_e07', 0.45);
          }
        }
      }
    };

    if (handler && handler.init) {
      handler.init(api);
    }
    return api;
  }

  function toCanvasCoords(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (VIEW_W / rect.width),
      y: (e.clientY - rect.top) * (VIEW_H / rect.height)
    };
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    var dt = Math.min(0.05, Math.max(0, (ts - lastTime) / 1000));
    lastTime = ts;
    if (activeScene === 'loading') {
      rafId = requestAnimationFrame(loop);
      return;
    }

    if (activeScene === 'game') {
      if (ctxObj) {
        ctxObj._update(dt);
        updateParticles(dt);
        if (window.DR_UI && window.DR_UI.update) window.DR_UI.update(dt, ctxObj);
      }
      if (activeScene === 'game' && ctxObj && ctx) {
        ctxObj._render(ctx);
      } else if (activeScene !== 'game' && window.DR_SCREENS && ctx) {
        window.DR_SCREENS.render(ctx, activeScene);
      }
    } else {
      if (window.DR_SCREENS) {
        window.DR_SCREENS.update(dt, activeScene);
        if (ctx) window.DR_SCREENS.render(ctx, activeScene);
      }
    }

    // Authentic Cocos2d TransitionCrossFade overlay
    if (transition && ctx) {
      transition.elapsed += dt;
      var alpha = 1 - Math.min(1, transition.elapsed / transition.dur);
      if (alpha > 0.001) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(transition.snap, 0, 0, VIEW_W, VIEW_H);
        ctx.restore();
      } else {
        transition = null;
      }
    }

    rafId = requestAnimationFrame(loop);
  }

  function bindEvents() {
    canvas.addEventListener('pointerdown', function (e) {
      if (activeScene === 'loading' || activePointer !== null || e.button !== 0) return;
      window.DR_AUDIO.unlock();
      var p = toCanvasCoords(e);
      activePointer = e.pointerId;
      pointerDragged = false;
      pointerStart = { x: p.x, y: p.y };
      pointerLast = { x: p.x, y: p.y };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

      if (activeScene !== 'game') {
        if (window.DR_SCREENS) window.DR_SCREENS.onDown(activeScene, p.x, VIEW_H - p.y);
        return;
      }
      if (!ctxObj) return;
      if (window.DR_UI && window.DR_UI.onDown && window.DR_UI.onDown(p.x, VIEW_H - p.y, ctxObj)) {
        return;
      }
      ctxObj._onPointerDown(p.x, p.y);
    });

    function movePointer(p) {
      var dx = p.x - pointerLast.x;
      var dy = p.y - pointerLast.y;
      var dist = Math.hypot(p.x - pointerStart.x, p.y - pointerStart.y);
      if (dist > 10) pointerDragged = true;
      pointerLast = { x: p.x, y: p.y };

      if (activeScene !== 'game') {
        if (window.DR_SCREENS) window.DR_SCREENS.onMove(activeScene, p.x, VIEW_H - p.y, dx, -dy);
        return;
      }
      if (!ctxObj) return;
      if (window.DR_UI && window.DR_UI.onMove && window.DR_UI.onMove(p.x, VIEW_H - p.y, dx, -dy, ctxObj)) {
        return;
      }
      ctxObj._onPointerMove(p.x, p.y, dx, dy);
    }

    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerId === activePointer) movePointer(toCanvasCoords(e));
    });

    function endPtr(e) {
      if (e.pointerId !== activePointer) return;
      activePointer = null;
      var cancelled = e.type !== 'pointerup';
      if (cancelled && activeScene !== 'game') {
        window.DR_SCREENS.onCancel(activeScene);
        return;
      }
      var p = cancelled ? pointerLast : toCanvasCoords(e);
      // Some mobile browsers deliver the last part of a swipe only on release.
      if (!cancelled && (p.x !== pointerLast.x || p.y !== pointerLast.y) &&
          (pointerDragged || Math.hypot(p.x-pointerStart.x, p.y-pointerStart.y) > 10)) {
        movePointer(p);
      }
      var wasDrag = cancelled || pointerDragged;
      if (activeScene !== 'game') {
        if (window.DR_SCREENS) window.DR_SCREENS.onUp(activeScene, p.x, VIEW_H - p.y, wasDrag);
        return;
      }
      if (!ctxObj) return;
      if (window.DR_UI && window.DR_UI.onUp && window.DR_UI.onUp(p.x, VIEW_H - p.y, wasDrag, ctxObj)) {
        return;
      }
      ctxObj._onPointerUp(p.x, p.y, wasDrag);
    }

    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);
    canvas.addEventListener('lostpointercapture', endPtr);

    canvas.addEventListener('wheel', function (e) {
      if (activeScene === 'loading') return;
      if (activeScene === 'game' && window.DR_UI && window.DR_UI.onWheel) {
        if (window.DR_UI.onWheel(e.deltaY, ctxObj)) {
          e.preventDefault();
          return;
        }
      } else if (activeScene !== 'game' && window.DR_SCREENS && window.DR_SCREENS.onWheel) {
        if (window.DR_SCREENS.onWheel(activeScene, e.deltaY)) {
          e.preventDefault();
          return;
        }
      }
    }, { passive: false });

    window.addEventListener('keydown', function (e) {
      if (activeScene === 'loading') return;
      window.DR_AUDIO.unlock();
      keysHeld[e.code] = true;
      if (activeScene !== 'game') {
        if (window.DR_SCREENS && window.DR_SCREENS.onKeyDown) {
          window.DR_SCREENS.onKeyDown(activeScene, e.code);
        }
        return;
      }
      if (!ctxObj) return;
      if (e.code === 'Escape') {
        if (window.DR_UI && window.DR_UI.closeTopModal && window.DR_UI.closeTopModal(ctxObj)) return;
        ctxObj.dismissPopup();
      } else if (e.code === 'KeyI') {
        if (window.DR_UI && window.DR_UI.toggleInven) window.DR_UI.toggleInven(ctxObj);
      } else if (e.code === 'KeyH') {
        if (window.DR_UI && window.DR_UI.toggleHint) window.DR_UI.toggleHint(ctxObj);
      }
    });

    window.addEventListener('keyup', function (e) {
      keysHeld[e.code] = false;
    });
  }

  return {
    VIEW_W: VIEW_W,
    VIEW_H: VIEW_H,
    POPUP_W: POPUP_W,
    POPUP_H: POPUP_H,
    EASE: EASE,

    init: function () {
      canvas = document.getElementById('game-canvas');
      ctx = canvas ? canvas.getContext('2d') : null;
      if (ctx && ctx.setTransform) {
        ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
      if (canvas) bindEvents();
      lastTime = 0;
      if (rafId) cancelAnimationFrame(rafId);
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(loop);
      }
    },

    setScene: setScene,
    getScene: getScene,

    registerStage: function (chOrKey, stOrHandler, maybeHandler) {
      if (typeof stOrHandler === 'object' && stOrHandler !== null) {
        stageHandlers[String(chOrKey)] = stOrHandler;
      } else {
        stageHandlers[chOrKey + '-' + stOrHandler] = maybeHandler;
      }
    },

    hasStage: function (key) {
      return !!stageHandlers[key];
    },

    loadStage: async function (ch, st) {
      var key = ch + '-' + st;
      var sdata = window.DR_DATA && window.DR_DATA.stages[key];
      if (!sdata || activeScene === 'loading') return false;
      var handler = stageHandlers[key] || {
        init: function () {},
        onTap: function () { return false; }
      };
      transition = null;
      activePointer = null;
      pointerDragged = false;
      activeScene = 'loading';
      try {
        unloadStage();
        await window.stageProgress.load(stageJobs(key, sdata));
        curStageKey = key;
        curStageData = sdata;
        curHandler = handler;
        ctxObj = createStageContext(key, sdata, handler);
        window.DR_UI.onStageLoaded(ctxObj);
        activeScene = 'game';
        ctxObj._render(ctx);
        window.stageProgress.finish();
        return ctxObj;
      } catch (error) {
        console.error(error);
        window.stageProgress.fail();
        return false;
      }
    },

    restartStage: function () {
      if (!curStageData) return;
      return this.loadStage(curStageData.ch, curStageData.st, 0.25);
    },

    unloadStage: unloadStage,

    getContext: function () { return ctxObj; },
    getImg: getImg,
    preloadMenuImage: (path, chinese) => preloadImage(menuImages, path, chinese),
    logicalW: logicalW,
    logicalH: logicalH,
    createSprite: createSprite,
    drawSprite: drawSprite,
    drawImgCocos: drawImgCocos,
    tweenSprite: tweenSprite,
    updateTweens: updateTweens,
    hitTestSprite: hitTestSprite
  };
})();

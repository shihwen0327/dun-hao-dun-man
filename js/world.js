var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
/*
 * 走動式地圖（俯視角）：繪製、移動、碰撞、點擊尋路、NPC、互動偵測。
 * 只依賴 GAME_DATA（map / characters）與 Art（js/art.js）。不碰 Engine / UI / Save。
 *
 * 用法：
 *   var w = World.create(canvas, { joystick: el, onInteract: fn(target), onNear: fn(target|null), isUsable: fn(prop) });
 *   isUsable（可省略）：這個時段能不能用這個物件，決定頭上要不要畫小圖示；沒給就照 Engine 目前的作息表判斷。
 *   換區域／作業／潛行／玩家重置時一定會先 onNear(null) 再重新偵測，UI 的互動按鈕不會卡在舊目標。
 *   w.start();
 * target：{ kind: 'prop', prop, label } 或 { kind: 'npc', id, label }
 *
 * 潛行：有巡邏路線（patrol）的主管會畫出視線扇形（被牆壁和擋路的家具遮住）。
 *   w.setStealth({ range, angle, meterTime, meterMul, target: npcId, onCaught: fn, onMeter: fn(0~1) })
 *   身上有東西時待在視線裡，被盯量表會上升，滿了呼叫 onCaught；setStealth(null) 結束。
 */
(function (G) {
  'use strict';

  var FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC",sans-serif';
  var VIEW_TILES = 11; // 橫向約看到 11 格
  var PLAYER_SPEED = 4.6; // 格/秒（50 個月要走很多趟，走快一點比較不拖）
  var NPC_SPEED = 1.5;
  var RADIUS = 9; // 碰撞半徑（px）
  var NEAR_DIST = 44;
  var BARK_DIST = 50;
  var BARK_TIME = 2.5;
  var BARK_CD = 10;
  var MAX_STATIC_PX = 9000000; // 靜態圖層最多像素（避免大螢幕吃爆記憶體）
  var MAX_STATIC_DIM = 4096;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function dirFrom(dx, dy, fallback) {
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'up' : 'down';
  }
  function distToRect(px, py, rx, ry, rw, rh) {
    var dx = Math.max(rx - px, 0, px - (rx + rw));
    var dy = Math.max(ry - py, 0, py - (ry + rh));
    return Math.sqrt(dx * dx + dy * dy);
  }
  function isTyping(el) {
    if (!el || !el.tagName) return false;
    var t = el.tagName.toLowerCase();
    return t === 'input' || t === 'textarea' || t === 'button' || t === 'select' || el.isContentEditable;
  }
  // 固定種子亂數（草地紋理每次一樣）
  function seeded(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function create(canvas, opts) {
    opts = opts || {};
    var D = G.GAME_DATA || {};
    var M = opts.map || D.map; // 可指定地圖（出獄後用 D.mapOut）
    var CH = D.characters || {};
    if (!M) throw new Error(_T('World: 找不到 GAME_DATA.map'));

    var T = M.tile || 32;
    var GW = M.grid[0].length;
    var GH = M.grid.length;
    var MAPW = GW * T;
    var MAPH = GH * T;
    var ctx = canvas.getContext('2d');

    // ---------- 格子資料 ----------
    var blocked = new Uint8Array(GW * GH);
    var propAt = []; // 每格的可互動物件（點擊判定用）
    function ch(x, y) { return (y < 0 || y >= GH || x < 0 || x >= GW) ? '#' : M.grid[y].charAt(x); }
    (function buildGrid() {
      var x, y;
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        var c = ch(x, y);
        blocked[y * GW + x] = (c === '#' || c === 'F') ? 1 : 0;
      }
      (M.props || []).forEach(function (p) {
        for (var yy = p.y; yy < p.y + p.h; yy++) for (var xx = p.x; xx < p.x + p.w; xx++) {
          if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue;
          if (p.block) blocked[yy * GW + xx] = 1;
        }
      });
    })();
    // ---------- 活動區域（真實作息：每個時段只能待在一區） ----------
    var area = null;   // { rects: [{x,y,w,h}], spawn: {x,y} }；null＝不限制
    var escort = null; // 主管帶隊中：{ done, cfg, timer }
    function inArea(tx, ty) {
      if (!area) return true;
      for (var i = 0; i < area.rects.length; i++) {
        var r = area.rects[i];
        if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) return true;
      }
      return false;
    }
    function isBlocked(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return true;
      if (blocked[ty * GW + tx] === 1) return true;
      return !escort && !inArea(tx, ty);
    }
    var allInteractables = (M.props || []).filter(function (p) { return p.act || p.info || p.shop; });
    var interactables = allInteractables;
    function propInArea(p) {
      for (var yy = p.y; yy < p.y + p.h; yy++) for (var xx = p.x; xx < p.x + p.w; xx++) if (inArea(xx, yy)) return true;
      // 掛在牆上的物件：只要貼著區域邊緣就算
      return p.onWall && (inArea(p.x, p.y + 1) || inArea(p.x, p.y - 1));
    }
    function roomOf(id) {
      var rs = M.rooms || [];
      for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
      return null;
    }

    // ---------- A*（8 方向、不切角） ----------
    var NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
    function findPath(sx, sy, goals) {
      if (!goals.length) return null;
      var N = GW * GH;
      var gScore = new Float32Array(N), closed = new Uint8Array(N), from = new Int32Array(N);
      var isGoal = new Uint8Array(N);
      var i;
      for (i = 0; i < N; i++) { gScore[i] = 1e9; from[i] = -1; }
      goals.forEach(function (g) { isGoal[g[1] * GW + g[0]] = 1; });
      function h(x, y) {
        var best = 1e9;
        for (var k = 0; k < goals.length; k++) {
          var dx = Math.abs(goals[k][0] - x), dy = Math.abs(goals[k][1] - y);
          var v = Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
          if (v < best) best = v;
        }
        return best;
      }
      var start = sy * GW + sx;
      gScore[start] = 0;
      var open = [start], fS = {};
      fS[start] = h(sx, sy);
      while (open.length) {
        var bi = 0;
        for (i = 1; i < open.length; i++) if (fS[open[i]] < fS[open[bi]]) bi = i;
        var cur = open[bi];
        open[bi] = open[open.length - 1]; open.pop();
        if (closed[cur]) continue;
        closed[cur] = 1;
        var cx = cur % GW, cy = (cur - cx) / GW;
        if (isGoal[cur]) {
          var out = [];
          while (cur !== -1) { out.push([cur % GW, Math.floor(cur / GW)]); cur = from[cur]; }
          return out.reverse();
        }
        for (var n = 0; n < 8; n++) {
          var nx = cx + NB[n][0], ny = cy + NB[n][1];
          if (isBlocked(nx, ny)) continue;
          if (NB[n][0] && NB[n][1] && (isBlocked(cx + NB[n][0], cy) || isBlocked(cx, cy + NB[n][1]))) continue;
          var ni = ny * GW + nx;
          if (closed[ni]) continue;
          var g = gScore[cur] + NB[n][2];
          if (g < gScore[ni]) {
            gScore[ni] = g; from[ni] = cur; fS[ni] = g + h(nx, ny);
            open.push(ni);
          }
        }
      }
      return null;
    }
    function tileCenter(t) { return { x: t[0] * T + T / 2, y: t[1] * T + T / 2 }; }
    function pathToPoints(tiles) {
      var pts = [];
      for (var i = 1; i < tiles.length; i++) pts.push(tileCenter(tiles[i]));
      return pts;
    }
    function nearestWalkable(tx, ty, maxR) {
      if (!isBlocked(tx, ty)) return [tx, ty];
      for (var r = 1; r <= maxR; r++) {
        var best = null, bd = 1e9;
        for (var y = ty - r; y <= ty + r; y++) for (var x = tx - r; x <= tx + r; x++) {
          if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r || isBlocked(x, y)) continue;
          var d = (x - tx) * (x - tx) + (y - ty) * (y - ty);
          if (d < bd) { bd = d; best = [x, y]; }
        }
        if (best) return best;
      }
      return null;
    }
    // 物件四周可走的格子
    function goalsAroundRect(x, y, w, h) {
      var out = [], xx, yy;
      for (xx = x; xx < x + w; xx++) { out.push([xx, y - 1]); out.push([xx, y + h]); }
      for (yy = y; yy < y + h; yy++) { out.push([x - 1, yy]); out.push([x + w, yy]); }
      return out.filter(function (g) { return !isBlocked(g[0], g[1]); });
    }

    // ---------- 狀態 ----------
    var spawnX = (M.spawn ? M.spawn.x : 1) * T + T / 2;
    var spawnY = (M.spawn ? M.spawn.y : 1) * T + T / 2;
    var player = { x: spawnX, y: spawnY, dir: 'down', walking: false, phase: 0 };
    var path = null; // { pts:[], target, stuck, replans, lastPlan, npcTile }
    var tapMark = null; // 點擊位置提示
    var locked = false, running = false, raf = 0, lastT = 0;
    var keys = {};
    var joy = { active: false, id: null, vx: 0, vy: 0 };
    var floats = [];
    // nearKey 一開始給一個不可能的值：新地圖第一次偵測一定會通知 UI（避免沿用上一張地圖的按鈕文字）
    var nearTarget = null, nearKey = '\u0000';
    var focus = null; // 玩家點過的人／物件：走到了互動目標就是它，直到用搖桿走動或點別的地方
    var workshop = null;
    var cam = { x: 0, y: 0, snap: true };
    var view = { cssW: 0, cssH: 0, dpr: 1, zoom: 1 };
    var staticLayer = null, staticScale = 1, staticKey = '';
    var time = 0;
    var stealth = null; // 潛行任務進行中的設定
    var SIGHT = { range: 4.5, angle: 38 }; // 沒任務時也畫視線（淡色）
    var SPOT_FLASH = 0.3, spotFlash = 0; // 剛被看到時玩家身上閃紅圈

    function makeNpc(n) {
      return {
        id: n.id, def: n,
        x: n.x * T + T / 2, y: n.y * T + T / 2,
        dir: 'down', walking: false, phase: Math.random() * 6,
        pts: null, idle: rand(0.5, 2.5), patrolIdx: 0,
        bubble: null, barkCd: rand(1, 4), hold: 0
      };
    }
    var npcs = (M.npcs || []).map(makeNpc);
    function npcById(id) { for (var i = 0; i < npcs.length; i++) if (npcs[i].id === id) return npcs[i]; return null; }
    function charName(id) { return (CH[id] && CH[id].name) || id; }

    // ---------- 主管視線 ----------
    var DIR_ANG = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    function sightBlocked(px, py) {
      var tx = Math.floor(px / T), ty = Math.floor(py / T);
      if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return true;
      return blocked[ty * GW + tx] === 1;
    }
    /* 從 (x,y) 往 ang 方向看，最遠看到多遠（px） */
    function castRay(x, y, ang, max) {
      var step = 4, dx = Math.cos(ang) * step, dy = Math.sin(ang) * step;
      for (var d = step; d < max; d += step) { x += dx; y += dy; if (sightBlocked(x, y)) return d; }
      return max;
    }
    function watchers() { return npcs.filter(function (n) { return n.id === 'guard' && n.def.patrol; }); }
    function sightCfg() { return stealth || SIGHT; }
    /* 主管 n 看不看得到 (px,py)；回傳距離比例 0~1（越小越近），看不到回 -1 */
    function seesPoint(n, px, py) {
      var cfg = sightCfg(), R = cfg.range * T;
      var dx = px - n.x, dy = py - n.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) return -1;
      var diff = Math.atan2(dy, dx) - (n.look != null ? n.look : DIR_ANG[n.dir]);
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > cfg.angle * Math.PI / 180) return -1;
      if (castRay(n.x, n.y - 8, Math.atan2(dy + 8, dx), d) < d - 2) return -1;
      return d / R;
    }
    var SHIELD_MAX = 8;      // 開局保護最多撐幾秒（避免一直站在主管面前也不會被抓）
    var SHIELD_NEAR = 4;     // 主管 4 格內、臉朝你這邊也算「被盯著」
    /* 開局時有沒有主管正看著你，或就在旁邊朝著你 */
    function threatened() {
      return watchers().some(function (n) {
        if (seesPoint(n, player.x, player.y - 8) >= 0) return true;
        var dx = player.x - n.x, dy = player.y - n.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > SHIELD_NEAR * T) return false;
        var diff = Math.atan2(dy, dx) - (n.look != null ? n.look : DIR_ANG[n.dir]);
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > Math.PI / 2) return false;
        return castRay(n.x, n.y - 8, Math.atan2(dy, dx), d) >= d - 2; // 中間有牆或工作台擋著就不算
      });
    }
    function updateStealth(dt) {
      if (!stealth || locked) return;
      // 剛接任務時主管可能就站在旁邊：先保護到你離開他的視線，離開後再給 1.5 秒反應時間
      if (stealth.shield) {
        stealth.shieldT += dt;
        if (stealth.shieldT < SHIELD_MAX && threatened()) return;
        stealth.shield = false;
        stealth.grace = 1.5;
        return;
      }
      if (stealth.grace > 0) { stealth.grace -= dt; return; } // 離開掩護後，給一點時間反應
      var seenBy = null, best = 2;
      watchers().forEach(function (n) {
        var k = seesPoint(n, player.x, player.y - 8);
        if (k >= 0 && k < best) { best = k; seenBy = n; }
      });
      var before = stealth.meter;
      if (seenBy) {
        // 越近越快被認出來；主管會停下來盯著你
        stealth.meter += dt / stealth.meterTime * (1.6 - best) * (stealth.meterMul || 1);
        seenBy.hold = Math.max(seenBy.hold, 0.35);
        seenBy.look = Math.atan2(player.y - seenBy.y, player.x - seenBy.x);
        seenBy.alert = 0.6;
      } else {
        stealth.meter = Math.max(0, stealth.meter - dt * 0.35);
      }
      stealth.seen = !!seenBy;
      // 量表剛從 0 開始漲：閃一下提醒玩家
      if (before <= 0 && stealth.meter > 0) spotFlash = SPOT_FLASH;
      if (stealth.meter >= 1) {
        stealth.meter = 1;
        var cb = stealth.onCaught;
        stealth.caught = true;
        if (cb) cb();
        return;
      }
      if (stealth.onMeter && Math.abs(before - stealth.meter) > 0.001) stealth.onMeter(stealth.meter);
    }
    function drawSight() {
      var list = watchers();
      if (!list.length) return;
      var cfg = sightCfg(), R = cfg.range * T, half = cfg.angle * Math.PI / 180;
      list.forEach(function (n) {
        var base = n.look != null ? n.look : DIR_ANG[n.dir];
        var ox = n.x, oy = n.y - 8, rays = 22;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        for (var i = 0; i <= rays; i++) {
          var a = base - half + (2 * half) * i / rays;
          var d = castRay(ox, oy, a, R);
          ctx.lineTo(ox + Math.cos(a) * d, oy + Math.sin(a) * d);
        }
        ctx.closePath();
        var alert = n.alert > 0;
        // 淺色地板上也要看得到：填色加深，外框一律畫（沒任務時較淡）
        ctx.fillStyle = alert ? 'rgba(255,70,50,0.38)' : stealth ? 'rgba(255,200,40,0.36)' : 'rgba(255,200,40,0.2)';
        ctx.fill();
        ctx.strokeStyle = alert ? 'rgba(220,50,35,0.9)' : stealth ? 'rgba(215,145,10,0.85)' : 'rgba(215,150,20,0.45)';
        ctx.lineWidth = stealth ? 1.6 : 1;
        ctx.stroke();
      });
    }

    // ---------- 碰撞移動 ----------
    function collides(px, py) {
      var x0 = Math.floor((px - RADIUS) / T), x1 = Math.floor((px + RADIUS) / T);
      var y0 = Math.floor((py - RADIUS) / T), y1 = Math.floor((py + RADIUS) / T);
      for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
        if (!isBlocked(tx, ty)) continue;
        if (distToRect(px, py, tx * T, ty * T, T, T) < RADIUS - 0.01) return true;
      }
      return false;
    }
    // 分軸移動（貼牆滑動）；回傳實際移動距離
    function moveBy(dx, dy) {
      var ox = player.x, oy = player.y;
      if (dx && !collides(player.x + dx, player.y)) player.x += dx;
      else if (dx) {
        // 轉角輔助：差一點就過得去時，往垂直方向推一點
        var nudge = Math.abs(dx);
        if (!dy) {
          if (!collides(player.x + dx, player.y - 6) && !collides(player.x, player.y - nudge)) player.y -= nudge;
          else if (!collides(player.x + dx, player.y + 6) && !collides(player.x, player.y + nudge)) player.y += nudge;
        }
      }
      if (dy && !collides(player.x, player.y + dy)) player.y += dy;
      else if (dy) {
        var nd = Math.abs(dy);
        if (!dx) {
          if (!collides(player.x - 6, player.y + dy) && !collides(player.x - nd, player.y)) player.x -= nd;
          else if (!collides(player.x + 6, player.y + dy) && !collides(player.x + nd, player.y)) player.x += nd;
        }
      }
      player.x = clamp(player.x, RADIUS, MAPW - RADIUS);
      player.y = clamp(player.y, RADIUS, MAPH - RADIUS);
      var mx = player.x - ox, my = player.y - oy;
      return Math.sqrt(mx * mx + my * my);
    }

    // ---------- 互動目標 ----------
    function propTarget(p) { return { kind: 'prop', prop: p, label: p.label || p.id }; }
    function npcTarget(n) { return { kind: 'npc', id: n.id, label: charName(n.id) }; }
    function targetKey(t) { return t ? (t.kind === 'npc' ? 'npc:' + t.id : 'prop:' + t.prop.id) : ''; }
    function targetDist(t) {
      if (t.kind === 'npc') {
        var n = npcById(t.id);
        if (!n) return 1e9;
        var dx = n.x - player.x, dy = n.y - player.y;
        return Math.sqrt(dx * dx + dy * dy);
      }
      var p = t.prop;
      return distToRect(player.x, player.y, p.x * T, p.y * T, p.w * T, p.h * T);
    }
    function targetCenter(t) {
      if (t.kind === 'npc') { var n = npcById(t.id); return n ? { x: n.x, y: n.y - 20 } : { x: 0, y: 0 }; }
      return { x: (t.prop.x + t.prop.w / 2) * T, y: (t.prop.y + t.prop.h / 2) * T };
    }
    // 物件畫在格子上方的高度（px）：點擊判定和頭上小圖示都要讓開
    var OVERHANG = { hoop: 18, pullup: 16 };
    function propOverhang(p) { return OVERHANG[p.type] || 0; }

    // ---------- 可互動地點的小圖示（這個時段能做的才顯示） ----------
    var ACTS = (M === D.mapOut ? D.actionsOut : D.actions) || D.actions || {};
    var SHOP_ICON = '🛒';
    var iconT = -1, iconList = [];
    var motionMq = null;
    try { motionMq = G.matchMedia ? G.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { motionMq = null; }
    function reducedMotion() { return !!(motionMq && motionMq.matches); }
    // 這個時段能不能用：UI 可以傳 opts.isUsable(prop)；沒傳就照目前的作息表判斷
    function usableNow(p) {
      if (typeof opts.isUsable === 'function') { try { return !!opts.isUsable(p); } catch (e) { return true; } }
      if (p.shop) return true;
      var E = G.Engine, s = null;
      try { s = G.UI && G.UI._state ? G.UI._state() : null; } catch (e) { s = null; }
      if (!s || !E) return true;
      if (s.phase && s.phase !== 'plan') return false;
      var acts = E.actionsOf ? E.actionsOf(s) : ACTS;
      if (acts && !acts[p.act]) return false;
      var slot = E.slotNow ? E.slotNow(s) : null;
      return !slot || !slot.acts || slot.acts.indexOf(p.act) >= 0;
    }
    function propIcon(p) {
      if (p.shop) return SHOP_ICON;
      var a = p.act && ACTS[p.act];
      return a && a.icon ? a.icon : '';
    }
    function spotIcons() {
      if (iconT >= 0 && time - iconT < 0.3) return iconList;
      iconT = time;
      iconList = [];
      interactables.forEach(function (p) {
        if (!p.act && !p.shop) return; // 純說明（電視、公告欄）不放圖示
        var ic = propIcon(p);
        if (ic && usableNow(p)) iconList.push({ p: p, icon: ic });
      });
      return iconList;
    }
    function drawSpotIcons(cx, cy, vw, vh) {
      var list = spotIcons();
      if (!list.length) return;
      var still = reducedMotion();
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '13px ' + FONT;
      for (var i = 0; i < list.length; i++) {
        var p = list[i].p;
        if (nearTarget && nearTarget.kind === 'prop' && nearTarget.prop === p) continue; // 已經有 ▼ 了
        var mx = (p.x + p.w / 2) * T, my = p.y * T - propOverhang(p) - 10;
        if (mx < cx - 20 || mx > cx + vw + 20 || my < cy - 20 || my > cy + vh + 20) continue;
        if (!still) my += Math.sin(time * 2.2 + i * 1.3) * 1.8;
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = 'rgba(20,24,34,0.9)';
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#fff';
        ctx.fillText(list[i].icon, mx, my + 0.5);
      }
      ctx.restore();
    }

    var NPC_NEAR = 48;   // 人物 1.5 格內優先
    var PROP_EDGE = 32;  // 物件要比人「明顯更近」才會贏（物件量邊緣、人量中心，兩者不公平）
    var FOCUS_REACH = NEAR_DIST + 12; // 點過的目標在這個距離內就鎖定它
    // 目標還在不在目前的地圖／區域（換區、移監、出獄後，舊目標要作廢）
    function targetValid(t) {
      if (!t) return false;
      if (t.kind === 'npc') return !!npcById(t.id);
      return interactables.indexOf(t.prop) >= 0;
    }
    function emitNear(t) {
      if (opts.onNear) { try { opts.onNear(t); } catch (e) { console.error(e); } }
    }
    // 換地圖／區域／作業／潛行時：清掉舊的互動目標、先通知 UI 清空，再重新找一次
    function resetNear() {
      focus = null;
      nearTarget = null;
      nearKey = '';
      iconT = -1;
      emitNear(null);
      computeNear();
    }
    function computeNear() {
      if (focus && !targetValid(focus)) focus = null;
      var best = null, bd = NEAR_DIST;
      interactables.forEach(function (p) {
        // onWall 物件（掛在牆上的公告欄）：矩形就是牆那排，量到矩形即可
        var d = distToRect(player.x, player.y, p.x * T, p.y * T, p.w * T, p.h * T);
        if (d <= bd) { bd = d; best = p; }
      });
      var bestN = null, nd = NPC_NEAR;
      npcs.forEach(function (n) {
        var dx = n.x - player.x, dy = n.y - player.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= nd) { nd = d; bestN = n; }
      });
      // 室友就在旁邊時優先跟人互動；物件只有明顯更近才搶走
      if (bestN && best && bd + PROP_EDGE < nd) bestN = null;
      var pick = bestN ? npcTarget(bestN) : best ? propTarget(best) : null;
      // 點過的目標：走過去的路上、或走到了，互動目標都是它（不會被旁邊的工作台搶走）
      if (focus) {
        var walking = path && path.target && targetKey(path.target) === targetKey(focus);
        if (walking || targetDist(focus) <= FOCUS_REACH) pick = focus;
      }
      var key = targetKey(pick);
      if (key !== nearKey) {
        nearKey = key;
        nearTarget = pick;
        emitNear(nearTarget);
      } else if (!nearTarget !== !pick) {
        nearTarget = pick; // 保險：key 一樣但目標被清掉了，補回來（不重複通知）
      }
    }
    function fireInteract(t) {
      if (locked || !t) return;
      if (!targetValid(t)) { resetNear(); return; } // 目標已經不在這張地圖／這一區
      var c = targetCenter(t);
      player.dir = dirFrom(c.x - player.x, c.y - player.y, player.dir);
      player.walking = false;
      if (t.kind === 'npc') {
        var n = npcById(t.id);
        if (n) { n.dir = dirFrom(player.x - n.x, player.y - n.y, n.dir); n.hold = 3; n.bubble = null; }
      }
      if (opts.onInteract) { try { opts.onInteract(t); } catch (e) { console.error(e); } }
    }

    // ---------- 點擊尋路 ----------
    function startPathTo(goals, target) {
      var stx = Math.floor(player.x / T), sty = Math.floor(player.y / T);
      if (isBlocked(stx, sty)) { var w = nearestWalkable(stx, sty, 2); if (w) { stx = w[0]; sty = w[1]; } }
      var tiles = findPath(stx, sty, goals);
      if (!tiles) { path = null; return false; }
      var pts = pathToPoints(tiles);
      if (!pts.length) pts.push(tileCenter(tiles[0]));
      var prevReplans = path && path.target && target && targetKey(path.target) === targetKey(target) ? path.replans : 0;
      path = { pts: pts, target: target || null, stuck: 0, replans: prevReplans, lastPlan: time, npcTile: null };
      if (target && target.kind === 'npc') {
        var n = npcById(target.id);
        if (n) path.npcTile = Math.floor(n.x / T) + ',' + Math.floor(n.y / T);
      }
      return true;
    }
    function pathToNpc(n, target) {
      var tx = Math.floor(n.x / T), ty = Math.floor(n.y / T);
      // 他站的格子和四周 8 格，能走的都可以當終點（站在門口、走到一半時也找得到路）
      var goals = [], dx, dy;
      for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) if (!isBlocked(tx + dx, ty + dy)) goals.push([tx + dx, ty + dy]);
      if (goals.length && startPathTo(goals, target)) return true;
      var w = nearestWalkable(tx, ty, 3);
      return w ? startPathTo([w], target) : false;
    }
    function hitTest(wx, wy) {
      // NPC 優先（範圍含頭和頭上的名牌：腳上方 0～64px）
      var best = null, bd = 1e9;
      npcs.forEach(function (n) {
        if (Math.abs(wx - n.x) <= 22 && wy >= n.y - 66 && wy <= n.y + 10) {
          var d = Math.abs(wx - n.x) + Math.abs(wy - (n.y - 28));
          if (d < bd) { bd = d; best = npcTarget(n); }
        }
      });
      if (best) return best;
      // 物件：範圍含畫在格子上方的部分（籃板、單槓），手指點偏一點也算
      var bp = null, pd = 1e9, i, p, d;
      for (i = 0; i < interactables.length; i++) {
        p = interactables[i];
        var top = p.y * T - 6 - propOverhang(p);
        if (wx >= p.x * T - 6 && wx <= (p.x + p.w) * T + 6 && wy >= top && wy <= (p.y + p.h) * T + 6) {
          d = distToRect(wx, wy, p.x * T, p.y * T, p.w * T, p.h * T);
          if (d < pd) { pd = d; bp = p; }
        }
      }
      if (bp) return propTarget(bp);
      // 點到牆上（掛在牆上的裝飾、籃框後面的牆）：算給貼著那面牆、最近的物件
      if (ch(Math.floor(wx / T), Math.floor(wy / T)) === '#') {
        for (i = 0; i < interactables.length; i++) {
          p = interactables[i];
          d = distToRect(wx, wy, p.x * T, p.y * T, p.w * T, p.h * T);
          if (d <= T * 0.9 && d < pd) { pd = d; bp = p; }
        }
        if (bp) return propTarget(bp);
      }
      return null;
    }
    // 走到人／物件旁邊（target 會在走到時互動）
    function walkTo(t) {
      path = null;
      if (t.kind === 'npc') { var n = npcById(t.id); return n ? pathToNpc(n, t) : false; }
      var p = t.prop;
      return startPathTo(goalsAroundRect(p.x, p.y, p.w, p.h), t);
    }
    function onTap(wx, wy) {
      var hit = hitTest(wx, wy);
      tapMark = { x: wx, y: wy, t: 0.6 };
      if (hit) {
        focus = hit; // 鎖定：走到了互動目標就是它
        if (hit.kind === 'npc') { var hn = npcById(hit.id); if (hn && hn.id !== 'guard') hn.hold = Math.max(hn.hold, 4); } // 被點的人先停下來等你
        if (targetDist(hit) <= NEAR_DIST) { path = null; computeNear(); fireInteract(hit); return; }
        walkTo(hit);
        computeNear();
        return;
      }
      focus = null; // 點別的地方就解除鎖定
      var tx = Math.floor(wx / T), ty = Math.floor(wy / T);
      var g = nearestWalkable(tx, ty, 3);
      if (!g) { computeNear(); return; }
      path = null;
      startPathTo([g], null);
      computeNear();
    }
    function cancelPath() { path = null; }

    // ---------- 輸入：鍵盤 ----------
    var KEYMAP = {
      ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r'
    };
    function keyId(e) {
      if (e.code && KEYMAP[e.code]) return KEYMAP[e.code];
      var k = (e.key || '').toLowerCase();
      if (k === 'w' || k === 'arrowup' || k === 'up') return 'u';
      if (k === 's' || k === 'arrowdown' || k === 'down') return 'd';
      if (k === 'a' || k === 'arrowleft' || k === 'left') return 'l';
      if (k === 'd' || k === 'arrowright' || k === 'right') return 'r';
      return null;
    }
    function onKeyDown(e) {
      if (isTyping(e.target) || isTyping(document.activeElement)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var id = keyId(e);
      if (id) {
        if (!locked) { keys[id] = true; cancelPath(); }
        e.preventDefault();
        return;
      }
      var k = e.key;
      if (k === ' ' || k === 'Enter' || k === 'e' || k === 'E' || e.code === 'Space') {
        if (e.repeat) { e.preventDefault(); return; }
        if (!locked) { e.preventDefault(); api.interact(); }
      }
    }
    function onKeyUp(e) {
      var id = keyId(e);
      if (id) keys[id] = false;
    }
    function onBlur() { keys = {}; }

    // ---------- 輸入：虛擬搖桿 ----------
    var joyEl = opts.joystick || null;
    var knob = joyEl ? joyEl.querySelector('.knob') : null;
    function joySet(dx, dy) { if (knob) knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function joyMove(e) {
      var r = joyEl.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var R = Math.max(10, r.width / 2 - (knob ? knob.offsetWidth / 4 : 0));
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; d = R; }
      joySet(dx, dy);
      var m = d / R;
      if (m < 0.18 || locked) { joy.vx = 0; joy.vy = 0; return; }
      var s = (m - 0.18) / 0.82; // 死區後重新映射到 0~1
      s = Math.min(1, 0.35 + s * 0.65);
      joy.vx = dx / d * s; joy.vy = dy / d * s;
      cancelPath();
    }
    function joyDown(e) {
      if (locked || joy.active) return;
      joy.active = true; joy.id = e.pointerId;
      try { joyEl.setPointerCapture(e.pointerId); } catch (err) { /* 舊瀏覽器 */ }
      joyMove(e);
      e.preventDefault();
    }
    function joyMoveH(e) { if (joy.active && e.pointerId === joy.id) { joyMove(e); e.preventDefault(); } }
    function joyUp(e) { if (joy.active && e.pointerId === joy.id) joyRelease(); }
    function joyRelease() { joy.active = false; joy.id = null; joy.vx = 0; joy.vy = 0; joySet(0, 0); }

    // ---------- 輸入：點地圖 ----------
    function canvasDown(e) {
      if (locked) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      var r = canvas.getBoundingClientRect();
      var wx = cam.x + (e.clientX - r.left) / view.zoom;
      var wy = cam.y + (e.clientY - r.top) / view.zoom;
      e.preventDefault();
      onTap(wx, wy);
    }

    // ---------- 尺寸 ----------
    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      var dpr = Math.min(2, G.devicePixelRatio || 1);
      var bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      var widthChanged = w !== view.cssW || dpr !== view.dpr;
      view.cssW = w; view.cssH = h; view.dpr = dpr;
      // 電腦寬螢幕多看幾格（不然一格會放得很大）；手機維持 11 格
      view.zoom = w / (Math.max(VIEW_TILES, Math.min(17, Math.round(w / 56))) * T);
      if (widthChanged) buildStatic();
      clampCam(true);
      if (!running) draw();
    }

    // ---------- 靜態圖層（地板／牆／物件／房名） ----------
    function buildStatic() {
      var s = view.zoom * view.dpr;
      var maxS = Math.min(Math.sqrt(MAX_STATIC_PX / (MAPW * MAPH)), MAX_STATIC_DIM / Math.max(MAPW, MAPH));
      s = Math.min(s, maxS);
      var key = s.toFixed(4) + '|' + workshop;
      if (staticLayer && key === staticKey) return;
      staticKey = key;
      staticScale = s;
      if (!staticLayer) staticLayer = document.createElement('canvas');
      staticLayer.width = Math.ceil(MAPW * s);
      staticLayer.height = Math.ceil(MAPH * s);
      var c = staticLayer.getContext('2d');
      c.setTransform(s, 0, 0, s, 0, 0);
      c.clearRect(0, 0, MAPW, MAPH);
      drawStatic(c);
    }

    function floorColorAt(x, y) {
      var rs = M.rooms || [];
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i];
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r;
      }
      return null;
    }

    function drawStatic(c) {
      var x, y, i;
      c.fillStyle = '#1d2230';
      c.fillRect(0, 0, MAPW, MAPH);
      // 1) 沒被房間蓋到的地板／門／圍籬底色
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        var k = ch(x, y);
        if (k === ',' || k === 'F') { c.fillStyle = '#8cbf7a'; c.fillRect(x * T, y * T, T, T); }
        else if (k === '.') { c.fillStyle = '#c9c2b2'; c.fillRect(x * T, y * T, T, T); }
      }
      // 2) 房間地板＋格線
      (M.rooms || []).forEach(function (r) {
        var rx = r.x * T, ry = r.y * T, rw = r.w * T, rh = r.h * T;
        c.fillStyle = r.floor;
        c.fillRect(rx, ry, rw, rh);
        if (r.outdoor) {
          drawGrass(c, r);
        } else {
          c.strokeStyle = r.line;
          c.lineWidth = 1;
          c.beginPath();
          for (var gx = 1; gx < r.w; gx++) { c.moveTo(rx + gx * T + 0.5, ry); c.lineTo(rx + gx * T + 0.5, ry + rh); }
          for (var gy = 1; gy < r.h; gy++) { c.moveTo(rx, ry + gy * T + 0.5); c.lineTo(rx + rw, ry + gy * T + 0.5); }
          c.stroke();
          // 牆腳陰影（上緣、左右）
          var gr = c.createLinearGradient(0, ry, 0, ry + 14);
          gr.addColorStop(0, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = gr; c.fillRect(rx, ry, rw, 14);
          c.fillStyle = 'rgba(0,0,0,0.08)';
          c.fillRect(rx, ry, 4, rh); c.fillRect(rx + rw - 4, ry, 4, rh);
        }
      });
      // 3) 門
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) if (ch(x, y) === 'd') drawDoor(c, x, y);
      // 4) 牆
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) if (ch(x, y) === '#') drawWall(c, x, y);
      // 5) 圍籬
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) if (ch(x, y) === 'F') drawFence(c, x, y);
      // 6) 房名（淡淡的）
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      (M.rooms || []).forEach(function (r) {
        c.font = 'bold ' + (r.h <= 2 ? 13 : 16) + 'px ' + FONT;
        c.fillStyle = r.outdoor ? 'rgba(20,60,20,0.22)' : 'rgba(0,0,0,0.16)';
        var ly = r.h <= 2 ? (r.y + r.h / 2) * T : (r.y + r.h - 0.5) * T - 2;
        if (r.id === 'cell' || r.outdoor) ly = (r.y + r.h / 2) * T;
        c.fillText(r.name, (r.x + r.w / 2) * T, ly);
      });
      // 7) 物件
      var Art = G.Art;
      (M.props || []).forEach(function (p) {
        if (Art && Art.drawProp) {
          c.save();
          try { Art.drawProp(c, p, T, { workshop: workshop }); } catch (e) { console.error('drawProp', p.id, e); }
          c.restore();
        } else {
          c.fillStyle = p.block ? 'rgba(90,70,50,0.8)' : 'rgba(90,70,50,0.35)';
          c.fillRect(p.x * T + 3, p.y * T + 3, p.w * T - 6, p.h * T - 6);
        }
      });
      // 防呆：避免 Art 改了狀態
      c.globalAlpha = 1;
    }

    function drawGrass(c, r) {
      var rnd = seeded(r.x * 131 + r.y * 7 + 99);
      var rx = r.x * T, ry = r.y * T, rw = r.w * T, rh = r.h * T;
      // 淡淡的斑塊
      for (var i = 0; i < r.w * r.h * 0.6; i++) {
        var px = rx + rnd() * rw, py = ry + rnd() * rh, rr = 10 + rnd() * 22;
        c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(30,80,30,0.06)';
        c.beginPath(); c.ellipse(px, py, rr, rr * 0.6, 0, 0, Math.PI * 2); c.fill();
      }
      // 草葉
      c.strokeStyle = r.line || '#7fb06e';
      c.lineWidth = 1.2;
      c.lineCap = 'round';
      c.beginPath();
      for (var j = 0; j < r.w * r.h * 3; j++) {
        var gx = rx + rnd() * rw, gy = ry + 4 + rnd() * (rh - 4);
        c.moveTo(gx, gy); c.lineTo(gx - 1.5, gy - 4);
        c.moveTo(gx + 2, gy); c.lineTo(gx + 3, gy - 3.5);
      }
      c.stroke();
      // 跑道白線（繞場一圈）
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 2;
      roundRect(c, rx + 14, ry + 14, rw - 28, rh - 28, 40);
      c.stroke();
      // 牆腳陰影
      var gr = c.createLinearGradient(0, ry, 0, ry + 14);
      gr.addColorStop(0, 'rgba(0,0,0,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.fillRect(rx, ry, rw, 14);
    }

    function isWallish(x, y) { var k = ch(x, y); return k === '#'; }
    function drawWall(c, x, y) {
      var px = x * T, py = y * T;
      var below = ch(x, y + 1), above = ch(x, y - 1);
      var frontFace = y + 1 < GH && below !== '#' && below !== 'F';
      // 牆頂
      c.fillStyle = '#323948';
      c.fillRect(px, py, T, T);
      // 上緣亮邊（牆的厚度感）
      if (!isWallish(x, y - 1) || y === 0) {
        c.fillStyle = '#5f697e';
        c.fillRect(px, py, T, 3);
      } else {
        c.fillStyle = 'rgba(255,255,255,0.04)';
        c.fillRect(px, py, T, 2);
      }
      // 左右接到地板的邊線
      if (x > 0 && !isWallish(x - 1, y) && ch(x - 1, y) !== 'F') { c.fillStyle = '#4b5366'; c.fillRect(px, py, 2, T); }
      if (x < GW - 1 && !isWallish(x + 1, y) && ch(x + 1, y) !== 'F') { c.fillStyle = '#4b5366'; c.fillRect(px + T - 2, py, 2, T); }
      // 正面（下方是地板 → 畫出牆面）
      if (frontFace) {
        var fh = 12;
        var gr = c.createLinearGradient(0, py + T - fh, 0, py + T);
        gr.addColorStop(0, '#6a7389'); gr.addColorStop(1, '#4e566a');
        c.fillStyle = gr;
        c.fillRect(px, py + T - fh, T, fh);
        c.fillStyle = 'rgba(255,255,255,0.12)';
        c.fillRect(px, py + T - fh, T, 1);
        // 地板上的陰影
        c.fillStyle = 'rgba(0,0,0,0.12)';
        c.fillRect(px, py + T, T, 4);
      }
      void above;
    }

    function drawDoor(c, x, y) {
      var px = x * T, py = y * T;
      var horizWall = isWallish(x - 1, y) || isWallish(x + 1, y);
      var r = floorColorAt(x, y + 1) || floorColorAt(x, y - 1);
      c.fillStyle = r ? r.floor : '#b9bec8';
      if (r && r.outdoor) c.fillStyle = '#b9bec8';
      c.fillRect(px, py, T, T);
      if (horizWall) {
        // 門檻
        var gr = c.createLinearGradient(0, py + T / 2 - 4, 0, py + T / 2 + 4);
        gr.addColorStop(0, '#8a8f99'); gr.addColorStop(1, '#6d727c');
        c.fillStyle = gr;
        c.fillRect(px + 2, py + T / 2 - 4, T - 4, 8);
        c.fillStyle = 'rgba(255,255,255,0.25)';
        c.fillRect(px + 2, py + T / 2 - 4, T - 4, 1);
        // 門框
        c.fillStyle = '#262c38';
        c.fillRect(px, py, 3, T); c.fillRect(px + T - 3, py, 3, T);
        c.fillStyle = '#8a6a3f';
        c.fillRect(px + 3, py, 2, T); c.fillRect(px + T - 5, py, 2, T);
      } else {
        c.fillStyle = '#7a7f89';
        c.fillRect(px + T / 2 - 4, py + 2, 8, T - 4);
        c.fillStyle = '#262c38';
        c.fillRect(px, py, T, 3); c.fillRect(px, py + T - 3, T, 3);
      }
    }

    function drawFence(c, x, y) {
      var px = x * T, py = y * T;
      var horiz = ch(x - 1, y) === 'F' || ch(x + 1, y) === 'F';
      var vert = ch(x, y - 1) === 'F' || ch(x, y + 1) === 'F';
      // 鐵絲網（斜格，只畫在網帶內）
      c.save();
      c.beginPath();
      if (horiz) c.rect(px, py + T / 2 - 9, T, 18);
      if (vert) c.rect(px + T / 2 - 9, py, 18, T);
      c.clip();
      c.fillStyle = 'rgba(40,50,60,0.12)';
      c.fillRect(px, py, T, T);
      c.strokeStyle = 'rgba(70,80,95,0.7)';
      c.lineWidth = 1;
      c.beginPath();
      for (var i = -T; i < T * 2; i += 6) {
        c.moveTo(px + i, py); c.lineTo(px + i + T, py + T);
        c.moveTo(px + i + T, py); c.lineTo(px + i, py + T);
      }
      c.stroke();
      c.restore();
      // 鐵管
      c.fillStyle = '#5c6575';
      if (horiz) { c.fillRect(px, py + T / 2 - 10, T, 2); c.fillRect(px, py + T / 2 + 8, T, 2); }
      if (vert) { c.fillRect(px + T / 2 - 10, py, 2, T); c.fillRect(px + T / 2 + 8, py, 2, T); }
      // 柱子
      c.fillStyle = '#3d4452';
      c.beginPath(); c.arc(px + T / 2, py + T / 2, 3.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath(); c.arc(px + T / 2 - 1, py + T / 2 - 1, 1.2, 0, Math.PI * 2); c.fill();
    }

    function roundRect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    }

    // ---------- 攝影機 ----------
    // 地圖右上角有一排按鈕（約 52px 高）：攝影機可以往上多留這段空間，最上排的東西才不會被蓋住
    var TOP_PAD_CSS = 52;
    function topPad() { return TOP_PAD_CSS / view.zoom; }
    function camTarget() {
      var vw = view.cssW / view.zoom, vh = view.cssH / view.zoom, tp = topPad();
      var tx = player.x - vw / 2, ty = player.y - 20 - vh / 2;
      tx = vw >= MAPW ? (MAPW - vw) / 2 : clamp(tx, 0, MAPW - vw);
      ty = vh >= MAPH + tp ? (MAPH - vh) / 2 - tp / 2 : clamp(ty, -tp, MAPH - vh);
      return { x: tx, y: ty };
    }
    function clampCam(snap) {
      var t = camTarget();
      if (snap || cam.snap) { cam.x = t.x; cam.y = t.y; cam.snap = false; return; }
      var vw = view.cssW / view.zoom, vh = view.cssH / view.zoom;
      cam.x = vw >= MAPW ? t.x : clamp(cam.x, 0, MAPW - vw);
      cam.y = vh >= MAPH + topPad() ? t.y : clamp(cam.y, -topPad(), MAPH - vh);
    }

    // ---------- 更新 ----------
    function update(dt) {
      time += dt;
      // 玩家輸入
      var ix = 0, iy = 0;
      if (!locked) {
        if (keys.l) ix -= 1; if (keys.r) ix += 1; if (keys.u) iy -= 1; if (keys.d) iy += 1;
        var kl = Math.sqrt(ix * ix + iy * iy);
        if (kl > 0) { ix /= kl; iy /= kl; }
        if (joy.vx || joy.vy) { ix += joy.vx; iy += joy.vy; }
        var il = Math.sqrt(ix * ix + iy * iy);
        if (il > 1) { ix /= il; iy /= il; }
      }
      var spd = PLAYER_SPEED * T * dt;
      var moved = 0;
      if (!locked && (ix || iy)) {
        path = null;
        focus = null; // 自己用搖桿／方向鍵走動：解除點選的鎖定
        player.dir = dirFrom(ix, iy, player.dir);
        moved = moveBy(ix * spd, iy * spd);
      } else if ((!locked || escort) && path) {
        moved = followPath(spd, dt);
      }
      if (escort && !path) finishEscort();
      player.walking = moved > 0.05;
      if (player.walking) player.phase += moved * 0.22;

      // NPC
      for (var i = 0; i < npcs.length; i++) updateNpc(npcs[i], dt);
      updateStealth(dt);

      // 互動偵測
      if (!locked) computeNear();

      // 浮動文字
      for (var f = floats.length - 1; f >= 0; f--) { floats[f].t += dt; if (floats[f].t >= floats[f].life) floats.splice(f, 1); }
      if (tapMark) { tapMark.t -= dt; if (tapMark.t <= 0) tapMark = null; }
      if (spotFlash > 0) spotFlash = Math.max(0, spotFlash - dt);

      // 攝影機平滑跟隨
      var tgt = camTarget();
      var a = 1 - Math.exp(-dt * 9);
      cam.x += (tgt.x - cam.x) * a;
      cam.y += (tgt.y - cam.y) * a;
      clampCam(false);
    }

    function followPath(spd, dt) {
      var t = path.target;
      // NPC 目標：靠得夠近就停；NPC 換格了就重算
      if (t && t.kind === 'npc') {
        var n = npcById(t.id);
        if (!n) { path = null; return 0; }
        if (targetDist(t) <= 36) { path = null; fireInteract(t); return 0; }
        var nt = Math.floor(n.x / T) + ',' + Math.floor(n.y / T);
        if (nt !== path.npcTile && time - path.lastPlan > 0.4) {
          var keep = path.replans;
          if (!pathToNpc(n, t)) {
            path = null;
            if (targetDist(t) <= NEAR_DIST) fireInteract(t); // 重算失敗但已經夠近，就直接互動
            return 0;
          }
          path.replans = keep;
        }
      }
      if (!path.pts.length) return arrive();
      var wp = path.pts[0];
      var dx = wp.x - player.x, dy = wp.y - player.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 2.5) { path.pts.shift(); return path.pts.length ? 0.1 : arrive(); }
      var step = Math.min(spd, d);
      player.dir = dirFrom(dx, dy, player.dir);
      var m = moveBy(dx / d * step, dy / d * step);
      if (m < step * 0.3) {
        path.stuck += dt;
        if (path.stuck > 0.5) {
          var tg = path.target; path = null;
          if (tg && targetDist(tg) <= NEAR_DIST) fireInteract(tg);
        }
      } else path.stuck = 0;
      return m;
    }
    function arrive() {
      var t = path.target;
      if (!t) { path = null; return 0; }
      if (t.kind === 'npc') {
        if (targetDist(t) <= NEAR_DIST + 8) { path = null; fireInteract(t); return 0; }
        path.replans++;
        var n = npcById(t.id);
        var rp = path.replans;
        if (rp > 5 || !n || !pathToNpc(n, t)) {
          path = null;
          if (n && targetDist(t) <= NEAR_DIST + 12) fireInteract(t);
          return 0;
        }
        path.replans = rp;
        return 0;
      }
      path = null;
      if (targetDist(t) <= NEAR_DIST + 8) fireInteract(t);
      return 0;
    }

    function updateNpc(n, dt) {
      var def = n.def;
      if (n.bubble) { n.bubble.t -= dt; if (n.bubble.t <= 0) n.bubble = null; }
      if (n.barkCd > 0) n.barkCd -= dt;
      var pdx = player.x - n.x, pdy = player.y - n.y;
      var pd = Math.sqrt(pdx * pdx + pdy * pdy);
      var barks = CH[n.id] && CH[n.id].barks;
      if (!locked && barks && barks.length && pd < BARK_DIST && n.barkCd <= 0 && !n.bubble) {
        n.bubble = { text: barks[Math.floor(Math.random() * barks.length)], t: BARK_TIME, lines: null };
        n.barkCd = BARK_CD;
      }
      if (n.alert > 0) n.alert -= dt;
      // 玩家點了他、或走到 2 格內：停下來轉頭看你（主管照樣巡邏）
      if (n.id !== 'guard') {
        var tapped = (path && path.target && path.target.kind === 'npc' && path.target.id === n.id) ||
          (focus && focus.kind === 'npc' && focus.id === n.id && pd < T * 3);
        if (tapped || pd < T * 2) {
          n.hold = Math.max(n.hold, 2.5);
          if (pd > 1) n.dir = dirFrom(pdx, pdy, n.dir);
        }
        // 潛行任務的收件人整段任務都待在原地
        if (stealth && stealth.target === n.id) n.hold = Math.max(n.hold, 0.5);
      }
      if (n.hold > 0) { n.hold -= dt; n.walking = false; return; }
      n.look = null;
      if (n.pts && n.pts.length) {
        var wp = n.pts[0];
        var dx = wp.x - n.x, dy = wp.y - n.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        var step = NPC_SPEED * T * dt;
        if (d <= step) { n.x = wp.x; n.y = wp.y; n.pts.shift(); }
        else { n.x += dx / d * step; n.y += dy / d * step; }
        n.dir = dirFrom(dx, dy, n.dir);
        n.walking = true;
        n.phase += Math.min(step, d) * 0.22;
        if (!n.pts.length) { n.pts = null; n.idle = def.patrol ? rand(0.8, 1.6) : rand(1.5, 4); }
        return;
      }
      n.walking = false;
      // 講話中（鎖定）就原地待著
      if (locked) return;
      n.idle -= dt;
      if (n.idle > 0) {
        // 偶爾轉頭
        if (Math.random() < dt * 0.25) n.dir = ['down', 'left', 'right', 'up'][Math.floor(Math.random() * 4)];
        return;
      }
      var sx = Math.floor(n.x / T), sy = Math.floor(n.y / T);
      var goal = null;
      if (def.patrol && def.patrol.length) {
        n.patrolIdx = (n.patrolIdx + 1) % def.patrol.length;
        goal = def.patrol[n.patrolIdx];
      } else {
        var room = def.room ? roomOf(def.room) : null;
        var R = def.range || 2;
        for (var tries = 0; tries < 12 && !goal; tries++) {
          var gx = def.x + Math.round(rand(-R, R)), gy = def.y + Math.round(rand(-R, R));
          if (isBlocked(gx, gy)) continue;
          if (gx === sx && gy === sy) continue;
          if (room && (gx < room.x || gx >= room.x + room.w || gy < room.y || gy >= room.y + room.h)) continue;
          goal = [gx, gy];
        }
      }
      if (!goal) { n.idle = rand(1, 2); return; }
      var tiles = findPath(sx, sy, [goal]);
      if (tiles && tiles.length > 1) n.pts = pathToPoints(tiles);
      else n.idle = rand(1, 2);
    }

    // ---------- 區域切換 ----------
    function roomsToRects(ids) {
      return (ids || []).map(function (id) { var r = roomOf(id); return r ? { x: r.x, y: r.y, w: r.w, h: r.h } : null; })
        .filter(Boolean);
    }
    function applyArea(cfg) {
      if (!cfg) { area = null; interactables = allInteractables; return; }
      area = { rects: roomsToRects(cfg.rooms), spawn: cfg.spawn || null };
      interactables = allInteractables.filter(propInArea);
      if (cfg.npcs) {
        npcs.length = 0;
        cfg.npcs.forEach(function (n) { npcs.push(makeNpc(n)); });
      }
      if (view.cssW && !running) draw();
    }
    function placeAtSpawn() {
      if (!area || !area.spawn) return;
      player.x = area.spawn.x * T + T / 2;
      player.y = area.spawn.y * T + T / 2;
      player.dir = 'down';
      player.walking = false;
      path = null;
      clampCam(true);
    }
    function finishEscort() {
      if (!escort) return;
      var e = escort;
      escort = null;
      clearTimeout(e.timer);
      path = null;
      applyArea(e.cfg);
      placeAtSpawn();
      resetNear();
      if (e.done) { try { e.done(); } catch (err) { console.error(err); } }
    }

    // ---------- 繪製 ----------
    function draw() {
      if (!view.cssW || !staticLayer) return;
      var dpr = view.dpr, z = view.zoom, zd = z * dpr;
      // 對齊裝置像素，避免畫面抖動
      var cx = Math.round(cam.x * zd) / zd, cy = Math.round(cam.y * zd) / zd;
      var vw = view.cssW / z, vh = view.cssH / z;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#1d2230';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // 靜態圖層：只貼看得到的部分
      var x0 = Math.max(0, cx), y0 = Math.max(0, cy);
      var x1 = Math.min(MAPW, cx + vw), y1 = Math.min(MAPH, cy + vh);
      if (x1 > x0 && y1 > y0) {
        var S = staticScale;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(staticLayer,
          x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S,
          (x0 - cx) * zd, (y0 - cy) * zd, (x1 - x0) * zd, (y1 - y0) * zd);
      }
      ctx.setTransform(zd, 0, 0, zd, -cx * zd, -cy * zd);

      // 不能去的區域蓋一層暗色
      if (area && !escort) {
        ctx.fillStyle = 'rgba(10,12,20,0.55)';
        ctx.beginPath();
        ctx.rect(0, 0, MAPW, MAPH);
        area.rects.forEach(function (r) { ctx.rect(r.x * T + r.w * T, r.y * T, -r.w * T, r.h * T); });
        ctx.fill('evenodd');
      }

      // 點擊位置提示
      if (tapMark) {
        var ta = tapMark.t / 0.6;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * ta) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(tapMark.x, tapMark.y, 6 + (1 - ta) * 8, (6 + (1 - ta) * 8) * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      drawSight();

      // 人物（依 y 排序）
      var ents = [{ id: 'ayi', o: player, npc: false }];
      for (var i = 0; i < npcs.length; i++) ents.push({ id: npcs[i].id, o: npcs[i], npc: true });
      // 玩家稍微優先：y 差 6px 以內時玩家畫在上面
      ents.sort(function (a, b) { return (a.o.y + (a.npc ? 0 : 6)) - (b.o.y + (b.npc ? 0 : 6)); });
      var Art = G.Art;
      for (i = 0; i < ents.length; i++) {
        var e = ents[i].o;
        if (e.x < cx - 40 || e.x > cx + vw + 40 || e.y < cy - 20 || e.y > cy + vh + 60) continue;
        if (Art && Art.drawPerson) {
          ctx.save();
          try { Art.drawPerson(ctx, ents[i].id, e.x, e.y, { dir: e.dir, walking: e.walking, phase: e.phase, scale: 1 }); }
          catch (err) { console.error('drawPerson', ents[i].id, err); }
          ctx.restore();
        } else {
          ctx.fillStyle = ents[i].npc ? '#7a6' : '#36c';
          ctx.fillRect(e.x - 10, e.y - 40, 20, 40);
        }
      }

      // 可互動地點的小圖示（這個時段能做的；畫在名牌和泡泡底下）
      if (!escort) drawSpotIcons(cx, cy, vw, vh);

      // NPC 名牌與對話泡泡
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (i = 0; i < npcs.length; i++) {
        var n = npcs[i];
        if (n.x < cx - 80 || n.x > cx + vw + 80 || n.y < cy - 20 || n.y > cy + vh + 80) continue;
        ctx.font = 'bold 10px ' + FONT;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(20,24,34,0.85)';
        ctx.fillStyle = '#fff';
        ctx.strokeText(charName(n.id), n.x, n.y - 56);
        ctx.fillText(charName(n.id), n.x, n.y - 56);
        if (n.bubble) drawBubble(n, cx, vw);
      }

      // 互動目標提示（跳動的 ▼）
      var nn = nearTarget && nearTarget.kind === 'npc' ? npcById(nearTarget.id) : null;
      if (nearTarget && !locked && (nearTarget.kind !== 'npc' || nn)) {
        var p, mx, my;
        if (nearTarget.kind === 'npc') {
          mx = nn.x; my = nn.y - 70;
          if (nn.bubble) my = nn.y - 56; // 有泡泡時放名牌旁邊避免重疊
          if (nn.bubble) mx = nn.x + 26;
        } else {
          p = nearTarget.prop;
          mx = (p.x + p.w / 2) * T; my = p.y * T - 6;
          // 物件高光
          ctx.strokeStyle = 'rgba(255,215,80,' + (0.55 + 0.3 * Math.sin(time * 5)) + ')';
          ctx.lineWidth = 2;
          roundRect(ctx, p.x * T + 1, p.y * T + 1, p.w * T - 2, p.h * T - 2, 5);
          ctx.stroke();
        }
        var bob = Math.sin(time * 6) * 3;
        ctx.font = 'bold 14px ' + FONT;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(30,25,10,0.9)';
        ctx.fillStyle = '#ffd34d';
        ctx.strokeText('▼', mx, my + bob);
        ctx.fillText('▼', mx, my + bob);
      }

      // 潛行：收件人頭上的📦、被盯量表、主管的「！」
      if (stealth) {
        var tg = npcById(stealth.target);
        if (tg) {
          var b2 = Math.sin(time * 5) * 3;
          ctx.font = '16px ' + FONT;
          ctx.fillText('📦', tg.x - 30, tg.y - 58 + b2);
        }
        if (stealth.meter > 0) {
          var bw = 34, bx = player.x - bw / 2, by = player.y - 62;
          ctx.fillStyle = 'rgba(15,18,26,0.85)';
          ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
          ctx.fillStyle = stealth.meter > 0.66 ? '#ff5a46' : '#ffd34d';
          ctx.fillRect(bx, by, bw * stealth.meter, 5);
        }
        // 剛被看到：玩家腳下紅圈擴散＋頭上「！」
        if (spotFlash > 0) {
          var sk = 1 - spotFlash / SPOT_FLASH;
          ctx.strokeStyle = 'rgba(255,60,45,' + (0.95 * (1 - sk * 0.6)) + ')';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(player.x, player.y - 2, 14 + sk * 10, (14 + sk * 10) * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = 'bold 18px ' + FONT;
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(30,10,10,0.9)';
          ctx.fillStyle = '#ff5a46';
          ctx.strokeText('！', player.x, player.y - 74 - sk * 4);
          ctx.fillText('！', player.x, player.y - 74 - sk * 4);
        }
        watchers().forEach(function (g) {
          if (!(g.alert > 0)) return;
          ctx.font = 'bold 18px ' + FONT;
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(30,10,10,0.9)';
          ctx.fillStyle = '#ff5a46';
          ctx.strokeText('！', g.x + 18, g.y - 60);
          ctx.fillText('！', g.x + 18, g.y - 60);
        });
      }

      // 浮動文字
      ctx.font = 'bold 13px ' + FONT;
      ctx.lineWidth = 3;
      for (i = 0; i < floats.length; i++) {
        var fl = floats[i];
        var k = fl.t / fl.life;
        var alpha = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35;
        var fy = player.y - 56 - fl.slot * 16 - k * 26;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.strokeStyle = 'rgba(15,18,26,0.9)';
        ctx.fillStyle = fl.color || '#fff';
        ctx.strokeText(fl.text, player.x, fy);
        ctx.fillText(fl.text, player.x, fy);
      }
      ctx.globalAlpha = 1;
    }

    function drawBubble(n, cx, vw) {
      var b = n.bubble;
      ctx.font = '11px ' + FONT;
      if (!b.lines) {
        var maxW = 132, lines = [], cur = '';
        for (var i = 0; i < b.text.length; i++) {
          var t = cur + b.text.charAt(i);
          if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = b.text.charAt(i); }
          else cur = t;
        }
        if (cur) lines.push(cur);
        var w = 0;
        lines.forEach(function (l) { w = Math.max(w, ctx.measureText(l).width); });
        b.lines = lines; b.w = w + 14; b.h = lines.length * 14 + 10;
      }
      var a = Math.min(1, b.t / 0.25, (BARK_TIME - b.t) / 0.15 + 0.2);
      var bx = clamp(n.x - b.w / 2, cx + 4, cx + vw - b.w - 4);
      var by = n.y - 65 - b.h;
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      roundRect(ctx, bx + 1, by + 2, b.w, b.h, 7); ctx.fill();
      ctx.fillStyle = '#fffdf6';
      roundRect(ctx, bx, by, b.w, b.h, 7); ctx.fill();
      // 尾巴
      var tx = clamp(n.x, bx + 10, bx + b.w - 10);
      ctx.beginPath(); ctx.moveTo(tx - 5, by + b.h - 1); ctx.lineTo(tx + 5, by + b.h - 1); ctx.lineTo(tx, by + b.h + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,40,50,0.35)';
      ctx.lineWidth = 1;
      roundRect(ctx, bx, by, b.w, b.h, 7); ctx.stroke();
      ctx.fillStyle = '#2a2a33';
      ctx.textAlign = 'left';
      for (var j = 0; j < b.lines.length; j++) ctx.fillText(b.lines[j], bx + 7, by + 5 + 7 + j * 14);
      ctx.textAlign = 'center';
      ctx.globalAlpha = 1;
    }

    // ---------- 主迴圈 ----------
    function frame(now) {
      if (!running) return;
      raf = 0;
      if (document.hidden) return; // visibilitychange 會再叫醒
      var dt = lastT ? (now - lastT) / 1000 : 0;
      lastT = now;
      if (dt > 0.05) dt = 0.05;
      if (dt < 0) dt = 0;
      update(dt);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function onVis() {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        keys = {};
      } else if (running && !raf) {
        lastT = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    // ---------- 掛事件 ----------
    var ro = null;
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    if (!canvas.style.width) canvas.style.width = '100%';
    if (!canvas.style.height) canvas.style.height = '100%';
    canvas.addEventListener('pointerdown', canvasDown);
    if (joyEl) {
      joyEl.style.touchAction = 'none';
      joyEl.addEventListener('pointerdown', joyDown);
      joyEl.addEventListener('pointermove', joyMoveH);
      joyEl.addEventListener('pointerup', joyUp);
      joyEl.addEventListener('pointercancel', joyUp);
      joyEl.addEventListener('lostpointercapture', joyUp);
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    var api = {
      start: function () {
        if (running) return;
        running = true;
        resize();
        lastT = 0;
        if (!document.hidden) raf = requestAnimationFrame(frame);
      },
      stop: function () {
        running = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      },
      setLocked: function (v) {
        locked = !!v;
        if (locked) {
          keys = {};
          if (!escort) path = null; // 帶隊走路中不要打斷
          joyRelease();
          player.walking = false;
        }
      },
      isLocked: function () { return locked; },
      /* 設定活動區域：cfg = { rooms: ['cell'], spawn: {x,y}, npcs: [...] }，teleport=true 直接把人放到定點 */
      setArea: function (cfg, teleport) { applyArea(cfg); if (teleport !== false) placeAtSpawn(); resetNear(); },
      /* 主管帶隊走到下一個區域，走到了才換成新區域，然後呼叫 done */
      escortTo: function (cfg, done) {
        if (escort) finishEscort();
        var rects = roomsToRects(cfg.rooms);
        var stx = Math.floor(player.x / T), sty = Math.floor(player.y / T);
        var already = rects.some(function (r) { return stx >= r.x && stx < r.x + r.w && sty >= r.y && sty < r.y + r.h; });
        if (already || !cfg.spawn) { applyArea(cfg); resetNear(); if (done) done(); return; }
        escort = { done: done, cfg: cfg };
        // 帶隊途中沒有互動目標：連 key 一起清掉並通知 UI（不然到了新區域，同名目標不會再通知，按鈕會卡住）
        focus = null; nearTarget = null; nearKey = ''; iconT = -1;
        emitNear(null);
        if (!startPathTo([[cfg.spawn.x, cfg.spawn.y]], null)) { finishEscort(); return; }
        // 畫面在背景時動畫會變慢：最多等 6 秒就直接到
        escort.timer = setTimeout(finishEscort, 6000);
      },
      isEscorting: function () { return !!escort; },
      resetPlayer: function () {
        if (area && area.spawn) { placeAtSpawn(); path = null; keys = {}; clampCam(true); resetNear(); return; }
        player.x = spawnX; player.y = spawnY; player.dir = 'down'; player.walking = false;
        path = null; keys = {};
        clampCam(true);
        resetNear();
      },
      interact: function () {
        if (locked) return;
        computeNear();
        var t = nearTarget;
        if (!t) { path = null; return; }
        if (!targetValid(t)) { path = null; resetNear(); return; } // 目標已經不在這一區：清掉，不做任何事
        // 點過但還沒走到：繼續走過去，走到了會自動互動
        if (t === focus && targetDist(t) > FOCUS_REACH) { if (!walkTo(t)) { focus = null; computeNear(); } return; }
        path = null;
        fireInteract(t);
      },
      floatText: function (text, color) {
        // 疊加：找一個沒人用的層
        var used = {};
        floats.forEach(function (f) { if (f.t < 0.9) used[f.slot] = 1; });
        var slot = 0;
        while (used[slot]) slot++;
        floats.push({ text: String(text), color: color || '#fff', t: 0, life: 1.5, slot: slot });
      },
      setWorkshop: function (id) {
        if (id === workshop) return;
        workshop = id || null;
        if (view.cssW) { buildStatic(); if (!running) draw(); }
        resetNear();
      },
      getNear: function () { return nearTarget; },
      setStealth: function (cfg) {
        if (!cfg) { stealth = null; npcs.forEach(function (n) { n.alert = 0; }); resetNear(); return; }
        stealth = { range: cfg.range || SIGHT.range, angle: cfg.angle || SIGHT.angle, meterTime: cfg.meterTime || 1.4, meterMul: cfg.meterMul || 1,
          target: cfg.target, onCaught: cfg.onCaught, onMeter: cfg.onMeter, meter: 0, seen: false, caught: false, grace: 1.5,
          shield: true, shieldT: 0 };
        resetNear();
      },
      getStealth: function () { return stealth; },
      resize: resize,
      // 額外：拆掉所有事件（換畫面時可用）
      destroy: function () {
        api.stop();
        canvas.removeEventListener('pointerdown', canvasDown);
        if (joyEl) {
          joyEl.removeEventListener('pointerdown', joyDown);
          joyEl.removeEventListener('pointermove', joyMoveH);
          joyEl.removeEventListener('pointerup', joyUp);
          joyEl.removeEventListener('pointercancel', joyUp);
          joyEl.removeEventListener('lostpointercapture', joyUp);
        }
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      },
      // 除錯／測試用
      _debug: { seesPoint: seesPoint, watchers: watchers, player: player, npcs: npcs, cam: cam, view: view, isBlocked: isBlocked, findPath: findPath, getPath: function () { return path; }, tap: onTap,
        getFocus: function () { return focus; }, nearKey: function () { return nearKey; }, icons: function () { iconT = -1; return spotIcons().map(function (i) { return i.p.id + i.icon; }); },
        hitTest: hitTest }
    };
    return api;
  }

  G.World = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);

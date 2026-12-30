/*
 * 美術：用簡單向量圖形畫出人物與地圖物件（不用外部圖片）。
 * 風格：Q 版平塗插畫，圓角、細深色外框、少量亮點。不是像素風。
 *
 * 人物用「圖形清單」（圓、橢圓、圓角矩形、路徑）描述，
 * 同一份清單可以畫在 canvas 上，也可以轉成 SVG（對話框頭像），兩邊長得一樣。
 *
 * 對外 API：
 *   Art.drawPerson(ctx, who, x, y, opts)  (x, y) = 腳底中心（世界座標像素）
 *   Art.portrait(who, size)               回傳 SVG 字串
 *   Art.drawProp(ctx, prop, tile, opts)   prop 的 x,y,w,h 單位是格子
 *   Art.OUTLINE、Art.getLook(who)、Art.shade(hex, amt)、Art.personShapes(who, dir)
 */
(function (G) {
  var OUTLINE = '#2a2a33';
  var LW = 1.5;

  function data() { return G.GAME_DATA || {}; }

  var DEFAULT_LOOK = {
    skin: '#f0c9a0', hair: '#3a3a42', hairStyle: 'short', outfit: '#8796a8',
    accent: '#ffffff', acc: null, mouth: 'flat', brows: false
  };

  /* ---------- 顏色小工具 ---------- */
  function parseHex(hex) {
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return null;
    var h = hex.slice(1);
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  // amt > 0 變亮（混白），amt < 0 變暗（混黑）
  function shade(hex, amt) {
    var c = parseHex(hex);
    if (!c) return hex;
    var t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    function m(v) { var r = Math.round(v + (t - v) * p); return (r < 16 ? '0' : '') + r.toString(16); }
    return '#' + m(c[0]) + m(c[1]) + m(c[2]);
  }

  function getLook(who) {
    var look = null;
    if (typeof who === 'string') {
      var ch = (data().characters || {})[who];
      look = ch ? ch.look : null;
    } else if (who && typeof who === 'object') {
      look = who.look && typeof who.look === 'object' ? who.look : who;
    }
    return look || null;
  }
  function fullLook(look) {
    var o = {}, k;
    for (k in DEFAULT_LOOK) o[k] = DEFAULT_LOOK[k];
    if (look) for (k in look) if (look[k] !== undefined && look[k] !== null) o[k] = look[k];
    return o;
  }
  function lookKey(L) {
    return [L.skin, L.hair, L.hairStyle, L.outfit, L.accent, L.acc, L.mouth, L.brows ? 1 : 0].join('|');
  }

  /* ---------- 圖形原件 ---------- */
  // o: true = 加外框；s: 線條顏色；lw: 線寬；ow: 先畫一層外框粗線（給耳機頭帶這種線條用）
  function C(x, y, r, f, o) { return { t: 'c', x: x, y: y, r: r, f: f, o: o }; }
  function E(x, y, rx, ry, f, o) { return { t: 'e', x: x, y: y, rx: rx, ry: ry, f: f, o: o }; }
  function R(x, y, w, h, r, f, o) { return { t: 'r', x: x, y: y, w: w, h: h, r: r, f: f, o: o }; }
  function P(d, f, o) { return { t: 'p', d: d, f: f, o: o }; }
  function L(d, s, lw, ow) { return { t: 'p', d: d, f: null, s: s, lw: lw, ow: ow }; }

  var INK = '#2a2a33';
  var SHOE = '#3a3a44';
  var CHEEK = 'rgba(240,120,120,0.28)';
  var SHINE = 'rgba(255,255,255,0.45)';

  /* ---------- 頭髮（三個方向） ---------- */
  var HAIR = {
    front: {
      spiky: 'M-11.8 -30 C-13 -36 -12 -39 -10 -40 L-11 -44 L-6.5 -42.5 L-5 -47 L-1.5 -43.5 L1.5 -48 L4 -43.5 L8 -46.5 L8.5 -42 L12.5 -42 L11 -38.5 C12.5 -36 12.5 -33 11.8 -30 C10.5 -33 9 -35.5 6 -36 L5 -38.5 L2.5 -35.5 L-1 -38 L-3 -35 C-7 -35.5 -10 -33.5 -11.8 -30 Z',
      short: 'M-11.3 -31 C-12.5 -40 -7 -45 0 -45 C7 -45 12.5 -40 11.3 -31 C10 -35 8 -37.5 4 -37.5 C1 -37.5 -1 -36.5 -3 -37.5 C-7 -37.5 -10 -35 -11.3 -31 Z',
      bun: 'M-11.5 -26 C-14 -38 -9 -45.5 0 -45.5 C9 -45.5 14 -38 11.5 -26 C10.5 -31 10 -35 7 -37 C3 -36 -3 -38 -6 -35.5 C-9 -34 -10.5 -30 -11.5 -26 Z',
      slick: 'M-11.4 -31 C-12.6 -41 -7 -45.5 0 -45.5 C7.5 -45.5 12.6 -41 11.4 -31 C10.5 -36 8 -39 3 -39.5 C-2 -40 -8 -37 -11.4 -31 Z',
      messy: 'M-12 -29 C-15 -34 -13.5 -39 -11 -40 C-12 -45 -7 -47.5 -4 -45.5 C-2 -48.5 3 -48.5 4.5 -45.5 C8 -47.5 12.5 -45 11.5 -40.5 C14.5 -38.5 14.5 -33 12 -29 C11 -33 9.5 -35 7 -35.5 C6 -38 3.5 -38 2 -36 C0 -38.5 -3.5 -38.5 -4.5 -36 C-8 -36.5 -10.5 -33.5 -12 -29 Z'
    },
    side: {
      spiky: 'M-11 -28 C-13 -33 -13 -36 -12 -38 L-16 -40 L-11.5 -42 L-12 -46.5 L-6.5 -44.5 L-4 -48.5 L-0.5 -45 L4 -47.5 L5 -44 L10 -44 L9.5 -40.5 C11.5 -39 12 -37 12 -35 C9 -37 6.5 -37 4.5 -36 L3 -38.5 L1 -35 C-1 -33 -3 -33 -4 -34 C-5.5 -31 -7.5 -29 -11 -28 Z',
      short: 'M-11 -29 C-12.5 -40 -7 -45 0.5 -45 C7 -45 11.5 -41 11.3 -35 C9 -37.5 6 -38 3.5 -37.5 C1.5 -37 0 -36 -2 -36 C-4 -33.5 -7 -30.5 -11 -29 Z',
      bun: 'M-11 -26 C-13.5 -37 -9 -45.5 1 -45.5 C8 -45.5 12 -41 11.5 -35 C9 -37 6 -37.5 4 -36.5 C2 -35.5 0 -34.5 -2.5 -34.5 C-4 -31 -6.5 -27.5 -11 -26 Z',
      slick: 'M-11 -29 C-12.5 -40 -7 -45.5 0.5 -45.5 C7 -45.5 11.5 -42 11.5 -37 C8 -39.5 4 -40 0 -39 C-4 -37.5 -7 -32 -11 -29 Z',
      messy: 'M-11.5 -27 C-15 -31 -15 -37 -12 -39 C-13.5 -44 -8 -48 -4 -46 C-1 -49 5 -48.5 6 -45 C10 -45.5 13 -42 11.5 -37.5 C9 -37.5 7 -36.5 5.5 -35.5 C4 -37.5 1 -37.5 0 -35 C-2 -33 -4 -33 -5 -33.5 C-6.5 -30 -8.5 -28 -11.5 -27 Z'
    }
  };
  var CAP_DOME = 'M-11.8 -34 C-12 -43 -7 -47.5 0 -47.5 C7 -47.5 12 -43 11.8 -34 Z';
  var CAP_BRIM_FRONT = 'M-12.5 -34.5 C-6 -36.5 6 -36.5 12.5 -34.5 C12 -32 -12 -32 -12.5 -34.5 Z';
  var CAP_BRIM_SIDE = 'M4 -35.5 C9 -36.5 14 -35.5 16 -34 C14 -32.5 8 -33 4 -33.5 Z';
  var BALD_BACK = 'M-10.8 -29.5 C-7 -24.5 7 -24.5 10.8 -29.5 L10.6 -34.5 C6 -30.5 -6 -30.5 -10.6 -34.5 Z';
  var SIDE_PATCH = 'M-10.8 -29 C-11.5 -33 -10.5 -36 -9 -37 C-6 -35 -5 -31 -6.5 -26.5 C-8.5 -26.5 -10 -27.5 -10.8 -29 Z';

  var MOUTH_FRONT = {
    smirk: 'M-2.8 -26.8 C-0.5 -25.6 1.8 -26 3.6 -28',
    flat: 'M-2.2 -26.6 L2.2 -26.6',
    smile: 'M-3 -27.4 C-1.5 -25 1.5 -25 3 -27.4'
  };
  var MOUTH_SIDE = {
    smirk: 'M6.2 -26.4 C7.6 -26 8.6 -26.6 9.6 -27.8',
    flat: 'M6.4 -26.5 L9.2 -26.5',
    smile: 'M6 -27.2 C7 -25.6 8.6 -25.6 9.6 -27.2'
  };

  /* ---------- 人物圖形清單 ---------- */
  // 靜態部分（不隨走路改變）依 外觀+方向 快取
  var shapeCache = {};

  function staticParts(Lk, dir) {
    var key = lookKey(Lk) + '#' + dir;
    if (shapeCache[key]) return shapeCache[key];
    var side = dir === 'left' || dir === 'right';
    var torso = [], head = [], over = [];
    var hs = Lk.hairStyle, acc = Lk.acc;
    var pantsC = shade(Lk.outfit, -0.35);

    // 身體
    if (side) {
      torso.push(R(-6, -24.5, 12, 14.5, 5, Lk.outfit, true));
    } else {
      torso.push(R(-8, -24.5, 16, 14.5, 5, Lk.outfit, true));
      if (dir === 'down') {
        torso.push(L('M-4 -24 L0 -20.5 L4 -24', shade(Lk.outfit, -0.3), 1.2));
        if (Lk.outfit === '#8796a8') torso.push(R(-6.3, -20, 4, 2.6, 0.6, '#f4f4f0')); // 名牌
      }
    }
    // 配件（身上）
    if (acc === 'chain') {
      if (dir === 'down') { over.push(L('M-5 -24 C-3 -19.5 3 -19.5 5 -24', Lk.accent, 1.6)); over.push(C(0, -19.8, 1.5, Lk.accent, true)); }
      else if (side) over.push(L('M-2.5 -23.8 C0 -20.5 3 -20.5 5 -23.5', Lk.accent, 1.6));
    } else if (acc === 'badge') {
      if (dir === 'down') over.push(C(4, -19.5, 1.8, Lk.accent, true));
      else if (side) over.push(C(3, -19.5, 1.7, Lk.accent, true));
    } else if (acc === 'towel') {
      if (dir === 'down') over.push(P('M3 -24.5 C6 -25.5 9 -24.5 9.5 -23 L9 -13.5 C8 -12.8 6 -12.8 5.2 -13.5 L5 -21 C4.5 -22.5 3.5 -23 3 -24.5 Z', Lk.accent, true));
      else if (dir === 'up') over.push(P('M-3 -24.5 C-6 -25.5 -9 -24.5 -9.5 -23 L-9 -14.5 C-8 -13.8 -6 -13.8 -5.2 -14.5 L-5 -21 C-4.5 -22.5 -3.5 -23 -3 -24.5 Z', Lk.accent, true));
      else over.push(R(-3.5, -25, 6, 9, 2, Lk.accent, true));
    }

    // 頭
    var hairD;
    if (dir === 'down') {
      if (hs === 'bun') head.push(C(0, -46, 4.8, Lk.hair, true));
      head.push(C(-11, -31.5, 2.6, Lk.skin, true), C(11, -31.5, 2.6, Lk.skin, true));
      head.push(C(0, -33, 11, Lk.skin, true));
      if (hs === 'bald') {
        head.push(E(-9.6, -36, 2, 3.4, Lk.hair, true), E(9.6, -36, 2, 3.4, Lk.hair, true));
        head.push(E(-4, -40, 3.5, 1.8, SHINE));
      } else if (hs === 'cap') {
        head.push(E(-10.4, -31, 2, 3.5, Lk.hair, true), E(10.4, -31, 2, 3.5, Lk.hair, true));
        head.push(P(CAP_DOME, shade(Lk.outfit, -0.1), true));
        head.push(P(CAP_BRIM_FRONT, shade(Lk.outfit, -0.35), true));
        head.push(C(0, -41, 2, Lk.accent, true));
      } else {
        hairD = HAIR.front[hs] || HAIR.front.short;
        head.push(P(hairD, Lk.hair, true));
        if (hs === 'slick') head.push(L('M-5 -42.5 C-2 -44 2 -44 5 -42.5', SHINE, 1.2));
      }
      // 臉
      head.push(E(-6.5, -28.3, 2, 1.2, CHEEK), E(6.5, -28.3, 2, 1.2, CHEEK));
      if (acc === 'shades') {
        head.push(R(-7.8, -33.6, 6.2, 4, 1.6, '#1d1d24'), R(1.6, -33.6, 6.2, 4, 1.6, '#1d1d24'));
        head.push(L('M-1.6 -32.2 L1.6 -32.2', INK, 1));
        head.push(L('M-6.6 -32.8 L-4.6 -32.8', SHINE, 0.9));
      } else {
        head.push(E(-4, -31.5, 1.4, 1.9, INK), E(4, -31.5, 1.4, 1.9, INK));
        head.push(C(-3.5, -32.2, 0.5, '#fff'), C(4.5, -32.2, 0.5, '#fff'));
        if (acc === 'glasses') {
          head.push(L('M-7.8 -33.6 L-1.2 -33.6 L-1.2 -29.6 L-7.8 -29.6 Z', INK, 1.1));
          head.push(L('M1.2 -33.6 L7.8 -33.6 L7.8 -29.6 L1.2 -29.6 Z', INK, 1.1));
          head.push(L('M-1.2 -32.2 L1.2 -32.2', INK, 1));
        }
      }
      if (Lk.brows) head.push(L('M-6.6 -35.2 L-2 -34.4', INK, 2), L('M6.6 -35.2 L2 -34.4', INK, 2));
      if (Lk.mouth === 'open') head.push(E(0, -26.6, 2, 1.7, '#8a2f3a', true));
      else head.push(L(MOUTH_FRONT[Lk.mouth] || MOUTH_FRONT.flat, INK, 1.2));
      if (acc === 'headset') {
        head.push(L('M-12 -32 C-13 -48.5 13 -48.5 12 -32', Lk.accent, 2.4, 4.2));
        head.push(R(-14.6, -36.5, 5, 8, 2.3, Lk.accent, true), R(9.6, -36.5, 5, 8, 2.3, Lk.accent, true));
        head.push(L('M-12 -29 C-11 -25 -7.5 -24.6 -4.8 -25.6', INK, 1.1), C(-4.4, -25.7, 1.1, INK));
      }
    } else if (dir === 'up') {
      head.push(C(-11, -31.5, 2.6, Lk.skin, true), C(11, -31.5, 2.6, Lk.skin, true));
      if (hs === 'bald') {
        head.push(C(0, -33, 11, Lk.skin, true));
        head.push(P(BALD_BACK, Lk.hair, true));
        head.push(E(0, -39, 4, 2, SHINE));
      } else {
        head.push(C(0, -33, 11, Lk.hair, true));
        if (hs === 'cap') {
          head.push(P(CAP_DOME, shade(Lk.outfit, -0.1), true));
          head.push(R(-3.5, -35.5, 7, 2.2, 1, shade(Lk.outfit, -0.35)));
        } else if (hs === 'spiky' || hs === 'messy') {
          head.push(P(HAIR.front[hs], Lk.hair, true));
          head.push(C(0, -32, 9.5, Lk.hair));
        } else if (hs === 'bun') {
          head.push(C(0, -44.5, 4.8, Lk.hair, true));
          head.push(L('M-3.5 -41 C-1 -40 1 -40 3.5 -41', shade(Lk.hair, -0.3), 1.2));
        } else if (hs === 'slick') {
          head.push(L('M-6 -40 C-3 -42.5 3 -42.5 6 -40', SHINE, 1.2));
        }
      }
      if (acc === 'headset') {
        head.push(L('M-12 -32 C-13 -48.5 13 -48.5 12 -32', Lk.accent, 2.4, 4.2));
        head.push(R(-14.6, -36.5, 5, 8, 2.3, Lk.accent, true), R(9.6, -36.5, 5, 8, 2.3, Lk.accent, true));
      } else if (acc === 'shades') {
        head.push(L('M-11 -32.5 C-6 -30.5 6 -30.5 11 -32.5', '#1d1d24', 1));
      }
    } else {
      // 側面（以面向右畫；面向左用鏡射）
      if (hs === 'bun') head.push(C(-8, -43.5, 4.8, Lk.hair, true));
      head.push(C(0, -33, 11, Lk.skin, true));
      if (hs === 'bald') {
        head.push(P(SIDE_PATCH, Lk.hair, true));
        head.push(E(-1, -40, 3.5, 1.8, SHINE));
      } else if (hs === 'cap') {
        head.push(P(SIDE_PATCH, Lk.hair, true));
        head.push(P(CAP_DOME, shade(Lk.outfit, -0.1), true));
        head.push(P(CAP_BRIM_SIDE, shade(Lk.outfit, -0.35), true));
        head.push(C(6, -41, 1.8, Lk.accent, true));
      } else {
        head.push(P(HAIR.side[hs] || HAIR.side.short, Lk.hair, true));
        if (hs === 'slick') head.push(L('M-6 -41.5 C-2 -44 3 -44 6 -42.5', SHINE, 1.2));
      }
      head.push(E(-3.5, -31, 2.4, 3, Lk.skin, true));
      head.push(E(6.5, -28.3, 2, 1.2, CHEEK));
      if (acc === 'shades') {
        head.push(R(3.6, -33.6, 6.4, 3.8, 1.5, '#1d1d24'));
        head.push(L('M3.6 -32.4 L-2.6 -32.4', '#1d1d24', 1));
      } else {
        head.push(E(6.2, -31.5, 1.4, 2, INK), C(6.6, -32.2, 0.5, '#fff'));
        if (acc === 'glasses') {
          head.push(L('M3.4 -33.6 L9.4 -33.6 L9.4 -29.6 L3.4 -29.6 Z', INK, 1.1));
          head.push(L('M3.4 -32.4 L-2.6 -32.4', INK, 1));
        }
      }
      if (Lk.brows) head.push(L('M3.4 -35.3 L7.8 -34.6', INK, 2));
      if (Lk.mouth === 'open') head.push(E(8, -26.6, 1.5, 1.5, '#8a2f3a', true));
      else head.push(L(MOUTH_SIDE[Lk.mouth] || MOUTH_SIDE.flat, INK, 1.2));
      if (acc === 'headset') {
        head.push(L('M-3.5 -33 C-4 -45 -1 -47.5 1 -47.5', Lk.accent, 2.4, 4.2));
        head.push(R(-6.6, -35.5, 6, 8.5, 2.6, Lk.accent, true));
        head.push(L('M-1.5 -28.5 C1 -25 5 -24.6 7.6 -25.8', INK, 1.1), C(8, -25.9, 1.1, INK));
      }
    }
    var res = { torso: torso, head: head, over: over };
    shapeCache[key] = res;
    return res;
  }

  // 組出整個人物（含會動的手腳）。walking/phase 只影響腿、手、身體上下晃
  function personShapes(who, dir, walking, phase) {
    var Lk = fullLook(getLook(who));
    if (dir !== 'up' && dir !== 'left' && dir !== 'right') dir = 'down';
    var side = dir === 'left' || dir === 'right';
    var st = staticParts(Lk, dir);
    var s = walking ? Math.sin(phase || 0) : 0;
    var bob = walking ? -Math.abs(Math.sin(phase || 0)) * 1.2 : 0;
    var pants = shade(Lk.outfit, -0.35), sleeve = shade(Lk.outfit, -0.08);
    var out = [E(0, -0.5, 10, 3.4, 'rgba(0,0,0,0.18)')];
    var body = [];
    if (side) {
      var lx = s * 3;
      out.push(R(-2.5 - lx, -13, 5, 12, 2.2, shade(pants, -0.15), true), E(-0.5 - lx, -1.4, 3.3, 1.7, SHOE, true));
      out.push(R(-2.5 + lx, -13, 5, 12, 2.2, pants, true), E(-0.5 + lx + 1, -1.4, 3.3, 1.7, SHOE, true));
      body = body.concat(st.torso, st.over);
      var ax = -s * 3;
      body.push(R(-2.3 + ax * 0.5, -23.5, 4.6, 10.5, 2.2, sleeve, true), C(ax, -12.5, 2.3, Lk.skin, true));
    } else {
      var l1 = walking ? Math.max(0, s) * 2.2 : 0, l2 = walking ? Math.max(0, -s) * 2.2 : 0;
      out.push(R(-6, -13, 5, 12 - l1, 2.2, pants, true), E(-3.5, -1.4 - l1, 3.2, 1.8, SHOE, true));
      out.push(R(1, -13, 5, 12 - l2, 2.2, pants, true), E(3.5, -1.4 - l2, 3.2, 1.8, SHOE, true));
      var a1 = s * 1.3;
      body = body.concat(st.torso);
      body.push(R(-11.8, -23.5 + a1, 4.6, 11, 2.2, sleeve, true), C(-9.5, -12 + a1, 2.3, Lk.skin, true));
      body.push(R(7.2, -23.5 - a1, 4.6, 11, 2.2, sleeve, true), C(9.5, -12 - a1, 2.3, Lk.skin, true));
      body = body.concat(st.over);
    }
    body = body.concat(st.head);
    return { ground: out, body: body, bob: bob, mirror: dir === 'left' };
  }

  /* ---------- canvas 繪製 ---------- */
  var hasPath2D = typeof Path2D !== 'undefined';
  var pathCache = {};
  function getPath(d) {
    if (!hasPath2D) return null;
    var p = pathCache[d];
    if (!p) { try { p = pathCache[d] = new Path2D(d); } catch (e) { p = null; } }
    return p;
  }
  function rrPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ellPath(ctx, x, y, rx, ry) {
    if (ctx.ellipse) ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    else { ctx.moveTo(x + rx, y); ctx.arc(x, y, Math.max(rx, ry), 0, Math.PI * 2); }
  }
  function drawPrims(ctx, list) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.t === 'p') {
        var path = getPath(p.d);
        if (!path) continue;
        if (p.f) { ctx.fillStyle = p.f; ctx.fill(path); }
        if (p.ow) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = p.ow; ctx.stroke(path); }
        if (p.s) { ctx.strokeStyle = p.s; ctx.lineWidth = p.lw || 1; ctx.stroke(path); }
        if (p.o) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = LW; ctx.stroke(path); }
        continue;
      }
      ctx.beginPath();
      if (p.t === 'c') ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      else if (p.t === 'e') ellPath(ctx, p.x, p.y, p.rx, p.ry);
      else if (p.t === 'r') rrPath(ctx, p.x, p.y, p.w, p.h, p.r);
      if (p.f) { ctx.fillStyle = p.f; ctx.fill(); }
      if (p.o) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = LW; ctx.stroke(); }
    }
  }

  function drawPerson(ctx, who, x, y, opts) {
    opts = opts || {};
    var sc = opts.scale || 1;
    var sh = personShapes(who, opts.dir, !!opts.walking, opts.phase || 0);
    ctx.save();
    ctx.translate(x, y);
    if (sc !== 1) ctx.scale(sc, sc);
    if (sh.mirror) ctx.scale(-1, 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    drawPrims(ctx, sh.ground);
    if (sh.bob) ctx.translate(0, sh.bob);
    drawPrims(ctx, sh.body);
    ctx.restore();
  }

  /* ---------- SVG（頭像） ---------- */
  function num(n) { return Math.round(n * 100) / 100; }
  function attrs(p) {
    var a = ' fill="' + (p.f || 'none') + '"';
    if (p.o) a += ' stroke="' + OUTLINE + '" stroke-width="' + LW + '"';
    else if (p.s) a += ' stroke="' + p.s + '" stroke-width="' + (p.lw || 1) + '"';
    return a;
  }
  function primsToSvg(list) {
    var out = '';
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.t === 'c') out += '<circle cx="' + num(p.x) + '" cy="' + num(p.y) + '" r="' + num(p.r) + '"' + attrs(p) + '/>';
      else if (p.t === 'e') out += '<ellipse cx="' + num(p.x) + '" cy="' + num(p.y) + '" rx="' + num(p.rx) + '" ry="' + num(p.ry) + '"' + attrs(p) + '/>';
      else if (p.t === 'r') out += '<rect x="' + num(p.x) + '" y="' + num(p.y) + '" width="' + num(p.w) + '" height="' + num(p.h) + '" rx="' + num(Math.min(p.r, p.w / 2, p.h / 2)) + '"' + attrs(p) + '/>';
      else if (p.t === 'p') {
        if (p.ow) out += '<path d="' + p.d + '" fill="none" stroke="' + OUTLINE + '" stroke-width="' + p.ow + '"/>';
        out += '<path d="' + p.d + '"' + attrs(p) + '/>';
      }
    }
    return out;
  }

  var portraitCache = {};
  function sysIcon(size) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 40 40">' +
      '<rect x="1" y="1" width="38" height="38" rx="9" fill="#e8ebf0"/>' +
      '<path d="M9 10 H31 C33 10 34 11 34 13 V24 C34 26 33 27 31 27 H19 L12 32 L13.5 27 H9 C7 27 6 26 6 24 V13 C6 11 7 10 9 10 Z" fill="#ffffff" stroke="' + OUTLINE + '" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<circle cx="14" cy="18.5" r="1.8" fill="' + OUTLINE + '"/><circle cx="20" cy="18.5" r="1.8" fill="' + OUTLINE + '"/><circle cx="26" cy="18.5" r="1.8" fill="' + OUTLINE + '"/>' +
      '</svg>';
  }
  function portrait(who, size) {
    size = +size || 64;
    var look = getLook(who);
    var key = (look ? lookKey(fullLook(look)) : 'sys') + '@' + size;
    if (portraitCache[key]) return portraitCache[key];
    var svg;
    if (!look) svg = sysIcon(size);
    else {
      var Lk = fullLook(look);
      var sh = personShapes(Lk, 'down', false, 0);
      var bg = shade(Lk.accent, 0.72);
      if (bg === '#ffffff' || !parseHex(bg)) bg = shade(Lk.outfit, 0.7);
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="-18 -50.5 36 36">' +
        '<rect x="-18" y="-50.5" width="36" height="36" rx="7" fill="' + bg + '"/>' +
        '<g stroke-linejoin="round" stroke-linecap="round">' + primsToSvg(sh.body) + '</g></svg>';
    }
    portraitCache[key] = svg;
    return svg;
  }

  /* ---------- 地圖物件 ---------- */
  function fillStroke(ctx, fill, outline) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (outline !== false) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = LW; ctx.stroke(); }
  }
  function box(ctx, x, y, w, h, r, fill, outline) {
    ctx.beginPath(); rrPath(ctx, x, y, w, h, r); fillStroke(ctx, fill, outline);
  }
  function circ(ctx, x, y, r, fill, outline) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fillStroke(ctx, fill, outline);
  }
  function ell(ctx, x, y, rx, ry, fill, outline) {
    ctx.beginPath(); ellPath(ctx, x, y, rx, ry); fillStroke(ctx, fill, outline);
  }
  function line(ctx, pts, color, w) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = color; ctx.lineWidth = w || 1; ctx.stroke();
  }
  function poly(ctx, pts, fill, outline) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath(); fillStroke(ctx, fill, outline);
  }
  function shadow(ctx, x, y, w, h, r) { box(ctx, x + 2, y + 3, w, h, r, 'rgba(0,0,0,0.14)', false); }
  // 3/4 俯視的方塊：上面亮、前面暗
  function block(ctx, x, y, w, h, depth, top, front, r) {
    r = r == null ? 4 : r;
    shadow(ctx, x, y, w, h, r);
    box(ctx, x, y, w, h, r, front);
    box(ctx, x, y, w, h - depth, r, top);
  }
  // 可重現的亂數（書背顏色用）
  function rng(seed) {
    var s = (seed * 9301 + 49297) % 233280;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  var WOOD = '#c9a274', WOOD_D = '#9c774f', METAL = '#c3c9cf', METAL_D = '#8d959d';
  var BOOKS = ['#d9534f', '#3d7bd9', '#f0c419', '#6b8f71', '#8e6bbf', '#e58f3a', '#f4f1e8', '#3f4a5a'];

  var PROPS = {
    bunk: function (ctx, X, Y, W, H) {
      shadow(ctx, X + 1, Y + 1, W - 2, H - 2, 4);
      box(ctx, X + 1, Y + 1, W - 2, H - 3, 4, '#7c8794');
      box(ctx, X + 3, Y + 3, W - 6, H - 10, 3, '#d5dde4');
      box(ctx, X + W * 0.36, Y + 3, W * 0.64 - 3, H - 10, 3, '#6f8fb3');
      line(ctx, [X + W * 0.36 + 5, Y + 4, X + W * 0.36 + 5, Y + H - 8], 'rgba(255,255,255,0.35)', 1.5);
      box(ctx, X + 5, Y + 5, W * 0.22, H - 14, 3, '#f7f6f0');
      box(ctx, X + 1, Y + H - 7, W - 2, 5, 2, '#5d6773');
      circ(ctx, X + 3.5, Y + 3.5, 2.5, '#4b545e');
      circ(ctx, X + W - 3.5, Y + 3.5, 2.5, '#4b545e');
      // 爬梯
      line(ctx, [X + W - 12, Y + H - 7, X + W - 12, Y + H], OUTLINE, 1.5);
      line(ctx, [X + W - 6, Y + H - 7, X + W - 6, Y + H], OUTLINE, 1.5);
    },
    bed: function (ctx, X, Y, W, H) {
      block(ctx, X + 1, Y + 2, W - 2, H - 3, 5, WOOD, WOOD_D);
      box(ctx, X + 3, Y + 4, W - 6, H - 12, 3, '#eef0ee');
      box(ctx, X + W * 0.34, Y + 4, W * 0.66 - 3, H - 12, 3, '#8fae7d');
      box(ctx, X + W * 0.34, Y + 4, 6, H - 12, 2, '#a9c497');
      box(ctx, X + 5, Y + 6, W * 0.22, H - 16, 3, '#ffffff');
    },
    desk: function (ctx, X, Y, W, H) {
      block(ctx, X + 2, Y + 3, W - 4, H - 4, 6, WOOD, WOOD_D);
      poly(ctx, [X + 8, Y + 7, X + 22, Y + 5, X + 24, Y + 18, X + 10, Y + 20], '#fbfbf5');
      line(ctx, [X + 11, Y + 10, X + 20, Y + 8.7], '#9aa7b3', 1);
      line(ctx, [X + 11.5, Y + 13, X + 20.5, Y + 11.7], '#9aa7b3', 1);
      line(ctx, [X + 12, Y + 16, X + 18, Y + 15.1], '#9aa7b3', 1);
      line(ctx, [X + 24, Y + 8, X + 28, Y + 19], '#2f4f7f', 2);
    },
    notebook: function (ctx, X, Y, W, H) {
      block(ctx, X + 2, Y + 3, W - 4, H - 4, 6, WOOD, WOOD_D);
      box(ctx, X + 6, Y + 6, 19, 13, 1.5, '#3d7bd9');
      box(ctx, X + 7, Y + 6.5, 8.5, 11.5, 1, '#fdfdf7', false);
      box(ctx, X + 15.5, Y + 6.5, 8.5, 11.5, 1, '#fdfdf7', false);
      line(ctx, [X + 15.5, Y + 6.5, X + 15.5, Y + 18], OUTLINE, 1);
      line(ctx, [X + 9, Y + 10, X + 14, Y + 10], '#b0bac4', 1);
      line(ctx, [X + 17, Y + 10, X + 22, Y + 10], '#b0bac4', 1);
      line(ctx, [X + 17, Y + 13, X + 21, Y + 13], '#b0bac4', 1);
      line(ctx, [X + 25, Y + 6, X + 28, Y + 17], '#d9534f', 2);
    },
    pc: function (ctx, X, Y, W, H) {
      block(ctx, X + 2, Y + 3, W - 4, H - 4, 6, WOOD, WOOD_D);
      box(ctx, X + W * 0.18, Y - 8, W * 0.5, 18, 2, '#2a2a33');
      box(ctx, X + W * 0.18 + 2, Y - 6, W * 0.5 - 4, 14, 1.5, '#3d7bd9');
      line(ctx, [X + W * 0.22, Y - 2, X + W * 0.4, Y - 2], 'rgba(255,255,255,0.55)', 1.5);
      circ(ctx, X + W * 0.62, Y - 4, 1.6, '#ff6b6b');
      box(ctx, X + W * 0.4, Y + 10, 6, 4, 1, '#2a2a33');
      box(ctx, X + W * 0.2, Y + 15, W * 0.42, 6, 2, '#3f4652');
      box(ctx, X + W * 0.74, Y + 8, 8, 12, 3, '#f0c419');
    },
    tv: function (ctx, X, Y, W, H) {
      block(ctx, X + 4, Y + 10, W - 8, H - 11, 6, '#8a6a4a', '#6b5038');
      box(ctx, X + W / 2 - 4, Y + 6, 8, 6, 1, '#3a3a44');
      box(ctx, X + 8, Y - 10, W - 16, 19, 3, '#33333d');
      box(ctx, X + 11, Y - 7.5, W - 22, 14, 2, '#5b8bbd', false);
      poly(ctx, [X + 13, Y - 7.5, X + 22, Y - 7.5, X + 15, Y + 6.5, X + 11, Y + 6.5, X + 11, Y - 2], 'rgba(255,255,255,0.22)', false);
      circ(ctx, X + W - 12, Y + 7.3, 0.9, '#ff5a5a', false);
    },
    toilet: function (ctx, X, Y, W, H) {
      box(ctx, X + 2, Y + 2, W - 4, H - 4, 4, '#d9e1e6');
      line(ctx, [X + W / 2, Y + 3, X + W / 2, Y + H - 3], '#c3ced5', 1);
      line(ctx, [X + 3, Y + H / 2, X + W - 3, Y + H / 2], '#c3ced5', 1);
      box(ctx, X + 9, Y + 5, 13, 22, 6.5, '#fafafa');
      ell(ctx, X + 15.5, Y + 18, 3, 4, '#a9bac6', false);
      // 水瓢
      line(ctx, [X + 25, Y + 11, X + 29, Y + 16], OUTLINE, 2);
      circ(ctx, X + 25, Y + 9, 3.2, '#e85d5d');
    },
    shelf: function (ctx, X, Y, W, H, prop) {
      var top = Y - 12, h = H + 9;
      shadow(ctx, X + 1, top, W - 2, h, 3);
      box(ctx, X + 1, top, W - 2, h, 3, '#8a5f3c');
      var r = rng((prop.x || 0) * 31 + (prop.y || 0) * 7 + 3);
      var rows = 2, rh = (h - 9) / rows;
      for (var j = 0; j < rows; j++) {
        var ry = top + 3 + j * (rh + 1.5);
        box(ctx, X + 4, ry, W - 8, rh, 1, '#5e3f27', false);
        var bx = X + 5;
        while (bx < X + W - 8) {
          var bw = 2.5 + Math.floor(r() * 3), bh = rh - 1 - Math.floor(r() * 4);
          if (bx + bw > X + W - 5) break;
          ctx.fillStyle = BOOKS[Math.floor(r() * BOOKS.length)];
          ctx.fillRect(bx, ry + rh - bh, bw, bh);
          bx += bw + 0.8;
        }
        if (j < rows - 1) { ctx.fillStyle = '#a3754e'; ctx.fillRect(X + 2, ry + rh, W - 4, 1.5); }
      }
      box(ctx, X + 1, Y + H - 4, W - 2, 3, 1, '#6e4a2e');
    },
    table: function (ctx, X, Y, W, H) {
      block(ctx, X + 2, Y + 3, W - 4, H - 4, 6, '#d1a877', '#a37a4f');
      box(ctx, X + W / 2 - 9, Y + 7, 18, 11, 1.5, '#fdfdf7');
      line(ctx, [X + W / 2, Y + 7, X + W / 2, Y + 18], OUTLINE, 1);
      line(ctx, [X + W / 2 - 6, Y + 11, X + W / 2 - 2, Y + 11], '#b0bac4', 1);
      line(ctx, [X + W / 2 + 2, Y + 11, X + W / 2 + 6, Y + 11], '#b0bac4', 1);
    },
    counter: function (ctx, X, Y, W, H) {
      shadow(ctx, X + 1, Y + 1, W - 2, H - 2, 3);
      box(ctx, X + 1, Y + 1, W - 2, H - 2, 3, '#a9b8ae');
      box(ctx, X + 5, Y + 16, W - 10, H - 30, 2, 'rgba(196,228,242,0.95)');
      // 窗裡的貨：泡麵、餅乾
      box(ctx, X + 7, Y + H - 22, 7, 7, 1.5, '#e8573f');
      box(ctx, X + 15.5, Y + H - 22, 7, 7, 1.5, '#f0c419');
      box(ctx, X + 7, Y + H - 31, 7, 7, 1.5, '#3d7bd9');
      line(ctx, [X + 8, Y + 18, X + 13, Y + 26], 'rgba(255,255,255,0.7)', 1.5);
      box(ctx, X + 1, Y + H - 13, W - 2, 10, 2, WOOD);
      box(ctx, X + 1, Y + H - 6, W - 2, 3, 1.5, WOOD_D);
      box(ctx, X + 2, Y + 2, W - 4, 12, 2.5, '#d9534f');
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('合作社', X + W / 2, Y + 8.5);
    },
    board: function (ctx, X, Y, W, H) {
      box(ctx, X + 3, Y + 4, W - 6, H - 9, 2.5, '#9c7048');
      box(ctx, X + 5, Y + 6, W - 10, H - 13, 1.5, '#d4a56e', false);
      var cols = ['#fbfbf5', '#fff2a8', '#d4ecf7', '#fbfbf5'];
      var n = Math.max(2, Math.floor((W - 12) / 14));
      for (var i = 0; i < n; i++) {
        var px = X + 8 + i * ((W - 16) / n), py = Y + 8 + (i % 2) * 2;
        var rot = (i % 2 ? 1 : -1) * 0.8;
        poly(ctx, [px, py + rot, px + 10, py - rot, px + 10, py + 11 - rot, px, py + 11 + rot], cols[i % cols.length], false);
        line(ctx, [px + 2, py + 5, px + 8, py + 5], '#a0a8b0', 1);
        circ(ctx, px + 5, py + 1.5, 1.4, '#e0463f', false);
      }
    },
    bench: function (ctx, X, Y, W, H, prop, opts) {
      var ws = opts && opts.workshop;
      block(ctx, X + 1, Y + 2, W - 2, H - 3, 7, METAL, METAL_D, 3);
      var top = Y + 3, th = H - 13, i;
      if (ws === 'bag') {
        for (i = 0; i < 3; i++) {
          var bx = X + 6 + i * (W - 12) / 3;
          box(ctx, bx + 1.5, top + 1, 15, th - 1, 1.5, '#b88e5c');
          box(ctx, bx, top, 15, th - 2, 1.5, '#d8b07a');
          line(ctx, [bx + 2, top + 3, bx + 13, top + 3], '#b88e5c', 1);
        }
        circ(ctx, X + W - 6, top + 4, 3, '#ffffff');
        circ(ctx, X + W - 6, top + 4, 1.4, '#3d7bd9', false);
      } else if (ws === 'food') {
        var trays = Math.max(1, Math.floor((W - 6) / 30));
        for (i = 0; i < trays; i++) {
          var tx = X + 4 + i * (W - 8) / trays, tw = (W - 8) / trays - 4;
          box(ctx, tx, top, tw, th, 2, '#e9eef2');
          var cols = Math.max(2, Math.floor((tw - 3) / 6));
          for (var c = 0; c < cols; c++) for (var rr = 0; rr < 2; rr++) {
            ctx.fillStyle = (c + rr) % 3 ? '#e3a63b' : '#d8912b';
            ctx.fillRect(tx + 2.5 + c * 6, top + 2 + rr * 5, 4.5, 4);
          }
        }
      } else if (ws === 'laundry') {
        // 洗衣機（比較高，往上凸）
        box(ctx, X + 3, Y - 8, 26, H + 4, 3, '#f4f6f8');
        box(ctx, X + 3, Y - 8, 26, 6, 3, '#dfe5ea');
        circ(ctx, X + 16, Y + 8, 8, '#9ec9e6');
        circ(ctx, X + 16, Y + 8, 5, 'rgba(255,255,255,0.45)', false);
        circ(ctx, X + 25, Y - 5, 1.2, '#4caf50', false);
        // 衣服堆
        box(ctx, X + 35, top + 1, 14, 5, 2, '#e58fb6');
        box(ctx, X + 34, top + 5, 16, 5, 2, '#8796a8');
        // 洗衣籃
        if (W > 64) {
          box(ctx, X + W - 24, top - 2, 20, th + 1, 3, '#4f8fd0');
          circ(ctx, X + W - 18, top + 1, 3, '#f4f1e8', false);
          circ(ctx, X + W - 12, top + 2, 3.2, '#e8873a', false);
          circ(ctx, X + W - 15, top - 1, 2.6, '#8796a8', false);
          line(ctx, [X + W - 22, top + 6, X + W - 6, top + 6], 'rgba(0,0,0,0.25)', 1);
        }
      } else {
        box(ctx, X + 8, top + 2, 10, 6, 1.5, '#7d8790');
        line(ctx, [X + 24, top + 3, X + 36, top + 7], '#5f6b77', 2);
      }
    },
    glass: function (ctx, X, Y, W, H, prop, opts, tile) {
      box(ctx, X, Y + 1, W, H - 12, 2, 'rgba(196,226,245,0.8)');
      for (var i = 0; i * tile < W; i++) {
        var gx = X + i * tile;
        if (i > 0 && i % 3 === 0) { ctx.fillStyle = '#7d8790'; ctx.fillRect(gx - 1.5, Y + 1, 3, H - 12); }
        if (i % 3 === 1) {
          line(ctx, [gx + 5, Y + 4, gx + 11, Y - 0], 'rgba(255,255,255,0.8)', 2);
          // 電話
          box(ctx, gx + tile / 2 + 4, Y + 4, 6, 10, 2, '#3a3a44');
          line(ctx, [gx + tile / 2 + 7, Y + 14, gx + tile / 2 + 5, Y + 19, gx + tile / 2 + 8, Y + 21], OUTLINE, 1);
        }
      }
      box(ctx, X, Y + H - 13, W, 9, 2, '#c09a6f');
      box(ctx, X, Y + H - 6, W, 3, 1.5, '#8e6c48');
    },
    stool: function (ctx, X, Y, W, H) {
      var cx = X + W / 2, cy = Y + H / 2;
      ell(ctx, cx + 1, cy + 6, 9, 3.5, 'rgba(0,0,0,0.16)', false);
      ctx.fillStyle = '#4b545e'; ctx.fillRect(cx - 1.5, cy, 3, 6);
      ell(ctx, cx, cy + 1.5, 8.5, 5.5, '#5f6b77');
      ell(ctx, cx, cy - 0.5, 8.5, 5.5, '#9aa7b3');
      ell(ctx, cx - 2.5, cy - 2, 3, 1.4, SHINE, false);
    },
    hoop: function (ctx, X, Y, W, H) {
      var cx = X + W / 2;
      ell(ctx, cx, Y + H - 3, 10, 3.5, 'rgba(0,0,0,0.16)', false);
      box(ctx, cx - 2, Y - 6, 4, H + 3, 1.5, '#6b7680');
      box(ctx, X + 10, Y - 16, W - 20, 18, 2, '#fafafa');
      box(ctx, cx - 6, Y - 10, 12, 8, 1, null);
      ctx.strokeStyle = '#d9534f'; ctx.lineWidth = 1.5; ctx.stroke();
      // 籃網
      line(ctx, [cx - 6, Y + 1, cx - 3, Y + 10, cx + 3, Y + 10, cx + 6, Y + 1], 'rgba(255,255,255,0.9)', 1);
      line(ctx, [cx - 2, Y + 2, cx, Y + 10, cx + 2, Y + 2], 'rgba(255,255,255,0.9)', 1);
      ctx.beginPath(); ellPath(ctx, cx, Y + 1, 7, 2.6);
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.strokeStyle = '#ef7d2b'; ctx.lineWidth = 1.8; ctx.stroke();
    },
    crop: function (ctx, X, Y, W, H) {
      // 一畦菜：土堆加一排葉子
      box(ctx, X + 1, Y + 6, W - 2, H - 9, 6, '#8a6a45');
      box(ctx, X + 2, Y + 6, W - 4, 5, 4, '#a07d54', false);
      var n = Math.max(2, Math.round(W / 16));
      for (var i = 0; i < n; i++) {
        var cx = X + (i + 0.5) * (W / n), cy = Y + H / 2 + 1;
        ell(ctx, cx - 4, cy, 5, 3.5, '#5f9e4a');
        ell(ctx, cx + 4, cy, 5, 3.5, '#5f9e4a');
        ell(ctx, cx, cy - 4, 5, 4, '#7cbf5e');
        ell(ctx, cx - 1.5, cy - 5.5, 2, 1, SHINE, false);
      }
    },
    pullup: function (ctx, X, Y, W, H) {
      var p1 = X + 6, p2 = X + W - 6;
      ell(ctx, p1, Y + H - 4, 5, 2, 'rgba(0,0,0,0.18)', false);
      ell(ctx, p2, Y + H - 4, 5, 2, 'rgba(0,0,0,0.18)', false);
      box(ctx, p1 - 2.5, Y - 14, 5, H + 10, 2, '#5f6b77');
      box(ctx, p2 - 2.5, Y - 14, 5, H + 10, 2, '#5f6b77');
      box(ctx, p1 - 1, Y - 13, p2 - p1 + 2, 4, 2, '#b4bec8');
      line(ctx, [p1 + 3, Y - 12, p2 - 3, Y - 12], SHINE, 1);
    }
  };

  function drawProp(ctx, prop, tile, opts) {
    if (!prop) return;
    tile = tile || 32;
    var X = (prop.x || 0) * tile, Y = (prop.y || 0) * tile;
    var W = (prop.w || 1) * tile, H = (prop.h || 1) * tile;
    var fn = PROPS[prop.type];
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // 物件是以 32px 格子設計的；格子大小不同時整體縮放
    if (tile !== 32) {
      var k = tile / 32;
      ctx.translate(X, Y); ctx.scale(k, k);
      X = 0; Y = 0; W = W / k; H = H / k;
    }
    try {
      if (fn) fn(ctx, X, Y, W, H, prop, opts || {}, 32);
      else block(ctx, X + 2, Y + 2, W - 4, H - 4, 6, '#b8c0c8', '#8d959d');
    } catch (e) { /* 畫不出來就算了，不能讓遊戲當掉 */ }
    ctx.restore();
  }

  G.Art = {
    OUTLINE: OUTLINE,
    drawPerson: drawPerson,
    portrait: portrait,
    drawProp: drawProp,
    getLook: getLook,
    shade: shade,
    personShapes: personShapes,
    propTypes: Object.keys(PROPS)
  };
})(typeof window !== 'undefined' ? window : globalThis);

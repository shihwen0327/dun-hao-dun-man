var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
/*
 * 存檔：localStorage
 *   dhdm_auto        自動存檔
 *   dhdm_slot1~3     手動存檔
 *   dhdm_meta        跨輪資料（結局圖鑑、成就）
 * 每份存檔都帶版本號 v，讀取時會自動升級舊版本。
 */
(function (G) {
  'use strict';
  var VERSION = 9;
  var PREFIX = 'dhdm_';
  var CODE_HEAD = 'DHDM';

  // localStorage 不能用時（例如隱私模式），退回記憶體，至少不會當掉
  var mem = {};
  var store = (function () {
    try {
      var ls = G.localStorage;
      ls.setItem(PREFIX + 'test', '1');
      ls.removeItem(PREFIX + 'test');
      return ls;
    } catch (e) {
      return {
        getItem: function (k) { return k in mem ? mem[k] : null; },
        setItem: function (k, v) { mem[k] = String(v); },
        removeItem: function (k) { delete mem[k]; }
      };
    }
  })();

  // 各版本升級函式：MIGRATIONS[n] 把 v=n 的存檔升到 v=n+1
  var MIGRATIONS = {
    // v1（第一階段體驗版）→ v2：加上新室友、假釋、縮刑、出獄欄位；停在體驗版結尾的存檔直接接著玩第 7 個月
    1: function (st) {
      var D = G.GAME_DATA || {};
      st.mates = st.mates || {};
      Object.keys(D.characters || {}).forEach(function (id) {
        var c = D.characters[id];
        if (c.mate && !st.mates[id]) st.mates[id] = { aff: c.startAff || 30, arc: 0 };
      });
      st.parole = st.parole || { tries: 0, at: null, next: 26, passed: false };
      st.reducedDays = st.reducedDays || 0;
      st.counts = st.counts || { letters: 0, streams: 0, jobs: 0 };
      st.letterMonths = st.letterMonths || [];
      st.out = st.out || null;
      st.ending = st.ending || null;
      if (st.m && st.m.letters == null) st.m.letters = 0;
      if (st.phase === 'demoEnd') {
        st.phase = 'plan';
        st.actions = [];
        st.pending = [];
        st.slots = st.isoNext ? 2 : 4;
        st.isoNext = false;
        st.report = null;
        st.m = { talks: 0, studies: 0, work: 0, workBonus: 0, risk: 0, violated: false, earned: 0, letters: 0 };
      }
      return st;
    },
    // v2 → v3：加上監所、移監欄位與其他監所的室友；作息從頭算（已做的行動保留）
    2: function (st) {
      var D = G.GAME_DATA || {};
      st.mates = st.mates || {};
      Object.keys(D.characters || {}).forEach(function (id) {
        var c = D.characters[id];
        if (c.mate && !st.mates[id]) st.mates[id] = { aff: c.startAff || 30, arc: 0 };
      });
      st.prison = st.prison || 'main';
      st.tr = st.tr || { since: 1, history: [], next: null, apply: null, farmNext: 10, violMonths: [], farDone: false };
      st.iso = st.slots === 2;
      return st;
    },
    // v3 → v4：加上快轉（作息方針）與開局特質；舊存檔沒有特質，目前這個月當作關鍵月份
    3: function (st) {
      st.ff = st.ff || { policy: 'steady', quiet: 0 };
      st.key = true;
      if (st.trait === undefined) st.trait = null;
      return st;
    },
    // v4 → v5：加上嘴砲對決（進行中的對決、對決次數）
    4: function (st) {
      st.duel = st.duel || null;
      st.counts = st.counts || {};
      st.counts.duels = st.counts.duels || 0;
      st.counts.duelWins = st.counts.duelWins || 0;
      if (st.phase === 'duel' && !st.duel) st.phase = 'events';
      return st;
    },
    // v5 → v6：加上黑市（風聲、欠債、內線消息）
    5: function (st) {
      st.heat = st.heat || 0;
      st.debt = st.debt || null;
      st.buffs = st.buffs || {};
      st.counts = st.counts || {};
      st.counts.deals = st.counts.deals || 0;
      return st;
    },
    // v6 → v7：加上舍房派系
    6: function (st) {
      st.fac = st.fac || {};
      st.counts = st.counts || {};
      st.counts.sides = st.counts.sides || 0;
      st.counts.mediates = st.counts.mediates || 0;
      return st;
    },
    // v7 → v8：加上潛行任務
    7: function (st) {
      st.sneak = null;
      st.counts = st.counts || {};
      st.counts.sneaks = st.counts.sneaks || 0;
      st.counts.sneakOk = st.counts.sneakOk || 0;
      return st;
    },
    8: function (st) {
      st.name = st.name || '阿椅'; // v9：主角可以自己取名
      return st;
    }
  };

  function migrate(state) {
    if (!state || typeof state !== 'object') throw new Error(_T('存檔內容損毀'));
    var v = state.v || 1;
    if (v > VERSION) throw new Error(_T('這份存檔來自較新版本的遊戲（v') + v + _T('），請先更新遊戲'));
    while (v < VERSION) {
      if (!MIGRATIONS[v]) throw new Error(_T('無法升級 v') + v + _T(' 的存檔'));
      state = MIGRATIONS[v](state);
      v++;
      state.v = v;
    }
    if (G.Engine && G.Engine.cleanName) state.name = G.Engine.cleanName(state.name); // 存檔碼可能被改過
    return state;
  }

  function keyOf(slot) { return PREFIX + (slot === 'auto' ? 'auto' : 'slot' + slot); }

  function write(slot, state) {
    var payload = { v: VERSION, at: Date.now(), month: state.month, grade: state.grade, state: state };
    store.setItem(keyOf(slot), JSON.stringify(payload));
  }

  function readPayload(slot) {
    var raw = store.getItem(keyOf(slot));
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function read(slot) {
    var p = readPayload(slot);
    if (!p) return null;
    return migrate(p.state);
  }

  function info(slot) {
    var p = readPayload(slot);
    if (!p) return null;
    return { at: p.at, month: p.month, grade: p.grade, name: p.state && p.state.name, out: !!(p.state && p.state.out) };
  }

  function remove(slot) { store.removeItem(keyOf(slot)); }

  /* ───── 存檔碼：DHDM1.<base64>.<檢查碼> ───── */
  function hash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(16);
  }
  function b64encode(str) { return G.btoa(unescape(encodeURIComponent(str))); }
  function b64decode(str) { return decodeURIComponent(escape(G.atob(str))); }

  function exportCode(state) {
    var body = b64encode(JSON.stringify(state));
    return CODE_HEAD + VERSION + '.' + body + '.' + hash(body);
  }

  function importCode(code) {
    code = String(code || '').replace(/\s+/g, '');
    var parts = code.split('.');
    if (parts.length !== 3 || parts[0].indexOf(CODE_HEAD) !== 0) throw new Error(_T('存檔碼格式不對'));
    if (hash(parts[1]) !== parts[2]) throw new Error(_T('存檔碼不完整或被改過（檢查碼不符）'));
    var state;
    try { state = JSON.parse(b64decode(parts[1])); } catch (e) { throw new Error(_T('存檔碼內容無法讀取')); }
    return migrate(state);
  }

  /* ───── 跨輪資料 ───── */
  function meta() {
    var raw = store.getItem(PREFIX + 'meta');
    var m = null;
    try { m = raw ? JSON.parse(raw) : null; } catch (e) { m = null; }
    if (!m) m = { v: VERSION, endings: [], achievements: [], runs: 0 };
    return m;
  }
  function saveMeta(m) { store.setItem(PREFIX + 'meta', JSON.stringify(m)); }
  function unlockAchievements(ids) {
    if (!ids || !ids.length) return;
    var m = meta();
    ids.forEach(function (id) { if (m.achievements.indexOf(id) < 0) m.achievements.push(id); });
    saveMeta(m);
  }
  function unlockEnding(id) {
    var m = meta();
    if (m.endings.indexOf(id) < 0) m.endings.push(id);
    saveMeta(m);
  }
  /* 上次取的名字（記在 meta，下次開新局預填） */
  function lastName(n) {
    var m = meta();
    if (n != null) { m.name = n; saveMeta(m); }
    return m.name || '';
  }
  function countRun() {
    var m = meta();
    m.runs++;
    saveMeta(m);
  }

  G.Save = {
    VERSION: VERSION,
    write: write, read: read, info: info, remove: remove,
    exportCode: exportCode, importCode: importCode,
    meta: meta, unlockAchievements: unlockAchievements, unlockEnding: unlockEnding, countRun: countRun, lastName: lastName, migrate: migrate
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.Save;
})(typeof window !== 'undefined' ? window : globalThis);

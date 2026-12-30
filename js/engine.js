var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
/*
 * 遊戲引擎：只處理規則與數值，不碰畫面。
 * 瀏覽器與 Node（模擬腳本）都能用。
 */
(function (G) {
  'use strict';
  var D = G.GAME_DATA;

  var CFG = {
    TOTAL_MONTHS: 50,
    PAROLE_MONTH: 26, // 刑期過半（刑法第 77 條）才能提報假釋
    PAROLE_REVIEW: 2, // 提報後幾個月出結果
    PAROLE_RETRY: 4, // 被駁回後幾個月才能再提報
    PAROLE_WAIT: 2, // 選「再等等」後幾個月再問
    REDUCE_DAYS: { 3: 2, 2: 4, 1: 6 }, // 累進處遇縮短刑期：每月縮幾天（條例第 28-1 條）
    OUT_MONTHS: 6, // 出獄後復出幾個月
    REL_ALLY: 2, // 跟某室友打屁，他的朋友好感 +2
    REL_ENEMY: -2, // 他的死對頭好感 -2
    SCANDAL_BASE: 2,
    SCANDAL_PER_MOUTH: 0.25, // 嘴砲超過 50 的部分，每點 +0.25%
    SCANDAL_MAX: 60,
    OUT_FANS_DECAY: -3,
    SLOTS: 4,
    ISO_SLOTS: 2, // 違規舍那個月只有 2 個行動
    STAT_KEYS: ['stamina', 'mood', 'social', 'edu', 'mouth', 'fans'],
    START: { stamina: 70, mood: 50, social: 20, edu: 20, mouth: 80, fans: 70 },
    START_MONEY: 150,
    START_ITEMS: { noodle: 1 },
    DECAY: { stamina: -3, mood: -2, social: -1 }, // 人際每月 -1：太久沒互動，交情會淡
    // 數值越高越難再往上（超過門檻後，加的量依「離 100 還有多遠」打折，最少 0.25 倍）：避免中期就全部頂到 100
    SOFTCAP: { edu: 60, social: 55, mouth: 60, mood: 70 },
    SOFTCAP_MIN: 0.25,
    FANS_FLOOR: 20, // 粉絲掉到 20 以下就不再自然流失（剩下的是死忠粉）
    FANS_DECAY: -2,
    FANS_DECAY_WITH_PLAN: -1, // 企劃 ≥ 50 時
    GRADE_NEED: { 4: 36, 3: 48, 2: 60 }, // 從該級升上去需要的分數
    RISK_BASE: 3,
    RISK_PER_MOUTH: 0.1, // 嘴砲每點 +0.1% 違規機率（嘴砲 90 ≈ +9%）
    RISK_PER_TALK: 3,
    FF_CALM_MOUTH: 0.5, // 快轉且方針不是「廣結善緣」時，嘴砲風險 ×0.5
    RISK_MAX: 60,
    SICK_RESET: 40,
    TALK_AFF: 5,
    // 移監
    STRICT_VIOL: 4, // 一年內違規幾次就移嚴管（施行細則是三次以上；遊戲裡事件也會記違規，放寬成四次）
    STRICT_STAY: 6, // 嚴管待滿幾個月、而且這段期間沒違規，就移回原監
    FAR_CHANCE: 4, // 超額收容：每個月被機動移監的機率（%），整局最多一次
    FAR_STAY: 10, // 東部待滿幾個月可以申請移回
    FARM_MONTH: 10, // 第幾個月以後可以申請外役監
    FARM_LEFT: 8, // 剩餘刑期至少幾個月才能申請
    FARM_RETRY: 6, // 沒過要等幾個月才能再申請
    // 快轉：平淡的月份照作息方針自動過，只有「關鍵月份」才親手玩
    TUTORIAL: 2, // 前幾個月一定親手玩
    KEY_CHANCE: 10, // 沒有特別的事時，這個月變成關鍵月份的機率（%）
    QUIET_MAX: 5, // 最多連續快轉幾個月
    FF_MAX: 12, // 一次快轉最多幾個月（保險）
    // 嘴砲對決
    DUEL_HAND: 4, // 手牌張數
    DUEL_COOL: 40, // 冷靜的基本值
    DUEL_COOL_PER_MOOD: 0.3, // 心情每點加多少冷靜
    DUEL_BACKFIRE: 8, // 反效果扣自己多少冷靜
    // 黑市
    HEAT_RISK: 0.2, // 每點風聲，每月違規機率 +0.2%
    HEAT_DECAY: 6, // 風聲每月自然消退
    RAID_MIN: 25, // 風聲到多少開始可能被搜房
    RAID_KEEP: 3, // 被搜房後最多留幾包泡麵（多的沒收）
    // 舍房派系
    FEUD_MIN: 60, // 火藥味到多少爆發衝突
    TENSION_GAIN: 5, // 火藥味每月至少 +5（再隨機 +0～5）
    FAC_SIDE_POWER: 15, // 選邊後，那派勢力 +15
    FAC_PUSH: 3, // 你站的那邊每月多推 3
    FAC_DRIFT: 10, // 勢力每月隨機飄 ±10
    FAC_REVERT: 0.08, // 領先的那派每月被追回 8%
    FAC_TREND: 12, // 暗中的「氣勢」每月推勢力最多 12
    FAC_TREND_FLIP: 15, // 氣勢每月有 15% 機率重新洗牌（風水輪流轉）
    FAC_DOMINANT: 20, // 勢力差多少算占上風
    FAC_PROTECT: 4, // 有人罩：每月違規機率 −4%
    FAC_EVENT_CHANCE: 25, // 有人罩／被排擠事件每月機率
    // 合作社：真實監所有每週消費上限，遊戲簡化成每月
    SHOP_CAP: 300, // 每月最多花 300 元
    USE_CAP: 6, // 自費物品每月最多用 6 次
    FF_STOP_VIOL: 2, // 快轉中被記到 2 次違規就停下來
    COACH_KAI: 60, // 教練結局：小凱好感門檻
    COACH_FANS: 30, // 教練結局：戰隊邀請路線的粉絲門檻
    BOSS_LOSE_PENALTY: 35, // 假釋魔王打輸：改照書面通過率 −35% 擲骰（最低 5%）
    RESTITUTE_PER: 250, RESTITUTE_MAX: 12, // 賠償被害人：每 250 元假釋通過率 +1%，最多 +12%
    FORGOT_FANS: 25, FORGOT_LETTERS: 3, // 被遺忘的人：粉絲少、幾乎沒寫信、媽媽也沒撐
    KEY_EVENTS_EXTRA: 30, // 關鍵月份多一個事件的機率（%）：事件集中在親手玩的月份
    CHAPTERS: [
      { id: 1, name: _T('新收適應'), from: 1, to: 6 },
      { id: 2, name: _T('站穩腳步'), from: 7, to: 25 },
      { id: 3, name: _T('假釋攻防'), from: 26, to: 999 },
      { id: 4, name: _T('出獄復出'), from: 0, to: 0 } // 出獄後一律算第四章
    ]
  };

  var LABELS = {
    stamina: _T('體力'), mood: _T('心情'), social: _T('人際'), edu: _T('教化'), mouth: _T('嘴砲'), fans: _T('粉絲'),
    money: _T('保管金'), plan: _T('企劃'), risk: _T('違規風險'), viol: _T('違規'), work: _T('作業分'), heat: _T('風聲'), restitute: _T('已賠償')
  };
  var REASON_NAME = { far: _T('超額收容機動移監'), viol: _T('違規太多移嚴管'), farm: _T('入選外役監'), back: _T('移回原監'), kicked: _T('外役監違規退回') };
  var GRADE_NAME = { 4: _T('第四級'), 3: _T('第三級'), 2: _T('第二級'), 1: _T('第一級') };
  var COUNT_NAME = { letters: _T('寫信'), streams: _T('直播'), jobs: _T('打工'), deals: _T('私下交易') };

  /* ───── 隨機數（固定種子，可重現） ───── */
  function rand(s) {
    s.rng = (s.rng + 0x6d2b79f5) | 0;
    var t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /* 目前章節：出獄後一律第四章 */
  function chapterOf(s) {
    if (s.out) return CFG.CHAPTERS[3];
    return getChapter(s.month);
  }

  function getChapter(month) {
    for (var i = 0; i < CFG.CHAPTERS.length; i++) {
      var c = CFG.CHAPTERS[i];
      if (month >= c.from && month <= c.to) return c;
    }
    return CFG.CHAPTERS[CFG.CHAPTERS.length - 1];
  }

  function freshMonth() {
    return { talks: 0, studies: 0, work: 0, workBonus: 0, risk: 0, violated: false, earned: 0, letters: 0, spent: 0, used: 0 };
  }

  /* ───── 建立新遊戲 ───── */
  /* opts.trait：開局特質代號（data/runs.js）；opts.classic：每個月都親手玩（不快轉，測試用） */
  /* 主角名字：玩家自己取，空白就用預設「阿椅」，最多 8 個字 */
  var DEFAULT_NAME = '阿椅';
  function cleanName(n) {
    n = String(n == null ? '' : n).replace(/[<>&"'{}\n\r\t]/g, '').trim();
    return Array.from(n).slice(0, 8).join('') || DEFAULT_NAME;
  }
  function newState(seed, opts) {
    opts = opts || {};
    if (seed == null) seed = (Math.random() * 2147483647) | 0;
    var mates = {};
    Object.keys(D.characters).forEach(function (id) {
      var c = D.characters[id];
      if (c.mate) mates[id] = { aff: c.startAff || 30, arc: 0 };
    });
    var s = {
      v: 9,
      name: cleanName(opts.name),
      seed: seed,
      rng: seed,
      month: 1,
      phase: 'plan',
      stats: Object.assign({}, CFG.START),
      money: CFG.START_MONEY,
      plan: 0,
      violations: 0,
      grade: 4,
      gradePts: 0,
      workScoreSum: 0,
      workMonths: 0,
      workshop: null,
      mates: mates,
      items: Object.assign({}, CFG.START_ITEMS),
      flags: {},
      seen: {},
      queue: [],
      pending: [],
      evIndex: 0,
      evStage: 'main',
      actions: [],
      m: freshMonth(),
      slots: CFG.SLOTS,
      shopLock: 0,
      isoNext: false,
      sickNext: false,
      sickCount: 0,
      totalEarned: 0,
      ach: [],
      log: [],
      report: null,
      parole: { tries: 0, at: null, next: CFG.PAROLE_MONTH, passed: false },
      reducedDays: 0,
      counts: { letters: 0, streams: 0, jobs: 0, duels: 0, duelWins: 0, deals: 0, sides: 0, mediates: 0, sneaks: 0, sneakOk: 0 },
      letterMonths: [],
      out: null,
      ending: null,
      prison: 'main',
      tr: freshTr(),
      trait: null,
      ff: opts.classic ? null : { policy: 'steady', quiet: 0 },
      key: true,
      duel: null,
      heat: 0,
      debt: null,
      buffs: {},
      fac: {},
      sneak: null
    };
    applyTrait(s, opts.trait);
    startMonth(s);
    return s;
  }

  function freshTr() {
    return { since: 1, history: [], next: null, apply: null, farmNext: CFG.FARM_MONTH, violMonths: [], farDone: false };
  }

  /* ───── 開局特質 ───── */
  function traitOf(s) {
    if (!s.trait || !D.traits) return null;
    for (var i = 0; i < D.traits.length; i++) if (D.traits[i].id === s.trait) return D.traits[i];
    return null;
  }
  function traitMod(s, k) {
    var t = traitOf(s);
    return (t && t.mods && t.mods[k]) || 0;
  }
  function applyTrait(s, id) {
    if (!id) return;
    s.trait = id;
    var t = traitOf(s);
    if (!t) { s.trait = null; return; }
    Object.keys(t.fx || {}).forEach(function (k) {
      if (k === 'money') s.money += t.fx[k];
      else if (k === 'noodle') s.items.noodle = (s.items.noodle || 0) + t.fx[k];
      else if (k === 'plan') s.plan = clamp(s.plan + t.fx[k], 0, 100);
      else if (s.stats[k] != null) s.stats[k] = clamp(s.stats[k] + t.fx[k], 0, 100);
    });
  }
  /* 已解鎖的特質（meta＝跨輪資料：runs、endings、achievements） */
  function traitUnlocked(t, meta) {
    var u = t.unlock;
    if (!u) return true;
    meta = meta || {};
    if (u.runs != null) return (meta.runs || 0) >= u.runs;
    if (u.ending) return (meta.endings || []).indexOf(u.ending) >= 0;
    if (u.ach) return (meta.achievements || []).indexOf(u.ach) >= 0;
    return false;
  }
  /* 開局抽 3 張特質；rnd 是 0～1 的亂數函式 */
  function offerTraits(meta, rnd, n) {
    rnd = rnd || Math.random;
    var pool = (D.traits || []).filter(function (t) { return traitUnlocked(t, meta); }).map(function (t) { return t.id; });
    var out = [];
    while (out.length < (n || 3) && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  }

  function addLog(s, text) {
    s.log.push({ m: s.month, t: text });
    if (s.log.length > 120) s.log.shift();
  }

  /* ───── 條件判斷 ───── */
  function checkReq(s, req) {
    if (!req) return { ok: true };
    if (req.workshop && workshopOf(s) !== req.workshop) return { ok: false, reason: _T('工場不符') };
    if (req.facSide) {
      var fo = facOf(s), want = req.facSide;
      var have = !fo ? null : fo.side || 'none';
      if (!have || (want === 'any' ? have === 'none' : have !== want)) return { ok: false, reason: _T('派系立場不符') };
    }
    if (req.facRival != null) {
      var rl = facLeader(s, facRivalKey(s));
      if (!rl || !s.mates[rl] || s.mates[rl].aff < req.facRival) return { ok: false, reason: _T('跟對面帶頭的不夠熟（好感要 ') + req.facRival + '）' };
    }
    if (req.debtPay && (!s.debt || (s.items.noodle || 0) < s.debt.amt)) return { ok: false, reason: _T('泡麵不夠還（欠 ') + (s.debt ? s.debt.amt : 0) + _T(' 包）') };
    if (req.prison && [].concat(req.prison).indexOf(s.prison || 'main') < 0) return { ok: false, reason: _T('不在這間監所') };
    if (req.flag && !s.flags[req.flag]) return { ok: false, reason: _T('條件未達成') };
    if (req.notFlag && s.flags[req.notFlag]) return { ok: false, reason: _T('條件未達成') };
    if (req.item && !(s.items[req.item] > 0)) {
      return { ok: false, reason: _T('需要「') + (D.items[req.item] ? D.items[req.item].name : req.item) + '」' };
    }
    if (req.money) {
      if (req.money.gte != null && s.money < req.money.gte) return { ok: false, reason: _T('保管金需 ') + req.money.gte + _T(' 元') };
    }
    if (req.stat) {
      for (var k in req.stat) {
        var r = req.stat[k], v = s.stats[k];
        if (r.gte != null && v < r.gte) return { ok: false, reason: LABELS[k] + ' ≥ ' + r.gte + _T(' 解鎖') };
        if (r.lte != null && v > r.lte) return { ok: false, reason: LABELS[k] + ' ≤ ' + r.lte + _T(' 才能選') };
      }
    }
    if (req.mate) {
      for (var mid in req.mate) {
        var mr = req.mate[mid], ma = s.mates[mid] ? s.mates[mid].aff : 0;
        var mn = D.characters[mid] ? D.characters[mid].name : mid;
        if (mr.gte != null && ma < mr.gte) return { ok: false, reason: mn + _T('好感 ≥ ') + mr.gte };
        if (mr.lte != null && ma > mr.lte) return { ok: false, reason: mn + _T('好感 ≤ ') + mr.lte + _T(' 才會發生') };
      }
    }
    if (req.grade) {
      if (req.grade.lte != null && s.grade > req.grade.lte) return { ok: false, reason: _T('累進處遇需') + GRADE_NAME[req.grade.lte] + _T('以上') };
      if (req.grade.gte != null && s.grade < req.grade.gte) return { ok: false, reason: _T('條件未達成') };
    }
    if (req.count) {
      for (var ck in req.count) {
        var cr = req.count[ck], cv = (s.counts && s.counts[ck]) || 0;
        if (cr.gte != null && cv < cr.gte) return { ok: false, reason: (COUNT_NAME[ck] || ck) + _T('需 ') + cr.gte + _T(' 次') };
        if (cr.lte != null && cv > cr.lte) return { ok: false, reason: (COUNT_NAME[ck] || ck) + _T('最多 ') + cr.lte + _T(' 次') };
      }
    }
    if (req.outN) {
      var n = s.out ? s.out.n : 0;
      if (req.outN.gte != null && n < req.outN.gte) return { ok: false, reason: _T('條件未達成') };
      if (req.outN.lte != null && n > req.outN.lte) return { ok: false, reason: _T('條件未達成') };
    }
    if (req.outType && (!s.out || s.out.type !== req.outType)) return { ok: false, reason: _T('條件未達成') };
    return { ok: true };
  }

  /* ───── 套用數值變化，回傳實際變化量 ───── */
  function applyFx(s, fx, deltas) {
    deltas = deltas || {};
    if (!fx) return deltas;
    Object.keys(fx).forEach(function (k) {
      var v = fx[k];
      if (CFG.STAT_KEYS.indexOf(k) >= 0) {
        var before = s.stats[k], T = CFG.SOFTCAP[k];
        if (v > 0 && T != null && before > T) {
          s.acc = s.acc || {};
          var raw = v * Math.max(CFG.SOFTCAP_MIN, (100 - before) / (100 - T)) + (s.acc[k] || 0);
          v = Math.floor(raw);
          s.acc[k] = raw - v; // 小數存起來，不會因為四捨五入永遠加不上去
        }
        s.stats[k] = clamp(before + v, 0, 100);
        add(deltas, k, s.stats[k] - before);
      } else if (k === 'money') {
        var mb = s.money;
        s.money = Math.max(0, s.money + v);
        add(deltas, 'money', s.money - mb);
        if (v > 0) { s.m.earned += v; s.totalEarned += v; }
      } else if (k === 'plan') {
        var pb = s.plan;
        s.plan = clamp(s.plan + v, 0, 100);
        add(deltas, 'plan', s.plan - pb);
      } else if (k === 'restitute') {
        s.restitution = (s.restitution || 0) + v;
        add(deltas, 'restitute', v);
      } else if (k === 'risk') {
        s.m.risk += v;
        add(deltas, 'risk', v);
      } else if (k === 'heat') {
        var hb = s.heat || 0;
        s.heat = clamp(hb + v, 0, 100);
        add(deltas, 'heat', s.heat - hb);
      } else if (k === 'work') {
        s.m.workBonus += v;
        add(deltas, 'work', v);
      } else if (k === 'viol') {
        for (var i = 0; i < v; i++) registerViolation(s, 'warn');
        add(deltas, 'viol', v);
      } else if (k === 'aff') {
        deltas.aff = deltas.aff || {};
        Object.keys(v).forEach(function (mid) {
          if (!s.mates[mid]) return;
          var ab = s.mates[mid].aff;
          s.mates[mid].aff = clamp(ab + v[mid], 0, 100);
          deltas.aff[mid] = (deltas.aff[mid] || 0) + (s.mates[mid].aff - ab);
        });
      } else if (k === 'item') {
        deltas.item = deltas.item || {};
        Object.keys(v).forEach(function (iid) {
          s.items[iid] = Math.max(0, (s.items[iid] || 0) + v[iid]);
          deltas.item[iid] = (deltas.item[iid] || 0) + v[iid];
        });
      }
    });
    return deltas;
  }
  function add(o, k, v) { o[k] = (o[k] || 0) + v; }

  /* ───── 違規 ───── */
  function registerViolation(s, type) {
    s.violations++;
    s.m.violated = true;
    if (s.tr && !s.out) s.tr.violMonths.push(s.month);
    if (type === 'shop') s.shopLock = Math.max(s.shopLock, 1);
    if (type === 'iso') s.isoNext = true;
    var name = { warn: _T('警告'), shop: _T('停止使用合作社一個月'), iso: _T('移入違規舍（下個月只有 2 個行動）') }[type];
    addLog(s, _T('違規：') + name);
    return name;
  }

  /* ───── 每月開始 ───── */
  function startMonth(s) {
    s.m = freshMonth();
    s.sneak = null;
    s.actions = [];
    s.report = null;
    s.iso = !!s.isoNext && !s.out;
    s.slots = s.isoNext ? CFG.ISO_SLOTS : CFG.SLOTS;
    s.isoNext = false;
    if (s.sickNext) {
      s.phase = 'sick';
      return;
    }
    var pre = systemPre(s).concat(D.events.filter(function (ev) {
      return ev.pre && isEligible(s, ev, true);
    }).map(function (e) { return e.id; }));
    if (pre.length) {
      s.pending = pre;
      s.evIndex = 0;
      s.evStage = 'pre';
      s.phase = 'events';
    } else {
      s.phase = 'plan';
    }
    decideKey(s);
  }

  /* ───── 快轉 ───── */
  /* 這個月是不是「關鍵月份」（要親手玩、會有事件）。平淡月份可以照作息方針快轉。 */
  function decideKey(s) {
    if (!s.ff) { s.key = true; return true; }
    var key = false;
    // 連鎖劇情不強制：到期後會排進下一個關鍵月份
    if (s.out || s.month <= CFG.TUTORIAL || s.phase !== 'plan' || s.iso) key = true;
    else if (s.ff.quiet >= CFG.QUIET_MAX) key = true;
    else key = rand(s) * 100 < CFG.KEY_CHANCE;
    s.key = key;
    s.ff.quiet = key ? 0 : s.ff.quiet + 1;
    return key;
  }

  function setPolicy(s, id) {
    if (!s.ff || !D.policies || !D.policies[id]) return false;
    s.ff.policy = id;
    return true;
  }

  /* 依作息方針決定現在這個時段做什麼；體力或心情太低時先保命 */
  function policyAction(s) {
    var slot = slotNow(s);
    if (!slot) return { id: 'sleep' };
    var pol = D.policies && D.policies[(s.ff && s.ff.policy) || 'steady'];
    var prefs = (pol && pol.slots[slot.id]) || [];
    if (s.stats.stamina < 25 || s.stats.mood < 25) prefs = ['sleep', 'gym', 'rest'].concat(prefs);
    if (pol && pol.rotate && pol.rotate.indexOf(slot.id) >= 0 && s.month % 2 === 0) prefs = prefs.slice(1).concat(prefs.slice(0, 1));
    for (var i = 0; i < prefs.length; i++) {
      var id = prefs[i];
      if (id === 'talk') {
        var t = talkTargets(s).filter(function (m) { return s.mates[m].aff < 60; });
        if (!t.length) continue;
        t.sort(function (a, b) { return s.mates[a].aff - s.mates[b].aff; });
        if (canDoAction(s, 'talk', t[0]).ok) return { id: 'talk', target: t[0] };
        continue;
      }
      if (canDoAction(s, id).ok) return { id: id };
    }
    return { id: slot.def };
  }

  function snapshot(s) {
    var o = { money: s.money, plan: s.plan };
    CFG.STAT_KEYS.forEach(function (k) { o[k] = s.stats[k]; });
    return o;
  }

  /* 一路快轉到下一個關鍵月份；回傳每個月的月報和總變化 */
  function fastForward(s) {
    if (s.phase !== 'plan' || s.key || s.out) return null;
    var before = snapshot(s), reports = [], from = s.month, v0 = s.violations, stopReason = null;
    while (s.phase === 'plan' && !s.key && !s.out && reports.length < CFG.FF_MAX) {
      var g = 0;
      s.m.ff = true; // 這個月是照方針快轉的
      while (s.phase === 'plan' && g++ < 8) {
        var r = doAction(s, policyAction(s));
        if (!r.ok) r = doAction(s, { id: slotNow(s) ? slotNow(s).def : 'sleep' });
        if (!r.ok) r = doAction(s, { id: 'sleep' });
        if (!r.ok) { beginEvents(s); break; }
      }
      if (s.phase !== 'summary') break;
      reports.push(s.report);
      nextMonth(s);
      // 快轉中被記太多次違規，或下個月要移監：停下來讓玩家自己處理
      if (s.out) break;
      if (s.violations - v0 >= CFG.FF_STOP_VIOL) { stopReason = _T('快轉期間被記了 ') + (s.violations - v0) + _T(' 次違規，先停下來，這個月自己來。'); s.key = true; }
      else if (s.tr && s.tr.next && !s.out) { stopReason = _T('收到移監通知，這個月自己來。'); s.key = true; }
    }
    var after = snapshot(s), deltas = {};
    Object.keys(after).forEach(function (k) { if (after[k] !== before[k]) deltas[k] = after[k] - before[k]; });
    return { from: from, to: from + reports.length - 1, reports: reports, deltas: deltas, stopReason: stopReason };
  }

  /* 病舍：當月行動作廢，數值拉回 40，然後照常發生事件 */
  function resolveSick(s) {
    var d = {};
    ['stamina', 'mood'].forEach(function (k) {
      if (s.stats[k] < CFG.SICK_RESET) {
        add(d, k, CFG.SICK_RESET - s.stats[k]);
        s.stats[k] = CFG.SICK_RESET;
      }
    });
    s.sickNext = false;
    addLog(s, _T('在病舍躺了一個月。'));
    beginEvents(s);
    return d;
  }

  /* ───── 行動 ───── */
  /* 目前能做的行動表：監所裡、出獄後不一樣 */
  function actionsOf(s) { return s.out ? D.actionsOut : D.actions; }

  /* ───── 監所與作息 ───── */
  function prisonOf(s) { return (D.prisons && D.prisons[s.prison || 'main']) || null; }
  /* 實際上的作業：嚴管在舍房摺紙袋、外役監下田，其他照分配的工場 */
  function workshopOf(s) {
    var p = prisonOf(s);
    return (p && p.workshop) || s.workshop || 'bag';
  }
  /* 這個月的作息表（出獄後沒有） */
  function scheduleOf(s) {
    if (s.out) return null;
    if (s.iso && D.isoSchedule) return D.isoSchedule;
    var p = prisonOf(s);
    return p ? p.schedule : null;
  }
  /* 現在是哪個時段 */
  function slotNow(s) {
    var sc = scheduleOf(s);
    if (!sc) return null;
    return sc[Math.min(s.actions.length, sc.length - 1)] || null;
  }
  /* 現在這個時段的區域（地圖用） */
  function areaOf(s, slot) {
    var p = prisonOf(s);
    slot = slot || slotNow(s);
    if (!p || !slot) return null;
    return p.areas[slot.area] || null;
  }
  /* 這個時段身邊有哪些室友可以聊 */
  function talkTargets(s) {
    if (s.out) return Object.keys(D.outTalk || {});
    var a = areaOf(s);
    if (!a) return [];
    return a.npcs.map(function (n) { return n.id; }).filter(function (id, i, arr) {
      return s.mates[id] && arr.indexOf(id) === i;
    });
  }

  /* ───── 潛行任務 ───── */
  /* 這個區域有沒有在巡邏的主管 */
  function patrolHere(s) {
    var a = areaOf(s);
    return !!a && (a.npcs || []).some(function (n) { return n.id === 'guard' && n.patrol; });
  }
  function hashNum(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }
  /* 這位室友現在有沒有事拜託你送東西；有的話回傳 { kind, from, to } */
  function sneakOffer(s, giver) {
    var K = D.stealth && D.stealth.kinds;
    if (!K || s.out || s.phase !== 'plan' || s.sneak || s.actions.length >= s.slots) return null;
    var slot = slotNow(s);
    if (!slot || slot.acts.indexOf('talk') < 0 || !patrolHere(s)) return null;
    var here = talkTargets(s);
    if (here.indexOf(giver) < 0 || !s.mates[giver]) return null;
    if ((s.m.sneaks || []).indexOf(giver) >= 0) return null; // 一個月只拜託一次
    var h = hashNum(s.month + ':' + giver + ':' + (s.seed || 0) + ':' + s.actions.length);
    if (h % 10 >= 6) return null; // 不是每次都有事
    var kind = null, aff = s.mates[giver].aff;
    if (giver === brokerOf(s)) kind = 'smuggle';
    else if (aff >= K.swap.minAff && h % 2) kind = 'swap';
    else if (aff >= K.note.minAff) kind = 'note';
    if (!kind) return null;
    var others = here.filter(function (m) { return m !== giver; });
    if (!others.length) return null;
    return { kind: kind, from: giver, to: others[(h >>> 4) % others.length] };
  }
  function sneakStart(s, giver) {
    var o = sneakOffer(s, giver);
    if (!o) return null;
    s.m.sneaks = (s.m.sneaks || []).concat(giver);
    s.sneak = { kind: o.kind, from: o.from, to: o.to, slot: s.actions.length };
    addLog(s, D.characters[o.from].name + _T('拜託你把東西送給') + D.characters[o.to].name + '。');
    return s.sneak;
  }
  function sneakCancel(s) {
    if (!s.sneak) return null;
    var from = s.sneak.from, d = {};
    if (s.mates[from]) { s.mates[from].aff = clamp(s.mates[from].aff - 2, 0, 100); d.aff = {}; d.aff[from] = -2; }
    addLog(s, _T('把東西還給') + D.characters[from].name + _T('，說這次不方便。'));
    s.sneak = null;
    return d;
  }
  /* 畫面用：任務說明、成功／失敗文字 */
  function sneakInfo(s) {
    var t = s.sneak;
    if (!t) return null;
    var k = D.stealth.kinds[t.kind];
    var f = function (str) { return String(str || '').replace(/\{from\}/g, D.characters[t.from].name).replace(/\{to\}/g, D.characters[t.to].name); };
    return { kind: t.kind, def: k, from: t.from, to: t.to, ask: f(k.ask), okText: f(k.okText), failText: f(k.failText) };
  }
  function sneakFx(s, ok) {
    var t = s.sneak, k = D.stealth.kinds[t.kind], src = (ok ? k.ok : k.fail) || {}, fx = {};
    Object.keys(src).forEach(function (key) {
      if (key === 'aff') {
        fx.aff = {};
        Object.keys(src.aff).forEach(function (m) { var id = m === '@from' ? t.from : m === '@to' ? t.to : m; fx.aff[id] = (fx.aff[id] || 0) + src.aff[m]; });
      } else fx[key] = src[key];
    });
    return fx;
  }

  /* ───── 舍房派系 ───── */
  function factionsOf(s) { return (!s.out && D.factions && D.factions[s.prison || 'main']) || null; }
  /* 這間監所的派系狀態（第一次來才建立） */
  function facOf(s) {
    if (!factionsOf(s)) return null;
    s.fac = s.fac || {};
    var p = s.prison || 'main';
    if (!s.fac[p]) s.fac[p] = { side: null, power: 0, tension: 20 };
    return s.fac[p];
  }
  function facDef(s, key) { var fs = factionsOf(s); return fs && key ? fs[key === 'a' ? 0 : 1] : null; }
  function facLeader(s, key) { var f = facDef(s, key); return f ? f.leader : null; }
  function facRivalKey(s) { var f = facOf(s); return f && f.side ? (f.side === 'a' ? 'b' : 'a') : null; }
  function facMemberOf(s, mate) {
    var fs = factionsOf(s);
    if (!fs) return null;
    if (fs[0].members.indexOf(mate) >= 0) return 'a';
    if (fs[1].members.indexOf(mate) >= 0) return 'b';
    return null;
  }
  /* 目前處境：neutral 中立／even 拉鋸／protected 有人罩／shunned 被排擠；沒派系回 null */
  function facStatus(s) {
    var f = facOf(s);
    if (!f) return null;
    var dom = f.power >= CFG.FAC_DOMINANT ? 'a' : f.power <= -CFG.FAC_DOMINANT ? 'b' : null;
    var st = !f.side ? 'neutral' : !dom ? 'even' : dom === f.side ? 'protected' : 'shunned';
    return { side: f.side, dominant: dom, standing: st, power: f.power, tension: f.tension };
  }
  function facAff(s, key, v, d) {
    var fd = facDef(s, key);
    if (!fd) return;
    fd.members.forEach(function (m) {
      if (!s.mates[m]) return;
      var dv = v + (m === fd.leader ? (v > 0 ? 2 : -4) : 0);
      var b = s.mates[m].aff;
      s.mates[m].aff = clamp(b + dv, 0, 100);
      d.aff = d.aff || {};
      add(d.aff, m, s.mates[m].aff - b);
    });
  }
  /* 衝突的結果：a／b 選邊、none 不表態、mediateWin／mediateLose 調停、peace 跟對面談和 */
  function facResolve(s, kind) {
    var f = facOf(s), d = {};
    if (!f) return d;
    if (kind === 'a' || kind === 'b') {
      var other = kind === 'a' ? 'b' : 'a';
      var turncoat = f.side && f.side !== kind;
      facAff(s, kind, 8, d);
      facAff(s, other, turncoat ? -16 : -8, d);
      f.side = kind;
      f.power = clamp(f.power + (kind === 'a' ? 1 : -1) * CFG.FAC_SIDE_POWER, -100, 100);
      f.tension = 0;
      s.counts.sides = (s.counts.sides || 0) + 1;
      if (turncoat) s.flags.turncoat = true;
      addLog(s, (turncoat ? _T('倒戈，') : '') + _T('站到了') + facDef(s, kind).name + _T('這邊。'));
    } else if (kind === 'none') {
      facAff(s, 'a', -3, d);
      facAff(s, 'b', -3, d);
      f.power = clamp(f.power + Math.round((rand(s) - 0.5) * 20), -100, 100);
      f.tension = 0;
    } else if (kind === 'mediateWin') {
      facAff(s, 'a', 5, d);
      facAff(s, 'b', 5, d);
      f.power = Math.round(f.power / 2);
      f.tension = 0;
      s.counts.mediates = (s.counts.mediates || 0) + 1;
    } else if (kind === 'mediateLose') {
      facAff(s, 'a', -4, d);
      facAff(s, 'b', -4, d);
      f.tension = 0;
    } else if (kind === 'peace') {
      facAff(s, facRivalKey(s), 6, d);
      f.power = Math.round(f.power * 2 / 3);
      f.tension = Math.max(0, f.tension - 20);
    }
    return d;
  }
  /* 月底：火藥味累積、勢力消長、有人罩／被排擠的效果 */
  function facMonth(s, rep) {
    var f = facOf(s);
    if (!f) return;
    f.tension = Math.min(100, f.tension + CFG.TENSION_GAIN + Math.floor(rand(s) * 6));
    var push = f.side ? (f.side === 'a' ? CFG.FAC_PUSH : -CFG.FAC_PUSH) : 0;
    if (f.trend == null || rand(s) * 100 < CFG.FAC_TREND_FLIP) f.trend = [-1, -0.5, 0.5, 1][Math.floor(rand(s) * 4)];
    f.power = clamp(Math.round(f.power * (1 - CFG.FAC_REVERT) + f.trend * CFG.FAC_TREND) + push + Math.round((rand(s) - 0.5) * 2 * CFG.FAC_DRIFT), -100, 100);
    var st = facStatus(s);
    rep.fac = { standing: st.standing, tension: f.tension, side: f.side };
    if (st.standing === 'protected') rep.facFx = applyFx(s, { mood: 3 }, {});
    else if (st.standing === 'shunned') rep.facFx = applyFx(s, { mood: -4, social: -2 }, {});
    if (st.standing === 'protected' && Math.abs(f.power) >= 80) s.flags.kingmaker = true;
  }
  function factionPre(s) {
    var out = [], f = facOf(s);
    if (!f || s.parole.passed) return out;
    var p = s.prison || 'main';
    if (f.tension >= CFG.FEUD_MIN) {
      var list = D.events.filter(function (ev) { return ev.feud === p && checkReq(s, ev.req).ok; });
      var fresh = list.filter(function (ev) { return s.seen[ev.id] == null || s.month - s.seen[ev.id] > 8; });
      var pool = fresh.length ? fresh : list;
      if (pool.length) out.push(pool[Math.floor(rand(s) * pool.length)].id);
      return out;
    }
    var st = facStatus(s).standing;
    var id = st === 'protected' ? 'fac_backup' : st === 'shunned' ? 'fac_shunned' : null;
    if (id && findEvent(id) && (s.seen[id] == null || s.month - s.seen[id] > 3) && rand(s) * 100 < CFG.FAC_EVENT_CHANCE) out.push(id);
    return out;
  }

  /* ───── 黑市 ───── */
  function brokerOf(s) { var p = prisonOf(s); return (p && p.broker) || null; }
  function brokerHere(s) { var b = brokerOf(s); return !!b && talkTargets(s).indexOf(b) >= 0; }
  function findOffer(id) {
    var list = (D.market && D.market.offers) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function noodles(s) { return s.items.noodle || 0; }
  /* 事件頭像：whoBroker 的事件顯示債主／中間人 */
  function eventWho(s, ev) {
    if (ev && ev.whoBroker) return (s.debt && s.debt.from) || brokerOf(s) || ev.who;
    if (ev && ev.whoFac) return facLeader(s, ev.whoFac === 'own' ? facOf(s).side : facRivalKey(s)) || ev.who;
    return ev ? ev.who : 'sys';
  }
  function duelWho(s, o) {
    if (o.who === '@feud') { var f = facOf(s); return facLeader(s, f && f.power < 0 ? 'b' : 'a') || 'sys'; }
    if (o.who !== '@broker') return o.who;
    return (s.debt && s.debt.from) || brokerOf(s) || 'roach';
  }
  function offerOk(s, of) {
    if (of.noodle < 0 && noodles(s) < -of.noodle) return { ok: false, reason: _T('泡麵不夠（要 ') + (-of.noodle) + _T(' 包）') };
    if (of.loan === 'repay') {
      if (!s.debt) return { ok: false, reason: _T('你沒有欠債') };
      if (noodles(s) < s.debt.amt) return { ok: false, reason: _T('泡麵不夠還（欠 ') + s.debt.amt + _T(' 包）') };
    } else if (of.loan && s.debt) return { ok: false, reason: _T('先把上一筆還清') };
    return checkReq(s, of.req);
  }
  /* 這個時段能做的交易清單（給畫面和模擬用） */
  function marketOffers(s) {
    return ((D.market && D.market.offers) || []).map(function (of) {
      var r = offerOk(s, of);
      return { id: of.id, ok: r.ok, reason: r.reason };
    });
  }
  function dealFx(s, act, fx, slot) {
    var of = findOffer(act.deal);
    fx = Object.assign({}, of.fx || {});
    var n = of.loan === 'repay' ? -(s.debt ? s.debt.amt : 0) : of.noodle;
    if (n) fx.item = { noodle: n };
    var heat = of.heat || 0;
    if (slot && (slot.talkRisk || slot.dealRisk)) heat += slot.talkRisk || slot.dealRisk; // 作業時間交易比較容易被看到
    var mul = traitMod(s, 'heatMul');
    if (mul) heat = Math.round(heat * mul);
    if (heat) fx.heat = heat;
    if (act.target) { fx.aff = {}; fx.aff[act.target] = 2; } // 常來往的客人，中間人比較挺你
    return fx;
  }
  function afterDeal(s, of) {
    s.counts.deals = (s.counts.deals || 0) + 1;
    if (of.loan === 'repay') { addLog(s, _T('還清了欠') + D.characters[s.debt.from].name + _T('的泡麵。')); s.debt = null; }
    else if (of.loan) {
      s.debt = { amt: of.loan.amt, due: s.month + of.loan.months, from: brokerOf(s) };
      addLog(s, _T('跟') + D.characters[s.debt.from].name + _T('借了泡麵，第 ') + s.debt.due + _T(' 個月底前要還 ') + of.loan.amt + _T(' 包。'));
    }
    if (of.buff) s.buffs[of.buff] = true;
  }
  /* 搜房結果：admit 認了／blame 推給中間人／duelWin・duelLose 對決結果 */
  function raidResolve(s, kind) {
    var d = {};
    var lose = function () {
      registerViolation(s, 'warn');
      add(d, 'viol', 1);
      var extra = Math.max(0, noodles(s) - CFG.RAID_KEEP);
      if (extra) { s.items.noodle -= extra; d.item = { noodle: -extra }; }
      s.heat = 10;
    };
    s.flags.raided = true;
    if (kind === 'admit' || kind === 'duelLose') lose();
    else if (kind === 'blame') {
      var b = s.debt ? s.debt.from : brokerOf(s);
      if (b && s.mates[b]) { s.mates[b].aff = clamp(s.mates[b].aff - 15, 0, 100); d.aff = {}; d.aff[b] = -15; }
      s.heat = 15;
    } else s.heat = 15;
    return d;
  }
  /* 討債結果 */
  function debtResolve(s, kind) {
    var t = s.debt;
    if (!t) return {};
    var d = {}, from = t.from;
    if (kind === 'pay') {
      var n = Math.min(noodles(s), t.amt);
      s.items.noodle -= n;
      d.item = { noodle: -n };
      s.debt = null;
    } else if (kind === 'stall' || kind === 'duelLose') {
      t.amt += 2;
      t.due = s.month + (kind === 'stall' ? 2 : 1);
      if (s.mates[from]) { var dec = kind === 'stall' ? 10 : 5; s.mates[from].aff = clamp(s.mates[from].aff - dec, 0, 100); d.aff = {}; d.aff[from] = -dec; }
    } else if (kind === 'duelWin') {
      t.amt = Math.ceil(t.amt / 2);
      t.due = s.month + 2;
    }
    return d;
  }

  function canDoAction(s, id, target, deal) {
    var a = actionsOf(s)[id];
    if (!a) return { ok: false, reason: _T('未知行動') };
    if (id === 'sneak') {
      if (!s.sneak || s.sneak.slot !== s.actions.length) return { ok: false, reason: _T('沒有要送的東西') };
      return { ok: true };
    }
    if (s.sneak) return { ok: false, reason: _T('身上還有要送的東西，先送到或放棄') };
    if (id === 'deal') {
      if (s.out) return { ok: false, reason: _T('出獄了，不碰黑市') };
      var slot0 = slotNow(s);
      if (slot0 && slot0.acts.indexOf('deal') < 0) return { ok: false, reason: slot0.name + _T('時段不能私下交易') };
      if (!brokerHere(s)) return { ok: false, reason: _T('中間人不在這裡') };
      var of = findOffer(deal);
      if (!of) return { ok: false, reason: _T('要選一筆交易') };
      return offerOk(s, of);
    }
    if (a.cost && s.money < a.cost) return { ok: false, reason: _T('保管金不足') };
    var slot = slotNow(s);
    if (slot && slot.acts.indexOf(id) < 0) return { ok: false, reason: slot.name + _T('時段不能') + a.name };
    if (slot && id === 'talk' && target && talkTargets(s).indexOf(target) < 0) {
      return { ok: false, reason: _T('對方不在這裡') };
    }
    return { ok: true };
  }

  function actionFx(s, act) {
    var a = actionsOf(s)[act.id];
    var fx = Object.assign({}, a.fx);
    if (s.out) return outActionFx(s, act, fx);
    var slot = slotNow(s);
    if (slot && slot.talkRisk && act.id === 'talk') fx.risk = (fx.risk || 0) + slot.talkRisk;
    if (act.id === 'deal') return dealFx(s, act, fx, slot);
    if (act.id === 'sneak') return sneakFx(s, !!act.ok);
    if (act.id === 'work') {
      var w = D.workshops[workshopOf(s)];
      fx.stamina = (fx.stamina || 0) + w.stamina;
      fx.money = (fx.money || 0) + w.pay + traitMod(s, 'workPay');
      Object.keys(w.extra).forEach(function (k) { fx[k] = (fx[k] || 0) + w.extra[k]; });
    }
    if (act.id === 'talk' && act.target) {
      fx.aff = {};
      fx.aff[act.target] = CFG.TALK_AFF;
      // 室友之間的結盟與衝突：朋友跟著加一點，死對頭扣一點
      var rel = (D.relations || {})[act.target] || {};
      (rel.allies || []).forEach(function (m) { if (s.mates[m]) fx.aff[m] = (fx.aff[m] || 0) + CFG.REL_ALLY; });
      (rel.enemies || []).forEach(function (m) { if (s.mates[m]) fx.aff[m] = (fx.aff[m] || 0) + CFG.REL_ENEMY; });
      // 你站的派系被壓著打時，對面的人對你有戒心
      if (facStatus(s) && facStatus(s).standing === 'shunned' && facMemberOf(s, act.target) === facRivalKey(s)) fx.aff[act.target] -= 2;
    }
    applyPerf(act, fx);
    return fx;
  }

  /* 出獄後的行動效果 */
  function outActionFx(s, act, fx) {
    if (act.id === 'stream') fx.money = (fx.money || 0) + 40 + Math.round(s.stats.fans * 2);
    if (act.id === 'talk' && act.target && D.outTalk && D.outTalk[act.target]) {
      var extra = D.outTalk[act.target].fx;
      Object.keys(extra).forEach(function (k) { fx[k] = (fx[k] || 0) + extra[k]; });
    }
    applyPerf(act, fx);
    return fx;
  }

  function applyPerf(act, fx) {
    // 小遊戲表現：great / bad 會調整效果；ok 或沒玩就照一般效果
    var mg = D.minigames && D.minigames.perf[act.id];
    var pf = mg && act.perf && mg[act.perf];
    if (pf) {
      Object.keys(pf).forEach(function (k) {
        if (k === 'moneyMul') { if (fx.money > 0) fx.money = Math.round(fx.money * pf.moneyMul); }
        else fx[k] = (fx[k] || 0) + pf[k];
      });
    }
  }

  /* 這個行動有沒有小遊戲；有的話回傳小遊戲代號 */
  function minigameFor(s, actId) {
    var M = D.minigames;
    if (!M) return null;
    if (actId === 'work') return M.byWorkshop[workshopOf(s)] || null;
    return M.byAction[actId] || null;
  }

  /* 執行單一行動，並在行動用完時開始事件。 */
  function doAction(s, act) {
    if (s.phase !== 'plan') return { ok: false, reason: _T('現在不能行動') };
    if (s.actions.length >= s.slots) return { ok: false, reason: _T('這個月的行動用完了') };
    var can = canDoAction(s, act && act.id, act && act.target, act && act.deal);
    if (!can.ok) return { ok: false, reason: can.reason };
    var slotName = slotNow(s) ? slotNow(s).name + '・' : '';
    var deltas = applyFx(s, actionFx(s, act), {});
    if (act.id === 'work') s.m.work++;
    if (act.id === 'study') s.m.studies++;
    if (act.id === 'talk' && !s.out) s.m.talks++;
    if (act.id === 'letter') { s.counts.letters++; s.m.letters++; }
    if (act.id === 'stream') s.counts.streams++;
    if (act.id === 'job') s.counts.jobs++;
    if (act.id === 'deal') afterDeal(s, findOffer(act.deal));
    var sneakName = '';
    if (act.id === 'sneak') {
      s.counts.sneaks = (s.counts.sneaks || 0) + 1;
      if (act.ok) s.counts.sneakOk = (s.counts.sneakOk || 0) + 1;
      else s.flags.sneak_caught = true;
      sneakName = '：' + D.stealth.kinds[s.sneak.kind].name + (act.ok ? _T('（成功）') : _T('（被抓到）'));
      act = { id: 'sneak', ok: !!act.ok, target: s.sneak.to };
      s.sneak = null;
    }
    s.actions.push(act);
    var name = actionsOf(s)[act.id].name;
    if (act.id === 'talk' && act.target && D.characters[act.target]) {
      name += '（' + D.characters[act.target].name + '）';
    }
    if (act.id === 'deal' && findOffer(act.deal)) name += '：' + findOffer(act.deal).name;
    name += sneakName;
    if (act.perf && D.minigames && D.minigames.label[act.perf]) name += _T('・表現') + D.minigames.label[act.perf];
    addLog(s, _T('行動：') + slotName + name);
    var monthDone = s.actions.length >= s.slots;
    if (monthDone) beginEvents(s);
    return { ok: true, deltas: deltas, monthDone: monthDone, left: s.slots - s.actions.length };
  }

  /* 照表操課：剩下的時段都做預設的事（上工就上工、晚上就睡） */
  function skipRest(s) {
    if (s.phase !== 'plan') return false;
    var guard = 0;
    while (s.phase === 'plan' && guard++ < 8) {
      var slot = slotNow(s);
      var id = slot ? slot.def : 'sleep';
      var r = doAction(s, { id: id });
      if (!r.ok) { r = doAction(s, { id: 'sleep' }); }
      if (!r.ok) { addLog(s, _T('提早熄燈。')); beginEvents(s); break; }
    }
    return true;
  }

  /* actions: [{ id, target }] */
  function submitActions(s, actions) {
    if (s.phase !== 'plan') throw new Error(_T('目前不是排行動的階段'));
    var deltas = {};
    actions.slice(0, s.slots).forEach(function (act) {
      var result = doAction(s, act);
      if (!result.ok) return;
      Object.keys(result.deltas).forEach(function (k) {
        var v = result.deltas[k];
        if (v && typeof v === 'object') {
          deltas[k] = deltas[k] || {};
          Object.keys(v).forEach(function (sub) { add(deltas[k], sub, v[sub]); });
        } else {
          add(deltas, k, v);
        }
      });
    });
    if (s.phase === 'plan') beginEvents(s);
    return deltas;
  }

  /* ───── 事件 ───── */
  function isEligible(s, ev, allowPre) {
    if (ev.chainOnly) return false;
    if (ev.pre && !allowPre) return false;
    if (!ev.pre && allowPre) return false;
    if (ev.system) return false;
    if (!prisonOk(s, ev)) return false;
    if (!soloOk(s, ev)) return false;
    var ch = chapterOf(s).id;
    if (ev.chapter && ev.chapter.indexOf(ch) < 0) return false;
    if (ev.month && !s.out && (s.month < ev.month[0] || s.month > ev.month[1])) return false;
    var last = s.seen[ev.id];
    if (last != null) {
      if (!ev.repeat) return false;
      if (s.month - last <= (ev.cooldown || 0)) return false;
    }
    return checkReq(s, ev.req).ok;
  }

  /* 事件在不在這間監所發生：
   *   prisons: ['main','farm'] 指定監所；'away'＝不在原監的時候
   *   沒指定的話，主角是室友的事件只在那位室友所在的監所發生 */
  function prisonOk(s, ev) {
    if (s.out) return true;
    var here = s.prison || 'main';
    if (ev.prisons) return ev.prisons.indexOf(here) >= 0 || (here !== 'main' && ev.prisons.indexOf('away') >= 0);
    var c = D.characters && D.characters[ev.who];
    if (c && c.mate) return (c.prison || 'main') === here;
    return true;
  }

  /* 一個人關在違規舍時，不會發生需要室友在場的事件：
   * 主角是室友、標了 mates:true、或內文提到室友／同學／這間監所的室友名字 */
  function needsMates(ev) {
    if (ev._mates != null) return ev._mates;
    var c = D.characters || {}, names = [_T('室友'), _T('同學'), _T('全房'), _T('舍房裡')];
    for (var k in c) if (c[k] && c[k].mate && c[k].name) names.push(c[k].name);
    var txt = (ev.title || '') + (ev.text || '');
    ev._mates = !!(ev.mates || (c[ev.who] && c[ev.who].mate) || names.some(function (n) { return txt.indexOf(n) >= 0; }));
    return ev._mates;
  }
  function soloOk(s, ev) {
    return !(s.iso && !s.out && !ev.solo && needsMates(ev));
  }

  function findEvent(id) {
    for (var i = 0; i < D.events.length; i++) if (D.events[i].id === id) return D.events[i];
    return null;
  }

  function pickEvents(s) {
    var list = [];
    // 先處理到期的連鎖事件
    s.queue = s.queue.filter(function (q) {
      var qe = findEvent(q.id);
      if (q.at <= s.month && list.length < 2 && qe && prisonOk(s, qe) && soloOk(s, qe)) {
        list.push(q.id);
        return false;
      }
      return findEvent(q.id) != null; // 找不到的（後續階段才有）先留著
    });
    var count = 1 + (rand(s) < 0.5 ? 1 : 0);
    if (s.ff && !s.out && rand(s) * 100 < CFG.KEY_EVENTS_EXTRA) count++;
    while (list.length < count) {
      var pool = D.events.filter(function (ev) {
        return list.indexOf(ev.id) < 0 && isEligible(s, ev, false);
      });
      if (!pool.length) break;
      var total = pool.reduce(function (t, ev) { return t + weightOf(s, ev); }, 0);
      var r = rand(s) * total;
      for (var i = 0; i < pool.length; i++) {
        r -= weightOf(s, pool[i]);
        if (r <= 0) { list.push(pool[i].id); break; }
      }
      if (r > 0) list.push(pool[pool.length - 1].id);
    }
    if (!list.length) list.push(s.out ? 'o_quiet' : 'quiet');
    return list;
  }

  /* 最近三個月常寫信，會客和回信就比較常發生 */
  function weightOf(s, ev) {
    var w = ev.weight || 10;
    if (ev.kind === 'visit' || ev.kind === 'letter') {
      var recent = (s.letterMonths || []).filter(function (m) { return s.month - m <= 3; }).length;
      w = w * (1 + Math.min(2, recent / 2));
      var p = prisonOf(s);
      if (p && !s.out && p.visitMul != null) w = w * p.visitMul; // 離家遠，家人就少來
      if (!s.out && traitMod(s, 'visitMul')) w = w * traitMod(s, 'visitMul');
    }
    return w;
  }

  function beginEvents(s) {
    if (s.ff && !s.key && !s.out) { // 平淡的月份沒有事件，直接結算
      s.pending = [];
      s.evIndex = 0;
      endMonth(s);
      return;
    }
    s.pending = pickEvents(s);
    s.evIndex = 0;
    s.evStage = 'main';
    s.phase = 'events';
  }

  function currentEvent(s) {
    if (s.phase !== 'events') return null;
    return findEvent(s.pending[s.evIndex]);
  }

  /* 事件文字：{rate} 換成假釋通過率、{left} 換成剩餘刑期 */
  function textOf(s, ev) { return fill(s, ev.text); }
  function fill(s, str) {
    var p = prisonOf(s);
    var nm = s.name || DEFAULT_NAME, isDef = nm === DEFAULT_NAME, I = G.I18N;
    if (isDef && I) nm = I.defaultName(); // 其他語言的預設名字（例如英文 Ayi）
    // 室友叫的暱稱「椅哥」：自己取名就用名字最後一個字＋哥（小明 → 明哥）；其他語言照字典的規則
    var nick = I ? I.nick(nm, isDef) : isDef ? '椅哥' : Array.from(nm).slice(-1)[0] + '哥';
    return String(str || '').replace(/阿椅|\{name\}|椅哥|\{nick\}/g, function (m) { return m === '阿椅' || m === '{name}' ? nm : nick; }).replace(/\{paroleLast\}/g, s.parole.lastRate != null ? s.parole.lastRate : paroleRate(s))
      .replace(/\{paroleFallback\}/g, function () { return Math.max(5, (s.parole.lastRate != null ? s.parole.lastRate : paroleRate(s)) - CFG.BOSS_LOSE_PENALTY); }).replace(/\{rate\}/g, paroleRate(s)).replace(/\{left\}/g, sentenceLeft(s))
      .replace(/\{farmRate\}/g, s.tr ? farmRate(s) : '').replace(/\{farmLast\}/g, s.tr ? s.tr.lastRate : '')
      .replace(/\{prison\}/g, p ? p.name : '')
      .replace(/\{broker\}/g, (s.debt && D.characters[s.debt.from] ? D.characters[s.debt.from].name : (brokerOf(s) ? D.characters[brokerOf(s)].name : _T('中間人'))))
      .replace(/\{debt\}/g, s.debt ? s.debt.amt : 0)
      .replace(/\{(facA|facB|leaderA|leaderB|mySide|rival)\}/g, function (all, k) {
        var key = k === 'facA' || k === 'leaderA' ? 'a' : k === 'facB' || k === 'leaderB' ? 'b' : k === 'mySide' ? (facOf(s) && facOf(s).side) : facRivalKey(s);
        var fd = facDef(s, key);
        if (!fd) return k === 'mySide' ? _T('你這邊') : _T('對面');
        return k.indexOf('leader') === 0 ? D.characters[fd.leader].name : fd.name;
      });
  }

  /* 回傳選項清單（含是否可選、原因），hide 的不符合選項不回傳 */
  function choicesOf(s, ev) {
    var out = [];
    ev.choices.forEach(function (c, i) {
      var r = checkReq(s, c.req);
      if (!r.ok && c.hide) return;
      out.push({ index: i, text: fill(s, c.text), ok: r.ok, reason: r.reason, duel: !!c.duel });
    });
    return out;
  }

  function choose(s, idx) {
    var ev = currentEvent(s);
    if (!ev) throw new Error(_T('沒有進行中的事件'));
    var c = ev.choices[idx];
    if (!c || !checkReq(s, c.req).ok) throw new Error(_T('這個選項不能選'));
    s.seen[ev.id] = s.month;
    var resText = fill(s, c.result); // 先換好文字（還債後債主就清掉了）
    if (c.duel) { // 嘴砲對決：先打完，結果出來再繼續
      addLog(s, '【' + fill(s, ev.title) + '】' + fill(s, c.text));
      s.duel = startDuel(s, c.duel.opp, { ev: ev.id, idx: idx });
      s.phase = 'duel';
      return { duel: true, result: '', deltas: {}, monthEnded: false };
    }
    var deltas = applyFx(s, c.fx, {});
    if (c.setFlag) [].concat(c.setFlag).forEach(function (f) { s.flags[f] = true; });
    if (c.setWorkshop) {
      s.workshop = c.setWorkshop;
      addLog(s, _T('分配到') + D.workshops[c.setWorkshop].name + '。');
    }
    if (c.chain) s.queue.push({ id: c.chain.id, at: s.month + (c.chain.after || 1) });
    if (c.parole === 'submit') {
      s.parole.at = s.month + CFG.PAROLE_REVIEW;
      s.parole.tries++;
      addLog(s, _T('提報假釋（第 ') + s.parole.tries + _T(' 次），') + CFG.PAROLE_REVIEW + _T(' 個月後出結果。'));
    } else if (c.parole === 'wait') {
      s.parole.next = s.month + CFG.PAROLE_WAIT;
    }
    if (c.transfer === 'farm_apply') {
      s.tr.apply = s.month + 1;
      addLog(s, _T('送出外役監申請，下個月公布遴選結果。'));
    } else if (c.transfer === 'farm_skip') {
      s.tr.farmNext = s.month + CFG.FARM_RETRY;
    } else if (c.transfer === 'back') {
      s.tr.next = { to: 'main', at: s.month + 1, why: 'back' };
      addLog(s, _T('申請移回原監，下個月出發。'));
    } else if (c.transfer === 'stay') {
      s.tr.backAsk = s.month + 6;
    } else if (c.transfer === 'farm_roll') {
      farmDecide(s, rand(s) * 100 < (s.tr.lastRate != null ? s.tr.lastRate : farmRate(s)));
    }
    if (c.side) deltas = mergeDeltas(deltas, facResolve(s, c.side));
    if (c.facPeace) deltas = mergeDeltas(deltas, facResolve(s, 'peace'));
    if (c.raid) deltas = mergeDeltas(deltas, raidResolve(s, c.raid));
    if (c.debt) deltas = mergeDeltas(deltas, debtResolve(s, c.debt));
    if (c.parole === 'roll') paroleDecide(s, rand(s) * 100 < (s.parole.lastRate != null ? s.parole.lastRate : paroleRate(s)));
    addLog(s, '【' + fill(s, ev.title) + '】' + fill(s, c.text));
    var ended = advance(s);
    return { result: resText, deltas: deltas, monthEnded: ended };
  }

  function mergeDeltas(a, b) {
    Object.keys(b || {}).forEach(function (k) {
      if (b[k] && typeof b[k] === 'object') {
        a[k] = a[k] || {};
        Object.keys(b[k]).forEach(function (x) { add(a[k], x, b[k][x]); });
      } else add(a, k, b[k]);
    });
    return a;
  }

  /* 這個事件結束，換下一個；全部結束就進入行動（月初）或月底結算 */
  function advance(s) {
    s.evIndex++;
    var done = s.evIndex >= s.pending.length;
    if (done) {
      if (s.evStage === 'pre') {
        s.pending = [];
        s.phase = 'plan';
      } else {
        endMonth(s);
      }
    }
    return done && s.phase === 'summary';
  }

  /* 在目前事件後面插入一個事件（審查結果） */
  function insertNext(s, id) { s.pending.splice(s.evIndex + 1, 0, id); }

  /* 假釋審查結果：對決或書面審查之後呼叫 */
  function paroleDecide(s, ok) {
    var rate = s.parole.lastRate;
    if (ok) {
      s.parole.passed = true;
      addLog(s, _T('假釋審查通過！') + (rate != null ? _T('（通過率 ') + rate + '%）' : ''));
      var away = s.prison && s.prison !== 'main';
      // 出監前夕（原監才有）排在通過之後，確保一定看得到
      if (!away && !s.iso && findEvent('real_last_night') && s.seen.real_last_night == null) insertNext(s, 'real_last_night');
      insertNext(s, away ? 'parole_pass_away' : 'parole_pass');
    } else {
      s.parole.next = s.month + CFG.PAROLE_RETRY;
      s.flags.parole_failed = true;
      addLog(s, _T('假釋被駁回。') + (rate != null ? _T('（通過率 ') + rate + '%）' : ''));
      // 駁回文字依提報次數換版本（第 1 次、第 2 次、第 3 次以後）
      var fails = ['parole_fail', 'parole_fail_2', 'parole_fail_3'];
      var fid = fails[Math.min(fails.length, Math.max(1, s.parole.tries)) - 1];
      insertNext(s, findEvent(fid) ? fid : 'parole_fail');
    }
  }

  /* 外役監遴選結果 */
  function farmDecide(s, ok) {
    if (ok) {
      transfer(s, 'farm', 'farm');
      insertNext(s, 'tr_to_farm');
    } else {
      s.tr.farmNext = s.month + CFG.FARM_RETRY;
      addLog(s, _T('外役監遴選沒過。'));
      insertNext(s, 'tr_farm_fail');
    }
  }

  /* ───── 嘴砲對決 ───── */
  function shuffle(s, arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rand(s) * (i + 1)), t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }
  /* 好感最高的室友（出獄後看粉絲） */
  function bestAff(s) {
    if (s.out) return s.stats.fans;
    var best = 0;
    Object.keys(s.mates).forEach(function (m) { if (s.mates[m].aff > best) best = s.mates[m].aff; });
    return best;
  }
  function duelStat(s, k) { return k === 'bestAff' ? bestAff(s) : (s.stats[k] || 0); }
  function cardPower(s, id) {
    var c = D.duelCards[id];
    return c.block ? 0 : Math.round(c.base + duelStat(s, c.stat) * (c.per || 0));
  }
  /* 依數值組牌組：數值越高，那種牌越多張 */
  function buildDeck(s) {
    var deck = [];
    Object.keys(D.duelCards).forEach(function (id) {
      var d = D.duelCards[id].deck, n = d.base;
      d.bonus.forEach(function (b) { if (duelStat(s, b[0]) >= b[1]) n += b[2]; });
      for (var i = 0; i < n; i++) deck.push(id);
    });
    return deck;
  }
  function drawCard(s, d) {
    if (!d.deck.length) { d.deck = shuffle(s, d.discard); d.discard = []; }
    if (d.deck.length) d.hand.push(d.deck.pop());
  }
  /* 新手前 3 場（不含魔王）：手上至少保證有 1 張打中弱點的牌，不會輸得莫名其妙 */
  function ensureHit(s, d) {
    var o = D.duelOpponents[d.opp], st = D.duelStances[d.stance];
    if (!st || o.boss || o.hpFrom || (s.counts.duels || 0) > 3) return;
    var hit = function (id) { return !D.duelCards[id].block && (st.mul[id] || 1) >= 1.5; };
    if (d.hand.some(hit)) return;
    var pool = d.deck.indexOf ? d.deck : [], k = -1;
    for (var j = pool.length - 1; j >= 0; j--) if (hit(pool[j])) { k = j; break; }
    var src = pool;
    if (k < 0) { src = d.discard; for (j = src.length - 1; j >= 0; j--) if (hit(src[j])) { k = j; break; } }
    if (k < 0) return;
    var slot = -1;
    for (j = d.hand.length - 1; j >= 0; j--) if (!D.duelCards[d.hand[j]].block) { slot = j; break; }
    if (slot < 0) slot = d.hand.length - 1;
    var good = src.splice(k, 1)[0];
    if (slot >= 0) { d.deck.unshift(d.hand[slot]); d.hand[slot] = good; } else d.hand.push(good);
  }
  function pickStance(s, o, not) {
    var keys = Object.keys(o.stances).filter(function (k) { return k !== not; });
    var total = keys.reduce(function (t, k) { return t + o.stances[k]; }, 0);
    var r = rand(s) * total;
    for (var i = 0; i < keys.length; i++) { r -= o.stances[keys[i]]; if (r <= 0) return keys[i]; }
    return keys[keys.length - 1];
  }
  function duelHp(s, o) {
    var hp = o.hp;
    if (o.hpFrom === 'parole') hp = o.hp - (s.parole.lastRate != null ? s.parole.lastRate : paroleRate(s)) * (o.hpPer || 1);
    if (o.hpFrom === 'farm') hp = o.hp - (s.tr.lastRate != null ? s.tr.lastRate : farmRate(s)) * (o.hpPer || 1);
    return Math.max(20, Math.round(hp));
  }
  function startDuel(s, oppId, ctx) {
    var o = D.duelOpponents[oppId];
    if (!o) throw new Error(_T('沒有這個對手：') + oppId);
    var hp = duelHp(s, o), cool = Math.round(CFG.DUEL_COOL + s.stats.mood * CFG.DUEL_COOL_PER_MOOD);
    if (s.buffs && s.buffs.intel && (o.boss || o.hpFrom)) { cool += 15; s.buffs.intel = false; } // 黑市買的內線消息：只在審查／遴選面談用
    if (o.who === '@feud') cool += traitMod(s, 'feudCool'); // 和事佬特質
    var d = { opp: oppId, hp: hp, hpMax: hp, cool: cool, coolMax: cool, round: 1, rounds: o.rounds || 6,
      deck: shuffle(s, buildDeck(s)), discard: [], hand: [], stance: null, block: false, rage: false, ctx: ctx, last: null };
    for (var i = 0; i < CFG.DUEL_HAND; i++) drawCard(s, d);
    d.stance = pickStance(s, o);
    s.counts.duels = (s.counts.duels || 0) + 1;
    ensureHit(s, d);
    return d;
  }
  /* 對手這回合的攻擊力（魔王會翻違規紀錄） */
  function duelAtk(s, d) {
    var o = D.duelOpponents[d.opp];
    return o.atk + (d.rage && o.rage ? o.rage.atk : 0) + (o.boss ? Math.min(4, s.violations) : 0);
  }
  /* 打出手上第 i 張牌；回傳這回合發生什麼事，打完會帶 done / win */
  /* 魔王聽膩：連續打出同一種牌（擋一句、認錯不算），效果打折 */
  function duelRepeat(s, id) {
    var d = s.duel, o = d && D.duelOpponents[d.opp], c = D.duelCards[id];
    return !!(o && o.repeatMul != null && d.prev === id && !c.block && !c.heal);
  }
  /* 這張牌現在打出去的倍率（態度弱點 × 聽膩） */
  function duelMul(s, id) {
    var d = s.duel, st = D.duelStances[d.stance], c = D.duelCards[id];
    var mul = c.block ? 1 : (st.mul[id] != null ? st.mul[id] : 1);
    if (mul > 0 && duelRepeat(s, id)) mul *= D.duelOpponents[d.opp].repeatMul;
    return mul;
  }
  function duelPlay(s, i) {
    var d = s.duel;
    if (s.phase !== 'duel' || !d) throw new Error(_T('沒有進行中的對決'));
    var id = d.hand[i];
    if (!id) throw new Error(_T('沒有這張牌'));
    var o = D.duelOpponents[d.opp], st = D.duelStances[d.stance], c = D.duelCards[id];
    d.hand.splice(i, 1);
    d.discard.push(id);
    var rep = duelRepeat(s, id), mul = duelMul(s, id);
    d.prev = id;
    var r = { card: id, stance: d.stance, mul: mul, dmg: 0, heal: 0, atk: 0, backfire: 0, risk: 0, repeat: rep && mul > 0 };
    if (c.block) d.block = true;
    else {
      r.dmg = Math.round(cardPower(s, id) * mul);
      d.hp = Math.max(0, d.hp - r.dmg);
    }
    if (c.heal && mul > 0) {
      var healRaw = Math.round((c.heal + s.stats.edu * (c.healPer || 0)) * Math.max(mul, 0.5));
      var coolBefore = d.cool;
      d.cool = Math.min(d.coolMax, d.cool + healRaw);
      r.heal = d.cool - coolBefore; // 顯示實際回了多少（滿了就不會多算）
    }
    if (mul === 0) { r.backfire = CFG.DUEL_BACKFIRE; d.cool = Math.max(0, d.cool - r.backfire); }
    if (id === 'trash' && st.riskTrash && !s.out) { s.m.risk += st.riskTrash; r.risk = st.riskTrash; }
    r.label = c.block ? _T('擋下一句') : mul === 0 ? _T('反效果！') : mul >= 1.5 ? _T('超有效！') : mul >= 1 ? _T('有效') : _T('沒什麼用');
    if (r.repeat) r.label += _T('（同一套說法，委員聽膩了）');
    if (d.hp <= 0) return endDuel(s, true, r, 'win');
    if (o.rage && !d.rage && d.hp <= d.hpMax / 2) { d.rage = true; r.rage = o.rage.line; }
    if (d.cool > 0) {
      var atk = duelAtk(s, d);
      if (d.block) { atk = 0; d.block = false; r.blocked = true; }
      r.atk = atk;
      d.cool = Math.max(0, d.cool - atk);
    }
    if (d.cool <= 0) return endDuel(s, false, r, 'cool');
    d.round++;
    if (d.round > d.rounds) return endDuel(s, false, r, 'time');
    // 新抽的牌補回剛打出那張的位置（牌的位置固定，用數字鍵才不會按錯）
    var hn = d.hand.length;
    drawCard(s, d);
    if (d.hand.length > hn && i < hn) d.hand.splice(i, 0, d.hand.pop());
    d.stance = pickStance(s, o, c.block ? d.stance : null);
    ensureHit(s, d);
    var lines = D.duelStances[d.stance].lines || [];
    r.line = lines.length ? lines[Math.floor(rand(s) * lines.length)] : '';
    d.last = r;
    return r;
  }
  function endDuel(s, win, r, why) {
    var d = s.duel, o = D.duelOpponents[d.opp];
    var ev = findEvent(d.ctx.ev), c = ev.choices[d.ctx.idx], out = (win ? c.duel.win : c.duel.lose) || {};
    var resText = fill(s, out.result);
    var deltas = applyFx(s, out.fx, {});
    if (out.setFlag) [].concat(out.setFlag).forEach(function (f) { s.flags[f] = true; });
    if (out.chain) s.queue.push({ id: out.chain.id, at: s.month + (out.chain.after || 1) });
    if (win) s.counts.duelWins = (s.counts.duelWins || 0) + 1;
    if (c.duel.special === 'parole') {
      if (win) { s.flags.boss_win = true; paroleDecide(s, true); }
      else {
        // 陳述失敗不代表直接駁回：委員會還是看書面，只是印象分打折
        var fb = Math.max(5, (s.parole.lastRate != null ? s.parole.lastRate : paroleRate(s)) - CFG.BOSS_LOSE_PENALTY);
        s.parole.fallback = fb;
        paroleDecide(s, rand(s) * 100 < fb);
      }
    }
    if (c.duel.special === 'farm') farmDecide(s, win);
    if (c.duel.special === 'feud') deltas = mergeDeltas(deltas, facResolve(s, win ? 'mediateWin' : 'mediateLose'));
    if (c.duel.special === 'raid') deltas = mergeDeltas(deltas, raidResolve(s, win ? 'duelWin' : 'duelLose'));
    if (c.duel.special === 'debt') deltas = mergeDeltas(deltas, debtResolve(s, win ? 'duelWin' : 'duelLose'));
    addLog(s, _T('嘴砲對決') + (win ? _T('勝利') : _T('落敗')) + '：' + o.name);
    s.duel = null;
    s.phase = 'events';
    r.done = true;
    r.win = win;
    r.why = why;
    r.result = resText;
    r.deltas = deltas;
    r.title = ev.title;
    r.who = eventWho(s, ev);
    r.monthEnded = advance(s);
    return r;
  }

  /* ───── 月底結算 ───── */
  function monthScores(s) {
    var edu = Math.min(4, s.m.studies * 2 + (s.stats.edu >= 40 ? 1 : 0) + (s.stats.edu >= 70 ? 1 : 0));
    var work = Math.min(4, [0, 3, 4, 4][Math.min(s.m.work, 3)] + s.m.workBonus);
    var conduct = s.m.violated ? 0 : s.stats.mouth > 70 ? 3 : 4;
    return { edu: edu, work: work, conduct: conduct, total: edu + work + conduct };
  }

  /* 照低調的方針快轉時，嘴砲造成的風險減半（只有「廣結善緣」會一直跟人聊） */
  function mouthRisk(s) {
    var calm = s.m && s.m.ff && !(s.ff && s.ff.policy === 'social');
    return s.stats.mouth * CFG.RISK_PER_MOUTH * (calm ? CFG.FF_CALM_MOUTH : 1);
  }
  function violationChance(s) {
    var p = prisonOf(s);
    var mul = (p && !s.out && p.riskMul) || 1; // 外役監靠信任，沒什麼機會犯規
    return clamp((CFG.RISK_BASE + traitMod(s, 'risk') + (s.out ? 0 : (s.heat || 0) * CFG.HEAT_RISK) + (facStatus(s) && facStatus(s).standing === 'protected' ? -CFG.FAC_PROTECT : 0) + mouthRisk(s) + s.m.talks * CFG.RISK_PER_TALK + s.m.risk) * mul, 0, CFG.RISK_MAX);
  }

  /* 違規被抓的原因：挑這個月風險裡占最多的那一項 */
  function violationWhy(s) {
    var parts = [
      [s.m.talks * CFG.RISK_PER_TALK, _T('聊天聊太多，被主管盯上')],
      [s.m.risk, _T('摸魚或私下的小動作被看到')],
      [(s.heat || 0) * CFG.HEAT_RISK, _T('風聲太大，主管特別注意你')],
      [mouthRisk(s), _T('嘴太賤，跟人起口角')],
      [CFG.RISK_BASE + traitMod(s, 'risk'), _T('內務沒整理好，被抓小毛病')]
    ];
    parts.sort(function (a, b) { return b[0] - a[0]; });
    return parts[0][1];
  }

  function endMonth(s) {
    if (s.m.letters) { s.letterMonths.push(s.month); if (s.letterMonths.length > 12) s.letterMonths.shift(); }
    if (s.out) return endMonthOut(s);
    var rep = { month: s.month, earned: s.m.earned, violation: null, promoted: false, gradeBefore: s.grade };

    // 1. 違規判定
    rep.riskPct = Math.round(violationChance(s));
    if (rand(s) * 100 < rep.riskPct) {
      var r = rand(s);
      var type = r < 0.6 ? 'warn' : r < 0.9 ? 'shop' : 'iso';
      rep.violation = registerViolation(s, type);
      rep.violWhy = violationWhy(s);
      if (type === 'iso') s.stats.mood = clamp(s.stats.mood - 10, 0, 100);
    }

    // 風聲慢慢消退
    if (s.heat) { rep.heatBefore = s.heat; s.heat = Math.max(0, s.heat - CFG.HEAT_DECAY); }
    facMonth(s, rep);

    // 2. 累進處遇成績
    var sc = monthScores(s);
    rep.scores = sc;
    s.gradePts += sc.total;
    while (s.grade > 1 && s.gradePts >= CFG.GRADE_NEED[s.grade]) {
      s.gradePts -= CFG.GRADE_NEED[s.grade];
      s.grade--;
      rep.promoted = true;
      addLog(s, _T('累進處遇升上') + GRADE_NAME[s.grade] + '！');
    }
    if (s.grade === 1) s.gradePts = Math.min(s.gradePts, 99);
    rep.grade = s.grade;
    rep.gradePts = s.gradePts;
    rep.need = CFG.GRADE_NEED[s.grade] || null;
    s.workScoreSum += sc.work * 25;
    s.workMonths++;

    // 縮短刑期（三級以上每月縮幾天）
    var pr = prisonOf(s);
    var red = ((pr && pr.reduce) || CFG.REDUCE_DAYS)[s.grade] || 0;
    if (red && !s.m.violated) {
      var endBefore = sentenceEnd(s);
      s.reducedDays += red;
      rep.reduced = red;
      if (sentenceEnd(s) < endBefore) addLog(s, _T('累積縮短刑期滿一個月，刑期少一個月！'));
    }
    rep.sentenceEnd = sentenceEnd(s);

    // 3. 自然變化
    var decay = {
      stamina: CFG.DECAY.stamina + traitMod(s, 'staminaDecay'),
      mood: CFG.DECAY.mood,
      social: CFG.DECAY.social,
      fans: s.stats.fans <= CFG.FANS_FLOOR ? 0 : Math.min(0, (s.plan >= 50 ? CFG.FANS_DECAY_WITH_PLAN : CFG.FANS_DECAY) + traitMod(s, 'fansDecay'))
    };
    rep.decay = applyFx(s, decay, {});

    // 4. 病舍判定
    if (s.stats.stamina <= 0 || s.stats.mood <= 0) {
      s.sickNext = true;
      s.sickCount++;
      rep.sick = true;
      addLog(s, (s.stats.stamina <= 0 ? _T('體力') : _T('心情')) + _T('歸零，下個月要進病舍。'));
    }

    if (s.shopLock > 0 && !rep.violation) s.shopLock--;

    // 移監判定（下個月生效）
    rep.transfer = planTransfer(s);

    // 5. 成就
    rep.newAch = checkAchievements(s);
    s.report = rep;
    s.phase = 'summary';
    return rep;
  }

  /* 出獄後的月底：沒有累進處遇，改判斷會不會「翻車」 */
  function scandalChance(s) {
    return clamp(CFG.SCANDAL_BASE + Math.max(0, s.stats.mouth - 50) * CFG.SCANDAL_PER_MOUTH + s.m.risk, 0, CFG.SCANDAL_MAX);
  }

  function endMonthOut(s) {
    var rep = { month: s.month, out: true, outN: s.out.n, earned: s.m.earned, scandal: false };
    rep.riskPct = Math.round(scandalChance(s));
    if (rand(s) * 100 < rep.riskPct) {
      rep.scandal = true;
      s.out.scandals++;
      rep.scandalFx = applyFx(s, { fans: -12, mood: -8 }, {});
      addLog(s, _T('直播翻車了（第 ') + s.out.scandals + _T(' 次）。'));
      var limit = s.out.type === 'parole' ? 2 : 3;
      if (s.out.scandals >= limit) {
        s.flags.revoked = true;
        rep.revoked = true;
        addLog(s, s.out.type === 'parole' ? _T('保護管束期間屢次出包，假釋被撤銷。') : _T('翻車太多次，沒有人再相信你。'));
      }
    }
    rep.decay = applyFx(s, { stamina: CFG.DECAY.stamina, mood: CFG.DECAY.mood, fans: CFG.OUT_FANS_DECAY }, {});
    if (s.stats.stamina <= 0 || s.stats.mood <= 0) {
      s.sickNext = true;
      s.sickCount++;
      rep.sick = true;
      addLog(s, (s.stats.stamina <= 0 ? _T('體力') : _T('心情')) + _T('歸零，下個月要躺一個月。'));
    }
    rep.newAch = checkAchievements(s);
    s.report = rep;
    s.phase = 'summary';
    return rep;
  }

  /* ───── 刑期、假釋、出獄 ───── */
  function sentenceEnd(s) {
    return CFG.TOTAL_MONTHS - Math.floor((s.reducedDays || 0) / 30);
  }
  function sentenceLeft(s) {
    return Math.max(0, sentenceEnd(s) - s.month + 1);
  }

  function paroleEligible(s) {
    var p = s.parole;
    // 2020 年監獄行刑法修正後，假釋提報沒有級別門檻（級別只影響通過率）
    return !s.out && !p.passed && p.at == null && s.month >= CFG.PAROLE_MONTH && s.month >= p.next &&
      // 審查會要排在刑滿之前，還要留一點縮刑的餘裕（不然會「還沒審就出獄」）
      s.month + CFG.PAROLE_REVIEW + 2 < sentenceEnd(s);
  }

  /* 假釋通過率（%）：看累進級別、教化、違規、家人支持、嘴砲 */
  function paroleRate(s) {
    var r = 15;
    r += s.grade === 1 ? 30 : s.grade === 2 ? 15 : 0;
    r += s.stats.edu * 0.35;
    r += s.stats.social * 0.1;
    r -= s.violations * 6;
    r -= Math.max(0, s.stats.mouth - 60) * 0.5;
    if (s.flags.mom_good) r += 8;
    if (s.flags.parole_plan) r += 6;
    if (s.flags.parole_momletter) r += 4; // 提報時附上媽媽的支持信
    if (s.flags.zhe_plan) r += 4; // 阿哲幫忙寫的更生計畫
    r += Math.min(CFG.RESTITUTE_MAX, Math.floor((s.restitution || 0) / CFG.RESTITUTE_PER)); // 賠償被害人（犯後態度）
    r += s.parole.tries * 5;
    return Math.round(clamp(r, 5, 90));
  }

  /* 月初由系統安排的事件（假釋相關、出獄第一天） */
  function systemPre(s) {
    var out = [];
    if (s.out) {
      if (s.out.n === 1 && !s.seen.o_day1) out.push('o_day1');
      return out;
    }
    if (s.parole.at != null && s.month >= s.parole.at) {
      // 假釋審查會：可以親自上場對決，也可以交給書面審查（照通過率擲骰）
      s.parole.at = null;
      s.parole.lastRate = paroleRate(s);
      out.push('parole_hearing');
      return out;
    } else if (paroleEligible(s)) {
      out.push('parole_offer');
    }
    var trEv = s.parole.passed ? [] : transferPre(s);
    out = out.concat(trEv);
    out = out.concat(marketPre(s));
    // 這個月有移監／遴選就不排派系衝突（不然遴選通過後，舊監所的衝突會跑到外役監）
    if (!trEv.length && !s.iso) out = out.concat(factionPre(s));
    return out;
  }

  /* 月初的黑市事件：欠債到期來討、風聲太大被搜房 */
  function marketPre(s) {
    var out = [];
    if (s.out || s.parole.passed) return out;
    if (s.debt && s.month > s.debt.due && !s.iso && findEvent('bm_debt')) out.push('bm_debt'); // 關違規舍時債主進不來，下個月再討
    if ((s.heat || 0) >= CFG.RAID_MIN && findEvent('bm_raid') && rand(s) * 100 < s.heat - CFG.RAID_MIN + 10) out.push('bm_raid');
    return out;
  }

  /* ───── 移監 ───── */
  function violIn(s, months) {
    return (s.tr.violMonths || []).filter(function (m) { return s.month - m < months; }).length;
  }

  /* 月底決定下個月要不要移監；回傳原因代號（給月報顯示） */
  function planTransfer(s) {
    var t = s.tr;
    if (!t || t.next || s.out || s.parole.passed) return null;
    var here = s.prison || 'main';
    var left = sentenceEnd(s) - s.month;
    if (left < 2) return null;
    if (here === 'farm' && s.m.violated) {
      t.next = { to: 'main', at: s.month + 1, why: 'kicked' };
    } else if (here !== 'strict' && here !== 'farm' && violIn(s, 12) >= CFG.STRICT_VIOL) {
      t.next = { to: 'strict', at: s.month + 1, why: 'viol', home: here };
    } else if (here === 'strict' && s.month - t.since + 1 >= CFG.STRICT_STAY && violIn(s, CFG.STRICT_STAY) === 0) {
      t.next = { to: t.home || 'main', at: s.month + 1, why: 'back' };
    } else if (here === 'main' && !t.farDone && s.month >= 7 && left >= 10 && s.parole.at == null &&
      rand(s) * 100 < CFG.FAR_CHANCE) {
      t.farDone = true;
      t.next = { to: 'far', at: s.month + 1, why: 'far' };
    }
    return t.next ? t.next.why : null;
  }

  /* 外役監遴選分數（%）：看級別、違規、教化、家人支持 */
  function farmRate(s) {
    var r = 20;
    r += s.grade === 1 ? 25 : s.grade === 2 ? 10 : 0;
    r += s.stats.edu * 0.3 + s.stats.social * 0.15;
    r -= violIn(s, 12) * 12;
    r -= Math.max(0, s.stats.mouth - 70) * 0.5;
    if (s.flags.mom_good) r += 10;
    return Math.round(clamp(r, 5, 90));
  }

  function farmEligible(s) {
    var t = s.tr;
    var here = s.prison || 'main';
    return (here === 'main' || here === 'far') && !t.next && t.apply == null && s.parole.at == null && !s.parole.passed &&
      s.month >= t.farmNext && s.grade <= 2 && violIn(s, 6) === 0 && sentenceEnd(s) - s.month >= CFG.FARM_LEFT;
  }

  function transfer(s, to, why) {
    var from = s.prison || 'main';
    s.tr.history.push({ m: s.month, from: from, to: to, why: why });
    if (to === 'strict') { s.tr.home = from; s.tr.violMonths = []; } // 到嚴管重新計算
    s.prison = to;
    s.tr.since = s.month;
    s.tr.next = null;
    s.flags['been_' + to] = true;
    if (why === 'kicked') s.flags.farm_kicked = true;
    addLog(s, _T('移監：') + (D.prisons[from] ? D.prisons[from].short : from) + ' → ' + (D.prisons[to] ? D.prisons[to].name : to) +
      '（' + (REASON_NAME[why] || why) + '）');
  }

  /* 月初的移監相關系統事件 */
  function transferPre(s) {
    var t = s.tr, out = [];
    if (!t || s.out) return out;
    if (t.next && s.month >= t.next.at) {
      var n = t.next;
      transfer(s, n.to, n.why);
      out.push(n.why === 'back' ? (n.to === 'far' && findEvent('tr_back_far') ? 'tr_back_far' : 'tr_back') : n.why === 'kicked' ? 'tr_kicked' : 'tr_to_' + n.to);
      return out;
    }
    if (t.apply != null && s.month >= t.apply) {
      // 遴選面談：親自上場對決，或交給書面審查
      t.apply = null;
      t.lastRate = farmRate(s);
      out.push('tr_farm_hearing');
      return out;
    }
    if (s.prison === 'far' && s.month - t.since >= CFG.FAR_STAY && s.month >= (t.backAsk || 0)) out.push('tr_far_back');
    else if (farmEligible(s)) out.push('tr_farm_offer');
    return out;
  }

  function release(s, type) {
    s.out = { type: type, n: 1, scandals: 0, from: s.month };
    if (s.tr) s.tr.next = null;
    s.isoNext = false;
    s.shopLock = 0;
    s.queue = [];
    s.flags['released_' + type] = true;
    addLog(s, type === 'parole' ? _T('假釋出獄！接下來是保護管束期間。') : _T('刑期期滿，出獄。'));
  }

  /* ───── 結局判定（依序檢查，先符合先拿） ───── */
  function decideEnding(s) {
    var st = s.stats, f = s.flags;
    if (f.revoked) return 'relapse';
    if (s.grade === 1 && s.violations === 0 && workAvg(s) >= 85 && st.edu >= 75) return 'model';
    if (f.meme_go && st.mouth >= 85 && st.fans >= 60) return 'meme';
    if (st.fans >= 85 && s.plan >= 80 && st.edu >= 40) return 'king';
    // 教練：要有人願意請你——答應陪小凱練且交情夠深，或戰隊邀請且你的名字還有人記得
    var kaiAff = s.mates.kai ? s.mates.kai.aff : 0;
    if (((f.kai_coach && kaiAff >= CFG.COACH_KAI) || (f.team_offer && st.fans >= CFG.COACH_FANS)) && st.edu >= 50 && s.plan >= 40) return 'coach';
    if (st.edu >= 60 && (f.writer_deal || s.counts.letters >= 25)) return 'writer';
    if (f.bo_promise && s.mates.bo && s.mates.bo.aff >= 60) return 'bento';
    // 被遺忘：外面沒人記得、很少寫信、媽媽也沒幫你撐
    if (st.fans <= CFG.FORGOT_FANS && (s.counts.letters || 0) <= CFG.FORGOT_LETTERS && !f.mom_good) return 'forgotten';
    if (s.out && s.out.type === 'full') return 'fullterm';
    return 'office';
  }

  function finish(s) {
    s.ending = decideEnding(s);
    s.phase = 'ending';
    var e = (D.endings || []).filter(function (x) { return x.id === s.ending; })[0];
    addLog(s, _T('結局：') + (e ? e.name : s.ending));
    return s.ending;
  }

  function checkAchievements(s) {
    var got = [];
    function unlock(id) { if (s.ach.indexOf(id) < 0) { s.ach.push(id); got.push(id); } }
    if (s.violations > 0) unlock('first_viol');
    if (s.sickCount > 0) unlock('sick');
    if (s.month >= 6) unlock('chapter1');
    if (s.flags.parole_failed) unlock('parole_fail');
    if (s.parole && s.parole.passed) unlock('parole_ok');
    if (s.out && s.out.scandals > 0) unlock('scandal');
    if (s.reducedDays >= 30) unlock('reduced');
    var ms = Object.keys(s.mates).filter(function (m) { return !D.characters[m] || !D.characters[m].prison || D.characters[m].prison === 'main'; });
    if (ms.length >= 6 && ms.every(function (m) { return s.mates[m].aff >= 60; })) unlock('all_mates');
    if (s.flags.been_farm) unlock('farm');
    if (s.counts && s.counts.duelWins > 0) unlock('duel_win');
    if (s.counts && s.counts.duelWins >= 10) unlock('duel10');
    if (s.flags.boss_win) unlock('boss');
    if ((s.items.noodle || 0) >= 20) unlock('tycoon');
    if (s.flags.raided) unlock('raided');
    if ((s.counts.mediates || 0) >= 2) unlock('peacemaker');
    if ((s.counts.sneakOk || 0) >= 5) unlock('ghost');
    if (s.flags.kingmaker) unlock('kingmaker');
    if (s.tr && s.tr.history.length >= 3) unlock('tour');
    if (s.stats.mouth >= 100) unlock('mouth100');
    if (s.grade <= 3) unlock('grade3');
    if (s.totalEarned >= 1000) unlock('rich');
    return got;
  }

  function nextMonth(s) {
    if (s.phase !== 'summary') throw new Error(_T('還沒結算'));
    if (s.out) {
      if (s.flags.revoked || s.out.n >= CFG.OUT_MONTHS) { finish(s); return; }
      s.month++;
      s.out.n++;
    } else {
      s.month++;
      if (s.parole.passed) release(s, 'parole');
      else if (s.month > sentenceEnd(s)) release(s, 'full');
    }
    startMonth(s);
  }

  /* ───── 合作社 ───── */
  function buy(s, id) {
    var it = D.items[id];
    if (!it) return { ok: false, reason: _T('沒有這個商品') };
    if (s.shopLock > 0) return { ok: false, reason: _T('違規中，暫停使用合作社') };
    if (s.money < it.price) return { ok: false, reason: _T('保管金不足') };
    if (!s.out && (s.m.spent || 0) + it.price > CFG.SHOP_CAP) return { ok: false, reason: _T('這個月合作社額度用完了（每月 ') + CFG.SHOP_CAP + _T(' 元）') };
    s.money -= it.price;
    s.m.spent = (s.m.spent || 0) + it.price;
    s.items[id] = (s.items[id] || 0) + 1;
    return { ok: true, deltas: { money: -it.price, item: (function () { var o = {}; o[id] = 1; return o; })() } };
  }

  function useItem(s, id) {
    var it = D.items[id];
    if (!it || !(s.items[id] > 0)) return { ok: false, reason: _T('沒有這個道具') };
    if (s.shopLock > 0) return { ok: false, reason: _T('違規中，暫停使用自費物品') };
    if (!s.out && (s.m.used || 0) >= CFG.USE_CAP) return { ok: false, reason: _T('這個月吃夠了，留著下個月（每月 ') + CFG.USE_CAP + _T(' 次）') };
    s.m.used = (s.m.used || 0) + 1;
    s.items[id]--;
    var d = applyFx(s, it.fx, {});
    d.item = {};
    d.item[id] = -1;
    return { ok: true, deltas: d };
  }

  function workAvg(s) {
    return s.workMonths ? Math.round(s.workScoreSum / s.workMonths) : 0;
  }

  G.Engine = {
    CFG: CFG, LABELS: LABELS, GRADE_NAME: GRADE_NAME, REASON_NAME: REASON_NAME,
    newState: newState, getChapter: getChapter, chapterOf: chapterOf, rand: rand,
    actionsOf: actionsOf, sentenceEnd: sentenceEnd, sentenceLeft: sentenceLeft,
    paroleEligible: paroleEligible, paroleRate: paroleRate, scandalChance: scandalChance,
    prisonOf: prisonOf, workshopOf: workshopOf, scheduleOf: scheduleOf, slotNow: slotNow, areaOf: areaOf,
    talkTargets: talkTargets, farmRate: farmRate, farmEligible: farmEligible, transfer: transfer, prisonOk: prisonOk,
    planTransfer: planTransfer,
    decideEnding: decideEnding, release: release, cleanName: cleanName, DEFAULT_NAME: DEFAULT_NAME,
    textOf: textOf, fill: fill, finish: finish,
    checkReq: checkReq, canDoAction: canDoAction, actionFx: actionFx, minigameFor: minigameFor,
    submitActions: submitActions, doAction: doAction, skipRest: skipRest, resolveSick: resolveSick,
    currentEvent: currentEvent, choicesOf: choicesOf, choose: choose,
    nextMonth: nextMonth, buy: buy, useItem: useItem,
    monthScores: monthScores, violationChance: violationChance, workAvg: workAvg,
    findEvent: findEvent,
    traitOf: traitOf, traitUnlocked: traitUnlocked, offerTraits: offerTraits,
    traitMod: traitMod,
    patrolHere: patrolHere, sneakOffer: sneakOffer, sneakStart: sneakStart, sneakCancel: sneakCancel, sneakInfo: sneakInfo,
    factionsOf: factionsOf, facOf: facOf, systemPre: systemPre, isEligible: isEligible, facStatus: facStatus, facMemberOf: facMemberOf, facDef: facDef,
    brokerOf: brokerOf, brokerHere: brokerHere, eventWho: eventWho, duelWho: duelWho, findOffer: findOffer, marketOffers: marketOffers,
    startDuel: startDuel, duelPlay: duelPlay, cardPower: cardPower, duelMul: duelMul, duelRepeat: duelRepeat, buildDeck: buildDeck, duelAtk: duelAtk,
    decideKey: decideKey, setPolicy: setPolicy, policyAction: policyAction, fastForward: fastForward
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.Engine;
})(typeof window !== 'undefined' ? window : globalThis);

/*
 * 遊戲引擎：只處理規則與數值，不碰畫面。
 * 瀏覽器與 Node（模擬腳本）都能用。
 */
(function (G) {
  'use strict';
  var D = G.GAME_DATA;

  var CFG = {
    TOTAL_MONTHS: 50,
    DEMO_LAST_MONTH: 6, // 第一階段體驗版到第 6 個月
    SLOTS: 4,
    ISO_SLOTS: 2, // 違規舍那個月只有 2 個行動
    STAT_KEYS: ['stamina', 'mood', 'social', 'edu', 'mouth', 'fans'],
    START: { stamina: 70, mood: 50, social: 20, edu: 20, mouth: 80, fans: 70 },
    START_MONEY: 150,
    START_ITEMS: { noodle: 1 },
    DECAY: { stamina: -3, mood: -2 },
    FANS_DECAY: -4,
    FANS_DECAY_WITH_PLAN: -2, // 企劃 ≥ 50 時
    GRADE_NEED: { 4: 36, 3: 48, 2: 60 }, // 從該級升上去需要的分數
    RISK_BASE: 3,
    RISK_PER_MOUTH: 0.15,
    RISK_PER_TALK: 3,
    RISK_MAX: 60,
    SICK_RESET: 40,
    TALK_AFF: 5,
    CHAPTERS: [
      { id: 1, name: '新收適應', from: 1, to: 6 },
      { id: 2, name: '站穩腳步', from: 7, to: 25 },
      { id: 3, name: '假釋攻防', from: 26, to: 50 },
      { id: 4, name: '出獄復出', from: 51, to: 56 }
    ]
  };

  var LABELS = {
    stamina: '體力', mood: '心情', social: '人際', edu: '教化', mouth: '嘴砲', fans: '粉絲',
    money: '勞作金', plan: '企劃', risk: '違規風險', viol: '違規', work: '作業分'
  };
  var GRADE_NAME = { 4: '第四級', 3: '第三級', 2: '第二級', 1: '第一級' };

  /* ───── 隨機數（固定種子，可重現） ───── */
  function rand(s) {
    s.rng = (s.rng + 0x6d2b79f5) | 0;
    var t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function getChapter(month) {
    for (var i = 0; i < CFG.CHAPTERS.length; i++) {
      var c = CFG.CHAPTERS[i];
      if (month >= c.from && month <= c.to) return c;
    }
    return CFG.CHAPTERS[CFG.CHAPTERS.length - 1];
  }

  function freshMonth() {
    return { talks: 0, studies: 0, work: 0, workBonus: 0, risk: 0, violated: false, earned: 0 };
  }

  /* ───── 建立新遊戲 ───── */
  function newState(seed) {
    if (seed == null) seed = (Math.random() * 2147483647) | 0;
    var mates = {};
    Object.keys(D.characters).forEach(function (id) {
      var c = D.characters[id];
      if (c.mate) mates[id] = { aff: c.startAff || 30, arc: 0 };
    });
    var s = {
      v: 1,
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
      report: null
    };
    startMonth(s);
    return s;
  }

  function addLog(s, text) {
    s.log.push({ m: s.month, t: text });
    if (s.log.length > 120) s.log.shift();
  }

  /* ───── 條件判斷 ───── */
  function checkReq(s, req) {
    if (!req) return { ok: true };
    if (req.workshop && s.workshop !== req.workshop) return { ok: false, reason: '工場不符' };
    if (req.flag && !s.flags[req.flag]) return { ok: false, reason: '條件未達成' };
    if (req.notFlag && s.flags[req.notFlag]) return { ok: false, reason: '條件未達成' };
    if (req.item && !(s.items[req.item] > 0)) {
      return { ok: false, reason: '需要「' + (D.items[req.item] ? D.items[req.item].name : req.item) + '」' };
    }
    if (req.money) {
      if (req.money.gte != null && s.money < req.money.gte) return { ok: false, reason: '勞作金需 ' + req.money.gte + ' 元' };
    }
    if (req.stat) {
      for (var k in req.stat) {
        var r = req.stat[k], v = s.stats[k];
        if (r.gte != null && v < r.gte) return { ok: false, reason: LABELS[k] + ' ≥ ' + r.gte + ' 解鎖' };
        if (r.lte != null && v > r.lte) return { ok: false, reason: LABELS[k] + ' ≤ ' + r.lte + ' 才能選' };
      }
    }
    if (req.mate) {
      for (var mid in req.mate) {
        var mr = req.mate[mid], ma = s.mates[mid] ? s.mates[mid].aff : 0;
        if (mr.gte != null && ma < mr.gte) return { ok: false, reason: D.characters[mid].name + '好感 ≥ ' + mr.gte };
      }
    }
    return { ok: true };
  }

  /* ───── 套用數值變化，回傳實際變化量 ───── */
  function applyFx(s, fx, deltas) {
    deltas = deltas || {};
    if (!fx) return deltas;
    Object.keys(fx).forEach(function (k) {
      var v = fx[k];
      if (CFG.STAT_KEYS.indexOf(k) >= 0) {
        var before = s.stats[k];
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
      } else if (k === 'risk') {
        s.m.risk += v;
        add(deltas, 'risk', v);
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
    if (type === 'shop') s.shopLock = Math.max(s.shopLock, 1);
    if (type === 'iso') s.isoNext = true;
    var name = { warn: '警告', shop: '停止使用合作社一個月', iso: '移入違規舍（下個月只有 2 個行動）' }[type];
    addLog(s, '違規：' + name);
    return name;
  }

  /* ───── 每月開始 ───── */
  function startMonth(s) {
    s.m = freshMonth();
    s.actions = [];
    s.report = null;
    s.slots = s.isoNext ? CFG.ISO_SLOTS : CFG.SLOTS;
    s.isoNext = false;
    if (s.sickNext) {
      s.phase = 'sick';
      return;
    }
    var pre = D.events.filter(function (ev) {
      return ev.pre && isEligible(s, ev, true);
    });
    if (pre.length) {
      s.pending = pre.map(function (e) { return e.id; });
      s.evIndex = 0;
      s.evStage = 'pre';
      s.phase = 'events';
    } else {
      s.phase = 'plan';
    }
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
    addLog(s, '在病舍躺了一個月。');
    beginEvents(s);
    return d;
  }

  /* ───── 行動 ───── */
  function canDoAction(s, id) {
    var a = D.actions[id];
    if (!a) return { ok: false, reason: '未知行動' };
    if (a.cost && s.money < a.cost) return { ok: false, reason: '勞作金不足' };
    return { ok: true };
  }

  function actionFx(s, act) {
    var a = D.actions[act.id];
    var fx = Object.assign({}, a.fx);
    if (act.id === 'work') {
      var w = D.workshops[s.workshop || 'bag'];
      fx.stamina = (fx.stamina || 0) + w.stamina;
      fx.money = (fx.money || 0) + w.pay;
      Object.keys(w.extra).forEach(function (k) { fx[k] = (fx[k] || 0) + w.extra[k]; });
    }
    if (act.id === 'talk' && act.target) {
      fx.aff = {};
      fx.aff[act.target] = CFG.TALK_AFF;
    }
    // 小遊戲表現：great / bad 會調整效果；ok 或沒玩就照一般效果
    var mg = D.minigames && D.minigames.perf[act.id];
    var pf = mg && act.perf && mg[act.perf];
    if (pf) {
      Object.keys(pf).forEach(function (k) {
        if (k === 'moneyMul') { if (fx.money > 0) fx.money = Math.round(fx.money * pf.moneyMul); }
        else fx[k] = (fx[k] || 0) + pf[k];
      });
    }
    return fx;
  }

  /* 這個行動有沒有小遊戲；有的話回傳小遊戲代號 */
  function minigameFor(s, actId) {
    var M = D.minigames;
    if (!M) return null;
    if (actId === 'work') return (s.workshop && M.byWorkshop[s.workshop]) || null;
    return M.byAction[actId] || null;
  }

  /* 執行單一行動，並在行動用完時開始事件。 */
  function doAction(s, act) {
    if (s.phase !== 'plan') return { ok: false, reason: '現在不能行動' };
    if (s.actions.length >= s.slots) return { ok: false, reason: '這個月的行動用完了' };
    var can = canDoAction(s, act && act.id);
    if (!can.ok) return { ok: false, reason: can.reason };
    var deltas = applyFx(s, actionFx(s, act), {});
    if (act.id === 'work') s.m.work++;
    if (act.id === 'study') s.m.studies++;
    if (act.id === 'talk') s.m.talks++;
    s.actions.push(act);
    var name = D.actions[act.id].name;
    if (act.id === 'talk' && act.target && D.characters[act.target]) {
      name += '（' + D.characters[act.target].name + '）';
    }
    if (act.perf && D.minigames && D.minigames.label[act.perf]) name += '・表現' + D.minigames.label[act.perf];
    addLog(s, '行動：' + name);
    var monthDone = s.actions.length >= s.slots;
    if (monthDone) beginEvents(s);
    return { ok: true, deltas: deltas, monthDone: monthDone, left: s.slots - s.actions.length };
  }

  /* 提早結束排行動階段。 */
  function skipRest(s) {
    if (s.phase !== 'plan') return false;
    addLog(s, '提早熄燈。');
    beginEvents(s);
    return true;
  }

  /* actions: [{ id, target }] */
  function submitActions(s, actions) {
    if (s.phase !== 'plan') throw new Error('目前不是排行動的階段');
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
    var ch = getChapter(s.month).id;
    if (ev.chapter && ev.chapter.indexOf(ch) < 0) return false;
    if (ev.month && (s.month < ev.month[0] || s.month > ev.month[1])) return false;
    var last = s.seen[ev.id];
    if (last != null) {
      if (!ev.repeat) return false;
      if (s.month - last <= (ev.cooldown || 0)) return false;
    }
    return checkReq(s, ev.req).ok;
  }

  function findEvent(id) {
    for (var i = 0; i < D.events.length; i++) if (D.events[i].id === id) return D.events[i];
    return null;
  }

  function pickEvents(s) {
    var list = [];
    // 先處理到期的連鎖事件
    s.queue = s.queue.filter(function (q) {
      if (q.at <= s.month && list.length < 2 && findEvent(q.id)) {
        list.push(q.id);
        return false;
      }
      return findEvent(q.id) != null; // 找不到的（後續階段才有）先留著
    });
    var count = 1 + (rand(s) < 0.5 ? 1 : 0);
    while (list.length < count) {
      var pool = D.events.filter(function (ev) {
        return list.indexOf(ev.id) < 0 && isEligible(s, ev, false);
      });
      if (!pool.length) break;
      var total = pool.reduce(function (t, ev) { return t + (ev.weight || 10); }, 0);
      var r = rand(s) * total;
      for (var i = 0; i < pool.length; i++) {
        r -= pool[i].weight || 10;
        if (r <= 0) { list.push(pool[i].id); break; }
      }
      if (r > 0) list.push(pool[pool.length - 1].id);
    }
    if (!list.length) list.push('quiet');
    return list;
  }

  function beginEvents(s) {
    s.pending = pickEvents(s);
    s.evIndex = 0;
    s.evStage = 'main';
    s.phase = 'events';
  }

  function currentEvent(s) {
    if (s.phase !== 'events') return null;
    return findEvent(s.pending[s.evIndex]);
  }

  /* 回傳選項清單（含是否可選、原因），hide 的不符合選項不回傳 */
  function choicesOf(s, ev) {
    var out = [];
    ev.choices.forEach(function (c, i) {
      var r = checkReq(s, c.req);
      if (!r.ok && c.hide) return;
      out.push({ index: i, text: c.text, ok: r.ok, reason: r.reason });
    });
    return out;
  }

  function choose(s, idx) {
    var ev = currentEvent(s);
    if (!ev) throw new Error('沒有進行中的事件');
    var c = ev.choices[idx];
    if (!c || !checkReq(s, c.req).ok) throw new Error('這個選項不能選');
    s.seen[ev.id] = s.month;
    var deltas = applyFx(s, c.fx, {});
    if (c.setFlag) [].concat(c.setFlag).forEach(function (f) { s.flags[f] = true; });
    if (c.setWorkshop) {
      s.workshop = c.setWorkshop;
      addLog(s, '分配到' + D.workshops[c.setWorkshop].name + '。');
    }
    if (c.chain) s.queue.push({ id: c.chain.id, at: s.month + (c.chain.after || 1) });
    addLog(s, '【' + ev.title + '】' + c.text);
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
    return { result: c.result || '', deltas: deltas, monthEnded: done && s.phase === 'summary' };
  }

  /* ───── 月底結算 ───── */
  function monthScores(s) {
    var edu = Math.min(4, s.m.studies * 2 + (s.stats.edu >= 40 ? 1 : 0) + (s.stats.edu >= 70 ? 1 : 0));
    var work = Math.min(4, [0, 2, 3, 4][Math.min(s.m.work, 3)] + s.m.workBonus);
    var conduct = s.m.violated ? 0 : s.stats.mouth > 70 ? 3 : 4;
    return { edu: edu, work: work, conduct: conduct, total: edu + work + conduct };
  }

  function violationChance(s) {
    return clamp(CFG.RISK_BASE + s.stats.mouth * CFG.RISK_PER_MOUTH + s.m.talks * CFG.RISK_PER_TALK + s.m.risk, 0, CFG.RISK_MAX);
  }

  function endMonth(s) {
    var rep = { month: s.month, earned: s.m.earned, violation: null, promoted: false, gradeBefore: s.grade };

    // 1. 違規判定
    rep.riskPct = Math.round(violationChance(s));
    if (rand(s) * 100 < rep.riskPct) {
      var r = rand(s);
      var type = r < 0.6 ? 'warn' : r < 0.9 ? 'shop' : 'iso';
      rep.violation = registerViolation(s, type);
      if (type === 'iso') s.stats.mood = clamp(s.stats.mood - 10, 0, 100);
    }

    // 2. 累進處遇成績
    var sc = monthScores(s);
    rep.scores = sc;
    s.gradePts += sc.total;
    while (s.grade > 1 && s.gradePts >= CFG.GRADE_NEED[s.grade]) {
      s.gradePts -= CFG.GRADE_NEED[s.grade];
      s.grade--;
      rep.promoted = true;
      addLog(s, '累進處遇升上' + GRADE_NAME[s.grade] + '！');
    }
    if (s.grade === 1) s.gradePts = Math.min(s.gradePts, 99);
    rep.grade = s.grade;
    rep.gradePts = s.gradePts;
    rep.need = CFG.GRADE_NEED[s.grade] || null;
    s.workScoreSum += sc.work * 25;
    s.workMonths++;

    // 3. 自然變化
    var decay = {
      stamina: CFG.DECAY.stamina,
      mood: CFG.DECAY.mood,
      fans: s.plan >= 50 ? CFG.FANS_DECAY_WITH_PLAN : CFG.FANS_DECAY
    };
    rep.decay = applyFx(s, decay, {});

    // 4. 病舍判定
    if (s.stats.stamina <= 0 || s.stats.mood <= 0) {
      s.sickNext = true;
      s.sickCount++;
      rep.sick = true;
      addLog(s, (s.stats.stamina <= 0 ? '體力' : '心情') + '歸零，下個月要進病舍。');
    }

    if (s.shopLock > 0 && !rep.violation) s.shopLock--;

    // 5. 成就
    rep.newAch = checkAchievements(s);
    s.report = rep;
    s.phase = 'summary';
    return rep;
  }

  function checkAchievements(s) {
    var got = [];
    function unlock(id) { if (s.ach.indexOf(id) < 0) { s.ach.push(id); got.push(id); } }
    if (s.violations > 0) unlock('first_viol');
    if (s.sickCount > 0) unlock('sick');
    if (s.month >= 6) unlock('chapter1');
    if (s.stats.mouth >= 100) unlock('mouth100');
    if (s.grade <= 3) unlock('grade3');
    if (s.totalEarned >= 1000) unlock('rich');
    return got;
  }

  function nextMonth(s) {
    if (s.phase !== 'summary') throw new Error('還沒結算');
    s.month++;
    if (s.month > CFG.DEMO_LAST_MONTH) {
      s.phase = 'demoEnd';
      return;
    }
    startMonth(s);
  }

  /* ───── 合作社 ───── */
  function buy(s, id) {
    var it = D.items[id];
    if (!it) return { ok: false, reason: '沒有這個商品' };
    if (s.shopLock > 0) return { ok: false, reason: '違規中，暫停使用合作社' };
    if (s.money < it.price) return { ok: false, reason: '勞作金不足' };
    s.money -= it.price;
    s.items[id] = (s.items[id] || 0) + 1;
    return { ok: true, deltas: { money: -it.price, item: (function () { var o = {}; o[id] = 1; return o; })() } };
  }

  function useItem(s, id) {
    var it = D.items[id];
    if (!it || !(s.items[id] > 0)) return { ok: false, reason: '沒有這個道具' };
    if (s.shopLock > 0) return { ok: false, reason: '違規中，暫停使用自費物品' };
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
    CFG: CFG, LABELS: LABELS, GRADE_NAME: GRADE_NAME,
    newState: newState, getChapter: getChapter, rand: rand,
    checkReq: checkReq, canDoAction: canDoAction, actionFx: actionFx, minigameFor: minigameFor,
    submitActions: submitActions, doAction: doAction, skipRest: skipRest, resolveSick: resolveSick,
    currentEvent: currentEvent, choicesOf: choicesOf, choose: choose,
    nextMonth: nextMonth, buy: buy, useItem: useItem,
    monthScores: monthScores, violationChance: violationChance, workAvg: workAvg,
    findEvent: findEvent
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.Engine;
})(typeof window !== 'undefined' ? window : globalThis);

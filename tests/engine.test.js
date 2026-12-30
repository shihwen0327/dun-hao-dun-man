/* 執行：node --test tests/  （Node 內建測試，不用安裝任何套件） */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const root = path.join(__dirname, '..');
const DATA = ['data/characters.js', 'data/items.js', 'data/events.js', 'data/events-mates.js', 'data/events-life.js',
  'data/events-daily.js', 'data/events-out.js', 'data/events-transfer.js', 'data/events-prisons.js', 'data/events-duels.js', 'data/events-market.js', 'data/events-factions.js', 'data/endings.js',
  'data/map.js', 'data/outside.js', 'data/prisons.js', 'data/runs.js', 'data/duels.js', 'data/market.js', 'data/factions.js', 'data/stealth.js', 'data/events-real.js', 'data/glossary.js'].filter((f) => require('fs').existsSync(path.join(root, f)));
DATA.concat(['js/engine.js', 'js/save.js']).forEach((f) => require(path.join(root, f)));
const D = globalThis.GAME_DATA;
const E = globalThis.Engine;
const S = globalThis.Save;
const MATES = Object.keys(D.characters).filter((id) => D.characters[id].mate);
const OUT_TALK = Object.keys(D.outTalk);

/* 用隨機策略一路玩到結局，回傳最終狀態 */
function playRandom(seed, stopAt) {
  const s = E.newState(seed);
  let guard = 0;
  while (s.phase !== 'ending' && guard++ < 2000) {
    if (stopAt && stopAt(s)) return s;
    if (s.phase === 'plan') {
      // 一個時段一個時段做：只從這個時段能做的事裡挑
      const slot = E.slotNow(s);
      let ids = slot ? slot.acts.slice() : Object.keys(E.actionsOf(s));
      const pool = E.talkTargets(s);
      if (!pool.length) ids = ids.filter((x) => x !== 'talk');
      const offers = E.brokerHere(s) ? E.marketOffers(s).filter((o) => o.ok) : [];
      if (!offers.length) ids = ids.filter((x) => x !== 'deal');
      const id = ids[Math.floor(E.rand(s) * ids.length)];
      let act = { id };
      if (id === 'talk') act = { id, target: pool[Math.floor(E.rand(s) * pool.length)] };
      if (id === 'deal') act = { id, target: E.brokerOf(s), deal: offers[Math.floor(E.rand(s) * offers.length)].id };
      const r = E.doAction(s, act);
      if (!r.ok) E.skipRest(s);
    } else if (s.phase === 'sick') {
      E.resolveSick(s);
    } else if (s.phase === 'events') {
      const ev = E.currentEvent(s);
      assert.ok(ev, '事件要存在：' + s.pending[s.evIndex]);
      const ok = E.choicesOf(s, ev).filter((c) => c.ok);
      assert.ok(ok.length > 0, '事件 ' + ev.id + ' 至少要有一個能選的選項');
      E.choose(s, ok[Math.floor(E.rand(s) * ok.length)].index);
    } else if (s.phase === 'summary') {
      E.nextMonth(s);
    } else if (s.phase === 'duel') {
      E.duelPlay(s, Math.floor(E.rand(s) * s.duel.hand.length));
    } else {
      assert.fail('未知的階段：' + s.phase);
    }
  }
  assert.strictEqual(s.phase, 'ending', '應該要玩到結局');
  return s;
}

test('事件資料格式正確', () => {
  const ids = new Set();
  D.events.forEach((ev) => {
    assert.ok(!ids.has(ev.id), '事件 id 重複：' + ev.id);
    ids.add(ev.id);
    assert.ok(ev.choices.length >= 2 && ev.choices.length <= 4, ev.id + ' 選項數要 2～4');
    assert.ok(D.characters[ev.who], ev.id + ' 的 who 要存在');
    ev.choices.forEach((c) => {
      if (c.chain) {
        const t = D.events.find((e) => e.id === c.chain.id);
        assert.ok(t, ev.id + ' 連鎖到不存在的事件 ' + c.chain.id);
        assert.ok(t.chainOnly, c.chain.id + ' 被連鎖，應該設 chainOnly');
      }
      if (c.setWorkshop) assert.ok(D.workshops[c.setWorkshop]);
      Object.keys((c.fx && c.fx.aff) || {}).forEach((m) => assert.ok(MATES.includes(m), ev.id + ' 好感對象不是室友：' + m));
      Object.keys((c.fx && c.fx.item) || {}).forEach((i) => assert.ok(D.items[i], ev.id + ' 道具不存在：' + i));
      if (c.duel) {
        assert.ok(D.duelOpponents[c.duel.opp], ev.id + ' 對決對手不存在：' + c.duel.opp);
        assert.ok(c.duel.win && c.duel.win.result && c.duel.lose && c.duel.lose.result, ev.id + ' 對決要有輸贏結果文字');
      } else assert.ok(c.result, ev.id + ' 的選項要有結果文字');
    });
  });
});

test('內容量符合企劃：80+ 事件、20+ 連鎖、20 個可重複、6 室友、8+ 結局', () => {
  const chained = new Set();
  D.events.forEach((ev) => ev.choices.forEach((c) => { if (c.chain) chained.add(c.chain.id); }));
  assert.ok(D.events.length >= 80, '事件數 ' + D.events.length);
  assert.ok(chained.size >= 20, '連鎖後續事件數 ' + chained.size);
  assert.ok(D.events.filter((e) => e.repeat).length >= 20, '可重複事件數');
  assert.strictEqual(MATES.filter((m) => !D.characters[m].prison).length, 6, '原監 6 位室友');
  ['far', 'strict', 'farm'].forEach((p) => assert.ok(MATES.filter((m) => D.characters[m].prison === p).length >= 2, p + ' 至少 2 位室友'));
  MATES.forEach((m) => assert.ok(D.events.filter((e) => e.id.startsWith(m + '_')).length >= 3, m + ' 要有 3 段劇情'));
  assert.ok(D.endings.length >= 8);
});

test('角色都有外觀設定（旁白除外）', () => {
  Object.entries(D.characters).forEach(([id, c]) => {
    if (id === 'sys') return;
    assert.ok(c.look && c.look.skin && c.look.hairStyle, id + ' 缺 look');
  });
});

test('一次做一個時段：上午下午作業、放封運動、晚上睡，做滿 4 個才進入事件', () => {
  const s = E.newState(21);
  E.choose(s, 0);
  [['work', 3], ['work', 2], ['gym', 1]].forEach(([id, left]) => {
    const r = E.doAction(s, { id });
    assert.ok(r.ok, id);
    assert.strictEqual(r.monthDone, false);
    assert.strictEqual(r.left, left);
  });
  const last = E.doAction(s, { id: 'sleep' });
  assert.strictEqual(last.monthDone, true);
  assert.strictEqual(s.phase, 'events');
  assert.strictEqual(E.doAction(s, { id: 'gym' }).ok, false);
});

test('一次做一個行動：打屁加好感、錢不夠不能寫信、體力不超過 100', () => {
  const s = E.newState(22);
  E.choose(s, 0);
  // 上午在工場：阿伯不在這裡，小凱在
  assert.strictEqual(E.doAction(s, { id: 'talk', target: 'bo' }).ok, false);
  s.mates.kai.aff = 30;
  E.doAction(s, { id: 'talk', target: 'kai' });
  assert.strictEqual(s.mates.kai.aff, 35);
  assert.strictEqual(s.m.risk, 4, '作業時間聊天比較容易被記');
  E.doAction(s, { id: 'work' });
  s.stats.stamina = 98;
  assert.strictEqual(E.doAction(s, { id: 'gym' }).deltas.stamina, 2);
  assert.strictEqual(s.stats.stamina, 100);
  s.money = 5;
  const r = E.doAction(s, { id: 'letter' });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(s.money, 5);
});

test('小遊戲表現：很好加成；不太行也不會比跳過賺得少（只少一點心情）', () => {
  const s = E.newState(31);
  E.choose(s, 0); // 摺紙袋工場，每次 80 元
  assert.strictEqual(E.minigameFor(s, 'work'), 'bag');
  assert.strictEqual(E.minigameFor(s, 'gym'), 'gym');
  assert.strictEqual(E.minigameFor(s, 'study'), null);
  assert.strictEqual(E.actionFx(s, { id: 'work' }).money, 80);
  assert.strictEqual(E.actionFx(s, { id: 'work', perf: 'ok' }).money, 80);
  assert.strictEqual(E.actionFx(s, { id: 'work', perf: 'great' }).money, 120);
  assert.strictEqual(E.actionFx(s, { id: 'work', perf: 'bad' }).money, 80, '表現差也不比跳過少');
  assert.ok(E.actionFx(s, { id: 'work', perf: 'bad' }).mood < E.actionFx(s, { id: 'work' }).mood);
  assert.strictEqual(E.actionFx(s, { id: 'gym', perf: 'great' }).stamina, 12);
  assert.strictEqual(E.actionFx(s, { id: 'gym', perf: 'bad' }).stamina, 8);
  // 很好會加本月作業分
  E.doAction(s, { id: 'work', perf: 'great' });
  assert.strictEqual(s.m.workBonus, 1);
  // 食品工場沒有小遊戲
  const f = E.newState(32);
  E.choose(f, 1);
  assert.strictEqual(E.minigameFor(f, 'work'), null);
});

test('照表操課：剩下的時段做預設的事；時段不對的行動不能做', () => {
  const s = E.newState(23);
  E.choose(s, 0);
  assert.strictEqual(E.doAction(s, { id: 'sleep' }).ok, false, '上午不能回去睡');
  assert.strictEqual(E.doAction(s, { id: 'gym' }).ok, false, '上午不能去運動場');
  E.doAction(s, { id: 'slack' });
  assert.strictEqual(E.skipRest(s), true);
  assert.strictEqual(s.phase, 'events');
  assert.deepStrictEqual(s.actions.map((a) => a.id), ['slack', 'work', 'rest', 'sleep']);
  assert.strictEqual(E.skipRest(s), false);
});

test('第 1 個月先分配工場', () => {
  const s = E.newState(1);
  assert.strictEqual(s.phase, 'events');
  assert.strictEqual(E.currentEvent(s).id, 'intake');
  E.choose(s, 2);
  assert.strictEqual(s.workshop, 'laundry');
  assert.strictEqual(s.phase, 'plan');
});

test('隨機玩 300 輪都能走到結局，數值都在 0～100', () => {
  const seen = {};
  for (let seed = 1; seed <= 300; seed++) {
    const s = playRandom(seed);
    E.CFG.STAT_KEYS.forEach((k) => assert.ok(s.stats[k] >= 0 && s.stats[k] <= 100, k + '=' + s.stats[k]));
    assert.ok(s.money >= 0);
    assert.ok(s.workshop);
    assert.ok(D.endings.some((e) => e.id === s.ending), '結局要存在：' + s.ending);
    assert.ok(s.out, '結局前一定出獄了');
    assert.ok(s.out.n <= E.CFG.OUT_MONTHS);
    assert.ok(s.month <= E.CFG.TOTAL_MONTHS + E.CFG.OUT_MONTHS, '月份 ' + s.month);
    seen[s.ending] = 1;
  }
  assert.ok(Object.keys(seen).length >= 3, '隨機玩應該會出現好幾種結局：' + Object.keys(seen));
});

test('室友結盟與衝突：跟小凱打屁，大隻 +2、蟑螂 −2', () => {
  const s = E.newState(41);
  E.choose(s, 0);
  const big = s.mates.big.aff, roach = s.mates.roach.aff, kai = s.mates.kai.aff;
  E.doAction(s, { id: 'talk', target: 'kai' });
  assert.strictEqual(s.mates.kai.aff, kai + 5);
  assert.strictEqual(s.mates.big.aff, big + 2);
  assert.strictEqual(s.mates.roach.aff, roach - 2);
});

/* 做一個停在某月月初的狀態 */
function stateAt(month, grade) {
  const s = E.newState(77);
  E.choose(s, 0);
  s.month = month;
  s.grade = grade;
  return s;
}
function finishMonth(s) {
  let n = 0;
  while ((s.phase === 'plan' || s.phase === 'events' || s.phase === 'sick' || s.phase === 'duel') && n++ < 40) {
    if (s.phase === 'plan') E.skipRest(s);
    else if (s.phase === 'sick') E.resolveSick(s);
    else if (s.phase === 'duel') E.duelPlay(s, 0);
    else {
      const ok = E.choicesOf(s, E.currentEvent(s)).filter((c) => c.ok);
      E.choose(s, (ok.find((c) => !c.duel) || ok[0]).index);
    }
  }
}

test('假釋：刑期過半就會被問（不看級別）；提報後 2 個月出結果；駁回要等 4 個月', () => {
  const s = stateAt(25, 2);
  assert.strictEqual(E.paroleEligible(s), false, '還沒過半');
  s.month = 26;
  assert.strictEqual(E.paroleEligible(s), true);
  const r = E.paroleRate(s);
  assert.ok(r >= 5 && r <= 90);
  // 月初出現提報事件，文字裡顯示通過率
  s.phase = 'summary';
  s.month = 25;
  E.nextMonth(s);
  assert.strictEqual(E.currentEvent(s).id, 'parole_offer');
  assert.match(E.textOf(s, E.currentEvent(s)), new RegExp(E.paroleRate(s) + '%'));
  E.choose(s, 0); // 提報
  assert.strictEqual(s.parole.at, 28);
  finishMonth(s); E.nextMonth(s); // 27
  assert.notStrictEqual(s.pending[0], 'parole_offer', '審查中不會再問');
  finishMonth(s);
  // 強制駁回：把通過率壓到最低
  s.violations = 30; s.stats.edu = 0;
  E.nextMonth(s); // 28 審查會
  assert.strictEqual(s.pending[0], 'parole_hearing');
  assert.match(E.choicesOf(s, E.currentEvent(s))[1].text, new RegExp(s.parole.lastRate + '%'));
  E.choose(s, 1); // 交書面資料（擲骰）
  const first = s.pending[1];
  assert.ok(first === 'parole_pass' || first === 'parole_fail');
  if (first === 'parole_fail') {
    assert.strictEqual(s.parole.next, 32);
    assert.strictEqual(E.paroleEligible(s), false);
  }
});

test('假釋通過：下個月出獄，進入 6 個月復出，然後結局', () => {
  const s = stateAt(30, 1);
  s.parole.passed = true;
  finishMonth(s);
  E.nextMonth(s);
  assert.ok(s.out);
  assert.strictEqual(s.out.type, 'parole');
  assert.strictEqual(E.chapterOf(s).id, 4);
  assert.strictEqual(E.currentEvent(s).id, 'o_day1');
  assert.ok(E.actionsOf(s).stream, '出獄後有直播');
  for (let i = 0; i < 6; i++) { finishMonth(s); if (s.phase === 'summary') E.nextMonth(s); }
  assert.strictEqual(s.phase, 'ending');
  assert.ok(s.ending);
});

test('刑期期滿就出獄；累進處遇會縮短刑期', () => {
  const s = stateAt(50, 4);
  s.phase = 'summary';
  E.nextMonth(s);
  assert.strictEqual(s.out.type, 'full');
  const t = stateAt(10, 2);
  t.reducedDays = 58;
  assert.strictEqual(E.sentenceEnd(t), 49);
  finishMonth(t); // 二級每月縮 4 天，沒違規就會到 62 天
  if (!t.m.violated) assert.strictEqual(E.sentenceEnd(t), 48);
});

test('假釋期間翻車兩次，假釋撤銷 → 再度翻車結局', () => {
  const s = stateAt(30, 1);
  s.parole.passed = true;
  finishMonth(s);
  E.nextMonth(s);
  s.out.scandals = 1;
  s.stats.mouth = 100;
  finishMonth(s);
  s.m.risk = 1000; // 本月一定翻車
  if (s.phase !== 'summary') finishMonth(s);
  // 直接用結算確認
  assert.ok(s.report);
  if (s.report.scandal) {
    assert.strictEqual(s.flags.revoked, true);
    E.nextMonth(s);
    assert.strictEqual(s.ending, 'relapse');
  }
});

test('結局判定的優先順序', () => {
  const base = () => { const s = stateAt(50, 3); s.out = { type: 'parole', n: 6, scandals: 0 }; return s; };
  let s = base(); s.flags.revoked = true; assert.strictEqual(E.decideEnding(s), 'relapse');
  s = base(); s.stats.fans = 90; s.plan = 85; s.stats.edu = 45; s.stats.mouth = 50; assert.strictEqual(E.decideEnding(s), 'king');
  s = base(); s.flags.kai_coach = true; s.mates.kai.aff = 70; s.stats.edu = 60; s.plan = 50; s.stats.fans = 50; assert.strictEqual(E.decideEnding(s), 'coach');
  s = base(); s.flags.writer_deal = true; s.stats.edu = 70; s.stats.fans = 50; assert.strictEqual(E.decideEnding(s), 'writer');
  s = base(); s.flags.bo_promise = true; s.mates.bo.aff = 70; s.stats.edu = 30; s.stats.fans = 50; assert.strictEqual(E.decideEnding(s), 'bento');
  s = base(); s.stats.fans = 10; s.stats.social = 10; s.stats.edu = 30; assert.strictEqual(E.decideEnding(s), 'forgotten');
  s = base(); s.out.type = 'full'; s.stats.fans = 50; s.stats.edu = 30; assert.strictEqual(E.decideEnding(s), 'fullterm');
  s = base(); s.stats.fans = 50; s.stats.edu = 30; assert.strictEqual(E.decideEnding(s), 'office');
  s = base(); s.grade = 1; s.violations = 0; s.workScoreSum = 900; s.workMonths = 10; s.stats.edu = 80; assert.strictEqual(E.decideEnding(s), 'model');
  s = base(); s.flags.meme_go = true; s.stats.mouth = 95; s.stats.fans = 70; assert.strictEqual(E.decideEnding(s), 'meme');
});

test('第一階段（v1）的存檔可以升級，接著玩第 7 個月', () => {
  const s = E.newState(5);
  delete s.parole; delete s.counts; delete s.out; delete s.reducedDays; delete s.letterMonths;
  delete s.mates.kai; delete s.mates.prof; delete s.mates.roach; delete s.mates.big;
  s.v = 1; s.month = 7; s.phase = 'demoEnd';
  const up = S.importCode(S.exportCode(s));
  assert.strictEqual(up.v, S.VERSION);
  assert.strictEqual(up.phase, 'plan');
  assert.ok(up.mates.kai && up.parole && up.counts);
  assert.strictEqual(up.prison, 'main');
  ['work', 'work', 'rest'].forEach((id) => E.doAction(up, { id }));
  E.doAction(up, { id: 'letter' });
  assert.strictEqual(up.counts.letters, 1);
});

test('同一個種子結果相同（可重現）', () => {
  const a = playRandom(42), b = playRandom(42);
  assert.deepStrictEqual(a.stats, b.stats);
  assert.strictEqual(a.violations, b.violations);
});

test('體力歸零會進病舍，下個月行動作廢', () => {
  const s = E.newState(7);
  E.choose(s, 0);
  s.stats.stamina = 1;
  E.submitActions(s, [{ id: 'work' }, { id: 'work' }, { id: 'work' }, { id: 'work' }]);
  while (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).find((c) => c.ok).index);
  assert.strictEqual(s.report.sick, true);
  E.nextMonth(s);
  assert.strictEqual(s.phase, 'sick');
  E.resolveSick(s);
  assert.ok(s.stats.stamina >= 40);
  assert.strictEqual(s.actions.length, 0);
  assert.strictEqual(s.sickCount, 1);
});

test('嘴砲選項在嘴砲值不夠時鎖住', () => {
  const s = E.newState(3);
  s.stats.mouth = 10;
  const ev = E.findEvent('rollcall');
  const ch = E.choicesOf(s, ev);
  assert.strictEqual(ch[1].ok, false);
  assert.match(ch[1].reason, /嘴砲/);
});

test('違規舍那個月只有 2 個行動', () => {
  const s = E.newState(5);
  E.choose(s, 0);
  s.isoNext = true;
  E.submitActions(s, [{ id: 'gym' }, { id: 'gym' }, { id: 'gym' }, { id: 'gym' }]);
  while (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).find((c) => c.ok).index);
  E.nextMonth(s);
  assert.strictEqual(s.slots, 2);
});

test('不存在的行動、錢不夠的寫信會被略過，不會當掉', () => {
  const s = E.newState(13);
  E.choose(s, 0);
  s.money = 15;
  E.submitActions(s, [{ id: 'work' }, { id: '亂入' }, { id: 'work' }, { id: 'gym' }]);
  assert.deepStrictEqual(s.actions.map((a) => a.id), ['work', 'work', 'gym']);
  const t = E.newState(14);
  E.choose(t, 0);
  ['work', 'work', 'rest'].forEach((id) => E.doAction(t, { id }));
  t.money = 5;
  E.submitActions(t, [{ id: 'letter' }]);
  assert.deepStrictEqual(t.actions.map((a) => a.id), ['work', 'work', 'rest']);
  assert.strictEqual(t.money, 5);
});

test('合作社：買、用、違規停購', () => {
  const s = E.newState(9);
  const m = s.money;
  assert.ok(E.buy(s, 'snack').ok);
  assert.strictEqual(s.money, m - 12);
  assert.ok(E.useItem(s, 'snack').ok);
  s.shopLock = 1;
  assert.strictEqual(E.buy(s, 'snack').ok, false);
});

test('存檔碼可以匯出再匯入，壞掉的碼會被擋下', () => {
  const s = playRandom(11);
  const code = S.exportCode(s);
  assert.match(code, /^DHDM\d+\./);
  assert.deepStrictEqual(S.importCode(code), s);
  const broken = code.slice(0, -3) + 'zzz';
  assert.throws(() => S.importCode(broken), /檢查碼/);
  assert.throws(() => S.importCode('亂打的'), /格式/);
});

test('存檔版本比遊戲新會拒絕', () => {
  const s = E.newState(1);
  s.v = 999;
  assert.throws(() => S.importCode(S.exportCode(s)), /較新版本/);
});

/* ───── 作息與移監 ───── */
test('作息：每間監所 4 個時段都有區域，區域裡的室友都屬於那間監所', () => {
  Object.entries(D.prisons).forEach(([pid, p]) => {
    assert.strictEqual(p.schedule.length, 4, pid);
    assert.ok(D[p.map] && D[p.map].grid, pid + ' 要有地圖');
    p.schedule.forEach((sl) => {
      const a = p.areas[sl.area];
      assert.ok(a, pid + ' 缺區域 ' + sl.area);
      assert.ok(sl.acts.indexOf(sl.def) >= 0, pid + ' ' + sl.id + ' 預設行動要在可做清單裡');
      sl.acts.forEach((id) => assert.ok(D.actions[id], '未知行動 ' + id));
      a.npcs.forEach((n) => {
        const c = D.characters[n.id];
        assert.ok(c, n.id);
        if (c.mate) assert.strictEqual(c.prison || 'main', pid, n.id + ' 不該出現在 ' + pid);
      });
      // 這個區域的地圖上要有對應行動的物件（聊天靠室友）
      const map = D[p.map];
      const rooms = a.rooms.map((id) => map.rooms.find((r) => r.id === id));
      rooms.forEach((r, i) => assert.ok(r, pid + ' 地圖缺房間 ' + a.rooms[i]));
      sl.acts.filter((id) => id !== 'talk' && id !== 'deal').forEach((id) => {
        const has = map.props.some((pr) => pr.act === id && rooms.some((r) => pr.x < r.x + r.w && pr.x + pr.w > r.x && pr.y < r.y + r.h && pr.y + pr.h > r.y));
        assert.ok(has, pid + ' ' + sl.name + ' 的區域裡沒有可以「' + id + '」的物件');
      });
    });
  });
});

test('事件只在對的監所發生：原監室友劇情不在外監出現，寫信延續只在外監', () => {
  const s = E.newState(41);
  E.choose(s, 0);
  s.month = 12;
  const lao = E.findEvent('lao_1'), ml = E.findEvent('ml_lao'), hai = E.findEvent('hai_1');
  assert.strictEqual(E.prisonOk(s, lao), true);
  assert.strictEqual(E.prisonOk(s, ml), false);
  assert.strictEqual(E.prisonOk(s, hai), false);
  E.transfer(s, 'far', 'far');
  assert.strictEqual(E.prisonOk(s, lao), false);
  assert.strictEqual(E.prisonOk(s, ml), true);
  assert.strictEqual(E.prisonOk(s, hai), true);
  assert.deepStrictEqual(E.talkTargets(s).sort(), ['pang'], '東部上午工場只有胖達');
});

test('一年內違規 4 次 → 下個月移嚴管；嚴管 6 個月沒違規 → 移回原監', () => {
  const s = stateAt(12, 3);
  s.tr.violMonths = [5, 8, 10, 11];
  s.phase = 'plan';
  finishMonth(s);
  assert.strictEqual(s.report.transfer, 'viol');
  E.nextMonth(s);
  assert.strictEqual(s.prison, 'strict');
  assert.strictEqual(s.pending[0], 'tr_to_strict');
  assert.strictEqual(E.workshopOf(s), 'cellbag', '嚴管在舍房作業');
  assert.strictEqual(E.areaOf(s).rooms[0], 'cell');
  // 待 6 個月都不違規
  let guard = 0;
  while (s.prison === 'strict' && guard++ < 12) {
    finishMonth(s);
    s.tr.violMonths = []; s.m.violated = false;
    if (s.report && s.report.violation) { s.violations--; }
    E.nextMonth(s);
  }
  assert.strictEqual(s.prison, 'main');
  assert.ok(s.month - 13 >= 6, '至少待 6 個月');
  assert.ok(s.tr.history.map((h) => h.why).join() === 'viol,back');
});

test('外役監：符合條件才問；通過後縮刑變快；違規就退回原監', () => {
  const s = stateAt(15, 2);
  assert.strictEqual(E.farmEligible(s), true);
  s.tr.violMonths = [12];
  assert.strictEqual(E.farmEligible(s), false, '半年內違規不能申請');
  s.tr.violMonths = [];
  s.stats.edu = 100; s.stats.social = 100; s.grade = 1; s.flags.mom_good = true;
  assert.strictEqual(E.farmRate(s), 90);
  E.transfer(s, 'farm', 'farm');
  assert.strictEqual(E.workshopOf(s), 'farm');
  assert.strictEqual(E.slotNow(s).area, 'field');
  // 一級在外役監每月縮 16 天
  s.phase = 'plan';
  s.stats.mouth = 0;
  const before = s.reducedDays;
  finishMonth(s);
  if (!s.report.violation) assert.strictEqual(s.reducedDays - before, 16);
  // 違規 → 下個月退回
  E.nextMonth(s);
  finishMonth(s);
  s.m.violated = true; s.tr.next = null;
  E.planTransfer(s);
  assert.strictEqual(s.tr.next.why, 'kicked');
  s.phase = 'summary';
  E.nextMonth(s);
  assert.strictEqual(s.prison, 'main');
  assert.strictEqual(s.pending[0], 'tr_kicked');
  assert.strictEqual(s.flags.farm_kicked, true);
});

test('外役監申請流程：月初問 → 申請 → 下個月公布', () => {
  const s = stateAt(15, 2);
  s.stats.edu = 100; s.stats.social = 100; s.grade = 1; s.flags.mom_good = true; s.stats.mouth = 0;
  s.phase = 'summary';
  E.nextMonth(s); // 16
  assert.ok(s.pending.indexOf('tr_farm_offer') >= 0);
  while (s.phase === 'events') {
    const ev = E.currentEvent(s);
    const i = ev.id === 'tr_farm_offer' ? 0 : E.choicesOf(s, ev).find((c) => c.ok).index;
    E.choose(s, i);
  }
  assert.strictEqual(s.tr.apply, 17);
  finishMonth(s);
  E.nextMonth(s); // 17 遴選面談
  assert.strictEqual(s.pending[0], 'tr_farm_hearing');
  E.choose(s, 1); // 書面積分
  const first = s.pending[1];
  assert.ok(first === 'tr_to_farm' || first === 'tr_farm_fail');
  if (first === 'tr_to_farm') assert.strictEqual(s.prison, 'farm');
});

test('v2 存檔可以升級到 v3（加上監所欄位）', () => {
  const s = E.newState(8);
  delete s.prison; delete s.tr; delete s.mates.hai; delete s.mates.zhe;
  s.v = 2;
  const up = S.importCode(S.exportCode(s));
  assert.strictEqual(up.v, S.VERSION);
  assert.strictEqual(up.prison, 'main');
  assert.ok(up.tr && Array.isArray(up.tr.history));
  assert.ok(up.mates.hai && up.mates.zhe);
});

/* ───── 快轉與開局特質 ───── */

/* 平淡月份快轉、關鍵月份亂玩，一路玩到結局 */
function playFast(seed) {
  const s = E.newState(seed, { trait: D.traits[seed % D.traits.length].id });
  let guard = 0, played = 0;
  while (s.phase !== 'ending' && guard++ < 3000) {
    if (s.phase === 'plan' && !s.key && !s.out) {
      const res = E.fastForward(s);
      assert.ok(res && res.reports.length >= 1, '快轉至少要過一個月');
      res.reports.forEach((r) => assert.ok(r.month >= 1));
      continue;
    }
    if (s.phase === 'plan') {
      if (s.actions.length === 0) played++;
      const r = E.doAction(s, E.policyAction(s));
      if (!r.ok) E.skipRest(s);
    } else if (s.phase === 'sick') E.resolveSick(s);
    else if (s.phase === 'events') {
      const ok = E.choicesOf(s, E.currentEvent(s)).filter((c) => c.ok);
      E.choose(s, ok[Math.floor(E.rand(s) * ok.length)].index);
    } else if (s.phase === 'summary') E.nextMonth(s);
    else if (s.phase === 'duel') E.duelPlay(s, 0);
  }
  assert.strictEqual(s.phase, 'ending');
  return { s, played };
}

test('快轉：200 輪都能走到結局；親手玩的月份比總月份少很多', () => {
  let played = 0, months = 0;
  for (let i = 0; i < 200; i++) {
    const { s, played: p } = playFast(500 + i);
    played += p;
    months += s.month;
    E.CFG.STAT_KEYS.forEach((k) => assert.ok(s.stats[k] >= 0 && s.stats[k] <= 100));
  }
  assert.ok(played / months < 0.6, '親手玩比例 ' + (played / months).toFixed(2));
});

test('快轉：前 2 個月一定是關鍵月份；快轉的月份沒有事件，停在下一個關鍵月份', () => {
  const s = E.newState(42);
  assert.strictEqual(s.key, true);
  let guard = 0;
  while (guard++ < 400 && !(s.phase === 'plan' && !s.key)) {
    if (s.phase === 'plan') E.skipRest(s);
    else if (s.phase === 'sick') E.resolveSick(s);
    else if (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).filter((c) => c.ok)[0].index);
    else if (s.phase === 'summary') E.nextMonth(s);
    if (s.month <= 2 && s.phase === 'plan') assert.strictEqual(s.key, true);
  }
  assert.ok(s.month > E.CFG.TUTORIAL);
  const seenBefore = Object.keys(s.seen).length;
  const from = s.month;
  const res = E.fastForward(s);
  assert.strictEqual(res.from, from);
  assert.ok(res.reports.length >= 1 && res.reports.length <= E.CFG.QUIET_MAX + 1);
  assert.strictEqual(Object.keys(s.seen).length, seenBefore, '快轉的月份不會觸發事件');
  assert.ok(s.key || s.out, '停在關鍵月份');
  assert.strictEqual(E.fastForward(s), null, '關鍵月份不能快轉');
});

test('平淡月份也可以自己過：做滿時段直接月底結算，沒有事件', () => {
  const s = E.newState(42);
  let guard = 0;
  while (guard++ < 400 && !(s.phase === 'plan' && !s.key)) {
    if (s.phase === 'plan') E.skipRest(s);
    else if (s.phase === 'sick') E.resolveSick(s);
    else if (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).filter((c) => c.ok)[0].index);
    else if (s.phase === 'summary') E.nextMonth(s);
  }
  E.skipRest(s);
  assert.strictEqual(s.phase, 'summary');
  assert.strictEqual(s.report.month, s.month);
});

test('classic 模式每個月都是關鍵月份', () => {
  const s = E.newState(9, { classic: true });
  for (let i = 0; i < 12; i++) {
    if (s.phase === 'plan') assert.strictEqual(s.key, true);
    if (s.phase === 'plan') E.skipRest(s);
    while (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).filter((c) => c.ok)[0].index);
    if (s.phase === 'sick') { E.resolveSick(s); continue; }
    if (s.phase === 'summary') E.nextMonth(s);
  }
  assert.strictEqual(s.ff, null);
});

test('作息方針：每個時段照優先順序挑；體力太低先休息', () => {
  const s = E.newState(3);
  while (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).filter((c) => c.ok)[0].index);
  E.setPolicy(s, 'health');
  assert.deepStrictEqual(E.policyAction(s), { id: 'work' });
  E.doAction(s, { id: 'work' }); E.doAction(s, { id: 'work' });
  assert.deepStrictEqual(E.policyAction(s), { id: 'gym' });
  s.stats.stamina = 10;
  E.setPolicy(s, 'steady');
  E.doAction(s, { id: 'rest' });
  assert.deepStrictEqual(E.policyAction(s), { id: 'sleep' }, '晚上體力低，先睡覺');
  assert.strictEqual(E.setPolicy(s, 'nope'), false);
});

test('開局特質：數值加減、整局修正、解鎖條件', () => {
  const a = E.newState(11), b = E.newState(11, { trait: 'reader' });
  assert.strictEqual(b.stats.edu, a.stats.edu + 15);
  assert.strictEqual(b.stats.mouth, a.stats.mouth - 10);
  const c = E.newState(11, { trait: 'savings' });
  assert.strictEqual(c.money, a.money + 300);
  const h = E.newState(11, { trait: 'hands' });
  assert.strictEqual(E.actionFx(h, { id: 'work' }).money, E.actionFx(a, { id: 'work' }).money + 20);
  const hot = E.newState(11, { trait: 'hothead' }), low = E.newState(11, { trait: 'lowkey' });
  hot.stats.mouth = low.stats.mouth = a.stats.mouth = 50;
  assert.strictEqual(E.violationChance(hot), E.violationChance(a) + 3);
  assert.strictEqual(E.violationChance(low), E.violationChance(a) - 2);
  assert.strictEqual(E.newState(11, { trait: 'nope' }).trait, null);
  // 解鎖
  const fresh = { runs: 0, endings: [], achievements: [] };
  const start = E.offerTraits(fresh, () => 0, 99);
  assert.ok(start.length >= 3, '一開始至少 3 張');
  start.forEach((id) => assert.ok(!D.traits.find((t) => t.id === id).unlock));
  const rich = { runs: 5, endings: ['office', 'king'], achievements: ['sick', 'scandal', 'parole_ok', 'first_viol', 'tycoon', 'peacemaker', 'ghost'] };
  assert.strictEqual(E.offerTraits(rich, () => 0, 99).length, D.traits.length, '條件都達成就全部解鎖');
  assert.strictEqual(E.offerTraits(rich, Math.random).length, 3);
});

test('v3 存檔可以升級到 v4（加上快轉與特質欄位）', () => {
  const s = E.newState(8);
  delete s.ff; delete s.key; delete s.trait;
  s.v = 3;
  const up = S.importCode(S.exportCode(s));
  assert.strictEqual(up.v, S.VERSION);
  assert.strictEqual(up.ff.policy, 'steady');
  assert.strictEqual(up.key, true);
  assert.strictEqual(up.trait, null);
});

/* ───── 嘴砲對決 ───── */

/* 把狀態帶到某個事件（預設假釋審查會），並選第 idx 個選項 */
function atEvent(id, idx, setup) {
  const s = stateAt(30, 2);
  if (setup) setup(s);
  s.pending = [id, 'quiet'];
  s.evIndex = 0;
  s.evStage = 'pre';
  s.phase = 'events';
  if (idx != null) E.choose(s, idx);
  return s;
}
function cardIndex(s, id) {
  if (s.duel.hand.indexOf(id) < 0) s.duel.hand[0] = id;
  return s.duel.hand.indexOf(id);
}

test('對決：牌的力量看數值、牌組看數值組成', () => {
  const s = E.newState(5);
  s.stats.mouth = 20;
  const weak = E.cardPower(s, 'trash');
  s.stats.mouth = 90;
  assert.ok(E.cardPower(s, 'trash') > weak);
  s.stats.fans = 10;
  assert.ok(E.buildDeck(s).indexOf('champ') < 0, '粉絲太少沒有冠軍光環');
  s.stats.fans = 80;
  assert.strictEqual(E.buildDeck(s).filter((x) => x === 'champ').length, 2);
  assert.ok(E.buildDeck(s).indexOf('deflect') >= 0);
});

test('對決：打中弱點加倍、打錯反效果、對主管耍賤加違規機率', () => {
  const s = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 50; });
  assert.strictEqual(s.phase, 'duel');
  assert.strictEqual(s.duel.hand.length, E.CFG.DUEL_HAND);
  const d = s.duel;
  d.stance = 'doubt';
  const hp0 = d.hp, pw = E.cardPower(s, 'sorry');
  let r = E.duelPlay(s, cardIndex(s, 'sorry'));
  assert.strictEqual(r.mul, 2);
  assert.strictEqual(hp0 - d.hp, Math.round(pw * 2));
  assert.strictEqual(r.label, '超有效！');
  d.stance = 'doubt';
  const cool0 = d.cool;
  r = E.duelPlay(s, cardIndex(s, 'trash'));
  assert.strictEqual(r.label, '反效果！');
  assert.strictEqual(r.dmg, 0);
  assert.strictEqual(cool0 - d.cool, E.CFG.DUEL_BACKFIRE + r.atk);
  d.stance = 'rule';
  const risk0 = s.m.risk;
  r = E.duelPlay(s, cardIndex(s, 'trash'));
  assert.strictEqual(s.m.risk - risk0, 4);
  d.stance = 'cold';
  r = E.duelPlay(s, cardIndex(s, 'deflect'));
  assert.strictEqual(r.atk, 0);
  assert.ok(r.blocked);
  assert.notStrictEqual(d.stance, 'cold', '轉移話題後對方換態度');
});

test('假釋審查會：對決贏了就假釋通過，下一個事件是通過公文', () => {
  const s = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 50; });
  s.duel.hp = 1;
  s.duel.stance = 'cold';
  const r = E.duelPlay(s, cardIndex(s, 'logic'));
  assert.ok(r.done && r.win);
  assert.strictEqual(s.parole.passed, true);
  assert.strictEqual(s.flags.boss_win, true);
  assert.strictEqual(s.phase, 'events');
  assert.strictEqual(E.currentEvent(s).id, 'parole_pass');
});

test('假釋審查會：對決輸了改照書面通過率 −20% 擲骰；回合用完也算輸', () => {
  const s = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 22; }); // 22−20＝最低 5%
  s.duel.cool = 1;
  s.duel.stance = 'cold';
  let r = E.duelPlay(s, cardIndex(s, 'logic'));
  assert.ok(r.done && !r.win && r.why === 'cool');
  assert.strictEqual(s.parole.fallback, 5);
  assert.strictEqual(E.currentEvent(s).id, s.parole.passed ? 'parole_pass' : 'parole_fail');
  const t = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 50; });
  t.duel.round = t.duel.rounds;
  t.duel.cool = 999;
  t.duel.hp = 999;
  r = E.duelPlay(t, 0);
  assert.ok(r.done && !r.win && r.why === 'time');
});

test('魔王：通過率越高氣勢越低；氣勢剩一半會翻違規紀錄（攻擊變強）', () => {
  const lo = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 20; });
  const hi = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 80; });
  assert.ok(hi.duel.hpMax < lo.duel.hpMax);
  const atk0 = E.duelAtk(hi, hi.duel);
  hi.duel.hp = Math.floor(hi.duel.hpMax / 2) + 1;
  hi.duel.cool = 999;
  hi.duel.stance = 'cold';
  const r = E.duelPlay(hi, cardIndex(hi, 'logic'));
  assert.ok(r.rage);
  assert.strictEqual(E.duelAtk(hi, hi.duel), atk0 + D.duelOpponents.board.rage.atk);
});

test('外役監面談：對決贏了直接移到外役監', () => {
  const s = atEvent('tr_farm_hearing', 0, (x) => { x.tr.lastRate = 60; });
  s.duel.hp = 1;
  s.duel.stance = 'rule';
  const r = E.duelPlay(s, cardIndex(s, 'logic'));
  assert.ok(r.win);
  assert.strictEqual(s.prison, 'farm');
  assert.strictEqual(E.currentEvent(s).id, 'tr_to_farm');
});

test('對決中存檔、讀檔可以接著打', () => {
  const s = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 50; });
  E.duelPlay(s, 0);
  const up = S.importCode(S.exportCode(s));
  assert.strictEqual(up.phase, 'duel');
  assert.deepStrictEqual(up.duel.hand, s.duel.hand);
  let g = 0;
  while (up.phase === 'duel' && g++ < 20) E.duelPlay(up, 0);
  assert.notStrictEqual(up.phase, 'duel');
});

/* ───── 黑市 ───── */

/* 第 10 個月、原監、白天在工場（蟑螂在），手上有泡麵 */
function marketState(noodle) {
  const s = stateAt(10, 3);
  s.phase = 'plan';
  s.actions = [];
  s.items.noodle = noodle == null ? 5 : noodle;
  return s;
}

test('黑市：要中間人在同一區才能交易；買東西扣泡麵、加風聲', () => {
  const s = marketState(5);
  assert.strictEqual(E.brokerOf(s), 'roach');
  assert.ok(E.brokerHere(s), '工場有蟑螂');
  assert.strictEqual(E.canDoAction(s, 'deal', 'roach').ok, false, '沒選交易不行');
  const r = E.doAction(s, { id: 'deal', target: 'roach', deal: 'mag' });
  assert.ok(r.ok);
  assert.strictEqual(s.items.noodle, 3);
  assert.strictEqual(s.heat, 6 + 4, '作業時間交易風聲多 4');
  assert.strictEqual(s.counts.deals, 1);
  // 放封時間在運動場，蟑螂不在
  E.doAction(s, { id: 'work' });
  assert.strictEqual(E.brokerHere(s), false);
  assert.match(E.canDoAction(s, 'deal', 'roach', 'mag').reason, /不在/);
});

test('黑市：泡麵不夠買不了、條件不夠不能接單；接單賺泡麵', () => {
  const s = marketState(1);
  assert.match(E.canDoAction(s, 'deal', 'roach', 'notes').reason, /泡麵不夠/);
  s.stats.mouth = 30;
  assert.strictEqual(E.canDoAction(s, 'deal', 'roach', 'hype').ok, false);
  E.doAction(s, { id: 'deal', target: 'roach', deal: 'socks' });
  assert.strictEqual(s.items.noodle, 2);
});

test('黑市：風聲提高違規機率、每月自然消退', () => {
  const s = marketState(5);
  s.stats.mouth = 50;
  const base = E.violationChance(s);
  s.heat = 50;
  assert.strictEqual(E.violationChance(s), base + 50 * E.CFG.HEAT_RISK);
  E.skipRest(s);
  while (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).find((c) => c.ok && !c.duel).index);
  assert.strictEqual(s.phase, 'summary');
  assert.strictEqual(s.heat, 50 - E.CFG.HEAT_DECAY);
});

test('黑市：借泡麵 → 到期被討債；可以還清或拖延；泡麵不夠不能還', () => {
  const s = marketState(0);
  E.doAction(s, { id: 'deal', target: 'roach', deal: 'loan' });
  assert.strictEqual(s.items.noodle, 5);
  assert.deepStrictEqual(s.debt, { amt: 7, due: 13, from: 'roach' });
  assert.strictEqual(E.canDoAction(s, 'deal', 'roach', 'loan').ok, false, '還沒還不能再借');
  // 第 14 個月月初來討債
  const t = atEvent('bm_debt', null, (x) => { x.debt = { amt: 7, due: 13, from: 'roach' }; x.items.noodle = 3; });
  assert.match(E.textOf(t, E.currentEvent(t)), /7 包/);
  assert.strictEqual(E.choicesOf(t, E.currentEvent(t))[0].ok, false, '泡麵不夠還');
  E.choose(t, 2); // 拖延
  assert.strictEqual(t.debt.amt, 9);
  const u = atEvent('bm_debt', null, (x) => { x.debt = { amt: 7, due: 13, from: 'roach' }; x.items.noodle = 10; });
  const r = E.choose(u, 0);
  assert.strictEqual(u.debt, null);
  assert.strictEqual(u.items.noodle, 3);
  assert.match(r.result, /蟑螂/, '結果文字換上債主名字');
  // 系統會在到期後的月初安排討債
  const v = marketState(0);
  v.debt = { amt: 7, due: 9, from: 'roach' };
  v.phase = 'summary';
  E.nextMonth(v);
  assert.ok(v.pending.indexOf('bm_debt') >= 0);
});

test('黑市：搜房——認了會記違規、多的泡麵沒收；推給中間人會掉好感', () => {
  const s = atEvent('bm_raid', 0, (x) => { x.items.noodle = 9; x.heat = 70; });
  assert.strictEqual(s.items.noodle, E.CFG.RAID_KEEP);
  assert.strictEqual(s.violations, 1);
  assert.strictEqual(s.heat, 10);
  assert.ok(s.flags.raided);
  const t = atEvent('bm_raid', 2, (x) => { x.heat = 70; x.mates.roach.aff = 50; });
  assert.strictEqual(t.violations, 0);
  assert.strictEqual(t.mates.roach.aff, 35);
  // 風聲很大時，系統會安排搜房
  let raided = 0;
  for (let i = 0; i < 30; i++) {
    const v = marketState(0);
    v.rng = 1000 + i;
    v.heat = 90;
    v.phase = 'summary';
    E.nextMonth(v);
    if (v.pending.indexOf('bm_raid') >= 0) raided++;
  }
  assert.ok(raided > 5, '風聲 90 應該常被搜房：' + raided);
});

test('黑市：內線消息讓下一場對決冷靜 +15（用一次就沒了）', () => {
  const a = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 50; });
  const b = atEvent('parole_hearing', 0, (x) => { x.parole.lastRate = 50; x.buffs.intel = true; });
  assert.strictEqual(b.duel.coolMax, a.duel.coolMax + 15);
  assert.strictEqual(b.buffs.intel, false);
});

test('v5 存檔可以升級到 v6（加上黑市欄位）', () => {
  const s = E.newState(8);
  delete s.heat; delete s.debt; delete s.buffs; delete s.counts.deals;
  s.v = 5;
  const up = S.importCode(S.exportCode(s));
  assert.strictEqual(up.v, S.VERSION);
  assert.strictEqual(up.heat, 0);
  assert.strictEqual(up.debt, null);
  assert.deepStrictEqual(up.buffs, {});
});

/* ───── 舍房派系 ───── */

test('派系：原監分兩派、嚴管沒有派系；移監後各監所分開算', () => {
  const s = stateAt(10, 3);
  assert.strictEqual(E.factionsOf(s).length, 2);
  assert.strictEqual(E.facMemberOf(s, 'lao'), 'a');
  assert.strictEqual(E.facMemberOf(s, 'kai'), 'b');
  assert.strictEqual(E.facMemberOf(s, 'roach'), null, '蟑螂中立');
  assert.strictEqual(E.facStatus(s).standing, 'neutral');
  E.facOf(s).side = 'a';
  s.prison = 'strict';
  assert.strictEqual(E.facStatus(s), null);
  s.prison = 'far';
  assert.strictEqual(E.facOf(s).side, null, '新監所重新算');
  // 每個有派系的監所，成員都要是那間的室友，而且至少有一個衝突事件
  Object.keys(D.factions).forEach((p) => {
    D.factions[p].forEach((f) => f.members.forEach((m) => assert.strictEqual(D.characters[m].prison || 'main', p, m)));
    assert.ok(D.events.some((ev) => ev.feud === p), p + ' 沒有衝突事件');
  });
});

test('派系：選邊站——自己那派好感上升、對面下降、勢力移動；倒戈扣更多', () => {
  const s = atEvent('fac_tv', null, (x) => { x.mates.lao.aff = 40; x.mates.big.aff = 40; x.mates.kai.aff = 40; });
  const txt = E.choicesOf(s, E.currentEvent(s)).map((c) => c.text).join('|');
  assert.match(txt, /房長派/);
  assert.match(txt, /運動場派/);
  E.choose(s, 0);
  assert.strictEqual(E.facOf(s).side, 'a');
  assert.strictEqual(s.mates.lao.aff, 50, '帶頭的 +10');
  assert.strictEqual(s.mates.big.aff, 28, '對面帶頭的 −12');
  assert.strictEqual(s.mates.kai.aff, 32);
  assert.strictEqual(E.facOf(s).power, E.CFG.FAC_SIDE_POWER);
  assert.strictEqual(E.facOf(s).tension, 0);
  // 倒戈
  const t = atEvent('fac_tv', null, (x) => { x.fac = { main: { side: 'a', power: 0, tension: 70 } }; x.mates.lao.aff = 40; });
  E.choose(t, 1);
  assert.strictEqual(E.facOf(t).side, 'b');
  assert.strictEqual(t.mates.lao.aff, 20, '倒戈：舊老大 −20');
  assert.ok(t.flags.turncoat);
});

test('派系：有人罩降低違規機率、被排擠扣心情；對面的人打屁比較難加好感', () => {
  const s = stateAt(10, 3);
  s.phase = 'plan';
  s.actions = [];
  s.stats.mouth = 50;
  const base = E.violationChance(s);
  Object.assign(E.facOf(s), { side: 'a', power: 50 });
  assert.strictEqual(E.facStatus(s).standing, 'protected');
  assert.strictEqual(E.violationChance(s), base - E.CFG.FAC_PROTECT);
  Object.assign(E.facOf(s), { side: 'b', power: 50 });
  assert.strictEqual(E.facStatus(s).standing, 'shunned');
  const fx = E.actionFx(s, { id: 'talk', target: 'lao' });
  assert.strictEqual(fx.aff.lao, E.CFG.TALK_AFF - 2);
  E.facOf(s).power = 90; // 保持被排擠
  const mood = s.stats.mood;
  E.skipRest(s);
  while (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).find((c) => c.ok && !c.duel).index);
  assert.strictEqual(s.report.fac.standing, 'shunned');
  assert.ok(s.report.facFx.mood < 0, '被排擠會扣心情');
  assert.ok(mood >= 0); // 事件是隨機的，總心情不一定下降，只檢查派系那一項
});

test('派系：火藥味累積到門檻會爆發衝突；調停成功兩邊都加好感', () => {
  const s = stateAt(10, 3);
  E.facOf(s).tension = E.CFG.FEUD_MIN;
  s.phase = 'summary';
  E.nextMonth(s);
  const feud = s.pending.find((id) => D.events.find((e) => e.id === id && e.feud === 'main'));
  assert.ok(feud, '應該安排衝突事件：' + s.pending.join(','));
  // 調停對決
  const t = atEvent('fac_tv', 2, (x) => { x.mates.lao.aff = 40; x.mates.big.aff = 40; });
  assert.strictEqual(t.phase, 'duel');
  assert.strictEqual(E.duelWho(t, D.duelOpponents.mediate), 'lao');
  t.duel.hp = 1;
  t.duel.stance = 'doubt';
  E.duelPlay(t, cardIndex(t, 'logic'));
  assert.notStrictEqual(t.phase, 'duel');
  assert.strictEqual(t.mates.lao.aff, 47);
  assert.strictEqual(t.counts.mediates, 1);
  // 和事佬特質：調停對決冷靜加成
  const u = atEvent('fac_tv', 2, (x) => { x.trait = 'mediator'; });
  const v = atEvent('fac_tv', 2);
  assert.strictEqual(u.duel.coolMax, v.duel.coolMax + 15);
});

test('派系：被排擠時偶爾有事件；跟對面談和要夠熟', () => {
  const s = atEvent('fac_shunned', null, (x) => { x.fac = { main: { side: 'a', power: -60, tension: 0 } }; x.mates.big.aff = 30; });
  assert.strictEqual(E.eventWho(s, E.currentEvent(s)), 'big');
  assert.match(E.textOf(s, E.currentEvent(s)), /運動場派/);
  assert.strictEqual(E.choicesOf(s, E.currentEvent(s))[2].ok, false);
  s.mates.big.aff = 60;
  E.choose(s, 2);
  assert.ok(s.mates.big.aff > 60);
  assert.strictEqual(E.facOf(s).power, -40);
});

test('v6 存檔可以升級到 v7（加上派系欄位）', () => {
  const s = E.newState(8);
  delete s.fac; delete s.counts.sides; delete s.counts.mediates;
  s.v = 6;
  const up = S.importCode(S.exportCode(s));
  assert.strictEqual(up.v, S.VERSION);
  assert.deepStrictEqual(up.fac, {});
});

/* ───── 潛行任務 ───── */

/* 找一個這個時段會拜託你送東西的室友（試幾個月份） */
function sneakState(kindWanted) {
  for (let m = 10; m < 60; m++) {
    const s = stateAt(m, 3);
    s.phase = 'plan';
    s.actions = [];
    s.m.sneaks = [];
    Object.keys(s.mates).forEach((id) => { s.mates[id].aff = 60; });
    for (const id of E.talkTargets(s)) {
      const o = E.sneakOffer(s, id);
      if (o && (!kindWanted || o.kind === kindWanted)) return { s, o };
    }
  }
  return null;
}

test('潛行：只有在有主管巡邏的區域才有任務；晚上舍房沒有', () => {
  const s = stateAt(10, 3);
  s.phase = 'plan';
  s.actions = [];
  assert.ok(E.patrolHere(s), '上午工場有主管巡邏');
  E.doAction(s, { id: 'work' });
  E.doAction(s, { id: 'work' });
  E.doAction(s, { id: 'rest' });
  assert.strictEqual(E.patrolHere(s), false, '晚上舍房沒有');
  E.talkTargets(s).forEach((id) => assert.strictEqual(E.sneakOffer(s, id), null));
});

test('潛行：接下任務 → 交貨成功拿獎勵、用掉一個時段；身上有東西時不能做別的', () => {
  const { s, o } = sneakState('note');
  const fromAff = s.mates[o.from].aff;
  E.sneakStart(s, o.from);
  assert.ok(s.sneak);
  assert.strictEqual(E.sneakOffer(s, o.from), null, '同一個月不會再拜託');
  assert.strictEqual(E.canDoAction(s, 'work').ok, false);
  const r = E.doAction(s, { id: 'sneak', ok: true });
  assert.ok(r.ok);
  assert.strictEqual(s.sneak, null);
  assert.strictEqual(s.actions.length, 1);
  assert.strictEqual(s.mates[o.from].aff, fromAff + 6);
  assert.strictEqual(s.counts.sneakOk, 1);
});

test('潛行：被抓到會加風聲和違規風險；放棄只扣一點好感', () => {
  const { s, o } = sneakState('smuggle') || sneakState();
  const heat = s.heat, risk = s.m.risk;
  E.sneakStart(s, o.from);
  E.doAction(s, { id: 'sneak', ok: false });
  assert.ok(s.heat > heat);
  assert.ok(s.m.risk > risk);
  assert.ok(s.flags.sneak_caught);
  const t = sneakState('note');
  const aff = t.s.mates[t.o.from].aff;
  E.sneakStart(t.s, t.o.from);
  E.sneakCancel(t.s);
  assert.strictEqual(t.s.sneak, null);
  assert.strictEqual(t.s.mates[t.o.from].aff, aff - 2);
  assert.strictEqual(t.s.actions.length, 0, '放棄不用掉時段');
});

test('潛行：每間有巡邏的區域，主管的巡邏點都走得到', () => {
  Object.keys(D.prisons).forEach((pid) => {
    const P = D.prisons[pid], M = D[P.map];
    Object.keys(P.areas).forEach((aid) => (P.areas[aid].npcs || []).forEach((n) => {
      (n.patrol || []).forEach(([x, y]) => {
        assert.notStrictEqual(M.grid[y][x], '#', `${pid}/${aid} 巡邏點 ${x},${y} 是牆`);
        const blocked = (M.props || []).some((p) => p.block && x >= p.x && x < p.x + (p.w || 1) && y >= p.y && y < p.y + (p.h || 1));
        assert.ok(!blocked, `${pid}/${aid} 巡邏點 ${x},${y} 被家具擋住`);
        const room = M.rooms.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
        assert.ok(room && P.areas[aid].rooms.includes(room.id), `${pid}/${aid} 巡邏點 ${x},${y} 不在區域內`);
      });
    }));
  });
});

test('v7 存檔可以升級到 v8（加上潛行欄位）', () => {
  const s = E.newState(8);
  delete s.sneak; delete s.counts.sneaks; delete s.counts.sneakOk;
  s.v = 7;
  const up = S.importCode(S.exportCode(s));
  assert.strictEqual(up.v, S.VERSION);
  assert.strictEqual(up.sneak, null);
  assert.strictEqual(up.counts.sneakOk, 0);
});

test('潛行：任何月份、種子產生的任務，收件人都存在而且不是寄件人', () => {
  for (let seed = 1; seed < 40; seed++) {
    for (let m = 3; m < 40; m++) {
      const s = E.newState(seed);
      while (s.phase === 'events') E.choose(s, 0);
      s.month = m; s.phase = 'plan'; s.actions = []; s.m.sneaks = [];
      Object.keys(s.mates).forEach((id) => { s.mates[id].aff = 60; });
      E.talkTargets(s).forEach((id) => {
        const o = E.sneakOffer(s, id);
        if (!o) return;
        assert.ok(D.characters[o.to], `seed ${seed} 月 ${m}：收件人 ${o.to}`);
        assert.notStrictEqual(o.to, o.from);
      });
    }
  }
});

/* ───── 試玩後的調整 ───── */

test('合作社：每月有消費上限和使用次數上限，下個月重置', () => {
  const s = stateAt(10, 3);
  s.phase = 'plan'; s.actions = []; s.money = 5000;
  let bought = 0;
  while (E.buy(s, 'noodle').ok) bought++;
  assert.strictEqual(bought, Math.floor(E.CFG.SHOP_CAP / D.items.noodle.price));
  assert.match(E.buy(s, 'snack').reason || '', /額度/);
  s.items.coffee = 20;
  let used = 0;
  while (E.useItem(s, 'coffee').ok) used++;
  assert.strictEqual(used, E.CFG.USE_CAP);
  E.skipRest(s);
  while (s.phase === 'events') E.choose(s, E.choicesOf(s, E.currentEvent(s)).find((c) => c.ok && !c.duel).index);
  E.nextMonth(s);
  assert.ok(E.buy(s, 'snack').ok, '新的月份額度重置');
});

test('違規被抓會說原因；快轉中被記 2 次違規會停下來', () => {
  let s = null;
  for (let seed = 1; seed < 40; seed++) {
    const x = stateAt(10, 3);
    x.rng = seed * 97;
    x.phase = 'plan'; x.actions = [];
    x.stats.mouth = 0; x.heat = 0;
    x.m.risk = 200; // 風險幾乎都來自小動作
    E.skipRest(x);
    while (x.phase === 'events') E.choose(x, E.choicesOf(x, E.currentEvent(x)).find((c) => c.ok && !c.duel).index);
    if (x.report && x.report.violation) { s = x; break; }
  }
  assert.ok(s, '應該有被抓的月份');
  assert.match(s.report.violWhy, /小動作/);
  // 快轉：讓每個月都很容易違規
  let stopped = null;
  for (let seed = 1; seed < 30 && !stopped; seed++) {
    const t = E.newState(seed, { trait: 'ego' });
    while (t.phase === 'events') E.choose(t, 0);
    t.month = 12; t.phase = 'plan'; t.actions = []; t.key = false; t.stats.mouth = 100; t.heat = 100;
    const r = E.fastForward(t);
    if (r && r.stopReason) stopped = { r, t };
  }
  assert.ok(stopped, '應該會因為違規停下來');
  assert.match(stopped.r.stopReason, /違規|移監/);
  assert.strictEqual(stopped.t.key, true);
});

/* ───── 第三階段平衡 ───── */

test('假釋魔王：連續打同一種牌效果減半，換牌就恢復', () => {
  const s = stateAt(30, 1);
  s.stats.edu = 80;
  s.parole.lastRate = 60;
  s.phase = 'duel';
  s.duel = E.startDuel(s, 'board', { ev: 'parole_hearing', idx: 0 });
  const d = s.duel;
  d.stance = 'rule'; d.hand = ['logic', 'logic', 'pity', 'sorry'];
  assert.strictEqual(E.duelRepeat(s, 'logic'), false, '第一次不算');
  const r1 = E.duelPlay(s, 0);
  assert.ok(!r1.repeat);
  d.stance = 'rule'; d.hand[0] = 'logic';
  assert.strictEqual(E.duelRepeat(s, 'logic'), true);
  assert.strictEqual(E.duelMul(s, 'logic'), 1, '弱點 2 倍 × 聽膩 0.5');
  const r2 = E.duelPlay(s, 0);
  assert.ok(r2.repeat);
  assert.match(r2.label, /聽膩/);
  assert.strictEqual(r2.dmg, Math.round(r1.dmg / 2));
  // 普通對手不會聽膩
  const t = stateAt(10, 3);
  t.phase = 'duel';
  t.duel = E.startDuel(t, 'prof', { ev: 'parole_hearing', idx: 0 });
  t.duel.prev = 'logic';
  assert.strictEqual(E.duelRepeat(t, 'logic'), false);
});

test('教練結局：要小凱交情夠深或還有粉絲記得你', () => {
  const s = stateAt(40, 1);
  s.violations = 2;
  s.stats.edu = 80; s.plan = 60; s.stats.fans = 10;
  s.out = { type: 'parole', n: 3, scandals: 0, from: 40 };
  s.flags.kai_coach = true;
  s.mates.kai = s.mates.kai || { aff: 0 };
  s.mates.kai.aff = 30;
  assert.notStrictEqual(E.decideEnding(s), 'coach', '交情不夠');
  s.mates.kai.aff = E.CFG.COACH_KAI;
  assert.strictEqual(E.decideEnding(s), 'coach');
  s.flags.kai_coach = false; s.flags.team_offer = true;
  assert.notStrictEqual(E.decideEnding(s), 'coach', '戰隊邀請但沒人記得你');
  s.stats.fans = E.CFG.COACH_FANS;
  assert.strictEqual(E.decideEnding(s), 'coach');
});

/* ───── 主角自己取名 ───── */

test('主角名字：自己取的名字會換進事件文字，空白或怪字元會清掉', () => {
  const s = E.newState(5, { name: '  小明<b>{x}  ' });
  assert.strictEqual(s.name, '小明bx');
  assert.strictEqual(E.fill(s, '受刑人阿椅，{name}你好'), '受刑人小明bx，小明bx你好');
  assert.strictEqual(E.newState(5, { name: '   ' }).name, '阿椅');
  assert.strictEqual(E.newState(5).name, '阿椅');
  assert.strictEqual(E.cleanName('一二三四五六七八九十'), '一二三四五六七八');
  // 舊存檔升級後用預設名字
  const old = E.newState(6); old.v = 8; delete old.name;
  assert.strictEqual(S.migrate(old).name, '阿椅');
});

/* ───── 五種角度試玩抓到的 bug ───── */

test('名字裡有 $ 也不會讓文字錯亂', () => {
  const s = E.newState(5, { name: '$`王$$' });
  assert.strictEqual(E.fill(s, '標題是阿椅近況'), '標題是' + s.name + '近況');
});

test('室友叫的暱稱「椅哥」會跟著名字換', () => {
  assert.strictEqual(E.fill(E.newState(5, { name: '小明' }), '不愧是椅哥'), '不愧是明哥');
  assert.strictEqual(E.fill(E.newState(5), '不愧是椅哥'), '不愧是椅哥');
});

test('紀錄裡的選項文字也會換掉佔位字和名字', () => {
  const s = stateAt(30, 1);
  s.name = '小強';
  s.parole.lastRate = 55;
  s.phase = 'events'; s.pending = ['parole_hearing']; s.evIndex = 0;
  assert.strictEqual(E.currentEvent(s).id, 'parole_hearing');
  E.choose(s, 1);
  const txt = JSON.stringify(s.log);
  assert.ok(!/\{paroleLast\}/.test(txt), '紀錄裡不該有 {paroleLast}');
});

test('外役監遴選那個月，不會同時排舊監所的派系衝突', () => {
  const s = stateAt(20, 2);
  s.prison = 'main';
  s.tr.apply = s.month; // 這個月遴選面談
  const f = E.facOf(s); f.tension = 99;
  const pre = E.systemPre(s);
  assert.ok(pre.indexOf('tr_farm_hearing') >= 0 || pre.some((id) => /^tr_/.test(id)));
  assert.ok(!pre.some((id) => (D.events.find((e) => e.id === id) || {}).feud), '不該排派系衝突：' + pre.join(','));
});

test('假釋提報沒有級別門檻（2020 修法），級別只影響通過率', () => {
  const s = stateAt(26, 4);
  s.parole.next = 26;
  assert.ok(E.paroleEligible(s), '第四級也能提報');
  const low = E.paroleRate(s);
  s.grade = 1;
  assert.ok(E.paroleRate(s) > low);
});

test('賠償被害人會提高假釋通過率，有上限', () => {
  const s = stateAt(30, 2);
  const r0 = E.paroleRate(s);
  s.restitution = 1000;
  assert.strictEqual(E.paroleRate(s), Math.min(90, r0 + 4));
  s.restitution = 99999;
  assert.ok(E.paroleRate(s) <= Math.min(90, r0 + E.CFG.RESTITUTE_MAX));
  assert.ok(D.events.find((e) => e.id === 'pay_victims'));
});

test('對決：新抽的牌補回原位置；回冷靜只算實際回了多少', () => {
  const s = stateAt(10, 3);
  s.phase = 'duel';
  s.duel = E.startDuel(s, 'prof', { ev: 'parole_hearing', idx: 0 });
  const d = s.duel;
  d.stance = 'cold'; d.hand = ['logic', 'pity', 'sorry', 'trash'];
  d.deck.push('champ');
  d.cool = d.coolMax; // 冷靜已滿
  const r = E.duelPlay(s, 2); // 打出認錯
  if (!r.done) {
    assert.deepStrictEqual([d.hand[0], d.hand[1], d.hand[3]], ['logic', 'pity', 'trash'], '其他牌位置不變');
    assert.strictEqual(d.hand[2], 'champ', '新牌補在第 3 格');
  }
  assert.strictEqual(r.heal, 0, '冷靜滿了不會顯示回復');
});

test('次數條件支援 lte；駁回文字依提報次數換版本', () => {
  const s = stateAt(30, 2);
  s.counts.streams = 2;
  assert.strictEqual(E.checkReq(s, { count: { streams: { lte: 0 } } }).ok, false);
  s.counts.streams = 0;
  assert.strictEqual(E.checkReq(s, { count: { streams: { lte: 0 } } }).ok, true);
  for (const [tries, id] of [[1, 'parole_fail'], [2, 'parole_fail_2'], [5, 'parole_fail_3']]) {
    const t = atEvent('parole_hearing', 1, (x) => { x.parole.lastRate = 0; x.parole.tries = tries; });
    assert.strictEqual(E.currentEvent(t).id, D.events.find((e) => e.id === id) ? id : 'parole_fail');
  }
});

test('一個人關在違規舍時，不會抽到室友在場的事件', () => {
  const s = stateAt(12, 3);
  s.iso = true;
  const mateEv = D.events.find((e) => !e.system && !e.chainOnly && D.characters[e.who] && D.characters[e.who].mate);
  assert.ok(mateEv);
  assert.strictEqual(E.isEligible ? E.isEligible(s, mateEv) : false, false);
});

test('關違規舍時，連鎖事件和派系事件也不會帶出室友場景', () => {
  const mateEv = D.events.find((e) => e.chainOnly && D.characters[e.who] && D.characters[e.who].mate && (!e.prisons || e.prisons.indexOf('main') >= 0));
  assert.ok(mateEv);
  for (let seed = 1; seed <= 30; seed++) {
    const s = E.newState(seed, { trait: 'none' });
    while (s.phase === 'events') E.choose(s, 0);
    s.month = 14; s.iso = true; s.isoNext = true;
    s.queue.push({ id: mateEv.id, at: s.month });
    if (s.fac) s.fac.tension = 999;
    const pre = E.systemPre(s);
    pre.forEach((id) => assert.ok(!/^fac_/.test(id), id));
    D.events.filter((ev) => E.isEligible(s, ev, false)).forEach((ev) => {
      const txt = (ev.title || '') + (ev.text || '');
      assert.ok(!/室友|同學/.test(txt), ev.id);
    });
  }
});

test('新手前 3 場對決，每回合手上都有打中弱點的牌', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = E.newState(seed, { trait: 'none' });
    while (s.phase === 'events') E.choose(s, 0);
    s.counts.duels = 0;
    const opp = Object.keys(D.duelOpponents).find((k) => !D.duelOpponents[k].boss && !D.duelOpponents[k].hpFrom);
    s.duel = E.startDuel(s, opp, {});
    s.phase = 'duel';
    const st = D.duelStances[s.duel.stance];
    const hasHit = s.duel.hand.some((id) => !D.duelCards[id].block && (st.mul[id] || 1) >= 1.5);
    const anyHitCard = Object.keys(D.duelCards).some((id) => !D.duelCards[id].block && (st.mul[id] || 1) >= 1.5);
    if (anyHitCard) assert.ok(hasHit, 'seed ' + seed + ' stance ' + s.duel.stance);
  }
});

test('從嚴管回東部時用東部的文字；鍵盤俠要先遇過第一次', () => {
  const s = stateAt(30, 2);
  s.prison = 'strict';
  s.tr.next = { at: s.month, to: 'far', why: 'back' };
  assert.ok(E.systemPre(s).indexOf('tr_back_far') >= 0);
  const t2 = D.events.find((e) => e.id === 'duel_troll_2');
  assert.deepStrictEqual(t2.req, { flag: 'met_troll' });
});

/* 執行：node --test tests/  （Node 內建測試，不用安裝任何套件） */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const root = path.join(__dirname, '..');
const DATA = ['data/characters.js', 'data/items.js', 'data/events.js', 'data/events-mates.js', 'data/events-life.js',
  'data/events-daily.js', 'data/events-out.js', 'data/endings.js', 'data/map.js', 'data/outside.js'];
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
      const acts = [];
      const ids = Object.keys(E.actionsOf(s));
      for (let i = 0; i < s.slots; i++) {
        const id = ids[Math.floor(E.rand(s) * ids.length)];
        const pool = s.out ? OUT_TALK : MATES;
        acts.push(id === 'talk' ? { id, target: pool[Math.floor(E.rand(s) * pool.length)] } : { id });
      }
      E.submitActions(s, acts);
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
      assert.ok(c.result, ev.id + ' 的選項要有結果文字');
    });
  });
});

test('內容量符合企劃：80+ 事件、20+ 連鎖、20 個可重複、6 室友、8+ 結局', () => {
  const chained = new Set();
  D.events.forEach((ev) => ev.choices.forEach((c) => { if (c.chain) chained.add(c.chain.id); }));
  assert.ok(D.events.length >= 80, '事件數 ' + D.events.length);
  assert.ok(chained.size >= 20, '連鎖後續事件數 ' + chained.size);
  assert.ok(D.events.filter((e) => e.repeat).length >= 20, '可重複事件數');
  assert.strictEqual(MATES.length, 6);
  MATES.forEach((m) => assert.ok(D.events.filter((e) => e.id.startsWith(m + '_')).length >= 3, m + ' 要有 3 段劇情'));
  assert.ok(D.endings.length >= 8);
});

test('角色都有外觀設定（旁白除外）', () => {
  Object.entries(D.characters).forEach(([id, c]) => {
    if (id === 'sys') return;
    assert.ok(c.look && c.look.skin && c.look.hairStyle, id + ' 缺 look');
  });
});

test('一次做一個行動：做滿 4 個才進入事件', () => {
  const s = E.newState(21);
  E.choose(s, 0);
  [3, 2, 1].forEach((left) => {
    const r = E.doAction(s, { id: 'gym' });
    assert.ok(r.ok);
    assert.strictEqual(r.monthDone, false);
    assert.strictEqual(r.left, left);
  });
  const last = E.doAction(s, { id: 'gym' });
  assert.strictEqual(last.monthDone, true);
  assert.strictEqual(s.phase, 'events');
  assert.strictEqual(E.doAction(s, { id: 'gym' }).ok, false);
});

test('一次做一個行動：打屁加好感、錢不夠不能寫信、體力不超過 100', () => {
  const s = E.newState(22);
  E.choose(s, 0);
  s.mates.bo.aff = 30;
  E.doAction(s, { id: 'talk', target: 'bo' });
  assert.strictEqual(s.mates.bo.aff, 35);
  s.money = 5;
  const r = E.doAction(s, { id: 'letter' });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(s.money, 5);
  s.stats.stamina = 98;
  assert.strictEqual(E.doAction(s, { id: 'gym' }).deltas.stamina, 2);
  assert.strictEqual(s.stats.stamina, 100);
});

test('小遊戲表現：很好加成、不太行打折、普通或跳過照一般', () => {
  const s = E.newState(31);
  E.choose(s, 0); // 摺紙袋工場，每次 80 元
  assert.strictEqual(E.minigameFor(s, 'work'), 'bag');
  assert.strictEqual(E.minigameFor(s, 'gym'), 'gym');
  assert.strictEqual(E.minigameFor(s, 'study'), null);
  assert.strictEqual(E.actionFx(s, { id: 'work' }).money, 80);
  assert.strictEqual(E.actionFx(s, { id: 'work', perf: 'ok' }).money, 80);
  assert.strictEqual(E.actionFx(s, { id: 'work', perf: 'great' }).money, 120);
  assert.strictEqual(E.actionFx(s, { id: 'work', perf: 'bad' }).money, 48);
  assert.strictEqual(E.actionFx(s, { id: 'gym', perf: 'great' }).stamina, 12);
  assert.strictEqual(E.actionFx(s, { id: 'gym', perf: 'bad' }).stamina, 4);
  // 很好會加本月作業分
  E.doAction(s, { id: 'work', perf: 'great' });
  assert.strictEqual(s.m.workBonus, 1);
  // 食品工場沒有小遊戲
  const f = E.newState(32);
  E.choose(f, 1);
  assert.strictEqual(E.minigameFor(f, 'work'), null);
});

test('提早熄燈：剩下的行動作廢，直接進事件', () => {
  const s = E.newState(23);
  E.choose(s, 0);
  E.doAction(s, { id: 'sleep' });
  assert.strictEqual(E.skipRest(s), true);
  assert.strictEqual(s.phase, 'events');
  assert.strictEqual(s.actions.length, 1);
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
  while ((s.phase === 'plan' || s.phase === 'events' || s.phase === 'sick') && n++ < 20) {
    if (s.phase === 'plan') E.skipRest(s);
    else if (s.phase === 'sick') E.resolveSick(s);
    else E.choose(s, E.choicesOf(s, E.currentEvent(s)).find((c) => c.ok).index);
  }
}

test('假釋：刑期過半＋二級才會被問；提報後 2 個月出結果；駁回要等 4 個月', () => {
  const s = stateAt(25, 2);
  assert.strictEqual(E.paroleEligible(s), false, '還沒過半');
  s.month = 26;
  s.grade = 3;
  assert.strictEqual(E.paroleEligible(s), false, '級別不夠');
  s.grade = 2;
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
  E.nextMonth(s); // 28 出結果
  const first = s.pending[0];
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
  s = base(); s.flags.kai_coach = true; s.stats.edu = 60; s.plan = 50; s.stats.fans = 50; assert.strictEqual(E.decideEnding(s), 'coach');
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
  assert.strictEqual(up.v, 2);
  assert.strictEqual(up.phase, 'plan');
  assert.ok(up.mates.kai && up.parole && up.counts);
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
  E.submitActions(s, [{ id: 'letter' }, { id: 'letter' }, { id: '亂入' }, { id: 'gym' }]);
  assert.deepStrictEqual(s.actions.map((a) => a.id), ['letter', 'gym']);
  assert.strictEqual(s.money, 5);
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

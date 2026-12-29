/* 執行：node --test tests/  （Node 內建測試，不用安裝任何套件） */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const root = path.join(__dirname, '..');
['data/characters.js', 'data/items.js', 'data/events.js', 'data/endings.js', 'js/engine.js', 'js/save.js']
  .forEach((f) => require(path.join(root, f)));
const D = globalThis.GAME_DATA;
const E = globalThis.Engine;
const S = globalThis.Save;

const ACTS = Object.keys(D.actions);

/* 用隨機策略玩到體驗版結束，回傳最終狀態 */
function playRandom(seed) {
  const s = E.newState(seed);
  let guard = 0;
  while (s.phase !== 'demoEnd' && guard++ < 500) {
    if (s.phase === 'plan') {
      const acts = [];
      for (let i = 0; i < s.slots; i++) {
        const id = ACTS[Math.floor(E.rand(s) * ACTS.length)];
        acts.push(id === 'talk' ? { id, target: E.rand(s) < 0.5 ? 'lao' : 'bo' } : { id });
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
    }
  }
  assert.strictEqual(s.phase, 'demoEnd', '應該要玩到體驗版結束');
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
      if (c.chain) assert.ok(ids.has(c.chain.id) || D.events.some((e) => e.id === c.chain.id), ev.id + ' 連鎖到不存在的事件 ' + c.chain.id);
      if (c.setWorkshop) assert.ok(D.workshops[c.setWorkshop]);
    });
  });
  assert.ok(D.events.length >= 10, '第一階段至少 10 個事件');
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

test('隨機玩 500 輪前 6 個月都不出錯，數值都在 0～100', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const s = playRandom(seed);
    E.CFG.STAT_KEYS.forEach((k) => assert.ok(s.stats[k] >= 0 && s.stats[k] <= 100, k + '=' + s.stats[k]));
    assert.ok(s.money >= 0);
    assert.ok(s.workshop);
  }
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
  assert.match(code, /^DHDM1\./);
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

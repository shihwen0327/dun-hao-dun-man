/*
 * 自動模擬：node tools/sim.js [策略] [輪數]
 *   策略：random（亂玩）、good（乖寶寶）、mouth（嘴砲），不寫就三種都跑
 * 平淡月份一律照作息方針快轉（跟玩家按「快轉」一樣），關鍵月份依策略親手玩。
 * 輸出：結局分布、平均出獄月份、親手玩的月份數、病舍次數、移監次數。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
// 照 index.html 的順序載入資料與引擎（不載入畫面相關的檔案）
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1])
  .filter((f) => f.startsWith('data/') || f === 'js/engine.js');
files.forEach((f) => require(path.join(root, f)));
const D = globalThis.GAME_DATA;
const E = globalThis.Engine;
// 調參用：SIM_CFG='{"FAC_DRIFT":20}' node tools/sim.js
if (process.env.SIM_CFG) Object.assign(E.CFG, JSON.parse(process.env.SIM_CFG));
// 調資料用：SIM_DATA='{"duelOpponents":{"board":{"hp":190}}}' node tools/sim.js（深層合併進 GAME_DATA）
function merge(a, b) { Object.keys(b).forEach((k) => { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) merge(a[k], b[k]); else a[k] = b[k]; }); }
if (process.env.SIM_DATA) merge(D, JSON.parse(process.env.SIM_DATA));

const STRATS = {
  random: { policy: ['steady', 'social', 'health', 'comeback'] },
  good: { policy: ['steady'] },
  mouth: { policy: ['social'] }
};

function pickAction(s, strat) {
  const slot = E.slotNow(s);
  let ids = slot ? slot.acts.slice() : Object.keys(E.actionsOf(s));
  const mates = E.talkTargets(s);
  if (!mates.length) ids = ids.filter((x) => x !== 'talk');
  const offers = !s.out && E.brokerHere(s) ? E.marketOffers(s).filter((o) => o.ok) : [];
  if (!offers.length || strat === 'good') ids = ids.filter((x) => x !== 'deal');
  const r = () => E.rand(s);
  if (strat === 'good' && !s.out) {
    if (s.stats.stamina < 30 || s.stats.mood < 30) ids = ids.filter((x) => ['sleep', 'gym', 'rest'].includes(x)).concat(ids).slice(0, 1);
    else ids = ['work', 'study', 'gym', 'plan', 'rest', 'sleep'].filter((x) => ids.includes(x)).slice(0, 1);
  } else if (strat === 'good' && s.out) {
    ids = ['job', 'study', 'plan', 'talk', 'rest', 'sleep'].filter((x) => ids.includes(x)).slice(0, 2);
  } else if (strat === 'mouth') {
    const pref = ids.filter((x) => ['talk', 'stream', 'slack', 'letter', 'deal'].includes(x));
    if (pref.length && r() < 0.75) ids = pref;
  }
  const id = ids[Math.floor(r() * ids.length)];
  if (id === 'deal') {
    // 嘴砲派愛接「代言」、有債先還；其他隨便挑
    const pick = offers.find((o) => o.id === 'repay') || (strat === 'mouth' && offers.find((o) => o.id === 'hype')) || offers[Math.floor(r() * offers.length)];
    return { id, target: E.brokerOf(s), deal: pick.id };
  }
  return id === 'talk' ? { id, target: mates[Math.floor(r() * mates.length)] } : { id };
}

function pickChoice(s, ev, strat) {
  const ok = E.choicesOf(s, ev).filter((c) => c.ok);
  const raw = ev.choices;
  const score = (c) => {
    const ch = raw[c.index];
    const fx = ch.fx || {};
    if (strat === 'good') return (fx.edu || 0) + (fx.social || 0) * 0.5 - (fx.viol || 0) * 20 - (fx.risk || 0) * 2 + (ch.parole === 'submit' ? 50 : 0) + (ch.transfer === 'farm_apply' ? 50 : 0);
    if (strat === 'mouth') return (fx.mouth || 0) + (fx.fans || 0) + (ch.req && ch.req.stat && ch.req.stat.mouth ? 10 : 0) + E.rand(s) * 4;
    return E.rand(s);
  };
  ok.sort((a, b) => score(b) - score(a));
  return ok[0].index;
}

/* 對決出牌：乖寶寶看態度挑最有效的牌、嘴砲派愛耍賤、亂玩就亂出 */
function pickCard(s, strat) {
  const d = s.duel, st = D.duelStances[d.stance];
  if (strat === 'random') return Math.floor(E.rand(s) * d.hand.length);
  let best = 0, bv = -1e9;
  d.hand.forEach((id, i) => {
    const c = D.duelCards[id], mul = c.block ? 1 : E.duelMul(s, id);
    let v = E.cardPower(s, id) * mul;
    if (mul === 0) v = -50;
    if (c.heal && d.cool < d.coolMax * 0.45) v += 30;
    if (c.block) v = Math.max(d.cool < 15 ? 30 : 5, 0);
    if (strat === 'mouth' && id === 'trash') v += 15;
    if (v > bv) { bv = v; best = i; }
  });
  return best;
}

function play(seed, strat) {
  const traits = (D.traits || []).map((t) => t.id);
  const s = E.newState(seed, { trait: traits[seed % traits.length] });
  const pols = STRATS[strat].policy;
  let played = 0, lastPlayed = 0, guard = 0;
  while (s.phase !== 'ending' && guard++ < 3000) {
    if (s.phase === 'plan') {
      if (!s.key && !s.out) { E.setPolicy(s, pols[Math.floor(E.rand(s) * pols.length)]); E.fastForward(s); continue; }
      if (lastPlayed !== s.month) { played++; lastPlayed = s.month; }
      // 潛行任務：有人拜託就有機會接；成功率依玩法（模擬手動躲視線）
      const SNEAK = { random: [0.3, 0.55], good: [0.15, 0.85], mouth: [0.5, 0.65] }[strat];
      const giver = !s.out && E.talkTargets(s).find((id) => E.sneakOffer(s, id));
      if (giver && E.rand(s) < SNEAK[0]) { E.sneakStart(s, giver); E.doAction(s, { id: 'sneak', ok: E.rand(s) < SNEAK[1] }); continue; }
      const r = E.doAction(s, pickAction(s, strat));
      if (!r.ok) E.skipRest(s);
    } else if (s.phase === 'sick') {
      if (lastPlayed !== s.month) { played++; lastPlayed = s.month; }
      E.resolveSick(s);
    } else if (s.phase === 'events') {
      if (lastPlayed !== s.month) { played++; lastPlayed = s.month; }
      E.choose(s, pickChoice(s, E.currentEvent(s), strat));
    } else if (s.phase === 'summary') {
      const f = s.report && s.report.fac;
      if (f) { s._facM = (s._facM || 0) + 1; if (f.standing === 'protected') s._prot = (s._prot || 0) + 1; if (f.standing === 'shunned') s._shun = (s._shun || 0) + 1; }
      E.nextMonth(s);
    }
    else if (s.phase === 'duel') {
      const d = s.duel;
      if (d.opp === 'board' && !d._seen) { d._seen = true; s._bossTry = (s._bossTry || 0) + 1; }
      const r = E.duelPlay(s, pickCard(s, strat));
      if (r.done && d.opp === 'board' && r.win) s._bossWin = (s._bossWin || 0) + 1;
    }
  }
  return { s, played };
}

function run(strat, n) {
  const ends = {}, sum = { out: 0, played: 0, sick: 0, tr: 0, parole: 0, events: 0, duels: 0, wins: 0, boss: 0, deals: 0, raids: 0, viol: 0, sides: 0, med: 0, prot: 0, shun: 0, facM: 0, sn: 0, snOk: 0, bossTry: 0, bossWin: 0 };
  for (let i = 0; i < n; i++) {
    const { s, played } = play(1000 + i * 7919, strat);
    ends[s.ending] = (ends[s.ending] || 0) + 1;
    sum.out += s.out.from; sum.played += played; sum.sick += s.sickCount; sum.tr += s.tr.history.length;
    sum.events += Object.keys(s.seen).length;
    if (s.out.type === 'parole') sum.parole++;
    sum.sn += s.counts.sneaks || 0; sum.snOk += s.counts.sneakOk || 0;
    sum.sides += s.counts.sides || 0; sum.med += s.counts.mediates || 0;
    sum.prot += s._prot || 0; sum.shun += s._shun || 0; sum.facM += s._facM || 0;
    sum.deals += s.counts.deals || 0; sum.raids += s.flags.raided ? 1 : 0; sum.viol += s.violations;
    sum.bossTry += s._bossTry || 0; sum.bossWin += s._bossWin || 0;
    sum.duels += s.counts.duels || 0; sum.wins += s.counts.duelWins || 0; if (s.flags.boss_win) sum.boss++;
  }
  return { strat, n, ends, avgOut: sum.out / n, avgPlayed: sum.played / n, avgSick: sum.sick / n, avgTr: sum.tr / n, parole: sum.parole / n, avgEvents: sum.events / n, duels: sum.duels / n, winPct: sum.duels ? sum.wins / sum.duels : 0, boss: sum.boss / n, deals: sum.deals / n, sn: sum.sn / n, snOk: sum.snOk / n, sides: sum.sides / n, med: sum.med / n, prot: sum.prot / Math.max(1, sum.facM), shun: sum.shun / Math.max(1, sum.facM), raids: sum.raids / n, viol: sum.viol / n, bossTry: sum.bossTry / n, bossPct: sum.bossTry ? sum.bossWin / sum.bossTry : 0 };
}

const args = process.argv.slice(2);
const strats = args[0] && STRATS[args[0]] ? [args[0]] : Object.keys(STRATS);
const n = +(args[1] || args[0]) || 1000;
const all = {};
let total = 0;
strats.forEach((st) => {
  const r = run(st, n);
  total += n;
  Object.keys(r.ends).forEach((k) => { all[k] = (all[k] || 0) + r.ends[k]; });
  const dist = Object.entries(r.ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v * 100 / n).toFixed(1) + '%').join('、');
  console.log(`【${st}】${n} 輪｜出獄平均第 ${r.avgOut.toFixed(1)} 月｜假釋 ${(r.parole * 100).toFixed(0)}%｜親手玩 ${r.avgPlayed.toFixed(1)} 個月｜看過事件 ${r.avgEvents.toFixed(0)} 個｜病舍 ${r.avgSick.toFixed(2)} 次｜移監 ${r.avgTr.toFixed(2)} 次｜對決 ${r.duels.toFixed(1)} 場、勝率 ${(r.winPct * 100).toFixed(0)}%、假釋魔王 ${r.bossTry.toFixed(2)} 次（勝率 ${(r.bossPct * 100).toFixed(0)}%）｜黑市交易 ${r.deals.toFixed(1)} 次、被搜房 ${(r.raids * 100).toFixed(0)}%、違規 ${r.viol.toFixed(1)} 次｜選邊 ${r.sides.toFixed(1)} 次、調停成功 ${r.med.toFixed(1)} 次、有人罩 ${(r.prot * 100).toFixed(0)}%／被排擠 ${(r.shun * 100).toFixed(0)}% 的月份｜潛行 ${r.sn.toFixed(1)} 次（成功 ${r.snOk.toFixed(1)}）`);
  console.log('  ' + dist);
});
if (strats.length > 1) {
  const dist = Object.entries(all).sort((a, b) => b[1] - a[1]);
  console.log('【合計】' + dist.map(([k, v]) => k + ' ' + (v * 100 / total).toFixed(1) + '%').join('、'));
  const over = dist.filter(([, v]) => v / total > 0.4);
  console.log(over.length ? '⚠ 超過 40%：' + over.map(([k]) => k).join('、') : '✔ 沒有結局超過 40%');
}

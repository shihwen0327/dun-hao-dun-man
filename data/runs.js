/*
 * 每一局的變化：開局特質、平淡月份的作息方針
 *
 * traits：開新局時從「已解鎖」的特質裡隨機抽 3 張，玩家挑 1 張
 *   fx      開局數值加減（money、plan 也可以）
 *   mods    整局有效的修正：
 *             risk        每月違規機率加減（%）
 *             workPay     每次作業多拿的勞作金
 *             fansDecay   粉絲每月自然流失加減（正數＝流失比較少）
 *             staminaDecay 體力每月自然流失加減
 *             visitMul    會客、回信事件出現倍率
 *             heatMul     私下交易增加的風聲倍率
 *             feudCool    派系調停對決的冷靜加成
 *             vision      主管視線長度加減（格）；meterMul 被盯量表上升倍率
 *   unlock  解鎖條件（沒寫＝一開始就有）：
 *             { runs: n } 玩過 n 輪、{ ending: id } 拿過某結局、{ ach: id } 拿過某成就
 *
 * policies：沒事發生的月份自動快轉時，每個時段照什麼優先順序做事
 *   slot 代號對應 data/prisons.js 作息表的 id；排在前面、這個時段能做的就先做
 *   talk 會自動找身邊好感最低（還沒到 60）的室友聊
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.traits = [
    { id: 'ego', name: '自尊心爆表', desc: '嘴砲 +10、人際 −5。冠軍的嘴，關不住（嘴越賤越容易被記違規，進階玩家用）。', fx: { mouth: 10, social: -5 } },
    { id: 'hands', name: '職業級手速', desc: '每次作業多拿 20 元。摺紙袋也有 APM。', fx: {}, mods: { workPay: 20 } },
    { id: 'mama', name: '媽媽的孩子', desc: '心情 +5，會客和回信多一半。', fx: { mood: 5 }, mods: { visitMul: 1.5 } },
    { id: 'reader', name: '書蟲覺醒', desc: '教化 +15、嘴砲 −10。進來才發現自己會看書。', fx: { edu: 15, mouth: -10 }, unlock: { runs: 1 } },
    { id: 'gymrat', name: '健身狂', desc: '體力 +20，體力每月少掉 2 點。', fx: { stamina: 20 }, mods: { staminaDecay: 2 }, unlock: { ach: 'sick' } },
    { id: 'savings', name: '偷存的私房錢', desc: '開局勞作金 +300 元（合法保管金，請放心）。', fx: { money: 300 }, unlock: { ending: 'office' } },
    { id: 'fanclub', name: '鐵粉後援會', desc: '粉絲 +10，粉絲每月少流失 2 點。', fx: { fans: 10 }, mods: { fansDecay: 2 }, unlock: { ach: 'scandal' } },
    { id: 'lowkey', name: '低調做人', desc: '嘴砲 −20，違規機率每月 −2%。', fx: { mouth: -20 }, mods: { risk: -2 }, unlock: { ach: 'parole_ok' } },
    { id: 'hothead', name: '火爆浪子', desc: '嘴砲 +15、體力 +10，違規機率每月 +3%。', fx: { mouth: 15, stamina: 10 }, mods: { risk: 3 }, unlock: { ach: 'first_viol' } },
    { id: 'merchant', name: '天生生意人', desc: '開局多 3 包泡麵，私下交易的風聲少三成。', fx: { noodle: 3 }, mods: { heatMul: 0.7 }, unlock: { ach: 'tycoon' } },
    { id: 'mediator', name: '和事佬', desc: '調停派系衝突的對決，冷靜 +15。', mods: { feudCool: 15 }, unlock: { ach: 'peacemaker' } },
    { id: 'shadow', name: '影子', desc: '存在感很低：主管的視線短一格，被盯的速度慢兩成。', mods: { vision: -1, meterMul: 0.8 }, unlock: { ach: 'ghost' } },
    { id: 'planner', name: '企劃魂', desc: '企劃 +20。腦中已經有出獄首播的開場白。', fx: { plan: 20 }, unlock: { ending: 'king' } }
  ];

  D.policies = {
    steady: {
      name: '認真改過', icon: '📚', desc: '上工認真做、晚上讀書。教化穩定上升，累進升級快。',
      slots: { am: ['work'], pm: ['work'], out: ['rest', 'gym'], night: ['study', 'sleep'] }
    },
    social: {
      name: '廣結善緣', icon: '💬', desc: '放封和晚上都找室友聊。人際和好感上升，但聊多了容易被記（其他方針比較低調，嘴砲惹事的機會減半）。',
      slots: { am: ['work'], pm: ['work'], out: ['talk', 'gym'], night: ['talk', 'sleep'] }
    },
    health: {
      name: '養生保命', icon: '🏀', desc: '放封運動、晚上早睡。體力心情穩，但教化長得慢。',
      slots: { am: ['work'], pm: ['work'], out: ['gym', 'rest'], night: ['sleep'] }
    },
    comeback: {
      name: '準備復出', icon: '📝', desc: '晚上寫企劃、寫信給粉絲。粉絲掉得少，出獄後比較好復出。',
      slots: { am: ['work'], pm: ['work'], out: ['rest', 'plan'], night: ['plan', 'letter', 'sleep'] },
      rotate: ['night'] // 單數月寫企劃、雙數月寫信
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

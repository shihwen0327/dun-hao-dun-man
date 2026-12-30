/* 合作社商品、工場、行動定義 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  // 合作社：price 價格（元），fx 使用效果
  D.items = {
    noodle: { name: '泡麵', price: 30, fx: { mood: 4, stamina: 2 }, desc: '監所硬通貨。阿伯說可以變米其林。' },
    snack: { name: '科學麵', price: 12, fx: { mood: 2 }, desc: '捏碎、撒粉、搖一搖，童年回來了。' },
    coffee: { name: '咖啡包', price: 20, fx: { stamina: 5, mood: 1 }, desc: '三合一，糖比咖啡多。' },
    cookie: { name: '餅乾', price: 25, fx: { social: 3, mood: 1 }, desc: '分給室友的外交籌碼。' },
    soap: { name: '沐浴乳', price: 60, fx: { mood: 3, social: 1 }, desc: '香香的，室友比較願意靠近你。' },
    paper: { name: '信紙', price: 15, fx: { plan: 3 }, desc: '好紙寫好企劃（本人說的）。' }
  };

  // 工場：pay 每次勞作金，stamina 每次體力消耗
  D.workshops = {
    bag: { name: '摺紙袋工場', pay: 80, stamina: -5, extra: {}, desc: '最輕鬆，但會摺到懷疑人生。' },
    food: { name: '食品工場', pay: 130, stamina: -8, extra: {}, desc: '錢最多，誘惑也最多。' },
    laundry: { name: '洗衣工場', pay: 110, stamina: -10, extra: { social: 1 }, desc: '八卦集散地，最累。' },
    cellbag: { name: '舍房作業（摺紙袋）', pay: 60, stamina: -4, extra: { mood: -1 }, desc: '嚴管區不出工場，在舍房裡摺。' },
    farm: { name: '外役監農場', pay: 120, stamina: -8, extra: { mood: 2 }, desc: '曬太陽、種菜，累但心情好。' }
  };

  // 小遊戲：哪些行動有小遊戲（工場作業依工場決定），以及表現好壞對效果的影響
  // moneyMul＝勞作金倍率；其他鍵直接加到效果上（work＝本月作業分加成）
  D.minigames = {
    byAction: { gym: 'gym' },
    byWorkshop: { bag: 'bag', laundry: 'laundry', cellbag: 'bag' }, // 食品工場暫時沒有小遊戲
    perf: {
      // 表現差不會比跳過更糟（只少一點心情），表現好有明顯加成：鼓勵玩小遊戲
      work: { great: { moneyMul: 1.5, work: 1, mood: 2 }, bad: { mood: -1 } },
      gym: { great: { stamina: 4, mood: 3 }, bad: { mood: -1 } }
    },
    label: { great: '很好', ok: '普通', bad: '不太行' }
  };

  // 行動：fx 為固定效果；工場作業另外依工場計算
  D.actions = {
    work: { name: '工場作業', icon: '🧺', hint: '體力−・教化＋・賺勞作金', fx: { mood: -2, social: 1, edu: 2 } },
    study: { name: '讀書進修', icon: '📚', hint: '教化＋・嘴砲−', fx: { stamina: -2, mood: -3, edu: 3, mouth: -2 } },
    gym: { name: '運動', icon: '🏀', hint: '體力＋・心情＋', fx: { stamina: 8, mood: 3, social: 1 } },
    talk: { name: '跟室友打屁', icon: '💬', hint: '心情＋・人際＋・嘴砲＋（有風險）', fx: { stamina: -1, mood: 5, social: 4, mouth: 3 }, needTarget: true },
    letter: { name: '寫信', icon: '✉️', hint: '粉絲＋（郵票 10 元）', fx: { mood: 2, edu: 1, mouth: 1, fans: 4, money: -10 }, cost: 10 },
    sleep: { name: '睡覺擺爛', icon: '😴', hint: '體力＋＋・心情＋・教化−', fx: { stamina: 12, mood: 6, social: -1, edu: -2 } },
    slack: { name: '摸魚', icon: '🐟', hint: '體力＋・教化−・可能被記（作業分沒了）', fx: { stamina: 3, mood: 2, edu: -1, risk: 4 } },
    rest: { name: '散步發呆', icon: '🚶', hint: '體力＋・心情＋（安全）', fx: { stamina: 3, mood: 3 } },
    plan: { name: '寫復出企劃', icon: '📝', hint: '企劃＋（假釋要看）', fx: { stamina: -2, mood: -1, mouth: 1, fans: 1, plan: 8 } }
  };
})(typeof window !== 'undefined' ? window : globalThis);

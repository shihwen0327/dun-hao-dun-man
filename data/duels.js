/*
 * 嘴砲對決：出牌式口舌交鋒（規則在 js/engine.js 的 startDuel / duelPlay）
 *
 * 流程：每回合對手會擺出一種「態度」，你從手上 4 張牌挑 1 張打出去。
 *   打中對方弱點，傷害加倍；打錯會沒效果，甚至反效果（自己的「冷靜」被扣）。
 *   對手的「氣勢」歸零你就贏；你的「冷靜」歸零、或回合用完就輸。
 *
 * duelCards：牌
 *   stat / per  傷害＝base ＋ 數值 × per（數值越高越強）；stat 'bestAff'＝好感最高的室友（出獄後用粉絲）
 *   heal        回復自己的冷靜（認錯）
 *   block       擋下對手下一次攻擊並讓他換個態度（轉移話題）
 *   deck        牌組裡有幾張：{ base: 張數, bonus: [數值, 門檻, 加幾張] }
 *
 * duelStances：對手的態度
 *   mul       各種牌的效果倍率（沒寫＝1）；0 是反效果
 *   riskTrash 這個態度下耍賤，會增加這個月的違規機率（對主管嗆聲）
 *
 * duelOpponents：對手
 *   hp      氣勢；hpFrom: 'parole' / 'farm' 會依通過率調整：氣勢＝hp − 通過率 × hpPer（通過率越高越好打）
 *   atk     每回合打掉你多少冷靜
 *   rounds  最多幾回合
 *   who     頭像角色；'@broker'＝目前的中間人（討債時是債主）；'@feud'＝占上風那派帶頭的
 *   stances 態度出現的權重
 *   rage    氣勢剩一半以下時：atk 加多少、說什麼（魔王第二階段）
 *   repeatMul 連續打同一種牌時效果乘上多少（魔王會聽膩；擋一句、認錯不算）
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.duelCards = {
    trash: { name: '耍賤', icon: '🗯️', desc: '冠軍級垃圾話。嘴砲越高越痛。', base: 6, stat: 'mouth', per: 0.14,
      deck: { base: 1, bonus: [['mouth', 60, 1], ['mouth', 85, 1]] } },
    logic: { name: '講道理', icon: '📖', desc: '有條有理地說服。教化越高越有力。', base: 5, stat: 'edu', per: 0.17,
      deck: { base: 1, bonus: [['edu', 45, 1], ['edu', 70, 1]] } },
    pity: { name: '裝可憐', icon: '🥺', desc: '低頭、嘆氣、講家裡的事。人際越高越動人。', base: 5, stat: 'social', per: 0.16,
      deck: { base: 1, bonus: [['social', 45, 1]] } },
    champ: { name: '冠軍光環', icon: '🏆', desc: '「你知道我以前是誰嗎？」粉絲越多越閃。', base: 4, stat: 'fans', per: 0.15,
      deck: { base: 0, bonus: [['fans', 35, 1], ['fans', 70, 1]] } },
    backup: { name: '搬靠山', icon: '🤝', desc: '「這件事某某某可以作證。」好感最高的室友越挺你越有用。', base: 6, stat: 'bestAff', per: 0.14,
      deck: { base: 0, bonus: [['bestAff', 45, 1], ['bestAff', 70, 1]] } },
    sorry: { name: '認錯', icon: '🙇', desc: '先低頭。回復冷靜，也有一點說服力。', base: 2, stat: 'edu', per: 0.04, heal: 9, healPer: 0.1,
      deck: { base: 1, bonus: [['edu', 40, 1]] } },
    deflect: { name: '轉移話題', icon: '🌀', desc: '「欸你看那邊。」擋掉對方下一句，讓他換個態度。', base: 0, block: true,
      deck: { base: 1, bonus: [] } }
  };

  D.duelStances = {
    angry: { name: '火大', icon: '😡', hint: '他正在氣頭上。硬嗆只會火上加油，先順著他。',
      mul: { trash: 0, logic: 0.5, pity: 1.5, champ: 0.5, sorry: 1.5 },
      lines: ['「你再說一次？」', '他的臉漲成豬肝色。', '「我現在很不爽，你知道嗎？」'] },
    rule: { name: '照規矩', icon: '📋', hint: '他只認規定跟道理。耍賤會被記下來。',
      mul: { trash: 0.3, logic: 2, pity: 0.5, champ: 0.3, backup: 0.5 }, riskTrash: 4,
      lines: ['「規定就是規定。」', '他翻開筆記本，筆蓋拔開了。', '「講重點。」'] },
    cold: { name: '冷淡', icon: '🧊', hint: '他根本懶得理你。得先刺激他一下，讓他有反應。',
      mul: { trash: 1.5, pity: 0.3, champ: 0.5, sorry: 0.5 },
      lines: ['「喔。」', '他打了個呵欠。', '他看著別的地方。'] },
    gossip: { name: '好奇', icon: '👀', hint: '他對你的過去很好奇。拿名氣或人脈出來講。',
      mul: { logic: 0.5, champ: 2, backup: 1.5, sorry: 0.5 },
      lines: ['「欸，你真的是那個冠軍喔？」', '他往前靠了一點。', '「那你認識誰？」'] },
    doubt: { name: '懷疑', icon: '🤨', hint: '他不相信你變了。拿出證據跟人證，或是誠心認錯。',
      mul: { trash: 0, logic: 1.5, pity: 0.5, champ: 0.3, backup: 1.5, sorry: 2 },
      lines: ['「你說你改了，證據呢？」', '他推了推眼鏡。', '「這種話我聽過很多次。」'] },
    mock: { name: '嗆聲', icon: '😏', hint: '他在嗆你——這可是你的主場。',
      mul: { trash: 2, logic: 0.5, pity: 0, champ: 1.5, sorry: 0.3 },
      lines: ['「冠軍？過氣啦。」', '他笑得很欠揍。', '「來啊，嘴我啊。」'] }
  };

  D.duelOpponents = {
    roach: { who: 'roach', name: '蟑螂', hp: 54, atk: 8, rounds: 6, stances: { mock: 3, gossip: 2, cold: 1 },
      intro: '蟑螂翹著腳，嘴角掛著笑：「來，冠軍，讓我看看你還剩幾成功力。」' },
    big: { who: 'big', name: '大隻', hp: 62, atk: 10, rounds: 6, stances: { cold: 3, angry: 2, rule: 1 },
      intro: '大隻雙手抱胸，一句話都不說。光是站在那裡就很有壓力。' },
    prof: { who: 'prof', name: '教授', hp: 58, atk: 7, rounds: 6, stances: { rule: 2, doubt: 2, cold: 1 },
      intro: '教授闔上書：「好，我們來辯一辯。你可以先說。」' },
    guard: { who: 'guard', name: '主管', hp: 66, atk: 9, rounds: 6, stances: { rule: 4, cold: 2, doubt: 1 },
      intro: '主管站在你面前，手上拿著筆記本：「解釋一下。」' },
    tie: { who: 'tie', name: '鐵哥', hp: 70, atk: 11, rounds: 6, stances: { angry: 2, cold: 2, mock: 1 },
      intro: '鐵哥在嚴管區待最久，眼神比鐵門還硬：「新來的，講話小心點。」' },
    ken: { who: 'ken', name: 'Ken 哥', hp: 62, atk: 8, rounds: 6, stances: { gossip: 3, cold: 1, rule: 1 },
      intro: 'Ken 哥把合約推過來，墨鏡沒拔：「條件就這樣，你要談什麼？」' },
    troll: { who: 'troll', name: '鍵盤俠', hp: 58, atk: 9, rounds: 6, stances: { mock: 4, cold: 1, angry: 1 },
      intro: '直播連線另一頭，一個頭貼是黑底白字「呵」的帳號開麥了：「坐過牢的也能開台喔？」' },
    collector: { who: '@broker', name: '中間人', hp: 56, atk: 8, rounds: 6, stances: { gossip: 2, mock: 2, cold: 1, rule: 1 },
      intro: '他把帳本攤開，一頁一頁寫的都是泡麵：「來，我聽你講。」' },
    mediate: { who: '@feud', name: '吵架的兩派', hp: 60, atk: 9, rounds: 6, stances: { angry: 3, mock: 2, doubt: 1, gossip: 1 },
      intro: '兩邊的人都瞪著你：「你最好講得有道理。」' },
    farmboard: { who: 'board', name: '遴選委員', hpFrom: 'farm', hp: 135, atk: 9, rounds: 6, stances: { rule: 3, doubt: 2, gossip: 1 },
      intro: '外役監遴選面談。委員翻著你的資料：「說說看，為什麼我們該讓你去外役監？」' },
    board: { who: 'board', name: '假釋審查委員會', hpFrom: 'parole', hp: 165, hpPer: 0.45, atk: 10, rounds: 8, boss: true, repeatMul: 0.5,
      stances: { doubt: 4, rule: 3, cold: 2, angry: 1 },
      rage: { atk: 4, line: '主任委員把你的違規紀錄攤在桌上：「那我們來談談這些。」' },
      intro: '長桌後面坐著五位委員。主任委員抬起頭：「阿椅，你有十分鐘。告訴我們，你為什麼值得提早出去。」' }
  };
})(typeof window !== 'undefined' ? window : globalThis);

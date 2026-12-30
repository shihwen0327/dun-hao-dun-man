/*
 * 舍房派系（全部虛構）
 *
 * 每間監所的室友分成兩派（a、b）。嚴管監所大家各自關，沒有派系。
 *   name    派系名稱    icon 圖示    leader 帶頭的人    members 成員（含帶頭的）
 *   perk    站這邊、這邊又占上風時的好處說明（畫面用）
 *
 * 規則（引擎 js/engine.js 的「舍房派系」段）：
 *   火藥味 tension：每月自己累積（+5～10），到 60 會爆發衝突事件（feud），逼你選邊。
 *   勢力 power：−100～100，正數＝a 派占上風、負數＝b 派。每派有暗中的「氣勢」，每月推勢力、偶爾翻盤；
 *     選邊當下 +15，你站的那邊每月多推 3。所以要看準誰會贏。
 *   你站的派系占上風（勢力差 20 以上）＝「有人罩」：每月違規機率 −4%、心情 +3。
 *   你站的派系被壓著打＝「被排擠」：每月心情 −4、人際 −2，跟對面的人打屁好感少 2。
 *
 * 衝突事件的寫法（feud: 監所代號；system: true 由引擎安排）：
 *   choice.side：'a' 站 a 派／'b' 站 b 派／'none' 兩邊都不幫（兩邊好感 −3）
 *   duel.special：'feud' 調停對決（opp 用 'mediate'），贏了兩邊好感 +5、勢力拉回中間；輸了兩邊 −4
 *   一般事件的條件 req.facSide：'a'／'b'／'none'（中立）／'any'（有選邊就好）
 *   文字可用 {facA} {facB}（派系名）、{leaderA} {leaderB}（帶頭的名字）、{mySide} {rival}（你那派、對面）
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.factions = {
    main: [
      { id: 'rule', name: '房長派', icon: '📏', leader: 'lao', members: ['lao', 'prof'],
        perk: '老董管電視、教授管讀書會；跟著他們，主管比較不會找你麻煩。' },
      { id: 'gym', name: '運動場派', icon: '💪', leader: 'big', members: ['big', 'bo', 'kai'],
        perk: '大隻罩的人，放封時沒人敢插隊；阿伯的私房菜也有你一份。' }
    ],
    far: [
      { id: 'sea', name: '討海人', icon: '⚓', leader: 'hai', members: ['hai'],
        perk: '阿海嗓門大、朋友多，整層樓都賣他面子。' },
      { id: 'rider', name: '外送幫', icon: '🛵', leader: 'pang', members: ['pang'],
        perk: '胖達消息最快，誰要被調房、誰要假釋，他都比主管先知道。' }
    ],
    farm: [
      { id: 'farmer', name: '老農派', icon: '🥬', leader: 'tu', members: ['tu'],
        perk: '土豆說了算的菜園，工具和好位置都先給自己人。' },
      { id: 'tech', name: '效率派', icon: '📐', leader: 'zhe', members: ['zhe'],
        perk: '阿哲排的工作表，自己人永遠排到輕鬆的班。' }
    ]
  };

  var E = (D.events = D.events || []);

  // ── 衝突事件（每間有派系的監所至少一個，GPT 另外寫的在 data/events-factions.js）──
  E.push({
    id: 'fac_tv', feud: 'main', who: 'lao', system: true, req: { grade: { lte: 3 } }, // 三級以上才有電視
    title: '電視遙控器之爭',
    text: '晚上八點，老董照慣例要看新聞；大隻說今天有世界盃資格賽。\n遙控器只有一個，舍房裡所有人都在看你——因為你的床剛好在電視正前方。',
    choices: [
      { text: '「房長說了算。」（站{facA}）', side: 'a', fx: { mood: -2 },
        result: '新聞台的主播講了一整晚的股市。老董很滿意，教授在旁邊點頭。\n大隻整晚對著牆壁做伏地挺身，次數大聲數出來。' },
      { text: '「球賽一年才幾場！」（站{facB}）', side: 'b', fx: { mood: 3 },
        result: '球進的時候，小凱跳起來撞到上鋪。阿伯拍你的背：「少年仔，有義氣。」\n老董把眼鏡摘下來擦了很久，什麼都沒說。' },
      { text: '提議輪流看（嘴砲對決）',
        duel: { opp: 'mediate', special: 'feud',
          win: { fx: { mood: 3, mouth: 1 }, result: '你排了一張「電視使用時刻表」，連廣告時間都分配好了。\n老董說你有當房長的潛力，大隻說你有當裁判的潛力。兩個人都覺得自己贏了。' },
          lose: { fx: { mood: -4 }, result: '你講到一半，兩邊同時叫你閉嘴。\n最後電視誰都沒看，因為主管來說熄燈了。' } } },
      { text: '戴上耳塞假裝睡著', side: 'none', fx: { stamina: 2 },
        result: '你聽見兩邊吵到一半，有人說：「問冠軍啊。」另一個人說：「冠軍在裝睡。」\n裝睡被拆穿，比選邊還尷尬。' }
    ]
  });
  E.push({
    id: 'fac_far_window', feud: 'far', who: 'hai', system: true,
    title: '窗邊床位',
    text: '舍房唯一看得到海的床位空出來了。阿海說老鳥優先，胖達說先搶先贏。\n兩個人都轉頭問你：「你說，誰有道理？」',
    choices: [
      { text: '「老鳥優先，天經地義。」（站{facA}）', side: 'a', fx: {},
        result: '阿海搬過去的第一晚，對著窗外講了半小時的鯖魚。\n胖達在下鋪小聲說：「難怪你直播常輸。」' },
      { text: '「先搶先贏啊，又沒寫名字。」（站{facB}）', side: 'b', fx: { mouth: 1 },
        result: '胖達抱著棉被衝過去，順便跟你擊掌：「這是你第一次說對話。」\n阿海的嗓門那天小了很多，比大吼還讓人不安。' },
      { text: '提議抽籤（嘴砲對決）',
        duel: { opp: 'mediate', special: 'feud',
          win: { fx: { mood: 3 }, result: '你用一副撲克牌主持了史上最認真的抽籤。阿海抽到窗邊，胖達抽到「每週換一次」的附加條款。\n大家都滿意，連主管都問你下次能不能主持年終摸彩。' },
          lose: { fx: { mood: -3 }, result: '你提議抽籤，兩個人同時說：「你是不是想自己睡？」\n窗邊床位最後被新來的人睡走了。' } } },
      { text: '「我睡哪都一樣。」', side: 'none', fx: {},
        result: '兩個人吵到熄燈。你什麼都沒說，但兩邊都覺得你「沒挺我」。' }
    ]
  });
  E.push({
    id: 'fac_farm_water', feud: 'farm', who: 'tu', system: true,
    title: '澆水大戰',
    text: '土豆堅持菜要早上澆，「祖傳的」；阿哲拿出樹枝畫的圖表，證明傍晚澆比較省水。\n主管說今天的澆水排班由你決定。',
    choices: [
      { text: '「照土豆的，種菜要聽老農。」（站{facA}）', side: 'a', fx: { stamina: -2 },
        result: '你五點半就被挖起來澆水。土豆說高麗菜看到你都在笑。\n阿哲把圖表收起來，說數據不會說謊，只是沒人要聽。' },
      { text: '「照阿哲的，數據會說話。」（站{facB}）', side: 'b', fx: { edu: 1 },
        result: '傍晚澆水，省了三成的水。阿哲在本子上幫你記了一個「科學之友」。\n土豆整晚沒跟你講話，連他最愛的菜價話題都沒開。' },
      { text: '「一半早上、一半傍晚，做實驗。」（嘴砲對決）',
        duel: { opp: 'mediate', special: 'feud',
          win: { fx: { edu: 2 }, result: '兩塊田、兩種澆法，一個月後比收成。土豆和阿哲現在每天一起蹲在田邊量菜的大小。\n你發明了外役監第一個對照組實驗。' },
          lose: { fx: { mood: -3 }, result: '你說要做實驗，土豆說菜不是白老鼠，阿哲說樣本數太小。\n兩個人終於有共識了：你不懂。' } } },
      { text: '「我去拔草。」', side: 'none', fx: { stamina: -2 },
        result: '你拔了一下午的草，耳邊兩個人吵了一下午的水。\n草拔得很乾淨，人際關係也是。' }
    ]
  });

  // ── 站邊後的日常（有人罩／被排擠時偶爾發生；whoFac：own 自己這派帶頭的、rival 對面帶頭的）──
  E.push({
    id: 'fac_backup', who: 'sys', whoFac: 'own', system: true,
    title: '有人罩',
    text: '有人在走廊故意撞你一下，還沒來得及開口，{mySide}的人已經站到你旁邊。\n對方看了看你身後，笑一笑走了。',
    choices: [
      { text: '道謝', fx: { mood: 3, social: 2 },
        result: '「自己人。」對方只說了這三個字。\n在這裡，這三個字比一張獎狀有用。' },
      { text: '「我自己可以處理。」', fx: { mood: 1, mouth: 1 },
        result: '大家笑了。「冠軍，你的手速在這裡沒用。」\n你嘴上不服，但那天晚上睡得特別安穩。' }
    ]
  });
  E.push({
    id: 'fac_shunned', who: 'sys', whoFac: 'rival', system: true,
    title: '被排擠',
    text: '你的拖鞋不見了，在垃圾桶旁邊找到。洗澡排隊時，{rival}的人剛好「沒看到你」插了隊。\n沒有人動手，但每一件小事都在提醒你：你站錯邊了。',
    choices: [
      { text: '忍下來', fx: { mood: -3, edu: 1 },
        result: '你把拖鞋洗乾淨。日子還是要過，只是過得比較慢。' },
      { text: '當面嗆回去', fx: { mood: 2, mouth: 2, risk: 6 },
        result: '你嗆得很漂亮，整條走廊都聽到了。\n主管也聽到了。' },
      { text: '去找{rival}帶頭的人談和（好感夠才行）', req: { facRival: 50 }, fx: { mood: 3, social: 2 }, facPeace: true,
        result: '你們在運動場角落談了十分鐘。他說：「你人不壞，只是站錯位置。」\n之後那邊的人對你客氣了一點，火藥味也淡了一些。' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

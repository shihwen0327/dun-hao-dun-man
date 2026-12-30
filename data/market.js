/*
 * 監獄黑市（全部虛構；只有零食、雜誌、跑腿這類小東西，沒有毒品或危險物品）
 *
 * 泡麵是牢裡的硬通貨：合作社可以用勞作金買，也可以接單賺。
 * 找這間監所的「中間人」私下交易（用掉 1 個時段）：買東西、接單、借泡麵、還債。
 * 每筆交易都會增加「風聲」：風聲越大，每月違規機率越高，太大會被搜房。
 *
 * offers：
 *   group  buy 買東西／job 接單賺泡麵／loan 借貸
 *   noodle 泡麵增減（負數＝付出）
 *   fx     其他效果（同事件 fx）
 *   heat   增加多少風聲
 *   req    條件（同事件 req）
 *   buff   'intel'＝下一場假釋審查或外役監面談，冷靜 +15（一般對決不會用掉）
 *   loan   借貸：{ amt: 要還幾包, months: 幾個月內還 }；'repay'＝還清
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.market = {
    offers: [
      { id: 'mag', group: 'buy', name: '過期八卦雜誌', icon: '📰', noodle: -2, fx: { mood: 8 }, heat: 6,
        desc: '封面是三個月前的緋聞。在這裡，三個月前也算新聞。' },
      { id: 'feast', group: 'buy', name: '私房滷蛋', icon: '🥚', noodle: -2, fx: { stamina: 8, mood: 4 }, heat: 4,
        desc: '來源不明，但滷得很入味。不要問。' },
      { id: 'notes', group: 'buy', name: '手抄讀書筆記', icon: '📒', noodle: -3, fx: { edu: 6 }, heat: 4,
        desc: '前一手主人考過技術士證照。重點都畫好了。' },
      { id: 'intel', group: 'buy', name: '內線消息', icon: '👂', noodle: -2, fx: { mood: 1 }, heat: 5, buff: 'intel',
        desc: '委員們最近在意什麼、怕聽到什麼。下一場假釋審查或外役監面談，冷靜 +15。' },
      { id: 'stamps', group: 'buy', name: '託人寄信', icon: '✉️', noodle: -1, fx: { fans: 4 }, heat: 3,
        desc: '多寄一封給粉絲。郵差是誰，大家都不說。' },
      { id: 'errand', group: 'job', name: '幫人跑腿傳話', icon: '🏃', noodle: 2, fx: { stamina: -3, social: 1 }, heat: 8,
        desc: '把一句話從 A 房送到 B 房。內容你最好不要知道。' },
      { id: 'ghost', group: 'job', name: '代寫家書', icon: '✍️', noodle: 3, fx: { edu: 1, mood: 1 }, heat: 4, req: { stat: { edu: { gte: 40 } } },
        desc: '幫不太會寫字的室友寫信回家。寫到最後你也有點想家。' },
      { id: 'hype', group: 'job', name: '幫人「代言」', icon: '📣', noodle: 3, fx: { mouth: 2 }, heat: 7, req: { stat: { mouth: { gte: 60 } } },
        desc: '用冠軍口才推銷別人的二手拖鞋。業配魂又燒起來了。' },
      { id: 'socks', group: 'job', name: '幫人洗襪子', icon: '🧦', noodle: 1, fx: { stamina: -6, mood: -2 }, heat: 2,
        desc: '最低調、最安全、也最臭的工作。' },
      { id: 'loan', group: 'loan', name: '借 5 包泡麵', icon: '🍜', noodle: 5, fx: {}, heat: 2, loan: { amt: 7, months: 3 },
        desc: '3 個月內還 7 包。中間人說利息是「友情價」。' },
      { id: 'repay', group: 'loan', name: '還清欠的泡麵', icon: '💸', noodle: 0, fx: { mood: 2 }, heat: 1, loan: 'repay',
        desc: '無債一身輕。' }
    ],
    groups: { buy: '買東西', job: '接單賺泡麵', loan: '借貸' }
  };

  // 系統事件：風聲太大被搜房、欠債到期被討債（由引擎安排）
  //   choice.raid：'admit' 認了（記違規、多的泡麵沒收）／'blame' 推給中間人（中間人好感 −15）
  //   choice.debt：'pay' 還清／'stall' 拖延（多欠 2 包、好感 −10）
  //   duel.special：'raid' 對決贏了沒事、輸了照「認了」算；'debt' 贏了債務砍半、輸了多欠 2 包
  var E = (D.events = D.events || []);
  E.push({
    id: 'bm_raid', who: 'guard', system: true,
    title: '突擊搜房',
    text: '一大早，主管帶人進來搜房：「最近有人在私下交易，大家站到牆邊。」\n你的床底下有幾包來路說不清的泡麵，還有一本不是你的雜誌。',
    choices: [
      { text: '認了，東西都交出去', raid: 'admit', fx: { mood: -5, edu: 1 },
        result: '主管在筆記本上寫了你的名字。多的泡麵被收走了，雜誌也是。\n你覺得最可惜的是雜誌，你還沒看到最後一頁。' },
      { text: '當場跟主管解釋（嘴砲對決）',
        duel: { opp: 'guard', special: 'raid',
          win: { fx: { mouth: 2, heat: 3 }, result: '你把每一包泡麵的來歷講得清清楚楚，連發票在哪都編好了。\n主管看了你很久：「……下次不要讓我再聽到。」' },
          lose: { fx: { mood: -7 }, result: '你越解釋，主管的眉頭越皺。\n最後他只說：「全部收走，名字記下來。」' } } },
      { text: '「那是{broker}放的。」', raid: 'blame', fx: { mood: -2, mouth: 2, social: -3 },
        result: '主管沒有記你。但{broker}整天都沒跟你講話。\n舍房裡，消息傳得比主管還快。' }
    ]
  });
  E.push({
    id: 'bm_debt', who: 'roach', whoBroker: true, system: true,
    title: '討債時間',
    text: '{broker}坐到你床邊，笑笑地伸出手：「之前借你的泡麵，到期囉。連利息一共 {debt} 包。」',
    choices: [
      { text: '還清（{debt} 包泡麵）', debt: 'pay', req: { debtPay: true }, fx: { mood: 1 },
        result: '{broker}把泡麵收好，拍拍你的肩：「信用良好，下次再來。」' },
      { text: '跟他談條件（嘴砲對決）',
        duel: { opp: 'collector', special: 'debt',
          win: { fx: { mood: 4, mouth: 2 }, result: '你從通貨膨脹講到友情無價，{broker}聽到最後自己都笑了：「好啦好啦，砍一半，兩個月內還。」' },
          lose: { fx: { mood: -5 }, result: '{broker}聽完你的長篇大論，點點頭：「講得很好，利息再加兩包。」' } } },
      { text: '「再寬限一下啦……」', debt: 'stall', fx: { mood: -3 },
        result: '{broker}嘆了口氣：「再兩個月，多兩包。」\n他沒有生氣，但那個笑容少了一點溫度。' }
    ]
  });

  // 賠償被害人：把存下來的錢花在有意義的地方（假釋審查會看犯後態度）
  E.push({
    id: 'pay_victims', who: 'guard', chapter: [2, 3], month: [8, 999], weight: 14, repeat: true, cooldown: 3,
    req: { money: { gte: 300 } },
    title: '被害人求償',
    text: '教誨師拿來一份文件：當年那場「抽獎直播」，有人匯的錢，是他打工存的。\n「你的保管金有一些。要不要先還一點？不是為了誰原諒你——是你欠的。」',
    choices: [
      { text: '先匯 300 元', fx: { money: -300, restitute: 300, edu: 1 },
        result: '匯款單上寫著「第一期」。\n你突然覺得，這比任何一次抽獎都像真的。' },
      { text: '一口氣匯 1,000 元', req: { money: { gte: 1000 } }, fx: { money: -1000, restitute: 1000, edu: 2 },
        result: '幾週後，教誨師轉來一行字：「收到。」\n沒有原諒，也沒有罵你。你知道，這本來就不是買得到的東西。' },
      { text: '請教誨師問對方願不願意談', req: { stat: { edu: { gte: 30 } } }, hide: true, fx: { edu: 2, mood: -1 },
        result: '教誨師說會透過地檢署的修復促進者去問。\n一個月後的答案是：「對方說不要。」\n你點點頭。這個「不要」，你也得收下。' },
      { text: '「等我出去紅了再說。」', fx: { mouth: 1, edu: -1 },
        result: '教誨師在你的資料上寫了一行字。\n你沒看到寫什麼，但你知道不是稱讚。' }
    ]
  });

  // 私下交易：要找這間監所的中間人
  D.actions.deal = { name: '私下交易', icon: '🤫', hint: '找中間人用泡麵換東西、接單或借貸（會增加風聲）', fx: {}, needTarget: true };
})(typeof window !== 'undefined' ? window : globalThis);

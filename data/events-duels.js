/*
 * 嘴砲對決事件（全部虛構）：選項裡的 duel 會進入出牌對決，輸贏結果寫在 win / lose。
 * 對手設定見 data/duels.js；對決規則見 js/engine.js 的 startDuel / duelPlay。
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  E.push({
    id: 'duel_roach_1', who: 'roach', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 6,
    title: '床邊的評論員',
    text: '蟑螂靠在床沿，評你剛才講的話：「這段放到聊天室，會被刷一排問號。」\n你還沒回，他已經替你配好觀眾反應。',
    choices: [
      { text: '跟蟑螂來場嘴砲對決', duel: { opp: 'roach', win: { fx: { mood: 6, mouth: 3, aff: { roach: 5 } }, result: '蟑螂把笑收回去：「可以喔。」\n你差點要他按訂閱，想起這裡沒有訂閱鈕。' }, lose: { fx: { mood: -5, aff: { roach: -2 } }, result: '蟑螂拍拍床沿：「這段我幫你剪精華。」\n你不確定他會不會剪，但已經先覺得丟臉。' } } },
      { text: '問他今天的評論有沒有附字幕', fx: { mood: 3, social: 2, aff: { roach: 3 } }, result: '他說沒有，你就聽不懂了。\n你說聽懂了，只是希望他講慢一點。' }
    ]
  });
  E.push({
    id: 'duel_roach_2', who: 'roach', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 7,
    title: '誰先笑場',
    text: '蟑螂說你最近講話有進步，語氣像在宣布一件很難相信的事。\n他提議互嗆到有人笑場，旁邊的人立刻自動圍成觀眾席。',
    choices: [
      { text: '接受挑戰，嘴上見真章', duel: { opp: 'roach', win: { fx: { mood: 7, mouth: 3, aff: { roach: 6 } }, result: '蟑螂先笑出來，還硬說那是咳嗽。\n全場沒拆穿他，這是舍房少見的善意。' }, lose: { fx: { mood: -6, aff: { roach: 2 } }, result: '你先笑到接不上話。蟑螂宣布勝利，旁邊的人宣布他很吵。' } } },
      { text: '改聊今天的放飯，務實一點', fx: { mood: 2, social: 2, aff: { roach: 2 } }, result: '蟑螂說這題他有研究。\n你們從菜色聊到餐具，話題穩得像沒人想輸。' }
    ]
  });
  E.push({
    id: 'duel_big_1', who: 'big', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 5,
    title: '安靜也算回嘴',
    text: '大隻聽你講了三分鐘，最後只回：「講完了？」\n你第一次遇到觀眾完全不給表情，像在對一面很有禮貌的牆直播。',
    choices: [
      { text: '用嘴砲對決把他的注意力拉回來', duel: { opp: 'big', win: { fx: { mood: 5, mouth: 2, aff: { big: 6 } }, result: '大隻點點頭：「有進步。」\n這句評語很短，你卻感覺收到一張滿分考卷。' }, lose: { fx: { mood: -6, stamina: -2 }, result: '大隻看你一眼：「講太久。」\n你輸得很明確，連句點都替你省了。' } } },
      { text: '停下來，請他直接說重點', fx: { edu: 3, social: 2, aff: { big: 4 } }, result: '大隻說重點是你可以先喝口水。\n你照做，這次沒把喝水講成一段開場白。' }
    ]
  });
  E.push({
    id: 'duel_prof_1', who: 'prof', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 8,
    title: '論點的論點',
    text: '教授拿著你的讀書心得，問你「這個結論有什麼根據」。\n你說直覺，教授把筆放下，氣氛像考卷忽然多了背面。',
    choices: [
      { text: '和教授進行一場嘴砲對決', duel: { opp: 'prof', win: { fx: { mood: 5, mouth: 2, edu: 2, aff: { prof: 6 } }, result: '教授說你的論點終於有骨架了。\n你很想問那頭髮呢，最後決定保住這次的分數。' }, lose: { fx: { mood: -5, edu: 2, aff: { prof: 3 } }, result: '教授逐條指出漏洞，最後還替你補了參考方向。\n輸得很完整，學到的也很完整。' } } },
      { text: '把心得交給他批改，先補證據', fx: { edu: 4, aff: { prof: 4 } }, result: '教授在旁邊寫了幾個問題。\n你把它們抄下來，字比心得本身還工整。' }
    ]
  });
  E.push({
    id: 'duel_guard_1', who: 'guard', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 6,
    title: '搜房問來源',
    text: '搜房時，主管指著一疊整齊的紙問：「這些是哪來的？」\n你看了一眼，是自己寫的計畫；主管看你的眼神，像你又要把它講成限量周邊。',
    choices: [
      { text: '跟主管來場嘴砲對決，說明紙的來歷', duel: { opp: 'guard', win: { fx: { mood: 5, mouth: 2 }, result: '你把紙張用途和來源交代清楚，主管收起筆記本。\n這次你的說明沒有加上「我是誰」，進步有被看見。' }, lose: { fx: { mood: -6, risk: 5 }, result: '主管追問了兩次，你的答案繞了三圈才回到原地。\n筆記本闔上時，你知道這段不會上精華。' } } },
      { text: '直接說是自己的計畫，交給主管看', fx: { edu: 2, risk: -1 }, result: '主管翻了幾頁，提醒你照規定收好。\n你的計畫第一次被看完，沒有被剪成短影音。' }
    ]
  });
  E.push({
    id: 'duel_guard_2', who: 'guard', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 8,
    title: '作業時間的聊天室',
    text: '作業時間主管走近，問你剛才是不是在聊天。\n你正要回答，旁邊的人全都突然專心到像在拍宣導片。',
    choices: [
      { text: '用嘴砲對決回應主管的質問', duel: { opp: 'guard', win: { fx: { mood: 4, mouth: 2 }, result: '你承認剛才分心，也把話收在這裡。\n主管說回去做事，你的辯才終於替你爭取到一件事：繼續做事。' }, lose: { fx: { mood: -7, risk: 5 }, result: '你想把閒聊解釋成工作交流，主管只問工作成果在哪。\n你回頭看桌面，答案比你還安靜。' } } },
      { text: '承認分心，回去把作業做完', fx: { edu: 2, stamina: -2, risk: -1 }, result: '主管點頭離開。\n你把手上的東西做完，今天的交代沒有續集。' }
    ]
  });
  E.push({
    id: 'duel_guard_3', who: 'guard', chapter: [2, 3], repeat: true, cooldown: 5,
    title: '點名差一拍',
    text: '點名時你晚了一步才到定位，主管問你怎麼回事。\n你腦中瞬間排出三種說法，沒有一種比「我慢了」更快。',
    choices: [
      { text: '接受主管的嘴砲對決', duel: { opp: 'guard', win: { fx: { mood: 4, mouth: 2 }, result: '你把原因講清楚，也承認自己慢了。主管讓你歸隊。\n你這次準時結束說明，堪稱口語上的準時。' }, lose: { fx: { mood: -5, risk: 5 }, result: '你的解釋越補越長，主管最後只說：「下次準時。」\n整段話的結論，比你的開場短很多。' } } },
      { text: '簡單道歉，立刻回到定位', fx: { edu: 2, risk: -1, stamina: -1 }, result: '主管提醒你注意時間。\n你回到定位，沒有替遲到辦一場記者會。' }
    ]
  });
  E.push({
    id: 'duel_tie_1', who: 'tie', prisons: ['strict'], chapter: [2, 3], repeat: true, cooldown: 6,
    title: '嚴管區的音量',
    text: '嚴管區裡你講話稍微大聲，鐵哥看過來：「有必要這麼大聲？」\n你把音量調低，發現自己連回嘴的慾望都一起變小了。',
    choices: [
      { text: '和鐵哥來場嘴砲對決', duel: { opp: 'tie', win: { fx: { mood: 5, mouth: 2, aff: { tie: 6 } }, result: '鐵哥說你至少知道什麼時候該收。\n你點頭，心裡替這句評語配了掌聲，音量很小。' }, lose: { fx: { mood: -7, aff: { tie: -2 } }, result: '鐵哥一句話就讓你停下來。\n你輸得安靜，符合場地規定。' } } },
      { text: '道歉後改用正常音量說話', fx: { edu: 3, social: 2, aff: { tie: 4 } }, result: '鐵哥點頭，大家繼續自己的事。\n你把音量降下來，第一次覺得這也算一種操作。' }
    ]
  });
  E.push({
    id: 'duel_tie_2', who: 'tie', prisons: ['strict'], chapter: [2, 3], repeat: true, cooldown: 7,
    title: '先停一下',
    text: '有人拿你以前的直播口頭禪開玩笑，你正要接招，鐵哥提醒：「先想一下再講。」\n你腦內的回覆已經排到第三季。',
    choices: [
      { text: '接受鐵哥的嘴砲挑戰，講清楚再回', duel: { opp: 'tie', win: { fx: { mood: 6, mouth: 2, edu: 2, aff: { tie: 7 } }, result: '你把話說得有分寸，鐵哥說這樣就夠了。\n第三季取消，大家省下不少時間。' }, lose: { fx: { mood: -6, aff: { tie: -1 } }, result: '你沒忍住，多補了幾句。鐵哥等你講完才說：「想好了嗎？」\n你決定下次先從第一季就停。' } } },
      { text: '先不回，轉去做手邊的事', fx: { edu: 3, mood: 2, aff: { tie: 4 } }, result: '那句話沒有接下去，場面也就過了。\n你把注意力放回手邊，嘴巴獲得短暫休假。' }
    ]
  });
  E.push({
    id: 'duel_ken_1', who: 'ken', chapter: [4], repeat: true, cooldown: 6,
    title: '合約的分潤',
    text: 'Ken 哥把合約推到你面前，說分潤比例照市場行情。\n你問市場在哪，他說市場很大；你問比例，他說先聊聊你的定位。',
    choices: [
      { text: '和 Ken 哥打場嘴砲對決再談分潤', duel: { opp: 'ken', win: { fx: { mood: 5, mouth: 3, fans: 6, money: 100 }, result: '你把分潤和工作內容逐項談清楚，Ken 哥終於拿出計算機。\n合約有了數字，市場也終於有地址。' }, lose: { fx: { mood: -5, fans: -3, money: -50 }, result: '你被「整體規劃」四個字帶著走，最後只記得簽名位置。\nKen 哥說下次再談細節；你希望下次有帶筆記。' } } },
      { text: '先拿回去看清楚條款', fx: { plan: 4, edu: 2, money: -20 }, result: '你把合約帶去找人看，暫時沒簽。\nKen 哥說這很謹慎，你說這叫終於學會看小字。' }
    ]
  });
  E.push({
    id: 'duel_troll_1', who: 'troll', chapter: [4], repeat: true, cooldown: 5,
    title: '直播連線開場白',
    text: '直播連線一接通，鍵盤俠就說：「坐過牢的也能開台喔？」\n聊天室訊息刷得飛快，你看不清內容，只看得清每個人都很閒。',
    choices: [
      { text: '接下鍵盤俠的嘴砲對決', duel: { opp: 'troll', win: { setFlag: 'met_troll', fx: { mood: 6, mouth: 3, fans: 7 }, result: '你把話題帶回今天的內容，對方只剩幾句重複的酸話。\n聊天室刷起支持，你提醒大家先聽完再刷。' }, lose: { setFlag: 'met_troll', fx: { mood: -7, fans: -6 }, result: '你被對方帶著節奏走，直播主題消失得很有默契。\n聊天室有人問今天到底在播什麼，你也想知道。' } } },
      { text: '不接招，照原本企劃繼續直播', setFlag: 'met_troll', fx: { plan: 3, fans: 3, mood: 2 }, result: '你看著企劃表繼續講，酸民沒能把整場帶走。\n留言還是很吵，至少這次有主題。' }
    ]
  });
  E.push({
    id: 'duel_troll_2', who: 'troll', chapter: [4], repeat: true, cooldown: 8, req: { flag: 'met_troll' }, // 先遇過第一次才會「又一個」
    title: '又一個匿名帳號',
    text: '連線觀眾換了名字，酸你的句型倒是像同一份講義。\n你懷疑他有備課，還是你們兩個都只會同一種題目。',
    choices: [
      { text: '再和鍵盤俠對決一次', duel: { opp: 'troll', win: { fx: { mood: 5, mouth: 2, fans: 5, plan: 2 }, result: '你一句話收住場面，接著把鏡頭轉回原本的企劃。\n對方還想回，你的下一段內容先開始了。' }, lose: { fx: { mood: -6, fans: -5 }, result: '你和他來回幾句，聊天室的注意力全被吸走。\n企劃表在旁邊安靜地等下班。' } } },
      { text: '封鎖帳號，回到直播內容', fx: { fans: 2, mood: 3, plan: 2 }, result: '聊天室很快回到正題。\n你發現有些通知不用點開，直播也能繼續。' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

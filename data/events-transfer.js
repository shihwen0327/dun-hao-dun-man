/*
 * 移監系統事件（全部虛構）：由引擎在月初安排，不進隨機抽選。
 * 文字裡的 {farmRate} 會換成目前外役監遴選通過率，{farmLast} 是上次審查的通過率，{prison} 是現在的監所。
 * 選項可用 transfer: 'farm_apply'（申請外役監）／'farm_skip'（先不要）／'back'（申請移回原監）／'stay'（留下）。
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  /* ───── 超額收容：機動移監到東部 ───── */
  E.push({
    id: 'tr_to_far', who: 'guard', system: true,
    title: '機動移監',
    text: '清晨五點，主管拿著名單站在門口：「2187，收東西。超額收容，移東部。」\n沒有預告、沒有討價還價。你只來得及把企劃筆記塞進袋子。\n囚車開了五個小時，窗外的山越來越近，家越來越遠。',
    choices: [
      { text: '跟室友匆匆道別', fx: { mood: -6, social: 2, aff: { lao: 4, bo: 4, kai: 4, prof: 4, roach: 4, big: 4 } },
        result: '小凱追到門口：「冠軍，記得寫信！」\n你點頭。這次是真的會寫。' },
      { text: '「東部空氣好，就當去度假。」', req: { stat: { mouth: { gte: 50 } } }, fx: { mood: 2, mouth: 2, social: -2 },
        result: '主管看了你一眼：「那邊沒有人知道你是誰。」\n你第一次覺得，這句話好像比較可怕。' },
      { text: '一路看著窗外，什麼都不說', fx: { mood: -3, edu: 2 },
        result: '你數著隧道。數到第十一個的時候，你睡著了。' }
    ]
  });

  E.push({
    id: 'tr_far_back', who: 'guard', system: true,
    title: '可以申請移回了',
    text: '教誨師說：「你在這邊表現穩定，家人又在北部，可以申請移回原監。」\n「不過回去就要重新適應，這邊的室友也要說再見。你想清楚。」',
    choices: [
      { text: '申請移回，離家近一點', transfer: 'back', fx: { mood: 3 },
        result: '申請書寫了「家人年邁，會客不便」。\n寫完你才發現，這是你第一次把媽媽寫在自己前面。' },
      { text: '先留下來', transfer: 'stay', fx: { mood: -1, social: 2, aff: { hai: 4, pang: 4 } },
        result: '阿海拍你的背：「留下來好，這裡的星星比較多。」\n胖達說：「我還沒罵夠你。」' }
    ]
  });

  /* ───── 違規太多：移嚴管 ───── */
  E.push({
    id: 'tr_to_strict', who: 'guard', system: true,
    title: '移送嚴管',
    text: '主管把公文唸完：「一年內違規四次，依規定移監。」\n新地方叫第三監所。工場不用去了，作業在舍房裡做；放封時間很短，而且不能聊天。\n你的嘴，終於遇到它的對手：規定。',
    choices: [
      { text: '低頭簽名，認了', fx: { mood: -6, mouth: -3, edu: 2 },
        result: '簽完名，主管說：「好好表現，半年沒事就回去。」\n半年。你在心裡默默開了一個倒數計時。' },
      { text: '「我覺得這是一場誤會。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: -2, mouth: 2, risk: 6 },
        result: '主管：「誤會了四次？」\n你沒有第五個藉口了。' }
    ]
  });

  /* ───── 外役監 ───── */
  // 遴選面談：親自上場對決，或交書面資料照遴選通過率擲骰
  E.push({
    id: 'tr_farm_hearing', who: 'board', system: true,
    title: '外役監遴選面談',
    text: '外役監遴選委員今天來面談。\n教誨師說：「可以進去當面談，也可以只看書面積分。書面的話，大概 {farmLast}% 會過。」',
    choices: [
      { text: '進去當面談（嘴砲對決）',
        duel: { opp: 'farmboard', special: 'farm',
          win: { fx: { mood: 5, edu: 1 }, result: '委員在表格上打了一個勾：「你講話很有條理。農場需要做事認真的人。」' },
          lose: { fx: { mood: -4 }, result: '委員點點頭，說會「綜合考量」。\n你知道「綜合考量」是什麼意思。' } } },
      { text: '看書面積分就好（照通過率 {farmLast}% 決定）', transfer: 'farm_roll',
        result: '你在舍房等結果。窗外有一隻麻雀，你決定把牠當成好預兆。' }
    ]
  });

  E.push({
    id: 'tr_farm_offer', who: 'guard', system: true,
    title: '外役監遴選',
    text: '教誨師遞來一張申請表：「你級別夠、最近也沒違規，可以申請外役監。」\n「那邊白天去田裡工作，縮刑比較多，還可以申請返家探視。但只要違規一次，就送回來。」\n「照你的狀況，我估遴選通過大概 {farmRate}%。」',
    choices: [
      { text: '申請！我要去種菜', transfer: 'farm_apply', fx: { mood: 3, plan: 1 },
        result: '你在「專長」欄寫了「手速」。\n教誨師幫你改成「做事認真」。' },
      { text: '先不要，這裡的室友還放不下', transfer: 'farm_skip', fx: { social: 2, mood: 1 },
        result: '你把申請表折起來收好。\n房長看到了，什麼都沒說，只是把電視讓你轉台一次。' }
    ]
  });

  E.push({
    id: 'tr_farm_fail', who: 'guard', system: true,
    title: '遴選沒過',
    text: '外役監遴選結果出來了：這次沒排上。（通過率 {farmLast}%）\n教誨師說：「名額很少，積分要再高一點。半年後可以再申請。」',
    choices: [
      { text: '好，那就再拚半年', fx: { mood: -3, edu: 2 },
        result: '你在筆記本寫：「半年後，我要拿鋤頭。」\n寫完覺得這句話很怪，但很真。' },
      { text: '「他們一定是不懂種菜需要電競反應。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 1, mouth: 2, edu: -1 },
        result: '室友在旁邊說：「需要的是耐心，你剛好沒有。」' }
    ]
  });

  E.push({
    id: 'tr_to_farm', who: 'guard', system: true,
    title: '入選外役監',
    text: '遴選通過了。你被移到第九外役監——沒有高牆，只有圍籬和一大片田。\n白天下田、傍晚可以在活動區走走。這裡每個月縮的刑期比原監多很多。\n主管說：「這裡靠的是信任。違規一次，就回去。」',
    choices: [
      { text: '深呼吸，聞到土的味道', fx: { mood: 8, stamina: 2 },
        result: '你已經很久沒看過這麼大的天空了。\n你決定不要在這裡搞砸任何事。' },
      { text: '先寫信跟媽媽報好消息', fx: { mood: 5, fans: 1, aff: { kai: 3, bo: 3 } },
        result: '信裡你寫：「我要去種菜了。」\n媽媽回信只有一句：「你小時候連盆栽都養死。」' }
    ]
  });

  E.push({
    id: 'tr_kicked', who: 'guard', system: true,
    title: '退回原監',
    text: '你在外役監違規了。規定就是規定：退回原監。\n走出農場大門的時候，土豆站在田埂上看著你，什麼都沒說。\n回到第九監所，老董抬頭：「這麼快就回來了？」',
    choices: [
      { text: '「……對，我搞砸了。」', fx: { mood: -8, edu: 2, mouth: -2, aff: { lao: 3 } },
        result: '老董點點頭：「會承認，就還有救。」' },
      { text: '「那邊的菜太難吃了，我主動回來的。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: -3, mouth: 3, aff: { bo: -3 } },
        result: '阿伯：「那裡的菜是自己種的，你最好再說一次。」' }
    ]
  });

  /* ───── 移回原監 ───── */
  E.push({
    id: 'tr_back', who: 'guard', system: true,
    title: '回到第九監所',
    text: '囚車停下來，鐵門打開。熟悉的走廊、熟悉的工場、熟悉的泡麵味。\n舍房裡的人抬頭看你——有的老面孔還在。',
    choices: [
      { text: '「我回來了。」', fx: { mood: 6, social: 3, aff: { lao: 4, bo: 4, kai: 6, prof: 3, roach: 3, big: 4 } },
        result: '小凱衝過來：「冠軍！你信裡說的那個人到底是誰？」\n你花了一整晚講你在外面……不對，在別的監所的故事。' },
      { text: '默默把東西放回原來的床位', fx: { mood: 3, edu: 2 },
        result: '床還是那張床。你好像不是原來那個人了。' }
    ]
  });

  /* 從嚴管回到東部（移嚴管前待的是東部監所） */
  E.push({
    id: 'tr_back_far', who: 'guard', system: true,
    title: '回到東部',
    text: '囚車又開了一次很久的山路。鐵門打開，海風的鹹味跟著灌進來。\n阿海抬頭：「你回來了？鯖魚季剛過。」',
    choices: [
      { text: '「我回來了。」', fx: { mood: 5, social: 3, aff: { hai: 5, pang: 4 } },
        result: '胖達把你的床位整理過了：「怕你回來沒地方睡。」\n嚴管的事，你決定先不講。' },
      { text: '默默把東西放回原來的床位', fx: { mood: 3, edu: 2 },
        result: '床還是那張床。窗外的海還是那片海。' }
    ]
  });

  /* ───── 在其他監所假釋通過 ───── */
  E.push({
    id: 'parole_pass_away', who: 'guard', system: true,
    title: '假釋通過',
    text: '主管拿著公文走進來：「假釋核准。這個月結束就可以收東西了。」\n你在{prison}的室友們安靜了兩秒，然後有人吹了一聲口哨。',
    choices: [
      { text: '跟這裡的室友好好道別', fx: { mood: 6, social: 4, aff: { hai: 5, pang: 5, tie: 5, mo: 5, tu: 5, zhe: 5 } },
        result: '大家沒說什麼好聽的話，但每個人都跟你握了手。' },
      { text: '先寫信給第九監所的老室友', fx: { mood: 4, aff: { lao: 4, bo: 4, kai: 4, prof: 4, roach: 4, big: 4 } },
        result: '信很短：「我出去了。你們也快了。」\n寫完你發現自己在笑。' },
      { text: '低調收拾，把企劃筆記收好', fx: { plan: 5, mood: 3 },
        result: '筆記本寫滿了。最後一頁你寫：「出去之後，第一件事——」' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

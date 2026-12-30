/*
 * 假釋與出獄復出事件（全部虛構）
 * system: true 的事件由引擎依狀況安排（不進隨機抽選），文字裡的 {rate} 會換成目前假釋通過率。
 * 選項可用 parole: 'submit'（提報假釋）／'wait'（過幾個月再問）。
 * 第四章（出獄後）可用 req.outN（復出第幾個月）、req.outType（'parole' 假釋／'full' 期滿）。
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  /* ───────── 假釋（系統事件） ───────── */

  // 假釋審查會（最終魔王）：親自上場打嘴砲對決，或交書面資料照通過率擲骰
  E.push({
    id: 'parole_hearing', who: 'board', system: true,
    title: '假釋審查會',
    text: '審查會的日子到了。教誨師在門口幫你整了整衣領：\n「你可以親自進去陳述，也可以只交書面資料。書面的話，照你的紀錄大概 {paroleLast}% 會過。」\n「親自講的話……就看你的嘴了。紀錄越好，委員越好說服。」',
    choices: [
      { text: '親自上場陳述（嘴砲對決・最終魔王：贏了直接過，輸了改照 {paroleFallback}% 擲骰）',
        duel: { opp: 'board', special: 'parole',
          win: { fx: { mood: 10, mouth: 2, edu: 2 }, result: '主任委員沉默了很久，在文件上簽了名。\n「你很會講。希望你出去以後，做的跟說的一樣好。」' },
          lose: { fx: { mood: -6 }, result: '「謝謝你的陳述。」\n主任委員的語氣很客氣。客氣到你心裡涼了一半。\n「我們會再看看你的書面資料。」——通過率打了折，剩 {paroleFallback}%。' } } },
      { text: '交書面資料就好（照通過率 {paroleLast}% 決定）', parole: 'roll', fx: { mood: -1 },
        result: '你把資料交出去，回舍房等。\n這一次，你決定讓紀錄自己說話。' }
    ]
  });

  E.push({
    id: 'parole_offer', who: 'guard', system: true,
    title: '提報假釋',
    text: '教誨師把你叫去：「你刑期過半了，監獄要幫你提報假釋。」\n你：「我可以考慮一下嗎？」教誨師：「不是你要不要報，是法律說要報。你只能決定附件要多厚。」\n他翻著你的資料：「照你現在的表現，我估通過率大概 {rate}%。」',
    choices: [
      { text: '什麼都不附，直接送', parole: 'submit', fx: { mood: 3 },
        result: '資料送出去了，薄薄一疊。\n接下來兩個月，你每天都在想委員會的人吃早餐了沒。' },
      { text: '附上更生計畫書（請教誨師幫忙寫）', req: { stat: { edu: { gte: 50 } } }, parole: 'submit', setFlag: 'parole_plan',
        fx: { plan: 3, stamina: -3 },
        result: '計畫書寫了三頁：住哪、做什麼、誰會盯著你。\n教誨師說：「這份比你的實況企劃像樣。」' },
      { text: '附上媽媽的支持信', req: { flag: 'mom_good' }, hide: true, parole: 'submit', setFlag: 'parole_momletter',
        fx: { mood: 5, edu: 1 },
        result: '媽媽的信只有一頁，字寫得很用力：「他回來，住家裡，我會盯著他。」\n教誨師把信放在最上面：「這種附件，委員會會看。」' },
      { text: '先用保管金賠償被害人 500 元，再送出', req: { money: { gte: 500 } }, parole: 'submit',
        fx: { money: -500, restitute: 500, edu: 1 },
        result: '你在匯款單的金額欄寫了 500，又在備註欄寫了「第一期」。\n教誨師把收據影本夾進資料：「這是犯後態度，委員會看得到。」' }
    ]
  });

  E.push({
    id: 'parole_pass', who: 'guard', system: true,
    title: '假釋通過',
    text: '主管拿著公文走進來：「2187，假釋核准。這個月結束就可以收東西了。」\n房裡安靜了兩秒，然後老董咳了一聲：「……恭喜。」',
    choices: [
      { text: '一個一個跟室友好好道別', setFlag: 'out_soon', fx: { mood: 6, social: 4, aff: { lao: 5, bo: 5, kai: 5, prof: 5, roach: 5, big: 5 } },
        result: '小凱哭得比你還慘。蟑螂塞給你一包科學麵：「外面比裡面難混，保重。」' },
      { text: '「冠軍要回歸了，各位不要太想我。」', setFlag: 'out_soon', fx: { mood: 8, mouth: 3, fans: 3, aff: { lao: -3, prof: -3 } },
        result: '大家給你一陣噓聲。你知道那是他們表達不捨的方式。大概啦。' },
      { text: '低調收拾，把企劃筆記收好', setFlag: 'out_soon', fx: { plan: 5, mood: 3 },
        result: '筆記本寫滿了。最後一頁你寫：「出去之後，第一件事——」\n然後你發現你還沒想好。' }
    ]
  });

  E.push({
    id: 'parole_fail', who: 'guard', system: true,
    title: '假釋駁回',
    text: '公文上只有一行：「悛悔實據尚有不足，不予許可。」\n你看了三次，還是那一行。下次最快要 4 個月後才能再提報。',
    choices: [
      { text: '接受，回去檢討哪裡不夠', fx: { edu: 3, mood: -6, mouth: -2 },
        result: '你把公文摺好夾進書裡。\n「悛悔」這兩個字，你查了字典才會念。' },
      { text: '在房裡大罵審查委員', fx: { mood: -2, mouth: 4, risk: 10, social: -2 },
        result: '罵得很大聲，罵完很空。\n主管在門口站了很久，你不確定他聽到多少。' },
      { text: '十天內寫復審書', fx: { edu: 2, mood: -3 },
        result: '收到處分書的隔天起，有十天可以提復審。\n同房的同學幫你改錯字，駁回理由你背到會念。' },
      { text: '找老董聊聊', req: { prison: 'main', mate: { lao: { gte: 40 } } }, hide: true, fx: { mood: 3, aff: { lao: 6 } },
        result: '老董說他第一次也被駁回。「第二次通過的人，比較不會再回來。」\n你不確定這是安慰還是統計。' }
    ]
  });

  /* 駁回的另外兩種寫法（效果相同）：引擎可依提報次數挑 parole_fail／parole_fail_2／parole_fail_3 */
  E.push({
    id: 'parole_fail_2', who: 'guard', system: true,
    title: '假釋駁回',
    text: '公文又來了，比上次厚一點，結論一樣：「不予許可。」\n理由欄寫著「再犯風險仍需觀察」。你算了一下，你已經被觀察很多年了。\n下次最快要 4 個月後才能再提報。',
    choices: [
      { text: '接受，回去檢討哪裡不夠', fx: { edu: 3, mood: -6, mouth: -2 },
        result: '你把公文摺好夾進書裡。\n「悛悔」這兩個字，你查了字典才會念。' },
      { text: '在房裡大罵審查委員', fx: { mood: -2, mouth: 4, risk: 10, social: -2 },
        result: '罵得很大聲，罵完很空。\n主管在門口站了很久，你不確定他聽到多少。' },
      { text: '十天內寫復審書', fx: { edu: 2, mood: -3 },
        result: '收到處分書的隔天起，有十天可以提復審。\n同房的同學幫你改錯字，駁回理由你背到會念。' },
      { text: '找老董聊聊', req: { prison: 'main', mate: { lao: { gte: 40 } } }, hide: true, fx: { mood: 3, aff: { lao: 6 } },
        result: '老董說他第一次也被駁回。「第二次通過的人，比較不會再回來。」\n你不確定這是安慰還是統計。' }
    ]
  });

  E.push({
    id: 'parole_fail_3', who: 'guard', system: true,
    title: '假釋駁回',
    text: '這次是教誨師親自來說的：「沒過。」他頓了一下：「委員會說你的進步看得到，只是還不夠久。」\n「不夠久」——在這裡，時間是唯一不缺的東西。下次最快要 4 個月後才能再提報。',
    choices: [
      { text: '接受，回去檢討哪裡不夠', fx: { edu: 3, mood: -6, mouth: -2 },
        result: '你把公文摺好夾進書裡。\n「悛悔」這兩個字，你查了字典才會念。' },
      { text: '在房裡大罵審查委員', fx: { mood: -2, mouth: 4, risk: 10, social: -2 },
        result: '罵得很大聲，罵完很空。\n主管在門口站了很久，你不確定他聽到多少。' },
      { text: '十天內寫復審書', fx: { edu: 2, mood: -3 },
        result: '收到處分書的隔天起，有十天可以提復審。\n同房的同學幫你改錯字，駁回理由你背到會念。' },
      { text: '找老董聊聊', req: { prison: 'main', mate: { lao: { gte: 40 } } }, hide: true, fx: { mood: 3, aff: { lao: 6 } },
        result: '老董說他第一次也被駁回。「第二次通過的人，比較不會再回來。」\n你不確定這是安慰還是統計。' }
    ]
  });

  /* ───────── 第三章：假釋準備（隨機） ───────── */

  E.push({
    id: 'p_prep', who: 'guard', chapter: [3], weight: 18,
    title: '假釋說明會',
    text: '教誨師在禮堂講假釋：「看的是你的悛悔實據、在監表現、出去以後的安排。」\n台下有人舉手：「那嘴砲很強算加分嗎？」大家都看向你。',
    choices: [
      { text: '認真抄筆記，回去寫更生計畫', setFlag: 'parole_plan', fx: { edu: 3, plan: 3, mood: -2 },
        result: '你的筆記比你國中三年加起來還多。' },
      { text: '「我要問的就是這個，謝謝。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 5, mouth: 3, social: 2, risk: 5 },
        result: '全場大笑。教誨師也笑了，然後在名單上你的名字旁邊畫了一個小圈。' },
      { text: '睡著了', fx: { stamina: 5, edu: -2 },
        result: '你夢到自己在假釋委員會面前打排位。委員說：「你這波太急了。」' }
    ]
  });

  E.push({
    id: 'p_mock', who: 'lao', chapter: [3], weight: 12, req: { mate: { lao: { gte: 45 } } },
    title: '老董的模擬面談',
    text: '老董把棉被摺成一張桌子，坐在後面當委員：\n「受刑人阿椅，你出去以後要做什麼？」',
    choices: [
      { text: '「腳踏實地，先找份工作。」', fx: { edu: 3, plan: 2, aff: { lao: 4 } },
        result: '老董點頭：「答得很無聊。委員最喜歡無聊。」' },
      { text: '「重返榮耀，拿回屬於我的王座。」', fx: { mood: 4, mouth: 3, plan: 3, aff: { lao: -2 } },
        result: '老董敲了敲棉被：「駁回。下一位。」' },
      { text: '「先回家吃我媽煮的飯。」', fx: { mood: 5, edu: 1, aff: { lao: 6 } },
        result: '老董沉默了一下，說：「這個答案，委員會記得。」' }
    ]
  });

  /* ───────── 第四章：出獄復出 ───────── */

  E.push({
    id: 'o_day1', who: 'mom', system: true,
    title: '出來的那一天',
    text: '鐵門打開，陽光很刺眼。\n你站在門口，手上只有一個塑膠袋。',
    choices: [
      { text: '媽媽站在對面，你走過去', req: { flag: 'mom_good' }, hide: true, fx: { mood: 10, edu: 2, mouth: -2 },
        result: '媽媽沒說「你瘦了」，只說：「回家吃飯。」\n你點頭，這次沒有說是過敏。' },
      { text: 'Ken 哥的車停在路邊，墨鏡還是沒拔', fx: { plan: 6, fans: 4, mood: 2 },
        result: 'Ken 哥：「歡迎回來！我第一支影片的標題都想好了。」\n你還沒坐穩，他已經開始錄了。' },
      { text: '自己搭公車回家', fx: { mood: -2, edu: 3, social: -2 },
        result: '門口沒有家人，只有更生保護會的人塞給你車票錢和一個便當。\n公車上沒人認得你。你戴好口罩，一半是怕被認出，一半是怕沒被認出。' }
    ]
  });

  E.push({
    id: 'o_first_stream', who: 'ken', chapter: [4], weight: 40, req: { outN: { lte: 2 }, count: { streams: { lte: 0 } } }, // count.lte 要引擎支援才會生效
    title: '復出第一場直播',
    text: 'Ken 哥：「第一場很重要，同時在線可能破紀錄。你要講什麼？」\n聊天室已經開始刷「他回來了」「他還敢回來」。',
    choices: [
      { text: '正式道歉，講清楚這幾年', fx: { edu: 5, fans: 4, mouth: -3, mood: -3 }, chain: { id: 'o_first_stream_2', after: 1 }, setFlag: 'o_apology',
        result: '你講了四十分鐘，沒有一句「但是」。\n聊天室慢了下來。' },
      { text: '照舊嘴砲：「冠軍回來了，該怕的人自己知道。」', fx: { fans: 10, mouth: 4, risk: 10 }, chain: { id: 'o_first_stream_2', after: 1 },
        result: '同時在線破紀錄。抖內破紀錄。檢舉也破紀錄。' },
      { text: '不提過去，直接打排位', fx: { fans: 5, plan: 3, mood: 2 }, chain: { id: 'o_first_stream_2', after: 1 },
        result: '你連輸五場。聊天室：「坐牢坐到手生」。\n你回：「這叫重新校準。」' }
    ]
  });

  E.push({
    id: 'o_first_stream_2', who: 'fan', chainOnly: true,
    title: '風向',
    text: '第一場直播的剪輯在網路上傳開了。\n椅子腿傳訊息：「留言區在吵架，你要不要看？」',
    choices: [
      { text: '去留言區一則一則回', req: { flag: 'o_apology' }, hide: true, fx: { fans: 6, social: 3, stamina: -4 },
        result: '有人說「我原諒你了」，有人說「我不會原諒你」。\n你都按了讚。' },
      { text: '開一場「回嗆酸民」特別節目', req: { stat: { mouth: { gte: 60 } } }, fx: { fans: 8, mouth: 4, risk: 12 },
        result: '節目效果滿分。觀護人看了大概不會給滿分。' },
      { text: '關掉手機，出門跑步', fx: { stamina: 4, mood: 4, fans: -3 },
        result: '在監所裡學到的事：有些聲音，不聽也不會怎樣。' }
    ]
  });

  E.push({
    id: 'o_probation', who: 'guard', chapter: [4], weight: 20, req: { outType: 'parole' },
    title: '觀護人報到',
    text: '保護管束期間要定期去地檢署報到。\n觀護人看著你：「聽說你有在直播？內容我們會看喔。」',
    choices: [
      { text: '準時報到，乖乖回答', fx: { edu: 4, mood: -2, mouth: -2 },
        result: '觀護人：「很好，下次也這樣。」\n你覺得自己又回到了點名時間。' },
      { text: '「那記得幫我按訂閱。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 4, mouth: 3, risk: 8 },
        result: '觀護人沒笑。她把這句話一字一字寫進紀錄。' },
      { text: '請她看看你的復出企劃', fx: { plan: 4, edu: 2 },
        result: '她翻了翻：「有計畫是好事。第七頁那個『嗆爆全世界』，建議拿掉。」' }
    ]
  });

  E.push({
    id: 'o_hater', who: 'sys', chapter: [4], weight: 14,
    title: '酸民帶風向',
    text: '一個帳號連續一週在每支影片底下留言：「更生人滾出網路」。\n它有三千個讚。',
    choices: [
      { text: '不理它，繼續做內容', fx: { mood: -4, plan: 3, edu: 1 },
        result: '第八天，它換了一句：「好啦，這支還不錯」。' },
      { text: '開直播逐字回嗆', req: { stat: { mouth: { gte: 55 } } }, fx: { fans: 7, mood: 4, mouth: 3, risk: 10 },
        result: '你贏了這場嘴砲。你也上了新聞：「前冠軍直播暴走」。' },
      { text: '私訊它：「要不要來我台上聊？」', fx: { fans: 4, social: 3, mood: -1 },
        result: '它真的來了。原來是一個十六歲、被你當年嗆哭過的玩家。\n你們聊了兩小時。' }
    ]
  });

  E.push({
    id: 'o_sponsor', who: 'ken', chapter: [4], weight: 12,
    title: '業配找上門',
    text: 'Ken 哥：「一家能量飲料要找你業配，腳本是『我在裡面最想喝的就是它』。」\n「錢不少。」',
    choices: [
      { text: '接，照腳本唸', fx: { money: 400, fans: -4, mood: 2 },
        result: '影片底下最高讚：「裡面明明只有三合一咖啡」。' },
      { text: '接，但腳本自己改', fx: { money: 250, fans: 4, plan: 3, stamina: -3 },
        result: '你改成：「在裡面喝不到，所以出來喝。」\n廠商說可以，Ken 哥說這個有流量。' },
      { text: '不接，先把內容做穩', fx: { edu: 2, plan: 2, mood: -2 },
        result: 'Ken 哥嘆氣：「你變了。」\n你說：「應該是吧。」' }
    ]
  });

  E.push({
    id: 'o_kai', who: 'kai', chapter: [4], weight: 18, req: { mate: { kai: { gte: 50 } } },
    title: '小凱來找你',
    text: '小凱也出來了，背著一個比他還大的電腦包：\n「冠軍，你說過要教我。我報名了下個月的線上賽。」',
    choices: [
      { text: '「好，從今天開始，每天八小時。」', setFlag: 'kai_coach', fx: { stamina: -5, plan: 5, edu: 3, aff: { kai: 10 } },
        result: '你第一次站在螢幕後面，看別人打。\n比自己打還緊張。' },
      { text: '開台直播「師徒雙排」', fx: { fans: 8, mood: 4, mouth: 2, aff: { kai: 5 } },
        result: '觀眾很愛小凱的慘叫。小凱很愛你喊「不要急」。' },
      { text: '「先去找份正常工作，比賽是加分。」', fx: { edu: 3, aff: { kai: -4 } },
        result: '小凱有點失望，但他點了頭。\n兩週後他傳訊息：「我在超商上班了，跟你一樣。」' }
    ]
  });

  E.push({
    id: 'o_bento', who: 'bo', chapter: [4], weight: 22, req: { flag: 'bo_promise' },
    title: '阿伯便當開幕',
    text: '阿伯的便當店開幕了，招牌上寫「火候」。\n「少年仔，你說好要來的。」他把圍裙丟給你。',
    choices: [
      { text: '圍裙穿上，切滷蛋', fx: { stamina: -6, money: 150, edu: 3, aff: { bo: 10 } },
        result: '你的刀工被阿伯評為「勉強可以出師」。\n客人說：「這個店員好像在哪看過。」' },
      { text: '開台幫阿伯宣傳', fx: { fans: 6, money: 80, aff: { bo: 5 } },
        result: '當天排隊排到巷口。阿伯一邊炒菜一邊罵：「誰叫你講這麼大聲！」' },
      { text: '「阿伯，我想先試試直播這條路。」', fx: { plan: 4, aff: { bo: -8 } },
        result: '阿伯沒說話，包了一個便當給你。\n「吃飽再拼。」' }
    ]
  });

  E.push({
    id: 'o_team', who: 'sys', chapter: [4], weight: 20, req: { flag: 'team_offer' },
    title: '前隊伍的邀請',
    text: '小飛打來：「隊上缺一個教練。不是選手，是教練。你要不要？」\n電話那頭，有你熟悉的鍵盤聲。',
    choices: [
      { text: '「我去。」', setFlag: 'coach_yes', fx: { edu: 4, plan: 6, mouth: -2 },
        result: '你第一次走進選手休息室，不是去比賽，是去教人別犯你犯過的錯。' },
      { text: '「我還能打，給我一個選手位置。」', fx: { mood: 4, mouth: 3, fans: 4, plan: -3 },
        result: '小飛：「冠軍，你的反應比三年前慢了 80 毫秒。」\n你知道他是對的。' },
      { text: '「讓我想想。」', fx: { mood: -2, plan: 2 },
        result: '你想了一個禮拜。那個禮拜，你看了他們每一場比賽。' }
    ]
  });

  E.push({
    id: 'o_book', who: 'sys', chapter: [4], weight: 16, req: { stat: { edu: { gte: 50 } } },
    title: '出版社的來信',
    text: '一家出版社來信：「我們讀過您在獄中寫的信，想談談出書的可能。」\n信裡附了一份合約草稿，書名欄空白。',
    choices: [
      { text: '簽約，認真寫', setFlag: 'writer_deal', fx: { edu: 4, plan: 5, stamina: -4, mood: -2 },
        result: '你寫了第一句：「我是在第九監所學會摺紙袋的。」\n然後寫不下去，又寫下去。' },
      { text: '要求書名叫《冠軍不會錯》', req: { stat: { mouth: { gte: 60 } } }, fx: { mouth: 3, fans: 3, mood: 3 },
        result: '編輯回信：「我們再討論。」\n這是你第三次在人生裡收到這句話。' },
      { text: '婉拒：「我還沒準備好。」', fx: { mood: 2, edu: 1 },
        result: '編輯說合約放著，有一天你想寫，再打給她。' }
    ]
  });

  E.push({
    id: 'o_drink', who: 'sys', chapter: [4], weight: 14,
    title: '慶祝出獄的酒局',
    text: '以前的朋友約你：「出來了要慶祝啊！今晚不醉不歸。」\n群組已經訂好包廂。',
    choices: [
      { text: '想起大隻的話，不去', req: { flag: 'big_sober' }, hide: true, fx: { edu: 4, mood: -2, stamina: 3 },
        result: '你傳訊息給大隻：「沒喝。」\n他回了一個字：「讚。」' },
      { text: '去，但只喝飲料', fx: { social: 4, mood: 3, stamina: -3 },
        result: '大家笑你變了。你說：「我是在裡面練的，你們不懂。」' },
      { text: '去，喝到天亮', fx: { mood: -3, stamina: -12, social: 2, fans: -3, risk: 15 },
        result: '隔天宿醉到中午，頭痛得像被整個工場踩過。\n手機裡有一支你在 KTV 嗆全世界的影片，已經被轉傳了。' },
      { text: '拒絕，回家陪媽媽', fx: { mood: 4, edu: 2, social: -3 },
        result: '媽媽煮了一桌菜，問你怎麼沒出去。\n你說外面的菜沒有比較好吃。' }
    ]
  });

  E.push({
    id: 'o_shady', who: 'sys', chapter: [4], weight: 10,
    title: '老朋友的「好機會」',
    text: '一個以前一起混的人傳訊息：「有個賺快錢的機會，你名氣大，幫忙帶一下就好。」\n訊息沒寫是什麼，但你大概知道。',
    choices: [
      { text: '直接封鎖', fx: { edu: 4, mood: 2, social: -2 },
        result: '封鎖鍵按下去的時候，你想到小凱。\n「高薪打工」，他當初也是這樣被騙的。' },
      { text: '把對話截圖報警', fx: { edu: 6, fans: 3, social: -4, stamina: -3 },
        result: '警察說謝謝你。這是你人生中第一次被警察道謝。' },
      { text: '「先聽聽看是什麼。」', fx: { money: 300, mood: -2, risk: 30 },
        result: '你只是「聽聽看」，錢就轉進來了。\n你看著那筆錢，手有點抖。\n觀護人下週約談，第一句就問：「最近跟誰聯絡？」' }
    ]
  });

  E.push({
    id: 'o_meme', who: 'ken', chapter: [4], weight: 16, req: { flag: 'meme_go' },
    title: '迷因帳號找你合作',
    text: 'Ken 哥：「那個一直剪你的迷因帳號，想找你本人一起拍。」\n「腳本是你對著鏡頭說『這把我閉眼都贏』，然後真的閉眼輸掉。」',
    choices: [
      { text: '拍！而且要拍到最好笑', fx: { fans: 10, mouth: 4, mood: 5 },
        result: '影片三天破百萬。你本人變成一個貼圖。\n你媽也在用。' },
      { text: '拍，但最後加一段認真的話', fx: { fans: 6, edu: 3, plan: 3 },
        result: '大部分人只看前十秒。但有人在留言說：「最後那段我看了三次。」' },
      { text: '不拍了，想做點別的', fx: { mood: -2, plan: 4, mouth: -3 },
        result: 'Ken 哥：「你知道你在拒絕什麼嗎？」\n你知道。這就是重點。' }
    ]
  });

  E.push({
    id: 'o_interview', who: 'sys', chapter: [4], weight: 12,
    title: '電視專訪',
    text: '一個談話節目邀你上通告，主題是「更生人的告白」。\n製作人說：「越慘越好，觀眾愛看。」',
    choices: [
      { text: '上，講真實的監所生活', fx: { fans: 6, edu: 3, mood: -2 }, chain: { id: 'o_interview_2', after: 1 },
        result: '你講了摺紙袋、阿伯的泡麵、老董的家書。\n主持人說：「沒有更慘的嗎？」' },
      { text: '上，照製作人要的哭', fx: { fans: 9, mood: -5, edu: -2 }, chain: { id: 'o_interview_2', after: 1 },
        result: '收視很好。你回家看重播，不太認得電視上那個人。' },
      { text: '不上', fx: { mood: 2, plan: 2 },
        result: '製作人說「你會後悔」。\n下週他們找了另一個更生人，哭得很專業。' }
    ]
  });

  E.push({
    id: 'o_interview_2', who: 'mom', chainOnly: true,
    title: '節目播出之後',
    text: '節目播出後，媽媽打電話來：「鄰居都在看。」\n停了一下：「你在裡面，真的有好好吃飯嗎？」',
    choices: [
      { text: '「有啦，阿伯煮的泡麵超好吃。」', fx: { mood: 5, edu: 1 },
        result: '媽媽笑了：「什麼時候帶阿伯來家裡。」' },
      { text: '回家吃飯', fx: { mood: 7, stamina: 4, plan: -2 },
        result: '那天晚上你什麼內容都沒做。那天晚上很好。' }
    ]
  });

  E.push({
    id: 'o_rank', who: 'ayi', chapter: [4], weight: 12,
    title: '重回排位',
    text: '你登入了以前的帳號。牌位已經掉到你沒看過的顏色。\n隊友看到你的名字：「是本人？？」',
    choices: [
      { text: '認真爬分，一場一場打回來', fx: { stamina: -6, plan: 5, mood: 3, mouth: -1 },
        result: '一個月後，你回到了「普通強」。\n你發現普通強也挺好的。' },
      { text: '開語音嗆隊友：「跟著冠軍走就對了」', fx: { mood: 5, mouth: 4, fans: 4, risk: 6 },
        result: '你們輸了。隊友把對話錄下來上傳了。\n標題：「冠軍還是那個冠軍（貶義）」。' },
      { text: '改用新帳號，誰也不知道你是誰', fx: { mood: 4, stamina: -2, fans: -2 },
        result: '沒人認得你的時候，你玩得最開心。' }
    ]
  });

  E.push({
    id: 'o_mom', who: 'mom', chapter: [4], weight: 12,
    title: '媽媽的 IG',
    text: '媽媽終於學會發限動了。第一則是你在吃飯，配字：「我兒子回家了」。\n底下有兩百個留言。',
    choices: [
      { text: '幫媽媽一則一則回留言', fx: { mood: 5, fans: 3, stamina: -2 },
        result: '有人問：「阿姨，他在家會嘴砲嗎？」\n媽媽回：「會，但小聲一點了。」' },
      { text: '「媽，刪掉啦，很丟臉。」', fx: { mood: -3, mouth: 1 },
        result: '媽媽沒刪。她說：「我等了五十個月，讓我發一下。」' }
    ]
  });

  E.push({
    id: 'o_quiet', who: 'sys', chapter: [4], repeat: true, cooldown: 1, weight: 3,
    title: '普通的一天',
    text: '鬧鐘響了，你自己起床，沒有人點名。\n你還是習慣在六點醒來。',
    choices: [
      { text: '去公園走走', fx: { mood: 3, stamina: 2 }, result: '陽光沒有隔著鐵窗。你多站了一下。' },
      { text: '寫一點企劃', fx: { plan: 3, mood: -1 }, result: '企劃第一行：「不要再進去。」你覺得這行很有力。' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

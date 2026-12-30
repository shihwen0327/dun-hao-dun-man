/*
 * 事件資料（全部虛構）
 *
 * 事件欄位：
 *   id        唯一代號
 *   who       顯示頭像的角色代號（data/characters.js）
 *   chapter   可出現的章節陣列
 *   month     [最早月, 最晚月]
 *   weight    抽中權重（預設 10）
 *   repeat    true＝可重複出現（預設只出現一次）
 *   cooldown  可重複事件的冷卻月數
 *   chainOnly true＝只能被前一個事件「連鎖」帶出來，不會被隨機抽到
 *   pre       true＝月初強制事件（在排行動之前發生）
 *   req       出現條件：{ workshop, flag, notFlag, stat: { mouth: { gte: 60 } }, money: { gte }, grade: { lte: 3 }（三級以上） }
 *   choices   選項陣列：
 *     text      選項文字
 *     req       選項條件（同上，另可用 item: 'noodle'）；不符合會變灰並顯示原因
 *     hide      true＝不符合條件時直接隱藏
 *     fx        數值變化：stamina 體力、mood 心情、social 人際、edu 教化、mouth 嘴砲、fans 粉絲、
 *               money 勞作金、plan 企劃、risk 本月違規機率(%)、viol 直接違規次數、work 本月作業分加成、
 *               aff: { lao: 5 } 室友好感、item: { noodle: -1 } 道具增減
 *     setFlag   設定旗標（字串或陣列）
 *     chain     { id, after } 幾個月後觸發下一段
 *     setWorkshop 設定工場
 *     result    選完後顯示的文字
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  /* ───────── 第一章：新收適應 ───────── */

  E.push({
    id: 'intake', who: 'guard', chapter: [1], month: [1, 1], pre: true,
    title: '新收調查：冠軍你會什麼？',
    text: '主管翻著你的資料：「職業欄寫『電競選手、實況主、意見領袖』……意見領袖？」\n你：「就是很多人聽我的意見。」\n主管遞來一張表：「很好。那你先填工場志願。」',
    choices: [
      { text: '志願填摺紙袋工場：「手速是我的專業。」', setWorkshop: 'bag', fx: { mouth: 2 },
        result: '主管：「志願是參考用的。」最後還是分到摺紙袋。\n你的 APM 一分鐘三百，紙袋一分鐘三個。專業跟專業之間，有一道很深的鴻溝。' },
      { text: '志願填食品工場：「我開台吃過一百種泡麵，我懂吃。」', setWorkshop: 'food', fx: { mood: 3 },
        result: '主管：「志願是參考用的。」你剛好被分到食品工場。\n主管：「我們是做鳳梨酥。」你：「那我也懂。」主管：「你不懂。」' },
      { text: '志願填洗衣工場：「我想洗心革面，從洗衣服開始。」', setWorkshop: 'laundry', fx: { edu: 3, mouth: -2 },
        result: '主管：「志願是參考用的。」但他在資料上補了一句：「態度尚可」。\n你被分到洗衣工場。這是你入監後的第一個好評。' }
    ]
  });

  E.push({
    id: 'lao_1', who: 'lao', chapter: [1], month: [1, 3], weight: 30,
    title: '房長的三條規矩',
    text: '老董躺在房裡唯一的下鋪——房長的位子——其他人都打地鋪。\n他眼睛都沒睜開，眼睛都沒睜開：\n「新來的同學，這間三條規矩。一，廁所照排班。二，電視我說了算。三，不要讓我聽到『你知道我是誰嗎』。」',
    choices: [
      { text: '「你知道我是誰嗎？」', req: { stat: { mouth: { gte: 60 } } },
        fx: { mood: 6, mouth: 3, social: -3, risk: 5, aff: { lao: -10 } }, setFlag: 'lao_bad',
        chain: { id: 'lao_2', after: 3 },
        result: '老董沉默三秒：「知道，你是 2187。」\n全房笑翻。你也笑了，但笑得比較小聲。' },
      { text: '乖乖點頭，主動去刷廁所', fx: { stamina: -5, social: 3, mouth: -2, aff: { lao: 8 } },
        chain: { id: 'lao_2', after: 3 },
        result: '老董睜開一隻眼：「嗯，手腳還算俐落。」\n你刷著馬桶想：世界冠軍的手，原來也能拿來做這個。' },
      { text: '遞上一包科學麵當見面禮（12 元）', req: { money: { gte: 12 } },
        fx: { money: -12, social: 2, aff: { lao: 12 } }, setFlag: 'lao_snack',
        chain: { id: 'lao_2', after: 3 },
        result: '老董收下，捏碎，撒粉，搖了三下：「年輕人，懂事。」\n你第一次覺得 12 元這麼有份量。' }
    ]
  });

  E.push({
    id: 'lao_2', who: 'lao', chainOnly: true,
    title: '老董的家書',
    text: '老董把你叫到旁邊，小聲說：「我的字很醜，女兒說看不懂。你幫我寫封信，我唸，你寫。」\n他從枕頭底下拿出一張折了很多次的照片。',
    choices: [
      { text: '認真一字一字幫他寫', fx: { stamina: -2, edu: 3, mood: 2, aff: { lao: 10 } }, setFlag: 'lao_letter',
        result: '老董唸到一半停下來，說「這句不要寫」。\n你沒問是哪一句。那天晚上，他把他的泡麵分你一半。' },
      { text: '用實況腔寫：「家人們，爸爸在這邊過得很充實」', req: { stat: { mouth: { gte: 50 } } },
        fx: { mood: 5, mouth: 2, aff: { lao: 3 } },
        result: '一個月後女兒回信：「爸，你是不是被盜帳號？」\n老董看完笑到咳嗽，說下次還找你寫。' },
      { text: '「我的字很貴，一封一包泡麵。」', fx: { mouth: 2, social: -2, aff: { lao: -8 }, item: { noodle: 1 } },
        result: '老董真的給了你一包泡麵，然後整整一週沒再跟你說話。\n泡麵很好吃。氣氛很難吃。' }
    ]
  });

  E.push({
    id: 'bo_1', who: 'bo', chapter: [1], month: [1, 4], weight: 25,
    title: '牢飯評論家',
    text: '晚餐的滷肉送進來，阿伯夾一塊、嚼兩下、搖頭：\n「火候差三分鐘，醬油下太早，冰糖根本沒放。」\n他轉頭看你：「少年仔，你有泡麵嗎？我教你一個改造法。」',
    choices: [
      { text: '拿出泡麵請阿伯改造', req: { item: 'noodle' },
        fx: { mood: 8, item: { noodle: -1 }, aff: { bo: 12 } }, chain: { id: 'bo_2', after: 2 },
        result: '阿伯用熱水、半顆滷蛋和一點醬汁，做出一碗你這輩子吃過最好吃的泡麵。\n你差點開口說「這個可以開台」，但忍住了。' },
      { text: '「阿伯，我吃播破十萬觀看，美食我比你懂。」', req: { stat: { mouth: { gte: 50 } } },
        fx: { mood: 3, mouth: 2, aff: { bo: -5 } }, setFlag: 'bo_rival', chain: { id: 'bo_2', after: 2 },
        result: '阿伯不怒反笑：「好，下次我們比一場。」\n你突然有種在世界賽被對手點名的感覺。' },
      { text: '認真請教：「醬油為什麼不能早下？」', fx: { edu: 2, social: 2, aff: { bo: 6 } }, chain: { id: 'bo_2', after: 2 },
        result: '阿伯講了四十分鐘，從醬油講到他辦過的三百桌喜酒。\n你記住了一件事：火候，就是耐心。' }
    ]
  });

  E.push({
    id: 'bo_2', who: 'bo', chainOnly: true,
    title: '舍房泡麵創意賽',
    text: '阿伯宣布舉辦「第一屆舍房泡麵創意賽」，評審是老董。\n獎品是一包沒拆過的科學麵。全房氣氛比世界賽決賽還緊繃。',
    choices: [
      { text: '用冠軍手速挑戰「三十秒極速泡麵」', fx: { mood: 5, mouth: 2, aff: { bo: 3 } },
        result: '你在三十秒內完成。老董咬一口：「硬的。」\n全場最快，也全場最後一名。' },
      { text: '不參賽，當阿伯的助手', fx: { social: 4, stamina: -2, aff: { bo: 10, lao: 2 } }, setFlag: 'bo_apprentice',
        result: '你負責切滷蛋。阿伯說你的刀工「有救」。\n這是他給人最高的評價。' },
      { text: '私下開賭盤，賭誰會贏', req: { stat: { mouth: { gte: 60 } } },
        fx: { mood: -2, social: -2, mouth: 2, risk: 15, aff: { bo: -3, lao: -3 } },
        result: '賭盤很熱絡，直到老董說：「這間不准賭，你想害大家被記？」\n你把下注的科學麵一包一包還回去。還到最後一包，發現自己倒貼了一包。' }
    ]
  });

  E.push({
    id: 'visit_mom', who: 'mom', chapter: [1], month: [2, 4], weight: 30,
    title: '第一次會客',
    text: '隔著玻璃，媽媽拿起電話，第一句是「你瘦了」。\n第二句是：「你粉絲在你 IG 底下吵架，有人說你活該，有人說要等你。」',
    choices: [
      { text: '嘴硬：「我這是閉關修練，出去直接變賽亞人。」', fx: { mood: 3, mouth: 3, fans: 2, money: 300 },
        result: '媽媽沒笑，只說：「保管金幫你存了三百，省著用。」\n三十分鐘到了。你的修練，好像少了點什麼。' },
      { text: '好好跟媽媽道歉', fx: { mood: 6, edu: 3, mouth: -3, money: 300 }, setFlag: 'mom_good',
        result: '你講到一半就說不下去了。媽媽說：「好啦，在裡面要吃飽。」\n出會客室時，你用袖子擦了一下臉，說是過敏。' },
      { text: '拜託媽媽幫你在 IG 發「阿椅很好，請等他」', fx: { fans: 10, mood: -3, money: 200 }, setFlag: 'mom_ig',
        result: '媽媽：「限動要怎麼發？要按哪裡？」\n你在玻璃這頭比手畫腳二十分鐘。最後她發成了貼文，還打錯字：「阿椅很好，請等他們」。\n留言區：「他們是誰」。粉絲熱度意外上升。' }
    ]
  });

  E.push({
    id: 'fan_letter', who: 'fan', chapter: [1], month: [2, 6], weight: 20,
    title: '椅子腿的來信',
    text: '頭號粉絲「椅子腿」寄來一封信，附一張手繪的你，畫得比本人帥三倍。\n信末寫：「你出來，我第一個抖內。」',
    choices: [
      { text: '認真寫一封長長的回信（郵票 10 元）', req: { money: { gte: 10 } },
        fx: { money: -10, fans: 6, mood: 4 }, chain: { id: 'fan_reply', after: 2 },
        result: '你寫了三張信紙，刪掉了五次「我是被陷害的」。\n最後留下的，是一句「謝謝你還在」。' },
      { text: '回一句：「感謝支持，下次用好一點的紙。」', req: { stat: { mouth: { gte: 50 } }, money: { gte: 10 } },
        fx: { money: -10, fans: 2, mouth: 2, mood: 2 }, setFlag: 'fan_cold', chain: { id: 'fan_reply', after: 2 },
        result: '寄出去之後，你有點後悔。\n但嘴砲就像手速，練久了就停不下來。' },
      { text: '不回，把畫貼在床頭', fx: { mood: 6, fans: -2 },
        result: '每天睡前，畫裡帥三倍的你都在看你。\n有點勵志，也有點壓力。' }
    ]
  });

  E.push({
    id: 'fan_reply', who: 'fan', chainOnly: true,
    title: '回信被貼上網了',
    text: 'Ken 哥來信：「椅子腿把你的回信拍照放上網了，現在有點熱。要不要處理？」',
    choices: [
      { text: '讓它自然發酵：「冠軍親筆，他變溫柔了」', req: { notFlag: 'fan_cold' }, hide: true,
        fx: { fans: 8, mouth: -1, mood: 3 },
        result: '貼文三萬個讚。最高讚留言：「原來他會講人話」。\n你不確定這是稱讚。' },
      { text: '讓它自然發酵：「他在裡面還是很機車 XD」', req: { flag: 'fan_cold' }, hide: true,
        fx: { fans: 5, mood: -2, mouth: 1 },
        result: '粉絲跟酸民在留言區吵了兩千樓。\n熱度有了，但你媽也看到了。' },
      { text: '請 Ken 哥出面發「官方回應」', fx: { fans: 3, plan: 5 },
        result: 'Ken 哥寫了一篇聲明，用了七次「感恩」和三次「沉澱」。\n你在復出企劃裡記下：以後聲明要自己寫。' }
    ]
  });

  E.push({
    id: 'meme', who: 'ken', chapter: [1], month: [3, 6], weight: 15,
    title: '你的舊影片變迷因了',
    text: 'Ken 哥的信：「你三年前那句『這把我閉眼都贏』，被剪成迷因，在短影音瘋傳。配你輸掉那場的畫面。」\n信裡附了一張截圖，你的臉被 P 上了一副墨鏡。',
    choices: [
      { text: '「讓它傳，順勢經營。」', fx: { fans: 10, plan: 4, mood: 2, mouth: 1 },
        result: 'Ken 哥回：「收到！這個有流量！」\n你在牢裡，變成了外面最紅的梗。這很難說是好事。' },
      { text: '「請他們下架，太丟臉了。」', fx: { fans: -5, mood: 3, edu: 1 },
        result: '檢舉了兩百支，冒出四百支。\n你學到一件事：網路上的東西，跟刑期一樣，不會因為你不爽就消失。' },
      { text: '寫信給迷因作者：「授權費呢？」（郵票 10 元）', req: { stat: { mouth: { gte: 60 } }, money: { gte: 10 } },
        fx: { fans: 6, mouth: 3, money: -10 },
        result: '作者把你的信也做成了迷因：「冠軍在獄中討授權費」。\n第二波流量來了。授權費沒有。' }
    ]
  });

  /* ───────── 工場專屬事件 ───────── */

  E.push({
    id: 'ws_bag', who: 'ayi', chapter: [1, 2], month: [2, 6], weight: 20, req: { workshop: 'bag' },
    title: '紙袋之神',
    text: '工場裡有個人被叫「紙袋之神」，據說一天能摺一千個。\n他看了你一眼：「聽說你是世界冠軍？」',
    choices: [
      { text: '「冠軍不接受第二名。來比。」', fx: { stamina: -8, money: 60, mood: 4, mouth: 2, work: 1 },
        result: '你輸了，輸了兩百個。\n但主管在作業紀錄上，給了你這個月最高的一筆。' },
      { text: '虛心偷學他的手法', fx: { edu: 2, social: 2, work: 1 },
        result: '原來訣竅在「不要想」。\n你想了很久要怎麼不要想。' },
      { text: '找角落偷懶摸魚', fx: { stamina: 5, edu: -2, risk: 5 },
        result: '你在紙袋堆後面打了個盹，夢到自己在摺世界賽獎盃。\n醒來時，主管就站在旁邊。' }
    ]
  });

  E.push({
    id: 'ws_food', who: 'ayi', chapter: [1, 2], month: [2, 6], weight: 20, req: { workshop: 'food' },
    title: '瑕疵品鳳梨酥',
    text: '一盒鳳梨酥壓到變形，品管說要報廢。\n金黃色的酥皮在燈下發光，像一座小小的獎盃。',
    choices: [
      { text: '照規定報廢', fx: { edu: 3, mood: -2, work: 1 },
        result: '你親手把它們倒進報廢桶。\n那一刻，你理解了什麼叫做「教化」。' },
      { text: '偷吃一顆', fx: { risk: 12, edu: -1 },
        result: '好吃。真的好吃。\n你嚼的時候，監視器的紅燈也在一閃一閃。接下來一整天，你都在想那盞紅燈有沒有錄到。' },
      { text: '說服品管：「我是專業試吃員，讓我把關。」', req: { stat: { mouth: { gte: 70 } } },
        fx: { mood: 4, mouth: 3, edu: -1, risk: 6 },
        result: '品管差點被說服，直到你補了一句「我在外面試吃都有收錢」。' }
    ]
  });

  E.push({
    id: 'ws_laundry', who: 'ayi', chapter: [1, 2], month: [2, 6], weight: 20, req: { workshop: 'laundry' },
    title: '粉紅色的制服',
    text: '有人把紅襪子丟進白衣服那一槽。\n一整批制服變成粉紅色，主管臉色比制服還紅：「誰幹的？」',
    choices: [
      { text: '站出來扛（其實不是你）', fx: { edu: 2, social: 6, stamina: -5, mood: -3 },
        result: '你被罰重洗兩百件。\n但從那天起，工場的人開始叫你「椅哥」。' },
      { text: '當場推理抓出真凶', fx: { social: -3, edu: 1, mood: 4, mouth: 2, work: 1 },
        result: '你從襪子的尺寸和線頭推理出犯人。\n主管很滿意，犯人很不滿意。' },
      { text: '宣稱：「這是限定聯名款。」', req: { stat: { mouth: { gte: 60 } } },
        fx: { mood: 6, social: 3, risk: 6, mouth: 2 },
        result: '全工場笑了五分鐘。主管沒笑。\n但他嘴角動了一下，你確定你有看到。' }
    ]
  });

  /* ───────── 可重複的日常事件 ───────── */

  E.push({
    id: 'rollcall', who: 'guard', chapter: [1, 2, 3], repeat: true, cooldown: 2, weight: 12,
    title: '點名',
    text: '主管：「2187！」\n在這裡，你的名字是四個數字。',
    choices: [
      { text: '「有！」', fx: { edu: 1 },
        result: '平凡，正確，無聊。這就是監所生活的節奏。' },
      { text: '「有！冠軍在此！」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 4, mouth: 2, risk: 8 },
        result: '室友在憋笑。主管在寫字。\n你不知道他寫了什麼，但你知道那不是讚美。' },
      { text: '恍神，慢了三秒才回', fx: { edu: -2, mood: 1, risk: 3 },
        result: '主管又喊了一次，語氣多了兩個驚嘆號。' }
    ]
  });

  E.push({
    id: 'tv', who: 'lao', chapter: [1, 2, 3], repeat: true, cooldown: 6, weight: 8, req: { grade: { lte: 3 } }, // 三級以上舍房才有電視
    title: '搶遙控器',
    text: '晚間電視時間。體育台在轉播國際電競賽，你的前隊伍正在打八強。\n老董：「看八點檔。」',
    choices: [
      { text: '讓給老董', fx: { mood: -4, aff: { lao: 4 } },
        result: '八點檔裡，有人被陷害、有人失憶、有人突然有雙胞胎。\n你看得比電競賽還投入。' },
      { text: '現場幫八點檔做賽評：「這個走位太差了！」', req: { stat: { mouth: { gte: 50 } } },
        fx: { social: 5, mood: 5, mouth: 2, aff: { lao: 2, bo: 3 } },
        result: '「主角這波進場時機完全錯誤，對面有三個人。」\n全房笑翻。老董說明天繼續。' },
      { text: '據理力爭：「我前隊友在打欸！」', fx: { mood: 2, risk: 6, aff: { lao: -6 } },
        result: '最後轉到電競台，剛好看到你前隊伍輸掉。\n大家都很安靜。比八點檔還悲劇。' }
    ]
  });

  E.push({
    id: 'quiet', who: 'sys', chapter: [1, 2, 3], repeat: true, cooldown: 1, weight: 3,
    title: '平靜的一天',
    text: '今天什麼事都沒發生。\n在這裡，什麼事都沒發生，就是好事。',
    choices: [
      { text: '寫日記', fx: { edu: 1, plan: 2 }, result: '你寫下：「今天沒事。」然後劃掉，改成：「今天沒事，但我有在想事情。」' },
      { text: '發呆看天花板', fx: { mood: 2, stamina: 2 }, result: '天花板有 47 道裂痕。你數了三次，都是 47。' }
    ]
  });

  /* ───────── 系統事件（不進抽選池） ───────── */
  D.systemEvents = {
    sick: {
      id: 'sick', who: 'sys', title: '病舍',
      text: '你倒下了。醒來時在病舍，旁邊的人在咳嗽，點滴一滴一滴掉。\n這個月的行動，全部作廢。'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

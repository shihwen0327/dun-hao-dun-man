(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  E.push({
    id: 'hai_1', who: 'hai', chapter: [2, 3], weight: 12, title: '等魚上鉤', text: '阿海說以前出海，魚不會因為你一直催就上鉤。\n「人也是啦，急了只會把線扯斷。」',
    choices: [
      { text: '請他教你怎麼等', fx: { edu: 3, mood: -2, aff: { hai: 8 } }, chain: { id: 'hai_2', after: 2 }, result: '阿海教你看水面。這裡沒有海，他只好看你的臉。' },
      { text: '陪他聊海上的日子', fx: { social: 3, mood: 2, aff: { hai: 7 } }, chain: { id: 'hai_2', after: 3 }, result: '他講到浪聲，整個人安靜了一點。' },
      { text: '「那我等放飯，應該比較快。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { hai: 3 } }, chain: { id: 'hai_2', after: 2 }, result: '阿海笑你沒出息，接著問今天幾點放飯。' }
    ]
  });
  E.push({
    id: 'hai_2', who: 'hai', chainOnly: true, title: '沒寄出的信', text: '阿海寫給女兒的信停在第一行。\n「我不知道怎麼跟她說，海離我很遠。」',
    choices: [
      { text: '陪他把想說的先寫下來', fx: { edu: 3, mood: -2, aff: { hai: 8 } }, chain: { id: 'hai_3', after: 2 }, result: '他寫了幾行，沒有一句提到浪，卻句句都像在岸邊。' },
      { text: '提醒他女兒想知道的是他', fx: { social: 3, mood: 2, aff: { hai: 7 } }, chain: { id: 'hai_3', after: 3 }, result: '阿海點頭，把信紙重新攤平。' },
      { text: '幫他把信封地址抄整齊', fx: { edu: 2, social: 2, aff: { hai: 5 } }, chain: { id: 'hai_3', after: 2 }, result: '字沒有變漂亮，至少每個字都看得懂。' }
    ]
  });
  E.push({
    id: 'hai_3', who: 'hai', chainOnly: true, title: '岸邊的約定', text: '阿海收到女兒回信，裡面畫了一艘小船。\n他說出去後想帶她去看真正的海。',
    choices: [
      { text: '祝他們慢慢把日子補回來', fx: { mood: 5, social: 2, aff: { hai: 8 } }, setFlag: 'hai_daughter', result: '他把小船收進胸前口袋。這回沒有急著說笑。' },
      { text: '說你可以陪他想行程', fx: { plan: 3, edu: 2, aff: { hai: 7 } }, result: '阿海說先從確認車班開始，出海人也要看時刻表。' },
      { text: '「記得看天氣，我不想暈船上新聞。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, aff: { hai: 4 } }, result: '阿海說你連出門都先想標題。' }
    ]
  });

  E.push({
    id: 'pang_1', who: 'pang', chapter: [2, 3], weight: 12, title: '聊天室舊帳', text: '胖達認出你以前直播聊天室的帳號。\n「我以前是 HATER，罵得很認真。」',
    choices: [
      { text: '問他當時為什麼那麼討厭你', fx: { edu: 3, mood: -2, aff: { pang: 8 } }, chain: { id: 'pang_2', after: 2 }, result: '他說你講話太滿。你想反駁，發現證據很多。' },
      { text: '承認以前有些話很欠修', fx: { social: 3, edu: 2, aff: { pang: 7 } }, chain: { id: 'pang_2', after: 3 }, result: '胖達說至少你還知道。這句算半個和解。' },
      { text: '「你留言有訂閱嗎？我以前有業績。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { pang: 3 } }, chain: { id: 'pang_2', after: 2 }, result: '他說現在可以退訂你的嘴。' }
    ]
  });
  E.push({
    id: 'pang_2', who: 'pang', chainOnly: true, title: '這次不是開噴', text: '胖達說他以前替朋友的詐騙案扛責任，覺得自己很講義氣。\n後來才知道朋友早就把他當免洗帳號。',
    choices: [
      { text: '陪他分清義氣和被利用', fx: { edu: 4, mood: -2, aff: { pang: 8 } }, chain: { id: 'pang_3', after: 2 }, result: '他沉默了一會，說這比外送評分難看懂。' },
      { text: '說你也常把大聲當成有理', fx: { social: 3, edu: 2, aff: { pang: 7 } }, chain: { id: 'pang_3', after: 3 }, result: '胖達說這次你講得像個人。你收下這個稱讚。' },
      { text: '先聽完，不急著替他下結論', fx: { mood: 2, social: 2, aff: { pang: 6 } }, chain: { id: 'pang_3', after: 2 }, result: '他把整件事講完，沒有再把責任全丟給別人。' }
    ]
  });
  E.push({
    id: 'pang_3', who: 'pang', chainOnly: true, title: '粉絲管理員', text: '胖達說出去後想幫你管粉絲社群。\n「以前我負責開噴，現在可以負責刪垃圾留言。」',
    choices: [
      { text: '答應讓他試著當管理員', fx: { fans: 4, social: 2, aff: { pang: 8 } }, setFlag: 'pang_fan', result: '他說先寫規則。第一條：本人不能半夜情緒發文。' },
      { text: '先一起訂社群守則', fx: { edu: 3, plan: 3, aff: { pang: 7 } }, result: '胖達列了禁止人身攻擊。你問這條是不是有個人經驗。' },
      { text: '「你先保證不把我踢出群。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { pang: 4 } }, result: '他說看你表現。管理員權限還沒拿到，氣勢先拿到了。' }
    ]
  });

  E.push({
    id: 'tie_1', who: 'tie', chapter: [2, 3], weight: 12, title: '數到十', text: '鐵哥看你快要回嘴，抬手比了個停。\n「數到十再開口。省下來的事，比你想的多。」',
    choices: [
      { text: '照他的方式數完再說', fx: { mouth: -3, edu: 3, aff: { tie: 8 } }, chain: { id: 'tie_2', after: 2 }, result: '你數到十，對方已經走了。鐵哥說這就是成果。' },
      { text: '問他以前怎麼學會忍住', fx: { edu: 3, mood: -2, aff: { tie: 7 } }, chain: { id: 'tie_2', after: 3 }, result: '他說吃過幾次虧，就不想再花時間重吃。' },
      { text: '「我數到十，觀眾都退光了。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, aff: { tie: 3 } }, chain: { id: 'tie_2', after: 2 }, result: '鐵哥說那就數快一點。你沒找到反駁角度。' }
    ]
  });
  E.push({
    id: 'tie_2', who: 'tie', chainOnly: true, title: '搜房前的提醒', text: '搜房前，鐵哥提醒大家照規矩收好物品。\n「不要等事情來了，才想自己有沒有準備。」',
    choices: [
      { text: '跟他一起檢查床位', fx: { edu: 3, social: 2, aff: { tie: 8 } }, chain: { id: 'tie_3', after: 2 }, result: '檢查完一切照規矩。鐵哥點頭，像是給你蓋章。' },
      { text: '請他教你怎麼不被挑釁帶走', fx: { mouth: -3, edu: 3, aff: { tie: 7 } }, chain: { id: 'tie_3', after: 3 }, result: '他說先把聲音放低，再決定要不要講。' },
      { text: '承認你還是很容易嘴快', fx: { edu: 2, mood: 2, aff: { tie: 6 } }, chain: { id: 'tie_3', after: 2 }, result: '鐵哥說看得出來，所以才教你。' }
    ]
  });
  E.push({
    id: 'tie_3', who: 'tie', chainOnly: true, title: '開口以前', text: '鐵哥說他在嚴管區待久了，最懂一句話能多惹幾件事。\n「你現在會停一下了。」',
    choices: [
      { text: '謝謝他，繼續練自制', fx: { mouth: -4, edu: 4, aff: { tie: 8 } }, setFlag: 'tie_control', result: '他說不必謝，記得數到十就好。你數了一次。' },
      { text: '答應遇事先找教誨師談', fx: { edu: 3, social: 2, aff: { tie: 7 } }, result: '鐵哥說按程序處理，通常比較省事。' },
      { text: '「我現在只在心裡開台。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, aff: { tie: 3 } }, result: '鐵哥說那也要記得關麥。' }
    ]
  });

  E.push({
    id: 'mo_1', who: 'mo', chapter: [2, 3], weight: 12, title: '本子裡的街', text: '默仔的本子畫著一條很細的街，招牌和窗框都清清楚楚。\n他把本子轉向你，沒有說話。',
    choices: [
      { text: '仔細看完，問他畫的是哪裡', fx: { social: 3, edu: 2, aff: { mo: 8 } }, chain: { id: 'mo_2', after: 2 }, result: '他用筆尖指著一間小店，像是怕把畫碰壞。' },
      { text: '請他教你畫窗戶', fx: { edu: 4, mood: 2, aff: { mo: 7 } }, chain: { id: 'mo_2', after: 3 }, result: '你畫出一個像監視窗的東西。他沒有笑。' },
      { text: '安靜坐在旁邊陪他畫', fx: { mood: 3, social: 2, aff: { mo: 6 } }, chain: { id: 'mo_2', after: 2 }, result: '紙上多了一個小小的人影，坐在路邊。' }
    ]
  });
  E.push({
    id: 'mo_2', who: 'mo', chainOnly: true, title: '舊直播間', text: '默仔照你描述，畫出你以前的直播房間。\n桌上的水杯、椅背和牆角都像真的。',
    choices: [
      { text: '告訴他那裡也有安靜的時候', fx: { mood: 3, edu: 2, aff: { mo: 8 } }, chain: { id: 'mo_3', after: 2 }, result: '他在畫面角落留了一小塊空白，說那裡可以放窗。' },
      { text: '指出你記得的一盞燈', fx: { social: 2, edu: 3, aff: { mo: 7 } }, chain: { id: 'mo_3', after: 3 }, result: '他把燈的位置改了兩次，最後才點頭。' },
      { text: '問他怎麼記得這麼細', fx: { edu: 3, mood: 2, aff: { mo: 6 } }, chain: { id: 'mo_3', after: 2 }, result: '他小聲說，畫下來比較不容易忘。' }
    ]
  });
  E.push({
    id: 'mo_3', who: 'mo', chainOnly: true, title: '送你的畫', text: '默仔把那張直播間的畫撕下來，遞給你。\n背面只寫了「留著」。',
    choices: [
      { text: '收下，謝謝他替你記住', fx: { mood: 5, social: 2, aff: { mo: 8 } }, setFlag: 'mo_drawing', result: '你把畫收好。這是很久以來，第一張不靠螢幕留下的影像。' },
      { text: '請他再畫一張街景交換', fx: { edu: 2, mood: 3, aff: { mo: 7 } }, result: '他答應了，還在角落畫了兩個小人。' },
      { text: '說你會把它放進復出計畫裡', fx: { plan: 3, social: 2, aff: { mo: 6 } }, result: '默仔點點頭，像是知道你不是在講場面話。' }
    ]
  });

  E.push({
    id: 'tu_1', who: 'tu', chapter: [2, 3], weight: 12, title: '土裡的眉角', text: '土豆看你把菜苗挖得東倒西歪，忍不住過來示範。\n「土要鬆，手不用跟著急。」',
    choices: [
      { text: '照他的方式重來一次', fx: { edu: 3, stamina: -2, aff: { tu: 8 } }, chain: { id: 'tu_2', after: 2 }, result: '苗總算站直。你也學到不是每件事都能靠手速。' },
      { text: '問他以前怎麼挑菜做生意', fx: { social: 3, edu: 2, aff: { tu: 7 } }, chain: { id: 'tu_2', after: 3 }, result: '他說先看新鮮，再看價錢；看人也差不多。' },
      { text: '「這株看起來比我有前途。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, aff: { tu: 4 } }, chain: { id: 'tu_2', after: 2 }, result: '土豆說至少它不會亂講話。' }
    ]
  });
  E.push({
    id: 'tu_2', who: 'tu', chainOnly: true, title: '一畦一畦來', text: '土豆教你看葉子和土的水分，還提醒你別一次澆太多。\n「照顧東西，不能只看今天。」',
    choices: [
      { text: '跟他一起整理田畦', fx: { stamina: -3, edu: 3, aff: { tu: 8 } }, chain: { id: 'tu_3', after: 2 }, result: '你們把一畦整理好。土豆說明天還要看，沒有一勞永逸。' },
      { text: '把方法記下來，留著慢慢學', fx: { edu: 4, mood: 2, aff: { tu: 7 } }, chain: { id: 'tu_3', after: 3 }, result: '筆記多了幾行，第一次不是復出企劃的空話。' },
      { text: '請他說說當年怎麼走偏', fx: { social: 2, edu: 3, aff: { tu: 6 } }, chain: { id: 'tu_3', after: 2 }, result: '他說欠債時只想快點收回來，忘了人也有底線。' }
    ]
  });
  E.push({
    id: 'tu_3', who: 'tu', chainOnly: true, title: '出監後的菜攤', text: '土豆說出去後想重新賣菜，問你要不要一起幫忙。\n「先從搬菜籃開始，不會先讓你當老闆。」',
    choices: [
      { text: '答應一起做，從基本功開始', fx: { plan: 4, edu: 2, mood: 3, aff: { tu: 8 } }, setFlag: 'tu_veggie', result: '土豆說你負責招呼客人。你問可不可以先練習不亂吹。' },
      { text: '說先把計畫和分工寫清楚', fx: { plan: 4, edu: 3, aff: { tu: 7 } }, result: '他說這樣很好，帳要清楚，交情才走得久。' },
      { text: '「我只負責試吃可以嗎？」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { tu: 3 } }, result: '土豆說可以，試吃完要洗菜籃。' }
    ]
  });

  E.push({ id: 'zhe_1', who: 'zhe', chapter: [2, 3], weight: 12, title: '田裡的流程圖', text: '阿哲用樹枝在土上畫灌溉路線。\n「水走這邊，比人走流程快。」', choices: [
    { text: '請他解釋每個轉彎', fx: { edu: 4, aff: { zhe: 8 } }, chain: { id: 'zhe_2', after: 2 }, result: '他講得很清楚，還替水流做了版本更新。' },
    { text: '陪他實際調整水道', fx: { stamina: -2, social: 2, aff: { zhe: 7 } }, chain: { id: 'zhe_2', after: 3 }, result: '水流順了。你的鞋也順便進入測試環節。' },
    { text: '「這套有沒有支援懶人模式？」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, aff: { zhe: 4 } }, chain: { id: 'zhe_2', after: 2 }, result: '阿哲說有，叫做不要站在水溝裡。' }
  ] });
  E.push({ id: 'zhe_2', who: 'zhe', chainOnly: true, title: '把錯誤寫清楚', text: '阿哲說以前工作出錯，他總想先找理由解釋。\n「後來才知道，承認問題比較省時間。」', choices: [
    { text: '問他怎麼面對責任', fx: { edu: 4, mood: -2, aff: { zhe: 8 } }, chain: { id: 'zhe_3', after: 2 }, result: '他說先把事實列出來，別替自己加註解。' },
    { text: '分享你也常把失誤講成戰術', fx: { social: 3, edu: 2, aff: { zhe: 7 } }, chain: { id: 'zhe_3', after: 3 }, result: '阿哲說這叫把 bug 寫成特色，語氣很平。' },
    { text: '一起把灌溉問題記錄下來', fx: { edu: 3, social: 2, aff: { zhe: 6 } }, chain: { id: 'zhe_3', after: 2 }, result: '紀錄很短，剛好沒有推卸責任的空間。' }
  ] });
  E.push({ id: 'zhe_3', who: 'zhe', chainOnly: true, title: '誠實的回歸計畫', text: '阿哲幫你把復出想法整理成一份清單。\n「能做到的先寫，做不到的不要包裝。」', choices: [
    { text: '照實寫下目標和限制', fx: { plan: 6, edu: 3, aff: { zhe: 8 } }, setFlag: 'zhe_plan', result: '清單沒有很帥，但每一項都能開始。阿哲說這樣比較像計畫。' },
    { text: '請他幫你列出每週進度', fx: { plan: 4, social: 2, aff: { zhe: 7 } }, result: '他排好進度，還加了一欄「不要臨時改需求」。' },
    { text: '「我保證不再亂開規格。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, aff: { zhe: 4 } }, result: '阿哲說這句也要寫進測試案例。' }
  ] });

  E.push({ id: 'ml_lao', who: 'lao', prisons: ['away'], kind: 'letter', repeat: true, cooldown: 4, chapter: [2, 3], title: '老董的回信', text: '老董從第九監所寄來一封信，說女兒最近開始自己搭車。\n「她長大了，我還在學怎麼當爸爸。」', choices: [
    { text: '回信說慢慢學也來得及', fx: { mood: 3, edu: 2, aff: { lao: 6 } }, result: '你把信寫得很慢，像怕句子走太快。' },
    { text: '請他多寫女兒的近況', fx: { social: 2, mood: 2, aff: { lao: 8 } }, result: '他回信說好，還附了一張折得很整齊的紙。' },
    { text: '提醒他也要照顧自己', fx: { edu: 2, stamina: 2, aff: { lao: 5 } }, result: '他說收到。這兩個字寫得比平常大。' }
  ] });
  E.push({ id: 'ml_bo', who: 'bo', prisons: ['away'], kind: 'letter', repeat: true, cooldown: 4, chapter: [2, 3], title: '阿伯的菜單信', text: '阿伯從第九監所寄來一張手寫菜單。\n他說便當店的招牌菜還在試，火候要慢慢抓。', choices: [
    { text: '回信說你願意幫忙試菜', fx: { mood: 3, edu: 2, aff: { bo: 7 } }, result: '阿伯說試菜要洗碗，先把規矩講在前面。' },
    { text: '請他把每道菜的做法寫下來', fx: { edu: 3, aff: { bo: 6 } }, result: '他說做法可以寫，火候要自己練。' },
    { text: '回信聊聊出監後的店', fx: { plan: 3, mood: 2, aff: { bo: 8 } }, result: '他說先別急著掛招牌，先把桌子擦乾淨。' },
    { text: '答應出監後一起開便當店', req: { mate: { bo: { gte: 55 } } }, hide: true, fx: { plan: 4, mood: 3, aff: { bo: 8 } }, setFlag: 'bo_promise', result: '阿伯回信說好，第一天先從洗菜開始。' }
  ] });
  E.push({ id: 'ml_kai', who: 'kai', prisons: ['away'], kind: 'letter', repeat: true, cooldown: 4, chapter: [2, 3], title: '小凱的練習表', text: '小凱從第九監所寄來一張訓練表。\n他說每天多練一點，沒有把夢想寫成保證。', choices: [
    { text: '鼓勵他把基本功練穩', fx: { edu: 3, mood: 2, aff: { kai: 8 } }, result: '他回信說已經照著做，還把休息也排進去。' },
    { text: '請他記錄每次失誤', fx: { edu: 3, social: 2, aff: { kai: 6 } }, result: '他說以前不愛記，現在想知道自己怎麼改。' },
    { text: '談談你出監後能教他的事', req: { stat: { edu: { gte: 45 } } }, fx: { plan: 3, mood: 2, aff: { kai: 8 } }, setFlag: 'kai_letter', result: '他把你的話抄進練習本，旁邊畫了一個小小的勾。' }
  ] });
  E.push({ id: 'ml_prof', who: 'prof', prisons: ['away'], kind: 'letter', repeat: true, cooldown: 4, chapter: [2, 3], title: '教授的批註', text: '教授從第九監所寄來一封信，附上你之前寫的短文。\n紅筆批註不多，這次還有一個「可讀」。', choices: [
    { text: '回信請他繼續指出問題', fx: { edu: 4, mood: -2, aff: { prof: 7 } }, result: '他回信說會，並提醒你先把逗點放對。' },
    { text: '告訴他你正在寫復出計畫', fx: { plan: 3, edu: 2, aff: { prof: 6 } }, result: '教授說計畫需要證據，你把這句抄下來。' },
    { text: '回信承認有些批註確實有用', fx: { social: 2, edu: 2, aff: { prof: 8 } }, result: '他回了一句「我知道」，字跡端正得像判語。' }
  ] });
  E.push({ id: 'ml_roach', who: 'roach', prisons: ['away'], kind: 'letter', repeat: true, cooldown: 4, chapter: [2, 3], title: '蟑螂的消息', text: '蟑螂從第九監所寫信，說房裡最近都照規矩收東西。\n他補一句：「別問我怎麼知道，這叫觀察力。」', choices: [
    { text: '回信提醒他守住規矩', fx: { edu: 3, aff: { roach: -2 } }, result: '他回說你變得很像教誨師，還是把信收好了。' },
    { text: '問他最近有沒有好好過日子', fx: { social: 3, mood: 2, aff: { roach: 6 } }, result: '他說普通，沒有什麼值得收費的消息。' },
    { text: '請他把觀察力用在正事上', fx: { edu: 2, plan: 2, aff: { roach: 5 } }, result: '他回信說正事定義很廣，你叫他先從小事開始。' }
  ] });
  E.push({ id: 'ml_big', who: 'big', prisons: ['away'], kind: 'letter', repeat: true, cooldown: 4, chapter: [2, 3], title: '大隻的短箋', text: '大隻從第九監所寄來短短一張紙。\n「操場照走。記得睡覺。」', choices: [
    { text: '回信說你有在照顧身體', fx: { stamina: 3, mood: 2, aff: { big: 7 } }, result: '他回了一個「好」，字大得像印章。' },
    { text: '問他最近操場有沒有新手加入', fx: { social: 2, aff: { big: 6 } }, result: '他說有，叫你不用替他擔心。' },
    { text: '告訴他你也在練習遇事先停一下', fx: { edu: 3, mouth: -2, aff: { big: 8 } }, result: '大隻回信說：「很好。繼續。」' }
  ] });

  E.push({ id: 'far_1', who: 'mom', prisons: ['far'], chapter: [2, 3], kind: 'visit', title: '四小時的會客', text: '媽媽搭了四小時的車來會客，說山路轉得她有點暈。\n她笑著說沒事，手一直握著水杯。', choices: [
    { text: '先問她路上累不累', fx: { mood: 3, social: 2 }, result: '她說看到你就不累了，接著把水喝完。' },
    { text: '跟她聊外面的生活', fx: { mood: 4, edu: 2 }, result: '她說家附近的樹長高了。你努力把那條街想清楚。' },
    { text: '提醒她下次不用勉強趕來', fx: { social: 3, mood: -2 }, result: '她說會看身體狀況。你知道她還是會想辦法來。' }
  ] });
  E.push({ id: 'far_2', who: 'sys', prisons: ['far'], repeat: true, cooldown: 5, chapter: [2, 3], title: '山裡停電', text: '颱風外圍掃過山區，舍房短暫停電。\n窗外只有雨聲，連平常的抱怨都小聲了。', choices: [
    { text: '幫忙確認大家都平安', fx: { social: 3, stamina: -2 }, result: '有人說沒事，有人說餓了。至少聲音都還在。' },
    { text: '坐著聽雨，讓自己安靜一下', fx: { mood: 3, edu: 2 }, result: '雨停前你沒有說話，世界也沒有因此關台。' },
    { text: '打趣說這裡終於沒人搶插座', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, social: -2 }, result: '旁邊的人笑了，主管提醒你小聲一點。' }
  ] });
  E.push({ id: 'far_3', who: 'sys', prisons: ['far'], chapter: [2, 3], title: '沒人認識你', text: '放封時有人問你以前做什麼。\n你說了名字，對方只點點頭：「喔，沒聽過。」', choices: [
    { text: '笑著說這樣比較輕鬆', fx: { mood: 3, edu: 2 }, result: '沒有人等你表演。你第一次覺得這不算壞事。' },
    { text: '講一點以前的事，不急著證明', fx: { social: 3, mood: 2 }, result: '他聽完說有趣，接著聊起自己的家鄉。' },
    { text: '「那你今天有機會認識傳奇。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, social: -2 }, result: '他說先看你會不會收衣服。傳奇暫時排到後面。' }
  ] });

  E.push({ id: 'st_1', who: 'sys', prisons: ['strict'], repeat: true, cooldown: 4, chapter: [2, 3], title: '安靜的放封', text: '嚴管區放封時間很短，大家各走各的。\n你剛想開口，主管的視線就落過來。', choices: [
    { text: '照規定走完，留點體力', fx: { stamina: 2, edu: 2, mood: -2 }, result: '時間到了就回舍房。你的嘴比腳早一步回去。' },
    { text: '跟旁邊的人點頭打招呼', fx: { social: 2, mood: 2, risk: 3 }, result: '沒說話也算有交流。你把這招記下來。' },
    { text: '大聲說這裡安靜到能聽見主管眨眼', req: { stat: { mouth: { gte: 65 } } }, fx: { mood: 4, mouth: 2, risk: 8 }, result: '主管看著你。你突然很清楚自己眨眼的聲音。' }
  ] });
  E.push({ id: 'st_2', who: 'guard', prisons: ['strict'], chapter: [2, 3], title: '搜房時間', text: '主管帶人搜房，逐項檢查物品和床位。\n你的東西都乖乖待在原位，只有你的心跳亂跑。', choices: [
    { text: '配合檢查，有問題就照程序說明', fx: { edu: 3, mood: -2 }, result: '檢查很快結束。規矩沒有稱讚你，但也沒找你麻煩。' },
    { text: '主動把容易混亂的物品整理好', fx: { social: 2, stamina: -2 }, result: '主管點頭，叫你保持這樣。你覺得這算好評。' },
    { text: '「主管，這裡比我的抽屜還乾淨。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, risk: 3 }, result: '主管問你抽屜在哪。你決定不要描述得太詳細。' }
  ] });
  E.push({ id: 'st_3', who: 'guard', prisons: ['strict'], chapter: [2, 3], title: '故意的試探', text: '主管提醒你收好工具，口氣比平常硬。\n你看得出來，他在等你怎麼回。', choices: [
    { text: '先數到十，再平靜回答', fx: { mouth: -3, edu: 3, social: 2 }, result: '你把事情說清楚，沒有多加一句。鐵哥遠遠點頭。' },
    { text: '只回答問題，不接挑釁', fx: { edu: 2, mood: -2, risk: -2 }, result: '主管沒再追問。你把一場麻煩留在門外。' },
    { text: '回嘴說他今天很想聊天', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 4, mouth: 2, risk: 15, viol: 1 }, result: '主管記了你一次違規。你贏了嘴上半秒，接下來要收拾好一陣子。' }
  ] });

  E.push({ id: 'fa_1', who: 'mom', prisons: ['farm'], repeat: true, cooldown: 3, chapter: [2, 3], req: { grade: { lte: 2 } }, kind: 'visit', title: '返家探視', text: '你獲准返家探視一天，還得去派出所報到。\n行程和回程時間都寫得清清楚楚，晚一步都不行。', choices: [
    { text: '陪媽媽吃頓飯，準時回報', fx: { mood: 6, social: 2 }, setFlag: 'mom_good', result: '媽媽一直替你夾菜。你按時報到，也按時回到農場。' },
    { text: '偷偷繞去網咖看一眼', fx: { mood: 4, risk: 15, viol: 1 }, result: '你遲到被記違規，返家探視資格暫停。主管說逾時離開會被當成脫逃處理。這趟探視直接變成最貴的一小時。' },
    { text: '陪媽媽安靜散步，照時間回去', fx: { mood: 4, stamina: 2 }, result: '你們走得很慢，回程沒有趕。媽媽說這樣就很好。' }
  ] });
  E.push({ id: 'fa_2', who: 'sys', prisons: ['farm'], chapter: [2, 3], title: '颱風前的田', text: '颱風接近，農場要趕在雨勢變大前固定菜架。\n土豆把工作分好，阿哲已經在土上畫了排水方向。', choices: [
    { text: '跟著大家把菜架固定好', fx: { stamina: -3, social: 3, work: 1 }, result: '忙完一輪，風還沒到。土豆說這批菜算有機會。' },
    { text: '先把排水溝清開', fx: { stamina: -2, edu: 3, work: 1 }, result: '水路通了。阿哲說這次沒有需要緊急更新。' },
    { text: '提醒大家核對工具和人數', fx: { edu: 2, social: 2, mood: -2 }, result: '點名和工具都對上。農場裡最稀有的是沒有漏項。' }
  ] });
  E.push({ id: 'fa_3', who: 'sys', prisons: ['farm'], chapter: [2, 3], title: '農場開放日', text: '農場開放日，來訪的人在攤位前停下來看蔬菜。\n土豆叫你幫忙介紹，說別把高麗菜講成世界冠軍。', choices: [
    { text: '老實介紹種植方式', fx: { fans: 4, social: 3, aff: { tu: 3 } }, result: '幾個人買了菜，也說你講得很清楚。' },
    { text: '幫忙搬菜籃、整理攤位', fx: { fans: 2, stamina: -2, work: 1 }, result: '攤位整齊了。你今天的推廣策略是肩膀。' },
    { text: '用一點幽默招呼客人', req: { stat: { mouth: { gte: 55 } } }, fx: { fans: 5, mood: 3, mouth: 2 }, result: '有人笑了，也有人真的買了菜。土豆說笑話至少有產值。' }
  ] });
})(typeof window !== 'undefined' ? window : globalThis);

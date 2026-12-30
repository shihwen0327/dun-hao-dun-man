(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  E.push({
    id: 'lao_3', who: 'lao', chapter: [2, 3], req: { mate: { lao: { gte: 50 } } },
    title: '女兒的近況', text: '老董收到女兒的照片，盯了很久才說她長高了。\n「她現在比我高。」他又補一句：「照片角度一定有問題。」',
    choices: [
      { text: '陪他把照片收好', fx: { mood: 6, social: 3, aff: { lao: 8 } }, result: '老董把照片放進書裡。\n那本書他以前說不好看，現在翻得很勤。' },
      { text: '「房長，這叫女兒長大，不叫角度問題。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 5, mouth: 2, aff: { lao: 4 } }, result: '老董哼一聲：「你很懂喔？」\n你想了想，決定先不回答。' },
      { text: '提醒他回信，別只顧著看', fx: { edu: 3, mood: -2, aff: { lao: 6 } }, result: '他寫了兩行，停了十分鐘。\n最後只寫：「爸有在努力。」字比平常端正。' }
    ]
  });

  E.push({
    id: 'bo_3', who: 'bo', chapter: [2, 3], req: { mate: { bo: { gte: 50 } } },
    title: '出監後的菜單', text: '阿伯說假釋快到了，打算回去開便當店。\n「少年仔，你出來有空來幫忙。火候就是耐心。」',
    choices: [
      { text: '答應，出來後去店裡學', fx: { mood: 5, edu: 3, plan: 3, aff: { bo: 8 } }, setFlag: 'bo_promise', result: '阿伯笑得像已經開張：「好，先從洗菜開始。」\n你點頭，沒有問有沒有選手餐。' },
      { text: '婉拒：「我先把人生便當吃完。」', fx: { mouth: 2, mood: 2, aff: { bo: -4 } }, result: '阿伯說這比喻很爛，但還是塞你一張手寫菜單。' },
      { text: '說要先試吃，不保證上班', fx: { mood: 5, social: 2, stamina: -2, aff: { bo: 3 } }, result: '阿伯：「試吃要洗碗。」\n你發現便當店的面試流程很完整。' }
    ]
  });

  E.push({
    id: 'kai_1', who: 'kai', chapter: [1, 2], month: [3, 12], title: '小凱的第一題',
    text: '小凱捧著舊賽事剪報，問你：「我出去還有可能打職業嗎？」\n他問得很認真，手指卻把紙角揉皺了。',
    choices: [
      { text: '「有可能，先把基本功練穩。」', fx: { edu: 3, mood: 2, aff: { kai: 8 } }, chain: { id: 'kai_2', after: 3 }, result: '他把剪報攤平，像收到一份正式訓練表。' },
      { text: '「先練準時睡覺，職業選手也要起床。」', fx: { mood: 4, social: 2, aff: { kai: 5 } }, chain: { id: 'kai_2', after: 2 }, result: '小凱立刻記下來。\n你懷疑他以前把這項技能點成零。' },
      { text: '「我不當保證班，但可以陪你分析。」', fx: { edu: 4, mood: -2, aff: { kai: 7 } }, chain: { id: 'kai_2', after: 4 }, result: '他點頭：「這樣比較像真的。」' }
    ]
  });
  E.push({
    id: 'kai_2', who: 'kai', chainOnly: true, title: '紙上戰術', text: '小凱拿著自己畫的戰術圖來找你。\n隊友全是紙袋上的小人，連補位都畫了箭頭。',
    choices: [
      { text: '逐個位置講清楚', fx: { stamina: -3, edu: 4, aff: { kai: 8 } }, chain: { id: 'kai_3', after: 4 }, result: '你講到口乾，他聽到忘記眨眼。紙袋小人終於有了分工。' },
      { text: '先叫他自己說出失誤點', fx: { edu: 3, social: -2, aff: { kai: 5 } }, chain: { id: 'kai_3', after: 3 }, result: '他講得磕巴，卻第一次沒把失誤推給網路。' },
      { text: '「這張圖的美術可以先退隊。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { kai: 2 } }, chain: { id: 'kai_3', after: 5 }, result: '小凱笑完把箭頭重畫。你的評論很傷人，至少有用。' }
    ]
  });
  E.push({
    id: 'kai_3', who: 'kai', chainOnly: true, title: '約定的教練', text: '小凱把改好的戰術圖折得整整齊齊。\n「出去以後，你可以教我嗎？我會先把基本功練好。」',
    choices: [
      { text: '答應出來後陪他練', fx: { plan: 4, mood: 4, aff: { kai: 8 } }, setFlag: 'kai_coach', result: '你說好。他把這句話寫在紙背面，字比戰術圖還大。' },
      { text: '「先把今天的訓練做完再說。」', fx: { edu: 3, stamina: -2, aff: { kai: 5 } }, result: '他立刻去練。你把承諾留給未來的自己。' },
      { text: '開玩笑說教練費很貴', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { kai: -3 } }, result: '他笑了一下，還是問：「那我先存勞作金？」你趕快說是玩笑。' }
    ]
  });

  E.push({
    id: 'prof_1', who: 'prof', chapter: [2], month: [8, 18], title: '被紅筆圈住',
    text: '教授看你寫的心得，拿紅筆圈了三個地方。\n「你的論點有情緒，證據沒有。」',
    choices: [
      { text: '請他教你怎麼補證據', fx: { edu: 5, mood: -2, aff: { prof: 8 } }, chain: { id: 'prof_2', after: 3 }, result: '他說這才是問題。你覺得這句話很像稱讚。' },
      { text: '「老師，這篇是心得，不是論文。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { prof: -2 } }, chain: { id: 'prof_2', after: 4 }, result: '教授把紅筆蓋上：「至少你知道文類。」' },
      { text: '先把三個圈都改掉', fx: { edu: 3, stamina: -2, aff: { prof: 6 } }, chain: { id: 'prof_2', after: 2 }, result: '他沒說好，只在旁邊寫了「可讀」。你收下這個學術勳章。' }
    ]
  });
  E.push({
    id: 'prof_2', who: 'prof', chainOnly: true, title: '圖書室的辯論', text: '教授拿一篇短文給你，叫你挑出最薄弱的論點。\n你讀完，他問：「哪裡不通？」',
    choices: [
      { text: '把直覺拆成理由', fx: { edu: 5, mood: -2, aff: { prof: 7 } }, chain: { id: 'prof_3', after: 4 }, result: '教授點頭：「這次不是只靠音量。」你忍住沒問能不能加分。' },
      { text: '反問他作者是不是故意寫難懂', fx: { mouth: 2, social: 2, aff: { prof: 3 } }, chain: { id: 'prof_3', after: 5 }, result: '他說不排除。你們第一次一起笑了作者的句子。' },
      { text: '承認有一段看不懂', fx: { edu: 2, mood: 2, aff: { prof: 6 } }, chain: { id: 'prof_3', after: 3 }, result: '教授把那段重講一次，這回沒先嘆氣。' }
    ]
  });
  E.push({
    id: 'prof_3', who: 'prof', chainOnly: true, title: '一本書的可能', text: '教授聽你講以前開台的事，說裡面有些段落值得整理成書。\n「你寫，我幫你編。先把自誇刪一半。」',
    choices: [
      { text: '答應試著寫，他來編', fx: { edu: 5, plan: 5, mood: 2, aff: { prof: 8 } }, setFlag: 'writer_deal', result: '教授說先寫一頁。你寫了兩頁，第一頁有三次「冠軍」。' },
      { text: '先寫一篇短文試水溫', fx: { edu: 4, mood: 2, aff: { prof: 5 } }, result: '他答應先改短文。紅筆已經準備好了。' },
      { text: '「自誇刪一半，那剩下的也很精彩。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, aff: { prof: -3 } }, result: '教授說這句可以留下，當反面教材。' }
    ]
  });

  E.push({
    id: 'roach_1', who: 'roach', chapter: [1, 2], month: [4, 15], title: '泡麵行情',
    text: '蟑螂說最近泡麵行情變了，想找你一起「周轉」。\n他笑得像合作社剛公告特價。',
    choices: [
      { text: '拒絕，提醒他別碰規矩邊線', fx: { social: 2, aff: { roach: -6 } }, chain: { id: 'roach_2', after: 3 }, result: '他聳肩：「你這人做生意沒想像力。」' },
      { text: '拿一包泡麵跟他談清楚行情', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, mood: 3, aff: { roach: 4 } }, chain: { id: 'roach_2', after: 2 }, result: '他講了半天，結論是供需會變。你覺得這句不需要泡麵也知道。' },
      { text: '聽他說完，但不答應', fx: { edu: 2, risk: 3, aff: { roach: 2 } }, chain: { id: 'roach_2', after: 4 }, result: '你只聽到傳聞，沒接他的話。這裡的沉默也算一種選擇。' }
    ]
  });
  E.push({
    id: 'roach_2', who: 'roach', chainOnly: true, title: '輸贏一包麵', text: '蟑螂提議用泡麵當賭注，比誰先猜中晚餐菜色。\n你看著那包麵，覺得賭桌縮得很小，麻煩沒有。',
    choices: [
      { text: '不賭，叫他把泡麵收好', fx: { edu: 2, mood: -2, aff: { roach: -6 } }, chain: { id: 'roach_3', after: 4 }, result: '他嘟囔兩句，最後還是把麵收回去。' },
      { text: '押一包，玩一局就停', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, mood: 5, risk: 8, aff: { roach: 4 } }, chain: { id: 'roach_3', after: 3 }, result: '你猜對了菜色，沒猜到主管剛好路過。大家立刻散場。' },
      { text: '「我只賭自己的判斷，不押東西。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mouth: 2, mood: 3, aff: { roach: 2 } }, chain: { id: 'roach_3', after: 5 }, result: '蟑螂說這不叫賭。你說那正好。' }
    ]
  });
  E.push({
    id: 'roach_3', who: 'roach', chainOnly: true, title: '沒有訊號的傳聞', text: '蟑螂壓低聲音，說有人在傳違禁手機的消息。\n你沒看見東西，只看見他等你點頭。',
    choices: [
      { text: '拒絕，叫他別把你算進去', fx: { edu: 3, aff: { roach: -8 } }, result: '他說你變得無聊。你覺得這次無聊得剛好。' },
      { text: '問清楚後仍不接手', fx: { social: 2, risk: 3, aff: { roach: 2 } }, result: '你把話題停在傳聞。蟑螂笑了笑，沒再追問。' },
      { text: '接受他的消息交換，限於合法小物', fx: { money: 20, mood: 3, risk: 6, aff: { roach: 5 } }, setFlag: 'roach_deal', result: '你說清楚只談核准物品。他嫌你沒膽，卻收下這條規矩。' }
    ]
  });

  E.push({
    id: 'big_1', who: 'big', chapter: [1, 2], month: [3, 14], title: '操場慢一圈',
    text: '大隻在操場做伸展，朝你看了一眼。\n「走一圈。慢慢來。」',
    choices: [
      { text: '跟他走完一圈', fx: { stamina: 4, mood: 2, aff: { big: 8 } }, chain: { id: 'big_2', after: 3 }, result: '你走完了，沒人頒獎。大隻點了一下頭，像頒了。' },
      { text: '請他教你基本伸展', fx: { stamina: 2, edu: 2, aff: { big: 7 } }, chain: { id: 'big_2', after: 4 }, result: '他示範得很慢。你第一次發現慢也需要控制。' },
      { text: '「我以前練的是手速。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, stamina: -2, aff: { big: 3 } }, chain: { id: 'big_2', after: 2 }, result: '大隻指指你的腿：「現在練這個。」' }
    ]
  });
  E.push({
    id: 'big_2', who: 'big', chainOnly: true, title: '他不喝的理由', text: '休息時，大隻說起以前喝醉後惹出的事。\n他只說：「醒來，別人受傷。這不行。」',
    choices: [
      { text: '安靜聽他說完', fx: { mood: 3, edu: 3, aff: { big: 8 } }, chain: { id: 'big_3', after: 4 }, result: '他沒多說。你也沒急著接話，這回沉默沒有輸贏。' },
      { text: '陪他把下一組做完', fx: { stamina: -4, mood: 2, aff: { big: 6 } }, chain: { id: 'big_3', after: 3 }, result: '你們做完一組。他把毛巾遞過來，沒提酒。' },
      { text: '問他怎麼提醒自己停下來', fx: { edu: 4, social: 2, aff: { big: 5 } }, chain: { id: 'big_3', after: 5 }, result: '他說：「先離開那張桌子。」簡單得很難。' }
    ]
  });
  E.push({
    id: 'big_3', who: 'big', chainOnly: true, title: '出口以後', text: '大隻問你出去後會不會喝酒。\n「我不替你決定。你自己想清楚。」',
    choices: [
      { text: '答應自己不喝酒', fx: { edu: 4, mood: -1, aff: { big: 8 } }, setFlag: 'big_sober', result: '你說出口。大隻點頭，沒有說教，只有把水壺推過來。' },
      { text: '說先避開會讓自己失控的場合', fx: { social: 3, plan: 3, aff: { big: 5 } }, result: '他說這是個開始。你把這句寫進自己的計畫。' },
      { text: '「我先練會拒絕，不講漂亮保證。」', fx: { edu: 3, mood: 2, aff: { big: 6 } }, result: '大隻說：「可以。」這大概是他的長篇大論。' }
    ]
  });

  E.push({
    id: 'rel_roach_lao', who: 'lao', chapter: [2, 3], title: '房規拉鋸', text: '老董要求泡麵按房規放整齊，蟑螂說那是大家的自由。\n兩人都看向你，像在等仲裁。',
    choices: [
      { text: '站老董這邊，先把東西排好', fx: { social: 2, aff: { lao: 7, roach: -6 } }, chain: { id: 'rel_roach_lao_2', after: 2 }, result: '老董說「規矩不是裝飾」。蟑螂回他：「架子才是。」' },
      { text: '站蟑螂這邊，替他講自由', fx: { mouth: 2, mood: 2, aff: { roach: 7, lao: -6 } }, result: '老董讓你們自己收拾。自由最後變成兩個人的整理工作。' },
      { text: '提議各自一格，誰的誰整理', fx: { edu: 3, social: 2, aff: { lao: 3, roach: 3 } }, result: '兩人都嫌麻煩，最後照做。舍房和平維持了半天。' }
    ]
  });
  E.push({
    id: 'rel_roach_lao_2', who: 'sys', prisons: ['main'], chainOnly: true, title: '格子畫好了', text: '老董在架子上貼了姓名紙條，蟑螂把自己的那格畫成地圖。\n你被叫來評理。',
    choices: [
      { text: '照房規撕掉多畫的部分', fx: { edu: 2, aff: { lao: 5, roach: -3 } }, result: '蟑螂說你缺乏藝術眼光。老董說你終於有眼光。' },
      { text: '讓地圖留著，但不能越線', fx: { social: 3, aff: { lao: 3, roach: 3 } }, result: '地圖變成架子的導覽圖。沒人承認這是和解。' }
    ]
  });
  E.push({
    id: 'rel_roach_bo', who: 'bo', chapter: [2, 3], title: '一包麵的行情', text: '蟑螂說泡麵價格該看行情，阿伯說吃的東西不能天天漲。\n一包麵被放在桌上，像在開記者會。',
    choices: [
      { text: '支持阿伯，先把麵煮了再談', fx: { mood: 3, aff: { bo: 7, roach: -6 } }, result: '阿伯說熱湯最能降火。蟑螂說他只是在等麵熟。' },
      { text: '支持蟑螂，說行情不是心情', fx: { edu: 2, aff: { roach: 7, bo: -6 } }, result: '阿伯回：「那你自己吃行情。」沒人知道行情能不能泡開。' },
      { text: '提議一人一半，按原價算', fx: { social: 3, aff: { bo: 3, roach: 3 } }, chain: { id: 'rel_roach_bo_2', after: 2 }, result: '兩人嫌你算得太細，最後還是照算。' }
    ]
  });
  E.push({
    id: 'rel_roach_bo_2', who: 'sys', prisons: ['main'], chainOnly: true, title: '價目表與火候', text: '阿伯寫了張「今日麵價」，蟑螂在旁邊加註「看供需」。\n你被推去當校稿。',
    choices: [
      { text: '把價目表改成輪流請客', fx: { social: 3, aff: { bo: 4, roach: 4 } }, result: '兩人都說自己沒請客。那張表還是被留下來。' },
      { text: '刪掉行情欄，只留煮麵時間', fx: { edu: 2, mood: 2, aff: { bo: 5, roach: -2 } }, result: '阿伯滿意火候，蟑螂滿意紙張。各自得到一點。' }
    ]
  });
  E.push({
    id: 'rel_big_prof', who: 'big', chapter: [2, 3], title: '操場還是圖書室', text: '教授說你該去圖書室，大隻說你該先把肩膀伸開。\n教授看了看他的姿勢：「這是訓練，還是家具測試？」',
    choices: [
      { text: '跟大隻去操場走走', fx: { stamina: 3, aff: { big: 7, prof: -5 } }, result: '教授說你逃避閱讀。大隻說你至少有走路。' },
      { text: '陪教授去圖書室', fx: { edu: 4, aff: { prof: 7, big: -5 } }, result: '大隻說書不會讓肩膀變寬。教授說肩膀也不會讓論點變好。' },
      { text: '先伸展，再去讀一頁', fx: { stamina: 2, edu: 2, social: 2, aff: { big: 3, prof: 3 } }, result: '兩個人都說一頁太少。你覺得這是他們第一次有共識。' }
    ]
  });
  E.push({
    id: 'rel_kai_big', who: 'big', chapter: [2, 3], title: '操場上的插話', text: '有人拿小凱的夢想開玩笑，說他連跑步都喘，還想打職業。\n大隻走過去，站在他旁邊。',
    choices: [
      { text: '和大隻一起叫對方住口', fx: { social: 3, risk: 3, aff: { big: 5, kai: 8 } }, result: '對方嘟囔著走開。小凱說謝謝，大隻只回「練你的」。' },
      { text: '拉小凱去完成今天的訓練', fx: { stamina: -3, edu: 2, aff: { kai: 7, big: 4 } }, result: '他們的笑聲沒追上來。小凱把最後一圈跑完了。' },
      { text: '替小凱回嘴：「你先打贏這圈再說。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 4, mouth: 2, risk: 3, aff: { kai: 5, big: 2 } }, result: '大隻看你一眼，像在評估這句話的耐用度。' }
    ]
  });
  E.push({
    id: 'rel_lao_prof', who: 'prof', chapter: [2, 3], title: '讀書會缺一個人', text: '老董和教授弄了個讀書會，書是老董女兒寄來的。\n他們把椅子拉開，示意你坐下。',
    choices: [
      { text: '坐下聽，先不搶著評論', fx: { edu: 4, mood: 2, aff: { lao: 4, prof: 5 } }, chain: { id: 'rel_lao_prof_2', after: 3 }, result: '老董讀得慢，教授補充得更慢。你意外聽完了整章。' },
      { text: '提議每人講一段最有感的', fx: { social: 3, edu: 2, aff: { lao: 4, prof: 4 } }, chain: { id: 'rel_lao_prof_2', after: 4 }, result: '老董講女兒寄書，教授講逗點。你講了自己。' },
      { text: '「我只負責提供觀眾反應。」', req: { stat: { mouth: { gte: 55 } } }, fx: { mood: 3, mouth: 2, aff: { lao: 2, prof: -2 } }, result: '教授說讀書會沒有觀眾。老董把椅子推近一點。' }
    ]
  });
  E.push({
    id: 'rel_lao_prof_2', who: 'lao', chainOnly: true, title: '讀到哪一頁', text: '讀書會第二次開始，老董問你上次讀到哪裡。\n教授已經把頁碼記好了。',
    choices: [
      { text: '老實說自己有讀完', fx: { edu: 3, aff: { lao: 4, prof: 4 } }, result: '教授沒追問內容，老董替你留了位子。這就算過關。' },
      { text: '承認只讀了一半，請他們補上', fx: { edu: 2, mood: 2, aff: { lao: 5, prof: 3 } }, result: '老董說慢慢來。教授說至少標點有看完。' }
    ]
  });
  E.push({
    id: 'rel_roach_kai', who: 'roach', chapter: [2, 3], title: '舊帳重提', text: '蟑螂提起以前向小凱收過一筆「欠款」，小凱立刻沉下臉。\n那筆帳聽起來更像是趁人不懂規矩占便宜。',
    choices: [
      { text: '叫蟑螂把帳講清楚並撤掉不合理部分', fx: { edu: 3, risk: 3, aff: { kai: 7, roach: -7 } }, result: '蟑螂嘆氣，最後把那筆帳劃掉。小凱肩膀鬆了。' },
      { text: '先陪小凱說出他記得的經過', fx: { social: 3, mood: 2, aff: { kai: 8, roach: -4 } }, result: '小凱講完，蟑螂沒再搶話。至少這次沒有。' },
      { text: '讓兩人找主管按規矩處理', fx: { edu: 4, social: -2, aff: { kai: 4, roach: -5 } }, result: '主管叫他們照程序說明。這次沒人能靠聲音贏。' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

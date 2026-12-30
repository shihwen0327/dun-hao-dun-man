(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  E.push({
    id: 'l_ws_bag_1', who: 'ayi', prisons: ['main'], chapter: [2, 3], req: { workshop: 'bag' },
    title: '紙袋的直角人生', text: '摺紙袋摺了大半年，阿椅開始看見人生的折線。\n主管抽一個檢查：「這邊歪了。」你：「那是設計感。」',
    choices: [
      { text: '請教隔壁老手怎麼對齊', fx: { edu: 3, social: 3, stamina: -3, work: 1, aff: { bo: 3 } }, result: '紙袋站直了。你的肩膀也跟著挺了一點。' },
      { text: '挑戰一小時摺滿一百個', fx: { stamina: -7, mood: 3, work: 1, money: 25 }, result: '手速回來了，只有手腕提出離職。' },
      { text: '「這袋子裝得下我的冠軍氣場。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 5, fans: 2, mouth: 2, edu: -2, risk: 5 }, result: '沒人知道冠軍氣場多重。主管只說：「先把袋底摺好。」' }
    ]
  });
  E.push({
    id: 'l_ws_bag_2', who: 'ayi', prisons: ['main'], chapter: [2, 3], req: { workshop: 'bag' },
    title: '紙袋品質稽核', text: '一批紙袋被退回，理由是提把不牢。\n阿椅看了半天：「這個問題，像我以前的隊友。」',
    choices: [
      { text: '逐個補強，慢慢做完', fx: { stamina: -5, edu: 4, money: 20, work: 1 }, result: '手工穩，速度普通。主管在表格上畫了一個很小的勾。' },
      { text: '找同工場的人分工檢查', fx: { social: 5, stamina: -2, work: 1, aff: { lao: 3 } }, result: '每個人負責一段，效率突然像有戰術溝通。' },
      { text: '想把退貨藏到最下面', fx: { mood: 2, stamina: 2, risk: 10, edu: -3 }, result: '紙袋堆得比藉口高。主管一眼就看到了。' }
    ]
  });
  E.push({
    id: 'l_ws_food_1', who: 'ayi', prisons: ['main'], chapter: [2, 3], req: { workshop: 'food' },
    title: '餅乾碎屑會議', text: '食品工場今天整理碎屑，阿伯說每一粒都曾經有夢想。\n主管說：「它們原本是餅乾。」',
    choices: [
      { text: '照流程分類封袋', fx: { edu: 3, stamina: -2, work: 1, money: 20 }, result: '你把碎屑分得整整齊齊，像在整理一段失敗的職涯。' },
      { text: '問阿伯怎麼判斷烘焙火候', fx: { edu: 4, mood: 3, social: 2, aff: { bo: 5 } }, result: '阿伯說：「火候就是耐心。」碎屑沒有反駁。' },
      { text: '「這是餅乾的精華包，限量。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 5, fans: 2, mouth: 2, edu: -2, risk: 5 }, result: '同事笑了，主管把你也列進「待觀察」那一欄。' }
    ]
  });
  E.push({
    id: 'l_ws_food_2', who: 'ayi', prisons: ['main'], chapter: [2, 3], req: { workshop: 'food' },
    title: '包裝線的最後一盒', text: '包裝線快收工，剩下一盒要重新貼標。\n阿椅盯著歪掉的標籤，像盯著自己以前的賽後訪問。',
    choices: [
      { text: '留下來把標籤貼正', fx: { stamina: -4, edu: 3, work: 1, money: 25 }, result: '最後一盒端正得像要去參加面試。' },
      { text: '教新人看日期和批號', fx: { social: 4, edu: 3, mood: 2, work: 1, aff: { kai: 3 } }, result: '新人記住了流程。你記住自己也能教人。' },
      { text: '趁主管不注意偷拿一塊試吃', fx: { risk: 12, edu: -2 }, result: '甜味很短，監視器的紅燈很長。' }
    ]
  });
  E.push({
    id: 'l_ws_laundry_1', who: 'ayi', prisons: ['main'], chapter: [2, 3], req: { workshop: 'laundry' },
    title: '制服口袋的紙條', text: '洗衣前檢查口袋，摸到一張沒寫完的家書。\n字跡被水暈開，只剩「我最近還好」。',
    choices: [
      { text: '交給主管轉還本人', fx: { edu: 3, social: 3, work: 1, stamina: -2 }, result: '紙條回到主人手上。那句「還好」大概還要再補幾行。' },
      { text: '請教誨師協助找人', fx: { edu: 4, mood: 2, social: 2, aff: { prof: 3 } }, result: '教誨師收下紙條，說會循程序處理。程序聽起來比你想像中有人情味。' },
      { text: '當沒看見，繼續洗', fx: { stamina: 3, mood: -2, work: 1, edu: -2 }, result: '衣服乾了，紙上的字沒有回來。' }
    ]
  });
  E.push({
    id: 'l_ws_laundry_2', who: 'ayi', prisons: ['main'], chapter: [2, 3], req: { workshop: 'laundry' },
    title: '毛巾排排站', text: '一批毛巾被折成不同大小，主管要求重新整理。\n大隻看一眼，默默把最歪的那條放到你手上。',
    choices: [
      { text: '跟大隻學折法', fx: { edu: 3, social: 3, stamina: -2, aff: { big: 5 } }, result: '毛巾終於方正。大隻點頭，這在他那裡等於長篇演講。' },
      { text: '帶大家分尺寸重排', fx: { social: 5, stamina: -3, work: 1, aff: { big: 3 } }, result: '整架毛巾像一排安靜的觀眾，沒有一個噓你。' },
      { text: '把歪的那條折進最裡面', fx: { mood: 2, risk: 8, edu: -2 }, result: '主管抽查時，手剛好伸到最裡面。' }
    ]
  });

  E.push({
    id: 'l_visit_mom_1', who: 'mom', prisons: ['main'], chapter: [2, 3], kind: 'visit',
    title: '媽媽帶來的便條', text: '媽媽會客時把一張便條貼在玻璃上：「家裡都好，你不用擔心。」\n她笑得很努力，你也看得很努力。',
    choices: [
      { text: '問她最近有沒有好好吃飯', fx: { mood: 5, edu: 2, mouth: -2, aff: { kai: 2 } }, chain: { id: 'l_visit_mom_2', after: 2 }, result: '媽媽說有。她的眼神說明那句話需要查證。' },
      { text: '講個笑話讓她放心', req: { stat: { mouth: { gte: 50 } } }, fx: { mood: 4, fans: 2, mouth: 2, social: -2 }, result: '她笑了，接著叫你少講冷笑話，多穿一件衣服。' },
      { text: '把自己的近況講清楚', fx: { edu: 4, mood: -2, social: 2 }, result: '有些話說出來還是重，但不必再裝成沒事。' }
    ]
  });
  E.push({
    id: 'l_visit_mom_2', who: 'mom', prisons: ['main'], chainOnly: true,
    title: '便條背面的字', text: '媽媽又來會客，把上次那張便條翻到背面。\n她寫了：「你也要照顧自己，別只顧著逞強。」',
    choices: [
      { text: '答應她，先把日子過穩', fx: { mood: 5, edu: 3, mouth: -2 }, setFlag: 'mom_steady', result: '你點頭。這次沒有加上「保證復出世界第一」。' },
      { text: '嘴硬說自己是鐵做的', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 3, mouth: 2, social: -2, aff: { lao: -2 } }, result: '媽媽隔著玻璃瞪你。鐵做的也會被瞪到融化。' }
    ]
  });
  E.push({
    id: 'l_visit_ken', who: 'ken', chapter: [2, 3], kind: 'visit',
    title: '復出企劃進度會', text: 'Ken 哥帶著一疊企劃來會客。東西遞不進來，他就隔著玻璃一頁一頁貼給你看。\n第一頁：「回歸倒數」。第二頁：「這個有流量」。你拿著話筒，他拿著膠帶。',
    choices: [
      { text: '認真談復出內容和界線', fx: { plan: 7, edu: 3, mood: -2, fans: 2 }, result: '貼到第七頁，三十分鐘到，話筒「喀」一聲斷了。\nKen 哥在玻璃外把「流量」兩字圈起來，用嘴型補了一句：「也要有內容。」' },
      { text: '先問粉絲現在想看什麼', fx: { plan: 5, fans: 5, social: 2, stamina: -2 }, result: 'Ken 哥說會去整理回饋。這次他沒先貼標題頁。\n第七頁還沒貼上，三十分鐘到，電話斷了。' },
      { text: '「企劃書要先有封面，我才有手感。」', req: { stat: { mouth: { gte: 60 } } }, fx: { plan: 3, mood: 5, mouth: 2, edu: -2 }, result: 'Ken 哥把封面貼回玻璃上，正要開口——三十分鐘到，話筒斷線。\n你看他的嘴型，大概是：「封面梗，這個有流量。」' }
    ]
  });
  E.push({
    id: 'l_visit_fan', who: 'fan', chapter: [2, 3], kind: 'visit',
    title: '椅子腿本人', text: '椅子腿第一次來會客，隔著玻璃舉起一張手繪小卡——東西遞不進來，只能看。\n他本人比你想像中安靜，卡片倒是畫了三個你。',
    choices: [
      { text: '謝謝他一直記得你', fx: { fans: 6, mood: 5, mouth: -2, social: 2 }, result: '他說：「我不是只等你打贏，也等你把日子過好。」' },
      { text: '和他聊以前的比賽', fx: { fans: 5, mood: 3, plan: 3, stamina: -2 }, result: '你講到最後，發現自己最想念的是隊友，不是舞台燈。' },
      { text: '「下次畫四個，方便做周邊。」', req: { stat: { mouth: { gte: 60 } } }, fx: { fans: 4, mood: 4, mouth: 2, edu: -2 }, result: '他笑出聲，說會先把這句記下來，不保證照辦。' }
    ]
  });
  E.push({
    id: 'l_visit_xiaofei', who: 'ayi', prisons: ['main'], chapter: [2, 3], kind: 'visit',
    title: '小飛來了', text: '前隊友小飛來會客，手裡拿著舊隊徽。\n「隊伍還在，只是大家都長大一點了。」',
    choices: [
      { text: '問問隊伍近況，先不談合約', fx: { mood: 4, plan: 4, social: 3, aff: { kai: 2 } }, chain: { id: 'l_visit_xiaofei_2', after: 3 }, result: '你們聊了很久。這次沒有人提排名。' },
      { text: '請他出去後替你看看復出機會', fx: { plan: 6, fans: 3, mood: -2 }, chain: { id: 'l_visit_xiaofei_2', after: 3 }, result: '小飛說會問問看，語氣裡沒有保證，只有認真。' },
      { text: '「先讓我練到不會輸給紙袋。」', req: { stat: { mouth: { gte: 50 } } }, fx: { mood: 4, mouth: 2, plan: 2, edu: -1 }, chain: { id: 'l_visit_xiaofei_2', after: 3 }, result: '小飛笑了：「那你現在進步空間很大。」' }
    ]
  });
  E.push({
    id: 'l_visit_xiaofei_2', who: 'ayi', chainOnly: true,
    title: '隊伍留了位置', text: '小飛回信說，隊伍願意在你出監後談訓練和試訓安排。\n他強調：「不是保證上場，是先給你一個位置。」',
    choices: [
      { text: '接受邀請，出去後再用表現說話', fx: { plan: 6, mood: 3, edu: 2 }, setFlag: 'team_offer', result: '你把這句寫進企劃。空位不是冠軍，卻是重新開始的地方。' },
      { text: '請小飛先等你把生活整理好', fx: { plan: 3, mood: 4, social: 2 }, result: '小飛回：「好，位置不急，先把你自己顧好。」' }
    ]
  });

  E.push({
    id: 'l_letter_mom', who: 'mom', chapter: [2, 3], kind: 'letter', req: { count: { letters: { gte: 3 } } },
    title: '媽媽的回信', text: '媽媽回信說，她把你寄回去的信收在抽屜。\n她寫：「你的字進步了，講話也有一點。」',
    choices: [
      { text: '回信說自己會繼續練習', fx: { edu: 4, mood: 4, money: -10, mouth: -2 }, result: '你寫了兩頁，沒有一句在解釋自己以前有多厲害。' },
      { text: '寄一張小卡，省下郵資', fx: { money: -5, fans: 2, mood: 3, social: -1 }, result: '卡片很短，媽媽說她看了三次。' },
      { text: '回「收到，媽」就好', fx: { mood: 2, stamina: 2, edu: -1 }, result: '只有三個字。你把它寫得很端正。' }
    ]
  });
  E.push({
    id: 'l_letter_hater', who: 'sys', chapter: [2, 3], kind: 'letter', req: { count: { letters: { gte: 2 } } },
    title: '酸民來信', text: '一封信寫你「以前嘴巴很秋，現在知道痛了吧」。\n字句很刺，最後卻補了一句：「我弟以前也看你比賽。」',
    choices: [
      { text: '回信承認以前有些話太過頭', fx: { edu: 4, mood: -2, fans: 2, mouth: -3 }, result: '你沒把對方變成粉絲，但至少沒有再加一把火。' },
      { text: '寫一封不寄出的回覆', fx: { mood: 4, edu: 2, stamina: -2 }, result: '寫完撕掉。紙很脆，脾氣也稍微鬆了。' },
      { text: '「謝謝指教，請問弟弟還看嗎？」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 4, mouth: 2, fans: 2, edu: -3, risk: 4 }, result: '你沒有寄出去。至少這次，手比嘴快了一點點。' }
    ]
  });
  E.push({
    id: 'l_letter_sponsor', who: 'ken', chapter: [2, 3], kind: 'letter', req: { count: { letters: { gte: 4 } } },
    title: '合作社外的合作邀請', text: 'Ken 哥來信說，虛構零嘴牌「脆脆島」想談出監後的合作。\n他特別註明：不是現在寄吃的，流程要照規定。',
    choices: [
      { text: '先問清楚內容和責任', fx: { plan: 5, edu: 4, mood: -1 }, chain: { id: 'l_letter_sponsor_2', after: 2 }, result: '你回覆想看完整條件。這次先把細節讀完再說。' },
      { text: '請 Ken 哥先替你婉拒', fx: { mood: 3, plan: -2, social: 2 }, result: 'Ken 哥回：「收到。這個有流量，但你說了算。」' },
      { text: '「名字先改成冠軍脆脆。」', req: { stat: { mouth: { gte: 60 } } }, fx: { plan: 3, mood: 4, mouth: 2, edu: -2 }, chain: { id: 'l_letter_sponsor_2', after: 2 }, result: 'Ken 哥回了三個笑臉，還是提醒你要先看條款。' }
    ]
  });
  E.push({
    id: 'l_letter_sponsor_2', who: 'ken', chainOnly: true,
    title: '合作條件草案', text: 'Ken 哥寄來草案：出監後拍一支生活分享，內容和時間都能再談。\n他問你要不要先留一個意向。',
    choices: [
      { text: '有條件地留意向，等出監再確認', fx: { plan: 5, edu: 3, mood: -1 }, setFlag: 'snack_offer', result: '你在回信裡寫明要看正式合約。Ken 哥回：「這個有腦袋。」' },
      { text: '先不答應，等生活穩定再說', fx: { mood: 4, plan: -1, social: 2 }, result: '機會沒有消失，只是先放在桌上。桌子很穩。' }
    ]
  });
  E.push({
    id: 'l_letter_fanclub', who: 'fan', chapter: [2, 3], kind: 'letter', req: { count: { letters: { gte: 5 } } },
    title: '粉絲會電子報', text: '椅子腿寄來手寫版粉絲會電子報，整整三頁。\n標題是「阿椅近況：有在吃飯，也有在想」。',
    choices: [
      { text: '回信感謝大家的支持', fx: { fans: 6, mood: 4, money: -10, edu: 2 }, result: '你沒叫他們等冠軍，只說謝謝他們等一個人慢慢變好。' },
      { text: '請粉絲把注意力放回自己的生活', fx: { fans: -2, edu: 4, social: 3, mood: 2 }, result: '椅子腿回覆：「會啦，我們也有作業要交。」' },
      { text: '「下一期請增加我的帥照欄位。」', req: { stat: { mouth: { gte: 50 } } }, fx: { fans: 4, mood: 4, mouth: 2, edu: -2 }, result: '下一期真的多了帥照欄位，照片是你那張手繪三倍帥版本。' }
    ]
  });

  E.push({
    id: 'l_counsel', who: 'sys', chapter: [2, 3], title: '教誨師的提問',
    text: '教誨師問你：「如果出去後還是有人只記得你的嘴砲，你想怎麼辦？」\n你原本要回一個梗，話到嘴邊停住了。',
    choices: [
      { text: '說自己想用行動補上', fx: { edu: 5, plan: 3, mood: -2 }, result: '教誨師點頭：「那就從今天能做的開始。」' },
      { text: '承認自己還不太知道', fx: { mood: 4, edu: 3, social: 2 }, result: '不知道不是答案，但至少是個老實的開頭。' },
      { text: '「我會把梗做成教材。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 4, fans: 2, mouth: 2, edu: -2, risk: 3 }, result: '教誨師說：「先把教材大綱寫出來。」笑點被排進作業。' }
    ]
  });
  E.push({
    id: 'l_course', who: 'prof', chapter: [2, 3], title: '空中大學報名表',
    text: '教授把課程表推到你面前：「選一門，別選封面最好看的。」\n旁邊的讀書會招生紙寫著：每週一次，準時。',
    choices: [
      { text: '報名空中大學課程', fx: { edu: 6, stamina: -3, mood: -1, plan: 2, aff: { prof: 4 } }, result: '教授說你選得不差，語氣像給了八十分。' },
      { text: '先去讀書會旁聽', fx: { edu: 3, social: 4, mood: 2, aff: { prof: 3 } }, result: '你聽懂一半，至少知道下次要帶筆記。' },
      { text: '把報名表折成紙飛機', fx: { mood: 3, stamina: 1, edu: -4, risk: 5 }, result: '紙飛機飛了兩公尺。教授的評語飛得更遠。' }
    ]
  });
  E.push({
    id: 'l_talent_1', who: 'ayi', prisons: ['main'], chapter: [2, 3], title: '才藝晚會排練',
    text: '監所才藝晚會開始排練，阿伯要講辦桌故事，教授要朗讀。\n大家看向你：「冠軍要不要來一段？」',
    choices: [
      { text: '準備一段收斂版賽評', fx: { plan: 3, edu: 3, stamina: -3, social: 2 }, chain: { id: 'l_talent_2', after: 1 }, result: '你把每句嗆聲改成觀察。少了刺，多了準度。' },
      { text: '和小凱一起練雙人短劇', fx: { social: 5, mood: 3, stamina: -4, aff: { kai: 5 } }, chain: { id: 'l_talent_2', after: 1 }, result: '小凱笑場四次，你笑場五次。默契很公平。' },
      { text: '負責搬椅子和收場', fx: { stamina: -4, work: 1, edu: 2 }, chain: { id: 'l_talent_2', after: 1 }, result: '舞台不大，肯幫忙的人讓它看起來大了一點。' }
    ]
  });
  E.push({
    id: 'l_talent_2', who: 'sys', chainOnly: true,
    title: '才藝晚會開演', text: '晚會開演，台下坐滿了人。\n輪到你時，燈光一亮，你差點下意識找攝影機。',
    choices: [
      { text: '照排練內容完整演完', fx: { mood: 5, social: 4, fans: 2, stamina: -3 }, result: '掌聲不大，但很真。你鞠躬時沒有喊「訂閱按讚」。' },
      { text: '臨場加一段嘴砲', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 6, fans: 3, mouth: 2, edu: -2, risk: 5 }, result: '笑聲很大，主管的筆也寫得很大。' },
      { text: '上台前把位置讓給別人', fx: { social: 5, mood: -2, edu: 3 }, result: '你在台下拍手。這次沒有鏡頭，也沒有輸贏。' }
    ]
  });
  E.push({
    id: 'l_sports', who: 'big', chapter: [2, 3], title: '監所運動會',
    text: '運動會公告貼出來，大隻報了接力。\n他看你一眼：「跑，不要逞強。」',
    choices: [
      { text: '報名接力，照配速跑', fx: { stamina: -5, mood: 4, social: 4, aff: { big: 4 } }, result: '你沒衝第一棒，卻把接棒交得很穩。' },
      { text: '當裁判記分，幫忙維持秩序', fx: { edu: 3, social: 3, stamina: 2, work: 1 }, result: '你發現看比賽比打比賽更能看懂人。' },
      { text: '挑戰大隻的引體向上紀錄', fx: { stamina: -8, mood: 3, risk: 4, aff: { big: 2 } }, result: '大隻做了十二下。你做了三下，第四下做出求救表情。' }
    ]
  });
  E.push({
    id: 'l_storm', who: 'sys', prisons: ['main'], chapter: [2, 3], title: '颱風停電夜',
    text: '颱風夜突然停電，舍房裡只剩雨聲和幾個人的呼吸。\n有人提議講鬼故事，老董說：「先確認窗戶。」',
    choices: [
      { text: '陪大家檢查窗邊和走道', fx: { stamina: -3, social: 4, edu: 2, aff: { lao: 3 } }, result: '沒有鬼，只有漏水。大家一起把水擦掉。' },
      { text: '講一段自己輸掉的比賽', fx: { mood: 4, social: 3, edu: 2, aff: { kai: 3 } }, result: '你第一次把失誤講完，沒補一句「隊友問題」。' },
      { text: '高喊「停電是我的舞台效果」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 5, fans: 2, mouth: 2, edu: -2, risk: 4 }, result: '全房笑了一聲。主管手電筒照過來，舞台效果結束。' }
    ]
  });
  E.push({
    id: 'l_newbie', who: 'kai', chapter: [2, 3], title: '新收菜鳥的偶像',
    text: '新收菜鳥認出你，說看過你的決賽精華。\n他問：「哥，我出去是不是也能一夜翻身？」',
    choices: [
      { text: '提醒他別信快速翻身的話術', fx: { edu: 5, social: 4, mood: -2, aff: { kai: 4 } }, result: '你講得很慢。他聽得很認真。' },
      { text: '教他一個基本的遊戲觀念', fx: { social: 4, plan: 3, mood: 3, aff: { kai: 5 } }, result: '你說先看地圖、再看隊友。這堂課也適用別的地方。' },
      { text: '「先練摺紙袋，反應力比較實際。」', req: { stat: { mouth: { gte: 50 } } }, fx: { mood: 4, fans: 2, mouth: 2, edu: -2, aff: { kai: 2 } }, result: '他真的問你哪個工場比較好。你只好認真回答。' }
    ]
  });
  E.push({
    id: 'l_cell_check', who: 'guard', prisons: ['main'], chapter: [2, 3], title: '主管抽查內務',
    text: '主管突然抽查內務，床鋪和置物都要看。\n阿椅把摺好的衣服看成最後一波團戰。',
    choices: [
      { text: '照規定整理，請主管檢查', fx: { edu: 4, stamina: -3, mood: -1 }, result: '主管看完說：「可以。」兩個字像拿到優良評分。' },
      { text: '先幫室友把公共區域收好', fx: { social: 5, stamina: -4, aff: { lao: 4, bo: 3 } }, result: '自己的床晚了兩分鐘，整間房先過關。' },
      { text: '把雜物塞到枕頭底下', fx: { mood: 2, risk: 10, edu: -3 }, result: '主管掀枕頭。枕頭底下的東西比你的表情還慌。' }
    ]
  });
  E.push({
    id: 'l_outreach', who: 'sys', chapter: [2, 3], title: '校外團體參訪',
    text: '校外團體來參訪，教誨師請大家分享一段生活經驗。\n有學生看著你，小聲說：「他以前是那個冠軍嗎？」',
    choices: [
      { text: '談一次做錯選擇的代價', fx: { edu: 5, mood: -2, social: 3, plan: 2 }, result: '你沒替自己找藉口。學生安靜地把筆記寫完。' },
      { text: '分享團隊合作，不提戰績', fx: { social: 4, plan: 3, mood: 2 }, result: '你講了怎麼聽隊友說完。這部分以前不常上精華。' },
      { text: '秀一段嘴砲讓大家笑', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 5, fans: 2, mouth: 2, edu: -2, risk: 4 }, result: '學生笑了。教誨師提醒你，回饋時間還有兩分鐘。' }
    ]
  });
  E.push({
    id: 'l_parole_advice', who: 'sys', chapter: [3], title: '前輩的忠告',
    text: '一位假釋失敗、重新回到監所的前輩跟你說：「別把出去當成問題全解。」\n他停了一下：「先想好每天要怎麼過。」',
    choices: [
      { text: '請他說說當時漏掉了什麼', fx: { edu: 5, plan: 4, mood: -2 }, result: '他講了住處、工作和求助。沒有一句像電影台詞，句句都能用。' },
      { text: '分享你的出監後日程草案', fx: { plan: 5, social: 3, stamina: -2 }, result: '前輩說：「寫得比我當年細。記得找人一起看。」' },
      { text: '「我這次會靠實力通關。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 3, mouth: 2, edu: -3, plan: -2 }, result: '前輩沒笑：「通關之後，還有日常。」' }
    ]
  });
  E.push({
    id: 'l_therapy', who: 'sys', chapter: [2, 3], title: '心理諮商預約',
    text: '教誨師轉來心理諮商的預約單。\n你盯著它看了一會兒，像是在等它先挑釁。',
    choices: [
      { text: '預約一次，先把近況說清楚', fx: { mood: 5, edu: 3, stamina: -2 }, result: '你沒有立刻變輕鬆，但腦袋裡多了一個能整理事情的地方。' },
      { text: '先問清楚流程和保密方式', fx: { edu: 4, mood: 2, social: 2 }, result: '問題問完，你比較知道自己是在做什麼選擇。' },
      { text: '把預約單收起來，改天再說', fx: { stamina: 2, mood: -2, plan: -1 }, result: '改天沒有日期。你把單子留在看得到的地方。' }
    ]
  });
  E.push({
    id: 'l_meme_1', who: 'ken', chapter: [2], title: '舊嘴砲新剪輯',
    text: 'Ken 哥來信說，虛構短影音帳號「剪剪看」一直翻 remix 你以前的垃圾話。\n最紅的一支，是你說「這把穩了」然後立刻失誤。',
    choices: [
      { text: '先看完整內容再決定', fx: { edu: 3, plan: 2, mood: -1 }, chain: { id: 'l_meme_2', after: 1 }, result: 'Ken 哥回：「好，這次先看完再做決定。」' },
      { text: '請他們別把舊話當成現在的你', fx: { edu: 4, fans: -2, mood: 2 }, chain: { id: 'l_meme_2', after: 1 }, result: '你寫得很清楚。清楚不一定能讓剪輯停下，但你有把界線說出來。' },
      { text: '「至少幫我把失誤剪短一點。」', req: { stat: { mouth: { gte: 60 } } }, fx: { mood: 5, fans: 3, mouth: 2, edu: -2, risk: 4 }, chain: { id: 'l_meme_2', after: 1 }, result: 'Ken 哥回：「這個有流量。」你補了一句：「先別急著發。」' }
    ]
  });
  E.push({
    id: 'l_meme_2', who: 'ken', chainOnly: true,
    title: '迷因邀你回應', text: '「剪剪看」寄來一段剪輯，想請你錄一段回應。\nKen 哥問你要不要讓這個梗繼續走。',
    choices: [
      { text: '回應一次，但說清楚自己現在的想法', fx: { plan: 4, edu: 3, fans: 2, stamina: -2 }, chain: { id: 'l_meme_3', after: 1 }, result: '你把舊話當笑點，也把改變講明白。' },
      { text: '不回應，讓它自己慢慢退燒', fx: { mood: 3, fans: -2, edu: 2 }, chain: { id: 'l_meme_3', after: 1 }, result: '熱度少一點，心裡安靜一點。' }
    ]
  });
  E.push({
    id: 'l_meme_3', who: 'ken', chainOnly: true,
    title: '梗要不要接住', text: 'Ken 哥把最後的選擇交給你：「你可以接住這個梗，也可以讓它停在這裡。」\n這次沒有幫你先寫答案。',
    choices: [
      { text: '接受迷因身分，自己掌握說法', fx: { fans: 6, mood: 3, mouth: 2, edu: -2, risk: 4 }, setFlag: 'meme_go', result: '你承認以前的自己很會講，也承認現在想講得更像個人。' },
      { text: '不再追著舊梗跑', fx: { edu: 4, mood: 2, fans: -3, plan: 2 }, setFlag: 'meme_no', result: '梗還在網路上，你把注意力放回自己的日子。' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* 依公開資料補強的「真實感」事件（real_*）：新收床位、收封報數、申購單、消費排行、送入飲食檢查、行動接見、雜役甄選、出監前夕。
 * 全部虛構，制度細節見 docs/research.md。事件欄位說明在 data/events.js 最上面。 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  E.push({
    id: 'real_toilet_bed', who: 'lao', prisons: ['main'], chapter: [1], month: [1, 3], weight: 15,
    title: '新收睡廁所邊',
    text: '老董指著馬桶旁邊那塊地：「新來的同學，睡這。」\n你的床位離馬桶 40 公分。半夜誰起來上廁所，你都是第一排觀眾。',
    choices: [
      { text: '默默把棉被鋪好', fx: { stamina: -3, social: 3, aff: { lao: 5 } },
        result: '第一晚你數了七次沖水聲。\n老董：「等下一個新收進來，你就往裡面挪一格。」' },
      { text: '「冠軍睡馬桶邊？這是降級！」', fx: { mouth: 2, social: -3, aff: { lao: -5 } },
        result: '老董：「在這裡，降級是常態。」\n全房同學一起點頭，像在開會。' },
      { text: '主動把廁所刷乾淨', fx: { stamina: -5, edu: 1, social: 4, aff: { lao: 6 } },
        result: '你把馬桶刷到會反光。\n老董看了一眼：「這床位，越睡越有尊嚴。」' }
    ]
  });

  E.push({
    id: 'real_count', who: 'guard', prisons: ['main'], chapter: [1, 2, 3], repeat: true, cooldown: 3, weight: 10,
    title: '收封報數',
    text: '下午收封回舍房，全房同學在床位上坐成一排。\n主管站在門口：「報數！」前面的人報到「六」，輪到你。',
    choices: [
      { text: '正常報：「七！」', fx: { edu: 1 },
        result: '主管點點頭，走向下一間。\n完美的一天，由一個數字組成。' },
      { text: '「七！冠軍！」', req: { stat: { mouth: { gte: 50 } } }, fx: { mouth: 2, mood: 2, risk: 8 },
        result: '全房憋笑憋到發抖。主管在門口站了三秒，低頭寫了點東西。\n你很確定那不是簽名。' },
      { text: '恍神，報成「八」', fx: { social: -3, mood: -2, aff: { lao: -4 } },
        result: '主管：「這間多一個人？重來。」\n全房重報了三次。老董看你的眼神，像在算你還剩幾天刑期。' }
    ]
  });

  E.push({
    id: 'real_order', who: 'bo', prisons: ['main'], chapter: [1, 2, 3], repeat: true, cooldown: 4, weight: 8,
    title: '申購單',
    text: '這週的申購單發下來了，一張紙密密麻麻：衛生紙、肥皂、泡麵、醬瓜……\n旁邊的阿伯瞇著眼睛：「同學，這字太小，我看不到。」',
    choices: [
      { text: '只勾日用品，理性消費（40 元）', req: { money: { gte: 40 } }, fx: { money: -40, edu: 1, mood: -1 },
        result: '衛生紙、牙膏、肥皂。\n你的購物清單，第一次這麼像大人。' },
      { text: '勾到額度全滿（150 元）', req: { money: { gte: 150 } }, fx: { money: -150, mood: 4, item: { noodle: 2 } },
        result: '你勾到原子筆快沒水。\n貨到那天，你抱著泡麵的樣子，跟當年抱獎盃差不多。' },
      { text: '先幫阿伯代填', fx: { social: 3, edu: 1, aff: { bo: 5 } },
        result: '阿伯念一樣，你勾一樣。最後他要你在備註欄寫：「醬瓜要脆的。」\n你寫了。合作社應該看不懂。' }
    ]
  });

  E.push({
    id: 'real_rank', who: 'guard', prisons: ['main'], chapter: [1, 2, 3], month: [6, 999], weight: 6,
    title: '消費排行榜',
    text: '主管把你叫去，桌上攤著一張「本月消費統計」。2187，全工場第三名。\n主管：「說說看，錢從哪裡來、都買了些什麼？」',
    choices: [
      { text: '乖乖一項一項說明', fx: { edu: 3, mood: -2 },
        result: '主管拿著收據一筆一筆對。\n你第一次發現，自己一個月可以用掉十二塊肥皂。' },
      { text: '「主管，我這是在振興內需。」', req: { stat: { mouth: { gte: 50 } } }, fx: { mouth: 2, risk: 5 },
        result: '主管：「內需振興到我這邊來了。」\n他在你的編號旁邊畫了一顆星。不是好的那種。' },
      { text: '供出蟑螂叫你代買', fx: { edu: 1, social: -4, aff: { roach: -10 } },
        result: '原來你的第三名，有一半是蟑螂的訂單。\n那天晚上蟑螂一句話都沒跟你說——對他來說，這是酷刑。' }
    ]
  });

  E.push({
    id: 'real_parcel', who: 'mom', prisons: ['main'], chapter: [1, 2, 3], month: [2, 999], repeat: true, cooldown: 6, weight: 7,
    title: '會客菜被切成八塊',
    text: '媽媽會客完，在送菜窗口登記了剛好兩公斤：粽子和滷蛋——檢查過的版本。\n粽子切成八塊，每顆滷蛋都剖成兩半。主管：「檢查完畢，沒有夾帶。」',
    choices: [
      { text: '分給全房同學', fx: { social: 5, mood: 4, aff: { lao: 3, bo: 3, kai: 3 } },
        result: '八塊粽子，一人一塊多一點。\n阿伯吃完說：「你媽綁粽子的手，很穩。」' },
      { text: '自己吃到撐', fx: { stamina: 5, mood: 3, social: -2 },
        result: '你一個人吃了八塊粽子、十二個半顆滷蛋。\n晚上躺著的時候，你覺得自己也被剖成兩半了。' },
      { text: '稱讚主管刀工：「米其林等級。」', req: { stat: { mouth: { gte: 45 } } }, fx: { mouth: 2, mood: 2, risk: 3 },
        result: '主管：「我切的是安全，不是料理。」\n但你注意到，他把刀收得特別整齊。' }
    ]
  });

  E.push({
    id: 'real_video', who: 'mom', chapter: [1, 2, 3], month: [2, 999], repeat: true, cooldown: 6, weight: 7, kind: 'visit',
    title: '行動接見',
    text: '今天是行動接見，媽媽用手機視訊。畫面接通了——是天花板。\n「喂？兒子？看得到嗎？」整整十分鐘，你看著你家客廳的日光燈。',
    choices: [
      { text: '耐心教她把鏡頭轉過來', fx: { mood: 4, edu: 2 },
        result: '「右下角那個……不是，那是掛斷……對，就是那個！」\n最後五分鐘，你終於看到媽媽的臉。她說你胖了。你說是鏡頭的問題。' },
      { text: '「媽，天花板瘦了。」', fx: { mouth: 2, mood: 4, fans: 1 },
        result: '媽媽笑到手機掉下去，畫面換成地板。\n你們就這樣對著地板，聊完了剩下的時間。' },
      { text: '請她讓你看家裡的貓', fx: { mood: 5, stamina: 2 },
        result: '鏡頭終於轉了，對準一隻在睡覺的貓。\n貓連眼睛都沒睜開。你看了十五分鐘，比任何直播都療癒。' }
    ]
  });

  E.push({
    id: 'real_trusty', who: 'guard', prisons: ['main'], chapter: [2, 3], weight: 8,
    title: '雜役甄選',
    text: '主管在工場宣布：「舍房區缺一個雜役，打飯、送物、掃走廊。有沒有人要？」\n全工場的手都舉起來了。雜役能走動、能多拿一點，人人想搶。\n主管翻著名冊，看級別、看刑期、看違規紀錄。',
    choices: [
      { text: '接下：「我來。」', fx: { edu: 3, social: 2, stamina: -4, work: 1 },
        result: '打飯的勺子比滑鼠重很多。\n但每一間舍房的同學都開始記得你——記得你的編號，2187。' },
      { text: '「我當過隊長，管理是我的專業。」', fx: { mouth: 1, social: 3, edu: 1 },
        result: '主管：「雜役不是管理，是被管理。」\n但他還是把你寫進了候補名單。' },
      { text: '手舉高一點', req: { grade: { gte: 3 } }, fx: { mood: -2, edu: 1 },
        result: '主管看了你一眼，又看了一眼名冊：「你差的不是手速，是級別。」\n他點了別人。' }
    ]
  });

  /* 假釋通過的那個月（parole_pass 設定 out_soon 旗標），出監前一晚 */
  E.push({
    id: 'real_last_night', who: 'kai', prisons: ['main'], chapter: [3], req: { flag: 'out_soon' }, weight: 300,
    title: '出監前夕',
    text: '出監前一晚，熄燈後房裡安靜得很奇怪。\n你的置物箱裡還有半包泡麵、一本翻爛的書、一疊信紙。小凱在上鋪小聲問：「椅哥……你那些東西要怎麼辦？」',
    choices: [
      { text: '全部留給小凱', fx: { social: 4, mood: 4, aff: { kai: 8 } },
        result: '小凱抱著泡麵說：「我會省著吃。」\n你知道他明天就會吃掉。這樣也好。' },
      { text: '寫一份「生存指南」貼在牆上', fx: { plan: 3, edu: 2, fans: 1 },
        result: '第一條：報數報「七」，不要報「冠軍」。\n第二條：申購單要遮好。第三條：不要對老董說「你知道我是誰嗎」。' },
      { text: '「我會回來看你們的。」', fx: { mood: 5, mouth: 2 },
        result: '全房同學異口同聲：「不要回來！」\n老董補了一句：「要來，從會客室那邊來。」' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

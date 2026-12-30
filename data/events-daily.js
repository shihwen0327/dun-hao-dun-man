/* 可重複的日常小事件（d_b_* 由 Gemini 撰寫、Claude 校對；d_a_* 由 Claude 撰寫）。全部虛構。 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  E.push({
    id: 'd_b_1', who: 'fan', prisons: ['main'], chapter: [1, 2, 3], weight: 5, repeat: true, cooldown: 12, req: { grade: { lte: 3 } }, // 三級以上舍房才有電視
    title: '晚間新聞轉到電競轉播',
    text: '晚間電視剛好轉到電競世界賽重播。\n小凱激動地指著螢幕：「椅哥！這是你當年打哭對面的那場！」\n舍房裡其他人都回頭看你。',
    choices: [
      { text: '「低調，那時我才發揮五成實力。」', req: { stat: { mouth: { gte: 50 } } },
        fx: { mood: 3, mouth: 2, risk: 2 },
        result: '「吹牛不打草稿。」老董哼了一聲，但眼神裡多了一點好奇。' },
      { text: '默默把頻道轉回八點檔',
        fx: { mood: -1, social: 2, edu: 1 },
        result: '小凱一臉失望：「椅哥，你不戰江湖了。」你嘆口氣：當年的傳說，現在只剩轉台的權力。' },
      { text: '趁機跟小凱分析對面JG失誤',
        fx: { edu: 2, social: 3, stamina: -1 },
        result: '講得口沫橫飛，結果被主管敲鐵窗：「2187！安靜點，看什麼看！」' }
    ]
  });

  E.push({
    id: 'd_b_2', who: 'roach', chapter: [1, 2, 3], month: [2, 999], weight: 8, repeat: true, cooldown: 4,
    title: '有借有還，再借不難？',
    text: '蟑螂上個月跟你要了一包科學麵應急，至今絕口不提。\n你路過他床位，剛好看到那包麵安靜地躺在他枕頭下。',
    choices: [
      { text: '直接伸手拿回來：「利息就不用了。」',
        fx: { mood: 2, social: -2, aff: { roach: -5 } },
        result: '蟑螂哎哎叫：「兄弟一場，計較這個！」你白他一眼：兄弟歸兄弟，泡麵是泡麵。' },
      { text: '「算了，當作資助失學少年。」',
        fx: { social: 3, money: -2, aff: { roach: 3 } },
        result: '蟑螂拍胸脯保證下次罩你。你知道他的保證跟衛生紙一樣薄，但心情稍微好點。' },
      { text: '當眾大聲酸他：「借麵不還，以後交不到女朋友。」', req: { stat: { mouth: { gte: 60 } } },
        fx: { mouth: 3, mood: 2, risk: 3, aff: { roach: -8 } },
        result: '全房大笑。蟑螂面子掛不住，嘟囔著塞給你一塊餅乾。' }
    ]
  });

  E.push({
    id: 'd_b_3', who: 'prof', chapter: [1, 2, 3], weight: 8, repeat: true, cooldown: 3,
    title: '牙膏的物理學危機',
    text: '早上刷牙時，教授舉著他自己的牙膏站在水槽旁——每個人的牙膏都寫了名字，他那條卻從正中間被捏凹了一個大洞。\n教授：「同學們，這是一起案件。」全房被迫立案調查。',
    choices: [
      { text: '「教授，這叫破壞式創新。」', req: { stat: { mouth: { gte: 55 } } },
        fx: { mouth: 2, mood: 2, aff: { prof: -4 } },
        result: '教授冷冷地看著你：「邏輯謬誤。這叫缺乏教養。」\n然後在嫌疑人名單上，把你的名字圈了兩圈。' },
      { text: '幫教授比對全房的擠牙膏習慣',
        fx: { edu: 2, social: 2, aff: { prof: 4 } },
        result: '你們檢查了六條牙膏的凹痕角度。結論：犯人是半夜摸黑拿錯的大隻。\n教授微微頷首：「孺子可教也，辦案要講究證據與次序。」' },
      { text: '大聲抗議：「誰幹的？出來面對！」',
        fx: { mood: -2, social: -2, risk: 2 },
        result: '沒人承認。大家都在裝傻，只有空氣中瀰漫著濃濃的薄荷味。' }
    ]
  });

  E.push({
    id: 'd_b_4', who: 'guard', prisons: ['main'], chapter: [1, 2, 3], weight: 8, repeat: true, cooldown: 4,
    title: '臨時加班趕單',
    text: '主管拿著一疊急件走到工場中央：「上面有急單，今天全體留下來加班兩小時！」\n周圍響起一片哀號聲。',
    choices: [
      { text: '「主管，加班費有按勞基法嗎？」', req: { stat: { mouth: { gte: 60 } } },
        fx: { mouth: 3, risk: 5, work: 1 },
        result: '主管瞪你一眼：「這裡不是竹科，這裡是第九監所。做就對了！」' },
      { text: '默默埋頭苦幹，加速趕工',
        fx: { stamina: -3, work: 2, edu: 1 },
        result: '手指都快抽筋了，但效率奇高。主管路過時多看了你一眼，點了點頭。' },
      { text: '裝作肚子痛想去醫務室避難',
        fx: { stamina: 1, mood: -2, risk: 3 },
        result: '主管一眼識破：「少來這套，回去坐好！」沒躲掉加班，還多記了一筆小劇場。' }
    ]
  });

  E.push({
    id: 'd_b_5', who: 'sys', chapter: [1, 2, 3], weight: 8, repeat: true, cooldown: 3,
    title: '隔壁床的戰火流彈',
    text: '兩個室友因為棉被摺得不整齊吵了起來，聲音越來越大。\n吵到一半，其中一人突然指著你：「椅哥評評理，是不是他先挑釁的？」',
    choices: [
      { text: '「別看我，我只負責貌美如花。」', req: { stat: { mouth: { gte: 50 } } },
        fx: { mouth: 2, mood: 2, social: -1 },
        result: '吵架的兩人同時愣住，隨後噗嗤笑出來。戰火瞬間熄滅。' },
      { text: '拍拍兩人肩膀：「和氣生財，改天請你們吃餅乾。」',
        fx: { social: 3, money: -3, mood: 1 },
        result: '兩人哼了一聲各自走開，但總算沒打起來。你損失了三塊錢。' },
      { text: '翻個白眼裝作沒聽見，繼續躺平',
        fx: { stamina: 1, social: -2 },
        result: '被兩人同時白了一眼。明哲保身的代價是人際關係扣了一點。' }
    ]
  });

  E.push({
    id: 'd_b_6', who: 'sys', prisons: ['main'], chapter: [1, 2, 3], weight: 8, repeat: true, cooldown: 4,
    title: '悶熱的夏夜',
    text: '夏夜的舍房裡悶熱如蒸籠，電風扇轉呀轉，吹出的風都是溫的。\n你翻來覆去數了兩百隻電子羊，還是滿身大汗。',
    choices: [
      { text: '起來沖個冷水臉，順便吹陣微風',
        fx: { stamina: -1, mood: 2 },
        result: '冰涼的水拍在臉上稍微清醒了點，但回到床上不到三分鐘又開始流汗。' },
      { text: '開始在腦海裡復盤當年世界賽的決勝局',
        fx: { edu: 2, mood: 1 },
        result: '靠著回憶當年的神操作，你在戰術推演中漸漸睡著了。' },
      { text: '小聲抱怨：「這溫度簡直比我的首播掉線率還高。」', req: { stat: { mouth: { gte: 45 } } },
        fx: { mouth: 2, mood: 1, risk: 1 },
        result: '下鋪的老董嘟囔了一句：「吵什麼吵，快睡！」你只好把抱怨吞回肚子裡。' }
    ]
  });

  E.push({
    id: 'd_b_7', who: 'sys', chapter: [1, 2, 3], weight: 8, repeat: true, cooldown: 3,
    title: '塵封的舊報導',
    text: '在圖書館整理回收紙箱時，你在一張半年前的舊報紙角落看到自己的名字。\n上面寫著《前世界冠軍直播假抽獎詐欺、逃漏稅，風光不再》。',
    choices: [
      { text: '苦笑著把報紙撕掉丟進回收桶',
        fx: { mood: -2, edu: 2 },
        result: '過去的風光與難堪，在這裡都只是廢紙一張。你吸了一口氣，繼續整理。' },
      { text: '拿給旁邊的同學看：「你看，這人帥吧？」', req: { stat: { mouth: { gte: 50 } } },
        fx: { mouth: 3, fans: 2, risk: 2 },
        result: '同學驚呼：「哇！真的是你本人！」你點點頭：「簽名要收費的，現在特價一包科學麵。」' },
      { text: '默默把剪報收進口袋當作警惕',
        fx: { stamina: -1, mood: 1, edu: 1 },
        result: '把紙條摺好壓在枕頭下。跌倒的地方，就是重新站起來的地方。' }
    ]
  });

  E.push({
    id: 'd_b_8', who: 'kai', chapter: [1, 2, 3], month: [2, 999], weight: 8, repeat: true, cooldown: 4,
    title: '紙上談兵的手速課',
    text: '小凱湊過來，神神秘秘地遞上一張紙條，上面畫著複雜的按鍵組合：\n「椅哥，上次看你比的手勢到底是什麼意思？教我一下嘛。」',
    choices: [
      { text: '嚴肅地糾正他：「這不是手勢，這叫藝術。」', req: { stat: { mouth: { gte: 50 } } },
        fx: { mouth: 2, mood: 2, aff: { kai: 4 } },
        result: '小凱一臉崇拜：「不愧是椅哥，連按鍵都這麼有深度！」' },
      { text: '在桌上示範一套空氣連招',
        fx: { stamina: -1, edu: 2, aff: { kai: 6 } },
        result: '兩人手指在空氣中飛快交錯，引來旁邊主管狐疑的目光：「你們兩個在起乩嗎？」' },
      { text: '「學費一包科學麵，概不賒帳。」',
        fx: { mouth: 2, aff: { kai: -2 }, item: { snack: 1 } },
        result: '小凱咬咬牙掏出一包科學麵。你滿意地收下：這年頭，知識就是力量，泡麵就是貨幣。' }
    ]
  });

  E.push({
    id: 'd_b_9', who: 'roach', chapter: [1, 2, 3], weight: 8, repeat: true, cooldown: 3,
    title: '申購單抄襲事件',
    text: '申購單發下來，你認真勾了三包泡麵。蟑螂在旁邊伸長脖子偷看。\n貨到那天，你那欄寫著「泡麵本期額度已滿」。蟑螂的單子跟你一模一樣——連你勾錯塗掉的地方都一樣。',
    choices: [
      { text: '「抄作業也改一下吧？」',
        fx: { social: 2, mood: -1, aff: { roach: -3 } },
        result: '蟑螂：「我這是參考你的志願。」\n他的泡麵到了，你的沒有。正義會遲到，泡麵是直接不來。' },
      { text: '大聲酸他：「你考試也這樣抄？難怪會進來。」', req: { stat: { mouth: { gte: 55 } } },
        fx: { mouth: 3, mood: 1, risk: 2, aff: { roach: -6 } },
        result: '全房鬨笑。蟑螂臉一紅：「我是被冤枉的！」\n「被冤枉抄你的申購單？」教授補刀。' },
      { text: '算了，下期早點勾',
        fx: { mood: -2, social: 1, aff: { roach: 2 } },
        result: '蟑螂良心發現，泡了一碗分你兩口。\n兩口泡麵換一整期的額度，這筆帳你算了一整晚。' }
    ]
  });

})(typeof window !== 'undefined' ? window : globalThis);

(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);
  function daily(o) { o.chapter = [1, 2, 3]; o.repeat = true; o.cooldown = o.cooldown || 4; o.weight = 8; E.push(o); }

  daily({ id: 'd_a_1', who: 'bo', title: '稀飯哲學',
    text: '早餐的稀飯稀到看得見碗底。\n阿伯舉起湯匙：「這不是稀飯，這是米的回憶。」',
    choices: [
      { text: '「這碗我給一顆星，扣在水太多。」', req: { stat: { mouth: { gte: 45 } } }, fx: { mood: 3, mouth: 2, aff: { bo: 3 } },
        result: '阿伯大笑：「你終於有點評審的樣子了。」' },
      { text: '乖乖喝完，多拿一顆饅頭', fx: { stamina: 3, mood: -1 },
        result: '饅頭很實在。在這裡，實在就是最好吃的味道。' }
    ] });

  daily({ id: 'd_a_2', who: 'lao', title: '打呼交響曲',
    text: '半夜兩點，老董的打呼聲跟大隻的磨牙聲合奏。\n你躺在地鋪上盯著天花板的水漬，數到第三百下。',
    choices: [
      { text: '戴上用衛生紙做的耳塞', fx: { stamina: 3, mood: -1 },
        result: '有用，大概有一半用。另一半你聽成了重低音。' },
      { text: '輕輕敲床板提醒', fx: { stamina: 1, risk: 2, aff: { lao: -3 } },
        result: '老董翻身，停了十秒，然後換了一個更高的音。' },
      { text: '乾脆起來想復出企劃', fx: { plan: 3, stamina: -3 },
        result: '你在黑暗中想到一個絕妙的點子。早上起來，完全忘了。' }
    ] });

  daily({ id: 'd_a_3', who: 'guard', title: '五分鐘的戰鬥澡',
    text: '洗澡時間到，主管看錶：「五分鐘，計時開始。」\n水龍頭一打開，是冷的。',
    choices: [
      { text: '用世界賽的節奏衝完', fx: { stamina: -2, mood: 2, mouth: 1 },
        result: '四分五十八秒。你有點想把這段剪成影片。' },
      { text: '讓後面的人先洗，自己等熱水', fx: { social: 3, stamina: -1, mood: -2 },
        result: '熱水沒來，但大家記住你排在最後。' }
    ] });

  daily({ id: 'd_a_4', who: 'sys', cooldown: 10, title: '合作社缺貨',
    text: '合作社窗口貼了一張紙：「泡麵本週缺貨。」\n整條走廊的人都沉默了。',
    choices: [
      { text: '把自己的泡麵藏好', req: { item: 'noodle' }, fx: { mood: 2, social: -2 },
        result: '你把泡麵塞到枕頭套裡。那一晚你睡得很不安穩，枕頭在發出塑膠聲。' },
      { text: '把泡麵拿出來大家分著吃', req: { item: 'noodle' }, fx: { social: 5, mood: 3, item: { noodle: -1 } },
        result: '一包泡麵分成六口。這是你吃過最短、也最熱鬧的一餐。' },
      { text: '「沒關係，我本來就在減肥。」', fx: { mood: -2, mouth: 1 },
        result: '你在心裡默默把泡麵從人生清單上劃掉。到晚上又寫回去。' }
    ] });

  daily({ id: 'd_a_5', who: 'sys', title: '退回的信',
    text: '你寄出去的信被退回來了，信封上蓋著「查無此人」。\n是你以前的戰隊宿舍地址。',
    choices: [
      { text: '查新地址再寄一次', fx: { edu: 1, plan: 2, money: -10 },
        result: '寄出去的那天你想：連地址都換了，這世界沒有在等你。' },
      { text: '把信收起來，當日記', fx: { mood: -2, edu: 2 },
        result: '你重讀了一次。寫信的那個人，好像比現在的你更急。' }
    ] });

  daily({ id: 'd_a_6', who: 'roach', title: '背後的耳語',
    text: '蟑螂神秘兮兮地說：「有人在說你壞話喔。」\n「誰？」「你給我一包科學麵我就說。」',
    choices: [
      { text: '給他科學麵', req: { item: 'snack' }, fx: { item: { snack: -1 }, mood: -3, aff: { roach: 3 } },
        result: '他說：「是老董。不對，是小凱。等等，好像是我自己。」' },
      { text: '「讓他們說，冠軍不怕黑粉。」', req: { stat: { mouth: { gte: 50 } } }, fx: { mood: -1, mouth: 2 },
        result: '蟑螂聳聳肩。你整個晚上都在猜是誰。' },
      { text: '不理他', fx: { edu: 1, aff: { roach: -2 } },
        result: '原來不想知道，也是一種本事。' }
    ] });

  daily({ id: 'd_a_7', who: 'guard', prisons: ['main'], title: '雨天不放封',
    text: '下雨了，今天的戶外活動取消。\n舍房裡六個大男人，加上一台只有三個頻道的電視。',
    choices: [
      { text: '在走廊做伏地挺身', fx: { stamina: 3, mood: 1, aff: { big: 3 } },
        result: '大隻默默在你旁邊一起做。他做了一百下，你做了二十下。' },
      { text: '發起「舍房冷知識大賽」', fx: { social: 4, mood: 3, mouth: 1, risk: 2 },
        result: '教授連贏五場。第六題「全世界最強的選手是誰」，你自己出題自己答。' },
      { text: '整天睡', fx: { stamina: 5, edu: -1 },
        result: '醒來發現雨停了。也發現晚餐吃過了。' }
    ] });

  daily({ id: 'd_a_8', who: 'guard', prisons: ['main'], title: '臨時搬運工',
    text: '主管點名：「2187，你過來，幫忙把這些書搬去圖書室。」\n總共二十箱。',
    choices: [
      { text: '扛起來就走', fx: { stamina: -5, edu: 2, social: 1 },
        result: '搬到第十箱，你懷疑書裡面裝的是磚頭。主管說：「辛苦了。」\n這三個字比你想像的重。' },
      { text: '邊搬邊挑幾本想看的', fx: { stamina: -3, edu: 3, aff: { prof: 3 } },
        result: '教授看到你挑的書，挑了挑眉：「品味比我想像中好。」' },
      { text: '「主管，這樣算不算工時？」', req: { stat: { mouth: { gte: 55 } } }, fx: { mouth: 2, mood: 2, risk: 4 },
        result: '主管：「算你多一次機會不被記。」你決定閉嘴搬。' }
    ] });

  daily({ id: 'd_a_9', who: 'ayi', prisons: ['main'], title: '決賽重播的夢',
    text: '你又夢到那場決賽。最後一波，你按下了按鍵——\n然後醒了。天花板，還是 47 道裂痕。',
    choices: [
      { text: '在筆記本寫下夢裡的打法', fx: { plan: 4, mood: -1 },
        result: '寫到一半你發現，夢裡的你也是輸的。' },
      { text: '跟小凱講這個夢', fx: { mood: 3, social: 2, aff: { kai: 4 } },
        result: '小凱聽完說：「冠軍，你為什麼不在夢裡贏回來？」\n你答不出來。' }
    ] });
})(typeof window !== 'undefined' ? window : globalThis);

/*
 * 監獄黑市事件（全部虛構）：泡麵是硬通貨，私下交易會增加風聲，
 * 風聲升高可能引來違規處分與搜房；每筆交易都有代價，不保證划算。
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  E.push({
    id: 'bm_inflation', who: 'roach', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 6,
    req: { count: { deals: { gte: 1 } } },
    title: '泡麵也跟著缺貨',
    text: '合作社的泡麵架空了一半，蟑螂把價目表改得像在寫經濟史。\n「不是我漲價，是大家突然都很有需求。」你看著那個笑容，覺得需求可能是他自己印的。',
    choices: [
      { text: '付一包「缺貨溢價」，請他幫你留貨', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, heat: 8, mood: -3, aff: { roach: 3 } }, result: '你付了一包，換到一句「下批先給你」。\n蟑螂說這叫穩定供應；你的胃說這叫穩定被抽成。' },
      { text: '這週先不買，等合作社補貨', fx: { heat: -7, plan: 2, aff: { roach: -3 } }, result: '你把手收回口袋，蟑螂把新價目表收回袖子。\n少了一包泡麵，多了一點不必解釋的清靜。' }
    ]
  });

  E.push({
    id: 'bm_roach_promo', who: 'roach', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 7,
    title: '蟑螂的限時促銷',
    text: '蟑螂宣布今天有「買一送一」，但送的是跑腿服務，還附贈一張不保證兌現的人情券。\n他把活動講得像年度盛事，旁邊的人只想知道到底誰要跑。',
    choices: [
      { text: '接促銷，替他送一段口信', req: { count: { deals: { gte: 1 } } }, fx: { item: { noodle: 2 }, stamina: -3, heat: 10, aff: { roach: 3 } }, result: '你拿到兩包泡麵，還被交代「內容不用知道」。\n你確實不知道，收件人也不想知道你知道不知道。' },
      { text: '問清楚內容再決定', fx: { mouth: 2, heat: -5, aff: { roach: -3 } }, result: '蟑螂說只是普通口信，卻講不出普通在哪。\n你沒接單，他把促銷海報翻面，背面寫著「下次再說」。' }
    ]
  });

  E.push({
    id: 'bm_bo_recipe', who: 'bo', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 5,
    title: '阿伯的泡麵私房菜',
    text: '阿伯盯著你的泡麵，說只要一包就能做出「牢裡的山珍海味」。\n「山珍沒有，海味也沒有，」他補充，「但香氣可以自己想像。」',
    choices: [
      { text: '交一包給阿伯試手藝', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, mood: 5, aff: { bo: 6 } }, result: '阿伯把泡麵分成幾口，調味像在主持辦桌總彩排。\n成品很香，份量很有紀律，阿伯說這叫精緻。' },
      { text: '請他先用今天的菜示範', fx: { social: 2, edu: 1, aff: { bo: 4 } }, result: '阿伯用幾片菜葉講完火候、耐心和人生。\n你沒有泡麵料理，卻被上了一堂不用付學費的課。' }
    ]
  });

  E.push({
    id: 'bm_advice', who: 'prof', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 8,
    req: { count: { deals: { gte: 1 } } },
    title: '教授的停損點',
    text: '教授看著你整理泡麵的方式，像在批改一份沒有引用來源的論文。\n老董在旁邊只說：「能吃就吃，別把日子算成生意。」',
    choices: [
      { text: '聽勸，暫停私下交易', fx: { heat: -10, mood: 3, aff: { prof: 6, lao: 4 } }, result: '教授說這叫風險控管，老董說這叫少惹麻煩。\n你把帳本合起來，第一次覺得空白頁也很有說服力。' },
      { text: '說自己只是小規模研究', fx: { mouth: 2, heat: 8, aff: { prof: -3, lao: -3 } }, result: '教授問你的研究倫理在哪，老董問你的泡麵在哪。\n兩題你都答得很快，兩個人都沒有因此放心。' }
    ]
  });

  E.push({
    id: 'bm_kai_mentor', who: 'kai', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 6,
    title: '小凱想學做生意',
    text: '小凱問你怎麼看行情，眼神認真得像你要教他最後一波怎麼進場。\n你想起他以前相信過「高薪打工」，這次最好別把嘴砲當課程。',
    choices: [
      { text: '教他只做明白、守規矩的小事', fx: { edu: 3, social: 2, heat: -6, aff: { kai: 7 } }, result: '你說清楚每筆交換的代價，也提醒他不懂就拒絕。\n小凱點頭記下來，這堂課沒有收泡麵，算你難得做了公益。' },
      { text: '叫他別碰，先把日子過穩', fx: { mood: 2, heat: -8, aff: { kai: 5 } }, result: '你把「生意經」改成「先把今天過完」。\n小凱說這句不像冠軍語錄，但比較像能真的用的話。' }
    ]
  });

  E.push({
    id: 'bm_search_rumor', who: 'guard', chapter: [2, 3], repeat: true, cooldown: 5,
    req: { count: { deals: { gte: 1 } } },
    title: '走廊開始傳搜房',
    text: '走廊有人說最近會搜房，消息來源是「聽說有人聽說」。\n你低頭看了眼自己的泡麵，忽然覺得每一包都長得像證物，但它們仍然只是泡麵。',
    choices: [
      { text: '少跑腿、少打聽，先讓風聲降下來', fx: { heat: -12, plan: -1, mood: -2 }, result: '你取消一趟不急的跑腿，也不再追問消息從哪來。\n走廊安靜了一點，謠言改去找更有空的人。' },
      { text: '交一包泡麵，請中間人收斂幾天', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, heat: -8 }, result: '{broker}收下泡麵，答應最近少講幾句。\n他真的少講了幾句，剩下的幾句剛好讓大家更緊張。' }
    ]
  });

  E.push({
    id: 'bm_noodle_rate', who: 'pang', chapter: [2, 3], repeat: true, cooldown: 7,
    title: '新來的問行情',
    text: '新來的胖達小聲問你一包泡麵現在值多少，還補一句以前在聊天室看過你的台。\n你終於遇到把粉絲見面會辦在最不適合地方的人。',
    choices: [
      { text: '照實說行情不穩，勸他先別急著換', fx: { edu: 2, heat: -5, aff: { pang: 5 } }, result: '你說價格會變，風聲也會變，別把一包麵當成保證。\n胖達說你講得像免責聲明，這次倒是沒罵你打得爛。' },
      { text: '用一包泡麵換他幫忙跑腿', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, stamina: 2, heat: 9, aff: { pang: -3 } }, result: '你省了腳程，胖達拿到泡麵，走廊多了一段新消息。\n效率確實提高了，風險也跟著準時送達。' }
    ]
  });

  E.push({
    id: 'bm_favor_paid', who: 'lao', chapter: [2, 3], repeat: true, cooldown: 6,
    req: { count: { deals: { gte: 1 } } },
    title: '人情還得很樸素',
    text: '有人把一包泡麵放到你桌邊，說之前你幫忙傳過一段普通口信，現在還你人情。\n老董看了看那包麵：「人情有時候比帳好算，麻煩也比較晚到。」',
    choices: [
      { text: '收下泡麵，問清楚這次沒有附帶事情', fx: { item: { noodle: 1 }, mood: 2, heat: 5, aff: { lao: 3 } }, result: '對方說沒有附帶事情，你還是把話確認了兩遍。\n泡麵是真的，人情的邊界則需要每天重新讀一次。' },
      { text: '婉拒，請他留著自己用', fx: { heat: -6, social: 2, aff: { lao: 5 } }, result: '對方收回泡麵，說下次再謝你。\n老董點點頭：「這次不用記帳，挺好。」' }
    ]
  });

  E.push({
    id: 'bm_tu_vegetables', who: 'tu', prisons: ['farm'], chapter: [2, 3], repeat: true, cooldown: 8,
    title: '土豆的菜換麵',
    text: '土豆抱著一把自己種的青菜，說菜長得好，想跟你換泡麵。\n他補充這不是什麼大交易，只是菜比泡麵更需要有人肯吃。',
    choices: [
      { text: '用一包泡麵換菜，順便聽種菜心得', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, stamina: 2, mood: 3, aff: { tu: 6 } }, result: '土豆把菜交給你，從澆水講到耐心，講得比菜根還扎實。\n你拿到一餐的變化，也拿到一個不太需要保密的話題。' },
      { text: '不換，請他把菜留給更需要的人', fx: { social: 2, aff: { tu: 4 } }, result: '土豆沒勉強你，把菜分給另一位室友。\n你沒花泡麵，至少今天的菜有多一點綠色。' }
    ]
  });

  E.push({
    id: 'bm_mo_drawing', who: 'mo', prisons: ['strict'], chapter: [2, 3], repeat: true, cooldown: 7,
    title: '默仔的畫換泡麵',
    text: '默仔把一張畫推到你面前：窗外的雲、牆角的光，還有一包畫得比真的更飽滿的泡麵。\n他指指畫，再指指你的泡麵，沒有多說；嚴管裡連議價都很節能。',
    choices: [
      { text: '給他一包泡麵，收下這張畫', req: { item: 'noodle' }, fx: { item: { noodle: -1 }, mood: 4, aff: { mo: 6 } }, result: '你把泡麵交給默仔，他把畫留給你。\n畫上的泡麵不會泡軟，這是它目前最大的優點。' },
      { text: '稱讚他的畫，泡麵先留著', fx: { social: 2, mood: 2, aff: { mo: 5 } }, result: '默仔點點頭，把畫收回本子裡。\n你們沒有交換東西，但這段安靜比很多交易都清楚。' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);

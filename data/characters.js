/*
 * 角色資料：全部虛構。
 * look：插畫外觀（js/art.js 依此畫出人物）
 *   skin 膚色、hair 髮色、hairStyle 髮型、outfit 衣服、accent 配色、acc 配件
 * barks：在地圖上靠近時會講的話（隨機一句）
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.characters = {
    ayi: {
      name: '阿椅', role: '主角', desc: '前電競世界冠軍、嘴砲型實況主。自尊心比刑期還長。',
      look: { skin: '#f3cfa8', hair: '#2b2b33', hairStyle: 'spiky', outfit: '#8796a8', accent: '#3d7bd9', acc: 'headset', mouth: 'smirk' }
    },
    lao: {
      name: '老董', role: '室友・房長', mate: true, startAff: 30,
      desc: '經濟犯，房長。講話慢、規矩多，據說外面還有三間公司在「休息」。',
      look: { skin: '#e9be93', hair: '#8f8f99', hairStyle: 'bald', outfit: '#8796a8', accent: '#e0b52a', acc: 'chain', mouth: 'flat', brows: true },
      barks: ['年輕人，走路不要那麼大聲。', '電視八點以後是我的。', '在這裡，安靜就是一種本事。', '你那個什麼冠軍，有比我的三間公司厲害嗎？']
    },
    bo: {
      name: '阿伯', role: '室友・前總舖師', mate: true, startAff: 30,
      desc: '辦桌總舖師出身，對牢飯的評語比美食評論家還毒。',
      look: { skin: '#e7b98c', hair: '#eeeeee', hairStyle: 'short', outfit: '#8796a8', accent: '#ffffff', acc: 'towel', mouth: 'smile' },
      barks: ['今天的菜脯蛋，蛋太少、菜脯太鹹。', '少年仔，有泡麵記得找我。', '火候就是耐心，你們年輕人都太急。', '我當年一晚辦八十桌，手都沒抖。']
    },
    kai: {
      name: '小凱', role: '室友・前車手', mate: true, startAff: 40,
      desc: '19 歲，被網路上的「高薪打工」騙去當車手。夢想是打職業電競，偶像是你（他說的）。',
      look: { skin: '#f3cfa8', hair: '#3b2a20', hairStyle: 'messy', outfit: '#8796a8', accent: '#5fd08a', mouth: 'open' },
      barks: ['冠軍！你那場決賽最後一波怎麼想的？', '我出去要打職業，你收我當徒弟啦。', '我真的以為那是打工……', '今天手速訓練：摺紙袋一百個！']
    },
    prof: {
      name: '教授', role: '室友・前大學講師', mate: true, startAff: 20,
      desc: '前大學講師，侵占研究經費。用字精準，看人像在改考卷。',
      look: { skin: '#eac39c', hair: '#c9c9cf', hairStyle: 'short', outfit: '#8796a8', accent: '#6b8fb0', acc: 'glasses', mouth: 'flat' },
      barks: ['你的錯字，比你的刑期還多。', '書是唯一不會被沒收的東西。', '嘴砲也是一種修辭，只是品質很差。', '圖書室安靜一點，謝謝。']
    },
    roach: {
      name: '蟑螂', role: '室友・百事通', mate: true, startAff: 30,
      desc: '累犯，進出監所像回老家。什麼消息都知道，什麼東西都弄得到——代價另計。',
      look: { skin: '#e3b48a', hair: '#1b1b1f', hairStyle: 'slick', outfit: '#8796a8', accent: '#c0703a', mouth: 'smirk' },
      barks: ['冠軍，要不要做個小生意？', '泡麵行情又漲了，你懂的。', '我在這裡比你在外面還吃得開。', '噓——主管來了。']
    },
    big: {
      name: '大隻', role: '室友・前健身教練', mate: true, startAff: 25,
      desc: '前健身教練，喝酒跟人打架進來的。話很少，運動場上沒人敢搶他的單槓。',
      look: { skin: '#d9a77c', hair: '#202024', hairStyle: 'cap', outfit: '#8796a8', accent: '#d9534f', mouth: 'flat', brows: true },
      barks: ['……', '核心要出力。', '你這體力，打電動都會喘吧。', '不要喝酒。我說真的。']
    },
    // ── 其他監所的室友（prison：在哪間監所） ──
    hai: {
      name: '阿海', role: '東部室友・前漁工', mate: true, prison: 'far', startAff: 30,
      desc: '在遠洋漁船待過八年，酒駕撞壞人家的店面進來。講話很大聲，心很軟。',
      look: { skin: '#c98f62', hair: '#1b1b1f', hairStyle: 'short', outfit: '#8796a8', accent: '#3d9bd9', acc: 'towel', mouth: 'open' },
      barks: ['你有看過真正的大浪嗎？', '這裡安靜到我睡不著。', '台北來的喔？', '風從山那邊來，要下雨了。']
    },
    pang: {
      name: '胖達', role: '東部室友・前外送員', mate: true, prison: 'far', startAff: 25,
      desc: '外送員，替朋友頂了一條詐欺案。看過你的直播，而且是黑粉。',
      look: { skin: '#f0c9a0', hair: '#2b2b33', hairStyle: 'messy', outfit: '#8796a8', accent: '#f0c419', mouth: 'smirk' },
      barks: ['我以前在聊天室罵過你，你知道嗎？', '冠軍？那場決賽你是被對面帶走的吧。', '外送最怕的就是電梯壞掉。', '……你本人比較矮。']
    },
    tie: {
      name: '鐵哥', role: '嚴管室友', mate: true, prison: 'strict', startAff: 20,
      desc: '在嚴管區待最久的人。很守規矩——因為他知道不守規矩的下場。',
      look: { skin: '#d9a77c', hair: '#8f8f99', hairStyle: 'bald', outfit: '#8796a8', accent: '#777', mouth: 'flat', brows: true },
      barks: ['這裡不是讓你耍嘴皮的地方。', '數到十再開口。', '少講話，日子比較快。', '主管的腳步聲，要學會分。']
    },
    mo: {
      name: '默仔', role: '嚴管室友', mate: true, prison: 'strict', startAff: 30,
      desc: '幾乎不講話，在本子上畫畫。畫的是外面的街景，畫得很細。',
      look: { skin: '#f3cfa8', hair: '#3b2a20', hairStyle: 'messy', outfit: '#8796a8', accent: '#9b7fd0', mouth: 'flat' },
      barks: ['……（在畫畫）', '……（把本子轉過來給你看）', '嗯。', '……（指了指窗外的雲）']
    },
    tu: {
      name: '土豆', role: '外役監室友・前菜販', mate: true, prison: 'farm', startAff: 35,
      desc: '市場賣菜的，幫人收帳收過頭變成恐嚇。現在全監所最會種菜的人。',
      look: { skin: '#d9a77c', hair: '#2b2b33', hairStyle: 'cap', outfit: '#8796a8', accent: '#5fd08a', mouth: 'smile' },
      barks: ['這批高麗菜比我兒子還乖。', '鋤頭要這樣拿，你那是在握滑鼠。', '下雨天最好睡。', '返家探視我要帶菜回去。']
    },
    zhe: {
      name: '阿哲', role: '外役監室友・前工程師', mate: true, prison: 'farm', startAff: 25,
      desc: '前軟體工程師，業務過失。在田裡用樹枝算灌溉排程。',
      look: { skin: '#eac39c', hair: '#1b1b1f', hairStyle: 'short', outfit: '#8796a8', accent: '#6b8fb0', acc: 'glasses', mouth: 'flat' },
      barks: ['澆水排程我最佳化過了。', '你的直播延遲幾秒？', '這裡沒網路，但有星星。', '我在算還要摺幾個月。']
    },
    guard: {
      name: '主管', role: '戒護人員',
      desc: '看過的嘴砲比你看過的實況還多。',
      look: { skin: '#eac39c', hair: '#222', hairStyle: 'cap', outfit: '#2f4f7f', accent: '#f0c419', acc: 'badge', mouth: 'flat' },
      barks: ['走廊不要逗留。', '3 號床，你在找什麼？', '有事打報告。', '冠軍？在這裡大家都是編號。']
    },
    mom: {
      name: '媽媽', role: '家人', desc: '每次會客都帶一袋衣服跟一肚子話。',
      look: { skin: '#f3cfa8', hair: '#5a3c2a', hairStyle: 'bun', outfit: '#e58fb6', accent: '#fff', mouth: 'smile' }
    },
    ken: {
      name: 'Ken 哥', role: '經紀人', desc: '口頭禪是「這個有流量」。墨鏡室內也不拔。',
      look: { skin: '#f0c9a0', hair: '#1b1b1f', hairStyle: 'slick', outfit: '#23232b', accent: '#ffffff', acc: 'shades', mouth: 'smile' }
    },
    fan: {
      name: '椅子腿', role: '頭號粉絲', desc: '從阿椅第一次開台就在。帳號頭貼是一支椅子腳。',
      look: { skin: '#f3cfa8', hair: '#e8873a', hairStyle: 'messy', outfit: '#6b8f71', accent: '#f0c419', mouth: 'open' }
    },
    board: {
      name: '審查委員', role: '假釋／遴選委員', desc: '看過上千份更生計畫書，最擅長的表情是「嗯」。',
      look: { skin: '#e8c29a', hair: '#9a9aa2', hairStyle: 'short', outfit: '#3b3b46', accent: '#c9c9d1', acc: 'glasses', mouth: 'flat', brows: true }
    },
    troll: {
      name: '鍵盤俠', role: '直播酸民', desc: '頭貼是黑底白字一個「呵」。每台都有他。',
      look: { skin: '#e9c7a3', hair: '#2a2a2e', hairStyle: 'messy', outfit: '#4a4a52', accent: '#9be564', acc: 'headset', mouth: 'smirk' }
    },
    sys: {
      name: '旁白', role: '', desc: '',
      look: null
    }
  };

  // 室友之間的結盟與衝突：跟某人打屁時，他的朋友好感 +2、死對頭 −2
  D.relations = {
    lao: { allies: ['prof'], enemies: ['roach'] },
    bo: { allies: ['big'], enemies: ['roach'] },
    kai: { allies: ['big'], enemies: ['roach'] },
    prof: { allies: ['lao'], enemies: ['big'] },
    roach: { allies: [], enemies: ['lao', 'bo', 'kai'] },
    big: { allies: ['bo', 'kai'], enemies: ['prof'] }
  };
})(typeof window !== 'undefined' ? window : globalThis);

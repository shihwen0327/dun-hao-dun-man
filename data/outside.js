/*
 * 出獄後（第四章：出獄復出）的行動、可聊天的人、外面的地圖。全部虛構。
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  // 出獄後的行動。開台直播的收入＝40＋粉絲熱度×2（引擎計算）
  D.actionsOut = {
    stream: { name: '開台直播', icon: '🎥', hint: '粉絲＋・賺錢・嘴太大會翻車', fx: { stamina: -3, mood: 3, mouth: 2, fans: 6, risk: 3 } },
    job: { name: '便利商店打工', icon: '🏪', hint: '穩定賺錢・教化＋・粉絲−', fx: { stamina: -6, mood: -2, edu: 3, social: 2, fans: -2, money: 220 } },
    plan: { name: '寫企劃・剪片', icon: '📝', hint: '企劃＋・粉絲＋', fx: { stamina: -2, mood: -1, plan: 8, fans: 2 } },
    gym: { name: '運動', icon: '🏀', hint: '體力＋・心情＋', fx: { stamina: 8, mood: 3, social: 1 } },
    talk: { name: '找人聊聊', icon: '💬', hint: '心情＋・人際＋', fx: { mood: 3, social: 3 }, needTarget: true },
    sleep: { name: '耍廢睡覺', icon: '😴', hint: '體力＋・心情＋', fx: { stamina: 12, mood: 5, social: -1 } }
  };

  // 出獄後能聊天的人，各自多給的效果
  D.outTalk = {
    ken: { fx: { plan: 4, fans: 2, mouth: 1 } },
    mom: { fx: { mood: 4, edu: 1, mouth: -1 } },
    fan: { fx: { fans: 3, mood: 1 } }
  };

  D.mapOut = {
    tile: 32,
    grid: [
      '################', // 0
      '#......#,,,,,,,#', // 1  套房 | 公園
      '#......#,,,,,,,#', // 2
      '#......#,,,,,,,#', // 3
      '#......#,,,,,,,#', // 4
      '#......d,,,,,,,#', // 5
      '###d####,,,,,,,#', // 6
      '#,,,,,,,,,,,,,,#', // 7  街道
      '#,,,,,,,,,,,,,,#', // 8
      '###d############', // 9
      '#......#########', // 10 便利商店
      '#......#########', // 11
      '#......#########', // 12
      '################'  // 13
    ],
    rooms: [
      { id: 'flat', name: '出租套房', x: 1, y: 1, w: 6, h: 5, floor: '#d9c7a7', line: '#c9b593' },
      { id: 'park', name: '公園', x: 8, y: 1, w: 7, h: 6, floor: '#8cbf7a', line: '#7fb06e', outdoor: true },
      { id: 'street', name: '街道', x: 1, y: 7, w: 14, h: 2, floor: '#b9bec8', line: '#aab0bb', outdoor: true },
      { id: 'store', name: '便利商店', x: 1, y: 10, w: 6, h: 3, floor: '#eef1f4', line: '#dfe4ea' }
    ],
    spawn: { x: 3, y: 4 },
    props: [
      { id: 'obed', type: 'bed', x: 1, y: 1, w: 2, h: 1, block: true, act: 'sleep', label: '床' },
      { id: 'pc', type: 'pc', x: 4, y: 1, w: 2, h: 1, block: true, act: 'stream', label: '直播電腦' },
      { id: 'otable', type: 'notebook', x: 6, y: 3, w: 1, h: 1, block: true, act: 'plan', label: '企劃筆記' },
      { id: 'ohoop', type: 'hoop', x: 11, y: 1, w: 2, h: 1, block: true, act: 'gym', label: '籃框' },
      { id: 'ostool', type: 'stool', x: 9, y: 4, w: 1, h: 1, block: false },
      { id: 'register', type: 'counter', x: 6, y: 10, w: 1, h: 2, block: true, act: 'job', label: '收銀台' },
      { id: 'oshelf', type: 'shelf', x: 1, y: 12, w: 3, h: 1, block: true, info: 'oshelf', label: '貨架' }
    ],
    npcs: [
      { id: 'mom', x: 3, y: 8, range: 2, room: 'street' },
      { id: 'ken', x: 6, y: 7, patrol: [[6, 7], [13, 8], [10, 7], [2, 8]] },
      { id: 'fan', x: 12, y: 4, range: 2, room: 'park' }
    ],
    infos: {
      oshelf: '貨架上有你以前代言過的能量飲料，已經改包裝了。上面的人不是你。'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

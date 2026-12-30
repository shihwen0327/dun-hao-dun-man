/*
 * 監獄與作息（全部虛構的監所；作息參考一般監所「6:00 起床點名、8:00 進工場、12:00 工場用餐午休、13:30 開工、約 17:00 收封回舍房」的節奏，詳見 docs/research.md）
 *
 * schedule：每個月的 4 個時段，依序是上午、下午、放封、晚上
 *   area  這個時段只能待的區域（areas 裡的代號）
 *   acts  這個時段能做的行動
 *   def   「照表操課」時自動做的行動
 *   talkRisk 這個時段聊天額外增加的違規機率（作業中聊天容易被記）
 *   deal  私下交易：要這間監所的中間人（broker）在同一區才能做；作業時間交易，風聲多加 talkRisk
 * areas：區域 → 地圖上的房間、進場位置、有哪些人
 * reduce：累進處遇每月縮短刑期天數（外役監比較多）
 * visitMul：會客、回信事件的出現倍率（離家遠就少）
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  var STD = [
    { id: 'am', name: '上午', time: '08:00–12:00', area: 'factory', acts: ['work', 'slack', 'talk', 'deal'], def: 'work', talkRisk: 4 },
    { id: 'pm', name: '下午', time: '13:30–15:30', area: 'factory', acts: ['work', 'slack', 'talk', 'deal'], def: 'work', talkRisk: 4 },
    { id: 'out', name: '放封', time: '15:30–16:30', area: 'yard', acts: ['gym', 'talk', 'rest', 'deal'], def: 'rest' },
    { id: 'night', name: '晚上', time: '17:00–21:00', area: 'cell', acts: ['letter', 'study', 'plan', 'talk', 'sleep', 'deal'], def: 'sleep' }
  ];
  var STRICT = [
    { id: 'am', name: '上午', time: '08:00–12:00', area: 'cell', acts: ['work', 'slack', 'deal'], def: 'work', dealRisk: 4 },
    { id: 'pm', name: '下午', time: '13:30–16:00', area: 'cell', acts: ['work', 'slack', 'deal'], def: 'work', dealRisk: 4 },
    { id: 'out', name: '放封', time: '16:00–16:30', area: 'yard', acts: ['gym', 'rest'], def: 'rest' },
    { id: 'night', name: '晚上', time: '17:00–21:00', area: 'cell', acts: ['letter', 'study', 'plan', 'talk', 'sleep', 'deal'], def: 'sleep' }
  ];
  var FARM = [
    { id: 'am', name: '上午', time: '07:30–12:00', area: 'field', acts: ['work', 'slack', 'talk', 'deal'], def: 'work', talkRisk: 2 },
    { id: 'pm', name: '下午', time: '13:30–17:00', area: 'field', acts: ['work', 'slack', 'talk', 'deal'], def: 'work', talkRisk: 2 },
    { id: 'out', name: '自由活動', time: '17:00–18:30', area: 'grounds', acts: ['gym', 'talk', 'rest', 'plan', 'deal'], def: 'rest' },
    { id: 'night', name: '晚上', time: '18:30–21:30', area: 'dorm', acts: ['letter', 'study', 'plan', 'talk', 'sleep', 'deal'], def: 'sleep' }
  ];
  // 違規舍：那個月只有 2 個時段，一個人關在房裡
  D.isoSchedule = [
    { id: 'iso1', name: '白天', time: '整天', area: 'iso', acts: ['sleep', 'study'], def: 'sleep' },
    { id: 'iso2', name: '晚上', time: '17:00–21:00', area: 'iso', acts: ['sleep', 'study', 'letter'], def: 'sleep' }
  ];

  // 主管：patrol 是巡邏路線（格子座標）；有巡邏路線的主管在地圖上會畫出視線範圍
  function guard(x, y, patrol) { return patrol ? { id: 'guard', x: x, y: y, patrol: patrol } : { id: 'guard', x: x, y: y, range: 1 }; }
  var PATROL_FACTORY = [[9, 11], [1, 11], [1, 13], [9, 13], [9, 16], [1, 16], [1, 14], [9, 14]];
  var PATROL_YARD = [[17, 19], [17, 23], [10, 23], [4, 23], [4, 19], [10, 20]];
  var PATROL_FIELD = [[18, 11], [18, 8], [2, 8], [2, 11], [10, 11], [10, 14], [18, 14]];

  D.prisons = {
    main: {
      name: '第九監所', short: '第九監', map: 'map', broker: 'roach', visitMul: 1, reduce: { 3: 2, 2: 4, 1: 6 },
      desc: '你一開始服刑的地方。六位室友都在這裡。',
      schedule: STD,
      areas: {
        factory: { rooms: ['factory'], spawn: { x: 5, y: 13 }, npcs: [
          { id: 'roach', x: 3, y: 14, range: 1, room: 'factory' }, { id: 'kai', x: 7, y: 14, range: 1, room: 'factory' }, guard(9, 13, PATROL_FACTORY)] },
        yard: { rooms: ['yard'], spawn: { x: 9, y: 20 }, npcs: [
          { id: 'big', x: 3, y: 21, range: 2, room: 'yard' }, { id: 'bo', x: 13, y: 20, range: 2, room: 'yard' },
          { id: 'kai', x: 11, y: 22, range: 2, room: 'yard' }, guard(17, 19, PATROL_YARD)] },
        cell: { rooms: ['cell'], spawn: { x: 7, y: 4 }, npcs: [
          { id: 'lao', x: 3, y: 5, range: 1, room: 'cell' }, { id: 'bo', x: 6, y: 3, range: 1, room: 'cell' },
          { id: 'kai', x: 4, y: 3, range: 1, room: 'cell' }, { id: 'prof', x: 7, y: 5, range: 1, room: 'cell' },
          { id: 'roach', x: 5, y: 5, range: 1, room: 'cell' }, { id: 'big', x: 3, y: 2, range: 1, room: 'cell' }] },
        iso: { rooms: ['cell'], spawn: { x: 7, y: 4 }, npcs: [] }
      }
    },
    far: {
      name: '第十二監所（東部）', short: '十二監', map: 'mapFar', broker: 'pang', visitMul: 0.35, reduce: { 3: 2, 2: 4, 1: 6 },
      desc: '監所太擠被機動移過來的。離家很遠，媽媽來一趟要坐四個小時的火車。',
      schedule: STD,
      areas: {
        factory: { rooms: ['factory'], spawn: { x: 5, y: 13 }, npcs: [{ id: 'pang', x: 3, y: 14, range: 1, room: 'factory' }, guard(9, 13, PATROL_FACTORY)] },
        yard: { rooms: ['yard'], spawn: { x: 9, y: 20 }, npcs: [
          { id: 'hai', x: 5, y: 21, range: 2, room: 'yard' }, { id: 'pang', x: 12, y: 21, range: 2, room: 'yard' }, guard(17, 19, PATROL_YARD)] },
        cell: { rooms: ['cell'], spawn: { x: 7, y: 4 }, npcs: [
          { id: 'hai', x: 3, y: 5, range: 1, room: 'cell' }, { id: 'pang', x: 5, y: 3, range: 1, room: 'cell' }] },
        iso: { rooms: ['cell'], spawn: { x: 7, y: 4 }, npcs: [] }
      }
    },
    strict: {
      name: '第三監所（嚴管）', short: '嚴管', map: 'mapStrict', broker: 'mo', visitMul: 0.5, reduce: { 3: 2, 2: 4, 1: 6 },
      workshop: 'cellbag',
      desc: '一年內違規太多次被移過來。白天在舍房裡作業，放封不能聊天，主管盯得很緊。',
      schedule: STRICT,
      areas: {
        yard: { rooms: ['yard'], spawn: { x: 9, y: 20 }, npcs: [
          { id: 'tie', x: 4, y: 21, range: 1, room: 'yard' }, { id: 'mo', x: 13, y: 22, range: 1, room: 'yard' },
          guard(9, 22, [[9, 22], [16, 22], [16, 19], [9, 19]]), guard(16, 19)] },
        cell: { rooms: ['cell'], spawn: { x: 7, y: 4 }, npcs: [
          { id: 'tie', x: 3, y: 5, range: 1, room: 'cell' }, { id: 'mo', x: 6, y: 5, range: 1, room: 'cell' }] },
        iso: { rooms: ['cell'], spawn: { x: 7, y: 4 }, npcs: [] }
      }
    },
    farm: {
      name: '第九外役監（農場）', short: '外役監', map: 'mapFarm', broker: 'tu', visitMul: 1.5, riskMul: 0.3, reduce: { 4: 4, 3: 8, 2: 12, 1: 16 },
      workshop: 'farm',
      desc: '表現好才進得來。白天在田裡工作，縮刑比較快，還能申請返家探視。違規就會被送回原監。',
      schedule: FARM,
      areas: {
        field: { rooms: ['field'], spawn: { x: 9, y: 11 }, npcs: [
          { id: 'tu', x: 4, y: 11, range: 2, room: 'field' }, { id: 'zhe', x: 14, y: 11, range: 2, room: 'field' }, guard(18, 11, PATROL_FIELD)] },
        grounds: { rooms: ['grounds'], spawn: { x: 13, y: 4 }, npcs: [
          { id: 'tu', x: 11, y: 5, range: 2, room: 'grounds' }, { id: 'zhe', x: 16, y: 3, range: 1, room: 'grounds' }] },
        dorm: { rooms: ['dorm'], spawn: { x: 5, y: 3 }, npcs: [
          { id: 'tu', x: 3, y: 4, range: 1, room: 'dorm' }, { id: 'zhe', x: 7, y: 4, range: 1, room: 'dorm' }] },
        iso: { rooms: ['dorm'], spawn: { x: 5, y: 3 }, npcs: [] }
      }
    }
  };

  /* ───── 其他監所的地圖：東部、嚴管沿用第九監所的格局，換顏色和名字；外役監是農場 ───── */
  function variant(base, opts) {
    var m = JSON.parse(JSON.stringify(base));
    m.rooms.forEach(function (r) {
      var o = opts.rooms[r.id];
      if (o) Object.keys(o).forEach(function (k) { r[k] = o[k]; });
    });
    if (opts.props) m.props = m.props.concat(opts.props);
    m.npcs = [];
    m.infos = Object.assign({}, m.infos, opts.infos || {});
    return m;
  }

  D.mapFar = variant(D.map, {
    rooms: {
      cell: { name: '舍房（東部）', floor: '#d6dbc9', line: '#c5cbb6' },
      factory: { name: '工場（東部）', floor: '#aab4b9', line: '#9aa5ab' },
      yard: { name: '運動場・遠方是山', floor: '#7fb88a', line: '#72aa7d' }
    },
    infos: { tv: '電視收訊不好，只有三台清楚。窗外看得到山，看不到家。' }
  });

  D.mapStrict = variant(D.map, {
    rooms: {
      cell: { name: '嚴管舍房', floor: '#c9c9c4', line: '#b9b9b3' },
      yard: { name: '小運動場', floor: '#9fb39a', line: '#93a78e' }
    },
    props: [
      { id: 'cwork', type: 'table', x: 4, y: 3, w: 2, h: 1, block: true, act: 'work', label: '舍房作業台' },
      { id: 'cslack', type: 'stool', x: 9, y: 3, w: 1, h: 1, block: false, act: 'slack', label: '牆角（摸魚）' }
    ],
    infos: { tv: '嚴管區的電視只在固定時段開，音量固定在 12。' }
  });

  D.mapFarm = {
    tile: 32,
    grid: [
      '####################', // 0
      '#........#,,,,,,,,,F', // 1  宿舍 | 活動區
      '#........#,,,,,,,,,F', // 2
      '#........#,,,,,,,,,F', // 3
      '#........#,,,,,,,,,F', // 4
      '#........d,,,,,,,,,F', // 5
      '####d#####,,,,,,,,,F', // 6
      'F,,,,,,,,,,,,,,,,,,F', // 7  小路
      'F,,,,,,,,,,,,,,,,,,F', // 8  田區
      'F,,,,,,,,,,,,,,,,,,F', // 9
      'F,,,,,,,,,,,,,,,,,,F', // 10
      'F,,,,,,,,,,,,,,,,,,F', // 11
      'F,,,,,,,,,,,,,,,,,,F', // 12
      'F,,,,,,,,,,,,,,,,,,F', // 13
      'F,,,,,,,,,,,,,,,,,,F', // 14
      'FFFFFFFFFFFFFFFFFFFF'  // 15
    ],
    rooms: [
      { id: 'dorm', name: '外役監宿舍', x: 1, y: 1, w: 8, h: 5, floor: '#e6d9bd', line: '#d6c8a8' },
      { id: 'grounds', name: '活動區', x: 10, y: 1, w: 9, h: 6, floor: '#94c47f', line: '#86b672', outdoor: true },
      { id: 'lane', name: '小路', x: 1, y: 7, w: 18, h: 1, floor: '#c9b48a', line: '#b9a47a', outdoor: true },
      { id: 'field', name: '田區', x: 1, y: 8, w: 18, h: 7, floor: '#a8b86a', line: '#97a75c', outdoor: true }
    ],
    spawn: { x: 5, y: 3 },
    props: [
      { id: 'fbunk1', type: 'bunk', x: 1, y: 1, w: 2, h: 1, block: true },
      { id: 'fbunk2', type: 'bunk', x: 1, y: 3, w: 2, h: 1, block: true },
      { id: 'fbed', type: 'bed', x: 7, y: 1, w: 2, h: 1, block: true, act: 'sleep', label: '我的床' },
      { id: 'fdesk', type: 'desk', x: 4, y: 1, w: 1, h: 1, block: true, act: 'letter', label: '信紙' },
      { id: 'fnote', type: 'notebook', x: 5, y: 1, w: 1, h: 1, block: true, act: 'plan', label: '企劃筆記' },
      { id: 'fbooks', type: 'shelf', x: 8, y: 5, w: 1, h: 1, block: true, act: 'study', label: '借來的書' },
      { id: 'crop1', type: 'crop', x: 2, y: 9, w: 4, h: 1, block: true, act: 'work', label: '菜田' },
      { id: 'crop2', type: 'crop', x: 8, y: 9, w: 4, h: 1, block: true, act: 'work', label: '菜田' },
      { id: 'crop3', type: 'crop', x: 14, y: 9, w: 4, h: 1, block: true, act: 'work', label: '菜田' },
      { id: 'crop4', type: 'crop', x: 2, y: 13, w: 4, h: 1, block: true, act: 'work', label: '菜田' },
      { id: 'crop5', type: 'crop', x: 8, y: 13, w: 4, h: 1, block: true, act: 'work', label: '菜田' },
      { id: 'crop6', type: 'crop', x: 14, y: 13, w: 4, h: 1, block: true, act: 'work', label: '菜田' },
      { id: 'shed', type: 'stool', x: 17, y: 11, w: 1, h: 1, block: false, act: 'slack', label: '工具棚後面（摸魚）' },
      { id: 'fhoop', type: 'hoop', x: 12, y: 1, w: 2, h: 1, block: true, act: 'gym', label: '籃框' },
      { id: 'fbench', type: 'stool', x: 16, y: 5, w: 1, h: 1, block: false, act: 'rest', label: '樹下的長椅' },
      { id: 'fnote2', type: 'table', x: 15, y: 2, w: 2, h: 1, block: true, act: 'plan', label: '活動區桌子' }
    ],
    npcs: [],
    infos: {}
  };
})(typeof window !== 'undefined' ? window : globalThis);

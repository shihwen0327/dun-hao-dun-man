/*
 * 地圖資料（虛構的「第九監所」）
 * grid：每格 32px。'#' 牆、'F' 圍籬、'.' 室內地板、',' 戶外、'd' 門
 * rooms：地板區域（顏色、名稱）
 * props：家具與物件，單位是格子。block=true 擋路；act=互動後做的行動；info=只顯示說明
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.map = {
    tile: 32,
    grid: [
      '####################', // 0
      '#.........#........#', // 1  舍房 | 圖書室
      '#.........#........#', // 2
      '#.........#........#', // 3
      '#.........#........#', // 4
      '#.........#........#', // 5
      '#.........#........#', // 6
      '#####d#######d######', // 7
      '#..................#', // 8  走廊
      '#..................#', // 9
      '####d#######d#######', // 10
      '#.........#........#', // 11 工場 | 會客室
      '#.........#........#', // 12
      '#.........#........#', // 13
      '#.........#........#', // 14
      '#.........#........#', // 15
      '#.........#........#', // 16
      '#######d############', // 17
      'F,,,,,,,,,,,,,,,,,,F', // 18 運動場
      'F,,,,,,,,,,,,,,,,,,F', // 19
      'F,,,,,,,,,,,,,,,,,,F', // 20
      'F,,,,,,,,,,,,,,,,,,F', // 21
      'F,,,,,,,,,,,,,,,,,,F', // 22
      'F,,,,,,,,,,,,,,,,,,F', // 23
      'F,,,,,,,,,,,,,,,,,,F', // 24
      'FFFFFFFFFFFFFFFFFFFF'  // 25
    ],
    rooms: [
      { id: 'cell', name: '舍房', x: 1, y: 1, w: 9, h: 6, floor: '#e3d6bb', line: '#d3c4a5' },
      { id: 'library', name: '圖書室', x: 11, y: 1, w: 8, h: 6, floor: '#caa67a', line: '#b8936a' },
      { id: 'hall', name: '走廊', x: 1, y: 8, w: 18, h: 2, floor: '#b9bec8', line: '#aab0bb' },
      { id: 'factory', name: '工場', x: 1, y: 11, w: 9, h: 6, floor: '#a9b0a8', line: '#9aa199' },
      { id: 'visit', name: '會客室', x: 11, y: 11, w: 8, h: 6, floor: '#cfe0ea', line: '#bdd0dc' },
      { id: 'yard', name: '運動場', x: 1, y: 18, w: 18, h: 7, floor: '#8cbf7a', line: '#7fb06e', outdoor: true }
    ],
    spawn: { x: 7, y: 4 },
    props: [
      // 舍房
      { id: 'bunk1', type: 'bunk', x: 1, y: 1, w: 2, h: 1, block: true },
      { id: 'bunk2', type: 'bunk', x: 1, y: 3, w: 2, h: 1, block: true },
      { id: 'mybed', type: 'bed', x: 8, y: 1, w: 2, h: 1, block: true, act: 'sleep', label: '我的床' },
      { id: 'letterdesk', type: 'desk', x: 4, y: 1, w: 1, h: 1, block: true, act: 'letter', label: '信紙' },
      { id: 'plandesk', type: 'notebook', x: 5, y: 1, w: 1, h: 1, block: true, act: 'plan', label: '企劃筆記' },
      { id: 'tv', type: 'tv', x: 2, y: 6, w: 2, h: 1, block: true, info: 'tv', label: '電視' },
      { id: 'toilet', type: 'toilet', x: 9, y: 6, w: 1, h: 1, block: true, info: 'toilet', label: '廁所' },
      { id: 'cellbook', type: 'shelf', x: 1, y: 5, w: 1, h: 1, block: true, act: 'study', label: '跟圖書室借的書' },
      // 圖書室
      { id: 'shelf1', type: 'shelf', x: 11, y: 1, w: 3, h: 1, block: true, act: 'study', label: '書架' },
      { id: 'shelf2', type: 'shelf', x: 15, y: 1, w: 4, h: 1, block: true, act: 'study', label: '書架' },
      { id: 'rtable1', type: 'table', x: 12, y: 4, w: 2, h: 1, block: true },
      { id: 'rtable2', type: 'table', x: 16, y: 4, w: 2, h: 1, block: true },
      // 走廊
      { id: 'shop', type: 'counter', x: 18, y: 8, w: 1, h: 2, block: true, shop: true, label: '合作社窗口' },
      { id: 'board', type: 'board', x: 9, y: 7, w: 2, h: 1, block: false, info: 'board', label: '公告欄', onWall: true },
      // 工場
      { id: 'bench1', type: 'bench', x: 2, y: 12, w: 3, h: 1, block: true, act: 'work', label: '工作台' },
      { id: 'bench2', type: 'bench', x: 6, y: 12, w: 3, h: 1, block: true, act: 'work', label: '工作台' },
      { id: 'bench3', type: 'bench', x: 2, y: 15, w: 3, h: 1, block: true, act: 'work', label: '工作台' },
      { id: 'bench4', type: 'bench', x: 6, y: 15, w: 3, h: 1, block: true, act: 'work', label: '工作台' },
      { id: 'corner', type: 'stool', x: 9, y: 16, w: 1, h: 1, block: false, act: 'slack', label: '角落（摸魚）' },
      // 會客室
      { id: 'glass', type: 'glass', x: 11, y: 13, w: 8, h: 1, block: true, info: 'visit', label: '會客窗口' },
      { id: 'stool1', type: 'stool', x: 12, y: 14, w: 1, h: 1, block: false },
      { id: 'stool2', type: 'stool', x: 15, y: 14, w: 1, h: 1, block: false },
      // 運動場
      { id: 'hoop', type: 'hoop', x: 9, y: 18, w: 2, h: 1, block: true, act: 'gym', label: '籃框' },
      { id: 'bar', type: 'pullup', x: 2, y: 22, w: 2, h: 1, block: true, act: 'gym', label: '單槓' },
      { id: 'ybench', type: 'stool', x: 16, y: 23, w: 1, h: 1, block: false, act: 'rest', label: '牆邊（散步發呆）' }
    ],
    // NPC：home 為活動中心，range 為閒晃半徑（格），patrol 為巡邏點
    npcs: [
      { id: 'lao', x: 2, y: 5, range: 2, room: 'cell' },
      { id: 'bo', x: 6, y: 4, range: 2, room: 'cell' },
      { id: 'kai', x: 4, y: 4, range: 2, room: 'cell' },
      { id: 'prof', x: 14, y: 3, range: 2, room: 'library' },
      { id: 'roach', x: 5, y: 14, range: 2, room: 'factory' },
      { id: 'big', x: 4, y: 22, range: 2, room: 'yard' },
      { id: 'guard', x: 3, y: 9, patrol: [[3, 9], [16, 8], [12, 9], [6, 8]] }
    ],
    // 只看不做行動的物件說明
    infos: {
      tv: '電視正在播八點檔。有人失憶了，有人突然多了一個雙胞胎。',
      toilet: '廁所照排班。今天輪到你刷。（你決定假裝沒看到班表）',
      board: '公告欄：「本月作業評比」「接見須知：每星期一次，每次三十分鐘」「請勿在走廊奔跑」。旁邊有人用鉛筆寫了一行小字：「冠軍好帥」，字跡很像你的。',
      visit: '會客要等家人預約。玻璃很乾淨，乾淨到你看得到自己的黑眼圈。'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

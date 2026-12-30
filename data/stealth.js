/*
 * 潛行任務（全部虛構）：室友或中間人請你偷偷把東西送到另一個人手上。
 *
 * 流程：
 *   1. 在有主管巡邏的區域（工場、運動場、田裡）跟室友互動，他有事拜託時會多一個「幫忙送東西」。
 *   2. 接下來在地圖上走到收件人旁邊按「互動」交貨。
 *   3. 主管的視線（地圖上的黃色扇形）會被牆壁、工作台、菜圃擋住。身上有東西時待在視線裡，
 *      「被盯」量表會上升，滿了就被抓到。
 *   4. 交貨或被抓都會用掉這個時段。
 *
 * kinds：任務種類
 *   giver   'mate' 一般室友（好感 ≥ minAff）／'broker' 這間監所的中間人
 *   item    送的東西（畫面用）
 *   ok      交貨成功的效果（fx 寫法同事件；aff 的 '@from' '@to' 會換成寄件人、收件人）
 *   fail    被抓到的效果
 *   okText / failText：結果文字，可用 {from} {to}
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.stealth = {
    meterTime: 1.4, // 被正面盯著幾秒會被抓（越近越快）
    range: 4.5, // 主管視線長度（格）
    angle: 38, // 視線半角（度）
    kinds: {
      note: {
        name: '傳紙條', icon: '📝', giver: 'mate', minAff: 35, item: '一張摺成很小的紙條',
        ask: '「幫我把這個交給{to}，別讓主管看到。」他把一張摺得像指甲那麼小的紙條塞進你手心。',
        ok: { mood: 2, social: 2, aff: { '@from': 6, '@to': 4 } },
        fail: { mood: -3, risk: 8, heat: 6, aff: { '@from': -4 } },
        okText: '你經過{to}身邊，手一垂，紙條就換了主人。{to}看完笑了一下，把紙條吞了——好吧，是收進口袋。',
        failText: '「那是什麼？」主管攤開紙條，上面寫著：「晚上的滷蛋分我一半」。\n全場安靜三秒，然後你的名字被寫進了本子。'
      },
      smuggle: {
        name: '偷運泡麵', icon: '🍜', giver: 'broker', item: '三包用毛巾包著的泡麵',
        ask: '「這包貨幫我送去給{to}，送到了分你三包。」{from}把一條鼓鼓的毛巾交給你。',
        ok: { mood: 1, item: { noodle: 3 }, aff: { '@from': 4, '@to': 3 } },
        fail: { mood: -4, risk: 10, heat: 14, aff: { '@from': -6 } },
        okText: '{to}接過毛巾，很自然地擦了擦臉，順手塞進褲管。\n{from}遠遠對你比了個讚，三包泡麵到手。',
        failText: '主管抽走毛巾，泡麵一包一包掉在地上，聲音大得像在放鞭炮。\n{from}在遠處假裝不認識你。'
      },
      swap: {
        name: '換回東西', icon: '🔁', giver: 'mate', minAff: 50, item: '一本借來的漫畫',
        ask: '「我借{to}的漫畫要還，但我現在被盯著……你幫我送過去好不好？」',
        ok: { mood: 3, aff: { '@from': 8, '@to': 3 } },
        fail: { mood: -2, risk: 5, heat: 4, aff: { '@from': -2 } },
        okText: '漫畫平安送達。{to}翻到最後一頁，發現{from}在空白處畫了一隻很醜的貓。',
        failText: '主管翻了翻漫畫：「這本借我看。」\n它大概不會回來了。'
      }
    }
  };

  // 潛行任務完成時用的行動（不會出現在作息選單）
  D.actions.sneak = { name: '偷偷送東西', icon: '🤫', hint: '在主管的視線外把東西交給收件人', fx: {}, hidden: true };
})(typeof window !== 'undefined' ? window : globalThis);

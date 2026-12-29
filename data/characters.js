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
    sys: {
      name: '旁白', role: '', desc: '',
      look: null
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

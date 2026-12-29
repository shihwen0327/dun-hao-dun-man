/* 角色資料：全部虛構。pixel 為 10x10 像素圖，字母對應 palette 顏色，'.' 為透明 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.palette = {
    k: '#1b1b1f', s: '#f1c9a0', S: '#d9a77c', h: '#2b2b33', H: '#9a9aa6',
    w: '#f4f4f0', r: '#d9534f', b: '#3d7bd9', y: '#f0c419', g: '#6b8f71',
    u: '#7a8796', U: '#5d6876', p: '#e58fb6', o: '#e8873a', n: '#6b4a2f'
  };

  D.characters = {
    ayi: {
      name: '阿椅', role: '主角', desc: '前電競世界冠軍、嘴砲型實況主。自尊心比刑期還長。',
      pixel: [
        '..hhhhhh..',
        '.hhhhhhhh.',
        'bhsssssshb',
        'bssksskssb',
        'bssssssssb',
        '.sssrrsss.',
        '..ssssss..',
        '.uuuuuuuu.',
        'uuuuwwuuuu',
        'uuuuuuuuuu'
      ]
    },
    lao: {
      name: '老董', role: '室友・房長', mate: true, startAff: 30,
      desc: '經濟犯，房長。講話慢、規矩多，據說外面還有三間公司在「休息」。',
      pixel: [
        '..........',
        '..ssssss..',
        '.ssssssss.',
        '.skksskks.',
        '.ssssssss.',
        '.ssHHHHss.',
        '..ssssss..',
        '.uuuuuuuu.',
        'uuuuyyuuuu',
        'uuuuuuuuuu'
      ]
    },
    bo: {
      name: '阿伯', role: '室友・前總舖師', mate: true, startAff: 30,
      desc: '辦桌總舖師出身，對牢飯的評語比美食評論家還毒。',
      pixel: [
        '..HHHHHH..',
        '.HHHHHHHH.',
        '.HssssssH.',
        '.sksssskss',
        '.ssssssss.',
        '.sHHHHHHs.',
        '..sHHHHs..',
        '.wwwwwwww.',
        'uuuuuuuuuu',
        'uuuuuuuuuu'
      ]
    },
    mom: {
      name: '媽媽', role: '家人', desc: '每次會客都帶一袋衣服跟一肚子話。',
      pixel: [
        '..nnnnnn..',
        '.nnnnnnnn.',
        'nnssssssnn',
        'nskssssksn',
        'nssssssssn',
        '.sssrrsss.',
        '..ssssss..',
        '.pppppppp.',
        'pppppppppp',
        'pppppppppp'
      ]
    },
    ken: {
      name: 'Ken 哥', role: '經紀人', desc: '口頭禪是「這個有流量」。墨鏡室內也不拔。',
      pixel: [
        '..hhhhhh..',
        '.hhhhhhhh.',
        '.hssssssh.',
        '.kkkkkkkk.',
        '.ssssssss.',
        '.sssrrsss.',
        '..ssssss..',
        '.kkkwwkkk.',
        'kkkkwwkkkk',
        'kkkkkkkkkk'
      ]
    },
    fan: {
      name: '椅子腿', role: '頭號粉絲', desc: '從阿椅第一次開台就在。帳號頭貼是一支椅子腳。',
      pixel: [
        '..oooooo..',
        '.oooooooo.',
        'oossssssoo',
        'osksssskso',
        'osssssssso',
        '.sssrrsss.',
        '..ssssss..',
        '.gggggggg.',
        'ggggyygggg',
        'gggggggggg'
      ]
    },
    guard: {
      name: '主管', role: '戒護人員', desc: '看過的嘴砲比你看過的實況還多。',
      pixel: [
        '.bbbbbbbb.',
        'bbbbyybbbb',
        '.kkkkkkkk.',
        '.ssssssss.',
        '.sksssskss',
        '.ssssssss.',
        '..skkkks..',
        '.bbbbbbbb.',
        'bbbbyybbbb',
        'bbbbbbbbbb'
      ]
    },
    sys: {
      name: '旁白', role: '', desc: '',
      pixel: [
        '..........',
        '..wwwwww..',
        '.wwwwwwww.',
        '.wwkwwkww.',
        '.wwwwwwww.',
        '.wwwkkwww.',
        '.wwwwwwww.',
        '.wwwwwwww.',
        '.w.ww.ww.w',
        '..........'
      ]
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

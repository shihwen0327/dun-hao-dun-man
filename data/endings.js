/* 結局與成就。結局判定條件寫在 js/engine.js 的 decideEnding()。 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});

  D.endings = [
    { id: 'relapse', name: '再度翻車', hidden: false, desc: '流量來得快，翻車更快。' },
    { id: 'fullterm', name: '刑滿才出來', hidden: false, desc: '一天都沒少蹲。蹲好，蹲滿。' },
    { id: 'king', name: '流量之王', hidden: false, desc: '從牢房回到首頁推薦。' },
    { id: 'bento', name: '轉行賣便當', hidden: false, desc: '阿伯的滷肉，比你的實況還有人排隊。' },
    { id: 'coach', name: '電競教練', hidden: false, desc: '你不再上場，但你教出了冠軍。' },
    { id: 'writer', name: '獄中作家', hidden: false, desc: '一本書，把五十個月寫成暢銷書。' },
    { id: 'office', name: '低調上班族', hidden: false, desc: '打卡、加班、沒人認得你。其實還不錯。' },
    { id: 'forgotten', name: '被遺忘的人', hidden: false, desc: '出來那天，沒有人在門口。' },
    { id: 'model', name: '監所之光', hidden: true, desc: '一級、零違規、作業冠軍。你回到監所，以講師身分。' },
    { id: 'meme', name: '嘴砲宗師', hidden: true, desc: '你本人已經不重要了，你是一個迷因。' }
  ];

  D.achievements = [
    { id: 'first_viol', name: '第一次違規', desc: '主管的筆記本上有你的名字了。' },
    { id: 'sick', name: '病舍初體驗', desc: '體力或心情歸零，被送進病舍。' },
    { id: 'chapter1', name: '撐過新收期', desc: '熬過前 6 個月。' },
    { id: 'mouth100', name: '嘴砲滿點', desc: '嘴砲值達到 100。' },
    { id: 'grade3', name: '升上第三級', desc: '累進處遇第一次升級。' },
    { id: 'rich', name: '小資受刑人', desc: '勞作金累積超過 1,000 元。' },
    { id: 'reduced', name: '越乖越短', desc: '靠累進處遇縮短了一個月刑期。' },
    { id: 'parole_fail', name: '悛悔實據尚有不足', desc: '假釋被駁回過一次。' },
    { id: 'parole_ok', name: '提前登出', desc: '假釋通過。' },
    { id: 'scandal', name: '翻車現場', desc: '出獄後直播翻車。' },
    { id: 'all_mates', name: '舍房之友', desc: '六位室友好感都達到 60。' },
    { id: 'farm', name: '下田囉', desc: '入選外役監。' },
    { id: 'tour', name: '監所巡迴演出', desc: '被移監 3 次以上。' },
    { id: 'duel_win', name: '嘴還在', desc: '第一次贏得嘴砲對決。' },
    { id: 'duel10', name: '口舌之王', desc: '一局裡贏 10 場嘴砲對決。' },
    { id: 'boss', name: '親口說服委員會', desc: '在假釋審查會上用對決贏得假釋。' },
    { id: 'tycoon', name: '泡麵大亨', desc: '手上同時有 20 包泡麵。' },
    { id: 'raided', name: '被抄了', desc: '風聲太大，被搜房。' },
    { id: 'peacemaker', name: '舍房和事佬', desc: '用嘴砲調停派系衝突 2 次。' },
    { id: 'kingmaker', name: '押對寶', desc: '你站的派系勢力壓倒性領先。' },
    { id: 'ghost', name: '來無影去無蹤', desc: '在主管眼皮底下成功送東西 5 次。' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);

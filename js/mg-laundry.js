var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
(function (G) {
  'use strict';
  function nm() { var c = G.GAME_DATA && G.GAME_DATA.characters; return (c && c.ayi && c.ayi.name) || '阿椅'; }
  G.Minigames.register('laundry', {
    title: _T('洗衣分類'),
    intro: _T('阿椅在監所洗衣間分好衣物，別讓白衣染色。\n白的按「白色籃」，有顏色的按「深色籃」。\n分錯一件會扣回一件；紅襪子丟進白色籃扣兩件（整批變粉紅）。'),
    duration: 20,
    goal: { great: 14, ok: 7, unit: _T('件'), label: _T('分對') },
    start: function (root, api) {
      var doc = root.ownerDocument || document;
      var items = [
        { name: _T('白色制服'), white: true, type: 'uniform', color: '#f2f0e8' },
        { name: _T('白毛巾'), white: true, type: 'towel', color: '#f2f0e8' },
        { name: _T('白內衣'), white: true, type: 'underwear', color: '#f2f0e8' },
        { name: _T('灰色制服'), white: false, type: 'uniform', color: '#737987' },
        { name: _T('紅襪子'), white: false, type: 'sock', color: '#d45a61' },
        { name: _T('藍色運動褲'), white: false, type: 'pants', color: '#5278bd' },
        { name: _T('黑色T恤'), white: false, type: 'shirt', color: '#24262b' }
      ];
      var correct = 0;
      var wrong = 0;
      var streak = 0;
      var GOOD_LINES = [_T('這手分類有冠軍味。'), _T('洗衣班長要退位讓賢了。'), _T('快狠準，白的還是白的。'), _T('這速度可以申請加菜。')];
      var OOPS_LINES = [_T('APM 不是這樣用的。'), _T('差一點，看清楚顏色再按。'), _T('衣服：我到底是白的還是黑的？'), _T('沒事，下一件扳回來。')];
      var current;
      var locked = false;
      var stopped = false;
      var slideTimer = null;
      var flashTimer = null;
      var style = doc.createElement('style');
      style.textContent =
        '.mg-laundry-wrap{box-sizing:border-box;width:100%;height:340px;padding:12px;background:#262934;color:#ecebe4;border-radius:16px;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;gap:8px;overflow:hidden}' +
        '.mg-laundry-stats{display:flex;justify-content:space-between;font-size:14px;font-weight:700}' +
        '.mg-laundry-panel{box-sizing:border-box;position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#2f3340;border:1px solid #3d4252;border-radius:14px;overflow:hidden;transition:background .12s ease}' +
        '.mg-laundry-panel.mg-laundry-good{background:#355345}.mg-laundry-panel.mg-laundry-bad{background:#53393e}' +
        '.mg-laundry-card{box-sizing:border-box;width:min(190px,72%);height:144px;border:1px solid #3d4252;border-radius:16px;background:#383d4a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;transition:transform .18s ease,opacity .18s ease}' +
        '.mg-laundry-card.mg-laundry-left{transform:translateX(-230px) rotate(-8deg);opacity:.2}.mg-laundry-card.mg-laundry-right{transform:translateX(230px) rotate(8deg);opacity:.2}' +
        '.mg-laundry-garment{position:relative;width:70px;height:64px;background:var(--garment);border:2px solid rgba(0,0,0,.2);box-sizing:border-box;filter:drop-shadow(0 3px 2px rgba(0,0,0,.18))}' +
        '.mg-laundry-garment.mg-laundry-uniform,.mg-laundry-garment.mg-laundry-shirt{clip-path:polygon(20% 0,38% 10%,62% 10%,80% 0,100% 20%,84% 38%,76% 30%,76% 100%,24% 100%,24% 30%,16% 38%,0 20%);border-radius:8px}' +
        '.mg-laundry-garment.mg-laundry-towel{width:54px;height:68px;border-radius:8px;background:repeating-linear-gradient(0deg,transparent 0 7px,rgba(0,0,0,.09) 7px 9px),var(--garment)}' +
        '.mg-laundry-garment.mg-laundry-underwear{width:72px;height:52px;border-radius:8px 8px 18px 18px;clip-path:polygon(0 0,100% 0,90% 100%,64% 100%,50% 55%,36% 100%,10% 100%)}' +
        '.mg-laundry-garment.mg-laundry-pants{width:62px;height:72px;clip-path:polygon(5% 0,95% 0,90% 100%,57% 100%,50% 42%,43% 100%,10% 100%);border-radius:7px}' +
        '.mg-laundry-garment.mg-laundry-sock{width:44px;height:66px;border-radius:12px 12px 8px 8px;transform:rotate(10deg);clip-path:polygon(18% 0,82% 0,82% 58%,100% 76%,100% 100%,14% 100%,0 82%,18% 66%)}' +
        '.mg-laundry-name{font-size:16px;font-weight:800}.mg-laundry-feedback{height:18px;text-align:center;color:#f0c419;font-size:12px;font-weight:700}' +
        '.mg-laundry-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
        '.mg-laundry-btn{box-sizing:border-box;min-width:0;height:56px;border:1px solid #3d4252;border-radius:12px;background:#2f3340;color:#ecebe4;font-size:clamp(15px,4vw,18px);font-weight:800;touch-action:manipulation;cursor:pointer}' +
        '.mg-laundry-btn:active{background:#f0c419;color:#262934;transform:scale(.98)}' +
        '.mg-laundry-shake{animation:mg-laundry-shake .22s linear}' +
        '@keyframes mg-laundry-shake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}';
      root.appendChild(style);

      function el(tag, cls, text) {
        var node = doc.createElement(tag);
        node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
      }
      var wrap = el('div', 'mg-laundry-wrap');
      var stats = el('div', 'mg-laundry-stats');
      var correctLabel = el('span', '', _T('分對 0 件'));
      var wrongLabel = el('span', '', _T('分錯 0 件'));
      stats.appendChild(correctLabel);
      stats.appendChild(wrongLabel);
      var panel = el('div', 'mg-laundry-panel');
      var card = el('div', 'mg-laundry-card');
      var garment = el('div', 'mg-laundry-garment');
      var name = el('div', 'mg-laundry-name');
      var feedback = el('div', 'mg-laundry-feedback', nm() + _T('：世界冠軍的手速，開始了。'));
      var controls = el('div', 'mg-laundry-controls');
      var whiteButton = el('button', 'mg-laundry-btn', _T('⬅ 白色籃'));
      var darkButton = el('button', 'mg-laundry-btn', _T('深色籃 ➡'));
      whiteButton.type = 'button';
      darkButton.type = 'button';
      whiteButton.addEventListener('click', function () { choose(true); });
      darkButton.addEventListener('click', function () { choose(false); });
      controls.appendChild(whiteButton);
      controls.appendChild(darkButton);
      card.appendChild(garment);
      card.appendChild(name);
      panel.appendChild(card);
      wrap.appendChild(stats);
      wrap.appendChild(panel);
      wrap.appendChild(feedback);
      wrap.appendChild(controls);
      root.appendChild(wrap);

      function nextItem() {
        var index = Math.floor(api.rand() * items.length);
        current = items[index];
        card.className = 'mg-laundry-card';
        garment.className = 'mg-laundry-garment mg-laundry-' + current.type;
        garment.style.setProperty('--garment', current.color);
        name.textContent = current.name;
      }
      // 算目標用的件數：分對減掉分錯，最少 0
      function net() { return Math.max(0, correct - wrong); }
      function choose(white) {
        if (stopped || locked) return;
        if (white === current.white) {
          locked = true;
          var before = net();
          correct += 1;
          streak += 1;
          correctLabel.textContent = _T('分對 ') + correct + _T(' 件');
          api.progress(net());
          if (before < 7 && net() >= 7) api.pop(_T('及格了！衝 14 件'));
          else if (before < 14 && net() >= 14) api.pop(_T('達標！再多都是賺的'));
          else if (streak % 5 === 0) api.pop(_T('連對 ') + streak + _T(' 件！🔥'));
          panel.className = 'mg-laundry-panel mg-laundry-good';
          card.className = 'mg-laundry-card mg-laundry-' + (white ? 'left' : 'right');
          feedback.textContent = nm() + '：' + GOOD_LINES[Math.floor(correct / 3) % GOOD_LINES.length];
          slideTimer = setTimeout(function () {
            slideTimer = null;
            if (stopped) return;
            panel.className = 'mg-laundry-panel';
            locked = false;
            nextItem();
          }, 180);
        } else {
          wrong += current.name === _T('紅襪子') && white ? 2 : 1;
          streak = 0;
          wrongLabel.textContent = _T('分錯 ') + wrong + _T(' 件');
          api.progress(net());
          panel.className = 'mg-laundry-panel mg-laundry-bad';
          card.className = 'mg-laundry-card mg-laundry-shake';
          feedback.textContent = current.name === _T('紅襪子') && white ? _T('整批制服變粉紅色了！（扣 2 件）') : OOPS_LINES[(wrong - 1) % OOPS_LINES.length];
          if (flashTimer) clearTimeout(flashTimer);
          flashTimer = setTimeout(function () {
            flashTimer = null;
            if (stopped) return;
            panel.className = 'mg-laundry-panel';
            card.className = 'mg-laundry-card';
          }, 240);
        }
      }
      function onKey(e) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          choose(true);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          choose(false);
        }
      }
      doc.addEventListener('keydown', onKey);
      nextItem();

      return {
        timeUp: function () {
          // 分數由框架照 goal 換算（分錯一件扣回一件）
          return { count: net(), text: _T('分對 ') + correct + _T(' 件') + (wrong ? _T('，分錯 ') + wrong + _T(' 件（扣回 ') + wrong + _T(' 件）') : _T('，一件都沒分錯！')) };
        },
        stop: function () {
          if (stopped) return;
          stopped = true;
          doc.removeEventListener('keydown', onKey);
          if (slideTimer) clearTimeout(slideTimer);
          if (flashTimer) clearTimeout(flashTimer);
          slideTimer = null;
          flashTimer = null;
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

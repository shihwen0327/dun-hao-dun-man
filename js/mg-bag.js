var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
(function (G) {
  'use strict';
  function nm() { var c = G.GAME_DATA && G.GAME_DATA.characters; return (c && c.ayi && c.ayi.name) || '阿椅'; }
  G.Minigames.register('bag', {
    title: _T('紙袋特訓'),
    intro: _T('照著亮黃色的箭頭按方向，連續按對四下就摺好一個紙袋。\n按錯不扣分，只是這袋要重摺（浪費一點時間）。\n二十秒內多做幾個，別讓紙袋看扁你。'),
    duration: 20,
    goal: { great: 6, ok: 3, unit: _T('個'), label: _T('摺好紙袋') },
    start: function (root, api) {
      var doc = root.ownerDocument || document;
      var dirs = ['left', 'up', 'right', 'down'];
      var arrows = { left: '←', up: '↑', right: '→', down: '↓' };
      var keys = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down' };
      var seq = [];
      var step = 0;
      var bags = 0;
      var ruined = 0;
      var streak = 0;
      var GOOD_LINES = [_T('這袋有冠軍相。'), _T('摺得比福利社的還挺。'), _T('手感來了，繼續！'), _T('這袋可以拿去參展。')];
      var OOPS_LINES = [_T('APM 不是這樣用的。'), _T('紙袋表示：再給我一次機會。'), _T('沒事，慢慢看箭頭。'), _T('手比腦快了一點，再來。')];
      var stopped = false;
      var popTimer = null;
      var shakeTimer = null;
      var style = doc.createElement('style');
      style.textContent =
        '.mg-bag-wrap{box-sizing:border-box;width:100%;height:340px;padding:12px;background:#262934;color:#ecebe4;border-radius:16px;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;gap:8px;overflow:hidden}' +
        '.mg-bag-stats{display:flex;justify-content:space-between;font-size:14px;font-weight:700}' +
        '.mg-bag-panel{background:#2f3340;border:1px solid #3d4252;border-radius:14px;padding:10px;text-align:center}' +
        '.mg-bag-seq{display:flex;justify-content:center;gap:8px}' +
        '.mg-bag-arrow{width:44px;height:44px;line-height:44px;border-radius:10px;background:#262934;color:#828897;font-size:27px;font-weight:800}' +
        '.mg-bag-arrow.mg-bag-next{color:#262934;background:#f0c419;transform:scale(1.08)}' +
        '.mg-bag-paper{height:78px;display:flex;align-items:center;justify-content:center}' +
        '.mg-bag-sack{position:relative;width:82px;height:60px;box-sizing:border-box;border:3px solid #f0c419;border-radius:8px 8px 11px 11px;background:#d8c99b;color:#38343a;transition:all .18s ease;overflow:hidden}' +
        '.mg-bag-sack:before{content:"";position:absolute;left:8px;right:8px;top:8px;height:3px;background:#a89b75;border-radius:3px}' +
        '.mg-bag-flap{position:absolute;left:8px;right:8px;top:16px;height:0;border-top:2px solid #a89b75;transition:height .18s ease}' +
        '.mg-bag-sack[data-fold="1"]{border-radius:12px 12px 9px 9px;transform:perspective(100px) rotateX(-5deg)}' +
        '.mg-bag-sack[data-fold="2"] .mg-bag-flap{height:10px;border:2px solid #a89b75;border-radius:3px}' +
        '.mg-bag-sack[data-fold="3"]{box-shadow:inset 10px 0 rgba(168,155,117,.25),inset -10px 0 rgba(168,155,117,.25)}' +
        '.mg-bag-sack[data-fold="4"]{background:#e9d9a5;box-shadow:inset 12px 0 rgba(168,155,117,.22),inset -12px 0 rgba(168,155,117,.22),0 4px 0 rgba(0,0,0,.16)}' +
        '.mg-bag-controls{display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-areas:". up ." "left down right";gap:7px}' +
        '.mg-bag-btn{height:56px;border:1px solid #3d4252;border-radius:12px;background:#2f3340;color:#ecebe4;font-size:27px;font-weight:800;touch-action:manipulation;cursor:pointer}' +
        '.mg-bag-btn:active{background:#f0c419;color:#262934;transform:scale(.97)}' +
        '.mg-bag-hint{font-size:12px;text-align:center;color:#aeb2bd;min-height:16px}' +
        '.mg-bag-feedback{color:#f0c419;font-size:12px;min-height:16px;text-align:center}' +
        '.mg-bag-shake{animation:mg-bag-shake .22s linear}' +
        '.mg-bag-pop{animation:mg-bag-pop .2s ease-out}' +
        '@keyframes mg-bag-shake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}' +
        '@keyframes mg-bag-pop{50%{transform:scale(1.12)}}';
      root.appendChild(style);

      function el(tag, cls, text) {
        var n = doc.createElement(tag);
        n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
      }
      var wrap = el('div', 'mg-bag-wrap');
      var stats = el('div', 'mg-bag-stats');
      var bagCount = el('span', '', _T('完成 0 個'));
      var ruinCount = el('span', '', _T('重摺 0 次'));
      stats.appendChild(bagCount);
      stats.appendChild(ruinCount);
      var panel = el('div', 'mg-bag-panel');
      var sequence = el('div', 'mg-bag-seq');
      var paper = el('div', 'mg-bag-paper');
      var sack = el('div', 'mg-bag-sack');
      var flap = el('div', 'mg-bag-flap');
      sack.appendChild(flap);
      paper.appendChild(sack);
      var feedback = el('div', 'mg-bag-feedback', nm() + _T('說：這是熱身，不是紀錄。'));
      var controls = el('div', 'mg-bag-controls');
      var hint = el('div', 'mg-bag-hint', _T('看亮黃色那格按｜鍵盤可用方向鍵'));
      var buttons = {};
      var i;
      for (i = 0; i < 4; i += 1) sequence.appendChild(el('div', 'mg-bag-arrow', ''));
      panel.appendChild(sequence);
      panel.appendChild(paper);
      panel.appendChild(feedback);
      for (i = 0; i < dirs.length; i += 1) {
        (function (dir) {
          var btn = el('button', 'mg-bag-btn', arrows[dir]);
          btn.type = 'button';
          btn.style.gridArea = dir; // 十字排法，跟方向鍵位置一致
          btn.setAttribute('aria-label', _T('摺紙方向 ') + arrows[dir]);
          btn.addEventListener('click', function () { press(dir); });
          buttons[dir] = btn;
          controls.appendChild(btn);
        }(dirs[i]));
      }
      wrap.appendChild(stats);
      wrap.appendChild(panel);
      wrap.appendChild(controls);
      wrap.appendChild(hint);
      root.appendChild(wrap);

      function newSequence() {
        var j;
        seq = [];
        for (j = 0; j < 4; j += 1) seq.push(dirs[Math.floor(api.rand() * 4)]);
        step = 0;
        sack.setAttribute('data-fold', '0');
        renderSequence();
      }
      function renderSequence() {
        var nodes = sequence.children;
        var j;
        for (j = 0; j < 4; j += 1) {
          nodes[j].textContent = arrows[seq[j]];
          nodes[j].className = 'mg-bag-arrow' + (j === step ? ' mg-bag-next' : '');
        }
      }
      function press(dir) {
        if (stopped) return;
        if (seq[step] === dir) {
          step += 1;
          sack.setAttribute('data-fold', String(step));
          if (step >= 4) {
            bags += 1;
            streak += 1;
            api.progress(bags);
            if (bags === 3) api.pop(_T('及格了！衝 6 個'));
            else if (bags === 6) api.pop(_T('達標！再多都是賺的'));
            else if (streak >= 2) api.pop(_T('連續 ') + streak + _T(' 袋！🔥'));
            bagCount.textContent = _T('完成 ') + bags + _T(' 個');
            bagCount.className = 'mg-bag-pop';
            if (popTimer) clearTimeout(popTimer);
            popTimer = setTimeout(function () { if (!stopped) bagCount.className = ''; }, 220);
            feedback.textContent = nm() + '：' + GOOD_LINES[(bags - 1) % GOOD_LINES.length];
            newSequence();
          } else renderSequence();
        } else {
          ruined += 1;
          streak = 0;
          ruinCount.textContent = _T('重摺 ') + ruined + _T(' 次');
          sack.className = 'mg-bag-sack mg-bag-shake';
          if (shakeTimer) clearTimeout(shakeTimer);
          shakeTimer = setTimeout(function () { if (!stopped) sack.className = 'mg-bag-sack'; }, 240);
          feedback.textContent = OOPS_LINES[(ruined - 1) % OOPS_LINES.length];
          newSequence();
        }
      }
      function onKey(e) {
        var dir = keys[e.key];
        if (dir) {
          e.preventDefault();
          press(dir);
        }
      }
      doc.addEventListener('keydown', onKey);
      newSequence();

      return {
        timeUp: function () {
          // 分數由框架照 goal 換算；按錯只浪費時間，不另外扣分
          return { count: bags, text: _T('摺好 ') + bags + _T(' 個紙袋') + (ruined ? _T('，中途重摺 ') + ruined + _T(' 次') : _T('，一次都沒摺壞！')) };
        },
        stop: function () {
          if (stopped) return;
          stopped = true;
          doc.removeEventListener('keydown', onKey);
          if (popTimer) clearTimeout(popTimer);
          if (shakeTimer) clearTimeout(shakeTimer);
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

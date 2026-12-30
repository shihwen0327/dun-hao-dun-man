(function (G) {
  'use strict';
  function nm() { var c = G.GAME_DATA && G.GAME_DATA.characters; return (c && c.ayi && c.ayi.name) || '阿椅'; }
  G.Minigames.register('bag', {
    title: '紙袋特訓',
    intro: '照著箭頭摺好紙袋，連續完成四步。\n按錯就重摺一袋，世界冠軍也得重來。\n二十秒內多做幾個，別讓紙袋看扁你。',
    duration: 20,
    start: function (root, api) {
      var doc = root.ownerDocument || document;
      var dirs = ['left', 'up', 'right', 'down'];
      var arrows = { left: '←', up: '↑', right: '→', down: '↓' };
      var keys = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down' };
      var seq = [];
      var step = 0;
      var bags = 0;
      var ruined = 0;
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
      var bagCount = el('span', '', '完成 0 個');
      var ruinCount = el('span', '', '摺壞 0 個');
      stats.appendChild(bagCount);
      stats.appendChild(ruinCount);
      var panel = el('div', 'mg-bag-panel');
      var sequence = el('div', 'mg-bag-seq');
      var paper = el('div', 'mg-bag-paper');
      var sack = el('div', 'mg-bag-sack');
      var flap = el('div', 'mg-bag-flap');
      sack.appendChild(flap);
      paper.appendChild(sack);
      var feedback = el('div', 'mg-bag-feedback', nm() + '說：這是熱身，不是紀錄。');
      var controls = el('div', 'mg-bag-controls');
      var hint = el('div', 'mg-bag-hint', '鍵盤可用方向鍵');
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
          btn.setAttribute('aria-label', '摺紙方向 ' + arrows[dir]);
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
            bagCount.textContent = '完成 ' + bags + ' 個';
            bagCount.className = 'mg-bag-pop';
            if (popTimer) clearTimeout(popTimer);
            popTimer = setTimeout(function () { if (!stopped) bagCount.className = ''; }, 220);
            feedback.textContent = nm() + '：這袋有冠軍相。';
            newSequence();
          } else renderSequence();
        } else {
          ruined += 1;
          ruinCount.textContent = '摺壞 ' + ruined + ' 個';
          sack.className = 'mg-bag-sack mg-bag-shake';
          if (shakeTimer) clearTimeout(shakeTimer);
          shakeTimer = setTimeout(function () { if (!stopped) sack.className = 'mg-bag-sack'; }, 240);
          feedback.textContent = (ruined % 2) ? 'APM 不是這樣用的。' : '世界冠軍，紙袋零分。';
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
          var score = (bags - 0.5 * ruined) / 9;
          if (score < 0) score = 0;
          if (score > 1) score = 1;
          return { score: score, text: '摺了 ' + bags + ' 個紙袋，摺壞 ' + ruined + ' 個' };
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

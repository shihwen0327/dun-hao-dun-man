var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
/* 小遊戲：運動場投籃。力道條來回跑，在綠色區按「投籃」。 */
(function (G) {
  'use strict';
  var SHOTS = 6;
  var MAKE_LINES = [_T('空心！'), _T('這球我閉眼都進。'), _T('冠軍手感回來了。'), _T('主管好像有偷看。')];
  var MISS_LINES = [_T('打鐵。'), _T('跟當年那場決賽一樣。'), _T('球被風吹走了（室內）。'), _T('籃框今天比較害羞。'), _T('差一點點，再一球！')];
  var plays = 0; // 這次開遊戲玩了幾次：第一次力道條跑比較慢

  G.Minigames.register('gym', {
    title: _T('運動場投籃'),
    intro: _T('黃色力道條會來回跑，跑到綠色區時按「投籃」（電腦可按空白鍵）。\n一共 ') + SHOTS + _T(' 球，進越多體力和心情加越多。\n一開始很慢，每進一球綠色區會變窄、力道條會變快。'),
    duration: 25,
    goal: { great: 4, ok: 2, unit: _T('球'), label: _T('投進') },
    start: function (root, api) {
      plays++;
      root.innerHTML =
        '<style>' +
        '.mg-gym-court{position:relative;height:200px;border-radius:12px;background:linear-gradient(#5f8f54,#7fb06e);overflow:hidden}' +
        '.mg-gym-board{position:absolute;left:50%;top:14px;width:96px;height:60px;margin-left:-48px;background:#f4f4f0;border:3px solid #2a2a33;border-radius:8px}' +
        '.mg-gym-board:after{content:"";position:absolute;left:30px;top:16px;width:30px;height:22px;border:3px solid #d9534f;border-radius:3px}' +
        '.mg-gym-rim{position:absolute;left:50%;top:66px;width:52px;height:12px;margin-left:-26px;border:4px solid #e8873a;border-radius:50%;z-index:2}' +
        '.mg-gym-ball{position:absolute;left:50%;bottom:12px;width:34px;height:34px;margin-left:-17px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#f2a35e,#d2691e);border:2px solid #2a2a33;z-index:3;transition:transform .55s cubic-bezier(.3,.7,.4,1)}' +
        '.mg-gym-ball:before,.mg-gym-ball:after{content:"";position:absolute;background:#2a2a33}' +
        '.mg-gym-ball:before{left:15px;top:0;width:2px;height:100%}.mg-gym-ball:after{top:15px;left:0;height:2px;width:100%}' +
        '.mg-gym-say{position:absolute;left:0;right:0;top:96px;text-align:center;font-weight:700;font-size:1.05rem;text-shadow:1px 1px 0 #000;opacity:0;transition:opacity .2s}' +
        '.mg-gym-meter{position:relative;height:30px;margin:12px 4px 8px;background:#11131a;border:2px solid #3d4252;border-radius:15px;overflow:hidden}' +
        '.mg-gym-zone{position:absolute;top:0;bottom:0;background:#5fd08a;opacity:.85}' +
        '.mg-gym-mark{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:#f0c419;border-radius:3px;box-shadow:0 0 6px #f0c419}' +
        '.mg-gym-info{display:flex;justify-content:space-between;font-size:.9rem;margin:0 4px 8px}' +
        '.mg-gym-shoot{width:100%;min-height:56px;font-size:1.15rem}' +
        '</style>' +
        '<div class="mg-gym-court"><div class="mg-gym-board"></div><div class="mg-gym-rim"></div>' +
        '<div class="mg-gym-ball"></div><div class="mg-gym-say"></div></div>' +
        '<div class="mg-gym-meter"><div class="mg-gym-zone"></div><div class="mg-gym-mark"></div></div>' +
        _T('<div class="mg-gym-info"><span class="mg-gym-score">進球 0 / ') + SHOTS + _T('</span><span class="mg-gym-left">剩 ') + SHOTS + _T(' 球</span></div>') +
        _T('<button class="btn primary mg-gym-shoot">🏀 投籃</button>');

      var $ = function (sel) { return root.querySelector(sel); };
      var ball = $('.mg-gym-ball'), say = $('.mg-gym-say'), zone = $('.mg-gym-zone'), mark = $('.mg-gym-mark');
      var btn = $('.mg-gym-shoot');
      // 力道條位置 0~1、每秒移動量：第一次玩起步更慢，之後逐球加速
      var baseSpeed = plays === 1 ? 0.5 : 0.62;
      var pos = 0, dirv = 1, speed = baseSpeed;
      var zc = 0.5, zh = 0.15; // 綠區中心與半寬
      var made = 0, taken = 0, streak = 0, busy = false, queued = false, raf = 0, last = 0, stopped = false, timers = [];
      var LOCK_MS = 400; // 球出手後多久可以投下一球（球還在飛時按的那一下會先記著，時間到自動投）

      function newZone() {
        zc = 0.22 + api.rand() * 0.56;
        zone.style.left = ((zc - zh) * 100) + '%';
        zone.style.width = (zh * 2 * 100) + '%';
      }
      function pick(a) { return a[Math.floor(api.rand() * a.length)]; }
      function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

      function loop(t) {
        if (stopped) return;
        var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
        last = t;
        // 球在飛的時候力道條也繼續跑，讓你可以先瞄下一球
        pos += dirv * speed * dt;
        if (pos > 1) { pos = 1; dirv = -1; }
        if (pos < 0) { pos = 0; dirv = 1; }
        mark.style.left = (pos * 100) + '%';
        raf = requestAnimationFrame(loop);
      }

      function resetBall() {
        ball.style.transition = 'none';
        ball.style.transform = '';
        void ball.offsetWidth;
        ball.style.transition = '';
      }

      function shoot() {
        if (stopped || taken >= SHOTS) return;
        if (busy) { queued = true; btn.textContent = _T('🏀 下一球準備中…'); return; } // 記住這一下，不讓按鍵白按
        busy = true;
        queued = false;
        btn.textContent = _T('🏀 投籃');
        taken++;
        resetBall();
        var dist = Math.abs(pos - zc);
        var inZone = dist <= zh;
        if (inZone) {
          made++;
          streak++;
          ball.style.transform = 'translate(0,-122px) scale(.7)';
          say.textContent = pick(MAKE_LINES);
          say.style.color = '#5fd08a';
          zh = Math.max(0.065, zh - 0.015);
          speed = Math.min(1.45, speed + 0.13);
          api.progress(made);
          if (made === 4) api.pop(_T('達標！再進都是賺的'));
          else if (made === 2) api.pop(_T('及格了！衝 4 球'));
          else if (streak >= 2) api.pop(_T('連進 ') + streak + _T(' 球！🔥'));
        } else {
          streak = 0;
          var side = pos < zc ? -1 : 1;
          ball.style.transform = 'translate(' + (side * 70) + 'px,-110px) scale(.75)';
          say.textContent = pick(MISS_LINES);
          say.style.color = '#ff6b6b';
          speed = Math.max(baseSpeed, speed - 0.05); // 沒進就稍微放慢，給你喘口氣
        }
        say.style.opacity = 1;
        $('.mg-gym-score').textContent = _T('進球 ') + made + ' / ' + SHOTS;
        $('.mg-gym-left').textContent = _T('剩 ') + (SHOTS - taken) + _T(' 球');
        if (taken >= SHOTS) {
          // 最後一球：讓動畫播完再結算
          later(function () { api.finish({ count: made, text: result() }); }, 850);
          return;
        }
        newZone(); // 下一球的綠區馬上出現
        var shotNo = taken;
        later(function () {
          if (stopped) return;
          busy = false;
          if (queued) shoot();
        }, LOCK_MS);
        later(function () {
          if (taken !== shotNo) return; // 已經投了下一球，別把新球收回來
          resetBall();
          say.style.opacity = 0;
        }, 850);
      }

      // 結算文字：照實際投了幾球來寫（時間到沒投完也說得通）
      // how：'' = 六球投完、'time' = 時間到、'early' = 提早結束
      function result(how) {
        var head = taken >= SHOTS ? '' : how === 'early' ? _T('提早收工！') : how === 'time' ? _T('時間到！') : '';
        if (taken === 0) return head + _T('一球都還沒投。下次看到黃條進綠區就按「投籃」。');
        if (made === SHOTS) return SHOTS + _T(' 投全進！旁邊的人以為你在拍廣告。');
        if (made === 0) return head + _T('投了 ') + taken + _T(' 球、進 0 球。籃框表示：下次再約。');
        return head + _T('投了 ') + taken + _T(' 球、進 ') + made + _T(' 球。');
      }

      function onKey(e) {
        if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); shoot(); }
      }

      btn.onclick = shoot;
      document.addEventListener('keydown', onKey);
      newZone();
      raf = requestAnimationFrame(loop);

      return {
        // 時間到（或提早結束）：照進球數算，分數由框架照 goal 換算
        timeUp: function (info) { return { count: made, text: result(info && info.early ? 'early' : 'time') }; },
        stop: function () {
          stopped = true;
          cancelAnimationFrame(raf);
          timers.forEach(clearTimeout);
          document.removeEventListener('keydown', onKey);
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

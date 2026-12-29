/* 小遊戲：運動場投籃。力道條來回跑，在綠色區按「投籃」。 */
(function (G) {
  'use strict';
  var SHOTS = 6;
  var MAKE_LINES = ['空心！', '這球我閉眼都進。', '冠軍手感回來了。', '主管好像有偷看。'];
  var MISS_LINES = ['打鐵。', '跟當年那場決賽一樣。', '球被風吹走了（室內）。', '你的自尊心比籃框還大。'];

  G.Minigames.register('gym', {
    title: '運動場投籃',
    intro: '力道條會來回跑，跑到綠色區時按「投籃」（電腦可按空白鍵）。\n一共 ' + SHOTS + ' 球，進越多體力和心情加越多。\n每進一球，綠色區會變窄、力道條會變快。',
    duration: 20,
    start: function (root, api) {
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
        '<div class="mg-gym-info"><span class="mg-gym-score">進球 0 / ' + SHOTS + '</span><span class="mg-gym-left">剩 ' + SHOTS + ' 球</span></div>' +
        '<button class="btn primary mg-gym-shoot">🏀 投籃</button>';

      var $ = function (sel) { return root.querySelector(sel); };
      var ball = $('.mg-gym-ball'), say = $('.mg-gym-say'), zone = $('.mg-gym-zone'), mark = $('.mg-gym-mark');
      var btn = $('.mg-gym-shoot');
      var pos = 0, dirv = 1, speed = 0.85; // 力道條位置 0~1、每秒移動量
      var zc = 0.5, zh = 0.13; // 綠區中心與半寬
      var made = 0, taken = 0, busy = false, raf = 0, last = 0, stopped = false, timers = [];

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
        if (!busy) {
          pos += dirv * speed * dt;
          if (pos > 1) { pos = 1; dirv = -1; }
          if (pos < 0) { pos = 0; dirv = 1; }
          mark.style.left = (pos * 100) + '%';
        }
        raf = requestAnimationFrame(loop);
      }

      function shoot() {
        if (busy || stopped || taken >= SHOTS) return;
        busy = true;
        taken++;
        var dist = Math.abs(pos - zc);
        var inZone = dist <= zh;
        if (inZone) {
          made++;
          ball.style.transform = 'translate(0,-122px) scale(.7)';
          say.textContent = pick(MAKE_LINES);
          say.style.color = '#5fd08a';
          zh = Math.max(0.055, zh - 0.017);
          speed = Math.min(1.7, speed + 0.15);
        } else {
          var side = pos < zc ? -1 : 1;
          ball.style.transform = 'translate(' + (side * 70) + 'px,-110px) scale(.75)';
          say.textContent = pick(MISS_LINES);
          say.style.color = '#ff6b6b';
        }
        say.style.opacity = 1;
        $('.mg-gym-score').textContent = '進球 ' + made + ' / ' + SHOTS;
        $('.mg-gym-left').textContent = '剩 ' + (SHOTS - taken) + ' 球';
        later(function () {
          ball.style.transition = 'none';
          ball.style.transform = '';
          void ball.offsetWidth;
          ball.style.transition = '';
          say.style.opacity = 0;
          if (taken >= SHOTS) { api.finish(made / SHOTS, result()); return; }
          newZone();
          busy = false;
        }, 850);
      }

      function result() {
        if (made === SHOTS) return SHOTS + ' 投全進！旁邊的人以為你在拍廣告。';
        if (made === 0) return SHOTS + ' 投 0 進。籃框表示：你誰？';
        return '投了 ' + taken + ' 球，進 ' + made + ' 球。';
      }

      function onKey(e) {
        if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); shoot(); }
      }

      btn.onclick = shoot;
      document.addEventListener('keydown', onKey);
      newZone();
      raf = requestAnimationFrame(loop);

      return {
        // 時間到：沒投完的球算沒進
        timeUp: function () { return { score: made / SHOTS, text: result() + (taken < SHOTS ? '（還有 ' + (SHOTS - taken) + ' 球沒投，算沒進）' : '') }; },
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

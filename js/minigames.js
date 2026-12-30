/*
 * 小遊戲框架：負責外框（說明 → 倒數 → 結果）、計時與跳過。
 * 各小遊戲寫在 js/mg-*.js，用 Minigames.register(kind, def) 註冊，格式見 docs 或 mg-gym.js。
 *
 * Minigames.play(kind, { onDone: fn(result) })
 *   result = { grade: 'great'|'ok'|'bad'|'skip', score: 0~1, text }
 */
(function (G) {
  'use strict';
  var defs = {};
  var GRADE = { great: '表現很好', ok: '表現普通', bad: '表現不太行', skip: '跳過（照一般效果算）' };
  var current = null;

  function gradeOf(score) { return score >= 0.75 ? 'great' : score >= 0.4 ? 'ok' : 'bad'; }
  function clamp01(v) { v = +v; return isNaN(v) ? 0 : v < 0 ? 0 : v > 1 ? 1 : v; }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function overlay() {
    var el = document.getElementById('mg');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mg';
      el.className = 'mg hidden';
      el.innerHTML = '<div class="mg-box"><div class="mg-head"><b class="mg-title"></b><span class="mg-time"></span></div>' +
        '<div class="mg-timebar"><div class="mg-timefill"></div></div><div class="mg-body"></div></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  function close() {
    if (current) {
      try { if (current.handle && current.handle.stop) current.handle.stop(); } catch (e) { /* 小遊戲自己的錯誤不影響主遊戲 */ }
      clearInterval(current.timer);
      current = null;
    }
    var el = document.getElementById('mg');
    if (el) { el.classList.add('hidden'); el.querySelector('.mg-body').innerHTML = ''; }
  }

  function play(kind, opts) {
    var def = defs[kind];
    opts = opts || {};
    var done = opts.onDone || function () {};
    if (!def) { done({ grade: 'skip', score: 0.5, text: '' }); return; }
    close();
    var el = overlay();
    var body = el.querySelector('.mg-body');
    el.querySelector('.mg-title').textContent = def.title;
    el.querySelector('.mg-time').textContent = def.duration + ' 秒';
    el.querySelector('.mg-timefill').style.width = '100%';
    el.classList.remove('hidden');
    current = { kind: kind, timer: 0, handle: null };

    // 1. 說明畫面
    body.innerHTML = '<div class="mg-intro">' +
      String(def.intro || '').replace(/阿椅/g, (G.GAME_DATA && G.GAME_DATA.characters.ayi.name) || '阿椅').split('\n').map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      '<p class="mg-note">表現很好：收穫加成｜表現差：收穫打折｜跳過：照一般效果算</p>' +
      '<div class="mg-btns"><button class="btn" data-mg="skip">跳過</button>' +
      '<button class="btn primary" data-mg="go">開始！</button></div></div>';
    body.querySelector('[data-mg=skip]').onclick = function () {
      close();
      done({ grade: 'skip', score: 0.5, text: '跳過了小遊戲' });
    };
    body.querySelector('[data-mg=go]').onclick = function () { run(def, el, body, done); };
    var go = body.querySelector('[data-mg=go]');
    if (go && go.focus) go.focus();
  }

  function run(def, el, body, done) {
    body.innerHTML = '<div class="mg-stage"></div><div class="mg-btns"><button class="btn sm" data-mg="end">提早結束</button></div>';
    var stage = body.querySelector('.mg-stage');
    var finished = false;
    var cur = current; // 這一局自己的狀態，避免關掉後 current 變空
    var total = def.duration * 1000, t0 = Date.now();
    var fill = el.querySelector('.mg-timefill'), timeLabel = el.querySelector('.mg-time');

    function finish(score, text) {
      if (finished || current !== cur) return;
      finished = true;
      clearInterval(cur.timer);
      try { if (cur.handle && cur.handle.stop) cur.handle.stop(); } catch (e) { /* 忽略 */ }
      score = clamp01(score);
      var grade = gradeOf(score);
      var res = { grade: grade, score: score, text: text || '' };
      body.innerHTML = '<div class="mg-result mg-' + grade + '"><p class="mg-grade">' + GRADE[grade] + '</p>' +
        '<p>' + esc(res.text) + '</p><div class="mg-btns"><button class="btn primary" data-mg="ok">確定</button></div></div>';
      fill.style.width = '0%';
      body.querySelector('[data-mg=ok]').onclick = function () { current = null; close(); done(res); };
    }
    function timeUp() {
      var r = { score: 0, text: '' };
      if (finished || current !== cur) return;
      try { r = cur.handle.timeUp() || r; } catch (e) { /* 忽略 */ }
      finish(r.score, r.text);
    }

    var api = {
      finish: function (score, text) { finish(score, text); },
      rand: Math.random
    };
    try {
      cur.handle = def.start(stage, api) || {};
    } catch (e) {
      // 小遊戲壞掉就當作跳過，主遊戲照常進行
      cur.handle = {};
      finish(0.5, '（小遊戲出錯，照一般效果算）');
      return;
    }
    cur.timer = setInterval(function () {
      if (finished) return;
      var left = Math.max(0, total - (Date.now() - t0));
      fill.style.width = (left / total * 100) + '%';
      timeLabel.textContent = Math.ceil(left / 1000) + ' 秒';
      if (left <= 0) timeUp();
    }, 100);
    body.querySelector('[data-mg=end]').onclick = timeUp;
  }

  G.Minigames = {
    register: function (kind, def) { defs[kind] = def; },
    has: function (kind) { return !!defs[kind]; },
    play: play,
    close: close,
    isOpen: function () { return !!current; },
    gradeOf: gradeOf,
    GRADE: GRADE
  };
})(typeof window !== 'undefined' ? window : globalThis);

var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
/*
 * 小遊戲框架：負責外框（說明 → 3-2-1 倒數 → 遊戲 → 結果）、計時、目標顯示與跳過。
 * 各小遊戲寫在 js/mg-*.js，用 Minigames.register(kind, def) 註冊，格式見 mg-gym.js。
 *
 * def.goal = { great: 很好門檻, ok: 普通門檻, unit: '個', label: '摺好紙袋' }（選填）
 *   有 goal 時，小遊戲只要回報「做到幾個」（api.progress(n) 或 timeUp 回傳 { count }），
 *   分數由框架照門檻換算，結果畫面會寫「目標 X 個，差 Y 個」或「超標 Z 個！」。
 * api：finish(score, text) 或 finish({ count, text })、progress(n)、pop(文字)、rand
 *
 * Minigames.play(kind, { onDone: fn(result), direct: 選填，true = 不顯示說明頁直接倒數 })
 *   同一種小遊戲第二次玩起，自動跳過說明頁（倒數畫面仍可「跳過小遊戲」）
 *   result = { grade: 'great'|'ok'|'bad'|'skip', score: 0~1, text }
 */
(function (G) {
  'use strict';
  var defs = {};
  var GRADE = { great: _T('表現很好'), ok: _T('表現普通'), bad: _T('表現不太行'), skip: _T('跳過（照一般效果算）') };
  // 結果畫面的打氣話：黑色幽默，但不罵玩家
  var CHEER = {
    great: [_T('管理員看了都想幫你減刑（不行）。'), _T('這手感，出去可以開班授課。'), _T('舍房的蟑螂都對你肅然起敬。'), _T('今天的你，是全監所的榜樣。')],
    ok: [_T('及格！蹲的日子就是一天一天累積。'), _T('穩穩的，像每天準時的點名。'), _T('差一點點就達標，下次一定行。'), _T('不錯了，再快一點點就是傳說。')],
    bad: [_T('沒關係，刑期還長，多的是機會練。'), _T('暖身而已，下次一定更順。'), _T('失手不丟臉，你又沒放棄。'), _T('第一次都這樣，冠軍也是摔出來的。')]
  };
  var current = null;
  var seen = {}; // 這次開遊戲已經看過說明的小遊戲

  function nm() { var c = G.GAME_DATA && G.GAME_DATA.characters; return (c && c.ayi && c.ayi.name) || '阿椅'; }
  function gradeOf(score) { return score >= 0.75 ? 'great' : score >= 0.4 ? 'ok' : 'bad'; }
  function clamp01(v) { v = +v; return isNaN(v) ? 0 : v < 0 ? 0 : v > 1 ? 1 : v; }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function reducedMotion() {
    try { return !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  // 做到幾個 → 0~1 分（剛好達 ok = 0.4、剛好達 great = 0.75，對應 gradeOf 的門檻）
  function scoreFor(goal, n) {
    n = Math.max(0, +n || 0);
    if (n >= goal.great) return Math.min(1, 0.75 + 0.25 * (n - goal.great) / Math.max(1, goal.great));
    if (n >= goal.ok) return 0.4 + 0.35 * (n - goal.ok) / Math.max(1, goal.great - goal.ok);
    return 0.4 * n / Math.max(1, goal.ok);
  }
  function goalText(goal) {
    return _T('🎯 目標：') + goal.label + ' ' + goal.great + ' ' + goal.unit + '（' + goal.ok + ' ' + goal.unit + _T('就算及格）');
  }
  function goalResult(goal, n) {
    if (n > goal.great) return _T('目標 ') + goal.great + ' ' + goal.unit + _T('，你做到 ') + n + ' ' + goal.unit + _T('，超標 ') + (n - goal.great) + ' ' + goal.unit + '！';
    if (n === goal.great) return _T('目標 ') + goal.great + ' ' + goal.unit + _T('，剛好達標！');
    return _T('目標 ') + goal.great + ' ' + goal.unit + _T('，你做到 ') + n + ' ' + goal.unit + _T('，差 ') + (goal.great - n) + ' ' + goal.unit +
      (n >= goal.ok ? _T('（已經及格）') : '（' + goal.ok + ' ' + goal.unit + _T('就及格，差 ') + (goal.ok - n) + ' ' + goal.unit + '）');
  }

  var CSS =
    '.mg-count{text-align:center;padding:36px 8px;min-height:300px;cursor:pointer;user-select:none;-webkit-user-select:none}' +
    '.mg-count-n{font-size:4.5rem;font-weight:800;line-height:1.2;color:var(--accent,#f0c419);animation:mg-cd .55s ease-out}' +
    '.mg-count-goal{font-size:1.05rem;font-weight:700;margin:14px 0 6px}' +
    '@keyframes mg-cd{0%{transform:scale(1.7);opacity:0}35%{opacity:1}100%{transform:scale(1)}}' +
    '.mg-goal{display:flex;align-items:center;gap:8px;font-weight:700;font-size:.95rem;margin:0 0 8px}' +
    '.mg-goal-bar{flex:1;height:10px;background:#11131a;border-radius:5px;overflow:hidden}' +
    '.mg-goal-fill{height:100%;width:0;background:var(--accent,#f0c419);border-radius:5px;transition:width .2s}' +
    '.mg-goal.mg-goal-great .mg-goal-fill{background:var(--good,#5fd08a)}' +
    '.mg-goal.mg-goal-great .mg-goal-txt{color:var(--good,#5fd08a)}' +
    '.mg-pop{position:absolute;left:50%;top:38%;z-index:20;white-space:nowrap;pointer-events:none;font-size:1.5rem;font-weight:800;color:#f0c419;' +
    'text-shadow:0 2px 0 #000,0 0 8px rgba(0,0,0,.6);transform:translate(-50%,-50%);animation:mg-popup .9s ease-out forwards}' +
    '@keyframes mg-popup{0%{opacity:0;transform:translate(-50%,-30%) scale(.7)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-95%) scale(1)}}' +
    '.mg-result-goal{font-size:1.05rem;font-weight:700}.mg-cheer{color:var(--muted,#9aa0ae)}' +
    '@media (prefers-reduced-motion:reduce){.mg-count-n{animation:none}.mg-pop{animation:mg-popfade .9s linear forwards}' +
    '@keyframes mg-popfade{0%,70%{opacity:1}100%{opacity:0}}}';

  function overlay() {
    var el = document.getElementById('mg');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mg';
      el.className = 'mg hidden';
      el.innerHTML = '<style>' + CSS + '</style><div class="mg-box"><div class="mg-head"><b class="mg-title"></b><span class="mg-time"></span></div>' +
        '<div class="mg-timebar"><div class="mg-timefill"></div></div><div class="mg-body"></div></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  function close() {
    if (current) {
      try { if (current.handle && current.handle.stop) current.handle.stop(); } catch (e) { /* 小遊戲自己的錯誤不影響主遊戲 */ }
      clearInterval(current.timer);
      if (current.cdStop) current.cdStop();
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
    el.querySelector('.mg-time').textContent = def.duration + _T(' 秒');
    el.querySelector('.mg-timefill').style.width = '100%';
    el.classList.remove('hidden');
    current = { kind: kind, timer: 0, handle: null, cdStop: null };

    // 玩過一次的小遊戲（或呼叫端給 direct:true）不再停在說明頁，直接倒數；倒數畫面仍有一句提醒和「跳過」
    if (opts.direct || seen[kind]) { countdown(def, el, body, done, true); return; }

    // 1. 說明畫面（目標先講清楚）
    body.innerHTML = '<div class="mg-intro">' +
      (def.goal ? '<p class="mg-result-goal">' + esc(goalText(def.goal)) + '</p>' : '') +
      String(def.intro || '').replace(/阿椅/g, nm()).split('\n').map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      _T('<p class="mg-note">表現很好：收穫加成｜表現差：收穫打折｜跳過：照一般效果算</p>') +
      _T('<div class="mg-btns"><button class="btn" data-mg="skip">跳過</button>') +
      _T('<button class="btn primary" data-mg="go">開始！</button></div></div>');
    body.querySelector('[data-mg=skip]').onclick = function () {
      close();
      done({ grade: 'skip', score: 0.5, text: _T('跳過了小遊戲') });
    };
    body.querySelector('[data-mg=go]').onclick = function () { countdown(def, el, body, done); };
    var go = body.querySelector('[data-mg=go]');
    if (go && go.focus) go.focus();
  }

  // 2. 3-2-1 倒數：點一下或按空白鍵／Enter 可跳過；系統設定「減少動態」時只閃一下「準備」
  //    quick = 跳過了說明頁：多顯示一句玩法提醒和「跳過」按鈕
  function countdown(def, el, body, done, quick) {
    var cur = current;
    var steps = reducedMotion() ? [_T('準備！')] : ['3', '2', '1', _T('開始！')];
    var ms = reducedMotion() ? 500 : quick ? 750 : 600;
    var i = 0, timer = 0, ended = false;
    seen[cur.kind] = true;
    body.innerHTML = '<div class="mg-count" role="status" aria-live="assertive"><div class="mg-count-n"></div>' +
      (def.goal ? '<p class="mg-count-goal">' + esc(goalText(def.goal)) + '</p>' : '') +
      (quick ? '<p>' + esc(String(def.intro || '').replace(/阿椅/g, nm()).split('\n')[0]) + '</p>' : '') +
      _T('<p class="mg-note">點一下畫面可以直接開始</p>') +
      (quick ? _T('<div class="mg-btns" style="justify-content:center"><button class="btn sm" data-mg="skip">跳過小遊戲</button></div>') : '') +
      '</div>';
    var box = body.querySelector('.mg-count'), num = body.querySelector('.mg-count-n');
    var skip = body.querySelector('[data-mg=skip]');
    if (skip) {
      skip.addEventListener('click', function (e) {
        e.stopPropagation(); // 別讓這一下同時被當成「直接開始」
        stop();
        close();
        done({ grade: 'skip', score: 0.5, text: _T('跳過了小遊戲') });
      });
    }
    function show() {
      num.textContent = steps[i];
      num.style.animation = 'none'; void num.offsetWidth; num.style.animation = '';
    }
    function stop() {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey, true);
    }
    function go() {
      if (ended || current !== cur) return;
      stop();
      cur.cdStop = null;
      run(def, el, body, done);
    }
    function tick() {
      i++;
      if (i >= steps.length) { go(); return; }
      show();
      timer = setTimeout(tick, i === steps.length - 1 ? Math.min(ms, 400) : ms);
    }
    function onKey(e) {
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
        // 擋住這一下，免得同一個按鍵又被剛開始的小遊戲當成「投籃」
        e.preventDefault();
        e.stopPropagation();
        go();
      }
    }
    cur.cdStop = stop;
    box.addEventListener('click', go);
    document.addEventListener('keydown', onKey, true);
    show();
    timer = setTimeout(tick, ms);
  }

  // 3. 遊戲本體
  function run(def, el, body, done) {
    var goal = def.goal;
    body.innerHTML = (goal ? '<div class="mg-goal" aria-live="polite"><span class="mg-goal-txt"></span>' +
      '<div class="mg-goal-bar"><div class="mg-goal-fill"></div></div></div>' : '') +
      _T('<div class="mg-stage"></div><div class="mg-btns"><button class="btn sm" data-mg="end">提早結束</button></div>');
    var stage = body.querySelector('.mg-stage');
    var finished = false;
    var cur = current; // 這一局自己的狀態，避免關掉後 current 變空
    var total = def.duration * 1000, t0 = Date.now();
    var fill = el.querySelector('.mg-timefill'), timeLabel = el.querySelector('.mg-time');
    var count = 0, warned = false;

    function progress(n) {
      count = Math.max(0, +n || 0);
      if (!goal) return;
      var box = body.querySelector('.mg-goal');
      if (!box) return;
      var txt = _T('目標：') + goal.great + ' ' + goal.unit + _T('，現在 ') + count + ' ' + goal.unit;
      if (count >= goal.great) txt += _T(' ✅ 達標！');
      else if (count >= goal.ok) txt += _T('（及格了）');
      box.querySelector('.mg-goal-txt').textContent = txt;
      box.querySelector('.mg-goal-fill').style.width = Math.min(100, count / goal.great * 100) + '%';
      box.className = 'mg-goal' + (count >= goal.great ? ' mg-goal-great' : '');
    }
    function pop(text) {
      if (finished) return;
      var p = document.createElement('div');
      p.className = 'mg-pop';
      p.textContent = text;
      stage.appendChild(p);
      setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 950);
    }
    function finish(a, b) {
      if (finished || current !== cur) return;
      var r = (a && typeof a === 'object') ? a : { score: a, text: b };
      finished = true;
      clearInterval(cur.timer);
      try { if (cur.handle && cur.handle.stop) cur.handle.stop(); } catch (e) { /* 忽略 */ }
      var n = r.count == null ? count : Math.max(0, +r.count || 0);
      var useGoal = goal && !r.noGoal;
      var score = clamp01(r.score == null ? (useGoal ? scoreFor(goal, n) : 0) : r.score);
      var grade = gradeOf(score);
      var res = { grade: grade, score: score, text: r.text || '' };
      body.innerHTML = '<div class="mg-result mg-' + grade + '"><p class="mg-grade">' + GRADE[grade] + '</p>' +
        (useGoal ? '<p class="mg-result-goal">' + esc(goalResult(goal, n)) + '</p>' : '') +
        '<p>' + esc(res.text) + '</p>' +
        (r.noGoal ? '' : '<p class="mg-cheer">' + esc(pick(CHEER[grade])) + '</p>') +
        _T('<div class="mg-btns"><button class="btn primary" data-mg="ok">確定</button></div></div>');
      fill.style.width = '0%';
      var ok = body.querySelector('[data-mg=ok]');
      ok.onclick = function () { current = null; close(); done(res); };
      if (ok.focus) ok.focus();
    }
    // early = 玩家按了「提早結束」（不是時間到），小遊戲可以用來調整結算文字
    function timeUp(early) {
      var r = { text: '' };
      if (finished || current !== cur) return;
      try { r = cur.handle.timeUp({ early: early === true }) || r; } catch (e) { /* 忽略 */ }
      finish(r);
    }

    var api = {
      finish: finish,
      progress: progress,
      pop: pop,
      rand: Math.random
    };
    progress(0);
    try {
      cur.handle = def.start(stage, api) || {};
    } catch (e) {
      // 小遊戲壞掉就當作跳過，主遊戲照常進行
      cur.handle = {};
      finish({ score: 0.5, text: _T('（小遊戲出錯，照一般效果算）'), noGoal: true });
      return;
    }
    cur.timer = setInterval(function () {
      if (finished) return;
      var left = Math.max(0, total - (Date.now() - t0));
      fill.style.width = (left / total * 100) + '%';
      timeLabel.textContent = Math.ceil(left / 1000) + _T(' 秒');
      if (!warned && left <= 5000 && total > 8000) { warned = true; pop(_T('最後 5 秒！')); }
      if (left <= 0) timeUp();
    }, 100);
    body.querySelector('[data-mg=end]').onclick = function () { timeUp(true); };
  }

  G.Minigames = {
    register: function (kind, def) { defs[kind] = def; },
    has: function (kind) { return !!defs[kind]; },
    play: play,
    close: close,
    isOpen: function () { return !!current; },
    gradeOf: gradeOf,
    scoreFor: scoreFor,
    GRADE: GRADE
  };
})(typeof window !== 'undefined' ? window : globalThis);

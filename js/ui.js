var _T = (typeof window !== 'undefined' ? window : globalThis)._T || function (s) { return s; }; // 多國語言（js/i18n.js）
/*
 * 畫面：負責 HUD、對話框（事件區）、視窗，並把地圖（World）和規則（Engine）接起來。
 * 規則都交給 Engine；人物與場景繪圖交給 Art；走動與互動交給 World。
 */
(function (G) {
  'use strict';
  var D = G.GAME_DATA, E = G.Engine, S = G.Save, A = G.Art, L = E.LABELS;
  var state = null;
  var world = null;
  // dialog：目前對話框要顯示的東西；null＝一般提示（可以走動）
  var ui = { dialog: null, near: null };
  var SLOT_NAMES = [_T('上午'), _T('下午'), _T('傍晚'), _T('晚上')];

  function $(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function paras(t) {
    return String(t || '').split('\n').map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }
  function face(id, size) { return A ? A.portrait(id, size) : ''; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function each(root, sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); }

  /* ───── 數值變化提示 ───── */
  var BAD_WHEN_UP = { risk: 1, viol: 1, heat: 1 };
  var NEUTRAL = { mouth: 1 };
  var ORDER = ['stamina', 'mood', 'social', 'edu', 'mouth', 'fans', 'money', 'restitute', 'plan', 'work', 'risk', 'heat', 'viol'];

  function sign(v) { return (v > 0 ? '+' : '−') + Math.abs(v); }
  function clsOf(k, v) {
    if (NEUTRAL[k]) return 'neutral';
    if (BAD_WHEN_UP[k]) return v > 0 ? 'down' : 'up';
    return v > 0 ? 'up' : 'down';
  }
  function labelOf(k) {
    var out = state && state.out;
    if (k === 'risk') return out ? _T('翻車風險%') : _T('違規風險%');
    if (k === 'money' && out) return _T('收入');
    return L[k];
  }

  /* 把變化量整理成清單：[{ label, v, cls }] */
  function deltaList(d) {
    var out = [];
    if (!d) return out;
    ORDER.forEach(function (k) { if (d[k]) out.push({ label: labelOf(k), v: d[k], cls: clsOf(k, d[k]) }); });
    if (d.aff) Object.keys(d.aff).forEach(function (m) {
      if (d.aff[m]) out.push({ label: D.characters[m].name + _T('好感'), v: d.aff[m], cls: d.aff[m] > 0 ? 'up' : 'down' });
    });
    if (d.item) Object.keys(d.item).forEach(function (i) {
      if (d.item[i]) out.push({ label: D.items[i].name, v: d.item[i], cls: 'neutral' });
    });
    return out;
  }

  function fmtDeltas(d) {
    var list = deltaList(d);
    if (!list.length) return '';
    return '<div class="chips">' + list.map(function (x) {
      return '<span class="chip ' + x.cls + '">' + esc(x.label) + ' ' + sign(x.v) + '</span>';
    }).join('') + '</div>';
  }

  var deltaTimer = null;
  function showDeltas(d) {
    if (!d) return;
    // HUD 上的數值旁邊跳字
    E.CFG.STAT_KEYS.concat(['money', 'plan']).forEach(function (k) {
      var v = d[k];
      if (!v) return;
      var el = document.querySelector('[data-delta="' + k + '"]');
      if (!el) return;
      el.textContent = sign(v);
      el.className = 'delta ' + clsOf(k, v);
      void el.offsetWidth;
      el.classList.add('show');
      // 動畫被暫停（分頁在背景）也保證 3 秒後消失
      setTimeout(function () { if (el.textContent === sign(v)) { el.textContent = ''; el.classList.remove('show'); } }, 3000);
    });
    // 地圖上方一排小籌碼（合在一起，不在主角頭上一直疊）
    var row = $('delta-row'), list = deltaList(d);
    if (!row || !list.length) return;
    var MAX = 6;
    row.innerHTML = list.slice(0, MAX).map(function (x) {
      return '<span class="chip ' + x.cls + '">' + esc(x.label) + ' ' + sign(x.v) + '</span>';
    }).join('') + (list.length > MAX ? '<span class="chip neutral">…</span>' : '');
    row.classList.remove('show');
    void row.offsetWidth;
    row.classList.add('show');
    clearTimeout(deltaTimer);
    deltaTimer = setTimeout(function () { row.classList.remove('show'); row.innerHTML = ''; }, 2900);
  }

  /* ───── 提示、視窗 ───── */
  /* 提示：每次新建一個元素，淡出後從畫面移除（螢幕閱讀器才不會一直念舊提示） */
  var toastCur = null;
  function toast(text) {
    var box = $('toasts');
    if (!box) return;
    if (toastCur && toastCur.parentNode) toastCur.parentNode.removeChild(toastCur);
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    // 放在 HUD（數值條）正下方，不蓋住數值
    var hud = $('hud'), game = $('game');
    t.style.top = (hud && game && !game.classList.contains('hidden')) ? Math.round(hud.getBoundingClientRect().bottom + 4) + 'px' : '';
    box.appendChild(t);
    toastCur = t;
    void t.offsetWidth;
    t.classList.add('show');
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); if (toastCur === t) toastCur = null; }, 300);
    }, 2600);
  }

  /* ───── 名詞小辭典：虛線底的字點了會跳出白話解釋 ───── */
  var GL_PAT = { '級': '第?[一二三四]級', '级': '第?[一二三四]级' }; // 「級」單獨一個字太常見，只標「第三級」這種
  var glRe = null;
  function glRegex() {
    if (glRe !== null) return glRe;
    var terms = Object.keys(D.glossary || {});
    if (!terms.length) { glRe = false; return glRe; }
    terms.sort(function (a, b) { return b.length - a.length; });
    // 英文等拼音文字：不分大小寫、只比對完整單字（不然 cell 會標到 cellmate 裡面）
    var latin = G.I18N && G.I18N.lang === 'en';
    glRe = new RegExp(terms.map(function (t) {
      var p = GL_PAT[t] || t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return latin ? '\\b' + p + '\\b' : p;
    }).join('|'), latin ? 'gi' : 'g');
    return glRe;
  }
  function glTerm(match) {
    if (D.glossary[match]) return match;
    var lower = String(match).toLowerCase();
    for (var g in D.glossary) if (g.toLowerCase() === lower) return g;
    for (var k in GL_PAT) if (new RegExp('^' + GL_PAT[k] + '$').test(match)) return k;
    return null;
  }
  /* 選項按鈕裡的名詞：不在字上加底線（怕手快誤觸），改在按鈕尾巴放一顆小 ❓，點了只跳解釋、不會選這個選項 */
  function glChips(text) {
    var re = glRegex();
    if (!re) return '';
    var seen = {}, out = [], m;
    re.lastIndex = 0;
    while ((m = re.exec(text)) && out.length < 2) {
      var t = glTerm(m[0]);
      if (t && !seen[t]) { seen[t] = true; out.push('<span class="gl gl-q" role="button" tabindex="0" data-gl="' + esc(t) + '" title="' + esc(t) + _T('是什麼？">❓') + esc(t) + '</span>'); }
    }
    return out.length ? ' ' + out.join(' ') : '';
  }
  /* 在 root 裡把每個名詞第一次出現的地方包起來（按鈕、輸入框裡面不包，避免點了誤觸） */
  function glossify(root, used) {
    var re = glRegex();
    if (!re || !root) return;
    used = used || {};
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        for (var p = n.parentNode; p && p !== root; p = p.parentNode) {
          if (/^(BUTTON|TEXTAREA|INPUT|LABEL|SCRIPT|STYLE)$/.test(p.tagName) || (p.classList && (p.classList.contains('gl') || p.classList.contains('chips') || p.classList.contains('ach-names')))) return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var txt = node.nodeValue, m, last = 0, frag = null;
      re.lastIndex = 0;
      while ((m = re.exec(txt))) {
        var term = glTerm(m[0]);
        if (!term || used[term]) continue;
        used[term] = true;
        frag = frag || document.createDocumentFragment();
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        var sp = document.createElement('span');
        sp.className = 'gl';
        sp.setAttribute('data-gl', term);
        sp.setAttribute('role', 'button');
        sp.setAttribute('tabindex', '0');
        sp.textContent = m[0];
        frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (!frag) return;
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  function glShow(el) {
    var pop = $('gl-pop'), term = el.getAttribute('data-gl');
    if (!pop || !D.glossary[term]) return;
    pop.innerHTML = '<b>' + esc(term === _T('級') ? _T('級（累進處遇）') : term) + '</b>' + esc(D.glossary[term]);
    pop.classList.remove('hidden');
    var r = el.getBoundingClientRect(), w = Math.min(260, window.innerWidth - 16);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    var below = r.bottom + 6, h = pop.offsetHeight;
    pop.style.top = (below + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 6) : below) + 'px';
  }
  function glHide() { var pop = $('gl-pop'); if (pop) pop.classList.add('hidden'); }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('.gl') : null;
    if (el) { e.stopPropagation(); glShow(el); return; }
    glHide();
  }, true);
  /* 電腦版：視窗裡的選項（特質、作息方針、合作社…）也能按數字鍵 1～9 選；事件區的數字鍵由 onKey 處理 */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    var n = /^[1-9]$/.test(e.key) ? +e.key : 0;
    if (!n) return;
    var a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) return;
    var modal = $('modal');
    if (!modal || modal.classList.contains('hidden') || (G.Minigames && G.Minigames.isOpen())) return;
    var list = modal.querySelectorAll('.choices .choice');
    var btn = list[n - 1];
    if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
  });
  document.addEventListener('keydown', function (e) {
    var el = document.activeElement;
    if (el && el.classList && el.classList.contains('gl') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); glShow(el); }
    else if (e.key === 'Escape') glHide();
  }, true);

  /* ───── 第一次遇到某個玩法時的小提示卡（每種只出現一次） ───── */
  var TIPS = {
    duel: _T('看他現在的態度挑牌：打中弱點傷害加倍，打錯會被反嗆。'),
    quiet: _T('平淡的月份可以快轉；關鍵月份才有事件要你親手處理。'),
    sneak: _T('躲開黃色扇形！頭上量表滿了就被抓，牆和工作台能擋視線。'),
    market: _T('泡麵是牢裡的錢。交易會讓風聲變大，太大會被搜房。'),
    summary: _T('教化＋作業＋操行＝每月分數，分數累積夠就升級、縮刑。')
  };
  var TIP_KEY = 'dhdm_tips';
  function tipsSeen() {
    try { return JSON.parse(localStorage.getItem(TIP_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  /* ctx：同一個畫面重畫時提示卡留著（例如對決每回合都會重畫） */
  function tipHtml(key, ctx) {
    var seen = tipsSeen(), live = ui.tipLive || (ui.tipLive = {});
    if (seen[key] && live[key] !== ctx) return '';
    if (!seen[key]) {
      seen[key] = 1;
      try { localStorage.setItem(TIP_KEY, JSON.stringify(seen)); } catch (e) { /* 存不了就算了 */ }
      live[key] = ctx;
    }
    return '<div class="tip">💡 ' + esc(TIPS[key]) + '</div>';
  }

  function modalOpen() { return !$('modal').classList.contains('hidden'); }
  function openModal(html, onMount) {
    glHide();
    $('modal-body').innerHTML = html;
    glossify($('modal-body'));
    $('modal').classList.remove('hidden');
    syncLock();
    if (onMount) onMount($('modal-body'));
  }
  function closeModal() {
    $('modal').classList.add('hidden');
    $('modal-body').innerHTML = '';
    syncLock();
  }
  function confirmBox(msg, okText, onOk) {
    openModal(_T('<h2>確認</h2>') + paras(msg) +
      _T('<div class="row-btns dlg-foot"><button class="btn" data-x="no">取消</button><button class="btn primary" data-x="yes">') + esc(okText) + '</button></div>',
      function (box) {
        box.querySelector('[data-x=no]').onclick = closeModal;
        box.querySelector('[data-x=yes]').onclick = function () { closeModal(); onOk(); };
      });
  }

  function autosave() {
    if (!state) return;
    try { S.write('auto', state); } catch (e) { toast(_T('自動存檔失敗：') + e.message); }
  }
  function fmtTime(ts) {
    var d = new Date(ts);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return (d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* 有對話、視窗或不是行動階段時，地圖不能動 */
  function busy() { return !state || state.phase !== 'plan' || ui.dialog != null || modalOpen() || escorting() || quietNow(); }
  /* 平淡月份的快轉視窗正在顯示：這時地圖不能互動，免得行動確認框蓋掉快轉視窗 */
  function quietNow() {
    var s = state;
    return !!(s && s.phase === 'plan' && !ui.dialog && !s.out && s.ff && !s.key && s.actions.length === 0 && ui.manual !== s.month);
  }
  function escorting() { return !!(world && world.isEscorting && world.isEscorting()); }
  /* 作業的名字跟著監所走：嚴管＝舍房作業、外役監＝農場… */
  function workName(s, short) {
    var w = !s.out && D.workshops[E.workshopOf(s)];
    var n = w ? w.name : D.actions.work.name;
    return short ? n.replace(/（.*）/, '') : n;
  }
  function slotName(i) {
    var sc = state && E.scheduleOf(state);
    return (sc && sc[i] && sc[i].name) || SLOT_NAMES[i] || '';
  }
  function areaName(area) {
    if (!area) return '';
    var r = (curMap().rooms || []).filter(function (x) { return x.id === area.rooms[0]; })[0];
    return r ? r.name : '';
  }

  /* 依作息把阿椅限制在這個時段的區域；換時段時由主管帶隊走過去 */
  function syncArea(teleport) {
    if (!world || !state || state.out) { if (world && world.setArea) world.setArea(null, false); ui.areaKey = null; return; }
    if (state.phase !== 'plan' && !teleport) return;
    var slot = E.slotNow(state), area = E.areaOf(state, slot);
    var key = (state.prison || 'main') + ':' + (state.iso ? 'iso:' : '') + (slot ? slot.area : '');
    if (key === ui.areaKey && !teleport) return;
    var first = !ui.areaKey || teleport;
    ui.areaKey = key;
    if (!area) { world.setArea(null, false); return; }
    if (first) { world.setArea(area, true); return; }
    toast(_T('主管帶隊：') + slot.name + _T('，前往') + areaName(area));
    world.escortTo(area, function () { render(); });
    syncLock();
  }
  /* 潛行任務：把主管視線的設定交給地圖 */
  function syncStealth() {
    if (!world || !world.setStealth) return;
    var t = state && !state.out && state.phase === 'plan' ? state.sneak : null;
    var key = t ? state.month + ':' + t.slot + ':' + t.to : '';
    if (key === ui.stealthKey) return;
    ui.stealthKey = key;
    if (!t) { world.setStealth(null); return; }
    var S0 = D.stealth;
    world.setStealth({
      range: Math.max(2, S0.range + E.traitMod(state, 'vision')), angle: S0.angle, meterTime: S0.meterTime,
      meterMul: E.traitMod(state, 'meterMul') || 1, target: t.to,
      onCaught: function () { sneakFinish(false); }
    });
  }
  function sneakFinish(ok) {
    if (!state.sneak) return;
    if (world && world.setStealth) { world.setStealth(null); ui.stealthKey = ''; } // 立刻停掉偵測，避免重複觸發
    var info = E.sneakInfo(state);
    var r = E.doAction(state, { id: 'sneak', ok: ok });
    if (!r.ok) { toast(r.reason); return; }
    autosave();
    ui.dialog = { type: 'sneakEnd', ok: ok, info: info, deltas: r.deltas, monthDone: r.monthDone };
    render();
  }

  function syncLock() {
    if (world) world.setLocked(busy());
    var st = $('stage');
    if (st) st.classList.toggle('busy', busy());
    var b = $('btn-act');
    if (b) {
      b.disabled = busy() || !ui.near;
      b.textContent = ui.near ? _T('互動：') + ui.near.label : _T('互動');
    }
  }

  /* ───── 畫面切換 ───── */
  function showTitle() {
    if (world) world.stop();
    state = null;
    ui = { dialog: null, near: null };
    $('game').classList.add('hidden');
    $('title-screen').classList.remove('hidden');
    $('title-art').innerHTML = face('ayi', 120);
    var hasAuto = !!S.info('auto');
    $('btn-continue').disabled = !hasAuto;
    var ai = hasAuto && S.info('auto');
    $('btn-continue').textContent = ai ? _T('繼續：') + (!ai.name || ai.name === E.DEFAULT_NAME ? (G.I18N ? G.I18N.defaultName() : E.DEFAULT_NAME) : ai.name) + '・' + (ai.out ? _T('出獄後') : _T('第 ') + ai.month + _T(' 月')) : _T('繼續（自動存檔）');
    // 有自動存檔時「繼續」才是主按鈕，避免手快按到新遊戲蓋掉存檔
    $('btn-continue').classList.toggle('primary', hasAuto);
    $('btn-new').classList.toggle('primary', !hasAuto);
  }

  /* 監所裡用 D.map，出獄後換成外面的地圖 D.mapOut */
  var worldKind = null;
  function curMap() {
    if (state && state.out) return D.mapOut;
    var p = state && E.prisonOf(state);
    return (p && D[p.map]) || D.map;
  }
  function ensureWorld() {
    if (!G.World) return;
    var kind = state && state.out ? 'out' : 'in:' + ((state && state.prison) || 'main');
    if (world && worldKind === kind) return;
    if (world) { world.destroy(); world = null; }
    worldKind = kind;
    ui.areaKey = null;
    world = G.World.create($('world'), {
      map: curMap(),
      joystick: $('joy'),
      onInteract: onInteract,
      onNear: function (t) {
        ui.near = t;
        syncLock();
        // 只更新「靠近：…」那一行，不整個重畫（避免按鈕在手指下被換掉）
        var el = $('hint-near');
        if (el) el.innerHTML = nearHtml();
      }
    });
  }

  function startGame(s) {
    state = s;
    D.characters.ayi.name = E.fill(s, '{name}'); // 頭像、地圖名牌、小遊戲都讀這個（預設名字會換成該語言的版本）
    ui = { dialog: null, near: null };
    $('title-screen').classList.add('hidden');
    $('game').classList.remove('hidden');
    worldKind = null;
    ensureWorld();
    if (world) {
      world.setWorkshop(E.workshopOf(state));
      syncArea(true);
      world.resetPlayer();
      world.start();
      world.resize();
    }
    autosave();
    render();
  }

  /* ───── 主畫面 ───── */
  function render() {
    if (!state) return;
    syncArea(false);
    syncStealth();
    renderHud();
    renderSlots();
    renderDialog();
    syncLock();
  }

  function renderHud() {
    var s = state, total = E.CFG.TOTAL_MONTHS;
    var ch = E.chapterOf(s);
    var remain = E.sentenceLeft(s), end = E.sentenceEnd(s);
    var served = Math.min(100, ((s.month - 1) / end) * 100);
    var need = E.CFG.GRADE_NEED[s.grade];
    var bar;
    if (s.out) {
      var n = s.out.n, OM = E.CFG.OUT_MONTHS;
      served = Math.min(100, ((n - 1) / OM) * 100);
      bar = _T('<span class="sentence-text">復出第 <b>') + n + '</b> / ' + OM + _T(' 個月') +
        (s.out.type === 'parole' ? _T('・保護管束中') : '') + '</span>';
    } else {
      bar = _T('<span class="sentence-text">剩餘刑期 <b>') + remain + '</b> / ' + end + _T(' 個月') +
        (end < total ? _T('（縮刑 ') + (total - end) + '）' : '') + '</span>';
    }
    var tag1 = s.out
      ? '<span class="tag ' + (s.out.scandals ? 'warn' : '') + _T('">🔥 翻車 ') + s.out.scandals + '/' + (s.out.type === 'parole' ? 2 : 3) + '</span>'
      : '<span class="tag grade">' + E.GRADE_NAME[s.grade] + (need ? ' ' + s.gradePts + '/' + need : '') + '</span>';
    var pr = E.prisonOf(s);
    var tag4 = s.out ? '' : '<span class="tag">🏢 ' + esc(pr ? pr.short : '') + '</span><span class="tag ' + (s.violations ? 'warn' : '') + _T('">⚠ 違規 ') + s.violations + '</span>';
    if (!s.out && s.parole && s.parole.at != null) tag4 += _T('<span class="tag">⚖ 假釋審查中</span>');
    if (!s.out && E.violationChance) {
      var vc = Math.round(E.violationChance(s));
      tag4 += '<button class="tag tag-btn' + (vc >= 15 ? ' warn' : '') + _T('" id="hud-risk" aria-label="本月違規率 ') + vc + _T('%，點了看原因">🎲 本月違規率 ') + vc + '%</button>';
    }
    if (!s.out) {
      tag4 += '<span class="tag">🍜 ' + (s.items.noodle || 0) + '</span>';
      if (s.heat) tag4 += '<span class="tag ' + (s.heat >= E.CFG.RAID_MIN ? 'warn' : '') + _T('">👂 風聲 ') + s.heat + '</span>';
      if (s.debt) tag4 += _T('<span class="tag warn">💸 欠') + s.debt.amt + _T('包・') + s.debt.due + _T('月底前</span>');
      var fst = E.facStatus(s);
      if (fst) {
        var fd = fst.side ? E.facDef(s, fst.side) : null;
        var FST = { neutral: _T('中立'), even: _T('拉鋸中'), protected: _T('有人罩'), shunned: _T('被排擠') };
        tag4 += '<button class="tag tag-btn ' + (fst.standing === 'shunned' || fst.tension >= E.CFG.FEUD_MIN - 10 ? 'warn' : fst.standing === 'protected' ? 'good' : '') +
          '" id="hud-fac">' + (fd ? fd.icon + ' ' + esc(fd.name) + '・' : '🚩 ') + FST[fst.standing] + '</button>';
      }
    }
    var stats = E.CFG.STAT_KEYS.map(function (k) {
      var v = s.stats[k];
      var low = (k === 'stamina' || k === 'mood') && v <= 20;
      return '<div class="stat stat-' + k + (low ? ' low' : '') + '"><span class="stat-label" title="' + esc(L[k]) + '">' + esc((G.I18N && G.I18N.hud(k)) || L[k]) + '</span>' +
        '<span class="bar"><span class="fill" style="width:' + v + '%"></span></span>' +
        '<span class="stat-val">' + v + '</span><i class="delta" data-delta="' + k + '"></i></div>';
    }).join('');
    $('hud').innerHTML =
      _T('<div class="hud-top"><span class="hud-month">第 ') + s.month + _T(' 月</span>') +
      '<div class="sentence"><div class="sentence-fill" style="width:' + served + '%"></div>' + bar + '</div>' +
      '<span class="hud-ch" title="' + ch.name + _T('">第') + ch.id + _T('章</span></div>') +
      '<div class="hud-row">' + tag1 +
      '<span class="tag">💰 <b>' + s.money + _T('</b>元<i class="delta" data-delta="money"></i></span>') +
      _T('<span class="tag">📝 企劃 ') + s.plan + '<i class="delta" data-delta="plan"></i></span>' + tag4 + '</div>' +
      '<div id="stats">' + stats + '</div>';
    glossify($('hud'));
    if ($('hud-fac')) $('hud-fac').onclick = openFactions;
    if ($('hud-risk')) $('hud-risk').onclick = function () { showRiskWhy($('hud-risk')); };
  }

  /* 本月違規率的組成：白話列出前幾名原因 */
  function riskParts(s) {
    var C = E.CFG, fst = E.facStatus ? E.facStatus(s) : null;
    var parts = [
      { v: (s.m.talks || 0) * C.RISK_PER_TALK, t: _T('這個月聊了 ') + (s.m.talks || 0) + _T(' 次天（作業時間聊更容易被記）') },
      { v: s.m.risk || 0, t: _T('摸魚、私下交易、耍賤這些小動作') },
      { v: (s.heat || 0) * C.HEAT_RISK, t: _T('風聲 ') + (s.heat || 0) + _T('：主管特別注意你') },
      { v: s.stats.mouth * C.RISK_PER_MOUTH, t: _T('嘴砲 ') + s.stats.mouth + _T('：嘴太利，容易跟人起口角') },
      { v: C.RISK_BASE + (E.traitMod ? E.traitMod(s, 'risk') : 0), t: _T('基本盤：內務、點名這種小毛病') }
    ];
    if (fst && fst.standing === 'protected') parts.push({ v: -C.FAC_PROTECT, t: _T('有人罩你') });
    return parts.filter(function (x) { return Math.round(x.v * 10); }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
  }
  /* 數值已經很高時提醒：實際加的會比寫的少 */
  function softNote(s, fx) {
    var cap = (E.CFG && E.CFG.SOFTCAP) || {}, NM = { edu: _T('教化'), social: _T('人際'), mouth: _T('嘴砲'), mood: _T('心情') }, hit = [];
    for (var k in cap) if (fx && fx[k] > 0 && s.stats[k] > cap[k]) hit.push(NM[k] || k);
    return hit.length ? hit.join('、') + _T('已經很高了，實際加的會比上面寫的少。') : '';
  }

  function showRiskWhy(el) {
    var pop = $('gl-pop'), s = state;
    if (!pop || !s) return;
    var vc = Math.round(E.violationChance(s)), p = E.prisonOf(s);
    var rows = riskParts(s).slice(0, 4).map(function (x) {
      return '<span class="risk-row"><i class="' + (x.v > 0 ? 'bad' : 'good') + '">' + (x.v > 0 ? '+' : '−') + (Math.round(Math.abs(x.v) * 10) / 10) + '%</i> ' + esc(x.t) + '</span>';
    }).join('');
    pop.innerHTML = _T('<b>本月違規率 ') + vc + _T('%：月底擲骰，擲中就被記違規</b>') + rows +
      (p && p.riskMul && p.riskMul !== 1 ? _T('<span class="risk-row">這間監所再乘 ×') + p.riskMul + '</span>' : '');
    pop.classList.remove('hidden');
    var r = el.getBoundingClientRect(), w = Math.min(280, window.innerWidth - 16);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    var below = r.bottom + 6, h = pop.offsetHeight; // 靠近底部就改放上面，避免被切掉
    pop.style.top = (below + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 6) : below) + 'px';
  }

  /* ───── 舍房派系 ───── */
  function openFactions() {
    var s = state, fs = E.factionsOf(s), st = E.facStatus(s);
    if (!fs || !st) return;
    var FST = {
      neutral: _T('你還沒選邊。兩邊都不得罪，也沒人罩你。'),
      even: _T('你選了邊，但兩派勢均力敵，還看不出誰占上風。'),
      protected: _T('你這派占上風，有人罩你：每月違規機率 −') + E.CFG.FAC_PROTECT + _T('%、心情 +3。'),
      shunned: _T('你這派被壓著打，你被排擠了：每月心情 −4、人際 −2，跟對面的人打屁也比較難拉近關係。')
    };
    var col = function (f, key) {
      var mine = st.side === key;
      var mem = f.members.map(function (m) {
        return '<div class="fac-mem">' + face(m, 36) + '<span>' + esc(D.characters[m].name) + (m === f.leader ? ' 👑' : '') +
          _T('<small>好感 ') + (s.mates[m] ? s.mates[m].aff : 0) + '</small></span></div>';
      }).join('');
      return '<div class="fac-col' + (mine ? ' mine' : '') + '"><b>' + f.icon + ' ' + esc(f.name) + (mine ? _T('（你這派）') : '') + '</b>' + mem +
        '<small>' + esc(f.perk) + '</small></div>';
    };
    var pa = Math.round((st.power + 100) / 2); // 0～100，a 派占的比例
    openModal(_T('<h2>🚩 舍房勢力・') + esc(E.prisonOf(s).short) + '</h2>' +
      '<div class="fac-cols">' + col(fs[0], 'a') + col(fs[1], 'b') + '</div>' +
      _T('<p class="sub">勢力（') + (st.dominant ? esc(E.facDef(s, st.dominant).name) + _T('占上風') : _T('拉鋸中')) + '）</p>' +
      '<div class="fac-power"><span class="fill" style="width:' + pa + '%"></span><i style="left:' + pa + '%"></i></div>' +
      '<div class="fac-power-lbl"><span>' + fs[0].icon + ' ' + esc(fs[0].name) + '</span><span>' + esc(fs[1].name) + ' ' + fs[1].icon + '</span></div>' +
      dbar(_T('火藥味'), st.tension, 100, 'hp') +
      '<p class="' + (st.standing === 'shunned' ? 'bad' : st.standing === 'protected' ? 'good' : '') + '">' + FST[st.standing] + '</p>' +
      _T('<p class="note">火藥味每月變濃，到 ') + E.CFG.FEUD_MIN + _T(' 會爆發衝突，你要選邊站、兩邊都不幫，或用嘴砲調停。你站的那邊每月會變強一點；但勢力也會自己消長，站對邊有人罩，站錯邊被排擠。移監後每間監所的派系重新算。</p>'));
  }

  function renderSlots() {
    var s = state, html = '';
    for (var i = 0; i < E.CFG.SLOTS; i++) {
      if (i >= s.slots) { html += _T('<div class="slot locked"><small>—</small>違規舍</div>'); continue; }
      var a = s.actions[i];
      if (a) {
        var def = E.actionsOf(s)[a.id] || { icon: '', name: a.id };
        var who = a.target ? '・' + D.characters[a.target].name : '';
        var nm = a.id === 'work' && !s.out ? workName(s, true) : def.name;
        html += '<div class="slot filled"><small>' + slotName(i) + '</small>' + def.icon + ' ' + nm.replace(_T('跟室友'), '').replace(_T('找人'), '') + who + '</div>';
      } else {
        var cur = s.phase === 'plan' && i === s.actions.length;
        var txt = s.phase === 'sick' ? (s.out ? _T('休養') : _T('病舍')) : (s.phase === 'plan' ? (cur ? _T('現在') : '') : '—');
        var sc = E.scheduleOf(s), sl = sc && sc[i];
        if (s.phase === 'plan' && !cur && sl) txt = areaName(E.areaOf(s, sl));
        html += '<div class="slot empty' + (cur ? ' now' : '') + '"><small>' + slotName(i) + '</small>' + txt + '</div>';
      }
    }
    $('slots').innerHTML = html;
  }

  /* ───── 對話框（事件區） ───── */
  /* 按鈕列固定在對話框底部（上面的文字自己捲），手機不用往下捲才找得到按鈕 */
  function foot(html) { return '<div class="dlg-foot">' + html + '</div>'; }
  function setDialog(html, big, tall) {
    var d = $('dialog');
    glHide();
    d.innerHTML = html;
    glossify(d);
    d.classList.toggle('big', !!big);
    d.classList.toggle('tall', !!tall); // 對決：地圖用不到，對話框拉高
    fitDialog();
    d.scrollTop = 0;
    if (world) world.resize();
  }
  /* 大事件框：高度跟內容走（最高 --dlg-big），用負的 margin 往上蓋住地圖，地圖本身的大小不變 */
  function fitDialog() {
    var d = $('dialog');
    d.style.height = '';
    d.style.marginTop = '';
    if (!d.classList.contains('big')) return;
    d.classList.remove('big');
    var base = d.offsetHeight;
    d.classList.add('big');
    var max = d.offsetHeight;
    d.style.height = 'auto';
    var h = Math.max(base, Math.min(max, d.offsetHeight));
    d.style.height = h + 'px';
    d.style.marginTop = (base - h) + 'px';
  }
  window.addEventListener('resize', function () { if (state) fitDialog(); });

  function head(who, title, sub) {
    return '<div class="ev-head">' + face(who, 52) + '<div>' + (sub ? '<small class="ev-who">' + esc(sub) + '</small>' : '') +
      '<h2>' + esc(title) + '</h2></div></div>';
  }

  function renderDialog() {
    if (ui.dialog) return renderUiDialog(ui.dialog);
    switch (state.phase) {
      case 'plan': return renderHint();
      case 'sick': return renderSick();
      case 'events': return renderEvent();
      case 'duel': return renderDuel();
      case 'summary': return renderSummary();
      case 'ending': return renderEnding();
    }
  }

  function nearHtml() { return ui.near ? _T('👉 靠近：<b>') + esc(ui.near.label) + _T('</b>　按「互動」') : ''; }
  function renderHint() {
    var s = state, left = s.slots - s.actions.length;
    if (quietNow()) return renderQuiet();
    var near = '<p class="near" id="hint-near">' + nearHtml() + '</p>';
    var lock = s.iso ? _T('<p class="note warn">你在違規舍，這個月只有 ') + s.slots + _T(' 個時段，一個人關在房裡。</p>') : '';
    var slot = E.slotNow(s);
    var head1, note, compact;
    // 完整說明只在前兩個月、或第一次遇到這種時段時出現；之後只列一行能做的事
    var nkey = s.out ? 'out' : (s.prison || 'main') + ':' + (s.iso ? 'iso:' : '') + slot.name;
    var inst = s.month + ':' + s.actions.length;
    var seen = ui.noteSeen || (ui.noteSeen = {});
    if (!seen[nkey]) seen[nkey] = inst;
    var full = s.month <= 2 || seen[nkey] === inst;
    if (s.out) {
      head1 = '<p><b>' + SLOT_NAMES[s.actions.length] + _T('</b>・這個月還有 <b>') + left + _T('</b> 個行動。走到發亮的地方或人旁邊互動。</p>');
      note = _T('<p class="note">電腦＝直播、收銀台＝打工、筆記＝企劃、籃框＝運動、床＝睡覺；Ken 哥、媽媽、椅子腿可以聊天。翻車太多次會出事。</p>');
      compact = _T('<p class="note acts">💻直播・🧾打工・📝企劃・🏀運動・🛏睡覺・💬聊天</p>');
    } else {
      var actList = slot.acts.filter(function (id) { return id !== 'deal' || E.brokerHere(s); }).map(function (id) {
        var a = D.actions[id];
        if (id === 'work') return { full: a.icon + workName(s), short: a.icon + workName(s, true) };
        if (id === 'deal') return { full: a.icon + a.name + _T('（找') + D.characters[E.brokerOf(s)].name + '）', short: a.icon + a.name };
        var t = a ? a.icon + a.name : id;
        return { full: t, short: t };
      });
      head1 = '<p>' + (s.ff && s.key ? _T('<span class="tag key">⭐ 關鍵月份</span> ') : '') +
        '<b>' + slot.name + '</b> <small>' + slot.time + _T('</small>・在<b>') + areaName(E.areaOf(s)) + _T('</b>。還有 <b>') + left + _T('</b> 個時段。</p>');
      note = _T('<p class="note">這個時段能做：') + actList.map(function (x) { return x.full; }).join('、') + '。' +
        (slot.talkRisk ? _T('作業時間聊天比較容易被記違規。') : '') + _T('時間到了主管會帶隊換地方，暗掉的區域現在不能去。</p>');
      compact = _T('<p class="note acts">可做：') + actList.map(function (x) { return x.short; }).join('・') +
        (slot.talkRisk ? _T('　<span class="bad">聊天易被記</span>') : '') + (E.patrolHere(s) ? _T('　🔦有巡邏') : '') + '</p>';
    }
    if (s.sneak && !s.out) {
      setDialog('<div class="hint">' + head1 + tipHtml('sneak', 'sneak:' + s.month + ':' + s.sneak.slot) + sneakHint(s) + near + '</div>' +
        foot(_T('<div class="row-btns"><button class="btn sm" id="btn-sneak-cancel">放棄（還給') + esc(D.characters[E.sneakInfo(s).from].name) + '）</button></div>'));
      $('btn-sneak-cancel').onclick = function () {
        showDeltas(E.sneakCancel(state));
        autosave();
        render();
      };
      return;
    }
    var patrol = !s.out && E.patrolHere(s) ? _T('<p class="note">🔦 地圖上的黃色扇形是主管的視線。室友有時會拜託你偷偷送東西，那時就要躲著走。</p>') : '';
    setDialog(
      '<div class="hint">' + head1 + lock + near + (full ? note + patrol : compact) + '</div>' +
      foot('<div class="row-btns">' + (s.out ? _T('<button class="btn sm" id="btn-auto">照常過（自動安排）</button>') : '') +
        '<button class="btn sm" id="btn-skip">' + (s.out ? _T('提早休息') : _T('照表操課')) + '</button></div>')
    );
    if ($('btn-auto')) $('btn-auto').onclick = function () {
      confirmBox(_T('剩下的 ') + left + _T(' 個行動自動安排：累了就睡、悶了就運動，其他時間打工、寫企劃（不開台，免得翻車）。'), _T('照常過'), function () {
        autoOut();
        autosave();
        ui.dialog = { type: 'night' };
        render();
      });
    };
    $('btn-skip').onclick = function () {
      var msg = s.out ? _T('剩下的 ') + left + _T(' 個行動會作廢，直接進入這個月的事件。')
        : _T('剩下的 ') + left + _T(' 個時段照作息走：上工就作業、放封就散步、晚上就睡覺。');
      confirmBox(msg, s.out ? _T('休息') : _T('照表操課'), function () {
        E.skipRest(state);
        autosave();
        ui.dialog = { type: 'night' };
        render();
      });
    };
  }

  /* 出獄後的「照常過」：不開台（翻車風險留給玩家自己決定） */
  function autoOut() {
    var s = state, guard = 0, rot = ['job', 'plan', 'job', 'sleep'];
    while (s.phase === 'plan' && guard++ < 8) {
      var id = s.stats.stamina < 35 ? 'sleep' : s.stats.mood < 35 ? 'gym' : rot[s.actions.length % rot.length];
      var r = E.doAction(s, { id: id });
      if (!r.ok) r = E.doAction(s, { id: 'sleep' });
      if (!r.ok) { E.skipRest(s); break; }
    }
  }

  /* ───── 潛行任務 ───── */
  /* 這個時段能不能聊天（嚴管上午、下午不能） */
  function canTalkNow() {
    if (!state || state.out) return true;
    var sl = E.slotNow(state);
    return !sl || sl.acts.indexOf('talk') >= 0;
  }
  function renderMateAsk(id) {
    var c = D.characters[id];
    setDialog(head(id, c.name, _T('室友')) +
      '<div class="ev-text"><p>「' + esc(pick(c.barks || ['……'])) + _T('」</p><p>他左右看了看，壓低聲音：「欸，幫我一個忙……」</p></div>') +
      foot(_T('<div class="row-btns"><button class="btn" id="btn-no">算了</button>') + (canTalkNow() ? _T('<button class="btn" id="btn-talk">打屁</button>') : '') +
      _T('<button class="btn primary" id="btn-ask">📦 聽他說</button></div>')));
    $('btn-no').onclick = function () { ui.dialog = null; render(); };
    if ($('btn-talk')) $('btn-talk').onclick = function () {
      ui.dialog = { type: 'confirm', act: { id: 'talk', target: id }, who: id, title: _T('跟') + c.name + _T('打屁'), text: '「' + pick(c.barks || ['……']) + '」' + relNote(id) };
      render();
    };
    $('btn-ask').onclick = function () { ui.dialog = { type: 'sneakAsk', id: id }; render(); };
  }
  function renderSneakAsk(id) {
    var o = E.sneakOffer(state, id);
    var tip = o ? tipHtml('sneak', 'ask:' + state.month + ':' + state.actions.length) : '';
    if (!o) { ui.dialog = null; render(); return; }
    var k = D.stealth.kinds[o.kind], to = D.characters[o.to].name, from = D.characters[o.from].name;
    var fx = function (src) {
      var d = {};
      Object.keys(src).forEach(function (key) {
        if (key !== 'aff') { d[key] = src[key]; return; }
        d.aff = {};
        Object.keys(src.aff).forEach(function (m) { d.aff[m === '@from' ? o.from : m === '@to' ? o.to : m] = src.aff[m]; });
      });
      return d;
    };
    setDialog(head(id, k.icon + ' ' + k.name, from + _T('有事拜託你')) + tip +
      '<div class="ev-text">' + paras(k.ask.replace(/\{to\}/g, to).replace(/\{from\}/g, from)) + '</div>' +
      _T('<p class="sub">送到了：</p>') + fmtDeltas(fx(k.ok)) + _T('<p class="sub">被主管抓到：</p>') + fmtDeltas(fx(k.fail)) +
      _T('<p class="note">接下後，在地圖上走到 <b>') + esc(to) + _T('</b>（頭上有 📦）旁邊按「互動」交貨。主管的<b>黃色扇形</b>是視線，會被牆壁、工作台擋住；待在視線裡頭上的量表會變滿，滿了就被抓。交貨或被抓都會用掉這個時段。</p>') +
      foot(_T('<div class="row-btns"><button class="btn" id="btn-no">不方便</button><button class="btn primary" id="btn-yes">🤫 接下</button></div>')), true);
    $('btn-no').onclick = function () { ui.dialog = null; render(); };
    $('btn-yes').onclick = function () {
      E.sneakStart(state, id);
      autosave();
      ui.dialog = null;
      render();
      toast(_T('📦 把東西交給') + to + _T('，別被主管看到！'));
    };
  }
  function renderSneakEnd(dg) {
    var k = dg.info.def;
    setDialog(head(dg.ok ? dg.info.to : 'guard', dg.ok ? k.icon + _T(' 送到了！') : _T('🚨 被抓到了'), k.name) +
      '<div class="ev-text">' + paras(dg.ok ? dg.info.okText : dg.info.failText) + '</div>' + fmtDeltas(dg.deltas) +
      foot(_T('<div class="row-btns"><button class="btn primary" id="btn-ok">好</button></div>')));
    $('btn-ok').onclick = function () { ui.dialog = dg.monthDone ? { type: 'night' } : null; render(); };
  }
  function sneakHint(s) {
    var info = E.sneakInfo(s);
    return '<div class="sneak-box"><b>' + info.def.icon + ' ' + esc(info.def.name) + _T('：把') + esc(info.def.item) + _T('交給 ') + esc(D.characters[info.to].name) + '</b>' +
      _T('<small>走到他旁邊按「互動」。避開主管的黃色視線，可以躲在工作台、牆壁或菜圃後面；被看到時頭上的量表會變滿。</small></div>');
  }

  /* ───── 黑市 ───── */
  function renderBroker(id) {
    var c = D.characters[id], s = state;
    setDialog(head(id, c.name, _T('這間監所的中間人')) +
      '<div class="ev-text"><p>「' + esc(pick(c.barks || ['……'])) + _T('」</p><p>他壓低聲音：「要聊天，還是要<b>做生意</b>？」</p></div>') +
      _T('<p class="note">🍜 泡麵 ') + (s.items.noodle || 0) + _T(' 包・👂 風聲 ') + (s.heat || 0) + (s.debt ? _T('・💸 欠 ') + s.debt.amt + _T(' 包（第 ') + s.debt.due + _T(' 月底前）') : '') + '</p>' +
      foot(_T('<div class="row-btns"><button class="btn" id="btn-no">算了</button>') + (canTalkNow() ? _T('<button class="btn" id="btn-talk">打屁</button>') : '') +
      (E.sneakOffer(s, id) ? _T('<button class="btn" id="btn-sneak">📦 他要你送貨</button>') : '') +
      _T('<button class="btn primary" id="btn-deal">🤫 私下交易</button></div>')));
    if ($('btn-sneak')) $('btn-sneak').onclick = function () { ui.dialog = { type: 'sneakAsk', id: id }; render(); };
    $('btn-no').onclick = function () { ui.dialog = null; render(); };
    if ($('btn-talk')) $('btn-talk').onclick = function () {
      ui.dialog = { type: 'confirm', act: { id: 'talk', target: id }, who: id, title: _T('跟') + c.name + _T('打屁'), text: '「' + pick(c.barks || ['……']) + '」' + relNote(id) };
      render();
    };
    $('btn-deal').onclick = function () { openMarket(id); };
  }

  /* 交易完的一句話：資料有 result 就用，沒有就從這裡挑 */
  var DEAL_QUIPS = {
    buy: [_T('{broker}把東西塞進你袖子，動作熟練得像在變魔術。'), _T('一手交麵、一手交貨。全程沒人講話，像在拍默劇。'),
      _T('{broker}眨了眨眼：「我們沒見過面。」你們明明每天見面。'), _T('東西到手。你突然理解為什麼大家說泡麵比錢好用。')],
    job: [_T('工作完成。{broker}數泡麵的速度，比你以前數抖內還快。'), _T('你賺到泡麵了。媽媽要是知道，大概會說「至少有在工作」。'),
      _T('{broker}拍拍你的肩：「很好，你很有這一行的天分。」你不確定這是稱讚。')],
    loan: [_T('{broker}在小本子上畫了一筆。那本子比主管的筆記本還可怕。'), _T('帳記好了。{broker}笑得很和善，和善得讓人背脊發涼。'),
      _T('「友情價。」{broker}說。你開始懷疑你們的友情值多少包。')]
  };
  function dealLine(dealId) {
    var of = (D.market.offers || []).filter(function (x) { return x.id === dealId; })[0];
    if (!of) return '';
    var t = of.result || pick(DEAL_QUIPS[of.group] || DEAL_QUIPS.buy);
    return E.fill ? E.fill(state, t) : t;
  }
  function renderDealDone(dg) {
    var of = (D.market.offers || []).filter(function (x) { return x.id === dg.deal; })[0] || { icon: '🤫', name: _T('私下交易') };
    setDialog(head(dg.who, of.icon + ' ' + of.name, _T('私下交易成交')) +
      '<div class="ev-text">' + paras(dg.line) + '</div>' + fmtDeltas(dg.deltas) +
      _T('<p class="note">👂 風聲現在 ') + (state.heat || 0) + (state.heat >= E.CFG.RAID_MIN ? _T('，<span class="bad">小心被搜房</span>') : '') + '</p>' +
      foot(_T('<div class="row-btns"><button class="btn primary" id="btn-ok">好</button></div>')));
    $('btn-ok').onclick = function () { ui.dialog = dg.monthDone ? { type: 'night' } : null; render(); };
  }

  function openMarket(id) {
    var s = state, M = D.market, c = D.characters[id];
    var ok = {};
    E.marketOffers(s).forEach(function (x) { ok[x.id] = x; });
    var slot = E.slotNow(s);
    var extra = slot && (slot.talkRisk || slot.dealRisk) ? (slot.talkRisk || slot.dealRisk) : 0;
    var html = Object.keys(M.groups).map(function (g) {
      var rows = M.offers.filter(function (of) { return of.group === g; }).map(function (of) {
        var st = ok[of.id];
        var n = of.loan === 'repay' ? (s.debt ? -s.debt.amt : 0) : of.noodle;
        var cost = n ? (n > 0 ? '<span class="good">🍜 +' + n + '</span>' : '<span class="bad">🍜 ' + n + '</span>') : '';
        return '<button class="choice pick" data-offer="' + of.id + '"' + (st.ok ? '' : ' disabled') + '><b>' + of.icon + ' ' + esc(of.name) + '</b> ' + cost +
          ' <span class="note">👂 +' + (of.heat + extra) + '</span>' + fmtDeltas(of.fx) +
          '<small class="lock">' + esc(st.ok ? of.desc : '🔒 ' + st.reason) + '</small></button>';
      }).join('');
      return '<h3>' + esc(M.groups[g]) + '</h3><div class="choices">' + rows + '</div>';
    }).join('');
    openModal(_T('<h2>🤫 跟') + esc(c.name) + _T('私下交易</h2>') + tipHtml('market', 'mk:' + s.month + ':' + s.actions.length) +
      _T('<p>🍜 泡麵 <b>') + (s.items.noodle || 0) + _T('</b> 包・👂 風聲 <b>') + (s.heat || 0) + '</b>' + (s.debt ? _T('・💸 欠 ') + s.debt.amt + _T(' 包（第 ') + s.debt.due + _T(' 月底前還）') : '') + '</p>' +
      _T('<p class="note">每筆交易用掉這個時段，也會讓風聲變大：風聲越大越容易被記違規，到 ') + E.CFG.RAID_MIN + _T(' 以上可能被搜房。風聲每月自然少 ') + E.CFG.HEAT_DECAY + '。' +
      (extra ? _T('作業時間交易比較容易被看到，風聲多 +') + extra + '。' : '') + _T('泡麵可以在合作社用') + L.money + _T('買。</p>') + html, function (box) {
      each(box, '[data-offer]', function (b) {
        b.onclick = function () {
          closeModal();
          commitAction({ id: 'deal', target: id, deal: b.dataset.offer });
        };
      });
    });
  }

  /* ───── 嘴砲對決 ───── */
  function dbar(label, v, max, cls) {
    return '<div class="dbar ' + cls + '"><span>' + label + '</span><span class="bar"><span class="fill" style="width:' +
      Math.round(v * 100 / max) + '%"></span></span><b>' + v + '</b></div>';
  }
  /* 這回合發生的事分兩塊：上面是「你出招」（打到對方），下面是「他回嘴」（打到你），不會混在一起 */
  function duelMoveText(r) {
    var c = D.duelCards[r.card];
    var cls = r.mul === 0 ? 'bad' : r.mul >= 1.5 ? 'good' : r.mul < 1 ? 'note' : '';
    var t = c.icon + '「' + esc(c.name) + '」→ <b class="' + cls + '">' + r.label + '</b>';
    var fx = [];
    if (r.dmg) fx.push(_T('<span class="good">對方氣勢 −') + r.dmg + '</span>');
    if (r.heal) fx.push(_T('<span class="good">你的冷靜 +') + r.heal + '</span>');
    if (r.backfire) fx.push(_T('<span class="bad">被反嗆，你的冷靜 −') + r.backfire + '</span>');
    if (r.risk) fx.push(_T('<span class="bad">對主管耍賤，違規機率 +') + r.risk + '%</span>');
    var out = _T('<div class="dmove me"><b class="dmove-h">🗡 你出招</b><p>') + t + '</p>' + (fx.length ? '<p>' + fx.join('・') + '</p>' : '') + '</div>';
    var them = '';
    if (r.rage) them += '<p class="bad">' + esc(r.rage) + '</p>';
    if (r.blocked) them += _T('<p class="good">被你帶偏，這回合沒回嘴。</p>');
    else if (r.atk) them += _T('<p><span class="bad">你的冷靜 −') + r.atk + '</span></p>';
    if (them) out += _T('<div class="dmove them"><b class="dmove-h">💢 他回嘴</b>') + them + '</div>';
    return out;
  }
  function renderDuel() {
    var d = state.duel, o = D.duelOpponents[d.opp], st = D.duelStances[d.stance], last = ui.duelLast;
    // 前 3 場對決幫新手標出：⭐ 打中弱點、✖ 會反效果；之後只看態度提示自己判斷
    var coach = (state.counts.duels || 0) <= 3 || !!o.boss; // 假釋魔王是最後一戰：一直給提示，輸贏看紀錄和出牌
    var cards = d.hand.map(function (id, i) {
      var c = D.duelCards[id], pw = E.cardPower(state, id), tired = E.duelRepeat(state, id);
      var mul = coach && E.duelMul ? E.duelMul(state, id) : 1;
      var mark = !coach || c.block ? '' : mul >= 1.5 ? 'hit' : mul === 0 ? 'miss' : '';
      return '<button class="dcard' + (tired ? ' tired' : '') + (mark ? ' ' + mark : '') + '" data-card="' + i + '"><span class="key">' + (i + 1) + '</span>' +
        (mark ? '<span class="dmark">' + (mark === 'hit' ? '⭐' : '✖') + '</span>' : '') + '<b>' + c.icon + ' ' + esc(c.name) + '</b>' +
        '<small>' + (c.block ? _T('擋一句・換態度') : _T('力量 ') + pw + (c.heal ? _T('・回冷靜') : '') + (tired ? _T('・剛講過，減半') : '')) + '</small></button>';
    }).join('');
    var ow = E.duelWho(state, o), oname = o.who === '@broker' ? D.characters[ow].name : o.name;
    setDialog(head(ow, oname, _T('🗯 嘴砲對決・第 ') + d.round + '/' + d.rounds + _T(' 回合') + (o.boss ? _T('・最終魔王') : '')) +
      '<div class="duel-bars">' + dbar(_T('對方氣勢'), d.hp, d.hpMax, 'hp') + dbar(_T('你的冷靜'), d.cool, d.coolMax, 'cool') + '</div>' +
      (last ? '<div class="duel-log">' + duelMoveText(last) + '</div>' : '<div class="ev-text">' + paras(E.fill(state, o.intro)) + '</div>') +
      '<div class="stance"><b>' + st.icon + _T(' 他現在：') + esc(st.name) + '</b>' + (last && last.line ? ' <i>' + esc(last.line) + '</i>' : '') +
      '<small>' + esc(st.hint) + '</small></div>' +
      (d.round === 1 ? tipHtml('duel', 'duel:' + state.month + ':' + d.opp) +
        _T('<p class="note">挑一張牌打出去。打中他現在的弱點會加倍；打錯會沒效，甚至反效果。氣勢歸零你贏；冷靜歸零或回合用完你輸。') +
        (o.repeatMul != null ? _T('<br>⚠ 委員會聽過太多陳述：<b>連續兩次打同一種牌，效果減半</b>，要換著講。') : '') + '</p>' : '') +
      foot((coach && d.round === 1 ? _T('<p class="note dcoach">新手提示：⭐＝打中弱點、✖＝會反效果（前 3 場才有）</p>') : '') +
        '<div class="dcards">' + cards + '</div>'), true, true);
    each($('dialog'), '[data-card]', function (b) {
      b.onclick = function () {
        var r = E.duelPlay(state, +b.dataset.card);
        autosave();
        if (r.done) { ui.duelLast = null; ui.dialog = { type: 'duelEnd', r: r }; }
        else ui.duelLast = r;
        render();
      };
    });
  }
  function renderDuelEnd(r) {
    var why = r.win ? '' : r.why === 'time' ? _T('時間到，對方不想再聽了。') : _T('你的冷靜先用完了。');
    setDialog(head(r.who, r.title, _T('嘴砲對決結果')) +
      '<div class="duel-log">' + duelMoveText(r) + '</div>' +
      '<p class="big ' + (r.win ? 'good' : 'bad') + '">' + (r.win ? _T('🏆 對決勝利！') : _T('💥 對決落敗')) + '</p>' +
      (why ? '<p class="note">' + why + '</p>' : '') +
      '<div class="ev-text">' + paras(r.result) + '</div>' + fmtDeltas(r.deltas) +
      foot(_T('<button class="btn primary wide" id="btn-ok">繼續</button>')), true);
    $('btn-ok').onclick = function () {
      ui.dialog = null;
      refreshWorld();
      render();
      showDeltas(r.deltas);
    };
  }
  /* 事件中途移監（外役監遴選通過）時換地圖 */
  function refreshWorld() {
    if (!world || !state) return;
    var kind = state.out ? 'out' : 'in:' + (state.prison || 'main');
    if (kind === worldKind) return;
    ensureWorld();
    world.setWorkshop(E.workshopOf(state));
    world.start();
    world.resize();
    syncArea(true);
    world.resetPlayer();
    if (!state.out) toast(_T('移監到') + E.prisonOf(state).name);
  }

  /* ───── 快轉：平淡的月份 ───── */
  function policyLine() {
    var p = D.policies[state.ff.policy] || D.policies.steady;
    return _T('<p>作息方針：<b>') + p.icon + ' ' + esc(p.name) + '</b><br><small class="note">' + esc(p.desc) + '</small></p>';
  }
  /* 快轉前估計每月違規率：現在的風險＋方針裡排了幾次聊天 */
  function quietRisk(s) {
    if (!E.violationChance) return '';
    var pol = D.policies[s.ff.policy] || {}, talks = 0;
    Object.keys(pol.slots || {}).forEach(function (k) { if ((pol.slots[k] || [])[0] === 'talk') talks++; });
    var calmCut = s.ff.policy === 'social' ? 0 : s.stats.mouth * E.CFG.RISK_PER_MOUTH * (1 - (E.CFG.FF_CALM_MOUTH || 1));
    var vc = Math.round(Math.min(E.CFG.RISK_MAX, Math.max(0, E.violationChance(s) - calmCut) + talks * E.CFG.RISK_PER_TALK));
    if (vc < 15) return '';
    var top = riskParts(s)[0];
    var why = talks * E.CFG.RISK_PER_TALK > (top ? top.v : 0) ? _T('這個方針聊天聊很多') : top ? top.t.split('：')[0] : '';
    return _T('<p class="warn-line">⚠ 這段每月約 ') + vc + _T('% 會被記違規') + (why ? _T('（最大原因：') + esc(why) + '）' : '') + '</p>';
  }
  function renderQuiet() {
    var s = state;
    setDialog(head('sys', _T('平淡的一個月'), _T('第 ') + s.month + _T(' 月')) + tipHtml('quiet', 'q:' + s.month) +
      _T('<div class="ev-text"><p>這個月看起來沒什麼特別的事。可以照作息方針一路快轉到下一個「關鍵月份」，也可以自己過（自己過的話這個月不會有事件）。</p></div>') +
      policyLine() + quietRisk(s) +
      foot(_T('<div class="row-btns"><button class="btn" id="btn-pol">換方針</button><button class="btn" id="btn-manual">自己過這個月</button></div>') +
      _T('<button class="btn primary wide" id="btn-ff">⏩ 快轉到下一個關鍵月份</button>')), true);
    $('btn-pol').onclick = openPolicy;
    $('btn-manual').onclick = function () { ui.manual = s.month; render(); };
    $('btn-ff').onclick = function () {
      var wasOut = !!state.out, wasPrison = state.prison;
      var res = E.fastForward(state);
      if (!res) { render(); return; }
      autosave();
      worldAfterMonth(wasOut, wasPrison);
      ui.dialog = { type: 'ff', res: res };
      render();
    };
  }

  function achName(id) {
    var a = D.achievements.filter(function (x) { return x.id === id; })[0];
    return a ? a.name : '';
  }
  /* 升級跟同名成就（例如「升上第三級」）只留一行：成就那塊會寫 */
  function promoDup(r) {
    var t = _T('升上') + E.GRADE_NAME[r.grade];
    return (r.newAch || []).some(function (id) { return achName(id) === t; });
  }
  function ffLine(r) {
    var parts = [];
    if (r.promoted && !promoDup(r)) parts.push(_T('<span class="good">🎉 升上') + E.GRADE_NAME[r.grade] + '</span>');
    if (r.violation) parts.push(_T('<span class="bad">⚠ 違規：') + esc(r.violation) + (r.violWhy ? '（' + esc(r.violWhy) + '）' : '') + '</span>');
    if (r.reduced) parts.push(_T('⏳ 縮刑 ') + r.reduced + _T(' 天'));
    if (r.transfer) parts.push('<span class="' + (r.transfer === 'back' ? 'good' : 'bad') + _T('">📦 下個月移監：') + esc(E.REASON_NAME[r.transfer] || r.transfer) + '</span>');
    if (r.sick) parts.push(_T('<span class="bad">🚑 撐不住，要進病舍</span>'));
    if (r.promoted && promoDup(r)) parts.push(_T('<span class="good">🎉 升級（見上方成就）</span>'));
    return _T('<li><b>第 ') + r.month + _T(' 月</b>：賺 ') + r.earned + _T(' 元') + (parts.length ? '・' + parts.join('・') : _T('・平安無事')) + '</li>';
  }
  /* 體力、心情快見底時的紅字警告 */
  function lowWarn() {
    var out = '';
    if (state.out) return out;
    if (state.stats.stamina < 30) out += _T('<p class="warn-line">⚠ 體力剩 ') + state.stats.stamina + _T('，再操下去要住病舍</p>');
    if (state.stats.mood < 30) out += _T('<p class="warn-line">⚠ 心情剩 ') + state.stats.mood + _T('，再悶下去要住病舍</p>');
    if (out) out += _T('<p class="note">可以換成「養生保命」方針，或這個月自己安排休息。</p>');
    // 被遺忘的人：玩的時候就先提醒，不要到結局才知道
    var E2 = E.CFG || {};
    if (state.month >= 12 && state.stats.fans <= (E2.FORGOT_FANS || 25) + 5 && (state.counts.letters || 0) <= (E2.FORGOT_LETTERS || 3) && !state.flags.mom_good)
      out += _T('<p class="warn-line">⚠ 外面快忘記你了：粉絲 ') + state.stats.fans + _T('、只寫過 ') + (state.counts.letters || 0) + _T(' 封信。寫信或寫企劃，出去才有人等你。</p>');
    return out;
  }
  function achBlock(list) {
    if (!list.length) return '';
    return _T('<div class="ach-box"><b>🏆 解鎖 ') + list.length + _T(' 個成就</b><div class="ach-names">') + list.map(function (x) {
      return '<span>' + esc(achName(x.id)) + (x.m ? _T('<small>第 ') + x.m + _T(' 月</small>') : '') + '</span>';
    }).join('') + '</div></div>';
  }
  function renderFF(res) {
    var ach = [], achL = [];
    res.reports.forEach(function (r) {
      ach = ach.concat(r.newAch || []);
      (r.newAch || []).forEach(function (id) { if (achName(id)) achL.push({ id: id, m: r.month }); });
    });
    if (ach.length && !res._metaSaved) { S.unlockAchievements(ach); res._metaSaved = true; }
    var range = res.reports.length > 1 ? _T('第 ') + res.from + '～' + res.to + _T(' 月') : _T('第 ') + res.from + _T(' 月');
    var next = state.out ? _T('出獄了！接下來是復出的日子。') : _T('第 ') + state.month + _T(' 月有事要發生了。');
    setDialog(head('sys', _T('快轉 ') + res.reports.length + _T(' 個月'), range + _T('・照「') + (D.policies[state.ff.policy] || {}).name + _T('」過日子')) +
      achBlock(achL) +
      (res.stopReason ? '<p class="note warn">⚠ ' + esc(res.stopReason) + '</p>' : '') + lowWarn() +
      '<ul class="ff-list">' + res.reports.map(ffLine).join('') + '</ul>' +
      _T('<p class="sub">這段期間總共：</p>') + fmtDeltas(res.deltas) +
      '<p class="big">' + next + '</p>' +
      foot(_T('<button class="btn primary wide" id="btn-ok">繼續</button>')), true);
    $('btn-ok').onclick = function () {
      ui.dialog = null;
      render();
      if (state.phase === 'plan') toast(_T('第 ') + state.month + _T(' 月・關鍵月份'));
    };
  }

  function openPolicy() {
    var cur = state.ff.policy;
    var rows = Object.keys(D.policies).map(function (id) {
      var p = D.policies[id];
      return '<button class="choice pick' + (id === cur ? ' on' : '') + '" data-pol="' + id + '"><b>' + p.icon + ' ' + esc(p.name) + '</b>' +
        (id === cur ? _T('（目前）') : '') + '<small class="lock">' + esc(p.desc) + '</small></button>';
    }).join('');
    openModal(_T('<h2>作息方針</h2><p class="note">快轉的月份照這個方針過日子。體力或心情太低時會自動先休息。</p><div class="choices">') + rows + '</div>', function (box) {
      each(box, '[data-pol]', function (b) {
        b.onclick = function () {
          E.setPolicy(state, b.dataset.pol);
          autosave();
          closeModal();
          render();
          toast(_T('方針改成「') + D.policies[b.dataset.pol].name + '」');
        };
      });
    });
  }

  /* ───── 開局特質 ───── */
  function chooseTrait(onPick) {
    var m = S.meta();
    var ids = E.offerTraits(m);
    var locked = D.traits.filter(function (t) { return !E.traitUnlocked(t, m); }).length;
    var cards = ids.map(function (id) {
      var t = D.traits.filter(function (x) { return x.id === id; })[0];
      return '<button class="choice pick" data-trait="' + id + '"><b>' + esc(t.name) + '</b><small class="lock">' + esc(t.desc) + '</small></button>';
    }).join('');
    var DEF = G.I18N ? G.I18N.defaultName() : E.DEFAULT_NAME;
    var last = (S.lastName && S.lastName()) || E.DEFAULT_NAME;
    if (last === E.DEFAULT_NAME) last = DEF;
    openModal(_T('<h2>這一局的你</h2><p class="trait-intro">法官敲槌：') + E.CFG.TOTAL_MONTHS + _T(' 個月。前電競世界冠軍、嘴砲實況主，今天起是受刑人。</p>') +
      _T('<label class="name-row">你的名字（實況 ID）<input id="pname" maxlength="8" autocomplete="off" value="') + esc(last) + '"></label>' +
      _T('<p class="trait-intro">在進去之前，你是什麼樣的人？</p>') +
      _T('<p class="note">從 3 張特質挑 1 張（點一下選，再按「入監」），整局有效。</p><div class="choices">') + cards + '</div>' +
      (locked ? _T('<p class="note">還有 ') + locked + _T(' 張特質沒解鎖：拿到特定結局或成就就會開放（看結局圖鑑）。</p>') : '') +
      _T('<div class="dlg-foot"><button class="btn primary wide" id="btn-enter" disabled>先選一張特質</button></div>'), function (box) {
      var picked = null, go = $('btn-enter');
      each(box, '[data-trait]', function (b) {
        b.onclick = function () {
          picked = b.dataset.trait;
          each(box, '[data-trait]', function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          go.disabled = false;
          go.textContent = _T('🔒 入監（') + b.querySelector('b').textContent + '）';
        };
      });
      go.onclick = function () {
        if (!picked) return;
        var nm = E.cleanName($('pname') ? $('pname').value : '');
        if (nm === DEF) nm = E.DEFAULT_NAME; // 沒改預設名字：存成內部的預設值，換語言也會跟著換
        if (S.lastName) S.lastName(nm);
        closeModal(); onPick(picked, nm);
      };
    });
  }
  /* 這局開始前已經解鎖的特質（結局畫面拿來比對「這局解鎖了什麼」） */
  function unlockedTraits(m) {
    return (D.traits || []).filter(function (t) { return E.traitUnlocked(t, m); }).map(function (t) { return t.id; });
  }
  function newRun() {
    chooseTrait(function (tid, nm) {
      var before = unlockedTraits(S.meta());
      S.countRun();
      var s = E.newState(null, { trait: tid, name: nm });
      s.uiTraits0 = before;
      startGame(s);
    });
  }

  var OUT_BARKS = {
    ken: [_T('這個有流量！'), _T('下一支影片標題我想好了，你聽聽看。'), _T('墨鏡？這是我的工作服。')],
    mom: [_T('有沒有吃飯？'), _T('鄰居問我你在做什麼，我說你在「創業」。'), _T('不要熬夜直播啦。')],
    fan: [_T('我第一個抖內！說到做到！'), _T('我把你的回信裱框了。'), _T('你要加油，我會一直在。')]
  };
  function relNote(id) {
    var r = (D.relations || {})[id];
    if (!r) return '';
    var nm = function (a) { return a.map(function (m) { return D.characters[m].name; }).join('、'); };
    return '\n' + (r.allies.length ? _T('（他的朋友：') + nm(r.allies) + _T('，好感會一起小加）') : '') +
      (r.enemies.length ? _T('（他的死對頭：') + nm(r.enemies) + _T('，好感會小扣）') : '');
  }

  /* 地圖互動 */
  function onInteract(t) {
    if (!state || busy()) return; // busy() 也包含快轉視窗正在顯示
    if (state.sneak && !state.out) {
      if (t.kind === 'npc' && t.id === state.sneak.to) return sneakFinish(true);
      toast(_T('身上有東西，先交給') + D.characters[state.sneak.to].name + _T('，或按「放棄」'));
      return;
    }
    if (t.kind === 'npc' && !state.out && state.mates[t.id] && E.sneakOffer(state, t.id) && t.id !== E.brokerOf(state)) {
      ui.dialog = { type: 'mate', id: t.id };
      render();
      return;
    }
    if (t.kind === 'npc') {
      var c = D.characters[t.id];
      if (state.out && D.outTalk[t.id]) {
        ui.dialog = { type: 'confirm', act: { id: 'talk', target: t.id }, who: t.id, title: _T('找') + c.name + _T('聊聊'),
          text: '「' + pick(OUT_BARKS[t.id] || ['……']) + '」' };
      } else if (!state.out && state.mates[t.id] && t.id === E.brokerOf(state) && E.slotNow(state) && E.slotNow(state).acts.indexOf('deal') >= 0) {
        ui.dialog = { type: 'broker', id: t.id };
      } else if (!state.out && state.mates[t.id] && !canTalkNow()) {
        ui.dialog = { type: 'info', who: t.id, title: c.name, text: '「' + pick(c.barks || ['……']) + '」\n（' + E.slotNow(state).name + _T('不准聊天，他只敢用眼神跟你打招呼。）') };
      } else if (!state.out && state.mates[t.id]) {
        ui.dialog = { type: 'confirm', act: { id: 'talk', target: t.id }, who: t.id, title: _T('跟') + c.name + _T('打屁'),
          text: '「' + pick(c.barks || ['……']) + '」' + relNote(t.id) };
      } else {
        ui.dialog = { type: 'info', who: t.id, title: c.name, text: '「' + pick(c.barks || ['……']) + '」' };
      }
    } else {
      var p = t.prop;
      if (p.shop) { openShop(); return; }
      if (p.info) {
        ui.dialog = { type: 'info', who: 'sys', title: p.label, text: (curMap().infos || {})[p.info] || '' };
      } else if (p.act) {
        var a = E.actionsOf(state)[p.act];
        if (!a) return;
        var title = a.icon + ' ' + a.name;
        if (p.act === 'work' && !state.out) title = a.icon + ' ' + workName(state);
        if (p.act === 'stream') title += _T('（翻車機率約 ') + Math.round(E.scandalChance(state) + 3) + _T('%／月）');
        ui.dialog = { type: 'confirm', act: { id: p.act }, who: 'ayi', title: title, text: a.hint };
      }
    }
    render();
  }

  /* 真正執行行動（小遊戲結束後也走這裡） */
  function commitAction(act) {
    var r = E.doAction(state, act);
    if (!r.ok) { toast(r.reason); ui.dialog = null; render(); return; }
    autosave();
    if (act.id === 'deal') {
      ui.dialog = { type: 'dealDone', deal: act.deal, who: act.target, deltas: r.deltas, monthDone: r.monthDone, line: dealLine(act.deal) };
      render();
      showDeltas(r.deltas);
      return;
    }
    ui.dialog = r.monthDone ? { type: 'night' } : null;
    // 出獄後第一次開台：聊天室洗版小劇場（復出的爽點）
    if (act.id === 'stream' && state.counts.streams === 1) ui.dialog = { type: 'info', who: 'fan', title: _T('📺 復出第一場直播'), text: firstStreamText(state), next: ui.dialog };
    render();
    showDeltas(r.deltas);
    if (act.perf) toast(_T('表現') + D.minigames.label[act.perf] + '！');
  }

  /* 結局分享：手機用系統分享，電腦就複製到剪貼簿 */
  function shareEnding(s, e) {
    var txt = _T('我在《蹲好蹲滿》用「') + E.fill(s, '{name}') + _T('」在第 ') + (s.out && s.out.from ? s.out.from : s.month) + _T(' 個月走出大門，拿到結局「') + e.name + '」：' + e.desc +
      _T('（違規 ') + s.violations + _T(' 次、粉絲 ') + s.stats.fans + '）' + (location.protocol.indexOf('http') === 0 ? '\n' + location.origin + location.pathname : '');
    if (navigator.share) { navigator.share({ title: _T('蹲好蹲滿'), text: txt }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast(_T('已複製，可以貼給朋友了')); }, function () { toast(txt); });
    else toast(txt);
  }
  function firstStreamText(s) {
    var nm = E.fill(s, '{name}'), fans = s.stats.fans;
    return _T('你按下「開始直播」。鏡頭的小紅燈亮起來，跟監所走廊的監視器一模一樣。\n') +
      _T('💬 老粉_2019：「') + nm + _T('！！！真的是你」\n') +
      _T('💬 路過的：「這誰」\n') +
      _T('💬 呵：「坐過牢的也能開台喔？」\n') +
      _T('💬 老粉_2019：「樓上閉嘴，人家蹲滿了好嗎」\n') +
      _T('💬 匿名觀眾：「所以裡面的泡麵好吃嗎」\n') +
      (fans >= 50 ? _T('同時在線數字一直跳，Ken 哥在鏡頭外比了一個「破紀錄」的手勢。') : fans >= 20 ? _T('同時在線不算多，但每一個留言你都看得完。') : _T('同時在線 7 人。其中一個是 Ken 哥，一個是你媽。')) +
      _T('\n你深吸一口氣：「大家好，我回來了。」');
  }

  var NIGHT_IN = [
    _T('21:00 點名。主管數到你的時候頓了一下，大概在想你本人比實況上矮。'),
    _T('鐵門關上。隔壁床的打呼準時開播，比你以前的實況還穩定。'),
    _T('日光燈熄了。你在黑暗中復盤今天，發現今天沒什麼好復盤。'),
    _T('熄燈。有人在被窩裡偷吃泡麵，香味是今晚唯一的娛樂。'),
    _T('點名、就寢。天花板上的水漬，今天看起來像世界地圖。'),
    _T('以前凌晨四點才下播，現在九點就要睡。你的肝很感動。'),
    _T('鐵門的聲音你已經聽得出來是哪一位主管值班。這不是好技能。'),
    _T('晚安。明天會跟今天長得一模一樣，這就是這裡的安全感。'),
    _T('熄燈後，舍房開始了每晚的節目：誰的腳比較臭辯論大賽。'),
    _T('你躺平。棉被有一股國中宿營的味道，只是這次營期四年。')
  ];
  var NIGHT_OUT = [
    _T('城市的燈還亮著。你躺回床上，手機比牢房的燈還亮。'),
    _T('你關掉直播，聊天室最後一句是「晚安阿椅」。你截圖了。'),
    _T('外面的夜晚好吵。你有點想念 21:00 那聲鐵門。'),
    _T('你習慣性地等點名，等了十分鐘才想起來沒人會來數你。'),
    _T('冰箱裡有東西可以吃，不用泡麵換。你感動到睡不著。')
  ];
  function renderUiDialog(dg) {
    if (dg.type === 'info') {
      setDialog(head(dg.who, dg.title) + '<div class="ev-text">' + paras(dg.text) + '</div>' +
        foot(_T('<div class="row-btns"><button class="btn primary" id="btn-ok">好</button></div>')));
      $('btn-ok').onclick = function () { ui.dialog = null; render(); };
      return;
    }
    if (dg.type === 'confirm') {
      var can = E.canDoAction(state, dg.act.id, dg.act.target);
      var preview = fmtDeltas(E.actionFx(state, dg.act));
      var mg = G.Minigames && E.minigameFor(state, dg.act.id);
      if (mg && !G.Minigames.has(mg)) mg = null;
      setDialog(head(dg.who, dg.title, _T('用掉 1 個時段（') + slotName(state.actions.length) + '）') +
        '<div class="ev-text">' + paras(dg.text) + _T('</div><p class="sub">一般效果：</p>') + preview +
        (softNote(state, E.actionFx(state, dg.act)) ? '<p class="note">📉 ' + softNote(state, E.actionFx(state, dg.act)) + '</p>' : '') +
        (mg ? _T('<p class="note">🎮 有小遊戲（15～30 秒）：表現好會加成，表現差會打折，也可以跳過。</p>') : '') +
        (can.ok ? '' : '<p class="note warn">' + esc(can.reason) + '</p>') +
        foot(_T('<div class="row-btns"><button class="btn" id="btn-no">算了</button>') +
        '<button class="btn primary" id="btn-yes"' + (can.ok ? '' : ' disabled') + '>' + (mg ? _T('開始') : _T('就這麼做')) + '</button></div>'));
      $('btn-no').onclick = function () { ui.dialog = null; render(); };
      $('btn-yes').onclick = function () {
        if (!mg) return commitAction(dg.act);
        ui.dialog = { type: 'minigame' };
        render();
        G.Minigames.play(mg, {
          onDone: function (res) {
            var act = Object.assign({}, dg.act);
            if (res.grade !== 'skip') act.perf = res.grade;
            commitAction(act);
          }
        });
      };
      return;
    }
    if (dg.type === 'ff') return renderFF(dg.res);
    if (dg.type === 'broker') return renderBroker(dg.id);
    if (dg.type === 'mate') return renderMateAsk(dg.id);
    if (dg.type === 'sneakAsk') return renderSneakAsk(dg.id);
    if (dg.type === 'sneakEnd') return renderSneakEnd(dg);
    if (dg.type === 'dealDone') return renderDealDone(dg);
    if (dg.type === 'duelEnd') return renderDuelEnd(dg.r);
    if (dg.type === 'minigame') {
      setDialog(_T('<p>🎮 小遊戲進行中……</p>'));
      return;
    }
    if (dg.type === 'night') {
      // 每個月換一句（同一個月重畫不會變）
      var qs = state.out ? NIGHT_OUT : NIGHT_IN;
      var q = E.fill(state, qs[(state.month * 7 + (state.out ? state.out.n : 0)) % qs.length]);
      setDialog('<p class="quip">' + (state.out ? '🌃 ' : '🌙 ') + esc(q) + '</p>' +
        foot(state.phase === 'summary' ? _T('<button class="btn primary wide" id="btn-ok">看月底結算</button>')
          : _T('<button class="btn primary wide" id="btn-ok">看看這個月發生什麼事</button>')));
      $('btn-ok').onclick = function () { ui.dialog = dg.next || null; render(); };
      return;
    }
    if (dg.type === 'result') {
      setDialog(head(dg.who, dg.title) + '<div class="ev-text">' + paras(dg.result) + '</div>' + fmtDeltas(dg.deltas) +
        foot(_T('<button class="btn primary wide" id="btn-ok">繼續</button>')), true);
      $('btn-ok').onclick = function () {
        ui.dialog = null;
        refreshWorld();
        if (state.phase === 'plan' && world) { world.setWorkshop(E.workshopOf(state)); }
        render();
      };
      return;
    }
    if (dg.type === 'sickdone') {
      setDialog(head('sys', state.out ? _T('休養結束，可以下床了') : _T('病舍休養結束')) + fmtDeltas(dg.deltas) +
        foot(_T('<button class="btn primary wide" id="btn-ok">看看這個月發生什麼事</button>')));
      $('btn-ok').onclick = function () { ui.dialog = null; render(); };
    }
  }

  function renderSick() {
    var ev = D.systemEvents.sick;
    if (state.out) ev = { who: 'mom', title: _T('倒下了'),
      text: _T('你倒下了。醒來時在醫院，媽媽坐在旁邊削蘋果，削得比你的人生還整齊。\n醫生說要休息。這個月在家躺著，行動全部作廢。') };
    setDialog(head(D.characters[ev.who] ? ev.who : 'sys', ev.title) + '<div class="ev-text">' + paras(ev.text) + '</div>' +
      foot('<button class="btn primary wide" id="btn-sick">' + (state.out ? _T('在家躺一個月') : _T('在病舍躺一個月')) + '</button>'), true);
    $('btn-sick').onclick = function () {
      var d = E.resolveSick(state);
      autosave();
      ui.dialog = { type: 'sickdone', deltas: d };
      render();
      showDeltas(d);
    };
  }

  function renderEvent() {
    var ev = E.currentEvent(state);
    if (!ev) { setDialog(_T('<p>（事件資料遺失）</p>')); return; }
    var evWho = E.eventWho(state, ev);
    var c = D.characters[evWho] || D.characters.sys;
    // 事件主角是玩家自己時（例如會客），標籤不要寫成玩家的名字
    var who = evWho === 'ayi' ? (ev.kind === 'visit' ? _T('會客') : _T('你')) : c.name;
    var counter = state.evStage === 'pre' ? _T('月初') : _T('事件 ') + (state.evIndex + 1) + '/' + state.pending.length;
    var choices = E.choicesOf(state, ev).map(function (ch, n) {
      return '<button class="choice" data-c="' + ch.index + '"' + (ch.ok ? '' : ' disabled') + '>' +
        '<span class="key">' + (n + 1) + '</span>' + esc(ch.text) + (ch.duel ? _T(' <span class="tag duel-tag">🗯 對決</span>') : '') + glChips(ch.text) +
        (ch.ok ? '' : '<small class="lock">🔒 ' + esc(ch.reason) + '</small>') + '</button>';
    }).join('');
    // 最大的勝利時刻要有慶祝感
    var CELEB = { parole_pass: _T('🎉 假釋通過！你要回家了'), parole_pass_away: _T('🎉 假釋通過！你要回家了'), o_day1: _T('🌤 出獄了！外面的空氣'), real_last_night: _T('🌙 最後一晚') };
    var celeb = CELEB[ev.id] ? '<div class="celebrate">' + CELEB[ev.id] + '</div>' : '';
    setDialog(celeb + head(evWho, ev.title, who + '・' + counter) +
      '<div class="ev-text">' + paras(E.textOf(state, ev)) + '</div>' + foot('<div class="choices">' + choices + '</div>'), true);
    each($('dialog'), '[data-c]', function (b) {
      b.onclick = function () {
        var r = E.choose(state, +b.dataset.c);
        autosave();
        if (r.duel) { ui.duelLast = null; ui.dialog = null; render(); return; }
        ui.dialog = { type: 'result', title: ev.title, who: evWho, result: r.result, deltas: r.deltas };
        render();
        showDeltas(r.deltas);
      };
    });
  }

  function renderSummary() {
    var r = state.report;
    if (r.out) return renderSummaryOut(r);
    var sc = r.scores;
    var gradeLine = r.promoted
      ? _T('<p class="big good">🎉 升上') + E.GRADE_NAME[r.grade] + '！</p>'
      : _T('<p>累進進度：') + E.GRADE_NAME[r.grade] + (r.need ? '（' + r.gradePts + '/' + r.need + '）' : _T('（最高級）')) + '</p>';
    var viol = r.violation
      ? _T('<p class="bad">⚠ 違規被抓（機率 ') + r.riskPct + '%）：' + esc(r.violation) + (r.violWhy ? '——' + esc(r.violWhy) : '') + '</p>'
      : _T('<p class="good">✔ 本月沒有違規（機率 ') + r.riskPct + '%）</p>';
    // 升級跟同名成就合成一行
    var dup = r.promoted && promoDup(r);
    if (dup) gradeLine = _T('<p class="big good">🎉 升上') + E.GRADE_NAME[r.grade] + _T('！<span class="ach">（🏆 成就解鎖）</span></p>');
    var ach = (r.newAch || []).filter(function (id) { return !(dup && achName(id) === _T('升上') + E.GRADE_NAME[r.grade]); }).map(function (id) {
      return _T('<p class="ach">🏆 成就解鎖：') + esc(achName(id)) + '</p>';
    }).join('');
    setDialog(_T('<h2>第 ') + r.month + _T(' 月・月底結算</h2>') + tipHtml('summary', 'sum:' + r.month) +
      _T('<p>勞作金收入：<b>') + r.earned + _T('</b> 元</p>') + viol +
      _T('<div class="score"><span>教化 ') + sc.edu + _T('/4</span><span>作業 ') + sc.work + _T('/4</span><span>操行 ') + sc.conduct + '/4</span><b>＝ ' + sc.total + _T(' 分</b></div>') +
      gradeLine + (r.reduced ? _T('<p class="good">⏳ 縮短刑期 ') + r.reduced + _T(' 天（累計 ') + state.reducedDays + _T(' 天，每 30 天少蹲一個月）</p>') : '') +
      (state.parole.passed ? _T('<p class="big good">🔓 假釋通過，下個月出獄！</p>') : '') +
      facLine(r) +
      (r.transfer ? '<p class="big ' + (r.transfer === 'back' ? 'good' : 'bad') + _T('">📦 下個月移監：') + esc(E.REASON_NAME[r.transfer] || r.transfer) + '</p>' : '') +
      _T('<p class="sub">每月自然變化：</p>') + fmtDeltas(r.decay) +
      (r.sick ? _T('<p class="bad">🚑 撐不住了，下個月要進病舍（行動作廢）。</p>') : '') + (r.sick ? '' : lowWarn()) + ach +
      foot(_T('<button class="btn primary wide" id="btn-month">進入下個月</button>')), true);
    if (r.newAch && r.newAch.length && !r._metaSaved) {
      S.unlockAchievements(r.newAch);
      r._metaSaved = true;
      autosave();
    }
    bindNextMonth();
  }

  function facLine(r) {
    if (!r.fac) return '';
    var t = r.fac.tension >= E.CFG.FEUD_MIN ? _T('<p class="bad">🔥 舍房火藥味 ') + r.fac.tension + _T('，下個月要出事了。</p>') : '';
    if (r.fac.standing === 'protected') return _T('<p class="good">🛡 你這派占上風，有人罩你。</p>') + fmtDeltas(r.facFx) + t;
    if (r.fac.standing === 'shunned') return _T('<p class="bad">🥶 你這派被壓著打，你被排擠了。</p>') + fmtDeltas(r.facFx) + t;
    return t;
  }

  /* 換月後：出獄或移監要換地圖 */
  function worldAfterMonth(wasOut, wasPrison) {
    if (!world) return false;
    if ((state.out && !wasOut) || state.prison !== wasPrison) {
      ensureWorld();
      world.setWorkshop(E.workshopOf(state));
      world.start();
      world.resize();
      if (state.out && !wasOut) toast(_T('出獄了！'));
      else toast(_T('移監到') + E.prisonOf(state).name);
      syncArea(true);
      world.resetPlayer();
      return true;
    }
    if (state.out) world.resetPlayer();
    return false;
  }

  function bindNextMonth() {
    $('btn-month').onclick = function () {
      var wasOut = !!state.out, wasPrison = state.prison;
      E.nextMonth(state);
      autosave();
      var moved = worldAfterMonth(wasOut, wasPrison);
      render();
      if (state.phase === 'plan' && !moved && (state.key || state.out)) toast(_T('第 ') + state.month + _T(' 月開始'));
    };
  }

  function renderSummaryOut(r) {
    var lim = state.out.type === 'parole' ? 2 : 3;
    var sc = r.scandal
      ? _T('<p class="bad">🔥 翻車了（機率 ') + r.riskPct + _T('%）：粉絲和心情大跌。累計 ') + state.out.scandals + '/' + lim + '</p>' + fmtDeltas(r.scandalFx)
      : _T('<p class="good">✔ 本月沒有翻車（機率 ') + r.riskPct + '%）</p>';
    var ach = (r.newAch || []).map(function (id) {
      return _T('<p class="ach">🏆 成就解鎖：') + esc(achName(id)) + '</p>';
    }).join('');
    var last = r.revoked || r.outN >= E.CFG.OUT_MONTHS;
    setDialog(_T('<h2>復出第 ') + r.outN + _T(' 個月・月底</h2>') +
      _T('<p>收入：<b>') + r.earned + _T('</b> 元</p>') + sc +
      (r.revoked ? '<p class="big bad">' + (state.out.type === 'parole' ? _T('⛓ 假釋被撤銷了。') : _T('💥 沒有人再相信你了。')) + '</p>' : '') +
      _T('<p class="sub">每月自然變化：</p>') + fmtDeltas(r.decay) +
      (r.sick ? _T('<p class="bad">🚑 撐不住了，下個月要躺著休養（行動作廢）。</p>') : '') + ach +
      foot('<button class="btn primary wide" id="btn-month">' + (last ? _T('看結局') : _T('進入下個月')) + '</button>'), true);
    if (r.newAch && r.newAch.length && !r._metaSaved) {
      S.unlockAchievements(r.newAch);
      r._metaSaved = true;
      autosave();
    }
    bindNextMonth();
  }

  /* 結局：為什麼會這樣（一句黑色幽默），依結局和這局的狀態挑 */
  function endingWhy(s) {
    var st = s.stats, f = s.flags || {}, v = s.violations, tries = s.parole ? s.parole.tries : 0;
    var parole = s.out && s.out.type === 'parole', letters = (s.counts && s.counts.letters) || 0;
    switch (s.ending) {
      case 'relapse':
        return parole ? _T('假釋期間翻車兩次。觀護人的筆記本，比你的粉絲還忠實。')
          : _T('翻車三次以後，連黑粉都懶得罵你了。這才是真正的過氣。');
      case 'fullterm':
        if (v >= 4) return _T('違規 ') + v + _T(' 次。假釋委員會看到你的名字，已經不用翻資料了。');
        if (!tries) return _T('你一次假釋都沒送成。不是不想走，是級數一直爬不上去。');
        return _T('假釋送了 ') + tries + _T(' 次都被駁回：「悛悔實據尚有不足」，這幾個字你會背了。');
      case 'king':
        return _T('粉絲 ') + st.fans + _T('、企劃 ') + s.plan + _T('，腦袋也帶出來了。演算法只能原諒你。');
      case 'bento':
        return _T('你答應阿伯的事做到了。原來滷肉比道歉更有說服力。');
      case 'coach':
        return f.kai_coach ? _T('你陪小凱練出來了。他拿獎盃時第一個看的，是觀眾席的你。')
          : _T('戰隊還記得你的名字，只是這次要你坐在選手後面閉嘴。');
      case 'writer':
        return letters >= 25 ? _T('五十個月寫了 ') + letters + _T(' 封信，手感比打字還好，出版社自己找上門。')
          : _T('教授幫你談的合約加上一肚子牢騷，剛好湊成一本暢銷書。');
      case 'office':
        return parole ? _T('假釋出來、沒翻車、也沒爆紅。平凡到連記者都懶得寫你。')
          : _T('沒有大起，也沒有大落。打卡機是你現在唯一的觀眾。');
      case 'forgotten':
        return _T('粉絲剩 ') + st.fans + _T('、信只寫了 ') + letters + _T(' 封。外面的世界沒等你，自己往前走了。');
      case 'model':
        return _T('一級、零違規、作業冠軍。主管們討論過要不要把你裱框。');
      case 'meme':
        return _T('嘴砲 ') + st.mouth + _T('、粉絲 ') + st.fans + _T('：你說過的話，比你本人還紅。');
    }
    return v ? _T('違規 ') + v + _T(' 次，加上一點運氣，就變成了這樣。') : _T('一步一步，就走到了這裡。');
  }
  /* 往另一個結局的小提示（優先挑還沒拿過的） */
  var END_HINT = {
    relapse: _T('出獄後直播翻車太多次，就會看到這個結局。（不建議）'),
    fullterm: _T('一直沒辦法假釋、蹲到期滿，又沒有特別的出路。'),
    king: _T('出獄時粉絲 85、企劃 80 以上，教化也要有 40。'),
    bento: _T('答應跟阿伯的約定，出獄時跟他的好感還在 60 以上。'),
    coach: _T('答應陪小凱練、跟他夠熟；或接下戰隊邀請時粉絲還有人氣。教化 50、企劃 40 也要有。'),
    writer: _T('教化 60 以上，再拿到出書合約，或寫滿 25 封信。'),
    office: _T('假釋出來、什麼都普普通通，就會變成上班族。'),
    forgotten: _T('不寫信、粉絲掉光、也沒跟媽媽和好……'),
    model: _T('傳說有人一級、零違規、作業和教化都頂尖……'),
    meme: _T('傳說有人嘴砲和粉絲都極高，還接下了某個迷因機會……')
  };
  function endingHint(s, m) {
    var others = D.endings.filter(function (x) { return x.id !== s.ending && END_HINT[x.id]; });
    var fresh = others.filter(function (x) { return m.endings.indexOf(x.id) < 0; });
    var pool = fresh.length ? fresh : others;
    if (!pool.length) return '';
    var e = pool[(s.month + s.violations * 3) % pool.length];
    var nm = m.endings.indexOf(e.id) >= 0 || !e.hidden ? '「' + e.name + '」' : _T('隱藏結局');
    return _T('<p class="end-hint">🔮 下次試試') + esc(nm) + '：' + esc(END_HINT[e.id]) + '</p>';
  }

  function renderEnding() {
    var s = state;
    var e = D.endings.filter(function (x) { return x.id === s.ending; })[0] || { name: s.ending, desc: '' };
    if (!s._endSaved) {
      // 這局解鎖了哪些特質：開局時記下的清單（舊存檔沒有，就用「去掉這局的成就」估）
      var m0 = S.meta();
      var before = s.uiTraits0 || unlockedTraits({ runs: Math.max(0, m0.runs - 1), endings: m0.endings,
        achievements: m0.achievements.filter(function (id) { return (s.ach || []).indexOf(id) < 0; }) });
      if (s.ach && s.ach.length) S.unlockAchievements(s.ach);
      S.unlockEnding(s.ending);
      s.uiNewTraits = unlockedTraits(S.meta()).filter(function (id) { return before.indexOf(id) < 0; });
      s._endSaved = true;
      autosave();
    }
    var newTr = (s.uiNewTraits || []).map(function (id) {
      var t = D.traits.filter(function (x) { return x.id === id; })[0];
      return t ? t.name : '';
    }).filter(Boolean);
    var mates = Object.keys(s.mates).filter(function (m) {
      var pr = D.characters[m].prison || 'main';
      return pr === 'main' || s.flags['been_' + pr];
    }).map(function (m) { return D.characters[m].name + ' ' + s.mates[m].aff; }).join('｜');
    var trs = (s.tr && s.tr.history.length) ? _T('<p class="note">移監紀錄：') + s.tr.history.map(function (h) {
      return _T('第') + h.m + _T('月→') + D.prisons[h.to].short;
    }).join('、') + '</p>' : '';
    var how = s.out.type === 'parole' ? _T('第 ') + s.out.from + _T(' 個月假釋出獄') : _T('刑期期滿（第 ') + s.out.from + _T(' 個月）出獄');
    setDialog(_T('<div class="ending"><small>結局</small><h2 class="ending-name">') + esc(e.name) + '</h2>' +
      '<p class="ending-desc">' + esc(e.desc) + '</p>' +
      _T('<p class="end-why">為什麼會這樣？') + esc(endingWhy(s)) + '</p></div>' +
      (e.epilogue && e.epilogue.length ? '<div class="epilogue">' + [].concat(e.epilogue).map(function (t) { return '<p>' + esc(E.fill(s, t)) + '</p>'; }).join('') + '</div>' : '') +
      _T('<p class="end-money">💰 你帶著 ') + s.money + _T(' 元') + L.money + _T('走出大門') + (s.money < 100 ? _T('，剛好夠搭一趟公車。') : s.money >= 3000 ? _T('，比你進來時想像的多。') : '。') + '</p>' +
      (newTr.length ? _T('<div class="ach-box"><b>🃏 這局解鎖：') + esc(newTr.join('、')) + _T('</b><small>下一局開局就抽得到。</small></div>') : '') +
      '<div class="score"><span>' + how + _T('</span><span>級別 ') + E.GRADE_NAME[s.grade] + _T('</span><span>違規 ') + s.violations + _T(' 次</span>') +
      _T('<span>假釋提報 ') + s.parole.tries + _T(' 次</span><span>病舍 ') + s.sickCount + _T(' 次</span><span>翻車 ') + s.out.scandals + _T(' 次</span></div>') +
      _T('<p>粉絲 ') + s.stats.fans + _T('｜教化 ') + s.stats.edu + _T('｜嘴砲 ') + s.stats.mouth + _T('｜企劃 ') + s.plan + _T('｜勞作金累計 ') + s.totalEarned + _T(' 元</p>') +
      '<p class="note">' + esc(mates) + '</p>' + trs +
      (E.traitOf(s) ? _T('<p class="note">本局特質：') + esc(E.traitOf(s).name) + '</p>' : '') +
      endingHint(s, S.meta()) +
      foot(_T('<div class="row-btns"><button class="btn" id="btn-share">📤 分享</button><button class="btn" id="btn-gal">結局圖鑑</button><button class="btn" id="btn-title">回標題</button>') +
      _T('<button class="btn primary" id="btn-again">再玩一次</button></div>')), true);
    $('btn-share').onclick = function () { shareEnding(s, e); };
    $('btn-gal').onclick = openGallery;
    $('btn-title').onclick = showTitle;
    $('btn-again').onclick = newRun;
  }

  /* ───── 選單視窗 ───── */
  function openShop() {
    var s = state;
    var lock = s.shopLock > 0 ? _T('<p class="note warn">違規處分中：暫停使用合作社與自費物品。</p>') : '';
    var rows = Object.keys(D.items).map(function (id) {
      var it = D.items[id], have = s.items[id] || 0;
      return '<div class="shop-row"><div><b>' + it.name + '</b> <small>' + it.price + _T(' 元・持有 ') + have + '</small>' +
        '<small class="desc">' + esc(it.desc) + '</small>' + fmtDeltas(it.fx) + '</div>' +
        '<div class="shop-btns"><button class="btn sm" data-buy="' + id + '"' + (s.shopLock || s.money < it.price ? ' disabled' : '') + _T('>買</button>') +
        '<button class="btn sm" data-use="' + id + '"' + (s.shopLock || !have ? ' disabled' : '') + _T('>用</button></div></div>');
    }).join('');
    openModal(_T('<h2>合作社</h2><p>') + L.money + '：<b>' + s.money + _T('</b> 元（買東西不用花行動）</p>') + lock + rows, function (box) {
      each(box, '[data-buy]', function (b) {
        b.onclick = function () {
          var r = E.buy(state, b.dataset.buy);
          if (!r.ok) return toast(r.reason);
          toast(_T('買了') + D.items[b.dataset.buy].name);
          autosave(); renderHud(); openShop();
        };
      });
      each(box, '[data-use]', function (b) {
        b.onclick = function () {
          var r = E.useItem(state, b.dataset.use);
          if (!r.ok) return toast(r.reason);
          toast(_T('用了') + D.items[b.dataset.use].name);
          autosave(); renderHud(); openShop(); showDeltas(r.deltas);
        };
      });
    });
  }

  function openMates() {
    var here = state.prison || 'main';
    var met = function (m) { var pr = D.characters[m].prison || 'main'; return pr === 'main' || pr === here || state.flags['been_' + pr]; };
    var order = Object.keys(D.prisons || { main: 1 });
    var rows = order.map(function (pid) {
      var list = Object.keys(state.mates).filter(function (m) { return (D.characters[m].prison || 'main') === pid && met(m); });
      if (!list.length) return '';
      var pr = D.prisons[pid];
      return '<h3>' + esc(pr.name) + (pid === here && !state.out ? _T('（你在這裡）') : pid === 'main' ? _T('（寫信聯絡）') : '') + '</h3>' +
        list.map(function (m) {
          var c = D.characters[m], a = state.mates[m].aff;
          return '<div class="mate-row">' + face(m, 56) + '<div><b>' + c.name + '</b> <small>' + c.role + '</small>' +
            '<small class="desc">' + esc(c.desc) + '</small>' +
            '<div class="bar small"><span class="fill" style="width:' + a + _T('%"></span></div><small>好感 ') + a + '</small></div></div>';
        }).join('');
    }).join('');
    var rel = _T('<p class="note">結盟：老董＋教授、阿伯＋大隻、小凱＋大隻。死對頭：蟑螂 vs 老董／阿伯／小凱、大隻 vs 教授。跟一個人打屁，他的朋友好感 +2、死對頭 −2。</p>');
    openModal(_T('<h2>室友</h2>') + rows + rel + _T('<p class="note">在地圖上走到室友旁邊按「互動」就能打屁（要在同一個區域）。不在同一間監所的室友，靠寫信延續。') + (state && state.out ? _T('（你已經出獄了，好感保留著。）') : '') + '</p>');
  }

  function openLog() {
    var rows = state.log.slice().reverse().map(function (l) {
      return _T('<li><small>第') + l.m + _T('月</small> ') + esc(l.t) + '</li>';
    }).join('');
    openModal(_T('<h2>紀錄</h2><ul class="log">') + (rows || _T('<li>還沒有紀錄</li>')) + '</ul>');
  }

  function openSaves() {
    function slotRow(slot, label) {
      var inf = S.info(slot);
      var desc = inf ? _T('第 ') + inf.month + _T(' 月・') + E.GRADE_NAME[inf.grade] + '・' + fmtTime(inf.at) : _T('（空）');
      var saveBtn = slot !== 'auto' && state ? '<button class="btn sm" data-save="' + slot + _T('">存到這格</button>') : '';
      var loadBtn = inf ? '<button class="btn sm" data-load="' + slot + _T('">讀取</button>') : '';
      return '<div class="save-row"><div><b>' + label + '</b><small>' + desc + '</small></div><div class="shop-btns">' + saveBtn + loadBtn + '</div></div>';
    }
    var html = _T('<h2>存檔</h2>') + slotRow('auto', _T('自動存檔')) + slotRow(1, _T('存檔 1')) + slotRow(2, _T('存檔 2')) + slotRow(3, _T('存檔 3')) +
      _T('<h3>存檔碼</h3><p class="note">把存檔碼貼到記事本保存，換電腦或手機也能接著玩。</p>') +
      (state ? _T('<button class="btn sm" id="btn-export">產生存檔碼</button>') : '') +
      _T('<textarea id="code" rows="3" placeholder="在這裡貼上存檔碼"></textarea>') +
      '<div class="row-btns">' + (state ? _T('<button class="btn sm" id="btn-copy">複製</button>') : '') +
      _T('<button class="btn sm primary" id="btn-import">用存檔碼讀取</button></div>');
    openModal(html, function (box) {
      each(box, '[data-save]', function (b) {
        b.onclick = function () {
          var slot = +b.dataset.save;
          var go = function () { S.write(slot, state); toast(_T('已存到存檔 ') + slot); openSaves(); };
          if (S.info(slot)) confirmBox(_T('存檔 ') + slot + _T(' 已經有資料，要覆蓋嗎？'), _T('覆蓋'), go); else go();
        };
      });
      each(box, '[data-load]', function (b) {
        b.onclick = function () {
          var slot = b.dataset.load === 'auto' ? 'auto' : +b.dataset.load;
          var go = function () {
            try { var s = S.read(slot); closeModal(); startGame(s); toast(_T('讀取完成')); } catch (e) { toast(e.message); }
          };
          if (state) confirmBox(_T('目前進度沒存的部分會消失，確定讀取？'), _T('讀取'), go); else go();
        };
      });
      var ex = $('btn-export');
      if (ex) ex.onclick = function () { $('code').value = S.exportCode(state); $('code').select(); };
      var cp = $('btn-copy');
      if (cp) cp.onclick = function () {
        var ta = $('code');
        if (!ta.value) ta.value = S.exportCode(state);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        if (navigator.clipboard && !ok) navigator.clipboard.writeText(ta.value).then(function () { toast(_T('已複製')); }, function () { toast(_T('請手動複製')); });
        else toast(ok ? _T('已複製') : _T('請手動複製'));
      };
      $('btn-import').onclick = function () {
        try { var s = S.importCode($('code').value); closeModal(); startGame(s); toast(_T('存檔碼讀取完成')); } catch (e) { toast(e.message); }
      };
    });
  }

  function openGallery() {
    var m = S.meta();
    var ends = D.endings.map(function (e) {
      var got = m.endings.indexOf(e.id) >= 0;
      var name = got ? e.name : (e.hidden ? '？？？' : e.name);
      var desc = got ? e.desc : (e.hidden ? _T('隱藏結局') : _T('尚未達成'));
      return '<div class="gal ' + (got ? 'got' : '') + '"><b>' + esc(name) + '</b><small>' + esc(desc) + '</small></div>';
    }).join('');
    var achs = D.achievements.map(function (a) {
      var got = m.achievements.indexOf(a.id) >= 0;
      return '<div class="gal ' + (got ? 'got' : '') + '"><b>' + (got ? '🏆 ' : '🔒 ') + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></div>';
    }).join('');
    var UNL = function (u) {
      if (!u) return _T('一開始就有');
      if (u.runs != null) return _T('玩過 ') + u.runs + _T(' 輪');
      if (u.ending) { var e = D.endings.filter(function (x) { return x.id === u.ending; })[0]; return _T('拿到結局「') + (e && !e.hidden ? e.name : '？？？') + '」'; }
      if (u.ach) { var a = D.achievements.filter(function (x) { return x.id === u.ach; })[0]; return _T('拿到成就「') + (a ? a.name : u.ach) + '」'; }
      return '';
    };
    var tr = D.traits.filter(function (t) { return E.traitUnlocked(t, m); }).length;
    var traits = D.traits.map(function (t) {
      var got = E.traitUnlocked(t, m);
      return '<div class="gal ' + (got ? 'got' : '') + '"><b>' + (got ? '🃏 ' : '🔒 ') + esc(t.name) + '</b><small>' + esc(got ? t.desc : _T('解鎖：') + UNL(t.unlock)) + '</small></div>';
    }).join('');
    openModal(_T('<h2>結局圖鑑（') + m.endings.length + '/' + D.endings.length + '）</h2><div class="gallery">' + ends + '</div>' +
      _T('<h2>成就（') + m.achievements.length + '/' + D.achievements.length + '）</h2><div class="gallery">' + achs + '</div>' +
      _T('<h2>開局特質（') + tr + '/' + D.traits.length + '）</h2><div class="gallery">' + traits + '</div>' +
      _T('<p class="note">已玩 ') + m.runs + _T(' 輪。圖鑑與成就跨輪保留。</p>'));
  }

  function openMenu() {
    openModal(_T('<h2>選單</h2><div class="menu">') +
      (state && state.ff && !state.out ? _T('<button class="btn wide" id="m-pol">作息方針（快轉時用）</button>') : '') +
      (state && E.facStatus(state) ? _T('<button class="btn wide" id="m-fac">舍房勢力</button>') : '') +
      _T('<button class="btn wide" id="m-gal">結局圖鑑與成就</button>') +
      _T('<button class="btn wide" id="m-help">怎麼玩</button>') +
      _T('<button class="btn wide" id="m-title">回標題畫面（已自動存檔）</button></div>') +
      (state && E.traitOf(state) ? _T('<p class="note">本局特質：') + esc(E.traitOf(state).name) + '｜' + esc(E.traitOf(state).desc) + '</p>' : ''), function () {
      if ($('m-pol')) $('m-pol').onclick = openPolicy;
      if ($('m-fac')) $('m-fac').onclick = openFactions;
      $('m-gal').onclick = openGallery;
      $('m-help').onclick = openHelp;
      $('m-title').onclick = function () { autosave(); closeModal(); showTitle(); };
    });
  }

  function openHelp() {
    openModal(_T('<h2>怎麼玩</h2>') + paras(
      _T('移動：電腦用方向鍵或 WASD；手機用左下角搖桿，或直接點地圖上的位置。\n') +
      _T('互動：靠近發亮的地方或室友，按「互動」（電腦也可以按空白鍵）。點物件或人物，主角會自己走過去。\n') +
      _T('每個月照監所作息走 4 個時段：上午、下午在工場作業，傍晚放封到運動場，晚上回舍房。每個時段只能待在那一區、做那一區能做的事；時間到了主管會帶隊換地方。\n') +
      _T('作業時間可以認真做、摸魚或偷聊天（比較容易被記違規）。晚上在舍房可以寫信、看借來的書、寫企劃、跟室友聊或睡覺。\n') +
      _T('快轉：前 2 個月、有事要發生的月份（假釋、移監、病舍……）和隨機的幾個月是「關鍵月份」，要親手玩、會有事件。其他平淡的月份可以照「作息方針」一路快轉，也可以自己過。方針隨時可以在選單裡換。\n') +
      _T('嘴砲對決：有些事件可以選「對決」，用出牌的方式吵贏對方。每回合對手會擺出一種態度（火大、照規矩、冷淡、好奇、懷疑、嗆聲），看提示挑一張最有效的牌。牌的力量看你的數值：耍賤看嘴砲、講道理看教化、裝可憐看人際、冠軍光環看粉絲、搬靠山看最好的室友。假釋審查會是最終魔王，紀錄越好越好說服；也可以只交書面資料照通過率決定。\n') +
      _T('黑市：泡麵是牢裡的硬通貨（合作社買得到）。找這間監所的中間人（第九監所是蟑螂）可以私下交易：用泡麵買雜誌、滷蛋、讀書筆記、內線消息，接單賺泡麵，或借泡麵（到期要還，不還會被討債）。每筆交易用掉一個時段，也會讓「風聲」變大：風聲大違規機率變高，太大會被搜房。\n') +
      _T('潛行：工場、運動場、田裡的主管會巡邏，地圖上的黃色扇形是他的視線（牆壁、工作台、菜圃會擋住）。室友或中間人有時會拜託你偷偷送東西（傳紙條、偷運泡麵、還漫畫），接下後走到收件人旁邊互動就交貨；身上有東西時被主管盯太久會被抓，風聲和違規風險都會上升。\n') +
      _T('舍房派系：室友分成兩派（原監是老董的房長派、大隻的運動場派）。火藥味每月累積，爆發時要選邊站、兩邊都不幫，或用嘴砲調停。你這派占上風就有人罩（違規機率變低、心情好），被壓著打就會被排擠。點畫面上方的派系標籤可以看勢力。嚴管監所沒有派系。\n') +
      _T('開局特質：每局開始從 3 張特質挑 1 張。拿到特定結局或成就會解鎖更多特質。\n') +
      _T('移監：違規一年內 4 次會被移到嚴管監所；監所太擠可能被機動移到東部（會客變少）；二級以上又沒違規可以申請外役監（縮刑更快，但違規就退回）。\n') +
      _T('累進處遇從第四級往第一級升，三級以上每月會縮短幾天刑期（越乖越短）。刑期過半就會提報假釋（級別越高越容易過），駁回要等 4 個月再送。審查會可以親自陳述：贏了直接過，輸了改用打折後的通過率擲骰；用保管金賠償被害人也會加分。\n') +
      _T('教化、人際、嘴砲、心情越高越難再往上加；人際和粉絲不經營會慢慢掉。\n') +
      _T('出獄後換到外面的地圖，玩 6 個月復出：直播賺粉絲但可能翻車，假釋期間翻車 2 次會被撤銷假釋。最後依你的狀態決定結局。\n') +
      _T('工作台＝作業、角落＝摸魚、籃框／單槓＝運動、牆邊＝散步、床＝睡覺、書桌＝寫信／企劃、書＝讀書、室友＝打屁。合作社用下方按鈕填購物單（不花時段）。\n') +
      _T('體力或心情歸零會進病舍，下個月行動作廢。\n') +
      _T('嘴砲值高會解鎖好笑的選項，但違規機率也會變高。\n') +
      _T('綠字是增加、紅字是減少、黃字是「說不上好壞」（例如嘴砲值）。事件選項可以按數字鍵 1～4。')));
  }

  /* ───── 鍵盤：事件選項用數字鍵 ───── */
  function onKey(e) {
    if (G.Minigames && G.Minigames.isOpen()) return; // 小遊戲自己處理按鍵
    if (!state || modalOpen()) { if (e.key === 'Escape') closeModal(); return; }
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (/^[1-4]$/.test(e.key)) {
      var btns = $('dialog').querySelectorAll('.choice, .dcard');
      var b = btns[+e.key - 1];
      if (b && !b.disabled) { b.click(); e.preventDefault(); }
    } else if ((e.key === 'Enter' || e.key === ' ') && busy()) {
      var primary = $('dialog').querySelector('.btn.primary:not(:disabled)');
      if (primary && !$('dialog').querySelector('.choice')) { primary.click(); e.preventDefault(); }
    }
  }

  /* ───── 初始化 ───── */
  function init() {
    // 多國語言：翻譯 index.html 寫死的文字、做語言選單
    var I = G.I18N;
    if (I) {
      I.translateDom(document.body);
      document.title = _T('蹲好蹲滿');
    if ($('btn-act')) $('btn-act').setAttribute('data-key', _T('空白鍵'));
      var sel = $('lang-sel');
      if (sel) {
        sel.innerHTML = Object.keys(I.LANGS).map(function (k) { return '<option value="' + k + '"' + (k === I.lang ? ' selected' : '') + '>' + I.LANGS[k] + '</option>'; }).join('');
        sel.onchange = function () { I.set(sel.value); };
      }
    }
    $('btn-new').onclick = function () {
      var go = newRun;
      if (S.info('auto')) confirmBox(_T('開新遊戲會覆蓋自動存檔（手動存檔不受影響）。'), _T('確定蓋掉，開新遊戲'), go); else go();
    };
    $('btn-continue').onclick = function () {
      try { startGame(S.read('auto')); } catch (e) { toast(e.message); }
    };
    $('btn-load').onclick = openSaves;
    $('btn-gallery').onclick = openGallery;
    $('nav-shop').onclick = function () { if (state) openShop(); };
    $('nav-mates').onclick = openMates;
    $('nav-save').onclick = openSaves;
    $('nav-log').onclick = openLog;
    $('nav-menu').onclick = openMenu;
    $('btn-act').onclick = function () { if (world) world.interact(); };
    $('modal-close').onclick = closeModal;
    $('modal').onclick = function (e) { if (e.target === $('modal')) closeModal(); };
    document.addEventListener('keydown', onKey);
    showTitle();
  }

  G.UI = { init: init, _state: function () { return state; }, _world: function () { return world; } };
  document.addEventListener('DOMContentLoaded', init);
})(window);

/* 畫面：只負責顯示與操作，規則都交給 Engine */
(function (G) {
  'use strict';
  var D = G.GAME_DATA, E = G.Engine, S = G.Save, L = E.LABELS;
  var state = null;
  var ui = { plan: [], view: null };

  function $(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function paras(t) {
    return String(t || '').split('\n').map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }

  /* ───── 像素頭像（SVG） ───── */
  var pixCache = {};
  function pixel(id, size) {
    var key = id + '@' + size;
    if (pixCache[key]) return pixCache[key];
    var c = D.characters[id] || D.characters.sys;
    var rects = '';
    c.pixel.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        var col = D.palette[row[x]];
        if (col) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + col + '"/>';
      }
    });
    var svg = '<svg class="pix" viewBox="0 0 10 10" width="' + size + '" height="' + size +
      '" shape-rendering="crispEdges" aria-hidden="true">' + rects + '</svg>';
    pixCache[key] = svg;
    return svg;
  }

  /* ───── 數值變化提示 ───── */
  var BAD_WHEN_UP = { risk: 1, viol: 1 };
  var NEUTRAL = { mouth: 1 };
  var ORDER = ['stamina', 'mood', 'social', 'edu', 'mouth', 'fans', 'money', 'plan', 'work', 'risk', 'viol'];

  function chip(label, v, cls) {
    var sign = v > 0 ? '+' : '−';
    var good = v > 0;
    var c = cls || (good ? 'up' : 'down');
    return '<span class="chip ' + c + '">' + esc(label) + ' ' + sign + Math.abs(v) + '</span>';
  }

  function fmtDeltas(d) {
    if (!d) return '';
    var out = [];
    ORDER.forEach(function (k) {
      var v = d[k];
      if (!v) return;
      var cls = null;
      if (NEUTRAL[k]) cls = 'neutral';
      else if (BAD_WHEN_UP[k]) cls = v > 0 ? 'down' : 'up';
      var label = L[k] + (k === 'risk' ? '%' : '');
      if (k === 'money') label = '勞作金';
      out.push(chip(label, v, cls));
    });
    if (d.aff) Object.keys(d.aff).forEach(function (m) {
      if (d.aff[m]) out.push(chip(D.characters[m].name + '好感', d.aff[m]));
    });
    if (d.item) Object.keys(d.item).forEach(function (i) {
      if (d.item[i]) out.push(chip(D.items[i].name, d.item[i], 'neutral'));
    });
    return out.length ? '<div class="chips">' + out.join('') + '</div>' : '';
  }

  function flashDeltas(d) {
    if (!d) return;
    E.CFG.STAT_KEYS.concat(['money', 'plan']).forEach(function (k) {
      var v = d[k];
      if (!v) return;
      var el = document.querySelector('[data-delta="' + k + '"]');
      if (!el) return;
      el.textContent = (v > 0 ? '+' : '−') + Math.abs(v);
      el.className = 'delta ' + (NEUTRAL[k] ? 'neutral' : v > 0 ? 'up' : 'down');
      void el.offsetWidth; // 重新觸發動畫
      el.classList.add('show');
    });
  }

  /* ───── 小工具：提示、對話框 ───── */
  var toastTimer = null;
  function toast(text) {
    var t = $('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function openModal(html, onMount) {
    $('modal-body').innerHTML = html;
    $('modal').classList.remove('hidden');
    if (onMount) onMount($('modal-body'));
  }
  function closeModal() { $('modal').classList.add('hidden'); $('modal-body').innerHTML = ''; }

  function confirmBox(msg, okText, onOk) {
    openModal('<h2>確認</h2>' + paras(msg) +
      '<div class="row-btns"><button class="btn" data-x="no">取消</button><button class="btn primary" data-x="yes">' + esc(okText) + '</button></div>',
      function (box) {
        box.querySelector('[data-x=no]').onclick = closeModal;
        box.querySelector('[data-x=yes]').onclick = function () { closeModal(); onOk(); };
      });
  }

  function autosave() {
    if (!state) return;
    try { S.write('auto', state); } catch (e) { toast('自動存檔失敗：' + e.message); }
  }

  function fmtTime(ts) {
    var d = new Date(ts);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return (d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* ───── 畫面切換 ───── */
  function showTitle() {
    state = null;
    ui = { plan: [], view: null };
    $('game').classList.add('hidden');
    $('title-screen').classList.remove('hidden');
    $('title-art').innerHTML = pixel('ayi', 120);
    $('btn-continue').disabled = !S.info('auto');
  }

  function startGame(s) {
    state = s;
    ui = { plan: [], view: null };
    $('title-screen').classList.add('hidden');
    $('game').classList.remove('hidden');
    autosave();
    render();
    window.scrollTo(0, 0);
  }

  /* ───── 主畫面 ───── */
  function render() {
    if (!state) return;
    renderHud();
    renderStats();
    renderSlots();
    renderMain();
  }

  function renderHud() {
    var s = state, ch = E.getChapter(Math.min(s.month, E.CFG.TOTAL_MONTHS));
    var total = E.CFG.TOTAL_MONTHS;
    var remain = Math.max(0, total - s.month + 1);
    var served = Math.min(100, ((s.month - 1) / total) * 100);
    var need = E.CFG.GRADE_NEED[s.grade];
    $('hud').innerHTML =
      '<div class="hud-top"><span class="hud-month">第 ' + Math.min(s.month, total) + ' 月</span>' +
      '<span class="hud-ch">第' + ch.id + '章・' + ch.name + '</span></div>' +
      '<div class="sentence"><div class="sentence-fill" style="width:' + served + '%"></div>' +
      '<span class="sentence-text">剩餘刑期 <b>' + remain + '</b> 個月 / 共 ' + total + ' 個月</span></div>' +
      '<div class="hud-row">' +
      '<span class="tag grade">' + E.GRADE_NAME[s.grade] + (need ? ' ' + s.gradePts + '/' + need : '') + '</span>' +
      '<span class="tag">💰 <b>' + s.money + '</b> 元<i class="delta" data-delta="money"></i></span>' +
      '<span class="tag">📝 企劃 ' + s.plan + '<i class="delta" data-delta="plan"></i></span>' +
      '<span class="tag ' + (s.violations ? 'warn' : '') + '">⚠ 違規 ' + s.violations + '</span>' +
      '</div>';
  }

  function renderStats() {
    var s = state;
    $('stats').innerHTML = E.CFG.STAT_KEYS.map(function (k) {
      var v = s.stats[k];
      var low = (k === 'stamina' || k === 'mood') && v <= 20;
      return '<div class="stat stat-' + k + (low ? ' low' : '') + '">' +
        '<span class="stat-label">' + L[k] + '</span>' +
        '<span class="bar"><span class="fill" style="width:' + v + '%"></span></span>' +
        '<span class="stat-val">' + v + '</span>' +
        '<i class="delta" data-delta="' + k + '"></i></div>';
    }).join('');
  }

  function renderSlots() {
    var s = state;
    var list = s.phase === 'plan' ? ui.plan : s.actions;
    var html = '';
    for (var i = 0; i < E.CFG.SLOTS; i++) {
      if (i >= s.slots) {
        html += '<div class="slot locked">違規舍</div>';
        continue;
      }
      var a = list[i];
      if (a) {
        var def = D.actions[a.id];
        var sub = a.target ? '<small>' + esc(D.characters[a.target].name) + '</small>' : '';
        html += '<button class="slot filled" data-slot="' + i + '"' + (s.phase === 'plan' ? '' : ' disabled') + '>' +
          '<span class="slot-icon">' + def.icon + '</span><span>' + def.name + '</span>' + sub + '</button>';
      } else {
        var empty = s.phase === 'sick' ? '病舍中' : (s.phase === 'plan' ? '空' : '—');
        html += '<div class="slot empty">' + empty + '</div>';
      }
    }
    $('slots').innerHTML = html;
    if (s.phase === 'plan') {
      Array.prototype.forEach.call($('slots').querySelectorAll('[data-slot]'), function (b) {
        b.onclick = function () { ui.plan.splice(+b.dataset.slot, 1); render(); };
      });
    }
  }

  function card(inner, cls) { return '<div class="card ' + (cls || '') + '">' + inner + '</div>'; }

  function renderMain() {
    var main = $('main');
    if (ui.view) return renderView(main);
    switch (state.phase) {
      case 'plan': return renderPlan(main);
      case 'sick': return renderSick(main);
      case 'events': return renderEvent(main);
      case 'summary': return renderSummary(main);
      case 'demoEnd': return renderDemoEnd(main);
    }
  }

  /* 排行動 */
  function previewRisk() {
    var talks = ui.plan.filter(function (a) { return a.id === 'talk'; }).length;
    return Math.round(Math.min(E.CFG.RISK_MAX, E.CFG.RISK_BASE + state.stats.mouth * E.CFG.RISK_PER_MOUTH + talks * E.CFG.RISK_PER_TALK));
  }

  function plannedCost() {
    return ui.plan.reduce(function (t, a) { return t + (D.actions[a.id].cost || 0); }, 0);
  }

  function renderPlan(main) {
    var s = state, full = ui.plan.length >= s.slots;
    var ws = s.workshop ? D.workshops[s.workshop] : null;
    var btns = Object.keys(D.actions).map(function (id) {
      var a = D.actions[id];
      var hint = a.hint;
      if (id === 'work' && ws) hint = ws.name + '・+' + ws.pay + ' 元・體力' + (ws.stamina + (a.fx.stamina || 0));
      var disabled = full || (a.cost && s.money - plannedCost() < a.cost);
      return '<button class="act" data-act="' + id + '"' + (disabled ? ' disabled' : '') + '>' +
        '<span class="act-icon">' + a.icon + '</span><span class="act-name">' + a.name + '</span>' +
        '<span class="act-hint">' + esc(hint) + '</span></button>';
    }).join('');
    var lock = s.slots < E.CFG.SLOTS ? '<p class="note warn">你在違規舍，這個月只能排 ' + s.slots + ' 個行動。</p>' : '';
    main.innerHTML = card(
      '<h2>排這個月的行動（' + ui.plan.length + '/' + s.slots + '）</h2>' + lock +
      '<div class="acts">' + btns + '</div>' +
      '<p class="note">本月預估違規機率：<b>' + previewRisk() + '%</b>（嘴砲值越高、打屁越多越危險）</p>' +
      '<button class="btn primary wide" id="btn-go"' + (full ? '' : ' disabled') + '>執行本月行動</button>'
    );
    Array.prototype.forEach.call(main.querySelectorAll('[data-act]'), function (b) {
      b.onclick = function () { addAction(b.dataset.act); };
    });
    $('btn-go').onclick = function () {
      var d = E.submitActions(state, ui.plan);
      ui.plan = [];
      ui.view = { type: 'actions', deltas: d };
      autosave();
      render();
      flashDeltas(d);
    };
  }

  function addAction(id) {
    if (ui.plan.length >= state.slots) return;
    if (D.actions[id].needTarget) {
      var mates = Object.keys(state.mates);
      openModal('<h2>跟誰打屁？</h2><div class="mate-pick">' + mates.map(function (m) {
        var c = D.characters[m];
        return '<button class="btn mate-btn" data-m="' + m + '">' + pixel(m, 40) +
          '<span>' + c.name + '<small>好感 ' + state.mates[m].aff + '</small></span></button>';
      }).join('') + '</div>', function (box) {
        Array.prototype.forEach.call(box.querySelectorAll('[data-m]'), function (b) {
          b.onclick = function () { ui.plan.push({ id: id, target: b.dataset.m }); closeModal(); render(); };
        });
      });
      return;
    }
    ui.plan.push({ id: id });
    render();
  }

  /* 病舍 */
  function renderSick(main) {
    var ev = D.systemEvents.sick;
    main.innerHTML = card('<div class="ev-head">' + pixel(ev.who, 56) + '<h2>' + ev.title + '</h2></div>' +
      paras(ev.text) + '<button class="btn primary wide" id="btn-sick">在病舍躺一個月</button>', 'event');
    $('btn-sick').onclick = function () {
      var d = E.resolveSick(state);
      autosave();
      ui.view = { type: 'actions', deltas: d, sick: true };
      render();
      flashDeltas(d);
    };
  }

  /* 事件 */
  function renderEvent(main) {
    var ev = E.currentEvent(state);
    if (!ev) { main.innerHTML = card('<p>（事件資料遺失）</p>'); return; }
    var c = D.characters[ev.who] || D.characters.sys;
    var counter = state.evStage === 'pre' ? '月初' : '事件 ' + (state.evIndex + 1) + '/' + state.pending.length;
    var choices = E.choicesOf(state, ev).map(function (ch) {
      return '<button class="choice" data-c="' + ch.index + '"' + (ch.ok ? '' : ' disabled') + '>' +
        esc(ch.text) + (ch.ok ? '' : '<small class="lock">🔒 ' + esc(ch.reason) + '</small>') + '</button>';
    }).join('');
    main.innerHTML = card(
      '<div class="ev-head">' + pixel(ev.who, 56) + '<div><small class="ev-who">' + esc(c.name) + '・' + counter + '</small>' +
      '<h2>' + esc(ev.title) + '</h2></div></div>' +
      '<div class="ev-text">' + paras(ev.text) + '</div><div class="choices">' + choices + '</div>', 'event');
    Array.prototype.forEach.call(main.querySelectorAll('[data-c]'), function (b) {
      b.onclick = function () {
        var r = E.choose(state, +b.dataset.c);
        autosave();
        ui.view = { type: 'result', title: ev.title, who: ev.who, result: r.result, deltas: r.deltas };
        render();
        flashDeltas(r.deltas);
      };
    });
  }

  function renderView(main) {
    var v = ui.view;
    if (v.type === 'actions') {
      var title = v.sick ? '病舍休養結束' : '本月行動結果';
      main.innerHTML = card('<h2>' + title + '</h2>' + (fmtDeltas(v.deltas) || '<p>沒什麼變化。</p>') +
        '<button class="btn primary wide" id="btn-next">看看這個月發生什麼事</button>');
    } else {
      main.innerHTML = card('<div class="ev-head">' + pixel(v.who, 40) + '<h2>' + esc(v.title) + '</h2></div>' +
        '<div class="ev-text">' + paras(v.result) + '</div>' + fmtDeltas(v.deltas) +
        '<button class="btn primary wide" id="btn-next">繼續</button>', 'event result');
    }
    $('btn-next').onclick = function () { ui.view = null; render(); window.scrollTo(0, 0); };
  }

  /* 月底結算 */
  function renderSummary(main) {
    var r = state.report;
    var sc = r.scores;
    var gradeLine = r.promoted
      ? '<p class="big good">🎉 升上' + E.GRADE_NAME[r.grade] + '！</p>'
      : '<p>累進進度：' + E.GRADE_NAME[r.grade] + (r.need ? '（' + r.gradePts + '/' + r.need + '）' : '（最高級）') + '</p>';
    var viol = r.violation
      ? '<p class="bad">⚠ 違規被抓（機率 ' + r.riskPct + '%）：' + esc(r.violation) + '</p>'
      : '<p class="good">✔ 本月沒有違規（機率 ' + r.riskPct + '%）</p>';
    var ach = (r.newAch || []).map(function (id) {
      var a = D.achievements.filter(function (x) { return x.id === id; })[0];
      return '<p class="ach">🏆 成就解鎖：' + esc(a.name) + '</p>';
    }).join('');
    main.innerHTML = card(
      '<h2>第 ' + r.month + ' 月・月底結算</h2>' +
      '<p>勞作金收入：<b>' + r.earned + '</b> 元</p>' + viol +
      '<div class="score"><span>教化 ' + sc.edu + '/4</span><span>作業 ' + sc.work + '/4</span><span>操行 ' + sc.conduct + '/4</span><b>＝ ' + sc.total + ' 分</b></div>' +
      gradeLine +
      '<p class="sub">每月自然變化：</p>' + fmtDeltas(r.decay) +
      (r.sick ? '<p class="bad">🚑 撐不住了，下個月要進病舍（行動作廢）。</p>' : '') + ach +
      '<button class="btn primary wide" id="btn-month">進入下個月</button>', 'summary');
    if (r.newAch && r.newAch.length && !r._metaSaved) {
      S.unlockAchievements(r.newAch);
      r._metaSaved = true;
      autosave();
    }
    $('btn-month').onclick = function () {
      E.nextMonth(state);
      autosave();
      render();
      window.scrollTo(0, 0);
    };
  }

  function renderDemoEnd(main) {
    var s = state;
    main.innerHTML = card(
      '<h2>第一章「新收適應」結束</h2>' +
      '<p>這是第一階段體驗版，到第 6 個月為止。之後的章節、假釋、復出篇與結局會在下一階段補上。</p>' +
      '<div class="score"><span>級別 ' + E.GRADE_NAME[s.grade] + '</span><span>違規 ' + s.violations + ' 次</span>' +
      '<span>病舍 ' + s.sickCount + ' 次</span><span>勞作金累計 ' + s.totalEarned + ' 元</span></div>' +
      '<p>工場：' + (s.workshop ? D.workshops[s.workshop].name : '—') + '｜作業成績 ' + E.workAvg(s) + '｜企劃 ' + s.plan + '</p>' +
      '<p>老董好感 ' + s.mates.lao.aff + '｜阿伯好感 ' + s.mates.bo.aff + '</p>' +
      '<div class="row-btns"><button class="btn" id="btn-title">回標題</button><button class="btn primary" id="btn-again">再玩一次</button></div>',
      'summary');
    $('btn-title').onclick = showTitle;
    $('btn-again').onclick = function () { S.countRun(); startGame(E.newState()); };
  }

  /* ───── 選單視窗 ───── */
  function openShop() {
    var s = state;
    var lock = s.shopLock > 0 ? '<p class="note warn">違規處分中：暫停使用合作社與自費物品。</p>' : '';
    var rows = Object.keys(D.items).map(function (id) {
      var it = D.items[id], have = s.items[id] || 0;
      return '<div class="shop-row"><div><b>' + it.name + '</b> <small>' + it.price + ' 元・持有 ' + have + '</small>' +
        '<small class="desc">' + esc(it.desc) + '</small>' + fmtDeltas(it.fx) + '</div>' +
        '<div class="shop-btns"><button class="btn sm" data-buy="' + id + '"' + (s.shopLock || s.money < it.price ? ' disabled' : '') + '>買</button>' +
        '<button class="btn sm" data-use="' + id + '"' + (s.shopLock || !have ? ' disabled' : '') + '>用</button></div></div>';
    }).join('');
    openModal('<h2>合作社</h2><p>勞作金：<b>' + s.money + '</b> 元</p>' + lock + rows, function (box) {
      Array.prototype.forEach.call(box.querySelectorAll('[data-buy]'), function (b) {
        b.onclick = function () {
          var r = E.buy(state, b.dataset.buy);
          if (!r.ok) return toast(r.reason);
          toast('買了' + D.items[b.dataset.buy].name);
          autosave(); render(); openShop(); flashDeltas(r.deltas);
        };
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-use]'), function (b) {
        b.onclick = function () {
          var r = E.useItem(state, b.dataset.use);
          if (!r.ok) return toast(r.reason);
          toast('用了' + D.items[b.dataset.use].name);
          autosave(); render(); openShop(); flashDeltas(r.deltas);
        };
      });
    });
  }

  function openMates() {
    var rows = Object.keys(state.mates).map(function (m) {
      var c = D.characters[m], a = state.mates[m].aff;
      return '<div class="mate-row">' + pixel(m, 48) + '<div><b>' + c.name + '</b> <small>' + c.role + '</small>' +
        '<small class="desc">' + esc(c.desc) + '</small>' +
        '<div class="bar small"><span class="fill" style="width:' + a + '%"></span></div><small>好感 ' + a + '</small></div></div>';
    }).join('');
    openModal('<h2>室友</h2>' + rows + '<p class="note">其他室友會在下一階段入住。</p>');
  }

  function openLog() {
    var rows = state.log.slice().reverse().map(function (l) {
      return '<li><small>第' + l.m + '月</small> ' + esc(l.t) + '</li>';
    }).join('');
    openModal('<h2>紀錄</h2><ul class="log">' + (rows || '<li>還沒有紀錄</li>') + '</ul>');
  }

  function openSaves() {
    function slotRow(slot, label) {
      var inf = S.info(slot);
      var desc = inf ? '第 ' + inf.month + ' 月・' + E.GRADE_NAME[inf.grade] + '・' + fmtTime(inf.at) : '（空）';
      var saveBtn = slot !== 'auto' && state ? '<button class="btn sm" data-save="' + slot + '">存到這格</button>' : '';
      var loadBtn = inf ? '<button class="btn sm" data-load="' + slot + '">讀取</button>' : '';
      return '<div class="save-row"><div><b>' + label + '</b><small>' + desc + '</small></div><div class="shop-btns">' + saveBtn + loadBtn + '</div></div>';
    }
    var html = '<h2>存檔</h2>' + slotRow('auto', '自動存檔') + slotRow(1, '存檔 1') + slotRow(2, '存檔 2') + slotRow(3, '存檔 3') +
      '<h3>存檔碼</h3><p class="note">把存檔碼貼到記事本保存，換電腦或手機也能接著玩。</p>' +
      (state ? '<button class="btn sm" id="btn-export">產生存檔碼</button>' : '') +
      '<textarea id="code" rows="3" placeholder="在這裡貼上存檔碼"></textarea>' +
      '<div class="row-btns">' + (state ? '<button class="btn sm" id="btn-copy">複製</button>' : '') +
      '<button class="btn sm primary" id="btn-import">用存檔碼讀取</button></div>';
    openModal(html, function (box) {
      Array.prototype.forEach.call(box.querySelectorAll('[data-save]'), function (b) {
        b.onclick = function () {
          var slot = +b.dataset.save;
          var go = function () { S.write(slot, state); toast('已存到存檔 ' + slot); openSaves(); };
          if (S.info(slot)) confirmBox('存檔 ' + slot + ' 已經有資料，要覆蓋嗎？', '覆蓋', go); else go();
        };
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-load]'), function (b) {
        b.onclick = function () {
          var slot = b.dataset.load === 'auto' ? 'auto' : +b.dataset.load;
          var go = function () {
            try { var s = S.read(slot); closeModal(); startGame(s); toast('讀取完成'); } catch (e) { toast(e.message); }
          };
          if (state) confirmBox('目前進度沒存的部分會消失，確定讀取？', '讀取', go); else go();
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
        if (navigator.clipboard && !ok) navigator.clipboard.writeText(ta.value).then(function () { toast('已複製'); }, function () { toast('請手動複製'); });
        else toast(ok ? '已複製' : '請手動複製');
      };
      $('btn-import').onclick = function () {
        try {
          var s = S.importCode($('code').value);
          closeModal(); startGame(s); toast('存檔碼讀取完成');
        } catch (e) { toast(e.message); }
      };
    });
  }

  function openGallery() {
    var m = S.meta();
    var ends = D.endings.map(function (e) {
      var got = m.endings.indexOf(e.id) >= 0;
      var name = got ? e.name : (e.hidden ? '？？？' : e.name);
      var desc = got ? e.desc : (e.hidden ? '隱藏結局' : '尚未達成');
      return '<div class="gal ' + (got ? 'got' : '') + '"><b>' + esc(name) + '</b><small>' + esc(desc) + '</small></div>';
    }).join('');
    var achs = D.achievements.map(function (a) {
      var got = m.achievements.indexOf(a.id) >= 0;
      return '<div class="gal ' + (got ? 'got' : '') + '"><b>' + (got ? '🏆 ' : '🔒 ') + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></div>';
    }).join('');
    openModal('<h2>結局圖鑑（' + m.endings.length + '/' + D.endings.length + '）</h2><div class="gallery">' + ends + '</div>' +
      '<h2>成就（' + m.achievements.length + '/' + D.achievements.length + '）</h2><div class="gallery">' + achs + '</div>' +
      '<p class="note">已玩 ' + m.runs + ' 輪。圖鑑與成就跨輪保留。</p>');
  }

  function openMenu() {
    openModal('<h2>選單</h2><div class="menu">' +
      '<button class="btn wide" id="m-gal">結局圖鑑與成就</button>' +
      '<button class="btn wide" id="m-help">怎麼玩</button>' +
      '<button class="btn wide" id="m-title">回標題畫面（已自動存檔）</button></div>', function () {
      $('m-gal').onclick = openGallery;
      $('m-help').onclick = openHelp;
      $('m-title').onclick = function () { autosave(); closeModal(); showTitle(); };
    });
  }

  function openHelp() {
    openModal('<h2>怎麼玩</h2>' + paras(
      '每個月：排 4 個行動 → 發生 1～2 個事件 → 月底結算。\n' +
      '體力或心情歸零會進病舍，下個月行動作廢。\n' +
      '嘴砲值高會解鎖好笑的選項，但違規機率也會變高。\n' +
      '粉絲熱度每月自然下降，寫信和外面的新聞可以撐住。\n' +
      '每月的教化、作業、操行分數會累積成「累進處遇」級別，級別越高，之後假釋越有利。\n' +
      '數值旁邊跳出的綠色是增加、紅色是減少、黃色是「說不上好壞」（例如嘴砲值）。'));
  }

  /* ───── 初始化 ───── */
  function init() {
    $('btn-new').onclick = function () {
      var go = function () { S.countRun(); startGame(E.newState()); };
      if (S.info('auto')) confirmBox('開新遊戲會覆蓋自動存檔（手動存檔不受影響）。', '開新遊戲', go); else go();
    };
    $('btn-continue').onclick = function () {
      try { startGame(S.read('auto')); } catch (e) { toast(e.message); }
    };
    $('btn-load').onclick = openSaves;
    $('btn-gallery').onclick = openGallery;
    $('nav-shop').onclick = openShop;
    $('nav-mates').onclick = openMates;
    $('nav-save').onclick = openSaves;
    $('nav-log').onclick = openLog;
    $('nav-menu').onclick = openMenu;
    $('modal-close').onclick = closeModal;
    $('modal').onclick = function (e) { if (e.target === $('modal')) closeModal(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    showTitle();
  }

  G.UI = { init: init, _state: function () { return state; } };
  document.addEventListener('DOMContentLoaded', init);
})(window);

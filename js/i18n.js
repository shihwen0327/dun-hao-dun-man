/*
 * 多國語言（沒有建置步驟，用最簡單的方式）
 *
 * 原文是繁體中文，直接寫在 data/*.js 和 js/*.js 裡。其他語言放在 i18n/<語言>.js：
 *   I18N_DICT[語言] = {
 *     data: { '事件路徑': ['原文', '譯文'], ... },   // 資料檔裡的文字，用「路徑」當 key（例：events.parole_offer.choices.2.text）
 *     ui:   { '原文': '譯文', ... },                 // 程式裡用 _T('原文') 包起來的文字
 *     glossary: { '名詞': '解釋', ... },              // 名詞小辭典整份換掉
 *     defaultName: 'Ayi', nick: 'name'               // 主角預設名字、室友怎麼叫你
 *   }
 * 原文改了但譯文還沒更新時（data 的原文對不上），先顯示原文（繁中），`node tools/i18n.js check` 會列出來。
 *
 * 語言決定順序：網址 ?lang=en → 上次選的（localStorage）→ 瀏覽器語言 → 繁體中文
 */
(function (G) {
  var LANGS = { 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English', ja: '日本語' };
  var KEY = 'dhdm_lang';

  function pick() {
    var q = null;
    try { q = (G.location && /[?&]lang=([\w-]+)/.exec(G.location.search)) || null; } catch (e) { q = null; }
    if (q && LANGS[q[1]]) return q[1];
    try { var s = G.localStorage && G.localStorage.getItem(KEY); if (s && LANGS[s]) return s; } catch (e) { /* 無痕模式 */ }
    var nav = ((G.navigator && (G.navigator.language || '')) || '').toLowerCase();
    if (/^zh-(cn|sg|hans)/.test(nav)) return 'zh-CN';
    if (/^zh/.test(nav)) return 'zh-TW';
    if (/^ja/.test(nav)) return 'ja';
    if (/^en/.test(nav)) return 'en';
    return 'zh-TW';
  }

  var lang = (G.document ? pick() : 'zh-TW');
  var I = G.I18N = {
    lang: lang,
    LANGS: LANGS,
    dict: null,
    /* 給測試用：不重新載入頁面，直接換語言（字典要先載入） */
    force: function (l) { lang = l; I.lang = l; I.dict = null; },
    set: function (l) {
      if (!LANGS[l]) return;
      try { G.localStorage.setItem(KEY, l); } catch (e) { /* 無痕模式 */ }
      // 網址上帶了 ?lang= 的話也要換掉，不然重新整理又回去
      var u = G.location.pathname + G.location.search.replace(/([?&])lang=[\w-]+&?/, '$1').replace(/[?&]$/, '') + G.location.hash;
      G.location.replace(u);
    }
  };

  /* 繁中以外：同步載入那個語言的字典（沒有建置步驟，document.write 最簡單） */
  if (lang !== 'zh-TW' && G.document && G.document.readyState === 'loading') {
    G.document.write('<script src="i18n/' + lang + '.js"><\/script>');
  }

  /* 畫面上方數值的短名稱（英文字太長，手機放不下）；沒有就用原本的名稱 */
  I.hud = function (k) { var d = dict(); return (d && d.hud && d.hud[k]) || null; };
  function dict() {
    if (I.dict) return I.dict;
    I.dict = (G.I18N_DICT && G.I18N_DICT[lang]) || null;
    return I.dict;
  }

  /* 程式裡的文字：_T('原文')（不用 t，免得跟程式裡叫 t 的變數撞名） */
  G._T = function (s) {
    var d = dict();
    if (!d || !d.ui || s == null) return s;
    var r = d.ui[s];
    return r == null ? s : r;
  };

  /* 資料檔：走過 GAME_DATA，把有中文的字串換成譯文（路徑當 key） */
  var CJK = /[\u3400-\u9fff]/;
  var SKIP = { id: 1, who: 1, feud: 1, kind: 1, icon: 1, glossary: 1 };
  function keyOf(arr, x, i) { return x && typeof x === 'object' && typeof x.id === 'string' ? x.id : String(i); }
  /* 也給抽取工具用：對每個要翻的字串呼叫 fn(路徑, 原文)，回傳值不是 undefined 就換掉 */
  I.walk = function (D, fn) {
    (function w(o, path) {
      if (Array.isArray(o)) {
        for (var i = 0; i < o.length; i++) {
          var p = path.concat(keyOf(o, o[i], i));
          if (typeof o[i] === 'string') { if (CJK.test(o[i])) { var r = fn(p.join('.'), o[i]); if (r !== undefined) o[i] = r; } }
          else w(o[i], p);
        }
      } else if (o && typeof o === 'object') {
        for (var k in o) {
          if (!Object.prototype.hasOwnProperty.call(o, k) || SKIP[k]) continue;
          var v = o[k];
          if (typeof v === 'string') { if (CJK.test(v)) { var r2 = fn(path.concat(k).join('.'), v); if (r2 !== undefined) o[k] = r2; } }
          else if (v && typeof v === 'object') w(v, path.concat(k));
        }
      }
    })(D, []);
  };
  I.applyData = function (D) {
    var d = dict();
    if (!d || !D) return;
    var data = d.data || {};
    I.walk(D, function (id, src) {
      var e = data[id];
      if (!e) return undefined;
      return e[0] === src ? e[1] : undefined; // 原文改過、譯文還沒跟上：先顯示原文
    });
    if (d.glossary) D.glossary = d.glossary;
  };

  /* index.html 裡寫死的文字（標題頁、按鈕的 title 等） */
  I.translateDom = function (root) {
    var d = dict();
    if (!d || !d.ui || !root) return;
    var walker = G.document.createTreeWalker(root, 4 /* 文字 */);
    var n, list = [];
    while ((n = walker.nextNode())) list.push(n);
    list.forEach(function (node) {
      var raw = node.nodeValue, s = raw.trim();
      if (s && CJK.test(s) && d.ui[s] != null) node.nodeValue = raw.replace(s, d.ui[s]);
    });
    Array.prototype.forEach.call(root.querySelectorAll('[title],[aria-label],[placeholder]'), function (el) {
      ['title', 'aria-label', 'placeholder'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v && d.ui[v] != null) el.setAttribute(a, d.ui[v]);
      });
    });
  };

  /* 主角預設名字、室友叫你的方式 */
  I.defaultName = function () { var d = dict(); return (d && d.defaultName) || '阿椅'; };
  I.nick = function (name, isDefault) {
    var d = dict();
    if (!d) return isDefault ? '椅哥' : Array.from(name).slice(-1)[0] + '哥';
    if (d.nick === 'san') return name + 'さん';
    if (d.nick === 'ge') return isDefault ? d.defaultNick || name : Array.from(name).slice(-1)[0] + '哥';
    return name;
  };
})(typeof window !== 'undefined' ? window : globalThis);

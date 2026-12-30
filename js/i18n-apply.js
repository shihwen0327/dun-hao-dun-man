/* 資料都載入後、引擎載入前：把資料檔的文字換成目前語言（繁中就什麼都不做） */
(function (G) {
  var I = G.I18N;
  if (!I) return;
  I.applyData(G.GAME_DATA);
  var HTML_LANG = { 'zh-TW': 'zh-Hant-TW', 'zh-CN': 'zh-Hans-CN', en: 'en', ja: 'ja' };
  if (G.document) G.document.documentElement.lang = HTML_LANG[I.lang] || 'zh-Hant-TW';
})(typeof window !== 'undefined' ? window : globalThis);

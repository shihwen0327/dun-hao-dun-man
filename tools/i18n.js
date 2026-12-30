/*
 * 多國語言工具（Node，不用安裝套件）
 *
 *   node tools/i18n.js extract          把所有要翻譯的原文抽到 i18n/_source.json
 *   node tools/i18n.js build <語言>     把 i18n/<語言>.json（翻譯工作檔）轉成遊戲讀的 i18n/<語言>.js
 *   node tools/i18n.js check [語言...]  檢查缺漏、原文改過（過期）、佔位符／HTML 標籤對不上
 *
 * 翻譯工作檔 i18n/<語言>.json 的格式：
 *   { "defaultName": "Ayi", "nick": "name", "glossary": { 名詞: 解釋 },
 *     "ui":   { 原文: 譯文 },
 *     "data": { 路徑: [原文, 譯文] } }
 * 給譯者看的原文裡，主角名字「阿椅」寫成 {name}、暱稱「椅哥」寫成 {nick}；譯文也要用這兩個佔位符。
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const I18N_DIR = path.join(root, 'i18n');
const CODE = ['js/engine.js', 'js/save.js', 'js/world.js', 'js/minigames.js', 'js/mg-bag.js', 'js/mg-gym.js', 'js/mg-laundry.js', 'js/ui.js'];
const LANGS = ['zh-CN', 'en', 'ja'];
const CJK = /[\u3400-\u9fff]/;

function loadData() {
  global.window = undefined;
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  require(path.join(root, 'js/i18n.js'));
  html.match(/data\/[\w-]+\.js/g).forEach((f) => require(path.join(root, f)));
  return globalThis.GAME_DATA;
}

/* 程式裡 _T('...') 的字串 */
function uiStrings() {
  const set = new Set();
  CODE.forEach((f) => {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    const re = /(?<![\w.$])_T\(\s*('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")\s*\)/g;
    let m;
    while ((m = re.exec(src))) set.add(Function('return ' + m[1])());
  });
  // index.html 寫死的文字
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  (html.match(/>([^<>]+)</g) || []).forEach((x) => { const s = x.slice(1, -1).trim(); if (CJK.test(s)) set.add(s); });
  (html.match(/(?:title|aria-label|placeholder)="([^"]+)"/g) || []).forEach((x) => { const s = x.replace(/^[^"]+"|"$/g, ''); if (CJK.test(s)) set.add(s); });
  return [...set].filter((s) => CJK.test(s));
}

function dataStrings(D) {
  const out = {};
  globalThis.I18N.walk(D, (id, src) => { out[id] = src; return undefined; });
  return out;
}

/* 給譯者看的版本：主角名字換成佔位符 */
const forTranslator = (s) => s.replace(/阿椅/g, '{name}').replace(/椅哥/g, '{nick}');

function placeholders(s) {
  return ((s.match(/\{\w+\}/g) || []).concat(s.match(/<\/?[a-z][^>]*>/gi) || []).map((x) => x.replace(/\s+[\w-]+="[^"]*"/g, ''))).sort().join('|');
}

function extract() {
  const D = loadData();
  const data = dataStrings(D);
  const ui = uiStrings();
  const src = { data: {}, ui: {}, glossary: D.glossary };
  Object.keys(data).forEach((k) => { src.data[k] = forTranslator(data[k]); });
  ui.forEach((s) => { src.ui[s] = forTranslator(s); });
  if (!fs.existsSync(I18N_DIR)) fs.mkdirSync(I18N_DIR);
  fs.writeFileSync(path.join(I18N_DIR, '_source.json'), JSON.stringify(src, null, 1) + '\n');
  const chars = (o) => Object.values(o).join('').length;
  console.log('資料 ' + Object.keys(src.data).length + ' 段（' + chars(src.data) + ' 字）、程式 ' + ui.length + ' 段（' + chars(src.ui) + ' 字）、名詞 ' + Object.keys(D.glossary).length + ' 條');
}

/* 譯文裡的 {name}/{nick} 換回原本的「阿椅／椅哥」：遊戲裡所有換名字的地方（fill、小遊戲）都認得這兩個字 */
const back = (s) => String(s).replace(/\{name\}/g, '阿椅').replace(/\{nick\}/g, '椅哥');
function build(lang) {
  const w = JSON.parse(fs.readFileSync(path.join(I18N_DIR, lang + '.json'), 'utf8'));
  const D = loadData();
  const data = dataStrings(D);
  const out = { defaultName: w.defaultName, nick: w.nick, defaultNick: w.defaultNick, hud: w.hud, glossary: w.glossary, ui: {}, data: {} };
  if (out.glossary) Object.keys(out.glossary).forEach((k) => { out.glossary[k] = back(out.glossary[k]); });
  Object.keys(w.ui || {}).forEach((k) => { if (w.ui[k] != null) out.ui[k] = back(w.ui[k]); });
  Object.keys(w.data || {}).forEach((k) => {
    const e = w.data[k];
    if (!e || e[1] == null || e[1] === '') return;
    out.data[k] = [data[k] != null && forTranslator(data[k]) === e[0] ? data[k] : e[0], back(e[1])];
  });
  const js = '/* 由 tools/i18n.js build 產生，不要手改：請改 i18n/' + lang + '.json */\n' +
    '(function (G) { (G.I18N_DICT = G.I18N_DICT || {})[' + JSON.stringify(lang) + '] = ' + JSON.stringify(out) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n';
  fs.writeFileSync(path.join(I18N_DIR, lang + '.js'), js);
  console.log(lang + '.js：程式 ' + Object.keys(out.ui).length + ' 段、資料 ' + Object.keys(out.data).length + ' 段');
}

function check(langs) {
  const D = loadData();
  const data = dataStrings(D);
  const ui = uiStrings();
  let bad = 0;
  (langs.length ? langs : LANGS).forEach((lang) => {
    const f = path.join(I18N_DIR, lang + '.json');
    if (!fs.existsSync(f)) { console.log('【' + lang + '】還沒有翻譯檔'); bad++; return; }
    const w = JSON.parse(fs.readFileSync(f, 'utf8'));
    const miss = [], stale = [], ph = [];
    ui.forEach((s) => {
      const tr = w.ui && w.ui[s];
      if (tr == null) miss.push('ui: ' + s); // 空字串＝這段在該語言不用寫（例如「第 3 月」的「月」）
      else if (placeholders(forTranslator(s)) !== placeholders(tr)) ph.push('ui: ' + s + ' → ' + tr);
    });
    Object.keys(data).forEach((k) => {
      const e = w.data && w.data[k];
      if (!e || e[1] == null || e[1] === '') miss.push('data: ' + k);
      else if (e[0] !== forTranslator(data[k])) stale.push(k);
      else if (placeholders(e[0]) !== placeholders(e[1])) ph.push(k + ' → ' + e[1]);
    });
    if (!w.glossary || Object.keys(w.glossary).length < Object.keys(D.glossary).length) miss.push('glossary');
    console.log('【' + lang + '】缺 ' + miss.length + '、原文改過 ' + stale.length + '、佔位符對不上 ' + ph.length);
    miss.slice(0, 10).forEach((x) => console.log('  缺：' + x));
    stale.slice(0, 10).forEach((x) => console.log('  過期：' + x));
    ph.slice(0, 10).forEach((x) => console.log('  佔位符：' + x));
    bad += miss.length + stale.length + ph.length;
  });
  process.exitCode = bad ? 1 : 0;
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'extract') extract();
else if (cmd === 'build') args.forEach(build);
else if (cmd === 'check') check(args);
else console.log('用法：node tools/i18n.js extract | build <語言> | check [語言...]');

/* 多國語言：字典齊全、資料換得進去、名字佔位符正確（每個測試檔各自一個行程，改資料不影響其他測試） */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const LANGS = ['zh-CN', 'en', 'ja'].filter((l) => fs.existsSync(path.join(root, 'i18n', l + '.json')));

test('每個語言的翻譯檔都沒有缺漏、過期或佔位符錯誤', () => {
  for (const l of LANGS) {
    const out = execFileSync(process.execPath, [path.join(root, 'tools/i18n.js'), 'check', l], { encoding: 'utf8' });
    assert.match(out, /缺 0、原文改過 0、佔位符對不上 0/, out);
  }
});

test('換成其他語言後，事件文字、名詞小辭典、預設名字都會換', () => {
  require(path.join(root, 'js/i18n.js'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html.match(/data\/[\w-]+\.js/g).forEach((f) => require(path.join(root, f)));
  const D = globalThis.GAME_DATA;
  const before = D.events.find((e) => e.id === 'parole_offer').text;
  const lang = LANGS.indexOf('en') >= 0 ? 'en' : 'zh-CN';
  require(path.join(root, 'i18n', lang + '.js'));
  globalThis.I18N.force(lang);
  globalThis.I18N.applyData(D);
  require(path.join(root, 'js/engine.js'));
  const E = globalThis.Engine;
  const after = D.events.find((e) => e.id === 'parole_offer').text;
  assert.notStrictEqual(after, before);
  assert.ok(Object.keys(D.glossary).length >= 30);
  const s = E.newState(1, { trait: 'none' });
  const nm = E.fill(s, '{name}');
  assert.strictEqual(nm, globalThis.I18N.defaultName());
  s.name = 'Kai';
  assert.strictEqual(E.fill(s, '{name}'), 'Kai');
  assert.strictEqual(globalThis._T('不存在的字串'), '不存在的字串');
});

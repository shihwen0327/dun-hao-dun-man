/*
 * 下載／瀏覽次數（用 GitHub 內建的流量統計，免費）
 *   node tools/stats.js
 * 需要先用 gh 登入（gh auth login）。GitHub 只保留最近 14 天的流量，
 * 所以每次執行都會把結果累加存到 docs/stats.json，長期追蹤用。
 */
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO = process.env.DHDM_REPO || 'shihwen0327/dun-hao-dun-man';
const gh = (p) => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8' }));
const file = path.join(__dirname, '..', 'docs', 'stats.json');
const hist = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { views: {}, clones: {} };

const views = gh('repos/' + REPO + '/traffic/views');
const clones = gh('repos/' + REPO + '/traffic/clones');
views.views.forEach((d) => { hist.views[d.timestamp.slice(0, 10)] = { count: d.count, uniques: d.uniques }; });
clones.clones.forEach((d) => { hist.clones[d.timestamp.slice(0, 10)] = { count: d.count, uniques: d.uniques }; });
let dl = 0;
try { gh('repos/' + REPO + '/releases').forEach((r) => r.assets.forEach((a) => { dl += a.download_count; })); } catch (e) { /* 還沒有 Release */ }
fs.writeFileSync(file, JSON.stringify(hist, null, 1) + '\n');

const sum = (o, k) => Object.values(o).reduce((t, d) => t + d[k], 0);
console.log('最近 14 天：瀏覽 ' + views.count + ' 次（' + views.uniques + ' 人）、下載原始碼 ' + clones.count + ' 次（' + clones.uniques + ' 人）');
console.log('累計（從開始追蹤）：瀏覽 ' + sum(hist.views, 'count') + ' 次、下載原始碼 ' + sum(hist.clones, 'count') + ' 次、Release 壓縮檔下載 ' + dl + ' 次');

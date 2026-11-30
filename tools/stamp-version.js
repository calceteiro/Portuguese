#!/usr/bin/env node
/*
 * Штамп версии. Запуск из корня репозитория:
 *
 *     node tools/stamp-version.js           — проставить версию, если контент изменился
 *     node tools/stamp-version.js --check   — только проверить (код возврата 1 при расхождении)
 *
 * Версия — `ГГГГ-ММ-ДД.N` (дата последнего изменения и порядковый номер за
 * этот день) плюс короткий хэш содержимого index.html + sw.js. Её читают
 * четыре места, и все четыре обязаны совпадать:
 *   · version.json            — то, что приложение запрашивает с сервера (no-store);
 *   · index.html, APP_VERSION — то, что в этот момент запущено у ученика;
 *   · sw.js, VERSION          — делает sw.js новым при каждом релизе, поэтому
 *                               браузер видит обновление и ставит новый воркер.
 *
 * Хэш не зависит от машины: переводы строк нормализуются (core.autocrlf=true
 * на Windows даёт в рабочей копии CRLF, а в коммите LF), а сами строки с
 * версией перед хэшированием обнуляются — иначе штамп менял бы хэш, по
 * которому он же считается.
 *
 * Пишется автоматически перед каждым коммитом хуком tools/hooks/pre-commit
 * (подключение: git config core.hooksPath tools/hooks), проверяется в
 * tools/check.js.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const F = {
  html: path.join(ROOT, 'index.html'),
  sw: path.join(ROOT, 'sw.js'),
  json: path.join(ROOT, 'version.json')
};

const RE_HTML = /(var APP_VERSION = ")([^"]*)(";)/;
const RE_SW = /(const VERSION = ')([^']*)(';)/;

const lf = (s) => s.replace(/\r\n/g, '\n');

function hashOf(html, sw) {
  const h = crypto.createHash('sha256');
  h.update(lf(html).replace(RE_HTML, '$1$3'));
  h.update('\0');
  h.update(lf(sw).replace(RE_SW, '$1$3'));
  return h.digest('hex').slice(0, 8);
}

function read() {
  const html = fs.readFileSync(F.html, 'utf8');
  const sw = fs.readFileSync(F.sw, 'utf8');
  let json = null;
  try { json = JSON.parse(fs.readFileSync(F.json, 'utf8')); } catch (e) { /* нет или битый */ }
  const mh = html.match(RE_HTML), ms = sw.match(RE_SW);
  return { html, sw, json, htmlV: mh && mh[2], swV: ms && ms[2], hash: hashOf(html, sw) };
}

// Что не так (пустой массив — всё сходится).
function problems(s) {
  const out = [];
  if (!s.json || !s.json.v) return ['version.json нет или он без поля v'];
  if (s.htmlV !== s.json.v) out.push(`APP_VERSION в index.html («${s.htmlV}») ≠ version.json («${s.json.v}»)`);
  if (s.swV !== s.json.v) out.push(`VERSION в sw.js («${s.swV}») ≠ version.json («${s.json.v}»)`);
  if (s.json.hash !== s.hash) out.push(`хэш version.json («${s.json.hash}») не равен хэшу содержимого («${s.hash}») — index.html или sw.js менялись после штампа`);
  return out;
}

function today() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function stamp() {
  const s = read();
  if (!RE_HTML.test(s.html)) throw new Error('в index.html нет строки var APP_VERSION = "…";');
  if (!RE_SW.test(s.sw)) throw new Error("в sw.js нет строки const VERSION = '…';");
  if (!problems(s).length) return { changed: false, v: s.json.v, hash: s.hash };
  const day = today();
  const prev = s.json && /^(\d{4}-\d{2}-\d{2})\.(\d+)$/.exec(s.json.v || '');
  const n = prev && prev[1] === day ? Number(prev[2]) + 1 : 1;
  const v = day + '.' + n;
  // Заменяем только саму строку: переводы строк в остальном файле не трогаем.
  fs.writeFileSync(F.html, s.html.replace(RE_HTML, '$1' + v + '$3'));
  fs.writeFileSync(F.sw, s.sw.replace(RE_SW, '$1' + v + '$3'));
  const hash = hashOf(fs.readFileSync(F.html, 'utf8'), fs.readFileSync(F.sw, 'utf8'));
  fs.writeFileSync(F.json, JSON.stringify({ v, hash }) + '\n');
  return { changed: true, v, hash };
}

module.exports = { read, problems, stamp, hashOf };

if (require.main === module) {
  if (process.argv.includes('--check')) {
    const p = problems(read());
    if (p.length) { p.forEach((x) => console.log('  ФЕЙЛ ' + x)); process.exit(1); }
    console.log('версия сходится');
  } else {
    const r = stamp();
    console.log(r.changed ? `версия ${r.v} (${r.hash})` : `без изменений: ${r.v} (${r.hash})`);
  }
}

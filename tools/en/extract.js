#!/usr/bin/env node
'use strict';
/*
 * Достаёт из index.html русские строки темы или главы, которым ещё нужен
 * английский, и кладёт их в tools/en/work/<id>.json для Gemini.
 *
 *   node tools/en/extract.js ser
 *   node tools/en/extract.js ser estar servsestar      (пачка — по файлу на тему)
 *   node tools/en/extract.js rev08
 *
 * Запись: { key, h, kind, ru, ctx, en: "" }
 *   key  — адрес: <id>/<тег>[n-й такой тег на экране] (+ @атрибут)
 *   h    — хэш ru; apply сверяет им, не изменилась ли строка с тех пор
 *   kind — html (innerHTML → data-en) | qitem (задание целиком) | attr (атрибут)
 *   ctx  — подсказка переводчику
 *
 * Опции: --file <путь> (другой index.html), --out <папка>, --force
 * (перезаписать json, в котором уже есть переводы).
 * index.html скрипт не меняет.
 */

const fs = require('fs');
const path = require('path');
const lib = require('./lib.js');

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const fileOpt = opt('--file');
const outDir = opt('--out') || path.join(__dirname, 'work');
const force = flag('--force');
const ids = args.filter((a) => !a.startsWith('--'));
if (!ids.length) { console.error('usage: node tools/en/extract.js <id темы|главы> [id …] [--file index.html] [--out dir] [--force]'); process.exit(2); }

const { html } = lib.loadHtml(fileOpt);
fs.mkdirSync(outDir, { recursive: true });
let bad = 0;

for (const id of ids) {
  const res = lib.pending(html, id);
  if (!res) { console.error(id + ': экрана screen-' + id + ' нет в index.html'); bad = 1; continue; }
  const out = path.join(outDir, id + '.json');
  if (fs.existsSync(out) && !force) {
    try {
      const old = JSON.parse(fs.readFileSync(out, 'utf8'));
      if (old.some((r) => r.en)) { console.error(id + ': ' + path.relative(process.cwd(), out) + ' уже содержит переводы — не затираю (--force, если так и надо)'); bad = 1; continue; }
    } catch (e) { /* битый json — перезапишем */ }
  }
  const items = res.items.map(({ key, h, kind, ru, ctx, en }) => ({ key, h, kind, ru, ctx, en }));
  fs.writeFileSync(out, JSON.stringify(items, null, 1) + '\n');
  const byKind = {};
  for (const r of items) byKind[r.kind] = (byKind[r.kind] || 0) + 1;
  const words = items.reduce((s, r) => s + lib.plain(r.ru).split(/\s+/).length, 0);
  console.log(id + ': ' + items.length + ' строк (' + Object.entries(byKind).map(([k, v]) => k + ' ' + v).join(', ') + '), ~' + words + ' русских слов → ' + path.relative(process.cwd(), out));
  if (!items.length) console.log('  (переводить нечего: у всех русских строк экрана уже есть data-en)');
  for (const w of res.warnings) { console.log('  ВНИМАНИЕ ' + w); bad = bad || 0; }
  if (res.warnings.length) console.log('  ↑ эти места автомат не берёт: переведи руками или поправь правила в tools/en/lib.js');
}
process.exit(bad);

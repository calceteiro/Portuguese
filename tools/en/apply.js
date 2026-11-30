#!/usr/bin/env node
'use strict';
/*
 * Вставляет английский из tools/en/work/<id>.json в index.html (data-en и
 * родственные атрибуты). Всё или ничего: при любой отклонённой записи файл
 * не трогается; --force-partial вставляет только прошедшие.
 *
 *   node tools/en/apply.js ser
 *   node tools/en/apply.js ser estar            (по очереди, у каждой темы свой отчёт)
 *   node tools/en/apply.js ser --file копия.html  (на копии; также EN_INDEX=путь)
 *   node tools/en/apply.js ser --json путь.json
 *   node tools/en/apply.js ser --dry            (проверить, ничего не писать)
 *
 * EN_READY_TOPICS скрипт НЕ трогает: тему добавляют вручную после проверки.
 * Коды выхода: 0 — всё вставлено; 1 — есть отклонённые, файл не тронут;
 * 3 — --force-partial, вставлено только прошедшее.
 */

const fs = require('fs');
const path = require('path');
const lib = require('./lib.js');

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const fileOpt = opt('--file');
const jsonOpt = opt('--json');
const partial = flag('--force-partial');
const dry = flag('--dry');
const ids = args.filter((a) => !a.startsWith('--'));
if (!ids.length) { console.error('usage: node tools/en/apply.js <id> [id …] [--file index.html] [--json work.json] [--force-partial] [--dry]'); process.exit(2); }
if (jsonOpt && ids.length > 1) { console.error('--json — только с одним id'); process.exit(2); }

const { file } = lib.loadHtml(fileOpt);
let exit = 0;

for (const id of ids) {
  let { html } = lib.loadHtml(fileOpt);               // свежий: предыдущая тема могла его изменить
  const jf = jsonOpt || path.join(__dirname, 'work', id + '.json');
  console.log('\n== ' + id + ' ==');
  let recs;
  try {
    let text = fs.readFileSync(jf, 'utf8').trim();
    // Gemini иногда оборачивает ответ в ```json — это ошибка промпта, но не повод терять работу
    const fence = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
    if (fence) { text = fence[1]; console.log('  замечание: ответ был в markdown-обёртке — снял её'); }
    recs = JSON.parse(text);
  } catch (e) { console.log('  не прочитал ' + path.relative(process.cwd(), jf) + ': ' + e.message); exit = exit || 1; continue; }
  if (!Array.isArray(recs)) { console.log('  json должен быть массивом записей'); exit = exit || 1; continue; }

  const res = lib.pending(html, id);
  if (!res) { console.log('  экрана screen-' + id + ' нет'); exit = exit || 1; continue; }
  const byKey = new Map(res.items.map((i) => [i.key, i]));
  const byHash = new Map();
  for (const i of res.items) byHash.set(i.h, byHash.has(i.h) ? null : i);   // null — хэш не уникален

  const ok = [], rejected = [], flags = [], notes = [];
  const used = new Set();
  recs.forEach((r, n) => {
    const tag = '#' + (n + 1) + ' ' + (r && r.key ? r.key : '(без key)');
    const reject = (...why) => rejected.push({ tag, why, ru: r && r.ru });
    if (!r || typeof r !== 'object' || typeof r.key !== 'string') return reject('нет поля key');
    if (!r.key.startsWith(id + '/')) return reject('key не из этой темы');
    let cur = byKey.get(r.key);
    if (cur && r.h && cur.h !== r.h) {
      const moved = byHash.get(r.h);
      if (moved) { notes.push(tag + ': строка в index.html изменилась по этому адресу, нашёл по хэшу → ' + moved.key); cur = moved; }
      else return reject('ru в index.html изменился с момента extract (хэш не совпал) — сделай extract заново');
    }
    if (!cur && r.h && byHash.get(r.h)) { cur = byHash.get(r.h); notes.push(tag + ': адрес сдвинулся, нашёл по хэшу → ' + cur.key); }
    if (!cur) return reject('по этому key нет непереведённой строки (уже переведена, удалена или адрес сдвинулся)');
    if (!r.h && lib.norm(String(r.ru || '')) !== cur.ru && lib.norm(String(r.ru || '').replace(/"/g, "'")) !== lib.norm(cur.ru.replace(/"/g, "'"))) return reject('нет h, а ru не совпадает с index.html');
    if (used.has(cur.key)) return reject('дубликат записи для ' + cur.key);
    const why = lib.validate(cur, r.en);
    if (why.length) return reject(...why);
    used.add(cur.key);
    ok.push({ cur, en: r.en });
    if (r.flag) flags.push({ key: cur.key, flag: r.flag, ru: cur.ru, en: r.en });
  });
  const missing = res.items.filter((i) => !used.has(i.key) && !rejected.some((x) => x.tag.includes(' ' + i.key)));
  for (const m of missing) rejected.push({ tag: m.key, why: ['этой строки нет в json (Gemini её пропустил)'], ru: m.ru });

  if (res.warnings.length) for (const w of res.warnings) console.log('  ВНИМАНИЕ (не покрыто автоматом) ' + w);
  for (const n of notes) console.log('  заметка: ' + n);

  const clip = (s) => String(s || '').replace(/\s+/g, ' ').slice(0, 70);
  console.log('  вставлено: ' + ok.length + ' · отклонено: ' + rejected.length + (flags.length ? ' · с пометкой flag: ' + flags.length : ''));
  const empty = rejected.filter((x) => x.why.length === 1 && x.why[0] === 'en пустой');
  if (empty.length > 5) {
    console.log('   ✗ en пустой у ' + empty.length + ' строк (Gemini не заполнил): ' + empty.slice(0, 4).map((x) => x.tag.split(' ').pop()).join(', ') + ' …');
  }
  for (const x of rejected.filter((y) => empty.length <= 5 || !empty.includes(y))) console.log('   ✗ ' + x.tag + ' «' + clip(x.ru) + '»\n       ' + x.why.join('\n       '));
  for (const f of flags) console.log('   ⚑ ' + f.key + ' — ' + f.flag + '\n       RU: ' + clip(f.ru) + '\n       EN: ' + clip(f.en));

  if (rejected.length && !partial) {
    console.log('  → index.html не тронут. Исправь json (или --force-partial, чтобы вставить только прошедшие).');
    exit = exit || 1; continue;
  }
  if (!ok.length) { console.log('  → вставлять нечего'); exit = exit || 1; continue; }
  if (dry) { console.log('  → --dry: файл не менялся'); continue; }

  // правки по смещениям, с конца файла к началу
  const edits = ok.map(({ cur, en }) => ({ at: cur.at, val: lib.enToAttr(en, cur.kind) }))
    .sort((a, b) => b.at.start - a.at.start);
  for (const { at, val } of edits) {
    const open = html.slice(at.start, at.openEnd);
    let next;
    const existing = new RegExp('(\\s' + at.attr + '=")[^"]*(")');
    if (existing.test(open)) next = open.replace(existing, (m, a, b) => a + val + b);   // пустой data-en-alt="" → заполняем
    else if (at.attr === 'data-en-alt' && /\salt="[^"]*"/.test(open)) next = open.replace(/(\salt="[^"]*")/, '$1 ' + at.attr + '="' + val + '"');
    else next = open.replace(/\s*\/?>$/, (e) => ' ' + at.attr + '="' + val + '"' + e);
    html = html.slice(0, at.start) + next + html.slice(at.openEnd);
  }

  // самопроверка: после вставки в экране не осталось ровно этих строк
  const after = lib.pending(html, id);
  const still = after.items.filter((i) => ok.some((o) => o.cur.key === i.key));
  if (still.length) { console.log('  ОШИБКА самопроверки: ' + still.length + ' строк после вставки всё ещё без перевода — файл не записан'); exit = exit || 1; continue; }

  fs.writeFileSync(file, html);
  console.log('  → записано в ' + path.relative(process.cwd(), file) + '; в экране ещё без английского: ' + after.items.length);
  console.log('  EN_READY_TOPICS не менялся — добавь «' + id + '» вручную после node tools/check.js и сверки смысла.');
  if (rejected.length) exit = 3;
}
process.exit(exit);

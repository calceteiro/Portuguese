#!/usr/bin/env node
/*
 * Проверки курса. Запуск из корня репозитория:
 *
 *     node tools/check.js
 *
 * Курс — один index.html на несколько тысяч строк, и почти все поломки в нём
 * тихие: забытый регистр не роняет страницу, а просто выключает тему; слово
 * без словарной статьи не переводится по тапу, но выглядит как обычное;
 * пропущенная форма в таблице спряжения даёт «undefined» на экране.
 * Глазами это не ловится, поэтому пятнадцать проверок ниже.
 *
 * Отдельно стоит tools/prevocab.js — та же сверка словаря, но по черновику
 * темы, до вставки в index.html. Поймать там дешевле.
 *
 * ВАЖНО: скрипт не хранит копию данных приложения. И словарь, и список замен
 * окончаний, и таблицу неправильных глаголов он вытаскивает из самого
 * index.html — иначе они разошлись бы.
 *
 * Ещё две проверки требуют браузера и живут в tools/browser-checks.js:
 * ширина таблиц и прохождение заданий на N/N.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(path.resolve(__dirname, '..'), 'index.html');
const html = fs.readFileSync(FILE, 'utf8');

let failed = 0;
const ok   = (msg) => console.log('  ok   ' + msg);
const bad  = (msg) => { failed++; console.log('  ФЕЙЛ ' + msg); };
const head = (msg) => console.log('\n' + msg);

/* ============ данные из самого index.html ============ */

// Словарь, цепочки замен и поиск по ним общие с tools/prevocab.js —
// см. tools/lib-vocab.js. Держать их копией в двух файлах нельзя:
// разойдутся, и предсверка черновиков начнёт врать.
const { buildVocab, buildStrip, makeLookup, readableZones, PT_WORD } = require('./lib-vocab.js');

const VOCAB  = buildVocab(html);
const STRIP  = buildStrip(html);
const lookup = makeLookup(VOCAB, STRIP);

/* ============ 1. баланс тегов ============ */

function checkBalance() {
  head('1. Баланс HTML');
  const VOID = new Set(['br','img','input','meta','link','hr','source','area','base','col','embed','param','track','wbr']);
  const clean = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  let errors = 0;
  for (const m of clean.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g)) {
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (VOID.has(tag) || m[3].trim().endsWith('/')) continue;
    if (!closing) { stack.push(tag); continue; }
    const top = stack.pop();
    if (top !== tag) {
      bad(`</${tag}> там, где ожидался </${top || '—'}>: …${clean.slice(Math.max(0, m.index - 90), m.index + 30).replace(/\s+/g, ' ')}`);
      if (++errors > 3) return;
    }
  }
  if (errors) return;
  if (stack.length) bad('незакрытые теги: ' + stack.join(', '));
  else ok('все теги закрыты');
}

/* ============ 2. связность тем ============ */

// Тема живёт в пяти местах сразу, и забытое место не роняет страницу,
// а просто выключает часть темы. Поэтому проверяем все пять.
function checkStructure() {
  head('2. Связность тем');

  const screenIds = [...html.matchAll(/id="(screen-[^"]+)"/g)].map((m) => m[1]);
  const dups = screenIds.filter((v, i) => screenIds.indexOf(v) !== i);
  if (dups.length) bad('повторяющиеся id экранов: ' + [...new Set(dups)].join(', '));
  else ok(`${screenIds.length} экранов, id уникальны`);

  // Литералы вида data-open="'+w.id+'" приходят из шаблонных строк в JS.
  const opens = [...new Set([...html.matchAll(/data-open="([^"]+)"/g)].map((m) => m[1]))]
    .filter((o) => !o.includes("'"));
  const orphan = opens.filter((o) => !screenIds.includes('screen-' + o));
  if (orphan.length) bad('data-open без экрана: ' + orphan.join(', '));
  else ok(`${opens.length} переходов ведут на существующие экраны`);

  const topics = [...new Set(
    [...html.matchAll(/<div class="screen topic-screen"[^>]*data-topic="([^"]+)"/g)].map((m) => m[1])
  )];
  let broken = 0;
  for (const t of topics) {
    const missing = [];
    if (!html.includes(`data-badge="${t}"`))            missing.push('значка «пройдено»');
    if (!html.includes(`data-check="${t}"`))            missing.push('строки на главной');
    if (!html.includes(`pane-quiz" data-topic="${t}"`)) missing.push('вкладки заданий');
    if (!new RegExp(`"${t}"\\s*:\\s*\\d+`).test(html))  missing.push('минут в TOPIC_MINUTES');
    if (!new RegExp(`_TOPICS\\s*=\\s*\\[[^\\]]*"${t}"`).test(html)) missing.push('регистра <БЛОК>_TOPICS');
    if (missing.length) { bad(`тема «${t}» без ${missing.join(', ')}`); broken++; }
  }
  if (!broken) ok(`${topics.length} тем подключены целиком`);

  // Строка на главной, ведущая в тему, которой ещё нет, должна быть disabled —
  // иначе кнопка нажимается и молча ничего не делает.
  const deadRows = [...html.matchAll(/<button type="button" class="topic-row" data-open="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((id) => !screenIds.includes('screen-' + id));
  if (deadRows.length) bad('строки главной без экрана (нужен disabled): ' + deadRows.join(', '));
  else ok('все активные строки главной ведут в готовые темы');
}

/* ============ 3. тап-перевод ============ */

// Слово в тексте, которого нет в словаре, не подсвечивает ошибку — оно
// просто молча не переводится по тапу. Для новичка это дыра в тексте.
function checkVocabCoverage() {
  head('3. Тап-перевод текстов');
  const missing = new Map();

  const zones = readableZones(html);
  for (const text of zones) {
    for (const m of text.matchAll(PT_WORD)) {
      const w = m[0].toLowerCase();
      if (!lookup(w)) missing.set(w, (missing.get(w) || 0) + 1);
    }
  }

  if (missing.size) {
    bad(`${missing.size} слов не переводятся — добавь их в VOCAB целиком:`);
    console.log('       ' + [...missing.keys()].sort().join(', '));
  } else {
    ok(`${zones.length} текстов и реплик, каждое слово переводится`);
  }
}

/* ============ 4. целостность заданий ============ */

// Опечатка в data-answer делает задание нерешаемым: правильного варианта
// либо нет среди опций, либо нет в банке слов.
function checkQuizData() {
  head('4. Задания');
  let problems = 0;

  for (const m of html.matchAll(/data-answer="([^"]*)" data-words="([^"]*)"/g)) {
    const answer = m[1].toLowerCase().replace(/[.,!?;:—–-]/g, '').split(/\s+/).filter(Boolean).sort().join(' ');
    const words  = m[2].toLowerCase().split('|').filter(Boolean).sort().join(' ');
    if (answer !== words) {
      bad(`сборка предложения: ответ «${m[1]}» не собирается из банка «${m[2]}»`);
      problems++;
    }
  }

  for (const m of html.matchAll(/<select class="mc" data-answer="([^"]*)">([\s\S]*?)<\/select>/g)) {
    const answer  = m[1];
    const options = [...m[2].matchAll(/<option value="([^"]*)"/g)].map((o) => o[1]);
    if (!answer) { bad('у выпадающего списка пустой data-answer'); problems++; continue; }
    if (!options.includes(answer)) {
      bad(`выбор из списка: правильного варианта «${answer}» нет среди опций (${options.filter(Boolean).join(', ')})`);
      problems++;
    }
  }

  const blanks = [...html.matchAll(/<input class="blank" data-answer="([^"]*)"/g)];
  for (const m of blanks) {
    if (!m[1].trim()) { bad('у поля ввода пустой data-answer'); problems++; }
  }

  if (!problems) {
    const builds  = [...html.matchAll(/data-words="/g)].length;
    const selects = [...html.matchAll(/<select class="mc"/g)].length;
    ok(`${blanks.length} полей, ${selects} списков, ${builds} сборок — ответы согласованы`);
  }
}

/* ============ 5. таблица неправильных глаголов ============ */

// Строк ровно пять (eu, tu, ele, nós, eles). Четыре — и последняя форма
// на экране станет undefined; шесть — лишняя молча потеряется. Ни то ни
// другое не роняет страницу.
function checkIrregulars() {
  head('5. Таблица неправильных глаголов');
  const start = html.indexOf('var IRREG = {');
  const end   = html.indexOf('\n  };', start);
  if (start < 0 || end < 0) { bad('не нашёл таблицу IRREG'); return; }
  // Вместе с закрывающей «\n  };»: без неё у последнего глагола нет опоры
  // для просмотра вперёд в регулярке ниже, и он молча выпадает из подсчёта.
  const body = html.slice(start, end + '\n  };'.length);

  let verbs = 0, problems = 0;
  for (const v of body.matchAll(/"([^"]+)":\s*\{([\s\S]*?)\n(?=\s*"|\s*\};)/g)) {
    verbs++;
    for (const t of v[2].matchAll(/(presente|preterito|imperfeito):\s*\[([^\]]*)\]/g)) {
      const forms = [...t[2].matchAll(/"([^"]*)"/g)].map((f) => f[1]);
      if (forms.length !== 5) {
        bad(`${v[1]} · ${t[1]}: ${forms.length} форм вместо пяти (${forms.join(', ')})`);
        problems++;
      }
      if (forms.some((f) => !f.trim())) {
        bad(`${v[1]} · ${t[1]}: есть пустая форма`);
        problems++;
      }
    }
  }

  const persons = html.match(/var PERSONS = \[([\s\S]*?)\];/);
  const nPersons = persons ? [...persons[1].matchAll(/"/g)].length / 2 : 0;
  if (nPersons !== 5) { bad(`PERSONS: ${nPersons} лиц вместо пяти`); problems++; }

  if (!problems) ok(`${verbs} глаголов, у всех по пять форм в каждом времени`);
}

/* ============ 6. таблицы спряжения против движка ============ */

// Формы в теме и формы в спрягателе — это два разных места, где живёт одно
// и то же знание. Разойтись они могут молча: страница не падает, ученик
// сверить не может, а тема учит форме, которой в языке нет.
//
// Поэтому скрипт не сверяет таблицы со своим списком форм — своего списка
// у него нет. Он вырезает из index.html сам движок (PERSONS … conjugate)
// и спрашивает у него те же глаголы, что стоят в темах.
//
// Разметка: у колонки с формами в шапке стоит data-conj="глагол:время",
// строки идут в порядке лиц (eu, tu, ele, nós, eles). Если строк больше
// пяти — как в 0.9, где você и vocês дописаны отдельными строками, — лицо
// у строки задаётся явно: data-p="2".
function loadEngine() {
  const start = html.indexOf('var PERSONS = [');
  const end   = html.indexOf('/* ================= ПРОГРЕСС', start);
  if (start < 0 || end < 0) throw new Error('не нашёл движок спряжения в index.html');
  const src = html.slice(start, end);
  return new Function(src + '\nreturn { conjugate: conjugate, PERSONS: PERSONS };')();
}

const TENSES = ['presente', 'preterito', 'imperfeito', 'futuro', 'condicional'];

// Местоимения в первой колонке — единственный признак, по которому таблицу
// спряжения видно без разметки. Нужен он ровно затем, чтобы поймать
// таблицу, у которой разметку забыли: забытая проверка молчит, а это тот
// самый случай, ради которого проверка и написана.
const PRONOUNS = new Set([
  'eu', 'tu', 'ele', 'ela', 'nós', 'eles', 'elas', 'você', 'vocês',
  'ele / ela / você', 'eles / elas / vocês', 'ele, ela', 'eles, elas',
  'você, o senhor'
]);

const cellText = (s) => s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

function checkConjTables() {
  head('6. Таблицы спряжения против движка');

  let engine;
  try { engine = loadEngine(); }
  catch (e) { bad(e.message); return; }

  // Разметка живёт только в темах: в самом движке те же слова встречаются
  // в комментариях и в IRREG, и таблицей их считать не надо.
  const topics = html.slice(0, html.indexOf('var PERSONS = ['));

  let tables = 0, forms = 0, problems = 0;

  for (const t of topics.matchAll(/<table[^>]*>[\s\S]*?<\/table>/g)) {
    const table = t[0];
    const line  = topics.slice(0, t.index).split('\n').length;
    const rows  = [...table.matchAll(/<tr([^>]*)>([\s\S]*?)<\/tr>/g)].map((r) => ({
      attrs: r[1],
      cells: [...r[2].matchAll(/<t[dh]([^>]*)>([\s\S]*?)<\/t[dh]>/g)].map((c) => ({ attrs: c[1], text: cellText(c[2]) }))
    }));

    const head_ = rows.find((r) => r.cells.some((c) => /data-conj=/.test(c.attrs)));

    if (!head_) {
      // Разметки нет — но, может, её забыли?
      const pron = rows.filter((r) => r.cells.some((c) => PRONOUNS.has(c.text.toLowerCase()))).length;
      if (pron >= 4 && !/data-conj="skip"/.test(table)) {
        bad(`строка ${line}: таблица похожа на спряжение (${pron} строк с местоимениями), но колонка форм не размечена — нужен data-conj="глагол:время" в шапке (или data-conj="skip" на таблице)`);
        problems++;
      }
      continue;
    }

    tables++;
    const body = rows.slice(rows.indexOf(head_) + 1);

    head_.cells.forEach((cell, col) => {
      const m = cell.attrs.match(/data-conj="([^"]+)"/);
      if (!m || m[1] === 'skip') return;
      const [verb, tense] = m[1].split(':');

      if (!TENSES.includes(tense)) {
        bad(`строка ${line}: время «${tense}» движку неизвестно (есть ${TENSES.join(', ')})`);
        problems++;
        return;
      }
      const conj = engine.conjugate(verb, tense);
      if (!conj || conj.error) {
        bad(`строка ${line}: движок не спрягает «${verb}» (${conj ? conj.error : 'пусто'})`);
        problems++;
        return;
      }

      const seen = new Set();
      body.forEach((row, i) => {
        const p = row.attrs.match(/data-p="(\d+)"/) ? Number(row.attrs.match(/data-p="(\d+)"/)[1]) : i;
        if (p > 4) {
          bad(`строка ${line}, ${verb}: строк больше пяти, а лицо у строки ${i + 1} не задано — нужен data-p`);
          problems++;
          return;
        }
        seen.add(p);
        const got = row.cells[col] ? row.cells[col].text : '';
        if (!got) {
          bad(`строка ${line}, ${verb} · ${tense}, ${engine.PERSONS[p]}: пустая клетка`);
          problems++;
          return;
        }
        if (got !== conj.forms[p]) {
          bad(`строка ${line}, ${verb} · ${tense}, ${engine.PERSONS[p]}: в теме «${got}», а движок даёт «${conj.forms[p]}»`);
          problems++;
          return;
        }
        forms++;
      });

      if (seen.size !== 5) {
        const miss = [0, 1, 2, 3, 4].filter((p) => !seen.has(p)).map((p) => engine.PERSONS[p]);
        bad(`строка ${line}, ${verb} · ${tense}: в таблице ${seen.size} лиц из пяти, нет: ${miss.join(', ')}`);
        problems++;
      }
    });
  }

  if (!problems) ok(`${tables} таблиц, ${forms} форм — все совпали с движком`);
}

/* ============ 7. английские задания внутри data-en ============ */

// Перевод задания уезжает целиком в data-en, а разметка внутри атрибута
// пишется сущностями и одинарными кавычками — иначе проверка 1 сочла бы её
// тегами. Побочный эффект: проверка 4 такое задание не видит вовсе, потому
// что ищет data-answer в двойных кавычках. Здесь тот же разбор, но по
// раскодированному содержимому атрибута.
function checkEnQuizData() {
  head('7. Английские задания (data-en)');

  const decode = (s) => s
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

  let problems = 0, blanks = 0, selects = 0;

  for (const attr of html.matchAll(/data-en="([^"]*)"/g)) {
    const en = decode(attr[1]);

    for (const m of en.matchAll(/<select class='mc' data-answer='([^']*)'>([\s\S]*?)<\/select>/g)) {
      selects++;
      const answer  = m[1];
      const options = [...m[2].matchAll(/<option value='([^']*)'/g)].map((o) => o[1]);
      if (!answer) { bad('EN: у выпадающего списка пустой data-answer'); problems++; continue; }
      if (!options.includes(answer)) {
        bad(`EN: правильного варианта «${answer}» нет среди опций (${options.filter(Boolean).join(', ')})`);
        problems++;
      }
    }

    for (const m of en.matchAll(/<input class='blank' data-answer='([^']*)'/g)) {
      blanks++;
      if (!m[1].trim()) { bad('EN: у поля ввода пустой data-answer'); problems++; }
    }
  }

  // Английское задание, потерявшее номер, на экране съезжает в общий поток.
  for (const attr of html.matchAll(/<div class="qitem" data-en="([^"]*)"/g)) {
    if (!/<span class='qnum'>/.test(decode(attr[1]))) {
      bad('EN: у задания нет номера (span.qnum)');
      problems++;
    }
  }

  if (!problems) ok(`${blanks} полей, ${selects} списков — ответы согласованы`);
}

/* ============ 8. английский оверлей словаря ============ */

// VOCAB_EN — заплатка поверх VOCAB, а не второй словарь. Слово становится
// тапаемым по наличию русской статьи: wrapTapWords сначала ищет в VOCAB и
// молча пропускает слово, если не нашёл. Поэтому английская статья на слово,
// до которого русский словарь не дотягивается, не покажется никогда — и
// сказать об этом некому. Проверяем тем же поиском, каким ищет приложение.
function checkVocabEn() {
  head('8. Английский оверлей словаря');

  const start = html.indexOf('var VOCAB_EN = {');
  if (start < 0) { bad('не нашёл объект VOCAB_EN'); return; }
  const end = html.indexOf('\n  };', start);
  if (end < 0) { bad('не нашёл конец объекта VOCAB_EN'); return; }

  let problems = 0;
  const seen = new Set();
  for (const m of html.slice(start, end).matchAll(/"([^"]+)"\s*:\s*"([^"]*)"/g)) {
    const [, key, val] = m;
    if (seen.has(key)) { bad(`EN-словарь: ключ «${key}» задан дважды`); problems++; }
    seen.add(key);
    if (!val.trim()) { bad(`EN-словарь: у «${key}» пустой перевод`); problems++; }
    if (!lookup(key)) {
      bad(`EN-словарь: «${key}» не находится в русском словаре — слово не станет тапаемым, и перевод не покажется`);
      problems++;
    }
    if (/[Ѐ-ӿ]/.test(val)) { bad(`EN-словарь: у «${key}» перевод кириллицей`); problems++; }
  }

  // Обратная сторона: все темы открыты в EN, значит у каждой русской статьи
  // обязана быть английская — иначе по тапу в ?lang=en всплывает кириллица.
  // Словари собираем так же, как seedVocabFromWordsets: литерал VOCAB /
  // VOCAB_EN, потом наборы «Palavras N» (английское — из data-en у .t),
  // Situações и сноски Leituras. Фраза кладётся и по частям.
  const ru = new Set(), en = new Set();
  const put = (set, key) => {
    set.add(key);
    for (const part of key.split(/\s+/)) if (part.length > 1) set.add(part);
  };
  const vs = html.indexOf('var VOCAB = {');
  for (const m of html.slice(vs, html.indexOf('\n  };', vs)).matchAll(/"([^"]+)"\s*:\s*"/g)) ru.add(m[1]);
  for (const k of seen) en.add(k);
  for (const m of html.matchAll(/<span class="w[^"]*">([^<]*)<\/span>[\s\S]*?<span class="t"([^>]*)>/g)) {
    const key = m[1].trim().toLowerCase();
    if (!key) continue;
    put(ru, key);
    const de = m[2].match(/data-en="([^"]*)"/);
    if (de && de[1].replace(/^\s*[—-]\s*/, '').trim()) put(en, key);
  }
  const arr = (marker) => {
    const s = html.indexOf(marker);
    if (s < 0) return [];
    return vm.runInNewContext(html.slice(s + marker.length - 1, html.indexOf('\n  ];', s) + 4));
  };
  const entries = [
    ...arr('var SITUACOES = [').flatMap((sc) => sc.words || []),
    ...arr('var LEITURAS = [').flatMap((ep) => ep.gloss || []),
  ];
  for (const x of entries) {
    const key = x.w.toLowerCase();
    put(ru, key);
    if (x.en && x.en.trim()) put(en, key);
  }
  const holes = [...ru].filter((k) => !en.has(k));
  if (holes.length) {
    bad(`${holes.length} статей словаря без английского перевода — в ?lang=en по тапу покажется русский. Допиши в VOCAB_EN (или data-en / en у источника):`);
    console.log('       ' + holes.join(', '));
    problems++;
  }

  if (!problems) ok(`${seen.size} статей, все опираются на русский словарь; все ${ru.size} статей VOCAB переведены`);
}

/* ============ 9. английский Conjugador ============ */

// Conjugador рисуется кодом, и весь его текст ходит парами: label/labelEn,
// note/noteEn, VERB_TR/VERB_TR_EN. Забытая половина пары не падает с
// ошибкой — L() молча отдаёт русский, и англоговорящий видит кириллицу
// посреди английского разбора. Ровно тот случай, который ловится скриптом
// и не ловится глазами.
function checkConjugadorEn() {
  head('9. Английский Conjugador');

  const block = (marker) => {
    const start = html.indexOf(marker);
    if (start < 0) return null;
    const end = html.indexOf('\n  };', start);
    return end < 0 ? null : html.slice(start, end + '\n  };'.length);
  };

  let problems = 0;

  const tenses = block('var TENSES = {');
  if (!tenses) { bad('не нашёл объект TENSES'); return; }
  let nTenses = 0;
  for (const m of tenses.matchAll(/^\s*(\w+):\s*\{([\s\S]*?)\},?$/gm)) {
    nTenses++;
    if (!/labelEn:/.test(m[2])) { bad(`TENSES: у времени «${m[1]}» нет labelEn`); problems++; }
  }

  const irreg = block('var IRREG = {');
  if (!irreg) { bad('не нашёл таблицу IRREG'); return; }
  let nNotes = 0;
  for (const v of irreg.matchAll(/"([^"]+)":\s*\{([\s\S]*?)\n(?=\s*"|\s*\};)/g)) {
    if (!/note:/.test(v[2])) continue;
    nNotes++;
    if (!/noteEn:/.test(v[2])) { bad(`IRREG: у заметки к «${v[1]}» нет noteEn`); problems++; }
  }

  const keys = (marker) => {
    const b = block(marker);
    return b ? new Set([...b.matchAll(/"([^"]+)"\s*:\s*"/g)].map((m) => m[1])) : null;
  };
  const ru = keys('var VERB_TR = {');
  const en = keys('var VERB_TR_EN = {');
  if (!ru || !en) { bad('не нашёл VERB_TR или VERB_TR_EN'); problems++; }
  else {
    for (const k of ru) if (!en.has(k)) { bad(`VERB_TR_EN: нет статьи на «${k}»`); problems++; }
    for (const k of en) if (!ru.has(k)) { bad(`VERB_TR_EN: «${k}» — лишний, в русском словаре его нет`); problems++; }
  }

  // Чипы примеров — тройки [глагол, русский, английский].
  const samples = html.match(/var CONJ_SAMPLES = \[([\s\S]*?)\n  \];/);
  let nSamples = 0;
  if (!samples) { bad('не нашёл CONJ_SAMPLES'); problems++; }
  else {
    for (const m of samples[1].matchAll(/\[([^\]]*)\]/g)) {
      nSamples++;
      const parts = [...m[1].matchAll(/"([^"]*)"/g)].map((p) => p[1]);
      if (parts.length !== 3) {
        bad(`CONJ_SAMPLES: у «${parts[0] || '?'}» ${parts.length} значения вместо трёх`);
        problems++;
      }
    }
  }

  if (!problems) {
    ok(`${nTenses} времён, ${nNotes} заметок, ${ru.size} переводов, ${nSamples} чипов — обе половины на месте`);
  }
}

/* ============ 10. Situações ============ */

// Пакеты ветки Situações живут данными в SITUACOES, а не разметкой, —
// проверка 3 их не видит. Здесь держится то же правило 2, что и у тем:
//   · слово пакета — новое: его нет ни в курсе, ни в прошлых пакетах;
//   · текст пакета и примеры «о себе» собраны только из слов курса и
//     пакетов до этого включительно — каждое слово переводится тапом;
//   · у каждого русского поля есть английская пара, у пакета — сцена.
function loadSituacoes() {
  const start = html.indexOf('var SITUACOES = [');
  const end   = html.indexOf('\n  ];', start);
  if (start < 0 || end < 0) throw new Error('не нашёл SITUACOES в index.html');
  return new Function('return ' + html.slice(start + 'var SITUACOES = '.length, end) + '\n  ];')();
}

function checkSituacoes() {
  head('10. Situações');
  const packs = loadSituacoes();
  const dStart = html.indexOf('var DIALOGS = [');
  const dialogIds = new Set([...html.slice(dStart, html.indexOf('\n  ];', dStart)).matchAll(/\n      id: "([^"]+)"/g)].map((m) => m[1]));
  const vocab = new Set(VOCAB);
  const look = makeLookup(vocab, STRIP);
  const stripArt = (k) => k.toLowerCase().replace(/^(o|a|os|as)\s+/, '');
  const ids = new Set();
  let problems = 0, nWords = 0, nText = 0;
  const fail = (msg) => { problems++; bad(msg); };

  for (const p of packs) {
    const where = `пакет ${p.id}`;
    if (ids.has(p.id)) fail(`${where}: id повторяется`);
    ids.add(p.id);
    for (const f of ['icon', 'title', 'titleEn', 'sub', 'subEn', 'missao', 'missaoEn']) if (!p[f]) fail(`${where}: нет поля ${f}`);
    if (!dialogIds.has(p.dialog)) fail(`${where}: сцены «${p.dialog}» нет в DIALOGS`);
    if (!p.words || p.words.length < 15) fail(`${where}: слов меньше 15`);

    // Новизна проверяется до того, как слова пакета попадут в словарь.
    for (const x of p.words || []) {
      if (!x.w || !x.say || !x.ru || !x.en) fail(`${where}: у слова «${x.w}» не все поля`);
      if (!!x.note !== !!x.noteEn) fail(`${where}: у «${x.w}» note без пары`);
      const parts = stripArt(x.w).split(/\s+/);
      if (parts.every((w) => look(w))) fail(`${where}: «${x.w}» уже есть в курсе — это не новое слово`);
    }
    for (const x of p.chunks || []) {
      if (!x.pt || !x.say || !x.ru || !x.en) fail(`${where}: у сочетания «${x.pt}» не все поля`);
      if (!!x.note !== !!x.noteEn) fail(`${where}: у «${x.pt}» note без пары`);
    }
    for (const x of p.words || []) {
      const k = x.w.toLowerCase();
      vocab.add(k);
      for (const part of k.split(/\s+/)) if (part.length > 1) vocab.add(part);
      nWords++;
    }

    const t = p.text || {};
    if (!t.pt || !t.ru || !t.en || t.pt.length !== t.ru.length || t.pt.length !== t.en.length) fail(`${where}: у текста абзацы pt/ru/en не совпадают по числу`);
    if (!t.why || !t.whyEn) fail(`${where}: у текста нет why/whyEn`);
    for (const e of p.eu || []) if (!e.pt || !e.ru || !e.en || !e.ex) fail(`${where}: у «о себе» «${e.pt}» не все поля`);

    const missing = new Set();
    for (const s of [...(t.pt || []), ...(p.eu || []).map((e) => e.ex)]) {
      for (const m of s.matchAll(PT_WORD)) { nText++; if (!look(m[0])) missing.add(m[0].toLowerCase()); }
    }
    if (missing.size) fail(`${where}: в тексте слова вне курса и пакета — ${[...missing].sort().join(', ')}`);
  }

  if (!problems) ok(`${packs.length} пакет(ов), ${nWords} новых слов, ${nText} слов в текстах — всё из курса и пакетов`);
}

/* ============ 11. Leituras ============ */

// Эпизод читает тот, кто прошёл его ворота, а не весь курс. Поэтому «известные
// слова» здесь — не весь VOCAB, а слова, встретившиеся в темах по порядку
// прохождения до ворот включительно (весь текст экрана темы: правила,
// таблицы, тексты, задания). Правило Нейшна: 95–98% слов текста известны,
// остальные — со сноской (gloss), и их не больше пяти.
function loadLeituras() {
  const start = html.indexOf('var LEITURAS = [');
  const end   = html.indexOf('\n  ];', start);
  if (start < 0 || end < 0) throw new Error('не нашёл LEITURAS в index.html');
  return new Function('return ' + html.slice(start + 'var LEITURAS = '.length, end) + '\n  ];')();
}

function topicOrder() {
  const order = [];
  for (const name of ['BASE', 'PRESENTE', 'PASSADO', 'EXPANSAO']) {
    const m = html.match(new RegExp('var ' + name + '_TOPICS\\s*=\\s*\\[([^\\]]*)\\]'));
    if (m) for (const x of m[1].matchAll(/"([^"]+)"/g)) order.push(x[1]);
  }
  return order;
}

// Слова, встреченные в темах до ворот включительно.
function wordsSeenUpTo(gate, order) {
  const seen = new Set();
  const upto = order.slice(0, order.indexOf(gate) + 1);
  for (const id of upto) {
    const at = html.search(new RegExp('<div class="screen topic-screen"[^>]*data-topic="' + id + '"'));
    if (at < 0) continue;
    const next = html.indexOf('<div class="screen', at + 10);
    const chunk = html.slice(at, next < 0 ? html.length : next)
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<[^>]+>/g, ' ');
    for (const m of chunk.matchAll(PT_WORD)) seen.add(m[0].toLowerCase());
  }
  return seen;
}

function checkLeituras() {
  head('11. Leituras');
  const eps = loadLeituras();
  const order = topicOrder();
  const ids = new Set();
  let problems = 0, nWords = 0, lastGate = -1;
  const fail = (msg) => { problems++; bad(msg); };
  const words = (s) => [...String(s).matchAll(PT_WORD)].map((m) => m[0].toLowerCase());
  const ladder = [];

  // Лестница сложности: кроме ворот и сноски, растёт длина предложения.
  // Потолок средней длины по уровню; имя говорящего («João: …») не считается.
  const SENT_MAX = { 'A0': 9, 'A0+': 10, 'A1': 12, 'A1+': 14 };
  const sentences = (p) => p.replace(/^[A-ZÀ-Ý][\wÀ-ÿ ]{0,20}:\s/, '')
    .split(/[.!?…]+/).map(words).filter((s) => s.length);

  for (const ep of eps) {
    const where = `эпизод ${ep.id}`;
    const need = (cond, msg) => { if (!cond) fail(`${where}: ${msg}`); };
    if (ids.has(ep.id)) fail(`${where}: id повторяется`);
    ids.add(ep.id);
    for (const f of ['n', 'level', 'gate', 'icon', 'title', 'titleRu', 'titleEn', 'sub', 'subEn']) need(ep[f], `нет поля ${f}`);
    const gi = order.indexOf(ep.gate);
    if (gi < 0) { fail(`${where}: ворот «${ep.gate}» нет среди тем курса`); continue; }
    need(gi >= lastGate, 'ворота раньше, чем у предыдущего эпизода');
    lastGate = gi;

    const t = ep.text || {};
    need(t.pt && t.ru && t.en && t.pt.length === t.ru.length && t.pt.length === t.en.length, 'абзацы pt/ru/en не совпадают по числу');

    const seen = wordsSeenUpTo(ep.gate, order);
    const look = makeLookup(seen, STRIP);
    const gloss = new Set();
    need((ep.gloss || []).length <= 5, `в сноске ${(ep.gloss || []).length} слов, допустимо не больше пяти`);
    for (const g of ep.gloss || []) {
      need(g.w && g.ru && g.en, `у сноски «${g.w}» не все поля`);
      for (const w of words(g.w)) {
        if (look(w)) fail(`${where}: «${g.w}» уже известно к воротам «${ep.gate}» — это не новое слово`);
        gloss.add(w);
      }
    }

    // Доля знакомых считается без сноски: 95% — про то, что читается без
    // словаря, а сноска и есть словарь.
    let total = 0, known = 0;
    const unknown = new Set(), used = new Set();
    for (const p of t.pt || []) {
      for (const w of words(p)) {
        total++; used.add(w);
        if (look(w)) known++;
        else if (!gloss.has(w)) unknown.add(w);
      }
    }
    nWords += total;
    if (unknown.size) fail(`${where}: слова текста вне ворот «${ep.gate}» и вне сноски — ${[...unknown].sort().join(', ')}`);
    const share = total ? known / total : 0;
    need(share >= 0.95, `знакомых слов ${(share * 100).toFixed(1)}% при пороге 95%`);

    const sents = (t.pt || []).flatMap(sentences);
    const avg = sents.length ? sents.reduce((n, s) => n + s.length, 0) / sents.length : 0;
    const longest = Math.max(0, ...sents.map((s) => s.length));
    need(SENT_MAX[ep.level], `уровень «${ep.level}» не из ${Object.keys(SENT_MAX).join(' / ')}`);
    if (SENT_MAX[ep.level]) need(avg <= SENT_MAX[ep.level], `средняя длина предложения ${avg.toFixed(1)} слов при потолке ${SENT_MAX[ep.level]} для ${ep.level}`);
    ladder.push(`${ep.n}. ${ep.id} · ${ep.gate} · ${ep.level}: ${total} слов, сноска ${(ep.gloss || []).length}, предложение ${avg.toFixed(1)} в среднем / ${longest} самое длинное`);

    // Вопросы: слова из того же словаря — знакомые к воротам, сноска или
    // слова самого текста.
    const strings = [];
    const q = (s) => { if (s) strings.push(s); };

    need(ep.predict && ep.predict.pt && ep.predict.opts && ep.predict.opts.length >= 2 && ep.predict.ans >= 0 && ep.predict.ans < ep.predict.opts.length && ep.predict.ru && ep.predict.en, 'нет догадки (predict) или поля неполные');
    if (ep.predict) { q(ep.predict.pt); (ep.predict.opts || []).forEach(q); }

    need((ep.tf || []).length === 5, 'Verdadeiro/Falso — ровно 5 утверждений');
    for (const x of ep.tf || []) {
      need(x.pt && typeof x.a === 'boolean' && x.ru && x.en, `у «${x.pt}» не все поля`);
      q(x.pt);
    }
    need((ep.mc || []).length >= 3 && (ep.mc || []).length <= 4, 'Escolha múltipla — 3–4 вопроса');
    for (const x of ep.mc || []) {
      need(x.pt && x.opts && x.opts.length >= 3 && x.a >= 0 && x.a < x.opts.length && x.ru && x.en, `у «${x.pt}» не все поля или ответ вне вариантов`);
      q(x.pt); (x.opts || []).forEach(q);
    }
    need(ep.order && ep.order.events && ep.order.events.length >= 4 && ep.order.events.length <= 5 && ep.order.pt && ep.order.ru && ep.order.en, 'Ordenar — 4–5 событий и подсказки');
    if (ep.order) { q(ep.order.pt); (ep.order.events || []).forEach(q); }
    need(ep.who && ep.who.chars && ep.who.chars.length >= 2 && ep.who.items && ep.who.items.length >= 2, 'Quem disse? — минимум два героя и две реплики');
    for (const x of (ep.who && ep.who.items) || []) {
      need(x.pt && x.a >= 0 && x.a < ep.who.chars.length && x.ru && x.en, `у реплики «${x.pt}» не все поля или герой вне списка`);
      q(x.pt);
    }
    need(ep.infer && ep.infer.pt && ep.infer.opts && ep.infer.opts.length >= 3 && ep.infer.a >= 0 && ep.infer.a < ep.infer.opts.length && ep.infer.ru && ep.infer.en && ep.infer.why && ep.infer.whyEn, 'нет вопроса «между строк» (infer) или поля неполные');
    if (ep.infer) { q(ep.infer.pt); (ep.infer.opts || []).forEach(q); }

    const qUnknown = new Set();
    for (const s of strings) for (const w of words(s)) if (!look(w) && !gloss.has(w) && !used.has(w)) qUnknown.add(w);
    if (qUnknown.size) fail(`${where}: в вопросах слова вне ворот, сноски и текста — ${[...qUnknown].sort().join(', ')}`);
  }

  if (!problems) ok(`${eps.length} эпизод(ов), ${nWords} слов в текстах — знакомых по воротам ≥95%, сноски ≤5, предложения в потолке уровня, вопросы из словаря ворот`);
  for (const s of ladder) console.log('       ' + s);
}

/* ============ 12. сводные главы Revisão ============ */

// Глава Revisão (Z3) — промежуточный финиш через четыре темы. Темой она не
// является и пять мест регистрации тем не трогает: нет data-topic, нет её в
// <БЛОК>_TOPICS и TOPIC_MINUTES. Свои места у неё такие: запись в REVISOES,
// экран с data-rev, строка на главной между последней охваченной темой и
// следующей, .next-card последней темы ведёт в главу, а глава — дальше.
//
// Словарь строже, чем в проверке 3: текст, реплики и португальские ответы
// заданий — только из слов, встреченных в темах ДО последней охваченной
// включительно (как ворота Leituras), а не из всего VOCAB. Иначе в сводную
// по 0.5–0.8 молча просочилось бы слово из блока 1, и тап его даже
// перевёл бы.
function loadRevisoes() {
  const start = html.indexOf('var REVISOES = [');
  const end   = html.indexOf('\n  ];', start);
  if (start < 0 || end < 0) throw new Error('не нашёл REVISOES в index.html');
  return new Function('return ' + html.slice(start + 'var REVISOES = '.length, end) + '\n  ];')();
}

function checkRevisoes() {
  head('12. Сводные главы Revisão');
  let revs;
  try { revs = loadRevisoes(); } catch (e) { bad(e.message); return; }
  const order = topicOrder();
  let problems = 0;
  const report = [];
  const fail = (msg) => { problems++; bad(msg); };
  const words = (s) => [...String(s).matchAll(PT_WORD)].map((m) => m[0].toLowerCase());
  const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

  for (const rv of revs) {
    const where = `глава ${rv.id}`;
    const at = html.indexOf(`<div class="screen topic-screen rev-screen" id="screen-${rv.id}" data-rev="${rv.id}"`);
    if (at < 0) { fail(`${where}: нет экрана <div class="screen topic-screen rev-screen" id="screen-${rv.id}" data-rev="${rv.id}">`); continue; }
    const next = html.indexOf('<div class="screen', at + 10);
    const scr = html.slice(at, next < 0 ? html.length : next);

    // Не тема: ни одного из мест регистрации тем.
    if (/data-topic=/.test(scr)) fail(`${where}: у экрана главы есть data-topic — так она станет темой`);
    if (order.includes(rv.id)) fail(`${where}: глава попала в <БЛОК>_TOPICS — она не тема`);
    if (new RegExp(`"${rv.id}"\\s*:\\s*\\d+`).test(html)) fail(`${where}: у главы есть минуты в TOPIC_MINUTES`);

    // Охват: темы подряд, в порядке курса.
    const idx = rv.covers.map((t) => order.indexOf(t));
    if (idx.some((i) => i < 0)) { fail(`${where}: охвачены темы, которых нет в курсе — ${rv.covers.join(', ')}`); continue; }
    if (idx.some((v, k) => k && v !== idx[k - 1] + 1)) fail(`${where}: охваченные темы идут не подряд`);
    const last = rv.covers[rv.covers.length - 1];
    const after = order[order.indexOf(last) + 1];
    if (rv.next !== after) fail(`${where}: next «${rv.next}», а следующая тема курса — «${after}»`);

    // Строка на главной — сразу после последней охваченной темы.
    const rowLast = html.indexOf(`data-check="${last}"`);
    const rowRev  = html.indexOf(`class="topic-row rev-row" data-open="${rv.id}"`);
    const rowNext = html.indexOf(`data-open="${after}">`);
    if (rowRev < 0) fail(`${where}: нет строки на главной (class="topic-row rev-row" data-open="${rv.id}")`);
    else if (!(rowLast < rowRev && rowRev < rowNext)) fail(`${where}: строка на главной не стоит между «${last}» и «${after}»`);
    if (!html.includes(`data-rev-check="${rv.id}"`)) fail(`${where}: у строки на главной нет data-rev-check`);

    // Цепочка «дальше»: последняя тема → глава → следующая тема.
    const lastAt = html.search(new RegExp('<div class="screen topic-screen"[^>]*data-topic="' + last + '"'));
    const lastScr = html.slice(lastAt, html.indexOf('<div class="screen', lastAt + 10));
    if (!new RegExp(`class="next-card" data-open="${rv.id}"`).test(lastScr)) fail(`${where}: .next-card темы «${last}» не ведёт в главу`);
    if (!new RegExp(`class="next-card" data-open="${rv.next}"`).test(scr)) fail(`${where}: .next-card главы не ведёт в «${rv.next}»`);

    // Три вкладки и задания главы.
    for (const p of ['pane-rule', 'pane-dlg', `pane-quiz" data-rev="${rv.id}"`]) {
      if (!scr.includes(`class="pane ${p}`)) fail(`${where}: нет вкладки ${p.split('"')[0]}`);
    }
    // Диалог всегда начинается с чтения (отзыв 26.11): режим сам не открывается;
    // в главе 0.1–0.4 кнопки «Участвовать» нет совсем (data-no-part).
    if (/data-part-auto/.test(scr)) fail(`${where}: data-part-auto — диалог не должен открываться сам, он сначала читается`);
    const noPart = /<div class="dialogue" data-no-part>/.test(scr);
    if (noPart !== (rv.id === 'rev04')) fail(`${where}: data-no-part у диалога ${noPart ? 'стоит' : 'не стоит'} — кнопки «Участвовать» нет только у главы 0.1–0.4`);
    // Пропуск виден как задание: либо «Впиши слово …» до поля, либо перевод вписываемого слова в скобках после него.
    for (const item of scr.split('<div class=\"qitem\">').slice(1).filter((x) => x.includes('<input class=\"blank\"'))) {
      const asks = /class=\"ru-hint\"[^>]*>[^<]*(?:Впиши|Type)/.test(item);
      if (!asks && !/class=\"blank-hint\" data-en=\"\([^)]+\)\">\([^)]+\)<\/span>/.test(item)) fail(`${where}: у пропуска нет видимой подсказки (blank-hint или «Впиши слово…»): ${item.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)}`);
    }
    const nBuild = (scr.match(/class="qbuild"/g) || []).length;
    const nBlank = (scr.match(/<input class="blank"/g) || []).length;
    const nMc    = (scr.match(/<select class="mc"/g) || []).length;
    const nAll   = nBuild + nBlank + nMc;
    if (nAll < 10 || nAll > 12) fail(`${where}: заданий ${nAll}, нужно 10–12`);
    if (nMc * 3 > nAll) fail(`${where}: выбор из списка — ${nMc} из ${nAll}, больше трети`);

    // Словарь: только темы до последней охваченной включительно.
    const seen = wordsSeenUpTo(last, order);
    const look = makeLookup(seen, STRIP);
    const zones = readableZones(scr);
    const answers = [...scr.matchAll(/data-answer="([^"]*)"/g)].map((m) => m[1].split('|')[0]);
    const unknown = new Set();
    let nWords = 0;
    for (const z of zones.concat(answers)) for (const w of words(z)) if (!look(w)) unknown.add(w);
    if (unknown.size) fail(`${where}: слова вне тем до «${last}» — ${[...unknown].sort().join(', ')}`);
    const text = [...scr.matchAll(/<p class="storytext"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ')).join(' ');
    nWords = words(text).length;
    if (nWords < rv.words[0] || nWords > rv.words[1]) fail(`${where}: в тексте ${nWords} слов, задано ${rv.words[0]}–${rv.words[1]}`);
    const nLines = (scr.match(/<p class="dline"/g) || []).length;

    // Английская половина: перевод текста и диалога, подсказки заданий.
    const tr = [...scr.matchAll(/<p class="ru-translation"([^>]*)>/g)];
    if (tr.length < 2) fail(`${where}: перевод есть не у текста и диалога (${tr.length})`);
    for (const m of tr) if (!/data-en="[^"]+"/.test(m[1])) fail(`${where}: у .ru-translation нет data-en`);
    for (const m of scr.matchAll(/<span class="ru-hint"([^>]*)>/g)) if (!/data-en=/.test(m[1])) fail(`${where}: у подсказки задания нет data-en`);
    for (const m of scr.matchAll(/class="(?:topic-subtitle|why-note|tip|quiz-instruction|tap-hint|text-label)"([^>]*)>/g)) {
      if (!/data-en=/.test(m[1])) fail(`${where}: у ${m[0].match(/class="([^"]+)"/)[1]} нет data-en`);
    }
    for (const m of scr.matchAll(/data-en="([^"]*)"/g)) if (/[Ѐ-ӿ]/.test(decode(m[1]))) fail(`${where}: в data-en кириллица`);

    report.push(`${rv.id} · ${rv.covers[0]}…${last}: текст ${nWords} слов, диалог ${nLines} реплик, заданий ${nAll} (сборка ${nBuild}, поле ${nBlank}, список ${nMc})`);
  }

  if (!problems) ok(`${revs.length} глав(ы): не темы, стоят на своём месте в списке, словарь — только из охваченных тем и раньше`);
  for (const s of report) console.log('       ' + s);
}

/* ============ 13. озвучка (Z6): data-audio / audio ↔ assets/audio ============ */

function checkAudio() {
  head('13. Озвучка: ссылки на файлы и файлы без ссылок');
  const dir = path.join(path.resolve(__dirname, '..'), 'assets', 'audio');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.mp3$/i.test(f)) : [];
  const have = new Set(files.map((f) => f.replace(/\.mp3$/i, '')));
  const used = new Map();
  for (const m of html.matchAll(/(?:data-audio="|\baudio:\s*"|\banswerAudio:\s*")([\w-]+)"/g)) {
    used.set(m[1], (used.get(m[1]) || 0) + 1);
  }
  let problems = 0;
  for (const [id, n] of used) {
    if (!have.has(id)) { bad('нет файла assets/audio/' + id + '.mp3'); problems++; }
    if (n > 1) { bad('id «' + id + '» стоит у ' + n + ' реплик: один файл — одна реплика'); problems++; }
  }
  for (const id of have) {
    if (!used.has(id)) { bad('файл assets/audio/' + id + '.mp3 нигде не используется'); problems++; }
  }
  if (!problems) ok(used.size + ' ссылок, ' + have.size + ' файлов — совпадают один к одному');
}


/* ============ 14. Примеры в правилах: тап-перевод и GLOSS_EXAMPLES ============ */

// Примеры на вкладке Regra переводятся по тапу: сначала VOCAB (с формами), потом
// GLOSS_EXAMPLES. Слово, которого нет нигде, не кликается — молча; эта проверка
// не даёт такому слову остаться: целое слово в примере либо в словаре, либо в
// глоссарии, а обрывки (основы, окончания) названы поимённо.
const EXAMPLE_ZONES = ['pt', 'p-big', 'sound-ex'];
const STEMS = new Set(('pas tel lar mer par tir cil gua tam bém mero fal part viv trabalh obrigad chamamo ' +
  'ões ães ãos ndo ámos aste sse ava avas ávamos avam nhamos amos emos imos vino').split(' '));

// Содержимое элементов с классом из zones, с учётом вложенных тегов того же имени.
function zoneTexts(src, zones) {
  const out = [];
  const re = new RegExp('<(span|td|div|li)\\b[^>]*class="(?:[^"]* )?(?:' + zones.join('|') + ')(?: [^"]*)?"[^>]*>', 'g');
  for (const m of src.matchAll(re)) {
    const tag = m[1];
    const t = new RegExp('<(/?)' + tag + '\\b[^>]*>', 'g');
    t.lastIndex = m.index + m[0].length;
    let depth = 1, tm;
    while ((tm = t.exec(src))) {
      depth += tm[1] ? -1 : 1;
      if (!depth) { out.push(src.slice(m.index + m[0].length, tm.index)); break; }
    }
  }
  return out;
}

function checkExamples() {
  head('14. Примеры в правилах: перевод по тапу и глоссарий примеров');
  const gs = html.indexOf('var GLOSS_EXAMPLES = {');
  const ge = html.indexOf('\n  };', gs);
  if (gs < 0 || ge < 0) { bad('не нашёл GLOSS_EXAMPLES в index.html'); return; }
  const gloss = new Map();
  for (const m of html.slice(gs, ge).matchAll(/"([^"]+)"\s*:\s*\["((?:[^"\\]|\\.)*)",\s*"((?:[^"\\]|\\.)*)"\]/g)) gloss.set(m[1], [m[2], m[3]]);

  // Тексты всех вкладок Regra: тема и сводная глава.
  const panes = [];
  for (const m of html.matchAll(/<div class="pane pane-rule[^"]*">/g)) {
    const end = html.indexOf('<div class="pane pane-', m.index + 20);
    panes.push(html.slice(m.index, end < 0 ? m.index + 40000 : end));
  }
  const paneText = panes.join(' ').replace(/<[^>]+>/g, ' ').toLowerCase();
  let problems = 0;

  for (const [w, [ru, en]] of gloss) {
    if (!ru || !en) { bad('GLOSS_EXAMPLES «' + w + '»: нет русского или английского'); problems++; }
    if (ru && !/[А-Яа-яЁё]/.test(ru)) { bad('GLOSS_EXAMPLES «' + w + '»: русский перевод без кириллицы'); problems++; }
    if (/[А-Яа-яЁё]/.test(en)) { bad('GLOSS_EXAMPLES «' + w + '»: в английском кириллица'); problems++; }
    if (VOCAB.has(w)) { bad('GLOSS_EXAMPLES «' + w + '» уже есть в VOCAB — запись лишняя, словарь приоритетнее'); problems++; }
    if (!new RegExp('(^|[^a-zà-öø-ÿ])' + w + '([^a-zà-öø-ÿ]|$)', 'i').test(paneText)) { bad('GLOSS_EXAMPLES «' + w + '» нигде не стоит в правилах'); problems++; }
  }

  const unresolved = new Map();
  for (const pane of panes) {
    for (const z of zoneTexts(pane, EXAMPLE_ZONES)) {
      for (const m of z.replace(/<[^>]+>/g, ' ').matchAll(/[A-Za-zÀ-ÖØ-öø-ÿ]+/g)) {
        const w = m[0].toLowerCase();
        if (w.length < 3 || lookup(w) || gloss.has(w) || STEMS.has(w)) continue;
        unresolved.set(w, (unresolved.get(w) || 0) + 1);
      }
    }
  }
  for (const [w, n] of unresolved) { bad('слово «' + w + '» в примерах правил (' + n + '×) не переводится: добавь в GLOSS_EXAMPLES или, если это обрывок, в STEMS'); problems++; }
  if (!problems) ok(gloss.size + ' слов в глоссарии примеров, все используются; целых слов без перевода в примерах нет');
}

/* ============ ============ */

/* ============ 15. «На слух» в диалогах (Z7): переводов столько же, сколько реплик ============ */

// Проход «На слух» берёт верный вариант из .ru-translation (по <br>), а
// отвлекающие — переводы других реплик. Съехавший счёт — и вариант не тот,
// и отвлекающий чужой, а глазами этого не видно.
function checkListenTranslations() {
  head('15. «На слух» в диалогах: число переводов = число реплик');
  const re = /<div class="dialogue"[^>]*>([\s\S]*?)<\/div>\s*<button[^>]*btn-translate[^>]*>[^<]*<\/button>\s*<p class="ru-translation"([^>]*)>([\s\S]*?)<\/p>/g;
  const total = (html.match(/<div class="dialogue"/g) || []).length;
  let n = 0, problems = 0;
  const count = (s) => s.split(/<br\s*\/?>/i).filter((x) => x.replace(/<[^>]+>/g, '').trim()).length;
  for (const m of html.matchAll(re)) {
    n++;
    const lines = (m[1].match(/<p class="dline"/g) || []).length;
    const ru = count(m[3]);
    const enAttr = (m[2].match(/data-en="([^"]*)"/) || [])[1];
    const where = 'диалог №' + n + ' (' + (m[1].match(/<span class="speaker">([^<]*)<\/span>/) || [])[1] + '…)';
    if (ru !== lines) { bad(where + ': реплик ' + lines + ', русских переводов ' + ru); problems++; }
    if (enAttr !== undefined) {
      const en = count(enAttr.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
      if (en !== lines) { bad(where + ': реплик ' + lines + ', английских переводов ' + en); problems++; }
    }
  }
  if (n !== total) { bad('связка диалог → перевод найдена у ' + n + ' из ' + total + ' диалогов'); problems++; }
  if (!problems) ok(n + ' диалогов: переводов ровно по числу реплик (RU и EN)');
}

/* ============ 15. Иллюстрации: assets/img ↔ <img>, alt, размеры, EN ============ */

function checkImages() {
  head('16. Иллюстрации: файлы, alt, размеры, EN-подпись');
  const dir = path.join(path.resolve(__dirname, '..'), 'assets', 'img');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.webp$/i.test(f)) : [];
  const used = new Set();
  let problems = 0, n = 0;
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const tag = m[0];
    const attr = (a) => (tag.match(new RegExp('\\s' + a + '="([^"]*)"')) || [])[1];
    const refs = [attr('src'), ...(attr('srcset') || '').split(',').map((x) => x.trim().split(/\s+/)[0])]
      .filter((u) => u && u.startsWith('assets/img/') && !u.includes("'+")); // шаблон в JS (sceneImgHtml) проверяется по полям img ниже
    if (!refs.length) continue;
    n++;
    const what = 'img ' + refs[0];
    for (const u of refs) {
      used.add(u.replace('assets/img/', ''));
      if (!fs.existsSync(path.join(path.resolve(__dirname, '..'), u))) { bad(what + ': нет файла ' + u); problems++; }
    }
    if (attr('alt') === undefined) { bad(what + ': нет alt'); problems++; }
    if (attr('alt') && !attr('data-en-alt')) { bad(what + ': нет data-en-alt (английский alt)'); problems++; }
    if (!/^\d+$/.test(attr('width') || '') || !/^\d+$/.test(attr('height') || '')) { bad(what + ': нет width/height'); problems++; }
    if (attr('loading') !== 'lazy' || attr('decoding') !== 'async') { bad(what + ': нужны loading="lazy" decoding="async"'); problems++; }
  }
  // Поля img в DIALOGS и LEITURAS (картинки рисуются из JS): файл, оба размера, alt RU и EN.
  const root = path.resolve(__dirname, '..');
  for (const m of html.matchAll(/^\s+img: "([a-z0-9-]+)",\s*imgAlt: "([^"]*)",\s*imgAltEn: "((?:[^"\\]|\\.)*)"/gm)) {
    n++;
    const what = 'поле img ' + m[1];
    for (const u of [m[1] + '.webp', m[1] + '-640.webp']) {
      used.add(u);
      if (!fs.existsSync(path.join(dir, u))) { bad(what + ': нет файла assets/img/' + u); problems++; }
    }
    if (!m[2].trim()) { bad(what + ': пустой imgAlt'); problems++; }
    if (!m[3].trim()) { bad(what + ': пустой imgAltEn'); problems++; }
    if (/[А-Яа-яЁё]/.test(m[3])) { bad(what + ': кириллица в imgAltEn'); problems++; }
  }
  // img без imgAlt/imgAltEn (поле начато, но не доделано)
  const imgFields = (html.match(/^\s+img: "[a-z0-9-]+",/gm) || []).length;
  const imgFull = (html.match(/^\s+img: "[a-z0-9-]+",\s*imgAlt: "/gm) || []).length;
  if (imgFields !== imgFull) { bad('у ' + (imgFields - imgFull) + ' полей img нет imgAlt/imgAltEn'); problems++; }
  for (const f of files) {
    if (!used.has(f)) { bad('файл assets/img/' + f + ' нигде не используется'); problems++; }
  }
  if (!problems) ok(n + ' картинок, ' + files.length + ' файлов — все на месте, alt и data-en-alt есть, размеры заданы');
}


/* ============ 17. Z8 «Переделай фразу» ============ */

// Блок .shift-block в конце pane-quiz темы: знакомая фраза меняется по одному
// признаку (лицо, число, род, ser→estar, отрицание, este→aquele…). Не входит
// в счёт N/N и в ступени — поэтому внутри блока нет ни qitem, ни blank, ни mc,
// ни статической qbuild (банк слов собирает код по «Не помню»). Здесь держится:
//   · исходная фраза дословно (с точностью до регистра и пунктуации) стоит в
//     тексте, реплике или сборке этой темы или более ранней;
//   · слова ответов — только из тем до этой включительно (wordsSeenUpTo);
//   · глагольная форма из data-conj="глагол:время:лицо" — та, что даёт
//     движок спряжения, и она есть в каждом варианте ответа;
//   · у задания есть подсказка и смысл по-русски и по-английски, в EN без
//     кириллицы; ответ отличается от исходной фразы; 6–8 заданий на тему.
const SHIFT_TOPICS = ['ser', 'estar', 'servsestar', 'pronomes', 'adjetivos', 'ter', 'negacao', 'preposicoes', 'demonstrativos', 'numeros'];
const SHIFT_PERSONS = { eu: 0, tu: 1, ele: 2, ela: 2, 'nós': 3, nos: 3, eles: 4, elas: 4 };

function checkShift() {
  head('17. Z8 «Переделай фразу»');
  const { conjugate } = loadEngine();
  const order = topicOrder();
  const norm = (s) => String(s).normalize('NFC').toLowerCase().replace(/[-–—]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
  const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const words = (s) => [...String(s).matchAll(PT_WORD)].map((m) => m[0].toLowerCase());
  const screenOf = (id) => {
    const at = html.search(new RegExp('<div class="screen topic-screen"[^>]*data-topic="' + id + '"'));
    if (at < 0) return '';
    const next = html.indexOf('<div class="screen', at + 10);
    return html.slice(at, next < 0 ? html.length : next);
  };
  // Где может стоять исходная фраза: тексты, реплики, сборки заданий.
  const sources = (scr) => [
    ...readableZones(scr),
    ...[...scr.matchAll(/class="qbuild" data-answer="([^"]*)"/g)].map((m) => m[1]),
  ].map(norm);
  let problems = 0, total = 0;
  const fail = (msg) => { problems++; bad(msg); };
  const report = [];

  for (const id of order) {
    const scr = screenOf(id);
    const at = scr.indexOf(`<div class="shift-block" data-shift="${id}">`);
    if (at < 0) { if (SHIFT_TOPICS.includes(id)) fail(`${id}: нет блока «Переделай фразу»`); continue; }
    const quizAt = scr.indexOf(`<div class="pane pane-quiz" data-topic="${id}">`);
    const actsAt = scr.indexOf('<div class="quiz-actions">', quizAt);
    const nextAt = scr.indexOf('class="next-card"', quizAt);
    if (quizAt < 0 || !(actsAt < at && (nextAt < 0 || at < nextAt))) fail(`${id}: блок не стоит в pane-quiz между кнопками заданий и .next-card`);
    const end = scr.indexOf('\n    </div>', at);
    const block = scr.slice(at, end);
    if (/class="qitem"|<input class="blank"|<select class="mc"|class="qbuild"/.test(block)) fail(`${id}: в блоке Z8 есть qitem/blank/mc/qbuild — он попадёт в счёт заданий`);
    for (const m of block.matchAll(/class="(shift-title|shift-intro)"([^>]*)>/g)) if (!/data-en="[^"А-яЁё]+"/.test(m[2])) fail(`${id}: у .${m[1]} нет data-en или в нём кириллица`);

    const upto = order.slice(0, order.indexOf(id) + 1);
    const pool = upto.flatMap((t) => sources(screenOf(t)));
    const look = makeLookup(wordsSeenUpTo(id, order), STRIP);
    const items = [...block.matchAll(/<div class="qshift"([^>]*)><\/div>/g)].map((m) => {
      const a = {};
      for (const x of m[1].matchAll(/\s(data-[a-z-]+)="([^"]*)"/g)) a[x[1]] = decode(x[2]);
      return a;
    });
    if (items.length < 6 || items.length > 8) fail(`${id}: заданий ${items.length}, нужно 6–8`);
    const unknown = new Set();
    items.forEach((a, k) => {
      const where = `${id} · ${k + 1} «${a['data-src'] || ''}»`;
      for (const f of ['data-src', 'data-cue', 'data-cue-en', 'data-answer', 'data-tr', 'data-tr-en', 'data-conj']) {
        if (!(a[f] || '').trim()) fail(`${where}: нет ${f}`);
      }
      for (const f of ['data-cue-en', 'data-tr-en']) if (/[Ѐ-ӿ]/.test(a[f] || '')) fail(`${where}: в ${f} кириллица`);
      const src = norm(a['data-src'] || '');
      if (src && !pool.some((z) => (' ' + z + ' ').includes(' ' + src + ' '))) fail(`${where}: исходной фразы нет дословно в текстах, репликах и сборках тем до «${id}»`);
      const vars = (a['data-answer'] || '').split('|').map((s) => s.trim()).filter(Boolean);
      for (const v of vars) {
        if (norm(v) === src) fail(`${where}: вариант ответа совпадает с исходной фразой`);
        for (const w of words(v)) if (!look(w)) unknown.add(w);
      }
      for (const c of (a['data-conj'] || '').split(/\s+/).filter(Boolean)) {
        const [verb, tense, person] = c.split(':');
        const r = conjugate(verb, tense);
        const pi = SHIFT_PERSONS[person];
        if (!r || r.error || !r.forms || pi === undefined) { fail(`${where}: data-conj «${c}» — движок не знает такого глагола, времени или лица`); continue; }
        const form = r.forms[pi];
        for (const v of vars) if (!norm(v).split(' ').includes(norm(form))) fail(`${where}: в варианте «${v}» нет формы «${form}» (${c})`);
      }
    });
    if (unknown.size) fail(`${id}: слова ответов вне тем до «${id}» — ${[...unknown].sort().join(', ')}`);
    total += items.length;
    report.push(`${id} ${items.length}`);
  }
  if (!problems) ok(`${report.length} тем, ${total} заданий: фразы из тем, словарь до темы, формы — от движка спряжения`);
  console.log('       ' + report.join(' · '));
}

/* Версия: version.json, APP_VERSION в index.html и VERSION в sw.js совпадают и
   соответствуют содержимому. Забытый штамп (хук не подключён или коммит шёл
   мимо него) ловится здесь: node tools/stamp-version.js чинит. */
function checkVersion() {
  head('Версия');
  const stampLib = require('./stamp-version.js');
  const probs = stampLib.problems(stampLib.read());
  if (probs.length) {
    probs.forEach((p) => bad(p));
    bad('запустите node tools/stamp-version.js (и git config core.hooksPath tools/hooks, чтобы это делал коммит)');
  } else {
    const s = stampLib.read();
    ok('version.json, index.html и sw.js: ' + s.json.v + ' (' + s.hash + ')');
  }
}

console.log('Проверка index.html');
checkBalance();
checkStructure();
checkVocabCoverage();
checkQuizData();
checkIrregulars();
checkConjTables();
checkEnQuizData();
checkVocabEn();
checkConjugadorEn();
checkSituacoes();
checkLeituras();
checkRevisoes();
checkAudio();
checkExamples();
checkListenTranslations();
checkImages();
checkShift();
checkVersion();

console.log('');
if (failed) {
  console.log(`ИТОГ: ${failed} проблем${failed === 1 ? 'а' : ''}.`);
  process.exit(1);
}
console.log('ИТОГ: всё чисто. Осталось проверить в браузере — см. tools/browser-checks.js:');
console.log('  · ширину таблиц и блоков (на теле темы доступно 343px при вьюпорте 375);');
console.log('  · что задания новых тем дают N / N верно.');

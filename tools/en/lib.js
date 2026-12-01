'use strict';
/*
 * Общая часть extract.js и apply.js: разбор экрана темы, поиск строк, которым
 * нужен английский, и проверки перевода. Зависимостей нет.
 *
 * Строка, которой нужен английский, — это самый внешний элемент с кириллицей,
 * внутри которого только «строчная» разметка (b, i, span, br …): именно его
 * innerHTML приложение подменяет на data-en при переключении языка
 * (applyLang: el.innerHTML = el.dataset.en). Исключения:
 *   · .qitem с кириллицей в ответах или вариантах — переводится целиком;
 *   · img с alt — английский alt кладётся в data-en-alt;
 *   · .qshift без data-cue-en / data-tr-en — атрибуты, а не HTML.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const CYR = /[Ѐ-ӿ]/;
const INLINE = new Set(['b', 'i', 'em', 'strong', 'span', 'br', 'u', 'sup', 'sub', 'small', 'code', 'mark', 'wbr']);
const VOID = new Set(['br', 'img', 'input', 'hr', 'meta', 'link', 'wbr', 'source']);
// Дочерние span с такими классами — признак строки-обёртки: переводить надо
// детей, а не всю строку (иначе data-en затрёт соседние .w, .tr, иконки).
const STRUCT = new Set(['tr', 't', 'w', 'next-text', 'next-label', 'next-title', 'row-title', 'tool-icon', 'next-marker', 'speaker', 'qnum', 'sound-key', 'sound-say', 'sound-ex', 'sound-when']);
// Подписи ставит код (applyLang), data-en на них не работает.
const CODE_SET = new Set(['btn-translate', 'pane-next-btn', 'quiz-result', 'shift-score', 'rev-listen']);

/* ---------- разбор ---------- */

const TAG_RE = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

function parse(src, base) {
  const root = { tag: '#root', children: [], parent: null, attrs: {}, classes: [], innerStart: 0, innerEnd: src.length };
  const stack = [root];
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(src))) {
    if (m[0].startsWith('<!--')) continue;
    const close = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (!close) {
      const attrs = {};
      for (const a of m[3].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g)) attrs[a[1]] = a[2] !== undefined ? a[2] : (a[3] !== undefined ? a[3] : '');
      const n = {
        tag, attrs, classes: (attrs.class || '').split(/\s+/).filter(Boolean),
        parent: stack[stack.length - 1], children: [],
        start: m.index, openEnd: m.index + m[0].length, innerStart: m.index + m[0].length,
      };
      n.parent.children.push(n);
      if (tag === 'script' || tag === 'style') {
        const e = src.indexOf('</' + tag, n.openEnd);
        n.innerEnd = e < 0 ? src.length : e;
        n.end = n.innerEnd;
        TAG_RE.lastIndex = n.innerEnd;
        continue;
      }
      if (VOID.has(tag) || /\/\s*$/.test(m[3])) { n.innerEnd = n.innerStart; n.end = n.openEnd; }
      else stack.push(n);
    } else {
      let i = stack.length - 1;
      while (i > 0 && stack[i].tag !== tag) i--;
      if (i === 0) continue;
      const n = stack[i];
      n.innerEnd = m.index;
      n.end = m.index + m[0].length;
      stack.length = i;
    }
  }
  root.src = src; root.base = base || 0;
  return root;
}

function walk(n, f) { f(n); for (const c of n.children) walk(c, f); }
const inner = (n, src) => src.slice(n.innerStart, n.innerEnd);
const stripTags = (s) => s.replace(/<[^>]*>/g, '');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
const plain = (s) => norm(stripTags(s).replace(/&nbsp;/g, ' '));

// Двойные кавычки внутри тегов → одинарные (так лежит разметка в data-en).
const singleQuoteTags = (s) => s.replace(/<[^>]+>/g, (t) => t.replace(/"/g, "'"));

/* ---------- экран ---------- */

function loadHtml(file) {
  const f = file || process.env.EN_INDEX || path.join(ROOT, 'index.html');
  return { file: f, html: fs.readFileSync(f, 'utf8') };
}

function screenRange(html, id) {
  const re = new RegExp('<div class="screen [^"]*" id="screen-' + id + '"');
  const a = html.search(re);
  if (a < 0) return null;
  const rest = html.slice(a + 10);
  const m = rest.match(/<div class="screen /);
  const b = m ? a + 10 + m.index : html.length;
  return [a, b];
}

/* ---------- поиск строк ---------- */

function isLeaf(n) {
  if (n.children.some((c) => c.attrs['data-en'] !== undefined || (c.children.length && hasEnDesc(c)))) return false;
  if (n.classes.includes('subnav-btn')) return false;
  if (n.tag === 'select' || n.tag === 'option' || n.tag === 'input' || n.tag === 'table' || n.tag === 'tr') return false;
  for (const c of n.children) {
    if (!INLINE.has(c.tag)) return false;
    if (c.tag === 'span' && c.classes.some((k) => STRUCT.has(k))) return false;
    if (!isLeaf2(c)) return false;
  }
  return true;
}
function hasEnDesc(n) { return n.children.some((c) => c.attrs['data-en'] !== undefined || hasEnDesc(c)); }
function isLeaf2(n) { return n.children.every((c) => INLINE.has(c.tag) && isLeaf2(c)); }

// .qitem, где кириллица стоит в ответе или варианте: ответ зависит от языка.
function qitemNeedsWhole(n, src) {
  if (!n.classes.includes('qitem')) return false;
  // фраза, разрезанная полем ввода или списком надвое: в английском порядок слов другой
  const hints = n.children.filter((x) => x.classes.includes('ru-hint') && CYR.test(stripTags(inner(x, src))));
  if (hints.length >= 2) return true;
  let need = false;
  walk(n, (x) => {
    if (x === n) return;
    if (x.attrs['data-answer'] !== undefined && CYR.test(x.attrs['data-answer'])) need = true;
    if (x.tag === 'option' && (CYR.test(x.attrs.value || '') || CYR.test(stripTags(inner(x, src))))) need = true;
  });
  return need;
}

// Текст узла без поддеревьев, у которых уже есть data-en (они переведены).
function openText(n, src) {
  let out = '', pos = n.innerStart;
  for (const c of n.children.slice().sort((x, y) => x.start - y.start)) {
    out += src.slice(pos, c.start);
    out += c.attrs['data-en'] !== undefined ? ' ' : (c.innerStart !== undefined && c.children.length ? openText(c, src) : src.slice(c.innerStart, c.innerEnd));
    pos = c.end;
  }
  return out + src.slice(pos, n.innerEnd);
}

function ordinalMap(root) {
  const cnt = {}; const ord = new Map();
  walk(root, (n) => { if (n.tag === '#root') return; cnt[n.tag] = (cnt[n.tag] || 0) + 1; ord.set(n, cnt[n.tag]); });
  return ord;
}

function ancestor(n, pred) { for (let p = n.parent; p; p = p.parent) if (pred(p)) return p; return null; }

function labelOf(n, src) {
  const rb = ancestor(n, (p) => p.classes.includes('reading-block'));
  if (rb) { const l = rb.children.find((c) => c.classes.includes('text-label')); if (l) return plain(inner(l, src)); }
  const pane = ancestor(n, (p) => p.classes.includes('pane'));
  if (pane) return pane.classes.includes('pane-rule') ? 'Rule tab' : pane.classes.includes('pane-quiz') ? 'Exercises tab' : 'Texts tab';
  return '';
}

function context(n, src) {
  const c = n.classes; const t = n.tag;
  const lab = labelOf(n, src);
  const pre = lab ? '[' + lab + '] ' : '';
  const sib = n.parent ? n.parent.children : [];
  const ptSource = () => {
    const i = sib.indexOf(n);
    for (let k = i - 1; k >= 0; k--) {
      if (sib[k].classes.includes('dialogue')) {
        return 'PT dialogue lines: ' + sib[k].children.filter((x) => x.classes.includes('dline')).map((x) => plain(inner(x, src))).join(' | ');
      }
      if (sib[k].classes.includes('storytext')) return 'PT text: ' + plain(inner(sib[k], src));
    }
    return '';
  };
  const answerHint = () => {
    const q = ancestor(n, (p) => p.classes.includes('qitem'));
    if (!q) return '';
    const bits = [];
    walk(q, (x) => {
      if (x.classes.includes('pt')) bits.push(plain(inner(x, src)));
      if (x.attrs['data-answer'] !== undefined && !CYR.test(x.attrs['data-answer'])) bits.push('answer: ' + x.attrs['data-answer'].replace(/\|/g, ' / '));
    });
    return bits.length ? ' · item: ' + bits.join(' ; ') : '';
  };
  if (c.includes('topic-subtitle')) return pre + 'subtitle under the topic heading';
  if (c.includes('ru-translation')) return pre + 'translation of the PT text/dialogue above; one <br> per dialogue line, keep the count. ' + ptSource();
  if (c.includes('why-note')) return pre + 'explanation note under a text or word set (usually starts with “Why it works this way:”)';
  if (c.includes('trap')) return pre + 'warning box: trap for a Russian speaker; adapt to an English speaker';
  if (c.includes('tip')) return pre + 'tip box';
  if (c.includes('label')) return pre + 'small heading of a contrast box';
  if (c.includes('text-label')) return 'title of a reading block (PT title — Russian gloss); keep the PT part';
  if (c.includes('quiz-instruction')) return pre + 'instruction above the exercises';
  if (c.includes('ru-hint')) return pre + 'exercise prompt' + answerHint();
  if (c.includes('blank-hint')) return pre + 'hint after a blank in an exercise' + answerHint();
  if (c.includes('tr')) {
    const w = sib.find((x) => x.classes.includes('w'));
    return pre + 'Russian respelling of the PT word “' + (w ? plain(inner(w, src)) : '?') + '”; replace with an English respelling (stress in CAPITALS, nasal = ng; see glossary)';
  }
  if (c.includes('t') && sib.some((x) => x.classes.includes('w'))) {
    const w = sib.find((x) => x.classes.includes('w'));
    return pre + 'English gloss of the PT word “' + (w ? plain(inner(w, src)) : '?') + '” (short; after an em-dash)';
  }
  if (c.includes('next-title')) return 'title of the “next topic” card';
  if (c.includes('row-title')) return 'title of a tool button';
  if (t === 'li' && n.parent && n.parent.classes.includes('examples')) return pre + 'pronunciation example: PT phrase + Russian reading note in span.ru; the span.ru text becomes an English respelling/remark';
  if (t === 'li') return pre + 'list item of the rule';
  if (t === 'th' || t === 'td') {
    const tr = n.parent;
    const cells = tr ? tr.children.filter((x) => x !== n && (x.tag === 'td' || x.tag === 'th')).map((x) => plain(inner(x, src))) : [];
    return pre + 'table ' + (t === 'th' ? 'header' : 'cell') + (cells.length ? '; other cells in the row: ' + cells.join(' | ') : '');
  }
  if (t === 'p') return pre + 'paragraph';
  return pre + t + (c.length ? '.' + c.join('.') : '');
}

/**
 * Все строки экрана, у которых ещё нет английского.
 * Возвращает { items, warnings, total }, items — [{key, h, kind, ru, ctx, en:"", at:{...}}].
 */
function pending(html, id) {
  const range = screenRange(html, id);
  if (!range) return null;
  const [a, b] = range;
  const src = html.slice(a, b);
  const root = parse(src, a);
  const ord = ordinalMap(root);
  const items = [], warnings = [];
  const keyOf = (n, attr) => id + '/' + n.tag + '[' + ord.get(n) + ']' + (attr ? '@' + attr : '');

  const push = (n, kind, ru, attr) => {
    const r = kind === 'html' || kind === 'qitem' ? norm(kind === 'qitem' ? singleQuoteTags(ru) : ru) : ru;
    items.push({
      key: keyOf(n, attr), h: hash(r), kind, ru: r,
      ctx: kind === 'attr' ? attr + ' of ' + n.tag + (n.classes.length ? '.' + n.classes.join('.') : '') + (n.attrs['data-src'] ? ' · PT source: ' + n.attrs['data-src'] : '') : (kind === 'qitem' ? labelOf(n, src) + ' — whole exercise item with a Cyrillic answer/options: translate the prompt AND the answer/options into English (answers in Latin script, keep data-answer/option value identical to each other, keep single quotes, keep span.qnum)' : context(n, src)),
      en: '',
      at: { start: a + n.start, openEnd: a + n.openEnd, attr: attr || (kind === 'qitem' ? 'data-en' : 'data-en'), tag: n.tag },
    });
  };

  const visit = (n) => {
    if (n.attrs['data-en'] !== undefined) return;
    if (n.classes.some((k) => CODE_SET.has(k))) return;
    if (n.tag === 'img') {
      if (CYR.test(n.attrs.alt || '') && !n.attrs['data-en-alt']) push(n, 'attr', n.attrs.alt, 'data-en-alt');
      return;
    }
    if (n.classes.includes('qshift')) {
      if (CYR.test(n.attrs['data-cue'] || '') && !n.attrs['data-cue-en']) push(n, 'attr', n.attrs['data-cue'], 'data-cue-en');
      if (CYR.test(n.attrs['data-tr'] || '') && !n.attrs['data-tr-en']) push(n, 'attr', n.attrs['data-tr'], 'data-tr-en');
      return;
    }
    for (const k of Object.keys(n.attrs)) {
      if (k === 'data-answer' || k === 'data-conj' || k === 'data-cue' || k === 'data-tr' || k === 'alt' || k === 'value') continue;
      if (CYR.test(n.attrs[k]) && !k.startsWith('data-en')) warnings.push(keyOf(n) + ': кириллица в атрибуте ' + k + ' — автомат не переводит: «' + n.attrs[k].slice(0, 50) + '»');
    }
    const text = stripTags(openText(n, src));
    if (!CYR.test(text)) return;
    if (n.tag === 'option') return;
    if (qitemNeedsWhole(n, src)) { push(n, 'qitem', inner(n, src)); return; }
    if (n.tag !== '#root' && isLeaf(n)) { push(n, 'html', inner(n, src)); return; }
    // составной узел: идём к детям; текст между детьми с кириллицей — дыра
    let pos = n.innerStart;
    const kids = n.children.slice().sort((x, y) => x.start - y.start);
    for (const c of kids) {
      if (CYR.test(stripTags(src.slice(pos, c.start)))) warnings.push(keyOf(n) + ': голый текст с кириллицей между вложенными элементами: «' + plain(src.slice(pos, c.start)).slice(0, 60) + '»');
      pos = c.end;
    }
    if (CYR.test(stripTags(src.slice(pos, n.innerEnd)))) warnings.push(keyOf(n) + ': голый текст с кириллицей после вложенных элементов: «' + plain(src.slice(pos, n.innerEnd)).slice(0, 60) + '»');
    for (const c of n.children) visit(c);
  };
  for (const c of root.children) visit(c);
  return { items, warnings, root, src, base: a };
}

/* ---------- проверки перевода ---------- */

function tagSig(html) {
  const sig = {}; const stack = []; const errs = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[2].toLowerCase();
    if (m[1] === '/') {
      if (stack.pop() !== tag) errs.push('теги не сбалансированы около </' + tag + '>');
      continue;
    }
    const cls = ((m[3].match(/class\s*=\s*(?:"([^"]*)"|'([^']*)')/) || [])[1] || (m[3].match(/class\s*=\s*'([^']*)'/) || [])[1] || '').split(/\s+/).filter(Boolean).sort().join('.');
    const k = tag + (cls ? '.' + cls : '');
    sig[k] = (sig[k] || 0) + 1;
    if (!VOID.has(tag)) stack.push(tag);
  }
  if (stack.length) errs.push('не закрыт <' + stack[stack.length - 1] + '>');
  return { sig, errs };
}

const PT_CLASSES = ['pt', 'se', 'es', 'm', 'f'];
function ptSpans(html) {
  const out = [];
  for (const m of html.matchAll(/<span class\s*=\s*["'](?:[^"']*\s)?(pt|se|es|m|f)(?:\s[^"']*)?["']\s*>((?:(?!<\/span>)[\s\S])*)<\/span>/g)) {
    const t = plain(m[2]);
    if (t && !CYR.test(t)) out.push(t.toLowerCase());
  }
  return out.sort();
}
function cyrGenderSpans(html) {
  let n = 0;
  for (const m of html.matchAll(/<span class\s*=\s*["'](?:[^"']*\s)?(m|f)(?:\s[^"']*)?["']\s*>((?:(?!<\/span>)[\s\S])*)<\/span>/g)) if (CYR.test(plain(m[2]))) n++;
  return n;
}
function diacriticWords(html) {
  const text = stripTags(html);
  return [...text.matchAll(/[A-Za-z]*[ãõçáéíóúâêôàÃÕÇÁÉÍÓÚÂÊÔ][A-Za-zãõçáéíóúâêôàÃÕÇÁÉÍÓÚÂÊÔ-]*/g)].map((m) => m[0].toLowerCase());
}

/** Проверка одной записи. Возвращает массив причин отказа (пусто — годна). */
function validate(item, en) {
  const why = [];
  if (typeof en !== 'string' || !en.trim()) return ['en пустой'];
  if (CYR.test(en)) why.push('в en кириллица');
  if (/```/.test(en)) why.push('в en markdown-обёртка');
  if (/&lt;|&gt;/.test(en)) why.push('в en теги записаны сущностями (&lt;) — нужны настоящие <теги>');
  if (item.kind === 'attr') {
    if (/[<>]/.test(en)) why.push('в атрибуте не должно быть тегов');
    return why;
  }
  const a = tagSig(item.ru), b = tagSig(en);
  why.push(...b.errs);
  const keys = new Set([...Object.keys(a.sig), ...Object.keys(b.sig)]);
  for (const k of keys) if ((a.sig[k] || 0) !== (b.sig[k] || 0)) why.push('тег <' + k + '>: в ru ' + (a.sig[k] || 0) + ', в en ' + (b.sig[k] || 0));
  const brA = (item.ru.match(/<br\s*\/?>/gi) || []).length, brE = (en.match(/<br\s*\/?>/gi) || []).length;
  if (brA !== brE && !why.some((w) => w.startsWith('тег <br'))) why.push('<br>: в ru ' + brA + ', в en ' + brE);
  const pa = ptSpans(item.ru), pb = ptSpans(en);
  // span .m/.f с кириллицей в ru — обозначение рода («ж»), не португальский: его можно переводить.
  // Допускаем в en столько новых .m/.f-span, сколько таких в ru; латинские .m/.f остаются строгими.
  const genderCyr = cyrGenderSpans(item.ru);
  if (genderCyr) {
    for (let i = 0; i < genderCyr; i++) { const j = pb.findIndex((x) => !pa.includes(x)); if (j >= 0) pb.splice(j, 1); }
  }
  if (pa.join('|') !== pb.join('|')) {
    const miss = pa.filter((x) => !pb.includes(x)), extra = pb.filter((x) => !pa.includes(x));
    why.push('португальские span (.pt/.se/.es/.m/.f) изменены' + (miss.length ? '; пропали: ' + miss.join(', ') : '') + (extra.length ? '; новые: ' + extra.join(', ') : ''));
  }
  const dw = diacriticWords(item.ru), ew = new Set(diacriticWords(en));
  const lost = dw.filter((w) => !ew.has(w));
  if (lost.length) why.push('пропали португальские слова: ' + [...new Set(lost)].join(', '));
  if (item.kind === 'qitem') why.push(...validateQitem(item.ru, en));
  return why;
}

function attrsOf(html) {
  const out = [];
  for (const m of html.matchAll(/<([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g)) {
    const attrs = {};
    for (const a of m[2].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g)) attrs[a[1]] = a[2] !== undefined ? a[2] : (a[3] !== undefined ? a[3] : '');
    out.push({ tag: m[1].toLowerCase(), attrs });
  }
  return out;
}

function validateQitem(ru, en) {
  const why = [];
  if (!/<span class\s*=\s*'qnum'>/.test(en)) why.push('нет span.qnum (проверка 7)');
  const A = attrsOf(ru), B = attrsOf(en);
  if (A.length !== B.length || A.some((x, i) => x.tag !== B[i].tag)) { why.push('последовательность тегов задания изменилась'); return why; }
  A.forEach((x, i) => {
    const y = B[i];
    for (const k of Object.keys(x.attrs)) {
      if (k === 'class') continue;
      if (y.attrs[k] === undefined) { why.push('<' + x.tag + '>: пропал атрибут ' + k); continue; }
      if (!CYR.test(x.attrs[k]) && x.attrs[k] !== y.attrs[k]) why.push('<' + x.tag + '>: ' + k + ' должен остаться «' + x.attrs[k] + '», а в en «' + y.attrs[k] + '»');
      if (CYR.test(x.attrs[k]) && (CYR.test(y.attrs[k]) || !y.attrs[k].trim())) why.push('<' + x.tag + '>: ' + k + ' пуст или остался по-русски');
    }
  });
  // ответ списка должен быть среди его опций — ровно то, что сверяет проверка 7
  for (const m of en.matchAll(/<select class='mc' data-answer='([^']*)'>([\s\S]*?)<\/select>/g)) {
    const opts = [...m[2].matchAll(/<option value='([^']*)'([^>]*)>([^<]*)<\/option>/g)];
    if (!opts.some((o) => o[1] === m[1])) why.push('ответ «' + m[1] + '» не найден среди опций списка');
    for (const o of opts) if (o[1] && plain(o[3]) !== o[1]) why.push('текст опции «' + plain(o[3]) + '» ≠ value «' + o[1] + '»');
  }
  return why;
}

/** Кладёт en в значение атрибута: теги — одинарными кавычками, спецсимволы — сущностями. */
function enToAttr(en, kind) {
  let s = kind === 'attr' ? en.trim() : singleQuoteTags(norm(en));
  s = s.replace(/&(?!(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);)/g, '&amp;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return s;
}

module.exports = { ROOT, CYR, loadHtml, screenRange, pending, validate, enToAttr, hash, norm, plain, parse, walk };

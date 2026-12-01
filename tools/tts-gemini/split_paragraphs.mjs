// Режет один mp3 «целый текст» на N абзацев по N−1 самым длинным паузам.
//
//   node tools/tts-gemini/split_paragraphs.mjs <вход.mp3> <префикс-id> <N> [--words 40,52,45,46] [--out папка] [--dry]
//
// Пример: node tools/tts-gemini/split_paragraphs.mjs audio/batch-split-test/rev12-t-all.mp3 rev12-t 4 --words 39,52,45,46
//   → rev12-t-01.mp3 … rev12-t-04.mp3 в папке входного файла (или --out).
//
// Почему по N−1 самым длинным, а не по порогу: число абзацев известно заранее,
// а длина пауз у Gemini плавает. Порог дал бы то лишний разрез между фразами,
// то пропуск. Самые длинные паузы — абзацные, если их просили длиннее.
//
// Проверки (печатаются, файл режется всё равно, если не --dry):
//   * запас: самая короткая из выбранных пауз против самой длинной невыбранной —
//     меньше 1,5× значит, абзацную паузу от фразовой не отличить, слушать;
//   * --words: длительность куска на слово против медианы — расхождение >35%
//     значит, разрез ушёл не туда или голос пропустил/повторил кусок.
// Формат выхода как у партий: mp3, моно, 44,1 кГц, 64 кбит/с; 0,2 с тишины
// в начале куска и 0,3 с в конце (берутся из самой паузы).
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const dry = args.includes('--dry'); if (dry) args.splice(args.indexOf('--dry'), 1);
const wordsArg = flag('--words');
const outDir = flag('--out');
const [input, prefix, nStr] = args;
const N = Number(nStr);
if (!input || !prefix || !(N >= 2)) {
  console.error('использование: split_paragraphs.mjs <вход.mp3> <префикс-id> <N> [--words a,b,c] [--out папка] [--dry]');
  process.exit(2);
}
const words = wordsArg ? wordsArg.split(',').map(Number) : null;
if (words && words.length !== N) { console.error(`--words: нужно ${N} чисел, дано ${words.length}`); process.exit(2); }

// Тишина: −40 дБ, не короче 0,25 с.
const det = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', input, '-af', 'silencedetect=noise=-40dB:d=0.25', '-f', 'null', '-'], { encoding: 'utf8' });
if (det.status !== 0) { console.error(det.stderr); process.exit(1); }
const log = det.stderr;
const total = Number((log.match(/Duration: (\d+):(\d+):([\d.]+)/) || []).slice(1).reduce((a, x, i) => a + Number(x) * [3600, 60, 1][i], 0));
const sil = [];
for (const m of log.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)) {
  const s = Number(m[1]), e = Number(m[2]);
  if (s > 0.05 && e < total - 0.05) sil.push({ s, e, d: e - s }); // без тишины по краям файла
}
if (sil.length < N - 1) { console.error(`пауз внутри файла ${sil.length}, а нужно ${N - 1}: абзацы слиплись`); process.exit(1); }

const byLen = [...sil].sort((a, b) => b.d - a.d);
const cuts = byLen.slice(0, N - 1).sort((a, b) => a.s - b.s);
const shortestCut = Math.min(...cuts.map((c) => c.d));
const longestOther = byLen[N - 1] ? byLen[N - 1].d : 0;
const margin = longestOther ? shortestCut / longestOther : Infinity;

console.log(`${path.basename(input)}: ${total.toFixed(2)} с, пауз внутри ${sil.length}`);
console.log(`  разрезы: ${cuts.map((c) => `${c.s.toFixed(2)}–${c.e.toFixed(2)} (${c.d.toFixed(2)} с)`).join(', ')}`);
console.log(`  запас: кратчайшая абзацная ${shortestCut.toFixed(2)} с / длиннейшая фразовая ${longestOther.toFixed(2)} с = ${margin === Infinity ? '∞' : margin.toFixed(2)}×` + (margin < 1.5 ? '  ⚠ мало, слушать разрезы' : '  ok'));

// Границы кусков: 0,2 с тишины до начала и 0,3 с после конца — из самой паузы.
const parts = [];
let start = 0;
for (const c of cuts) {
  parts.push([start, Math.min(c.s + 0.3, c.e)]);
  start = Math.max(c.e - 0.2, c.s);
}
parts.push([start, total]);

const rates = parts.map(([a, b], i) => (words ? (b - a) / words[i] : null));
const med = words ? [...rates].sort((a, b) => a - b)[Math.floor(N / 2)] : null;
let bad = 0;
parts.forEach(([a, b], i) => {
  const id = `${prefix}-${String(i + 1).padStart(2, '0')}`;
  let line = `  ${id}: ${a.toFixed(2)}–${b.toFixed(2)} (${(b - a).toFixed(2)} с)`;
  if (words) {
    const dev = rates[i] / med - 1;
    line += `, ${words[i]} сл., ${rates[i].toFixed(3)} с/сл. (${dev >= 0 ? '+' : ''}${Math.round(dev * 100)}%)`;
    if (Math.abs(dev) > 0.35) { line += '  ⚠ слушать'; bad++; }
  }
  console.log(line);
});

if (dry) { console.log('  --dry: файлы не писались'); process.exit(bad || margin < 1.5 ? 1 : 0); }
const dir = outDir || path.dirname(input);
fs.mkdirSync(dir, { recursive: true });
parts.forEach(([a, b], i) => {
  const out = path.join(dir, `${prefix}-${String(i + 1).padStart(2, '0')}.mp3`);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-ss', a.toFixed(3), '-to', b.toFixed(3),
    '-ac', '1', '-ar', '44100', '-b:a', '64k', out], { encoding: 'utf8' });
  if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
});
console.log(`  записано ${N} файлов в ${dir}` + (bad || margin < 1.5 ? ' — есть ⚠, прослушать перед подключением' : ''));
process.exit(bad || margin < 1.5 ? 1 : 0);

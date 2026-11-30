/*
 * Эталон формул экрана «Срез: где я относительно A1» — design/a1/metrics.md.
 *
 * Не код приложения: чистые функции над снимком localStorage, чтобы сессия,
 * которая верстает экран, могла сверить свои числа. Ступень темы сюда
 * приходит готовой (в приложении её считает topicStage — ему нужен DOM),
 * всё остальное считается из сырых ключей.
 *
 *   node design/a1/reference.js              — пример: блоки 0–1 на «Собираю»
 *
 * Вход score(state):
 *   state.stage   {тема: 0..3}                — topicStage(t) по всем темам
 *   state.rev     ptRevV1 + closed: {revNN: true} (revClosed)
 *   state.dialog  ptDialogV1     {сцена: {ear, mc, build}}
 *   state.listen  ptListenV1     {экран: {диалог: {ts, firstTry, n}}}
 *   state.shift   ptShiftV1      {тема: {typed, n, ...}}
 *   state.lt      ptLeiturasV1   {эпизод: {done, ...}}
 *   state.sit     ptSitV1        {пакет: {шаг: 1}}
 *   state.srez    ptSrezV1       {runs: [{ts, items: [{id, canDo, ok}]}]}
 */
'use strict';

const CAN_DO = require('./can-do.json');

function unitMet(u, s) {
  switch (u.type) {
    case 'topic':   return (s.stage[u.id] || 0) >= u.stage;
    case 'rev':     return !!(s.rev && s.rev.closed && s.rev.closed[u.id]);
    case 'scene':   return !!(s.dialog && s.dialog[u.id] && s.dialog[u.id][u.mode]);
    case 'listen': {
      const scr = (s.listen || {})[u.id] || {};
      let ok = 0, n = 0;
      for (const k in scr) { ok += scr[k].firstTry || 0; n += scr[k].n || 0; }
      return n > 0 && ok / n >= u.min;
    }
    case 'shift': {
      const r = (s.shift || {})[u.id];
      return !!(r && r.n && r.typed >= r.n - 2);
    }
    case 'leitura': { const r = (s.lt || {})[u.id]; return !!(r && (r === true || r.done)); }
    case 'sit':     return !!(s.sit && s.sit[u.id] && s.sit[u.id][u.step]);
    default:        return false;
  }
}

// Последний результат среза по пункту: доля верных в последнем прогоне,
// где у пункта было хотя бы одно задание. null — пункт в срезах не встречался.
function lastSrez(id, s) {
  const runs = (s.srez && s.srez.runs) || [];
  for (let i = runs.length - 1; i >= 0; i--) {
    const its = runs[i].items.filter((x) => x.canDo === id);
    if (its.length) return its.filter((x) => x.ok).length / its.length;
  }
  return null;
}

function itemScore(item, s) {
  const cap = CAN_DO.coverageCap[item.coverage];
  const total = item.need.length;
  const met = item.need.filter((u) => unitMet(u, s)).length;
  const share = total ? met / total : 0;
  let credit = cap * share;
  const sr = lastSrez(item.id, s);
  const sank = sr !== null && sr < 0.5;          // «просело» по последнему срезу
  if (sank) credit *= 0.5;
  const counted = total > 0 && met === total && !sank;
  return { id: item.id, skill: item.skill, level: item.level, goal: item.goal, coverage: item.coverage, met, total, credit, counted, sank, srez: sr };
}

// Общий процент A1 и навыки — только пункты level A1; цели — все пункты с этой целью.
function score(s) {
  const every = CAN_DO.items.map((it) => itemScore(it, s));
  const items = every.filter((x) => x.level === 'A1');
  const sum = items.reduce((a, x) => a + x.credit, 0);
  const byGoal = {};
  for (const g of Object.keys(CAN_DO.goals)) {
    const gs = every.filter((x) => x.goal.includes(g));
    byGoal[g] = {
      counted: gs.filter((x) => x.counted).length,
      total: gs.length,
      pct: Math.round(100 * gs.reduce((a, x) => a + x.credit, 0) / gs.length),
      noSupport: gs.filter((x) => x.coverage === 'none').length,
    };
  }
  const bySkill = {};
  for (const x of items) {
    const b = bySkill[x.skill] || (bySkill[x.skill] = { credit: 0, n: 0 });
    b.credit += x.credit; b.n++;
  }
  for (const k in bySkill) bySkill[k].pct = Math.round(100 * bySkill[k].credit / bySkill[k].n);
  return {
    pct: Math.round(100 * sum / items.length),
    ceilingNow: Math.round(100 * items.reduce((a, x) => a + CAN_DO.coverageCap[x.coverage], 0) / items.length),
    counted: items.filter((x) => x.counted).length,
    total: items.length,
    bySkill, byGoal, items: every,
  };
}

module.exports = { score, unitMet, itemScore };

if (require.main === module) {
  const B0 = ['alfabeto','acento','nasais','digrafos','genero','plural','ser','estar','servsestar','pronomes','adjetivos','ter','negacao','preposicoes','demonstrativos','numeros'];
  const B1 = ['verbosar','verboseir','irregularesi','irregularesii','reflexivos','irinfinitivo','estarainf','possessivos','interrogativas','porpara'];
  const stage = {}; B0.concat(B1).forEach((t) => { stage[t] = 2; });
  const show = (name, st) => {
    const r = score(st);
    console.log(`\n${name}: A1 ≈ ${r.pct}% (потолок курса сейчас ${r.ceilingNow}%), засчитано ${r.counted} из ${r.total}`);
    console.log('  по навыкам:', Object.entries(r.bySkill).map(([k, v]) => `${k} ${v.pct}%`).join(', '));
    console.log('  по целям:', Object.entries(r.byGoal).map(([k, v]) => `${CAN_DO.goals[k].icon} ${k} ${v.counted} из ${v.total} (${v.pct}%, без опоры ${v.noSupport})`).join(' · '));
    r.items.forEach((x) => console.log(`  ${x.counted ? '✓' : ' '} ${x.id.padEnd(18)} ${x.level} ${x.met}/${x.total}  ${(x.credit * 100).toFixed(0)}%  ${x.goal.join(',')}`));
  };
  show('А. Блоки 0–1 на «Собираю», больше ничего', { stage });
  const all = { stage, rev: { closed: { rev04: 1, rev08: 1, rev12: 1, rev16: 1 } },
    dialog: {}, lt: { casa: { done: 1 }, vizinha: { done: 1 }, gato: { done: 1 } } };
  ['cafe','caixa','rua','transporte','conhecer','farmacia','restaurante','talho','tasca'].forEach((d) => { all.dialog[d] = { ear: 1, mc: 1, build: 1 }; });
  show('Б. Маршрут «шести недель»: + 4 главы, 9 сцен тремя проходами, 3 эпизода Leituras', all);
}

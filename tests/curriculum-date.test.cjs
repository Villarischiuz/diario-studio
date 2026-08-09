const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./estrai-core.cjs');
const c = loadCore();

test('curriculum: settimane, ore, fasi, milestone e numerazione', () => {
  assert.equal(c.CUR.length, 58);
  assert.equal(c.totalCurriculumWeeks(), c.CUR.length);
  assert.equal(c.totalCurriculumHours(), 398.5);
  assert.deepEqual(Array.from(c.FASI, f => c.phaseHours(f.id)), [127, 66, 12.5, 76, 11, 106]);
  assert.equal(c.FASI.reduce((n, f) => n + c.phaseHours(f.id), 0), c.totalCurriculumHours());
  assert.equal(c.totalMilestones(), 6);
  assert.deepEqual(Array.from(c.CUR, w => w.n), Array.from({ length: 58 }, (_, i) => i + 1));
  const coverage = c.FASI.flatMap(f => Array.from({ length: f.a - f.da + 1 }, (_, i) => f.da + i));
  assert.deepEqual(Array.from(coverage), Array.from({ length: 58 }, (_, i) => i + 1));
});

test('la codifica task conserva 145 task, tipi e 140 riferimenti fonte', () => {
  const tasks = c.CUR.flatMap(w => w.tasks.map(c.normalizeTask));
  const counts = Object.fromEntries(['study', 'practice', 'build', 'write', 'review'].map(k => [k, tasks.filter(t => t.type === k).length]));
  assert.equal(tasks.length, 145);
  assert.deepEqual(counts, { study: 44, practice: 53, build: 15, write: 15, review: 18 });
  assert.equal(tasks.reduce((n, t) => n + t.sources.length, 0), 140);
});

test('S2-S7 seguono la mappatura MOOC 2026 approvata', () => {
  const citations = n => c.weekByNumber(n).tasks
    .flatMap(c.normalizeTask)
    .flatMap(t => t.sources)
    .filter(source => source.k === 'helsinki')
    .map(source => `${source.d} => ${source.u}`)
    .join('\n');
  assert.match(citations(2), /Parte 2, sezione 4: Simple loops => .*part-2/);
  assert.match(citations(2), /Parte 3, sezioni 1 e 3: Loops with conditions e More loops => .*part-3/);
  assert.match(citations(3), /Parte 3, sezione 4: Defining functions => .*part-3/);
  assert.match(citations(3), /Parte 4, sezione 2: More functions => .*part-4/);
  assert.match(citations(4), /Parte 3, sezione 2: Working with strings => .*part-3/);
  assert.match(citations(4), /Parte 4, sezioni 4–5: Definite iteration e Print statement formatting => .*part-4/);
  assert.match(citations(5), /Parte 5, sezioni 3–4: Dictionary e Tuple => .*part-5/);
  assert.match(citations(6), /Parte 6, sezioni 1–4: Reading files, Writing files, Handling errors, Local and global variables => .*part-6/);
  assert.match(citations(7), /Parte 7: Modules, Data processing e Creating your own modules => .*part-7/);
});

test('fine curriculum = inizio + N*7-1 giorni', () => {
  assert.equal(c.curriculumEndDate('2026-08-03'), '2027-09-12');
  assert.equal(c.diffDays('2026-08-03', c.curriculumEndDate('2026-08-03')), 58 * 7 - 1);
});

test('date: anno bisestile e passaggi ora legale non spostano la settimana', () => {
  assert.equal(c.addDays('2028-02-26', 3), '2028-02-29');
  assert.equal(c.diffDays('2028-02-26', '2028-03-04'), 7);
  assert.equal(c.diffDays('2026-03-23', '2026-03-30'), 7);
  assert.equal(c.diffDays('2026-10-19', '2026-10-26'), 7);
  assert.equal(c.weekForDate('2026-03-23', '2026-03-30'), 2);
  assert.equal(c.weekForDate('2026-10-19', '2026-10-26'), 2);
});

test('settimana prima/dopo il percorso viene limitata', () => {
  assert.equal(c.weekForDate('2026-08-03', '2020-01-01'), 1);
  assert.equal(c.weekForDate('2026-08-03', '2030-01-01'), 58);
});

test('anticipo esplicito è incatenabile una settimana chiusa alla volta', () => {
  const state = c.createDefaultState('2026-08-03');
  assert.deepEqual({ ...c.activeWeekInfo(state, '2026-08-08') }, {
    calendarWeek: 1,
    activeWeek: 1,
    daysAhead: 0,
    anticipated: false
  });
  state.chiuse['1'] = { decision: 'parziale' };
  assert.equal(c.canAnticipateWeek(state, 1, '2026-08-08'), true);
  state.anticipoSettimana = 2;
  assert.deepEqual({ ...c.activeWeekInfo(state, '2026-08-08') }, {
    calendarWeek: 1,
    activeWeek: 2,
    daysAhead: 2,
    anticipated: true
  });
  assert.equal(c.canAnticipateWeek(state, 2, '2026-08-08'), false);
  state.chiuse['2'] = { decision: 'completa' };
  assert.equal(c.canAnticipateWeek(state, 2, '2026-08-08'), true);
  state.anticipoSettimana = 3;
  assert.deepEqual({ ...c.activeWeekInfo(state, '2026-08-08') }, {
    calendarWeek: 1,
    activeWeek: 3,
    daysAhead: 9,
    anticipated: true
  });
});

test('anticipo multiplo viene riassorbito quando il calendario lo raggiunge', () => {
  const state = c.createDefaultState('2026-08-03');
  state.anticipoSettimana = 3;
  assert.deepEqual({ ...c.activeWeekInfo(state, '2026-08-17') }, {
    calendarWeek: 3,
    activeWeek: 3,
    daysAhead: 0,
    anticipated: false
  });
  assert.deepEqual({ ...c.activeWeekInfo(state, '2026-08-10') }, {
    calendarWeek: 2,
    activeWeek: 3,
    daysAhead: 7,
    anticipated: true
  });
});

test('anticipo importato viene limitato al curriculum e non supera l’ultima settimana', () => {
  const state = c.createDefaultState('2026-08-03');
  state.anticipoSettimana = 999;
  assert.equal(c.activeWeekInfo(state, '2026-08-08').activeWeek, c.totalCurriculumWeeks());
  state.anticipoSettimana = c.totalCurriculumWeeks();
  state.chiuse[String(c.totalCurriculumWeeks())] = { decision: 'completa' };
  assert.equal(c.canAnticipateWeek(state, c.totalCurriculumWeeks(), '2026-08-08'), false);
});

test('giorni attivi include correttamente domenica = 0', () => {
  assert.equal(c.isGiornoAttivo([0, 1], '2026-08-02'), true);
  assert.equal(c.isGiornoAttivo([1], '2026-08-02'), false);
  assert.equal(c.isGiornoAttivo([1], '2026-08-03'), true);
});

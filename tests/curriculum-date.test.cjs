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

test('la codifica task conserva 145 task, tipi e 133 riferimenti fonte', () => {
  const tasks = c.CUR.flatMap(w => w.tasks.map(c.normalizeTask));
  const counts = Object.fromEntries(['study', 'practice', 'build', 'write', 'review'].map(k => [k, tasks.filter(t => t.type === k).length]));
  assert.equal(tasks.length, 145);
  assert.deepEqual(counts, { study: 44, practice: 53, build: 15, write: 15, review: 18 });
  assert.equal(tasks.reduce((n, t) => n + t.sources.length, 0), 133);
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

test('giorni attivi include correttamente domenica = 0', () => {
  assert.equal(c.isGiornoAttivo([0, 1], '2026-08-02'), true);
  assert.equal(c.isGiornoAttivo([1], '2026-08-02'), false);
  assert.equal(c.isGiornoAttivo([1], '2026-08-03'), true);
});

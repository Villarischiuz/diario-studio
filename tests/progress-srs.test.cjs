const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./estrai-core.cjs');
const c = loadCore();

test('raggiungere o superare la stima non completa un task', () => {
  const s = c.createDefaultState('2026-08-03');
  s.task['w1.0'] = c.emptyTask();
  s.task['w1.0'].trackedMinutes = c.estimatedMinutes(c.CUR[0].tasks[0]) + 30;
  assert.equal(s.task['w1.0'].status, 'todo');
});

test('done richiede criterio confermato o prova', () => {
  assert.equal(c.canCompleteTask(c.emptyTask()), false);
  assert.equal(c.setTaskStatus(c.emptyTask(), 'done', '2026-08-06').ok, false);
  const accepted = c.emptyTask(); accepted.acceptanceConfirmed = true;
  assert.equal(c.setTaskStatus(accepted, 'done', '2026-08-06').ok, true);
  const evidenced = c.emptyTask(); evidenced.evidence.push({ type: 'test', value: 'node --test: pass' });
  assert.equal(c.setTaskStatus(evidenced, 'done', '2026-08-06').ok, true);
});

test('progresso settimanale distingue tempo e task completati', () => {
  const s = c.createDefaultState('2026-08-03');
  s.task['w1.0'] = c.emptyTask();
  s.task['w1.0'].trackedMinutes = 500;
  s.task['w1.1'] = c.emptyTask();
  s.task['w1.1'].acceptanceConfirmed = true;
  s.task['w1.1'] = c.setTaskStatus(s.task['w1.1'], 'done', '2026-08-06').task;
  const p = c.weeklyProgress(s, 1);
  assert.equal(p.trackedMinutes, 500);
  assert.equal(p.completedTasks, 1);
  assert.equal(p.totalTasks, 5);
});

test('chiusure parziale e saltata non contano come complete; saltata non aggiunge richiami', () => {
  const s = c.createDefaultState('2026-08-03');
  s.chiuse['1'] = { decision: 'parziale' };
  s.chiuse['2'] = { decision: 'saltata' };
  assert.deepEqual(JSON.parse(JSON.stringify(c.closureMetrics(s))), { completa: 0, parziale: 1, saltata: 1, sostituita: 0 });
  assert.equal(c.closureAddsRecalls('parziale'), true);
  assert.equal(c.closureAddsRecalls('saltata'), false);
});

test('SRS segue gli intervalli, errore resetta e immediata avanza di due', () => {
  const base = { id: 'r1.0', step: 0, next: '', st: [] };
  const ok = c.gradeRecall(base, 'ok', '2026-08-06', [1, 3, 7, 16, 35, 90]);
  assert.equal(ok.step, 1); assert.equal(ok.next, '2026-08-09');
  const no = c.gradeRecall({ ...base, step: 5 }, 'no', '2026-08-06', [1, 3, 7, 16, 35, 90]);
  assert.equal(no.step, 0); assert.equal(no.next, '2026-08-07');
  const easy = c.gradeRecall({ ...base, step: 4 }, 'easy', '2026-08-06', [1, 3, 7, 16, 35, 90]);
  assert.equal(easy.step, 5); assert.equal(easy.next, '2026-11-04');
});

test('richiamo legacy senza risposta resta utilizzabile', () => {
  const r = c.normalizeRecall({ testo: 'Domanda legacy', w: 1, step: 0, st: [] }, c.CUR[0], 99);
  assert.equal(r.q, 'Domanda legacy');
  assert.equal(r.expected, null);
  assert.ok(Array.isArray(r.userAnswers));
});

test('52 richiami, tutti i tipi rappresentati, risposte non inventate ammesse', () => {
  const recalls = c.CUR.flatMap(w => w.ric);
  assert.equal(recalls.length, 52);
  assert.deepEqual([...new Set(recalls.map(r => r.recallType))].sort(), ['calcolo', 'codice', 'concetto', 'confronto', 'procedura']);
  assert.ok(recalls.every(r => r.sourceKeys.every(k => c.R[k])));
  assert.ok(recalls.every(r => typeof r.q === 'string' && r.q.trim().length > 10), 'ogni richiamo ha una domanda');

  // `expected` è o null (risposta non ancora configurata) o una risposta vera:
  // la soglia di lunghezza impedisce che un segnaposto passi per risposta.
  for (const r of recalls) {
    if (r.expected === null) { assert.equal(r.explanation, null, r.q); continue; }
    assert.ok(r.expected.length >= 40, 'risposta troppo corta per essere una risposta: ' + r.q);
    assert.ok(typeof r.explanation === 'string' && r.explanation.length >= 20, 'manca la spiegazione: ' + r.q);
  }

  // Restano senza risposta solo i richiami riflessivi, che dipendono dall'esperienza
  // di chi studia e non da un fatto verificabile.
  // Array.from riporta l'array nel realm del test: il core è caricato in una VM
  // e un confronto diretto fallirebbe pur avendo la stessa struttura.
  const senzaRisposta = Array.from(recalls.filter(r => r.expected === null).map(r => r.q));
  assert.deepEqual(senzaRisposta, [
    'Quali tre concetti di programmazione ti sono costati più fatica, e perché?',
    'Quale dimensione di problemi ti può essere affidata oggi, che dodici mesi fa non poteva?'
  ]);
});

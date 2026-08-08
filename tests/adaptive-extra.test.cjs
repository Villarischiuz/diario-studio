const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./estrai-core.cjs');
const c = loadCore();

function closeWeek(state, week, {
  actualMinutes = 180,
  difficulty = 2,
  decision = 'completa',
  criterion = true
} = {}) {
  state.chiuse[String(week)] = {
    decision,
    date: '2026-08-07',
    deliverable: 'deliverable verificato',
    evidence: [],
    criteria: [criterion],
    incomplete: '',
    note: '',
    migrated: false,
    actualMinutes,
    difficulty,
    estimatedMinutes: c.weeklyProgress(state, week).estimatedMinutes,
    extraMastery: c.extraProgress(state, week)
  };
}

function completeExtras(state, week, count = 3) {
  for (const exercise of c.extraExercisesForWeek(week).slice(0, count)) {
    state.extraExercises[exercise.id] = {
      ...c.emptyExtraExerciseState(),
      status: 'done',
      evidence: 'soluzione verificata',
      completedAt: '2026-08-07'
    };
  }
}

test('ogni settimana ha tre esercizi completi con ID univoci', () => {
  assert.equal(typeof c.extraExercisesForWeek, 'function');
  const all = c.CUR.flatMap(w => c.extraExercisesForWeek(w.n));
  assert.equal(all.length, 58 * 3);
  assert.equal(new Set(all.map(x => x.id)).size, all.length);
  assert.ok(all.every(x => ['fundamental', 'debug', 'industrial'].includes(x.type)));
  assert.ok(all.every(x => x.prompt && x.allowed && x.constraints && x.success && x.hint));
});

test('settimana 1 resta risolvibile senza cicli o funzioni', () => {
  const text = c.extraExercisesForWeek(1).map(x => [x.prompt, x.allowed, x.constraints].join(' ')).join(' ');
  assert.match(text, /input|variabil|condizion/i);
  assert.doesNotMatch(text, /\bfor\b|\bwhile\b|\bdef\b|funzion/i);
});

test('stato iniziale e import v3 precedente ricevono default indipendenti', () => {
  const a = c.createDefaultState('2026-08-03');
  const b = c.createDefaultState('2026-08-03');
  assert.ok(a.extraExercises && a.adaptiveProfile && a.adaptiveRecommendations);
  a.extraExercises['x1.fundamental'] = c.emptyExtraExerciseState();
  a.adaptiveProfile.timeMultiplier = 0.5;
  assert.equal(b.extraExercises['x1.fundamental'], undefined);
  assert.equal(b.adaptiveProfile.timeMultiplier, 1);

  const legacyV3 = { schemaVersion: 3, task: {}, gates: {}, euristiche: {}, baseline: {} };
  const imported = c.validaStato(legacyV3, '2026-08-07', '2026-08-03');
  assert.equal(imported.ok, true);
  assert.ok(imported.state.extraExercises);
  assert.equal(imported.state.adaptiveProfile.timeMultiplier, 1);
});

test('una sola settimana molto rapida propone una verifica più difficile', () => {
  const state = c.createDefaultState('2026-08-03');
  closeWeek(state, 1, { actualMinutes: 150, difficulty: 2 });
  const rec = c.buildAdaptiveRecommendation(state, 1);
  assert.equal(rec.kind, 'challenge');
  assert.equal(rec.stable, false);
  assert.deepEqual(Array.from(rec.scopeWeeks), [2, 3, 4, 5]);
  assert.match(rec.reason, /18h|2h 30m|verifica/i);
});

test('due settimane rapide e padroneggiate propongono accelerazione stabile', () => {
  const state = c.createDefaultState('2026-08-03');
  completeExtras(state, 1);
  closeWeek(state, 1, { actualMinutes: 150, difficulty: 2 });
  completeExtras(state, 2);
  closeWeek(state, 2, { actualMinutes: 210, difficulty: 2 });
  const profile = c.calculateAdaptiveProfile(state, 2);
  const rec = c.buildAdaptiveRecommendation(state, 2);
  assert.equal(profile.stableFast, true);
  assert.equal(rec.kind, 'accelerate');
  assert.equal(rec.suggestedTimeMultiplier, 0.5);
  assert.equal(rec.stable, true);
});

test('esercizi tentati ma non padroneggiati propongono consolidamento', () => {
  const state = c.createDefaultState('2026-08-03');
  completeExtras(state, 1, 1);
  closeWeek(state, 1, { actualMinutes: 150, difficulty: 4 });
  const rec = c.buildAdaptiveRecommendation(state, 1);
  assert.equal(rec.kind, 'consolidate');
  assert.match(rec.reason, /difficoltà|esercizi/i);
});

test('adattamento accettato modifica il profilo ed è reversibile', () => {
  const state = c.createDefaultState('2026-08-03');
  completeExtras(state, 1);
  closeWeek(state, 1, { actualMinutes: 150, difficulty: 2 });
  const before = JSON.parse(JSON.stringify(state.adaptiveProfile));
  const applied = c.applyAdaptiveRecommendation(state, 1, 'challenge', '2026-08-07');
  assert.equal(applied.state.adaptiveProfile.challengeLevel, 1);
  assert.equal(applied.state.revisioni.at(-1).tipo, 'adattamento');
  const undone = c.undoLastAdaptiveRevision(applied.state);
  assert.equal(undone.ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(undone.state.adaptiveProfile)), before);
});

test('stima personale applica il moltiplicatore con limiti sicuri', () => {
  assert.equal(c.personalizedMinutes(1080, { timeMultiplier: 0.5 }), 540);
  assert.equal(c.personalizedMinutes(1080, { timeMultiplier: 0.01 }), 540);
  assert.equal(c.personalizedMinutes(1080, { timeMultiplier: 9 }), 1620);
});

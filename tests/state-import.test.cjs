const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./estrai-core.cjs');
const c = loadCore();

test('createDefaultState restituisce riferimenti annidati indipendenti', () => {
  const a = c.createDefaultState('2026-08-03');
  const b = c.createDefaultState('2026-08-03');
  a.giorni.push(0); a.ore.sprint = 1; a.srs.push({ id: 'x' });
  a.gates['0'].prove['0'] = true; a.euristiche.srsIntervalli[0] = 99;
  assert.equal(b.giorni.includes(0), false);
  assert.equal(b.ore.sprint, 18);
  assert.equal(b.srs.length, 0);
  assert.equal(b.gates['0'].prove['0'], undefined);
  assert.equal(b.euristiche.srsIntervalli[0], 1);
});

test('migrazione v2 conserva minuti, chiusure, SRS e campi sconosciuti', () => {
  const v2 = {
    v: 2,
    inizio: '2026-08-03',
    prog: { 'w1.0': 120, 'w1.1': 10 },
    chiuse: { 1: '2026-08-09' },
    srs: [
      { id: 'old', testo: 'Legacy', w: 1, f: 0, step: 0, next: '2026-08-10', st: [] }
    ],
    custom: { keep: true }
  };
  const out = c.migrateV2(v2, '2026-08-06', '2026-08-03');
  assert.equal(out.schemaVersion, 3);
  assert.equal(out.task['w1.0'].status, 'done');
  assert.equal(out.task['w1.0'].migratedCompletion, true);
  assert.equal(out.task['w1.1'].status, 'doing');
  assert.equal(out.chiuse['1'].decision, 'completa');
  assert.equal(out.srs[0].expected, null);
  assert.equal(out.legacy.custom.keep, true);
});

test('migrazione v3 è idempotente', () => {
  const s = c.createDefaultState('2026-08-03');
  s.task['w1.0'] = c.emptyTask(); s.task['w1.0'].trackedMinutes = 12;
  const once = c.migrateV2(s, '2026-08-06', '2026-08-03');
  const twice = c.migrateV2(once, '2026-08-06', '2026-08-03');
  assert.deepEqual(JSON.parse(JSON.stringify(twice)), JSON.parse(JSON.stringify(once)));
});

test('import valido accettato; cinque corruzioni rifiutate con errore specifico', () => {
  const valid = c.createDefaultState('2026-08-03');
  valid.task['w1.0'] = c.emptyTask();
  assert.equal(c.validaStato(valid, '2026-08-06').ok, true);
  const cases = [
    [[], 'oggetto JSON'],
    [{ schemaVersion: 99 }, 'Versione schema'],
    [{ ...valid, task: { 'w1.0': { ...c.emptyTask(), trackedMinutes: 'molti' } } }, 'trackedMinutes'],
    [{ ...valid, quando: 'x'.repeat(5001) }, '5000 caratteri'],
    [{ ...valid, revisioni: Array(5001).fill({}) }, '5000 elementi']
  ];
  for (const [input, part] of cases) {
    const before = JSON.stringify(valid);
    const result = c.validaStato(input, '2026-08-06');
    assert.equal(result.ok, false);
    assert.match(result.errori.join(' '), new RegExp(part));
    assert.equal(JSON.stringify(valid), before);
  }
});

test('export contiene metadata richiesti', () => {
  const p = c.exportPayload(c.createDefaultState('2026-08-03'), '2026-08-06T12:00:00.000Z');
  assert.equal(p.meta.appVersion, '3.10.0');
  assert.equal(p.meta.schemaVersion, 3);
  assert.equal(p.meta.exportedAt, '2026-08-06T12:00:00.000Z');
  assert.ok(p.state);
});

test('normalizeV3 limita la posizione MOOC alla parte e alle sezioni reali', () => {
  const high = c.createDefaultState('2026-08-10');
  high.moocPosizione = { parte: 99, sezione: 99 };
  const section = c.createDefaultState('2026-08-10');
  section.moocPosizione = { parte: 4, sezione: 99 };
  assert.deepEqual(
    JSON.parse(JSON.stringify(c.normalizeV3(high, '2026-08-10').state.moocPosizione)),
    { parte: 0, sezione: 0 }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(c.normalizeV3(section, '2026-08-10').state.moocPosizione)),
    { parte: 4, sezione: 0 }
  );
});

test('import rifiuta tipi non validi per posizione e storico MOOC', () => {
  const valid = c.createDefaultState('2026-08-10');
  const wrongPosition = { ...valid, moocPosizione: 'Parte 4' };
  const wrongHistory = { ...valid, allineamenti: {} };
  const first = c.validaStato(wrongPosition, '2026-08-10', '2026-08-10');
  const second = c.validaStato(wrongHistory, '2026-08-10', '2026-08-10');
  assert.equal(first.ok, false);
  assert.match(first.errori.join(' '), /`moocPosizione` deve essere un oggetto/);
  assert.equal(second.ok, false);
  assert.match(second.errori.join(' '), /`allineamenti` deve essere un array/);
});

test('backup 3.5.0 senza campi MOOC nuovi riceve default e warning', () => {
  const input = c.createDefaultState('2026-08-10');
  input.appVersion = '3.5.0';
  delete input.moocPosizione;
  delete input.allineamenti;
  delete input.moocFileBase;
  const result = c.validaStato(input, '2026-08-10', '2026-08-10');
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result.state.moocPosizione)), { parte: 0, sezione: 0 });
  assert.deepEqual(Array.from(result.state.allineamenti), []);
  assert.equal(result.state.moocFileBase, 'D:\\Desktop\\LAVORO\\futuro\\conferme');
  assert.match(result.warnings.join(' '), /moocPosizione/);
  assert.match(result.warnings.join(' '), /allineamenti/);
  assert.match(result.warnings.join(' '), /moocFileBase/);
});

test('import v3 senza esercizi MOOC riceve default vuoto con warning', () => {
  const input = c.createDefaultState('2026-08-03');
  delete input.moocPartExercises;
  const result = c.validaStato(input, '2026-08-06', '2026-08-03');
  assert.equal(result.ok, true);
  assert.deepEqual(Object.keys(result.state.moocPartExercises), []);
  assert.match(result.warnings.join(' '), /Campo mancante `moocPartExercises`/);
});

test('import v3 rifiuta moocPartExercises non oggetto', () => {
  const input = c.createDefaultState('2026-08-03');
  input.moocPartExercises = [];
  const result = c.validaStato(input, '2026-08-06', '2026-08-03');
  assert.equal(result.ok, false);
  assert.match(result.errori.join(' '), /`moocPartExercises` deve essere un oggetto/);
});

test('import v3 completa una voce MOOC parziale senza interferire con gli extra', () => {
  const input = c.createDefaultState('2026-08-03');
  input.moocPartExercises['p1.consolidamento'] = { evidence: 'prova-mooc' };
  input.extraExercises['x1.fundamental'] = { status: 'done', evidence: 'prova-extra' };
  const result = c.validaStato(input, '2026-08-06', '2026-08-03');
  assert.equal(result.ok, true);
  assert.deepEqual(
    JSON.parse(JSON.stringify(result.state.moocPartExercises['p1.consolidamento'])),
    {
      status: 'todo',
      evidence: 'prova-mooc',
      note: '',
      completedAt: null,
      attachment: null
    }
  );
  assert.equal(result.state.extraExercises['x1.fundamental'].status, 'done');
  assert.equal(result.state.extraExercises['x1.fundamental'].evidence, 'prova-extra');
});

test('campi v3 mancanti ricevono default con warning, inclusi oggetti annidati', () => {
  const result = c.validaStato({ schemaVersion: 3, task: { 'w1.0': {} }, gates: {}, euristiche: {}, baseline: {} }, '2026-08-06', '2026-08-03');
  assert.equal(result.ok, true);
  assert.ok(result.warnings.length > 0);
  assert.equal(result.state.task['w1.0'].trackedMinutes, 0);
  assert.equal(result.state.task['w1.0'].status, 'todo');
  assert.deepEqual(Array.from(result.state.euristiche.srsIntervalli), [1, 3, 7, 16, 35, 90]);
  assert.ok(result.state.gates['0']);
  assert.ok(result.state.baseline.risposte);
  assert.equal(result.state.anticipoSettimana, 0);
});

test('import v3 rifiuta attachment non oggetto e content non stringa', () => {
  const cases = [
    ['extraExercises', 'x1.fundamental', 42, /attachment.*null o un oggetto/],
    [
      'moocPartExercises',
      'p4.consolidamento',
      { name: 'soluzione.py', content: 42 },
      /attachment\.content.*stringa/
    ]
  ];
  for (const [map, id, attachment, expected] of cases) {
    const input = c.createDefaultState('2026-08-03');
    input[map][id] = { attachment };
    const result = c.validaStato(input, '2026-08-06', '2026-08-03');
    assert.equal(result.ok, false);
    assert.match(result.errori.join(' '), expected);
  }
});

test('import v3 tronca attachment.content oltre MAX_ATTACHMENT_CHARS', () => {
  const input = c.createDefaultState('2026-08-03');
  input.moocPartExercises['p4.consolidamento'] = {
    attachment: {
      name: 'soluzione.py',
      size: c.MAX_ATTACHMENT_CHARS + 10,
      at: '2026-08-10T10:00:00.000Z',
      content: 'x'.repeat(c.MAX_ATTACHMENT_CHARS + 10)
    }
  };
  const result = c.validaStato(input, '2026-08-10', '2026-08-03');
  assert.equal(result.ok, true);
  const attachment = result.state.moocPartExercises['p4.consolidamento'].attachment;
  assert.equal(attachment.content.length, c.MAX_ATTACHMENT_CHARS);
  assert.equal(attachment.content, 'x'.repeat(c.MAX_ATTACHMENT_CHARS));
});

test('normalizeV3 sanifica tutti i campi attachment senza fidarsi', () => {
  const input = c.createDefaultState('2026-08-03');
  input.extraExercises['x1.fundamental'] = { attachment: 'rotto' };
  input.moocPartExercises['p4.consolidamento'] = {
    attachment: {
      name: 42,
      size: 'non-finito',
      at: 7,
      content: { testo: true }
    }
  };
  const normalized = c.normalizeV3(input, '2026-08-03').state;
  assert.equal(normalized.extraExercises['x1.fundamental'].attachment, null);
  assert.deepEqual(
    JSON.parse(JSON.stringify(normalized.moocPartExercises['p4.consolidamento'].attachment)),
    { name: '42', size: 0, at: '7', content: '[object Object]' }
  );
});

test('backup 3.4.0 senza attachment riceve null con warning e conserva i dati', () => {
  const input = c.createDefaultState('2026-08-03');
  input.appVersion = '3.4.0';
  input.moocPartExercises['p4.consolidamento'] = {
    status: 'done',
    evidence: '19/19',
    note: 'conserva',
    completedAt: '2026-08-10'
  };
  const result = c.validaStato(input, '2026-08-10', '2026-08-03');
  assert.equal(result.ok, true);
  const exercise = result.state.moocPartExercises['p4.consolidamento'];
  assert.equal(exercise.status, 'done');
  assert.equal(exercise.evidence, '19/19');
  assert.equal(exercise.note, 'conserva');
  assert.equal(exercise.completedAt, '2026-08-10');
  assert.equal(exercise.attachment, null);
  assert.match(result.warnings.join(' '), /p4\.consolidamento\.attachment/);
});

test('attachment sopravvive a export e import', () => {
  const state = c.createDefaultState('2026-08-03');
  state.extraExercises['x1.fundamental'] = c.emptyExtraExerciseState();
  state.extraExercises['x1.fundamental'].attachment = {
    name: 'turno.py',
    size: 15,
    at: '2026-08-10T10:00:00.000Z',
    content: 'print("turno")\n'
  };
  const payload = c.exportPayload(state, '2026-08-10T11:00:00.000Z');
  const result = c.validaStato(payload, '2026-08-10', '2026-08-03');
  assert.equal(result.ok, true);
  assert.deepEqual(
    JSON.parse(JSON.stringify(result.state.extraExercises['x1.fundamental'].attachment)),
    state.extraExercises['x1.fundamental'].attachment
  );
});

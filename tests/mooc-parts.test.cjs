const test = require('node:test');
const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadCore } = require('./estrai-core.cjs');
const c = loadCore();

test('MOOC_PARTS contiene nove parti ordinate e 27 esercizi tipizzati', () => {
  assert.equal(c.MOOC_PARTS.length, 9);
  assert.deepEqual(Array.from(c.MOOC_PARTS, part => part.part), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const exercises = c.MOOC_PARTS.flatMap(part => {
    assert.equal(part.exercises.length, 3);
    assert.deepEqual(Array.from(part.exercises, exercise => exercise.type), [
      'consolidamento',
      'industriale',
      'trappola'
    ]);
    return part.exercises.map(exercise => ({ part: part.part, ...exercise }));
  });
  const ids = exercises.map(exercise => exercise.id);
  assert.equal(new Set(ids).size, 27);
  for (const exercise of exercises) {
    assert.equal(exercise.id, `p${exercise.part}.${exercise.type}`);
  }
});

test('campi descrittivi e testi degli esercizi MOOC non sono vuoti', () => {
  for (const part of c.MOOC_PARTS) {
    for (const field of ['title', 'newHere', 'allowed', 'notYet']) {
      assert.ok(String(part[field]).trim(), `Parte ${part.part}: ${field}`);
    }
    for (const exercise of part.exercises) {
      for (const field of ['prompt', 'constraints', 'success', 'future']) {
        assert.ok(String(exercise[field]).trim(), `${exercise.id}: ${field}`);
      }
    }
  }
});

test('le 21 tracce discorsive delle Parti 3-9 coincidono con il testo normativo', () => {
  const normative = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'fixtures', 'tracce-mooc.json'), 'utf8')
  );
  const expectedIds = [];
  for (let part = 3; part <= 9; part += 1) {
    for (const type of ['consolidamento', 'industriale', 'trappola']) {
      expectedIds.push(`p${part}.${type}`);
    }
  }
  const normativeIds = Object.keys(normative).filter(id => /^p[3-9]\./.test(id));
  assert.deepEqual(normativeIds, expectedIds);
  const exercises = new Map(
    c.MOOC_PARTS.flatMap(part => part.exercises).map(exercise => [exercise.id, exercise])
  );
  for (const id of expectedIds) {
    assert.equal(exercises.get(id).prompt, normative[id].prompt, id);
  }
});

test('settimane MOOC esistono nel curriculum e coprono esattamente S1-S9', () => {
  const curriculumWeeks = new Set(c.CUR.map(week => week.n));
  const covered = new Set();
  for (const part of c.MOOC_PARTS) {
    assert.ok(part.weeks.length > 0, `Parte ${part.part}`);
    for (const week of part.weeks) {
      assert.equal(curriculumWeeks.has(week), true, `S${week}`);
      covered.add(week);
    }
  }
  assert.deepEqual([...covered].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('lookup per settimana gestisce sovrapposizioni e settimane fuori MOOC', () => {
  assert.deepEqual(Array.from(c.moocPartForWeek(2), part => part.part), [2, 3]);
  assert.deepEqual(Array.from(c.moocPartForWeek(4), part => part.part), [4]);
  assert.deepEqual(Array.from(c.moocPartForWeek(10), part => part.part), []);
});

test('progressi MOOC vuoti hanno tre esercizi per parte e 27 complessivi', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(c.moocPartProgress({}, 4))), {
    totale: 3,
    fatti: 0,
    tentati: 0,
    richiesti: 2,
    fattiRichiesti: 0
  });
  assert.deepEqual(JSON.parse(JSON.stringify(c.moocOverallProgress({}))), {
    totale: 27,
    fatti: 0,
    richiesti: 18,
    fattiRichiesti: 0
  });
});

test('solo le nove trappole reali sono esercizi facoltativi', () => {
  const exercises = c.MOOC_PARTS.flatMap(part => part.exercises);
  assert.equal(exercises.filter(c.esercizioFacoltativo).length, 9);
  for (const exercise of exercises) {
    assert.equal(c.esercizioFacoltativo(exercise), exercise.type === 'trappola', exercise.id);
  }
});

test('i richiesti chiudono la parte e la sola trappola non avanza i richiesti', () => {
  const requiredDone = {
    moocPartExercises: {
      'p4.consolidamento': { status: 'done' },
      'p4.industriale': { status: 'done' },
      'p4.trappola': { status: 'todo' }
    }
  };
  const complete = c.moocPartProgress(requiredDone, 4);
  assert.equal(complete.fattiRichiesti, complete.richiesti);
  assert.equal(complete.fatti, 2);

  const trapOnly = {
    moocPartExercises: {
      'p4.trappola': { status: 'done' }
    }
  };
  assert.equal(c.moocPartProgress(trapOnly, 4).fattiRichiesti, 0);
});

test('moocPartExercises restituisce copie indipendenti dal dato normativo', () => {
  const copy = c.moocPartExercises(4);
  copy[0].prompt = 'mutato';
  copy.push({ id: 'spurio' });
  assert.notEqual(c.MOOC_PARTS[3].exercises[0].prompt, 'mutato');
  assert.equal(c.MOOC_PARTS[3].exercises.length, 3);
});

test('firma e test compaiono insieme solo sui dodici esercizi previsti', () => {
  const exercises = c.MOOC_PARTS.flatMap(part => part.exercises);
  for (const exercise of exercises) {
    assert.equal(Boolean(exercise.signature), Boolean(exercise.test), exercise.id);
  }
  assert.deepEqual(
    Array.from(exercises.filter(exercise => exercise.test), exercise => exercise.id),
    [
      'p3.consolidamento',
      'p3.industriale',
      'p4.consolidamento',
      'p5.consolidamento',
      'p7.consolidamento',
      'p7.industriale',
      'p8.consolidamento',
      'p8.industriale',
      'p8.trappola',
      'p9.consolidamento',
      'p9.industriale',
      'p9.trappola'
    ]
  );
});

test('i test Python hanno struttura eseguibile e righe entro 120 caratteri', () => {
  const exercises = c.MOOC_PARTS.flatMap(part => part.exercises).filter(exercise => exercise.test);
  for (const exercise of exercises) {
    assert.ok(Array.isArray(exercise.test) && exercise.test.length > 0, exercise.id);
    assert.equal(exercise.test.every(line => typeof line === 'string'), true, exercise.id);
    assert.equal(exercise.test.every(line => line.length <= 120), true, exercise.id);
    const source = exercise.test.join('\n');
    assert.match(source, /def main\(/, exercise.id);
    assert.match(source, /sys\.exit\(/, exercise.id);
    assert.doesNotMatch(source, /\r/, exercise.id);
  }
});

test('i test Python ricomposti sono identici ai dodici file normativi', () => {
  const sourceDir = path.join(__dirname, 'fixtures', 'mooc-tests');
  const exercises = c.MOOC_PARTS.flatMap(part => part.exercises).filter(exercise => exercise.test);
  for (const exercise of exercises) {
    const name = `test_${exercise.id.replace('.', '_')}.py`;
    const expected = fs.readFileSync(path.join(sourceDir, name), 'utf8');
    assert.equal(exercise.test.join('\n'), expected, name);
  }
});

test('i dodici test Python ricomposti superano py_compile fuori dal repository', t => {
  const python = childProcess.spawnSync('python', ['--version'], { encoding: 'utf8' });
  if (python.error?.code === 'ENOENT') {
    t.skip('Python non disponibile');
    return;
  }
  assert.equal(python.status, 0, python.stderr || python.stdout);

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'diario-mooc-tests-'));
  try {
    const exercises = c.MOOC_PARTS.flatMap(part => part.exercises).filter(exercise => exercise.test);
    for (const exercise of exercises) {
      const name = `test_${exercise.id.replace('.', '_')}.py`;
      const tempFile = path.join(tempDir, name);
      fs.writeFileSync(tempFile, exercise.test.join('\n'), 'utf8');
      const compiled = childProcess.spawnSync('python', ['-m', 'py_compile', tempFile], {
        encoding: 'utf8'
      });
      assert.equal(compiled.status, 0, `${name}: ${compiled.stderr || compiled.stdout}`);
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('parser fonti MOOC rispetta tutti i casi particolari verificati', () => {
  const cases = [
    ['Parte 1, sezioni 1–4: …', 1, { parte: 1, sezioni: [1, 2, 3, 4] }],
    ['Parte 1 — gli esercizi in fondo a ogni sezione', 1, { parte: 1, sezioni: null }],
    ['Parte 1, sezione 5: Conditional statements', 1, { parte: 1, sezioni: [5] }],
    ['Esercizi della sezione 5', 1, { parte: 1, sezioni: [5] }],
    ['Parte 3, sezioni 1 e 3: …', 2, { parte: 3, sezioni: [1, 3] }],
    ['Parte 4, sezioni 4–5: …', 4, { parte: 4, sezioni: [4, 5] }],
    ['Parte 4, sezioni 3–6 — esercizi', 4, { parte: 4, sezioni: [3, 4, 5, 6] }],
    ['Parte 7: Modules, Data processing e …', 7, { parte: 7, sezioni: null }],
    ['Parte 9', 9, { parte: 9, sezioni: null }]
  ];
  for (const [description, week, expected] of cases) {
    const actual = c.moocSourceRequirement({ k: 'helsinki', d: description }, week);
    assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, description);
  }
});

test('parser copre le 30 descrizioni reali con 29 parti esplicite e una ereditata', () => {
  const sources = c.CUR.flatMap(week => week.tasks.flatMap(task =>
    c.normalizeTask(task).sources
      .filter(source => source.k === 'helsinki')
      .map(source => ({ source, week: week.n }))
  ));
  const parsed = sources.map(({ source, week }) => c.moocSourceRequirement(source, week));
  assert.equal(sources.length, 30);
  assert.equal(sources.filter(({ source }) => /Parte\s+\d+/.test(source.d)).length, 29);
  assert.equal(sources.filter(({ source }) => !/Parte\s+\d+/.test(source.d)).length, 1);
  assert.equal(parsed.every(requirement => requirement && requirement.parte), true);
  assert.equal(
    sources.find(({ source }) => !/Parte\s+\d+/.test(source.d)).source.d,
    'Esercizi della sezione 5'
  );
});

test('S1-S9 contengono 41 task: 21 MOOC e 20 di consolidamento', () => {
  const rows = c.moocPhaseTasks();
  assert.equal(rows.length, 41);
  assert.equal(rows.filter(row => row.requisiti.length > 0).length, 21);
  assert.equal(rows.filter(row => row.requisiti.length === 0).length, 20);
});

test('requisitoSoddisfatto gestisce tutti i confini di parte e sezione', () => {
  const section = { parte: 4, sezioni: [3] };
  const whole = { parte: 4, sezioni: null };
  assert.equal(c.requisitoSoddisfatto(section, { parte: 3, sezione: 6 }), false);
  assert.equal(c.requisitoSoddisfatto(section, { parte: 4, sezione: 2 }), false);
  assert.equal(c.requisitoSoddisfatto(section, { parte: 4, sezione: 3 }), true);
  assert.equal(c.requisitoSoddisfatto(section, { parte: 4, sezione: 4 }), true);
  assert.equal(c.requisitoSoddisfatto(whole, { parte: 4, sezione: 5 }), false);
  assert.equal(c.requisitoSoddisfatto(whole, { parte: 4, sezione: 6 }), true);
  assert.equal(c.requisitoSoddisfatto(whole, { parte: 5, sezione: 0 }), true);
});

test('copertura task è stabile ai tre estremi richiesti', () => {
  const keysFor = position => c.moocPhaseTasks()
    .filter(row => row.requisiti.length && c.taskCopertoDaMooc(row.task, row.settimana, position))
    .map(row => row.chiave);
  assert.deepEqual(Array.from(keysFor({ parte: 0, sezione: 0 })), []);
  assert.deepEqual(Array.from(keysFor({ parte: 4, sezione: 3 })), [
    'w1.1', 'w1.2', 'w1.3', 'w1.4', 'w2.0', 'w2.1', 'w3.0', 'w3.1', 'w4.0'
  ]);
  assert.equal(keysFor({ parte: 9, sezione: 6 }).length, 21);
});

test('URL VS Code codifica spazi e separatori per esercizio e test', () => {
  const base = 'D:\\Desktop\\LAVORO\\futuro\\conferme';
  const exercise = c.moocFileUrl(base, 4, 'consolidamento');
  const testFile = c.moocFileUrl(base, 4, 'consolidamento', true);
  assert.match(exercise, /^vscode:\/\/file\//);
  // la lettera di unità non va codificata: "D:" e non "D%3A"
  assert.match(exercise, /^vscode:\/\/file\/D:\//);
  assert.match(testFile, /^vscode:\/\/file\/D:\//);
  assert.match(exercise, /parte%204\/consolidamento\.py$/);
  assert.doesNotMatch(exercise, /\\/);
  assert.match(testFile, /parte%204\/test_p4_consolidamento\.py$/);
});

test('allineamento è idempotente e non tocca tempo, chiusure, SRS o anticipo', () => {
  const state = c.createDefaultState('2026-08-10');
  state.task['w1.1'] = c.emptyTask();
  state.task['w1.1'].trackedMinutes = 37;
  state.chiuse['1'] = { decision: 'parziale' };
  state.srs.push({ id: 'immutato' });
  state.anticipoSettimana = 2;
  const once = c.applyMoocAlignment(state, { parte: 4, sezione: 3 }, '2026-08-10');
  const twice = c.applyMoocAlignment(once.state, { parte: 4, sezione: 3 }, '2026-08-10');
  assert.equal(once.chiavi.length, 9);
  assert.deepEqual(Array.from(twice.chiavi), []);
  assert.equal(twice.state.allineamenti.length, 1);
  assert.equal(twice.state.task['w1.1'].trackedMinutes, 37);
  assert.deepEqual(JSON.parse(JSON.stringify(twice.state.chiuse)), { 1: { decision: 'parziale' } });
  assert.deepEqual(JSON.parse(JSON.stringify(twice.state.srs)), [{ id: 'immutato' }]);
  assert.equal(twice.state.anticipoSettimana, 2);
});

test('annullamento ripristina solo task ancora derivati dalla stessa nota', () => {
  const state = c.createDefaultState('2026-08-10');
  const aligned = c.applyMoocAlignment(state, { parte: 4, sezione: 3 }, '2026-08-10');
  aligned.state.task['w1.2'].note = 'Modificato a mano';
  aligned.state.task['w1.3'].status = 'doing';
  const undone = c.undoLastMoocAlignment(aligned.state);
  assert.equal(undone.state.task['w1.1'].status, 'todo');
  assert.equal(undone.state.task['w1.1'].acceptanceConfirmed, false);
  assert.equal(undone.state.task['w1.1'].completedAt, null);
  assert.equal(undone.state.task['w1.1'].note, '');
  assert.equal(undone.state.task['w1.2'].status, 'done');
  assert.equal(undone.state.task['w1.2'].note, 'Modificato a mano');
  assert.equal(undone.state.task['w1.3'].status, 'doing');
  assert.equal(undone.state.allineamenti.length, 0);
});

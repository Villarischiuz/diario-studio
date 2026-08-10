const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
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
    tentati: 0
  });
  assert.deepEqual(JSON.parse(JSON.stringify(c.moocOverallProgress({}))), {
    totale: 27,
    fatti: 0
  });
});

test('moocPartExercises restituisce copie indipendenti dal dato normativo', () => {
  const copy = c.moocPartExercises(4);
  copy[0].prompt = 'mutato';
  copy.push({ id: 'spurio' });
  assert.notEqual(c.MOOC_PARTS[3].exercises[0].prompt, 'mutato');
  assert.equal(c.MOOC_PARTS[3].exercises.length, 3);
});

test('firma e test compaiono insieme solo sui tre esercizi previsti', () => {
  const exercises = c.MOOC_PARTS.flatMap(part => part.exercises);
  for (const exercise of exercises) {
    assert.equal(Boolean(exercise.signature), Boolean(exercise.test), exercise.id);
  }
  assert.deepEqual(
    Array.from(exercises.filter(exercise => exercise.test), exercise => exercise.id),
    ['p3.consolidamento', 'p3.industriale', 'p4.consolidamento']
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

test('i test Python ricomposti sono identici ai tre file normativi', () => {
  const sourceDir = path.join(__dirname, '..', '.ai-handoff', 'tests-python');
  const exercises = c.MOOC_PARTS.flatMap(part => part.exercises).filter(exercise => exercise.test);
  for (const exercise of exercises) {
    const name = `test_${exercise.id.replace('.', '_')}.py`;
    const expected = fs.readFileSync(path.join(sourceDir, name), 'utf8');
    assert.equal(exercise.test.join('\n'), expected, name);
  }
});

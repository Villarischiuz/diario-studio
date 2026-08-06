const fs = require('node:fs');
const path = require('node:path');
const { loadCore } = require('../tests/estrai-core.cjs');

const htmlPath = path.join(__dirname, '..', 'diario-studio.html');
const original = fs.readFileSync(htmlPath, 'utf8');

function quote(value) {
  return JSON.stringify(value).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function snapshot(core) {
  const tasks = core.CUR.flatMap(w => w.tasks.map(core.normalizeTask));
  const typeCounts = {};
  tasks.forEach(t => { typeCounts[t.type] = (typeCounts[t.type] || 0) + 1; });
  return {
    weeks: core.totalCurriculumWeeks(),
    hours: core.totalCurriculumHours(),
    phaseHours: Array.from(core.FASI, f => core.phaseHours(f.id)),
    tasks: tasks.length,
    recalls: core.CUR.reduce((n, w) => n + w.ric.length, 0),
    typeCounts,
    sources: tasks.reduce((n, t) => n + t.sources.length, 0)
  };
}

function sourceCall(f) {
  const args = [quote(f.k), quote(f.d)];
  if (f.u !== undefined) args.push(quote(f.u));
  return `s(${args.join(',')})`;
}

function taskObject(core, raw) {
  const t = core.normalizeTask(raw);
  return `{type:${quote(t.type)},title:${quote(t.title)},estimatedHours:${t.estimatedHours},sources:[${t.sources.map(sourceCall).join(',')}]}`;
}

function recallObject(r) {
  return `{q:${quote(r.q)},expected:${r.expected === null ? 'null' : quote(r.expected)},explanation:${r.explanation === null ? 'null' : quote(r.explanation)},sourceKeys:${quote(Array.from(r.sourceKeys))},recallType:${quote(r.recallType)},rubric:${r.rubric === null ? 'null' : quote(r.rubric)}}`;
}

function curriculumSource(core) {
  const weeks = core.CUR.map(w => `W_(${w.n},${w.f},${quote(w.m)},${quote(w.tit)},\n ${quote(w.ob)},\n [${w.tasks.map(t => taskObject(core, t)).join(',\n  ')}],\n ${quote(w.del)},\n [${w.ric.map(recallObject).join(',\n  ')}])`);
  return `const CUR = [\n${weeks.join(',\n\n')}\n];`;
}

const beforeCore = loadCore();
const before = snapshot(beforeCore);
const start = original.indexOf('const CUR = [');
const end = original.indexOf('const PRINCIPI = [', start);
if (start < 0 || end < 0) throw new Error('Blocco CUR non trovato');

const rewritten = original.slice(0, start) + curriculumSource(beforeCore) + '\n\n' + original.slice(end);
fs.writeFileSync(htmlPath, rewritten, 'utf8');

try {
  const after = snapshot(loadCore());
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    throw new Error(`Invarianti diversi\nprima=${JSON.stringify(before)}\ndopo=${JSON.stringify(after)}`);
  }
  console.log('CODEMOD_OK');
  console.log('prima=' + JSON.stringify(before));
  console.log('dopo=' + JSON.stringify(after));
} catch (error) {
  fs.writeFileSync(htmlPath, original, 'utf8');
  console.error('CODEMOD_ROLLBACK');
  throw error;
}

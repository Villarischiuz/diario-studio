const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const HTML_PATH = path.join(__dirname, '..', 'diario-studio.html');

function loadCore() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const start = '/* === CORE:START === */';
  const end = '/* === CORE:END === */';
  const source = html.slice(html.indexOf(start) + start.length, html.indexOf(end));
  if (!source || html.indexOf(start) < 0 || html.indexOf(end) < 0) {
    throw new Error('Sentinelle CORE non trovate');
  }
  const context = {};
  const names = [
    'APP_VERSION', 'SCHEMA_VERSION', 'PERSIST_MS', 'MAX_TASK_MINUTES',
    'MAX_ATTACHMENT_CHARS', 'MAX_SERIALIZED_STATE_BYTES',
    'R', 'MODI', 'CORSI', 'FASI', 'CUR', 'PRINCIPI', 'STATI', 'SRS_DEFAULT',
    'normalizeTask', 'totalCurriculumWeeks', 'totalCurriculumHours', 'phaseHours',
    'totalMilestones', 'weekByNumber', 'taskKey', 'estimatedMinutes', 'addDays',
    'diffDays', 'curriculumEndDate', 'weekForDate', 'activeWeekInfo',
    'canAnticipateWeek', 'isGiornoAttivo',
    'emptyTask', 'canCompleteTask', 'setTaskStatus', 'weeklyProgress',
    'closureMetrics', 'closureAddsRecalls', 'normalizeRecall', 'gradeRecall',
    'createDefaultState', 'normalizeAttachment', 'normalizeV3',
    'migrateV2', 'validaStato', 'exportPayload',
    'elapsedSessionSeconds', 'calcolaCreditoSessione', 'devePersistere',
    'pendingSessionCredit', 'BASELINE_ITEMS', 'gateDefinitions'
  ];
  vm.runInNewContext(`${source}\nglobalThis.__core = {${names.join(',')}};`, context);
  const optionalNames = [
    'EXTRA_EXERCISES', 'extraExercisesForWeek', 'emptyExtraExerciseState',
    'extraProgress', 'calculateAdaptiveProfile', 'buildAdaptiveRecommendation',
    'applyAdaptiveRecommendation', 'undoLastAdaptiveRevision',
    'personalizedMinutes', 'MOOC_PARTS', 'moocPartByNumber',
    'moocPartExercises', 'moocPartForWeek', 'emptyMoocExerciseState',
    'esercizioFacoltativo', 'moocPartProgress', 'moocOverallProgress', 'moocSourceRequirement',
    'taskMoocRequirement', 'requisitoSoddisfatto', 'taskCopertoDaMooc',
    'moocPhaseTasks', 'moocProgressStats', 'settimanaAttesaPerPosizione',
    'applyMoocAlignment', 'undoLastMoocAlignment', 'moocFileUrl'
  ];
  vm.runInNewContext(`for (const name of ${JSON.stringify(optionalNames)}) {
    try { globalThis.__core[name] = eval(name); } catch (_) {}
  }`, context);
  return context.__core;
}

module.exports = { HTML_PATH, loadCore };

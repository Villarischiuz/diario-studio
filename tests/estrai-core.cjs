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
    'R', 'MODI', 'CORSI', 'FASI', 'CUR', 'PRINCIPI', 'STATI', 'SRS_DEFAULT',
    'normalizeTask', 'totalCurriculumWeeks', 'totalCurriculumHours', 'phaseHours',
    'totalMilestones', 'weekByNumber', 'taskKey', 'estimatedMinutes', 'addDays',
    'diffDays', 'curriculumEndDate', 'weekForDate', 'isGiornoAttivo',
    'emptyTask', 'canCompleteTask', 'setTaskStatus', 'weeklyProgress',
    'closureMetrics', 'closureAddsRecalls', 'normalizeRecall', 'gradeRecall',
    'createDefaultState', 'migrateV2', 'validaStato', 'exportPayload',
    'elapsedSessionSeconds', 'calcolaCreditoSessione', 'devePersistere',
    'pendingSessionCredit', 'BASELINE_ITEMS', 'gateDefinitions'
  ];
  vm.runInNewContext(`${source}\nglobalThis.__core = {${names.join(',')}};`, context);
  return context.__core;
}

module.exports = { HTML_PATH, loadCore };

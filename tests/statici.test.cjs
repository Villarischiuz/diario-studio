const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const { HTML_PATH, loadCore } = require('./estrai-core.cjs');
const html = fs.readFileSync(HTML_PATH, 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const core = loadCore();

test('JavaScript estratto supera node --check', () => {
  const r = spawnSync(process.execPath, ['--check', '-'], { input: script, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('nessun id duplicato e ogni selettore id statico esiste', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  const refs = [...script.matchAll(/(?<!\$)\$\('#([^']+)'\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(refs.filter(x => !ids.includes(x)))], []);
});

test('tab e pannelli corrispondono 1:1', () => {
  const tabs = [...html.matchAll(/<button[^>]*data-t="([^"]+)"/g)].map(m => m[1]).sort();
  const panels = [...html.matchAll(/<section\s+id="s-([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(tabs, panels);
});

test('stringhe incoerenti, DEF e confirm non compaiono', () => {
  for (const bad of ['64 settimane', '700 ore', '1.100–1.300', '{...DEF}', 'confirm(']) assert.equal(html.includes(bad), false, bad);
  assert.equal((script.match(/function\s+W_\s*\(/g) || []).length, 1);
});

test('href interni puntano a tab esistenti', () => {
  const tabs = new Set([...html.matchAll(/data-t="([^"]+)"/g)].map(m => m[1]));
  const markup = html.slice(0, html.indexOf('<script>'));
  const hrefs = [...markup.matchAll(/href="#([^"#]+)"/g)].map(m => m[1]);
  assert.deepEqual(hrefs.filter(x => !tabs.has(x)), []);
});

test('offline: nessun modulo ES, fetch o risorsa runtime remota', () => {
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=|type=["']module["']|\bfetch\s*\(/);
});

test('URL esterni sono sintatticamente validi e le fonti referenziano R', () => {
  for (const r of Object.values(core.R)) if (r[1] && !r[1].startsWith('#')) assert.doesNotThrow(() => new URL(r[1]));
  for (const w of core.CUR) for (const t of w.tasks) for (const f of core.normalizeTask(t).sources) assert.ok(core.R[f.k], f.k);
  for (const w of core.CUR) for (const r of w.ric) for (const k of r.sourceKeys) assert.ok(core.R[k], k);
});

test('accessibilità strutturale e principi classificati', () => {
  assert.match(html, /role="tablist"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /prefers-reduced-motion:reduce/);
  assert.match(html, /<dialog\b/);
  assert.match(html, /<th scope="col">/);
  assert.ok(core.PRINCIPI.every(p => ['strong', 'moderate', 'preliminary', 'heuristic'].includes(p.evidenceLevel)));
});

test('task oggetto e rendering mirato rispettano il gate di pulizia', () => {
  const outsideAdapter = script.slice(0, script.indexOf('function normalizeTask')) + script.slice(script.indexOf('function taskCode'));
  assert.doesNotMatch(outsideAdapter, /\bt\[[0-3]\]/);
  assert.doesNotMatch(script, /\[['"](?:S|P|G|W|R)['"],/);
  const calls = [...script.matchAll(/renderTutto\s*\(/g)].length;
  assert.equal(calls, 3, 'solo definizione, import e boot');
  const tickBody = script.slice(script.indexOf('function tick('), script.indexOf('function startPauseTimer('));
  assert.doesNotMatch(tickBody, /salva\s*\(/);
});

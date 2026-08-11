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

test('ruoli ARIA dei tab sono completi e referenzialmente coerenti nel markup statico', () => {
  const markup = html.slice(0, html.indexOf('<script>'));
  const ids = new Set([...markup.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const tabs = [...markup.matchAll(/<button\b[^>]*\brole="tab"[^>]*>/g)].map(m => m[0]);
  const panels = [...markup.matchAll(/<section\b[^>]*\brole="tabpanel"[^>]*>/g)].map(m => m[0]);

  assert.equal(tabs.length, 11);
  assert.equal(panels.length, 11);

  const tabIds = new Set(tabs.map(tag => tag.match(/\bid="([^"]+)"/)[1]));
  for (const tag of tabs) {
    const target = tag.match(/\baria-controls="([^"]+)"/);
    assert.ok(target, `aria-controls mancante in ${tag}`);
    assert.ok(ids.has(target[1]), `aria-controls punta a id inesistente: ${target[1]}`);
  }
  for (const tag of panels) {
    const owner = tag.match(/\baria-labelledby="([^"]+)"/);
    assert.ok(owner, `aria-labelledby mancante in ${tag}`);
    assert.ok(tabIds.has(owner[1]), `aria-labelledby non punta a un tab: ${owner[1]}`);
  }
});

test('il markup statico contiene tab e pannello MOOC', () => {
  assert.match(html, /<button\b[^>]*data-t="mooc"[^>]*>/);
  assert.match(html, /<section\s+id="s-mooc"(?:\s|>)/);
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

test('artefatto autonomo: nessun riferimento a dipendenze di sviluppo', () => {
  for (const forbidden of ['node_modules', 'require(', '<script src=', '<link href=']) {
    assert.equal(html.includes(forbidden), false, forbidden);
  }
  assert.doesNotMatch(script, /^\s*import\s/m, 'JavaScript import');
});

test('nessuna riga del file supera 200 caratteri', () => {
  const tooLong = html
    .split(/\r?\n/)
    .map((line, index) => ({ number: index + 1, length: line.length }))
    .filter(line => line.length > 200);
  assert.deepEqual(tooLong, []);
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

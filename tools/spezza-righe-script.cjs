const fs = require('node:fs');
const { babelParse, traverse } = require('playwright/lib/transform/babelBundle');
const { HTML_PATH } = require('../tests/estrai-core.cjs');

const CHUNK_WIDTH = 48;

function splitValue(value) {
  const chunks = [];
  let rest = value;
  while (rest.length > CHUNK_WIDTH) {
    let cut = rest.lastIndexOf(' ', CHUNK_WIDTH);
    if (cut < CHUNK_WIDTH / 2) cut = CHUNK_WIDTH;
    else cut += 1;
    if (/^[\uDC00-\uDFFF]$/.test(rest[cut])) cut -= 1;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  chunks.push(rest);
  return chunks;
}

function wrapTemplateRaw(raw, tail) {
  const lines = raw.split('\n');
  let wrapped = lines
    .map(line => {
      let rest = line;
      const parts = [];
      while (rest.length > CHUNK_WIDTH) {
        let cut = rest.lastIndexOf(' ', CHUNK_WIDTH);
        if (cut < CHUNK_WIDTH / 2) break;
        cut += 1;
        parts.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      parts.push(rest);
      return parts.join('\\\n');
    })
    .join('\n');
  if (!tail && !wrapped.endsWith('\\\n')) wrapped += '\\\n';
  return wrapped;
}

const html = fs.readFileSync(HTML_PATH, 'utf8');
const open = '<script>';
const close = '</script>';
const openIndex = html.indexOf(open);
const closeIndex = html.indexOf(close, openIndex + open.length);
if (openIndex < 0 || closeIndex < 0) throw new Error('Blocco <script> non trovato');

const source = html.slice(openIndex + open.length + 1, closeIndex);
const ast = babelParse(source, 'diario-studio.js', false);
const replacements = [];

traverse(ast, {
  StringLiteral(path) {
    const { node } = path;
    const raw = source.slice(node.start, node.end);
    if (raw.length <= CHUNK_WIDTH) return;
    const chunks = splitValue(node.value);
    if (chunks.length < 2) return;
    const indent = ' '.repeat(Math.min(node.loc.start.column, 20));
    replacements.push({
      start: node.start,
      end: node.end,
      text: `(${chunks.map(JSON.stringify).join(` +\n${indent}`)})`
    });
  },
  TemplateElement(path) {
    const { node } = path;
    const raw = source.slice(node.start, node.end);
    const wrapped = wrapTemplateRaw(raw, node.tail);
    if (wrapped !== raw) replacements.push({ start: node.start, end: node.end, text: wrapped });
  }
});

let wrappedSource = source;
for (const replacement of replacements.sort((left, right) => right.start - left.start)) {
  wrappedSource =
    wrappedSource.slice(0, replacement.start) + replacement.text + wrappedSource.slice(replacement.end);
}
wrappedSource = wrappedSource.replace(/^ {41,}/gm, ' '.repeat(20));

const output =
  html.slice(0, openIndex + open.length) +
  '\n' +
  wrappedSource +
  html.slice(closeIndex);
fs.writeFileSync(HTML_PATH, output, 'utf8');
console.log(`replacements=${replacements.length}`);

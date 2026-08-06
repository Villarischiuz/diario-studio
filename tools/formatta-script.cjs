const fs = require('node:fs');
const prettier = require('prettier');
const { HTML_PATH } = require('../tests/estrai-core.cjs');

async function main() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const open = '<script>';
  const close = '</script>';
  const openIndex = html.indexOf(open);
  const closeIndex = html.indexOf(close, openIndex + open.length);

  if (openIndex < 0 || closeIndex < 0 || html.indexOf(open, openIndex + open.length) >= 0) {
    throw new Error('Atteso un solo blocco <script> inline');
  }

  const source = html.slice(openIndex + open.length, closeIndex).replace(/^\r?\n/, '');
  const formatted = await prettier.format(source, { parser: 'babel' });
  if (!formatted.includes('/* === CORE:START === */') || !formatted.includes('/* === CORE:END === */')) {
    throw new Error('Prettier non ha conservato le sentinelle CORE');
  }

  const output = `${html.slice(0, openIndex + open.length)}\n${formatted}${html.slice(closeIndex)}`;
  fs.writeFileSync(HTML_PATH, output, 'utf8');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

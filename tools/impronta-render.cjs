const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const { HTML_PATH } = require('../tests/estrai-core.cjs');

const FIXED_NOW = '2026-08-06T09:00:00.000Z';
const assignments = [];
let captureAssignments = false;
let nextElementId = 0;

class FixedDate extends Date {
  constructor(...args) {
    super(...(args.length ? args : [FIXED_NOW]));
  }

  static now() {
    return Date.parse(FIXED_NOW);
  }
}

class FakeElement {
  constructor(id = '', label = '') {
    this.id = id;
    this.label = label || (id ? `#${id}` : `<dynamic-${++nextElementId}>`);
    this.dataset = {};
    this.style = {};
    this.hidden = false;
    this.value = '';
    this.checked = false;
    this.tabIndex = 0;
    this._innerHTML = '';
    this._textContent = '';
    this.classList = { add() {}, remove() {}, toggle() {} };
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set innerHTML(value) {
    this._innerHTML = String(value);
    if (captureAssignments) assignments.push([this.label, 'innerHTML', this._innerHTML]);
  }

  get textContent() {
    return this._textContent;
  }

  set textContent(value) {
    this._textContent = String(value);
    if (captureAssignments) assignments.push([this.label, 'textContent', this._textContent]);
  }

  addEventListener() {}
  setAttribute(name, value) {
    this[name] = String(value);
  }
  removeAttribute(name) {
    delete this[name];
  }
  appendChild() {}
  focus() {}
  click() {}
  querySelector() {
    return new FakeElement();
  }
  querySelectorAll() {
    return [];
  }
  closest() {
    return this;
  }
  showModal() {
    this.open = true;
  }
  close(value = '') {
    this.open = false;
    this.returnValue = value;
  }
}

const html = fs.readFileSync(HTML_PATH, 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error('Blocco <script> non trovato');

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const elements = Object.fromEntries(ids.map(id => [id, new FakeElement(id)]));
const tabNames = [...html.matchAll(/<button[^>]*data-t="([^"]+)"/g)].map(match => match[1]);
const tabs = tabNames.map(name => {
  const element = new FakeElement('', `[tab:${name}]`);
  element.dataset.t = name;
  return element;
});
const panels = tabNames.map(name => new FakeElement(`s-${name}`, `[panel:${name}]`));
const storage = new Map();

const document = {
  activeElement: null,
  hidden: false,
  documentElement: new FakeElement('html'),
  createElement: tag => new FakeElement('', `<${tag}-${++nextElementId}>`),
  addEventListener() {},
  querySelector(selector) {
    if (selector === '#tabs') return elements.tabs;
    if (selector.startsWith('#')) return elements[selector.slice(1)] || new FakeElement();
    return new FakeElement('', `[selector:${selector}]`);
  },
  querySelectorAll(selector) {
    if (selector === '#tabs button' || selector === '[role=tab]') return tabs;
    if (selector === 'main > section' || selector === '[role=tabpanel]') return panels;
    return [];
  }
};

const localStorage = {
  get length() {
    return storage.size;
  },
  getItem: key => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
  key: index => [...storage.keys()][index] || null
};

const context = {
  document,
  localStorage,
  window: { addEventListener() {}, scrollTo() {} },
  matchMedia: () => ({ matches: true }),
  console,
  Date: FixedDate,
  JSON,
  Math,
  Blob,
  URL,
  FileReader: class {},
  setTimeout: () => 1,
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {}
};

captureAssignments = true;
vm.runInNewContext(scriptMatch[1], context);

const material = {
  fixedNow: FIXED_NOW,
  assignments,
  localStorage: [...storage.entries()].sort(([left], [right]) => left.localeCompare(right))
};
const serialized = JSON.stringify(material);
const digest = crypto.createHash('sha256').update(serialized).digest('hex');

console.log(`fixedNow=${FIXED_NOW}`);
console.log(`assignments=${assignments.length}`);
console.log(`storageKeys=${storage.size}`);
console.log(`sha256=${digest}`);

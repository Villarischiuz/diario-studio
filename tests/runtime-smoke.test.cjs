const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { HTML_PATH } = require('./estrai-core.cjs');

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.dataset = {};
    this.style = {};
    this.hidden = false;
    this.value = '';
    this.checked = false;
    this.textContent = '';
    this.innerHTML = '';
    this.tabIndex = 0;
    this.classList = { add() {}, remove() {}, toggle() {} };
  }
  addEventListener() {}
  setAttribute(name, value) { this[name] = value; }
  removeAttribute(name) { delete this[name]; }
  appendChild() {}
  focus() {}
  click() {}
  querySelector() { return new FakeElement(); }
  querySelectorAll() { return []; }
  closest() { return this; }
  showModal() { this.open = true; }
  close(value = '') { this.open = false; this.returnValue = value; }
}

test('il runtime completa il boot con un DOM minimo senza eccezioni', () => {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const elements = Object.fromEntries(ids.map(id => [id, new FakeElement(id)]));
  const tabNames = [...html.matchAll(/<button[^>]*data-t="([^"]+)"/g)].map(m => m[1]);
  const tabs = tabNames.map(name => { const e = new FakeElement(); e.dataset.t = name; return e; });
  const panels = tabNames.map(name => new FakeElement('s-' + name));
  const storage = new Map();
  const document = {
    activeElement: null,
    hidden: false,
    documentElement: new FakeElement('html'),
    createElement: () => new FakeElement(),
    addEventListener() {},
    querySelector(selector) {
      if (selector === '#tabs') return elements.tabs;
      if (selector.startsWith('#')) return elements[selector.slice(1)] || new FakeElement();
      return new FakeElement();
    },
    querySelectorAll(selector) {
      if (selector === '#tabs button' || selector === '[role=tab]') return tabs;
      if (selector === 'main > section' || selector === '[role=tabpanel]') return panels;
      return [];
    }
  };
  const localStorage = {
    get length() { return storage.size; },
    getItem: k => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k),
    key: i => [...storage.keys()][i] || null
  };
  const context = {
    document,
    localStorage,
    window: { addEventListener() {}, scrollTo() {} },
    matchMedia: () => ({ matches: true }),
    console,
    Date,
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
  assert.doesNotThrow(() => vm.runInNewContext(script, context));
  assert.ok(storage.has('diarioStudioSI.v3'));
  assert.match(elements.brandSub.textContent, /58 settimane · 398\.5 ore/);
});

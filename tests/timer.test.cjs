const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./estrai-core.cjs');
const c = loadCore();

test('sospensione di 8 ore accredita al massimo la durata del blocco', () => {
  const s = { mode: 'work', startedAt: 0, pausedAt: null, pausedTotalMs: 0, creditedSec: 0 };
  assert.equal(c.calcolaCreditoSessione(s, 8 * 60 * 60 * 1000, 50), 50 * 60);
});

test('orologio indietro non produce credito negativo', () => {
  const s = { mode: 'work', startedAt: 10_000, pausedAt: null, pausedTotalMs: 0, creditedSec: 0 };
  assert.equal(c.calcolaCreditoSessione(s, 5_000, 50), 0);
});

test('la pausa non accredita lavoro e non consuma tempo mentre è attiva', () => {
  const paused = { mode: 'work', startedAt: 0, pausedAt: 10_000, pausedTotalMs: 0, creditedSec: 0 };
  assert.equal(c.calcolaCreditoSessione(paused, 60_000, 50), 10);
  const breakSession = { mode: 'break', startedAt: 0, pausedAt: null, pausedTotalMs: 0, creditedSec: 0 };
  assert.equal(c.calcolaCreditoSessione(breakSession, 60_000, 10), 0);
});

test('persistenza periodica scatta a 45 secondi', () => {
  assert.equal(c.PERSIST_MS, 45_000);
  assert.equal(c.devePersistere(1_000, 45_999), false);
  assert.equal(c.devePersistere(1_000, 46_000), true);
});

test('reset può calcolare prima tutto il credito non persistito', () => {
  const s = { mode: 'work', startedAt: 0, pausedAt: null, pausedTotalMs: 0, creditedSec: 30 };
  assert.equal(c.pendingSessionCredit(s, 90_000, 50), 60);
  s.creditedSec += c.pendingSessionCredit(s, 90_000, 50);
  assert.equal(c.pendingSessionCredit(s, 90_000, 50), 0);
});

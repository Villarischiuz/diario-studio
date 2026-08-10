const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { HTML_PATH } = require('../estrai-core.cjs');

const APP_URL = pathToFileURL(HTML_PATH).href;
let browser;

test.before(async () => {
  browser = await chromium.launch({ headless: true });
});

test.after(async () => {
  await browser.close();
});

async function openApp({ reducedMotion = 'no-preference', trackStorage = false } = {}) {
  const context = await browser.newContext({ reducedMotion, acceptDownloads: true });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];

  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(({ shouldTrackStorage }) => {
    if (!sessionStorage.getItem('__diarioTestInitialized')) {
      localStorage.clear();
      sessionStorage.setItem('__diarioTestInitialized', 'true');
    }
    window.__storageWrites = 0;
    if (shouldTrackStorage && !Storage.prototype.__diarioTestWrapped) {
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...args) {
        window.__storageWrites += 1;
        return originalSetItem.apply(this, args);
      };
      Storage.prototype.__diarioTestWrapped = true;
    }
  }, { shouldTrackStorage: trackStorage });
  await page.goto(APP_URL);
  await page.waitForLoadState('networkidle');
  return { context, page, consoleErrors, pageErrors };
}

function assertNoBrowserErrors(consoleErrors, pageErrors) {
  assert.deepEqual(pageErrors, [], `pageerror: ${pageErrors.join(' | ')}`);
  assert.deepEqual(consoleErrors, [], `console.error: ${consoleErrors.join(' | ')}`);
}

async function closeCurrentWeekAsPartial(page) {
  await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
  await page.locator('#btnChiudiWk').click();
  await saveOpenWeekAsPartial(page);
}

async function saveOpenWeekAsPartial(page) {
  await page.locator('#weekDialog[open]').waitFor();
  await page.locator('#weekEvidence').fill('test://prova-settimana');
  await page.locator('#weekActualHours').fill('18');
  await page.locator('#weekDifficulty').selectOption('3');
  await page.locator('#weekIncomplete').fill('Restano attività aperte');
  await page.locator('#weekCriterion').check();
  await page.locator('input[name=weekDecision][value=parziale]').check();
  await page.locator('#weekSave').click();
  await page.locator('#weekDialog').waitFor({ state: 'hidden' });
}

async function completeWeekTasks(page, week) {
  await page.evaluate(n => {
    const key = 'diarioStudioSI.v3';
    const state = JSON.parse(localStorage.getItem(key));
    weekByNumber(n).tasks.forEach((_, i) => {
      state.task[`w${n}.${i}`] = {
        trackedMinutes: 0,
        status: 'done',
        acceptanceConfirmed: true,
        evidence: [],
        completedAt: todayIso(),
        note: ''
      };
    });
    localStorage.setItem(key, JSON.stringify(state));
  }, week);
  await page.reload();
}

test('1. boot pulito su file://', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    assert.equal(await page.locator('#brandSub').textContent(), 'Smart Industry Engineering · 58 settimane · 398.5 ore');
    assert.equal(await page.getByRole('tab').count(), 11);
    assert.equal(await page.locator('[role=tabpanel]').count(), 11);
    assert.equal(await page.locator('#s-oggi').isVisible(), true);
    assert.equal(page.url(), APP_URL);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('2. tastiera, selezione e visibilità dei tab', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const oggi = page.getByRole('tab', { name: 'Oggi', exact: true });
    const settimana = page.getByRole('tab', { name: 'Settimana', exact: true });
    const config = page.getByRole('tab', { name: 'Impostazioni', exact: true });
    await oggi.focus();
    await oggi.press('ArrowRight');
    assert.equal(await settimana.getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#s-settimana').isVisible(), true);
    assert.equal(await page.locator('#s-oggi').isHidden(), true);
    await settimana.press('Home');
    assert.equal(await oggi.getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#s-oggi').isVisible(), true);
    await oggi.press('End');
    assert.equal(await config.getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#s-config').isVisible(), true);
    assert.equal(await page.locator('main > section:not([hidden])').count(), 1);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('3. completamento richiede criterio o prova visibile', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    let firstTask = page.locator('#pianoOggi > li').first();
    await firstTask.locator('select[data-a=status]').selectOption('done');
    await page.locator('#toast').waitFor({ state: 'visible' });
    assert.match(await page.locator('#toast').innerText(), /Per completare conferma il criterio o aggiungi una prova/);
    assert.equal(await firstTask.locator('select[data-a=status]').inputValue(), 'todo');

    await firstTask.getByRole('button', { name: /^Aggiungi prova a / }).click();
    await page.locator('#taskDialog[open]').waitFor();
    await page.locator('#taskEvidenceValue').fill('output verificato dal test browser');
    await page.locator('#taskEvidenceSave').click();
    await page.locator('#taskDialog').waitFor({ state: 'hidden' });
    firstTask = page.locator('#pianoOggi > li').first();
    await firstTask.locator('select[data-a=status]').selectOption('done');
    await page.waitForFunction(() => document.querySelector('#pianoOggi > li')?.innerText.includes('Completata'));
    assert.match(await firstTask.innerText(), /✓ Completata/);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('4. timer non persiste ogni secondo e salva alla pausa', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp({ trackStorage: true });
  try {
    await page.locator('#pianoOggi > li').first().getByRole('button', { name: /^Lavora su / }).click();
    const writesBeforeStart = await page.evaluate(() => window.__storageWrites);
    await page.locator('#btnStart').click();
    await page.waitForFunction(() => document.querySelector('#clock')?.textContent === '49:56', null, { timeout: 8_000 });
    assert.equal(await page.evaluate(() => window.__storageWrites), writesBeforeStart);
    await page.locator('#btnStart').click();
    await page.waitForFunction(expected => window.__storageWrites > expected, writesBeforeStart);
    assert.equal(await page.locator('#timerLive').innerText(), 'Timer in pausa.');
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('5. dialogo settimana, Esc, ritorno focus e metrica parziale', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    await page.locator('#btnChiudiWk').click();
    await page.locator('#weekDialog[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#weekDialog').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'btnChiudiWk');

    await closeCurrentWeekAsPartial(page);
    await page.getByRole('tab', { name: 'Metriche', exact: true }).click();
    const metrics = await page.locator('#statBox').innerText();
    assert.match(metrics, /0 \/ 58[\s\S]*settimane complete/i);
    assert.match(metrics, /1 · 0 · 0[\s\S]*parziali · saltate · sostituite/i);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('6. ripasso nasconde la risposta e aggiorna la coda dopo il voto', { timeout: 40_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await closeCurrentWeekAsPartial(page);
    await page.evaluate(() => {
      const key = 'diarioStudioSI.v3';
      const state = JSON.parse(localStorage.getItem(key));
      state.srs.forEach(item => {
        item.next = '1970-01-01';
      });
      localStorage.setItem(key, JSON.stringify(state));
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.getByRole('tab', { name: 'Ripasso', exact: true }).click();
    assert.equal(await page.locator('#srsBox .note').count(), 0);
    assert.doesNotMatch(await page.locator('#srsBox').innerText(), /Risposta attesa/);
    const dueBefore = Number((await page.locator('#srsTot').innerText()).match(/· (\d+) in scadenza/)[1]);
    await page.getByRole('button', { name: 'Confronta con la risposta', exact: true }).click();
    await page.locator('#srsBox .note').waitFor();
    const revealed = await page.locator('#srsBox .note').innerText();
    assert.match(revealed, /Risposta attesa/);
    assert.ok(revealed.split(/\s+/).length > 8, 'risposta e spiegazione devono contenere testo sostanziale');
    await page.getByRole('button', { name: 'Ricordata', exact: true }).click();
    await page.waitForFunction(previous => {
      const match = document.querySelector('#srsTot')?.textContent.match(/· (\d+) in scadenza/);
      return match && Number(match[1]) === previous - 1;
    }, dueBefore);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('7. import corrotto non muta lo storage; export contiene metadata', { timeout: 40_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const storageBefore = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    await page.locator('#fileImport').setInputFiles({
      name: 'corrotto.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ questo non è JSON')
    });
    await page.waitForFunction(() => document.querySelector('#toast')?.textContent.startsWith('JSON non valido:'));
    assert.match(await page.locator('#toast').innerText(), /^JSON non valido:/);
    assert.equal(await page.evaluate(() => JSON.stringify({ ...localStorage })), storageBefore);

    await page.getByRole('tab', { name: 'Impostazioni', exact: true }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#btnExport').click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    assert.equal(payload.meta.appVersion, '3.4.0');
    assert.equal(payload.meta.schemaVersion, 3);
    assert.match(payload.meta.exportedAt, /^\d{4}-\d{2}-\d{2}T/);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('8. prefers-reduced-motion azzera transizioni e animazioni', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp({ reducedMotion: 'reduce' });
  try {
    assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
    const motion = await page.locator('#btnStart').evaluate(element => {
      const style = getComputedStyle(element);
      return {
        transitionDuration: style.transitionDuration,
        animationDuration: style.animationDuration
      };
    });
    assert.ok(motion.transitionDuration.split(', ').every(value => value === '0s'), motion.transitionDuration);
    assert.ok(motion.animationDuration.split(', ').every(value => value === '0s'), motion.animationDuration);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('9. tre esercizi extra sono proporzionati, persistenti e con suggerimento nascosto', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    assert.equal(await page.locator('#wkExtras > article').count(), 3);
    assert.match(await page.locator('#wkExtras').innerText(), /Fondamentale[\s\S]*Trova il guasto[\s\S]*Scenario industriale/i);
    assert.doesNotMatch(await page.locator('#wkExtras').innerText(), /Parti da un esempio minimo/);
    const first = page.locator('#wkExtras > article').first();
    await first.locator('[data-extra-status]').selectOption('done');
    await first.locator('[data-extra-evidence]').fill('D:/studio/esercizio-turno.py');
    await first.locator('[data-extra-evidence]').blur();
    await page.reload();
    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    const restored = page.locator('#wkExtras > article').first();
    assert.equal(await restored.locator('[data-extra-status]').inputValue(), 'done');
    assert.equal(await restored.locator('[data-extra-evidence]').inputValue(), 'D:/studio/esercizio-turno.py');
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('10. 2,5 ore su 18 propongono una sfida applicabile e reversibile', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    await page.locator('#btnChiudiWk').click();
    await page.locator('#weekActualHours').fill('2.5');
    await page.locator('#weekDifficulty').selectOption('2');
    await page.locator('#weekCriterion').check();
    await page.locator('input[name=weekDecision][value=completa]').check();
    await page.locator('#weekSave').click();
    await page.locator('#weekDialog').waitFor({ state: 'hidden' });
    assert.match(await page.locator('#adaptiveRecommendation').innerText(), /18h[\s\S]*2h 30m[\s\S]*verifica/i);
    assert.equal(await page.locator('#adaptiveChoice').inputValue(), 'challenge');
    await page.locator('#applyAdaptive').click();
    assert.match(await page.locator('#adaptiveSummary').innerText(), /difficoltà extra 1/i);
    await page.locator('#undoAdaptive').click();
    assert.match(await page.locator('#adaptiveSummary').innerText(), /difficoltà extra 0/i);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('11. Percorso fonde griglia, dettaglio, gate, traguardi e revisioni', { timeout: 20_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    assert.equal(await page.getByRole('tab', { name: 'Calendario', exact: true }).count(), 0);
    await page.getByRole('tab', { name: 'Percorso', exact: true }).click();
    assert.equal(await page.locator('#grigliaSett > button').count(), 58);
    assert.equal(await page.locator('#listaFasi details[open]').count(), 1);
    assert.equal(await page.locator('#listaFasi fieldset').count(), 1);
    assert.equal(await page.locator('#listaFasi [data-gate]').count() > 0, true);
    assert.equal(await page.locator('#listaFasi [data-gate-evidence]').count() > 0, true);
    assert.equal(await page.locator('#milestone > li').count(), 6);
    assert.match(await page.locator('#revisioniLista').innerText(), /Nessuna revisione registrata/);
    await page.locator('#grigliaSett [data-week="8"]').click();
    assert.equal(await page.locator('#grigliaSett [data-week="8"]').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('#listaFasi details summary').innerText(), /S8[\s\S]*Oggetti, per davvero/);
    assert.match(await page.locator('#listaFasi .deliv').innerText(), /Deliverable[\s\S]*Parte 8/i);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('12. chiusura consente un anticipo esplicito, una settimana alla volta e reversibile', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await closeCurrentWeekAsPartial(page);
    assert.equal(await page.locator('#btnAnticipaWk').isEnabled(), true);
    await page.locator('#btnAnticipaWk').click();
    assert.match(await page.locator('#wkTitolo').innerText(), /^S2/);
    assert.match(await page.locator('#anticipoStato').innerText(), /S2[\s\S]*in anticipo[\s\S]*S1/);
    assert.equal(await page.locator('#btnAnticipaWk').isDisabled(), true);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('diarioStudioSI.v3')).anticipoSettimana), 2);

    await page.getByRole('tab', { name: 'Oggi', exact: true }).click();
    assert.match(await page.locator('#oggiSott').innerText(), /Settimana 2 di 58/);
    assert.match(await page.locator('#oggiAnticipo').innerText(), /In anticipo di \d+ giorn/i);

    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    await page.locator('#btnAnnullaAnticipo').click();
    assert.match(await page.locator('#wkTitolo').innerText(), /^S1/);
    await page.getByRole('tab', { name: 'Oggi', exact: true }).click();
    assert.match(await page.locator('#oggiSott').innerText(), /Settimana 1 di 58/);
    assert.equal(await page.locator('#oggiAnticipo').isHidden(), true);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('13. l\'evidenziazione visiva segue il tab aperto, non resta su Oggi', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const nomi = await page.locator('[role=tab]').evaluateAll(tabs => tabs.map(tab => tab.dataset.t));
    assert.equal(nomi.length, 11);
    for (const nome of nomi) {
      await page.locator(`#tab-${nome}`).click();
      // l'evidenziazione non deve dipendere solo da aria-selected: il CSS usa aria-current
      const stato = await page.evaluate(() => ({
        current: [...document.querySelectorAll('[role=tab]')]
          .filter(tab => tab.getAttribute('aria-current') === 'true')
          .map(tab => tab.dataset.t),
        sottolineati: [...document.querySelectorAll('[role=tab]')]
          .filter(tab => getComputedStyle(tab).borderBottomColor !== 'rgba(0, 0, 0, 0)')
          .map(tab => tab.dataset.t),
        pannelli: [...document.querySelectorAll('[role=tabpanel]')]
          .filter(panel => !panel.hidden)
          .map(panel => panel.id)
      }));
      assert.deepEqual(stato.current, [nome], `aria-current su ${nome}`);
      assert.deepEqual(stato.sottolineati, [nome], `bordo evidenziato su ${nome}`);
      assert.deepEqual(stato.pannelli, [`s-${nome}`], `pannello visibile su ${nome}`);
    }
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('14. Oggi offre la chiusura e poi l’avvio della settimana successiva', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await completeWeekTasks(page, 1);
    assert.match(await page.locator('#pianoOggi').innerText(), /Nessuna attività aperta nella S1/);
    assert.match(await page.locator('#oggiVuotoMsg').innerText(), /completato tutte le attività della S1/);
    assert.equal(await page.locator('#oggiVuotoAz').innerText(), 'Chiudi la settimana S1');

    await page.locator('#btnStart').click();
    assert.equal(
      await page.locator('#toast').innerText(),
      'Nessuna attività aperta: chiudi la settimana per sbloccare la successiva.'
    );

    await page.locator('#oggiVuotoAz').click();
    await page.locator('#weekDialog[open]').waitFor();
    assert.equal(await page.locator('#weekDialogTitle').innerText(), 'Chiusura settimana 1');
    await saveOpenWeekAsPartial(page);

    await page.getByRole('tab', { name: 'Oggi', exact: true }).click();
    assert.match(await page.locator('#oggiVuotoMsg').innerText(), /S1 è chiusa[\s\S]*S2/);
    assert.equal(await page.locator('#oggiVuotoAz').innerText(), 'Inizia la S2');
    await page.locator('#oggiVuotoAz').click();
    assert.match(await page.locator('#oggiSott').innerText(), /Settimana 2 di 58/);
    assert.match(await page.locator('#oggiAnticipo').innerText(), /In anticipo di \d+ giorn/i);
    assert.equal(await page.locator('#oggiVuoto').isHidden(), true);
    assert.ok(await page.locator('#pianoOggi > li').count() > 0);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('diarioStudioSI.v3')).anticipoSettimana), 2);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('15. due anticipi consecutivi restano espliciti e annullabili', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await closeCurrentWeekAsPartial(page);
    await page.locator('#btnAnticipaWk').click();
    await completeWeekTasks(page, 2);

    assert.match(await page.locator('#oggiSott').innerText(), /Settimana 2 di 58/);
    assert.equal(await page.locator('#oggiVuotoAz').innerText(), 'Chiudi la settimana S2');
    await page.locator('#oggiVuotoAz').click();
    await saveOpenWeekAsPartial(page);

    await page.getByRole('tab', { name: 'Oggi', exact: true }).click();
    assert.equal(await page.locator('#oggiVuotoAz').innerText(), 'Inizia la S3');
    await page.locator('#oggiVuotoAz').click();
    assert.match(await page.locator('#oggiSott').innerText(), /Settimana 3 di 58/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('diarioStudioSI.v3')).anticipoSettimana), 3);

    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    await page.locator('#btnAnnullaAnticipo').click();
    assert.match(await page.locator('#wkTitolo').innerText(), /^S1/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('diarioStudioSI.v3')).anticipoSettimana), 0);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('16. esercizi MOOC sono completi, persistenti e separati dagli extra', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.getByRole('tab', { name: 'MOOC', exact: true }).click();
    assert.equal(await page.locator('#moocParts > details').count(), 9);
    assert.equal(await page.locator('#moocParts article.extra').count(), 27);
    const activePart = page.locator('#moocParts > details[data-mooc-part="1"]');
    assert.equal(await activePart.evaluate(details => details.open), true);

    let exercise = page.locator('[data-mooc-exercise="p1.consolidamento"]');
    await exercise.locator('[data-mooc-status]').selectOption('done');
    exercise = page.locator('[data-mooc-exercise="p1.consolidamento"]');
    await exercise.locator('[data-mooc-evidence]').fill('D:/studio/fine-parte-1.py');
    await exercise.locator('[data-mooc-evidence]').blur();

    await page.reload();
    await page.getByRole('tab', { name: 'MOOC', exact: true }).click();
    exercise = page.locator('[data-mooc-exercise="p1.consolidamento"]');
    assert.equal(await exercise.locator('[data-mooc-status]').inputValue(), 'done');
    assert.equal(
      await exercise.locator('[data-mooc-evidence]').inputValue(),
      'D:/studio/fine-parte-1.py'
    );
    assert.match(await page.locator('#moocOverall').innerText(), /^1\/27$/);
    assert.match(await activePart.locator('summary').innerText(), /1\/3/);

    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    assert.equal(await page.locator('#extraCard').isVisible(), true);
    assert.equal(await page.locator('#wkExtras > article').count(), 3);
    assert.match(await page.locator('#extraCard').innerText(), /Esercizi extra/);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

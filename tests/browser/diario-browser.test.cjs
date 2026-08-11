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

async function openApp({ reducedMotion = 'no-preference', trackStorage = false, senzaPip = false } = {}) {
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
  // simula un browser senza Document PiP (Firefox, Safari) prima del boot dell'app
  if (senzaPip) await page.addInitScript(() => { delete window.documentPictureInPicture; });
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

async function setMoocPosition(page, parte, sezione) {
  await page.evaluate(({ part, section }) => {
    const key = 'diarioStudioSI.v3';
    const state = JSON.parse(localStorage.getItem(key));
    state.moocPosizione = { parte: part, sezione: section };
    localStorage.setItem(key, JSON.stringify(state));
  }, { part: parte, section: sezione });
  await page.reload();
}

async function declareMoocViaUi(page, parte, sezione) {
  await page.getByRole('tab', { name: 'MOOC', exact: true }).click();
  await page.locator('#moocParte').selectOption(String(parte));
  await page.locator('#moocSezione').selectOption(String(sezione));
}

async function openMoocExercise(page, id) {
  await page.getByRole('tab', { name: 'MOOC', exact: true }).click();
  const article = page.locator(`[data-mooc-exercise="${id}"]`);
  const details = article.locator('xpath=ancestor::details[1]');
  if (!(await details.evaluate(element => element.open))) {
    await details.locator('summary').first().click();
  }
  return article;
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
    assert.equal(payload.meta.appVersion, '3.8.0');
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
    await setMoocPosition(page, 1, 1);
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
    assert.equal(await page.locator('#oggiVuoto').isHidden(), false);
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
    await setMoocPosition(page, 1, 1);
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
    assert.match(await page.locator('#moocOverall').innerText(), /^1\/18 richiesti · 0\/9 facoltativi$/);
    assert.match(await activePart.locator('summary').innerText(), /1\/2 richiesti · 0\/1 facoltativo/);

    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    assert.equal(await page.locator('#extraCard').isVisible(), true);
    assert.equal(await page.locator('#wkExtras > article').count(), 3);
    assert.match(await page.locator('#extraCard').innerText(), /Esercizi extra/);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('17. allegato MOOC mostra contenuto e sopravvive al reload', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    let exercise = await openMoocExercise(page, 'p4.consolidamento');
    await exercise.locator('[data-mooc-attachment]').setInputFiles({
      name: 'soluzione.py',
      mimeType: 'text/x-python',
      buffer: Buffer.from('def media(misure):\n    return 42\n')
    });
    exercise = page.locator('[data-mooc-exercise="p4.consolidamento"]');
    await exercise.locator('.attachment-meta > b').waitFor();
    assert.equal(await exercise.locator('.attachment-meta > b').innerText(), 'soluzione.py');
    await exercise.locator('.attachment-preview summary').click();
    assert.equal(
      await exercise.locator('.attachment-preview pre').innerText(),
      'def media(misure):\n    return 42\n'
    );

    await page.reload();
    exercise = await openMoocExercise(page, 'p4.consolidamento');
    assert.equal(await exercise.locator('.attachment-meta > b').innerText(), 'soluzione.py');
    await exercise.locator('.attachment-preview summary').click();
    assert.equal(
      await exercise.locator('.attachment-preview pre').innerText(),
      'def media(misure):\n    return 42\n'
    );
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('18. Rimuovi cancella allegato MOOC e conserva uno stato valido', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    let exercise = await openMoocExercise(page, 'p4.consolidamento');
    await exercise.locator('[data-mooc-attachment]').setInputFiles({
      name: 'soluzione.py',
      mimeType: 'text/x-python',
      buffer: Buffer.from('print("prova")\n')
    });
    exercise = page.locator('[data-mooc-exercise="p4.consolidamento"]');
    await exercise.locator('[data-mooc-remove]').click();
    assert.equal(await exercise.locator('[data-mooc-remove]').count(), 0);
    const stored = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('diarioStudioSI.v3'));
      return {
        attachment: state.moocPartExercises['p4.consolidamento'].attachment,
        valid: validaStato(state, todayIso(), mondayCurrent()).ok
      };
    });
    assert.equal(stored.attachment, null);
    assert.equal(stored.valid, true);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('19. estensione allegato non ammessa mostra il toast e non muta lo stato', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const exercise = await openMoocExercise(page, 'p4.consolidamento');
    const before = await page.evaluate(() => localStorage.getItem('diarioStudioSI.v3'));
    await exercise.locator('[data-mooc-attachment]').setInputFiles({
      name: 'soluzione.js',
      mimeType: 'text/javascript',
      buffer: Buffer.from('console.log(42)')
    });
    assert.equal(
      await page.locator('#toast').innerText(),
      'Sono accettati solo file .py e .txt.'
    );
    assert.equal(await page.evaluate(() => localStorage.getItem('diarioStudioSI.v3')), before);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('20. download test compare solo sugli esercizi previsti', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const consolidation = await openMoocExercise(page, 'p4.consolidamento');
    const trap = await openMoocExercise(page, 'p4.trappola');
    assert.equal(await consolidation.locator('[data-mooc-test]').count(), 1);
    assert.match(await consolidation.innerText(), /Firma attesa/);
    assert.equal(await trap.locator('[data-mooc-test]').count(), 0);
    assert.doesNotMatch(await trap.innerText(), /Firma attesa/);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('21. la card Esercizi extra allega e conserva un file', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    let exercise = page.locator('#wkExtras > article').first();
    await exercise.locator('[data-extra-attachment]').setInputFiles({
      name: 'turno.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('risultato turno A\n')
    });
    exercise = page.locator('#wkExtras > article').first();
    await exercise.getByText('turno.txt', { exact: true }).waitFor();
    await page.reload();
    await page.getByRole('tab', { name: 'Settimana', exact: true }).click();
    exercise = page.locator('#wkExtras > article').first();
    assert.equal(await exercise.getByText('turno.txt', { exact: true }).count(), 1);
    const stored = await page.evaluate(() => {
      const extras = JSON.parse(localStorage.getItem('diarioStudioSI.v3')).extraExercises;
      return Object.values(extras)[0].attachment;
    });
    assert.equal(stored.content, 'risultato turno A\n');
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('22. allegato oltre 64 KB viene rifiutato senza mutare lo stato', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const exercise = await openMoocExercise(page, 'p4.consolidamento');
    const before = await page.evaluate(() => localStorage.getItem('diarioStudioSI.v3'));
    await exercise.locator('[data-mooc-attachment]').setInputFiles({
      name: 'troppo.py',
      mimeType: 'text/x-python',
      buffer: Buffer.from('x'.repeat(65537))
    });
    await page.waitForFunction(() =>
      document.querySelector('#toast')?.textContent ===
        'File troppo grande: massimo 64 KB di testo.'
    );
    assert.equal(
      await page.locator('#toast').innerText(),
      'File troppo grande: massimo 64 KB di testo.'
    );
    assert.equal(await page.evaluate(() => localStorage.getItem('diarioStudioSI.v3')), before);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('23. errore FileReader mostra il rifiuto esplicito', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const exercise = await openMoocExercise(page, 'p4.consolidamento');
    await page.evaluate(() => {
      FileReader.prototype.readAsText = function () {
        this.dispatchEvent(new ProgressEvent('error'));
      };
    });
    await exercise.locator('[data-mooc-attachment]').setInputFiles({
      name: 'illeggibile.py',
      mimeType: 'text/x-python',
      buffer: Buffer.from('print(42)')
    });
    assert.equal(
      await page.locator('#toast').innerText(),
      'Non sono riuscito a leggere il file.'
    );
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('24. guardia 4 MB conserva allegato precedente e stato persistito', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const exercise = await openMoocExercise(page, 'p4.consolidamento');
    await page.evaluate(() => {
      S.note.__attachmentGuard = 'x'.repeat(4 * 1024 * 1024);
    });
    const before = await page.evaluate(() => localStorage.getItem('diarioStudioSI.v3'));
    await exercise.locator('[data-mooc-attachment]').setInputFiles({
      name: 'soluzione.py',
      mimeType: 'text/x-python',
      buffer: Buffer.from('print(42)')
    });
    await page.waitForFunction(() =>
      document.querySelector('#toast')?.textContent ===
        'Spazio esaurito: esporta un backup e rimuovi qualche allegato.'
    );
    assert.equal(
      await page.locator('#toast').innerText(),
      'Spazio esaurito: esporta un backup e rimuovi qualche allegato.'
    );
    assert.equal(await page.evaluate(() => localStorage.getItem('diarioStudioSI.v3')), before);
    assert.equal(await exercise.locator('[data-mooc-remove]').count(), 0);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('25. Parte 4 sezione 3 aggiorna conteggi e verdetto', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await declareMoocViaUi(page, 4, 3);
    assert.equal(await page.locator('#moocTaskCount').innerText(), 'MOOC · 0 fatti / 9 coperti / 21');
    assert.equal(
      await page.locator('#moocConsolidationCount').innerText(),
      'Consolidamento · 0 fatti / 20'
    );
    assert.equal(await page.locator('#moocVerdict').innerText(), 'Sei avanti di 2 settimane sul piano.');
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('26. allineamento persiste senza toccare chiusure e SRS', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await declareMoocViaUi(page, 4, 3);
    await page.evaluate(() => {
      S.chiuse['8'] = { decision: 'parziale' };
      const recall = normalizeRecall({ id: 'sentinella', q: 'Verifica sentinella' }, weekByNumber(1), 0);
      recall.next = '2099-01-01';
      S.srs.push(recall);
      salva();
    });
    await page.locator('#btnAllineaMooc').click();
    await page.reload();
    const stored = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('diarioStudioSI.v3'));
      return {
        done: Object.entries(state.task)
          .filter(([, item]) => item.status === 'done')
          .map(([key]) => key)
          .sort(),
        tracked: Object.values(state.task).map(item => item.trackedMinutes),
        closures: state.chiuse,
        srs: state.srs,
        history: state.allineamenti
      };
    });
    assert.deepEqual(stored.done, [
      'w1.1', 'w1.2', 'w1.3', 'w1.4', 'w2.0', 'w2.1', 'w3.0', 'w3.1', 'w4.0'
    ]);
    assert.equal(stored.tracked.every(minutes => minutes === 0), true);
    assert.deepEqual(stored.closures, { 8: { decision: 'parziale' } });
    assert.equal(stored.srs.length, 1);
    assert.equal(stored.srs[0].id, 'sentinella');
    assert.equal(stored.history.length, 1);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('27. annullamento ripristina esattamente i task derivati', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await declareMoocViaUi(page, 4, 3);
    await page.locator('#btnAllineaMooc').click();
    await page.locator('#btnAnnullaAllineamento').click();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('diarioStudioSI.v3')));
    const alignedKeys = [
      'w1.1', 'w1.2', 'w1.3', 'w1.4', 'w2.0', 'w2.1', 'w3.0', 'w3.1', 'w4.0'
    ];
    assert.equal(alignedKeys.every(key => stored.task[key].status === 'todo'), true);
    assert.equal(alignedKeys.every(key => stored.task[key].acceptanceConfirmed === false), true);
    assert.equal(stored.allineamenti.length, 0);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('28. Cosa faccio adesso rispetta le prime quattro priorità', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    assert.equal(await page.locator('#prossimaTitolo').innerText(), 'Dimmi dove sei arrivato sul MOOC');
    await declareMoocViaUi(page, 4, 3);
    await page.getByRole('tab', { name: 'Oggi', exact: true }).click();
    assert.equal(await page.locator('#prossimaTitolo').innerText(), 'Allinea l’avanzamento (9 task)');
    await page.locator('#oggiVuotoAz').click();
    assert.match(await page.locator('#prossimaTitolo').innerText(), /^Installare Python e VS Code/);
    await page.locator('#oggiMoocSezione').selectOption('6');
    assert.match(await page.locator('#prossimaTitolo').innerText(), /^Allinea l’avanzamento/);
    await page.locator('#oggiVuotoAz').click();
    assert.equal(
      await page.locator('#prossimaTitolo').innerText(),
      'Hai finito la Parte 4: fai il Consolidamento'
    );
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('29. Apri esercizio espone href VS Code codificato senza click', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    const exercise = await openMoocExercise(page, 'p4.consolidamento');
    const href = await exercise.getByRole('link', { name: 'Apri l’esercizio', exact: true })
      .getAttribute('href');
    assert.match(href, /^vscode:\/\/file\//);
    assert.match(href, /parte%204\/consolidamento\.py$/);
    assert.equal(href.includes(' '), false);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('30. base file vuota nasconde i link Apri', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.getByRole('tab', { name: 'Impostazioni', exact: true }).click();
    await page.locator('#cMoocFileBase').fill('');
    await page.locator('#btnSalvaCfg').click();
    await page.getByRole('tab', { name: 'MOOC', exact: true }).click();
    assert.equal(await page.locator('[data-mooc-open-exercise]').count(), 0);
    assert.equal(await page.locator('[data-mooc-open-test]').count(), 0);
    assert.equal(await page.locator('[data-mooc-test]').count(), 3);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('31. Stacca apre la finestra PiP e sposta il timer', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    assert.equal(await page.locator('#btnPip').isVisible(), true);
    await page.locator('#btnPip').click();
    await page.waitForFunction(() =>
      documentPictureInPicture.window?.document.getElementById('timerStaccabile'));
    const placement = await page.evaluate(() => ({
      inPip: Boolean(documentPictureInPicture.window.document.getElementById('timerStaccabile')),
      inCard: document.getElementById('cardTimer').contains(document.getElementById('timerStaccabile')),
      styleCount: documentPictureInPicture.window.document.querySelectorAll('style').length
    }));
    assert.equal(placement.inPip, true);
    assert.equal(placement.inCard, false);
    assert.equal(placement.styleCount, 1);
    assert.equal(await page.locator('#timerPipPlaceholder').isVisible(), true);
    await page.evaluate(() => documentPictureInPicture.window.close());
    await page.waitForFunction(() => document.getElementById('cardTimer').contains(
      document.getElementById('timerStaccabile')));
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('32. i comandi nella PiP pilotano il timer vero', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.locator('#pianoOggi > li').first().getByRole('button', { name: /^Lavora su / }).click();
    await page.locator('#btnPip').click();
    await page.waitForFunction(() =>
      documentPictureInPicture.window?.document.getElementById('btnStart'));
    await page.evaluate(() =>
      documentPictureInPicture.window.document.getElementById('btnStart').click());
    await page.waitForFunction(() =>
      documentPictureInPicture.window.document.getElementById('btnStart').textContent === 'Pausa');
    const pipState = await page.evaluate(() => {
      const pipDocument = documentPictureInPicture.window.document;
      return {
        button: pipDocument.getElementById('btnStart').textContent,
        task: pipDocument.getElementById('taskAttivo').textContent.trim()
      };
    });
    assert.equal(pipState.button, 'Pausa');
    assert.notEqual(pipState.task, 'Nessuna — selezionala dal piano');
    await page.evaluate(() =>
      documentPictureInPicture.window.document.getElementById('btnStop').click());
    await page.evaluate(() =>
      documentPictureInPicture.window.document.getElementById('btnPip').click());
    await page.waitForFunction(() => document.getElementById('cardTimer').contains(
      document.getElementById('timerStaccabile')));
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('33. chiudere la PiP riporta un timer ancora funzionante', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.locator('#pianoOggi > li').first().getByRole('button', { name: /^Lavora su / }).click();
    await page.locator('#btnStart').click();
    await page.locator('#btnPip').click();
    await page.waitForFunction(() =>
      documentPictureInPicture.window?.document.getElementById('timerStaccabile'));
    await page.evaluate(() => documentPictureInPicture.window.close());
    await page.waitForFunction(() => document.getElementById('cardTimer').contains(
      document.getElementById('timerStaccabile')));
    assert.equal(await page.locator('#btnStart').innerText(), 'Pausa');
    await page.locator('#btnStart').click();
    assert.equal(await page.locator('#btnStart').innerText(), 'Riprendi');
    assert.equal(await page.locator('#timerPipPlaceholder').isHidden(), true);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('34. il ciclo PiP non perde né inventa tempo e non produce errori', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.evaluate(() => {
      window.__timerTestNow = Date.now();
      Date.now = () => window.__timerTestNow;
    });
    await page.locator('#pianoOggi > li').first().getByRole('button', { name: /^Lavora su / }).click();
    const before = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('diarioStudioSI.v3'));
      return Object.values(state.task).reduce((sum, item) => sum + item.trackedMinutes, 0);
    });
    await page.locator('#btnPip').click();
    await page.waitForFunction(() =>
      documentPictureInPicture.window?.document.getElementById('btnStart'));
    await page.evaluate(() => {
      documentPictureInPicture.window.document.getElementById('btnStart').click();
      window.__timerTestNow += 15_000;
      tick();
      documentPictureInPicture.window.close();
    });
    await page.waitForFunction(() => document.getElementById('cardTimer').contains(
      document.getElementById('timerStaccabile')));
    await page.locator('#btnStart').click();
    const after = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('diarioStudioSI.v3'));
      return Object.values(state.task).reduce((sum, item) => sum + item.trackedMinutes, 0);
    });
    assert.equal(after - before, 0.25);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('35. senza Document PiP il bottone resta nascosto e il timer funziona', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp({ senzaPip: true });
  try {
    assert.equal(await page.evaluate(() => 'documentPictureInPicture' in window), false);
    assert.equal(await page.locator('#btnPip').isHidden(), true);
    assert.equal(await page.locator('#timerPipPlaceholder').isHidden(), true);
    // il timer deve restare pienamente utilizzabile dalla pagina
    await page.locator('#pianoOggi > li').first().getByRole('button', { name: /^Lavora su / }).click();
    await page.locator('#btnStart').click();
    assert.equal(await page.locator('#btnStart').innerText(), 'Pausa');
    await page.locator('#btnStop').click();
    assert.equal(await page.locator('#btnStart').innerText(), 'Avvia');
    assert.equal(await page.locator('#cardTimer').locator('#timerStaccabile').count(), 1);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('36. i richiesti chiudono la parte e la trappola resta facoltativa e tracciata', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await page.evaluate(() => {
      const key = 'diarioStudioSI.v3';
      const state = JSON.parse(localStorage.getItem(key));
      for (const id of ['p1.consolidamento', 'p1.industriale']) {
        state.moocPartExercises[id].status = 'done';
        state.moocPartExercises[id].completedAt = todayIso();
      }
      localStorage.setItem(key, JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole('tab', { name: 'MOOC', exact: true }).click();

    const activePart = page.locator('#moocParts > details[data-mooc-part="1"]');
    let trap = page.locator('[data-mooc-exercise="p1.trappola"]');
    assert.equal(await page.locator('#moocOverall').innerText(), '2/18 richiesti · 0/9 facoltativi');
    assert.match(await activePart.locator('summary').innerText(), /2\/2 richiesti · 0\/1 facoltativo/);
    assert.equal(await trap.locator('.extra-type').innerText(), 'TRAPPOLA NOTA · FACOLTATIVA');
    assert.equal(await trap.locator('[data-mooc-status]').inputValue(), 'todo');

    await trap.locator('[data-mooc-status]').selectOption('done');
    trap = page.locator('[data-mooc-exercise="p1.trappola"]');
    assert.equal(await page.locator('#moocOverall').innerText(), '2/18 richiesti · 1/9 facoltativi');
    assert.match(await activePart.locator('summary').innerText(), /2\/2 richiesti · 1\/1 facoltativo/);
    assert.equal(await trap.locator('[data-mooc-status]').inputValue(), 'done');
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

test('37. la prossima azione ignora la trappola fatta se i richiesti sono da fare', { timeout: 30_000 }, async () => {
  const { context, page, consoleErrors, pageErrors } = await openApp();
  try {
    await declareMoocViaUi(page, 4, 6);
    await page.locator('#btnAllineaMooc').click();
    const trap = await openMoocExercise(page, 'p4.trappola');
    await trap.locator('[data-mooc-status]').selectOption('done');
    await page.getByRole('tab', { name: 'Oggi', exact: true }).click();

    assert.equal(
      await page.locator('#prossimaTitolo').innerText(),
      'Hai finito la Parte 4: fai il Consolidamento'
    );
    const reason = await page.locator('#oggiVuotoMsg').innerText();
    assert.match(reason, /esercizi richiesti/);
    assert.doesNotMatch(reason, /tre esercizi/);
    assertNoBrowserErrors(consoleErrors, pageErrors);
  } finally {
    await context.close();
  }
});

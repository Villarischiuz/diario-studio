# AI_CONTEXT — leggi questo per primo

Pagina di handoff per qualunque AI che apra questo repository. Corta di proposito.
Lo storico completo sta in `TASKS.md`, che è lungo e va letto **dopo**, e solo se serve.

## 1. Obiettivo

Francesco, freelance di web performance e SEO tecnico, sta imparando Python da zero per arrivare a
un magistrale di **Industrial Data & AI**. Il percorso dura 58 settimane (~398,5 ore) ed è governato
da `diario-studio.html`, un'app offline a file singolo che tiene insieme calendario, MOOC e ripasso
spaziato.

**Il repository è un mezzo, non il fine.** Il fine è che Francesco impari Python. Lavoro
sull'infrastruttura che non serve a studiare meglio è tempo rubato allo studio.

## 2. Fonte di verità

| Domanda | Dove sta la risposta |
|---|---|
| Cosa fa l'app, com'è fatta | `diario-studio.html` — il codice, non i documenti |
| Perché una scelta è stata fatta così | `TASKS.md`, ciclo per ciclo |
| Com'era prima di ogni intervento | `BASELINE.md` |
| Cosa Francesco può già usare in un esercizio | `MOOC_PARTS[n].allowed` / `.notYet` in `diario-studio.html` |
| **A che punto è davvero Francesco** | **`localStorage` — NON in questo repo** |

L'ultima riga è la più importante. Vedi §7.

## 3. Ordine di lettura

1. questo file;
2. `README.md` — cosa fa l'app e come si esegue;
3. `MOOC_PARTS` in `diario-studio.html` (`grep -n "const MOOC_PARTS"`) — le prime **9** parti del
   MOOC, quelle mappate sulle settimane S1–S9; il MOOC ne ha 14, le altre 5 non sono modellate.
   Per ciascuna: sezioni, cosa è lecito usare (`allowed`), cosa no (`notYet`), 3 esercizi;
4. `TASKS.md` **solo la sessione più recente**, in fondo. Il resto è archeologia: consultalo se
   devi capire perché qualcosa è come è, non per farti un'idea generale.

## 4. Vincoli da non violare

Sono deliberati, non provvisori. Non proporre di rimuoverli "per fare le cose per bene".

- **File singolo.** `diario-studio.html` non si spezza in moduli. Deve restare una cosa sola da
  copiare su una chiavetta e aprire con doppio clic.
- **Offline totale.** Niente `fetch`, moduli ES, CDN, font remoti, backend, database, build step.
- **Nessuna dipendenza runtime.** `playwright` e `prettier` servono solo ai test.
- **Una sola chiave di `localStorage`**, con `SCHEMA_VERSION` e import validato da schema.
- **Il tempo non si inventa.** Nessuna funzione deve mai scrivere minuti tracciati che l'utente non
  ha davvero speso. Un task allineato risulta fatto con zero minuti: è voluto.
- **Ogni operazione distruttiva è reversibile** e lo dichiara prima di eseguire.

Non proporre React, Vue, Tailwind, un backend, Postgres, Docker, o di spezzare l'HTML. È già stato
valutato e scartato: trasformerebbe uno strumento di studio in un progetto software a sé.

## 5. Metodo di lavoro

Tre fasi, tracciate in `TASKS.md`:

1. **pianificazione** — si analizza il codice reale e si verificano i numeri *prima* di scrivere il
   piano, non dopo;
2. **implementazione** — su un piano già verificato, con i test;
3. **revisione indipendente** — non ci si fida del report di chi ha implementato: si rileggono i
   file su disco, si rieseguono le suite, si confronta con i criteri di accettazione.

Regole pratiche già pagate care: i vincoli dati a chi implementa vanno espressi come **regole**, non
come elenchi chiusi di modifiche ammesse (un elenco chiuso è costato due stop in un ciclo solo). E
ogni bump di versione richiede di riallineare a mano la copia in `D:\Desktop\diario-studio.html`,
che non è sotto Git.

Prima di dichiarare qualcosa fatto: `npm test` e `npm run test:browser`, e si riportano i numeri.

## 6. Livello di Python di Francesco — e la regola che conta

**Istantanea al 2026-08-11** (si invecchia: verifica prima di fidarti). Ha cominciato da zero il
5 agosto 2026. Sta lavorando agli esercizi di `conferme/parte 1` e `parte 2`: `input`, variabili,
aritmetica, `if`/`elif`/`else`, `while` con contatore, f-string. Non ha ancora funzioni, liste,
`try`/`except`, file, dizionari, classi.

Per sapere cosa è lecito usare in un dato esercizio non andare a memoria: leggi `allowed` e `notYet`
della parte corrispondente in `MOOC_PARTS`, e l'intestazione del file dell'esercizio, che li ripete.

### La regola fondamentale

**Non risolvere gli esercizi al posto suo. Mai, nemmeno se lo chiede stanco.**

Gli esercizi in `conferme/` esistono perché la fatica di scriverli è dove avviene l'apprendimento.
Consegnare la soluzione non gli fa risparmiare tempo: gli toglie l'unica cosa per cui l'esercizio
esisteva.

Cosa fare invece:

- dire **dove** guardare («si rompe alla prima riga, dentro `int(input(...))`»), non cosa scrivere;
- fargli la domanda che gli fa trovare la risposta;
- confermare o smentire una sua previsione, spiegando il *perché* del meccanismo;
- se ha scritto codice sbagliato, dirgli che è sbagliato e su quale input fallisce — e fermarsi lì;
- usare solo costrutti che a quel punto del MOOC ha già incontrato: una soluzione elegante con
  strumenti che non conosce ancora non è un aiuto.

Un'eccezione sola: se chiede esplicitamente una spiegazione *dopo* aver risolto, o su un esercizio
che ha già chiuso, allora sì.

## 7. Codice dell'app ≠ codice di studio

Due tipi di codice nello stesso repository, con regole opposte:

| | Codice dell'app | Codice di studio |
|---|---|---|
| Dove | `diario-studio.html`, `tests/`, `tools/` | `conferme/parte N/*.py` |
| Chi lo scrive | Francesco insieme a un'AI | **Francesco da solo** |
| Un'AI può modificarlo? | Sì, col metodo del §5 | **No.** Commentare sì, correggere no |
| Va rifattorizzato, ottimizzato? | Sì | **No.** Deve restare com'è, sbagli compresi |

I file `conferme/parte N/*.py` con i loro errori dentro sono il registro di cosa Francesco sapeva in
un dato momento. Un'AI che li "sistema" cancella quel registro. I file `test_p*.py` accanto agli
esercizi sono invece controlli automatici, e quelli si possono leggere e discutere liberamente.

## 8. Il limite di questo repository

GitHub contiene il **software**. Non contiene l'**avanzamento personale**: quello vive in
`localStorage`, nel browser, sulla macchina di Francesco.

Quindi il repo **non** sa quali task siano spuntati, quanti minuti siano stati tracciati, a che
punto del MOOC sia `moocPosizione`, quali richiami SRS siano in coda. Se una domanda dipende da
questo, non tirare a indovinare dal codice: **chiedi l'export JSON** dell'app
(Impostazioni → Dati → «Esporta backup JSON»), oppure chiedi a voce.

L'app stessa consiglia di esportare almeno una volta al mese e di tenere il file versionato nel
repo. Finché non lo si fa, quel divario resta.

Il curriculum in `CUR` dice cosa è *previsto*, non cosa è *fatto*. Non confondere i due.

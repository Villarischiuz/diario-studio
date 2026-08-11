# TASKS — diario-studio.html

## Sessione 2026-08-08

### Fatto

- Revisionato e committato (`4bc62a9`) il lavoro "esercizi extra + percorso adattivo" che era stato
  implementato con Codex lanciato direttamente dall'utente, fuori dal ciclo Claude→Codex→Claude.
  Corretta una riserva minore (tooltip mancante su "Annulla ultimo adattamento"). Dettagli in
  `.ai-handoff/CLAUDE_REVIEW.md`. `.Codex/` e `backups/` aggiunti a `.gitignore`.
- Verificato via browser il piano di studi ufficiale UNISA (Smart Industry Engineering, II230,
  a.a. 2026/27) e la struttura reale del MOOC di Helsinki (`programming-26.mooc.fi`, edizione 2026,
  14 parti) — usati per pianificare le correzioni sotto.
- Pianificato (non implementato) un ciclo 3 con 4 interventi, approvati dall'utente in chat:
  1. fondere i tab "Percorso" e "Calendario" (ridondanti);
  2. aggiornare la sezione Corsi: badge "ipotesi da verificare" → verificato, aggiungere
     "Advanced Materials and Manufacturing" alle opzioni consigliate, correggere "A.A. 2025/26" →
     "A.A. 2026/27";
  3. correggere la mappatura curriculum↔MOOC per le settimane S2–S7 (sbagliata; S1/S8/S9 corretti,
     non toccare);
  4. aggiungere un modo esplicito e reversibile di anticipare la settimana attiva quando l'utente
     chiude una settimana in anticipo sul calendario (max 1 settimana per chiusura).
  Piano completo in `.ai-handoff/REQUEST.md` e `.ai-handoff/CLAUDE_PLAN.md`.

### Risolto — blocco permessi Codex

Il primo tentativo di lanciare Codex per il ciclo 3 era stato **rifiutato dai permessi del plugin**:
la sessione Claude Code era stata avviata in `D:\Desktop\LAVORO\studio`, e il workspace scrivibile
del plugin resta ancorato a quella cartella anche facendo `cd` altrove nella stessa sessione. Nessun
file era stato modificato (`patch rejected: writing outside of the project`).

Riaperta una sessione con working directory `D:\Desktop\LAVORO\futuro` fin dall'avvio e **fase 2
rilanciata** (agente `codex:codex-rescue` in background, piano già pronto in `.ai-handoff/`, nessuna
ripianificazione).

### Fase 2 ciclo 3 — completata

Codex ha implementato i 4 interventi. Diff: `diario-studio.html` (+437/-230) e 5 file di test.
`APP_VERSION` 3.1.0 → 3.2.0. Suite Node 45 → 47 test, suite browser 10 → 12 test.
Report in `.ai-handoff/FINAL_REPORT.md`.

### Fase 3 ciclo 3 — revisione: APPROVATO

Verificato da Claude sul filesystem reale, non sulla parola del report — dettaglio in
`.ai-handoff/CLAUDE_REVIEW.md`:

- `npm test` 47/47, `npm run test:browser` 12/12 (riesguiti da me).
- Tab ridotti da 11 a 10, nessun riferimento pendente a "calendario"; griglia, dettaglio settimana,
  gate di fase con prove, Traguardi e Cronologia revisioni tutti raggiungibili nel tab fuso.
- Corsi: lede A.A. 2026/27, badge "✓ verificato", "Advanced Materials and Manufacturing" aggiunta.
- Remap MOOC S2–S7 coerente con la tabella approvata; temi S5/S6 scambiati come permesso;
  **S1, S8, S9 bit-identici** (confronto diretto dei blocchi); ore totali invariate (399,5 h su 146
  task, identiche prima e dopo → nessun dato curricolare perso).
- Anticipo settimana: `weekForDate` bit-identica, anticipo isolato in `activeWeekInfo`, cap di 1
  settimana per chiusura non aggirabile, reversibile da bottone e da riapertura settimana, badge in
  "Oggi" e in "Settimana", default compatibile per salvataggi v3 precedenti.
- 0 righe oltre 200 caratteri, nessun `fetch`/modulo ES/risorsa remota/dipendenza runtime.
- Nessuna modifica fuori scope: `D:\Desktop\diario-studio.html` e `backups/` intatti, nessun commit
  o reset fatto da Codex.

Riserve minori registrate nella review (nessuna azione richiesta): `S.retro` resta agganciato alla
settimana di calendario durante un anticipo; `#btnAnticipaWk` disabilitato senza `title` esplicativo.

Ciclo 3 committato: `9d28cdf` (v3.2.0, 7 file, +503/-230).

### Verifica visiva della vista fusa (Playwright, post-commit)

L'estensione Chrome non era connessa, quindi ho ispezionato il file con Playwright headless
(`file:///D:/Desktop/LAVORO/futuro/diario-studio.html`, screenshot in scratchpad):

- 10 tab renderizzati, nessun "Calendario"; griglia con tutte e 58 le celle cliccabili.
- Cliccando la settimana 20 il pannello passa alla fase "Primo semestre — consolidare" (S8–S20) e
  mostra gate di fase con checkbox ed evidenza, task, deliverable e il bottone
  "Apri nella vista Settimana". Traguardi (6) e Cronologia revisioni presenti in fondo.
- Nessun errore JS in console.

### Bugfix trovato durante la verifica — preesistente, non del ciclo 3

L'evidenziazione del tab attivo restava sempre su "Oggi" qualunque tab si aprisse (segnalato anche
dall'utente). Causa: `vaiA()` aggiornava solo `aria-selected`, mentre il CSS (riga 64) evidenzia
`nav.tabs button[aria-current="true"]`, attributo scritto fisso nel markup su "Oggi" e mai spostato.
Difetto identico in `4bc62a9` e nei commit precedenti, quindi non una regressione del ciclo 3.

Correzione: una riga in `vaiA()` che sposta anche `aria-current`. Verificato su tutti e 10 i tab
(evidenziazione e pannello visibile coincidono col tab cliccato); `npm test` 47/47 e
`npm run test:browser` 12/12 restano verdi, 0 righe oltre 200 caratteri.

Bugfix committato: `4e2066e`.

### Test di regressione sull'evidenziazione dei tab

Aggiunto il test browser 13: clicca tutti e 10 i tab e per ognuno verifica che `aria-current`, il
bordo evidenziato (`borderBottomColor` calcolato, non solo l'attributo) e il pannello visibile
coincidano col tab cliccato. Suite browser 12 → 13 test. `npm test` 47/47, `npm run test:browser`
13/13.

Il test controlla lo stile calcolato apposta: assertare solo `aria-selected` non avrebbe intercettato
il bug, che stava proprio nello scollamento fra attributo ARIA e gancio CSS.

### Copia sul Desktop allineata

L'utente vedeva ancora il bug perché apriva `D:\Desktop\diario-studio.html`, copia del 6 agosto
ferma a prima del ciclo 2 (247 KB, 11 tab con "Calendario"). Finora era intoccabile per vincolo di
REQUEST.md; su richiesta esplicita l'ho sostituita con la versione corrente (289 KB), previo backup
in `backups/diario-studio.desktop.20260808-pre-v3.2.0.html`.

Attenzione per il futuro: due copie dello stesso file su disco sono una trappola. Quella sul Desktop
non è sotto Git e va riallineata a mano a ogni versione.

### Non fatto

- Commit del test di regressione 13 (in attesa di via libera dell'utente).

## Sessione 2026-08-09 — ciclo 4

### Fatto

- Eliminato il vicolo cieco di "Oggi": a piano vuoto la vista propone la chiusura della settimana
  tramite il dialogo esistente e, dopo la chiusura, l'avvio esplicito della settimana successiva.
- Reso l'anticipo incatenabile una settimana alla volta. Ogni passaggio richiede la chiusura della
  settimana attiva; gli anticipi multipli vengono riassorbiti dal calendario e gli import fuori
  scala sono limitati alla S58.
- Centralizzata l'azione di anticipo, mantenuto l'annullamento verso la settimana di calendario e
  corretto il messaggio del timer quando non esistono attività selezionabili.
- Aggiornata `APP_VERSION` a 3.3.0; `SCHEMA_VERSION` resta 3 e non serve migrazione.
- Estesi i test CORE da 47 a 49 e i test browser da 13 a 15. Risultato finale:
  `npm test` 49/49 e `npm run test:browser` 15/15, senza `pageerror` o `console.error`.
- Verificato che `weekForDate` è testualmente invariata, che restano 10 tab e 10 pannelli e che i
  vincoli offline e il limite di 200 caratteri per riga continuano a passare.

### Nota di verifica

- Il piano citava 146 task e 399,5 ore in una nota storica: il repository reale contiene 145 task e
  398,5 ore, valori confermati dalla suite.
- `npx prettier --check diario-studio.html tests/**/*.cjs` resta rosso su 9 file; lo stesso controllo
  fallisce sugli stessi 9 file letti da `HEAD`, quindi è debito di formattazione preesistente e non è
  stato applicato un rewrite globale fuori scope.
- Nessun commit, stash, reset, checkout o modifica alla copia esterna sul Desktop.

### Fase 3 ciclo 4 — revisione: APPROVATO

Verificato da Claude sul filesystem reale, non sulla parola del report — dettaglio in
`.ai-handoff/CLAUDE_REVIEW.md`:

- `npm test` 49/49 e `npm run test:browser` 15/15, rieseguiti da me.
- Verifica end-to-end con uno script indipendente dai test di Codex: caso A (settimana finita non
  chiusa), apertura del dialogo di chiusura vero, caso B (S1→S2), **incatenamento S2→S3** con
  `anticipoSettimana` persistito a 3, annullamento che riporta alla S1. Zero errori in console.
- `weekForDate` testualmente identica a `HEAD` (il primo confronto dava differenza: era un artefatto
  CRLF di `git show`, non una modifica).
- Fallimento Prettier confermato preesistente: exit 1 sia sulla versione attuale sia su quella letta
  da `HEAD`.
- Test browser 13 non committato preservato; copia sul Desktop intatta; nessun commit nuovo.

Correzione a una mia affermazione del ciclo 3: avevo scritto «399,5 h su 146 task». I valori reali
sono **398,5 ore su 145 task**, ed erano già questi allora. La conclusione di quella review
(invarianza delle ore, nessun dato curricolare perso) resta valida; erano sbagliate le cifre.

### Copia sul Desktop riallineata alla 3.3.0

`D:\Desktop\diario-studio.html` era rimasta alla 3.2.0 (289692 byte, 8 agosto) — la stessa trappola
annotata la sessione scorsa. Sostituita con la 3.3.0, previo backup in
`backups/diario-studio.desktop.20260809-pre-v3.3.0.html`. Verificata identica byte per byte al file
del repo (291577 byte).

**Da rifare a ogni bump di versione**: quella copia non è sotto Git e non si aggiorna da sola.

### Correzione al CLAUDE.md globale (ciclo 4)

Il file affermava che il job Codex in background manda «una notifica automatica al completamento».
È falso: la notifica che arriva è quella del *subagente forwarder*, che termina in pochi secondi dopo
aver inoltrato il task. Sostituito con il funzionamento reale (`/codex:status`, watch da armare a
mano), più il fatto che il modello viene da `~/.codex/config.toml` e che il workspace scrivibile del
plugin resta ancorato alla directory di avvio della sessione. Rimossi i riferimenti al fallback
`.ai-router`, inutilizzato dal 29 luglio; gli script restano sul disco.

## Sessione 2026-08-10 — ciclo 5

### Contesto

L'utente è arrivato a **MOOC Parte 4, sezione 3 "Lists"** (una parte a settimana: era a 3.3 il
9 agosto). Ha chiesto di aggiornare il diario e di avere esercizi di fine parte diversi da quelli del
MOOC, con la sola teoria vista fino a lì e utili al suo percorso.

Scelte fatte dall'utente (AskUserQuestion): aggiornare **stato salvato + contenuti del curriculum**;
esercizi **dentro l'app, in una nuova sezione** (scartato: estendere gli "Esercizi extra" per
settimana, scartato: markdown separato).

### Fase 1 — pianificazione (fatta)

Struttura reale del MOOC 2026 **verificata sul sito** parte per parte (`part-1` … `part-9`): elenco
completo delle sezioni in tabella dentro `.ai-handoff/CLAUDE_PLAN.md`. Le parti 10–14 non sono nel
percorso: da S10 in poi il piano usa altre fonti.

Tre lacune trovate confrontando il curriculum col sito, tutte da colmare **solo con `sources`**
(ore e task invariati: 58 settimane · 398,5 h · 145 task):

1. S2 cita solo la sezione 2.4 ma il deliverable chiede tutta la Parte 2 → mancano 2.1–2.3;
2. la sezione 4.1 (VS Code, interprete, debugger integrato) non era assegnata da nessuna parte;
3. S7 cita solo Modules, Data processing e Creating your own modules → mancano Randomness,
   Times and dates e More Python features.

Progettato il nuovo tab **MOOC**: 9 parti, per ciascuna sezioni, "nuovo qui", strumenti disponibili,
strumenti non ancora leciti e **3 esercizi di fine parte** (consolidamento / scenario industriale /
trappola nota) con vincoli, criterio di successo e "perché ti serve dopo". 27 esercizi in tutto,
scritti da Claude e **normativi**: Codex li trascrive, non li riscrive. Stato tracciato in
`S.moocPartExercises`, `SCHEMA_VERSION` resta 3, `APP_VERSION` → 3.4.0.

`.ai-handoff/REQUEST.md` e `.ai-handoff/CLAUDE_PLAN.md` riscritti per il ciclo 5; i documenti del
ciclo 4 archiviati in `.ai-handoff/ciclo4/` (la cartella `.ai-handoff/` è gitignorata: l'archivio è
l'unica copia).

### Fase 2 — in corso

Agente `codex:codex-rescue` lanciato in background. Armato un watch sull'esistenza di
`.ai-handoff/FINAL_REPORT.md` (nessuna notifica automatica arriva da Codex).

### Non fatto

- **Stato salvato dell'utente**: vive in `localStorage`, non raggiungibile dal file. Serve che
  l'utente esporti il backup JSON dal tab Impostazioni e lo passi; poi va restituito modificato con
  S1–S3 chiuse e la settimana attiva portata alla S4.

### Allineamento dello stato dell'utente (fuori dal ciclo Codex)

Backup esportato dall'utente ispezionato (`diario-studio-2026-08-10.json`, v3.3.0). Contenuto reale:
solo la **S1** completata (5/5), tutti gli altri 140 task `todo`, **nessuna settimana chiusa**,
`srs` vuoto, `trackedMinutes` a 0 ovunque (timer mai usato), baseline non svolta, `inizio`
= 2026-08-06 (**un giovedì**, mentre il campo chiede un lunedì).

Rilievo utile: le settimane **non sono solo MOOC**. S1 = 18 h tutte MOOC, ma S2 e S3 hanno 10 h di
MOOC e **8 h ciascuna** di lavoro di consolidamento non-MOOC (tracciare cicli a mano, ATBS sugli
errori tipici, riscrivere da zero senza guardare, print-vs-return, Exercism). È esattamente ciò che
l'utente ha chiesto di aggiungere a fine parte: c'era già e non era spuntato.

Modifiche applicate al backup (script `aggiorna-avanzamento.cjs` in scratchpad, che valida con
`validaStato` prima di scrivere):

- `inizio` 2026-08-06 → **2026-08-03** (lunedì; nessuno storico da falsare: 0 chiusure, 0 SRS).
  Settimana di calendario oggi: **S2**. Fine percorso invariata come struttura: 2027-09-12.
- portati a `done` **solo** `w2.1`, `w3.0`, `w3.1` — i task davvero derivati dal MOOC e svolti.
  Non toccati i task non-MOOC: segnarli sarebbe stato inventare.
- `chiuse`, `srs`, `anticipoSettimana` **non toccati**: la chiusura settimana va fatta in app perché
  genera i richiami SRS e la raccomandazione adattiva.

### Difetto di contenuto trovato — da correggere in un ciclo futuro, NON nel 5

`w2.0` si intitola «while, **for, range**; interrompere e saltare iterazioni», ma le sue fonti
(Parte 2 sez. 4, Parte 3 sez. 1 e 3) insegnano **solo `while`**. `for` e `range` stanno in
**Parte 4, sezione 4 "Definite iteration"**, che il curriculum assegna a `w4.2` (S4). Il titolo
promette più di quanto le fonti diano; l'utente se n'è accorto da solo ("mi sembra di non aver fatto
range") ed è per questo che `w2.0` è stato lasciato `todo`.

Due correzioni possibili, da decidere: restringere il titolo di `w2.0` al solo `while`, oppure
aggiungere a S2 la fonte della sezione 4.4. **Non va infilato nel ciclo 5 in corso**: quel ciclo
vieta esplicitamente di cambiare i titoli dei task (alimentano i prompt degli "Esercizi extra") e
un'aggiunta ora rischierebbe un terzo stop.

### Fase 2 ciclo 5 — completata al terzo lancio

Due stop preliminari di Codex, entrambi legittimi e **entrambi causati dal piano**: (1) `APP_VERSION`
a 3.4.0 contro il divieto di toccare i test, con due asserzioni sulla versione scritte a mano; (2) le
quattro `sources` nuove contro il conteggio letterale `140` delle fonti. Causa comune: avevo dato un
**elenco chiuso** di modifiche ammesse ai test invece di una regola. Sostituito con la regola
(adeguare valori letterali obsoleti è ammesso e va dichiarato; cambiare logica, indebolire
asserzioni o cancellare test no) il ciclo è passato per intero.

**Lezione da riusare nei piani futuri: regole, non whitelist.**

Implementato: tab MOOC con 9 parti e 27 esercizi di fine parte, stato in `S.moocPartExercises`,
quattro fonti curricolari aggiunte. `APP_VERSION` 3.3.0 → 3.4.0. Test CORE 49 → 59, browser 15 → 16.

### Fase 3 ciclo 5 — revisione: APPROVATO

Verificato da Claude sul filesystem reale — dettaglio in `.ai-handoff/CLAUDE_REVIEW.md`:

- `npm test` 59/59 e `npm run test:browser` 16/16, rieseguiti da me.
- **Testo degli esercizi verbatim**: 135 campi su 135 ritrovati identici dentro `CLAUDE_PLAN.md`
  (27 esercizi × 4 campi + 9 parti × 3 campi). Nessuna parola riscritta da Codex.
- Verifica e2e con script indipendente dai test di Codex: 9 parti, 27 card, apertura automatica
  delle parti collegate alla settimana attiva (S2 → parti 2 e 3), stato ed evidenza persistiti dopo
  reload, `extraExercises` non contaminato, zero errori in console.
- `extraExercises` **bit-identico** a `HEAD` (10751 byte); `weekForDate` e `activeWeekInfo` identici.
- Curriculum: 58 settimane · 398,5 h · 145 task invariati; fonti 140 → 144, solo dove previsto.
- Backup 3.3.0 dell'utente importato nella 3.4.0: accettato, 8 task done conservati, `inizio`
  conservato, warning corretto sul campo mancante, nessuna migrazione.
- Nessun commit, nessuno stash, copia sul Desktop intatta (SHA1 invariato, ancora 3.3.0).

Riserve minori (nessuna azione): lo stato istanzia subito tutte e 27 le voci, come già fa
`extraExercises`; la suite browser è cresciuta di un solo test che copre cinque verifiche insieme;
resta il debito Prettier preesistente.

### Non fatto

- Commit del ciclo 5 (in attesa di via libera dell'utente).
- Riallineamento di `D:\Desktop\diario-studio.html` alla 3.4.0, **da fare dopo il commit**.
- Correzione del titolo di `w2.0` (`for`/`range` promessi ma non coperti dalle fonti): rimandata a un
  ciclo successivo.

### Ciclo 5 committato e copia sul Desktop riallineata

Commit `0884826` (v3.4.0, 8 file, +1146/-12).

`D:\Desktop\diario-studio.html` sostituita con la 3.4.0, previo backup in
`backups/diario-studio.desktop.20260810-pre-v3.4.0.html`. Verificata identica byte per byte al file
del repo (SHA1 `e9df3bb…`, 329865 byte) e provata con Playwright direttamente da
`file:///D:/Desktop/diario-studio.html`: 11 tab, 9 parti, 27 esercizi, nessun errore in console.

**Da rifare a ogni bump di versione**: quella copia non è sotto Git e non si aggiorna da sola.

L'utente deve ancora importare `D:\Downloads\diario-studio-2026-08-10-aggiornato.json`, ora che la
copia che apre è la 3.4.0.

## Sessione 2026-08-10 — ciclo 6

### Fatto

Allegato file `.py`/`.txt` nelle card degli esercizi (extra e MOOC): il testo finisce nel
`localStorage` con anteprima escapata, limite di 64 KB per file e guardia a 4 MB sul salvataggio
complessivo. Rifiuti espliciti per estensione, dimensione e file illeggibile.

Firma attesa e bottone "Scarica il test (.py)" sui **tre soli** esercizi con un contratto definito
(`p3.consolidamento`, `p3.industriale`, `p4.consolidamento`). Gli altri 24 non mostrano nulla: il
limite dichiarato all'utente resta visibile invece di essere mascherato.

I tre sorgenti Python sono stati scritti da Claude e **provati prima della consegna** contro una
soluzione corretta e una deliberatamente sbagliata (19/19 vs 16/19, 14/14 vs 9/14, 16/16 vs 12/16).
Stanno in `.ai-handoff/tests-python/` e nel dato dell'app come array di righe.

`APP_VERSION` 3.4.0 → 3.5.0. Test CORE 59 → 67, browser 16 → 24.

Nessuno stop preliminare: la regola sui test esistenti introdotta nel ciclo 5 ha retto.

### Fase 3 ciclo 6 — revisione: APPROVATO

Dettaglio in `.ai-handoff/CLAUDE_REVIEW.md`. In sintesi: suite rieseguite da me (67/67 e 24/24);
i tre sorgenti Python ricomposti sono **identici riga per riga** ai file originali; verifica e2e
indipendente che conferma i due comportamenti critici — il bottone del test **non** compare dove un
test non esiste, e un `.png` viene rifiutato **senza** entrare nello stato.

### Cartella `conferme/`

27 file `.py` generati da `MOOC_PARTS`, uno per esercizio, in `conferme/parte N/<tipo>.py`: dentro
consegna, vincoli, criterio di riuscita, "puoi usare" / "non ancora" e il comando di verifica.
Nessuna soluzione. Lo script non sovrascrive file esistenti (i file dell'utente sono intatti).
I tre test Python sono stati copiati accanto agli esercizi delle parti 3 e 4.

### Prossimo: ciclo 7 — chiarezza

Richiesta dell'utente, tre cose insieme: (1) dichiarare in un punto solo dove si è arrivati sul MOOC
e far dedurre al diario quali task risultano fatti; (2) un blocco "cosa faccio adesso" con una sola
azione; (3) ogni task dichiara a quali sezioni del MOOC corrisponde. Più: **link `vscode://file/...`
dalle card per aprire l'esercizio e il test in VS Code** — schema verificato dall'utente, funziona
anche con lo spazio nel nome cartella (`parte%204`), quindi niente rinomina.

Il conteggio dei task deve **riflettere la realtà**: è la risposta esplicita dell'utente.

## Sessione 2026-08-10 — ciclo 7

### Fatto

Il diario impara **dove sei sul MOOC**: `moocPosizione {parte, sezione}` dichiarata in un punto solo,
da cui derivano copertura dei task, due conteggi separati, verdetto sul calendario e prossima azione.

- **Parser delle fonti** scritto e verificato da Claude su tutte e 30 le descrizioni `helsinki` del
  curriculum prima di scrivere il piano: 29 si risolvono da sole, 1 (`Esercizi della sezione 5`,
  task `w1.4`) eredita la parte dalla settimana. La tabella è anche la fixture del test.
- **Numeri asseriti**: S1–S9 = 41 task, **21 con fonte MOOC**, **20 senza**. A Parte 4 sezione 3 i
  task coperti sono 9 (`w1.1 w1.2 w1.3 w1.4 w2.0 w2.1 w3.0 w3.1 w4.0`); a `{9,6}` sono 21.
- **Due conteggi** invece di uno: `MOOC · fatti/coperti/21` e `Consolidamento · fatti/20`. È il
  divario che l'utente voleva vedere: sul MOOC corre, sul consolidamento è fermo.
- **Allineamento** esplicito e reversibile, che **non** tocca `trackedMinutes`, `chiuse`, `srs`,
  `anticipoSettimana`.
- **«Cosa faccio adesso»**: una sola azione, sei priorità in ordine, con la riga che dice perché.
- **Link `vscode://file/...`** per aprire esercizio e test in VS Code; il download del test
  declassato a ripiego.

`APP_VERSION` 3.5.0 → 3.6.0. Test CORE 67 → 78, browser 24 → 30.

### Fase 3 ciclo 7 — revisione: APPROVATO, con una correzione

Difetto trovato da me e corretto sul posto: `moocFileUrl` codificava la lettera di unità come
`D%3A`, mentre la forma documentata da VS Code — e **l'unica provata dall'utente** — ha i due punti
letterali. Un link che sbaglia proprio il prefisso del percorso fallisce in silenzio. Corretto con un
`replace` in coda alla costruzione e rafforzato il test, che verificava solo prefisso e spazio.

Resto verificato: numeri coincidenti con quelli calcolati prima del piano; blocco «cosa faccio
adesso» letto in tre stati successivi da un browser vero e coerente con l'ordine di priorità;
allineamento e annullamento provati end-to-end; 27 esercizi e 3 sorgenti Python identici a `HEAD`.
Dettaglio in `.ai-handoff/CLAUDE_REVIEW.md`.

### Nota per l'utente

I task allineati risultano fatti con **zero minuti tracciati**: è voluto, il tempo non si inventa.
Finché non userà il timer, le metriche di ritmo resteranno vuote.

### Ciclo 7 committato e copia sul Desktop riallineata

Commit `1e0a164` (v3.6.0).

`D:\Desktop\diario-studio.html` sostituita con la 3.6.0, previo backup in
`backups/diario-studio.desktop.20260810-pre-v3.6.0.html` (356.062 byte, la 3.5.0).
Verificata identica byte per byte al file del repo: SHA1 `9bc444e9cda219ece29a17e800b1eac6319a6492`,
375.256 byte, `APP_VERSION = "3.6.0"` in entrambi.

**Da rifare a ogni bump di versione**: quella copia non è sotto Git e non si aggiorna da sola.

### Aperto — da decidere al prossimo ciclo

- **Titolo di `w2.0`** (`while, for, range; interrompere e saltare iterazioni`): `for`/`range` non
  sono coperti dalle sue fonti MOOC. Rimandato dal ciclo 5, ancora aperto. Due strade, dettaglio a
  riga 248: restringere il titolo al solo `while`, oppure aggiungere le fonti mancanti.
- **Import del JSON**: l'utente deve ancora importare
  `D:\Downloads\diario-studio-2026-08-10-aggiornato.json` nella copia del Desktop.
- **Timer mai usato**: finché resta così, ritmo e metriche di tempo restano vuoti (vedi nota sopra).

## Sessione 2026-08-11 — pubblicazione su GitHub e correzione di `w2.0`

### Repo pubblicato

`https://github.com/Villarischiuz/diario-studio` — **pubblico**, account `Villarischiuz`, branch
`master`, 58 file tracciati. Scelta pubblica confermata dall'utente: serve a farlo leggere a ChatGPT
navigando l'URL, senza connettori.

Controllo fatto **prima** di pubblicare: nessuna email, nessuna credenziale o token, nessun nome
proprio nei file tracciati. Restano fuori per `.gitignore`: `.ai-handoff/`, `.Codex/`,
`node_modules/`, `__pycache__/`. Anche `.claude/` non è tracciata.

Aggiunto `README.md`: cosa fa il diario, le strutture dati (`CUR`, `FASI`, `MOOC_PARTS`, `PRINCIPI`,
`R`, `CORSI`), le undici sezioni, i comandi, i vincoli di progetto (file singolo, offline, una sola
chiave di `localStorage`, il tempo non si inventa, tutto reversibile) e le cose aperte.

Committate anche le prime soluzioni dell'utente agli esercizi di Parte 1 (`industriale.py`,
`trappola.py`), commit `c2968cf`.

### `w2.0` corretto — chiuso il difetto aperto dal ciclo 5

Il difetto era registrato a riga 248: `w2.0` si intitolava «while, **for, range**; interrompere e
saltare iterazioni», ma le sue fonti (Parte 2 sez. 1–3 e 4, Parte 3 sez. 1 e 3, CS50P lez. 2)
insegnano solo `while`.

Verificato sul codice che le due opzioni proposte non erano davvero alternative: **`for` e `range`
erano già coperti**, dal task `w4.2` «Iterazione definita…», la cui fonte è proprio *Parte 4,
sezioni 4–5: Definite iteration e Print statement formatting*. Non mancava nessuna fonte da
aggiungere: era il titolo di `w2.0` a intestarsi argomenti di un altro task.

Correzione applicata in due punti, così che nulla su `for`/`range` sparisca ma finisca dove il MOOC
lo insegna davvero:

- `w2.0` → «while; interrompere e saltare iterazioni» (riga 2049)
- `w4.2` → «Iterazione definita **(for, range)** e formattazione dell'output con f-string»

Nessun test asseriva quei titoli; i conteggi **145 task / 144 fonti** sono invariati per costruzione
(un titolo non è una fonte). `APP_VERSION` 3.6.0 → **3.6.1**, con le due asserzioni di versione
adeguate in `tests/state-import.test.cjs` e `tests/browser/diario-browser.test.cjs`.

Suite: **78/78** core, **30/30** browser. Righe oltre 200 caratteri: **0**.

Modifica fatta direttamente da Claude, senza ciclo Codex: due rinomine di titolo, dentro
l'eccezione «fix di una o due righe / rinomine banali» della regola generale.

### Copia sul Desktop riallineata

`D:\Desktop\diario-studio.html` sostituita con la 3.6.1, previo backup in
`backups/diario-studio.desktop.20260811-pre-v3.6.1.html` (375.256 byte, la 3.6.0). Verificata
identica byte per byte al file del repo: SHA1 `38a4e4535f1e7033d4fb1f3cf305176e51a7788f`,
`APP_VERSION = "3.6.1"` in entrambi.

### Aperto

- **Import del JSON**: `D:\Downloads\diario-studio-2026-08-10-aggiornato.json` ancora da importare.
- **Timer mai usato**: ritmo e metriche di tempo restano vuoti finché non viene usato.
- **`trappola.py` di Parte 1**: contiene `elif prod != int:` — confronta un numero con il *tipo*
  `int`, quindi è sempre vero. Non corretto di proposito: è l'esercizio dell'utente.

## Sessione 2026-08-11 (2) — README riallineato e `AI_CONTEXT.md`

Su revisione esterna del repo pubblicato (ChatGPT), tre rilievi, tutti accolti.

### Difetto corretto: README fuori sincrono

Il `README.md` era stato scritto **prima** della correzione di `w2.0` e non riallineato dopo:
dichiarava `APP_VERSION = 3.6.0` e listava `w2.0` fra le cose aperte, entrambe false già al momento
del push. Difetto reale, e del tipo peggiore: nel documento che si legge per primo. Corretto — 3.6.1,
`w2.0` spostato fra le cose risolte, aggiunto l'import del JSON fra quelle aperte.

**Lezione**: il README va riallineato nello stesso commit del bump, non "dopo".

### Aggiunto `AI_CONTEXT.md`

`TASKS.md` è ottimo come storico e pessimo come handoff: 24 KB e cresce a ogni ciclo. `AI_CONTEXT.md`
è la pagina corta che si legge per prima — obiettivo, fonte di verità, ordine di lettura, vincoli da
non violare (con l'elenco esplicito di cosa **non** proporre: framework, backend, spezzare l'HTML),
metodo a tre fasi, livello di Python datato, e due sezioni che prima non erano scritte da nessuna
parte:

- **«non risolvere gli esercizi al posto suo»**, con cosa fare invece;
- **codice dell'app ≠ codice di studio**: `conferme/parte N/*.py` non va corretto né rifattorizzato
  da un'AI, errori compresi, perché quei file sono il registro di cosa sapevo in un dato momento.

### Confine fra stato del software e stato personale

Terzo rilievo, giusto e non risolvibile con un file: il repo contiene il software, non l'avanzamento.
Quello vive in `localStorage`. Ora dichiarato sia nel README sia in `AI_CONTEXT.md` §8, con
l'istruzione di chiedere l'export JSON quando la domanda dipende dallo stato reale.

Nota trovata verificando: l'app **già oggi** consiglia, nella card «Dati» delle Impostazioni, di
esportare almeno una volta al mese e di tenere il file versionato nel repo. Il consiglio c'era, non
era ancora stato seguito.

### Non fatto, deliberatamente

Nessuna infrastruttura aggiunta. Il progetto resta file singolo, offline, senza dipendenze runtime:
i vincoli sono deliberati e ora sono scritti dove un'AI li legge prima di proporre di violarli.

## Sessione 2026-08-11 (3) — ciclo 8: timer staccabile in finestra PiP

### Il problema, e perché non era quello che sembrava

Il timer non veniva mai usato. Verificando il codice prima di pianificare è emerso che **non perdeva
tempo**: `timerElapsed(now = Date.now())` calcola da timestamp, non conta i tick, e persiste ogni 45 s
più su `pagehide`, `beforeunload` e tab nascosta. Minimizzare la finestra non costava minuti. Il
problema era solo che il timer spariva dietro VS Code e ci si dimenticava che stesse girando.

Prima di proporre soluzioni ho **provato** le API su `file://` con Playwright, invece di fidarmi:
Document PiP e Media Session risultano entrambe disponibili e funzionanti, `file://` è contesto
sicuro, e la finestra PiP si apre anche in headless — quindi la feature è testabile dalla suite.
L'utente ha scelto la sola PiP; la Media Session resta un possibile ciclo futuro.

### Fatto

Bottone «Stacca» che **sposta** il nodo `#timerStaccabile` dentro una finestra Document
Picture-in-Picture sempre in primo piano, e lo riporta al suo posto alla chiusura. Stesso DOM, stessi
listener, stessa `drawTimer()`: nessuna logica duplicata.

L'ostacolo tecnico vero, trovato leggendo: `$` (riga 8347) interroga solo `document`, quindi appena
il nodo migra ogni `$("#clock")` smette di trovarlo. Risolto con un registro di riferimenti presi al
boot, non toccando `$` in generale.

`APP_VERSION` 3.6.1 → **3.7.0**. Suite browser 30 → **35** test; core resta 78.

### Fase 3 — revisione: APPROVATO, con un buco chiuso da me

Il criterio di accettazione 7 (senza l'API il bottone resta nascosto) era stato verificato da Codex
con una **sonda manuale**, non con un test: una sonda che gira una volta non protegge dalle
regressioni. Aggiunta l'opzione `senzaPip` a `openApp()` e il **test 35**, che verifica anche che il
timer resti pienamente usabile dalla pagina.

Verifiche mie, non del report: `setInterval(` **1** sola occorrenza (nessun secondo orologio); il nodo
torna alla **posizione esatta** fra i fratelli; lo stile clonato è davvero **applicato** nella PiP
(font calcolato 48px, non solo un `<style>` presente); i listener sopravvivono a **tre** migrazioni.

Un mio controllo è risultato FAIL ed **era sbagliato il mio script**: avevo cliccato «Avvia» senza
selezionare un'attività, e senza attività il timer non parte per progetto.

Due deviazioni di Codex dal piano, **entrambe corrette, entrambe colpa del piano**:
il README andava riallineato (la sezione 4 lo escludeva, contraddicendo una lezione già scritta in
questo file), e `renderOggi()` interrogava `#taskAttivo` con `$` — nodo che migra, quindi `null` a
PiP aperta. Il piano era incompleto, Codex l'ha visto leggendo il codice.

Dettaglio in `.ai-handoff/CLAUDE_REVIEW.md`.

### Riserva registrata, non corretta

A blocco concluso `toast()` e `#timerLive` restano nel documento principale: con la PiP aperta e
l'utente in VS Code, l'avviso compare in una finestra che non sta guardando. Non è muto — nella PiP
l'orologio si azzera e l'etichetta passa a «pausa» — ma è più debole. È il buco che la Media Session
chiuderebbe: da valutare se all'uso reale la fine del blocco passa inosservata.

### Prossimo: ciclo 9 — le trappole diventano facoltative

Richiesta dell'utente. Oggi non esiste alcun cancello: la trappola è "obbligatoria" solo perché
`moocPartProgress` conta `totale = 3` per parte, quindi una parte resta **2/3** e non legge mai come
chiusa, e perché una regola di «cosa faccio adesso» parla dei «tre esercizi di fine parte».

Da fare: **9 trappole** (una per parte) da richieste a facoltative, conteggi separati in **18
richiesti + 9 facoltativi** invece di 27 secchi, trappola comunque visibile e spuntabile — l'utente
le farà lo stesso — e testo della regola adeguato. Il test `mooc-parts.test.cjs` assere la forma
esatta di `moocPartProgress`: quel letterale andrà adeguato e dichiarato.

## Sessione 2026-08-11 (4) — ciclo 9: le trappole diventano facoltative

### Fatto

Le **9 trappole** (una per parte) non entrano più nel rapporto che decide se una parte è chiusa. Una
parte legge come completa con `consolidamento` e `industriale` fatti.

- Sorgente unica della nozione: `TIPI_ESERCIZIO_FACOLTATIVI = ["trappola"]` e
  `esercizioFacoltativo(exercise)`, dentro CORE. **Niente `optional: true` ripetuto nove volte**:
  sarebbe la stessa verità scritta nove volte e nove occasioni di divergere.
- `moocPartProgress` e `moocOverallProgress` guadagnano `richiesti` e `fattiRichiesti`. I campi
  vecchi `totale`/`fatti` **restano e continuano a contare tutti e 27**: descrivono ancora una realtà
  utile, e non vanno falsati per far funzionare un altro numero.
- A schermo: `2/18 richiesti · 0/9 facoltativi` in testa, `2/2 richiesti · 0/1 facoltativo` per
  parte, e la card della trappola marcata «facoltativa» — altrimenti non si saprebbe quale delle tre
  non pesa.
- La trappola resta **visibile, spuntabile e tracciata**: l'utente ha detto che la farà comunque.

`APP_VERSION` 3.7.0 → **3.8.0**, `SCHEMA_VERSION` invariato a 3: nessuna migrazione, i dati salvati
non si toccano. Suite core 78 → **80**, browser 35 → **37**.

### Difetto latente corretto insieme

Trovato pianificando, indipendente dalla richiesta: la regola di «Cosa faccio adesso» scattava solo
se **tutti e tre** gli esercizi erano `todo`. Bastava fare la sola trappola perché il diario smettesse
di proporre il consolidamento, pur essendo i richiesti ancora aperti. Ora guarda i soli richiesti.
Verificato da me: con la sola trappola fatta la prossima azione è ancora `consolidation`, e il testo
non dice più «tre».

### Fase 3 — revisione: APPROVATO, con una correzione mia

Codex aveva aggiunto uno **spazio in testa alle righe di continuazione** di due template literal. In
un template `\` a fine riga toglie il ritorno a capo ma **non** l'indentazione, che finisce nei nodi
di testo: `" Trappola nota · facoltativa"`, `"... ·  0/2 richiesti"`. L'HTML collassa gli spazi,
quindi a schermo non si vedeva e nessun test lo intercettava — usano `innerText`, che normalizza.
Rimossi; `textContent` ora è pulito.

Verificato di mio: criterio della sorgente unica (fuori dai dati, `"trappola"` compare **solo** nella
costante); i facoltativi sono *tutti e soli* le trappole; 18 richiesti su 27; curriculum e schema
invariati.

**Un mio controllo era inconcludente**, non il codice: avevo provato il ramo del consolidamento senza
prima allineare i task, quindi vinceva la priorità «allinea» e non ci si arrivava mai. Rifatto
premendo prima «Allinea adesso».

Due osservazioni di Codex accolte: che «riesporta identico» non può voler dire byte per byte (un
import aggiorna `appVersion`, un export rigenera `exportedAt`) — il criterio 7 del mio piano era
formulato male; e la dichiarazione trasparente di una sua sonda sbagliata, rifatta.

Dettaglio in `.ai-handoff/CLAUDE_REVIEW.md`.

### Riserva registrata

«facoltativo» è al singolare cablato mentre il numero accanto è calcolato: oggi legge bene perché ce
n'è sempre uno per parte, ma diventerebbe «0/2 facoltativo» se un giorno un'altra tipologia diventasse
facoltativa. Non corretto di proposito: pluralizzare per un caso che non esiste è complessità gratuita.

## Sessione 2026-08-11 (5) — `inizio` riportato al 6 agosto, data vera

Corregge la decisione presa nel ciclo 5 e registrata alla riga 239 di questo file.

**Il fatto**: l'utente ha iniziato **giovedì 6 agosto 2026**. Nel ciclo 5 avevamo spostato `inizio`
indietro al lunedì 3 per far coincidere le settimane del piano con le settimane di calendario
(lunedì–domenica), cosa allora innocua perché non c'era ancora alcuno storico.

**Perché si torna indietro**: quei 3 giorni di scarto non sono neutri. Il diario crede che sia
passato più tempo di quello reale, quindi la settimana attesa corre più veloce dell'utente e il
verdetto «sei avanti di N settimane» lo **sottostima**. L'utente ha dichiarato esplicitamente che le
settimane sfasate rispetto al lunedì non sono un problema: fra le due, conta di più che il verdetto
sia vero.

**Nessuna modifica al codice.** `inizio` vive nello stato in `localStorage`, non nei sorgenti: si
cambia da Impostazioni → «Data d'inizio» → Salva. Verificato end-to-end su un profilo pulito che il
campo **non** impone il lunedì (l'etichetta «un lunedì» è solo un suggerimento; `btnSalvaCfg` assegna
il valore senza validarlo), che persiste al reload e che non produce errori.

Conseguenze: settimana attiva da 2 a 1; fine percorso dal 2027-09-12 al **2027-09-15**.

**Da controllare al primo uso**: se esistono già settimane chiuse, verificare che cadano ancora dove
atteso. Nel ciclo 5 la modifica era sicura perché `chiuse` e `srs` erano a zero; ora lo stato reale
è nel browser dell'utente e non è ispezionabile da qui.

### Errore mio da non ripetere

In questa sessione ho letto `inizio = 2026-08-03` come "data in cui l'utente ha cominciato" e gliel'ho
detto. È l'**ancora di calendario** scelta nel ciclo 5, non la data reale. La distinzione era scritta
in questo file e non l'ho notata: quando un valore di stato è stato modificato deliberatamente in un
ciclo passato, non lo si può leggere come se fosse un dato di fatto.

### Widget PiP confermato funzionante nell'ambiente reale

11 agosto 2026, riscontro dell'utente: il timer staccato funziona sul suo Chrome, su Windows.

Non era scontato e chiude il rischio residuo del ciclo 8: la finestra Document PiP era stata provata
solo con Playwright su Chromium headless, dove `requestWindow()` risolve ma **nessuno verifica che il
sistema operativo la tenga davvero sopra le altre finestre**. Quella parte — l'unica che conta per
l'uso previsto, cioè restare visibile sopra VS Code — poteva essere confermata solo da lui.

Resta aperta la riserva sulle notifiche di fine blocco, che vivono ancora nel documento principale.
Si saprà se è un problema vero solo quando avrà usato il timer abbastanza da farsi sfuggire la fine
di un blocco.

## Sessione 2026-08-11 (6) — ciclo 10: tracce MOOC discorsive e via l’evidenza

### Fatto

Riscritte le **21 tracce** degli esercizi delle Parti 3–9 — consolidamento, scenario industriale e
trappola — partendo dai testi preparati in `.ai-handoff/tracce-nuove.json`. Le nuove richieste sono
autosufficienti e spiegano il risultato da ottenere senza suggerire algoritmi o soluzioni. Un test
nuovo confronta ora i 21 prompt carattere per carattere con il testo normativo: non basta più che
siano semplicemente non vuoti.

Dalle sole card degli esercizi MOOC è stato tolto il campo «Evidenza» e il relativo listener. Stato,
allegato, link VS Code e test Python restano. Le card «Esercizi extra» conservano invece «Prova o
nota» e la sua persistenza, come prima.

`evidence` non è stato rimosso dallo stato: i backup v3 esistenti continuano a importarlo ed
esportarlo. `SCHEMA_VERSION` resta **3** e nessun normalizzatore o percorso di migrazione è cambiato.
`APP_VERSION` 3.8.0 → **3.9.0**.

### Verifica

- baseline: core **80/80**, browser **37/37**;
- finale: core **81/81**, browser **37/37**;
- tutti e 21 i prompt coincidono con il JSON (`mismatch=0`);
- confronto con HEAD: nei 21 esercizi è cambiato soltanto `prompt`; Parti 1–2 identiche;
- zero righe oltre 200 caratteri nei cinque file tracciati del ciclo;
- curriculum invariato: 58 settimane, 398,5 ore, 145 task, 144 fonti; 9 parti e 27 esercizi MOOC;
- sonda Playwright sulla traccia più lunga a 335 px: nessun overflow orizzontale e nessun errore
  console. La skill prescriveva Playwright Python, ma il pacchetto Python non era installato: usata
  la dipendenza Playwright Node già normativa per questo repository.
- copia operativa `D:\Desktop\diario-studio.html` riallineata da 3.8.0 a 3.9.0; hash SHA-256
  identico al file del repository.

### Preservato

Le modifiche utente in `conferme/parte 2/industriale.py` e
`conferme/parte 3/consolidamento.py` non sono state toccate. Il `git diff --check` globale continua
a segnalare due spazi finali dentro quei file; il controllo limitato ai file del ciclo 10 è pulito.

### Revisione indipendente (Claude, stessa sessione)

Verificati i file sul disco, non il report. Confermati tutti e otto i criteri: 21 `prompt` cambiati e
nient'altro nei 27 esercizi, Parti 1-2 identiche, rimozione evidenza limitata alle card MOOC,
roundtrip `exportPayload` -> `normalizeV3` di un backup con evidenza integro e senza warning, schema
3, nessuna risorsa remota aggiunta (171 = 171 rispetto a HEAD), suite **81/81** e **37/37**, copia su
Desktop con SHA-256 identico.

**Un difetto trovato e corretto.** Il nuovo test leggeva `.ai-handoff/tracce-nuove.json`, ma
`.gitignore` esclude `.ai-handoff/` per intero: il file non era tracciato. Su un clone pulito
`npm test` sarebbe fallito, e la convenzione di archiviare i cicli chiusi conservando i soli `.md`
avrebbe rotto il test al ciclo successivo. Dimostrato spostando il file: 19 pass, 1 fail.

Il testo normativo e' contenuto didattico permanente, non un artefatto di handoff: spostato in
`tests/fixtures/tracce-mooc.json`, ora sotto controllo di versione, e la copia in `.ai-handoff/`
eliminata. Con il file di handoff assente la suite resta **81/81**: la dipendenza e' recisa.

## Sessione 2026-08-11 (7) — test Python per gli esercizi MOOC

### Il perimetro reale, diverso da quello ipotizzato

L'idea di partenza era "scrivere i test per i 24 esercizi scoperti". Verificando tutti e 27 gli
esercizi si e' visto che non regge: **testabili sono solo quelli con un contratto di funzione o di
classe esplicito**. Gli altri non sono testabili per costruzione, non per trascuratezza — la p4
trappola consegna indice e `len` osservati col debugger, la p5 trappola la differenza fra due
matrici, la p7 trappola una regola scritta il giorno dopo. Automatizzarli li distruggerebbe. I tre
test che esistevano gia' erano esattamente i tre esercizi con un contratto.

### Fatto

Scritti **9 test nuovi**, uno per ogni esercizio con contratto ancora scoperto:

| file | verifica centrale |
|---|---|
| `conferme/parte 5/test_p5_consolidamento.py` | `riepilogo` non muta il dizionario ricevuto |
| `conferme/parte 7/test_p7_consolidamento.py` | `impianto.py` non stampa e non chiede input |
| `conferme/parte 7/test_p7_industriale.py` | il turno 3 scavalca la mezzanotte |
| `conferme/parte 8/test_p8_consolidamento.py` | una misura in bar non entra in un sensore in gradi |
| `conferme/parte 8/test_p8_industriale.py` | lo stato non si riscrive da fuori; due ordini indipendenti |
| `conferme/parte 8/test_p8_trappola.py` | il default mutabile non condivide piu' la lista |
| `conferme/parte 9/test_p9_consolidamento.py` | il sensore restituisce una copia, non la lista viva |
| `conferme/parte 9/test_p9_industriale.py` | contatore di classe e indipendenza fra linee |
| `conferme/parte 9/test_p9_trappola.py` | la classe si difende da sola dalla lista condivisa |

Le tracce lasciano libera la progettazione, quindi i test **scoprono** i nomi invece di imporli:
sinonimi per i parametri, ricerca del metodo di aggiunta per verbo, costruzione a tentativi dalla
forma piu' ricca alla piu' povera. Dove non riescono a raggiungere qualcosa lo dichiarano e saltano
il controllo, invece di dare FAIL su cio' che non hanno potuto misurare. Le scelte libere — come
avviene un rifiuto, dove cadono le soglie — vengono mostrate, non giudicate.

### Verifica

Ogni test e' stato eseguito contro **una soluzione corretta e una sbagliata di proposito**, e per
p8 consolidamento anche contro due varianti corrette con nomi completamente diversi
(`registra`/`letture` invece di `aggiungi`/`misure`): riconosciute entrambe. Tutti verdi sul caso
buono, tutti rossi con exit 1 sul caso sbagliato, con il difetto nominato nel messaggio.

Due difetti nei test sono emersi durante questa verifica e sono stati corretti: in p9 consolidamento
un controllo teneva il *riferimento* alla lista invece della lunghezza, e confrontava l'oggetto con
se stesso senza mai fallire; in p8 industriale la sonda di scrittura lasciava la sentinella
nell'oggetto e sporcava i controlli successivi.

`npm test` resta **81/81**. Nessun file dell'utente in `conferme/` e' stato toccato: i nove file
sono aggiunte nuove.

### Non fatto, di proposito

I test non sono ancora nel campo `test` di `MOOC_PARTS`, quindi il pulsante «Scarica il test» non li
offre. Quella e' una modifica a `diario-studio.html` e passa dal ciclo Codex, non a mano.

## Sessione 2026-08-11 (8) — ciclo 11: dodici test Python nel modello

### Fatto

Portati sotto `tests/fixtures/mooc-tests/` i dodici sorgenti normativi: i tre già presenti in
`.ai-handoff/tests-python/` e i nove test delle Parti 5, 7, 8 e 9. Le copie operative in
`conferme/` sono rimaste intatte. Tutte le copie hanno lo stesso SHA-256 dell'origine.

Aggiunti `signature` e `test` ai nove esercizi con contratto ancora scoperti. Il modello passa da
3 a **12 esercizi con test**; gli altri 15 restano deliberatamente senza contratto automatico. Gli
array sono stati generati leggendo i file, non ricopiando il Python a mano.

La suite ora legge le fixture tracciabili, verifica l'elenco chiuso dei dodici ID e ricompila tutti
i sorgenti con `py_compile` in una directory temporanea fuori dal repository. `APP_VERSION` passa
da 3.9.0 a **3.10.0**; `SCHEMA_VERSION` resta 3. README e asserzioni di versione sono allineati.

### Verifica

- baseline: core **81/81**, browser **37/37**;
- finale: core **82/82**, browser **37/37**;
- ricomposizione identica byte per byte: **12/12**;
- esecuzione `python <test> file_inesistente.py` fuori repository: 12/12 con exit 1 o 2, nessun
  `SyntaxError` o `IndentationError`;
- `unità` e `disponibilità` presenti esattamente nei due sorgenti previsti;
- curriculum invariato: 58 settimane, 398,5 ore, 145 task, 144 fonti; 9 parti e 27 esercizi MOOC;
- hash dell'intero albero `conferme/` invariato rispetto alla baseline del ciclo;
- `git check-ignore` conferma che `tests/fixtures/mooc-tests/` non è ignorata;
- zero righe oltre 200 caratteri nei file del ciclo e `git diff --check` pulito sul perimetro.

### Correzioni emerse verificando il repository

I dodici file normativi terminano con LF. Per conservarli byte per byte, l'array mantiene quindi
un ultimo elemento vuoto: la frase del piano «senza terminatore finale» non descriveva i file reali.

Il controllo statico vietava la sottostringa generica `import ` in tutto l'HTML. Con test Python
incorporati produceva un falso positivo; ora vieta una vera istruzione `import` JavaScript, mentre
i controlli separati continuano a proibire moduli ES e risorse runtime remote.

Il criterio globale delle righe entro 200 caratteri era già falso a HEAD: 132 righe lunghe vivono
in due backup storici e due strumenti invariati. Non sono state riscritte fuori scope; il limite è
stato verificato sui file del ciclo. Anche la sessione precedente dice «8 test nuovi», ma la tabella,
il filesystem e la richiesta ne contano correttamente nove.

### Preservato

Nessun file dentro `conferme/` è stato modificato o spostato. Il suo hash aggregato resta
`722fb5967a115967a917ae2e5b23ec63abbe368ca5a2157d194a213eef9d6610`. Il `git diff --check`
globale continua a segnalare soltanto gli spazi finali già presenti nelle due soluzioni dell'utente.
Nessun file in `.ai-handoff/` è stato cancellato. Nessun commit, stage, stash, reset o checkout.

### Commit e un difetto trovato mentre lo si preparava

Copia operativa `D:\Desktop\diario-studio.html` riallineata alla 3.10.0, SHA-256 identico al
repository. Prima di sovrascriverla e' stato verificato che fosse un mirror: differiva dal file
corrente per una riga rimossa (la versione) e 1865 aggiunte, cioe' esattamente il ciclo 11, senza
modifiche manuali.

Commit `0e9b0c4` sul branch `ciclo-10-11-tracce-e-test`, non su master: 29 file, cicli 10 e 11
insieme perche' toccano gli stessi punti del modello. **Le due soluzioni dell'utente in
`conferme/parte 2` e `conferme/parte 3` sono state lasciate fuori**: sono lavoro di studio, non di
questo ciclo.

Mettendo in stage, git ha avvertito che avrebbe convertito LF in CRLF. Verificato **clonando davvero
il repository** invece di dedurlo: su un clone pulito le fixture arrivavano con CRLF (167 CR nel .py,
80 nel JSON) e la suite core falliva — `not ok 30, i test Python ricomposti sono identici ai dodici
file normativi`. Causa: `core.autocrlf=true` e nessun `.gitattributes`; il blob e' LF ma il checkout
su Windows riscrive in CRLF, mentre il modello ricompone con `\n`.

E' lo stesso difetto di classe che il ciclo doveva chiudere — verde in locale, rosso su un clone
pulito — in forma nuova. Corretto in `780dd64` con `tests/fixtures/** text eol=lf` e verificato con
un secondo clone: **0 CR, 82/82**.

Da qui in avanti: quando un test dipende da file su disco, la prova che regge su un clone pulito e'
clonare, non ragionare sul working tree.

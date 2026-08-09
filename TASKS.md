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

### Correzione al CLAUDE.md globale

Il file affermava che il job Codex in background manda «una notifica automatica al completamento».
È falso: la notifica che arriva è quella del *subagente forwarder*, che termina in pochi secondi dopo
aver inoltrato il task. Sostituito con il funzionamento reale (`/codex:status`, watch da armare a
mano), più il fatto che il modello viene da `~/.codex/config.toml` e che il workspace scrivibile del
plugin resta ancorato alla directory di avvio della sessione. Rimossi i riferimenti al fallback
`.ai-router`, inutilizzato dal 29 luglio; gli script restano sul disco.

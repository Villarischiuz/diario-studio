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

### Non fatto

- Commit del bugfix `aria-current` (in attesa di via libera dell'utente).
- Test di regressione dedicato all'evidenziazione del tab attivo (la suite non lo copriva: il bug è
  passato inosservato per tre cicli).

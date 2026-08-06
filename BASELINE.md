# Baseline — diario-studio.html

Data verifica: 2026-08-06  
Repository verificato: `D:\Desktop\LAVORO\futuro`  
Commit di partenza: `d1e5e28`

## Ambiente e stato Git

Comandi:

```text
> git status --short --branch
## master
?? .claude/
?? .gitignore

> git log --oneline --decorate -5
d1e5e28 (HEAD -> master) baseline: diario-studio.html originale (58 settimane, 394,5 h)

> node --version
v22.20.0
```

Il repository esiste già e punta al commit atteso. Contrariamente all'ipotesi del piano, il working
tree non era completamente pulito: `.gitignore` e `.claude/` erano già presenti ma non tracciati.
`.claude/` è configurazione locale preesistente e resta intatta. `.gitignore` contiene già
`.ai-handoff/`, come richiesto dal piano.

## Struttura del file

Comandi PowerShell e output:

```text
> (Get-Item -LiteralPath 'diario-studio.html').Length
134740

> (Get-Content -LiteralPath 'diario-studio.html').Count
1995

> estrazione del contenuto del solo blocco <script> | node --check -
node --check exit=0
script_blocks=1
script_lines=1435
```

Il valore 1.435 include le righe vuote immediatamente dopo `<script>` e prima di `</script>`; il
piano riportava 1.434. Il JavaScript iniziale è sintatticamente valido.

Analisi statica eseguita sul file reale:

```text
id nel markup: 99
id duplicati: 0
riferimenti unici $('#...'): 81
riferimenti a id mancanti: 0
tab: 11
tabpanel/sezioni: 11
tab senza sezione: 0
sezioni senza tab: 0
definizioni function: 55
funzioni duplicate: W_
confirm(): 4
chiamate renderTutto(): 13
```

Una scansione delle chiamate dirette ha risolto tutte le funzioni applicative. Gli unici nomi non
risolti automaticamente erano `confirm` (API browser) e `$$` (helper dichiarato nella stessa
dichiarazione multipla di `$`); gli altri falsi positivi provenivano da testo curricolare. Non sono
presenti script esterni, fogli stile esterni, `fetch`, moduli ES o `require` nel file applicativo.

## Dati e invarianti curricolari

I dati sono stati valutati realmente con Node in un contesto isolato, fermandosi prima dello stato e
del DOM.

```text
CUR.length = 58
ore totali = 394.5
task totali = 141
richiami = 52
milestone = 6 (S7, S40, S55, S56, S57, S58)
oggetti fonte nei task = 133
principi = 14
risorse = 88
corsi = 12

fase 0: S1-S7,   7 settimane, 126 ore
fase 1: S8-S20, 13 settimane,  65 ore
fase 2: S21-S28, 8 settimane, 12.5 ore
fase 3: S29-S43,15 settimane,  75 ore
fase 4: S44-S50, 7 settimane,  11 ore
fase 5: S51-S58, 8 settimane, 105 ore

tipi task: S=44, P=53, G=15, W=15, R=14
modalità: sprint=7/126 h, corso=28/140 h, esami=15/23.5 h, estate=8/105 h
numerazione: 1..58, senza buchi o duplicati
```

Questi numeri coincidono con la sezione 3.2 del piano.

## Contraddizioni e difetti verificati

Ricerca letterale iniziale:

```text
242: Industrial Data & AI · 64 settimane
382: Sessantaquattro settimane, ~700 ore. ... 1.100–1.300 ...
1852: ... 1.100–1.300 ...
```

Sono inoltre confermati nel codice reale:

- due dichiarazioni di `W_`, con la prima resa morta dall'hoisting della seconda;
- completamento derivato da `tracked >= estimated`;
- `localStorage` scritto dal tick ogni secondo tramite `setProg()` e `salva()`;
- progresso troncato alla stima;
- copie superficiali di `DEF` con riferimenti annidati condivisi;
- import di qualunque JSON sintatticamente valido senza schema o backup;
- chiusura settimana tramite soglia 60% e `confirm()`, senza prova o decisione strutturata;
- SRS privo di risposta, spiegazione e fonte;
- rendering completo su micro-eventi;
- assenza iniziale delle semantiche di tab, dialoghi, live region e intestazioni tabellari richieste;
- 14 principi scientifici in array posizionali, con le formulazioni problematiche elencate nel piano.

## Flussi e dipendenze iniziali

Il file contiene markup, CSS, dati curricolari e logica in un unico HTML. `CUR`, `FASI`, `R`,
`CORSI` e `PRINCIPI` alimentano undici renderer. Lo stato v2 vive nella variabile globale `S`, è
caricato/salvato interamente da `localStorage`, e viene mutato direttamente dagli handler DOM. Il
timer accredita minuti in `S.prog`; la chiusura popola `S.srs`; import/export sostituiscono o
serializzano direttamente `S`. Non risultano dipendenze npm o risorse remote necessarie al runtime.

Gli URL esterni sono stati soltanto inventariati; non sono stati aperti né dichiarati verificati.

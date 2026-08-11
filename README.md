# Diario di studio — 58 settimane verso Industrial Data & AI

Applicazione web **a file singolo, offline, senza dipendenze runtime**: `diario-studio.html`.
Si apre con doppio clic in qualunque browser moderno. Nessun server, nessuna build, nessuna
connessione di rete, nessun account. Tutto lo stato vive in `localStorage`, sotto **una sola chiave**.

Serve a governare un percorso di studio reale di 58 settimane (~398,5 ore) che porta da
"principiante di Python" all'ammissione a un magistrale di Industrial Data & AI, tenendo insieme
tre cose che di solito stanno in tre posti diversi: il **calendario** del percorso, il **MOOC** di
programmazione che si sta seguendo davvero, e il **ripasso spaziato** di ciò che si è già studiato.

## Perché esiste

Un piano di studio scritto una volta invecchia male: dice cosa dovresti fare a settimana 12, non
cosa devi fare **adesso**, e non sa se sei avanti o indietro. Questo diario parte da un punto solo
di verità — `moocPosizione {parte, sezione}`, cioè dove sei arrivato sul MOOC — e da lì **deduce**
il resto: quali task risultano già coperti, quanto sei avanti o indietro sul calendario, e qual è
la singola cosa da fare adesso.

Il blocco «Cosa faccio adesso» mostra **una sola azione**, scelta fra sei priorità in ordine, con
la riga che spiega perché è quella.

## Struttura

| File | Cosa contiene |
|---|---|
| `diario-studio.html` | L'applicazione intera: markup, CSS, dati curricolari, logica. ~475 KB |
| `conferme/parte N/` | 27 esercizi Python generati dal curriculum, uno per esercizio, più 12 test |
| `tests/` | Suite Node (`node --test`) sul "core" estratto dall'HTML |
| `tests/browser/` | Suite end-to-end con Playwright su un browser vero |
| `tools/` | Script di manutenzione (codemod, formattazione, impronta di render) |
| `TASKS.md` | Diario di bordo dello sviluppo: ogni ciclo, cosa è stato fatto e perché |
| `BASELINE.md` | Analisi statica del file originale, prima di ogni intervento |

### Le strutture dati principali

Tutte dichiarate come costanti nell'unico `<script>` di `diario-studio.html`:

- `CUR` — il curriculum: 58 settimane, 398,5 ore, 145 task, 144 fonti
- `FASI` — le 6 fasi in cui le settimane sono raggruppate
- `MOOC_PARTS` — le prime **9** parti del MOOC di Helsinki (che ne ha 14), quelle mappate sulle
  settimane S1–S9, con sezioni e 27 esercizi di fine parte: 3 per parte
- `PRINCIPI` — 14 principi di scienza dell'apprendimento che l'app applica e dichiara
- `R`, `CORSI` — risorse esterne e corsi del piano di studi universitario

### Le sezioni dell'app

`Oggi` · `Settimana` · `Percorso` · `MOOC` · `Corsi` · `Ripasso` · `Diario` · `Risorse` ·
`Metriche` · `Metodo` · `Impostazioni`

## Come si usa

```
aprire diario-studio.html in un browser
```

Non serve altro. Per lo sviluppo:

```bash
npm install          # solo playwright e prettier, per i test
npm test             # suite core — 82 test
npm run test:browser # suite end-to-end su browser reale — 37 test
```

Richiede Node 22+ (sviluppato su v22.20.0).

## Vincoli di progetto

Sono vincoli veri, verificati dai test a ogni ciclo — non buone intenzioni:

- **Nessuna risorsa remota.** Niente `fetch`, niente moduli ES, niente CDN, niente font esterni.
  Il file deve funzionare su un portatile scollegato dalla rete.
- **File singolo.** L'app non si spezza in moduli: deve restare una cosa sola da copiare e aprire.
- **Una sola chiave di `localStorage`**, con `SCHEMA_VERSION` e import validato da schema.
  Un JSON malformato viene rifiutato *senza* entrare nello stato.
- **Il tempo non si inventa.** L'allineamento dell'avanzamento non tocca mai i minuti tracciati:
  un task allineato risulta fatto con zero minuti, e le metriche di ritmo restano oneste.
- **Ogni operazione distruttiva è reversibile** e lo dichiara prima di eseguire.

Versione corrente: `APP_VERSION = 3.10.0`, `SCHEMA_VERSION = 3`.

## Come è stato costruito

Il progetto segue un ciclo a tre fasi, tracciato ciclo per ciclo in `TASKS.md`:

1. **pianificazione** — analisi del codice reale, verifica dei numeri *prima* di scrivere il piano,
   decisioni tecniche esplicite;
2. **implementazione** — su un piano già verificato, con i test;
3. **revisione** — indipendente, che non si fida del report: rilegge i file su disco, riesegue le
   suite e confronta con i criteri di accettazione.

`TASKS.md` è il documento più utile per capire il progetto: registra anche i difetti trovati in
revisione e le decisioni rimandate, non solo i successi.

## Stato e cose aperte

- **Timer mai usato** — finché non viene usato, le metriche di ritmo restano vuote per costruzione.
- **Import del JSON** — c'è un export di stato non ancora reimportato nella copia in uso.

Risolto nella 3.6.1: il titolo di `w2.0` prometteva `for` e `range`, che le sue fonti MOOC non
insegnano; sono stati ricondotti a `w4.2`, dove il MOOC li colloca davvero.

## Nota per chi legge questo repo con un'AI

Parti da **[`AI_CONTEXT.md`](AI_CONTEXT.md)**, non da `TASKS.md`: è una pagina corta con obiettivo,
fonte di verità, ordine di lettura, vincoli da non violare e — importante — la regola che gli
esercizi in `conferme/` **non vanno risolti** al posto di chi studia.

Attenzione a un limite strutturale: questo repository contiene il **software**, non l'**avanzamento
personale**. Quello vive in `localStorage`, sul browser. Se una domanda dipende da cosa è stato
davvero spuntato, tracciato o importato nell'app, GitHub da solo non basta: serve l'export JSON.

## Licenza

Progetto personale di studio, pubblicato per essere letto e commentato. Il curriculum e i testi
degli esercizi sono materiale proprio; i riferimenti al MOOC di Helsinki
(`programming-26.mooc.fi`) e ai corsi universitari sono citazioni di fonti esterne.

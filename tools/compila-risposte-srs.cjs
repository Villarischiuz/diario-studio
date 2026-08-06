/* Compila le risposte attese dei richiami SRS lasciati a `expected:null`.
   Regola: si scrive una risposta solo dove è un fatto tecnico verificabile o una
   convenzione operativa dichiarabile. I richiami che dipendono dall'esperienza
   personale restano `null`: la UI li mostra come "risposta non ancora configurata".
   Idempotente: rieseguirlo non cambia nulla. */
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'diario-studio.html');

/* [frammento identificativo della domanda, risposta attesa, spiegazione] */
const RISPOSTE = [
['x = x + 1',
 "Python valuta prima x + 1 con il valore attuale di x, poi riassegna il risultato a x. È un'istruzione che si esegue in un istante preciso, non un'uguaglianza: come equazione matematica non avrebbe soluzione.",
 "L'assegnazione ha un prima e un dopo; il simbolo = non afferma che i due lati siano uguali."],

['modifichi una lista mentre la stai scorrendo',
 "Gli indici si spostano sotto l'iterazione: alcuni elementi vengono saltati, altri visitati due volte, e il ciclo può finire prima del previsto. Non è un errore segnalato, è un risultato sbagliato silenzioso.",
 "La soluzione abituale è iterare su una copia e costruire una nuova lista, invece di modificare quella che stai leggendo."],

['except Exception: pass',
 "Nasconde l'errore invece di gestirlo: il programma prosegue con dati incompleti o sbagliati e il difetto emerge molto più tardi, lontano dalla causa. Un arresto immediato ti dice dove e perché.",
 "Catturare tutto senza farne nulla distrugge l'informazione diagnostica. Si cattura l'eccezione specifica che si sa gestire."],

['macchina non vincolante',
 "Perché il flusso del sistema è determinato dal vincolo: una macchina a monte più veloce produce solo scorte in attesa davanti al collo di bottiglia, con più capitale immobilizzato e tempi di attraversamento più lunghi, a parità di output.",
 "Ottimizzare localmente non equivale a ottimizzare il sistema: il throughput cambia solo agendo sul vincolo."],

['file di input è vuoto',
 "Deciderlo prima e dirlo: file vuoto → nessun risultato ma messaggio esplicito e uscita controllata, non un crash né un totale zero silenzioso. Valore non numerico → segnalare riga e valore, poi scartare la riga o interrompere, secondo una regola scritta in anticipo.",
 "Il comportamento sui casi limite è una decisione di progetto, non un effetto collaterale del codice."],

['classe è giustificata',
 "Quando esiste uno stato che più operazioni condividono e devono mantenere coerente nel tempo. Se l'operazione trasforma input in output senza ricordare nulla fra una chiamata e l'altra, basta una funzione.",
 "Il criterio è lo stato condiviso, non la dimensione o l'importanza del codice."],

['una classe per ogni cosa',
 "Perché aggiunge indirezione e cerimonia senza aggiungere comportamento: una classe con un solo metodo è una funzione travestita, una con soli dati è una struttura dati travestita. Il flusso diventa più difficile da seguire, non più chiaro.",
 "L'astrazione si introduce quando risolve un problema che hai davvero, non per abitudine."],

['primo posto dove guardi in un messaggio di errore',
 "L'ultima riga del traceback: tipo di eccezione e messaggio. Poi si risale alla riga più in basso che appartiene al tuo codice, non alle librerie.",
 "Il traceback si legge dal fondo: in fondo c'è la causa immediata, sopra il percorso che ci ha portato."],

['modificare più cose insieme mentre cerchi un bug',
 "Perché se il comportamento cambia non sai quale modifica l'ha causato, e se non cambia non sai quale ipotesi hai escluso. Ogni cambiamento in più moltiplica le combinazioni da distinguere.",
 "Una modifica per volta trasforma il debug in una sequenza di esperimenti con esito interpretabile."],

['Virgola decimale contro punto decimale',
 "Quando leggi dati scritti con convenzione italiana (virgola decimale, punto per le migliaia) con un parser che si aspetta quella inglese: la colonna diventa testo, oppure 1.234 viene interpretato come 1,234 invece di 1234.",
 "Il separatore va dichiarato esplicitamente in lettura, e il tipo della colonna va controllato subito dopo il caricamento."],

['caricare le soglie da un file',
 "Perché la soglia cambia con l'impianto, il periodo e chi la decide, mentre la logica no. In un file la modifichi, la versioni e la fai rivedere senza toccare il codice né rischiare di introdurre un difetto.",
 "Separare configurazione e logica permette di cambiare i parametri senza ridistribuire il programma."],

['log di una pipeline',
 "Deve registrare quando è iniziata e finita ogni fase, quali file o intervalli ha elaborato, quante righe sono entrate e uscite, e che cosa è stato scartato e perché. Non deve mai contenere credenziali, token o dati personali.",
 "Il log serve a ricostruire un'esecuzione passata senza rieseguirla; è anche un artefatto che può finire in mani altrui."],

['test che passa sempre',
 "Perché non discrimina: non distingue codice corretto da codice rotto, quindi non porta informazione. Un test vale per i casi in cui fallisce.",
 "Per accorgersene basta rompere di proposito il codice e verificare che il test diventi rosso."],

['tre categorie di caso',
 "Il caso normale atteso; i casi limite (zero elementi, un solo elemento, valori ai bordi dell'intervallo); i casi d'errore (input assente, tipo sbagliato, valore fuori dominio).",
 "I difetti si concentrano ai bordi e sugli input non previsti, non lungo il percorso felice."],

['messaggio di commit',
 "Che spieghi perché la modifica è stata fatta e quale problema risolve: il cosa si legge già nel diff. Serve il contesto che nel codice non c'è — il vincolo, l'alternativa scartata, l'effetto collaterale noto.",
 "Il diff dice cosa è cambiato; solo il messaggio può dire perché."],

['PLC, SCADA, MES ed ERP',
 "Il PLC agisce sul controllo di macchina nell'ordine dei millisecondi; lo SCADA supervisiona e acquisisce fra secondi e minuti; il MES governa l'esecuzione della produzione su turno e ordine; l'ERP pianifica su giorni, settimane e mesi.",
 "La scala temporale spiega perché non si può chiedere a un livello il compito di un altro."],

['ERP e MES non devono gestire la stessa verità',
 "Perché rispondono a domande diverse con granularità diverse: l'ERP pianifica ordini e materiali, il MES registra che cosa è realmente successo in officina. Se entrambi sono autoritativi sullo stesso dato, i due numeri divergono e nessuno sa quale usare.",
 "Per ogni dato serve una sola fonte autoritativa; gli altri sistemi la ricevono."],

['DataFrame e una lista di dizionari',
 "Il DataFrame è colonnare e tipizzato: ogni colonna ha un tipo unico e le operazioni si applicano all'intera colonna in blocco. Una lista di dizionari è orientata alle righe, senza tipi garantiti, e ti obbliga a scorrere in Python.",
 "L'organizzazione per colonne è ciò che rende possibili le operazioni vettorizzate e un uso efficiente della memoria."],

['filtrare e poi contare',
 "Perché il filtro cambia l'insieme su cui il conteggio è definito. Filtrando prima, conti solo le righe che soddisfano la condizione; contando prima, scarti poi dei totali già aggregati, che non sono più scomponibili.",
 "L'ordine fra selezione e aggregazione cambia il significato del risultato, non solo la sua efficienza."],

['frequenza di campionamento reale',
 "Calcolando le differenze fra timestamp consecutivi e guardandone la distribuzione: mediana, valori estremi, quanti intervalli si discostano. Buchi, duplicati e cambi di frequenza si vedono lì, non nella documentazione.",
 "In questo percorso la pagina di MetroPT-3 è essa stessa incoerente fra 1 Hz e 0,1 Hz: i timestamp sono l'unica prova."],

['media di un consumo energetico',
 "Perché la media nasconde la forma: due profili con la stessa media possono avere picchi, cicli e code completamente diversi, e sono i picchi e la variabilità a determinare costi, dimensionamento e anomalie.",
 "Servono anche distribuzione, andamento temporale e valori estremi, non un solo numero riassuntivo."],

['zero e valore mancante',
 "Perché zero è una misura — «non consumava» — mentre mancante significa «non sappiamo». Trattare il mancante come zero abbassa medie e totali e fa sembrare fermo un impianto di cui semplicemente non è arrivato il dato.",
 "La distinzione va mantenuta fino al calcolo, e la regola scelta va dichiarata nella definizione del KPI."],

['cancellare gli outlier',
 "Perché in ambito industriale il valore anomalo è spesso proprio il fenomeno che interessa: un guasto, un transitorio, un sensore che sta cedendo. Rimuoverlo per far tornare le statistiche cancella l'evento da studiare.",
 "Prima si stabilisce se è un errore di misura o un evento reale; solo un errore documentato si esclude, dichiarandolo."],

['PRIMA di scegliere il tipo di grafico',
 "La domanda a cui il grafico deve rispondere e per chi, in una frase. Il tipo viene dopo, come conseguenza: confronto fra categorie, andamento nel tempo, distribuzione, relazione fra due variabili, composizione.",
 "Scegliere prima il grafico e poi cercargli un significato produce immagini decorative."],

['= NULL',
 "Perché NULL rappresenta un valore sconosciuto, e ogni confronto con esso restituisce sconosciuto, non vero: nessuna riga supera il filtro. Si usano IS NULL e IS NOT NULL.",
 "NULL non è un valore da confrontare ma l'assenza di valore: la logica è a tre stati, non a due."],

['due risultati diversi pur essendo entrambi calcolati',
 "Perché la formula è solo una parte della definizione: cambiando finestra temporale, perimetro delle macchine, che cosa conta come fermo pianificato o come pezzo buono, si ottengono numeri diversi da calcoli entrambi corretti.",
 "Le discussioni sui KPI quasi mai riguardano l'aritmetica: riguardano le convenzioni che nessuno ha scritto."],

['definizione di un KPI oltre alla formula',
 "Unità di misura; finestra temporale e frequenza di calcolo; perimetro (quali macchine, linee, turni); fonte del dato e modo di raccolta; regole sui casi limite (mancanti, fermi pianificati, rilavorati); destinatario e decisione che deve supportare.",
 "È un elenco operativo, non l'enumerazione di uno standard: senza questi elementi due persone applicano la stessa formula e ottengono numeri diversi."],

['tempo pianificato e tempo calendario',
 "Perché cambia il denominatore: il tempo calendario include ore in cui non era previsto produrre — turni non programmati, fermi pianificati — quindi disponibilità e OEE risultano più bassi a parità di produzione reale.",
 "L'OEE si confronta solo fra periodi che usano la stessa base temporale, e la base va dichiarata insieme al numero."],

['rilavorati contano come good count',
 "Dipende dalla convenzione dichiarata. Se misuri la qualità al primo passaggio, no: contano solo i pezzi buoni senza rilavorazione. Se misuri la resa finale consegnabile possono contare, ma allora il costo della rilavorazione sparisce dal numero.",
 "La scelta va scritta nella definizione e tenuta ferma, altrimenti i confronti nel tempo non significano niente."],

['mediare percentuali',
 "Perché ogni percentuale ha un peso diverso: la media semplice tratta un turno da otto ore e uno da un'ora come equivalenti. Il rapporto va ricalcolato sui totali, sommando numeratori e denominatori.",
 "Le percentuali non sono additive; lo sono le grandezze da cui derivano."],

['cinque sottoproblemi distinti della manutenzione predittiva',
 "Rilevare che qualcosa è cambiato (anomalia); capire quale componente e quale modo di guasto (diagnosi); stimare quanto tempo resta (prognosi, RUL); decidere quando intervenire dati costo di fermo e costo di intervento; verificare a posteriori se la previsione era corretta.",
 "È una scomposizione operativa, non una classificazione standard: ogni sottoproblema ha dati, metriche e difficoltà diverse."],

['condition monitoring e manutenzione predittiva',
 "Il condition monitoring osserva lo stato attuale e segnala quando supera una soglia: dice come sta adesso. La manutenzione predittiva stima l'evoluzione futura per anticipare l'intervento: dice quanto tempo resta.",
 "Il primo è un prerequisito del secondo: senza misura continua non c'è previsione."],

['cinque modi in cui un file di input può rompere',
 "Non esiste o non è leggibile; è codificato diversamente da come assumi; ha struttura diversa (separatore, colonne mancanti o in ordine diverso); contiene valori del tipo sbagliato, vuoti o fuori dominio; è troppo grande per stare in memoria.",
 "Sono i casi da cui partono i test: per ognuno il comportamento atteso va deciso prima di scrivere il codice."],

['non deve stampare né leggere da terminale',
 "Perché così può essere richiamata, testata e riusata: una funzione che riceve argomenti e restituisce un valore si verifica con un assert, mentre una che stampa e chiede input si può solo eseguire a mano.",
 "Input e output ai bordi del programma, calcolo al centro: è ciò che rende il codice testabile."],

['solo il tuo README',
 "Capire a che cosa serve il progetto e per chi; installarlo ed eseguirlo su dati d'esempio ottenendo il tuo stesso risultato; sapere quali sono i limiti noti e dove guardare per proseguire.",
 "Il README si verifica in un modo solo: seguendolo da zero su una macchina pulita."]
];

/* Restano deliberatamente senza risposta: dipendono dalla tua esperienza, non da un fatto. */
const SENZA_RISPOSTA_VOLUTA = [
  'concetti di programmazione ti sono costati più fatica',
  'dimensione di problemi ti può essere affidata oggi'
];

const html = fs.readFileSync(FILE, 'utf8');
const re = /\{q:("(?:[^"\\]|\\.)*"),expected:null,explanation:null/g;

let compilati = 0, lasciati = 0;
const nonTrovati = new Set(RISPOSTE.map(r => r[0]));

const out = html.replace(re, (intero, qLiteral) => {
  const q = JSON.parse(qLiteral);
  const voce = RISPOSTE.find(([frammento]) => q.includes(frammento));
  if (!voce) {
    lasciati++;
    if (!SENZA_RISPOSTA_VOLUTA.some(f => q.includes(f))) {
      console.warn('  ATTENZIONE: nessuna risposta e non è fra quelle volute ->', q);
    }
    return intero;
  }
  nonTrovati.delete(voce[0]);
  compilati++;
  return `{q:${qLiteral},expected:${JSON.stringify(voce[1])},explanation:${JSON.stringify(voce[2])}`;
});

/* Un frammento non consumato è un problema solo se non compare proprio nel file:
   se compare, vuol dire che quel richiamo era già stato compilato (rilancio idempotente). */
const mancanti = [...nonTrovati].filter(f => !html.includes(f));
if (mancanti.length) {
  console.error('ERRORE: frammenti che non corrispondono a nessun richiamo:', mancanti);
  process.exit(1);
}

fs.writeFileSync(FILE, out);
console.log('richiami compilati:', compilati, '| lasciati a null:', lasciati);

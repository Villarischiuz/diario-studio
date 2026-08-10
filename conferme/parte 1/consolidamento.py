"""Parte 1 — Primo contatto: input, variabili, aritmetica, condizioni
CONSOLIDAMENTO

Scrivi un convertitore di pressione di processo: chiedi un valore in bar e
stampalo in pascal e in psi con tre decimali. Prima di scrivere una riga
di codice calcola a mano il risultato per 1,5 bar e tienilo accanto alla
tastiera.

VINCOLI
  Nessun ciclo e nessuna funzione. Ogni fattore di conversione sta in una
  variabile con nome parlante, non dentro l'espressione.

RIUSCITO QUANDO
  I tre numeri stampati coincidono con il calcolo a mano e ogni valore
  compare accanto alla propria unità.

PERCHE' TI SERVE DOPO
  In Smart transducers and measurement un numero senza unità non è una
  misura: è un'opinione.

PUOI USARE
  print, input, conversioni int()/float()/str(), operatori aritmetici
  compresi // e %, if/elif/else, confronti.

NON ANCORA
  cicli, funzioni, liste, file.

COME VERIFICARE
  Nessun test automatico: questo esercizio non ha una firma fissa.
  Si verifica rileggendo il criterio di riuscita qui sopra e
  scrivendo l'esito nella card del diario.
"""

# --- il tuo lavoro comincia qui ---
bar=float(input("Bar: "))
print(f"{bar} bar is equal to {bar*100000} Pa")
print(f"{bar} bar is equal to {bar *14.5} psi")
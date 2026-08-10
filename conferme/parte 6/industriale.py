"""Parte 6 — File, errori, ambito delle variabili
SCENARIO INDUSTRIALE

Batch resiliente: elabora un log in cui una riga su dieci è rotta — campo
mancante, virgola al posto del punto, testo dove serve un numero. Il
programma non si ferma mai: produce il riepilogo delle righe valide e un
file `scarti.txt` con numero di riga e motivo dello scarto.

VINCOLI
  `except ValueError`, non `except` nudo. Il try circonda la singola riga,
  non l'intero ciclo.

RIUSCITO QUANDO
  Su un file con 5 righe rotte in 50 restano 45 righe elaborate e 5
  scarti, ciascuno ricostruibile dal file degli scarti senza riaprire il
  log.

PERCHE' TI SERVE DOPO
  Un batch notturno che si ferma alla prima riga sporca ti costa la
  giornata dopo. Uno che scarta in silenzio ti costa la fiducia nel dato.

PUOI USARE
  tutto fino alla Parte 5, più lettura e scrittura di file con with open,
  try/except, raise, variabili locali e globali.

NON ANCORA
  moduli propri, datetime, random, classi.

COME VERIFICARE
  Nessun test automatico: questo esercizio non ha una firma fissa.
  Si verifica rileggendo il criterio di riuscita qui sopra e
  scrivendo l'esito nella card del diario.
"""

# --- il tuo lavoro comincia qui ---

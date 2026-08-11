"""Parte 1 — Primo contatto: input, variabili, aritmetica, condizioni
TRAPPOLA NOTA

Riprendi il programma sopra e provalo con i valori di confine esatti, poi
con la virgola al posto del punto decimale, poi con uno spazio davanti al
numero. Per ogni prova scrivi prima cosa credi che succeda, poi esegui e
confronta.

VINCOLI
  Una prova alla volta, previsione scritta prima. Conserva le tre righe di
  esito.

RIUSCITO QUANDO
  Sai dire quale delle tre prove interrompe il programma e in quale punto
  esatto, e la tua previsione sbagliata è annotata insieme al motivo.

PERCHE' TI SERVE DOPO
  I dati che arrivano dal campo sono sporchi per definizione: separare
  'valore assente', 'valore illeggibile' e 'valore fuori scala' è metà del
  lavoro di un ingegnere dei dati d'impianto.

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
prod=int(input("Pezzi prodotti: "))
if prod==0:
  print("Nessun pezzo è stato prodotto")
else:
  scarti=int(input("Scarti: "))
  buoni=prod-scarti
  perc=scarti/prod
  print(f"Pezzi buoni prodotti: {buoni}")
  if perc<0.02:
    print(f"Gli scarti sono il {perc}, OK")
  elif 0.02<=perc and perc<=0.05:
    print(f"Gli scarti sono il {perc}, ATTENZIONE")
  else:
    print(f"Gli scarti sono il {perc}, FERMO")

  """Coem immaginato, sapevo che, sia i pezzi prodotti che quelli scartati sarebbero stati pezzi interi. al momento non ho le capacità per stamprare nel modo giusto l'errore.
    secondo i mio ragionamento con i numeri 0.02 e 0.05 stampa tranquillamente ATTENZIONE. ovviamente con str o float si blocca. Per quanto riguarda gli spazi, non ci sono problemi.
    """
"""Parte 1 — Primo contatto: input, variabili, aritmetica, condizioni
SCENARIO INDUSTRIALE

Un operatore digita i pezzi prodotti e i pezzi scartati di un turno.
Calcola pezzi buoni e percentuale di scarto, poi classifica il turno: OK
sotto il 2%, ATTENZIONE fino al 5%, FERMO oltre. Il caso 'zero pezzi
prodotti' va trattato prima del calcolo, non dopo l'errore.

VINCOLI
  Decidi e scrivi in un commento, prima di programmare, in quale classe
  cadono esattamente 2,0% e 5,0%. Niente try/except: qui si previene con
  un confronto, non si cattura.

RIUSCITO QUANDO
  Con 0 pezzi prodotti il programma stampa un messaggio sensato e non
  divide per zero; i due valori di confine finiscono nella classe che
  avevi dichiarato.

PERCHE' TI SERVE DOPO
  È il fattore qualità dell'OEE, il primo indicatore che ti chiederanno di
  calcolare in Operations and maintenance management.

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
  elif 0.02<perc and perc<=0.05:
    print(f"Gli scarti sono il {perc}, ATTENZIONE")
  else:
    print(f"Gli scarti sono il {perc}, FERMO")



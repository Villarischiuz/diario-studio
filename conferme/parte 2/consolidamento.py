"""Parte 2 — Condizioni composte e primi cicli
CONSOLIDAMENTO

Stampa il piano orario di un turno da 8 ore: per ogni ora, l'ora stessa e
i pezzi cumulati a ritmo costante, dove il ritmo lo chiedi all'utente. Un
solo while, nessuna riga scritta a mano.

VINCOLI
  Il numero di ore è una variabile in cima al programma. Nessuna print
  ripetuta fuori dal ciclo.

RIUSCITO QUANDO
  Escono esattamente 8 righe; portando le ore a 12 ne escono 12 senza
  toccare altro.

PERCHE' TI SERVE DOPO
  Produzione cumulata e ritmo sono il modo in cui si legge un turno in
  Process Plant Operations and Control.

PUOI USARE
  tutto della Parte 1, più condizioni annidate, and/or/not, while con
  contatore.

NON ANCORA
  funzioni, liste, stringhe manipolate, file.

COME VERIFICARE
  Nessun test automatico: questo esercizio non ha una firma fissa.
  Si verifica rileggendo il criterio di riuscita qui sopra e
  scrivendo l'esito nella card del diario.
"""

# --- il tuo lavoro comincia qui ---
ore= int(input("Ore per turno: "))
tot=0
counter=1
while ore>0:
  ritmo=float(input("Ritmo orario:"))
  tot+=ritmo
  print(f"Alla fine dell'ora {counter} sono stati prodotti {tot} pezzi.")
  ore-=1
  counter+=1

  
  
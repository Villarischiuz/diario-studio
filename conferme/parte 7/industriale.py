"""Parte 7 — Moduli, tempo, elaborazione dati
SCENARIO INDUSTRIALE

Assegna ogni misura al suo turno con `datetime`: turno 1 dalle 6 alle 14,
turno 2 dalle 14 alle 22, turno 3 dalle 22 alle 6. Genera i dati di prova
con `random` fissando il seed, così la prova è ripetibile.

VINCOLI
  Verifica esplicitamente le misure alle 05:59:59, alle 06:00:00 e a
  cavallo di mezzanotte. Dichiara a quale turno appartengono prima di
  eseguire.

RIUSCITO QUANDO
  Con lo stesso seed ottieni gli stessi dati, e i tre istanti di confine
  finiscono nei turni che avevi dichiarato.

PERCHE' TI SERVE DOPO
  La maggior parte degli errori sui dati d'impianto non è un errore di
  calcolo: è un errore di finestra temporale.

PUOI USARE
  tutto fino alla Parte 6, più i moduli della libreria standard (math,
  random, datetime), i moduli scritti da te, e le comprensioni di lista.

NON ANCORA
  classi, librerie esterne come pandas.

COME VERIFICARE
  Nessun test automatico: questo esercizio non ha una firma fissa.
  Si verifica rileggendo il criterio di riuscita qui sopra e
  scrivendo l'esito nella card del diario.
"""

# --- il tuo lavoro comincia qui ---

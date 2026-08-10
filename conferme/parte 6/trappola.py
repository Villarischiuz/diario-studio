"""Parte 6 — File, errori, ambito delle variabili
TRAPPOLA NOTA

Metti il try/except attorno all'intero ciclo invece che alla singola riga
e conta quante righe valide perdi. Poi restringilo e misura la differenza.
Infine sostituisci il contatore degli scarti con una variabile globale
modificata dentro una funzione e mostra perché il conteggio diventa
inaffidabile.

VINCOLI
  Numeri alla mano nei due casi, non impressioni.

RIUSCITO QUANDO
  Sai dire esattamente quante righe valide vengono perse dal try troppo
  largo e perché la variabile globale rende il risultato dipendente
  dall'ordine delle chiamate.

PERCHE' TI SERVE DOPO
  La granularità della gestione degli errori decide quanto dato sopravvive
  a un incidente.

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

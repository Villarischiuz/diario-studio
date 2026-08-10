"""Parte 8 — Classi e oggetti
CONSOLIDAMENTO

Modella `Misura` (valore, unità, istante) e `Sensore` (codice, unità
attesa, elenco delle misure). Un sensore rifiuta una misura la cui unità
non corrisponde alla propria. Aggiungi `__str__` che produce una riga di
report leggibile.

VINCOLI
  Il rifiuto è esplicito e dichiarato: decidi tu se sollevare un errore o
  restituire un esito, ma scrivi perché.

RIUSCITO QUANDO
  Un sensore in gradi non accetta una misura in bar, e stampare un sensore
  produce una riga che potresti incollare in un rapporto.

PERCHE' TI SERVE DOPO
  Un modello che accetta un'unità sbagliata è il modo più elegante di
  perdere una sonda spaziale.

PUOI USARE
  tutto fino alla Parte 7, più class, __init__, attributi, metodi e
  __str__.

NON ANCORA
  incapsulamento con proprietà, attributi di classe, ereditarietà.

COME VERIFICARE
  Nessun test automatico: questo esercizio non ha una firma fissa.
  Si verifica rileggendo il criterio di riuscita qui sopra e
  scrivendo l'esito nella card del diario.
"""

# --- il tuo lavoro comincia qui ---

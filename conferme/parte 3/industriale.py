"""Parte 3 — Cicli con condizione, stringhe, funzioni
SCENARIO INDUSTRIALE

Un sensore invia letture nel formato `M03;T;78.4` (macchina, grandezza,
valore). Scrivi `leggi_codice(codice)` che ne estrae le tre parti e
restituisce un valore sentinella dichiarato quando i campi non sono tre.

VINCOLI
  Senza `split`: usa `find`, indici e slicing. `split` arriva alla sezione
  4.6 e il punto dell'esercizio è capire che cosa farà al posto tuo.

RIUSCITO QUANDO
  Funziona con valori di lunghezza diversa (78.4 e 100.25) senza indici
  scritti a mano, e i codici malformati non producono un risultato
  apparentemente valido.

PERCHE' TI SERVE DOPO
  Prima o poi leggerai un protocollo di macchina che nessuna libreria
  conosce: quel giorno questa è l'unica tecnica che hai.

PUOI USARE
  tutto fino alla Parte 2, più while con sentinella, indici e slicing di
  stringhe, len, l'operatore in, def con parametri e return.

NON ANCORA
  liste, split, dizionari, file, try/except.

FIRMA ATTESA
  leggi_codice(codice) -> (macchina, grandezza, valore) oppure sentinella

COME VERIFICARE
  Scarica il test dalla card di questo esercizio (diario, tab MOOC),
  mettilo in questa cartella e lancia:

      python test_p3_industriale.py industriale.py
"""

# --- il tuo lavoro comincia qui ---

"""Parte 4 — Liste, iterazione definita, formattazione
CONSOLIDAMENTO

Ricostruisci senza guardare nulla quattro funzioni su una lista di misure:
`media`, `minimo`, `massimo` e `conta_fuori_soglia`. Ognuna con un for
esplicito. Solo dopo, confronta i tuoi risultati con `sum`, `min` e `max`.

VINCOLI
  Niente `sum`, `min`, `max` dentro le tue funzioni. Decidi e dichiara in
  un commento cosa restituiscono su una lista vuota, prima di scoprirlo
  per caso.

RIUSCITO QUANDO
  Su tre liste diverse — una normale, una con un solo elemento, una vuota
  — i tuoi risultati coincidono con i built-in o si comportano come avevi
  dichiarato.

PERCHE' TI SERVE DOPO
  Gli aggregati che userai in Optimization and Management of Energy
  Systems li devi saper rifare a mano, perché è così che ti accorgi quando
  una libreria ti sta rispondendo una sciocchezza.

PUOI USARE
  tutto fino alla Parte 3, più liste (creazione, indici, append, remove,
  len, slicing, sorted), for con range e su collezioni, f-string con
  larghezza e decimali, split e join, i metodi principali delle stringhe,
  e il debugger di VS Code della sezione 4.1.

NON ANCORA
  dizionari, tuple, file, try/except, moduli, classi.

FIRMA ATTESA
  media(misure) -> float · minimo(misure) -> float · massimo(misure) ->
  float · conta_fuori_soglia(misure, minima, massima) -> int

COME VERIFICARE
  Scarica il test dalla card di questo esercizio (diario, tab MOOC),
  mettilo in questa cartella e lancia:

      python test_p4_consolidamento.py consolidamento.py
"""

# --- il tuo lavoro comincia qui ---

"""Parte 9 — Riferimenti, incapsulamento, attributi di classe
CONSOLIDAMENTO

Rendi interni i dati di `Sensore` ed esponi solo ciò che serve davvero.
Una misura fuori dal fondo scala non deve poter entrare nell'oggetto, e
chi chiede le misure riceve una copia, non l'originale.

VINCOLI
  Dimostra con una prova che modificando ciò che il sensore restituisce,
  il sensore non cambia.

RIUSCITO QUANDO
  Non esiste un modo dall'esterno di mettere il sensore in uno stato
  impossibile senza toccarne il codice.

PERCHE' TI SERVE DOPO
  Un modello che non può entrare in uno stato impossibile ti risparmia
  metà dei controlli sparsi nel resto del programma.

PUOI USARE
  tutto fino alla Parte 8, più oggetti come attributi, incapsulamento,
  attributi di classe e ambito dei metodi.

NON ANCORA
  ereditarietà e librerie di analisi dati: arrivano dopo, fuori dal MOOC.

COME VERIFICARE
  Nessun test automatico: questo esercizio non ha una firma fissa.
  Si verifica rileggendo il criterio di riuscita qui sopra e
  scrivendo l'esito nella card del diario.
"""

# --- il tuo lavoro comincia qui ---

"""Parte 4 — Liste, iterazione definita, formattazione
SCENARIO INDUSTRIALE

Registro di turno: 24 campionamenti di temperatura in una lista. Produci
un rapporto a colonne allineate con f-string — numero del campione,
valore, scostamento dalla media, un marcatore per i fuori soglia — e in
fondo quanti campioni sono fuori soglia e in che percentuale. Soglia
minima e massima stanno in due variabili in cima al file.

VINCOLI
  Nessuna soglia scritta dentro il codice del ciclo. Le colonne si
  allineano con la larghezza dei campi f-string, non con spazi contati a
  mano.

RIUSCITO QUANDO
  Cambiando solo le due variabili di soglia cambia tutto il rapporto, e le
  colonne restano allineate anche quando un valore passa da due a tre
  cifre.

PERCHE' TI SERVE DOPO
  È la forma minima di un report di processo. L'allineamento non è
  estetica: un report che si legge male non viene letto, e un indicatore
  che nessuno legge non esiste.

PUOI USARE
  tutto fino alla Parte 3, più liste (creazione, indici, append, remove,
  len, slicing, sorted), for con range e su collezioni, f-string con
  larghezza e decimali, split e join, i metodi principali delle stringhe,
  e il debugger di VS Code della sezione 4.1.

NON ANCORA
  dizionari, tuple, file, try/except, moduli, classi.

COME VERIFICARE
  Nessun test automatico: questo esercizio non ha una firma fissa.
  Si verifica rileggendo il criterio di riuscita qui sopra e
  scrivendo l'esito nella card del diario.
"""

# --- il tuo lavoro comincia qui ---

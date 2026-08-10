"""Parte 2 — Condizioni composte e primi cicli
SCENARIO INDUSTRIALE

Sorveglianza a soglia doppia: leggi una temperatura alla volta finché
l'operatore scrive FINE. Segnala ALLARME se una lettura supera 85 °C,
oppure se due letture consecutive superano 75 °C.

VINCOLI
  Niente liste: la memoria delle letture precedenti sta in variabili di
  appoggio che aggiorni tu. Il conteggio dei consecutivi si azzera quando
  una lettura rientra.

RIUSCITO QUANDO
  Due superamenti separati da una lettura normale non fanno scattare
  l'allarme; due di fila sì. Provalo con almeno cinque sequenze diverse.

PERCHE' TI SERVE DOPO
  Il filtro anti-falso-allarme è la prima cosa che si aggiunge a una
  soglia in un impianto vero: senza, la sala controllo impara a ignorare
  gli allarmi.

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

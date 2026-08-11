"""Test dello Scenario industriale della Parte 7.

Uso:
    python test_p7_industriale.py                 # cerca soluzione.py
    python test_p7_industriale.py mio_file.py

Contratto verificato:
    turno(istante) -> 1, 2 o 3

La traccia non ti impone il nome della funzione, ma il test deve poterla
chiamare: assume `turno`. Se l'hai chiamata diversamente, rinominala -
oppure aggiungi in fondo al file una riga sola:  turno = tuo_nome

L'istante puoi passarlo come datetime o come time: il test prova prima
con datetime, e se la funzione non lo accetta riprova con time.

Cosa il test impone e cosa no.
I confini NON sono una tua scelta: la traccia li fissa. Turno 1 dalle 6
alle 14, turno 2 dalle 14 alle 22, turno 3 dalle 22 alle 6. Le 14:00 in
punto stanno nel turno 2, non nel turno 1 - l'ora di inizio appartiene
al turno che comincia. Il punto vero e' il turno 3, che scavalca la
mezzanotte: e' li' che si sbaglia, ed e' li' che il test insiste.
"""

import datetime
import inspect
import pathlib
import re
import sys

esiti = []


def prova(nome, ok, dettaglio=""):
    esiti.append(bool(ok))
    riga = ("OK   " if ok else "FAIL ") + nome
    if not ok and dettaglio:
        riga += "   -> " + dettaglio
    print(riga)


def carica(nome):
    import importlib.util

    percorso = pathlib.Path(nome)
    if not percorso.exists():
        print("File non trovato: " + str(percorso))
        print("Salva il tuo lavoro come soluzione.py, oppure passa il nome del file.")
        sys.exit(2)
    spec = importlib.util.spec_from_file_location("soluzione", percorso)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo, percorso


class Chiamante:
    """Chiama turno() adattandosi al tipo che la funzione accetta."""

    def __init__(self, funzione):
        self.funzione = funzione
        self.modo = None

    def __call__(self, ora, minuto, secondo, giorno=10):
        candidati = [
            ("datetime", datetime.datetime(2026, 8, giorno, ora, minuto, secondo)),
            ("time", datetime.time(ora, minuto, secondo)),
        ]
        if self.modo is not None:
            candidati = [c for c in candidati if c[0] == self.modo]
        ultimo = None
        for modo, valore in candidati:
            try:
                esito = self.funzione(valore)
            except Exception as errore:  # noqa: BLE001
                ultimo = errore
                continue
            self.modo = modo
            return esito
        raise ultimo if ultimo else RuntimeError("turno non richiamabile")


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo, percorso = carica(nome)

    prova("esiste turno", hasattr(modulo, "turno"),
          "rinominala turno, oppure aggiungi: turno = tuo_nome")
    if not hasattr(modulo, "turno"):
        print("\nSenza turno il resto del test non puo' girare.")
        sys.exit(1)

    chiama = Chiamante(modulo.turno)
    try:
        chiama(10, 0, 0)
    except Exception as errore:  # noqa: BLE001
        prova("turno accetta un datetime o un time", False,
              type(errore).__name__ + ": " + str(errore))
        print("\nIl test non riesce a chiamare turno. Il resto non puo' girare.")
        sys.exit(1)
    prova("turno accetta un datetime o un time", True)
    print("     il test la sta chiamando con un " + chiama.modo)

    # --- i tre istanti che la traccia impone di verificare ---
    casi_obbligatori = [
        ("05:59:59 -> turno 3 (la notte non e' ancora finita)", 5, 59, 59, 3),
        ("06:00:00 -> turno 1 (l'ora di inizio appartiene al turno che comincia)",
         6, 0, 0, 1),
        ("00:30:00 -> turno 3 (dopo la mezzanotte, ma sempre turno 3)", 0, 30, 0, 3),
    ]
    for etichetta, ora, minuto, secondo, atteso in casi_obbligatori:
        try:
            avuto = chiama(ora, minuto, secondo)
        except Exception as errore:  # noqa: BLE001
            prova(etichetta, False, type(errore).__name__ + ": " + str(errore))
            continue
        prova(etichetta, avuto == atteso, "ha restituito " + repr(avuto))

    # --- gli altri confini, che discendono dalle stesse regole ---
    altri = [
        (13, 59, 59, 1),
        (14, 0, 0, 2),
        (21, 59, 59, 2),
        (22, 0, 0, 3),
        (23, 30, 0, 3),
        (2, 0, 0, 3),
        (9, 15, 0, 1),
        (17, 45, 0, 2),
    ]
    for ora, minuto, secondo, atteso in altri:
        etichetta = ("%02d:%02d:%02d -> turno %d" % (ora, minuto, secondo, atteso))
        try:
            avuto = chiama(ora, minuto, secondo)
        except Exception as errore:  # noqa: BLE001
            prova(etichetta, False, type(errore).__name__ + ": " + str(errore))
            continue
        prova(etichetta, avuto == atteso, "ha restituito " + repr(avuto))

    # --- copertura: ogni ora del giorno finisce in un turno valido ---
    fuori = []
    for ora in range(24):
        try:
            esito = chiama(ora, 0, 0)
        except Exception:  # noqa: BLE001
            fuori.append((ora, "errore"))
            continue
        if esito not in (1, 2, 3):
            fuori.append((ora, esito))
    prova("ogni ora del giorno cade in un turno fra 1, 2 e 3",
          not fuori, repr(fuori))

    # --- il turno 3 scavalca la data: stessa ora, giorni diversi ---
    try:
        prova("l'ora conta, non il giorno: 23:00 del 10 e dell'11 danno lo stesso turno",
              chiama(23, 0, 0, giorno=10) == chiama(23, 0, 0, giorno=11))
    except Exception as errore:  # noqa: BLE001
        prova("l'ora conta, non il giorno", False, str(errore))

    # --- ripetibilita' dei dati di prova ---
    testo = percorso.read_text(encoding="utf-8", errors="replace")
    senza_commenti = re.sub(r"#.*", "", testo)
    prova("il seed di random e' fissato",
          re.search(r"\bseed\s*\(", senza_commenti) is not None,
          "senza seed fisso i dati cambiano a ogni esecuzione e la prova non e' ripetibile")

    print("\n--- quello che devi guardare tu ---")
    print("  Avevi dichiarato i tre turni PRIMA di eseguire. Coincidono con le righe")
    print("  qui sopra? Se una non coincide, il valore giusto non e' automaticamente")
    print("  quello del test: e' quello che discende dalla regola. Rileggila.")
    conta = [nome for nome in dir(modulo)
             if not nome.startswith("_") and callable(getattr(modulo, nome))
             and getattr(getattr(modulo, nome), "__module__", "") == "soluzione"]
    print("  Funzioni trovate nel tuo file: " + (", ".join(sorted(conta)) or "nessuna"))
    if hasattr(modulo, "turno"):
        try:
            print("  Firma: turno" + str(inspect.signature(modulo.turno)))
        except (TypeError, ValueError):
            pass

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

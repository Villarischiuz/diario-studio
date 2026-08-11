"""Test del Consolidamento della Parte 3.

Uso:
    python test_p3_consolidamento.py                 # cerca soluzione.py
    python test_p3_consolidamento.py mio_file.py

Contratto verificato:
    celsius_a_kelvin(c)        -> float
    classifica_temperatura(t)  -> str
    formatta_riga(...)         -> str

Il cuore dell'esercizio e' che nessuna delle tre funzioni stampi: il test
legge il sorgente di ciascuna e cerca print li' dentro.
Le soglie di classificazione le hai scelte tu: il test non le impone, verifica
che la classificazione sia coerente e ti mostra cosa decide sui confini.
"""

import importlib.util
import inspect
import math
import pathlib
import sys

esiti = []


def prova(nome, ok, dettaglio=""):
    esiti.append(bool(ok))
    riga = ("OK   " if ok else "FAIL ") + nome
    if not ok and dettaglio:
        riga += "   -> " + dettaglio
    print(riga)


def quasi(valore, atteso):
    if not isinstance(valore, (int, float)) or isinstance(valore, bool):
        return False
    return math.isclose(valore, atteso, rel_tol=1e-9, abs_tol=1e-6)


def carica(nome):
    percorso = pathlib.Path(nome)
    if not percorso.exists():
        print("File non trovato: " + str(percorso))
        print("Salva il tuo lavoro come soluzione.py, oppure passa il nome del file.")
        sys.exit(2)
    spec = importlib.util.spec_from_file_location("soluzione", percorso)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


def stampa_dentro(funzione):
    try:
        return "print(" in inspect.getsource(funzione)
    except OSError:
        return False


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)

    richieste = ("celsius_a_kelvin", "classifica_temperatura", "formatta_riga")
    for funzione in richieste:
        prova("esiste " + funzione, hasattr(modulo, funzione))
    if not all(hasattr(modulo, f) for f in richieste):
        print("\nMancano delle funzioni: il resto del test non puo' girare.")
        sys.exit(1)

    prova("celsius_a_kelvin(0) vale 273.15",
          quasi(modulo.celsius_a_kelvin(0), 273.15),
          repr(modulo.celsius_a_kelvin(0)))
    prova("celsius_a_kelvin(-273.15) vale 0",
          quasi(modulo.celsius_a_kelvin(-273.15), 0.0),
          repr(modulo.celsius_a_kelvin(-273.15)))
    prova("celsius_a_kelvin(100) vale 373.15",
          quasi(modulo.celsius_a_kelvin(100), 373.15),
          repr(modulo.celsius_a_kelvin(100)))

    for funzione in richieste:
        prova("dentro " + funzione + " non c'e' print",
              not stampa_dentro(getattr(modulo, funzione)),
              "il calcolo deve restituire, non stampare")

    basso = modulo.classifica_temperatura(20.0)
    alto = modulo.classifica_temperatura(120.0)
    prova("classifica_temperatura restituisce una stringa",
          isinstance(basso, str), repr(basso))
    prova("una temperatura normale e una altissima non danno la stessa classe",
          basso != alto, repr(basso) + " vs " + repr(alto))
    prova("la classificazione e' deterministica",
          modulo.classifica_temperatura(20.0) == basso)
    prova("due temperature altissime danno la stessa classe",
          modulo.classifica_temperatura(120.0)
          == modulo.classifica_temperatura(200.0))

    risultato = modulo.classifica_temperatura(76.0)
    prova("anche a 76 gradi la classe e' una stringa non vuota",
          isinstance(risultato, str) and risultato.strip() != "",
          repr(risultato))

    print("\n--- confini: il test mostra, non giudica ---")
    for valore in (74.9, 75.0, 75.1, 84.9, 85.0, 85.1):
        print("  classifica_temperatura(" + str(valore) + ") -> "
              + repr(modulo.classifica_temperatura(valore)))
    print("  Le soglie le hai scelte tu. Corrispondono a quello che avevi")
    print("  dichiarato? I valori uguali al limite finiscono dove volevi?")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

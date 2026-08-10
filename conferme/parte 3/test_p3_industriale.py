"""Test dello Scenario industriale della Parte 3.

Uso:
    python test_p3_industriale.py                 # cerca soluzione.py
    python test_p3_industriale.py mio_file.py

Contratto verificato:
    leggi_codice("M03;T;78.4") -> ("M03", "T", 78.4)
    leggi_codice(codice malformato) -> una sentinella, cioe' qualunque cosa
                                       che NON sia una tupla di tre elementi

L'esercizio ti lascia scegliere la sentinella: il test non impone quale sia,
verifica solo che sia distinguibile da un risultato valido e che sia sempre
la stessa. E controlla che tu non abbia usato split, che e' il punto.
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


def valida(risultato):
    if not isinstance(risultato, tuple) or len(risultato) != 3:
        return False
    macchina, grandezza, valore = risultato
    if not isinstance(macchina, str) or not isinstance(grandezza, str):
        return False
    return isinstance(valore, (int, float)) and not isinstance(valore, bool)


def carica(nome):
    percorso = pathlib.Path(nome)
    if not percorso.exists():
        print("File non trovato: " + str(percorso))
        print("Salva il tuo lavoro come soluzione.py, oppure passa il nome del file.")
        sys.exit(2)
    spec = importlib.util.spec_from_file_location("soluzione", percorso)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo, percorso.read_text(encoding="utf-8")


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo, sorgente = carica(nome)

    prova("esiste leggi_codice", hasattr(modulo, "leggi_codice"))
    if not hasattr(modulo, "leggi_codice"):
        print("\nManca leggi_codice: il resto del test non puo' girare.")
        sys.exit(1)
    leggi = modulo.leggi_codice

    risultato = leggi("M03;T;78.4")
    prova("M03;T;78.4 produce una tupla di tre elementi ben formata",
          valida(risultato), repr(risultato))
    if valida(risultato):
        prova("la macchina e' M03", risultato[0] == "M03", repr(risultato[0]))
        prova("la grandezza e' T", risultato[1] == "T", repr(risultato[1]))
        prova("il valore e' 78.4",
              math.isclose(risultato[2], 78.4, abs_tol=1e-9),
              repr(risultato[2]))

    lungo = leggi("M12;P;100.25")
    prova("funziona con un valore di lunghezza diversa", valida(lungo)
          and lungo[0] == "M12" and math.isclose(lungo[2], 100.25, abs_tol=1e-9),
          repr(lungo))

    intero = leggi("M01;T;80")
    prova("funziona con un valore senza decimali", valida(intero)
          and math.isclose(intero[2], 80.0, abs_tol=1e-9), repr(intero))

    malformati = ["", "M03", "M03;T", "M03;T;78.4;extra", ";;"]
    sentinelle = []
    for codice in malformati:
        try:
            esito = leggi(codice)
        except Exception as errore:
            esito = "ECCEZIONE " + type(errore).__name__
        sentinelle.append(esito)
        prova("il codice " + repr(codice) + " non produce un risultato valido",
              not valida(esito), repr(esito))

    eccezioni = [s for s in sentinelle
                 if isinstance(s, str) and s.startswith("ECCEZIONE ")]
    prova("nessun codice malformato fa esplodere la funzione", not eccezioni,
          "; ".join(eccezioni))

    coerenti = all(s == sentinelle[0] for s in sentinelle)
    prova("la sentinella e' sempre la stessa", coerenti,
          "restituisce cose diverse: " + repr(sentinelle))

    prova("niente split: l'esercizio chiede find, indici e slicing",
          "split(" not in sorgente, "trovato split(")

    try:
        prova("dentro leggi_codice non c'e' print",
              "print(" not in inspect.getsource(leggi),
              "la funzione deve restituire, non stampare")
    except OSError:
        pass

    print("\n--- la tua sentinella ---")
    print("  " + repr(sentinelle[0]))
    print("  E' quella che avevi dichiarato? Chi chiama la funzione riesce a")
    print("  distinguerla da una lettura valida senza indovinare?")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

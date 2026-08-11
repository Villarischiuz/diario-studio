"""Test del Consolidamento della Parte 5.

Uso:
    python test_p5_consolidamento.py                 # cerca soluzione.py
    python test_p5_consolidamento.py mio_file.py

Contratto verificato:
    riepilogo(dati) -> dict   {macchina: (minimo, media, massimo)}

Il cuore dell'esercizio e' che la funzione non tocchi il dizionario che
riceve: il test se ne fa una copia profonda prima della chiamata e la
riconfronta dopo. E' il controllo che l'esercizio ti chiede di non dare
per scontato.
I due casi limite - una macchina con una sola lettura, una macchina senza
letture - li hai decisi tu: il test non li impone, te li mostra.
"""

import copy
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


def tripla(valore):
    """Accetta tupla o lista di tre numeri: la forma esatta non e' il punto."""
    if not isinstance(valore, (tuple, list)) or len(valore) != 3:
        return None
    for x in valore:
        if not isinstance(x, (int, float)) or isinstance(x, bool):
            return None
    return tuple(valore)


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)

    prova("esiste riepilogo", hasattr(modulo, "riepilogo"))
    if not hasattr(modulo, "riepilogo"):
        print("\nManca riepilogo: il resto del test non puo' girare.")
        sys.exit(1)

    prova("dentro riepilogo non c'e' print",
          not stampa_dentro(modulo.riepilogo),
          "la funzione deve restituire, non stampare")

    dati = {
        "M01": [70.0, 80.0, 90.0],
        "M02": [12.5, 7.5],
        "M03": [42.0, 42.0, 42.0, 42.0],
    }
    prima = copy.deepcopy(dati)
    uscita = modulo.riepilogo(dati)

    prova("riepilogo restituisce un dizionario",
          isinstance(uscita, dict), repr(type(uscita).__name__))
    if not isinstance(uscita, dict):
        print("\nSenza un dizionario in uscita il resto non e' verificabile.")
        sys.exit(1)

    # --- il controllo centrale dell'esercizio ---
    prova("riepilogo NON modifica il dizionario ricevuto",
          dati == prima,
          "i dati di partenza sono cambiati: " + repr(dati))
    prova("il dizionario restituito non e' quello ricevuto",
          uscita is not dati,
          "hai restituito lo stesso oggetto invece di uno nuovo")

    prova("ci sono tutte e tre le macchine",
          set(uscita.keys()) == {"M01", "M02", "M03"},
          repr(sorted(uscita.keys())))

    t1 = tripla(uscita.get("M01"))
    prova("M01 ha una tripla di tre numeri", t1 is not None, repr(uscita.get("M01")))
    if t1 is not None:
        minimo, media, massimo = t1
        prova("M01 minimo vale 70", quasi(minimo, 70.0), repr(minimo))
        prova("M01 media vale 80", quasi(media, 80.0), repr(media))
        prova("M01 massimo vale 90", quasi(massimo, 90.0), repr(massimo))
        prova("M01 rispetta minimo <= media <= massimo",
              minimo <= media <= massimo,
              repr(t1))

    t2 = tripla(uscita.get("M02"))
    if t2 is not None:
        prova("M02 media vale 10 (non la media di tutto il turno)",
              quasi(t2[1], 10.0), repr(t2[1]))

    t3 = tripla(uscita.get("M03"))
    if t3 is not None:
        prova("M03, letture tutte uguali: minimo media massimo coincidono",
              quasi(t3[0], 42.0) and quasi(t3[1], 42.0) and quasi(t3[2], 42.0),
              repr(t3))

    prova("chiamata due volte sugli stessi dati da lo stesso risultato",
          modulo.riepilogo(copy.deepcopy(prima)) == uscita)

    print("\n--- casi limite: il test mostra, non giudica ---")
    print("  Li avevi dichiarati in un commento. Corrispondono?")

    una_sola = {"M09": [55.0]}
    controllo = copy.deepcopy(una_sola)
    try:
        print("  una sola lettura  {'M09': [55.0]} -> "
              + repr(modulo.riepilogo(una_sola)))
    except Exception as errore:
        print("  una sola lettura  -> solleva "
              + type(errore).__name__ + ": " + str(errore))
    if una_sola != controllo:
        print("  ATTENZIONE: anche qui il dizionario di partenza e' stato modificato.")

    nessuna = {"M09": []}
    controllo = copy.deepcopy(nessuna)
    try:
        print("  nessuna lettura   {'M09': []}    -> "
              + repr(modulo.riepilogo(nessuna)))
    except Exception as errore:
        print("  nessuna lettura   -> solleva "
              + type(errore).__name__ + ": " + str(errore))
        print("  Sollevare un errore e' una scelta legittima, se e' quella che")
        print("  avevi dichiarato. Se invece ti aspettavi un valore, non lo e'.")
    if nessuna != controllo:
        print("  ATTENZIONE: anche qui il dizionario di partenza e' stato modificato.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

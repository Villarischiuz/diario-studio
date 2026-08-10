"""Test del Consolidamento della Parte 4.

Uso:
    python test_p4_consolidamento.py                 # cerca soluzione.py
    python test_p4_consolidamento.py mio_file.py

Contratto verificato:
    media(misure)                                -> float
    minimo(misure)                               -> float
    massimo(misure)                              -> float
    conta_fuori_soglia(misure, minima, massima)  -> int

Sulla lista vuota il test non impone un risultato: registra cosa fa il tuo
codice e ti chiede di confrontarlo con quello che avevi dichiarato.
"""

import importlib.util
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
    return math.isclose(valore, atteso, rel_tol=1e-9, abs_tol=1e-9)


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

    richieste = ("media", "minimo", "massimo", "conta_fuori_soglia")
    for funzione in richieste:
        prova("esiste " + funzione, hasattr(modulo, funzione))
    if not all(hasattr(modulo, f) for f in richieste):
        print("\nMancano delle funzioni: il resto del test non puo' girare.")
        sys.exit(1)

    dati = [20.0, 22.5, 19.0, 25.5, 21.0]
    prova("media su cinque valori", quasi(modulo.media(dati), 21.6),
          repr(modulo.media(dati)))
    prova("minimo su cinque valori", quasi(modulo.minimo(dati), 19.0),
          repr(modulo.minimo(dati)))
    prova("massimo su cinque valori", quasi(modulo.massimo(dati), 25.5),
          repr(modulo.massimo(dati)))

    uno = [7.5]
    prova("media di un solo elemento", quasi(modulo.media(uno), 7.5))
    prova("minimo di un solo elemento", quasi(modulo.minimo(uno), 7.5))
    prova("massimo di un solo elemento", quasi(modulo.massimo(uno), 7.5))

    negativi = [-5.0, -1.0, -9.5]
    prova("minimo con valori negativi", quasi(modulo.minimo(negativi), -9.5),
          repr(modulo.minimo(negativi)))
    prova("massimo con valori negativi", quasi(modulo.massimo(negativi), -1.0),
          repr(modulo.massimo(negativi)))

    copia = list(dati)
    modulo.media(dati)
    modulo.minimo(dati)
    modulo.massimo(dati)
    prova("le funzioni non modificano la lista che ricevono", dati == copia,
          repr(dati))

    prova("nessun valore fuori soglia",
          modulo.conta_fuori_soglia(dati, 15.0, 30.0) == 0,
          repr(modulo.conta_fuori_soglia(dati, 15.0, 30.0)))
    prova("due valori fuori soglia",
          modulo.conta_fuori_soglia(dati, 20.0, 23.0) == 2,
          repr(modulo.conta_fuori_soglia(dati, 20.0, 23.0)))
    prova("tutti i valori fuori soglia",
          modulo.conta_fuori_soglia(dati, 100.0, 200.0) == len(dati),
          repr(modulo.conta_fuori_soglia(dati, 100.0, 200.0)))
    prova("i valori esattamente sulla soglia non contano come fuori",
          modulo.conta_fuori_soglia([20.0, 30.0], 20.0, 30.0) == 0,
          "vedi la nota in fondo")

    vietate = [v for v in ("sum(", "min(", "max(") if v in sorgente]
    prova("niente sum, min o max dentro il tuo file", not vietate,
          "trovate: " + ", ".join(vietate))
    prova("c'e' almeno un ciclo for esplicito", "for " in sorgente)

    print("\n--- lista vuota: comportamento registrato, non giudicato ---")
    for funzione in ("media", "minimo", "massimo"):
        try:
            esito = repr(getattr(modulo, funzione)([]))
        except Exception as errore:
            esito = "solleva " + type(errore).__name__ + ": " + str(errore)
        print("  " + funzione + "([]) -> " + esito)
    print("  Coincide con quello che avevi scritto nel commento?")
    print("  Se no, il lavoro e' li': non e' un dettaglio, e' una decisione.")

    print("\n--- nota sui valori esattamente sulla soglia ---")
    print("  Il test assume che minima e massima siano INCLUSE, cioe' dentro.")
    print("  Se avevi deciso il contrario, quel FAIL non e' un tuo errore:")
    print("  cambia il test oppure dichiara la scelta. Ma dichiarala.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

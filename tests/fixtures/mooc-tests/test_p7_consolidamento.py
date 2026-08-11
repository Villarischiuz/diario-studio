"""Test del Consolidamento della Parte 7.

Uso:
    python test_p7_consolidamento.py                  # cerca principale.py
    python test_p7_consolidamento.py mio_main.py

Il test si aspetta di trovare accanto a se':
    impianto.py     il modulo con lettura, validazione, aggregazione
    principale.py   il programma principale (o il nome che passi tu)

Cosa verifica e cosa no.
Il criterio vero di questo esercizio - 'chi apre solo il file principale
capisce cosa fa il programma' - e' di lettura, e nessun test lo puo'
giudicare. Il test controlla i due vincoli che invece sono meccanici:
il modulo non stampa e non chiede input, e il file principale resta corto.
La lunghezza non e' un voto: e' un indizio. Se sfora, guarda tu se cio'
che e' rimasto nel principale racconta il processo o lo nasconde.
"""

import importlib.util
import io
import pathlib
import re
import sys

esiti = []

SOGLIA_RIGHE_PRINCIPALE = 25


def prova(nome, ok, dettaglio=""):
    esiti.append(bool(ok))
    riga = ("OK   " if ok else "FAIL ") + nome
    if not ok and dettaglio:
        riga += "   -> " + dettaglio
    print(riga)


def sorgente(percorso):
    return percorso.read_text(encoding="utf-8", errors="replace")


def righe_di_codice(testo):
    """Righe che non sono vuote e non sono commenti puri."""
    conteggio = 0
    for riga in testo.splitlines():
        pulita = riga.strip()
        if pulita and not pulita.startswith("#"):
            conteggio += 1
    return conteggio


def usa(testo, nome):
    """Cerca una chiamata a `nome(` fuori dalle stringhe piu' ovvie."""
    senza_commenti = re.sub(r"#.*", "", testo)
    return re.search(r"\b" + nome + r"\s*\(", senza_commenti) is not None


def main():
    nome_principale = sys.argv[1] if len(sys.argv) > 1 else "principale.py"
    qui = pathlib.Path(".")
    modulo_path = qui / "impianto.py"
    principale_path = qui / nome_principale

    prova("esiste impianto.py", modulo_path.exists(),
          "il modulo va chiamato esattamente impianto.py")
    if not modulo_path.exists():
        print("\nSenza il modulo il resto del test non puo' girare.")
        sys.exit(1)

    testo_modulo = sorgente(modulo_path)

    # --- i due vincoli meccanici dell'esercizio ---
    prova("impianto.py non contiene print", not usa(testo_modulo, "print"),
          "il modulo calcola, non racconta: il print resta nel principale")
    prova("impianto.py non contiene input", not usa(testo_modulo, "input"),
          "chiedere dati all'utente e' compito del programma principale")

    # importarlo non deve produrre output: intercetta print a livello di modulo
    vecchio = sys.stdout
    catturato = io.StringIO()
    sys.stdout = catturato
    try:
        spec = importlib.util.spec_from_file_location("impianto", modulo_path)
        modulo = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(modulo)
        errore_import = None
    except Exception as errore:  # noqa: BLE001 - vogliamo il messaggio, non il tipo
        modulo = None
        errore_import = type(errore).__name__ + ": " + str(errore)
    finally:
        sys.stdout = vecchio

    prova("impianto.py si importa senza errori", errore_import is None,
          errore_import or "")
    prova("importare impianto.py non stampa niente",
          catturato.getvalue() == "",
          "ha stampato: " + repr(catturato.getvalue()[:120]))

    if modulo is not None:
        funzioni = [
            nome for nome in dir(modulo)
            if not nome.startswith("_") and callable(getattr(modulo, nome))
            and getattr(getattr(modulo, nome), "__module__", "") == "impianto"
        ]
        prova("impianto.py definisce almeno tre funzioni sue",
              len(funzioni) >= 3,
              "trovate: " + (", ".join(sorted(funzioni)) or "nessuna"))
        print("     funzioni del modulo: " + (", ".join(sorted(funzioni)) or "nessuna"))

    # --- il file principale ---
    if not principale_path.exists():
        print("\nNon trovo " + nome_principale + ": salta i controlli sul principale.")
        print("Passa il nome giusto:  python test_p7_consolidamento.py mio_main.py")
    else:
        testo_principale = sorgente(principale_path)
        prova("il principale importa impianto",
              re.search(r"^\s*(import\s+impianto|from\s+impianto\s+import)",
                        testo_principale, re.M) is not None,
              "il principale deve usare il modulo, non riscriverne il contenuto")
        n = righe_di_codice(testo_principale)
        prova("il principale resta corto (<= " + str(SOGLIA_RIGHE_PRINCIPALE)
              + " righe di codice)",
              n <= SOGLIA_RIGHE_PRINCIPALE,
              str(n) + " righe: e' rimasta logica che apparteneva al modulo?")
        prova("il principale, lui si', stampa qualcosa",
              usa(testo_principale, "print"),
              "presentare i risultati e' compito suo")

    print("\n--- quello che il test non puo' dirti ---")
    print("  Apri principale.py e leggilo come se non l'avessi scritto tu.")
    print("  Le sue righe, una dopo l'altra, raccontano leggi-valida-aggrega-presenta?")
    print("  Se per capire cosa fa devi aprire impianto.py, il taglio non e' finito.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

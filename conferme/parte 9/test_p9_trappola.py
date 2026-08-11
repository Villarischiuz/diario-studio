"""Test della Trappola nota della Parte 9.

Uso:
    python test_p9_trappola.py                 # cerca soluzione.py
    python test_p9_trappola.py mio_file.py

Questo test verifica la VERSIONE CORRETTA.
Il vincolo che rende l'esercizio difficile: la correzione deve stare
DENTRO la classe. 'Chi la usa deve ricordarsi di passare una copia' non
e' una soluzione, e' una nota che qualcuno prima o poi non leggera'.
Per questo il test usa la classe nel modo piu' ingenuo possibile - passa
la stessa lista a due linee, senza copiarla - e pretende che vada bene
lo stesso. Se per non rompersi la tua classe ha bisogno che chi chiama
si comporti bene, qui fallisce, ed e' giusto cosi'.

La prova piu' severa e' l'ultima: modificare la lista ORIGINALE dopo
aver costruito le linee. Se la linea cambia, non hai copiato niente,
hai solo tenuto un riferimento.
"""

import inspect
import pathlib
import sys

esiti = []

NOMI_MACCHINE = ("macchine", "machines", "elenco", "lista", "impianti",
                 "unita", "componenti")
VERBI_AGGIUNTA = ("aggiung", "add", "registra", "inserisci", "monta",
                  "collega", "installa")


def prova(nome, ok, dettaglio=""):
    esiti.append(bool(ok))
    riga = ("OK   " if ok else "FAIL ") + nome
    if not ok and dettaglio:
        riga += "   -> " + dettaglio
    print(riga)


def nota(testo):
    print("     " + testo)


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
    return modulo


def costruisci(Classe, nome_linea, macchine):
    tentativi = [
        ((nome_linea, macchine), {}),
        ((), {"nome": nome_linea, "macchine": macchine}),
        ((), {"codice": nome_linea, "macchine": macchine}),
        ((macchine,), {}),
        ((), {"macchine": macchine}),
    ]
    ultimo = None
    for args, kwargs in tentativi:
        try:
            return Classe(*args, **kwargs), (args, kwargs)
        except Exception as errore:  # noqa: BLE001
            ultimo = errore
    raise ultimo


def elenco(linea):
    """Legge le macchine della linea per la via pubblica."""
    for nome in NOMI_MACCHINE:
        if not hasattr(linea, nome):
            continue
        attributo = getattr(linea, nome)
        if callable(attributo):
            try:
                valore = attributo()
            except Exception:  # noqa: BLE001
                continue
            if isinstance(valore, (list, tuple)):
                return nome + "()", list(valore)
        elif isinstance(attributo, (list, tuple)):
            return nome, list(attributo)
    for nome in dir(linea):
        if nome.startswith("_"):
            continue
        valore = getattr(linea, nome, None)
        if isinstance(valore, (list, tuple)):
            return nome, list(valore)
    return None, None


def metodo_aggiunta(oggetto):
    candidati = [n for n in dir(oggetto)
                 if not n.startswith("_") and callable(getattr(oggetto, n, None))
                 and any(v in n.lower() for v in VERBI_AGGIUNTA)]
    candidati.sort(key=len)
    return candidati[0] if candidati else None


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)

    Linea = getattr(modulo, "Linea", None)
    prova("esiste la classe Linea", inspect.isclass(Linea))
    if not inspect.isclass(Linea):
        print("\nSenza Linea il resto del test non puo' girare.")
        sys.exit(1)

    condivisa = ["M01", "M02"]
    try:
        una, forma = costruisci(Linea, "L-A", condivisa)
        due, _ = costruisci(Linea, "L-B", condivisa)
    except Exception as errore:  # noqa: BLE001
        prova("il test riesce a creare due linee dalla stessa lista", False,
              type(errore).__name__ + ": " + str(errore))
        nota("firma: Linea"
             + str(inspect.signature(Linea.__init__)).replace("(self, ", "("))
        print("\nSenza poter creare due linee il resto non puo' girare.")
        sys.exit(1)
    prova("il test riesce a creare due linee dalla stessa lista", True)
    nota("costruite con " + repr(forma[0]) + " " + repr(forma[1]))
    nota("NOTA: la stessa lista, di proposito, senza copiarla")

    etichetta, macchine_una = elenco(una)
    prova("si possono rileggere le macchine di una linea", etichetta is not None,
          "nessun attributo o metodo fra: " + ", ".join(NOMI_MACCHINE[:4]))
    if etichetta is None:
        print("\nSenza una via di lettura il resto non e' verificabile.")
        sys.exit(1)
    nota("le macchine si rileggono con: " + etichetta)
    _, macchine_due = elenco(due)
    prova("entrambe le linee partono con le stesse due macchine",
          len(macchine_una) == 2 and len(macchine_due) == 2,
          "A=" + repr(macchine_una) + " B=" + repr(macchine_due))

    # --- prova 1: aggiungere a una linea non tocca l'altra ---
    aggiungi = metodo_aggiunta(una)
    if aggiungi is not None:
        nota("il test sta usando il metodo: " + aggiungi)
        try:
            getattr(una, aggiungi)("M99")
            _, dopo_una = elenco(una)
            _, dopo_due = elenco(due)
            prova("aggiungere una macchina alla linea A non la fa comparire in B",
                  len(dopo_due) == 2,
                  "B ora ha " + repr(dopo_due) + ": le due linee condividono la lista")
            prova("la macchina aggiunta compare pero' in A", len(dopo_una) == 3,
                  "A ha " + repr(dopo_una))
        except Exception as errore:  # noqa: BLE001
            prova("aggiungere una macchina alla linea A non la fa comparire in B",
                  False, type(errore).__name__ + ": " + str(errore))
    else:
        nota("nessun metodo di aggiunta trovato: salto la prova con il metodo")

    # --- prova 2: la lista che la linea restituisce non e' quella viva ---
    _, prima = elenco(una)
    quante = len(prima)
    if etichetta.endswith("()"):
        restituita = getattr(una, etichetta[:-2])()
    else:
        restituita = getattr(una, etichetta)
    if isinstance(restituita, list):
        restituita.append("M_INTRUSA")
        _, dopo = elenco(una)
        prova("modificare la lista restituita dalla linea non cambia la linea",
              len(dopo) == quante,
              "la linea ora ha " + repr(dopo) + ": restituisci la lista viva")
        try:
            restituita.remove("M_INTRUSA")
        except ValueError:
            pass
    else:
        prova("modificare la lista restituita dalla linea non cambia la linea", True)
        nota("restituisci una tupla: immodificabile, va bene uguale")

    # --- prova 3, la piu' severa: modificare la lista ORIGINALE ---
    _, prima_a = elenco(una)
    _, prima_b = elenco(due)
    condivisa.append("M_AGGIUNTA_DA_FUORI")
    _, dopo_a = elenco(una)
    _, dopo_b = elenco(due)
    prova("modificare la lista originale DOPO la costruzione non cambia le linee",
          len(dopo_a) == len(prima_a) and len(dopo_b) == len(prima_b),
          "A: " + str(len(prima_a)) + " -> " + str(len(dopo_a))
          + ", B: " + str(len(prima_b)) + " -> " + str(len(dopo_b))
          + " - la classe ha tenuto un riferimento invece di copiare")

    print("\n--- il criterio dell'esercizio ---")
    print("  La correzione doveva stare dentro la classe. Il test ha usato la")
    print("  tua Linea nel modo piu' ingenuo: stessa lista, nessuna copia da")
    print("  parte di chi chiama. Se e' andata bene, la classe si difende da")
    print("  sola - che era il punto.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

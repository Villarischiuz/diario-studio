"""Test della Trappola nota della Parte 8.

Uso:
    python test_p8_trappola.py                 # cerca soluzione.py
    python test_p8_trappola.py mio_file.py

Questo test verifica la VERSIONE CORRETTA, non quella rotta.
La versione rotta l'hai gia' eseguita e osservata: era quello il compito.
Qui si controlla che la correzione tenga davvero, e che tenga per il motivo
giusto invece che per caso.

Il difetto, in una riga: il valore di default di un parametro viene
creato UNA VOLTA SOLA, quando Python legge la riga del def - non a ogni
chiamata. Quella lista quindi e' una sola, condivisa da tutti i sensori
costruiti senza passarne una.
"""

import inspect
import pathlib
import sys

esiti = []

VERBI_AGGIUNTA = ("aggiung", "add", "registra", "inserisci", "accetta",
                  "ricevi", "acquisisci", "raccogli", "append")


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


def metodo_aggiunta(oggetto):
    candidati = []
    for nome in dir(oggetto):
        if nome.startswith("_") or not callable(getattr(oggetto, nome, None)):
            continue
        minuscolo = nome.lower()
        if any(minuscolo.startswith(v) or v in minuscolo for v in VERBI_AGGIUNTA):
            candidati.append(nome)
    candidati.sort(key=len)
    return candidati[0] if candidati else None


def contenitore(sensore):
    for nome in dir(sensore):
        if nome.startswith("__"):
            continue
        valore = getattr(sensore, nome, None)
        if isinstance(valore, list):
            return nome
    return None


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)

    prova("esiste la classe Sensore", inspect.isclass(getattr(modulo, "Sensore", None)))
    if not inspect.isclass(getattr(modulo, "Sensore", None)):
        print("\nSenza Sensore il resto del test non puo' girare.")
        sys.exit(1)
    Sensore = modulo.Sensore

    # --- il difetto letto nella firma, prima ancora di eseguire ---
    firma = inspect.signature(Sensore.__init__)
    mutabili = []
    for nome_p, p in firma.parameters.items():
        if p.default is inspect.Parameter.empty:
            continue
        if isinstance(p.default, (list, dict, set)):
            mutabili.append(nome_p + "=" + repr(p.default))
    prova("nessun parametro ha un valore di default mutabile",
          not mutabili,
          "ancora presente: " + ", ".join(mutabili))
    nota("firma: Sensore" + str(firma).replace("(self, ", "(").replace("(self)", "()"))

    # --- la prova che conta: due sensori costruiti senza passare la lista ---
    try:
        uno = Sensore("S-01")
        due = Sensore("S-02")
        costruiti = True
    except TypeError:
        try:
            uno = Sensore("S-01", None)
            due = Sensore("S-02", None)
            costruiti = True
            nota("costruiti passando None esplicitamente")
        except Exception as errore:  # noqa: BLE001
            prova("si possono creare due Sensore senza passare le misure", False,
                  type(errore).__name__ + ": " + str(errore))
            costruiti = False
    if not costruiti:
        print("\nIl test non riesce a costruire due sensori: il resto non puo' girare.")
        sys.exit(1)
    prova("si possono creare due Sensore senza passare le misure", True)

    attributo = contenitore(uno)
    prova("il sensore tiene le misure in una lista", attributo is not None,
          "nessun attributo di tipo list trovato")
    if attributo is None:
        print("\nSenza trovare la lista il resto non e' verificabile.")
        sys.exit(1)
    nota("le misure stanno in: " + attributo)

    lista_uno = getattr(uno, attributo)
    lista_due = getattr(due, attributo)
    prova("i due sensori partono entrambi vuoti",
          len(lista_uno) == 0 and len(lista_due) == 0,
          "uno=" + repr(lista_uno) + " due=" + repr(lista_due))
    prova("le due liste NON sono lo stesso oggetto",
          lista_uno is not lista_due,
          "id uguale (" + str(id(lista_uno)) + "): e' ancora la lista condivisa")

    # --- si aggiunge a uno solo ---
    aggiungi = metodo_aggiunta(uno)
    if aggiungi is not None:
        nota("il test sta usando il metodo: " + aggiungi)
        try:
            getattr(uno, aggiungi)(42.0)
        except Exception as errore:  # noqa: BLE001
            nota("il metodo ha rifiutato 42.0 (" + type(errore).__name__
                 + "): aggiungo direttamente alla lista")
            getattr(uno, attributo).append(42.0)
    else:
        nota("nessun metodo di aggiunta trovato: aggiungo direttamente alla lista")
        getattr(uno, attributo).append(42.0)

    prova("il primo sensore ora ha una misura",
          len(getattr(uno, attributo)) == 1,
          repr(getattr(uno, attributo)))
    prova("il SECONDO sensore e' rimasto vuoto",
          len(getattr(due, attributo)) == 0,
          "ha " + repr(getattr(due, attributo))
          + ": la lista e' ancora condivisa fra le istanze")

    # --- e un terzo, creato dopo, non deve ereditare niente ---
    try:
        tre = Sensore("S-03")
    except TypeError:
        tre = Sensore("S-03", None)
    prova("un sensore creato DOPO nasce comunque vuoto",
          len(getattr(tre, attributo)) == 0,
          "nasce con " + repr(getattr(tre, attributo))
          + ": il default e' stato creato una volta sola e si porta dietro tutto")

    print("\n--- la domanda a cui devi saper rispondere ---")
    print("  In quale momento esatto viene creata la lista di default?")
    print("  Non quando crei un sensore: quando Python legge la riga del def.")
    print("  Una volta sola, all'importazione del file. Per questo era una sola")
    print("  per tutti gli oggetti. Se sai dire questo, l'esercizio e' finito.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

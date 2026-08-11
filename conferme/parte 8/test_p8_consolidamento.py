"""Test del Consolidamento della Parte 8.

Uso:
    python test_p8_consolidamento.py                 # cerca soluzione.py
    python test_p8_consolidamento.py mio_file.py

Contratto verificato:
    Misura   con valore, unita' di misura, istante
    Sensore  con codice, unita' attesa, misure raccolte
    Sensore.__str__  -> una riga incollabile in un rapporto

Come fa il test a chiamare il tuo codice senza importi un design.
I nomi dei parametri li cerca per sinonimo (valore/value, unita/um/unit,
istante/quando/timestamp, codice/nome/id): se non li riconosce, ripiega
sull'ordine in cui la traccia li elenca. Il metodo che aggiunge una misura
lo cerca fra i nomi che cominciano per aggiung/add/registra/inserisci/
accetta/ricevi. Se il test non trova qualcosa te lo dice invece di
fingere che sia colpa tua.

La scelta libera che il test NON giudica.
Come avvenga il rifiuto di un'unita' sbagliata l'hai deciso tu: sollevare
un errore, oppure restituire un esito. Il test accetta entrambe. Quello
che NON accetta e' che la misura sbagliata entri lo stesso nel sensore:
quello non e' un rifiuto, e' un rifiuto dichiarato e non fatto.
"""

import datetime
import inspect
import pathlib
import sys

esiti = []

SINONIMI = {
    "valore": ("valore", "value", "val", "misura", "lettura", "temperatura"),
    "unita": ("unita", "unità", "um", "unit", "unita_di_misura", "unitadimisura",
              "unita_misura", "misura_unita"),
    "istante": ("istante", "quando", "timestamp", "ora", "momento", "tempo",
                "data", "datetime"),
    "codice": ("codice", "code", "nome", "name", "id", "identificativo", "sigla"),
    "misure": ("misure", "letture", "dati", "measures", "valori", "elenco"),
}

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


def parametri(classe):
    try:
        firma = inspect.signature(classe.__init__)
    except (TypeError, ValueError):
        return []
    return [p for nome, p in firma.parameters.items()
            if nome != "self" and p.kind in (p.POSITIONAL_OR_KEYWORD, p.KEYWORD_ONLY)]


def riconosci(nome_parametro):
    pulito = nome_parametro.strip().lower().lstrip("_")
    for ruolo, alias in SINONIMI.items():
        if pulito in alias:
            return ruolo
    return None


def costruisci(classe, ruoli, ordine_traccia):
    """Istanzia `classe` assegnando i valori di `ruoli` ai suoi parametri.

    Prima prova per nome; i parametri non riconosciuti li riempie con
    l'ordine in cui la traccia elenca gli attributi.
    """
    params = parametri(classe)
    kwargs, avanzo = {}, list(ordine_traccia)
    for p in params:
        ruolo = riconosci(p.name)
        if ruolo is not None and ruolo in ruoli:
            kwargs[p.name] = ruoli[ruolo]
            if ruolo in avanzo:
                avanzo.remove(ruolo)
    mancanti = [p for p in params
                if p.name not in kwargs and p.default is inspect.Parameter.empty]
    for p in mancanti:
        if avanzo:
            kwargs[p.name] = ruoli[avanzo.pop(0)]
    return classe(**kwargs)


def metodo_aggiunta(oggetto):
    candidati = []
    for nome in dir(oggetto):
        if nome.startswith("_"):
            continue
        if not callable(getattr(oggetto, nome, None)):
            continue
        minuscolo = nome.lower()
        if any(minuscolo.startswith(v) or v in minuscolo for v in VERBI_AGGIUNTA):
            candidati.append(nome)
    candidati.sort(key=len)
    return candidati[0] if candidati else None


def elenco_misure(sensore):
    """Trova l'attributo che contiene le misure raccolte."""
    for nome in dir(sensore):
        if nome.startswith("__"):
            continue
        valore = getattr(sensore, nome, None)
        if isinstance(valore, (list, tuple)):
            return nome, list(valore)
    return None, None


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)

    for classe in ("Misura", "Sensore"):
        prova("esiste la classe " + classe,
              inspect.isclass(getattr(modulo, classe, None)))
    if not all(inspect.isclass(getattr(modulo, c, None))
               for c in ("Misura", "Sensore")):
        print("\nMancano delle classi: il resto del test non puo' girare.")
        sys.exit(1)

    Misura, Sensore = modulo.Misura, modulo.Sensore
    quando = datetime.datetime(2026, 8, 11, 9, 30, 0)

    try:
        buona = costruisci(Misura, {"valore": 71.5, "unita": "C", "istante": quando},
                           ["valore", "unita", "istante"])
        cattiva = costruisci(Misura, {"valore": 3.2, "unita": "bar", "istante": quando},
                             ["valore", "unita", "istante"])
    except Exception as errore:  # noqa: BLE001
        prova("il test riesce a creare due Misura", False,
              type(errore).__name__ + ": " + str(errore))
        nota("firma trovata: Misura" + str(inspect.signature(Misura.__init__)))
        nota("rinomina i parametri, oppure elencali come fa la traccia:")
        nota("valore, unita, istante")
        print("\nSenza poter creare una Misura il resto non puo' girare.")
        sys.exit(1)
    prova("il test riesce a creare due Misura", True)

    try:
        sensore = costruisci(Sensore, {"codice": "S-01", "unita": "C", "misure": []},
                             ["codice", "unita", "misure"])
    except Exception as errore:  # noqa: BLE001
        prova("il test riesce a creare un Sensore", False,
              type(errore).__name__ + ": " + str(errore))
        nota("firma trovata: Sensore" + str(inspect.signature(Sensore.__init__)))
        print("\nSenza poter creare un Sensore il resto non puo' girare.")
        sys.exit(1)
    prova("il test riesce a creare un Sensore", True)

    aggiungi = metodo_aggiunta(sensore)
    prova("il Sensore ha un metodo per aggiungere una misura",
          aggiungi is not None,
          "nessun metodo con un nome tipo aggiungi/registra/accetta")
    if aggiungi is None:
        print("\nSenza quel metodo il cuore dell'esercizio non e' verificabile.")
        sys.exit(1)
    nota("il test sta usando il metodo: " + aggiungi)

    # --- l'unita' giusta entra ---
    _, prima = elenco_misure(sensore)
    try:
        getattr(sensore, aggiungi)(buona)
        errore_buona = None
    except Exception as errore:  # noqa: BLE001
        errore_buona = type(errore).__name__ + ": " + str(errore)
    attributo, dopo = elenco_misure(sensore)
    prova("una misura nell'unita' attesa viene accettata",
          errore_buona is None and dopo is not None
          and len(dopo) == len(prima or []) + 1,
          errore_buona or ("l'elenco e' passato da " + str(len(prima or []))
                           + " a " + str(len(dopo or []))))
    if attributo:
        nota("le misure raccolte stanno in: " + attributo)

    # --- l'unita' sbagliata NON entra: come lo dici lo decidi tu ---
    _, prima2 = elenco_misure(sensore)
    solleva = False
    try:
        esito = getattr(sensore, aggiungi)(cattiva)
    except Exception as errore:  # noqa: BLE001
        solleva = True
        esito = type(errore).__name__
    _, dopo2 = elenco_misure(sensore)
    entrata = dopo2 is not None and len(dopo2) > len(prima2 or [])
    prova("una misura in bar NON entra in un sensore in gradi",
          not entrata,
          "la misura sbagliata e' entrata lo stesso: il rifiuto e' dichiarato "
          "ma non fatto")
    if entrata:
        nota("qui non si tratta di come lo dici: la misura e' entrata.")
        nota("il controllo c'e' ma non interrompe l'inserimento.")
    elif solleva:
        nota("il tuo rifiuto: sollevi " + str(esito) + " - scelta legittima")
    else:
        nota("il tuo rifiuto: nessun errore, restituisci " + repr(esito))
        nota("legittimo, purche' chi chiama possa accorgersene: quel valore")
        nota("e' distinguibile da un successo?")

    # --- __str__ ---
    ha_str = "__str__" in vars(Sensore)
    prova("Sensore definisce un suo __str__", ha_str,
          "senza, stampare il sensore da' <...object at 0x...>")
    if ha_str:
        riga = str(sensore)
        prova("__str__ restituisce una stringa non vuota",
              isinstance(riga, str) and riga.strip() != "", repr(riga))
        prova("__str__ non e' la rappresentazione di default",
              "object at 0x" not in riga, repr(riga))
        prova("la riga di report contiene il codice del sensore",
              "S-01" in riga,
              "senza il codice, in un rapporto non sai di quale sensore parli: "
              + repr(riga))
        prova("la riga di report sta su una riga sola",
              "\n" not in riga.strip(),
              "va incollata in un rapporto: " + repr(riga))
        print("\n--- la tua riga di report, guardala tu ---")
        print("  " + riga)
        print("  La incolleresti in un rapporto senza riscriverla?")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

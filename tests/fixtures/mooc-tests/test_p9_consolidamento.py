"""Test del Consolidamento della Parte 9.

Uso:
    python test_p9_consolidamento.py                 # cerca soluzione.py
    python test_p9_consolidamento.py mio_file.py

Contratto verificato:
    Sensore con dati interni e fondo scala
    1) una misura fuori fondo scala non entra per nessuna via dall'esterno
    2) chi chiede le misure riceve una COPIA, non la lista viva

Il test costruisce il sensore provando le forme piu' plausibili
(codice, minimo, massimo). Se non ci riesce te lo dice e si ferma,
invece di darti FAIL su cose che non ha potuto misurare.

Una premessa onesta: in Python non esiste il privato vero. Anche un
attributo con due underscore resta raggiungibile scrivendo il nome
storpiato. Il criterio dell'esercizio non e' quindi 'inviolabile', e'
'nessun uso ragionevole dell'interfaccia porta a uno stato impossibile'.
Il test verifica quello: le vie normali - il metodo di aggiunta, e la
lista che il sensore ti restituisce.
"""

import inspect
import pathlib
import sys

esiti = []

VERBI_AGGIUNTA = ("aggiung", "add", "registra", "inserisci", "accetta",
                  "ricevi", "acquisisci", "raccogli")
NOMI_LETTURA = ("misure", "letture", "dati", "valori", "elenco", "storico",
                "get_misure", "leggi_misure", "tutte")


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


def costruisci(Classe):
    tentativi = [
        (("S-01", 0.0, 100.0), {}),
        ((), {"codice": "S-01", "minimo": 0.0, "massimo": 100.0}),
        ((), {"codice": "S-01", "fondo_scala_min": 0.0, "fondo_scala_max": 100.0}),
        ((), {"codice": "S-01", "min_scala": 0.0, "max_scala": 100.0}),
        (("S-01", (0.0, 100.0)), {}),
        (("S-01",), {}),
    ]
    ultimo = None
    for args, kwargs in tentativi:
        try:
            return Classe(*args, **kwargs), (args, kwargs)
        except Exception as errore:  # noqa: BLE001
            ultimo = errore
    raise ultimo


def metodo_aggiunta(oggetto):
    candidati = [n for n in dir(oggetto)
                 if not n.startswith("_") and callable(getattr(oggetto, n, None))
                 and any(v in n.lower() for v in VERBI_AGGIUNTA)]
    candidati.sort(key=len)
    return candidati[0] if candidati else None


def leggi_misure(sensore):
    """Restituisce (come_si_chiama, lista) usando la via pubblica."""
    for nome in NOMI_LETTURA:
        if not hasattr(sensore, nome):
            continue
        attributo = getattr(sensore, nome)
        if callable(attributo):
            try:
                valore = attributo()
            except Exception:  # noqa: BLE001
                continue
            if isinstance(valore, (list, tuple)):
                return nome + "()", valore
        elif isinstance(attributo, (list, tuple)):
            return nome, attributo
    return None, None


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)

    Sensore = getattr(modulo, "Sensore", None)
    prova("esiste la classe Sensore", inspect.isclass(Sensore))
    if not inspect.isclass(Sensore):
        print("\nSenza Sensore il resto del test non puo' girare.")
        sys.exit(1)

    try:
        sensore, forma = costruisci(Sensore)
    except Exception as errore:  # noqa: BLE001
        prova("il test riesce a creare un Sensore con fondo scala 0-100", False,
              type(errore).__name__ + ": " + str(errore))
        nota("firma: Sensore"
             + str(inspect.signature(Sensore.__init__)).replace("(self, ", "("))
        nota("il test prova (codice, minimo, massimo): adatta i nomi o l'ordine")
        print("\nSenza poter creare un Sensore il resto non puo' girare.")
        sys.exit(1)
    prova("il test riesce a creare un Sensore con fondo scala 0-100", True)
    nota("costruito con " + repr(forma[0]) + " " + repr(forma[1]))

    aggiungi = metodo_aggiunta(sensore)
    prova("il Sensore ha un metodo per aggiungere una misura", aggiungi is not None,
          "nessun metodo con un nome tipo aggiungi/registra/accetta")
    if aggiungi is None:
        print("\nSenza quel metodo il resto non e' verificabile.")
        sys.exit(1)
    nota("il test sta usando il metodo: " + aggiungi)

    # --- una misura dentro il fondo scala entra ---
    try:
        getattr(sensore, aggiungi)(50.0)
        dentro_ok, errore_dentro = True, None
    except Exception as errore:  # noqa: BLE001
        dentro_ok = False
        errore_dentro = type(errore).__name__ + ": " + str(errore)
    etichetta, misure = leggi_misure(sensore)
    prova("una misura dentro il fondo scala viene accettata",
          dentro_ok and misure is not None and len(misure) == 1,
          errore_dentro or ("il sensore contiene " + repr(misure)))
    prova("esiste una via pubblica per rileggere le misure", etichetta is not None,
          "nessun attributo o metodo fra: " + ", ".join(NOMI_LETTURA[:4]))
    if etichetta is None:
        print("\nSenza una via di lettura il secondo requisito non e' verificabile.")
        sys.exit(1)
    nota("le misure si rileggono con: " + etichetta)

    # --- primo requisito: fuori fondo scala non entra ---
    _, prima = leggi_misure(sensore)
    quante_prima = len(prima)
    for valore in (150.0, -20.0):
        try:
            getattr(sensore, aggiungi)(valore)
        except Exception:  # noqa: BLE001
            pass
    _, dopo = leggi_misure(sensore)
    prova("una misura fuori fondo scala (150 e -20) non entra",
          len(dopo) == quante_prima,
          "il sensore ora contiene " + repr(dopo)
          + ": il controllo del fondo scala non blocca l'inserimento")

    # --- secondo requisito: quello che restituisce e' una copia ---
    etichetta2, restituita = leggi_misure(sensore)
    if isinstance(restituita, tuple):
        prova("modificare cio' che il sensore restituisce non cambia il sensore",
              True)
        nota("restituisci una tupla: immodificabile, va bene uguale")
    else:
        copia_di_lavoro = restituita
        lunghezza_prima = len(copia_di_lavoro)
        copia_di_lavoro.append(999.0)
        _, ricontrollo = leggi_misure(sensore)
        prova("modificare cio' che il sensore restituisce non cambia il sensore",
              len(ricontrollo) == lunghezza_prima,
              "ho aggiunto 999 alla lista restituita e il sensore ora ha "
              + repr(ricontrollo) + ": stai restituendo la lista viva, non una copia")

    # --- nessun attributo pubblico espone la lista viva ---
    esposti = []
    for nome_attributo in dir(sensore):
        if nome_attributo.startswith("_"):
            continue
        valore = getattr(sensore, nome_attributo, None)
        if isinstance(valore, list):
            # la lunghezza va congelata in un intero PRIMA di toccare la lista:
            # se tenessi il riferimento e la lista fosse quella viva, dopo
            # l'append confronterei l'oggetto con se stesso e non vedrei nulla
            _, controllo = leggi_misure(sensore)
            quante = len(controllo)
            valore.append(-999.0)
            _, dopo_controllo = leggi_misure(sensore)
            if len(dopo_controllo) != quante:
                esposti.append(nome_attributo)
            try:
                valore.remove(-999.0)
            except ValueError:
                pass
    prova("nessun attributo pubblico da' accesso diretto alla lista viva",
          not esposti,
          "scrivendo in sensore." + ", sensore.".join(esposti)
          + " si modifica il sensore dall'esterno")

    print("\n--- il criterio severo dell'esercizio ---")
    print("  'Dall'esterno non deve esistere nessun modo di mettere il sensore")
    print("  in uno stato impossibile.' Il test ha provato le vie normali.")
    print("  Provane tu una che il test non conosce: se la trovi, non hai finito.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

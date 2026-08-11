"""Test dello Scenario industriale della Parte 8.

Uso:
    python test_p8_industriale.py                 # cerca soluzione.py
    python test_p8_industriale.py mio_file.py

Contratto verificato:
    OrdineDiLavoro  con quantita' prevista, quantita' prodotta, stato
    lo stato cambia SOLO attraverso un metodo
    due ordini sono indipendenti

Cosa il test NON puo' fare.
Non puo' dirti se il rapporto finale e' identico a quello della Parte 4:
per saperlo dovrebbe avere sotto mano il tuo file di allora e i tuoi dati.
Quel confronto lo fai tu, ed e' il vero criterio dell'esercizio - salva i
due output su due file e confrontali, non a occhio.
Qui si verificano le due cose meccaniche: che lo stato sia davvero chiuso
alla scrittura da fuori, e che due ordini non si tocchino.

I nomi dei metodi li cerca per sinonimo. Se non trova il tuo, te lo dice.
"""

import inspect
import pathlib
import sys

esiti = []

VERBI_AVANZAMENTO = ("avanz", "produc", "registra", "aggiorna", "incrementa",
                     "completa", "cambia", "imposta", "segna", "lavora")

NOMI_STATO = ("stato", "_stato", "state", "_state", "avanzamento",
              "_avanzamento", "fase", "_fase")
NOMI_PRODOTTA = ("prodotta", "quantita_prodotta", "prodotte", "fatte",
                 "quantitaprodotta", "realizzata", "eseguita")
NOMI_PREVISTA = ("prevista", "quantita_prevista", "previste", "attesa",
                 "quantitaprevista", "richiesta", "pianificata")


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


def trova_attributo(oggetto, nomi):
    """Cerca fra i nomi dati, anche nella forma name-mangled."""
    classe = type(oggetto).__name__
    for nome in nomi:
        if hasattr(oggetto, nome):
            return nome
        mangled = "_" + classe + "__" + nome.lstrip("_")
        if hasattr(oggetto, mangled):
            return mangled
    return None


def leggi(oggetto, nome):
    return getattr(oggetto, nome, None)


def metodo(oggetto, verbi):
    candidati = []
    for nome in dir(oggetto):
        if nome.startswith("_") or not callable(getattr(oggetto, nome, None)):
            continue
        minuscolo = nome.lower()
        if any(v in minuscolo for v in verbi):
            candidati.append(nome)
    candidati.sort(key=len)
    return candidati[0] if candidati else None


def costruisci(Classe, prevista, prodotta):
    """Prova le costruzioni piu' plausibili, dalla piu' ricca alla piu' povera."""
    tentativi = [
        ((prevista, prodotta), {}),
        ((prevista,), {}),
        ((), {"prevista": prevista, "prodotta": prodotta}),
        ((), {"quantita_prevista": prevista, "quantita_prodotta": prodotta}),
        ((), {"prevista": prevista}),
        (("ORD", prevista, prodotta), {}),
        (("ORD", prevista), {}),
    ]
    ultimo = None
    for args, kwargs in tentativi:
        try:
            return Classe(*args, **kwargs), (args, kwargs)
        except Exception as errore:  # noqa: BLE001
            ultimo = errore
    raise ultimo


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)

    Classe = getattr(modulo, "OrdineDiLavoro", None)
    prova("esiste la classe OrdineDiLavoro", inspect.isclass(Classe))
    if not inspect.isclass(Classe):
        print("\nSenza OrdineDiLavoro il resto del test non puo' girare.")
        sys.exit(1)

    try:
        uno, forma = costruisci(Classe, 100, 0)
        due, _ = costruisci(Classe, 100, 0)
    except Exception as errore:  # noqa: BLE001
        prova("il test riesce a creare due ordini", False,
              type(errore).__name__ + ": " + str(errore))
        nota("firma: OrdineDiLavoro"
             + str(inspect.signature(Classe.__init__)).replace("(self, ", "("))
        print("\nSenza poter creare due ordini il resto non puo' girare.")
        sys.exit(1)
    prova("il test riesce a creare due ordini", True)
    nota("costruiti con " + repr(forma[0]) + " " + repr(forma[1]))

    attr_stato = trova_attributo(uno, NOMI_STATO)
    attr_prodotta = trova_attributo(uno, NOMI_PRODOTTA)
    attr_prevista = trova_attributo(uno, NOMI_PREVISTA)

    prova("l'ordine ha una quantita' prevista", attr_prevista is not None,
          "nessun attributo fra: " + ", ".join(NOMI_PREVISTA[:3]))
    prova("l'ordine ha una quantita' prodotta", attr_prodotta is not None,
          "nessun attributo fra: " + ", ".join(NOMI_PRODOTTA[:3]))
    prova("l'ordine ha uno stato di avanzamento", attr_stato is not None,
          "nessun attributo fra: " + ", ".join(NOMI_STATO[:3]))
    if attr_stato is None:
        print("\nSenza lo stato il cuore dell'esercizio non e' verificabile.")
        sys.exit(1)
    nota("stato in '" + attr_stato + "'"
         + (", prodotta in '" + attr_prodotta + "'" if attr_prodotta else "")
         + (", prevista in '" + attr_prevista + "'" if attr_prevista else ""))

    avanza = metodo(uno, VERBI_AVANZAMENTO)
    prova("esiste un metodo che fa avanzare l'ordine", avanza is not None,
          "nessun metodo con un nome tipo avanza/produci/registra")
    if avanza is None:
        print("\nSenza quel metodo il resto non e' verificabile.")
        sys.exit(1)
    nota("il test sta usando il metodo: " + avanza)

    # --- lo stato non si scrive da fuori ---
    stato_prima = leggi(uno, attr_stato)
    SENTINELLA = "__scritto_da_fuori__"
    scrittura_riuscita = False
    try:
        setattr(uno, "stato", SENTINELLA)
        scrittura_riuscita = leggi(uno, attr_stato) == SENTINELLA
    except AttributeError:
        scrittura_riuscita = False
    except Exception:  # noqa: BLE001
        scrittura_riuscita = False
    prova("lo stato non si puo' riscrivere da fuori con ordine.stato = ...",
          not scrittura_riuscita,
          "l'assegnazione e' passata: lo stato e' un attributo pubblico scrivibile")
    if scrittura_riuscita:
        # la sonda ha sporcato l'oggetto: rimetto le cose com'erano, altrimenti
        # i controlli seguenti misurerebbero il danno fatto dal test
        try:
            if "stato" in vars(uno):
                del uno.stato
            else:
                setattr(uno, attr_stato, stato_prima)
        except Exception:  # noqa: BLE001
            pass
        nota("sentinella rimossa: i controlli seguenti ripartono puliti")
    if attr_stato.startswith("_"):
        nota("lo stato e' dichiarato interno (" + attr_stato + "): e' la strada giusta")

    # --- il metodo, invece, lo cambia ---
    stato_prima = leggi(uno, attr_stato)
    prodotta_prima = leggi(uno, attr_prodotta) if attr_prodotta else None
    try:
        try:
            getattr(uno, avanza)(10)
        except TypeError:
            getattr(uno, avanza)()
        chiamata_ok, errore_avanza = True, None
    except Exception as errore:  # noqa: BLE001
        chiamata_ok = False
        errore_avanza = type(errore).__name__ + ": " + str(errore)
    prova("il metodo di avanzamento si esegue", chiamata_ok, errore_avanza or "")
    if not chiamata_ok:
        print("\nIl test non riesce a far avanzare l'ordine: il resto non puo' girare.")
        sys.exit(1)

    stato_dopo = leggi(uno, attr_stato)
    prodotta_dopo = leggi(uno, attr_prodotta) if attr_prodotta else None
    cambiato = (stato_dopo != stato_prima) or (prodotta_dopo != prodotta_prima)
    prova("far avanzare l'ordine cambia qualcosa nell'ordine", cambiato,
          "stato e quantita' prodotta sono rimasti identici")
    nota("primo ordine: stato " + repr(stato_prima) + " -> " + repr(stato_dopo)
         + ", prodotta " + repr(prodotta_prima) + " -> " + repr(prodotta_dopo))

    # --- il controllo centrale: il secondo ordine non si e' mosso ---
    prova("far avanzare un ordine NON tocca l'altro",
          leggi(due, attr_stato) == stato_prima
          and (attr_prodotta is None
               or leggi(due, attr_prodotta) == prodotta_prima),
          "il secondo ordine e' cambiato: stato " + repr(leggi(due, attr_stato))
          + ", prodotta " + repr(leggi(due, attr_prodotta) if attr_prodotta else None)
          + " - stai usando un attributo di classe invece che di istanza?")

    if attr_prodotta:
        a = leggi(uno, attr_prodotta)
        b = leggi(due, attr_prodotta)
        prova("i due ordini hanno quantita' prodotte diverse dopo l'avanzamento",
              a != b, "entrambi a " + repr(a))

    print("\n--- quello che devi confrontare tu ---")
    print("  Il rapporto finale dev'essere IDENTICO a quello della Parte 4.")
    print("  Salva i due output su due file e confrontali con uno strumento,")
    print("  non a occhio: le differenze di allineamento sono invisibili a occhio.")
    print("  Se differiscono, nel passaggio agli oggetti hai perso qualcosa.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

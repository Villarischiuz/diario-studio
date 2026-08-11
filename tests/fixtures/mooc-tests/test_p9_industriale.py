"""Test dello Scenario industriale della Parte 9.

Uso:
    python test_p9_industriale.py                 # cerca soluzione.py
    python test_p9_industriale.py mio_file.py

Contratto verificato:
    Linea contiene macchine, ogni macchina contiene sensori
    un attributo di CLASSE conta quante misure sono state create in tutto
    due linee diverse non si scambiano dati

Cosa il test NON puo' giudicare, ed e' la parte che conta di piu'.
La definizione di disponibilita' - cosa conti come fermo, cosa come tempo
pianificato - e' testo che scrivi tu. Nessun test puo' dirti se il numero
che esce significa qualcosa: puo' solo dirti che esce un numero. La
definizione scritta prima del calcolo e' l'esercizio; il calcolo e' il
contorno. Il test te lo ricorda alla fine e si ferma li'.

Questo test e' piu' diagnostico degli altri: dove non riesce a costruire
i tuoi oggetti te lo dice e salta il controllo, invece di darti FAIL su
qualcosa che non ha potuto misurare.
"""

import inspect
import pathlib
import sys

esiti = []

NOMI_DISPONIBILITA = ("disponibilita", "disponibilità", "availability",
                      "calcola_disponibilita", "disponibilita_linea")


def prova(nome, ok, dettaglio=""):
    esiti.append(bool(ok))
    riga = ("OK   " if ok else "FAIL ") + nome
    if not ok and dettaglio:
        riga += "   -> " + dettaglio
    print(riga)


def nota(testo):
    print("     " + testo)


def salto(testo):
    print("SALTO " + testo)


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


def classi_del_modulo(modulo):
    return {nome: oggetto for nome, oggetto in vars(modulo).items()
            if inspect.isclass(oggetto)
            and getattr(oggetto, "__module__", "") == "soluzione"}


def contatori(classi):
    """Fotografa tutti gli attributi di classe interi: uno di loro e' il contatore."""
    foto = {}
    for nome_classe, classe in classi.items():
        for nome_attributo, valore in vars(classe).items():
            if nome_attributo.startswith("__"):
                continue
            if isinstance(valore, int) and not isinstance(valore, bool):
                foto[nome_classe + "." + nome_attributo] = valore
    return foto


def prova_a_costruire(Classe, tentativi):
    ultimo = None
    for args, kwargs in tentativi:
        try:
            return Classe(*args, **kwargs), (args, kwargs), None
        except Exception as errore:  # noqa: BLE001
            ultimo = errore
    return None, None, ultimo


def main():
    nome = sys.argv[1] if len(sys.argv) > 1 else "soluzione.py"
    modulo = carica(nome)
    classi = classi_del_modulo(modulo)

    prova("esiste la classe Linea", "Linea" in classi)
    if "Linea" not in classi:
        print("\nSenza Linea il resto del test non puo' girare.")
        sys.exit(1)
    Linea = classi["Linea"]

    prova("ci sono almeno tre classi: linea, macchina, sensore",
          len(classi) >= 3,
          "trovate solo: " + ", ".join(sorted(classi)))
    nota("classi nel tuo file: " + ", ".join(sorted(classi)))

    # --- il contatore di classe ---
    Misura = classi.get("Misura")
    if Misura is None:
        salto("il contatore: non trovo una classe Misura da istanziare")
        nota("se il contatore vive altrove, controllalo tu: crea N misure e")
        nota("verifica che il totale sia salito esattamente di N")
    else:
        prima = contatori(classi)
        istanza, forma, errore = prova_a_costruire(Misura, [
            ((42.0,), {}),
            ((42.0, "C"), {}),
            ((), {"valore": 42.0}),
            ((), {"value": 42.0}),
            ((42.0, "C", None), {}),
            ((), {}),
        ])
        if istanza is None:
            salto("il contatore: non riesco a creare una Misura")
            nota("firma: Misura"
                 + str(inspect.signature(Misura.__init__)).replace("(self, ", "("))
            nota(type(errore).__name__ + ": " + str(errore))
        else:
            nota("Misura costruita con " + repr(forma[0]) + " " + repr(forma[1]))
            quante = 3
            for _ in range(quante):
                Misura(*forma[0], **forma[1])
            dopo = contatori(classi)
            saliti = {chiave: dopo[chiave] - prima[chiave]
                      for chiave in prima
                      if chiave in dopo and dopo[chiave] > prima[chiave]}
            prova("un attributo di classe conta le misure create", bool(saliti),
                  "nessun contatore di classe si e' mosso creando "
                  + str(quante + 1) + " misure")
            if saliti:
                nota("contatore trovato: "
                     + ", ".join(k + " +" + str(v) for k, v in saliti.items()))
                giusti = [k for k, v in saliti.items() if v == quante + 1]
                prova("il contatore sale esattamente di quante misure hai creato",
                      bool(giusti),
                      "atteso +" + str(quante + 1) + ", visto "
                      + ", ".join(k + " +" + str(v) for k, v in saliti.items()))

    # --- due linee indipendenti ---
    macchine_a = ["M01", "M02"]
    macchine_b = ["M03"]
    una, forma_linea, errore = prova_a_costruire(Linea, [
        (("L-A", macchine_a), {}),
        ((), {"nome": "L-A", "macchine": macchine_a}),
        ((), {"codice": "L-A", "macchine": macchine_a}),
        ((macchine_a,), {}),
        (("L-A",), {}),
        ((), {}),
    ])
    if una is None:
        salto("l'indipendenza fra linee: non riesco a costruire una Linea")
        nota("firma: Linea"
             + str(inspect.signature(Linea.__init__)).replace("(self, ", "("))
        nota(type(errore).__name__ + ": " + str(errore))
    else:
        nota("Linea costruita con " + repr(forma_linea[0]) + " "
             + repr(forma_linea[1]))
        args_b = tuple("L-B" if a == "L-A" else
                       (macchine_b if a is macchine_a else a)
                       for a in forma_linea[0])
        kwargs_b = {k: ("L-B" if v == "L-A" else
                        (macchine_b if v is macchine_a else v))
                    for k, v in forma_linea[1].items()}
        due, _, errore_b = prova_a_costruire(Linea, [(args_b, kwargs_b)])
        if due is None:
            salto("l'indipendenza fra linee: non riesco a costruire la seconda")
        else:
            stato_a = {n: repr(getattr(una, n, None)) for n in dir(una)
                       if not n.startswith("_")
                       and not callable(getattr(una, n, None))}
            stato_b = {n: repr(getattr(due, n, None)) for n in dir(due)
                       if not n.startswith("_")
                       and not callable(getattr(due, n, None))}
            diversi = [n for n in stato_a if stato_b.get(n) != stato_a[n]]
            prova("due linee costruite con dati diversi hanno stati diversi",
                  bool(diversi),
                  "i due oggetti hanno esattamente lo stesso stato: "
                  + "stai tenendo i dati su attributi di classe invece che di "
                  + "istanza")
            if diversi:
                nota("differiscono in: " + ", ".join(sorted(diversi)))

            for nome_attributo in dir(una):
                if nome_attributo.startswith("_"):
                    continue
                valore_a = getattr(una, nome_attributo, None)
                valore_b = getattr(due, nome_attributo, None)
                if isinstance(valore_a, list) and isinstance(valore_b, list):
                    prova("le liste delle due linee non sono lo stesso oggetto ("
                          + nome_attributo + ")",
                          valore_a is not valore_b,
                          "stesso id: le due linee condividono " + nome_attributo)

    # --- la disponibilita' ---
    if una is not None:
        nomi = [n for n in dir(una)
                if any(d in n.lower() for d in NOMI_DISPONIBILITA)]
        if nomi:
            nota("metodo di disponibilita' trovato: " + ", ".join(nomi))
        else:
            nota("nessun metodo con 'disponibilita' nel nome: l'hai chiamato altro?")

    print("\n--- la parte che nessun test puo' giudicare ---")
    print("  Hai scritto, PRIMA del calcolo, cosa conti come tempo di fermo e")
    print("  cosa come tempo pianificato? Se quella definizione non c'e', il")
    print("  numero che esce non significa niente - e questa e' la parte")
    print("  dell'esercizio che conta di piu'. Il test non puo' vederla: vai")
    print("  a rileggere il tuo file e controlla che ci sia, scritta.")

    print("")
    print(str(sum(esiti)) + "/" + str(len(esiti)) + " controlli superati")
    sys.exit(0 if all(esiti) else 1)


main()

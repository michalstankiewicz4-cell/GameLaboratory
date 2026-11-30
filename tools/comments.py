#!/usr/bin/env python3
"""Inwentaryzacja komentarzy: czy to, o czym mówią komentarze w kodzie, naprawdę istnieje.

Uruchamiane co jakiś czas, razem z przeglądem sensu komentarzy — nie przy każdym wypchnięciu (właściciel,
2026-11-30). Opis i lista rzeczy do sprawdzenia ręcznie: docs/tools/comments.md.

    python3 tools/comments.py            raport (do przejrzenia)
    python3 tools/comments.py --origin   także notki o pochodzeniu z innych gier (zwykle prawdziwe)

Czyta komentarze (// … i /* … */ w JS i CSS, <!-- … --> w HTML, # … i docstringi w Pythonie) z plików repozytorium
poza vendor/, data/, assets/ i sprawdza w nich:
  1. ścieżki plików (js/…, ui/…, labs/…, tools/…, docs/…, editor/…) — czy plik albo folder istnieje (od głównego
     folderu albo od folderu pliku);
  2. pola obiektów (LabKit.render, Player.updateScoops) — czy nazwa pola występuje w kodzie;
  3. wywołania (setSoc(…), world.syncObjects(…)) i nazwy w odwrotnych apostrofach — czy występują w kodzie;
  4. wzmianki o rzeczach usuniętych (REMOVED niżej — dopisać, gdy coś usuwamy).
„W kodzie” to nazwy z plików bez komentarzy. Ścieżka albo nazwa z innej gry przy słowach o pochodzeniu („z gry
Złomowisko”, „z Hive Hunger”, „from aTrain”…) idzie osobno — jako pochodzenie, nie błąd.
Skrypt nie rozumie sensu zdań: to, czy komentarz opisuje kod tak, jak działa, trzeba przeczytać (docs/tools/comments.md).
"""
import collections
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {"vendor", ".git", "node_modules", "data", "assets"}
EXT = (".js", ".mjs", ".css", ".html", ".py")
# rzeczy usunięte: ich nazwa w komentarzu to zwykle opis sprzed zmiany (dopisywać przy usuwaniu)
REMOVED = re.compile(r"autoHideWindows|labIdle|Middle \| Full|Środek \| Całość|vfFull|gamelab\.viewfit|"
                     r"editor/js/play/|editor/js/world/world\.js|gameui-play\.js|labs/scene\.html|labs/building\.html")
# słowa o pochodzeniu z innej gry (ścieżka obok nich jest ścieżką w tamtym repozytorium)
ORIGIN = re.compile(r"\b(?:z gry|ze? (?:Hive Hunger|Space|Battle|aTrain|Złomowisk\w*|Tornado\.io|artchecker|NeuroLabPA|Trash)|"
                    r"from (?:the game |Hive Hunger|Space|Battle|aTrain|Tornado\.io|the junkyard)|in the Space game|"
                    r"the Space game's|w (?:jego|ich) repozytorium|w grze|gry\)|z aTrain|z Hive|jak w (?:Battle|aTrain|tools/)|dawny|"
                    r"in Hive Hunger|Hive Hunger\b|aTrain\b|Złomowisko|Battle\b|artchecker|Badania Space|okna Badania)", re.I)
# ścieżki, które powstają dopiero przy uruchomieniu albo są przykładem
ALLOW = re.compile(r"^tools/out/|^labs/[ab]\.html$")
PATH = re.compile(r"(?<![\w./-])((?:js|ui|labs|tools|docs|editor|vendor|assets|data)/[\w./-]*[\w/])")
SKIP_OBJ = {"THREE", "Math", "Object", "Array", "JSON", "Number", "String", "Date", "Promise", "Symbol", "Map", "Set",
            "URL", "Intl", "Reflect", "Error", "Infinity"}


def files():
    for d, ds, fs in os.walk(ROOT):
        rel = os.path.relpath(d, ROOT)
        if rel.split(os.sep)[0] in SKIP_DIRS:
            ds[:] = []
            continue
        for f in fs:
            if f.endswith(EXT):
                yield os.path.normpath(os.path.join(rel, f))


def comments(path, text):
    """[(linia, tekst komentarza)]"""
    if path.endswith(".py"):
        rx = re.compile(r'#[^\n]*|"""[\s\S]*?"""')
    elif path.endswith(".css"):
        rx = re.compile(r"/\*[\s\S]*?\*/")
    else:
        rx = re.compile(r"/\*[\s\S]*?\*/|(?<![:'\"\\])//[^\n]*(?:\n[ \t]*//[^\n]*)*|<!--[\s\S]*?-->")   # // w kolejnych liniach — jeden komentarz
    return [(text.count("\n", 0, m.start()) + 1, m.group(0)) for m in rx.finditer(text)]


def main():
    show_origin = "--origin" in sys.argv
    src = {f: open(os.path.join(ROOT, f), encoding="utf-8", errors="replace").read() for f in files()}
    com = {f: comments(f, t) for f, t in src.items()}
    ident = collections.Counter()
    for f, t in src.items():
        bare = t
        for _, c in com[f]:
            bare = bare.replace(c, " ")
        ident.update(re.findall(r"[A-Za-z_$][\w$]*", bare))

    found = collections.defaultdict(set)

    def note(kind, f, line, what, c, at):
        origin = ORIGIN.search(c[max(0, at - 140):at + 60])
        found["origin" if origin and kind != "removed" else kind].add(f"{f}:{line}  {what}")

    for f, cs in com.items():
        if f == os.path.join("tools", "comments.py"):
            continue   # jego własny opis wymienia przykłady
        for line, c in cs:
            for m in PATH.finditer(c):
                p = m.group(1).rstrip(".,;:)")
                if ALLOW.search(p):
                    continue
                if not any(os.path.exists(os.path.join(base, p)) for base in (ROOT, os.path.join(ROOT, os.path.dirname(f)))):
                    note("path", f, line + c.count("\n", 0, m.start()), p, c, m.start())
            for m in REMOVED.finditer(c):
                note("removed", f, line + c.count("\n", 0, m.start()), m.group(0), c, m.start())
            for m in re.finditer(r"\b([A-Z][A-Za-z]+)\.([a-z][A-Za-z0-9]+)\b", c):
                o, mem = m.groups()
                if o not in SKIP_OBJ and ident[o] and not ident[mem]:
                    note("member", f, line + c.count("\n", 0, m.start()), f"{o}.{mem}", c, m.start())
            if f.endswith(".py"):
                continue
            for m in re.finditer(r"\b([A-Za-z_$][\w$]{3,})\(", c):
                if not ident[m.group(1)] and m.group(1) != "function":
                    note("call", f, line + c.count("\n", 0, m.start()), m.group(1) + "(…)", c, m.start())
            for m in re.finditer(r"`([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)(?:\(\))?`", c):
                if any(not ident[p] for p in m.group(1).split(".")):
                    note("name", f, line + c.count("\n", 0, m.start()), m.group(1), c, m.start())

    titles = {
        "path": "Ścieżki, których nie ma",
        "member": "Pola obiektów, których nie ma w kodzie",
        "call": "Wywołania funkcji, których nie ma w kodzie",
        "name": "Nazwy w `…`, których nie ma w kodzie",
        "removed": "Wzmianki o rzeczach usuniętych",
        "origin": "Pochodzenie z innych gier (ścieżki i nazwy w tamtych repozytoriach — zwykle prawdziwe)",
    }
    total = 0
    for k, title in titles.items():
        items = sorted(found.get(k, ()))
        if k == "origin":
            print(f"\n{title}: {len(items)}" + ("" if show_origin else " (lista: --origin)"))
            if not show_origin:
                continue
        else:
            total += len(items)
            print(f"\n{title}: {len(items)}")
        for x in items:
            print("  " + x)
    print(f"\n{len(src)} plików; do przejrzenia: {total}")


if __name__ == "__main__":
    main()

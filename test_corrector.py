#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests du moteur NixCorrect : python3 tests/test_corrector.py — exit 0 = tout vert."""
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE)
from corrector import correct_text, detect_lang, suggest  # noqa: E402

FAILED = []


def check(label, got, want):
    ok = got == want
    print(("  ✓ " if ok else "  ✗ ") + label + "  →  " + repr(got))
    if not ok:
        print("       attendu : " + repr(want))
        FAILED.append(label)


print("— détection de langue —")
check("fr", detect_lang("bonjour je mapelle amine")["lang"], "fr")
check("en", detect_lang("hello my name is fine and")["lang"], "en")
check("darija script", detect_lang("واش راك خويا")["lang"], "darija")
check("darija arabizi", detect_lang("salam khoya labas chokran")["lang"], "darija")

print("— correcteur Norvig —")
check("belev→believe", suggest("belev", "en"), "believe")
check("corect→correct", suggest("corect", "en"), "correct")
check("bonjor→bonjour", suggest("bonjor", "fr"), "bonjour")
check("prénom protégé", suggest("amine", "fr"), None)
check("troncature rejetée", suggest("حالك", "darija"), None)

print("— pipeline complet —")
cases = [
    ("bonjor je mapelle amine et je v a l ecole",
     "Bonjour je m'appelle amine et je vais à l'école."),
    ("sa va ca va bien", "Ça va ça va bien."),
    ("je je pense que que oui", "Je pense que oui."),
    ("dont worry im fine i cant wait", "Don't worry I'm fine I can't wait."),
    ("i belev taht this is corect", "I believe that this is correct."),
    ("salam khoya labas chokran", "سلام خويا لاباس شكرا."),
    ("واش راك خويا", "واش راك خويا."),
    ("واش حالك khoya labas daba", "واش حالك خويا لاباس دابا."),
    ("hello my name is Amine and i am fine", "Hello my name is Amine and I am fine."),
]
for text, want in cases:
    r = correct_text(text)
    check(text[:42] + "… [" + r["lang"] + "]", r["corrected"], want)

print("— robustesse —")
r = correct_text("")
check("texte vide", r["corrected"], "")
r = correct_text("waouh ça boooonjour le 2024 @mail.com")
check("texte baroque non cassé", bool(r["corrected"]), True)
check("corrections typées", all(c["type"] in ("orthographe", "grammaire", "ponctuation", "style", "darija")
                               for c in correct_text("sa va ca va bien")["corrections"]), True)

print()
if FAILED:
    print("✗ ÉCHEC : %d test(s) en échec : %s" % (len(FAILED), ", ".join(FAILED)))
    sys.exit(1)
print("✓ TOUS LES TESTS PASSENT")

# Aktueller Bauauftrag

Umsetzung der offenen Punkte 71–80 aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort). **Punkt 77 nicht bauen** (nur Beobachtung).
**In zwei Teilen bauen**, jeder Teil eine eigene, getaggte Version. Tobi startet danach einen frischen Lauf, deshalb kommt das Balancing zuerst.

---

## Teil 1 → v0.14.0: Balancing, Fehler, Anzeige

1. **Tempo ruhiger, keine Kaufkaskaden (80):** Nach einer Pause etwa 5–10 sinnvolle Käufe, danach eine Weile nichts bezahlbar. Kosten steiler bzw. Boni pro Kauf kleiner. In der Simulation messen (Käufe pro Rückkehr nach 15 min, 1 h, 4 h; Zeit bis wieder etwas bezahlbar ist) und in den Balancing-Zielen dokumentieren. Erste Generation möglichst unverändert lassen.
2. **Proteinkosten der Spezialisierungen anheben (72)**, beide Kostenanteile ähnlich fordernd; prüfen, ob in der Enzym-Ära besser Enzyme.
3. **Gärungswege mit Vor- und Nachteil (76):** Milchsäure −10 % Biomasse-Wachstum, Ethanol −15 % Lebenspunkte der Jägerzellen, einfache Gärung neutral, gemischte bleibt. Wertezeile zeigt beides.
4. **Chaperone ausbauen und Faltung sichtbar (75):** Upgrade „Proteinqualitätskontrolle“ im Bereich Synthese und Speicher (+1–2 % pro Stufe), Gene dnaK/dnaJ (ggf. rpoH) im Stammbaum, Anzeige „faltet X Proteine/s → Y Enzyme/s“, Faltungsverbrauch in den Protein-Details.
5. **Kampf-Upgrades mit Enzymen (78):** Lysozym (mehr Schaden, v. a. gegen gepanzerte Gegner) und Katalase/Superoxid-Dismutase (weniger erlittener Schaden), bezahlt mit Enzymen ab der Enzym-Ära.
6. **Meilenstein-Ton genau beim Meilenstein (71):** Fehler in `CombatTab.svelte` (`nextIsMilestone` vor dem Kauf merken), gleiche Stelle bei Strukturen prüfen.
7. **Leiste ruhiger und wieder größer (74):** Schrift wie vor v0.13.0, Icons nicht verkleinern; Platz über Abstände, kompakte Zahlen (max. 3 Stellen) und schmaleren Biomasse-Bereich gewinnen. Feste Spalten, damit Icons nicht wandern; gleich breite Ziffern.
8. In den Optionen gut auffindbar: **„Neues Spiel starten“** mit Sicherheitsabfrage (falls noch nicht vorhanden), damit Tobi frisch starten kann.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken, Tag `v0.14.0`, committen und pushen.

---

## Teil 2 → v0.15.0: Kampfbildschirm

1. **Grafiken (79):** Jägerzelle mit sichtbaren Merkmalen (wachsen mit den Stufen), Gegner in biologisch passenden Formen (Kokken-Kolonie, Stäbchen-Schwarm, Spirillen, Vibrionen), Bosse mit eigenem Look (Bdellovibrio, Myxobakterien, Streptomyces, Phage T4, Biofilm, Cyanobakterien-Matte). Fluoreszenz-Stil wie die Icons. Übersichtsseite zum Prüfen.
2. **Animationen (73):** leichtes Schwimmen, Vorstoß beim Angriff, Aufblitzen bei Treffern, Lyse beim Sieg, Toxin-Partikel, aufsteigende Schadenszahlen, Leuchten bei Sieg. Dezent, flüssig auf dem Handy, abschaltbar über „Animationen reduzieren“.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken und nach „Erledigt“ verschieben, Entscheidungen in GAME_DESIGN.md eintragen, Tag `v0.15.0`, diese Datei löschen, committen und pushen.

# Aktueller Bauauftrag

Umsetzung der offenen Punkte 81–87 aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort).
**In zwei Teilen bauen**, jeder Teil eine eigene, getaggte Version.

---

## Teil 1 → v0.16.0: Anzeige, Performance, Regeln

1. **Engpass-Anzeige (86):** Ist der Bedarf größer als die Bildung, zeigt die Leiste „leer“ (rot) und darunter „fehlen X/s“ statt eines winzigen, flackernden Vorrats. Kleine Vorräte unter ca. 1 s Bedarf als leer anzeigen. Beute-Schübe nur in den Details. Für alle Ressourcen mit Verbrauchern.
2. **Hinweistexte springen nicht mehr (81):** Live-Zahlen an feste Stelle (eigene Zeile oder rechtsbündige Spalte, gleich breite Ziffern), erklärender Satz darunter unverändert. Gilt auch für die roten Hinweise auf den Strukturkarten.
3. **ATP-Bereich in der Leiste (82):** innerhalb der Rundung enden, Abstand rechts. Bei 360 px prüfen.
4. **Einheitlich Faktoren (85):** Alle Boni und Abzüge als Faktor (×1,02, ×1,25, ×2, „ATP-Bedarf ×0,9“), zentral formatiert, max. 2 Nachkommastellen, Komma.
5. **Spezialisierungen über den Stammbaum (87):** Gen(e) im Stammbaum, frühestens ab Generation 2 erreichbar; bis dahin gesperrt mit Tor-Hinweis. Generation 1 sonst unverändert.
6. **Performance und Akku (83):** Spiellogik in groben Schritten, Anzeige 4–10-mal pro Sekunde; Leuchten ohne Blur-Filter (CellView, GeneTree); Animationen nur im sichtbaren Tab; optional Energiesparmodus. Vorher/Nachher messen und im CHANGELOG notieren.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken, Tag `v0.16.0`, committen und pushen.

---

## Teil 2 → v0.17.0: Endboss Asgard-Archaeon (84)

- Neuer Boss **Asgard-Archaeon** nach der Cyanobakterien-Matte (ca. Welle 35–40, per Balancing passend zu 10–15 Generationen bis zum Eukaryoten).
- **Ein Sieg reicht** und bleibt über alle Generationen gespeichert.
- **Bedingung für die Kernhülle:** Der Kernhülle-Knoten im Stammbaum zeigt beide Bedingungen (Boss besiegt ✓/✗ und DNA-Kosten) mit Tor-Hinweis. Der Eukaryot selbst wird noch **nicht** gebaut; der Knoten bleibt „bald“.
- **Boss-Porträt:** `public/bosses/asgard.webp` (von Tobi). Kurzes Intro beim Erreichen der Welle (Name, ein Satz Biologie: Vorfahr der Eukaryoten, Ausstülpungen wie bei *Prometheoarchaeum*, Hülle als S-Layer, kein Zellkern). Im Kampf als großer Boss; Kanten weich auslaufen lassen (runde Maske/Vignette), damit kein Quadrat sichtbar ist.
- Kampf-Figur im Fluoreszenz-Stil passend zum Porträt (Ausstülpungen animiert).
- Balancing des Bosses mit der Simulation prüfen.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken und nach „Erledigt“ verschieben, Entscheidungen in GAME_DESIGN.md eintragen, Tag `v0.17.0`, diese Datei löschen, committen und pushen.

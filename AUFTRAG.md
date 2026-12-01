# Aktueller Bauauftrag

Umsetzung der offenen Punkte 68–70 aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort).
**In zwei Teilen bauen**, jeder Teil eine eigene Version, damit man bei Bedarf zurückgehen kann.

## Vorab: Versionen sichern
- Den aktuellen Stand als Git-Tag `v0.11.0` setzen und pushen, bevor etwas geändert wird.
- Ab jetzt jede fertige Version taggen (`v0.12.0`, `v0.13.0`, …), damit Tobi jederzeit zu einer älteren Version zurück kann.

---

## Teil 1 → v0.12.0: Icons und Sparsamkeit

1. **Neue Icons im Fluoreszenz-Stil (69):** Alle 27 Icons in `src/assets/icons` neu als SVG zeichnen. Leuchtende Linien in den Ressourcen-/Akzentfarben, einheitliches Raster und Strichstärke, Leuchten ohne aufwendige Filter, biologisch korrekt vereinfacht (Liste der Motive in GAME_DESIGN.md). Klein gut erkennbar, im hellen Design ebenfalls gut sichtbar. Übersichtsseite mit allen Icons nebeneinander erzeugen.
2. **Sparsamkeit am Anfang teurer (68):** Startkosten der Sparsamkeits-Pfade anheben, Kurve ggf. flacher, mit Simulation prüfen.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken, Tag `v0.12.0`, committen und pushen.

---

## Teil 2 → v0.13.0: Neue Ebene „Enzyme“ (70)

- Neue Ressource **Enzyme** und neue Struktur **Chaperone** (GroEL/GroES): faltet Proteine zu Enzymen, kostet Proteine und ATP.
- Freischaltung über ein neues Gen **„groEL“** im Stammbaum, erreichbar etwa in Generation 2–3. **Generation 1 bleibt unverändert** (Referenz).
- Proteine zahlen weiter die Grundlagen (Ertrag-Pfade, Kampf-Merkmale). **Enzyme zahlen die höheren Upgrades:** Sparsamkeit, Spezial, Stoffwechsel-Upgrades, ggf. Spezialisierungen. Aufteilung so wählen, dass es keine verwirrenden Währungswechsel mitten im Lauf gibt.
- Bereich mit Amylase/Protease/Nuklease heißt „Verdauung“, die Ressource „Enzyme“.
- Leiste: Enzyme als fünfter Wert ab Freischaltung, eigene Farbe und Icon (im Stil von Teil 1).
- Bilanz-Anzeige, Tore und Tor-Hinweise einbeziehen. Alte Spielstände sauber übernehmen.
- Balancing über mehrere Generationen mit der Simulation prüfen und dokumentieren.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken und nach „Erledigt“ verschieben, Entscheidungen in GAME_DESIGN.md eintragen, Tag `v0.13.0`, diese Datei löschen, committen und pushen.

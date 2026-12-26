# Bauauftrag v0.70.0: Zellverbund, Schritt 2 von 3 (Reichweite, Fruchtkörper, Lebensräume)

Ausgangsstand ist `main` (v0.69.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, dann `docs/design/zellverbund.md` ganz. Wichtig sind dort die entschiedenen Abschnitte zu Reichweite, Fruchtkörper, Lebensräumen und Stammbaum 4 sowie „Umsetzung (v0.69.0, Schritt 1 von 3)“.

**Die Stufe bleibt für Spieler gesperrt**, *csaA* behält `soon: true`. Zum Testen gibt es weiterhin `evolve4(s)` und `SIM_VERBUND=1`.

## 1. Neue Ressource Reichweite
- **Reichweite** ist die besiedelte **Fläche** in µm², mm², cm², dm² und m². Die Einheit wechselt automatisch, wie bei der Biomasse.
- **Quellen:**
  - laufend durch **Wanderzellen** (siehe 2)
  - als Sprung durch **Fruchtkörper** (siehe 3)
- **Wirkung:** Mit wachsender Fläche steigt die erreichbare Glukose aus der Umgebung, sanft und gedämpft (z. B. hoch 0,2–0,3). Dazu kommen feste Schritte durch die Lebensräume (siehe 4).
- Die Reichweite gilt für den laufenden Lauf, mit einer Ausnahme: die Startfläche aus dem Sporenflug (siehe 3).
- Anzeige in der Kopfleiste nach `docs/design/optik.md`, mit eigenem Piktogramm. Infotext zur Biologie: Die „Schnecke“ (Pseudoplasmodium) von *Dictyostelium* kriecht mehrere Zentimeter weit zum Licht.

## 2. Wanderzellen
- Der fünfte Zelltyp, bisher als „kommt bald“ in der Liste: **Wanderzellen** bilden die Schnecke und erzeugen laufend Reichweite.
- Gleiche Regeln wie die anderen Typen: Die Anzahl wächst durch Zellteilung und kostet Biomasse, die Typ-Stufe kostet cAMP. Ergänze Infotext und Kolonie-Bild.

## 3. Fruchtkörper und „Sporen keimen“
- **Fruchtkörper bilden:**
  - Ein Knopf im Verbund-Reiter, z. B. im Unterreiter „Kern“ oder als eigene Karte.
  - Kosten: Biomasse und cAMP.
  - Dauer: etwa 5–30 min. Läuft weiter, auch offline. Zeige einen Fortschrittsbalken.
  - Ergebnis: ein großer Sprung Reichweite.
  - Immer nur ein Fruchtkörper auf einmal.
- **Sporen:** Die Sporenzahl eines Fruchtkörpers hängt an der Größe des Verbunds beim Start. Biologisch werden etwa 80 % der Zellen zu Sporen, 20 % zum Stiel. Gespeichert wird der **beste Fruchtkörper** der Generation: die meisten Sporen und die größte erreichte Reichweite.
- **Generationswechsel heißt „Sporen keimen“:** Benenne den Wechsel in Stufe 4 in allen Texten so (Knopf, Bestätigung, Chronik).
- **Die nächste Generation bekommt:**
  - **Startzellen aus den Sporen:** verteilt wie die Zelltypen beim besten Fruchtkörper, stark gedämpft, etwa als Wurzel (10.000 Sporen ergeben rund 100 Startzellen). Startzellen sind normale Zellen des Typs.
  - **Startfläche aus dem Sporenflug:** ein Teil der Reichweite des besten Fruchtkörpers.
  - Ohne Fruchtkörper startet die Generation wie gewohnt bei 0. Kein Lauf wird schlechter.
- Zeige im Generations-Reiter vor dem Wechsel an, was die nächste Generation mitbekommt: „X Startzellen, Y Startfläche“.
- Zellansicht: Während ein Fruchtkörper gebildet wird, zeigt das Kolonie-Bild einen wachsenden Stiel mit Sporenkopf. Einfach halten.

## 4. Lebensräume (feste Schritte nach Fläche)
| Fläche | Lebensraum | Bonus | Biologie für den Infotext |
|---|---|---|---|
| Start | Bodenkrümel | – | ein paar Amöben zwischen Sandkörnern |
| 1 mm² | Laubstreu | mehr Biomasse | zerfallende Blätter voller Bakterien |
| 1 cm² | Waldboden | mehr Lipide und Speicher | feucht, Pilze |
| 10 cm² | Tierkot | Zucker ×2 | echter Fundort von *Dictyostelium*, sehr nährstoffreich |
| 1 dm² | Baumstumpf | mehr Reichweite | Licht von oben |
| 1 m² | Waldlichtung | großer Bonus auf alles | Ende der Stufe, Übergang zum Schwarm |

- Ein Lebensraum gilt, sobald seine Fläche im Lauf erreicht ist, auch über die Startfläche.
- Erreicht man einen neuen Lebensraum, erscheint ein kurzes Fenster mit Name, Biologie und Bonus. Die Liste der Lebensräume mit dem aktuellen steht im Verbund- oder Evolution-Reiter. Der nächste ist grau und hat einen Fortschrittsbalken.
- Jeder Lebensraum soll einen neuen Gegnertyp mitbringen. Gegner kommen aber erst in Schritt 3. Halte hier nur fest, welcher Lebensraum welchen Gegner freischaltet: Fadenwürmer ab Waldboden, Pilzhyphen ab Laubstreu, *Pseudomonas*-Biofilm ab Tierkot. Die Myxobakterien gibt es von Anfang an.
- Werte schätzen, das Balancing folgt in Schritt 3.

## 5. Stammbaum 4: Zweige Wanderung und Fruchtkörper
Mach die verdeckten Plätze (`TREE4_SOON`) zu echten Genen:
- **Wanderung:**
  - **Chemotaxis:** Wanderzellen schneller
  - **Phototaxis:** Die Schnecke kriecht zum Licht, mehr Reichweite
  - **Schleimscheide:** Zellulosehülle, mehr Reichweite je Wanderzelle
- **Fruchtkörper:**
  - **DIF-1:** Signal für die Stielzellen, Fruchtkörper billiger
  - **Zellulose-Stiel:** Fruchtkörper schneller fertig
  - **Sporenhülle:** mehr Reichweite je Fruchtkörper und mehr Sporen
- Die Zweige Abwehr und Erbgut bleiben bis Schritt 3 verdeckt.

## Abschluss
- **Tests:**
  - Reichweite aus Wanderzellen.
  - Fruchtkörper: Kosten, Dauer auch offline, nur einer gleichzeitig, Sprung der Reichweite.
  - Der beste Fruchtkörper wird gespeichert.
  - „Sporen keimen“ gibt Startzellen und Startfläche, ohne Fruchtkörper gibt es nichts.
  - Lebensräume an den Schwellen.
  - Gene der beiden Zweige.
  - Alte Spielstände laden.
- `npm run check` und `npm test` sind grün.
- **Probe-Simulation** mit `SIM_VERBUND=1`: Die Reichweite wächst, Fruchtkörper werden gebildet, Lebensräume werden über die Generationen nach und nach erreicht, und Startzellen und Startfläche wirken. Halte die Ergebnisse für Schritt 3 in `zellverbund.md` fest.
- Version **0.70.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts` („Was ist neu“ kurz: Zellverbund im Bau, Teil 2 von 3).
- Ergänze `docs/design/zellverbund.md` um „Umsetzung (v0.70.0, Schritt 2 von 3)“.
- Lösche diese Datei `AUFTRAG.md`.
- Bring den Stand auf `main`, nach Rückfrage bei Tobi wie in `CLAUDE.md`.

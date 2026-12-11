# Aktueller Bauauftrag → v0.33.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **160–164** (genaue Beschreibung und Diagnose). Dieser Auftrag fasst nur zusammen.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts`, `tick.ts` mit `restriction`/`fremdCap` und Aminosäure-Rechnung `att`, `actions.ts` Käufe/Vorschau `impactOf`, `state.ts`, `save.ts`). Oberfläche in `src/ui` (`tabs/CellTab.svelte`, `tabs/CombatTab.svelte`, `components/ImpactLine.svelte`, `game.svelte.ts`). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (Ergebnisse im Abschnitt „Balancing-Stand“), `npm run analyze -- datei.json`.
- **Spielstände:** Tobi spielt mit bestehendem Spielstand (Stufe 1, Generation 4). Nichts darf beim Laden abstürzen oder verloren gehen; saubere Migration in `save.ts`.
- **Aktueller Stand:** v0.32.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

## 1. Umfang

1. **Abgebaute Fremdgene → Nukleotide (160):** In `restriction` (`tick.ts`) den abgebauten Überschuss in festem Verhältnis als **Nukleotide** gutschreiben (Faktor per Simulation: kleiner Bonus, kein DNA-Farmen), auch in der Offline-Nachrechnung. Anzeige auf der Fremdgene-Kachel z. B. „Abbau −12/s → +36 Nukleotide/s“; Info-Text erklärt es in einem Satz. Bei Schalter „aus“ entsteht nichts. Die Fremdgen-Mengen selbst bleiben unverändert (Tobi).
2. **Aminosäure-Vorschau beschriften, trpL sichtbar (161, Probelauf):** In `ImpactLine.svelte` die Aminosäure-Angabe beschriften („Bedarf … · Bildung …/s“ oder Puffer „reicht (+x/s)“ / „Mangel (−x/s)“, je nach Platz, einzeilig). Bei aktivem *trpL*: Hinweis „Bildung zieht mit (trpL), bis ×N“; ist der Deckel erreicht: „trpL am Limit“ (gelb). So bauen, dass es sich leicht wieder entfernen lässt.
3. **Leuchtender Punkt an den Upgrade-Filtern (162):** Filter-Knöpfe Ertrag · Sparsamkeit · Spezial · Alle (`FILTERS` in `CellTab.svelte`) bekommen denselben Punkt wie der Reiter, wenn in der Kategorie ein Upgrade bezahlbar ist („Alle“: irgendeines). Gesperrte Filter ohne Punkt. Weitere Unterkategorien (Stoffwechsel-Unterreiter, Synthese-Baum) nach demselben Prinzip prüfen.
4. **Kaufmenge ×5 (163):** Auswahl **×1 · ×5 · ×10 · Max** überall, wo es sie gibt (Zelle, Kampf/Jägerzellen, ggf. Upgrades). Preise und Vorschau für ×5 genauso. Knöpfe passen aufs Handy. Gespeicherte Auswahl bleibt.
5. **Ab Eukaryot alle Strukturen von Anfang an frei (164):** Ab Stufe Eukaryot startet jede Generation mit allen bereits bekannten Strukturen freigeschaltet (Anzahl 0, kein Freikauf). Neue Eukaryot-Strukturen (Lysosomen, glattes ER, Globine) einmal über Gen/Freikauf, danach in jeder Generation automatisch frei. Stufe 1 und Proto-Eukaryot unverändert.

## 2. Simulation

`npm run sim`: Nukleotid-Bonus aus dem Abbau klein (DNA bei Generationswechsel höchstens wenige Prozent mehr); Eukaryot-Start durch 164 etwas schneller, Eukaryot-Phase bleibt lang; Asgard etwa Generation 11–13 unverändert. Ergebnisse im Balancing-Stand eintragen.

## 3. Abschluss

`npm run check` und `npm test` grün (Tests: Abbau → Nukleotide inkl. Schalter aus, ×5-Preise, Strukturen frei ab Eukaryot). `package.json` 0.33.0, CHANGELOG.md (Commit v0.32.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 160–164 abhaken und nach „Erledigt“ (bei 161 vermerken: Probelauf, Tobi entscheidet nach dem Spielen). Commit „v0.33.0: …“, Tag `v0.33.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

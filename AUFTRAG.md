# Aktueller Bauauftrag → v0.43.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** den Punkt **195** (Entscheidung mit allen Zahlen), dazu Punkt 194 unter „Erledigt“ (Replikationszyklen, v0.42.0) und Punkt 171/192 (DNA-Ziel, Pacing).
- **Nicht** Teil dieses Auftrags: Stufe Zellverbund (nur Planung) und „Ideen für später“.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Die Zyklen stecken in `src/core/cycles.ts` (`cycleNeed`, `cycleStatus`, `cycleStep`, `cycleDnaMult`) und in `CYCLE` in `src/core/data.ts`; Umrechnung beim Laden in `src/core/save.ts` (`estimateCycles`). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (beide Profile: Bot und „Tobi-Profil“).
- **Spielstände:** Tobi spielt ein laufendes Spiel; es muss weiterlaufen. **Keine neue Umrechnung** der Zyklen: Die bereits abgeschlossenen Zyklen der laufenden Generation bleiben, die neuen Werte gelten ab dem nächsten Zyklus.
- **Aktueller Stand:** v0.42.0.

## 1. Umfang (Punkt 195)

Nur die Zahlen in `CYCLE` ändern, die Mechanik bleibt:

| Wert | bisher | neu |
|---|---|---|
| `time` (erster Zyklus) | 180 s | **600 s (10 min)** |
| `timeRatio` (Zuwachs je Zyklus, stufenlos) | 1,1 | **1,32** |
| `nucPerBio` (Nukleotide je Biomasse-Schwelle) | 0,005 | **0,01** (weiter ab Zyklus 4) |
| `dnaPer` (DNA je Zyklus, addiert) | 0,15 | **0,15 (bleibt)** |
| `bio` (Biomasse-Schwelle, ×2 je Zyklus) | 1e4 | bleibt |

Erwartung bei reiner Zeitbremse: Zyklus 8 nach 4,3 h, Zyklus 10 nach 7,8 h, Zyklus 12 nach 14,1 h, Zyklus 13 nach 18,7 h, Zyklus 14 erst nach 24,9 h → **nach 24 h höchstens ×2,95** (Tobis Ziel: „nach 24 h im besten Fall ×3“). Die Zeiten sind die Stellschraube, `dnaPer` nicht ändern.

Kommentar zu `CYCLE` in `data.ts` aktualisieren (Werte und Begründung). Texte in der Oberfläche, die Zeiten oder Prozente nennen, prüfen.

## 2. Simulation und Nachjustieren

Tobi (15.12.): **Wenn dir in der Simulation etwas auffällt, darfst du es anpassen** (Preise, Faktoren, Kurven). Leitplanken:
- Die Zyklen-Werte aus Abschnitt 1 bleiben fest; sie sind Tobis Entscheidung. Weniger DNA aus den Zyklen also nicht über `CYCLE` ausgleichen.
- Ziele halten: DNA ×2–4 je Wechsel (Punkt 171), Pacing aus Punkt 192 (eher etwas langsamer), Generation 4–14 h, Asgard etwa Generation 11–13, Eukaryot lang. Wird die DNA jetzt zu knapp, sind eher die Preise (Gene, Stoffwechsel, Strukturen) oder andere DNA-Faktoren der Hebel.
- Lieber wenige, gezielte Änderungen mit klarer Begründung als ein großes Umbauen; jede Änderung mit Kommentar im Code (Punkt 195) und kurz unter Punkt 195 in GAME_DESIGN.md (was, warum, Sim-Wert vorher/nachher).

`npm run sim` mit beiden Profilen ab Spielstart; im Balancing-Stand von GAME_DESIGN.md vorher (v0.42.0) und nachher (v0.43.0) eintragen:
- Zyklen je Generation und welche Bedingung zuletzt erfüllt wird (Biomasse, Zeit oder Nukleotide); die Nukleotide sollen nicht dauerhaft die alleinige Bremse sein.
- DNA beim Wechsel und Faktor gegenüber der vorigen Generation, Dauer je Generation, Generation beim Erreichen von Proto-Eukaryot, Eukaryot, Asgard.
- Was du zusätzlich angepasst hast und was dir auffiel, aber offen bleibt (für Tobis Test).

## 3. Abschluss

`npm run check` und `npm test` grün (Tests auf die neuen Werte anpassen; ein Test, dass beim Laden eines v0.42-Spielstands die Zyklen erhalten bleiben). Auf 360 px und ≈ 412 px prüfen. `package.json` 0.43.0, CHANGELOG.md (Commit v0.42.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich: Zyklen dauern länger, erster nach 10 min, jeder 32 % länger, brauchen mehr Nukleotide; dazu jede weitere Balancing-Änderung in einem Satz). Punkt 195 abhaken und nach „Erledigt“. Commit „v0.43.0: …“, Tag `v0.43.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

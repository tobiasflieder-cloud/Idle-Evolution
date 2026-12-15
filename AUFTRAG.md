# Aktueller Bauauftrag → v0.43.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** den Punkt **195** (Entscheidung mit allen Zahlen), dazu den Abschnitt **„Balancing-Ziele“ → „Neue Ziele (Tobi, 15.12.)“** (neue Messlatte, ersetzt ältere Zeitangaben), Punkt 194 unter „Erledigt“ (Replikationszyklen, v0.42.0) und Punkt 171 (DNA je Wechsel).
- **Nicht** Teil dieses Auftrags: Stufe Zellverbund (nur Planung) und „Ideen für später“.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Die Zyklen stecken in `src/core/cycles.ts` (`cycleNeed`, `cycleStatus`, `cycleStep`, `cycleDnaMult`) und in `CYCLE` in `src/core/data.ts`; Umrechnung beim Laden in `src/core/save.ts` (`estimateCycles`). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (beide Profile: Bot und „Tobi-Profil“).
- **Spielstände:** Tobi spielt ein laufendes Spiel; es muss weiterlaufen. **Keine neue Umrechnung** der Zyklen: Die bereits abgeschlossenen Zyklen der laufenden Generation bleiben, die neuen Werte gelten ab dem nächsten Zyklus.
- **Aktueller Stand:** v0.42.0.
- **Abgebrochener Bauversuch:** Ein früherer Stand dieses Auftrags (nur Zyklen-Werte, ohne neue Ziele) wurde in Claude Code schon begonnen und von Tobi gestoppt; im Repo ist davon nichts angekommen. Prüfe zuerst `git status`, `git stash list` und lokale Branches/Commits: Was zu diesem Auftrag passt (z. B. die neuen `CYCLE`-Werte), übernehmen; alles, was den neuen Zielen widerspricht (z. B. Balancing auf 4–14-h-Generationen), verwerfen. Im Zweifel sauber vom Stand `origin/claude/confident-bohr-844pwg` neu beginnen.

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

## 2. Neue Ziele, Simulation und Nachjustieren

Tobi hat die Balancing-Ziele neu gefasst (GAME_DESIGN.md, „Neue Ziele (Tobi, 15.12.)“). Kurz:
- Zeiten sind **Kalendertage** (inklusive Offline-Phasen und Nächte).
- Erste Generationen **12–24 h**, spätere **mehrere Tage**.
- **Proto-Eukaryot nach 10–14 Tagen** (Asgard/Kernhülle etwa Generation 11–13), **Eukaryot nach 21–28 Tagen**, Eukaryot bleibt lang.
- DNA je Wechsel etwa ×2–4, vor allem: **jeder Wechsel schaltet etwas frei, wodurch die Zahlen merklich steigen**.
- Kauftempo darf etwas seltener werden (etwa alle 3–8 min aktiv); keine langen Phasen ohne Kauf, weiche Wand am Ende, Bosse halten spürbar auf.

**Simulation umstellen:** Das Tobi-Profil spielt bisher feste 4–14-h-Generationen mit 3 h aktiver Phase. Neu: Kalendertage simulieren, je Tag **etwa 1 h aktiv in etwa 6 Sitzungen à 10 min** (über den Tag verteilt, inkl. einer Nacht von etwa 8–10 h), dazwischen offline **mit der echten Offline-Grenze**; Generationen 12–24 h am Anfang, später mehrere Tage (Wechsel z. B., wenn der nächste Zyklus deutlich länger als ein Tag dauert oder die DNA-Ausbeute je Tag kaum noch steigt). In jeder Sitzung kauft das Profil, was sinnvoll ist (wie bisher), auch mit „Alle +1“. Den Bot sinnvoll anpassen. Ausgabe zusätzlich in **Tagen** (Tag des Erreichens von Proto-Eukaryot, Eukaryot, Asgard, Mitochondrium).

**Offline-Grenze:** `PRESTIGE.offlineBaseHours` **12 statt 8** (Tobi 15.12.), weiter +4 h je *spo0A*. Texte, die 8 h nennen, anpassen.

**Nachjustieren:** Tobi (15.12.): **Wenn dir etwas auffällt, darfst du es anpassen** (Preise, Faktoren, Kurven, Schwellen), um die neuen Ziele zu treffen. Leitplanken:
- Die Zyklen-Werte aus Abschnitt 1 bleiben fest (Tobis Entscheidung).
- Die erste Stunde der ersten Generation soll sich weiter gut anfühlen (Referenz, „Balancing-Ziele“); gestreckt wird vor allem der weitere Verlauf.
- Lieber wenige, gezielte Änderungen mit klarer Begründung; jede mit Kommentar im Code (Punkt 195) und kurz unter Punkt 195 in GAME_DESIGN.md (was, warum, Sim-Wert vorher/nachher).

Im Balancing-Stand von GAME_DESIGN.md vorher (v0.42.0) und nachher (v0.43.0) eintragen:
- Zyklen je Generation und welche Bedingung zuletzt erfüllt wird (Biomasse, Zeit oder Nukleotide); die Nukleotide sollen nicht dauerhaft die alleinige Bremse sein.
- DNA beim Wechsel und Faktor gegenüber der vorigen Generation, Dauer je Generation, Tag und Generation beim Erreichen der Stufen und Bosse.
- Was du angepasst hast und was offen bleibt (für Tobis Test). Wenn die Ziele nur mit großen Umbauten erreichbar wären: die wichtigsten Schritte umsetzen und den Rest als Vorschlag notieren.

## 3. Abschluss

`npm run check` und `npm test` grün (Tests auf die neuen Werte anpassen; ein Test, dass beim Laden eines v0.42-Spielstands die Zyklen erhalten bleiben). Auf 360 px und ≈ 412 px prüfen. `package.json` 0.43.0, CHANGELOG.md (Commit v0.42.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich: Offline-Zeit jetzt 12 h, Zyklen dauern länger, erster nach 10 min, jeder 32 % länger, brauchen mehr Nukleotide; dazu: das Spiel ist auf längere Generationen ausgelegt, und jede weitere Balancing-Änderung in einem Satz). Punkt 195 abhaken und nach „Erledigt“. Commit „v0.43.0: …“, Tag `v0.43.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

# Aktueller Bauauftrag → v0.36.0 und v0.37.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann. Er hat **zwei Teile mit je eigener Version**. Erst Teil A vollständig abschließen (inkl. Tag und Push), dann Teil B.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **168–177** (mit Tobis Entscheidungen) und den Abschnitt „Balancing-Stand“. Dieser Auftrag fasst nur zusammen.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` Werte, `tick.ts` Simulation inkl. `proteinRate`, Wellen/Bosse, DNA beim Generationswechsel; `actions.ts`; `state.ts`; `save.ts`), Oberfläche in `src/ui` (`tabs/CombatTab.svelte`, `tabs/GenerationTab.svelte`, Info-Fenster der Ressourcen). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (Ergebnisse im Balancing-Stand), `npm run analyze -- datei.json`.
- **Spielstände:** Tobi spielt mit bestehendem Spielstand (Stufe Eukaryot, Generation 9). Nichts darf beim Laden abstürzen oder verloren gehen; Migration in `save.ts`. Vorhandene Vorräte (DNA, Proteine) bei geänderten Einheiten sinnvoll umrechnen.
- **Aktueller Stand:** v0.35.0. Punkt 77 ist nur eine Beobachtung, Punkt 174 nur beobachten.

---

# Teil A → v0.36.0: Oberfläche (168, 177)

1. **Kampf-Kopfzeile springt nicht mehr (168):** Kampfkraft-Plakette mit **fester Breite**, Zuwachs („+10,3 %“, `kgain`) mit reserviertem Platz oder als Überlagerung. Vorrats-Kapseln **immer im selben Raster** (z. B. 2 × 2). Regel ergänzen und überall prüfen: Auch kurz auftauchende Elemente (Zuwachs, Hinweise, Abzeichen, „fehlen …“-Zeilen) ändern nie Breite oder Höhe ihrer Nachbarn.
2. **Generation-Reiter (177):** Unter der Schwelle statt „DNA beim Wechsel: 0“ eine Vorschau („ab der Schwelle wären es ca. X DNA“ bzw. „bei 210 µg wären es ca. X DNA“). Leere Zeile „Danach: ×… statt ×…“ ausblenden oder durch die Vorschau ersetzen, solange kein Wechsel möglich ist. Rosa Kasten „noch kein Wechsel möglich“ darf nicht unter die feste DNA-Leiste rutschen (Abstand wie in den anderen Reitern).

**Abschluss Teil A:** `npm run check` und `npm test` grün. `package.json` 0.36.0, CHANGELOG.md (Commit v0.35.0 nachtragen), „Was ist neu“. Punkte 168 und 177 abhaken. Commit „v0.36.0: …“, Tag `v0.36.0`, pushen inkl. Tags.

---

# Teil B → v0.37.0: Großes Rebalancing (169–173, 175, 176)

## B1. Wichtig: Simulation an Tobis echtem Spiel ausrichten
Die bisherige Simulation sagte „Asgard etwa Generation 11–13“, Tobi war aber schon in **Generation 9 Eukaryot**. Deshalb zuerst:
- Die Protokolle in GAME_DESIGN.md (Auswertung v0.35.0) und, falls vorhanden, Tobis Protokoll-Dateien mit `npm run analyze` heranziehen; Kaufverhalten des Bots daran angleichen (z. B. DNA-Polymerase/DNA-Boost kurz vor dem Wechsel hochkaufen, viele Einzelkäufe, „Alle +1“ bei Merkmalen, lange Generationen von 4–14 h).
- Zusätzlich ein Lauf mit „Tobi-Profil“ (lange Generationen, aggressiver DNA-Boost-Kauf) neben dem bisherigen Bot. **Beide** Läufe müssen die Ziele unten erfüllen.

## B2. Änderungen
1. **Protein-Ausbeute mit Obergrenze (169, Variante B):** Startverhältnis R₀ (z. B. 25 : 1 bis 70 : 1, je Stufe eigener Wert erlaubt); Faktoren (Genauere Translation/`protOut`, Plasmid, *Paraloge Gene*, groEL, Meilensteine) senken es bis höchstens **5 : 1**. Ausstoß = Aminosäuren ÷ max(5, R₀ ÷ Faktoren). Alle Protein-Preise und -Bedarfe so teilen, dass das Tempo bis zur Grenze etwa gleich bleibt. An der Grenze: weitere Ausbeute-Stufen wirken als Durchsatz oder werden „Maximum erreicht“ (Vorschlag in GAME_DESIGN.md notieren). Anzeige im Fenster: „aktuell 9 : 1 (bestenfalls 5 : 1)“.
2. **Proteine ab Proto-Eukaryot (175):** zusammen mit 1. so einstellen, dass Protein-Freischaltungen am Generationsstart nicht sofort viele Stufen hochgekauft werden können. Ursache der hohen Startrate finden (Gene/DNA-Boni) und dämpfen bzw. Protein-Kosten stärker anheben als Biomasse-Kosten.
3. **Sparphasen (170):** Kostenkurven steiler und/oder Multiplikatoren dämpfen, damit man in späten Generationen öfter 10–30 min auf einen größeren Kauf spart. Neue Kennzahl in der Simulation: Käufe je aktiver Stunde und Median-Wartezeit bis zum nächsten Kauf, je Generation.
4. **DNA über Generationen dämpfen (171):** Langes Spielen innerhalb einer Generation bleibt lohnend. DNA-Polymerase deutlich abschwächen, DNA-Formel so dämpfen, dass ein Wechsel etwa **×2–4** des vorigen bringt (statt bis ×200). Faktor ×700 des eukaryotischen Genoms anpassen, damit Gene ab dem Eukaryoten nicht gratis werden.
5. **Kernhülle mit Generations-Tor (172):** zusätzlich Mindest-Generation (etwa ab Generation 10, Feinwert per Simulation passend zu „nach 10–15 Generationen“), Anzeige „ab Generation X“ wie bei Punkt 156.
6. **Bosse mit festem Sprung (173):** Boss-Wellen mit festem, großem Stärkesprung gegenüber der Welle davor (Größenordnung ×10 Lebenspunkte, per Simulation); keine Kopplung an Generation/DNA. Bosse sollen spürbar aufhalten.
7. **Ressourcen beim Eukaryoten (176):** Aminosäure-Leerlauf ab Golgi-Freischaltung und ATP-Defizit (Bedarf etwa 733 k bei 254–298 k) untersuchen und glätten.

## B3. Ziele der Simulation (beide Profile)
- Generationsdauer weiter etwa 4–14 h (passt laut Tobi).
- DNA-Zuwachs je Generationswechsel etwa ×2–4, keine Sprünge über ×10.
- Asgard etwa Generation 11–13, Proto-Eukaryot danach mehrere Generationen, Eukaryot lang (große Neuerungen mit Pausen von 4–5 Generationen erlaubt).
- Bosse: kein Boss fällt regelmäßig in der ersten Minute nach dem Boss-Stopp.
- Späte Generationen: Median-Wartezeit bis zum nächsten größeren Kauf spürbar (Richtwert mehrere Minuten, gelegentlich 10–30 min).
- Ergebnisse vorher/nachher im Balancing-Stand eintragen, mit beiden Profilen.

## B4. Abschluss Teil B
`npm run check` und `npm test` grün (Tests: Protein-Grenze 5 : 1, Migration bestehender Vorräte, Boss-Sprung, Generations-Tor Kernhülle). `package.json` 0.37.0, CHANGELOG.md, „Was ist neu“ (kurz, für Tobi verständlich; ruhig ehrlich: „Fortschritt etwas langsamer, Bosse härter“). Punkte 169–173, 175, 176 abhaken und nach „Erledigt“; 174 als Beobachtung offen lassen. Commit „v0.37.0: …“, Tag `v0.37.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

# Bauauftrag v0.44.0 (Tobi, 15.12.2026)

Punkte **196, 197, 198, 199** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Dort stehen alle Details und Entscheidungen; dieser Auftrag fasst sie zusammen.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 196–199, „Balancing-Ziele“).
- **Wichtige Dateien:** Spiellogik `src/core/` (`tick.ts` Raten, `data.ts` Konstanten, `state.ts` Spielstand, `save.ts` Migration), Oberfläche `src/ui/` (`components/ResourceBar.svelte`, `resStatus.ts`, `tabs/CellTab.svelte`).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (Simulation inkl. Tobi-Profil).
- **Spielstand:** Bestehende v0.43-Spielstände müssen weiterlaufen. Bei Punkt 196 keine Umrechnung laufender Generationen: Die neue Kurve gilt ab dem nächsten Zyklus.

## Reihenfolge

1. **198 – Enzyme in die Leiste (Stufe 1):** `barCols` bekommt den Spielstand (oder `enzymeEra`) mit. Stufe 1 mit `run.enzymeEra`: `['biomasse', 'aminosaeure', 'protein', 'enzym']`, ohne: wie bisher mit `nukleotid`. Ab Stufe 2 unverändert. Alle Aufrufer anpassen (`ResourceBar.svelte`, `hiddenWarn`). Die Nukleotide erscheinen dann nur in der Übersicht und lösen bei Mangel den Warnpunkt aus. Test in `v040.test.ts` (erwartet bisher `enzym` in `hiddenWarn` auf Stufe 1) anpassen.
2. **199 – Chaperon-Hinweis kürzen:** In `tabs/CellTab.svelte` (Fall `chaperon`, „Ausbau möglich“) den Text so kürzen, dass Ziel- und Ist-Wert bei 360 px Breite sichtbar sind, z. B. „Ausbau möglich: bis 308/s falten (jetzt 92,4/s)“. Einzeilig mit Antippen-zum-Aufklappen bleibt. Den Globin-Hinweis nach demselben Muster prüfen.
3. **197 – Ribosomen-Hinweis mit trpL:** zwei Fälle wie in GAME_DESIGN.md beschrieben (mit trpL unter der Obergrenze: gelber/neutraler Hinweis mit berechnetem Grenzertrag eines Ribosoms; sonst roter Hinweis wie bisher). Bot/Kauflogik prüfen (`riboLimit === 'amino'`).
4. **196 – Zyklen ab Nummer 17 langsamer verlängern:** bis Zyklus 16 unverändert (10 min, +32 %), ab 17 nur +10 % je Zyklus (z. B. `CYCLE.slowFrom` 17, `timeRatioLate` 1,1). In der Simulation ausgeben, welche Bedingung zuletzt erfüllt wird, und prüfen, ob die DNA je Wechsel im Ziel bleibt (×2–4; Proto-Eukaryot Tag 10–14, Eukaryot Tag 21–28). Ergebnis in den Balancing-Stand von GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; neue Tests in `src/core/v044.test.ts` (Leiste Stufe 1 mit/ohne Enzyme, Warnpunkt Nukleotide, Zyklus-Wartezeiten 16/17/18, trpL-Hinweis-Fälle).
- Version in `package.json` auf **0.44.0**.
- `CHANGELOG.md`: neuer Abschnitt v0.44.0 (Commit-Zeile in der Tabelle ergänzen).
- „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 196–199 in GAME_DESIGN.md abhaken (✅) und nach „Erledigt“ verschieben.
- Tag `v0.44.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

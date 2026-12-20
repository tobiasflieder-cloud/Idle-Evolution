# Bauauftrag v0.56.1 (Tobi, 20.12.2026): Fehler – Labor bekommt keine Aminosäuren

Punkt **232** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“ (Hintergrund Punkt 229). Kleiner, dringender Fix.

## Einstieg

- **Projekt:** „Idle Evolution“, Svelte 5 + TypeScript + Vite, Tests mit Vitest. Branch `claude/confident-bohr-844pwg` (vorher `git pull`). Zuerst `CLAUDE.md`, dann Punkte 229 und 232 in `GAME_DESIGN.md`.
- **Datei:** `src/core/tick.ts` (Aminosäure-Verteilung ab „Punkt 229 (v0.56.0)“: `AMINO_RESERVE`, `nucWant`, `synthDraw`, `aminoUse`, `nucDeNovo`, `synthAa`).
- **Werkzeuge:** `npm run check`, `npm test`.

## Umsetzung

1. Innerhalb der Reserve das **Labor vor De novo** bedienen: Ribosomen (mindestens 75 % des Zustroms) → Labor (aus der Reserve, nur was die laufenden Aufträge brauchen) → De-novo-Nukleotide (Rest der Reserve) → was dann noch übrig ist, an die Ribosomen.
2. Anzeige „gebremst: …“ am Labor-Platz nur, wenn das Labor wirklich weniger bekommt, als es braucht.
3. Aminosäure-Aufschlüsselung (Ressourcen-Fenster) um die Zeile „Labor“ ergänzen, damit man sieht, wohin die Aminosäuren gehen.

## Abschluss

- `npm run check` und `npm test` grün; Test in `src/core/v056.test.ts` oder neu `v0561.test.ts`: Labor-Auftrag mit Aminosäuren läuft in normaler Dauer, wenn De novo mehr als die Reserve will; Ribosomen ≥ 75 %.
- Version **0.56.1** in `package.json`; `CHANGELOG.md` (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (kurz: Labor-Aufträge mit Aminosäuren laufen wieder).
- Punkt 232 abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.56.1` setzen. **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

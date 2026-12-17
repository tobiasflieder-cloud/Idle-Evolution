# Bauauftrag v0.50.0 (Tobi, 17.12.2026): Balancing auf den Ziel-Spieler

Punkt **213** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“ (dazu Punkt 212 und „Balancing-Stand v0.49.0“).

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 213, 212, „Balancing-Stand v0.49.0“ und „v0.48.0“, „Balancing-Ziele“, Spielrhythmus).
- **Wichtige Dateien:** `src/core/sim.test.ts` (Simulation, Profile, `SIM_SESS_MIN`, `SIM_TOBI_MIN_H`, `SIM_TOBI_TARGET`, `SIM_TOBI_MAX_H`), `src/core/data.ts` (Gen-Preise `kernhuelle`, `eukaryot`; `WAVE.rampFrom`/`rampStep`, `ramp1`; `ASGARD.strength`).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** keine Migration nötig.

## Problem

In v0.49.0 wurde das Tobi-Profil auf 30-min-Sitzungen gestellt (~3 h/Tag), um Tobis schnellen Verlauf zu treffen. Ziel des Spiels ist aber: **ein paar Mal am Tag etwa 10 min**. Tobis echtes Verhalten (Protokoll 13.–17.12.): **~44 Kurzbesuche/Tag, Median 1,4 min, keiner über 10 min, ~70 min/Tag**. Sein Tempo kommt vom häufigen Nachkaufen, nicht von langen Sitzungen. Folge: Kernhülle 2e7, Eukaryot 2,5e14 und eine steile Rampe 31–40 sind auf ein Verhalten balanciert, das weder Ziel noch Tobi ist.

## Umsetzung

1. **Profile in der Simulation:**
   - **Ziel-Profil (Standard für alle Tagesziele):** 6 Besuche/Tag à 10 min, über den Tag verteilt, Nacht offline (Stand vor v0.49.0 als Ausgangspunkt nehmen). Wechsel-Entscheidung wie ein vernünftiger Spieler (nicht an Tobi angepasst).
   - **Vielspieler-Profil (Gegenprobe):** ~40 Besuche/Tag à 1–2 min, ~70 min/Tag, Nacht offline. Darf schneller als die Zieltage sein.
   - Die 30-min-Einstellung aus v0.49.0 als Standard entfernen (Schalter darf bleiben). Profile und Schalter in GAME_DESIGN.md kurz dokumentieren.
2. **Neu balancieren auf das Ziel-Profil:** Kernhülle, Eukaryot-Gen, Rampe 31–40 (`rampStep`) und `ASGARD.strength` so einstellen, dass:
   - Proto-Eukaryot **Tag 10–14**, Eukaryot **Tag 21–28**, DNA je Wechsel ×2–4;
   - Punkt 212 gilt: Asgard fällt etwa dann, wenn auch die DNA für die Kernhülle reicht; die höchste Welle steigt je Generation weiter, kein Feststecken an einer Welle über mehrere Generationen; keine langen Boss-Wartezeiten.
3. **Gegenprobe Vielspieler:** gleiche Kennzahlen ausgeben; prüfen, dass keine Wand und kein Durchrauschen entsteht (z. B. nicht mehrere Stufen an einem Tag).
4. Ergebnis als „Balancing-Stand v0.50.0“ in GAME_DESIGN.md (beide Profile: Tage/Generationen der Meilensteine, höchste Welle je Generation, Boss-Wartezeiten, DNA je Wechsel; Vergleich zu v0.48.0 und v0.49.0).

## Abschluss

- `npm run check` und `npm test` grün.
- Version in `package.json` auf **0.50.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz: Preise für Kernhülle/Eukaryot und Wellen 31–40 neu eingestellt).
- Punkt 213 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.50.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

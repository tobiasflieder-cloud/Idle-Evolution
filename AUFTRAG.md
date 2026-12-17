# Bauauftrag v0.51.0 (Tobi, 17.12.2026): DNA ohne Rekord-Dämpfung

Punkt **214** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“ (Hintergrund: Punkt 171, „Balancing-Stand v0.50.0“, Punkt 213 Ziel-Profil).

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 214, 171, 213, „Balancing-Stand v0.50.0“, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/core/actions.ts` (`dnaBreakdown`, `dnaDamping`, `dnaRecordOf`, `dnaGainIn`), `src/core/data.ts` (`DNA_DAMP`, `PRESTIGE.dnaBase`/`dnaExp`, `DNA_BOOST`, `CYCLE.dnaPer`, Gene `dnaE`, `gyrA`, `telomer`, `histon`, Nukleoid-DNA), Aufschlüsselung im Reiter Evolution → Generation, `src/core/sim.test.ts` (Ziel-Profil und Vielspieler).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** `dnaRecord` bleibt im Spielstand (nur noch Statistik); keine Migration nötig.

## Problem

Die Rekord-Dämpfung (bis 2× Rekord voll, darüber Exponent 0,3, ohne Untergrenze) erscheint als „Über dem Rekord ×0,65“ und wird kleiner, je länger man wartet. Das fühlt sich wie eine Strafe an. Zweck war, das Hochschaukeln DNA → Gene → mehr DNA zu verhindern und sehr lange Generationen unattraktiv zu machen.

## Umsetzung

1. **Rekord-Dämpfung entfernen:** `dnaDamping` und der Faktor „Über dem Rekord“ entfallen (inkl. Texte, Hinweise, Tests). `DNA_DAMP` entfernen oder stilllegen.
2. **(1) Abflachende Grundkurve:** Die Basis aus der maximalen Biomasse (`dnaBase × (Biomasse/Schwelle)^dnaExp`) so umbauen, dass sie nach oben von selbst abflacht (z. B. Exponent sinkt mit der Größe, oder logarithmischer Anteil). Keine Abhängigkeit vom Rekord, kein Abzugsfaktor; die Zahl in der Aufschlüsselung wächst mit der Biomasse immer weiter, nur immer langsamer. Kurz in GAME_DESIGN.md beschreiben (Formel und Beispielwerte).
3. **(3) Rückkopplung bremsen:** Alle DNA-Multiplikatoren durchgehen (Gene dnaE, gyrA, Telomerase, Histone; DNA-Polymerase/Replikation; Replikationszyklen; Nukleoide/Zellkern; Methionin-Synthase) und dort begrenzen, wo sie sich über Generationen hochschaukeln: festes Maximum, flacherer Zuwachs oder steilere Preise. Ziel: DNA je Wechsel bleibt ×2–4, auch wenn man eine Generation deutlich länger laufen lässt.
4. **Balancing per Simulation** (Ziel-Profil 6 × 10 min als Grundlage, Vielspieler als Gegenprobe; Vergleich mit v0.50.0):
   - Ziele: Proto-Eukaryot **Tag 10–14**, Eukaryot **Tag 21–28**, DNA je Wechsel **×2–4**; Punkt 212 weiter erfüllt (Asgard etwa mit der DNA).
   - Zusätzliche Prüfung „lange Generation“: dieselbe Generation 1,5× und 3× so lange laufen lassen; DNA darf steigen, aber deutlich unterproportional (ungefähr in der Größenordnung wie bisher mit Dämpfung).
   - Kein Hochschaukeln über 20+ Generationen (DNA je Wechsel nicht steigend über ×4).
   - Ergebnis als „Balancing-Stand v0.51.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v051.test.ts` (kein Faktor „Über dem Rekord“ mehr; alle Faktoren der Aufschlüsselung ≥ 1; Grundkurve monoton steigend und abflachend; DNA bei 3× Biomasse deutlich weniger als 3×).
- Version in `package.json` auf **0.51.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz: kein Rekord-Abzug mehr, DNA wächst bei langen Generationen einfach langsamer).
- Punkt 214 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben; bei Punkt 171 vermerken „Rekord-Dämpfung durch 214 ersetzt“.
- Tag `v0.51.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

# Bauauftrag v0.54.0 (Tobi, 20.12.2026): Labor aufräumen

Punkt **225** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Alle Details und Entscheidungen stehen dort (dazu Punkt 221).

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch, dunkles Design). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 225, 221, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/ui/tabs/SynthTab.svelte` (Labor), `src/core/synth.ts` (`RECIPES`, `recipeCost`, `cancelOrder`, Wiederholen, `labStocks`), `src/ui/components/Icon.svelte` und `Amt.svelte` (Symbole, Farbcode), Farbvariablen `--r-*`, Reiter Evolution (feste DNA/Nukleotid-Zeile als Vorbild), `src/core/sim.test.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** laufende Aufträge bleiben; keine Migration nötig.

## Umsetzung

1. **Abbrechen:** „Abbrechen“ schaltet für diesen Platz auch „Automatisch wiederholen“ aus; ein Tipp reicht, der Auftrag startet nicht neu.
2. **Cofaktor-Symbole:** Jeder Cofaktor bekommt ein eigenes Piktogramm auf **kräftig farbigem Kästchen mit weißem Symbol** (Kästchen ~22 px, leicht gerundet, Symbol ~15 px), überall gleich: feste Vorratszeile, Aufträge, Ausbau-Kosten, Hinweise.
   - NAD⁺ Blitz, blau · FAD Flamme, gelb/ocker · Coenzym A Kettenglied, türkis · Häm Sechseck/Ring, rot · Biotin Klammer, lila · Pyridoxalphosphat Schlüssel, grün · Folat Punkt im Kreis, orange · Cobalamin (B12) Stern, rosa.
   - Farben gegen die Ressourcenfarben der Leiste abgleichen (z. B. Lipide vs. Biotin) und bei Kollision den Farbton verschieben. Neue Variablen `--c-<cofaktor>` o. ä.
3. **Feste Vorratszeile im Labor:** direkt unter der Ressourcenleiste, scrollt nicht mit (wie die DNA/Nukleotid-Zeile im Reiter Evolution): Einsatz-Ressourcen (Biomasse, Nukleotide, Aminosäuren, Lipide) kompakt mit Symbol und Zahl, darunter die Cofaktoren nur als farbige Kästchen mit Zahl (eine Zeile, ohne Namen; gesperrte gedimmt). Die großen Cofaktor-Kacheln oben im Labor entfallen.
4. **Erklärtexte hinter i-Symbol:** In der Auftragsauswahl die grauen Erklärtexte entfernen; kleines **i** am Namen klappt den Text auf. Antippen des i startet keinen Auftrag. Gleiches für den Hinweis am Ende der Liste und, wo sinnvoll, im Synthese-Baum.
5. **Feste Preise:** Einsatz je Auftrag nicht mehr an die laufende Produktion gekoppelt (`recipeCost`), sondern feste Werte je Stufe (Tabellen für Stufe 2 und 3); Aminosäuren „nach und nach“ mit fester Rate. Per Simulation (Ziel-Profil, Gegenprobe Vielspieler) so wählen, dass Aufträge zu Beginn einer Generation spürbar kosten und später günstiger werden; Tagesziele (Proto-Eukaryot Tag 10–14, Eukaryot Tag 21–28) halten. Hinweistext anpassen. Ergebnis kurz als „Balancing-Stand v0.54.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v054.test.ts` (Abbrechen schaltet Wiederholen aus; Preise unabhängig von der Produktionsrate; jeder Cofaktor hat Symbol und Farbe).
- Danach einen Screenshot des Labors (360 px Hochformat) unter `docs/labor.png` ablegen.
- Version in `package.json` auf **0.54.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkt 225 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.54.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

# Bauauftrag v0.55.0 (Tobi, 20.12.2026): Labor als dauerhaftes System

Punkte **226** und **227** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Alle Details und Entscheidungen stehen dort (Hintergrund: Punkte 221, 225, 207, 213).

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch, dunkles Design). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 226, 227, 225, „Balancing-Stand v0.54.0“, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/core/synth.ts` (`RECIPES`, `SYNTH_UPS`, Preise, Dauer, Ertrag, Zurücksetzen beim Wechsel), `src/ui/tabs/SynthTab.svelte`, `src/core/actions.ts` (Generations- und Stufenwechsel), `src/core/state.ts`/`save.ts` (Spielstand, Migration), `src/core/data.ts` (Gene Stufe 2/3, Preise), `src/core/offline.ts` + `src/ui/App.svelte` („Willkommen zurück“), `src/core/sim.test.ts` (`SIM_PROFILE=ziel` / `viel`).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.

## 1. Labor dauerhaft (227)

1. **Nicht mehr zurücksetzen:** Ausbauten, Cofaktor-Vorräte, Plätze und laufende Aufträge bleiben beim **Generationswechsel und beim Stufenwechsel** erhalten. Texte wie „Alles hier gilt nur für diese Generation“ anpassen.
2. **~100 Stufen je Ausbau** (vor allem Wirkungs-Ausbauten; Ausbau-Zweig wie Plätze/Tempo/Ertrag sinnvoll erweitern, Plätze bleiben begrenzt): kleine Schritte (Größenordnung +2 % je Stufe), exponentielle Preise, **Meilenstein alle 25 Stufen** mit spürbarem Sprung (Anzeige des nächsten Meilensteins).
3. **Labor-Ertrag über den Stammbaum:** neue Gene in Stufe 2 und 3, die den Ertrag aller Aufträge erhöhen (biologisch begründet, z. B. Vitamin-Transporter, Cofaktor-Recycling), passend in den Stammbaum einsortiert (Punkt 209: keine langen Linien).
4. **Gerichtete Evolution der Synthesewege:** Zähler fertiger Synthesen je Weg; jede erhöht den Ertrag dieses Wegs dauerhaft ein wenig. Anzeige „Erfahrung“ je Syntheseweg mit Balken und aktuellem Bonus. Schrittgröße per Simulation so, dass über die Zeit als Proto-Eukaryot (~2 Wochen Ziel-Profil) etwa **+50 bis +100 %** zusammenkommen (Größenordnung 0,05–0,1 % je Synthese).
5. **Längere Aufträge:** etwa ×10 (NAD⁺ ~30 min, FAD/CoA ~50 min, Häm ~80 min, Biotin/B6 ~100 min, Folat ~2,5 h, B12 ~5 h). Feste Preise aus v0.54 passend nachziehen.
6. **Migration:** bestehende Labor-Stufen auf die neue Skala umrechnen (gleiche Wirkung wie vorher), Vorräte und Plätze behalten; Erfahrung startet bei 0.

## 2. „Willkommen zurück“ mit Labor (226)

- Fertige Aufträge und hergestellte Cofaktoren der Abwesenheit (z. B. „Labor: NAD⁺ +6 (3 Aufträge), FAD +2“, mit den Cofaktor-Symbolen aus 225), dazu Erfahrungs-Fortschritt, falls ein Weg spürbar zugelegt hat.
- Freie Plätze jetzt (z. B. „Platz 2 frei, Einsatz fehlt“).

## 3. Balancing per Simulation

Das Labor soll **bewusst ein großer Hebel** werden. Den Rest so anpassen, dass Generationen und Stufen **nicht zu schnell** werden (Preise/Startwerte Stufe 2/3, DNA-Preise von Mitochondrium und Eukaryot, ggf. Wirkung je Labor-Stufe).

- Ziel-Profil (6 × 10 min) als Grundlage, Vielspieler als Gegenprobe; Vergleich mit v0.54.0.
- Ziele: Proto-Eukaryot **Tag 10–14**, Mitochondrium nach **1–2 Tagen** als Proto-Eukaryot, Eukaryot **Tag 21–28**, DNA je Wechsel ×2–4 bei üblicher Länge, Energie-Auslastung 50–90 %.
- Kennzahlen: Labor-Stufen und Erfahrung über die Zeit, Anteil des Labors an Produktion und DNA, Käufe in den ersten 15/30 min nach einem Wechsel.
- Ergebnis als „Balancing-Stand v0.55.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v055.test.ts` (Labor bleibt bei Generations- und Stufenwechsel; Meilenstein-Sprung bei 25/50/75/100; Erfahrung steigt je fertiger Synthese; Gen erhöht Ertrag; Migration alter Stufen mit gleicher Wirkung; Offline-Bilanz listet Labor).
- Version in `package.json` auf **0.55.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache: Labor bleibt jetzt dauerhaft, viele Stufen, Erfahrung).
- Punkte 226 und 227 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben; Abschnitt zum Labor in GAME_DESIGN.md aktualisieren.
- Tag `v0.55.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

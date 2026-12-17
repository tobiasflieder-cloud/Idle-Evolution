# Bauauftrag v0.49.0 (Tobi, 17.12.2026): Stammbaum aufräumen, Asgard-Anstieg, „Noch X DNA“

Punkte **209** und **212** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Analyse, Entscheidungen und Beispiele stehen dort.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 209, 212, „Balancing-Stand v0.48.0“, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/ui/components/GeneTree.svelte` (Zeichnung, `label` je Gen), `src/core/data.ts` (`GENES`: `branch`, `tier`, `col`, `parents`; `WAVE`, Boss-Sprünge, `ASGARD`, `waveDef` Stufe 1), `src/core/tick.ts` (Wellenwerte), `src/ui/tabs/GenerationTab.svelte` (Karte „Nächste Evolution“), Simulation (`npm run sim`, Tobi-Profil).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** keine Migration nötig (nur Anordnung und Werte).

## 1. Stammbaum (Punkt 209), alle drei Stufen

Problem: Linien zwischen Genen laufen teils quer durch den ganzen Baum (Beispiele in Punkt 209, z. B. rrn → paralog → isel, mur → tra, quorum → operon).

- **Umsortieren:** Kreuzungs-Gene zwischen ihre Eltern-Äste legen; Ast-Reihenfolge (heute Wachstum 0, Stoffwechsel 1, Kampf 2, Erbgut 3) je Stufe so wählen, dass oft verbundene Äste nebeneinander liegen. Ast-Zugehörigkeit (`branch`), Eltern und Freischaltungen bleiben inhaltlich gleich; nur `tier`/`col` und ggf. die Ast-Reihenfolge ändern.
- **Fernverbindungen als Schild:** Linien nur zwischen Nachbar-Spalten und höchstens eine Ebene Abstand. Weiter entfernte Voraussetzungen als kleines Schild am Gen („braucht auch: rrn“), mit dem Namen, den die Karte des Eltern-Gens zeigt; erfüllt = abgehakt/gedimmt.
- **Rechtwinklige Linien:** mit Knick in der Lücke zwischen den Ebenen, nie unter einer Gen-Karte durch.
- **Klarere Wirkungs-Bezeichnungen:** Labels sagen, *was* mehr wird: „Proteine pro Aminosäure“ (paralog), „Enzyme pro Sekunde“ (dnaK), „Enzyme/s und Lebenspunkte der Jägerzellen“ (rpoH), „Lebenspunkte der Jägerzellen“ überall ausgeschrieben. Alle übrigen Labels nach diesem Muster prüfen.
- Ziel: nach dem Umbau in Stufe 1–3 keine Linie über mehr als eine Nachbarspalte. Ein Test prüft das anhand der Daten (Linie nur bei |Δcol| ≤ 1,5 und Δtier ≤ 1,5, sonst Schild).
- Danach je Stufe einen Screenshot des Stammbaums (Handy-Hochformat, 360 px) unter `docs/stammbaum-stufe1.png` usw. ablegen, damit Tobi vergleichen kann.

## 2. Asgard und die Wellen davor (Punkt 212)

Tobi schlug Asgard (Welle 40) in Generation 7 nach ~3,5 Tagen, die Kernhülle braucht aber 8e5 DNA (noch ~4–5 Generationen). Das wirkt wie „geschafft, aber es geht nicht weiter“.

- **Asgard schwerer** (heute `ASGARD.strength` 8) und **Wellen etwa 31–39 ansteigend schwerer** (sanfte Rampe, keine Stufe), sodass die höchste Welle je Generation weiter ein paar Wellen steigt und Asgard ungefähr dann fällt, wenn auch die DNA für die Kernhülle reicht. Kein langes Feststecken an einer einzelnen Welle (Boss-Wartezeiten messen).
- **Tobi-Profil anpassen:** Tobi ist im Kampf deutlich schneller als das Profil (Asgard Gen. 7 statt 8, kürzere Generationen; DNA je Generation zuletzt 2,1 k / 5,2 k / 11,6 k). Das Profil so nachstellen, dass es diesen Verlauf ungefähr trifft, und erst dann balancieren.
- **Ziele halten:** Proto-Eukaryot Tag 10–14, Eukaryot Tag 21–28, DNA je Wechsel ×2–4. Kennzahlen je Generation (Stufe 1): höchste Welle, Generation/Tag Asgard-Sieg vs. Generation/Tag „DNA reicht für Kernhülle“, Boss-Wartezeiten 31–40.
- Ergebnis als „Balancing-Stand v0.49.0“ in GAME_DESIGN.md.

## 3. „Noch X DNA“ (Punkt 212)

Karte „Nächste Evolution“ (`GenerationTab.svelte`, auch beim Eukaryot-Gen): statt „✗ DNA 72,9 / 800 k“ nur **„Noch X DNA“** (fehlende Menge). Ist genug da: „✓ DNA“. Keine Schätzung in Generationen.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v049.test.ts` (keine lange Linie ohne Schild in Stufe 1–3; Wellen 31–40 steigen monoton ohne Sprung über dem üblichen Boss-Sprung; Anzeige „Noch X DNA“).
- Version in `package.json` auf **0.49.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 209 und 212 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.49.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

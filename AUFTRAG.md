# Bauauftrag v0.61.0 (Tobi, 21.12.2026): DNA-Gene flacher, Stufe 2 länger und tiefer

Punkt **245** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Alle Zahlen aus Tobis Protokoll und der DNA-Aufschlüsselung stehen dort (dazu Punkte 213, 214, 218, 219).

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkt 245, 214, „Balancing-Stand v0.58.0“, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/core/data.ts` (`GENES`: `gyrA`, `histon`, `dnaE`, alle `stage: 2`-Gene, `eukaryot`, `GENE_SCALE`), `src/core/actions.ts` (`geneMult`, `dnaBreakdown`, `geneCost`), `src/core/sim.test.ts` (`SIM_PROFILE=ziel` / `viel`, Startzustand).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.

## Problem (kurz)

Tobi ist nach ~4 Proto-Eukaryot-Generationen (Tag 9–10) beim Eukaryoten (Gen kostet 250 M; Vielspieler-Simulation v0.58: Tag 22,5), und der Stufe-2-Stammbaum ist nach 3 Generationen fast komplett am Maximum. DNA beim Wechsel 214 M = Basis 308 × Multiplikatoren; allein **gyrA Stufe 9 ×68,7** (×1,6 je Stufe), Histone ×11,4, dnaE ×4,8 → zusammen ~×3.700.

## Umsetzung

1. **DNA-Gene flacher (Ursache):** gyrA, Histone, dnaE (und alle weiteren Gene/Ausbauten, die DNA multiplizieren, prüfen) so umbauen, dass **kein einzelnes Gen die DNA dominiert**: z. B. Stufen addieren sich (1 + x·Stufe) statt sich zu multiplizieren, oder deutlich kleinerer Zuwachs je Stufe. Ziel: Produkt aller DNA-Gene bei voll ausgebauten Genen höchstens etwa zweistellig. Texte/Infotexte anpassen. Bestehende Stufen bleiben (nur die Wirkung ändert sich); in „Was ist neu“ erwähnen.
2. **Simulation an Tobis Verlauf angleichen (wie Punkt 213):** Vielspieler-Profil mit realistischem Startzustand in Stufe 2 (Labor-Stufen und Erfahrung wie bei Tobi nach ~2 Tagen dauerhaftem Labor; Gene zu heutigen Preisen) und Gegenprobe mit seinen Zahlen (DNA je Proto-Generation 4,2 M → 28 M → 67 M, Eukaryot nach ~4 Generationen). Erst wenn die Simulation Tobis Verlauf vor der Änderung ungefähr trifft, balancieren.
3. **Stufe 2 länger und tiefer:**
   - Tagesziele (Ziel-Profil): Proto-Eukaryot Tag 10–14, Mitochondrium nach 1–2 Tagen, **Eukaryot Tag 21–28**; Vielspieler (Tobi) **etwa eine Woche als Proto-Eukaryot** oder mehr. Eukaryot-Preis und Mitochondrium-Preis entsprechend.
   - Stufe-2-Gene **tiefer**: höhere Maxima und steilere Preise, sodass sie über die ganze Stufe reichen (Vorbild Aktin/Tubulin mit 50 Stufen). Kennzahl der Simulation: Anteil der Stufe-2-Zeit, in der kein neues Gen bezahlbar ist (Ziel: klein, keine Phase > 1 Tag ohne Kaufmöglichkeit im Stammbaum).
   - **Zwischenziele** (Meilensteine bei DNA-Mengen in Stufe 2, neue Gene im hinteren Teil): **nur als Vorschlag** mit Biologie in GAME_DESIGN.md unter Punkt 245 festhalten, **nicht bauen** – Tobi entscheidet.
4. DNA je Wechsel bei üblicher Länge ×2–4 (lange Generationen dürfen mehr, Punkt 218); Stufe 1 (Proto-Eukaryot Tag 10–14, Asgard etwa mit der DNA) darf sich durch die flacheren DNA-Gene nicht verschieben – ggf. nachziehen.
5. Ergebnis als „Balancing-Stand v0.61.0“ in GAME_DESIGN.md (beide Profile, Vergleich v0.58/v0.60, DNA-Aufschlüsselung eines typischen Wechsels).

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v061.test.ts` (Produkt der DNA-Gene bei Maximum ≤ Grenzwert; Simulation: Eukaryot im Zielfenster; keine Stufe-2-Phase > 1 Tag ohne Kauf).
- Version in `package.json` auf **0.61.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache: DNA-Gene wirken flacher, Stufe 2 länger, mehr Gen-Stufen).
- Punkt 245 in GAME_DESIGN.md abhaken (✅) bis auf die Zwischenziele (bleiben offen als Vorschlag), nach „Erledigt“ verschieben.
- Tag `v0.61.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

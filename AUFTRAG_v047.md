# Bauauftrag v0.47.0 (Tobi, 16.12.2026): Kampf mit Fähigkeiten und Gegnertypen

**Erst umsetzen, wenn v0.46.0 (`AUFTRAG.md`) fertig, getaggt und gepusht ist.** Dann diesen Auftrag umsetzen und am Ende diese Datei löschen.

Grundlage: Punkt **210** in `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Dort stehen Problem, Entscheidungen und offene Vorschläge.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Abschnitt „Kampf“, Punkte 210, 119, 120, 202, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/core/data.ts` (`TRAITS`, `COMBAT_ENZ`/`CENZ`, `WAVE`, `ENEMY_NAMES`, `BOSSES`, `ASGARD`, `waveDef` Stufe 1 um Zeile 945), `src/core/tick.ts` (Kampfwerte um Zeile 244, Boss-Bonus Zeile 320 und 720), `src/core/actions.ts` (Kampf-Enzyme kaufen, Bulk `cenz`), `src/core/state.ts` und `save.ts` (Spielstand, Migration), `src/ui/tabs/CombatTab.svelte`, `src/ui/components/BattleArena.svelte`, Bot/Kauflogik der Simulation.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.

## Ziel

Heute sind alle Kampf-Upgrades Multiplikatoren auf dieselbe Kampfkraft: „alles aufwerten“ ist immer richtig, ein einzelnes Upgrade spürt man kaum, Bosse laufen nach „warten → alles kaufen → platt“. Neu: **Fähigkeiten** wirken je nach **Gegnertyp** stark oder schwach (wie Elemente in Fantasy). Der Kampf bleibt automatisch.

## Umsetzung (nur Stufe 1, Prokaryot)

1. **Gegnertypen:** `gram-` (Gram-negativ), `gram+` (Gram-positiv), `biofilm`, `archaeon`. Jede Welle der Stufe 1 bekommt einen Typ:
   - Welle 1–10: gemischt, normale Wellen abwechselnd Gram-negativ/Gram-positiv (lehrt das System).
   - 11–20 Gram-negativ, 21–30 Gram-positiv, 31–39 Biofilm, 40 Asgard-Archaeon.
   - Bosse passend benennen (Vorschlag, biologisch prüfen): 5 Bdellovibrio (Gram−), 10 Bacillus-Kolonie (Gram+), 15 Myxobakterien-Schwarm (Gram−), 20 Pseudomonas (Gram−), 25 Streptomyces (Gram+), 30 Staphylokokken-Haufen (Gram+), 35 Biofilm-Konsortium (Biofilm), 40 Asgard-Archaeon. Bakteriophage T4 und Cyanobakterien-Matte entfallen in Stufe 1 (Viren sind kein Bakterium; die Matte passt nicht in die Abschnitte).
   - Normale Gegner je Abschnitt passend benennen (z. B. Gram−: Vibrionen, Spirillen, Stäbchen; Gram+: Kokken, Bazillen; Biofilm: Schleim-Kolonien).
2. **Fähigkeiten** (aufwertbar, Stufen mit steigendem Preis wie heute die Kampf-Enzyme):

   | Fähigkeit | Währung | Freischaltung | Stark (×3) | Schwach (×0,5) | Wirkungslos (×0) |
   |---|---|---|---|---|---|
   | Colicine (Porengift) | Proteine | von Anfang an | Gram− | Gram+ | – |
   | Lysozym (spaltet Peptidoglykan) | Enzyme | groEL | Gram+ | Gram−, Biofilm | Archaeon |
   | Dispersin (löst Biofilm-Schleim) | Enzyme | groEL | Biofilm | Gram−, Gram+ | – |
   | Antimikrobielle Peptide (Membranporen) | Proteine | Sieg über den Boss von Welle 30 (in jeder Generation erneut) | Archaeon | Gram+ | – |

   Nicht genannte Kombinationen: neutral ×1.
   - **Formel (Vorgabe, Feinwerte per Simulation):** Grundschaden aus den Merkmalen bleibt unverändert. Jede belegte Fähigkeit gibt einen Bonus aus ihrer Stufe; der Matchup-Faktor wirkt auf diesen Bonus (nicht auf den Grundschaden), also wird man durch eine schwache Fähigkeit nie schwächer als ganz ohne. Zielgröße: Bei gleicher Investition bringt eine „starke“ Fähigkeit gegenüber einer neutralen etwa **4 Wellen** (×3 bei Gegner-Wachstum ×1,3 je Welle).
   - **Lysozym** übernimmt die bisherigen Stufen des Kampf-Enzyms Lysozym (Migration: `cEnz.lysozym` → Fähigkeitsstufe; der Sonder-Bonus gegen Bosse `CENZ.lysozym.boss` entfällt). **Katalase & SOD** bleibt vorerst ein allgemeines Schutz-Upgrade mit Enzymen, ohne Platz und ohne Typen (Verteidigungstypen kommen später).
3. **2 aktive Plätze:** Nur belegte Fähigkeiten wirken. Belegen/Tauschen jederzeit außer während eines laufenden Bosskampfs. Nicht belegte Fähigkeiten können trotzdem aufgewertet werden. Neue Spielstände: Colicine auf Platz 1. Platzwahl im Spielstand speichern, beim Generationswechsel beibehalten (Stufen verfallen wie bisher).
4. **Anzeige (CombatTab):**
   - Kopf: aktueller Abschnitt und Gegnertyp mit Symbol, **nächster Boss mit Typ und einem Satz Biologie** (z. B. „Asgard-Archaeon: keine Peptidoglykan-Wand, Lysozym wirkungslos“).
   - Plätze als zwei Kacheln mit Symbol; Antippen öffnet die Auswahl (Fähigkeit mit Stufe und Wirkung gegen den aktuellen Gegner: „stark ×3 / neutral / schwach / wirkungslos“).
   - Fähigkeiten-Liste mit Kauf-Knopf wie die Merkmale; Typ-Symbole wie Elemente, einheitlich in Liste, Gegneranzeige und Arena.
   - Kampfkraft-Anzeige (Punkt 120) berücksichtigt den Matchup gegen den aktuellen Gegner.
   - Erste Freischaltung einer Fähigkeit und erster Abschnittswechsel: kurzer Hinweis, wie das System funktioniert.
5. **Spielstand:** v0.46-Spielstände laufen weiter (Migration Lysozym, Plätze leer → Colicine auf Platz 1, AMP freigeschaltet, falls Welle-30-Boss in dieser Generation schon besiegt).
6. **Stufe 2 und 3:** vorerst unverändert (Gegner ohne Typ = neutral, Fähigkeiten wirken dort neutral). Kein Abbau bestehender Kampf-Enzym-Mechanik in Stufe 2/3 außer Lysozym-Migration; falls das kollidiert, kurz in GAME_DESIGN.md festhalten, wie es gelöst wurde.

## Balancing per Simulation

- Bot belegt die Plätze passend zum aktuellen Abschnitt bzw. vor jedem Boss zum Boss-Typ; zusätzlich ein Lauf „Bot belegt falsch/nie um“, um zu zeigen, dass die Wahl spürbar ist (Ziel: falsche Belegung kostet mehrere Wellen).
- Kennzahlen je Generation: höchste Welle, Wartezeit vor Bossen (Boss-Stopp bis Sieg), Asgard-Sieg (Generation/Tag).
- Ziele halten: Proto-Eukaryot **Tag 10–14** (Tobi-Profil), DNA je Wechsel ×2–4. Bosse sollen bei passender Belegung eher ohne langes Warten fallen, bei falscher deutlich später.
- Ergebnis als „Balancing-Stand v0.47.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v047.test.ts` (Gegnertyp je Welle; Matchup-Faktoren; nur belegte Fähigkeiten wirken; schwache Fähigkeit nie schlechter als keine; Freischaltungen Colicine/Lysozym/Dispersin/AMP; kein Tausch im Bosskampf; Migration v0.46 → v0.47).
- Version in `package.json` auf **0.47.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz, Fähigkeiten und Gegnertypen erklären).
- Punkt 210 in GAME_DESIGN.md abhaken (✅), Entscheidungen beim Bau dort nachtragen, nach „Erledigt“ verschieben. Abschnitt „Kampf“ in GAME_DESIGN.md aktualisieren.
- Tag `v0.47.0` setzen.
- **AUFTRAG_v047.md löschen**, committen, pushen (Branch und Tag).

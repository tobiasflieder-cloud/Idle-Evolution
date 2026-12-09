# Aktueller Bauauftrag → v0.28.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **151 und 152** (genaue Beschreibung und Diagnose). Dieser Auftrag fasst nur zusammen.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts`, `tick.ts`, `actions.ts`, `state.ts`, `save.ts`), Oberfläche in `src/ui` (`tabs/CombatTab.svelte`, `resources.ts`, `components/*`). Versionstexte „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (z. B. `SIM_GENS=14`; Ergebnisse im Abschnitt „Balancing-Stand“ in GAME_DESIGN.md).
- **Spielstände:** Tobi spielt mit bestehendem Spielstand; nichts darf beim Laden abstürzen oder verloren gehen. Ein vorhandener großer Fremdgen-Vorrat bleibt erhalten (verfällt ohnehin beim nächsten Generationswechsel).
- **Aktueller Stand:** v0.27.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

## 1. Umfang

1. **Kampf-Kopfzeile (151):** In der festen Kopfzeile des Kampf-Reiters (`row-head sticky`):
   - **Kampfkraft als Plakette** links: kleines Etikett „Kampfkraft“, Zahl groß, eigener Rahmen/Hintergrund im Kampf-Farbton; Zuwachs-Anzeige (`kgain`) bleibt dran.
   - **Wellenvergleich** als kleine Zeile unter der Zahl, z. B. „Welle 5: ~30“ (Stärke der aktuellen bzw. wartenden Boss-Welle über `waveStrengthFor`, gleiche Einheit wie `squadStrength`). Grün darüber, gelb knapp, rot deutlich darunter. Weicht das vom tatsächlichen Ausgang ab, die Rechnung des Kampf-Hinweises (Punkt 145) verwenden.
   - Rechts daneben „Jägerzellen“, darunter die Vorräte als **Kapseln** (Icon + Zahl) im Stil der Preisschilder auf den Upgrade-Knöpfen, **in den Ressourcenfarben des Spiels** (`RES[…].color` / `RES[…].soft` aus `src/ui/resources.ts`; Proteine lila usw.). Fehlt etwas für das nächste Upgrade: Kapsel in Mangelfarbe/roter Rand.
   - ×1/×10/Max-Knopf bleibt rechts. Kopfzeile so niedrig wie möglich.
2. **Fremdgene knapper (152):**
   - **Erstsieg-Bonus** (`FREMD.first`, angewendet in `tick.ts` bei `b.wave > r.highestWave`) nur noch für **Welle 1** (bzw. als fester Betrag für das erste Merkmal), nicht für jede neue Höchstwelle. Simulation (`sim.test.ts`) entsprechend anpassen.
   - **Neue Kennzahl in der Simulation:** Fremdgen-Vorrat ÷ Preis des billigsten nächsten Kampf-Upgrades, Median und Maximum je Generation (bei 1 / 2 / 4 h). **Ziel: Median ≤ 3**, kein dauerhaftes Vielfaches.
   - Danach Ertrag (eher als Kostenkurve) neu einstellen; steilere Kostenkurven ließen früher den Kampf bei Welle 9–14 hängen. Kampfverlauf (Welle bei 4 h) und Asgard (Generation 11–13) etwa wie bisher. Gilt für alle Stufen.
   - Vorher/Nachher im Balancing-Stand eintragen.

## 2. Abschluss

`npm run check` und `npm test` grün. `package.json` 0.28.0, CHANGELOG.md (Commit v0.27.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 151 und 152 abhaken und nach „Erledigt“. Commit „v0.28.0: …“, Tag `v0.28.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

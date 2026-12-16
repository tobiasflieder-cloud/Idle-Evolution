# Bauauftrag v0.48.0 (Tobi, 16.12.2026): Kampf zurück auf v0.46, Auto-Kauf für den Kampf

Punkt **211** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Details und Entscheidungen stehen dort; Punkt 210 (Fähigkeiten, v0.47.0) wird damit verworfen.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 211, 210, 206, 208, „Balancing-Stand v0.46.0“ und „v0.47.0“, „Balancing-Ziele“).
- **Referenz für den Kampf:** Tag `v0.46.0` (`git fetch --depth=50 origin tag v0.46.0`, dann `git diff v0.46.0 v0.47.0 -- src`), dort ist der gewünschte Kampf.
- **Betroffene Dateien:** `src/core/data.ts` (`ABILITIES`, `ABILITY_SLOTS`, `COMBAT_ENZ`/`CENZ`, Gegnertypen, `BOSSES`, Gen-Preise `kernhuelle`/`eukaryot`, Gen `operon`), `src/core/tick.ts`, `src/core/actions.ts` (Fähigkeiten, Kampf-Enzyme, `autoBuy`), `src/core/state.ts`, `src/core/save.ts` (Migration), `src/ui/tabs/CombatTab.svelte`, `src/ui/components/AbilitySlots.svelte`, `src/ui/tips.ts`, Bot/Kauflogik der Simulation, `src/core/v047.test.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.

## Umsetzung

1. **Fähigkeiten zurückbauen:** Fähigkeiten, Plätze (`AbilitySlots.svelte`), Gegnertypen und Matchups samt Anzeige, Tipps und Hinweisen entfernen. Kampf-Enzyme **Lysozym** (Schaden, inkl. Boss-Bonus wie in v0.46.0) und **Katalase & SOD** wieder wie in v0.46.0: nur Enzyme, ab groEL, keine Fremdgene. Merkmale und Jägerzellen unverändert.
   - Bossnamen in der neuen Reihenfolge aus v0.47.0 bleiben, ohne Typ. Normale Gegnernamen dürfen bleiben.
   - `v047.test.ts` entfernen oder auf den neuen Stand umschreiben.
2. **Migration v0.47 → v0.48:** Fähigkeitsstufe Lysozym → `cEnz.lysozym`; Colicine, Dispersin, AMP und Plätze entfallen ohne Erstattung. Alte v0.46-Spielstände laden weiter.
3. **Auto-Kauf für den Kampf** (Freischaltung über *lac-Operon* wie das übrige Auto): Jägerzellen, Merkmale (Geißel, Zellwand, Bakteriozin, Kapsel) und Kampf-Enzyme.
   - Schalter je Zeile im Kampf-Reiter, dazu oben „Alle Auto an/aus“ (gleiche Optik wie Zelle/Upgrades/Stoffwechsel).
   - Takt, Reihenfolge (günstigster zuerst bei gleicher Ressource) und Ausgabegrenze `settings.autoLimit` je Ressource wie in Punkt 206; Fremdgene zählen als eigene Ressource mit Grenze. Gesperrte Einträge überspringen (Kampf-Enzyme vor groEL).
   - „Willkommen zurück“ (Punkt 207) listet auch die Kampf-Käufe.
   - Gen-Text von `operon`: Auto-Kauf für alles (Strukturen, Upgrades, Stoffwechsel, Kampf).
4. **Balancing per Simulation** (Tobi-Profil und Bot, Vergleich v0.46.0 / v0.47.0 / neu):
   - DNA-Preise von Kernhülle (v0.47: 3,5e6) und Eukaryot-Gen (6e13) für den Stand ohne Fähigkeiten neu festlegen.
   - Ziele: Proto-Eukaryot **Tag 10–14**, Eukaryot **Tag 21–28**, DNA je Wechsel ×2–4.
   - Kennzahlen: höchste Welle je Generation, Wand vor groEL (bisher Welle 28–29), Boss-Wartezeiten, „Käufe nach Pause“ (Punkt 205) mit Kampf-Auto.
   - Ergebnis als „Balancing-Stand v0.48.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v048.test.ts` (keine Fähigkeiten/Plätze mehr; Lysozym-Migration; Kampf-Enzyme nur Enzyme ab groEL; Kampf-Auto nur mit lac-Operon, günstigster zuerst, Grenze je Ressource inkl. Fremdgene, überspringt Gesperrtes).
- Version in `package.json` auf **0.48.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz: Fähigkeiten wieder raus, Auto auch im Kampf).
- Punkt 211 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben; bei Punkt 210 vermerken „durch 211 zurückgenommen“. Abschnitt „Kampf“ in GAME_DESIGN.md auf den neuen Stand bringen.
- Tag `v0.48.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

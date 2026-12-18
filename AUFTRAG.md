# Bauauftrag v0.52.0 (Tobi, 18.12.2026): Auto-Menü, DNA-Balken, DNA-Käufe bestätigen

Punkte **215, 216, 217** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Details und Entscheidungen stehen dort.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 215–217, dazu 206, 208, 211 zum Auto-Kauf).
- **Wichtige Dateien:** `src/ui/components/ResourceBar.svelte` (Leiste, Zahnrad, Nukleotid-Balken), `src/ui/components/AutoAll.svelte` und die Auto-Schalter in `tabs/CellTab.svelte`, `components/UpgradesView.svelte`, `tabs/MetabolismTab.svelte`, `tabs/CombatTab.svelte`; `src/core/actions.ts` (`autoBuy`, `autoUnlocked`, `dnaNeedText`, `dnaBreakdown`/Vorschau, Genkauf), `src/ui/tabs/GenerationTab.svelte` (Karte „Nächste Evolution“, „Nächste Ziele“), `src/ui/components/GeneTree.svelte` (Genkauf).
- **Werkzeuge:** `npm run check`, `npm test`.
- **Spielstand:** Auto-Zustand bleibt erhalten; keine Migration nötig.

## Umsetzung

1. **215 – Menü „Automatisierung“:**
   - **Auto-Knopf direkt unter dem Zahnrad** in der Zeile des Nukleotid-Balkens; der **Nukleotid-Balken wird dafür kürzer** (endet vor der Zahnrad-Spalte). Knopf zeigt die Zahl aktiver Einträge („Auto 12“), erscheint erst ab *lac-Operon*; ohne lac-Operon bleibt der Balken lang wie heute. Auf 360 px prüfen, dass der Balken-Text lesbar bleibt. **Nicht** im Zahnrad-Menü.
   - Menü (Vollbild-Blatt wie andere Fenster): alle Auto-Einträge nach Reiter gruppiert (Zelle, Upgrades, Stoffwechsel, Kampf), Schalter je Eintrag, „alle an/aus“ je Gruppe, Ausgabegrenze je Ressource (Biomasse, Proteine, Enzyme, Fremdgene). Gesperrte Einträge ausgegraut mit Grund; „pausiert: bringt gerade nichts“ (Punkt 208) dort anzeigen.
   - **Schalter an den Zeilen in den Reitern entfernen** (auch `AutoAll.svelte` in den Reitern); stattdessen nur ein kleines **Abzeichen „Auto“** an Einträgen, die automatisch laufen. Ein-/Ausschalten nur im Menü.
   - Neu freigeschaltete Einträge starten immer aus.
2. **216 – DNA-Balken der nächsten Evolution:** Balken zweiteilig: kräftig = DNA-Vorrat, anschließend heller/gestreift = DNA aus dem Wechsel jetzt (gleicher Wert wie auf „Neue Generation beginnen“, gedeckelt auf den Rest bis zum Preis). Text: „Noch X DNA · mit Wechsel jetzt noch Y“ bzw. „mit Wechsel jetzt ✓ genug“; „✓ DNA“, wenn der Vorrat reicht. Gilt für Kernhülle-, Mitochondrium- und Eukaryot-Karte.
3. **217 – DNA-Ausgaben bestätigen:** Jede DNA-Ausgabe (Gene im Stammbaum, „Nächste Ziele“, Evolutionen) in zwei Schritten: erster Tipp → Knopf wird **„Bestätigen · X DNA“**, daneben **„Rückgängig“**; erst der zweite Tipp kauft. Abbruch durch „Rückgängig“, Tipp woanders oder Reiterwechsel; kein Zeitlimit, das ungefragt kauft. Bei mehreren Stufen die Summe anzeigen. Käufe mit Biomasse, Proteinen, Enzymen bleiben bei einem Tipp.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v052.test.ts` (wo Logik betroffen ist: Zählung aktiver Auto-Einträge; neu freigeschaltete Einträge aus; DNA-Vorschau im Balken = Wechsel-DNA, gedeckelt; Genkauf erst nach Bestätigung).
- Version in `package.json` auf **0.52.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 215–217 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.52.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

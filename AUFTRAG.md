# Bauauftrag v0.46.0 (Tobi, 15.12.2026)

Punkte **201, 202, 203** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“ (dazu die Protokoll-Auswertung vom 15.12. direkt darüber). Alle Details und Entscheidungen stehen dort.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 201–203, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/core/data.ts` (Gen `kernhuelle`, `minGen`, `FREMD`, `CENZ`), `src/core/actions.ts` (`quoteCombatEnz`, `buyCombatEnz`, `genesFor`, Bulk-Kauf `cenz`, `geneGenWait`), `src/core/tick.ts` (Preislisten mit `FREMD.cenz`, um Zeile 340), `src/ui/tabs/CombatTab.svelte`, `src/ui/tabs/GenerationTab.svelte`, `src/ui/components/GeneTree.svelte`, Bot/Kauflogik der Simulation.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** keine Migration nötig; gekaufte Stufen bleiben.

## Umsetzung

1. **201 – Kernhülle:**
   - Titel „Schritt zum Proto-Eukaryoten“ statt „Schritt zum Eukaryoten“ (`GenerationTab.svelte` Fall `stage === 1`, `title` von `kernhuelle`; weitere aktuelle Texte prüfen, alte Einträge in `version.ts` nicht ändern). Der Übergang Proto-Eukaryot → Eukaryot behält „Schritt zum Eukaryoten“.
   - Generations-Hürde weg: `minGen: 10` streichen, `info` ohne „frühestens ab Generation 10“. Test in `core.test.ts` (setzt `generation = 10`) anpassen.
2. **202/203 – Kampf-Enzyme ohne Fremdgene:** Lysozym, Katalase usw. (`CENZ`) kosten in allen Stufen nur noch Enzyme. `quoteCombatEnz`/`buyCombatEnz` ohne `genes`; Anzeige, Bulk-Kauf, Preislisten (`FREMD.cenz` in `tick.ts`), Hinweise und Bot anpassen; `FREMD.cenz` entfällt. Texte prüfen, die bei Kampf-Enzymen Fremdgene nennen (Fremdgene-Info, Gen-Texte, Tipps). Merkmal-Preise bleiben unverändert.
3. **Balancing per Simulation** (Tobi-Profil und Bot, vorher/nachher):
   - Kampf wird stärker: Welle und Generation des Asgard-Siegs ausgeben.
   - Ohne Generations-Hürde: Tag, an dem die Kernhülle erreicht wird. Ziel Proto-Eukaryot **Tag 10–14**. Liegt er deutlich früher, den **DNA-Preis der Kernhülle** anheben (nicht die Generations-Hürde zurück). Falls nötig zusätzlich den Enzym-Preis der Kampf-Enzyme (`CENZ` Grundpreis/Anstieg) nachziehen.
   - Prüfen, ob die Fremdgene danach noch der Engpass der Merkmale sind und ob Proteine/Enzyme sich weiter stauen.
   - Ergebnis als „Balancing-Stand v0.46.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v046.test.ts` (Kernhülle in Generation 5 erwerbbar mit Asgard-Sieg und genug DNA; Titel; Kampf-Enzym kaufbar ohne Fremdgene, Fremdgene-Vorrat unverändert).
- Version in `package.json` auf **0.46.0**.
- `CHANGELOG.md`: neuer Abschnitt v0.46.0 (Commit-Zeile in der Tabelle ergänzen).
- „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 201–203 in GAME_DESIGN.md abhaken (✅) und nach „Erledigt“ verschieben.
- Tag `v0.46.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

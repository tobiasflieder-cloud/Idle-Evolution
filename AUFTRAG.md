# Bauauftrag v0.46.0 (Tobi, 15.12.2026)

> **Zwei Aufträge im Repo:** Erst diesen (v0.46.0) komplett umsetzen, taggen und pushen, danach `AUFTRAG_v047.md` (Kampf mit Fähigkeiten).

Punkte **201, 202, 203, 206, 207, 208** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“ (dazu die Protokoll-Auswertung vom 15.12. direkt darüber). Alle Details und Entscheidungen stehen dort.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 201–203 und 206–208, Punkt 117 zum bisherigen Auto-Knopf, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/core/data.ts` (Gen `kernhuelle`, `minGen`, `FREMD`, `CENZ`), `src/core/actions.ts` (`quoteCombatEnz`, `buyCombatEnz`, `genesFor`, Bulk-Kauf `cenz`, `geneGenWait`), `src/core/tick.ts` (Preislisten mit `FREMD.cenz`, um Zeile 340), `src/ui/tabs/CombatTab.svelte`, `src/ui/tabs/GenerationTab.svelte`, `src/ui/components/GeneTree.svelte`, Auto-Kauf (`AUTO`, `autoUnlocked`, `autoBuy` in `actions.ts`, Schalter in `tabs/CellTab.svelte`, Gen `operon` in `data.ts`), Upgrades- und Stoffwechsel-Ansicht (`tabs/MetabolismTab.svelte` u. a.), Bot/Kauflogik der Simulation.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** keine Migration nötig; gekaufte Stufen bleiben.

## Umsetzung

1. **201 – Kernhülle:**
   - Titel „Schritt zum Proto-Eukaryoten“ statt „Schritt zum Eukaryoten“ (`GenerationTab.svelte` Fall `stage === 1`, `title` von `kernhuelle`; weitere aktuelle Texte prüfen, alte Einträge in `version.ts` nicht ändern). Der Übergang Proto-Eukaryot → Eukaryot behält „Schritt zum Eukaryoten“.
   - Generations-Hürde weg: `minGen: 10` streichen, `info` ohne „frühestens ab Generation 10“. Test in `core.test.ts` (setzt `generation = 10`) anpassen.
2. **202/203 – Kampf-Enzyme ohne Fremdgene:** Lysozym, Katalase usw. (`CENZ`) kosten in allen Stufen nur noch Enzyme. `quoteCombatEnz`/`buyCombatEnz` ohne `genes`; Anzeige, Bulk-Kauf, Preislisten (`FREMD.cenz` in `tick.ts`), Hinweise und Bot anpassen; `FREMD.cenz` entfällt. Texte prüfen, die bei Kampf-Enzymen Fremdgene nennen (Fremdgene-Info, Gen-Texte, Tipps). Merkmal-Preise bleiben unverändert.
3. **206 – Auto-Knopf für Upgrades und Stoffwechsel** (Freischaltung wie bisher über *lac-Operon*):
   - Auto-Kauf auch für Ertrag, Sparsamkeit, Spezial (Reiter Upgrades) sowie Enzym-Stufen und Stoffwechsel-Upgrades inkl. Cristae (Reiter Stoffwechsel). Kampf bleibt ohne Auto.
   - Schalter je Zeile (gleiche Optik wie bei den Strukturen), dazu oben in beiden Reitern „Alle Auto an/aus“. Zustand im Spielstand (bestehendes `auto`-Feld mit eindeutigen Schlüsseln, z. B. `eff:ribosom`, `meta:anabol`); alte Spielstände laden ohne Migration.
   - Takt alle 5 s, je Eintrag höchstens eine Stufe, auch offline. Konkurrieren Einträge um dieselbe Ressource, zuerst der günstigste.
   - Ausgabegrenze `settings.autoLimit` gilt auch hier, je Ressource getrennt (Biomasse, Proteine, Enzyme).
   - Gesperrte Einträge überspringen (Sparsamkeit/Spezial vor groEL, Stufen-Staffelung, Maximum).
   - Gen-Text von `operon` erweitern: Auto-Kauf für Strukturen, Upgrades und Stoffwechsel (ohne Kampf).
4. **207 – „Willkommen zurück“ ehrlich:** `src/core/offline.ts` merkt sich je Ressource Gebildetes und automatisch Ausgegebenes sowie die Auto-Käufe je Eintrag während der Abwesenheit; `App.svelte` zeigt „+X gebildet, davon Y automatisch ausgegeben“ und „Gekauft: …“ (erste 4, dann „+ n weitere“). Gilt für Biomasse, Proteine, Enzyme.
5. **208 – Auto überspringt Nutzloses:** Gemeinsame Kernfunktion (z. B. `autoPointless(s, id)`) mit den Bedingungen der „bringt gerade nichts“-Hinweise aus `tabs/CellTab.svelte` (Membran `envSupply < transportCap`, Ribosomen `riboLimit === 'amino'` ohne trpL-Gewinn, weitere gleichartige). `autoBuy` und CellTab nutzen sie; ebenso das neue Auto aus Punkt 3, wo es solche Hinweise gibt. Am Auto-Schalter klein „pausiert: bringt gerade nichts“.
6. **Balancing per Simulation** (Tobi-Profil und Bot, vorher/nachher):
   - Kampf wird stärker: Welle und Generation des Asgard-Siegs ausgeben.
   - Ohne Generations-Hürde: Tag, an dem die Kernhülle erreicht wird. Ziel Proto-Eukaryot **Tag 10–14**. Liegt er deutlich früher, den **DNA-Preis der Kernhülle** anheben (nicht die Generations-Hürde zurück). Falls nötig zusätzlich den Enzym-Preis der Kampf-Enzyme (`CENZ` Grundpreis/Anstieg) nachziehen.
   - Prüfen, ob die Fremdgene danach noch der Engpass der Merkmale sind und ob Proteine/Enzyme sich weiter stauen.
   - Bot nutzt das neue Auto für Upgrades und Stoffwechsel; Kennzahl „Käufe nach Pause“ (Punkt 205) vorher/nachher. Durch den Auto-Kauf darf das Tempo nicht so steigen, dass die Ziele kippen.
   - Ergebnis als „Balancing-Stand v0.46.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v046.test.ts` (Kernhülle in Generation 5 erwerbbar mit Asgard-Sieg und genug DNA; Titel; Kampf-Enzym kaufbar ohne Fremdgene, Fremdgene-Vorrat unverändert; Auto kauft Upgrades/Stoffwechsel nur mit lac-Operon, günstigster zuerst, respektiert 50 %-Grenze und Sperren, nie Kampf; Auto überspringt Membran bei Zuckermangel; Offline-Bilanz zeigt Gebildetes und Ausgegebenes).
- Version in `package.json` auf **0.46.0**.
- `CHANGELOG.md`: neuer Abschnitt v0.46.0 (Commit-Zeile in der Tabelle ergänzen).
- „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 201–203 und 206–208 in GAME_DESIGN.md abhaken (✅) und nach „Erledigt“ verschieben.
- Tag `v0.46.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

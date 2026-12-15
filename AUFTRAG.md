# Bauauftrag v0.45.0 (Tobi, 15.12.2026)

Punkt **200** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“: kein Währungswechsel mehr bei groEL. Dort stehen alle Details und Entscheidungen.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkt 200, „Balancing-Ziele“, Balancing-Stand v0.43/v0.44).
- **Wichtige Dateien:** `src/core/actions.ts` (`upgradeRes`, `upBudget`, `upBase`, `upPay`, Pfade/`enzLvl`/`meta`, Bulk-Kauf um Zeile 1018), `src/core/data.ts` (`PROD.enzymeCostFactor`, `METAS`, `ENZYMES`, `STRUCTURES` eco/special, `GENE` groEL, `STAGE2/3.scale`), `src/ui/tabs/MetabolismTab.svelte` und die Upgrades-Ansicht (Kostenanzeige mit `upgradeRes`), Bot/Kauflogik der Simulation.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** v0.44-Spielstände laufen weiter; gekaufte Stufen bleiben, Vorräte werden nicht umgerechnet.

## Umsetzung

1. **Feste Währung je Upgrade** statt `upgradeRes(s)`: eine Funktion „Währung dieses Upgrades“ (z. B. `upRes(kind)`), überall dort verwendet, wo heute `upgradeRes`/`upBudget`/`upBase`/`upPay` stehen (Kosten, Kauf, Bulk-Kauf, Anzeige, Punkte an Reitern).
   - Proteine: `eff`, `enzLvl`, Metas `anabol`, `aaTransport`, `glykogen`, `denovo`, `lipidtropfen`.
   - Enzyme: `eco`, `special`, Meta `qualitaet`, Metas mit `group: 'mito'`.
2. **Sperre bis groEL:** `eco` und `special` sind ohne `run.enzymeEra` nicht kaufbar (zusätzlich zu `PATH_STAGGER`). Anzeige: Enzym-Symbol und „Braucht Enzyme (Gen groEL)“ statt Preis; keine leuchtenden Punkte dafür. Ab Stufe 2 ist `enzymeEra` immer wahr, dort ändert sich nur die Währung.
3. **groEL-Gentext** anpassen: schaltet Chaperone, Enzyme, Sparsamkeit und Spezial-Pfade frei. Alle Texte prüfen, die „kosten dann Enzyme statt Proteine“ sagen (Gene, Hinweise, Tipps, Hilfe).
4. **Balancing per Simulation** (vorher/nachher, Tobi-Profil und Bot), Punkt 200 (a)–(d):
   - Generation 1–4 ohne Sparsamkeit/Spezial: Tempo prüfen; falls deutlich zu dünn, groEL-Tor von Generation 5 auf 3.
   - Ab Stufe 2: Preise der jetzt protein-bezahlten Upgrades von der Enzym- auf die Protein-Skala umrechnen.
   - Ausgleich für Proteine ×1,6 nach groEL.
   - Sparsamkeit/Spezial in Enzymen so bepreisen, dass sie beim Freischalten weder Rabatt noch Wand sind (`enzymeCostFactor` dafür neu festlegen oder ersetzen).
   - Ziele: Proto-Eukaryot Tag 10–14, Eukaryot Tag 21–28, DNA je Wechsel ×2–4. Ergebnis als „Balancing-Stand v0.45.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; neue Tests in `src/core/v045.test.ts` (Währung je Upgrade vor/nach groEL gleich, `eco`/`special` vor groEL gesperrt, Stufe 2 Stoffwechsel in Proteinen, v0.44-Spielstand lädt).
- Version in `package.json` auf **0.45.0**.
- `CHANGELOG.md`: neuer Abschnitt v0.45.0 (Commit-Zeile in der Tabelle ergänzen).
- „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkt 200 in GAME_DESIGN.md abhaken (✅) und nach „Erledigt“ verschieben.
- Tag `v0.45.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

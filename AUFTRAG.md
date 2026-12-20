# Bauauftrag v0.57.0 (Tobi, 20.12.2026): Aminosäuren als Fluss, Lipide teurer, Protein-Ausbau im Labor

Punkte **233, 234, 235** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Details und Entscheidungen stehen dort.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch, dunkles Design). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 233–235, dazu 227, 229, 232, „Balancing-Ziele“).
- **Wichtige Dateien:** `src/ui/components/ResourceBar.svelte` und das Ressourcen-Fenster, `src/ui/tabs/SynthTab.svelte` (Vorratszeile, Auftragskosten), `src/core/synth.ts` (`SYNTH_UPS` `acetyl`/`carboxylase`, Aminosäuren „nach und nach“), `src/core/data.ts` (`STRUCT.*.lipid`), `src/core/actions.ts` (`lipidCostFor`, Kauf-Hinweise), `src/core/tick.ts` (Wirkung der Labor-Ausbauten), `src/core/sim.test.ts` (`SIM_PROFILE=ziel` / `viel`).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.

## Umsetzung

1. **233 – Aminosäuren als Fluss:** Ressourcenleiste/Ressourcen-Fenster und Labor-Vorratszeile zeigen den Zufluss (z. B. „⟳ 102 M/s“) statt einer Menge, mit Infotext „wird sofort verbraucht“; Labor-Aufträge zeigen „Aminosäuren 20 k/s aus dem Zufluss“. Mangel weiter rot („AS −81 M/s“). Ein kleiner Vorrat darf im Ressourcen-Fenster als Nebenwert stehen.
2. **235 – Protein-Ausbau im Labor:** Ausbau „Acetyl-CoA“ (Coenzym A) wird **„N-terminale Acetylierung“**: Proteine +x % je Stufe (Schrittgröße wie die übrigen Wirkungs-Ausbauten nach Punkt 227). Infotext: N-Acetyltransferasen hängen mit Acetyl-CoA eine Acetylgruppe an den Anfang neuer Proteine und schützen viele vor vorzeitigem Abbau. „Acetyl-CoA-Carboxylase“ (Biotin) bleibt für Lipide. Migration: bestehende Stufen übernehmen, Wirkung wechselt auf Proteine.
3. **234 – Lipide teurer:** Lipid-Preise der Membran-Organellen (Plasmamembran, ER, Golgi, Lysosomen, Mitochondrien usw.) deutlich anheben; Zytoplasma und Ribosomen bleiben ohne Lipide. Kauf-Knopf zeigt „Lipide fehlen“ wie bei Biomasse. Wegfall eines Lipid-Ausbaus (Punkt 2) mit einrechnen.

## Balancing per Simulation

- Ziel-Profil (6 × 10 min) als Grundlage, Vielspieler als Gegenprobe; Vergleich mit v0.56.1.
- Lipide sind bei Organellen etwa **ein Drittel der Zeit** der Engpass (Kennzahl: Anteil Zeit/Käufe, bei denen Lipide statt Biomasse fehlen); Lipidtröpfchen, glattes ER und der Lipid-Ausbau im Labor lohnen spürbar.
- Tagesziele halten (Proto-Eukaryot Tag 10–14, Mitochondrium nach 1–2 Tagen, Eukaryot Tag 21–28), Energie-Auslastung 50–90 %.
- Ergebnis als „Balancing-Stand v0.57.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v057.test.ts` (Aminosäure-Anzeige als Zufluss; N-terminale Acetylierung erhöht Proteine, nicht Lipide; Migration der Stufen; Lipid-Preise höher, Zytoplasma/Ribosomen ohne Lipide).
- Version in `package.json` auf **0.57.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 233–235 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.57.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

# Bauauftrag v0.58.0 (Tobi, 21.12.2026): Energie nachvollziehbar, NAD⁺-Pool, Lipid-Anzeige

Punkte **236–239** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Alle Details, Protokollzahlen und Entscheidungen stehen dort.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch, dunkles Design). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 236–239, dazu 222, 223, 227, 234, „Balancing-Ziele“).
- **Vorlage Energie-Übersicht:** Tag `v0.52.0` (`git fetch --depth=50 origin tag v0.52.0`; `git show v0.52.0:src/ui/tabs/MetabolismTab.svelte`).
- **Wichtige Dateien:** `src/ui/tabs/MetabolismTab.svelte` (Energiekette, `limit`), `src/core/tick.ts` (`energyBudget`, `mitoShare`, `mitoCapacity`, `sugarUptakeOf`, Verbraucher `demand`), `src/core/synth.ts` (`SYNTH_UPS`, `glykolyse`), Struktur-Karten und Kauf-Knopf (Lipid-Hinweis), Lipid-Ressourcen-Fenster, `src/core/sim.test.ts` (`SIM_PROFILE=ziel` / `viel`).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** Labor-Stufen bleiben; keine Migration außer Umbenennung.

## Umsetzung

1. **236 – Energie nachvollziehbar:**
   - **Übersicht wie in Stufe 1 (v0.52.0):** zeigt, **wo wie viel Energie fließt und wo der Mangel ist** – Mengen an jedem Glied (Membran-Aufnahme, ggf. Amylase/Stärke, Gärung bzw. Mitochondrien/Atmung, ATP) und an jedem Verbraucher (Wachstum, Proteine, Bewegung, Kampf, Synthese, Faltung, Organellen …), Engstelle klar markiert. An die heutige Mechanik angepasst (Punkt 223: nur Membran treibt die Aufnahme; Mito-Kapazität = Anteil × Aufnahme).
   - **Empfehlung rechnen statt raten:** für jeden möglichen nächsten Energie-Kauf (Membran +1, Membran-Upgrades, Amylase +1, Cristae +1, NAD⁺-Pool +1, ggf. Gärungsweg) den ATP-Zuwachs per Probe-Rechnung auf einer Kopie des Zustands (`energyBudget`) als „+x % ATP“, und den mit dem besten Verhältnis Zuwachs/Kosten als „lohnt am meisten“ hervorheben. Sprungziele bleiben. Der alte „Engpass: die Mitochondrien“-Text entfällt bzw. nur noch, wenn er rechnerisch stimmt.
2. **239 – NAD⁺-Pool:** neuer Labor-Wirkungs-Ausbau mit NAD⁺, **ATP +x % je Stufe** auf das gesamte ATP-Angebot (vor und nach dem Mitochondrium), Schrittgröße wie die übrigen (Punkt 227), Infotext zur Biologie (NAD⁺ als Elektronenträger von Glykolyse und Atmungskette). „NAD⁺ für die Glykolyse“ umbenennen in **„Glykolyse-Zwischenprodukte“** (Wirkung Biomasse, Text klarstellen).
3. **238 – Lipid-Mangel:** Kein roter Text mehr in der Struktur-Karte; im Kauf-Knopf den Lipid-Chip rot markieren wie bei fehlender Biomasse. Tipps, woher Lipide kommen, ins Lipid-Ressourcen-Fenster.
4. **237 – Energie-Balancing per Simulation:** Ursache des Ausreißers (Gen. 14: Bedarf bis 198 %) finden (Verdacht: teurere Lipide → weniger Membran; wachsende Verbraucher wie Faltung/Qualitätskontrolle) und auf **50–90 % Auslastung** einstellen, mit Phasen der Knappheit, in denen ein Energie-Kauf lohnt. NAD⁺-Pool einrechnen. Kennzahl Auslastung je Stufe (Median, Anteil Zeit > 100 %), Ziel-Profil und Vielspieler. Tagesziele halten. Ergebnis als „Balancing-Stand v0.58.0“ in GAME_DESIGN.md.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v058.test.ts` (Empfehlung wählt den Kauf mit größtem ATP-Zuwachs je Kosten; Cristae wird nicht empfohlen, wenn Amylase mehr bringt; NAD⁺-Pool erhöht ATP; Umbenennung behält Stufen; Lipid-Mangel ohne Kartentext).
- Danach Screenshot des Stoffwechsel-Reiters (360 px) unter `docs/energie.png`.
- Version in `package.json` auf **0.58.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 236–239 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.58.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

# Bauauftrag v0.53.0 (Tobi, 19.12.2026): Stufe-2-Start, Energie, Auto, Labor, Asgard

Punkte **218–223** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Alle Details, Protokollzahlen und Entscheidungen stehen dort. Großer Auftrag: in der Reihenfolge unten umsetzen, nach jedem Block `npm run check` und `npm test`, ruhig mehrere Commits.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 218–223; dazu 204, 206, 208, 211, 212, 213, 215; „Balancing-Stand v0.51.0“; „Balancing-Ziele“).
- **Wichtige Dateien:** `src/core/tick.ts` (`transportCap`, `envSupply`, Energie, `oxygenSupply`, Atmung, Beute/Fremdgene), `src/core/data.ts` (`PROD`, `OXY`, Strukturen `membran`/`geissel`/`globin`, `WAVE`/`ASGARD`, Gene `mito`/`endogen`/`eukaryot`, `STAGE2`/`STAGE3`, Genom-Bonus `PRESTIGE.genome*`), `src/core/actions.ts` (`autoBuy`, Auto-Pausierung), `src/core/synth.ts` + `src/ui/tabs/SynthTab.svelte` (Labor), `src/ui/tabs/AutoTab.svelte` (Auto-Menü), Reiter Upgrades/Stoffwechsel/Kampf, `src/core/sim.test.ts` (Ziel-Profil `SIM_PROFILE=ziel`, Vielspieler `SIM_PROFILE=viel`).
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** v0.52-Spielstände laufen weiter; Auto-Einträge außerhalb der Strukturen werden ausgeschaltet; keine Erstattungen nötig.

## Block A – Mechanik

1. **223 – Energie nur über die Membran:** Zuckeraufnahme = Membran-Transport; der erreichbare Zucker der Umgebung begrenzt nicht mehr. Amylase/Stärke als Multiplikator auf die Aufnahme. **Geißel** ohne Energie-Wirkung, neu: **Beute (Chemotaxis)** – mehr Geißeln → mehr Beutereste und Fremdgene je Sieg; Infotext mit Biologie; Merkmal Geißel im Kampf unverändert. **Stufe 3:** Atmung begrenzt nur noch über die **Mitochondrien** (Anzahl, Cristae, Atmungskette); Sauerstoff aus der Membran kein eigener Engpass. **Globine** neu als Multiplikator, der immer etwas bringt (Vorschlag: ATP je Glukose aus der Atmung). Sauerstoffkatastrophe passend anpassen. „Bringt gerade nichts“-Hinweise und Auto-Pausierung für Membran/Geißel entfallen; Texte, Tipps, Hilfe prüfen.
2. **220 – Auto nur für Strukturen/Organellen:** Auto für Upgrades, Stoffwechsel und Kampf entfernen (Punkte 206/211 zurück). Menü „Automatisierung“ bleibt, zeigt nur die Strukturen; Auto-Knopf zählt nur diese. Gen-Text *lac-Operon* anpassen.

## Block B – Labor (221)

3. **Vorräte im Labor:** oben eine Zeile mit Vorräten aller Einsatz-Ressourcen (Biomasse, Nukleotide, Aminosäuren, Lipide) und der Cofaktoren.
4. **Farbcode** für Ressourcen wie in der Ressourcenleiste (Farbe + Symbol) bei Einsatz, Ertrag, Vorräten und Ausbau-Kosten.
5. **Ausbauten klar beschriften:** Wirkung gut sichtbar in der Zeile (z. B. „Aminosäure-Bildung +10 %: 1,2 k/s → 1,32 k/s“); grauer Text nur als Erklärung.
6. **Rückkopplung** bleibt als Ausbau, aber sichtbarer: Hinweis am ersten fertigen Auftrag („Mit Rückkopplung starten Aufträge von selbst neu“), solange sie fehlt.

## Block C – Balancing per Simulation (218, 219, 222)

Ziel-Profil (6 × 10 min) ist Grundlage, Vielspieler Gegenprobe. Vergleich mit v0.52.0. Ergebnis als „Balancing-Stand v0.53.0“ in GAME_DESIGN.md.

7. **222 + 223 – Energie spürbar:** ATP-Auslastung im Normalbetrieb etwa **50–90 %** in allen Stufen, mit Phasen, in denen Energie knapp wird und Membran- bzw. Mitochondrien-/Atmungs-Ausbau lohnt. Mitochondrien-Schub kleiner starten und mit Anzahl/Cristae/Atmungskette wachsen lassen; Verbraucher in Stufe 2/3 entsprechend. Kennzahl: Auslastung je Stufe (Median, Anteil Zeit > 95 %).
8. **219 – Start in neuer Stufe langsamer, Mitochondrium später:** Nach dem Stufenwechsel heute 68–78 Käufe in 15 min und Welle 4 → 13 in 10 min (Genom-Bonus „×13,6 auf alles“ trägt mit). Genom-Bonus schwächer wachsen lassen bzw. in Stufe 2/3 abgeschwächt anrechnen und/oder Startwerte/Preise der Stufe 2 anheben. **Mitochondrium und Endosymbiose-Gen deutlich teurer**, sodass man etwa **1–2 Tage als Proto-Eukaryot** spielt (Ziel-Profil). Kennzahlen: Käufe in den ersten 15/30 min nach einem Stufenwechsel, Wellenanstieg in der ersten Stunde.
9. **218 – Asgard-Wand entschärfen:** Rampe 31–40 bzw. Asgard-Stärke so, dass Asgard ungefähr fällt, wenn die DNA für die Kernhülle reicht (Vielspieler eher etwas früher); keine Welle über drei Generationen als höchste. Große DNA-Sprünge bei langen Generationen sind ausdrücklich in Ordnung (Tobi).
10. **Ziele halten:** Proto-Eukaryot Tag 10–14, Eukaryot Tag 21–28 (Ziel-Profil), DNA je Wechsel ×2–4 bei üblicher Generationsdauer.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v053.test.ts` (Energie hängt nur an der Membran; Geißel erhöht Beute/Fremdgene, nicht ATP; Atmung nur durch Mitochondrien begrenzt, Globine ×; Auto nur Strukturen, alte Auto-Einträge aus; Labor-Vorräte; Mitochondrium-Preis).
- Version in `package.json` auf **0.53.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz: Energie nur über Membran, Geißel bringt Beute, Auto nur Strukturen, Labor übersichtlicher, Stufe 2 langsamer).
- Punkte 218–223 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben; bei 206/211 vermerken „Auto außerhalb der Strukturen durch 220 zurückgenommen“, bei 208 „für Membran/Geißel durch 223 entfallen“.
- Tag `v0.53.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

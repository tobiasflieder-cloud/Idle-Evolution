# Bauauftrag v0.60.0 (Tobi, 21.12.2026): Neuer Zell-Look nach Prototyp

Punkt **244** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. **Vorlage:** `docs/prototyp-zelle.html` (im Browser öffnen und ansehen; Code als Referenz). Ziel: die Zelle im Reiter Zelle sieht aus wie dieser Prototyp – in allen Stufen. **Der Prototyp hat oben einen Umschalter Bakterium / Proto-Eukaryot / Eukaryot**: jede Stufe dort ist die Vorlage für die jeweilige Stufe im Spiel.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch, dunkles Design). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 244, 242, Abschnitt „Optik“), dann `docs/prototyp-zelle.html`.
- **Wichtige Dateien:** `src/ui/components/CellView.svelte` (Stufe 1), `CellView2.svelte` (Stufe 2/3), `CellLife.svelte` (Bewegung), `CellZoom.svelte` (Vollbild), Einstellung `animMode` in `src/ui/game.svelte.ts`.
- **Werkzeuge:** `npm run check`, `npm test`.
- **Spielstand:** keine Änderung.

## Umsetzung

1. **Darstellung auf Canvas umstellen** (wie im Prototyp, Canvas 2D reicht; kein Leucht-/Bloom-Effekt). Größe und Seitenverhältnis wie der heutige Zellbereich (Querformat ~2 : 1), scharf auf Retina (devicePixelRatio, höchstens 2).
2. **Look exakt nach Vorlage:**
   - Membran: leuchtender Rand (mehrere Striche: breit/leise → schmal/hell) mit weichem Innenschein, wabernd (überlagerte Sinuswellen), zweite feine Innenlinie.
   - **Transporter gut sichtbar:** Kanäle quer durch die Membran mit warmem Hof; Zucker-Transporter gelb, **Fettsäure-Transporter gelbgrün**; Teilchen wandern hindurch. Anzahl nach Spielstand (Membran/Transporter-Ausbau, Fettsäure-Transporter).
   - Zytoplasma halbdurchsichtig (radialer Verlauf), **Strömung auf zwei Ebenen** (hinten groß/weich, vorne klein/scharf), **viele Partikel, etwa ein Drittel kräftiger** (größer, deckender); Dichte weiter nach Spielzustand.
   - Zellkern: Doppelmembran, Kernporen, **Chromatin langsam und weich** (geglättete Kurven, sehr langsame Verformung), leuchtender Nukleolus. Stufe 1: Nukleoid/Plasmide im gleichen Stil.
   - **ER kräftig** (Membranstapel türkis/orange, funkelnde Ribosomen), **Golgi kräftig** (dicke, warme Bögen), Vesikel Golgi → Membran mit Verschmelzen.
   - **Zytoskelett (Tobi, 21.12.):** Mikrotubuli als feine, zurückhaltende Fäden vom Zentrosom neben dem Kern zur Membran, die langsam wachsen und schrumpfen (dynamische Instabilität); **Motorproteine** tragen kleine Fracht an ihnen entlang (nach außen warm, nach innen türkis); **Aktinkortex** als zartes Netz direkt unter der Membran. Sichtbarkeit nach Spielstand wie heute (Mikrotubuli über Zytoplasma-Meilensteine/Gen Tubulin, Kortex über Merkmal Zellkortex/Gen Aktin); in Stufe 1 kein Zytoskelett (nur FtsZ-Ring, falls vorhanden).
   - Mitochondrien mit Cristae, gleitend; **Lipidtröpfchen** gelbgrün mit Hülle und Glanzpunkt (Anzahl nach Lipid-Vorrat); Geißeln weich schlagend.
   - **Chaperone** (alle Stufen): fassartige Faltungskammern (zwei gestapelte Ringe, blau), treiben langsam.
   - **Bakterium (Stufe 1, Vorlage im Prototyp):** Stäbchenform (Superellipse), weniger Wabern; **Zellwand** als gestrichelte Schicht außen; **Nukleoid** als freies, verknäultes DNA-Knäuel ohne Hülle mit leichtem Schein; **Plasmide** als kleine Doppelringe; **freie Ribosomen** als funkelnde Punkte im Zytoplasma; Geißeln dünn, länger, schnell schlagend (bis 2 sichtbar). Kein ER/Golgi/Kern/Mitochondrien/Zytoskelett.
   - **Eukaryot (Stufe 3, Vorlage im Prototyp):** zusätzlich **glattes ER** (geschwungene Röhren ohne Ribosomen, unter dem Kern), **Lysosomen** (dunkle magentafarbene Bläschen mit Enzym-Punkten), **Globine** (kleine rote Punkte nahe der Membran).
   - **Glykokalyx/Kapsel** (Merkmal): feiner Saum kurzer Härchen außen an der Membran (Eukaryot); beim Bakterium als Kapsel-Schein. Porenbildner und Spezialisierungen (Doppelmembran, Endozytose, Polysomen usw.) behalten ihre heutige Kennzeichnung, aber im neuen Stil (z. B. zweite Membranlinie, dichtere Ribosomen) – im Zweifel zurückhaltend.
   - **Farben kräftig:** wie der Prototyp mit `saturate(1.4) brightness(1.12) contrast(1.05)` – im Spiel die Farbwerte selbst so anheben (kein CSS-Filter nötig, falls teuer).
   - Hintergrund-Schwebstaub und weiche Vignette wie im Prototyp.
3. **Kopplung an den Spielstand beibehalten:** Anzahl, Größe, Farbe/Stufe der Strukturen wie heute; Geißeln (bis 2 sichtbar, dicker/schneller mit mehr), Mitochondrien, Lipidtröpfchen, Mangel-Zustand (matter bei Energiemangel), Kauf-Pulse, Antippen einer Struktur zeigt weiter ihren Namen (falls heute vorhanden, `data-name` ersetzen durch Treffer-Test auf dem Canvas).
4. **Leistung/Akku:** 30 fps, Pause im Hintergrund und außerhalb des Reiters, `animMode` „voll / reduziert / aus“ (reduziert = langsamer und weniger Partikel, aus = Standbild), `prefers-reduced-motion`. Partikelzahl begrenzen; auf Mittelklasse-Handy flüssig.
5. Zoom-Ansicht (`CellZoom`) mit dem neuen Look.

## Abschluss

- `npm run check` und `npm test` grün.
- Screenshots unter `docs/zelle-stufe1.png`, `docs/zelle-stufe2.png`, `docs/zelle-stufe3.png` (360 px Breite) aktualisieren und mit der Vorlage vergleichen.
- Version in `package.json` auf **0.60.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (kurz: neuer Look der Zelle).
- Punkt 244 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben; Abschnitt „Optik“ auf den neuen Look bringen.
- Tag `v0.60.0` setzen.
- **AUFTRAG.md löschen** (Vorlage `docs/prototyp-zelle.html` bleibt), committen, pushen (Branch und Tag).

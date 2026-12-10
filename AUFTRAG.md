# Aktueller Bauauftrag → v0.31.0 und v0.32.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann. Er hat **zwei Teile mit je eigener Version**. Erst Teil A vollständig abschließen (inkl. Tag und Push), dann Teil B.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**:
  - Teil A: unter **„Feedback-Liste (offen)“** die Punkte **157, 158, 159**.
  - Teil B: den Abschnitt **„Neuer Zweig: Biosynthese (Planung, Tobi 10.12.)“**.
  - Dieser Auftrag fasst zusammen und legt fest. Bei Widersprüchen gilt GAME_DESIGN.md; Annahmen dort kurz notieren.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts`, `tick.ts`, `actions.ts`, `state.ts`, `save.ts`), Oberfläche in `src/ui` (`App.svelte`, `game.svelte.ts`, `tabs/*`, `components/*`, Zellbilder `CellView`/`CellView2`). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (Ergebnisse im Abschnitt „Balancing-Stand“), `npm run analyze -- datei.json`.
- **Spielstände:** Tobi spielt mit bestehendem Spielstand (Stufe 1). Nichts darf beim Laden abstürzen oder verloren gehen; saubere Migration in `save.ts`.
- **Aktueller Stand:** v0.30.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

---

# Teil A → v0.31.0: Punkte 157–159

1. **Schalter Restriktionsenzyme sichtbar (157):** Schalter „Abbau an/aus“ **immer sichtbar direkt auf der Fremdgene-Kachel** oben im Kampf-Reiter (`CombatTab.svelte`, Kachel `data-focus="fremdgene"`), etwa an der Stelle der Zeile „Abbau −x/s“ / „Abbau aus“. Großes Touch-Ziel. Der Schalter im aufklappbaren Info-Text kann entfallen; der in den Optionen bleibt.
2. **Karten stabil, kein Sprung durch Fehltipp (158):**
   - Strukturkarten (`CellTab.svelte`) mit **stabiler Höhe**: Platz für Hinweis- und Vorschauzeile immer reservieren bzw. einzeilig mit Kürzung, Vorschau ohne Umbruch, Kaufknopf mit fester Mindestbreite und `tabular-nums`. Beim Bleiben auf einer Seite verschiebt sich kein Knopf.
   - Sprung in die Upgrades **nur über Name mit „›“**, nicht mehr über die ganze Kartenfläche (`cardClick`). Zusätzlich: etwa 0,5 s nach einem Kauf löst ein Tipp auf die Karte keinen Sprung aus.
   - Gleiches Prinzip für Karten im Upgrades-Reiter und im Kampf-Reiter prüfen.
3. **Zellansicht eindrucksvoller (159):** Fortschritt soll sichtbar auffallen (alle Stufen, `CellView`, `CellView2`):
   - leuchtendere Farben (Fluoreszenz-Look wie die Boss-Porträts in `public/bosses/`), mehr Kontrast;
   - **Zoom:** Antippen der Zelle öffnet eine Vollbild-Ansicht mit Pinch-Zoom und Verschieben, Antippen einer Struktur zeigt ihren Namen;
   - neue Strukturen, Meilensteine und Spezialisierungen bringen **eigene, deutlich erkennbare Elemente** ins Bild (z. B. Polysomen-Ketten, Kapsel-Hülle, Mitochondrium), nicht nur Größe/Farbe;
   - kurze Animation beim Kauf bzw. Meilenstein (Aufleuchten, neue Elemente wachsen ein).
   - Leistung auf dem Handy beachten.

**Abschluss Teil A:** `npm run check` und `npm test` grün. `package.json` 0.31.0, CHANGELOG.md (Commit v0.30.0 in der Tabelle nachtragen), „Was ist neu“. Punkte 157–159 abhaken und nach „Erledigt“. Commit „v0.31.0: …“, Tag `v0.31.0`, pushen inkl. Tags.

---

# Teil B → v0.32.0: Neuer Zweig Biosynthese

Grundlage: Abschnitt **„Neuer Zweig: Biosynthese“** in GAME_DESIGN.md. Zusammenfassung und Festlegungen:

## B1. Rahmen
- Dritte Ebene neben Zelle und Kampf: **zeitbasierte Aufträge**. Ressourcen einsetzen → nach einigen Minuten fertig → **Cofaktoren** → damit Upgrades im **Synthese-Baum** kaufen.
- **Freischaltung:** erst ab dem **Proto-Eukaryoten**, über ein neues Gen im **Stammbaum 2** (Name biologisch passend vorschlagen, z. B. „Cofaktor-Synthese“ mit Riboflavin-/NAD-Synthesewegen; Platz und Preis so, dass es etwa in der 2.–3. Proto-Generation erreichbar ist). In Stufe 1 nicht sichtbar.
- **Eigener Reiter in der unteren Leiste** (z. B. „Synthese“, Icon Kolben/Molekül). Dann sechs Reiter: Beschriftung und Icons so gestalten, dass sie auf dem Handy passen. Abzeichen am Reiter, wenn ein Auftrag fertig bzw. ein Platz frei ist. Vor der Freischaltung ist der Reiter nicht da.
- **Reset beim Generationswechsel:** Cofaktoren, laufende Aufträge und Synthese-Baum fallen auf 0 (wie Strukturen). Das Gen bleibt.

## B2. Aufträge
- **Syntheseplätze:** anfangs 1, über den Synthese-Baum mehr (z. B. bis 4).
- Jeder Auftrag: Einsatz (Ressourcen), Dauer, Ergebnis (Cofaktor). Dauer etwa **2–30 min**, längere für wertvollere Cofaktoren.
- Läuft **auch offline** weiter (gleiche Grenze wie der Offline-Fortschritt). Fertige Aufträge werden automatisch gutgeschrieben; Neustart zunächst von Hand (Grund zum Reinschauen), **Auto-Wiederholung** als Upgrade.
- **Cofaktoren** (biologisch stimmig, Einsatz grob):
  - **NAD⁺** und **FAD** aus Nukleotiden (enthalten Adenin) + Glukose bzw. Aminosäuren.
  - **Coenzym A** aus Nukleotiden + Aminosäuren.
  - **Häm** aus Aminosäuren (Glycin) + Glukose (Succinyl-CoA).
  - Später im Baum freischaltbar: **Biotin**, **Pyridoxalphosphat (B6)**, **Folat**.
  - **Stufe Eukaryot:** zusätzlich **Cobalamin (B12)** als sehr langer Auftrag.
  - Wenn das zu viele Ressourcen werden: lieber weniger Cofaktoren, sauber umgesetzt (Vorschlag in GAME_DESIGN.md notieren).

## B3. Synthese-Baum
Mit Cofaktoren bezahlt, Wirkung nur in der laufenden Generation. Biologisch begründete Boni, z. B.:
- NAD⁺ → Zellatmung/Glykolyse effizienter (mehr ATP).
- FAD → Membran-Aufnahme oder Zellatmung.
- Coenzym A → Lipid-Bildung.
- Häm → Cytochrome/Mitochondrium und Kampf (Katalase ist ein Häm-Enzym).
- Biotin → Fettsäure-Synthese; B6 → Aminosäuren (Transaminasen); Folat → Nukleotide/DNA.
- Ausbau der Synthese selbst: mehr Plätze, kürzere Dauer, Auto-Wiederholung, höherer Ertrag.

## B4. Simulation Teil B
Bot nutzt die Synthese sinnvoll (Plätze belegt, einfache Prioritäten). Ziel: Synthese lohnt sich spürbar (etwa +20–40 % Tempo im Proto-Eukaryoten, Wert per Simulation), ist aber nicht Pflicht. Asgard etwa Generation 11–13 unverändert (Stufe 1 ohne Synthese), Proto-Eukaryot und Eukaryot etwas schneller, aber Eukaryot bleibt lang. Ergebnisse im Balancing-Stand eintragen.

## B5. Abschluss Teil B
`npm run check` und `npm test` grün (Tests: Auftrag fertig nach Zeit, Offline-Fertigstellung, Reset beim Generationswechsel, Migration). `package.json` 0.32.0, CHANGELOG.md, „Was ist neu“ (kurz, für Tobi verständlich). Im Abschnitt Biosynthese eine „Umsetzung (v0.32.0)“ ergänzen. Commit „v0.32.0: …“, Tag `v0.32.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

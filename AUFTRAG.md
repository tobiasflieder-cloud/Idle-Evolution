# Bauauftrag v0.59.0 (Tobi, 21.12.2026): Lebendige Zelle, Labor kompakt, Auto für Ertrag

Punkte **240, 241, 242** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Details und Entscheidungen stehen dort. Punkt 243 ist nur eine Idee für später – **nicht bauen**.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch, dunkles Design). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 240–242, Abschnitt „Optik“, Punkte 209, 215, 220, 224, 227).
- **Wichtige Dateien:** `src/ui/components/CellView.svelte`, `CellView2.svelte`, `CellLife.svelte`, `CellZoom.svelte` (Zelldarstellung), `src/ui/tabs/SynthTab.svelte` (Labor), `src/core/actions.ts` (`autoBuy`, `autoUnlocked`), `src/ui/tabs/AutoTab.svelte` (Auto-Menü), `src/core/data.ts` (Gene Stufe 2), Einstellungen.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim`.
- **Spielstand:** neue Einstellung „Animationen“ mit Standard „voll“ (bzw. „reduziert“, wenn das System weniger Bewegung wünscht); keine Migration sonst.

## 1. Zelle lebendig (242) – Schritt 1

- **Umfang:** organische Membran, die leicht wabert und „atmet“; Zytoplasma-Strömung (Partikel ziehen langsam im Kreis); Organellen bewegen sich (Mitochondrien gleiten, Vesikel wandern vom Golgi zur Membran und verschmelzen, Ribosomen funkeln am ER, Geißeln/Zilien schlagen weich). Gilt für alle Stufen (Prokaryot mit Nukleoid/Plasmiden/Ribosomen entsprechend).
- **Bildregie (Vorbild: „gerichtete“ Qualle, siehe Punkt 242):** durchscheinende Schichten statt Flächenfüllung; additives Leuchten sparsam an Kanten und Kernstrukturen; Tiefe durch kleine, unscharfe, dunklere Hintergrundpartikel und schärfere Vordergrundpartikel; feiner Schwebstaub; langsame, organische Bewegung (überlagerte Sinus-/Rausch-Bewegung, keine linearen Wege, keine ruckartigen Starts); zurückhaltende Palette passend zum dunklen Design; weiche Vignette. Lehrbuch-Charakter (realistische Grundstrukturen, gemalt abstrahiert) bleibt; Anzahl/Größe der Organellen spiegeln weiter den Spielstand.
- **Technik:** Canvas 2D oder WebGL (z. B. PixiJS) für Partikel und Glow; bestehendes Layout der Organellen übernehmen; Zoom (`CellZoom`) weiter möglich.
- **Akku/Leistung:** Bildrate begrenzen (z. B. 30 fps), anhalten, wenn die App im Hintergrund ist oder der Reiter Zelle nicht sichtbar ist; `prefers-reduced-motion` respektieren (dann ruhiges Standbild bzw. „reduziert“); Einstellung **„Animationen: voll / reduziert / aus“**. Auf einem Mittelklasse-Handy flüssig; Partikelzahl begrenzen.
- Danach Screenshots/kurze Bildfolge unter `docs/zelle-stufe1.png`, `docs/zelle-stufe2.png` ablegen.

## 2. Labor kompakter (240)

- Eine Zeile je Ausbau: Cofaktor-Kästchen links, Name + „Stufe n“, darunter Wirkung „vorher → nachher“, rechts Kauf-Knopf mit Preis und Cofaktor-Symbol (gedimmt, wenn es nicht reicht), Erklärung hinter einem kleinen i; kleine Gruppenüberschriften „Wirkung“ / „Ausbau“. Sortierung/Ausblenden aus Punkt 230 bleibt.
- Syntheseplätze und Auftragsauswahl nach demselben Muster verdichten (Ziel: etwa 3–4× so viele Einträge pro Bildschirm).
- Screenshot unter `docs/labor.png` aktualisieren.

## 3. Auto für Ertrags-Upgrades ab Proto-Eukaryot (241)

- Neues Gen im Stammbaum der Stufe 2 (Vorschlag: Signalweg, der Wachstum koordiniert, z. B. „Ras/MAP-Kinase“; **nicht cAMP** – reserviert für den Zellverbund; nicht mit TOR doppeln), passend einsortiert ohne lange Linien (Punkt 209).
- Schaltet Auto-Kauf für die **Ertrag-Pfade** frei (Reiter Zelle → Upgrades → Ertrag). Sparsamkeit, Spezial, Stoffwechsel, Kampf bleiben ohne Auto.
- Im Menü „Automatisierung“ eigene Gruppe „Ertrag“ mit Ausgabegrenze (Proteine); Zeilen zeigen nur das Auto-Abzeichen (Punkt 215); neu freigeschaltete Einträge starten aus. Auto-Knopf zählt mit.
- Balancing kurz per Simulation prüfen (Ziel-Profil): Tagesziele halten.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v059.test.ts` (Auto Ertrag nur mit neuem Gen, nur Ertrag-Pfade, Grenze; Animations-Einstellung wird gespeichert).
- Version in `package.json` auf **0.59.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 240–242 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben; Abschnitt „Optik“ um die Bildregie aus 242 ergänzen. 243 bleibt offen.
- Tag `v0.59.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

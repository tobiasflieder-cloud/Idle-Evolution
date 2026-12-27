# Bauauftrag v0.74.0: Aminosäuren nachjustieren

Ausgangsstand: `main` (v0.73.0). Lies `CLAUDE.md`, `GAME_DESIGN.md` und **Punkt 286** in `FEEDBACK.md`.

## Aminosäuren (Punkt 286)
- **Das Problem:** Im Eukaryoten ist Tobi fast die ganze Zeit im Aminosäure-Mangel, obwohl er alle Hebel für Aminosäuren ausbaut: Aminosäure-Synthese, Aminosäure-Transporter, Ausbeute und Transaminasen im Labor. Die Ribosomen verbrauchen alles (`core/tick/loop.ts`).
- **Befund aus Tobis Protokoll vom 27.12.** (Spielstand v0.72.0, Gen. 22–23, Eukaryot; die Änderungen aus v0.73.0 waren noch nicht drin):
  - Über beide Generationen hatten etwa 40–47 % der Momentaufnahmen keinen Aminosäure-Vorrat (Bestand ≈ 0, Rate ≤ 0).
  - In Gen. 23 war der Vorrat in den ersten 3 Stunden meist da. **Ab etwa Stunde 3,5 bis zum Ende (7 h) lag er durchgehend bei 0**, die Proteinrate stand bei 2,7–3,4e13/s still.
  - Tobi hat in der Zeit viel für Aminosäuren gekauft: 80 Stufen Aminosäure-Transporter, 85 Stufen Ertrag im Zytoplasma, 250 Zytoplasma und 65 Ribosomen. Gegen den Mangel kam er trotzdem nicht an.
  - Nebenbefund: Der Kampf stand in Gen. 23 rund 4 Stunden bei Welle 14 (v0.72.0). Das ist nur zur Info, wenn du die Simulation ohnehin laufen lässt.
- **Erst prüfen:** Hilft die Verdauungs-Beute aus v0.73.0 schon spürbar? Miss den Mangel-Anteil mit dem Stand v0.73.0 und justiere erst dann nach.
- **Ziel:** Mangel darf zeitweise auftreten, aber nicht dauerhaft. In der Simulation soll der Anteil der aktiven Zeit mit Mangel in Stufe 3 **unter etwa 50 %** liegen, **auch in der zweiten Hälfte eines Laufs**. Dort darf er nicht wie bei Tobi dauerhaft bei 100 % stehen. Prüfe auch Stufe 4. Gib den Anteil vorher und nachher an, mit den Profilen `ziel`, `dna` und `viel`.
- **Nur moderat nachjustieren:**
  - Die Hebel für Aminosäuren bekommen in Stufe 3 etwas mehr Wirkung, oder die Bildung wächst mit der Größe der Zelle, z. B. als Teil der Zytoplasma-Leistung. Wähle die sauberste Variante.
  - Rechne die Verdauungs-Beute aus v0.73.0 mit ein.
- Die Proteine dürfen dadurch nicht überlaufen. Die Proteinrate soll weiterhin von Ribosomen **und** Aminosäuren abhängen.
- Prüfe, dass die Tagesziele der Stufen gleich bleiben.

## Abschluss
- Test für die neue Wirkung.
- `npm run check` und `npm test` müssen grün sein.
- Simulation: Neuen Stand in `docs/design/balancing.md` eintragen, den alten nach `docs/archiv/balancing-verlauf.md` verschieben.
- Version **0.74.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`.
- Punkt 286 mit ✅ nach `docs/archiv/erledigt.md` verschieben.
- `AUFTRAG.md` löschen.
- **Stand auf `main` bringen**, nach Rückfrage bei Tobi.

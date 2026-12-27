# Bauauftrag v0.74.0: Aminosäuren nachjustieren

Ausgangsstand: `main` (v0.73.0). Lies `CLAUDE.md`, `GAME_DESIGN.md` und **Punkt 286** in `FEEDBACK.md`.

## Aminosäuren (Punkt 286)
- **Das Problem:** Im Eukaryoten ist Tobi fast die ganze Zeit im Aminosäure-Mangel, obwohl er alle Hebel für Aminosäuren ausbaut: Aminosäure-Synthese, Aminosäure-Transporter, Ausbeute und Transaminasen im Labor. Die Ribosomen verbrauchen alles (`core/tick/loop.ts`).
- **Ziel:** Mangel darf zeitweise auftreten, aber nicht dauerhaft. In der Simulation soll der Anteil der aktiven Zeit mit Mangel in Stufe 3 **unter etwa 50 %** liegen. Prüfe auch Stufe 4. Gib den Anteil vorher und nachher an, mit den Profilen `ziel`, `dna` und `viel`.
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

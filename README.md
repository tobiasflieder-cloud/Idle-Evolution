# Idle Evolution

Ein Idle-Spiel über Evolution: von der ersten Zelle in der Ursuppe bis zur Besiedlung des Planeten.
Design: [GAME_DESIGN.md](GAME_DESIGN.md) · Einzelheiten: [docs/design](docs/design) · Offene Punkte: [FEEDBACK.md](FEEDBACK.md) · Wegweiser durch Code und Dokumente: [CLAUDE.md](CLAUDE.md)

## Spielen
Die aktuelle Version wird automatisch auf GitHub Pages veröffentlicht.
Auf dem Handy im Browser öffnen und „Zum Home-Bildschirm hinzufügen“, dann läuft es wie eine App (auch offline).

## Entwickeln
Arbeitszweig: `claude/affectionate-brown-wnyxzi` (nicht mehr `claude/confident-bohr-844pwg`).

```bash
npm install
npm run dev      # lokaler Server
npm run test:fast  # Tests ohne Simulation (wenige Sekunden)
npm test         # alle Tests
npm run sim      # Balancing-Simulation (Bot spielt drei Generationen)
npm run build    # fertige Seite nach dist/
```

## Aufbau
- `src/core/` – Spiellogik ohne Oberfläche (Daten, Spielstand, Tick, Aktionen, Offline, Speichern)
- `src/ui/` – Oberfläche mit Svelte
- `src/assets/icons/` – SVG-Platzhalter, zentral in `src/assets/registry.ts` eingebunden

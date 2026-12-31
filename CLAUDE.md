# Idle Evolution

Handy-Idle-Spiel über Evolution (Svelte 5, TypeScript, Vite-PWA). Sprache im Spiel, im Code und in Commits: Deutsch.

## Regeln
- Tobi erklärt, was er will. Bei Unklarheiten stellst du Rückfragen.
- **Programmiert wird erst auf das Kommando „bauen bitte“.**
- Neue Design-Entscheidungen trägst du nach (wohin: siehe unten).
- Zielplattform ist das Handy (mobile-first, Hochformat, Touch).
- Die Biologie soll stimmen: vereinfacht, aber nicht falsch.

## Zweige
**`main` ist der aktuelle Stand** (seit 22.12.2026, zuletzt v0.78.2). Neue Sitzungen gehen vom neuesten `main` aus.
- Gebaut wird auf dem Zweig der Sitzung. Danach fragst du Tobi, ob der Stand nach `main` soll; sonst beginnt die nächste Sitzung mit einem alten Spiel.
- Zu Beginn prüfen, ob `claude/affectionate-brown-wnyxzi` (letzter Arbeitszweig) neuer ist als `main`: `git log --oneline origin/main..origin/claude/affectionate-brown-wnyxzi`. Wenn ja, davon ausgehen und Tobi darauf hinweisen.
- `claude/confident-bohr-844pwg` und `game-design` sind veraltet und nicht mehr zu benutzen: Ein Push von dort überschreibt das veröffentlichte Spiel.

## Was lesen?
Nur lesen, was die Aufgabe braucht. Immer: diese Datei und **GAME_DESIGN.md** (kurz: Vision, Systeme, Fahrplan).

| Thema | Datei |
|---|---|
| Offene Punkte, nächste freie Nummer | `FEEDBACK.md` |
| Aussehen, Anzeige-Regeln, Bedienung | `docs/design/optik.md` |
| Wie die gebauten Systeme funktionieren und warum | `docs/design/umsetzung.md` |
| Balancing: Ziele und aktueller Stand | `docs/design/balancing.md` |
| Proto-Eukaryot und Eukaryot | `docs/design/eukaryot.md` |
| Labor (Biosynthese) | `docs/design/biosynthese.md` |
| Zellverbund (Stufe 4: Planung und Umsetzung) | `docs/design/zellverbund.md` |
| Ideen für später | `docs/design/ideen.md` |
| Was welche Version geändert hat | `CHANGELOG.md` |

`docs/archiv/` ist groß und nur zum Suchen da, nie ganz lesen. Einen erledigten Punkt findet
`grep -n "^123\." docs/archiv/erledigt.md`.

## Wo steht was im Code?
Spiellogik ohne Oberfläche in `src/core`, Oberfläche in `src/ui`. Importiert wird immer über `core/data`, `core/actions`, `core/tick`
(nicht über die einzelnen Dateien darin). Neue Datei in einem dieser Ordner: auch in dessen `index.ts` eintragen.

| Ordner/Datei | Inhalt |
|---|---|
| `core/data/` | Alle Inhalte und Zahlen: `structures`, `production`, `metabolism`, `combat`, `waves`, `genes`, `progress` (DNA, Zyklen, Stufen-Maßstab), `genome` (Genom-Strang), `cells` (Zelltypen, cAMP), `reach` (Fruchtkörper, Lebensräume) |
| `core/milestones.ts` | Meilensteine der Strukturen |
| `core/tick/` | Simulation: `loop` (der Tick), `budget` (ATP-Angebot und -Bedarf), `mults`, `eukaryote` (Atmung, Stufe 3), `colony` (Zelltypen, cAMP, Stufe 4), `reach` (Reichweite, Fruchtkörper, Lebensräume, Startzellen), `fight` (Kampfwerte), `battle` (Kampfablauf), `stage` |
| `core/actions/` | Käufe und Preise: `structures`, `upgrades`, `metabolism`, `combat`, `prestige` (DNA, Gene, Evolution), `cells` (Zelltypen), `fruit` (Fruchtkörper), `bulk` („Alle +1“), `auto`, `gates` (Tore), `quotes` (Kaufmengen), `impact` (Vorschau), `log` |
| `core/synth.ts` | Labor · `core/symbionts.ts` Endosymbionten · `core/cycles.ts` Replikationszyklen · `core/genome.ts` Genom-Abschnitte und Meilensteine · `core/counts.ts` zählende Boni · `core/energy.ts` Energie-Empfehlung |
| `core/state.ts`, `save.ts`, `offline.ts` | Spielstand, Speichern und Migrationen, Offline-Nachrechnung |
| `ui/game.svelte.ts` | Zentraler Zustand, Spielschleife, Speichern im Takt |
| `ui/tabs/`, `ui/components/` | Reiter und Bausteine |
| `ui/cellDraw.ts`, `ui/colonyDraw.ts`, `core/cellScene.ts` | Gezeichnete Zelle, Kolonie (Stufe 4) |
| `ui/structInfo.ts` | Wirkung der Strukturen als Text (Kachel, Upgrade-Tabelle) |
| `ui/fightInfo.ts`, `ui/labInfo.ts` | Zahlen im Kampf-Kopf, Wirkung der Labor-Ausbauten |
| `core/timeline.ts` | Zeitpunkte der Stufenwechsel, Spieldauer je Stufe |
| `ui/goals.ts` | Stufen-Marke „82 / 100“ und Balken bis zum nächsten Ziel |
| `ui/metaInfo.ts` | Leistung der Ausbauten im Stoffwechsel (Kästchen und Text) |
| `ui/version.ts` | Texte „Was ist neu“ |
| `core/tests/` | Tests: `grundlagen`, `sim` (Balancing-Bot, Gen-Käufe in `simShop.ts`), sonst je Version `vXXX-thema.test.ts`; Punkt-Nummern stehen in den Testnamen |

Neues Feld im Spielstand: Standardwert in `state.ts` genügt (`save.ts` füllt auf). Ändert sich die Bedeutung alter Werte:
`SAVE_VERSION` erhöhen und Migration in `save.ts` ergänzen.

## Befehle
```bash
npm run check       # Typen und Svelte, auch ungenutzte Importe
npm run test:fast   # alle Tests ohne Simulation, wenige Sekunden: beim Arbeiten
npm test            # alles: vor dem Commit
npm run sim         # Balancing-Bot; Ziel-Profil: SIM_PROFILE=ziel SIM_GENS=20 npm run sim (auch dna, viel; SIM_OLDCOMBAT=0 ohne alte Kampf-Gene)
npm run build
npm run analyze -- datei.json   # Spielprotokoll auswerten
```

## Ablauf
1. **Feedback sammeln:** nummeriert in `FEEDBACK.md`, mit Ursache, Code-Stelle und Entscheidung.
2. **„bauen bitte“:** Punkte umsetzen, mit Tests. Bei Zahlen-Änderungen die Simulation laufen lassen und den Stand in `docs/design/balancing.md` ersetzen (alter Stand nach `docs/archiv/balancing-verlauf.md`).
3. **Abschluss:** Version in `package.json`, `CHANGELOG.md`, `src/ui/version.ts`; Punkte mit ✅ nach `docs/archiv/erledigt.md`; betroffene Datei in `docs/design/` nachziehen; `AUFTRAG.md` löschen, falls vorhanden.

**Achtung:** Jeder Push auf `main` oder `claude/**` veröffentlicht das Spiel sofort (`.github/workflows/deploy.yml`), auch von Nebenzweigen. Der letzte Push gewinnt.

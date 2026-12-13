# Aktueller Bauauftrag → v0.38.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **178, 179, 180** (mit Tobis Entscheidungen). Dazu die Regeln aus Punkt 158, 167 und 168 (nichts springt, feste Breiten).
- **Vorlage:** Design-Entwürfe auf der Leinwand https://claude.ai/artifact/744hqVeapWy2HSW3ZZ2xth: Bildschirm **A** (Stil, Zelle-Reiter), **„Neu: Stoffwechsel als Fluss“** und **„Neu: Evolution“**. Falls du die Leinwand nicht öffnen kannst: die Beschreibungen in GAME_DESIGN.md reichen; die Zahlen dort sind nur Beispielwerte.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Oberfläche in `src/ui` (`App.svelte` mit der Reiterleiste, `tabs/CellTab.svelte`, `tabs/MetabolismTab.svelte` mit den Unterreitern Verdauung/Aufbau/Energie, `tabs/GenerationTab.svelte`, Stammbaum `components/GeneTree.svelte`, `tabs/SynthTab.svelte`, `tabs/OptionsTab.svelte`, `components/ResourceBar.svelte`). Spiellogik in `src/core` bleibt unverändert (außer einer kleinen Verlaufsliste für die Chronik, siehe unten). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`. Keine Balancing-Änderung.
- **Spielstände:** bestehender Spielstand muss laden; gespeicherter Reiter `synthese`/`generation`/`optionen` auf die neuen Reiter abbilden (Migration in `save.ts` bzw. beim Laden).
- **Aktueller Stand:** v0.37.0. Punkt 77 ist nur eine Beobachtung, Punkt 174 nur beobachten.

## 1. Umfang

1. **Reiterleiste neu (180):** Fünf Reiter **Zelle · Stoffwechsel · Kampf · Labor · Evolution**. „Synthese“ heißt jetzt „Labor“ (Inhalt wie bisher). **Optionen als Zahnrad** oben rechts in der Ressourcenleiste (44 px Touch-Ziel, `aria-label`), öffnet die bisherige Optionen-Seite. Nicht freigeschaltete Reiter erscheinen wie bisher erst bei Freischaltung. Abzeichen/Punkte an den Reitern bleiben.
2. **Stil A verfeinert (178):** Ressourcen oben als feste, gleich breite Kacheln in einer Reihe (Ressourcenfarben aus `resources.ts`, `tabular-nums`), ATP-Leiste darunter; Strukturkarten ruhiger nach Entwurf A (Name mit „›“ führt zu den Upgrades, Kaufknopf mit fester Breite, Wirkung und Vorschau je eine Zeile, Fortschrittsbalken). Mehr Ressourcen in späteren Stufen: festes Raster (z. B. zweite Reihe), nie wertabhängiger Umbruch.
3. **Stoffwechsel als Fluss (179):** Die drei Unterreiter werden durch **ein Flussbild** ersetzt: Umgebung und Verdauung → Aufnahme (Membran) → Energie und Aufbau → Ribosomen → Wachstum und Proteinvorrat. Jedes Glied mit Rate; **Engpass rot** (Logik aus Punkt 143 auf den ganzen Stoffwechsel erweitern). **Antippen eines Glieds öffnet dessen Ausbau** (die bisherigen Inhalte: Enzyme, Transporter, Gärungsweg, Aminosäure-Wege usw., als Fenster oder aufklappbarer Bereich). Spätere Stufen ergänzen Glieder (Lipide/β-Oxidation, Sauerstoff/Globine, Mitochondrium, Golgi, Lysosomen, glattes ER) – nur zeigen, was freigeschaltet ist. Auf dem Handy mit wenig Scrollen überblickbar.
4. **Reiter Evolution (180):** Unterteilung **Generation · Stammbaum · Chronik**.
   - **Generation:** Zeitleiste der Stufen oben (aktuelle Stufe mit Fortschritt); Karte mit laufender Generation (Dauer), DNA beim Wechsel als Vorschau (wie in v0.36.0), Hinweis „in 1 Stunde wären es etwa X DNA“, Knopf „Neue Generation beginnen“ (mit bisheriger Bestätigung); darunter **nächste Ziele** (nächste kaufbare/gesperrte Gene mit Preis bzw. „ab Generation X“, nächster Boss bzw. Stufenziel).
   - **Stammbaum:** bisheriger Stammbaum mit Stufen-Umschalter.
   - **Chronik:** Liste der bisherigen Generationen (Nummer, Stufe, Dauer, höchste Welle, DNA-Ertrag, besondere Ereignisse wie Boss-Siege und Evolutionsschritte). Dafür im Spielstand eine kleine Verlaufsliste beim Generationswechsel ergänzen (begrenzt, z. B. letzte 50 Einträge); bestehende Spielstände starten mit leerer Chronik (oder füllen sie, soweit Daten vorhanden).

## 2. Abschluss

`npm run check` und `npm test` grün (Tests: Migration alter Reiter, Chronik-Eintrag beim Generationswechsel). Auf schmalem (360 px) und normalem (≈ 412 px) Handy-Format prüfen, in allen Stufen. `package.json` 0.38.0, CHANGELOG.md (Commit v0.37.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 178–180 abhaken und nach „Erledigt“. Commit „v0.38.0: …“, Tag `v0.38.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

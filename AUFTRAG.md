# Aktueller Bauauftrag → v0.41.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **190, 191, 192** (Entscheidungen) und die Beobachtung „neues Spiel“ (Protokoll 14.12.) direkt über der Liste. Dazu die Oberflächen-Grundregeln (Punkt 167/168/182).
- **Nicht** Teil dieses Auftrags: Stufe Zellverbund (nur Planung) und „Ideen für später“.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` mit `PROD`, `STRUCT`, `GENES`, Stoffwechsel-Upgrades; `tick.ts` mit `bioRate`, Energiebedarf; `actions.ts`; `state.ts`; `save.ts`), Oberfläche in `src/ui` (`components/BuyAmount.svelte`, `tabs/CellTab.svelte`, `tabs/MetabolismTab.svelte`, `tabs/CombatTab.svelte`). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (beide Profile: Bot und „Tobi-Profil“; Ergebnisse im Balancing-Stand).
- **Spielstände:** Tobi spielt ein neues Spiel (Stufe 1, Generation 3); es muss weiterlaufen, Migration in `save.ts`.
- **Aktueller Stand:** v0.40.0. Punkt 77 ist nur eine Beobachtung, Punkt 174 nur beobachten.

## 1. Umfang

1. **Kaufmenge getrennt (190):** eigene gespeicherte Auswahl ×1 · ×5 · ×10 · Max für **Strukturen**, **Upgrades** (Zelle → Upgrades und Ausbau im Stoffwechsel) und **Kampf** (Jägerzellen). Die Kaufauswahl zeigt die des sichtbaren Bereichs. Migration: alte Einstellung → Strukturen und Kampf, Upgrades starten mit ×1. **Leuchtende Punkte** zeigen immer, ob **mindestens eine Stufe (×1)** bezahlbar ist, unabhängig von der Kaufmenge.
2. **Biomasse-Hebel (191):**
   - Glied **„Wachstum“** im Stoffwechsel-Fluss bekommt **Anabolismus-Enzyme** als Upgrades: mehr Biomasse, **jede Stufe kostet zusätzlich ATP**. Vorschau zeigt Biomasse-Zuwachs und ATP-Mehrbedarf. Bezahlt wie die übrigen Stoffwechsel-Upgrades.
   - Neue Gene im Zweig „Wachstum“, mehrere Stufen, nicht ganz vorne: **ftsZ** (Stammbaum 1), **TOR-Kinase** (Stammbaum 2), **Cycline/CDK** (Stammbaum 3); Richtwert Biomasse ×1,3 je Stufe, Werte/Preise per Simulation; biologische Info-Texte wie in Punkt 191.
   - **Nukleoid nur noch DNA-Bonus:** `PROD.nukleoidBiomass` entfällt (nur noch +10 % DNA je Nukleoid), Texte anpassen.
3. **Pacing etwas langsamer (192):** Fortschritt je Generation etwa 10–20 % langsamer, DNA-Ziel ×2–4 je Wechsel (Punkt 171) halten, Generationsdauer 4–14 h. Zusammen mit 2. einstellen. Ziel außerdem: ATP-Auslastung im Mittel höher als heute (Anabolismus nutzt den Überschuss).

## 2. Simulation

`npm run sim` mit beiden Profilen ab Spielstart über alle Stufen: Ziele aus Punkt 171, 192 und dem Balancing-Stand (Asgard etwa Generation 11–13, Eukaryot lang). Vorher/Nachher im Balancing-Stand eintragen, inkl. mittlerer ATP-Auslastung.

## 3. Abschluss

`npm run check` und `npm test` grün (Tests: getrennte Kaufmengen inkl. Migration, Punkt-Logik mit ×1, Anabolismus-ATP-Kosten, Nukleoid ohne Biomasse). Auf 360 px und ≈ 412 px prüfen. `package.json` 0.41.0, CHANGELOG.md (Commit v0.40.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich; ehrlich: „Fortschritt etwas langsamer“). Punkte 190–192 abhaken und nach „Erledigt“. Commit „v0.41.0: …“, Tag `v0.41.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

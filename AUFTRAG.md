# Aktueller Bauauftrag → v0.40.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **187, 188, 189** (genaue Beschreibung und Entscheidungen) sowie die Oberflächen-Grundregeln (Punkt 167/168/182: nichts springt, feste Breiten, kein seitliches Scrollen).
- **Nicht** Teil dieses Auftrags: die Stufe Zellverbund (Abschnitt „Planung Stufe Zellverbund“ ist nur Planung) und die „Ideen für später“.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` mit `GENES`, `tick.ts`, `actions.ts`, `state.ts`, `save.ts`), Oberfläche in `src/ui` (`tabs/MetabolismTab.svelte` mit dem Flussbild, `components/ResourceBar.svelte`, Stammbaum-Ansicht, `tabs/EvolutionTab.svelte` mit Chronik). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (beide Profile: Bot und „Tobi-Profil“; Ergebnisse im Balancing-Stand).
- **Spielstände:** Tobi hat gerade ein **neues Spiel** angefangen; alte Spielstände müssen trotzdem laden (Migration in `save.ts`).
- **Aktueller Stand:** v0.39.0. Punkt 77 ist nur eine Beobachtung, Punkt 174 nur beobachten.

## 1. Umfang

1. **Nukleotide als eigenes Glied (187):** Im Stoffwechsel-Fluss ein Glied „Nukleotide“, das vom Aufbau abzweigt (Aminosäuren → Nukleotide → DNA beim Wechsel). Zeigt Rate, Quellen (Beute, Fremdgen-Abbau, Nukleotidsynthese) und den Abzug an Aminosäuren; enthält die De-novo-Nukleotidsynthese. Das Aufbau-Glied zeigt **immer** die Hebel für Aminosäuren (Zytoplasma, Aminosäure-Transporter, *trpL*) und die Verbraucher (Ribosomen, Nukleotidsynthese) mit Anteil. Inhaltszeilen der Glieder anpassen.
2. **Zählende Boni im Stammbaum (188):** neue Gene mit „+x %“ ohne Deckel, gekoppelt an Fortschritt; untereinander addiert. Startauswahl laut Punkt 188 (Stammbaum 1: CRISPR-Spacer, Stoffwechsel-Netzwerk, Genregulation; Stammbaum 2: Spleißen, Endosymbionten-Integration, Boss-Erinnerung; Stammbaum 3: zwei eigene Vorschläge). Jedes Gen zeigt „derzeit +x %“ und woran es hängt; Wirkung als eigene Zeile in den Aufschlüsselungen. Fehlende Zähler (gesamt: besiegte Gegnertypen, Bosse, Generationen; laufend: Ertrag-Stufen) im Spielstand ergänzen und für alte Spielstände aus vorhandenen Daten füllen. Platz im Stammbaum passend zum Fortschritt, Generations-Tore wo sinnvoll.
3. **Ressourcenleiste (189):** eine Reihe mit den **4 Hauptressourcen je Stufe**, fest je Stufe (Vorschlag in Punkt 189), ATP-Leiste darunter, Zahnrad rechts. **Antippen klappt alle Ressourcen auf** (Vorrat und Rate, negative Raten rot), erneutes Antippen schließt. **Warnpunkt**, wenn eine nicht angezeigte Ressource ins Minus läuft oder leer ist.

## 2. Simulation

`npm run sim` mit beiden Profilen ab Spielstart: zählende Boni spürbar, aber kein einzelnes Gen trägt das Spiel; DNA-Ziel (etwa ×2–4 je Generation, Punkt 171) und Tempo der Stufen bleiben. Ergebnisse im Balancing-Stand eintragen.

## 3. Abschluss

`npm run check` und `npm test` grün (Tests: Zähler und Boni, Migration alter Spielstände, Warnpunkt der Ressourcenleiste). Auf 360 px und ≈ 412 px prüfen. `package.json` 0.40.0, CHANGELOG.md (Commit v0.39.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 187–189 abhaken und nach „Erledigt“. Commit „v0.40.0: …“, Tag `v0.40.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

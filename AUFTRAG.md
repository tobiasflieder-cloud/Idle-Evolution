# Aktueller Bauauftrag → v0.30.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **154, 155, 156** (genaue Beschreibung und Entscheidungen). Dieser Auftrag fasst nur zusammen.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` Werte, Gene `GENES`, `FREMD`; `tick.ts` mit `restriction`/`fremdCap`; `actions.ts` Käufe/Stammbaum; `state.ts`; `save.ts` Migration). Oberfläche in `src/ui` (`tabs/CombatTab.svelte`, Optionen-Reiter, Stammbaum-Ansicht). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (Ergebnisse im Abschnitt „Balancing-Stand“ in GAME_DESIGN.md), `npm run analyze -- datei.json`.
- **Spielstände:** Tobi spielt mit bestehendem Spielstand (gerade Generation 2, Stufe 1). Nichts darf beim Laden abstürzen oder verloren gehen; saubere Migration in `save.ts`.
- **Aktueller Stand:** v0.29.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

## 1. Umfang

1. **Restriktionsenzyme abschaltbar (154):** Schalter „Restriktionsenzyme: an/aus“ im Kampf-Reiter direkt bei den Fremdgenen (bzw. deren Info) und zusätzlich in den Optionen. Standard **an**. Einstellung gespeichert, bleibt über Generationen und Stufen. Bei „aus“ kein Abbau (Vorrat wächst wie vor v0.29.0). Info-Text erklärt den Schalter. **Keine** Pause des Abbaus während der Abwesenheit (gestrichen). Simulation rechnet mit „an“.
2. **Gen *phaC* streichen (155):** Aus Stammbaum 1 entfernen; *spo0A* hängt an *trpL* (Ebene/Spalte so anpassen, dass der Baum ordentlich aussieht). Migration: gekaufte *phaC*-Stufen mit DNA erstatten, Startbiomasse-Wirkung entfällt. Texte, Tests und Simulation umstellen.
3. **Weniger nach Generation 1 (156):**
   - **Generations-Tore:** große Freischaltungen brauchen eine Mindest-Generation: *relA* ab Generation 3, *rpoS* ab 4, *groEL* und *Paraloge Gene* ab 5 (Feinwerte an den bisherigen Bot-Kaufzeitpunkten ausrichten). Sinngemäß auch in Stammbaum 2 und 3 für die großen Neuerungen prüfen. Im Baum gesperrt mit Hinweis „ab Generation X“, wie die übrigen Sperr-Hinweise.
   - **Etwas höhere Preise** im Stammbaum 1 (etwa ×1,5, Feinwert per Simulation), vor allem bei den kleinen Ausbau-Genen. Beispiel aus Tobis Protokoll: 15,7 h erste Generation, 306 DNA, damit sofort fast der ganze untere Baum inkl. *relA* und *rpoS*.
   - **Keine** Abflachung der DNA-Ausbeute bei langen Läufen.
   - **Migration:** bereits gekaufte Gene bleiben, auch wenn das Tor noch nicht erreicht ist.

## 2. Simulation

`npm run sim` (Stufe 1 bis Asgard, dazu Proto-Eukaryot und Eukaryot wie im Balancing-Stand v0.29.0): Asgard weiterhin etwa Generation 11–13, Tempo der späteren Stufen etwa gleich, kein Tor blockiert die Bot-Strategie dauerhaft. Zusätzlich ein Lauf mit **langer erster Generation (≈ 15 h)**: was ist danach kaufbar? Ziel: einige kleine Gene, aber weder *relA* noch *rpoS*. Vorher/Nachher im Balancing-Stand eintragen.

## 3. Abschluss

`npm run check` und `npm test` grün (Tests für Schalter, *phaC*-Migration, Generations-Tore). `package.json` 0.30.0, CHANGELOG.md (Commit v0.29.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 154–156 abhaken und nach „Erledigt“. Commit „v0.30.0: …“, Tag `v0.30.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

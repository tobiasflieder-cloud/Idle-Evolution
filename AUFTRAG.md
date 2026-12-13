# Aktueller Bauauftrag → v0.39.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **181–185** (Diagnosen und Entscheidungen) sowie die Oberflächen-Grundregeln aus Punkt 167/168.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Oberfläche in `src/ui` (`tabs/MetabolismTab.svelte` mit dem Flussbild und den geöffneten Gliedern, `tabs/EvolutionTab.svelte`, `components/BulkBar.svelte` für „Alle +1“, `tabs/CellTab.svelte`, `tabs/CombatTab.svelte`). Spielwerte in `src/core` (`data.ts` mit `STAGE2`/`STAGE3`, `actions.ts`, `tick.ts`). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (beide Profile: Bot und „Tobi-Profil“; Ergebnisse im Balancing-Stand).
- **Spielstände:** Tobi startet für den Test ein **neues Spiel**; alte Spielstände müssen trotzdem weiter laden.
- **Aktueller Stand:** v0.38.0. Punkt 77 ist nur eine Beobachtung, Punkt 174 nur beobachten.

## 1. Umfang

1. **Stoffwechsel-Fluss: Upgrades zuerst, Inhalt erkennbar (181):** Im geöffneten Glied oben eine kurze Statuszeile, **direkt darunter alle Upgrades dieses Glieds** (bezahlbare vorne bzw. mit leuchtendem Punkt), Erklärungen/Aufschlüsselungen („Woher das ATP kommt“, „Verbrauch“, Sauerstoff …) darunter und einklappbar. Auf dem Flussbild zeigt jedes Glied in einer Zeile, was darin steckt (z. B. „Gärungsweg · Speicher · 3 Upgrades“), plus leuchtender Punkt, wenn etwas bezahlbar ist; Glieder ohne Upgrades nur mit Rate, ohne „Ausbauen ›“.
2. **Kein seitliches Scrollen (182):** Zielzeilen im Evolution-Reiter passen in die Breite (Name mit Kürzung, lange Bedingungen als zweite Zeile, Preis mit fester Breite). Alle Reiter auf 360 px prüfen: keine Seite scrollt seitlich. Regel in den Oberflächen-Grundregeln ergänzen.
3. **„Alle +1“ eindeutig (183):** Beschriftung nennt, was gekauft wird (z. B. „Alle Aufbau-Upgrades +1 (2)“), Knopf direkt über den betroffenen Upgrades; betrifft er nur eines, entfällt er. Überall prüfen.
4. **Engpass zeigt, was hilft (184):** Ein Engpass-Glied zeigt **oben „Was hilft“** mit allen Hebeln gegen diesen Engpass, auch aus anderen Reitern (direkt kaufbar oder als Sprung: z. B. Zytoplasma +1, Aminosäure-Transporter, Gen *trpL* im Stammbaum, Sparsamkeit der Verbraucher). Dazu die **Verbraucher** dieser Ressource mit ihrem Anteil (z. B. „Nukleotidsynthese verbraucht x Aminosäuren/s“). Für alle Glieder mit Engpass-Logik.
5. **Erste Proto-Generation (185):** Zuerst mit der Simulation **ab Spielstart** (beide Profile) messen, wie viele Enzym-/Protein-Upgrades der Stufe 2 (und 3) schon in der ersten Generation der Stufe gekauft werden (neue Kennzahl). Nur wenn deutlich mehr als etwa die Hälfte: getrennte, höhere Preis-Maßstäbe für Enzyme/Proteine (`STAGE2.scale`, `STAGE3.scale`) einstellen. Gesamttempo der Stufen wie nach v0.37.0. Ergebnis (auch „keine Änderung nötig“) im Balancing-Stand und bei Punkt 185 notieren.

## 2. Abschluss

`npm run check` und `npm test` grün. Auf 360 px und ≈ 412 px prüfen. `package.json` 0.39.0, CHANGELOG.md (Commit v0.38.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 181–185 abhaken und nach „Erledigt“. Commit „v0.39.0: …“, Tag `v0.39.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

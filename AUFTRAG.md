# Aktueller Bauauftrag → v0.34.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **165 und 166**. Dieser Auftrag fasst nur zusammen.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Oberfläche in `src/ui` (`tabs/CellTab.svelte` mit fester Kopfzeile `row-head sticky`, `components/BuyAmount.svelte`, `tabs/CombatTab.svelte`, Zellbilder `components/CellView.svelte` / `CellView2.svelte` und die Zoom-Ansicht aus v0.31.0, Optionen-Reiter). Spielwerte für die Partikeldichte aus `s.live` (Raten wie Aufnahme, Aminosäure-Bildung, ATP). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`. Keine Balancing-Änderung in diesem Auftrag.
- **Spielstände:** bestehender Spielstand von Tobi muss laden; neue Einstellung mit Standardwert ergänzen (Migration in `save.ts`).
- **Aktueller Stand:** v0.33.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

## 1. Umfang

1. **Kaufauswahl in einer Zeile (165):** Im Reiter Zelle stehen „Strukturen | Upgrades“ und **×1 · ×5 · ×10 · Max** wieder **in einer Zeile** (kein Umbruch). Kaufauswahl kompakt wie `BuyAmount compact` im Kampf-Reiter, „Strukturen | Upgrades“ etwas schmaler (Schrift, Innenabstand). Muss auf etwa 360 px Breite passen. Kampf-Reiter mitprüfen.
2. **Zelle lebendiger (166):** Partikel und Bewegung in der Zellansicht (alle Stufen, auch Zoom-Ansicht):
   - **Brownsche Bewegung:** Glukose, Aminosäuren, Nukleotide (später Lipide, Sauerstoff) als kleine Punkte in ihren Ressourcenfarben (`src/ui/resources.ts`), zufällig zitternd/wandernd.
   - **Aufnahme:** Glukose von außen zu den Membran-Transportern und hinein.
   - **Ribosomen:** kurze wachsende Aminosäure-Ketten an Ribosomen/Polysomen.
   - **ATP-Funken** dort, wo ATP gebildet wird (Zytoplasma, später Mitochondrium).
   - **Geißel** wellt/dreht sich durchgehend (Tempo nach Stufe), Nukleoid bewegt sich leicht.
   - **Ab Eukaryot:** Zytoplasmaströmung und Vesikel zwischen ER und Golgi (nicht bei Bakterien).
   - **Dichte nach Spielzustand:** mehr Partikel bei höheren Raten, bei Mangel sichtbar weniger.
   - **Leistung/Akku:** Partikelzahl begrenzen, günstige Technik (Canvas oder transformierte SVG-Elemente), Animation pausiert, wenn die Zellansicht nicht sichtbar ist bzw. die App im Hintergrund; `prefers-reduced-motion` beachten. **Neue Einstellung** in den Optionen: „Animationen: an / reduziert / aus“ (Standard an; bei „reduziert“ wenige, langsame Partikel; bei „aus“ statisches Bild).
   - Bestehende Animationen (Kauf/Meilenstein aus Punkt 159) bleiben und fügen sich ein.

## 2. Abschluss

`npm run check` und `npm test` grün. Auf einem schmalen Handy-Format prüfen (Kopfzeile einzeilig, Animation flüssig). `package.json` 0.34.0, CHANGELOG.md (Commit v0.33.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 165 und 166 abhaken und nach „Erledigt“. Commit „v0.34.0: …“, Tag `v0.34.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

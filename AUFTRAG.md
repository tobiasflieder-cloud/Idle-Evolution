# Aktueller Bauauftrag → v0.35.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe).
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** den Punkt **167** (Grundregeln und Prüfliste der Fundstellen). Zum Hintergrund auch Punkt 158 (stabile Karten).
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Nur Oberfläche in `src/ui` (`tabs/*`, `components/*`, globale Styles). Zahlenformat in `src/core/num.ts` (`fmt`).
- **Werkzeuge:** `npm run check`, `npm test`. Keine Spielwert- oder Balancing-Änderung.
- **Aktueller Stand:** v0.34.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

## 1. Umfang: Springende Zeilen beheben (167)

1. **Anlass:** Kopfzeile Kampf-Reiter: die vier Vorrats-Kapseln (`.stocks` in `CombatTab.svelte`) springen je nach Zahlenlänge zwischen einer und zwei Zeilen. Lösung so, dass sie immer gleich liegen (z. B. kompakt in einer Zeile oder festes Raster), mit `tabular-nums` und Mindestbreite.
2. **Ganze Oberfläche durchgehen** nach der Prüfliste in Punkt 167 (alle `flex-wrap: wrap`, hinter denen sich laufend ändernde Werte, Preise oder Vorschauen verbergen) und dieselben Grundregeln anwenden:
   - gleichbreite Ziffern, kurze feste Zahlenformatierung;
   - feste bzw. Mindestbreiten für wechselnde Werte, kein wertabhängiger Umbruch;
   - bei Platzmangel kompakter (Schrift, Innenabstand) oder festes Raster statt `flex-wrap`.
   - Statischer Text (Erklärungen, Info) darf natürlich weiter umbrechen.
3. **Hilfsmittel erwünscht:** gemeinsame Klasse bzw. Komponente für „Wert-Kapsel“ und „Preis im Knopf“ mit fester Mindestbreite, damit neue Stellen das automatisch richtig machen. Kurz in GAME_DESIGN.md (Abschnitt zur Oberfläche) als Regel notieren.
4. **Prüfen** auf schmalem Handy-Format (360 px) und normalem (≈ 412 px), in allen Reitern, auch Stufe 2/3-Inhalte (mehr Ressourcen in der Leiste oben), während Werte laufen und Preise Schwellen überschreiten (999 → 1,00 k, 9,99 k → 10 k usw.): keine Zeile springt.

## 2. Abschluss

`npm run check` und `npm test` grün. `package.json` 0.35.0, CHANGELOG.md (Commit v0.34.0 in der Tabelle nachtragen), „Was ist neu“ (kurz). Punkt 167 abhaken und nach „Erledigt“, dabei die bearbeiteten Stellen auflisten. Commit „v0.35.0: …“, Tag `v0.35.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

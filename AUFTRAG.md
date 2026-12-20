# Bauauftrag v0.56.0 (Tobi, 20.12.2026): Fehler Proteine, Enzyme in Units, Labor-Listen

Punkte **228–231** aus `GAME_DESIGN.md` → „Feedback-Liste (offen)“. Details und Entscheidungen stehen dort. **Punkt 229 zuerst** – Tobi hat den Fehler gerade im Spiel.

## Einstieg (für eine neue Sitzung ohne Vorwissen)

- **Projekt:** „Idle Evolution“, biologisches Idle Game fürs Handy (Hochformat, Touch, dunkles Design). Svelte 5 + TypeScript + Vite, Tests mit Vitest.
- **Branch:** `claude/confident-bohr-844pwg` (vorher `git pull`).
- **Zuerst lesen:** `CLAUDE.md`, dann `GAME_DESIGN.md` (Punkte 228–231, dazu 225–227).
- **Wichtige Dateien:** `src/core/tick.ts` (Aminosäure-Verteilung um Zeile 575: De-novo, `synthAminoDraw`, Ribosomen), `src/core/synth.ts`, `src/ui/tabs/SynthTab.svelte`, `src/ui/components/ResourceBar.svelte`, Formatierung (`fmt`), Texte/Tipps/Hilfe/Infotexte der Ressourcen.
- **Werkzeuge:** `npm run check`, `npm test`.
- **Spielstand:** keine Migration nötig.

## Umsetzung

1. **229 – Ribosomen zuerst (Fehler):** Aminosäuren in der Reihenfolge Ribosomen → De-novo-Nukleotide → Labor-Aufträge „nach und nach“. Labor-Aufträge laufen entsprechend langsamer; am Platz Hinweis „gebremst: Aminosäuren gehen an die Ribosomen“. Andere Ressourcen, die das Labor nach und nach abzweigt, nach demselben Prinzip prüfen. Test: neue Generation mit laufenden Labor-Aufträgen → Proteine > 0 ab dem ersten Tick.
2. **228 – Enzyme in Units (U):** nur Einheit, Namen und Texte, kein Balancing. Leiste „273 T U“ (Einheit klein), Preise „500 U“, Raten „+12,8 G U/s“; Chaperon-Ertrag als „7 U je gefaltetem Protein“. Infotext zur Ressource: eine Unit = Enzymmenge, die 1 µmol Substrat pro Minute umsetzt; darum darf die Zahl größer sein als die der Proteine. Alle Texte prüfen, die Enzyme als Stückzahl beschreiben.
3. **230 – Labor-Listen:** Ausbauten auf Maximalstufe ausblenden, unten „Erledigte anzeigen (n)“. Sortierung in Auftragsauswahl und Ausbauten: bezahlbar oben, dann nicht bezahlbar, zuletzt gesperrt; innerhalb der Gruppen feste Reihenfolge; neu sortieren nur beim Öffnen des Reiters oder nach einem Kauf.
4. **231 – Kosten sichtbar:** Freier Platz mit „zuletzt …“ zeigt den Einsatz als Ressourcen-Chips (Farbcode, fehlende Menge rot), Dauer und Ertrag; „Nochmal“ nur aktiv, wenn es reicht, sonst „fehlen …“. Laufende Aufträge zeigen klein ihren Einsatz bzw. die Abzweig-Rate.

## Abschluss

- `npm run check` und `npm test` grün; Tests in `src/core/v056.test.ts` (Proteine > 0 bei laufenden Labor-Aufträgen in neuer Generation; Labor bekommt nur den Rest; Sortierung bezahlbar zuerst; Maximalstufe ausgeblendet).
- Version in `package.json` auf **0.56.0**; `CHANGELOG.md` neuer Abschnitt (Commit-Zeile in der Tabelle); „Was ist neu“ in `src/ui/version.ts` (Spielersprache, kurz).
- Punkte 228–231 in GAME_DESIGN.md abhaken (✅), nach „Erledigt“ verschieben.
- Tag `v0.56.0` setzen.
- **AUFTRAG.md löschen**, committen, pushen (Branch und Tag).

# Übergabe: Chat zu „Idle Evolution“ (Stand 8.12.2026)

Diese Datei ist für einen **neuen Chat mit Claude** gedacht. Bitte komplett lesen und danach so weiterarbeiten.

## Wer, was, wie

- **Tobi** (Molekularbiologe) entwickelt das Handy-Idle-Spiel **„Idle Evolution“**: Systeme angelehnt an CIFI, Thema biologische Evolution. Sprache Deutsch, Antworten knapp und handytauglich.
- **Repo:** GitHub `tobiasflieder-cloud/Idle-Evolution`, Arbeitsbranch **`claude/confident-bohr-844pwg`**. Mit `mcp__claude-code-remote__add_repo` (Zugriff „push“) anhängen, klonen, auf diesen Branch wechseln.
- **Rollen:**
  - **Dieser Chat:** Design besprechen, Fragen zu Spiel und Biologie beantworten, Tobis Spieltest-Feedback sammeln, Bosse-Bilder (Leonardo-Prompts) betreuen. **Hier wird nicht programmiert.**
  - **Claude Code** (eigene Sitzung bei Tobi) baut. Tobi sagt dort z. B.: „Wechsel auf den Branch claude/confident-bohr-844pwg und mach git pull. Lies dann AUFTRAG.md und setz ihn um. bauen bitte“.

## Arbeitsweise in diesem Chat

1. **Feedback sammeln:** Jedes Feedback als nummerierten Punkt in `GAME_DESIGN.md` unter **„Feedback-Liste (offen)“** eintragen (vor der Überschrift „## Offene Punkte“), mit genauer Beschreibung, betroffenen Dateien bzw. Code-Stellen, falls bekannt, und Entscheidungen. Unklares als „(offen)“ bzw. „in Diskussion“ markieren und Tobi kurz fragen. Entscheidet Tobi, den Punkt auf „entschieden“ ändern. **Nächste freie Nummer: 139.**
2. **Vor jeder Änderung** den Branch holen (`git fetch` + `git merge --ff-only`), weil Claude Code dort auch committet.
3. **Nach jeder Änderung** committen und pushen auf `claude/confident-bohr-844pwg`. Commit-Nachrichten auf Deutsch, z. B. „Feedback 139: …“.
4. **„bauen bitte“ im Chat** (oder „mach den Bauauftrag“): **nicht selbst programmieren**, sondern `AUFTRAG.md` ins Repo schreiben und pushen. Der Auftrag fasst die offenen Punkte zusammen, verweist für Details auf GAME_DESIGN.md, legt Reihenfolge und Version fest (nächste: siehe unten) und endet mit: Check/Tests grün, `package.json`-Version, CHANGELOG.md, „Was ist neu“ (`src/ui/version.ts`), Punkte abhaken und nach „Erledigt“, Tag, **AUFTRAG.md löschen**, pushen. Tobi wünscht, dass der Auftrag **auch für eine neue Claude-Code-Sitzung ohne Vorwissen** funktioniert (Einstiegsteil mit Projekt, Branch, Dateien, Werkzeugen, Spielstand-Migration).
5. Neue Design-Entscheidungen immer in GAME_DESIGN.md nachtragen. Code nur lesen, um Fehler zu diagnostizieren (z. B. Formeln in `data.ts`, `tick.ts`, `actions.ts`).
6. Biologie: vereinfacht, aber nicht falsch. Bei Namen und Mechaniken auf biologische Korrektheit achten und Alternativen vorschlagen.

## Technik (Kurzüberblick)

Svelte 5 + TypeScript + Vite (PWA). Logik in `src/core` (`data.ts` Inhalte/Werte, `tick.ts` Simulation, `actions.ts` Käufe/Kosten, `state.ts`, `save.ts`, `num.ts`), UI in `src/ui` (`App.svelte`, `tabs/*`, `components/*`). Befehle: `npm run check`, `npm test`, `npm run sim` (Balancing-Simulation), `npm run analyze -- datei.json` (Spielprotokoll-Auswertung). Boss-Bilder als webp in `public/bosses/`.

## Stand

- **Gebaut:** bis **v0.22.0** (Spielprotokoll mit Export, Boss-Pause, Balancing nach Simulation, Reiter „Upgrades“, Auto-Knopf, Kapazitäts- und Auslastungsanzeige).
- **Beauftragt, noch nicht gebaut:** **v0.23.0** mit Punkten **131–138** (AUFTRAG.md liegt im Repo): Filter im Reiter „Upgrades“ statt doppelter Knöpfe; Farben rot = Mangel, gelb = Warnung; knappere Bedarfszeilen; Beute ohne Biomasse und ohne Aminosäuren (Protease entfällt); neue Kampf-Ressource **„Fremdgene“** (zusätzliche Kosten der Kampf-Upgrades, nur im Kampf-Bildschirm, verfällt beim Generationswechsel); Spezialisierungskosten weiter gespreizt; Energie-Engpass im Stoffwechsel als Kette anzeigen. **Nächste Version danach: v0.24.0.**
- **Nur Beobachtung, nicht bauen:** Punkt 77 (Fokus-Schalter Proteine/Enzyme).
- **Nächster großer Schritt:** Punkt **130**, Planung der Stufe **Eukaryot** (Tobi hat den Proto-Eukaryoten bis zum Mitochondrium durchgespielt). Grundlage: GAME_DESIGN.md, Abschnitte „Fahrplan der Evolutionsstufen“ und „Stufe 2: Eukaryot“. Tobis Leitidee: Der Energiemangel am Ende des Proto-Eukaryoten ist gewollt; das Mitochondrium bringt den großen Energie-Boost (Zellatmung ca. 30 ATP pro Glukose statt 2 bei Gärung, Lipide über β-Oxidation). Weitere Pläne dort: Phagozytose (Lipid-Schwelle), Sterole (Gen, Sauerstoff), Lysosomen, glattes ER; Mittel-Boss Wimpertierchen, Finale Mimivirus. Erst gemeinsam planen, dann Bauauftrag.

## Wichtige Entscheidungen und Vorlieben von Tobi (Auswahl)

- Steuerung über **Kosten statt Sperren** (keine Kaufgrenzen pro Generation).
- **Weniger Upgrades gleichzeitig**, lieber ausbauen und dann etwas Neues (gestaffelte Freischaltung). Nach einer Pause etwa 5–10 sinnvolle Käufe, dann eine Weile nichts. Generation 1 ist die Referenz, die weiche Wand am Laufende ist gewollt.
- **Produktion soll konstant und kontrollierbar sein** (deshalb keine Biomasse und keine Aminosäuren mehr aus Beute).
- In neuen Stufen **nie mit Biomasse starten** (phaC wirkt nur als Prokaryot).
- Ressourcen ohne Obergrenze (auch Lipide).
- Kernhülle (Evolution zu Stufe 2) bei 200M DNA, Ziel nach etwa 10–15 Generationen; Asgard-Boss im selben Zeitraum, ohne riesigen Sprung zur Welle davor.
- Auto-Knopf: spät (vor dem Evolutionsgen), nur Strukturen, ohne Kampfzellen, Limit „aus“ oder „50 %“.
- Hinweise neutral statt rot; rot nur bei echtem Mangel, gelb für „würde knapp werden“.
- Dunkles Fluoreszenz-Design, SVG-Icons, Lehrbuch-Stil bei Bildern; Boss-Bilder macht Tobi mit Leonardo nach Prompts von Claude.

## Zum Start im neuen Chat

1. Repo anhängen und klonen, Branch `claude/confident-bohr-844pwg` auschecken, `git pull`.
2. `CLAUDE.md` und `GAME_DESIGN.md` lesen (besonders „Feedback-Liste (offen)“, „Balancing-Ziele“, „Fahrplan“, „Stufe 2“).
3. Prüfen, ob `AUFTRAG.md` noch existiert (dann ist v0.23.0 noch nicht gebaut) und welcher Tag der neueste ist.
4. Tobi kurz den Stand nennen und fragen, ob es mit Feedback oder mit der Planung des Eukaryoten weitergeht.

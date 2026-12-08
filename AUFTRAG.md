# Aktueller Bauauftrag → v0.23.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**. Dort steht unter **„Feedback-Liste (offen)“** zu jedem Punkt die genaue Beschreibung. **Lies jeden Punkt dort nach, bevor du ihn umsetzt.** Dieser Auftrag fasst nur zusammen und legt die Reihenfolge fest.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` Werte und Inhalte, `tick.ts` Simulation pro Tick, `actions.ts` Käufe und Kosten, `state.ts` Spielstand, `save.ts` Speichern/Migration, `num.ts` Zahlenformat). Oberfläche in `src/ui` (`App.svelte`, `tabs/*`, `components/*`). Versionstexte „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check` (Typen), `npm test` (Tests), `npm run sim` (Balancing-Simulation, Ergebnisse stehen im Abschnitt „Balancing-Stand“ in GAME_DESIGN.md), `npm run analyze -- datei.json` (Auswertung eines exportierten Spielprotokolls).
- **Spielstände:** Tobi spielt mit einem bestehenden Spielstand. Änderungen am Spielstand (z. B. entfallene Protease, neue Ressource) brauchen eine saubere Migration in `save.ts`; nichts darf beim Laden abstürzen oder verloren gehen.
- **Aktueller Stand:** v0.22.0 (Balancing nach Simulation, Reiter „Upgrades“, Auto-Knopf). Punkt 77 ist nur eine Beobachtung und wird nicht gebaut. Punkt 130 (Stufe Eukaryot) ist **nicht** Teil dieses Auftrags.

## 1. Umfang: Punkte 131–138

1. **Upgrades nicht doppelt (131):** Knopf „Upgrades“ an den Strukturkarten entfernen. Antippen einer Strukturkarte springt in den Reiter „Upgrades“ zu dieser Struktur (hinscrollen, kurz hervorheben). Im Reiter „Upgrades“ oben eine Filterzeile **Alle · Ertrag · Sparsamkeit · Spezial**, die zusammen mit ×1/×10/Max beim Scrollen sichtbar bleibt. Noch nicht freigeschaltete Arten ausgegraut. Der +1-Kauf der Struktur bleibt an der Karte.
2. **Farben (132, 134):** Tatsächlicher Mangel = **rot** (auch die ATP-Zeile oben in der Ressourcenleiste bei Auslastung über 100 %). Warnung „der nächste Kauf würde einen Mangel auslösen“ = **gelb** (heute orange). Einheitlich in Leiste, Karten, Upgrade-Fenster und Reiter „Upgrades“.
3. **Knappe Bedarfszeilen (133):** `ImpactLine.svelte` kürzer und mit Icons statt Wörtern, z. B. `[ATP-Icon] +12G/s → 87 %` und `[AS-Icon] 4,1G / 5,0G/s`; „Mangel“ nur, wenn der Bedarf die Bildung übersteigt.
4. **Beute ohne Biomasse und ohne Aminosäuren (135):** Wellen und Bosse geben **keine Biomasse** mehr. Beutereste liefern **nur noch Nukleotide** (Nuklease). Die Aminosäuren aus Beute und das Enzym **Protease** entfallen vollständig (Daten, Stufen, Tore, Texte, Tutorial, Tests, Simulation). Prüfen, ob irgendetwas die Protease voraussetzt, und passend ersetzen. Migration: Protease und ihre Stufen aus alten Spielständen entfernen, dafür ausgegebene Kosten erstatten.
5. **Neue Kampf-Ressource „Fremdgene“ (136):** Wellen liefern zusätzlich Fremdgene (Bosse deutlich mehr). Die Kampf-Upgrades (Merkmale, Kampf-Enzyme) kosten **zusätzlich** zu ihren bisherigen Proteinen bzw. Enzymen auch Fremdgene. Jägerzellen bleiben bei Biomasse. Fremdgene werden wie die Nukleotide **nur im Kampf-Bildschirm** angezeigt, nicht in der Ressourcenleiste. Sie verfallen beim Generationswechsel. Neues Icon (DNA-Fragment, im Stil der übrigen SVG-Icons). Info-Text mit der Biologie aus Punkt 136 (horizontaler Gentransfer, z. B. *Vibrio cholerae* mit Typ-VI-Sekretionssystem). Gilt in Stufe 1 und Stufe 2. Spielprotokoll (Punkt 118) um die neue Ressource erweitern.
6. **Spezialisierungen weiter auseinander (137):** Kosten deutlich spreizen (jede weitere ein Vielfaches der vorherigen, in der Staffel-Reihenfolge) und insgesamt anheben. Ziel: nach einer Pause höchstens eine neue Spezialisierung bezahlbar.
7. **Energie-Engpass im Stoffwechsel zeigen (138):** Im Reiter „Energie“ die Kette **Umgebung → Aufnahme (Membran) → Umwandlung (Gärung) → ATP** mit Werten; begrenzendes Glied hervorgehoben mit kurzem Satz und Knopf zur passenden Struktur bzw. zum Upgrade. Bei den Verbrauchern den größten Anteil und mögliche Sparsamkeit zeigen.

## 2. Simulation

Nach den Änderungen `npm run sim` laufen lassen und prüfen, dass das Balancing aus v0.22.0 nicht kippt:
- Kampf lohnt sich weiterhin (Anteil der Nukleotide aus Beute an der DNA; Kampfkraft-Verlauf).
- Fremdgene: Menge pro Welle und Kostenkurven so, dass Kampf-Upgrades etwa im bisherigen Tempo kaufbar sind und die Fremdgene der spürbare zusätzliche Engpass sind, nicht der einzige.
- Biomasse-Verlauf ohne Wellen-Biomasse: Generation 1 bleibt die Referenz.
- Spezialisierungen: höchstens eine neue pro Rückkehr nach einer Pause.

Ergebnisse (vorher/nachher) im Balancing-Stand in GAME_DESIGN.md eintragen.

## 3. Abschluss

`npm run check` und `npm test` grün. `package.json` auf 0.23.0, CHANGELOG.md (inkl. Commit-Zeile für v0.22.0, falls dort noch „Tag lokal“ steht) und „Was ist neu“ in `src/ui/version.ts` (kurz, für Tobi verständlich). Punkte 131–138 in GAME_DESIGN.md abhaken und nach „Erledigt“ verschieben. Tag `v0.23.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen (Tag ebenfalls pushen).

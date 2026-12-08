# Aktueller Bauauftrag → v0.24.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**. Dort steht unter **„Feedback-Liste (offen)“** zu jedem Punkt die genaue Beschreibung mit Diagnose (Dateien, Funktionen, Zahlen). **Lies jeden Punkt dort nach, bevor du ihn umsetzt.** Dieser Auftrag fasst nur zusammen und legt die Reihenfolge fest.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` Werte und Inhalte, `tick.ts` Simulation pro Tick, `actions.ts` Käufe, Kosten und Vorschau, `state.ts` Spielstand, `save.ts` Speichern/Migration, `num.ts` Zahlenformat). Oberfläche in `src/ui` (`App.svelte`, `game.svelte.ts`, `log.ts`, `tabs/*`, `components/*`). Versionstexte „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check` (Typen), `npm test` (Tests), `npm run sim` (Balancing-Simulation, Ergebnisse im Abschnitt „Balancing-Stand“ in GAME_DESIGN.md), `npm run analyze -- datei.json` (Auswertung eines exportierten Spielprotokolls).
- **Spielstände:** Tobi spielt mit einem bestehenden Spielstand (neues Spiel seit v0.23.0). Nichts darf beim Laden abstürzen oder verloren gehen; falls nötig Migration in `save.ts`.
- **Aktueller Stand:** v0.23.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut. Punkt 130 (Stufe Eukaryot) ist **nicht** Teil dieses Auftrags.

## 1. Umfang: Punkte 139–145

1. **Upgrades-Filter (139):** Reihenfolge **Ertrag · Sparsamkeit · Spezial · Alle** („Alle“ ganz rechts). Standard ist **Ertrag**. Gesperrter Filter fällt auf Ertrag zurück. Antippen einer Strukturkarte **behält den gewählten Filter** (setzt ihn nicht mehr auf „Alle“).
2. **Vorschau mit Meilensteinen (140):** `impactOf` rechnet heute linear hoch und übersieht Meilenstein-Sprünge (z. B. Ribosom Nr. 25, Arbeit ×2). Neu: Vorschau berechnet den Zustand **nach** dem Kauf mit derselben Bedarfsrechnung wie `tick.ts` (gemeinsame Funktion herauslösen). Gilt für ×1/×10/Max und für Pfad-Upgrades. Optional kleines Meilenstein-Symbol in der Zeile, wenn der Kauf einen Meilenstein erreicht. Test: Vorschau = tatsächlicher Bedarf nach Kauf über eine Meilenstein-Grenze.
3. **Erste Welle gewinnbar (141):** Eine Jägerzelle ohne Upgrades verliert heute Welle 1 (20 LP / 2 Schaden gegen 30 LP / 1,5 Schaden; im Protokoll 9 Niederlagen in Folge). Nur den Einstieg abschwächen (z. B. Faktor auf Welle 1–3), nicht die Jägerzelle stärker machen. Eine nackte Zelle gewinnt Welle 1 sicher, auch mit ATP-Mangel im Kampf; Fremdgene aus Welle 1 reichen für ein erstes Kampf-Upgrade. Gleiche Prüfung für den Einstieg in Stufe 2. Test dazu.
4. **Fremdgene teurer (142):** Nach 4 h nur 4,1 k ausgegeben, 31,9 k auf Lager; Proteine bremsen fast allein. Kosten bzw. Kurven in `FREMD` so anpassen, dass Fremdgene und Proteine **etwa gleich oft** der Engpass sind, in allen Generationen, ohne dauerhaft wachsenden Vorrat. Achtung: Ertrag ×1,12 / Kosten ×1,38 war schon einmal zu hart (Welle 19–22 hängengeblieben). Zusammen mit Punkt 141 abstimmen.
5. **Energiekette zeigt den echten Engpass (143):** In `MetabolismTab.svelte` (`limit`) kommt der Gärungs-Hinweis heute vor der Engpass-Prüfung. Neu: Hervorgehoben (rot) wird immer das tatsächlich begrenzende Glied (Umgebung oder Aufnahme) mit Satz und Knöpfen zu Struktur/Upgrades. Umwandlung nur rot, wenn sonst nichts begrenzt. Gärung höchstens als neutraler Zusatzhinweis mit Vor- und Nachteil (z. B. „Alternative: Milchsäuregärung, Aufnahme ×1,2, aber Wachstum ×0,85“). Text „gerade knapp“ unter Umgebung an die tatsächliche Lage anpassen.
6. **Version und Momentaufnahmen im Protokoll (144):** Jeder `open`-Eintrag trägt die Spielversion (`v`), bei erkanntem Update ein Eintrag `update` (von → nach). Solange das Spiel offen ist, alle **5 Minuten** eine Momentaufnahme (`snap`). Protokollgröße im Blick behalten. `npm run analyze` soll Versionen und Updates anzeigen.
7. **Kampf-Hinweis Angriff/Verteidigung (145):** Im Kampf-Reiter für die aktuelle (bzw. wartende Boss-)Welle zeigen: „Gegner aufgelöst nach X s“ und „Deine Zellen halten Y s“, dazu ein Satz „Angriff bringt mehr“ / „Verteidigung bringt mehr“ / „ausgeglichen“. Passende Merkmale leicht hervorheben (Angriff: Geißel, Toxin, Lysozym; Verteidigung: Zellwand, Kapsel, Katalase). „Alle kaufen“ bleibt. Dieselbe Rechnung wie die Kampfsimulation (ATP-Mangel im Kampf, Gärungsweg, Gene).

## 2. Simulation

Nach den Änderungen `npm run sim` (auch `SIM_GENS=14`) laufen lassen:
- Fremdgene und Proteine bremsen die Kampf-Upgrades etwa gleich oft, über alle Generationen; kein stetig wachsender Fremdgen-Vorrat.
- Welle 1 fällt mit der ersten Jägerzelle; der weitere Kampfverlauf (Welle bei Generationswechsel, Kampfkraft-Kurve) bleibt etwa wie in v0.23.0.
- Asgard fällt weiterhin etwa in Generation 11–13.

Ergebnisse (vorher/nachher) im Balancing-Stand in GAME_DESIGN.md eintragen.

## 3. Abschluss

`npm run check` und `npm test` grün. `package.json` auf 0.24.0, CHANGELOG.md (Commit für v0.23.0 in der Tabelle nachtragen) und „Was ist neu“ in `src/ui/version.ts` (kurz, für Tobi verständlich). Punkte 139–145 in GAME_DESIGN.md abhaken und nach „Erledigt“ verschieben. Tag `v0.24.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen, **Tags mitpushen** (`git push origin --tags`; auf GitHub fehlen bisher alle Versions-Tags, bitte die vorhandenen lokalen Tags ebenfalls pushen).

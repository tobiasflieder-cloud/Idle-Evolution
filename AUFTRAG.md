# Bauauftrag v0.75.0: Mehr Wege für Biomasse, Aminosäuren und Proteine im Eukaryoten

Ausgangsstand ist `main` (v0.74.0). Lies `CLAUDE.md`, `GAME_DESIGN.md`, **Punkt 288** in `FEEDBACK.md` und `docs/design/eukaryot.md`.

## Hintergrund
Tobi wird im Eukaryoten am Ende von einem Dreiklang gebremst:
- **Biomasse** kauft fast alle Organellen, und mehr Biomasse kommt nur über das **Zytoplasma**.
- Ertrag und Spezial kosten **Proteine**. Proteine brauchen **Aminosäuren**, und die kommen ebenfalls über das Zytoplasma.
- Dazu kommen nur kleine Boni aus Enzymen und Labor.

Am Ende hängt also alles an zwei Organellen, dem Zytoplasma und dem rauen ER. Im Stammbaum 3 wirkt fast kein Gen direkt auf Biomasse, Aminosäuren oder Proteine. Tobi hat sich für die Vorschläge 1 und 2 aus Punkt 288 entschieden. Vorschlag 3 (flexiblere Kosten) wird vorerst **nicht** gebaut.

## 1. Weitere Organellen liefern Bausteine (Stufe 3, auch im Zellverbund für die Kernzellen)
Alle drei Wege sind biologisch belegt. Die Infotexte sollen die Biologie kurz erklären.
- **Mitochondrium → Aminosäuren:** Der Citratzyklus liefert die Vorstufen α-Ketoglutarat und Oxalacetat. Durch Transaminierung entstehen daraus Glutamat und Aspartat.
  - Ein Teil der Mitochondrien-Leistung (Atmung bzw. veratmeter Anteil) wird als Aminosäure-Bildung angerechnet.
  - Das wächst mit Cristae, Mitochondrialer Teilung und den Transaminasen im Labor.
- **Lysosomen → Aminosäuren (Autophagie):** Lysosomen bauen alte und fehlgefaltete Proteine wieder zu Aminosäuren ab.
  - Das wächst mit Anzahl und Pfad der Lysosomen und mit den Hydrolasen.
  - Es kommt **zur Verdauungs-Beute dazu** und ersetzt sie nicht.
- **Glattes ER → Biomasse:** Das glatte ER baut Membranlipide, und die Zelle braucht sie zum Wachsen. Ein Teil seiner Lipid-Leistung zählt zusätzlich als Biomasse.
- In der Kachel und in der Upgrade-Tabelle zeigen alle drei Organellen den neuen Beitrag (`ui/structInfo.ts`). In der Aufschlüsselung von Biomasse und Aminosäuren tauchen sie als eigene Quellen auf.

## 2. Neue Gene im Stammbaum 3 für den Dreiklang
Die Gene folgen dem Muster der vorhandenen Gene: viele Stufen, steigende Preise, passende Eltern. Es dürfen keine Namen doppelt vorkommen.

| Gen | Wirkung | Biologie |
|---|---|---|
| **eIF4E** | Proteine | Der Translationsstart-Faktor bindet die Kappe der mRNA und holt das Ribosom heran. |
| **S6-Kinase** | Leistung der Ribosomen | Ein Ziel von mTOR, treibt die Translation an. Eltern: TOR/Raptor aus Stufe 2, falls sinnvoll. |
| **Nukleolus / rDNA-Wiederholungen** | mehr bzw. günstigere Ribosomen | Viele Kopien der rRNA-Gene im Kernkörperchen. |
| **Glutamin-Synthetase** | Aminosäuren | Bindet Ammonium an Glutamat. Glutamin liefert Stickstoff für viele weitere Aminosäuren. |
| **Proteasom** | Aminosäuren zurück | Baut markierte, fehlgefaltete Proteine ab. Passt zur Qualitätskontrolle. |
| **ATG-Gene (Autophagie)** | Stärke der Lysosomen-Autophagie aus 1 | Bilden die Doppelmembran, die Zellbestandteile umschließt und zu den Lysosomen bringt. |
| **Cyclin D** | Biomasse | Gibt das Signal zum Wachsen in der G1-Phase. Eltern: Cycline/CDK. |

- Ordne die Gene sinnvoll in die bestehenden Zweige ein. Es gibt **keine** Generations-Tore (Punkt 274a), die Reihenfolge ergibt sich über die Preise.
- Weitere kleine Gene nach dem Muster „pro X“ sind erlaubt, wenn sie zum Dreiklang passen.

## 3. Balancing
- **Ziel:** Der Dreiklang soll sich auf mehr Organellen und Gene verteilen. Der Ausbau von Mitochondrium, Lysosomen und glattem ER lohnt sich spürbar für Biomasse und Aminosäuren, ohne dass etwas durchrauscht.
- **Werte in der Simulation (Profile `ziel`, `dna`, `viel`), jeweils vorher und nachher:**
  - Anteil der Biomasse und der Aminosäuren aus jeder Quelle
  - Anteil der Zeit mit Aminosäure-Mangel. Er soll das Ergebnis von v0.74.0 nicht verschlechtern und eher verbessern.
  - Tagesziele aller Stufen
- Die Proteine dürfen nicht überlaufen, und Energie muss ein Thema bleiben (Punkt 279).
- Den Stand in `docs/design/balancing.md` ersetzen, den alten nach `docs/archiv/balancing-verlauf.md` verschieben.

## Abschluss
- **Tests:** Die drei neuen Quellen tragen bei. Die neuen Gene wirken. Alte Spielstände laden.
- `npm run check` und `npm test` müssen grün sein.
- Version **0.75.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. Den Text für „Was ist neu“ kurz und auf Deutsch halten.
- Punkt 288 (Teile 1 und 2) mit ✅ nach `docs/archiv/erledigt.md` verschieben. Teil 3 bleibt in `FEEDBACK.md` offen. `docs/design/eukaryot.md` nachziehen.
- `AUFTRAG.md` löschen.
- **Den Stand auf `main` bringen**, nach Rückfrage bei Tobi.

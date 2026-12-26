# Bauauftrag v0.69.0: Zellverbund, Schritt 1 von 3 (Grundgerüst)

Ausgangsstand ist `main` (v0.68.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, dann **vollständig `docs/design/zellverbund.md`**. Dort ist die Stufe mit Tobi fertig geplant, alle Punkte sind entschieden. Lies auch `docs/design/eukaryot.md`, Abschnitt „Umsetzung Stufe Eukaryot“, als Muster dafür, wie eine neue Stufe bisher eingebaut wurde (Übergang, Preis-Maßstab, Stammbaum, Kampf).

## Aufteilung in drei Aufträge
1. **Dieser Auftrag:** Stufe 4 als Grundgerüst, Übergang, Verbund-Reiter mit Zentralverbund und Zelltypen, Ressource cAMP, Stammbaum 4 (Wurzel und Signal-Zweig).
2. **Nächster Auftrag:** Reichweite, Wanderzellen, Fruchtkörper, „Sporen keimen“, Lebensräume, Stammbaum-Zweige Wanderung und Fruchtkörper.
3. **Danach:** Kampf mit Schutzzellen, Gegner und Bosse, Abwehr- und Erbgut-Zweig, Balancing der ganzen Stufe.

**Wichtig:** Bis Schritt 3 fertig ist, darf die Stufe im echten Spiel **nicht erreichbar** sein. Das Gen bleibt so lange als „kommt bald“ gesperrt wie heute (`soon: true`). Zum Testen gibt es einen Weg in den Tests oder eine Entwickler-Option, aber keinen Knopf für Spieler.

## 1. Stufe 4 und Übergang
- `Stage` wird um 4 erweitert (`core/data/structures.ts`). Prüfe alle Stellen, die nach Stufe unterscheiden (`stageOf`, Maßstäbe, Wellen, Reiter, Texte, Generations-Reiter), und ergänze dort Stufe 4.
- **Übergang:** Das heutige Platzhalter-Gen `zellverbund` (Stammbaum 3, Tor Mimivirus) wird zum Gen **csaA** (Contact site A, Haftprotein von *Dictyostelium*). Es ist die Wurzel von Stammbaum 4 und löst `evolve4()` aus, nach dem Muster von `evolve3()`: Stufe 4 dauerhaft. DNA, Genomgröße und Genom-Strang, alle Gene, Mitochondrium, Endosymbionten, Labor und Einstellungen bleiben erhalten. Anzahlen und Vorräte fallen auf 0.
- **Preis-Maßstab** `STAGE4` nach dem Muster von `STAGE3` (Preise, DNA-Faktor, ATP-Bedarf). Startwerte schätzen, das genaue Balancing folgt in Schritt 3.
- Willkommens-Bildschirm „Zellverbund“ wie beim Eukaryoten (v0.66.0). Was erst in den nächsten Schritten kommt (Reichweite, Fruchtkörper, Kampf), steht dort als „kommt bald“.

## 2. Verbund-Reiter
- In Stufe 4 heißt der Reiter „Zelle“ **„Verbund“** und hat drei Unterreiter: **Kern · Zelltypen · Upgrades**.
- **Kern = Zentralverbund:** die Kernzellen. Sie machen, was die heutige Zelle macht: Ribosomen, Membran, Mitochondrium und so weiter, mit denselben Strukturen, Pfaden und Meilensteinen wie in Stufe 3, nur mit eukaryotisch-mehrzelligen Texten, wo es passt. Ein Ausbau gilt für alle Kernzellen. Der Zentralverbund liefert die Grundproduktion.
- **Zelltypen:** eine **kompakte Liste** zum Kaufen, darüber ein **kleines Kolonie-Bild**. Das Bild lässt sich einklappen, denn Tobi prüft beim Spielen, ob es ihn stört. Entwurf: Leinwand-Link in `zellverbund.md`.
- Die Zellansicht zeigt in Stufe 4 statt einer Zelle eine kleine Kolonie: mehrere amöboide Zellen, die Zelltypen farblich unterschieden.

## 3. Zelltypen (entschieden, siehe `zellverbund.md`)
In diesem Auftrag kommen vier der sechs Typen. **Wanderzellen** folgen in Schritt 2, **Schutzzellen** in Schritt 3. Für beide gibt es schon einen Platz in der Liste mit „kommt bald“.
- **Fresszellen:** Biomasse (Phagozytose)
- **Energiezellen:** ATP, voller Mitochondrien
- **Speicherzellen:** Lipide, puffern Mangelphasen
- **Signalzellen:** cAMP, sie sind die Taktgeber der cAMP-Pulse

Regeln:
- **Anzahl:** Zellteilung kostet **Biomasse** und bringt eine weitere Zelle des Typs.
- **Typ-Stufe:** kostet **cAMP** und gilt für alle Zellen des Typs.
- Keine eigenen Upgrade-Pfade je Typ, damit es übersichtlich bleibt.
- „Alle +1“ für die Zelltypen. Auto-Kauf wie bei den Strukturen, falls er ohne großen Aufwand möglich ist, sonst später.
- Die Produktion eines Typs ist ungefähr Anzahl × Stufen-Faktor × globale Boni. Sie läuft automatisch und idle-freundlich.
- Infotexte mit kurzer Biologie zu jedem Typ.

## 4. Ressource cAMP
- **cAMP** (zyklisches AMP) ist eine neue Ressource. Signalzellen bilden es, die Kernzellen etwas als Grundmenge.
- Damit werden die Stufen der Zelltypen bezahlt.
- Anzeige in der Kopfleiste nach den Regeln aus `docs/design/optik.md`, mit eigenem Piktogramm und eigener Farbe.
- Infotext: Hungernde *Dictyostelium*-Amöben senden cAMP in Pulsen aus. Nachbarn antworten, leiten das Signal weiter und wandern zur Quelle. So sammeln sich bis zu 100.000 Zellen.

## 5. Stammbaum 4: Wurzel und Signal-Zweig
- Ein neuer Stammbaum 4 mit eigenem Kostenmaßstab. Die Wurzel ist **csaA** (siehe 1).
- In diesem Auftrag kommt der Zweig **Signale**:
  - **acaA** (Adenylatcyclase): mehr cAMP
  - **carA** (cAMP-Rezeptor): Stufen der Zelltypen günstiger
  - **pdsA** (Phosphodiesterase): baut cAMP ab, dadurch entstehen cAMP-Wellen; Bonus auf alle Zelltypen
- Die übrigen Zweige (Wanderung, Fruchtkörper, Abwehr, Erbgut) folgen in Schritt 2 und 3. Sie sind im Baum schon als verdeckte Plätze „kommt bald“ zu sehen.

## Abschluss
- Tests:
  - `evolve4()` behält, was bleiben soll, und setzt den Rest zurück.
  - Zelltypen: Zellteilung kostet Biomasse, Stufen kosten cAMP.
  - cAMP-Bildung.
  - Die Gene des Signal-Zweigs wirken.
  - Die Stufe ist für Spieler nicht erreichbar, solange `soon` gesetzt ist.
  - Alte Spielstände laden ohne Fehler.
- `npm run check` und `npm test` sind grün.
- Eine erste Probe-Simulation der Stufe 4, nur grob: Die Produktion steigt, cAMP reicht für die ersten Stufen, und es gibt keine Fehler. Das Balancing folgt in Schritt 3.
- Version **0.69.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. Für Tobi in „Was ist neu“ nur kurz: Der Zellverbund ist im Bau, Teil 1 von 3. Er sieht davon noch nichts.
- `docs/design/zellverbund.md` um einen Abschnitt „Umsetzung (v0.69.0)“ ergänzen. `GAME_DESIGN.md` und den Fahrplan nachziehen.
- Diese Datei `AUFTRAG.md` löschen.
- Den Stand auf `main` bringen, nach Rückfrage bei Tobi wie in `CLAUDE.md`.

# Änderungsprotokoll

Die Versionsnummer steht in `package.json` und wird bei jedem Bauauftrag hochgezählt. Die Texte für „Was ist neu“ im Spiel stehen in `src/ui/version.ts`.

**Zu einer älteren Version zurück:** Jede Version ist ein Git-Tag (`v0.11.0`, `v0.12.0`, …). Falls ein Tag auf GitHub fehlt, steht hier der Commit:

| Version | Commit |
|---|---|
| v0.11.0 | `1eb5dad` |
| v0.12.0 | `19b7f88` |
| v0.13.0 | `ca467a5` |
| v0.14.0 | `c21e405` |
| v0.15.0 | `3b688bf` |
| v0.16.0 | `98dbd31` |
| v0.17.0 | `f45a41e` |
| v0.18.0 | `1df3da9` |
| v0.19.0 | `ffbec3d` |
| v0.20.0 | `4861d96` |
| v0.21.0 | `ed50d16` |
| v0.22.0 | `89ec5cc` |
| v0.23.0 | `5588d29` |
| v0.24.0 | `63a934c` |
| v0.25.0 | `3c20a49` |
| v0.26.0 | `349c77d` |
| v0.27.0 | `f112e27` |
| v0.28.0 | `581cc9f` |
| v0.29.0 | `6de59d1` |
| v0.30.0 | `96c3d89` |
| v0.31.0 | `5cc6a48` |
| v0.32.0 | `28b7337` |
| v0.33.0 | `2239e05` |
| v0.34.0 | `7e99f42` |
| v0.35.0 | `5b3ed1b` |
| v0.36.0 | `3192e3c` |
| v0.37.0 | `4523341` |
| v0.38.0 | `abda601` |
| v0.39.0 | `6947c0f` |
| v0.40.0 | `3f1f2c8` |
| v0.41.0 | `f517d41` |
| v0.42.0 | `246fc55` |
| v0.43.0 | `651845d` |
| v0.44.0 | `e1b0f4d` |
| v0.45.0 | `a3f9244` |
| v0.46.0 | `006574d` |
| v0.47.0 | `de436be` |
| v0.48.0 | `8d5ada8` |
| v0.49.0 | `002afca` |
| v0.50.0 | `58db5f0` |
| v0.51.0 | `7470441` |
| v0.52.0 | `5c9bb3d` |
| v0.53.0 | `bc772fa` |
| v0.54.0 | `2380ad0` |
| v0.55.0 | `278998b` |
| v0.56.0 | `98b76bf` |
| v0.56.1 | `4a45bcd` |
| v0.57.0 | `0fed90e` |
| v0.58.0 | `3a2e846` |
| v0.59.0 | `0b73a93` |
| v0.60.0 | `f6cf607` |
| v0.61.0 | `17909d7` |
| v0.61.1 | `8b73b12` |
| v0.62.0 | `78ec39a` |
| v0.63.0 | `77e344a` |
| v0.63.1 | `7bea18f` |
| v0.64.0 | `f843dae` |
| v0.65.0 | `1a3fa32` |
| v0.66.0 | `6d88c77` |
| v0.67.0 | `c4bdf17` |
| v0.68.0 | `ff8ecac` |
| v0.69.0 | `b90877d` |
| v0.70.0 | `0836fd3` |
| v0.71.0 | `938bc64` |
| v0.72.0 | `c30082d` |
| v0.73.0 | `7741322` |
| v0.74.0 | `4328997` |
| v0.75.0 | `d7d019e` |
| v0.75.1 | `bfce9c5` |
| v0.76.0 | `e4f87cd` |
| v0.77.0 | `a3da37b` |
| v0.78.0 | `8ebff30` |
| v0.78.1 | `71316bb` |
| v0.78.2 | `1efef39` |

## v0.78.2 – Größere Zahlen, ruhigere Farben, kurze DNA-Rechnung (Punkt 304)
- **Kopfleiste:** Zahnrad in der Zeile mit dem Energiebalken, dadurch breitere Kästchen und größere Zahlen.
- **Stoffwechsel:** Fläche der Kästchen 24 % → 16 %, Überschriften etwas aufgehellt.
- **DNA-Rechnung:** nur Biomasse, gesamter Multiplikator (`dnaBreakdown().mult`) und Summe; die Faktoren klappen auf.

## v0.78.1 – Kopfleiste und Stoffwechsel-Kästchen repariert (Punkt 303)
- **Kopfleiste:** Piktogramm wieder vorn links in Ressourcenfarbe, kein Wasserzeichen. Einheit so groß wie die Zahl. Alle Werte bleiben gleich groß und weiß, dafür insgesamt etwas kleiner; Abstände und Zahnrad schmaler.
- **Stoffwechsel:** Kästchen mit 24 % Fläche und 85 % Rahmen, Überschrift in Ressourcenfarbe. Auswahl, Engpass und nächste Grenze deutlicher.

## v0.78.0 – Labor bis Stufe 200, zwei Kampf-Ausbauten, ruhigere Farben (Punkte 299–302)
- **Labor (302):** Ausbauten mit vielen Stufen enden weiter bei 100. Das neue Gen **Enzym-Kondensate** (Stammbaum 3) hebt die Grenze auf 200, mit voller Wirkung, denselben Sprüngen und Preisen (`LAB_CAP`, `upMax`). Tempo und Ertrag wirken halb so stark (+1 % je Stufe, ×1,1 alle 25), Aufträge dauern ×1,5, NAD⁺, FAD und Coenzym A geben 3 statt 2.
- **Kampf-Ausbauten:** NADPH-Oxidase (Schaden) und Myeloperoxidase (gegen zähe Gegner, `WaveDef.tough`), ab dem Eukaryoten mit der V-ATPase.
- **Ausgleich im Eukaryoten:** Wellen flacher (`STAGE3_WAVE.steep` 2,4 → 2), *csaA* kostet 1,1 statt 1,5 Mio. × G3. Der Eukaryot dauert trotzdem 4–6 Tage länger, weil die Labor-Boni später kommen.
- **Genom-Strang (299):** Bonus und kurzer Meilenstein-Name unter jedem Abschnitt, Fenster beim Antippen, Zeile „Je Abschnitt“.
- **Anzeige (300):** Zahlen in Schriftfarbe statt Ressourcenfarbe, in der Kopfleiste alle gleich groß.
- **Kacheln (301):** alle Wirkungen als Marken (`mainEffect`, `FX`, `FxMark.svelte`), Mangel kurz darunter statt an ihrer Stelle.
- **Text:** Die Kurzbeschreibung des Zellkerns nannte noch Biomasse, er wirkt aber nur auf die DNA.
- **Simulation:** Der Bot kennt die neue Grenze und kauft die Kampf-Ausbauten.

## v0.77.0 – Spieldauer-Übersicht, ruhigere Anzeige, alte Stammbäume im Bot (Punkte 294–298)
- **Chronik:** Zeitleiste mit Dauer und Generationen je Stufe und der Gesamtspielzeit. Neues Feld `prestige.steps`, alte Spielstände werden aus der Chronik zurückgerechnet.
- **Kampf:** Merkmale und Kampf-Enzyme als Gruppe mit einem Feld „Alle +1“. Tippen kauft, gedrückt halten erklärt.
- **Labor:** Synthese-Baum vor der Erfahrung, „Alle bezahlbaren +1“ und Sortierung.
- **Listen:** Stufe als Marke mit Balken bis zum nächsten Meilenstein oder Knick, Preise groß in der Farbe der Ressource, Sortierung nach Kosten (gespeichert).
- **Zahlenformat:** überall drei gültige Stellen, Leerzeichen vor der Einheit. `compact` entfällt.
- **Simulation:** Gen-Käufe des Bots vereinheitlicht (`simShop.ts`), Schalter `SIM_OLDCOMBAT=0/1`.
- **Balancing:** Schaden- und LP-Gene früherer Stammbäume zählen ab Stufe 3 im Kampf halb (`OLD_COMBAT`), der Stammbaum zeigt die halbe Wirkung an. Dafür sind die Wellen im Eukaryoten und im Zellverbund leichter (`steep` 3 → 2,4, `offset` 97 → 76). Die Tagesziele halten jetzt mit und ohne alte Kampf-Gene.
- **Code:** `core/timeline.ts`, `ui/goals.ts`, `ui/longPress.ts`, Bausteine `BuyGroup`, `GroupRow`, `ListTop`, `SortBtn`, `LevelMark`, `GoalBar`, `StageTimeline`, `StageCell`. `BulkRow` entfällt.

## v0.76.0 – Kampf und Labor ruhiger, Sparsamkeit sichtbar, Maternale Enzyme, Meilensteine bis 1000 (Punkte 290–293)
- **Kampf-Reiter:** fester Kopf vergleicht mit der aktuellen Welle, der wartende Boss ist eine Zeile, Beute steht als Marken. Fremdgene und Beutereste öffnen kleine Fenster (Abbau-Schalter, Umwandlung). Boss-, Prognose- und Beute-Karten entfallen, das Kampfbild gibt es auf Wunsch. Merkmale, Enzyme, Fressen und Symbionten als kurze Zeilen, eine Empfehlung je Liste.
- **Labor:** Ausbau und Wirkung als ruhige Liste mit Gesamtwirkung und Zuwachs je Stufe, Erklärung per Tipp auf den Namen.
- **Sparsamkeit:** Die nächste Stufe zeigt die Änderung am gesamten ATP-Bedarf, im langen Druck und in der Info zur Struktur.
- **Gen Maternale Enzyme** (Stammbaum 3): +2 Start-Stufen je Gen-Stufe in allen Stoffwechsel-Upgrades und der Amylase, höchstens bis zur Knickstufe.
- **Meilensteine bis 1000** für Chaperone, Golgi, Lysosomen, glattes ER, Fettsäure-Transporter und Globine.
- **Code:** `ui/fightInfo.ts`, `ui/labInfo.ts`, Bausteine `QuietRow`, `BuyBtn`, `BulkRow`, `Price`, `EcoGain`. Einstellung `fightPic` ersetzt `fightMore`.

## v0.75.1 – Stoffwechsel: Produktion in farbigen Kästchen (Punkt 289)
- **Ausbauten im Stoffwechsel-Reiter:** Cristae, Anabolismus, Aminosäure-Transporter, Nukleotidsynthese, Qualitätskontrolle, Lipidtröpfchen und Glykogenspeicher zeigen ihre jetzige Menge pro Sekunde in farbigen Kästchen, Faktoren und Kosten klein darunter (`src/ui/metaInfo.ts`).
- **Cristae** zeigen ATP der Atmung schon ohne Ausbau und ab dem Eukaryoten die Aminosäuren des Mitochondriums.
- **Korrektur:** Die Nukleotidsynthese zeigt, was im Vorrat ankommt (`live.nucSynth`, mit Labor und Boni). Vorher stand dort die Zahl der verbrauchten Aminosäuren, und der Rest zählte fälschlich als Beute.

## v0.75.0 – Mehr Wege für Biomasse, Aminosäuren und Proteine im Eukaryoten (Punkt 288, Teile 1 und 2)
- **Drei neue Quellen ab Stufe 3:** Das Mitochondrium (Citratzyklus) und die Lysosomen (Autophagie) bilden Aminosäuren, das glatte ER liefert Membranlipide als Biomasse. Jede Quelle ist ein Anteil der Bildung im Zytoplasma, der mit der eigenen Organelle wächst (`SOURCE`). Der feste Autophagie-Faktor ×1,25 aus v0.74.0 entfällt dafür.
- **Sieben neue Gene im Stammbaum 3:** eIF4E, rDNA-Kopien, S6-Kinase, Glutamin-Synthetase, ATG-Gene, Proteasom, Cyclin D. Calmodulin, Peroxine und *csaA* sind im Baum etwas verschoben.
- **Anzeige:** Beiträge auf Kachel, in der Upgrade-Tabelle, bei den Cristae und in der Aufschlüsselung der Ressourcen. Das Zytoplasma zeigt nur noch, was es selbst bildet.
- **Auto-Kauf** kauft den Ribosomen-Ertrag erst ab dem 1,35-Fachen der Leistung an Aminosäuren (vorher 1,2).
- **Zellverbund teurer:** Preise für Biomasse ×3, für Proteine und Enzyme ×4, damit die Stufe wieder gut 3 Wochen dauert.
- **Simulation:** misst die Anteile der Quellen je Stufe.

## v0.74.0 – Aminosäuren nachjustiert, Kosten in der Tabelle, Kampfkraft größer (Punkte 286, 287)

- **Aminosäure-Mangel (286):** Hauptursache war der Auto-Kauf. Er pausierte neue Ribosomen bei Mangel, kaufte ihren Ertrag (×1,45 je Stufe) aber weiter. Jetzt wartet auch der Ertrag, bis die Zelle mindestens 1,2-mal so viele Aminosäuren bekommt, wie die Ribosomen schaffen, oder solange *trpL* die Bildung noch nachzieht (`riboEffIdle`). Das gilt auch für „Alle bezahlbaren +1“ und „Nur Ertrag +1“. Einzeln bleibt die Stufe kaufbar, mit Hinweis.
- **Autophagie:** ab dem Eukaryoten Aminosäure-Bildung ×1,25 (`STAGE3.amino`), auch im Zellverbund.
- **Upgrade-Tabelle (287):** unter jeder Stufe klein der Preis der nächsten Stufe mit Piktogramm, kurz formatiert (`compact`).
- **Kampfanzeige (287):** eigene Zeile mit großer Kampfkraft „Du“ gegen „Gegner“ bzw. „Boss“, rot, wenn er stärker ist, sonst grün, dazwischen das Verhältnis (`fmtTimes`). Schaden steht kleiner darunter.
- **Simulation:** misst den Aminosäure-Mangel je Generation und Stufe. Der Bot kauft im Eukaryoten und im Verbund keinen Ribosomen-Ertrag mehr, der nichts bringt.

## v0.73.0 – Energie, Kampf und Verdauung im Eukaryoten, Genom-Strang füllt sich, weniger Scrollen (Punkte 279, 283, 284, 285)
- **Erhaltungsbedarf (`UPKEEP`, Posten „Erhaltung“):** nur Stufe 3, wächst mit der Zahl der Organellen. Mehr Membranen entlasten voll, Ertrag, Cristae und Globine zum Teil.
- **Kampfdauer (`FIGHT_TIME`, `fightPace`):** ab Stufe 3 läuft der Kampf für beide Seiten langsamer. Sieg und Niederlage bleiben gleich, Stufe 1 und 2 unverändert.
- **Verdauung (`DIGEST`, `digest`):** Verschlungene Gegner geben Biomasse, Aminosäuren und Nukleotide, mehr mit Lysosomen, Hydrolasen und Phagozytose.
- **Kosten statt Sperren:** Phagozytose und Hydrolasen mit Knickstufe (25 bzw. 15) statt Maximum. Fremdgen-Preis der Phagozytose ×1,6 statt ×1,3 je Stufe, dazu höhere Grundpreise für Phagozytose (Stufe 3) und Hydrolasen.
- **Globine:** +0,25 ATP-Faktor je Meilenstein statt Logarithmus, drei neue Meilensteine (150, 200, 250). Schaden giftiger Gegner ×0,85 je Meilenstein (`toxic` an Pseudomonaden und Legionellen).
- **Genom-Strang:** `strandPos` ist der Füllstand; Farbe und Vorschau als eigene Ebenen.
- **Oberfläche:** Strukturen als Kacheln, Upgrades als Tabelle (`UpgradesView.svelte`), feste Kampfanzeige mit Unterreitern. „Alle bezahlbaren +1“ in `core/actions/bulk.ts` (`buyAffordable`). Texte zur Wirkung der Strukturen liegen jetzt in `ui/structInfo.ts`. Der Filter der Upgrades entfällt.
- **Spielstand:** neu `run.battle.meal`, `eaten`, `ate` und `settings.fightMore`; Standardwerte genügen, keine Migration.
- **Tests:** `src/core/tests/v073-energie-kampf-tabelle.test.ts`.

## v0.72.0 – Kampf und DNA im Eukaryoten, Genom-Vorschau (Punkte 280, 281, 282)
- **Wellen Stufe 3 (`STAGE3_WAVE`):** zwischen Welle 5 und 20 je Welle 3 Stufen zusätzlich (`steep`), danach wie vorher. Welle 1–5 unverändert. Wimpertierchen Stärke 3,2 → 1,5, Mimivirus 32 → 60. Fremdgene wachsen mit der Stärke mit.
- **Tore (`gateWave`):** Wellen-Tore verlangen im Eukaryoten höchstens Welle 10 (Stoffwechsel-Enzyme ab Stufe 20 standen auf Welle 25).
- **DNA:** Gentransfer der Endosymbionten, +6 % DNA beim Wechsel je Stufe (`SYMB_DNA`), eigene Zeile in der Aufschlüsselung und im Bereich „Endosymbionten“.
- **Stammbaum 3 billiger (T DNA):** Virus-Elemente 8 → 4, Metabolon 12 → 6, Cycline/CDK 12 → 8, Kinetochor 15 → 8.
- **Zellverbund:** Faktor „Genom der Kernzellen“ (`STAGE4.dna`) 25.000 → 13.000. Der Gentransfer bringt beim Eintritt etwa ×2 mit, die Stufe wäre sonst zu kurz.
- **Genom-Strang:** Vorschau des nächsten Wechsels (`genomePreview`), pulsiert als eigene Ebene, damit der Strang nicht ständig neu gezeichnet wird.
- **Spielstand:** keine neuen Felder, keine Migration.
- **Tests:** `src/core/tests/v072-kampf-dna-genom.test.ts`.

## v0.71.0 – Zellverbund, Schritt 3 von 3: Kampf, Abwehr, Erbgut, Balancing, Freigabe
**Der Zellverbund ist spielbar:** *csaA* ist nach dem Mimivirus für 150 T DNA kaufbar (geplant waren 300 T).
- **Kampf:** Schutzzellen sind die neuen Jägerzellen (Anzahl mit Biomasse, Stufe mit cAMP). Vier Gegnertypen, die mit den Lebensräumen dazukommen. Bosse alle 5 Wellen, Zwischenboss *Myxococcus*-Fruchtkörper (20), Finale *Dictyostelium caveatum* (40), beide mit Porträt. Neue Figuren in der Arena.
- **Stammbaum 4:** Abwehr (*TirA*, DNA-Fallen, *TgrB/TgrC*, NOX-Enzyme), Erbgut (Parasexueller Zyklus, *Countin*, Kooperation, Makrozyste), dazu *fAR1* und *RegA*.
- **ATP:** Zelltypen verbrauchen Energie (`CELL_ATP`). Der Kern wird zuerst versorgt, eine neue Zelle bremst den Lauf also nie.
- **Balancing:** Maßstab der Stufe, Wellen (`STAGE4_WAVE`), Schwellen der Lebensräume (5 cm², 25 cm², 2 dm²), Startzellen (hoch 0,65, zählen nicht in den Preis). Ergebnis in `docs/design/balancing.md`.
- **Freigabe:** Generations-Reiter Stufe 3 „Schritt zum Zellverbund“, Stufe 4 „Schwarm: bald“. Nichts heißt im Verbund mehr „kommt bald“.
- **Anzeige:** Energie-Empfehlung kennt Energiezellen; große Zahlen an festen Plätzen gekürzt.
- **Spielstand:** neu `prestige.myxo`, `prestige.caveatum`, `settings.seenMyxo`, `settings.seenCaveatum`, `run.cells[].seed`; Standardwerte genügen, keine Migration.
- **Tests:** `src/core/tests/v071-kampf-verbund.test.ts`.

## v0.70.0 – Zellverbund, Schritt 2 von 3: Reichweite, Fruchtkörper, Lebensräume
**Im Spiel noch nicht erreichbar:** *csaA* bleibt `soon: true`, bis Schritt 3 fertig ist. In den Stufen 1 bis 3 ändert sich nichts.
- **Reichweite:** neue Ressource, besiedelte Fläche (µm² bis m²). Mehr Fläche heißt mehr erreichbare Glukose (hoch 0,2). In der Leiste statt der Lipide, die in die Übersicht wandern.
- **Wanderzellen:** fünfter Zelltyp, bringt laufend Fläche.
- **Fruchtkörper:** kostet Biomasse und cAMP, dauert 30 min (mit *Zellulose-Stiel* kürzer), läuft offline weiter, immer nur einer. Bringt einen Sprung Reichweite; die Zellen bleiben erhalten.
- **„Sporen keimen“:** So heißt der Generationswechsel in Stufe 4. Der beste Fruchtkörper gibt Startzellen (Wurzel der Sporenzahl) und 25 % seiner Fläche mit. Vorschau im Generations-Reiter, Eintrag in der Chronik.
- **Lebensräume:** Bodenkrümel, Laubstreu, Waldboden, Tierkot, Baumstumpf, Waldlichtung mit festen Boni; Liste im Verbund-Reiter, Fenster beim ersten Erreichen.
- **Stammbaum 4:** Zweige Wanderung (Chemotaxis, Phototaxis, Schleimscheide) und Fruchtkörper (DIF-1, Zellulose-Stiel, Sporenhülle).
- **Kolonie-Bild:** Wanderzellen mit Scheinfüßchen, wachsender Fruchtkörper.
- **Spielstand:** neu `run.reach`, `run.fruit`, `run.fruits`, `run.bestFruit`, `prestige.habitat`, `prestige.habSeen`; Standardwerte genügen, keine Migration.
- **Tests:** `src/core/tests/v070-reichweite.test.ts`. Probe-Simulation in `docs/design/zellverbund.md`.

## v0.69.0 – Zellverbund, Schritt 1 von 3: Grundgerüst
**Im Spiel noch nicht erreichbar:** *csaA* bleibt `soon: true`, bis Schritt 3 fertig ist.
- **Stufe 4:** `Stage` 4, `STAGE4`-Maßstab, `evolve4()`. Das Platzhalter-Gen `zellverbund` heißt jetzt *csaA*. Es bleiben DNA, Genom, Gene, Mitochondrium, Endosymbionten, Labor und Einstellungen.
- **Verbund-Reiter:** Kern · Zelltypen · Upgrades, Kolonie statt einzelner Zelle, einklappbares Kolonie-Bild, Willkommens-Fenster.
- **Zelltypen:** Fress-, Energie-, Speicher- und Signalzellen. Zellteilung kostet Biomasse, Typ-Stufen kosten cAMP. „Alle +1“ und Auto-Kauf. Wander- und Schutzzellen „kommt bald“.
- **cAMP:** neue Ressource in Leiste und Übersicht (Stufe 4 zeigt Biomasse, Proteine, Lipide, cAMP).
- **Stammbaum 4:** Zweig Signale mit *acaA*, *carA*, *pdsA*; übrige Zweige als verdeckte Plätze.
- **Leiste (alle Stufen):** Zahlen in e-Schreibweise mit einer Nachkommastelle und etwas kleiner, damit sie bei 360 px nicht abgeschnitten sind.
- **Spielstand:** neu `run.cells`, `run.camp`, `settings.seenVerbund`, `settings.colony`; Standardwerte genügen, keine Migration.
- **Tests:** `src/core/tests/v069-zellverbund.test.ts`. Probe-Simulation: `SIM_VERBUND=1`, Ergebnis in `docs/design/zellverbund.md`.

## v0.68.0 – Cofaktor-Leiste, Energie-Hebel, Sparsamkeit (Punkte 275–278)
- **Labor (275):** Cofaktor-Vorräte als Raster mit 4 Spalten, Zahl rechtsbündig.
- **Energie-Hebel (276):** Cristae ×1,2 → ×1,5, Amylase ×1,1 → ×1,25, Bindeproteine ×1,12 → ×1,2 je Stufe. Transporter-Affinität: Preis je Stufe ×1,9 → ×2,0, mit dem Mitochondrium ×2,2 (`eff.ratioMito`).
- **Ausgleich:** ATP-Bedarf ab dem Mitochondrium höher (`STAGE2.atpMito` 7 → 14, `STAGE3.atp` 350 → 1000), Kernhülle 20 → 25 M DNA.
- **Sparsamkeit (278):** Knick bei Stufe 6 statt Maximum, danach ×0,95 je Stufe, Preis zusätzlich ×1,5, Untergrenze ×0,15 (Stufe 24). Zahlen in `ECO` (`core/data/structures.ts`).
- **Endosymbionten (277):** geprüft, keine Änderung nötig. Alle drei Bosse fallen in jeder Eukaryot-Generation.
- **Tests:** `src/core/tests/v068-energie-hebel.test.ts`. Balancing: `docs/design/balancing.md`.

## v0.67.0 – Genom-Strang, Meilensteine, Replikation (Punkte 271, 272, 273)
- **Genom-Strang (271):** Der Genom-Bonus steigt in Abschnitten (ab 100 kbp je Verdopplung einer), Wert in der Mitte des Abschnitts. Dazu +1 % DNA je Abschnitt, addiert (Faktor „Genomgröße“). Eigener Bereich im Evolution-Reiter: `GenomeStrand.svelte`.
- **Meilensteine (272):** Grundstock (Abschnitt 8), Gene im Paket (15), Auto-Kauf für Merkmale (34), fünfter Laborplatz (37), neue Labor-Ausbauten (40, 42, 43, 44). Fenster „Neu freigeschaltet“. Daten in `core/data/genome.ts`, Logik in `core/genome.ts`.
- **Labor:** Pyruvat-Dehydrogenase-Komplex, Acyl-Carrier-Protein, Myoglobin, Succinat-Dehydrogenase, Serin-Hydroxymethyltransferase: +1 % je Stufe auf zwei Größen, addiert; drei davon kosten zwei Cofaktoren.
- **Replikation vorbereiten (273):** +15 % je Stufe, ab Stufe 11 +7,5 % (vorher 10 und 5).
- **Preise (DNA):** Kernhülle 12 → 20 M, Mitochondrium 100 → 200 M, Eukaryot 120 → 500 G, Zellverbund (noch nicht kaufbar) 100 → 300 T.
- **Spielstand:** `prestige.milesSeen`, `settings.seenSection`; alte Stände bekommen einen fünften, noch gesperrten Laborplatz.
- **Tests:** `src/core/tests/v067-genom-strang.test.ts`. Balancing: `docs/design/balancing.md`.

## v0.66.0 – Eukaryot-Paket (Punkt 274)
- **Stammbaum 3 (a):** alle acht Generations-Tore gestrichen. Einstiegspreise ab der V-ATPase gespreizt, dafür flachere Steigerung je Stufe (letzte Stufen der meisten Gene etwa 1,5-mal so teuer wie vorher, späte Gene auch mehr).
- **Zellansicht (b):** eigene amöboide Form mit Scheinfüßchen und Aktinfasern, warme Farben, Kernporen, deutlicher Nukleolus, Golgi-Stapel, zwei Zentriolen, 3–9 Mitochondrien, Peroxisomen, Endosymbionten.
- **Willkommen (c):** Fenster beim Eintritt in Stufe 3 (`settings.seenEuk`), im Evolution-Reiter wieder zu öffnen.
- **Globine (d):** `OXY.globinAtp` 0,15 → 0,25, Meilensteine wirken auf den ganzen Bonus (×1,15 / 1,15 / 1,2 / 1,25). Als Ausgleich `STAGE3.atp` 150 → 350.
- **Endosymbionten (e, Test):** `core/symbionts.ts`, `prestige.symb` und `prestige.symbGen`; neue Bosse Cyanobakterien-Matte (15) und Stickstoff-Fixierer (35), neuer Gegnertyp `cyano`.
- **Kampf (f):** `STAGE3_WAVE` offset 26 → 60, introWaves 6 → 3.
- **Simulation:** Zeiten je Welle, Gene der Stufe 3 je Generation, Sparen auf den nächsten Knoten. Balancing: `docs/design/balancing.md`.
- **Tests:** `src/core/tests/v066-eukaryot-paket.test.ts`.

## v0.65.0 – Kosten statt Sperren im Stoffwechsel (Punkte 269, 270)
- **Stoffwechsel-Upgrades:** kein festes Maximum mehr (außer Glykogen). Über der Knickstufe wirkt jede Stufe zu ⅓ und kostet steiler.
- **Energie-Kette:** Tore bei Membran-Affinität (Welle 10, Amylase 5) und Amylase (Welle 20) entfernt, dafür ein auslaufender Kostensprung ×3.
- **„Alle +1“:** Stufen über dem Knick blockieren den Knopf nicht.
- **Simulation:** misst frühen Energiemangel und Kauftempo im Stoffwechsel. Balancing: `docs/design/balancing.md`.
- **Tests:** `src/core/tests/v065-kosten-statt-sperren.test.ts`.

## v0.64.0 – DNA-Gene für die späte Stufe 2 (Punkt 268)
- **Stammbaum:** ORC, Kernporen-Vorläufer, MCM-Helikase und Kondensin, je 15 Stufen mit +0,015 DNA-Faktor (zusammen ×2,25). Clathrin und U4/U5/U6 sind im Baum verschoben. Preis des Eukaryoten unverändert.
- **Simulation:** Käufer „DNA zuerst“ (`SIM_PROFILE=dna`, `SIM_DNA_FIRST=1`), Grenze von 50 Gen-Käufen je Wechsel aufgehoben, Prüfung 8–12 Tage als Proto-Eukaryot. Balancing: `docs/design/balancing.md`.
- **Tests:** `src/core/tests/v064-dna-gene-stufe2.test.ts`.

## v0.63.1 – Jede Welle bringt DNA (Punkt 266)
- **DNA:** Jede erreichte Welle des Laufs bringt +0,5 %, addiert. Der Bonus „Wellen über dem Rekord“ und das Feld `prestige.lastWave` entfallen. Kernhülle 8 M → 12 M DNA.

## v0.63.0 – Lange Läufe lohnen sich, mehr Gene, mehr Wege zur DNA (Punkte 263–265)
- **DNA (263):** Replikationszyklus n bringt +(10 + n) % statt +15 % / ab Zyklus 13 +5 %. Jede Welle über der höchsten Welle des vorigen Laufs bringt +2 % (`prestige.lastWave`), Anzeige im Kampf-Reiter und in der Aufschlüsselung.
- **DNA-Investitionen (265):** Membran für die Tochterzelle (Lipide, ab Proto-Eukaryot) und DNA-Reparatur (Enzyme, ab *groEL*).
- **Stammbaum (264):** 11 große Gene auf 23 aufgeteilt: gyrB, dnaQ, dnaN, rpl/rps, ptsHI; Signalpeptidase, H3/H4, Raptor, U4/U5/U6; Cox-Hüllproteine, TERC, Separase. Gesamtwirkung und Gesamtkosten unverändert.
- **Spielstand:** `SAVE_VERSION` 13. Teil-Gene bekommen die Stufen des Originals, die Rekordwelle kommt aus der Chronik.
- **Preise:** Kernhülle 8 M, Mitochondrium 100 M, Eukaryot 120 Mrd. DNA, Stammbaum 3 ×50. Balancing: `docs/design/balancing.md`.
- **Simulation:** DNA-Verlauf im Lauf, `SIM_STARTS_OUT`. Tests: `src/core/tests/v063-dna-lange-laeufe.test.ts`.

## v0.62.0 – Zählende Gene, Cristae, NAD⁺-Pool (Punkte 246, 248–250)
- **Stammbaum (248):** 17 kleine zählende Gene, Stufe 1: Sigma-70, ppGpp, Hfq, Siderophore, Toxin-Antitoxin, Porine; Stufe 2: Kinesin, Ubiquitin, Hsp90, Clathrin, NAD⁺-Kinase, Lamin; Stufe 3: Peroxine, Integrin, Kinetochor, Calmodulin, AMPK. Neue Zähler (Strukturen, Zyklen, Upgrades, Labor-Aufträge und höchste Welle der Generation, Membranen, Chaperone), neue Ziele (Lipide, Nukleotide, Labor-Ertrag, DNA), mehrere Ziele je Gen. Kernhülle 5e5 → 8e5, Eukaryot 1,5e12 → 1,5e13.
- **Energie (246):** Cristae erhöhen das ATP je veratmeter Glukose (×1,2 je Stufe, höchstens 12) statt der Kapazität. Der ATP-Bedarf hängt nicht mehr am veratmeten Anteil, sondern fest an der Stufe. Zählende Gene auf Biomasse und Proteine kosten ATP.
- **Labor (249):** NAD⁺-Pool mit 100 Stufen, ab Stufe 26 +1 % je Stufe.
- **Anzeige (250):** Protein-Kachel zeigt immer die Rate, Mangel als orange Rate mit „AS“.
- **Simulation:** Kennzahl „Energie-Kauf“: welcher Kauf je Generation am meisten lohnt. Balancing: `docs/design/balancing.md`.

## v0.61.1 – Fehlerbehebung (Punkte 251–261)
- **Speichern:** Unlesbarer Spielstand wird aufgehoben statt überschrieben, mit Meldung und eigenem Kasten in den Optionen (251). Offline-Zeit zählt ab dem Zeitpunkt, bis zu dem gerechnet ist (252). Voller Speicher: älteste Protokolltage löschen, sonst Meldung (253). Import verlangt einen echten Spielstand (259). „Neues Spiel“ setzt alle Merker zurück (258).
- **Regeln:** „Alle +1“ kauft genau eine Stufe je Struktur (254). Bei wartendem Boss rückt der Schwarm bis zur Welle davor auf (255).
- **Anzeige:** Netto-Rate der Proteine mit Lysosomen (256), DNA-Bonus von Nukleoid und Zellkern mit *topo2* und *nup* (257), Texte zu Transaminasen und Protokoll (260), Massen-Rundung, Verbraucher „Synthese“, Energie-Empfehlung mit Netto-Proteinen (261).
- **Balancing:** unverändert. Ziel-Profil über 20 Generationen: alle Stufen und Endbosse am selben Tag wie in v0.61.0 (Proto-Eukaryot 14,0, Mitochondrium 16,1, Eukaryot 25,6).

## Aufgeräumt am 22.12. (keine neue Version, Spiel unverändert)
- **Dokumente:** GAME_DESIGN.md (493 KB) aufgeteilt: Überblick (12 KB), Themen in `docs/design/`, offene Punkte in `FEEDBACK.md`, Erledigtes und alte Balancing-Stände in `docs/archiv/`. `CLAUDE.md` ist jetzt der Wegweiser.
- **Code:** `data.ts`, `actions.ts` und `tick.ts` in Ordner mit Themen-Dateien aufgeteilt, Import-Pfade gleich. Ungenutztes entfernt, `npm run check` meldet es künftig.
- **Tests:** in `src/core/tests/` mit Thema im Namen; `npm run test:fast` ohne Simulation.
- **Fehlersuche:** Punkte 251–261, behoben in v0.61.1.

## v0.61.0 – DNA-Gene flacher, Stufe 2 länger und tiefer (Punkt 245)
- **DNA-Gene additiv:** dnaE, gyrA, Histone und Telomerase wirken mit `1 + add × Stufe` (neues Feld `add`, `geneFactor` in `tick.ts`). gyrA ×11 bei Stufe 10 statt ×110, Histone ×1,9 bei 20 Stufen statt ×11,4 bei 6. Produkt aller DNA-Gene bei Maximum ≈ ×99. Eukaryotisches Genom ×3 → ×50, Stufe 3 ×10 → ×150.
- **Stufe-2-Gene tiefer:** zehn Gene mit 12–25 statt 4–10 Stufen, schwächer je Stufe, Preise reichen bis über 100 M DNA. Bestehende Stufen bleiben.
- **Preise:** Kernhülle 5e5, Mitochondrium 1e10, Eukaryot 1,5e12 DNA (Grundpreise).
- **Simulation:** Kennzahl „Stufe 2 ohne Gen-Kauf“, Prüfung der Tagesziele bei vollen Läufen von Ziel- und Vielspieler-Profil, `SIM_TOBI_MITO`, Schnappschuss nach allen Gen-Käufen; Vielspieler gibt in Stufe 2 bis zur Hälfte der DNA für Gene aus. Ergebnis: Ziel-Profil Proto Tag 14,0, Mitochondrium 16,1, Eukaryot 25,6; Vielspieler 9,8 Tage als Proto-Eukaryot. Details in GAME_DESIGN.md „Balancing-Stand v0.61.0“.
- Tests `v061.test.ts`; `v053`/`v055` an neue Preise und Werte angepasst.

## v0.60.0 – Neuer Zell-Look nach Prototyp (Punkt 244)
- **Canvas statt SVG:** Die Zelle im Reiter Zelle und im Vollbild wird mit Canvas 2D gezeichnet, in allen Stufen nach `docs/prototyp-zelle.html`: leuchtende, wabernde Membran mit Transporter-Kanälen, Strömung auf zwei Ebenen, Zellkern mit Poren und Chromatin, kräftiges ER und Golgi, Vesikel, Mitochondrien mit Cristae, Lipidtröpfchen, Zytoskelett mit Motorproteinen, Aktinkortex. Bakterium mit gestrichelter Zellwand, Nukleoid, Plasmiden und freien Ribosomen; Eukaryot zusätzlich mit glattem ER, Lysosomen und Globinen. Kein Bloom, Farben „kräftig“ direkt in den Werten.
- **Spielstand:** `src/core/cellScene.ts` leitet Anzahl, Größe, Farbstufe und Stufe der Strukturen ab (Tests `v060.test.ts`). Mangel macht das Bild matter und langsamer, Kauf-Puls und Spezialisierungs-Ring bleiben. Im Vollbild benennt ein Treffer-Test auf dem Canvas die angetippte Struktur.
- **Akku:** 30 Bilder/s, Pause außer Sicht, im Hintergrund und unter Fenstern; „reduziert“ halbes Tempo, weniger Teilchen; „aus“ als Standbild; Pixeldichte höchstens 2.
- Entfallen: `CellView`, `CellView2`, `CellLife`, `CellMotion`, `CellAmbient`. Screenshots `docs/zelle-stufe1.png` bis `docs/zelle-stufe3.png`.

## v0.59.0 – Lebendige Zelle, kompaktes Labor, Auto für Ertrag (Punkte 240–242)

- **Lebendige Zelle (242, Schritt 1):** Neue Bewegungsebene für alle Stufen. Die Membran wabert und atmet: Ihre Pfade (data-memb) werden je Bild aus überlagerten Wellen neu berechnet, alle Schichten im selben Takt. Organellen bewegen sich (data-move): Mitochondrien gleiten, Lysosomen, Tröpfchen und Plasmide treiben, Golgi und ER schwanken, Ribosomen am rauen ER funkeln. Kleine Teilchen zittern beim Prokaryoten (Brownsche Bewegung, keine Strömung). Bei Eukaryoten und Proto-Eukaryoten kreisen sie mit der Zytoplasma-Strömung. Vesikel wandern vom Golgi zur Membran und verschmelzen (Exozytose). Bildregie: durchscheinende Schichten, sparsames additives Leuchten an Membran, Kern und Mitochondrium, hinten unscharfe dunkle Teilchen und vorne feiner Schwebstaub (Canvas 2D), weiche Vignette. Gemeinsame Bildschleife `frameLoop` mit höchstens 30 Bildern/s; sie pausiert außerhalb des Bildes, im Hintergrund und unter Fenstern. CellLife ist ebenfalls auf 30 Bilder/s begrenzt. Einstellung „Animationen: voll / reduziert / aus“: Ohne eigene Wahl gilt „reduziert“, wenn das Gerät weniger Bewegung wünscht (`animSet`, `animModeOf`). Zoom bleibt möglich. Screenshots: docs/zelle-stufe1.png, docs/zelle-stufe2.png.
- **Labor kompakter (240):** Eine Zeile je Ausbau: Cofaktor-Kästchen, Name und Stufe, darunter „vorher → nachher“, rechts der Preis mit Cofaktor-Symbol (gedimmt, wenn es nicht reicht). Erklärung hinter dem i, Gruppen „Ausbau“ / „Wirkung“. Syntheseplätze in einer Karte mit je einer Zeile, Wiederholen und Abbrechen als runde Knöpfe. Die Auftragsauswahl ist eine dichte Liste. Sortierung und Ausblenden (230) bleiben. docs/labor.png aktualisiert.
- **Auto für Ertrag (241):** Neues Gen Ras/MAPK im Stammbaum des Proto-Eukaryoten (Stufe 6 unter TOR, Spalte 0, kurze Linie). Es schaltet den Auto-Kauf nur für die Ertrag-Pfade frei. Menü „Automatisierung“ mit eigener Gruppe „Ertrag“, „Alle an/aus“ und Proteingrenze (Standard 50 %). Zeilen zeigen nur das Auto-Abzeichen, neue Einträge starten aus, der Auto-Knopf zählt mit. Sim im Ziel-Profil: Proto 14,0, Mito 15,1, Eukaryot 24,6 (Tagesziele gehalten).

## v0.58.0 – Energie nachvollziehbar, NAD⁺-Pool, Lipid-Anzeige (Punkte 236–239)

- **Energie-Übersicht (236):** Der Stoffwechsel-Reiter zeigt bei Energie und Aufnahme „Woher das ATP kommt“ mit Mengen an jedem Glied (Membran-Aufnahme, Mitochondrien, Gärung, Glykogen, Boni, ATP mit Bedarf und Auslastung), die Engstelle markiert, und alle Verbraucher mit Bedarf und Anteil („Synthese & Transport“ nach Organellen aufgeschlüsselt).
- **Kauf-Empfehlung gerechnet (236):** Neues Modul `src/core/energy.ts` (`energyOptions`, `bestEnergyOpt`): Jeder Energie-Kauf wird an einer Kopie des Zustands mit `energyBudget` durchgerechnet. „Was bringt mehr ATP“ zeigt „+x % ATP“ (bei Cristae auch den Mehrbedarf), Kosten und „lohnt am meisten“ für den besten Zuwachs je Kosten (Kosten in Sekunden Einkommen). „Engpass: die Mitochondrien“ nur noch, wenn Cristae rechnerisch vorn liegen. `structAtp` der Organellen jetzt mit dem Stufen-Bedarf.
- **NAD⁺-Pool (239):** neuer Labor-Ausbau, ATP +2 % je Stufe, bei Stufe 25 ×1,2, höchstens 25 Stufen. „NAD⁺ für die Glykolyse“ heißt „Glykolyse-Zwischenprodukte“ (Biomasse); Stufen bleiben.
- **Lipid-Anzeige (238):** kein roter Text mehr in der Struktur-Karte; der Lipid-Chip im Kauf-Knopf ist rot wie bei Biomasse. Tipps im Lipid-Fenster der Ressourcenleiste.
- **Balancing (237):** Ursache der Überlast in Stufe 2: Die Plasmamembran blieb wegen teurer Lipide bei 10 Stück, die Proteinsynthese überstieg das ATP um ein Vielfaches. Membran-Lipide 60 → 5, Bedarf Stufe 2 ×1,6, Stufe 3 ×7. Ziel-Profil Proto 14,0, Mito 15,1, Eukaryot 25,0; Vielspieler 12,5 / 13,3 / 22,5. Neue Sim-Kennzahlen: Zeit > 100 %, Auslastung offline, höchste Spitze je Generation. Balancing-Stand v0.58.0 in GAME_DESIGN.md.
- **Tests:** `src/core/v058.test.ts`. Screenshot `docs/energie.png`.

## v0.57.0 – Aminosäuren als Fluss, Lipide teurer, N-terminale Acetylierung (Punkte 233–235)

- **Aminosäuren als Fluss (233):** Leiste, Ressourcen-Fenster und Labor zeigen den Zufluss „⟳ 102 M/s“ statt einer Menge (`aminoFlowText`); Mangel weiter rot. Labor-Aufträge zeigen Aminosäuren als Rate „aus dem Zufluss“.
- **N-terminale Acetylierung (235):** Der Labor-Ausbau „Acetyl-CoA“ (Coenzym A) wirkt jetzt auf Proteine (+2 % je Stufe, alle 25 Stufen ×1,2). Stufen bleiben erhalten (gleiche ID). Acetyl-CoA-Carboxylase bleibt für Lipide.
- **Lipide teurer (234):** Lipid-Preise der Membran-Organellen ×7.000 (`LIPID.mult`), im Eukaryoten ×0,2 zusätzlich (`LIPID.mult3`). Kauf-Knopf mit rotem Preis und Hinweis „Lipide fehlen“.
- **Balancing:** Ziel-Profil Proto-Eukaryot Tag 14,0, Mitochondrium 15,1, Eukaryot 26,6; Vielspieler 12,5 / 13,4 / 21,5. Lipide fehlen bei 31 % (Stufe 2) bzw. 36 % (Stufe 3) der gescheiterten Organellen-Käufe. ATP-Auslastung Median 70 / 68 / 71 %. Neue Sim-Kennzahl „Lipid-Engpass“. Balancing-Stand v0.57.0 in GAME_DESIGN.md.
- **Tests:** `src/core/v057.test.ts` (Zufluss-Anzeige, Acetylierung erhöht Proteine und nicht Lipide, Stufen bleiben, Lipid-Preise höher, Zytoplasma ohne Lipide).

## v0.56.1 – Labor vor De novo in der Aminosäure-Reserve (Punkt 232)

- **Fehler behoben:** De-novo-Nukleotide nahmen die ganze Aminosäure-Reserve, Labor-Aufträge mit Aminosäuren (Häm, Biotin, B6) standen still. Jetzt: Ribosomen (≥ 75 %) → Labor (nur was die Aufträge brauchen) → De novo (Rest der Reserve). „Gebremst“ erscheint nur, wenn das Labor wirklich weniger bekommt.
- **Ressourcen-Fenster:** Aminosäuren (und in Stufe 2 die Proteine) zeigen, wie viel an Ribosomen, Labor und De novo geht.
- **Simulation** unverändert (Ziel-Profil Proto-Eukaryot Tag 14,0, Eukaryot 26,0).
- **Tests:** `src/core/v0561.test.ts` (Auftrag mit Aminosäuren in normaler Dauer, obwohl De novo mehr als die Reserve will; Ribosomen wie ohne Auftrag; Ribosomen behalten ≥ 75 %).

## v0.56.0 – Ribosomen zuerst, Enzyme in U, Labor-Listen (Punkte 228–231)

- **Fehler behoben (229):** Zu Beginn einer Generation saugten weiterlaufende Labor-Aufträge alle Aminosäuren ab, die Proteine blieben bei 0. Jetzt gilt Ribosomen → De-novo-Nukleotide → Labor; De novo und Labor dürfen sich höchstens 25 % des Zustroms nehmen (`AMINO_RESERVE`), dazu, was die Ribosomen nicht verarbeiten. Aufträge mit Aminosäuren laufen entsprechend langsamer (`synthTick(s, dt, aaFrac)`, `live.synthAaFrac`), mit Hinweis „Gebremst“ am Platz. Simulation: Ziel-Profil Proto-Eukaryot Tag 14,0, Mitochondrium 16,2, Eukaryot 26,0; Vielspieler 12,5 / 13,5 / 20,1.
- **Enzyme in Units (228):** Einheit U klein hinter der Zahl (`RES_UNIT`, `Amt.svelte`, Ressourcenleiste), Infotext zur Unit, „x U je gefaltetem Protein“ bei den Chaperonen. Kein Balancing.
- **Labor-Listen (230):** bezahlbar oben, dann zu teuer, zuletzt gesperrt (`recipeRank`, `upRank`, `sortByRank`); neu sortiert nur beim Öffnen und nach einem Kauf. Ausbauten auf Maximalstufe ausgeblendet, „Erledigte anzeigen (n)“.
- **Kosten sichtbar (231):** Freier Platz zeigt Einsatz (fehlende Menge rot), Dauer, Ertrag und „fehlen …“ (`recipeMissing`); laufende Aufträge zeigen klein ihren Einsatz und die Aminosäure-Rate.
- **Tests:** `src/core/v056.test.ts` (Proteine ab dem ersten Tick bei laufenden Aufträgen, Ribosomen wie ohne Labor, Aufträge gebremst, Sortierung, Maximalstufe erledigt, fehlende Mengen).

## v0.55.0 – Labor dauerhaft, Willkommen zurück mit Labor (Punkte 226, 227)

- **Labor dauerhaft (227):** Ausbauten, Cofaktor-Vorräte, Plätze, laufende Aufträge und Erfahrung bleiben über Generations- und Stufenwechsel (`prestige`, `freshRunKeepChronicle`).
- **100 Stufen:** Tempo, Ertrag und die Wirkungs-Ausbauten bis Stufe 100 mit +2 % je Stufe (Methylierung +0,5 %), Preise ×1,07 je Stufe, Meilenstein alle 25 Stufen ×1,2 (`upMultAt`, `SYNTH_MS`); der nächste Meilenstein steht unter dem Effekt.
- **Gerichtete Evolution:** Jede fertige Synthese zählt je Weg (`synth.exp`) und erhöht dessen Ertrag dauerhaft um 0,1 % × Dauer / 30 min (`expMult`). Neuer Abschnitt „Erfahrung der Synthesewege“ mit Balken.
- **Neue Gene:** *Cofaktor-Recycling* (Stufe 2) und *Vitamin-Transporter* (Stufe 3): Ertrag aller Aufträge ×1,15 je Stufe.
- **Längere Aufträge:** ×10 (NAD⁺ 30 min … Cobalamin 5 h), Preise ×3; Metabolon zählt ×10 je Auftrag.
- **Spielstand-Version 12:** alte Stufen auf die neue Skala mit gleicher Wirkung umgerechnet (`labPermanent`), Vorräte bleiben, Erfahrung startet bei 0.
- **Willkommen zurück (226):** Labor-Zeile mit hergestellten Cofaktoren und Aufträgen, Erfahrungs-Zuwachs und freien Plätzen mit Grund (`labReport`).
- **Balancing:** Ziel-Profil Proto-Eukaryot Tag 14,0, Mitochondrium 16,2, Eukaryot 25,1; Vielspieler 12,5 / 13,5 / 20,5. Erfahrung beim Wechsel zum Eukaryoten +71–80 %. Neue Sim-Zeile „Labor-Wirkung“ je Generation. Balancing-Stand v0.55.0 in GAME_DESIGN.md.
- **Tests:** `src/core/v055.test.ts` (Labor bleibt über Generation und Stufe, Meilensteine bei 25/50/75/100, Erfahrung je Synthese, Gene heben den Ertrag, Migration mit gleicher Wirkung, Willkommen zurück listet das Labor).

## v0.54.0 – Labor aufgeräumt (Punkt 225)

- **Abbrechen:** schaltet für den Platz auch „Automatisch wiederholen“ aus (`cancelOrder`), ein Tipp reicht.
- **Cofaktor-Symbole:** jeder Cofaktor hat ein eigenes weißes Piktogramm auf kräftig farbigem Kästchen (`CofIcon.svelte`, `src/ui/cofactors.ts`): NAD⁺ Blitz blau, FAD Flamme ocker, Coenzym A Kettenglied petrol, Häm Ring rot, Biotin Klammer violett, Pyridoxalphosphat Schlüssel grün, Folat Punkt im Kreis rostorange, Cobalamin Stern rosé. Überall gleich: Vorratszeile, Plätze, Auftragsliste, Ausbau-Kosten.
- **Feste Vorratszeile:** direkt unter der Ressourcenleiste, scrollt nicht mit (wie im Reiter Evolution): Biomasse, Nukleotide, Aminosäuren, Lipide, darunter die Cofaktoren als Kästchen mit Zahl (gesperrte gedimmt). Die großen Cofaktor-Kacheln entfallen.
- **Erklärtexte hinter i:** in der Auftragsauswahl, beim Preis-Hinweis und im Synthese-Baum klappt ein kleines i den Text auf; Antippen startet nichts.
- **Feste Preise:** Einsatz je Auftrag fest je Stufe (`RECIPE.price[2|3]`, `recipePrice`), nicht mehr Sekunden der laufenden Produktion. Aminosäuren weiter „nach und nach“, mit fester Gesamtmenge. Simulation: Ziel-Profil Proto-Eukaryot Tag 14,0, Eukaryot 25,6; Vielspieler 12,5 / 18,5. Der Sim-Bot spart im Synthese-Baum auf das wichtigere Upgrade und holt die Rückkopplung gleich nach dem zweiten Platz; neue Zeile „Labor-Raten“ je Generation. Balancing-Stand v0.54.0 in GAME_DESIGN.md.
- **Tests:** `src/core/v054.test.ts` (Abbrechen schaltet Wiederholen aus, Preise unabhängig von der Produktion, beide Preistabellen, jeder Cofaktor mit Symbol und eigener, dunkler Farbe). Screenshot `docs/labor.png`.

## v0.53.0 – Energie nur über die Membran, Auto nur für Strukturen, Labor, Stufe 2 langsamer (Punkte 218–223)

- **Energie nur über die Membran (223):** Zuckeraufnahme = Membran-Transport × Nahrung (`foodMult` in `tick.ts`: Stärke abflachend über die Amylase, Entgiftung, Nährstoffpulse); `envSupply` begrenzt nicht mehr. Die Geißel bringt keine Energie mehr, sondern **Beute** (Chemotaxis, `preyMult`): mehr Beutereste und Fremdgene je Sieg. Hinweise „bringt gerade nichts“ für Membran und Geißel entfallen.
- **Atmung (222, 223):** Die Mitochondrien veratmen einen Anteil der Aufnahme (`mitoShare`: 4 %, mit Cristae, Genen, Stufe 3 und Sauerstoffkatastrophe wachsend); Sauerstoff ist kein Engpass mehr, nur Anzeige. Globine: ATP je veratmeter Glukose × (1 + 0,15 × ln(1 + Globine …)). Der ATP-Bedarf wächst mit dem veratmeten Anteil (× (1 + 8 × Anteil)), dazu Stufenfaktor 1,3 (Stufe 2) bzw. 3,5 (Stufe 3, vorher 6).
- **Auto nur für Strukturen (220):** Upgrades, Stoffwechsel und Kampf ohne Auto; Menü „Automatisierung“ und Auto-Knopf nur noch mit Strukturen. Spielstand 11 entfernt alte Auto-Einträge (`dropNonStructAuto`). Ribosomen pausieren im Auto-Kauf auch bei ATP-Mangel.
- **Labor (221):** Zeile „Vorrat“ (Biomasse, Nukleotide, Aminosäuren, Lipide; `labStocks` in `synth.ts`) und Cofaktoren oben; Farbcode der Ressourcenleiste bei Einsatz, Ertrag, Vorräten und Kosten; Ausbauten zeigen ihre Wirkung in der Zeile („+10 %: x/s → y/s“); Hinweis auf die Rückkopplung am freien Platz, solange sie fehlt.
- **Balancing (218, 219, 222):** Membran-Transport 3 → 1,15, ptsG ×1,4 → ×1,25, Membran-Spezialpfad ×1,2 → ×1,12, Membran-Meilensteine kleiner, Cristae ×1,12 je Stufe (Kostenanstieg 3). Stufe 2: Preis-Maßstab 6/5/4 (vorher 3/2/2), Genom-Bonus hoch 0,8, `introWaves` 2. Mitochondrium 2,5e10 DNA (3e9), Gentransfer 1,5e11 (5e9), Eukaryot 2,5e12 (4e12). Ziel-Profil: Asgard Tag 12,0 (Gen. 8), Proto-Eukaryot 14,0, Mitochondrium 16,1, Eukaryot 25,6; ATP-Auslastung Stufe 1/2/3 70 / 64 / 56 % (v0.52.0: 64 / 2 / 14 %). Vielspieler: 10,4 / 12,5 / 13,5 / 19,0. Simulation misst Auslastung je Stufe, Käufe und Wellen nach dem Stufenwechsel. Balancing-Stand v0.53.0 in GAME_DESIGN.md.
- **Tests:** `src/core/v053.test.ts` (Energie nur über die Membran, Geißel bringt Beute statt ATP, Atmung nur durch die Mitochondrien begrenzt, Globine als Faktor, Bedarf wächst mit der Atmung, Auto nur Strukturen, Labor-Vorräte, Preise); ältere Tests auf das neue Verhalten umgestellt.

## v0.52.0 – Auto-Menü, DNA-Balken, DNA-Käufe bestätigen (Punkte 215–217)

- **Menü „Automatisierung“ (215):** Auto-Knopf mit Zahl der aktiven Einträge („Auto 4“) direkt unter dem Zahnrad, in der Zeile des ATP-Balkens (der dafür vor der Zahnrad-Spalte endet); erst ab *lac-Operon*, sonst bleibt der Balken lang. Der Knopf öffnet ein eigenes Blatt (Reiter `auto`, wie die Optionen; `AutoTab.svelte`): Ausgabegrenze je Ressource (Biomasse, Proteine, Enzyme, Fremdgene; `settings.autoLimits`, ohne eigene Wahl gilt das alte `autoLimit`; Lipide folgen der Biomasse), danach die Einträge nach Reiter gruppiert (Zelle, Upgrades, Stoffwechsel, Kampf) mit Schalter, „Alle an/aus“ je Gruppe, gesperrte Einträge ausgegraut mit Grund, „pausiert: bringt gerade nichts“ (Punkt 208). Kern: `autoEntries`, `autoActiveCount`, `setAutoGroup`, `autoLimitOf`/`setAutoLimit` in `actions.ts`.
- **Keine Schalter mehr in den Reitern:** `AutoAll.svelte` entfernt, `AutoToggle.svelte` → `AutoBadge.svelte` (nur Abzeichen „Auto“, ggf. „pausiert“). „Alle an“ betrifft nur freie Einträge; später freigeschaltete starten aus. Text des Gens *lac-Operon* angepasst.
- **DNA-Balken der nächsten Evolution (216):** zweiteilig (`Bar` mit `extra`): kräftig der Vorrat, gestreift die DNA aus dem Wechsel jetzt (gleicher Wert wie „Neue Generation beginnen“, gedeckelt auf den Rest). Text „Noch X DNA · mit Wechsel jetzt noch Y“ bzw. „… ✓ genug“, „✓ DNA“ bei genug Vorrat (`dnaGoalBar` in `actions.ts`). Karte „Nächste Evolution“ sowie die Gen-Fenster von Kernhülle, Mitochondrium und Eukaryot.
- **DNA-Käufe bestätigen (217):** alle DNA-Ausgaben (Gene im Stammbaum, Evolutionen auf der Karte und im Stammbaum) über `DnaBuy.svelte`: erster Tipp → „Bestätigen · X DNA“ und „Rückgängig“, zweiter Tipp kauft; Tipp woanders oder Reiterwechsel bricht ab, kein Zeitlimit (`src/core/confirm.ts`). „Nächste Ziele“ springen nur zum Stammbaum und kaufen nichts.
- **Tests:** `src/core/v052.test.ts` (Gruppen und Sperrgründe, Zählung aktiver Einträge, neu freigeschaltete aus, Grenze je Ressource, DNA-Vorschau = Wechsel-DNA gedeckelt, Genkauf erst nach Bestätigung).

## v0.51.0 – DNA ohne Rekord-Dämpfung (Punkt 214)

- **Rekord-Dämpfung entfernt:** kein Faktor „Über dem Rekord“ mehr (`DNA_DAMP`, `dnaDamping`, `dnaRecordOf` entfallen; `dnaRecord` bleibt als Statistik im Spielstand).
- **Abflachende Grundkurve (1):** `dnaBaseOf` in `actions.ts`: bis x₀ wie bisher 2 × x^(1/3), darüber sinkt der Exponent mit der Biomasse (`PRESTIGE.dnaFlat` 40; x₀ = 1 in Stufe 1, 1.000 in Stufe 2 und 3).
- **Rückkopplung gebremst (3):** Replikationszyklen ab Zyklus 13 nur +5 % (`CYCLE.dnaKnee`, `dnaPerLate`), DNA-Polymerase und Replikation ab Stufe 11 nur +5 % (`DNA_BOOST.*.knee`, `addLate`). Anzeige „nächster Zyklus“ und „Nächste Stufe“ zeigen den jeweils nächsten Zuwachs.
- **Balancing:** Kernhülle 1e6 statt 2e6, Eukaryot 4e12 statt 3e13. Ziel-Profil: Asgard Tag 10,6 (Gen. 8), Proto-Eukaryot Tag 12,6 (Gen. 9), Eukaryot Tag 26,0 (Gen. 16); Vielspieler 11,1 / 19,0.
- **Simulation:** Wechsel bei ×2,5 der vorigen Generation statt bei „Über dem Rekord ≤ 0,85“ (gleicher Auslöser); neuer Langtest `SIM_LONG=1` (DNA bei 1,5- und 3-facher Dauer). Balancing-Stand v0.51.0 in GAME_DESIGN.md.
- **Tests:** `src/core/v051.test.ts` (kein Rekord-Faktor, alle Faktoren ≥ 1, Grundkurve monoton und abflachend, 3-fache Biomasse deutlich unter ×3, Schwellen von Zyklen und DNA-Investitionen).

## v0.50.0 – Balancing auf den Ziel-Spieler (Punkt 213)

- **Simulation:** Zwei Profile mit Kalendertagen. **Ziel** (`SIM_PROFILE=ziel`, alter Name `tobi`): 6 Besuche à 10 min, Grundlage aller Tagesziele. **Vielspieler** (`SIM_PROFILE=viel`): 40 Besuche à 1,75 min (~70 min/Tag), nur Gegenprobe. Wechsel wieder wie ein vernünftiger Spieler (frühestens nach 12 h, bei < 25 % Zuwachs in 12 h); die 30-min-Sitzungen und der ×2,2-Wechsel aus v0.49.0 sind nur noch Schalter (`SIM_SESS_MIN`, `SIM_TOBI_TARGET`, `SIM_TOBI_MIN_H`).
- **Balancing:** `WAVE.rampStep` 0,3 statt 0,5 (Wellen 31–39 flacher), `ASGARD.strength` 0,6 statt 0,4 (Sprung über Welle 39 bleibt ×11,8), Kernhülle 2e6 statt 2e7 DNA, Eukaryot 3e13 statt 2,5e14.
- **Ergebnis Ziel-Profil:** höchste Welle je Generation 19 / 19 / 28 / 29 / 32 / 33 / 37 / 39 / 39 / 40 / 41 (v0.49-Werte: dreimal 39), Asgard Tag 9,6 (Gen. 10), Proto-Eukaryot Tag 10,6 (Gen. 11), Eukaryot Tag 24,0 (Gen. 19). Vielspieler: Asgard 8,0, Proto-Eukaryot 8,5, Eukaryot 20,1. Balancing-Stand v0.50.0 in GAME_DESIGN.md.

## v0.49.0 – Stammbaum aufgeräumt, Wellen 31–40 sanft schwerer, „Noch X DNA“ (Punkte 209, 212)

- **Stammbaum (Punkt 209):** Neues Modul `src/core/treeLayout.ts`. Linien rechtwinklig mit Knick in der Lücke zwischen den Ebenen, nur bis 1,5 Spalten und 1,5 Ebenen Abstand und nie unter einer Gen-Karte durch; sonst ein Schild „braucht auch: <Gen>“ am Gen (erworben: abgehakt und gedimmt). Positionen aller drei Bäume neu (nur `tier`/`col`, Eltern und Wirkungen unverändert), Ast-Reihenfolge je Stufe, Legende in dieser Reihenfolge. Schilder: Stufe 1 fünf, Stufe 2 keins, Stufe 3 eins. Klarere Wirkungs-Labels (paralog „Proteine pro Aminosäure“, dnaK „Enzyme pro Sekunde“, rpoH „Enzyme/s und Lebenspunkte der Jägerzellen“ u. a.). Screenshots `docs/stammbaum-stufe1.png` bis `-stufe3.png`.
- **Wellen und Asgard (Punkt 212):** Stufe 1 ab Welle 31 je Welle zusätzlich ×(1 + 0,5·j), kumuliert (`WAVE.rampStep`, `ramp1`); vorher ab Welle 36 je Welle ×1,5. `ASGARD.strength` 0,4 statt 8 (Asgard etwa 12× Welle 39). Kernhülle 2e7 statt 8e5 DNA, Eukaryot 2,5e14 statt 1e13.
- **Simulation:** Tobi-Profil an Tobis Verlauf angepasst (Sitzungen 30 min, Wechsel ab 8 h bzw. bei ×2,2 DNA; neue Schalter `SIM_SESS_MIN`, `SIM_TOBI_TARGET`, `SIM_TOBI_MAX_H`). Tobi-Profil: höchste Welle je Generation 24 / 24 / 28 / 31 / 34 / 35 / 37 / 37 / 38 / 38 / 39 / 39 / 40, Asgard Tag 9,4 (Gen. 13), Proto-Eukaryot Tag 10,0 (Gen. 14), Eukaryot Tag 23,6 (Gen. 22). Balancing-Stand v0.49.0 in GAME_DESIGN.md.
- **„Noch X DNA“ (Punkt 212):** Karte „Nächste Evolution“ und die Fenster von Kernhülle, Mitochondrium und Eukaryot zeigen nur noch die fehlende DNA bzw. „✓ DNA“ (`dnaNeedText`).
- **Tests:** `src/core/v049.test.ts` (keine lange Linie ohne Schild, Linien rechtwinklig, Karten ohne Überlappung, Wellen 31–40 stetig und ohne Sprung, „Noch X DNA“).

## v0.48.0 – Kampf zurück auf v0.46.0, Auto-Kauf für den Kampf (Punkt 211)

- **Fähigkeiten zurückgebaut:** Fähigkeiten, Plätze, Gegnertypen und Matchups aus v0.47.0 samt Anzeige und Hinweisen entfernt (`AbilitySlots.svelte`, `TypeBadge.svelte`, `v047.test.ts`). Kampf-Enzyme Lysozym (mit Boss-Bonus) und Katalase & SOD wieder wie in v0.46.0: nur Enzyme, ab groEL. Die Bossnamen in der Reihenfolge aus v0.47.0 bleiben (ohne Typ), Welle 35 heißt Biofilm-Konsortium.
- **Spielstand v10:** Fähigkeitsstufe Lysozym → `cEnz.lysozym`; Colicine, Dispersin, AMP und Plätze entfallen ohne Erstattung. v0.46-Spielstände laden unverändert.
- **Auto-Kauf im Kampf** (lac-Operon): Jägerzellen (`kampf:jaeger`), Merkmale (`trait:…`), Kampf-Enzyme (`cenz:…`, erst ab groEL). Schalter je Zeile und „Alle Auto an/aus“ im Kampf-Reiter; günstigster zuerst je Ressource, „Limit 50 %“ gilt auch für Fremdgene. „Willkommen zurück“ listet die Kampf-Käufe. Gen-Text lac-Operon: Auto für alles.
- **Balancing:** Kernhülle 8e5 statt 3e5 DNA, Eukaryot bleibt 1e13. Tobi-Profil: Asgard Tag 8,5 (Gen. 8), Proto-Eukaryot Tag 10,0 (Gen. 10), Eukaryot Tag 21,6 (Gen. 17). Balancing-Stand v0.48.0 in GAME_DESIGN.md.
- **Simulation:** Kampf-Auto im Tobi-Profil und Bot an (`SIM_AUTOFIGHT=0` zum Vergleich).
- **Tests:** `src/core/v048.test.ts`.

## v0.47.0 – Kampf mit Fähigkeiten und Gegnertypen (Punkt 210)

- **Gegnertypen (Stufe 1):** Gram-negativ (G−), Gram-positiv (G+), Biofilm (Bf), Archaeon (Ar). Welle 1–10 abwechselnd G−/G+, 11–20 G−, 21–30 G+, 31–39 Biofilm, 40 Asgard-Archaeon, ab 41 reihum. Bosse neu benannt (Bdellovibrio, Bacillus-Kolonie, Myxobakterien-Schwarm, Pseudomonas, Streptomyces, Staphylokokken-Haufen, Biofilm-Konsortium), normale Gegner je Typ (`foeTypeOf`, `foeSectionOf`, `ENEMY_BY_TYPE`, `BOSS_BIO`). Stufe 2/3 ohne Typ (neutral).
- **Fähigkeiten:** Colicine (Proteine, von Anfang an), Lysozym und Dispersin (Enzyme, groEL), antimikrobielle Peptide (Proteine, nach dem Boss von Welle 30 je Generation). Bonus aus der Stufe ×1,12 je Stufe und ×2 alle 10 Stufen; Matchup stark ×3, schwach ×0,5, wirkungslos ×0 nur auf den Bonus (`1 + Faktor × (Bonus − 1)`), also nie schlechter als ein leerer Platz.
- **2 Plätze** (`settings.abSlots`, bleiben über Generationswechsel): nur belegte Fähigkeiten wirken; Tausch jederzeit außer im laufenden Bosskampf. Neue Spielstände: Colicine auf Platz 1.
- **Kampf-Enzyme:** Lysozym ist jetzt eine Fähigkeit (Sonder-Bonus gegen Bosse entfällt). Katalase & SOD bleibt als allgemeiner Schutz.
- **Spielstand v9:** `cEnz.lysozym` → `abil.lysozym`, Lysozym mit Stufen kommt auf Platz 2.
- **Anzeige (Kampf):** Typ-Symbol am Gegner, in der Arena und in der Fähigkeiten-Liste; Abschnitt und nächster Boss mit Typ und einem Satz Biologie; zwei Platz-Kacheln mit Auswahl (Stufe, Wirkung gegen den aktuellen Gegner); Fähigkeiten-Liste mit Kauf wie die Merkmale; Kampfkraft und Empfehlung rechnen den Matchup ein. Zwei kurze Hinweise (erste Fähigkeit, erster Abschnittswechsel).
- **Balancing:** Kernhülle 3,5e6 statt 3e5 DNA, Eukaryot 6e13 statt 1e13. Tobi-Profil: Asgard Tag 7,2 (Gen. 8), Proto-Eukaryot Tag 10,1 (Gen. 12), Eukaryot Tag 22,6 (Gen. 19). Bot belegt falsch: Asgard Tag 8,0, Bosse 2–4× länger. Balancing-Stand v0.47.0 in GAME_DESIGN.md.
- **Simulation:** Bot belegt die Plätze passend zum aktuellen Gegner bzw. wartenden Boss und kauft belegte Fähigkeiten; `SIM_SLOTS=wrong` (schlechteste Wahl) und `SIM_SLOTS=never` (Colicine bleibt) zum Vergleich.
- **Tests:** `src/core/v047.test.ts`.

## v0.46.0 – Kernhülle ohne Generations-Hürde, Kampf-Enzyme ohne Fremdgene, Auto für Upgrades und Stoffwechsel (Punkte 201–203, 206–208)

- **Kernhülle (201):** Titel „Schritt zum Proto-Eukaryoten“; keine Hürde „ab Generation 10“ mehr, dafür 300 k statt 100 k DNA. Gen Eukaryot 1e13 statt 3e12 DNA.
- **Kampf-Enzyme (202, 203):** Lysozym und Katalase kosten nur noch Enzyme, keine Fremdgene (`FREMD.cenz` entfällt). Fremdgene bezahlen nur noch Merkmale (und in Stufe 3 die Phagozytose).
- **Auto-Kauf (206):** Mit *lac-Operon* auch für Ertrag, Sparsamkeit, Spezial, Enzym-Stufen und Stoffwechsel-Upgrades (Kampf bleibt Handarbeit). Schalter je Zeile, oben „Alle Auto an/aus“ und die Ausgabegrenze (je Ressource). Alle 5 s höchstens eine Stufe je Eintrag, die günstigste zuerst; gesperrte Einträge werden übersprungen. Auto-Käufe stehen nicht als Spieleraktion im Protokoll.
- **Nutzlose Käufe (208):** `autoPointless`: Membran ohne erreichbaren Zucker, Ribosomen bei Aminosäure-Mangel ohne trpL-Gewinn, Chaperone am Höchstwert (auch deren Ertrag-Pfad) werden übersprungen; am Schalter „pausiert: bringt gerade nichts“.
- **Willkommen zurück (207):** „+X gebildet, davon Y automatisch ausgegeben“ für Biomasse, Proteine und Enzyme, dazu „Gekauft: …“ (erste 4, dann „+ n weitere“).
- **Simulation:** Bot und Tobi-Profil nutzen das neue Auto (`SIM_AUTOUP=0` zum Vergleich), die Pause von „Rückkehr nach Pause“ rechnet mit Auto-Kauf. Tobi-Profil: Asgard Tag 8,5 (Gen. 8 statt 10), Proto-Eukaryot Tag 10,0, Eukaryot Tag 22,0; Kaufhandlungen nach einer Pause 22 → 10. Balancing-Stand v0.46.0 in GAME_DESIGN.md.
- Tests: `v046.test.ts`; `v037.test.ts` und `core.test.ts` (Kernhülle ohne Generation 10).

## v0.45.0 – Feste Währung je Upgrade, Enzym-Upgrades erst ab groEL (Punkt 200)

- **Währung:** Jedes Upgrade kostet immer dieselbe Ressource (`upRes` in `actions.ts`), *groEL* wechselt nichts mehr. Proteine: Ertrag, Enzym-Stufen, Anabolismus, Aminosäure-Transporter, Glykogen, De-novo-Nukleotide, Lipidtröpfchen. Enzyme: Sparsamkeit, Spezial-Pfade, Proteinqualitätskontrolle, Cristae.
- **Sperre:** Sparsamkeit und Spezial-Pfade erst mit Enzymen; vorher Enzym-Symbol und „Braucht Enzyme (Gen groEL)“. Gen-Text von *groEL* und Hinweise der Ressourcenleiste angepasst. Sammelkauf im Stoffwechsel getrennt nach Proteinen und Enzymen.
- **Balancing:** Proteinpreise der Upgrades (außer Ertrag) nach *groEL* ×1,6 (`PROD.upProtGroel`), in Stufe 2/3 ×0,01 (`scale.upProt`); Gen Eukaryot 3e12 statt 1,5e12 DNA. Tobi-Profil: Proto-Eukaryot Tag 11,0, Eukaryot Tag 22,0 (vorher 23,0), DNA je Wechsel ×2,1–2,7. Der Bot erreicht den Eukaryoten später (Tag 18,1 statt 11,8). Balancing-Stand v0.45.0 in GAME_DESIGN.md.
- Spielstände: gekaufte Stufen bleiben, Vorräte werden nicht umgerechnet.
- Tests: `v045.test.ts`; `core.test.ts` (Sparsamkeit braucht Enzyme).

## v0.44.0 – Enzyme in der Leiste, kürzere Hinweise, trpL-Hinweis, Zyklen ab 17 (Feedback 196–199)

- **Leiste (198):** In Stufe 1 stehen mit freigeschalteten Enzymen (*groEL*) die Enzyme auf Platz 4, die Nukleotide in der Übersicht. Neuer Warnpunkt der Nukleotide, wenn der nächste Replikationszyklus nur noch auf sie wartet.
- **Chaperon- und Globin-Hinweis (199):** Zielwert und aktueller Wert stehen vorn („Ausbau möglich: bis 308/s (jetzt 92,4/s)“), auch bei 360 px sichtbar.
- **Ribosomen mit trpL (197):** Bei Aminosäure-Mangel nennt der Hinweis den Grenzertrag eines weiteren Ribosoms (`trpLRiboGain`), solange die Attenuation unter ihrer Obergrenze liegt; sonst roter Hinweis.
- **Zyklen (196):** Bis Zyklus 16 +32 % Wartezeit je Zyklus, ab Zyklus 17 nur +10 % (`CYCLE.slowFrom`, `timeRatioLate`). Simulation: Stufen-Tage unverändert (Proto-Eukaryot Tag 11, Eukaryot Tag 23), Balancing-Stand v0.44.0 in GAME_DESIGN.md.
- Tests: `v044.test.ts`.

## v0.43.0 – Längere Replikationszyklen, Offline 12 h, Simulation in Kalendertagen (Punkt 195, neue Ziele 15.12.)

- **Replikationszyklen:** erster Zyklus nach 10 min (vorher 3 min), Wartezeit +32 % je Zyklus (vorher +10 %), Nukleotide 1 % statt 0,5 % der Biomasse-Schwelle. Nach 24 h sind höchstens 13 Zyklen möglich (DNA ×2,95). Laufende Generationen behalten ihre Zyklen (keine Umrechnung).
- **Offline-Grenze** 12 h statt 8 h (weiter +4 h je *spo0A*).
- **Start-Rekord für Generation 1** (`DNA_DAMP.first` 100): Die DNA der ersten Generation wird ab 200 gedämpft wie in späteren Generationen über dem doppelten Rekord. Anzeige „Start-Rekord 100“.
- **Simulation:** Tobi-Profil in Kalendertagen (6 Sitzungen à 10 min je Tag, offline mit echter Grenze, Wechsel bei merklicher Dämpfung oder kaum noch steigender DNA), Bot mit Generationen ab 12 h; Ausgabe „Erreicht“ mit Tag und Generation der Stufen und Bosse. Tobi-Profil vorher → nachher: Proto-Eukaryot Tag 10,6 → 11,0, Eukaryot Tag 15,1 → 23,0 (Ziele 10–14 und 21–28; Balancing-Stand v0.43.0 in GAME_DESIGN.md).
- Tests: `v043.test.ts` (Zyklen-Werte, v0.42-Spielstand behält seine Zyklen, Offline 12 h, Start-Rekord).

## v0.42.0 – Replikationszyklen statt Wellen-Bonus, teurere Anabolismus-Enzyme (Feedback 193, 194)
- **Replikationszyklen (194):** Die DNA beim Wechsel wächst in sichtbaren Schritten. Ein Zyklus ist abgeschlossen, wenn Höchststand der Biomasse (10 ng × 2ⁿ, × Maßstab der Stufe), Zeit seit dem vorigen Zyklus (3 min × 1,1ⁿ) und Nukleotide (0,5 % der Biomasse-Schwelle, ab Zyklus 4; werden verbraucht) erreicht sind. Neuer DNA-Faktor „Replikationszyklen“ +15 % je Zyklus (addiert); der Faktor „Besiegte Wellen“ (`PRESTIGE.dnaPerWave`) entfällt. Neue Datei `src/core/cycles.ts`, Werte in `CYCLE` (`data.ts`). Karte Generation: Satz „Zyklus n bei … und frühestens in …“, drei Balken (Biomasse, Zeit, Nukleotide), Vorschau des nächsten Zyklus; Abzeichen am Reiter Evolution; Stoffwechsel-Glied Nukleotide zeigt den Verbrauch der Zyklen. Protokoll: Eintrag `cycle` je Zyklus (auch offline), Schnappschuss mit `cyc`.
- **Anabolismus-Enzyme teurer (193):** 100 × 2,2 je Stufe statt 50 × 1,4, dafür +10 % Biomasse / +20 % ATP je Stufe (vorher +5 % / +12 %). Aminosäure-Transporter ×1,75 (vorher 1,55), Proteinqualitätskontrolle ×1,8 (vorher 1,6) je Stufe.
- **Spielstand-Version 8:** Die laufende Generation bekommt nachgerechnete Zyklen (Biomasse und Laufzeit, Nukleotide erlassen; mindestens so viele, wie dem alten Wellen-Faktor entsprechen).
- **Simulation:** neue Kennzahlen (Zyklen je Generation und bei 1 / 2 / 4 / 11 h, zuletzt erfüllte Bedingung, Stoffwechsel-Stufen nach 1 h und am Ende); der Bot hält Nukleotide für zwei Zyklen zurück und pausiert den Auto-Kauf, solange er auf eine Spezialisierung spart. Tempo vorher → nachher: Kernhülle / Mitochondrium / Eukaryot Bot 21 / 24 / 28 → 21 / 24 / 28, Tobi-Profil 11 / 16 / 24 → 12 / 16 / 23 (Balancing-Stand v0.42.0 in GAME_DESIGN.md).
- **Tests:** `src/core/v042.test.ts` (Zyklus nur bei allen drei Bedingungen, Nukleotid-Verbrauch, Ereignis im Tick, DNA-Faktor ohne Wellen, Reset bei Wechsel und Evolution, Migration, Anabolismus-Kosten).

## v0.41.0 – Getrennte Kaufmengen, Anabolismus im Wachstum, etwas langsameres Tempo (Feedback 190–192)
- **Kaufmenge getrennt (190):** ×1 · ×5 · ×10 · Max wird für Strukturen, Upgrades (Zelle → Upgrades und Ausbau im Stoffwechsel) und Jägerzellen getrennt gespeichert; die Auswahl oben zeigt die des sichtbaren Bereichs. Leuchtende Punkte zeigen immer, ob ×1 bezahlbar ist. Alte Spielstände: bisherige Einstellung für Strukturen und Kampf, Upgrades starten mit ×1.
- **Biomasse-Hebel (191):** Neues Upgrade **Anabolismus-Enzyme** im Glied Wachstum (+5 % Biomasse, +12 % ATP-Bedarf des Wachstums je Stufe, bis 40 Stufen); die Vorschau zeigt Biomasse-Zuwachs und ATP-Mehrbedarf. Neue Wachstums-Gene mit je 5 Stufen: *ftsZ* (Stammbaum 1, ab Generation 5, ×1,3), *TOR-Kinase* (Stammbaum 2, ×1,2), *Cycline/CDK* (Stammbaum 3, ×1,3). Das Nukleoid gibt nur noch DNA, keine Biomasse mehr. Im Baum rücken Zweikomponenten-Systeme (Ebene 8) und Gentransfer (Spalte 3) zur Seite.
- **Pacing (192):** Biomasse je Zytoplasma ×0,65. Stufe 1 etwa 10–16 % langsamer (Bot Kernhülle Generation 22 statt 19, Tobi-Profil 12 statt 11), ATP-Auslastung in Stufe 1 höher (Bot 51 → 63 %, Tobi 55 → 58 %). Details im Balancing-Stand v0.41.0 (GAME_DESIGN.md). Neue Simulations-Spalte „ATP-Ausl.“.
- **Tests:** `src/core/v041.test.ts` (getrennte Mengen, Migration, ×1-Punkte, ATP-Kosten des Anabolismus, Nukleoid ohne Biomasse, neue Gene).

## v0.40.0 – Nukleotide als Glied, zählende Boni im Stammbaum, aufklappbare Ressourcenleiste (Feedback 187–189)
- **Nukleotide (187):** Neues Glied „Nukleotide“ im Stoffwechsel-Fluss: Aminosäuren → Nukleotide → DNA beim Wechsel, mit Quellen, Abzug an Aminosäuren und der Nukleotidsynthese als Upgrade. Das Glied Aufbau zeigt immer „Mehr Aminosäuren“ (Hebel) und die Verbraucher mit Anteil.
- **Zählende Boni (188):** Acht neue Gene, deren „+x %“ mit dem Fortschritt wächst, ohne Obergrenze; Boni auf dieselbe Größe addieren sich. Stammbaum 1: CRISPR-Spacer (+1 % Kampfkraft je Gegnertyp), Zweikomponenten-Systeme (+0,5 % Biomasse je Generation), Stoffwechsel-Netzwerk (+0,05 % Biomasse je Ertrag-Stufe). Stammbaum 2: Alternatives Spleißen (+0,1 % Proteine je Gen-Stufe), Epigenetisches Gedächtnis (+0,2 % Fremdgene je Boss-Sieg), Endosymbionten-Integration (+1 % ATP je Stufe Cristae). Stammbaum 3: Endogene Virus-Elemente (+0,1 % Kampfkraft je Virus-Sieg), Metabolon (+0,01 % Enzyme je Labor-Auftrag). Im Baum stehen kurze Namen (z. B. Epigenetik, Gentransfer). Jedes Gen zeigt „derzeit +x %“, Regel und Stand; die Boni stehen als eigene Zeilen in den Aufschlüsselungen.
- **Neue Zähler im Spielstand:** besiegte Gegnertypen, Boss-Siege, Virus-Siege, fertige Labor-Aufträge; alte Spielstände werden aus Chronik und Boss-Siegen geschätzt (keine neue Spielstand-Version).
- **Balancing:** Gen Eukaryot ×3 teurer, damit das Stufen-Tempo trotz der Boni bleibt. Kernhülle im Stammbaum 1 eine Ebene höher (Platz für die neuen Gene).
- **Ressourcenleiste (189):** Eine Reihe mit vier festen Ressourcen je Stufe (Prokaryot Biomasse · Aminosäuren · Proteine · Nukleotide; ab Proto-Eukaryot Biomasse · Proteine · Enzyme · Lipide), darunter ATP. Antippen klappt alle Ressourcen mit Vorrat und Rate auf; ein roter Punkt warnt, wenn eine nicht angezeigte Ressource ins Minus läuft oder leer ist.
- **Tests:** `src/core/v040.test.ts` (Zähler, Boni, Migration, Platz im Baum, Warnpunkt, Spalten, Nukleotide-Glied).

## v0.39.0 – Stoffwechsel: Upgrades zuerst, „Was hilft“ am Engpass, eindeutiges „Alle +1“ (Feedback 181–185)
- **Stoffwechsel-Fluss (181):** Im geöffneten Glied oben eine Statuszeile (Rate, Engpass ja/nein), direkt darunter alle Upgrades des Glieds (bezahlbare mit leuchtendem Punkt), Erklärungen und Aufschlüsselungen darunter zum Aufklappen. Auf dem Flussbild zeigt jedes Glied mit Upgrades eine Inhaltszeile („Zellatmung · Speicher · 2 Upgrades ›“); Glieder ohne Upgrades zeigen nur ihre Rate.
- **Kein seitliches Scrollen (182):** Zielzeilen im Evolution-Reiter mit gekürztem Namen, Preis in fester Spalte und langen Bedingungen als zweiter Zeile. Hauptbereich zusätzlich ohne seitliches Scrollen. Alle Reiter bei 360 px gemessen. Regel in den Oberflächen-Grundregeln.
- **„Alle +1“ (183):** Beschriftung nennt, was gekauft wird, und wie viele („Alle Merkmale +1 (4)“, „Alle Aufbau-Upgrades +1 (2)“). Im Stoffwechsel nur für die Upgrades des geöffneten Glieds, im Kampf getrennt über Merkmalen und Kampf-Enzymen. Betrifft ein Knopf nur ein Upgrade, entfällt er.
- **Engpass zeigt, was hilft (184):** Oben im Engpass-Glied „Was hilft“: alle Hebel, auch aus anderen Reitern (direkt kaufbar wie der Aminosäure-Transporter oder Cristae, sonst als Sprung: Zytoplasma, Gene *trpL*, *ilv*, TOM/TIM …, Sparsamkeit der Verbraucher, Labor). Dazu die Verbraucher der knappen Ressource mit Anteil. Die De-novo-Nukleotidsynthese verbraucht jetzt wirklich Aminosäuren (wie im Infotext beschrieben).
- **Erste Proto-Generation (185):** Neue Simulations-Kennzahl „Stoffwechsel-Ausbau“ (gekaufte Stufen / Höchststufen am Ende jeder Generation). Ab Spielstart kauften beide Profile in der ersten Proto-Generation 96–97 % (erste Eukaryoten-Generation 84–90 %). Neuer Faktor nur für Stoffwechsel-Upgrades in Stufe 2 (`STAGE2.scale.meta = 30.000`): erste Proto-Generation 45–46 %, bis zum Stufenende 85–96 %, Tempo unverändert. Ein höherer Maßstab für alle Enzym-/Proteinpreise half kaum und bremste den Kampf; Stufe 3 bleibt unverändert, weil jeder Faktor dort das Tempo deutlich senkte.
- **Timer (Tobi, 13.12.):** Im Reiter Evolution läuft eine Uhr mit der ganzen Laufzeit der Generation (Stunden:Minuten:Sekunden), inklusive aller Offline-Zeit, auch über die Offline-Obergrenze hinaus; darunter „davon offline …“. Die Chronik speichert ab jetzt diese echte Dauer samt Offline-Anteil. Ältere Spielstände schätzen den Beginn der laufenden Generation aus der gespielten Zeit.

## v0.38.0 – Neue Reiterleiste, Stoffwechsel als Fluss, Reiter Evolution (Feedback 178–180)
- **Reiterleiste (180):** fünf Reiter Zelle · Stoffwechsel · Kampf · Labor · Evolution. „Synthese“ heißt jetzt Labor. Optionen über das Zahnrad oben rechts. Alte Reiter-Namen werden auf die neuen abgebildet.
- **Stil A (178):** Ressourcen oben als gleich breite Kacheln in ihrer Farbe, ATP-Leiste darunter. Ruhigere Strukturkarten mit fester Kaufknopf-Breite; zwei Preise (Biomasse und Lipide) stehen im Knopf übereinander.
- **Stoffwechsel als Fluss (179):** ein Flussbild statt der Unterreiter Verdauung · Aufbau · Energie. Jedes Glied mit Rate, der Engpass rot. Antippen öffnet darunter den Ausbau mit den bisherigen Inhalten.
- **Reiter Evolution (180):** Generation (Zeitleiste der Stufen, DNA-Vorschau, „in 1 Stunde wären es etwa …“, nächste Ziele), Stammbaum und Chronik der Generationen. Die Chronik wird ab jetzt beim Generationswechsel geschrieben (letzte 50), ältere Generationen sind nicht enthalten.
- Keine Balancing-Änderung. Spielstände laden unverändert (neue Felder werden ergänzt).

## v0.37.0 – Rebalancing: Proteine, DNA, Kernhülle, Bosse (Feedback 169–173, 175, 176)
- **Proteine (169, 175):** Ein Protein braucht mindestens 5 Aminosäuren (vorher bis unter 0,01 durch den Ausbeute-Faktor). Start bei 50 : 1, die Ausbeute-Upgrades senken das bis 5 : 1, danach „Maximum erreicht“. Aminosäuren intern in feinerer Einheit (×10); Spielstände werden umgerechnet. Anzeige „Aminosäuren je Protein: aktuell X : 1 (bestenfalls 5 : 1)“.
- **DNA (171):** DNA-Polymerase und Replikation +10 % je Stufe (linear statt ×1,1 je Stufe). Über dem Doppelten des bisherigen Rekords wird die DNA gedämpft (Faktor „Über dem Rekord“ in der Aufschlüsselung). Eukaryotisches Genom ×3 / ×10 statt ×700 / ×30.000; Preise der Stufen Proto-Eukaryot (Biomasse ×3, Proteine und Enzyme ×2) und Eukaryot (×35 / ×40) und Gene ab Stammbaum 2 (÷10.000) passend dazu. DNA-Vorrat und Genomgröße bestehender Spielstände ab Proto-Eukaryot werden umgerechnet.
- **Kernhülle (172):** zusätzlich frühestens ab Generation 10, Preis 100 k DNA.
- **Bosse (173):** Boss-Wellen etwa ×10 stärker als die Welle davor (Lebenspunkte ×6,2 statt ×2,5); Endbosse in gleicher absoluter Stärke wie vorher.
- **Ressourcen (176):** Ein Aminosäure-Vorrat wird über 60 s verteilt verbraucht (keine ATP-Spitzen mehr); bei ATP-Mangel werden zuerst Proteinsynthese und Faltung gedrosselt (stringente Antwort, AMPK/mTOR), nie ganz auf null.
- **Simulation:** Tobi-Profil (`SIM_PROFILE=tobi`), Kennzahlen Käufe je Stunde, Wartezeit bis zum nächsten Upgrade, schnelle Bosse; `SIM_SET` zum Ausprobieren von Werten. Vorher/nachher im Balancing-Stand v0.37.0 (GAME_DESIGN.md). Nicht erreicht: längere Sparphasen (170, nur teilweise).
- Spielstand-Version 7.

## v0.36.0 – Kampf-Kopfzeile fest, DNA-Vorschau (Feedback 168, 177)
- **Kampf-Kopfzeile (168):** Die Kampfkraft-Plakette hat eine feste Breite; der Zuwachs „+10,3 %“ erscheint kurz über der Beschriftung, ohne etwas zu verschieben. Die Vorrats-Kapseln liegen immer im 2er-Raster.
- **Generation-Reiter (177):** Unter der Schwelle steht statt „DNA beim Wechsel: 0“ die Vorschau „Bei 3 µg wären es ca. X“; ebenso auf der DNA-Karte, am gesperrten Knopf und bei „Danach (ab Schwelle) etwa ×…“. Mehr Abstand unter der festen DNA-Leiste, die Leiste liegt sicher über den Karten.

## v0.35.0 – Keine springenden Zeilen mehr (Feedback 167)
- **Kampf-Reiter:** Die Vorrats-Kapseln oben stehen in einem festen Raster (Spalten nur nach Bildschirmbreite) und springen nicht mehr zwischen einer und zwei Zeilen. Abbau-Zeile, Kampfstatus, Boss-Rest und ATP-Warnung haben feste Zeilen.
- **Ganze Oberfläche:** Alle Ziffern gleich breit; Preise und Werte in Kapseln mit Mindestbreite. Preisknöpfe haben feste zwei Zeilen (oben die Wirkung, unten Preise und Stufe), gesperrte Knöpfe zeigen „danach …“ immer in eigener Zeile. „Alle +1“, Cofaktoren und Vorräte im festen Raster, Zahlenzeilen mit Wert rechts in fester Spalte. Geprüft auf 360 und 412 px mit Vorräten von 7 bis 10¹⁶.
- **Regel** für neue Stellen in GAME_DESIGN.md (Optik, „Wechselnde Werte“) und als gemeinsame Klassen in `app.css` (`.pbtn`, `.pc`, `.vrow`, `.vcap`).

## v0.34.0 – Lebendige Zelle, Kopfzeile in einer Zeile (Feedback 165, 166)
- **Kopfzeile (165):** „Strukturen | Upgrades“ und ×1 · ×5 · ×10 · Max wieder in einer Zeile, auch auf 360 px breiten Handys.
- **Lebendige Zelle (166):** Bausteine (Glukose, Aminosäuren, Nukleotide, Lipide, Sauerstoff) in Brownscher Bewegung, Glukose-Aufnahme an den Transportern, wachsende Aminosäure-Ketten an den Ribosomen, ATP-Funken (später am Mitochondrium), als Eukaryot Zytoplasmaströmung und Vesikel vom ER zum Golgi. Dichte nach Spielzustand, bei Mangel weniger. Geißel schlägt schneller mit mehr Geißeln, Nukleoid bewegt sich leicht. Funktioniert auch in der Zoom-Ansicht.
- **Optionen:** „Animationen: an / reduziert / aus“ (Standard an; Energiesparmodus = aus; „Bewegung reduzieren“ des Handys = reduziert).

## v0.33.0 – Fremdgen-Abbau gibt Nukleotide, Kaufmenge ×5, Strukturen frei ab Eukaryot (Feedback 160–164)
- **Fremdgen-Abbau (160):** Abgebaute Fremdgene werden zu Nukleotiden (1 je Fremdgen), auch offline; bei „Abbau aus“ entsteht nichts. Anzeige auf der Kachel „−x/s → +y/s“ mit Nukleotid-Symbol.
- **Aminosäure-Vorschau (161, Probelauf):** „reicht (+x/s)“ bzw. „Mangel (−x/s)“ statt zweier unbeschrifteter Zahlen; mit *trpL* „trpL zieht mit, bis ×N“ bzw. gelb „trpL am Limit“.
- **Punkte (162):** an den Upgrade-Filtern und den Stoffwechsel-Unterreitern, wenn dort etwas bezahlbar ist.
- **Kaufmenge ×5 (163):** Auswahl ×1 · ×5 · ×10 · Max in Zelle, Upgrades und Kampf.
- **Ab Eukaryot alles frei (164):** Bekannte Strukturen sind ab der Stufe Eukaryot in jeder Generation schon freigeschaltet (Anzahl 0); Globine, Lysosomen und glattes ER nach dem ersten Freikauf.
- **Balancing:** Asgard weiter in Generation 13; Stufe Eukaryot etwas kürzer (Mimivirus in der 19. statt 21. Eukaryot-Generation).

## v0.32.0 – Neuer Zweig Biosynthese
- **Gen Cofaktor-Synthese** (Stammbaum 2, nach *Seipin*, ab der 2. Proto-Eukaryot-Generation, 50 Mio. DNA) öffnet den neuen Reiter **Synthese** (sechster Reiter, Punkt am Symbol bei freiem Platz).
- **Aufträge:** 1 bis 4 Syntheseplätze, Dauer 3–30 min, laufen auch offline. Einsatz = 10–40 s der laufenden Produktion (Nukleotide, Biomasse, Lipide); Aminosäuren werden während der Laufzeit aus dem Zustrom abgezweigt. Cofaktoren: NAD⁺, FAD, Coenzym A, Häm, später Biotin, Pyridoxalphosphat (B6), Folat, als Eukaryot Cobalamin (B12).
- **Synthese-Baum:** Ausbau (Plätze, Tempo, Ertrag, Rückkopplung = Auto-Wiederholung, neue Synthesewege) und Wirkung (Biomasse, Enzyme, Lipide, Lebenspunkte der Jäger, Aminosäuren, Nukleotide, als Eukaryot DNA). Alles gilt nur für die laufende Generation.
- **Balancing:** Proto-Eukaryot rund 20–30 % mehr DNA je Generation, Eukaryot eine Generation früher; Asgard unverändert in Generation 13. Details im Balancing-Stand v0.32.0.

## v0.31.0 – Abbau-Schalter auf der Kachel, ruhige Karten, leuchtende Zelle mit Zoom (Feedback 157–159)
- **Restriktionsenzyme (157):** Schalter „Abbau an/aus“ direkt auf der Fremdgen-Kachel im Kampf-Reiter.
- **Karten (158):** Strukturkarten mit fester Höhe; nur der Name mit „›“ öffnet die Upgrades, nicht direkt nach einem Kauf. Kaufknöpfe mit fester Breite auch im Upgrades- und Kampf-Reiter.
- **Zellansicht (159):** Fluoreszenz-Farben, Lupe mit Vollbild, Pinch-Zoom und Namen der Strukturen; Meilensteine und Kampf-Merkmale bringen eigene Elemente (Polysomen, Enzymkomplexe, Kapsel, Mikrotubuli, …); Aufleuchten bei Kauf und Meilenstein.

## v0.30.0 – Restriktionsenzyme abschaltbar, phaC gestrichen, Generations-Tore (Feedback 154–156)
- **Restriktionsenzyme an/aus (154):** Schalter in der Fremdgen-Info im Kampf-Reiter und in den Optionen, Standard an, bleibt über Generationen und Stufen. Ausgeschaltet gibt es keinen Abbau. Die Kachel zeigt „Abbau aus“.
- **phaC gestrichen (155):** Das Gen entfällt, *spo0A* hängt an *trpL*. Gekaufte Stufen werden beim Laden als DNA erstattet (Spielstand-Version 6), keine Startbiomasse mehr.
- **Generations-Tore (156):** *relA* ab Generation 3, *rpoS* ab 4, *groEL* und Paraloge Gene ab 5; im Stammbaum 3, gezählt ab dem Übergang: V-ATPase ab der 5., Arp2/3 ab der 8., Fettsäure-Synthase ab der 10., P450 und Genomduplikation ab der 15. Eukaryot-Generation. Gesperrte Knoten zeigen „ab Gen. X“. Gekaufte Gene bleiben.
- **Preise:** kleine Gene ×1,5 (*rrn* 15, *ptsG* 12, Bakteriozin-Cluster 15, *mur* 15, *spo0A* 12). Ablauf im Bot unverändert (Asgard in Generation 13), Details im Balancing-Stand v0.30.0.

## v0.29.0 – Restriktionsenzyme bauen überzählige Fremdgene ab (Punkt 153)
- **Fremdgene:** Die Zelle behält so viel fremde DNA, wie für je eine weitere Stufe aller Kampf-Upgrades nötig ist (mindestens 3 Preise des billigsten). Was darüber liegt, bauen Restriktionsenzyme mit einer Halbwertszeit von 1 Minute ab, auch offline. Anzeige des Abbaus auf der Fremdgen-Kachel.
- **Balancing:** Vorrat vor dem Mimivirus im Median rund 40 statt 500 Upgrade-Preise; Proto-Eukaryot und Eukaryot im Bot etwas kürzer.

## v0.28.0 – Kampf-Kopfzeile mit Kampfkraft-Plakette, Fremdgene knapper (Punkt 151, 152)
- **Kampf-Kopfzeile:** Kampfkraft als Plakette mit Wellenvergleich („Welle 5: ~30“, grün/gelb/rot nach derselben Rechnung wie der Kampf-Hinweis). Daneben „Jägerzellen“ mit schmalem ×1/×10/Max-Knopf und die Vorräte als Kapseln in den Ressourcenfarben; fehlt etwas für das nächste Upgrade, ist die Kapsel rot gestrichelt.
- **Fremdgene:** Der Erstsieg-Bonus (×20) gilt nur noch für Welle 1, nicht mehr für jede neue Höchstwelle. Dafür Grundertrag 4 statt 3 je Welle. Solange der Kampf vorankommt, reicht der Vorrat meist nur für ein Upgrade; Asgard fällt weiter in Generation 12. In Wartephasen vor Bossen stapelt er sich weiter (offener Punkt 153).
- **Simulation:** neue Kennzahl „Fremdgen-Vorrat in Upgrade-Preisen“ (Median, Maximum, bei 1 / 2 / 4 h).

## v0.27.0 – Ohne β-Oxidation, TOM/TIM-Komplex, Organellen in der Zelle (Punkt 149, 150)
- **β-Oxidation gestrichen:** Lipide sind reines Baumaterial. Gekaufte Stufen des Upgrades werden beim Laden erstattet (Spielstand-Version 5).
- **TOM/TIM-Komplex** ersetzt das Gen Carnitin-Shuttle (gleiche Stelle im Stammbaum 3): Proteinimport ins Mitochondrium, Kapazität der Zellatmung ×1,2 je Stufe. Gekaufte Stufen bleiben.
- **Zellansicht:** Mitochondrium mit Cristae, glattes ER, Lysosomen und Globine sind zu sehen; ab Stufe Eukaryot hat die Zelle einen amöboiden Umriss.
- **Balancing:** Mimivirus Stärke ×80 statt ×70 (fällt nach P450).

## v0.26.0 – Stufe Eukaryot (Punkt 130)
- **Übergang:** Das Gen *Eukaryot* (nach dem Mitochondrium, 2 Bio. DNA) führt mit großem Ereignis in die dauerhafte Stufe 3. DNA, Genom, alle Gene, Mitochondrium und Einstellungen bleiben, Anzahlen und Vorräte fallen auf 0. Preise ×3.000, DNA ×30.000, ATP-Bedarf ×6.
- **Sauerstoff:** Neue Ressource über Membran (Diffusion) und die Struktur **Globine**. Zellatmung braucht 6 O₂ je Glukose; was nicht veratmet werden kann, wird vergoren. Sauerstoffkatastrophe ab Welle 15 (×2,5). Engpass-Anzeige in Energie-Reiter und Leiste. Mitochondrium als einzelnes Organell mit Cristae (Upgrade) und Genen.
- **Neue Strukturen:** **Lysosomen** (Hydrolasen aus Proteinen, schnellere Verdauung), **Glattes ER** (eigene Lipid-Synthese, mit P450 Entgiftung). **β-Oxidation** (Carnitin-Shuttle) verbrennt Lipide mit übrigem Sauerstoff. **Entgiftung:** P450 erschließt reichere, giftige Lebensräume; Giftlast in angekündigten Stufen.
- **Spezial-Pfad** mit eukaryotischen Inhalten (Gen *Genomduplikation*).
- **Stammbaum 3** (Wurzel Aktomyosin, 17 Gene bis „Zellverbund: bald“), Umschalter 1 · 2 · 3.
- **Kampf:** neue Gegner mit Profil (Viren → Verteidigung, Mykobakterien → Angriff, Pseudomonaden, Legionellen), Bosse Wimpertierchen (Welle 20) und Mimivirus (Welle 40) mit Porträt, neue amöboide Jägerzelle, **Phagozytose** und **Hydrolasen-Upgrades**.
- **Simulation:** Stufe Eukaryot 24 Generationen (Proto 20), Wimpertierchen in der 11., Mimivirus in der 24. Eukaryot-Generation, P450 kurz davor. Erste Eukaryot-Generation: Kauf alle 23 s, Wechsel nach 3 h.

## v0.25.0 – Vorräte in der Kampf-Kopfzeile, Spezial-Pfad erst als Eukaryot, Mitochondrium wirkt sofort (Feedback 146–148)
- **Kampf-Kopfzeile (146):** In der festen Kopfzeile des Kampf-Reiters stehen Fremdgene, Proteine, Beutereste und (ab Kampf-Enzymen) Enzyme mit Symbol und Zahl. Fehlt etwas für das günstigste nächste Merkmal bzw. Kampf-Enzym, ist die Zahl rot. Die großen Kacheln bleiben.
- **Spezial-Pfad (147):** Aminosäure-Synthese, Bindeproteine, Genauere Translation und Beute-Chemotaxis gibt es als Bakterium und Proto-Eukaryot nicht mehr; sie kommen mit der Stufe Eukaryot zurück (Gen *Genomduplikation*). Der Filter „Spezial“ zeigt in Stufe 1/2 nur die Spezialisierungen und öffnet mit *rpoS*. *rpoS* liegt jetzt hinter *relA* und *trpL* (120 DNA). *Paraloge Gene* gibt jetzt Proteinausbeute ×3 je Stufe (bis 5) und gleicht damit die Genauere Translation aus. Spielstand-Version 3: gekaufte Spezial-Pfad-Stufen werden erstattet.
- **Mitochondrium (148):** Wirkt sofort und dauerhaft: Zellatmung mit 30 statt 2 ATP je Glukose, Biomasse ×1,5, ohne Sauerstoff. Energie-Reiter zeigt „Zellatmung ×30“, Gen- und Ereignistexte angepasst.
- **Simulation:** Asgard in Generation 13, Kernhülle nach 16, Mitochondrium nach 28. Danach ATP-Deckung über 4 000 %, DNA ×2–2,5 je Generation.

## v0.24.0 – Erste Welle gewinnbar, Fremdgene teurer, Kampf-Hinweis, genaue Kauf-Vorschau (Feedback 139–145)
- **Upgrades-Filter (139):** Reihenfolge Ertrag · Sparsamkeit · Spezial · Alle, Standard „Ertrag“. Ein gesperrter Filter fällt auf „Ertrag“ zurück. Antippen einer Strukturkarte (und Sprünge aus anderen Reitern) behalten den Filter; nur wenn die Struktur darin gar nicht vorkommt, wird „Alle“ gezeigt.
- **Kauf-Vorschau (140):** Die Bedarfsrechnung des Ticks ist als `energyBudget` herausgelöst; `impactOf` rechnet den Zustand nach dem Kauf damit aus, statt linear hochzurechnen. Meilenstein-Sprünge (z. B. Ribosom Nr. 25), ×10/Max, Pfad-Stufen und Spezial-Pfade stimmen jetzt; erreicht der Kauf einen Meilenstein, steht „★ Meilenstein“ in der Zeile. Tests: Vorschau = Bedarf nach dem Kauf.
- **Erste Welle (141):** Welle 1–3 jeder Stufe mit LP und Schaden ×0,5 / ×0,7 / ×0,85. Stufe 2 steigt über 5 Wellen auf die volle Stärke an, statt bei Stufe-1-Welle 19 zu beginnen. Eine Jägerzelle ohne Merkmale gewinnt Welle 1 in beiden Stufen, auch mit halbem ATP (Tests).
- **Fremdgene (142):** Erster Sieg über eine Welle pro Generation ×20 (Welle 1 bezahlt das erste Merkmal). Merkmale 14, Kampf-Enzyme 70 Fremdgene × 1,3^Stufe, Grundpreis ×1 / ×2 / ×3 / ×4 ab Generation 1 / 2 / 3 / 4. Beutereste und Fremdgene stehen groß oben im Kampf-Tab.
- **Energiekette (143):** Rot ist immer das tatsächlich begrenzende Glied (Umgebung oder Aufnahme) mit Sprungknöpfen. Ein besserer Gärungsweg erscheint nur noch als neutrale Alternative mit Vor- und Nachteilen. „Umgebung“ sagt jetzt, ob mehr oder weniger Zucker erreichbar ist, als die Membran aufnimmt.
- **Spielprotokoll (144):** `open` mit Spielversion (`v`), neuer Eintrag `update` (von → nach). Schnappschuss alle 5 Minuten aus der Spielschleife, zusätzlich nach dem Nachrechnen einer Pause. `npm run analyze` zeigt Versionen, Updates und die Zahl der Schnappschüsse.
- **Kampf-Hinweis (145):** Für die aktuelle bzw. die wartende Boss-Welle: „Gegner aufgelöst nach X s“ und „Deine Zellen halten Y s“ mit derselben Rechnung wie der Kampf (`battleForecast`, Test gegen echte Kämpfe). Satz „Angriff bringt mehr“ / „Verteidigung bringt mehr“ / „ausgeglichen“, passende Merkmale und Kampf-Enzyme mit Rahmen und „empfohlen“, an jedem Merkmal „Welle X 0,5 s schneller“ bzw. „hält 2 s länger“.
- **Simulation:** Welle 1 fällt in jeder Generation mit der ersten Jägerzelle. Fremdgene und Proteine bremsen in Generation 1 und 4–9 etwa gleich oft (vorher Proteine 4- bis 8-mal so oft), in Generation 2–3 und 10–12 weiter überwiegend Proteine. Asgard weiter in Generation 12.

## v0.23.0 – Fremdgene, Beute nur Nukleotide, Upgrades-Filter, Energie-Kette (Feedback 131–138)
- **Fremdgene (136):** Neue Kampf-Ressource (horizontaler Gentransfer, *Vibrio cholerae* mit Typ-VI-Sekretionssystem). Jede besiegte Welle gibt 3 × 1,3^(Welle−1) Fremdgene, Bosse ×5, Finale (Asgard, Alphaproteobakterium) ×10; in Stufe 2 zählt die Welle der Stufe. Merkmale kosten zusätzlich 8 × 1,3^Stufe, Kampf-Enzyme 40 × 1,3^Stufe Fremdgene; Jägerzellen bleiben bei Biomasse. Nur im Kampf-Tab sichtbar (mit „was ist das?“), verfallen beim Generationswechsel. Neues Symbol (DNA-Stück). Protokoll: Aktionen mit `fg`, Schnappschuss mit Fremdgenen und Beuteresten, Auswertung zeigt ausgegebene Fremdgene.
- **Beute (135):** Wellen und Bosse geben keine Biomasse mehr. Beutereste werden nur noch von Nukleasen zu Nukleotiden verdaut. Die Protease ist ganz entfernt (Daten, Tore, Texte, Tests, Simulation). Ersatz-Tore: Ribosomen-Ertrag ab Stufe 10 und Ribosomen-Spezialisierung brauchen Nukleasen. Alte Spielstände bekommen Kauf- und Stufenkosten der Protease erstattet (Spielstand-Version 2). Ausgleich: DNA-Faktor je besiegter Welle +9 % statt +5 %.
- **Spezialisierungen (137):** In der Reihenfolge Membran → Ribosomen → Geißel → Zytoplasma kostet jede das Dreifache an Proteinen der vorigen (6 k / 18 k / 54 k / 162 k) und mehr Biomasse (2 / 5 / 12 / 30 µg).
- **Upgrades (131):** Kein „Upgrades“-Knopf mehr auf den Strukturkarten. Antippen der Karte springt in den Upgrades-Reiter zur Struktur und lässt sie kurz aufleuchten. Filter Alle · Ertrag · Sparsamkeit · Spezial, fest mit ×1/×10/Max; noch nicht freigeschaltete Arten grau. +1 bleibt auf der Karte.
- **Farben (132, 134):** Echter Mangel rot, auch die ATP-Zeile der Leiste bei Auslastung über 100 %. „Nächster Kauf löst Mangel aus“ gelb statt orange.
- **Kauf-Wirkung (133):** Kurz mit Symbolen: `[ATP] +12G/s → 87 %` und `[AS] 4,1G / 5,0G/s`, „Mangel“ nur bei Bedarf über Bildung.
- **Energie-Tab (138):** Kette Umgebung → Aufnahme (Membran) → Umwandlung (Gärung) → ATP mit Werten. Das begrenzende Glied ist markiert, mit einem Satz und Sprungknopf. Beim Verbrauch: größter Anteil markiert und Hinweis, wo Sparsamkeit noch geht.
- **Simulation:** Generation 1 Wechsel nach 2 h 30 wie bisher, DNA nach 4 h / 11 h 36 / 141 (vorher 43 / 132). Asgard fällt weiter in Generation 12. Fremdgene bremsen Kampf-Upgrades spürbar, Proteine bleiben aber der häufigere Engpass. Nach 15 min oder 1 h Pause höchstens eine neue Spezialisierung (Ausnahme Generation 10 mit 2), nach 4 h Pause im späten Spiel mehrere.

## v0.22.0 – Balancing nach Simulation, Upgrades-Reiter, Auto-Knopf (Feedback 102, 104–106, 108, 110–115, 117, 119, 120, 122, 124–129)
- **Simulation erweitert:** DNA, Kampfkraft und Welle bei 1 / 2 / 4 / 11 h Laufzeit; Generation von Asgard-Sieg, Kernhülle, Alpha-Sieg, Mitochondrium; Anteil der Biomasse aus dem Kampf; Kampfdauer; Kaufhandlungen und Wartezeit nach 15 min / 1 h / 4 h Pause; erreichbarer Zucker zu Aufnahme; Kampfkraft pro Ressource (Jägerzelle gegen Merkmal). Vorher/Nachher im Balancing-Stand von GAME_DESIGN.md.
- **Kampf (106, 108, 113, 119):** Wellen ×1,62 je Welle, ab Welle 35 steiler. Asgard ×20 einer normalen Welle 40 (vorher ×6·10¹⁰), Sieg in der Simulation in Generation 12, Kernhülle nach Generation 15. Kämpfe halb so schnell, Bosse langsamer. Beute nur noch 3–10 s der eigenen Produktion (Boss ×3), Biomasse aus Kampf 22–49 % statt 64–98 %. Jägerzellen und Merkmale gleich lohnend.
- **DNA und Stammbaum (106, 110, 126):** *dnaE* schwächer, neues Gen *gyrA* weiter oben im Baum als DNA-Faktor, höhere Preise. Stufe 2: Preise ×70, DNA ×700; Mitochondrium nach 7 Generationen Proto-Eukaryot.
- **Upgrades (102, 104, 105, 111, 114, 115, 122, 125):** Enzym-Kosten höher, Kostenkurven je Art verschieden, Sparsamkeit und Spezial erst nach einigen Ertrag-Stufen. Spezialisierungen gestaffelt (20/25/30/50 Stück), fester Preis pro Generation, Aufwertung in Stufen (je ×30). ×10/Max ab Generation 3. Neuer Reiter „Upgrades“ in der Zellübersicht.
- **Auto-Knopf (117):** Gen *lac-Operon* (1.500 DNA). Schalter „Auto“ je Struktur, alle 5 s eine Stufe, „Ohne Limit“ oder „Limit 50 %“. Ersetzt „Alle +1“ bei den Strukturen.
- **Anzeigen (120, 128):** ATP-Leiste mit Bildung und Auslastung; Kauf-Wirkung auf ATP und Aminosäuren; Kampfkraft fest oben im Kampf-Tab mit „+x %“.
- **Stoffwechsel (124, 127, 129):** Lipide ohne Speichergrenze, Lipidtröpfchen und Seipin erhöhen die Lipid-Bildung. Milchsäuregärung gedämpft. Membran und Geißel wechseln sich als Zucker-Engpass ab.
- **Offen:** Rückkehr nach Pause im Bot weiter 10–28 Kaufhandlungen (Ziel 5–10); bitte im echten Spiel mit Auto und ×10/Max prüfen.

## v0.21.0 – Spielprotokoll und Fehlerbehebungen (Feedback 98–101, 103, 107, 109, 112, 116, 118, 121, 123)
- **Spielprotokoll (118):** Jede Spieleraktion mit Zeitstempel (Käufe aller Art mit ID, neuer Stufe, Kosten, Währung und Kaufmenge; „Alle +1“ samt der dadurch gekauften Stufen; Gene, Generationswechsel, Gärung, Kampf-Schalter, Wellenwahl, Boss-Start/„Später“; Reiter und Fenster; App geöffnet/geschlossen mit Abwesenheit). Dazu jede Minute ein Schnappschuss (Ressourcen und Raten, DNA, ATP-Angebot und -Bedarf, Generation, Stufe, Welle, Kampfkraft, Zahl der Tipps auf die Zelle). Nur lokal, als Tagesblöcke über 7 Tage. Optionen: „Protokoll exportieren“ (Teilen bzw. Herunterladen als JSON) und „Protokoll löschen“. Auswertung: `npm run analyze -- datei.json` (Klicks und Käufe pro aktiver Minute, Käufe pro Rückkehr, Zeit bis zum nächsten Kauf, Käufe nach Art, Fenster pro Kauf, Verlauf je Generation).
- **Boss-Pause (107):** Vor einer Boss-Welle, die in dieser Generation noch nicht besiegt ist, hält der Kampf an, auch bei „Automatisch weiter“. Der Schwarm spielt bis dahin die Welle davor und sammelt Beute. Anzeige mit Stärkevergleich, Einschätzung („etwa 1,5-mal so stark wie dein Schwarm“) und nach einer Niederlage dem Rest-Leben des Bosses; „Kampf beginnen“ oder „Später“. Ausnahme: Ist der Schwarm mindestens 3-mal so stark, geht es ohne Pause weiter. „Zum Kampf“ im Boss-Fenster springt in den Kampf-Tab.
- **phaC (109, 121):** Direkt nach dem Wechsel gekauft (erste 10 Minuten), wird der neue Startvorrat nachgereicht. Wirkt nur als Prokaryot; in Stufe 2 startet jede Generation bei 0 Biomasse (im Stammbaum vermerkt).
- **Anzeigen:** Vorrat und Rate auf den Karten „DNA-Polymerase“ und „Replikation vorbereiten“, DNA und Nukleotide fest oben im Generations-Tab (98). Kaufknopf bleibt einzeilig, das Spezialisierungs-Abzeichen steht in der Pfad-Zeile (100). Ausbau-Möglichkeiten (Chaperone) als grüner Tipp mit Einheit, Infos neutral, rot nur bei echten Problemen (101). Meilenstein-Balken für Lysozym und Katalase (103). Zahlen bis T (Tera), e-Schreibweise ab 1e15 (116). Stoffwechsel-Reiter: Verdauung · Aufbau · Energie (123). ×1/×10/Max klebt beim Scrollen unter der Zellansicht bzw. oben im Kampf-Tab (112, zweiter Teil).
- **Durchblinken beim Öffnen der Upgrades (99):** Einblend-Animation und Fensterhintergrund laufen nicht mehr auf demselben Element; solange ein Fenster offen ist, ruhen die Animationen der Zellansicht und die Zelle wechselt nicht zwischen groß und klein. Auf dem Desktop nicht nachstellbar, bitte auf dem Handy prüfen.

## v0.20.0 – Feste Seite, flüssiges Scrollen, stärkere Gene (Feedback 95–97)
- **Seite bleibt stehen (96):** `html` und `body` scrollen nicht mehr, der App-Rahmen ist fest auf den sichtbaren Bereich gelegt (`position: fixed; inset: 0`), nur der Inhalt scrollt. Leiste und Navigation bleiben an ihrem Platz, auch wenn die Browserleiste am Handy ein- und ausfährt.
- **Flüssiges Scrollen im Zelle-Tab (95):** Die Zellansicht ändert ihre Höhe nicht mehr bei jedem Scrollschritt, sondern wechselt nur zwischen groß und klein (ab 160 px klein, unter 60 px wieder groß). Scroll-Ereignisse werden höchstens einmal pro Bild ausgewertet.
- **Gene stärker (97):** *ptsG* ×1,4 pro Stufe (vorher ×1,15, jetzt max. 6), *rrn*-Operons ×1,4 (vorher ×1,2), *Sec61* ×1,4 (max. 7). Genom-Bonus am Anfang steiler, später flacher: 1 + 0,25 × kbp^0,3 (vorher 1 + 0,1 × kbp^0,37; bei 41 kbp ×1,76 statt ×1,39).
  - Simulation, Generation 2 gegenüber Generation 1: 1. Zytoplasma 58 s statt 1 min 40 s, Ribosomen 2 min 5 s statt 3 min 45 s, Amylase 14 min statt 24 min, 1. Jägerzelle 40 min statt 1 h 16 min (1,7–1,9× schneller), Wechsel möglich nach 1 h statt 2 h 30 min.
  - DNA bei 1 h / 2 h / 3 h / 4 h Laufzeit: Generation 1: – / – / 41 / 68, Generation 2: 20 / 77 / 239 / 301, Generation 3: 79 / 298 / 756 / 1.346. Länger spielen lohnt sich, mit abnehmendem Zuwachs.
  - Endbosse nachgestellt: Asgard-Archaeon ×6·10¹⁰ (Sieg in Generation 12), Alphaproteobakterium ×10.000 (Sieg und Mitochondrium in Generation 18, also 6 Generationen als Proto-Eukaryot).
- Simulation spielt am Ende jeder Generation eine Kopie bis 4 h weiter, um die DNA bei längerer Laufzeit zu messen.

## v0.19.0 – Evolution zum Proto-Eukaryoten
- **Übergang:** Asgard-Sieg + Gen *Kernhülle* (jetzt 200 Mio. DNA, bindet die Rest-DNA der Bakterienzeit) → großes Evolutions-Ereignis mit Animation (die Kernhülle schließt sich um das Nukleoid, das raue ER wächst). DNA, Genomgröße und alle Gene bleiben, alle Anzahlen und Vorräte fallen auf 0; jede weitere Generation startet als Proto-Eukaryot. Im Generations-Tab steht der nächste große Schritt prominent mit beiden Bedingungen.
- **Umbau der Strukturen:** Nukleoid → Zellkern, Ribosomen → Raues ER, Zellmembran → Plasmamembran, Geißel → Geißel (9+2), Chaperone (jetzt TRiC), Zytoplasma bleibt, Plasmide fallen weg. Eukaryotische Meilensteine und Spezialisierungen (Endozytose, Elongationsfaktoren, Zwei Geißeln). Neu: **Fettsäure-Transporter** und **Golgi-Apparat** (Enzyme und Schaden der Jägerzellen). Eigene Zellansicht mit Zellkern, Kernporen, ER, Golgi-Stapeln und Lipidtröpfchen; neue Icons.
- **Lipide:** neue Ressource (kleiner Teil aus dem Zytoplasma, Großteil über Fettsäure-Transporter), begrenzter Speicher (Stoffwechsel-Upgrade Lipidtröpfchen, Gen Seipin). Membran-Strukturen brauchen ab dem 10. Stück zusätzlich Lipide, ab dem 50. dreimal so viel.
- **Leiste in Stufe 2:** Biomasse · Proteine · Enzyme · Lipide; Aminosäuren nur als Warnung unter Proteine („AS −…/s“).
- **Neuer Stammbaum** (Wurzel Kernhülle) mit Umschalter Stufe 1/2: Sec61, FATP, Aktin, Histone, COPII, Seipin, Tubulin, Topoisomerase II, SRP, Dynein, Spleißosom, an der Spitze Mitochondrium (braucht den Alpha-Sieg), darüber „Eukaryot: bald“.
- **Kampf:** Wellen neu ab 1 mit Streptokokken, Staphylokokken, Spirochäten, Myxobakterien und neuen Bossen; Finale **Alphaproteobakterium** in Welle 30 mit Porträt, Intro und Leuchtfigur. Merkmale heißen eukaryotisch (Zellkortex, Porenbildner, Glykokalyx), eigene Jägerzellen-Figur.
- **Balancing (Simulation über 22 Generationen):** Alle Preise und die Wechsel-Schwelle in Stufe 2 ×300 (die Gene der Bakterienzeit wirken weiter), DNA-Faktor „Eukaryotisches Genom“ ×10.000. Evolution nach Generation 11; erste Proto-Eukaryot-Generation: Wechsel möglich nach 1 h 43 min, Kauf alle 19 s, 26-mal etwas Neues (vgl. Generation 1: 2 h 30 min). Alphaproteobakterium besiegt in Generation 19, also nach 8 Generationen als Proto-Eukaryot.
- Alte Spielstände laden als Stufe 1.

## v0.18.0 – Alle +1, neue Leiste, Stammbaum-Balancing (Feedback 88–94)
- **Alle +1 (88):** Je Art von Upgrade ein Knopf: Strukturen, Ertrag, Sparsamkeit, Spezial (Zelle), Enzym-Stufen und Stoffwechsel (Stoffwechsel), Merkmale und Kampf-Enzyme (Kampf). Am Knopf stehen die Gesamtkosten in einer Währung; er geht nur, wenn das ganze +1 bezahlbar ist, sonst steht darunter, was fehlt. Gesperrtes (Gen fehlt, Tor offen, Höchststufe) zählt nicht mit. Gene haben keinen solchen Knopf.
  - Simulation, Rückkehr nach einer Pause in Generation 1: 15 min → 4 Tipps statt 9 Kaufhandlungen, 1 h → 9 statt 13, 4 h → 16 statt 20 (spätere Generationen 4–26 statt 13–27).
- **Stammbaum nach Generation 1 (89):** DNA-Basis 10 → 2; *dnaE* ×1,5 je Stufe (vorher ×1,1, max. 6, 12 DNA), DNA-Polymerase und Replikation ×1,1 je Stufe (vorher ×1,06). Teurer: *rrn* 10, *ptsG* 8, Bakteriozin 10, *mur* 10, *rpoS* 40, *relA* 50, *groEL* 80, Paraloge Gene 300.
  - Simulation: nach Generation 1 41 DNA, 4 Käufe (*dnaE*, *rrn*, *ptsG*, Bakteriozin-Cluster). DNA beim Wechsel 41 / 129 / 341 / 583 / 3.931 / 115.000 / 2,8 Mio. *relA* + *groEL* (130 DNA) sind nach Generation 2 erreichbar; der Bot kauft sie nach Generation 3.
  - Endboss neu eingestellt (Stärke ×6·10⁹): in der Simulation besiegt in Generation 11.
- **Neue Leiste (92, löst 90 und 91):** Oben vier feste Spalten (Biomasse · Aminosäuren · Proteine · Enzyme, noch nicht freie bleiben leer), darunter ATP als Energiebalken über die ganze Breite mit Zahl, bei Mangel orange mit Deckung. Engpass: „leer“ und „−1,16/s“ in Rot; alle Raten mit „/s“.
- **Chaperone (93):** Karte zeigt die Kapazität („faltet … → … · Kapazität …“). Hinweis „Zu wenig Chaperone“ mit der möglichen Menge; beim Höchstwert (die Hälfte der neuen Proteine) neutral „Mehr Enzyme gibt es nur mit mehr Ribosomen“. Die Enzym-Kosten bleiben: In der Simulation stapeln sich Enzyme ab Generation 4 eher (Überschuss), es gibt keinen Mangel.
- **Flüssig (94):** Alle Daueranimationen (Geißeln, Pulsieren, Leuchten, Kampf, Vesikel) wieder weich statt in Stufen. Sie ändern nur `transform`/`opacity`; der Energiesparmodus schaltet sie weiterhin ganz ab.

## v0.17.0 – Endboss Asgard-Archaeon (Feedback 84)
- Neuer Endboss der Bakterienzeit in **Welle 40**: das Asgard-Archaeon, vermutlich nah am Vorfahren aller Eukaryoten. Stärke ×2,2·10⁸ gegenüber einer normalen Welle 40, Beute ×20.
- **Ein Sieg reicht** und bleibt für alle Generationen gespeichert.
- **Kernhülle** im Stammbaum zeigt beide Bedingungen (Sieg ✓/✗, DNA-Kosten) und einen Tor-Knopf zum Kampf; der Knoten bleibt „bald“ (Stufe 2).
- **Intro** beim ersten Erreichen von Welle 40: Porträt mit weichem runden Rand, Name, ein Satz Biologie.
- **Im Kampf:** Porträt groß mit radialer Maske, darüber die Fluoreszenz-Figur mit schwingenden Ausstülpungen, S-Layer-Gitter und Aktin-ähnlichen Fäden (auch auf `kampffiguren.html`).
- Balancing per Simulation über 15 Generationen (`SIM_GENS=15 npm run sim`): Sieg in Generation 13 (Ziel 10–15).
- Korrektur: Chaperone falten höchstens die Hälfte der neu gebildeten Proteine. Vorher falteten sie in späten Generationen (mit *dnaK*/*rpoH*) alle Proteine weg, und der Lauf blieb stehen.

## v0.16.0 – Akku, Engpass-Anzeige, Faktoren, Spezialisierungs-Gen (Feedback 81–83, 85–87)
- Performance (83): Spielschleife 5-mal pro Sekunde statt in jedem Bildschirmbild (Logik weiter in 0,1-s-Schritten, Pause im Hintergrund), Leuchten ohne Weichzeichner und ohne Aquarell-Filter, Pulsieren der Zelle als eigene Ebene, dezente Daueranimationen in Stufen, Energiesparmodus (Anzeige 2-mal pro Sekunde, keine Zier-Animationen).
  - Gemessen (Chromium, 360 px, fortgeschrittener Spielstand, Anteil Hauptprozess über 10 s): Zelle 13,7 % → 7,1 %, Kampf 15,2 % → 12,4 %, Generation 8,2 % → 3,4 %; mit Energiesparmodus 1–2 %. Skriptzeit halbiert.
- Engpass (86): Aminosäuren zeigen bei Fehlmenge „leer“ (rot) und „fehlen X/s“, Vorräte unter 1 s Bedarf zählen als leer.
- Hinweise (81): Zahlen in eigener Zeile rechtsbündig, Satz darunter fest (Leisten-Details, Strukturkarten, Energie und Engpass im Stoffwechsel).
- Leiste (82): mehr Innenabstand, ATP-Balken endet innerhalb der Rundung.
- Faktoren (85): Boni und Abzüge überall als Faktor (zentrale Formatierung `fmtFactor`, höchstens 2 Nachkommastellen). Transporter- und Qualitätskontroll-Stufen dafür auf ×1,02 bzw. ATP ×1,01 je Stufe gerundet.
- Spezialisierungen (87): brauchen das neue Gen *rpoS* (σS, 25 DNA, Kreuzung *rrn* + *ptsG*); Tor-Hinweis mit Sprung zum Stammbaum. Proteinkosten jetzt nach der tatsächlich möglichen Proteinbildung.

## v0.15.0 – Kampfbildschirm (Feedback 73, 79)
- Kampffiguren als SVG im Fluoreszenz-Stil (`src/ui/combatArt.ts`): Jägerzelle mit wachsenden Merkmalen (Geißeln, Zellwand, Kapsel, Toxin-Bläschen, Lysozym, Katalase), Gegner (Kokken-Kolonie, Stäbchen-Schwarm, Spirillen, Vibrionen, Rivalen-Kolonie), Bosse (Bdellovibrio, Myxobakterien, Streptomyces mit Antibiotika-Wolke, Phage T4, Biofilm, Cyanobakterien-Matte). Gegnerfarbe wandert mit der Welle von Rosa nach Violett, Größe wächst leicht; Bosse groß.
- Animationen: Schwimmen, Vorstoß, Treffer-Aufblitzen, Toxin-Partikel, aufsteigende Schadenszahlen, Lyse mit Bruchstücken, Siegesleuchten; aus bei „Animationen reduzieren“.
- Übersichtsseite `kampffiguren.html` (dunkel und hell).

## v0.14.0 – Ruhigeres Tempo, Nachteile der Gärung, Kampf-Enzyme (Feedback 71, 72, 74, 75, 76, 78, 80)
- Tempo (80): Ab Generation 2 wächst der Anstieg aller Kosten pro Stufe leicht (×(1 + 0,03 je Generation), höchstens ×1,12). Simulation misst jetzt Käufe nach einer Pause (15 min / 1 h / 4 h) und die Zeit bis zum nächsten bezahlbaren Kauf. Abwärtsspirale (ATP-Mangel → schwächere Geißeln → weniger Zucker) begrenzt.
- Spezialisierungen (72): Proteinkosten = Proteinbildung der Ribosomen in 20 min bei voller Auslastung, mindestens der bisherige Grundwert.
- Gärung (76): Milchsäure −10 % Biomasse-Wachstum, Ethanol −15 % Lebenspunkte der Jägerzellen; Wertezeile zeigt beides.
- Chaperone (75): Upgrade „Proteinqualitätskontrolle“ (+1,5 % Enzyme je Stufe), Gene *dnaK/dnaJ* (Faltung ×1,2) und *rpoH* (Faltung und Lebenspunkte ×1,1, Kreuzung mit Kampf), Anzeige „faltet X Proteine/s → Y Enzyme/s“.
- Kampf-Enzyme (78): Lysozym (Schaden ×1,12, gegen Bosse zusätzlich ×1,05) und Katalase & SOD (erlittener Schaden ×0,92), mit Enzymen bezahlt, Meilenstein alle 10 Stufen.
- Fehler (71): Meilenstein-Ton der Merkmale kam eine Stufe zu früh.
- Leiste (74): feste Spalten, Schrift in voller Größe, Zahlen ohne Leerzeichen vor der Einheit; mit fünf Werten zeigt ATP nur Icon und Balken.
- Optionen: „Neues Spiel starten“ ganz oben, mit Sicherheitsabfrage.

## v0.13.0 – Neue Ebene Enzyme (Feedback 70)
- Neue Ressource **Enzyme** und neue Struktur **Chaperone** (GroEL/GroES): falten einen Teil der neu gebildeten Proteine zu Enzymen (2 Proteine → 1 Enzym), kosten ATP (neuer Verbraucher „Faltung“). Der Proteinvorrat wird nie angetastet.
- Freischaltung über das Gen **groEL/groES** im Stoffwechsel-Ast (nach *relA*, vor *amyE*). Gekauft in den ersten 10 Minuten einer Generation: gilt sofort, sonst ab der nächsten. So wechselt die Währung nie mitten im Lauf.
- In der Enzym-Ära kosten Sparsamkeit, Spezial-Pfade, Enzym-Stufen und Stoffwechsel-Upgrades Enzyme (gleiche Zahlen wie vorher in Proteinen). Ertrag-Pfade, Merkmale und das erste Bilden der Verdauungsenzyme bleiben bei Proteinen. Generation 1 unverändert.
- Leiste mit fünf Werten (kompakter), Protein-Bilanz zeigt den Rest nach der Faltung; Chaperone-Fässer in der Zellansicht; Meilensteine der Chaperone; Icon im Fluoreszenz-Stil.

## v0.12.0 – Fluoreszenz-Icons, teurere Sparsamkeit (Feedback 68, 69)
- Alle 27 Icons neu als SVG im Fluoreszenz-Stil (32er-Raster, einheitliche Strichstärke, Leuchten als zweite, breite, transparente Linie). Biologisch vereinfacht: Ribosom mit Untereinheiten und mRNA, Lipid-Doppelschicht mit Transporter, Geißel mit Motor, Plasmid mit Genen, ATP mit drei Phosphaten, Nukleotid, Enzym mit Substrat u. a.
- Übersichtsseite `icons.html` (dunkel und hell, drei Größen); Erzeugung per `python3 tools/make-icons.py src/assets/icons`.
- Neue Farbe für die kommende Ressource Enzyme (`--r-enzym`).
- Sparsamkeit: Startkosten 150/200/250 Proteine (vorher 20/25/30), Anstieg ×1,8 (vorher ×2).

## v0.11.0 – Klarere Anzeigen, Aminosäure-Balance, Musik und Sound (Feedback 57–67)
- Leiste: Aminosäure-Bilanz aus Bildung und Bedarf (grün/rot).
- Gärungswege mit Pfeil-Vorschau aus den aktuellen Zahlen, ehrlicher Hinweis, wenn eine Option nichts bringt; „★ meiste Energie“.
- Stoffwechsel nach Funktion: Unterreiter Energie · Verdauung · Aufbau (Aufnahme, Synthese und Speicher).
- „Erreichbarer Zucker“ statt „Nahrung ×N“, überall einheitlich; Erklärung in der Geißel-Ansicht.
- Kennzahl-Karten für DNA und Nukleotide; Stammbaum mit fester DNA-Anzeige, Kosten an jedem Knoten, Sprung dorthin nach dem Generationswechsel.
- Tor-Hinweise als Satz mit Ort und Sprung („Braucht 3 Nukleoide (Zelle-Tab, du hast 2)“).
- Merkmale erst ab der ersten Jägerzelle und teurer; *amyE* teurer und hinter *relA*.
- Stoffwechsel-Upgrades prozentual; neues Gen *trpL* (Attenuation); *rrn* ×1,2; Genom-Bonus für Bildung und Verarbeitung gleich; Zytoplasma-Spezial flacher; Genom-Bonus kbp^0,37. Generation 1 unverändert.
- Musik und Soundeffekte per Web Audio, getrennt schaltbar mit Lautstärke.

## v0.10.0 – Energie als Engpass, Stoffwechsel-Upgrades, Tore, Gen-Stammbaum (Feedback 51, 53, 54, 56)
- ATP-Bedarf wächst mit der Arbeit pro Stück; globale Boni wirken auf Angebot und Bedarf. Flachere Membran-/Geißel-Meilensteine, *ptsG* gedeckelt, Sparsamkeit max. 6 Stufen. Nahrungsangebot schwankt ±25 %. Deckung in der Simulation meist 80–150 %.
- Enzym-Stufen (Amylase, Proteasen, Nukleasen), Glykogenspeicher, Aminosäure-Transporter, De-novo-Nukleotidsynthese, neuer ATP-Verbraucher „Synthese & Transport“.
- Gärungswege als Wahl: einfach, Milchsäure, gemischte Säuren, Ethanol.
- Unterschiedliche Kostenkurven und Tore zwischen Zelle, Stoffwechsel und Kampf, auf den Knöpfen angezeigt.
- Gene als Stammbaum mit vier Ästen, Kreuzungen und neuen Genen (*phaC*, IS-Elemente, *crp*, *ilv*, Exoenzyme, *luxI/luxR*, *dnaE*, *tra*, *gyrA*); Kernhülle als Ziel (noch gesperrt).
- Balancing: Genom-Bonus kbp^0,4, DNA-Polymerase/Replikation ×1,06 je Stufe; Simulation über 5 Generationen.

## v0.9.0 – Schlanke Leiste, wachsende Zelle, Wirkung auf Knöpfen (Feedback 45–50, 52, 55)
- Ressourcenleiste nur noch mit Biomasse, Aminosäuren, Proteinen und ATP, ohne Wischen. Beutereste im Kampf- und Stoffwechsel-Reiter, Nukleotide im Generations-Reiter.
- Kurzhinweise (z. B. Meilensteine) unten über der Navigation; die betroffene Ressource leuchtet in der Leiste auf.
- Upgrade-Knöpfe (Pfade, Merkmale, Gene) zeigen die Wirkung („×1,25 Biomasse + Aminosäuren“, „−15 % ATP-Bedarf“) und die Stufe klein.
- Meilenstein-Balken zeigt den Weg vom letzten zum nächsten Meilenstein.
- Generationswechsel nur, wenn die Schwelle (3 µg) aktuell vorhanden ist; die DNA hängt weiter am Höchststand.
- Effekt in der Zelle nach Spezialisierung (beim Schließen der Upgrades-Ansicht) und bei Meilensteinen 100/500/1000.
- Zellansicht: jeder Kauf sichtbar (Zytoplasma-Partikel, bis 10 Geißeln, 24 Ribosomen, 12 Transporter …), danach Verstärkungs-Runden und Rang-Farben.
- Layout: Kauf-Knopf bleibt in der Karte, Leiste ohne Rest-Strich; geprüft bei 360 px.

## v0.8.0 – Membran-Leiste, feste Zellansicht, klare Sperren (Feedback 38–44)
- Ressourcenleiste als einzeilige „Membran“: Biomasse links (groß, mit Rate), Aminosäuren/Proteine/Beutereste/Nukleotide in der Mitte (wischbar), ATP rechts mit dünnem Deckungsbalken (orange + „!“ bei Mangel). DNA nur noch im Generations-Reiter. Neue Leuchtfarben.
- Zellansicht im Zelle-Reiter oben fixiert, schrumpft beim Scrollen; Käufe erscheinen mit kleiner Animation.
- Strukturen als kompakte Zweizeiler (Name, Anzahl, Haupteffekt, Kaufknopf; Pfade mit Stufe + Knopf „Upgrades“ mit Markierungspunkt), Meilenstein als dünner Balken, Hinweise nur bei Bedarf.
- Upgrades-Ansicht kurz: Pfade, Spezialisierung, nächste Meilensteine, kurze Erklärung.
- Knöpfe mit fehlender Bedingung gestrichelt gesperrt, Bedingung zuerst („Noch 15 Zytoplasma · dann …“).
- Kampfstatus nach Niederlage mit Farm-Welle und Siegen bis zum neuen Versuch.

## v0.7.0 – Dunkelfeld, Upgrades auf der Karte, Meilensteine bis 1000 (Feedback 33–37)
- Neues Standard-Design: Dunkelfeld/Fluoreszenz (dunkles Petrol, leuchtende Farben, leuchtende Zelle). Helles Papier-Design als Option.
- Upgrade-Pfade (Ertrag, Sparsamkeit, Spezial) als kompakte Knöpfe direkt auf der Strukturkarte; Detailansicht nur noch mit Erklärung, Spezialisierung und Meilensteinen (nächste 3, Rest auf Antippen).
- Meilenstein-Ketten bis 1000 Stück mit biologischen Namen; Plasmide und Nukleoid mit eigener, kürzerer Kette.
- Generations-Reiter: DNA-Faktoren, Polymerase/Replikation und Gene farbcodiert mit Vorher/Nachher.
- Versionsanzeige (Optionen und klein am Rand) und einmaliges „Was ist neu“ nach Updates.

## v0.6.0 – Meilensteine, Spezialisierung, Upgrade-Pfade (Feedback 23–32)
- Kampf-Merkmale mit Meilenstein alle 10 Stufen (×2), kein Pop-up nach Siegen.
- Benannte Struktur-Meilensteine, Spezialisierung pro Generation (Dichtes Zytoplasma, Doppelmembran, Bindungsbooster, Peritriche Begeißelung).
- Pfade Ertrag/Sparsamkeit/Spezial, freigeschaltet über die Gene *relA* und Genduplikation.
- Zahlenformat k/M/G/e, Freischalten gibt direkt 1 Stück, teurere Proteasen/Nukleasen.
- Generationswechsel ab 3 µg; Wellen-Belohnungen an die eigene Produktion gekoppelt.

## v0.5.0 – Klare Anzeigen (Feedback 17–22)
- Zytoplasma zeigt Biomasse und Aminosäuren, Aminosäure-Synthese als eigener Hebel.
- Energie: Erzeugt/Benötigt und Status in Worten; ATP-Kästchen zeigt die Deckung.
- Ein Kästchen = eine Menge; Ribosomen/Membran in ganzen Sätzen; Ressourcen-Details mit Bedarf und Bilanz.

## v0.4.0 – Ressourcenleiste, Tutorial, DNA-Investitionen (Feedback 11–16)
- Farbcodierte Ressourcenleiste im festen Raster.
- Mini-Tutorial mit Hinweisen beim ersten Mal.
- DNA-Polymerase und „Replikation vorbereiten“, Aufschlüsselung der DNA-Ausbeute.
- Merkmale ohne Slots, Balancing über mehrere Generationen.

## v0.3.0 – Freischalten, Tempo, Auto-ATP (Feedback 2–10)
- Strukturen per Klick freischalten, langsamerer Start, ATP wird automatisch verteilt, keine Kampftaktik.
- Vorher/Nachher bei Enzymen und Merkmalen, Kampfstärke Schwarm gegen Welle.

## v0.2.0 – Tippen zum Start
- Die Zelle startet ohne Zytoplasma: Tippen nimmt Nahrung auf. Kampf erst nach der Amylase.

## v0.1.0 – Meilenstein 1
- Spielbarer Loop als Prokaryot: Strukturen, Energie-Budget, Enzyme, Kampf mit Wellen, Generationswechsel mit DNA und Genen, Offline-Fortschritt, PWA.

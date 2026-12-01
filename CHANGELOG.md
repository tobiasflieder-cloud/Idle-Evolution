# Änderungsprotokoll

Die Versionsnummer steht in `package.json` und wird bei jedem Bauauftrag hochgezählt. Die Texte für „Was ist neu“ im Spiel stehen in `src/ui/version.ts`.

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

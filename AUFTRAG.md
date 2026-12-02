# Aktueller Bauauftrag

**In zwei Teilen bauen**, jeder Teil eine eigene, getaggte Version.

---

## Teil 1 → v0.18.0: Offene Punkte 88–94

Details in der Feedback-Liste in GAME_DESIGN.md. **Punkt 77 nicht bauen.**
1. **„Alle +1“ (88)** wie dort entschieden.
2. **Stammbaum nach Generation 1 (89):** DNA-Ertrag am Anfang senken, Erbgut-Gene stärker; Freischalt-Gene (groEL, relA, rpoS …) teurer. Richtwert: nach Gen 1 etwa 2–4 Käufe, groEL realistisch in Gen 2–3. Simulation über mehrere Generationen.
3. **Neue Leiste (92, löst 90 und 91):** vier feste Spalten, darunter ATP als Energiebalken über die ganze Breite mit Zahl; alle Raten mit „/s“. Für Stufe 1: Biomasse · Aminosäuren · Proteine · Enzyme (Enzyme ab Freischaltung).
4. **Chaperone (93):** falten höchstens 50 % der neuen Proteine; Hinweis „zu wenig Chaperone“ bzw. neutral bei Höchstwert; Kapazität sichtbar.
5. **Zelle wieder flüssig (94):** weiche Animationen statt `steps()`, Stufen nur im Energiesparmodus; Kampf und Stammbaum mitprüfen.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken, Tag `v0.18.0`, committen und pushen.

---

## Teil 2 → v0.19.0: Evolution zum Proto-Eukaryoten

Grundlage: Abschnitt **„Stufe 2: Eukaryot (in Planung)“** in GAME_DESIGN.md, insbesondere „Festgelegt für den Bau des Proto-Eukaryoten“. Gebaut wird **nur der Proto-Eukaryot** (bis einschließlich Alphaproteobakterium-Boss); die Stufe Eukaryot danach bleibt „bald“.

1. **Übergang:** Asgard-Boss + Gen Kernhülle → großes Evolutions-Event mit Animation. DNA, Genomgröße, alle bisherigen Gene bleiben; Anzahlen und Vorräte auf 0. Ab dann startet jede Generation als Proto-Eukaryot.
2. **Strukturen umbauen:** Zellkern, Ribosomen am rauen ER, Plasmamembran, eukaryotische Geißel, Zytoplasma und Chaperone bleiben, Plasmide fallen weg, neu Golgi. Eigene Zellansicht (größere Zelle mit Zellkern und ER), Icons im Fluoreszenz-Stil, Meilensteine und Upgrade-Pfade analog zu Stufe 1.
3. **Lipide:** neue Ressource mit Quellen (Zytoplasma klein, Fettsäure-Transporter groß) und Verwendung als Baumaterial (Tore bei Organellen-Stufen) und Speicher. Eigene Farbe und Icon.
4. **Leiste in Stufe 2:** Biomasse · Proteine · Enzyme · Lipide + ATP-Balken; Aminosäuren nur als Engpass-Warnung unter Proteine.
5. **Neuer Stammbaum für Stufe 2** (Wurzel Kernhülle) mit Umschalter zum alten Baum; Mitochondrium-Gen an der Spitze.
6. **Kampf:** neue Gegner (Streptokokken, Staphylokokken, Spirochäten, Myxobakterien) mit eigenen Figuren, Wellen neu ab 1, Finale **Alphaproteobakterium** (Sieg + Gen = Mitochondrium; danach Knoten „Eukaryot: bald“). Boss-Porträt: `public/bosses/alphaproteobakterium.webp` (Intro mit Name und einem Satz Biologie: Vorfahr der Mitochondrien, Doppelmembran und Cristae-Vorläufer; im Kampf als großer Boss; weiche Kanten wie beim Asgard-Bild).
7. **Balancing:** Proto-Eukaryot soll sich wieder wie ein frischer, gut gepacter Start anfühlen (vgl. Referenz erste Generation), Dauer bis zum Mitochondrium im Rahmen der Balancing-Ziele (mehrere Generationen, nicht in jeder etwas Neues). Simulation.
8. Alte Spielstände sauber übernehmen.

Danach: CHANGELOG.md und „Was ist neu“, Entscheidungen in GAME_DESIGN.md eintragen, Tag `v0.19.0`, diese Datei löschen, committen und pushen.

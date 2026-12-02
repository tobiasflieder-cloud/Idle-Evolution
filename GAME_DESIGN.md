# Idle Evolution – Game Design & Auftrag

## Arbeitsweise
- Tobi erklärt, was er will. Claude stellt Rückfragen, wenn etwas unklar ist.
- **Programmiert wird erst auf das Kommando „bauen bitte“.**
- Dieses Dokument ist die Referenz. Neue Entscheidungen werden hier nachgetragen.
- Bei jedem Bauauftrag wird die Version hochgezählt (`package.json`), die Änderungen kommen in `CHANGELOG.md` und als „Was ist neu“ ins Spiel (`src/ui/version.ts`).
- Tobi ist promovierter Molekularbiologe: Die Biologie soll stimmen (vereinfacht, aber nicht falsch).

## Vision
Ein Idle/Incremental Game über Evolution: von der ersten Zelle in der Ursuppe bis zur Besiedlung des Planeten. Die Systemtiefe orientiert sich an **CIFI (Cell: Idle Factory Incremental)**: viele Ebenen, Abwechslung, große Zahlen. Das Thema ist biologisch statt Sci-Fi. Der Kampf beginnt früher als in CIFI und spielt eine größere Rolle.

## Rahmen
- **Plattform:** Handy (Hochformat, Touch). Mobile-first.
- **Spielrhythmus:** ein paar Mal am Tag reinschauen, lange Loops. Offline-Fortschritt ist Pflicht. Zwischendurch gibt es aktive Phasen (Events), in denen mehr zu tun ist.
- **Technik:** Web-App, als PWA installierbar (Details siehe Abschnitt „Technik“).

## Ressourcen
| Ressource | Rolle |
|---|---|
| **Biomasse** | Hauptwährung (wie Cells in CIFI). Wächst ständig, kauft Organellen und Level. Einheiten von Pikogramm bis Gigatonnen. |
| **ATP** | **Leistungsbudget pro Sekunde**, keine Lagerware. Jeder laufende Prozess verbraucht dauerhaft ATP (Synthese, Bewegung, Kreaturen im Kampf). Reicht die Leistung nicht, läuft alles gleichmäßig langsamer. Die Verteilung läuft automatisch; der Spieler kümmert sich nur darum, mehr ATP zu erzeugen. |
| **Nährstoffe** | Input aus der Umgebung, Basis für ATP. |
| **Aminosäuren → Proteine** | Baustoff. Proteine sind die Spezialwährung für Effizienz-Level, Enzyme, Kreaturen und Merkmale. |
| **Nukleotide** | Aus Beuteresten. Werden in „Replikation vorbereiten“ investiert und erhöhen so die DNA-Ausbeute beim Generationswechsel. |
| **DNA** | Prestige-Ressource, bleibt erhalten (siehe Prestige). |
| **Population** | Keine Währung, sondern Anzeige oder Multiplikator (mehr Individuen erzeugen mehr Biomasse). |

### Freischaltung der Nährstoffe (jeweils über ein Enzym)
✅ = im Spiel umgesetzt; die übrigen kommen in späteren Stufen.
1. ✅ **Glukose**: sofort nutzbar, wenig ATP (nur Glykolyse)
2. ✅ **Stärke**: reichlich vorhanden, braucht **Amylase** (erstes großes Upgrade)
3. ✅ **Beutereste** von besiegten Wellen: **Proteasen** liefern Aminosäuren, **Nukleasen** liefern Nukleotide
4. **Lipide**: über **Lipase**, sehr viel ATP (β-Oxidation) plus Membranbaustoff (Kapazität/Zellgröße)
5. **Sauerstoff** (Sauerstoffkatastrophe): Multiplikator auf die ATP-Ausbeute, anfangs giftig
6. **Licht**: über Chloroplasten, passive Glukose
7. **Spurenelemente** (Eisen, Magnesium): knapp, für spezielle Proteine

## Evolutionsstufen
Jede Stufe schaltet neue Systeme frei (wie neue Schiffe in CIFI):
Ursuppe/Prokaryot → Eukaryot → Vielzeller → Organismus → Ökosystem → Planet.

## Produktion: Strukturen und Organellen (≙ Schiffe in CIFI)
**Stufe 1, Prokaryot (keine Organellen):**
Zytoplasma (Grundproduktion, Aminosäuren), Ribosomen (Proteinsynthese), Zellmembran (Kapazität), Nukleoid (DNA-Basis), Plasmide (schnelle, kleine Boni), Geißel (Sammeln und Kampf)

**Übergang zum Eukaryoten:** Das Nukleoid wird zum **Zellkern**. Das ist ein großes Freischalt-Event.

**Eukaryot:**
- **Zellkern**: grundlegende Verbesserungen, Verbindung zur DNA
- **Raues ER/Ribosomen**: Proteinsynthese, Enzyme
- **Golgi**: Modifikation (Glykosylierung als Qualitäts-Multiplikator) und Export, also Toxine und Verdauungsenzyme nach außen. Das ist die Schnittstelle zum Kampf.
- **Lysosomen**: Verarbeitung von Material aus der Umgebung und von Beute
- **Mitochondrium** (Endosymbiose-Event, inszeniert): alles rund um ATP
- **Chloroplast** (zweite Endosymbiose, später): Licht zu Glukose
- Optional: **Peroxisomen** (Entgiftung, passt zur Sauerstoffkatastrophe), **Vakuole** (Lager), **Zytoskelett** (Form, Bewegung, Teilung, Grundlage für Vielzeller)

### Leveln
- **Anzahl** (mehr Mitochondrien, Ribosomen …): lineares Wachstum, kostet Biomasse
- **Effizienz-Level**: Multiplikatoren, kostet Proteine/Enzyme
- **Mutationen** als Mods: Sonderfähigkeiten pro Organell, bleiben über die DNA erhalten

## Kampf
- Beginnt **früh** (Stufe 1). Thema: Fressen und Gefressenwerden, Konkurrenz um Nährstoffe.
- **Feste Gegnerwellen.**
- **Kreaturen aus Merkmalen:** Jede Kreatur hat Merkmale wie Geißel (Tempo), Zellwand (Verteidigung), Toxin (Schaden) oder Photosynthese (Einkommen). Es gibt keine Slots: Alle entwickelten Merkmale wirken immer. Neue Merkmale werden über Mutationen freigeschaltet. Später gibt es spezialisierte Linien (Räuber, Pflanzenfresser, Symbionten). Es soll viele Kreaturen und viele Möglichkeiten geben.
- **Auto-Battle:** Der Kampf läuft komplett automatisch, ohne Taktik-Einstellung. Der Spieler beeinflusst ihn nur über Kreaturen und Merkmale.
- **Beute liefert Baustoffe, die es sonst nicht gibt** (Aminosäuren, Nukleotide, später Lipide). Damit hängt der Kampf direkt an der Wirtschaft.

## Prestige: Generationswechsel
- Beim Neustart einer Generation ist **alles weg außer der DNA**.
- **Genomgröße**: steigt nur, gibt einen passiven Multiplikator auf alles.
- **Gene**: werden mit neu gewonnener DNA gekauft, sind dauerhafte Upgrades. *Offen: Welche Werte genau an der DNA hängen.*
- Die DNA-Ausbeute richtet sich nach dem Run: maximale Biomasse, erreichte Stufe, besiegte Wellen, Nukleoide, dazu aktive Investitionen (DNA-Polymerase, Replikation vorbereiten).

## Events: Erdzeitalter (aktive Phasen)
Sauerstoffkatastrophe, Schneeball-Erde, Kambrische Explosion, Massenaussterben. Sie dauern ein paar Stunden. In der Zeit gibt es mehr zu tun und mehr zu holen.

## Endziel
Es gibt ein echtes Ende (z. B. Besiedlung des Planeten). Danach kann man weiterspielen, mit einem neuen, quasi endlosen Ziel.

## Optik
- **Organisch:** keine eckigen Panels, sondern membranartige, leicht pulsierende Formen. Menüs poppen wie Vesikel auf.
- **Illustrationsstil:** wie gezeichnete Lehrbuch-Abbildungen. Realistische Grundstrukturen, gemalt und abstrahiert (Aquarell/Gouache, feine Tuschekonturen, gedämpfte Farben, Querschnitte). Nicht zu realistisch, nicht zu cartoonig.
- **Standard: Dunkelfeld/Fluoreszenz (Feedback 36, Test).** Hintergrund dunkles Petrol bis Nachtblau, wie im Dunkelfeld-Mikroskop. Kräftige Farben, die darauf leuchten wie in einem Fluoreszenzbild (GFP-Grün, Gelb, Cyan, Magenta). Die Zelle leuchtet leicht. Karten haben eine gedämpfte, türkisfarbene Doppelkontur, Text ist hell mit hohem Kontrast (auch im Sonnenlicht lesbar).
- **Ressourcenleiste als „Membran“ (Feedback 44):** eine Zeile in einer abgerundeten Membran (Fläche #0f2a30, Rand #2f6b5e). Die Farbe steckt in Icon, Zahl und Rate, nicht in Kästchen.
- **Leuchtfarben (Feedback 44):** Hintergrund #0b1c24 · Biomasse #5ef08f · ATP #ffd23f (Mangel #ff8a3d) · Aminosäuren #3fe0ff · Proteine #b48cff · Beutereste #ff6b8b · DNA #ff5fd2 · Glukose #ffa14a · Nukleotide #5dffc8. Gelten im ganzen Spiel (Leiste, Kosten, Effekte, Knöpfe, Zelle). Das helle Design hat gedämpfte Varianten derselben Farbtöne.
- **Zellansicht wächst weiter (Feedback 48):** Jeder Kauf ist sichtbar. Höchstzahlen: Zytoplasma 30 Partikel, Membran-Transporter 12, Ribosomen 24, Geißeln 10, Plasmide 6, Nukleoid 4 Zusatzschleifen. Danach reihum verstärken: normal → dicker → länger (Ribosomen als Polysomen-Kette, Transporter mit Kanal), dann je Rang-Farbe vier Schritte (dünn → dick → dick und lang → pulsierend). Rang-Farben weiß → gelb → blau → orange → lila → grün (`--rank-0` bis `--rank-5`, im hellen Design gedämpft, Weiß dort grau). Ab den Farbstufen nur alle 5 Käufe eine Änderung, Plasmide und Nukleoid bei jedem Kauf. Ab 1000 Stück neue Form (Geißeln zackig, dann eng gewunden), Farben von vorn. Logik in `src/core/visual.ts`.
- **Effekte in der Zelle (Feedback 47):** Nach einer Spezialisierung spielt beim Schließen der Upgrades-Ansicht ein kurzer Effekt (Leuchtring um die Membran, aufleuchtendes Zytoplasma, Ring um die Geißeln); ebenso bei den Meilensteinen 100/500/1000.
- **Wirkung auf Knöpfen (Feedback 46):** Upgrade-Knöpfe nennen die Wirkung statt „+1“: „×1,25 Biomasse + Aminosäuren · [Kosten]“, „−15 % ATP-Bedarf“, bei Merkmalen „×1,15 Lebenspunkte“, bei Genen „×1,25 Zuckeraufnahme“; darunter klein „Stufe 3 → 4“.
- **Meldungen unten (Feedback 45):** Kurze Hinweise erscheinen klein über der Navigation, die betroffene Ressource leuchtet in der Leiste auf.
- **Gesperrte Knöpfe (Feedback 43):** Fehlt außer Ressourcen noch eine Bedingung, ist der Knopf gestrichelt und durchsichtig und nennt die Bedingung zuerst in Orange: „Noch 15 Zytoplasma · dann [3 µg] [4k]“, „Gen *relA* nötig · dann …“, „Noch Welle 3 besiegen · dann …“.
- **Option „Hell“:** das bisherige helle Lehrbuch-Papier, umschaltbar in den Optionen. Alle Farben liegen als CSS-Variablen in `src/app.css`, je ein Satz für Dunkel und Hell; Symbole nutzen die Textfarbe.
- **Tor-Hinweise (Feedback 65):** Fehlt eine Bedingung aus einem anderen Bereich, steht auf dem Knopf ein ganzer Satz mit Ort: „**Braucht 3 Nukleoide** (Zelle-Tab, du hast 2) › · danach [7,8 k Proteine]“. Antippen springt zum Ort und lässt das Element aufleuchten. Plural richtig (Nukleoide, Ribosomen, Geißeln, Plasmide).
- **Gärungswege auf einen Blick (Feedback 58):** Jede Option hat eine Wertezeile mit Pfeilen, berechnet aus den aktuellen Zahlen gegenüber der gewählten Option: „ATP ↑ +16 % · Zuckeraufnahme ↑ ×1,44 · Schaden =“. Grün = besser, rot = schlechter, grau = gleich. Die stärkste Option für Energie trägt „★ meiste Energie“. Bringt eine Option gerade nichts (mehr Aufnahme, obwohl erreichbarer Zucker fehlt), steht das dabei. Der Erklärtext steht klein darunter.
- **Stoffwechsel-Reiter (Feedback 60):** oben feste Unterreiter **Energie · Verdauung · Aufbau**. Energie: ATP, Engpass, Verbrauch, Gärungsweg. Verdauung (Enzyme, die neue Nahrung erschließen): Amylase, Proteasen, Nukleasen, Nährstoffquellen. Aufbau: **Aufnahme** (Aminosäure-Transporter) und **Synthese und Speicher** (Glykogen, De novo), dazu die Baustoffe. Jeder Block mit Überschrift, Icon und einem Satz Erklärung.
- **Kennzahl-Karten (Feedback 62):** Im Generations-Reiter stehen DNA und Nukleotide als große Karten in ihrer Farbe (Wert groß, darunter „+25 beim Wechsel“ bzw. die Rate in Grün).
- **Stammbaum (Feedback 63):** Die verfügbare DNA steht fest oben über dem Baum (groß in DNA-Farbe, „10 Gene bezahlbar“), an jedem Knoten die Kosten in DNA-Farbe. Nach dem Generationswechsel springt das Spiel direkt zum Stammbaum, bezahlbare Knoten leuchten kurz auf.
- **Musik und Sound (Feedback 66):** komplett per Web Audio erzeugt: ruhige Akkordflächen (D-Dur-Umfeld, langsame Wechsel, Hall) mit gelegentlichen Bläschen; Effekte für Kauf („Blubb“, bei „Max“ nur einmal), Meilenstein (heller Glockenton), Spezialisierung (Arpeggio), Sieg/Niederlage (nur im Kampf-Reiter), Generationswechsel. Start erst nach der ersten Berührung, pausiert im Hintergrund. In den Optionen Musik und Sound getrennt mit Lautstärke.
- **Icons (Feedback 69):** Alle UI-Icons als SVG im Fluoreszenz-Stil (viewBox 32×32, Strich 1,8, runde Enden). Leuchten ohne Filter: dieselbe Form als zweite, 2,6-fach breitere Linie mit geringer Deckkraft (`--icon-glow`, hell schwächer). Farben aus den Ressourcen-Variablen; Tab-Icons nutzen die Textfarbe. Erzeugt mit `tools/make-icons.py`, Übersicht unter `icons.html`.
- **Kampfbildschirm (Feedback 73, 79):** Figuren im Stil der Icons (Leuchten als breite, durchsichtige Linie). Eigene Jägerzellen (bis 6 sichtbar) zeigen ihre Merkmale: Geißeln (1–4, länger mit der Stufe), Zellwand (dicker), Kapsel (gestrichelte Hülle, wächst), Toxin-Bläschen, Lysozym und Katalase als kleine Symbole. Gegnerformen nach Name (Kokken-Haufen, Stäbchen, Schrauben, Kommaform), Bosse eigen (Bdellovibrio mit Geißel, Myxobakterien-Fruchtkörper, Streptomyces-Hyphen mit Antibiotika-Wolke, Phage T4 mit Kopf, Schwanz und Schwanzfasern, Biofilm-Matrix mit eingebetteten Zellen, Cyanobakterien-Fäden). Farbe von Rosa (Welle 1) nach Violett (ab Welle 40), Größe bis +35 %. Animationen per CSS: Schwimmen, Vorstoß, Treffer-Aufblitzen, Toxin-Partikel, Schadenszahlen (alle 0,8 s), Lyse und Siegesleuchten; bei „Animationen reduzieren“ aus. Übersicht: `kampffiguren.html`.
- **Faktoren statt Prozent (Feedback 85):** Alle Boni und Abzüge als Faktor (×1,02, ×1,25, ×2, „ATP-Bedarf ×0,85“), höchstens 2 Nachkommastellen, Komma. Zentrale Funktion `fmtFactor` in `src/core/num.ts`. Anteile und Deckung (z. B. „Deckung 80 %“) bleiben Prozent.
- **Feste Zahlen in Hinweisen (Feedback 81):** Live-Zahlen stehen in einer eigenen Zeile (Beschriftung links, Zahl rechts, gleich breite Ziffern), der erklärende Satz darunter ändert sich nicht.
- **Engpass in der Leiste (Feedback 86):** Wollen die Verbraucher mehr, als gebildet wird, und reicht der Vorrat für weniger als 1 s, steht „leer“ (rot) und darunter „fehlen X/s“; Beute-Schübe nur in den Details.
- **Performance (Feedback 83):** Anzeige 5-mal pro Sekunde (Energiesparmodus 2-mal, ohne Zier-Animationen), Leuchten nur über breite, durchsichtige Linien, keine SVG-Filter; Daueranimationen in wenigen Stufen (`steps()`), Zellpulsieren als eigene Ebene.
- **Grafiken:** Große Illustrationen kommen später aus Leonardo AI, UI-Icons ggf. aus Recraft (SVG). **Im Prototyp baut Claude einfache SVG-Platzhalter**, die später austauschbar sind (Assets zentral ablegen).

## Technik (bestätigt)
Tobi kennt die einzelnen Werkzeuge nicht. Claude trifft die technischen Detailentscheidungen selbst und erklärt kurz und verständlich, was gebaut wurde und wie man es testet.

| Bereich | Entscheidung |
|---|---|
| Sprache & Build | TypeScript + Vite |
| UI | Svelte 5 |
| Grafik | DOM + SVG + CSS, keine Game-Engine. Canvas (PixiJS) erst, falls der Kampf später viele Einheiten zeigt. |
| Große Zahlen | break_infinity.js hinter eigenem Wrapper; Formatierung mit Einheiten (Pikogramm bis Gigatonnen) |
| Architektur | Spiellogik als reiner TS-Kern ohne DOM (`src/core`), UI getrennt (`src/ui`). Inhalte (Strukturen, Enzyme, Gene, Wellen) als Datentabellen. |
| Spielschleife | Feste Logik-Ticks (ca. 10/s), Darstellung per `requestAnimationFrame`, Zeit über Zeitstempel |
| Offline-Fortschritt | Nachsimulation in groben Schritten mit Obergrenze; Kämpfe offline vereinfacht ausgewertet |
| Speicherstand | localStorage, JSON mit Versionsnummer und Migrationen; Autosave ca. alle 10 s und beim App-Wechsel; Export/Import als Text-Backup; `navigator.storage.persist()` |
| PWA | vite-plugin-pwa |
| Tests | Vitest für den Spielkern, inkl. headless Simulation ganzer Runs fürs Balancing |
| Hosting | GitHub Pages, automatisch per GitHub Actions; Testen direkt auf dem Handy über die URL |
| Assets | Zentrales Asset-Verzeichnis mit Zuordnung ID → Datei, damit SVG-Platzhalter später austauschbar sind |
| Später optional | Capacitor, falls das Spiel in die App Stores soll |

## Vorgeschlagener erster Meilenstein (MVP)
Ein vollständiger Loop auf **Stufe 1 (Prokaryot)**:
1. Glukose sammeln, ATP-Budget verteilen, Aminosäuren und Proteine bilden, Biomasse wachsen lassen
2. Prokaryoten-Strukturen kaufen und leveln (Anzahl + Effizienz)
3. Amylase-Upgrade schaltet Stärke frei
4. Erste Kreatur mit 2–3 Merkmalen, erste feste Gegnerwellen, Beutereste
5. Erster Generationswechsel mit DNA, Genomgröße und ein paar Genen
6. Offline-Fortschritt und Speicherstand

## Umsetzung Meilenstein 1 (Stand Prototyp)
Diese Entscheidungen hat Claude beim Bauen getroffen. Alles ist vorläufig und kann geändert werden. Die Zahlen stehen zentral in `src/core/data.ts`.

- **Start durch Tippen:** Die Zelle beginnt ohne Zytoplasma. Tippen auf die Zelle = „Nahrung aufnehmen“: Glukose kommt herein und wird sofort zu Biomasse (1 pg pro Tipp). Glukose bleibt dabei ein Fluss, kein Vorrat. Das erste Zytoplasma kostet einmalig 150 pg (ca. 2–3 Minuten Tippen), danach läuft die Biomasse automatisch. Tippen bleibt nützlich: ein Tipp bringt so viel wie 1 Sekunde Produktion (mindestens 1 pg). Weitere Strukturen erscheinen erst, wenn der Stoffwechsel läuft.
- **Strukturen freischalten:** Ribosomen, Geißel, Plasmide und Nukleoid werden per Klick freigeschaltet und kosten dafür Biomasse: 200 pg / 500 pg / 800 pg / 20 ng. Das Freischalten gibt direkt das erste Stück (Feedback 30). Zytoplasma und Membran sind von Anfang an da.
- **Kampf-Freischaltung:** erst nach der Amylase („Die Stärkequelle lockt Konkurrenten an“), ab der 2. Generation sofort. Proteasen und Nukleasen kommen dadurch ebenfalls später.
- **Energie (Feedback 51):** Zucker wird aufgenommen, begrenzt durch Transportkapazität (Membran, 3 Glukose/s pro Stück) und Nahrungsangebot (Glukose, nach Amylase auch Stärke; Geißeln erhöhen das Angebot). Gärung liefert netto 2 ATP pro Glukose (je nach Gärungsweg 2–2,5). Das ATP wird automatisch anteilig verteilt.
  - **Ursache des alten Überschusses:** Der Bedarf hing nur an der Anzahl der Strukturen, die Leistung pro Stück stieg aber durch Ertrag, Meilensteine und Genom stark. Dazu wuchs die Zuckeraufnahme über die Membran-Meilensteine (bis Stück 100 zusammen ×13,5) und *ptsG* (×1,25 pro Stufe, 50 Stufen) exponentiell.
  - **Neu:** Der ATP-Bedarf wächst mit der Arbeit: Bedarf pro Stück × Leistung pro Stück (wer schneller Biomasse aufbaut, verbraucht mehr ATP). Globale Boni (Genom, Plasmide) gelten für Angebot und Bedarf gleichermaßen. Membran- und Geißel-Meilensteine sind flacher (×1,25 / ×1,5 / ×1,25 / ×2 …), Doppelmembran und Peritriche Begeißelung ×1,5, *ptsG* ×1,15 bis 10 Stufen, Sparsamkeit −15 % pro Stufe bis höchstens 6 Stufen.
  - **Nährstoffpulse:** Das Nahrungsangebot schwankt um ±25 % (Periode 20 min). So gibt es Phasen, in denen Energie knapp wird; der Glykogenspeicher puffert sie.
  - Überschuss bekommt keinen Bonus (entschieden).
- **Geißel und ATP:** Der Geißelmotor läuft biologisch über den Protonengradienten. Unter Gärung baut die ATP-Synthase diesen Gradienten aus ATP auf, deshalb kostet Bewegung im Spiel ATP (im Infotext erklärt).
- **Strukturen Stufe 1:** Zytoplasma (Biomasse + Aminosäuren), Zellmembran (Zuckertransport), Ribosomen (Aminosäuren → Proteine, 5 : 1), Geißel (Nahrungsangebot), Plasmide (+5 % Produktion), Nukleoid (+10 % Biomasse, +25 % DNA-Ausbeute). Effizienz-Level kosten Proteine.
- **Enzyme:** Amylase (Stärke, 1.500 Proteine), Proteasen (Beutereste → Aminosäuren, ab Welle 1, 1.200 Proteine), Nukleasen (Beutereste → Nukleotide, ab Welle 3, 2.500 Proteine). Jedes Enzym zeigt seine Wirkung als Vorher/Nachher.
  - **Enzym-Stufen (Feedback 53):** ab Stufe 2 mit Proteinen: Amylase Stärke-Angebot ×1,1 je Stufe (Stufe 5 erst ab Welle 20), Proteasen Aminosäuren aus Beute ×1,2 (ab Stufe 4: 50 Ribosomen), Nukleasen Nukleotide ×1,15 (ab Stufe 3: 3 Nukleoide). Gen *crp* verstärkt alle Enzyme.
- **Stoffwechsel-Upgrades (Feedback 53, 67):** wachsen prozentual mit. Aminosäure-Transporter: +2 % der Aminosäure-Bildung je Stufe (max. 25, billig und flach). Glykogenspeicher (ab Amylase, max. 10): je Stufe 60 s der Transportkapazität als Vorrat; lagert Überschuss ein und deckt bei Mangel bis zur Hälfte des Bedarfs. De-novo-Nukleotidsynthese (ab 1 Nukleoid, max. 20): je Stufe 0,2 % der Aminosäure-Bildung als Nukleotide. ATP-Kosten als Anteil am Wachstums-Bedarf (Transporter +0,5 %, De novo +1 % je Stufe), damit sie mitwachsen, aber nicht explodieren. Neuer ATP-Verbraucher „Synthese & Transport“.
- **Gärungswege (Feedback 53):** Wahl nach der Amylase, jederzeit kostenlos wechselbar: Einfache Gärung (2 ATP) · Milchsäuregärung (Aufnahme ×1,3, 2 ATP) · Gemischte Säuregärung wie bei E. coli (2,5 ATP über die Acetatkinase, Aufnahme ×0,9) · Ethanolgärung (2 ATP, Ethanol schädigt Konkurrenten: Schaden der Jägerzellen ×1,3).
- **Tore und Kostenkurven (Feedback 54):** Unterschiedliche Kurven: Zytoplasma-Ertrag billig und flach (×1,2, Kosten ×1,7), Ribosomen-Ertrag teuer und steil (×1,45, Kosten ×2,4), Aminosäure-Transporter sehr flach, Glykogen und De novo steil. Tore: Zytoplasma-Ertrag ab Stufe 10 Amylase Stufe 2, ab 20 Welle 25 · Membran-Ertrag ab 10 Welle 10, ab 20 Amylase Stufe 5 · Ribosomen-Ertrag ab 10 Proteasen Stufe 3 · Geißel-Ertrag ab 10 Merkmal Geißel Stufe 5 · Spezialisierungen: Dichtes Zytoplasma Welle 10, Doppelmembran Amylase Stufe 2, Bindungsbooster Proteasen Stufe 2, Peritriche Begeißelung Merkmal Geißel Stufe 10. Auf dem Knopf steht die fehlende Bedingung zuerst („Noch Proteasen Stufe 3 · dann …“); der Upgrades-Punkt erscheint nur, wenn auch das Tor offen ist.
- **Kampf-Enzyme (Feedback 78):** Lysozym (Schaden ×1,12 je Stufe, gegen Bosse zusätzlich ×1,05) und Katalase & SOD (erlittener Schaden ×0,92 je Stufe), Grundkosten 400 Enzyme, Anstieg ×1,7, alle 10 Stufen ×2 wie bei den Merkmalen. Nur in der Enzym-Ära und ab der ersten Jägerzelle.
- **Gärungswege mit Nachteil (Feedback 76):** einfache Gärung neutral; Milchsäure Aufnahme ×1,3 und Biomasse-Wachstum −10 % (Lactat säuert an); gemischte Säuregärung 2,5 ATP, Aufnahme ×0,9; Ethanol Schaden ×1,3 und Lebenspunkte der Jägerzellen −15 % (Ethanol ist auch für die eigenen Zellen giftig).
- **Spezialisierungen per Gen (Feedback 87):** Alle Spezialisierungen brauchen das Gen *rpoS* (Sigmafaktor σS; 25 DNA, zwischen Ebene 1 und 2, Kreuzung *rrn* + *ptsG*), frühestens ab Generation 2. Generation 1 hat damit keine Spezialisierungen mehr (Simulation: Wechsel möglich nach 2 h 30 statt 1 h 56).
- **Spezialisierungen (Feedback 72):** Proteinkosten = so viele Proteine, wie die Ribosomen in 20 min bilden können (Kapazität, begrenzt durch die Aminosäuren) (auf 2 Stellen gerundet), mindestens der Grundwert. In Generation 1 gilt meist der Grundwert.
- **Geißeln bei ATP-Mangel:** schlagen höchstens auf 60 % schwächer, sonst entsteht eine Abwärtsspirale (weniger ATP → weniger Zucker → weniger ATP).
- **Merkmale (Feedback 59):** erst ab der ersten Jägerzelle (Tor, auf dem Knopf mit Sprung angezeigt) und teurer: Grundkosten 100/100/125/125 Proteine (vorher 40/40/50/50), Anstieg ×1,6.
- **Kampf:** Kreatur „Jägerzelle“ (erste kostet 120 ng). Merkmale ohne Slots, alle entwickelten wirken immer. Kleiner Bonus pro Stufe (Geißel ×1,1 Tempo, Zellwand ×1,15 Lebenspunkte, Bakteriozin ×1,15 Schaden, Kapsel Schaden ÷1,1) und **alle 10 Stufen ein Meilenstein ×2** (Feedback 24). Anzeige „Meilenstein 7/10 · bei Stufe 10: ×2 Schaden“, der Meilenstein-Kauf ist hervorgehoben. Kosten ×1,6 pro Stufe. Keine Taktik-Einstellung. Feste Wellen, alle 5 Wellen ein Boss. Kein Pop-up mehr nach besiegten Wellen (Feedback 23). Nach einer Niederlage kämpft der Schwarm 10 Siege lang auf der Welle davor.
- **Kampfstärke:** Stärke = √(Gesamt-Lebenspunkte × Gesamt-Schaden). Im Kampfmodell (Lanchester) gewinnt die Seite mit dem größeren Produkt. Angezeigt wird die Stärke des Schwarms gegen die der aktuellen Welle, und jedes Merkmal zeigt Vorher/Nachher für seinen Wert (LP, Schaden/s, Schutz) und für die Gesamtstärke.
- **Ressourcenleiste (Feedback 44, 49, 57, 74):** feste Spalten (Biomasse breiter, Baustoffe gleich breit, ATP am Ende), Icons an fester Stelle, Zahl daneben, Rate darunter über die volle Spaltenbreite; Schrift in voller Größe, Zahlen ohne Leerzeichen vor der Einheit („5,44k“, „13,7µg“), gleich breite Ziffern. Mit fünf Werten (Enzyme) zeigt ATP nur Icon, Deckungsbalken und „!“ bei Mangel; die Zahl steht beim Antippen. nur Biomasse (links, groß, mit Rate), Aminosäuren und Proteine (Mitte) und ATP (rechts, erzeugte Menge pro Sekunde mit dünnem Deckungsbalken, bei Mangel orange mit „!“). Kein Wischen. Bei Aminosäuren steht die **Bilanz aus Bildung und Bedarf der Ribosomen**: grün „+X/s“, rot „−X/s“, wenn die Ribosomen mehr wollen. Beutereste im Kampf- und Stoffwechsel-Reiter, Nukleotide und DNA im Generations-Reiter. Antippen zeigt Gebildet, Aus Beute, Aufgenommen, Attenuation, Bedarf und Bilanz.
- **Genutzt statt Obergrenze:** Karten zeigen, was tatsächlich passiert: Zytoplasma „X von Y/s möglich“, Zellmembran „X von Y Glukose/s genutzt · Transportkapazität“ (mit Hinweis, wenn Nahrung der Engpass ist), Ribosomen „X von Y Aminosäuren/s verarbeitet · Z % ausgelastet“ (mit Hinweis, ob Aminosäuren oder ATP fehlen), Geißel aktuelle Wirkung bei der verfügbaren Energie.
- **Anzeige-Regeln (Feedback 19, 21, 22):** Ein farbiges Ressourcen-Kästchen enthält immer nur **eine** Menge, nie „X von Y“. Werte sind klar beschriftet (Erzeugt/Gebildet, Bedarf, Kapazität), der Status steht in Worten, das Wort „Auslastung“ wird vermieden, und es steht immer dabei, was fehlt oder übrig ist und was hilft.
  - Zytoplasma: „Bildet [Biomasse/s] und [Aminosäuren/s]“.
  - Zellmembran: „Aufgenommen: [Glukose/s] · Kapazität: …/s“, Hinweis bei Nahrungsmangel.
  - Ribosomen: „Könnten [x/s] verarbeiten, bekommen aber nur [y/s] Aminosäuren.“ (oder „… schaffen wegen ATP-Mangel nur …“), sonst „Arbeiten voll: [x/s] Aminosäuren → [y/s] Proteine“.
  - Energie im Stoffwechsel: „Erzeugt“ und „Benötigt“ als zwei Zeilen, darunter „Deckung 90 %: alle Prozesse laufen langsamer“ bzw. „Überschuss +5 ATP/s: ungenutzt, du kannst mehr Prozesse betreiben“. Das ATP-Kästchen oben zeigt die Deckung in %.
  - Ressourcen-Details beim Antippen: Gebildet, Bedarf der Verbraucher, Verbraucht und die Bilanz („Es fehlen X/s“ bzw. „Überschuss +X/s, wird gelagert“). Bei ATP ist ein Überschuss ungenutzt, weil ATP nicht gelagert wird.
- **Upgrade-Pfade pro Struktur (Feedback 31):** Antippen einer Struktur öffnet eine Detailansicht; auf der Karte bleiben Wirkung, nächster Meilenstein und der Kauf-Knopf.
  - **Ertrag** (bisherige Effizienz, ab Beginn): Zytoplasma, Membran, Ribosomen, Geißel.
  - **Sparsamkeit** (ATP-Bedarf −15 % pro Stufe, höchstens 6 Stufen; Startkosten 150/200/250 Proteine, Anstieg ×1,8, Feedback 68): Zytoplasma, Ribosomen, Geißel. Freischaltung per Gen *relA* (Stringente Antwort, 40 DNA).
  - **Spezial**, Freischaltung per Gen „Genduplikation“ (Paraloge Gene, 150 DNA): Zytoplasma: Aminosäure-Synthese (Aminosäuren ×1,3/Stufe) · Membran: Bindeproteine (Nahrungsangebot ×1,2/Stufe) · Ribosomen: Genauere Translation (Proteine pro Aminosäure ×1,15/Stufe) · Geißel: Beute-Chemotaxis (Beutereste ×1,25/Stufe).
  - Alle Pfade kosten Proteine. In der Simulation sind *relA* nach Generation 1 und die Genduplikation nach Generation 2 erreichbar.
- **Benannte Meilensteine (Feedback 28, 35):** Kette pro Struktur bei 10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000 Stück; große Boosts bei 100, 500 und 1000. Plasmide und Nukleoid haben eine kürzere Kette (3, 5, 10, 15, 20) mit kleinen Boosts, weil sie sonst über die vielen Stück schnell sehr stark werden. Die Karte zeigt den nächsten Meilenstein mit Fortschritt; beim Erreichen erscheint ein Hinweis. Daten in `src/core/milestones.ts`. Namen zum Drüberschauen für Tobi:
  - **Zytoplasma:** 10 Glykolyse-Enzymkomplexe (Biomasse ×1,5) · 25 Metabolon (Aminosäuren ×1,5) · 50 Stoffwechsel-Netzwerk (beides ×1,5) · **100 Hochleistungs-Zytoplasma (Aminosäuren ×3)** · 150 Pentosephosphatweg (Aminosäuren ×1,3) · 200 Allosterische Regulation (Biomasse ×1,3) · 300 Glykogen-Speicher (Biomasse ×1,3) · 400 Anaplerotische Reaktionen (Aminosäuren ×1,3) · **500 Optimierter Kohlenstofffluss (Biomasse ×3)** · 750 Substrat-Kanalisierung (Aminosäuren ×1,5) · **1000 Wachstum am Limit (beides ×5)**
  - **Zellmembran:** 10 Porine (Aufnahme ×1,5) · 25 ABC-Transporter (×2) · 50 Phosphotransferase-System (×1,5) · **100 Transporter-Teppich (×3)** · 150 Membran-Mikrodomänen (×1,3) · 200 Protonen-Symporter (×1,3) · 300 Angepasste Membranfluidität (×1,3) · 400 Zuckersensoren (Nahrungsangebot ×1,3) · **500 Hochaffine Transporter (Aufnahme ×3)** · 750 Sec-Sekretionssystem (Nahrungsangebot ×1,5) · **1000 Transport am Diffusionslimit (Aufnahme ×5)**
  - **Ribosomen:** 10 Shine-Dalgarno-Erkennung (Proteinsynthese ×1,3) · 25 Polysomen (×2) · 50 Gekoppelte Transkription und Translation (×1,5) · **100 Ribosomen-Fabrik (Proteine pro Aminosäure ×3)** · 150 Chaperone (×1,3) · 200 Angepasster tRNA-Vorrat (Proteinsynthese ×1,3) · 300 Trigger-Faktor (Proteine pro Aminosäure ×1,3) · 400 Ribosomen-Recycling (Proteinsynthese ×1,3) · **500 Maximale Elongationsrate (×3)** · 750 Protein-Qualitätskontrolle (Proteine pro Aminosäure ×1,5) · **1000 Ribosomen-Überfluss (×5)**
  - **Geißel:** 10 Chemorezeptoren (Nahrungsangebot ×1,5) · 25 Schwärmen (×2) · 50 Run and Tumble (×1,5) · **100 Schwarm-Navigation (×3)** · 150 Adaptation durch Methylierung (×1,3) · 200 Phasenvariation (Beutereste ×1,3) · 300 Verstärkter Motor (×1,3) · 400 Energietaxis (×1,3) · **500 Kollektive Chemotaxis (×3)** · 750 Beute-Witterung (Beutereste ×1,5) · **1000 Navigation am Limit (×5)**
  - **Plasmide:** 3 Kopienzahl-Kontrolle · 5 Konjugation · 10 Toxin-Antitoxin-Systeme · 15 Integrons · 20 Mobiles Genom (Plasmid-Bonus ×1,2 bis ×1,5)
  - **Nukleoid:** 3 Topoisomerasen · 5 Nukleoid-assoziierte Proteine · 10 Supercoiling-Kontrolle · 15 Mehrfache Replikationsgabeln · 20 Chromosomen-Segregation (DNA-Bonus ×1,1 bis ×1,3)
- **Zelle-Reiter (Feedback 38–41, ersetzt Punkt 33):** Die Zellansicht steht fest oben (ca. ein Viertel des Bildschirms) und schrumpft beim Scrollen auf etwa zwei Drittel. Neue Ribosomen, Plasmide und Transporter ploppen beim Kauf kurz auf.
  - **Strukturen als schlanke Einträge:** oben Icon, Name, Anzahl und Kauf-Knopf; darunter die Hauptwirkung farbcodiert, die Pfade kurz mit Stufe („Ertrag 5 · Sparsamkeit 1 · Spezial –“) und der Knopf **„Upgrades“**. Meilenstein-Fortschritt als dünner Balken vom letzten zum nächsten Meilenstein (Feedback 50), Hinweise (z. B. „Es fehlen Aminosäuren“) nur als kleine rote Zeile, wenn sie zutreffen.
  - **Markierung:** leuchtender Punkt am Upgrades-Knopf, sobald dahinter ein freigeschalteter Pfad bezahlbar ist oder eine Spezialisierung vollständig erfüllt ist.
  - **Upgrades-Ansicht:** Kurzbeschreibung (Biologie auf Antippen), Upgrade-Pfade mit Kauf-Knopf, Spezialisierung, die nächsten 3 Meilensteine (alle auf Antippen).
- **Kampf-Status nach Niederlage (Feedback 42):** „Welle 2 verloren (Name). Sammelt auf Welle 1 Beute, neuer Versuch in 6 Siegen.“ und darunter „› oben für einen sofortigen Versuch“.
- **Generations-Reiter (Feedback 34):** DNA-Faktoren, DNA-Polymerase/Replikation („×1,08“ und DNA vorher → nachher) und Gene farbcodiert; jedes Gen zeigt seine Wirkung vorher → nachher.
- **Version (Feedback 37):** Versionsnummer, Build (kurzer Commit) und Datum in den Optionen, „v0.19.0“ klein am unteren Rand. Nach einem Update einmal „Was ist neu“ (nicht bei einem neuen Spielstand).
- **Spezialisierung (Feedback 29):** Dichtes Zytoplasma (ab 50, 3 µg + 4.000 Proteine, Biomasse ×2), Doppelmembran (ab 25, 1,5 µg + 2.500 Proteine, Zuckeraufnahme ×2), Bindungsbooster (ab 25, 2 µg + 3.000 Proteine, Proteinsynthese ×2), Peritriche Begeißelung (ab 15, 2 µg + 3.000 Proteine, Nahrungsangebot ×2). Gilt nur bis zum Generationswechsel. Neues Aussehen in der Zelle: dichteres, gesprenkeltes Zytoplasma, gestrichelte äußere Membran, leuchtende Ribosomen, Geißeln rundum.
- **Population:** In Stufe 1 wird keine Zellzahl angezeigt (sie wäre nur Biomasse ÷ 1 pg). Zellmasse und Zellteilung kommen als eigene Mechanik beim Eukaryoten bzw. Vielzeller.
- **Generationswechsel:** möglich, wenn man **im Moment** mindestens 3 µg Biomasse besitzt (Feedback 52; vorher zählte der Höchststand). Die DNA-Ausbeute hängt weiter am Höchststand des Laufs, damit Käufe die DNA nicht senken. DNA = Basis × Faktoren, im Generations-Reiter aufgeschlüsselt:
  - Basis = 10 × (max. Biomasse ÷ 3 µg)^⅓ (3 µg → 10, 3 mg → 100). Potenz statt Logarithmus, damit sich längeres Spielen lohnt.
  - × (1 + 5 % je besiegter Welle) × (1 + 10 % je Nukleoid, mit Meilenstein ×1,5)
  - × **DNA-Polymerase** (Enzym mit Stufen, kostet Proteine: 150 × 3^Stufe, je Stufe ×1,06)
  - × **Replikation vorbereiten** (Nukleotide investieren: 25 × 3^Stufe, je Stufe ×1,06); dazu Gen *dnaE* ×1,1 je Stufe. Der Nukleotid-Vorrat allein zählt nicht.
  - Beide Investitionen gelten nur für die laufende Generation und sind kein Muss für den ersten Wechsel.
- **Genomgröße** = gesamte jemals gewonnene DNA in kbp. Bonus auf alles: 1 + 0,1 × kbp^0,37 (z. B. 100 kbp → ×1,55; 10.000 kbp → ×4,0), dazu *IS-Elemente*. Bewusst unterlinear, damit die Generationen nicht explodieren (v0.9: kbp^0,5, v0.10: kbp^0,4).
- **Ebene Enzyme (Feedback 70):** Kette Biomasse + Aminosäuren → Proteine → Enzyme → Upgrades.
  - **Chaperone** (GroEL/GroES, Struktur, 100 ng freischalten, ab 50 ng ×1,3): falten je Stück bis 1 Protein/s (× Ertrag × Meilensteine × globale Boni) zu 0,5 Enzymen; 3 ATP/s pro Stück (Verbraucher „Faltung“). Sie falten nur aus dem laufenden Zufluss der Ribosomen, nie aus dem Vorrat, und höchstens die Hälfte davon (v0.17.0; sonst falteten Chaperone mit *dnaK*/*rpoH* in späten Generationen alle Proteine weg und der Lauf blieb stehen); der Rest bleibt als Proteine. Meilensteine bei 5/10/25/50/100 (Hsp70-System, Triggerfaktor, Faltungs-Fabrik, Disaggregasen, Perfekte Proteostase).
  - **Gen groEL/groES** (60 DNA, Stoffwechsel-Ast nach *relA*; *amyE* und *crp* rutschen eine Ebene höher). Gekauft in den ersten 10 Minuten einer Generation gilt es sofort, sonst ab der nächsten: Die Währung wechselt nie mitten im Lauf (Merkmal `enzymeEra` des Laufs).
  - **Aufteilung:** Proteine zahlen Ertrag-Pfade, Merkmale, das erste Bilden von Amylase/Proteasen/Nukleasen und die DNA-Polymerase. Enzyme zahlen Sparsamkeit, Spezial-Pfade, Enzym-Stufen (Verdauung) und Stoffwechsel-Upgrades (Aufnahme, Synthese und Speicher), mit denselben Zahlen wie zuvor in Proteinen. Spezialisierungen bleiben bei Biomasse + Proteinen.
  - **Ausbau (Feedback 75):** Stoffwechsel-Upgrade „Proteinqualitätskontrolle“ (Lon/ClpXP; +1,5 % Enzyme je gefaltetem Protein und Stufe, max. 25, ab 1 Chaperon, kostet Enzyme). Gene *dnaK/dnaJ* (Hsp70, Faltung ×1,2, max. 5, nach *groEL*) und *rpoH* (σ32, Faltung und Lebenspunkte der Jägerzellen ×1,1, max. 5, Kreuzung *dnaK* + *luxI/luxR*). Chaperone zeigen „faltet [X Proteine/s] → [Y Enzyme/s]“; die Protein-Details haben eine eigene Zeile für die Faltung.
  - **Anzeige:** Enzyme als fünfter Wert in der Leiste (Farbe `--r-enzym`, Icon Enzym mit Substrat), Protein-Bilanz = Bildung − Faltung, Chaperone-Fässer in der Zellansicht.
- **Aminosäuren in Generation 2+ (Feedback 67):** Ursache des Defizits (Tobi: −4.500/s): Die Ribosomen-Kapazität wuchs über Ertrag (×1,45/Stufe) und *rrn* (×1,5 bis 7 Stufen = ×17) viel schneller als die Aminosäure-Bildung. Neu: *rrn* ×1,2 je Stufe; Genom-Bonus gilt für Bildung und Verarbeitung gleichermaßen; neues Gen *trpL* (Attenuation, wie beim *trp*-Operon): Warten die Ribosomen, wird die Aminosäure-Synthese hochgefahren (Verhältnis hoch 0,85, höchstens ×(1 + 2·Stufe)). Zytoplasma-Spezial „Aminosäure-Synthese“ ×1,1 je Stufe, Kosten ×2,5 (vorher ×1,3 / ×1,9, das ließ später alles explodieren). Generation 1 ist unverändert.
- **Gene als Stammbaum (Feedback 56):** Unten die Wurzel „Erste Zelle“, vier Äste nach oben, Farbe je Ast (Wachstum grün, Stoffwechsel gelb, Kampf rosa, Erbgut magenta). Ein Gen ist erst erwerbbar, wenn die Gene darunter erworben sind; Kreuzungen brauchen zwei Äste. Gekaufte Knoten und Äste leuchten, erwerbbare sind gestrichelt, ein Punkt zeigt „bezahlbar“. Antippen öffnet Details und Kauf. Alte Spielstände behalten ihre Gene, auch wenn Eltern fehlen.
  - Wachstum: *rrn*-Operons (Proteinsynthese ×1,2, max. 7) → *trpL* (Attenuation, 25 DNA) → *phaC* (PHB-Speicher: Start mit 20 ng/80 ng/320 ng/1,28 µg) → *spo0A* (+4 h offline) → IS-Elemente (Genom-Bonus ×1,1, Kreuzung mit Paraloge Gene)
  - Stoffwechsel: *ptsG* (Zuckeraufnahme ×1,15, max. 10) → *relA* (Pfad „Sparsamkeit“, 40 DNA, jetzt direkt an *ptsG*) → *amyE* (Amylase ab Start, jetzt 300 DNA, Feedback 64) → *crp* (alle Enzyme ×1,2) → *ilv*-Operon (Aminosäure-Bildung ×1,25, Kreuzung *crp* + IS-Elemente)
  - Kampf: Bakteriozin-Cluster (Schaden ×1,25) → *mur*-Gene (Lebenspunkte ×1,25) → Exoenzyme (Beutereste ×1,25) → *luxI/luxR* (Quorum Sensing: Jägerzellen −15 %)
  - Erbgut: *dnaE* (DNA ×1,1, max. 5) → Paraloge Gene (Pfad „Spezial“, Kreuzung *dnaE* + *rrn*) → *tra*-Gene (Plasmid-Bonus ×1,1, Kreuzung mit *mur*) → *gyrA* (DNA-Bonus der Nukleoide ×1,1)
  - Spitze: **Kernhülle** (braucht *ilv*, *luxI/luxR*, *gyrA*), noch als „bald“ gesperrt, kommt mit Stufe 2.
- **Endboss Asgard-Archaeon (Feedback 84, v0.17.0):** Welle 40, nach der Cyanobakterien-Matte (Welle 30), mit fünf normalen Wellen dazwischen. Stärke ×6·10⁹ gegenüber einer normalen Welle 40 (Lebenspunkte und Schaden; v0.17.0: ×2,2·10⁸, mit dem neuen DNA-Balancing in v0.18.0 angehoben), Beute ×20.
  - **Ein Sieg reicht** und wird dauerhaft im Prestige-Spielstand gespeichert (`prestige.asgard`), Meldung „Das Asgard-Archaeon ist besiegt! Die Kernhülle rückt in Reichweite.“
  - **Kernhülle-Knoten** zeigt zwei Bedingungen mit ✓/✗: Sieg über das Asgard-Archaeon (Welle 40) und DNA-Kosten; dazu ein Tor-Knopf „Braucht einen Sieg über das Asgard-Archaeon (Kampf-Tab, Welle 40, bisher Welle X)“, der zum Kampf springt. Der Knoten bleibt „bald“ (Stufe 2).
  - **Intro:** Erreicht man Welle 40 zum ersten Mal, erscheint einmalig ein Fenster mit dem Porträt (`public/bosses/asgard.webp`, runde weiche Maske), Name, einem Satz Biologie und „Zum Kampf“.
  - **Im Kampf:** Porträt groß mit radialer Maske, darüber halbtransparent die Fluoreszenz-Figur mit langsam schwingenden Ausstülpungen (*Prometheoarchaeum*), S-Layer-Gitter und blauen Aktin-ähnlichen Fäden, kein Zellkern. Figur auch auf `kampffiguren.html`.
  - **Balancing (Simulation, `SIM_GENS=15 npm run sim`):** v0.18.0: Sieg in **Generation 11** (Ziel 10–15). v0.17.0: Sieg in Generation 13. Getestete Stärken: ×10⁵ → Gen. 7, ×1,5·10⁷ → Gen. 8, ×1,5·10⁸ → Gen. 10, ×2,2·10⁸ → Gen. 13, ×3·10⁸ → Gen. 14. Die Kurve ist in diesem Bereich steil; Tobis Spielgefühl entscheidet, ob nachjustiert wird.
- **Alle +1 (Feedback 88, v0.18.0):** `bulkPlan`/`buyBulk` in `actions.ts`. Arten: Strukturen (je +1 Stück aller freigeschalteten), Ertrag, Sparsamkeit, Spezial (alle Strukturen mit freiem Pfad), Enzym-Stufen, Stoffwechsel-Upgrades, Merkmale, Kampf-Enzyme. Gesperrtes (Gen fehlt, Tor offen, Höchststufe) fällt aus der Summe. Kauf nur, wenn die Summe bezahlbar ist. Knöpfe stehen unter „Strukturen“ (Zelle), bei Verdauung und Aufnahme (Stoffwechsel) und bei den Merkmalen (Kampf).
- **DNA-Wirtschaft (Feedback 89, v0.18.0):** DNA-Basis 2 statt 10 (`PRESTIGE.dnaBase`). Dafür *dnaE* ×1,5 je Stufe (12 DNA, Anstieg ×2,5, max. 6), DNA-Polymerase und Replikation ×1,1 je Stufe. Erste Gene teurer (*rrn* 10, *ptsG* 8, Bakteriozin 10, *mur* 10), Freischalt-Gene teurer (*rpoS* 40, *relA* 50, *groEL* 80, Paraloge Gene 300). Simulation (der Bot kauft *dnaE* zuerst, wenn es höchstens die halbe DNA kostet, sonst neue Knoten, dann das Billigste):
  - Gekaufte Gene nach Generation 1/2/3/4/5: 4 / 6 / 4 / 3 / 8 (nach Gen. 1: *dnaE*, *rrn*, *ptsG*, Bakteriozin-Cluster).
  - DNA beim Wechsel: 41 / 129 / 341 / 583 / 3.931 / 115.000 / 2,8 Mio. / 29 Mio. Ab Generation 6 ist fast alles gekauft; danach wächst die DNA langsamer (Ziel für Stufe 2).
  - *relA* + *groEL* kosten zusammen 130 DNA: Wer gezielt spart, hat die Enzym-Ebene ab Generation 3; der Bot (kauft breit) ab Generation 4.
  - Generation 1 selbst ist unverändert (Wechsel möglich nach 2 h 30 min, nur die DNA-Menge ist kleiner).
- **Wellen-Belohnung:** Beutereste wachsen nur polynomial (3 × Welle^1,5), Biomasse = so viele Sekunden der eigenen Produktion wie die Welle hoch ist (mind. 20 s, Boss ×3). Vorher wuchsen beide exponentiell; dadurch hat sich der Kampf selbst hochgeschaukelt (mehr Beute → mehr Proteine → stärkere Merkmale → mehr Wellen).
- **Zahlenformat (Feedback 25, 27):** Alle Zahlen laufen über die zentrale Formatierung: bis 999 normal, dann k, M, G, danach wissenschaftlich (1,23e12), Komma als Dezimaltrennzeichen. Biomasse behält ihre Masseneinheiten. Prozentwerte (Plasmide, Nukleoid) sind gerundet; die Geißel zeigt ihre Wirkung als Faktor („Nahrungsangebot ×12“).
- **Offline:** bis 8 h (+ *spo0A*), in groben Schritten nachgerechnet, Kämpfe inklusive.
- **Mini-Tutorial:** Kurze Hinweise als Vesikel über der Navigation, je genau einmal, wegtippbar („Verstanden“). Das betroffene Element pulsiert kurz. Fortschritt im Spielstand (übersteht Generationswechsel); in den Optionen „Tipps anzeigen“ und „Tipps zurücksetzen“. Texte zum Prüfen für Tobi:
  1. *Start:* die vorhandene Karte „Tippe auf die Zelle“ (kein extra Vesikel).
  2. *Erstes Zytoplasma:* „Der Stoffwechsel läuft! Dein Zytoplasma baut jetzt von selbst Biomasse auf. Oben stehen alle Ressourcen: Tippe eine an, um Details zu sehen.“
  3. *Erster ATP-Engpass:* „ATP ist kein Vorrat, sondern Leistung pro Sekunde. Sie wird automatisch auf alle Prozesse verteilt; reicht sie nicht, läuft alles langsamer. Woran es fehlt, zeigt der Stoffwechsel.“
  4. *Ribosomen freischaltbar (200 pg):* „Neue Strukturen schaltest du mit Biomasse frei. Ribosomen verknüpfen Aminosäuren zu Proteinen.“
  5. *Erste Proteine:* „Die ersten Proteine! Mit ihnen bezahlst du Effizienz-Level und Enzyme.“
  6. *Amylase in Reichweite (halbe Kosten erreicht):* „Enzyme erschließen neue Nährstoffe: Die Amylase spaltet Stärke aus der Umgebung in Zucker. Du findest sie im Stoffwechsel.“
  7. *Kampf freigeschaltet:* „Die Stärkequelle lockt Konkurrenten an. Jägerzellen kämpfen automatisch gegen Wellen. Ihre Beute liefert Baustoffe, die es sonst nicht gibt.“
  8. *Generationswechsel möglich:* „Ein Generationswechsel ist möglich. Alles wird zurückgesetzt außer der DNA. Mit ihr kaufst du Gene, die jede neue Generation stärker machen.“
- **Tempo (Startwerte):** Strukturen, Effizienz-Level, Enzyme, Jägerzellen und Merkmale sind teurer geworden, die Produktion ist gleich geblieben. Ziel: Ribosomen nach ca. 5 min, Amylase nach 20–30 min, erster Kampf nach ca. 1 h.
- **Balancing-Stand v0.13.0** (Simulation; der Bot kauft getrennt aus den Kassen Proteine und Enzyme, *groEL* gleich nach dem Wechsel):
  - **Generation 1 unverändert** (Wechsel möglich ab 1 h 53 min, DNA nach 3 h: 156).
  - Enzym-Ära ab Generation 3, erstes Chaperon nach ca. 14 min.
  - **DNA nach 3 h (Gen. 1–5):** 156 / 745 / 8.408 / ca. 31.000 (Wechsel nach 2 h) / 303.560. Deutlich gleichmäßigere Sprünge als v0.11.0 (13.000 / 297.000 / 2,6 Mio.), weil die höheren Upgrades jetzt Enzyme kosten.
  - **ATP-Deckung (Median):** 112 / 125 / 112 / 105 / 105 %. Kauf-Abstände max. 2 min, „Neues“ max. 11–24 min.
- **Sparsamkeit (Feedback 68):** Startkosten 150/200/250 statt 20/25/30, Anstieg ×1,8; kaum Einfluss auf die Simulation (Gen. 1 unverändert).
- **Balancing-Stand v0.11.0 (Vorgänger)** (Simulation wie v0.10; der Bot kauft im Stammbaum jetzt zuerst neue Knoten, dann das Billigste; neue Messgröße „Aminosäure-Deckung der Ribosomen“):
  - **Generation 1 (Referenz, unverändert):** Ribosomen 3,8 min, Amylase 24 min, erste Jägerzelle 1 h 13 min, Wechsel möglich ab 1 h 53 min, DNA nach 2 h / 3 h: 49 / 156.
  - **Aminosäure-Deckung (Median):** 119 % / 116 % / 539 % / 626 % / 1.936 %. Generation 2 vorher 34–49 % (Defizit wie bei Tobi), jetzt keine große Lücke mehr; ab Generation 3 Überschuss (mehr Ribosomen lohnen sich dann).
  - **ATP-Deckung (Median):** 112 % / 122 % / 108 % / 109 % / 137 %.
  - **DNA beim Wechsel:** 156 / 750 / ca. 13.000 / ca. 297.000 / ca. 2,6 Mio. Die Sprünge sind gleichmäßiger (×5, ×17, ×23, ×9) statt eines einzelnen ×38-Sprungs.
  - **Kauf-Abstände:** längste Lücke unter 3 min. ✔ **Neues:** längste Lücke 11–40 min (Generation 5 lang, weil fast alles gekauft ist).
- **Balancing-Stand v0.10.0 (Vorgänger)** (Bot-Simulation `npm run sim`, 5 Generationen à bis zu 3 h; der Bot kauft jetzt auch Enzym-Stufen, Stoffwechsel-Upgrades, wählt den Gärungsweg und kauft Gene nur entlang des Stammbaums):
  - **Generation 1:** Ribosomen 3,8 min, Amylase 24 min, erster Kampf 1 h 14 min, Welle 10 nach 1 h 25 min, **Wechsel möglich ab 1 h 55 min**. DNA nach 2 h / 3 h: 49 / 159.
  - **DNA beim Wechsel (Gen. 1–5):** 159 / 898 / 1.771 / 67.275 / 1.112.862. Der große Sprung liegt jetzt zwischen Generation 3 und 4 (×38), wenn Paraloge Gene und die mittleren Äste gekauft sind.
  - **ATP-Deckung (aktive Phase, Median):** 114 % / 129 % / 213 % / 110 % / 110 %; in 4 von 5 Generationen liegen 63–85 % der Zeit im Zielbereich 80–150 %. Vorher lag sie ab Generation 2 dauerhaft weit darüber (Tobi: 4.830 zu 170 ATP/s).
  - **Kauf-Abstände:** Ø 8–30 s, längste Lücke 2 min 35 s, keine über 5 min. ✔ **Etwas Neues:** längste Lücke meist 14–32 min. ✔ knapp.
  - **Offen:** Tobis Rückmeldung, ob sich Energie jetzt wie ein echter Engpass anfühlt und ob der Sprung zu Generation 4 zu groß ist.

## Balancing-Ziele
Messlatte für alle Zahlen. Tobi legt fest, wie es sich anfühlen soll; Claude Code stellt die Werte so ein, dass die Bot-Simulation (`npm run sim`) diese Ziele trifft. Danach testet Tobi und gibt Rückmeldung („zäh“ / „zu schnell“). Die Werte sind Startwerte und dürfen angepasst werden.

**Tempo**
- Alle 2–5 Minuten ist ein Kauf möglich.
- Alle 15–30 Minuten passiert etwas wirklich Neues (Freischaltung, Enzym, neue Welle, neues Merkmal).
- Erste Generation: ca. 1–2 Stunden bis zum Generationswechsel. Spätere Generationen laufen deutlich schneller.
- Langzeit: Auch nach mehreren Stunden bzw. Tagen soll es noch Ziele geben (nicht nur den Anfang balancieren, sondern auch lange Läufe simulieren).

**Was nie passieren soll**
- Längere Phasen (z. B. 20 Minuten aktiv gespielt), in denen man nichts kaufen kann.
- Upgrades, die sich nicht lohnen.

**Faustregeln**
- Jedes Upgrade bringt spürbar etwas: mindestens +10–20 %.
- Kosten dürfen nicht dauerhaft schneller steigen als die Wirkung. Bekanntes Problem: Merkmale kosten ×1,8 pro Stufe, wirken aber nur additiv (+25–50 % vom Grundwert), dadurch wird jede weitere Stufe schnell schwach. Lösung prüfen: Merkmale multiplikativ oder flachere Kostenkurve.
- Ein Generationswechsel fühlt sich wie ein Sprung an: Die nächste Runde läuft deutlich schneller.

**Rückmeldung von Tobi (2.12., v0.15.0): natürliche Wand ist gewollt**
- Am Ende eines Laufs fehlt Energie, alles läuft langsamer, und wegen fehlender Aminosäuren bilden sich auch Proteine nur langsam. Man merkt dadurch: „Es geht nicht weiter, Zeit für die nächste Generation.“ **Dieses Prinzip ist gewollt** und soll beim Balancing erhalten bleiben (weiche Wand statt harter Grenze).

**Rückmeldung von Tobi (1.12., v0.10.0)**
- Erste Generation vom Pacing **gut**. Zwischendurch ein Aminosäure-Engpass, der sich mit etwas Warten und anderen Upgrades gut lösen ließ. Genau so gewollt: **Der Start (erste Generation) ist die Referenz** und soll bei künftigen Änderungen so bleiben (Simulation als Referenz festhalten). In späteren Generationen darf sich das Tempo und die Art der Engpässe ausdrücklich ändern, damit es abwechslungsreich bleibt.

**Rückkehr nach einer Pause (Feedback 80, Messung in `npm run sim`)**
- Ziel: nach einer Pause etwa 5–10 sinnvolle Käufe, danach eine Weile nichts bezahlbar, keine Kaufkaskaden.
- Gemessen ab 1 h Spielzeit (v0.14.0): Generation 1: 15 min Pause → 9 Kaufhandlungen, 1 h → 13, 4 h → 20; Generationen 2–5: 14–27 Kaufhandlungen. Danach ist meist schon nach 10 s – 1,5 min wieder etwas bezahlbar.
- Erkenntnis: Steilere Kosten senken die Zahl der Kaufhandlungen kaum, bremsen aber den Fortschritt stark (Test: Aufschlag ×1,3 je Generation → spätere Generationen kamen kaum noch voran). Ursache der vielen Käufe ist die Zahl paralleler Dinge (6–7 Strukturen, je 3 Pfade, Merkmale, Enzym-Stufen, Stoffwechsel-Upgrades, Kampf-Enzyme). Umgesetzt ist deshalb nur ein sanfter Aufschlag ab Generation 2 (×1,03 je Generation auf den Anstieg, höchstens ×1,12), der die Generationen gleichmäßiger macht (DNA nach 3 h: 137 / 465 / 2.500 / 5.200 / 22.000 statt 156 / 745 / 8.400 / 31.000 / 300.000).
- **Entschieden (Tobi, 2.12.):** Kein globaler „Alles ausgeben“-Knopf (unbefriedigend), sondern je Bereich ein Knopf „+1 für alles“, siehe Feedback 88.

**Aktuelle Rückmeldung von Tobi (30.11.)**
- Fühlt sich insgesamt noch sehr schnell an. Allerdings waren die Testläufe bisher kurz. Deshalb auch längere Läufe simulieren und prüfen.

## Fahrplan der Evolutionsstufen
Jede Stufe bringt eine neue Ebene dazu (wie die Ebenen in CIFI), nicht nur mehr vom Gleichen. **Alles bleibt auf Zellebene** (Tobi, 2.12.): keine höheren Organismen, sondern Zellen, die kooperieren und sich als Schwarm ausbreiten.
1. **Prokaryot:** eine Zelle, Strukturen kaufen (umgesetzt)
2. **Proto-Eukaryot** (biologisch etwa „FECA“, der erste gemeinsame Vorfahr der Eukaryoten): Kernhülle, raues ER und Golgi, Lipide (Aufnahme, Baumaterial, Speicher). **Großes Finale: Mitochondrium-Boss** (Alphaproteobakterium, Endosymbiose) plus Gen; der Sieg ist der Schritt zur nächsten Stufe.
2b. **Eukaryot** (biologisch etwa „LECA“, der letzte gemeinsame Vorfahr aller heutigen Eukaryoten): β-Oxidation (Lipide → viel ATP im Mitochondrium), **Phagozytose** (Lipid-Schwelle), Sterole (Gen, Sauerstoff), Lysosomen, glattes ER (Lipid-Synthese). Bosse: in der Mitte der Stufe ein **Wimpertierchen** (großer Räuber-Einzeller, der selbst Phagozytose kann; Duell auf Augenhöhe), als **großes Finale das Mimivirus** (Riesenvirus, das Amöben befällt; passt zur Viren-Mechanik). Der Sieg über das Mimivirus ist der Schritt zum Zellverbund.
3. **Zellverbund:** Vorbild soziale Amöben (*Dictyostelium*): einzelne Zellen, die bei Nahrungsmangel zusammenkommen, kooperieren und sich die Arbeit teilen, ohne feste Gewebe. Hier kommen **Zellteilung, Zellmasse und Zelltypen** dazu (wenige große oder viele kleine Zellen; z. B. Fresszellen, Fortpflanzungszellen, Schutzzellen) sowie **Signalstoffe** als neue Ressource (Quorum Sensing, cAMP; passt zu luxI/luxR im Stammbaum). Sterole können Vorstufe für Signalstoffe sein.
4. **Schwarm:** Der Zellverbund breitet sich aus. Neu: **Expeditionen** (wie die Missionen in CIFI): Teile des Schwarms ziehen für echte Stunden in Lebensräume (Tiefsee-Schlote, Gezeitentümpel, Eis, heiße Quellen) und bringen seltene Stoffe zurück (Spurenelemente wie Eisen, Schwefel, Phosphat) für bestimmte Upgrades. Zeitpunkt der Expeditionen ggf. anpassen, je nachdem, wie sich die Stufen entwickeln.
5. **Planet besiedeln:** echtes Ende (der Schwarm besiedelt den ganzen Planeten).
6. **Panspermie (Endlos-Ebene):** Leben verbreitet sich auf einen neuen Planeten; man beginnt wieder als Prokaryot, aber mit dauerhaften Boni. Oberste Prestige-Ebene über den Generationen.

## Stufe 2: Eukaryot (Proto-Eukaryot gebaut in v0.19.0, Stufe Eukaryot in Planung)
Der Proto-Eukaryot (bis zum Mitochondrium) ist gebaut, siehe „Umsetzung Proto-Eukaryot (v0.19.0)“ am Ende dieses Abschnitts. Die Stufe Eukaryot danach (Zellatmung, Phagozytose, Sterole …) noch nicht bauen.

**Entschieden**
- **Der Übergang ist eine echte Evolution und dauerhaft:** Ist der Eukaryot einmal erreicht, startet jede neue Generation direkt als Eukaryot. Die Prokaryoten-Stufe spielt man also nur einmal.
- **Late-Late-Game (Idee für später):** Eventuell gibt es irgendwann eine noch höhere Ebene, bei der man wieder ganz von vorne anfangen muss (eine Prestige-Ebene über den Generationen).
- **Umbau statt neuer Systeme:** Die Prokaryoten-Strukturen werden zu ihren eukaryotischen Gegenstücken umgebaut, die Grundmechanik (Anzahl kaufen, Upgrade-Pfade, Meilensteine, Spezialisierung, ATP, Aminosäuren/Proteine) bleibt erhalten. Kein extra Bonus beim Übergang, weil er eine Art Neustart ist. **Beim Übergang fallen alle Anzahlen auf 0** (wie bei einem Generationswechsel), danach kauft man die eukaryotischen Strukturen neu.
  - Nukleoid → Zellkern · Ribosomen → 80S-Ribosomen mit rauem ER · Zellmembran → Plasmamembran plus Endomembransystem · Geißel → eukaryotische Geißel bzw. Zilien · **Plasmide fallen weg** (keine besondere Fähigkeit)
- **Freischaltung über ein teures Gen „Kernhülle“** (mit DNA kaufen). Erreichbar im Schnitt nach **10–15 Generationen**. **Zusätzlich muss der Endboss der Prokaryoten-Stufe einmal besiegt werden** (Asgard-Archaeon, siehe Feedback 84); ein Sieg reicht und gilt für alle folgenden Generationen. Das in die Balancing-Ziele übernehmen. **Keine weitere Bedingung im Lauf:** Der Schritt zum Eukaryoten ist einfach ein Upgrade, das man mit genug DNA kauft. Dafür wird er **prominent dargestellt** (eigener, auffälliger Bereich im Generations-Tab mit Fortschritt in DNA und kurzer Vorschau, was einen erwartet).
- **Phagozytose:** Eukaryotische Jägerzellen können Gegner direkt verschlingen (neue Angriffsart bzw. neues Merkmal).
- **Neue Gegner im Kampf:** Mit dem Eukaryoten ändern sich die Gegner: eine Reihe **neuer Bakterien** (andere als in der Prokaryoten-Stufe) und **Viren**. Ideen: Streptokokken (Ketten), Staphylokokken (Trauben), Spirochäten (schnell, schraubig), Myxobakterien (jagen im Rudel), Bdellovibrio (Räuberbakterium, das andere Bakterien befällt); bei den Viren z. B. Riesenviren wie das Mimivirus, die Einzeller befallen. Viren könnten eine eigene Mechanik bekommen (befallen die Zelle statt direkt zu kämpfen, z. B. Produktion sinkt, bis die Infektion abgewehrt ist).

**Geplante Reihenfolge der neuen Organellen**
Zellkern → ER → Golgi → Lysosomen → Mitochondrium (Endosymbiose als großes Event) → später als Weggabelung der Chloroplast. Biologisch ist umstritten, ob das Mitochondrium vor oder nach dem Zellkern kam; fürs Spiel kommt es als Höhepunkt später.

**Mitochondrium-Event (Endosymbiose)**
- Das Mitochondrium bekommt man über den Kampf: Ein bestimmter Boss ist ein **Alphaproteobakterium**. Nach dem Sieg wird es aufgenommen, aber nicht verdaut, und wird zum Mitochondrium. Das ist biologisch die Endosymbionten-Theorie.
- Inszenierung: großer Moment mit kurzer Erklärung, das Bakterium wandert sichtbar in die Zelle.
- Gleiches Muster später für den **Chloroplasten**: Boss **Cyanobakterium**.
- **Dauerhaft:** Das Mitochondrium bleibt nach dem Boss-Sieg für immer (auch über Generationswechsel), wie der Eukaryot selbst. Gilt sinngemäß auch für den Chloroplasten.
- **Wirkung:** Schaltet die **Zellatmung** frei, eine Glukose liefert dann rund 30 statt 2 ATP (riesiger Energiesprung, ATP ist danach eine Weile kein Engpass). Zusätzlich ein **Bonus auf Biomasse**, weil sie die Kernressource ist (Höhe per Balancing).
- Welle des Bosses: per Test und Simulation festlegen.

**Zellmasse und Zellteilung** sind auf Stufe 3 (Vielzeller) verschoben: Dort ist die Zellzahl wirklich wichtig. Der Eukaryot bleibt eine einzelne Zelle.

**Offen**
- Weitere neue Kreaturen und Merkmale auf eukaryotischer Seite

**Entscheidungen 2.12. (Tobi)**
- **Keine Zellwand beim Eukaryoten:** Die Zellwand fällt weg; erst der Verlust der starren Wand plus Zytoskelett macht Phagozytose möglich. (Eine Zellwand könnte später zu einer pflanzlichen Weggabelung mit Chloroplast gehören.)
- **Lipide als neue Ressource:**
  - **Quellen:** Aufnahme aus der Umgebung, ein kleiner Teil über das Zytoplasma, der Großteil über **Fettsäure-Transporter**; später eigene Synthese im **glatten ER**. Passende Gene im Stammbaum.
  - **Energie (Zusatz):** Upgrade, bei dem pro Stufe ein größerer Anteil der Lipide über β-Oxidation (im Mitochondrium) zu ATP wird. Wer viel Energie braucht, muss irgendwann Lipide mitnutzen.
  - **Baumaterial:** Organellen brauchen Membran. Organellen-Upgrades brauchen ab bestimmten Stufen (z. B. 10, 50) zusätzlich Lipide (als Tore); mehr Mitochondrien brauchen Lipide.
  - **Speicher:** Lipidtröpfchen als Energiepuffer.
  - **Phagozytose:** wird ab einer bestimmten Menge Lipide bzw. über ein Lipid-Upgrade freigeschaltet (flexible Membran zum Verschlingen).
- **Sterole:** Freischaltung über ein **Gen**, verbessern mit Lipiden. Wirkung: Membran stabiler und zugleich beweglicher, dadurch stärkere Phagozytose (größere Gegner verschlingbar), mehr Lebenspunkte im Kampf, höhere Obergrenze für Organellen. Synthese braucht **Sauerstoff** (Kopplung an die Sauerstoffkatastrophe als Event). Später Vorstufe für Signalstoffe (Stufe 3).
- **Mitochondrium:** wie geplant über den Boss (Alphaproteobakterium) **plus ein Gen** im Stammbaum.
- **Aufteilung in zwei Evolutionsstufen (Tobi, 2.12.):** Proto-Eukaryot (bis zum Mitochondrium-Boss als großes Finale) und Eukaryot (Phagozytose und der Rest). Biologisch gut gedeckt: Eine verbreitete Annahme ist, dass erst die Energie der Mitochondrien aufwendige Dinge wie Phagozytose ermöglicht hat. **Nicht in jeder Generation etwas Neues:** Pro Stufe nur wenige große Neuerungen, dazwischen Generationen zum Ausbauen.
- **Verteilung über den Stammbaum:** Beim Eukaryoten kommt viel Neues dazu. Nicht alles auf einmal freischalten, sondern über einen eigenen Eukaryoten-Stammbaum verteilen. Vorschlag für die Reihenfolge (noch abzustimmen): Kernhülle → raues ER/Golgi → Lipid-Aufnahme (Fettsäure-Transporter) → Mitochondrium (Boss + Gen) → β-Oxidation → Phagozytose (Lipid-Schwelle) → Sterole (Gen, Sauerstoff) → Lysosomen → glattes ER (Lipid-Synthese).

**Festgelegt für den Bau des Proto-Eukaryoten (Tobi, 2.12.)**
- **Übergang:** Bedingungen Asgard-Boss besiegt + Gen Kernhülle. Großes Evolutions-Event mit Animation (Kernhülle schließt sich um das Nukleoid). Bleibt: DNA, Genomgröße, alle bisherigen Gene samt Wirkung, Einstellungen. Fällt auf 0: alle Anzahlen und Vorräte. Ab dann startet jede Generation als Proto-Eukaryot.
- **Umbau der Strukturen:** Nukleoid → Zellkern · Ribosomen → Ribosomen am rauen ER · Zellmembran → Plasmamembran · Geißel → eukaryotische Geißel · Zytoplasma und Chaperone bleiben · Plasmide fallen weg · **neu: Golgi** (Export, Qualität, Schnittstelle zum Kampf).
- **Neue Ressource Lipide:** Quellen Umgebung (kleiner Teil über Zytoplasma, Großteil über Fettsäure-Transporter). Verwendung: Baumaterial (Organellen-Stufen ab z. B. 10/50 brauchen zusätzlich Lipide, als Tore) und Speicher (Lipidtröpfchen). Energie aus Lipiden erst mit dem Mitochondrium (Stufe Eukaryot).
- **Leiste:** zeigt die Stoffe, mit denen man bezahlt: **Biomasse · Proteine · Enzyme · Lipide**, darunter ATP als Energiebalken. Zwischenprodukte wie Aminosäuren stehen nicht fest in der Leiste, sondern erscheinen dort nur als Warnung, wenn sie der Engpass sind (z. B. unter Proteine: „Aminosäuren fehlen 3/s“); Details beim Antippen. Prinzip gilt für alle Stufen.
- **Neuer Stammbaum pro Stufe:** Der Proto-Eukaryot bekommt einen eigenen, neuen Baum (Wurzel „Kernhülle“), z. B. mit Genen für Fettsäure-Transporter, Golgi-Ausbau, Lipidspeicher und dem Mitochondrium-Gen an der Spitze. Der alte Baum bleibt mit seinen Wirkungen erhalten und ist über einen Umschalter (Stufe 1 / Stufe 2) einsehbar; DNA wird gemeinsam genutzt.
- **Kampf:** neue Gegner (Streptokokken, Staphylokokken, Spirochäten, Myxobakterien), Wellenzählung neu ab 1. **Finale: Alphaproteobakterium** als Boss; Sieg plus Gen bringt das Mitochondrium und den Schritt zur Stufe Eukaryot (die selbst noch nicht gebaut wird; danach „bald“). **Boss-Porträt (von Tobi mit Leonardo):** `public/bosses/alphaproteobakterium.webp` (Doppelmembran, cristae-artige innere Membranen, Geißel; orange-rot wie MitoTracker-Färbung). Einbau wie beim Asgard-Boss (Intro mit Name und einem Satz Biologie, großer Boss im Kampf, weiche Kanten).

**Umsetzung Proto-Eukaryot (v0.19.0)**
- `prestige.stage` (1/2) und `prestige.alpha` bleiben dauerhaft. Gen *Kernhülle* (200 Mio. DNA, Tor Asgard-Sieg) löst `evolve()` aus: neuer Lauf in Stufe 2, Gene und DNA bleiben. Generationsnummer läuft weiter.
- **Preis-Maßstab** `STAGE2.scale`: Biomasse, Proteine und Enzyme ×300 für alle Preise (Strukturen, Freischalten, Pfade, Merkmale, Jägerzellen, Enzyme, Spezialisierungen, Polymerase), Tippen, Wellen-Biomasse und Wechsel-Schwelle (3 µg × 300). Die DNA-Formel rechnet mit der unskalierten Schwelle weiter, dazu der Faktor „Eukaryotisches Genom“ ×10.000.
- **Strukturen:** gleiche Zahlen, eukaryotische Texte (`STAGE2_STRUCT`, `MILESTONES2`). Neu: Fettsäure-Transporter (0,1 Lipide/s je Stück, Ertrag ×1,25, ATP 1,5) und Golgi-Apparat (je Stück +4 % Enzyme und +3 % Schaden × Ausbau, ATP 2, freischalten 40.000 × 300 pg). Plasmide fehlen.
- **Lipide:** Zytoplasma 0,005/s je Stück, Speicher 400 × 1,5^Lipidtröpfchen × 2^Seipin. Lipid-Bedarf je Stück ab Nr. 10: Grundwert × 1,12^(n−10), ab Nr. 50 ×3 (Plasmamembran 60, Raues ER 40, Geißel 80, Golgi 120, Zellkern 800). Energie aus Lipiden erst mit dem Mitochondrium (Stufe Eukaryot).
- **Kampf:** Stufe-2-Wellen so stark wie Stufe-1-Welle n + 25; Bosse alle 5 Wellen; Alphaproteobakterium Welle 30, Stärke ×1.000. Merkmale: Zellkortex statt Zellwand, Porenbildner statt Bakteriozin, Glykokalyx statt Kapsel.
- **Stammbaum 2:** Sec61 (Proteinsynthese ×1,2), FATP (Lipide ×1,25), Aktin (Schaden ×1,25), Histone (DNA ×1,5, max. 6), COPII (Golgi ×1,25), Seipin (Lipid-Speicher ×2), Tubulin (LP ×1,25), Topoisomerase II (Zellkern-DNA ×1,1), SRP (Enzyme ×1,15), Dynein (Geißeln ×1,2), Spleißosom (Genom ×1,1), Mitochondrium (3 Mrd. DNA + Alpha-Sieg; Wirkung kommt mit der Stufe Eukaryot), darüber „Eukaryot: bald“.
- **Balancing (Simulation, `SIM_GENS=22 npm run sim`):** Asgard in Generation 11, Evolution direkt danach. Erste Proto-Eukaryot-Generation: Wechsel möglich nach 1 h 43 min, Kauf alle 19 s, längste Kauflücke 1 min 48 s, 26-mal Neues. Gen-Käufe je Wechsel in Stufe 2: 2 / 2 / 2 / 2 / 2, dann viele (DNA steigt ab Generation 17 stark). Alpha-Sieg und Mitochondrium in Generation 19 (8 Generationen Proto-Eukaryot).
- **Beobachtung:** Enzyme stapeln sich in späten Generationen beider Stufen (wenige Ausgaben, viele Upgrades sind voll). Ein höherer Enzym-Maßstab bremste in der Simulation alles; besser später neue Verwendungen für Enzyme schaffen. Lipide liegen oft am Speicher: als Baumaterial spürbar, aber selten knapp; Rückmeldung von Tobi abwarten.

## Feedback-Liste (offen)
*Erledigtes steht ganz unten unter „Erledigt“.*

77. **Beobachtungspunkt (noch nicht bauen): Fokus-Schalter Proteine/Enzyme.** Falls sich zeigt, dass man Proteinmangel bei Enzymüberschuss hat (oder umgekehrt), einen einfachen Dreifach-Schalter einbauen: Fokus Proteine · ausgeglichen · Fokus Enzyme (Anteil der neuen Proteine, den die Chaperone falten). Bewusst kein stufenloser Regler (vgl. die frühere ATP-Verteilung, die gestresst hat). Erst bauen, wenn Tobi es beim Spielen braucht.
95. **Scrollen im Zelle-Tab deutlich langsamer als in den anderen Tabs:** Ursache vermutlich das Schrumpfen der Zellansicht beim Scrollen (`CellTab.svelte`): Bei jedem Scroll-Ereignis wird `shrink` neu gesetzt und die **Höhe** der großen SVG-Zelle geändert (mit `transition`). Das zwingt den Browser, Zelle und Liste bei jedem Scrollschritt neu zu berechnen und zu zeichnen. Lösung: Verkleinern nur über `transform: scale(...)` (läuft auf dem Grafikchip, ohne Neuberechnung des Layouts) bzw. nur in zwei Zuständen (groß/klein) per Schwellwert, Scroll-Ereignisse höchstens einmal pro Bild verarbeiten. Danach auf dem Handy vergleichen, ob es so flüssig scrollt wie die anderen Tabs.

## Offene Punkte
- Welche Werte genau an der DNA hängen (Gen-Liste)
- Balancing und Zahlenkurven (Stand siehe „Balancing-Stand“; Rückmeldung von Tobi zur Länge der ersten Generation)
- Details zum Kampf
- Name des Spiels (Arbeitstitel: Idle Evolution)

## Erledigt
Umgesetzte Punkte aus der Feedback-Liste (Details zur Umsetzung oben unter „Umsetzung Meilenstein 1“).

1. ✅ **Zellzahl neben der Biomasse ist überflüssig:** Sie wird 1:1 aus der Biomasse berechnet (1 pg = 1 Zelle) und zeigt nichts Neues. Optionen:
   - **Zellmasse als eigener Wert:** Zellen werden durch Upgrades größer (Prokaryot ≈ 1 pg, Eukaryot 1–10 ng). Zellen = Biomasse ÷ Zellmasse. Das ergibt den Trade-off wenige große, starke Zellen gegen viele kleine (Verteidigung gegen Schwarm).
   - **Zellteilung als Mechanik:** Teilung kostet ATP und braucht eine Mindestmasse. Wachstum und Teilung konkurrieren ums Energiebudget.
   - Claudes Empfehlung: beides kombinieren. Einfachste Alternative: Zellzahl in Stufe 1 ausblenden, Population erst ab Vielzellern.
   - **Entschieden:** In Stufe 1 (Prokaryot) wird die Zellzahl ausgeblendet. Zellmasse und Zellteilung kommen als eigene Mechanik beim Übergang zum Eukaryoten bzw. Vielzeller. Dann noch zu klären: Woher kommen neue Zellen (Teilung oder Biomasse ÷ Zellmasse)? Was bringt die Zellzahl (Produktion, Kreaturen, DNA)? Was bringt große Zellmasse? Wodurch wächst sie?
2. ✅ **Strukturen per Klick freischalten statt automatisch:** Ribosomen, Geißel und Plasmide erscheinen bisher von selbst, sobald die maximale Biomasse eine Schwelle erreicht (Ribosomen 200 pg, Geißel 500 pg, Plasmide 800 pg; Nukleoid 2500 pg). Gewünscht: Der Spieler schaltet sie bewusst durch Anklicken frei. **Entschieden:** Das Freischalten kostet Biomasse, und zwar genau die bisherigen Schwellen (Ribosomen 200 pg, Geißel 500 pg, Plasmide 800 pg, Nukleoid 2500 pg). Gilt auch fürs Nukleoid.
3. ✅ **Ressourcen-Menü oben rechts:** ein Ausklappmenü, das alle Ressourcen mit aktuellem Stand (und ggf. Rate) zeigt.
4. ✅ **Aminosäuren deutlicher als Ressource zeigen:** Aktuell ist nicht klar erkennbar, dass Aminosäuren eine eigene Ressource sind (hängt mit Punkt 3 zusammen).
5. ✅ **Der Anfang ist zu schnell:** Entweder die automatische Produktion schwächer machen oder die Upgrades teurer. Claudes Empfehlung: eher die Kosten anheben (Grundkosten und/oder Kostenanstieg der ersten Strukturen), weil sich schwächere Produktion schnell zäh anfühlt. Vorher ein Ziel-Tempo festlegen, z. B. nach wie vielen Minuten Ribosomen, Amylase und der erste Kampf erreichbar sein sollen. *Entscheidung offen.*
6. ✅ **Kampf-Upgrades am Anfang zu billig:** Die ersten Kampf-Upgrades kosten nur wenige pg, damit schafft man sofort sehr viel. Teurer machen (passt zu Punkt 5).
7. ✅ **Kampfausrichtung streichen:** Der Kampf läuft komplett automatisch ab, ohne Taktik-Einstellung. Der Spieler beeinflusst ihn nur über Kreaturen und Merkmale. **Entschieden.**
8. ✅ **ATP-Verteilung stresst:** Ständig abwägen zu müssen, wie die Energie gewichtet wird, fühlt sich nicht gut an. Claudes Vorschlag: ATP bleibt eine Leistung pro Sekunde, wird aber **automatisch verteilt** (z. B. anteilig auf alle laufenden Prozesse). Reicht sie nicht, läuft alles gleichmäßig langsamer, und die Anzeige zeigt klar den Engpass. Der Spieler kümmert sich nur darum, mehr ATP zu erzeugen. **Entschieden:** automatische Verteilung wie beschrieben, keine manuelle Gewichtung und vorerst auch kein „Bevorzugen“.
9. ✅ **Merkmale („Ausrüstung“) im Kampf: Wirkung direkter zeigen:** Beim Ausrüsten und beim Stufen-Upgrade muss sofort erkennbar sein, was sich verbessert. Vorschlag: Vorher/Nachher-Werte direkt am Button bzw. an der Karte (z. B. „Angriff 12 → 15“, „Verteidigung +20 %“), dazu die Auswirkung auf die Gesamtstärke der Kreaturen im Vergleich zur aktuellen Welle.
10. ✅ **Enzyme (Amylase, Nuklease, Protease): Effekt-Zeile ergänzen:** Jedes Enzym bekommt eine Zeile, die direkt den konkreten Effekt zeigt (z. B. „Amylase: +60 Glukose/s aus Stärke“, „Protease: +4 Aminosäuren pro Beuterest“), am besten wie bei Punkt 9 mit Vorher/Nachher.
11. ✅ **Ressourcen immer sichtbar statt Ausklappmenü:** Das Ausklappmenü aus Punkt 3 wird ersetzt. Alle Ressourcen stehen nebeneinander in der oberen Leiste, damit man sie immer sieht. Für die Handybreite: Icon + kompakte Zahl, nur bereits freigeschaltete Ressourcen; Details (z. B. Rate) beim Antippen. Jede Ressource ist farbcodiert (farbiges Kästchen hinter dem Wert), dieselbe Farbe in der Übersicht und bei allen Freischaltungen und Upgrades (Kosten, Effekte, Raten). **Entschieden.**
12. ✅ **Zellmembran-Karte zeigt Kapazität als „Aufnahme“:** Auf der Karte steht z. B. „51,6/s Glukose-Aufnahme“, tatsächlich aufgenommen werden aber nur 12/s, weil die Aufnahme das Minimum aus Membran-Transport und Nahrungsangebot ist. Das verwirrt. Vorschlag: „12 von 51,6/s genutzt · Transportkapazität“, und wenn das Nahrungsangebot der Engpass ist, ein Hinweis direkt auf der Karte („Mehr Membran bringt gerade nichts, es fehlt Nahrung: Geißeln oder Amylase“). Gilt sinngemäß auch für andere Strukturen, deren Wert eine Obergrenze ist. Konkret außerdem:
    - **Aminosäuren:** Die Ressourcenleiste zeigt nur Vorrat und Netto-Rate. Verbrauchen die Ribosomen alles sofort, steht dort 0 und ±0, obwohl Aminosäuren gebildet werden (wirkt wie ein Fehler). Beim Antippen deshalb Bildung und Verbrauch getrennt zeigen, z. B. „+2,2/s gebildet · −2,2/s von Ribosomen verbraucht“.
    - **Ribosomen-Karte:** Auslastung zeigen, z. B. „56 % ausgelastet · es fehlen Aminosäuren“, damit klar ist, dass mehr Ribosomen gerade nichts bringen, mehr Zytoplasma aber schon.
13. ✅ **Mini-Tutorial im Spiel:** Kurze, kontextbezogene Hinweise statt eines langen Tutorials am Anfang. Jeder Hinweis erscheint genau einmal, wenn er gebraucht wird, als kleines Vesikel mit 1–2 Sätzen. Das betroffene Element pulsiert kurz. Hinweise sind wegtippbar, der Fortschritt wird gespeichert, und in den Optionen gibt es „Tipps aus“ bzw. „Tipps zurücksetzen“. Ablauf:
    1. **Start:** Auf die Zelle tippen, um Nahrung aufzunehmen (gibt es schon als Karte).
    2. **Erstes Zytoplasma:** Der Stoffwechsel läuft jetzt von selbst. Hinweis auf die Ressourcenleiste: Antippen zeigt Details.
    3. **Erster ATP-Engpass:** ATP ist Leistung pro Sekunde und wird automatisch verteilt. Verweis auf den Stoffwechsel-Tab, der den Engpass zeigt.
    4. **Erste Freischaltung möglich (Ribosomen):** Strukturen werden mit Biomasse freigeschaltet. Ribosomen machen aus Aminosäuren Proteine.
    5. **Erste Proteine:** Proteine bezahlen Effizienz-Level und Enzyme.
    6. **Amylase verfügbar:** Enzyme erschließen neue Nährstoffe (Stärke).
    7. **Kampf freigeschaltet:** Jägerzellen kämpfen automatisch gegen Wellen. Beute liefert Baustoffe, die es sonst nicht gibt.
    8. **Generationswechsel möglich:** Alles wird zurückgesetzt außer der DNA. Gene machen die nächste Generation stärker.
    *Offen: Abstimmung der Texte mit Tobi.*
14. ✅ **DNA-Bonus beim Generationswechsel aktiv verstärken:** Bisher zählt nur, was man hat bzw. erreicht hat (max. Biomasse, höchste Welle, Nukleotid-Vorrat, Nukleoide). Gewünscht: Ressourcen bewusst ausgeben, um mehr DNA zu bekommen. Ideen:
    - **DNA-Polymerase** als Enzym mit Stufen: kostet Proteine, jede Stufe gibt mehr DNA beim Wechsel.
    - **Replikation vorbereiten:** Nukleotide werden aktiv investiert statt nur gezählt.
    - **Aufschlüsselung im Generations-Tab:** welcher Faktor wie viel DNA bringt.
    *Grundsätzlich entschieden (ja). Umgesetzt: alle drei (Polymerase, Replikation, Aufschlüsselung).*
15. ✅ **Merkmale ohne Ausrüsten:** Das Ausrüsten mit Slots im Kampf fällt weg. Alle entwickelten Merkmale wirken immer. Slots, „Ausrüsten/Ablegen“ und die Slot-Anzeige entfernen; Vorher/Nachher-Anzeige beim Verbessern bleibt. **Entschieden.**
16. ✅ **Ressourcenleiste springt:** Wenn sich Zahlen ändern, ändert sich die Breite der Kästchen, und das letzte Kästchen springt zwischen den Zeilen hin und her. Lösung: feste Breiten bzw. ein festes Raster (z. B. gleich breite Spalten), sodass das Layout stabil bleibt, egal wie die Zahlen aussehen.
17. ✅ **Zytoplasma-Karte zeigt auch Aminosäuren:** Bisher steht dort nur Biomasse/s. Dass Zytoplasma (und dessen Effizienz) die Hauptquelle für Aminosäuren ist, sieht man nicht. Karte zeigt beides farbcodiert: Biomasse/s und Aminosäuren/s.
18. ✅ **Eigener Hebel für Aminosäuren:** Ein zweiter Effizienz-Pfad am Zytoplasma, z. B. „Aminosäure-Synthese-Enzyme“, der nur die Aminosäure-Bildung verstärkt (kostet Proteine). So kann man gezielt Aminosäuren fördern, ohne nur in Biomasse zu investieren. In die Balancing-Ziele einpassen.
19. ✅ **Energie-Anzeige verständlicher:** „24 von 26,7 ATP/s benötigt“ ist irreführend, man versteht nicht, was erzeugt und was gebraucht wird. Vorschlag: zwei klar beschriftete Zeilen, „**Erzeugt:** 24 ATP/s“ und „**Benötigt:** 26,7 ATP/s“, darunter der Status in Worten: „Deckung 90 %: alle Prozesse laufen langsamer“ bzw. „Überschuss +5 ATP/s: ungenutzt, du kannst mehr Prozesse betreiben“. Balken: Erzeugung im Verhältnis zum Bedarf. Das ATP-Kästchen in der Ressourcenleiste zeigt am besten die Deckung in % statt nur der Erzeugung.
20. ✅ **Design-Dokument korrigieren:** Beim Aufräumen wurde im Abschnitt „Freischaltung der Nährstoffe“ alles ab Stärke abgehakt, auch Lipide, Sauerstoff, Licht und Spurenelemente. Die gibt es noch nicht (spätere Stufen). Häkchen nur dort setzen, wo es wirklich umgesetzt ist.
21. ✅ **„X von Y“ im farbigen Kästchen ist missverständlich:** Auf der Ribosomen-Karte steht „[Aminosäuren-Kästchen] 10,1 von 19,8/s verarbeitet“. Das liest sich, als hätte man genug Aminosäuren, dabei ist der Vorrat 0 und genau das ist der Engpass. Regel: Ein farbiges Ressourcen-Kästchen enthält immer nur **eine** Menge, nie „X von Y“. Stattdessen getrennte, klar beschriftete Angaben, z. B. Ribosomen: „**Nachschub:** [10,1/s] · **Kapazität:** 19,8/s · 51 % ausgelastet“, darunter der rote Hinweis. Genauso bei der Zellmembran („Aufgenommen: [12/s] · Kapazität: 51,6/s“). Passt zu Punkt 19 (Energie).
    - **Wort „Auslastung“ vermeiden** (klingt komisch). Stattdessen in einem Satz, was passiert: „Könnten [19,8/s] verarbeiten, bekommen aber nur [10,1/s] Aminosäuren.“ Darunter der Hinweis, was hilft. Ist genug Nachschub da: „Arbeiten voll: [19,8/s] Aminosäuren → Proteine.“
22. ✅ **Bedarf in den Ressourcen-Details zeigen:** Beim Antippen einer Ressource (z. B. Aminosäuren) steht bisher Bildung, Verbrauch und netto. Es fehlt der aktuelle **Bedarf**, also wie viel die Verbraucher gern hätten. Beispiel Aminosäuren: „Gebildet: [11,7/s] · Bedarf der Ribosomen: [19,8/s] · Es fehlen 8,1/s“. Ist mehr da als gebraucht wird: „Überschuss +X/s, wird gelagert“. Gleiches Muster wie Energie (Punkt 19) und für alle Ressourcen mit Verbrauchern.
23. ✅ **Pop-up bei besiegten Wellen streichen:** Die Meldung nach jeder besiegten Welle fällt weg. **Entschieden.**
24. ✅ **Meilenstein-Boni bei Upgrades (wie in CIFI):** Upgrades laufen in Blöcken, z. B. 10 Stufen: Die ersten 9 geben einen kleinen Bonus, die 10. einen großen (z. B. ×2 auf den Wert). Vor allem für die Kampf-Merkmale; löst nebenbei das Problem, dass Merkmale mit steigender Stufe schwach werden. Anzeige: Fortschritt bis zum nächsten Meilenstein (z. B. „7/10 · bei 10: ×2 Schaden“), der Meilenstein-Kauf optisch hervorgehoben. **Entschieden:** vorerst nur für den Kampf (Merkmale). Strukturen und Effizienz-Level bleiben ohne Meilensteine. Blockgröße und Bonushöhe legt das Balancing fest (Startwert 10 Stufen, ×2).
25. ✅ **Rundungsfehler bei Prozentangaben:** Plasmide zeigen „+15.000000000000002 % Produktion“ (Gleitkomma-Fehler, außerdem Punkt statt Komma). Alle Zahlen im Spiel durch die zentrale Formatierung (fmt) schicken, auch Prozentwerte bei Plasmiden und Nukleoid. Kurz alle Anzeigen auf weitere unformatierte Zahlen prüfen.
26. ✅ **Protease und Nuklease zu günstig:** Aktuell Amylase 700, Protease 80, Nuklease 250 Proteine. Protease und Nuklease kommen später (nach Welle 1 bzw. 3) und sollen deshalb nicht billiger sein als die Amylase. Vorschlag als Startwert: Protease ca. 1.000–1.500, Nuklease ca. 2.000–3.000 Proteine; mit der Simulation gegen die Balancing-Ziele prüfen.
27. ✅ **Zahlenformat für große Zahlen:** Statt „Tsd.“ die Kurzformen **k** (Tausend), **M** (Million), **G** (Milliarde), danach wissenschaftliche Schreibweise mit **e** (z. B. 1,23e12). Gilt überall (Ressourcenleiste, Kosten, Effekte). Biomasse behält ihre Masseneinheiten (pg, ng, µg …). Komma als Dezimaltrennzeichen bleibt.
28. ✅ **Benannte biologische Meilensteine für Strukturen (Test):** Anders als im Kampf (gleichmäßig alle 10 Stufen ×2) gibt es bei Strukturen benannte Meilensteine bei wachsenden Anzahl-Schwellen, jeder mit eigenem Effekt und kurzer Biologie-Erklärung. Auf der Karte: „Polysomen bei 25 Ribosomen (18/25)“, beim Erreichen ein kurzer Hinweis. Erster Entwurf (Schwellen und Werte legt das Balancing fest):
    - **Zytoplasma** 10: Glykolyse-Enzymkomplexe (Biomasse ×1,5) · 25: Metabolon, Enzyme arbeiten im Verbund (Aminosäure-Bildung ×1,5) · 50: Biomasse und Aminosäuren ×2
    - **Zellmembran** 10: Porine, Kanalproteine (Zuckeraufnahme ×1,5) · 25: ABC-Transporter (Zuckeraufnahme ×2)
    - **Ribosomen** 25: Polysomen, mehrere Ribosomen an einer mRNA (Proteinsynthese ×2) · 50: Gekoppelte Transkription und Translation (Proteinsynthese ×1,5)
    - **Geißel** 5: Chemorezeptoren (Nahrungsangebot ×1,5) · 15: Schwärmen (Nahrungsangebot ×2)
    - **Plasmide** 3: Konjugation (Plasmid-Bonus ×2)
    - **Nukleoid** 3: Nukleoid-assoziierte Proteine (DNA-Bonus der Nukleoide ×1,5)
    *Status: Entwurf von Tobi so übernommen, wird im Spiel getestet.*
    - **Großer Boost bei 100 Stück:** Zusätzlich zu den benannten Meilensteinen gibt es bei 100 Stück einen großen Boost für eine bestimmte Ressource (Startwert ×3), z. B. Zytoplasma 100: Aminosäuren ×3 · Ribosomen 100: Proteine ×3 · Zellmembran 100: Zuckeraufnahme ×3. Das ist das große Ziel pro Struktur.
29. ✅ **Spezialisierung von Strukturen (Arbeitstitel):** Hat eine Struktur eine Schwelle erreicht, kann sie sich zu einer höheren Form umbauen (wie die Schiff-Evolutionen in CIFI). Kostet viel (z. B. Proteine plus Biomasse), gibt danach einen dauerhaften großen Multiplikator, und die Struktur sieht in der Zelle anders aus (neue Animation). Gilt **innerhalb einer Generation** und wird beim Generationswechsel zurückgesetzt. Darf deshalb **nicht „Evolution“** heißen. Vorbilder:
    - Zellmembran → Doppelmembran (gramnegativ)
    - Geißel → peritriche Begeißelung
    - Zytoplasma → Dichtes Zytoplasma (makromolekulares Crowding: Reaktionen laufen schneller)
    - Ribosomen → Bindungsbooster (Arbeitsname; z. B. Elongationsfaktoren beschleunigen die Peptidbindung)
    - weitere nach Bedarf (keine, die den späteren Eukaryoten-Übergang vorwegnehmen, also nicht 80S-Ribosomen oder Zellkern)
    *Offen: endgültiger Name, Schwellen, Kosten (Balancing).*
30. ✅ **Freischalten gibt direkt 1 Stück:** Wer eine Struktur freischaltet (z. B. Ribosomen), hat sofort 1 davon. Der nächste Kauf kostet dann den normalen Preis für das 2. Stück. **Entschieden.**
31. ✅ **Unterpunkte pro Struktur (wie die Schiff-Upgrades in CIFI):** Jede Struktur bekommt mehrere Upgrade-Pfade mit eigenen Stufen:
    - **Ertrag:** mehr Leistung (die bisherige Effizienz), von Anfang an verfügbar
    - **Sparsamkeit:** weniger ATP-Bedarf
    - **Spezial:** eigener Effekt pro Struktur, z. B. Zytoplasma: Aminosäure-Synthese (gibt es schon) · Zellmembran: mehr Nahrungsangebot · Ribosomen: weniger Aminosäuren pro Protein · Geißel: mehr Beutereste
    - **Freischaltung über Generationen:** Sparsamkeit und Spezial gibt es erst ab einer späteren Generation, im Schnitt in der 2. oder 3. Generation (z. B. als Gen, das mit DNA gekauft wird, oder automatisch ab Generation X).
    - **Handy-UI:** Antippen der Struktur öffnet eine Detailansicht mit allen Unterpunkten; auf der Karte bleibt nur der Kauf-Button.
    - **Entschieden:** Freischaltung per **Gen**, das mit DNA gekauft wird. Die Gene stehen bei den Upgrades im Generations-Tab. Kosten so wählen, dass sie im Schnitt in der 2. oder 3. Generation erreichbar sind.
    - **Entschieden:** Auch die schon gebaute Aminosäure-Synthese (Spezial-Pfad des Zytoplasmas) gibt es erst per Gen mit DNA, nicht mehr ab Generation 1. Balancing prüfen: In Generation 1 muss sich der Aminosäure-Engpass weiterhin über mehr Zytoplasma, Ertrag und Proteasen lösen lassen.
32. ✅ **Generationswechsel teurer:** Die Schwelle liegt bei 100 ng maximaler Biomasse und ist zu niedrig. Anheben, sodass die erste Generation die Balancing-Ziele trifft (ca. 1–2 Stunden). Startwert-Vorschlag: im Bereich 1–10 µg, mit der Simulation festlegen. Die DNA-Formel so anpassen, dass sich der erste Wechsel trotzdem lohnt.
33. ✅ **Struktur-Detailansicht zu lang, Upgrades direkt sichtbar:** Die Upgrade-Pfade (Ertrag, Sparsamkeit, Spezial) gehören direkt auf die Karte, kompakt als Knöpfe mit Stufe und farbcodierten Kosten, ohne dass man erst die Detailansicht öffnen muss. Die Detailansicht wird deutlich kürzer und enthält nur noch Erklärung, Spezialisierung und Meilensteine (Meilensteine eingeklappt bzw. nur die nächsten 2–3 sichtbar, Rest auf Antippen).
34. ✅ **Farbcodierung bei den DNA-Upgrades vervollständigen:** Im Generations-Tab sind die Effekte noch nicht farbcodiert, z. B. bei DNA-Polymerase/Replikation „×1,5 DNA · 3,2 → 4,8“ und bei den Genen (Effekt fehlt ganz). Alle Werte als farbige Kästchen nach den Grundregeln, Gene mit Vorher/Nachher ihres Effekts.
35. ✅ **Mehr Meilensteine bei den Strukturen, bis 1000:** Statt nur 10/25/50/100 eine Kette bis 1000 Stück, z. B. 10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000. Große Boosts (wie bisher bei 100) zusätzlich bei 500 und 1000. Jeder Meilenstein mit biologischem Namen und kurzer Erklärung; Claude Code formuliert die Namen beim Bauen selbst (biologisch korrekt), Tobi schaut danach drüber.
36. ✅ **Kräftigere Farben und anderer Hintergrund:** Die Farben insgesamt etwas kräftiger (Ressourcen-Farben, Knöpfe, Akzente, Zellansicht), der Lehrbuch-Stil bleibt aber erhalten. Der Hintergrund soll sich vom jetzigen hellen Beige-Papier unterscheiden.
    - **Entschieden (Test): Dunkelfeld/Fluoreszenz-Look.** Hintergrund dunkles Petrol bis Nachtblau, die kräftigeren Farben leuchten darauf wie in einem Fluoreszenzbild. Dafür alle Flächen, Karten, Texte und Kästchen auf dunklen Grund umstellen (helle Schrift, ausreichender Kontrast, auch im Sonnenlicht am Handy lesbar). Die Zellansicht passend anpassen (z. B. leicht leuchtende Organellen).
    - Das helle Papier-Design als Option in den Einstellungen behalten („Hell/Dunkel“), damit man vergleichen und zurückwechseln kann.
    - In GAME_DESIGN.md beim Abschnitt Optik den Stil entsprechend nachtragen.
37. ✅ **Versionsanzeige und Änderungsprotokoll:** Eine sichtbare Versionsnummer (z. B. „v0.5.0“ plus Build-Datum bzw. kurzer Commit), in den Optionen und klein am Rand. Nach einem Update einmalig „Was ist neu“ mit den wichtigsten Änderungen dieser Version (kurz, in Spielersprache). Die Versionsnummer bei jedem Bauauftrag hochzählen und die Änderungen in einer CHANGELOG.md im Repo pflegen. Hilft auch beim Testen: Tobi sieht sofort, ob das Handy schon die neue Version geladen hat (PWA-Cache). Plasmide und Nukleoid (teuer, wenige Stück) bekommen eine eigene, kürzere Kette mit kleineren Schwellen.
38. ✅ **Knopf „Details“ an den Strukturkarten in „Upgrades“ umbenennen:** Mit „Details“ tippt man nicht drauf, weil man dahinter nur Infos erwartet.
39. ✅ **Zelle immer sichtbar:** Im Zelle-Tab steht die Zellansicht fest oben unter der Ressourcenleiste (ca. ein Viertel des Bildschirms), nur die Liste darunter scrollt. Beim Scrollen schrumpft sie etwas, bleibt aber sichtbar. Ein Kauf ist sofort in der Zelle zu sehen (z. B. neues Ribosom taucht mit kleiner Animation auf).
40. ✅ **Schlankere Strukturkarten:** Kompakte Zeilen statt großer Karten, damit fast alle Strukturen auf einen Bildschirm passen:
    - Zeile 1: Icon, Name, Anzahl, Hauptwirkung (farbcodiert), Kauf-Knopf mit Kosten
    - Zeile 2: Upgrade-Pfade kurz mit Stufe (z. B. „Ertrag 3 · Sparsamkeit 1 · Spezial 0“) und der Knopf „Upgrades“ (Punkt 38)
    - Meilenstein-Fortschritt als dünner Balken unter der Zeile statt als Text
    - Hinweise (z. B. „Es fehlen Aminosäuren“) nur, wenn sie zutreffen, als kleine rote Zeile
    - Alles Weitere (Erklärung, Upgrade-Knöpfe, Spezialisierung, alle Meilensteine) hinter „Upgrades“. Damit wird Punkt 33 (Upgrade-Knöpfe direkt auf der Karte) zugunsten der schlanken Zeile umgedreht: die Pfade stehen mit Stufe auf der Karte, gekauft wird in der Upgrades-Ansicht. Die Upgrades-Ansicht dafür kurz und übersichtlich halten.
41. ✅ **Markierung am Upgrades-Knopf:** Der Knopf „Upgrades“ an einer Strukturkarte bekommt eine auffällige Markierung (z. B. kleiner leuchtender Punkt oder Zahl), sobald dahinter etwas freigeschaltet oder verbessert werden kann, also wenn ein Upgrade-Pfad, eine Spezialisierung o. Ä. bezahlbar ist. Verschwindet wieder, wenn nichts mehr bezahlbar ist.
42. ✅ **Kampf-Status nach einer Niederlage verständlicher:** „Sammelt Kraft (noch 6 Siege bis zum nächsten Versuch)“ ist unklar. Besser z. B.: „**Welle 2 verloren.** Sammelt auf Welle 1 Beute, neuer Versuch in 6 Siegen.“ plus kleiner Hinweis „› für sofortigen Versuch“. Die verlorene Welle beim Namen nennen.
43. ✅ **Knöpfe zeigen, was außer Ressourcen fehlt:** Beispiel Spezialisierung „Dichtes Zytoplasma“: Die Ressourcen reichen, aber es fehlen noch Zytoplasmen (35/50). Der Knopf sieht trotzdem fast aktiv aus und zeigt nur die Kosten. Stattdessen: solange eine Bedingung fehlt, klar deaktiviert aussehen und die fehlende Bedingung zuerst nennen, z. B. „**Noch 15 Zytoplasma** · dann [3 µg] [4k]“. Gilt für alle Knöpfe mit Bedingungen außer Ressourcen (Spezialisierungen, Freischaltungen, Gene, Enzyme mit Wellen-Voraussetzung usw.). Die Markierung am Upgrades-Knopf (Punkt 41) erscheint nur, wenn wirklich alles erfüllt ist.
44. ✅ **Neue Ressourcenleiste als „Membran“ und kräftigere Farben:** Die Kästchen-Leiste wird ersetzt (Entwurf mit Tobi abgestimmt):
    - **Eine Zeile** in einer abgerundeten „Membran“ (dunkle Fläche, grünlicher Rand). Keine einzelnen Kästchen mehr; die Farbe steckt in Icon, Zahl und Rate.
    - **Links Biomasse** groß (Serifenschrift) mit „+X µg/s“ klein darunter.
    - **In der Mitte** Aminosäuren, Proteine, Beutereste (und Nukleotide, sobald freigeschaltet), jeweils Icon + Zahl und **die Rate klein darunter** („+12/s“, bei Abbau „−0,5/s“).
    - **Rechts ATP:** erzeugte Menge („152/s“, kein Prozentwert mehr) und darunter ein dünner Balken, der die Deckung zeigt. Reicht die Energie nicht: ATP in Orange mit „!“, Balken nur teilweise gefüllt.
    - **DNA nicht in der Leiste**, nur im Generations-Tab.
    - Antippen einer Ressource zeigt wie bisher die Details (Gebildet, Bedarf, Fehlmenge/Überschuss).
    - Werden es später zu viele Ressourcen, ist die Zeile seitlich wischbar (Biomasse und ATP bleiben fest sichtbar).
    - **Kräftigere Leuchtfarben passend zum Dunkel-Design**, angelehnt an Fluoreszenzfarbstoffe, für das ganze Spiel (Leiste, Kosten, Effekte, Knöpfe): Biomasse #5ef08f · ATP #ffd23f (Mangel #ff8a3d) · Aminosäuren #3fe0ff · Proteine #b48cff · Beutereste #ff6b8b · DNA #ff5fd2 · Glukose und Nukleotide passend ergänzen. Hintergrund ca. #0b1c24, Membran-Fläche #0f2a30, Rand #2f6b5e. Helles Design entsprechend mit angepassten Farben.
45. ✅ **Meilenstein-Pop-up verdeckt die Ressourcenleiste:** Genau beim Meilenstein will man den Sprung der Zahlen oben sehen. Hinweis deshalb **unten** einblenden (über der Navigationsleiste, kurz und klein) statt oben, und die betroffene Ressource in der Leiste kurz aufleuchten lassen, damit der Sprung auffällt. Gilt für alle kurzen Hinweise, die bisher oben erscheinen.
46. ✅ **Upgrade-Knöpfe zeigen direkt die Wirkung:** In der Upgrades-Ansicht steht auf den Knöpfen „+1“ und die Wirkung klein links daneben. Stattdessen die Wirkung direkt auf den Knopf, z. B. „**×1,25** Biomasse · [Kosten]“ (bzw. „−10 % ATP-Bedarf“ bei Sparsamkeit). Die Stufe (3 → 4) klein dazu. Gleiches Prinzip bei Merkmalen und Genen.
47. ✅ **Effekt in der Zelle nach einer Spezialisierung:** Wird in der Upgrades-Ansicht eine Spezialisierung umgebaut, spielt beim Schließen des Fensters ein kurzer Effekt an der betroffenen Stelle der Zelle (z. B. Leuchtwelle über die Membran, die zur Doppelmembran wird; Zytoplasma verdichtet sich sichtbar; Geißeln wachsen rundum aus). So sieht man den Umbau als Moment. Gleiches gern für große Meilensteine (100/500/1000).
48. ✅ **Zellansicht wächst über die Darstellungsgrenzen hinaus sichtbar weiter:** Aktuell sind die Anzeigen gedeckelt (Ribosomen max. 70 Punkte ≈ 24 Ribosomen, Geißeln 6, Plasmide 6, Nukleoid 4 Schleifen, Membran-Transporter 12). Danach ändert sich nichts mehr. Ideen, damit Fortschritt sichtbar bleibt: Dichte und Leuchtkraft steigen weiter, Ribosomen-Punkte bilden bei Meilensteinen Cluster (Polysomen), die Zelle wird mit der Biomasse langsam etwas größer (logarithmisch), Meilensteine verändern das Aussehen dauerhaft (z. B. andere Farbe/Textur des Zytoplasmas).
    - **Grundsatz (Tobi):** Jeder Kauf soll in der Zelle sichtbar sein, auch über die Grenzen hinaus. Das Aussehen wird mit dem Fortschritt immer etwas anders.
    - **Umsetzungsidee:** Ist die Höchstzahl erreicht, werden die vorhandenen Elemente nacheinander verstärkt, statt neue hinzuzufügen. Beispiel Geißel: Die 7. Geißel macht die erste vorhandene Geißel etwas dicker bzw. länger, die 8. die zweite usw.; danach beginnt eine neue Runde. Entsprechend: Ribosomen-Punkte werden größer/heller bzw. bilden Cluster, Plasmide größer, Nukleoid dichter gewunden, Membran-Transporter kräftiger.
    - Die Limits selbst ggf. anheben, soweit es auf dem Handy noch gut aussieht.
    - **Feste Verstärkungs-Runden (Tobi):** Geißeln gehen bis **10 pro Zelle** (bisher 6). Jeder Schritt geht reihum durch die sichtbaren Elemente, ein Kauf verändert ein Element:
      - normal → dicker → länger
      - dann je Farbstufe vier Schritte: **Farbe (kurz und dünn) → Farbe (dick) → Farbe (dick und lang) → Farbe (pulsierend leuchtend)**
      - Farbreihenfolge nach typischer Rang-Reihenfolge (wie Gürtelfarben bzw. Seltenheitsstufen): weiß → gelb → blau → orange → lila → grün → …
      - Optional feinere Stufen: Ein Schritt kann erst nur die Hälfte der Elemente betreffen (z. B. erst 5 von 10 Geißeln dick), dann die andere Hälfte.
      - **Ab den Farbstufen gibt es nur alle 5 Käufe eine sichtbare Änderung** (vorher bei jedem Kauf). Bei 10 Geißeln: 30 Käufe bis „länger“, danach 200 Käufe pro Farbe (4 Schritte × 10 Geißeln × 5). Mit 6 Farben reicht das bis über 1000.
      - **Nach 1000 (Ausblick):** Danach ändert sich die **Form** der Elemente, z. B. zackig, spiralförmig, verzweigt, und die Farbstufen beginnen mit der neuen Form von vorn.
    - **Gilt sinngemäß für alle Elemente** (Ribosomen, Plasmide, Nukleoid, Membran-Transporter, Zytoplasma-Partikel): jeweils passende Eigenschaften statt „dicker/länger“ (z. B. Ribosomen größer, Nukleoid dichter gewunden), danach dieselben Farb- und Pulsstufen.
    - **Die 5er-Regel ab den Farbstufen gilt für alle Elemente in der Zelle.** Ausnahme: Strukturen, von denen man nur wenige hat (Plasmide, Nukleoid), ändern sich weiter bei jedem Kauf. Farben so wählen, dass sie im Dunkel-Design gut aussehen.
49. ✅ **Ressourcenleiste entschlacken (kein Wischen mehr):** Die Zeile ist zu voll, man muss hin und her schieben. In der Leiste stehen nur noch **Biomasse, Aminosäuren, Proteine und ATP**. **Nukleotide und DNA** nur im Generations-Tab (dort werden sie gebraucht). **Beutereste** nicht in der Leiste, weil man sie nicht aktiv ausgibt (sie werden automatisch von Proteasen/Nukleasen verdaut); stattdessen im Kampf- und Stoffwechsel-Tab anzeigen. Kein Wischen mehr nötig.
50. ✅ **Meilenstein-Balken startet nach jedem Meilenstein bei 0:** Der grüne Fortschrittsbalken an den Strukturen soll den Weg vom letzten zum nächsten Meilenstein zeigen (z. B. 25 → 50: bei 25 leer, bei 50 voll). Bisher springt er nach einem Meilenstein auf die Mitte, das sieht komisch aus.
51. ✅ **Balancing ATP: viel zu viel Überschuss:** Tobi hat 4.830 ATP/s bei einem Bedarf von 170 ATP/s (fast 30-fach). Damit ist Energie als System bedeutungslos. Ziel: Die Deckung liegt meist im Bereich ca. 80–150 %, mit Phasen, in denen Energie knapp wird und man gezielt ATP ausbauen muss. Mögliche Stellschrauben: ATP-Bedarf der Verbraucher wächst mit Anzahl/Stufen stärker mit, Zuckerquellen (Geißel-Bonus, Stärke über Amylase, Membran) wachsen langsamer. Prüfen, welche Quelle den Überschuss verursacht, und mit der Simulation über lange Läufe gegenprüfen. **Entschieden:** Überschuss bekommt vorerst keinen Bonus.
52. ✅ **Generationswechsel braucht die Biomasse im Moment des Wechsels:** Bisher zählt der Höchststand des Laufs („XXX bis 3 µg maximale Biomasse“), Ausgeben senkt ihn nicht. **Entschieden (Tobi):** Man muss die Schwelle (z. B. 3 µg) **aktuell besitzen**, um wechseln zu können. Anzeige entsprechend: „Noch [0,6 µg] bis 3 µg Biomasse“, live mit der aktuellen Biomasse. Die DNA-Ausbeute darf weiter am Höchststand des Laufs hängen (sonst bestraft jeder Kauf die DNA); bei Bedarf mit Tobi abstimmen.
53. ✅ **Stoffwechsel-Tab mit eigenen Upgrades:** Bisher wird der Tab uninteressant, sobald alles freigeschaltet ist. Neu:
    - **Amylase, Protease, Nuklease mit Stufen** (schnellerer Abbau, mehr Ausbeute)
    - **Glykogenspeicher:** puffert Phasen mit knapper Nahrung (Bakterien speichern tatsächlich Glykogen)
    - **De-novo-Nukleotidsynthese:** Nukleotide auch ohne Beute, langsam, aber stetig
    - **Aminosäure-Transporter:** Aminosäuren direkt aus der Umgebung aufnehmen
    - **Gärungswege als Wahl,** z. B. Milchsäure- oder Ethanolgärung mit unterschiedlichen Vor- und Nachteilen (kleine strategische Entscheidung)
    - Achtung Balancing: nicht den ATP-Überschuss (Punkt 51) weiter verschärfen.
54. ✅ **Gestaffelte Kosten und Plateaus statt „alles gleich teuer“:** Bisher wachsen alle Upgrades gleich schnell im Preis, man kauft einmal alles und wartet. Neu:
    - **Unterschiedliche Kostenkurven:** manche Upgrades billig mit flachem Anstieg, andere teuer mit steilem Anstieg. So gibt es immer etwas Kleines zu kaufen und dazwischen große Ziele.
    - **„Tore“ zwischen den Bereichen:** Ab bestimmten Stufen braucht ein Upgrade Fortschritt in einem anderen Tab, z. B. Ribosomen-Ertrag über Stufe 10 nur mit Protease Stufe 3 · Amylase Stufe 5 nur ab Welle 20 · Geißel-Spezialisierung nur mit Kampf-Merkmal Geißel Stufe 10. So entstehen Plateaus, in denen man erst in einem anderen Bereich aufholen muss, und Zelle, Stoffwechsel und Kampf hängen stärker zusammen.
    - Tore auf den Knöpfen klar anzeigen (Punkt 43: fehlende Bedingung zuerst nennen).
    - Balancing-Ziele und Simulation entsprechend anpassen.
55. ✅ **Kauf-Knopf ragt aus der Strukturkarte (v0.8.0):** Bei längeren Kosten (z. B. „+1 · 2,54 µg“ beim Zytoplasma, auch bei Zellmembran und Ribosomen) ragt der grüne Kauf-Knopf rechts über den Kartenrand hinaus. Layout so anpassen, dass Knopf und Kosten immer innerhalb der Karte bleiben, auch bei langen Zahlen und schmalen Handys (z. B. Knopf-Breite begrenzen, Kosten kompakter, ggf. Knopf unter die Zeile). Außerdem in der Ressourcenleiste links neben dem ATP-Balken ein kleiner Strich bzw. Rest („-|“) sichtbar, prüfen und entfernen. Alle Karten und die Leiste einmal bei 360 px Breite durchsehen.
56. ✅ **Gene als Techtree („Stammbaum“, wie in CIFI):** Die Generations-Upgrades werden zu einem Baum, dargestellt wie ein phylogenetischer Stammbaum:
    - **Unten die Wurzel** („Erste Zelle“), die Äste verzweigen nach oben. Jeder Knoten ist ein Gen (mit DNA kaufen) und erst kaufbar, wenn der Knoten darunter gekauft ist. Manche Knoten brauchen **zwei Äste** (Kreuzungen).
    - **Ganz oben die Kernhülle** (Schritt zum Eukaryoten, Punkt aus Stufe 2) als großes Ziel nach 10–15 Generationen.
    - **Äste:** Wachstum (Biomasse, Genomgröße, Startbonus nach dem Wechsel) · Stoffwechsel (Sparsamkeit-Pfade, Aminosäure-Synthese, Enzym-Stufen) · Kampf (Merkmale, Beute, Jägerzellen) · Erbgut (DNA-Polymerase, Replikation, mehr DNA pro Wechsel).
    - Alle bisherigen Gene und Freischaltungen per Gen (z. B. Sparsamkeit/Spezial, Punkt 31) in den Baum einsortieren.
    - **Handy:** senkrecht scrollbar, Knoten antippbar (Details und Kauf), gekaufte Äste leuchten in den Fluoreszenzfarben. Je weiter man ist, desto mehr leuchtet der Baum.
    - Passt zu den „Toren“ aus Punkt 54. Balancing über viele Generationen prüfen.
57. ✅ **Aminosäuren-Rate in der Leiste wirkt falsch (v0.10.0):** Dort steht „+0/s“, obwohl 9,8/s gebildet werden; die Ribosomen verbrauchen nur alles sofort. **Entschieden:** In der Leiste steht die **Bilanz aus Bildung und Bedarf**, farbcodiert: grün „+X/s“, wenn mehr gebildet als gebraucht wird (Vorrat wächst), rot „−X/s“, wenn die Verbraucher mehr wollen als da ist (z. B. „−3/s“ = es fehlen 3/s). So sieht man den Engpass sofort. Details beim Antippen wie gehabt (Gebildet, Bedarf, Fehlmenge). Gleiches Prinzip für alle Ressourcen mit Verbrauchern.
58. ✅ **Gärungswege schwer einzuschätzen:** Die Wahl zeigt nur Beschreibungen und Faktoren (Aufnahme ×1,3, 2,5 ATP pro Glukose, Schaden ×1,3). Man sieht nicht, was das gerade konkret bedeutet. Stattdessen für jede Option eine **Vorschau mit den aktuellen Zahlen**, z. B. „ATP: 431/s → 539/s (+25 %)“, „Schaden der Jägerzellen: 12 → 15,6“. Wichtig: Milchsäuregärung (Aufnahme ×1,3) bringt nur etwas, wenn die Membran der Engpass ist, nicht wenn die Nahrung fehlt; das soll die Vorschau ehrlich zeigen („bringt dir gerade nichts: es fehlt Nahrung, nicht Transport“). Die aktuell stärkste Option für Energie dezent markieren. Kurze Vor- und Nachteile in Alltagssprache. **Ziel (Tobi): auf einen Blick verstehen, was mit welchem Wert passiert.** Deshalb pro Option eine kleine Wertezeile mit Pfeilen und Farbe, z. B. Milchsäure: „ATP ↑ +25 % · Zuckeraufnahme ↑ ×1,3 · Schaden =“; Ethanol: „ATP = · Schaden ↑ +30 %“. Grün für besser, rot für schlechter, grau für unverändert. Erklärtext nur klein darunter.
59. ✅ **Kampf-Upgrades zu billig:** Man kann die Merkmale schon ordentlich ausbauen, bevor die erste Jägerzelle da ist. Merkmal-Kosten deutlich anheben, sodass die erste Jägerzelle klar vor nennenswerten Merkmal-Stufen kommt. Vorschlag zusätzlich: Merkmale erst entwickelbar, sobald mindestens eine Jägerzelle existiert (als Tor, Punkt 54, klar anzeigen). Mit der Simulation gegen die Balancing-Ziele prüfen.
60. ✅ **Enzyme und Stoffwechsel-Upgrades klarer trennen:** Bisher stehen „Enzyme“ (Amylase, Protease, Nuklease) und „Stoffwechsel-Upgrades“ (Aminosäure-Transporter, Glykogenspeicher, De-novo-Nukleotidsynthese) untereinander, und der Unterschied ist unklar (biologisch sind ja beides Proteine). Neu nach **Funktion** gliedern, jeweils mit eigener Überschrift, einem Satz Erklärung und eigenem Icon/Akzent:
    - **Verdauung** („erschließt neue Nahrung“): Amylase (Stärke), Protease (Beute → Aminosäuren), Nuklease (Beute → Nukleotide)
    - **Aufnahme** („holt Stoffe aus der Umgebung“): Aminosäure-Transporter (später weitere Transporter)
    - **Synthese und Speicher** („baut selbst auf oder puffert“): De-novo-Nukleotidsynthese, Glykogenspeicher
    - **Gärungsweg** bleibt als eigener Block (Wahl, kein Upgrade)
    - Optional: Der Stoffwechsel-Tab bekommt oben kleine Reiter (z. B. Energie · Verdauung · Aufbau), damit er nicht zu lang wird.
61. ✅ **Geißel-Wirkung verständlich anzeigen:** „Nahrung ×162“ ist kryptisch. Stattdessen die echte Menge in Glukose-Farbe, z. B. „**Erreichbarer Zucker:** [1.944/s] (×162)“. Kurze Erklärung in der Upgrades-Ansicht: Geißeln (Chemotaxis) machen mehr Zucker erreichbar; aufgenommen wird immer der kleinere Wert aus erreichbarem Zucker und Membran-Transport. Den Begriff „Nahrungsangebot“ überall einheitlich durch „Erreichbarer Zucker“ ersetzen (später, wenn andere Nährstoffe dazukommen, ggf. „Erreichbare Nahrung“).
62. ✅ **Nukleotide prominenter zeigen:** Die Stelle, an der Vorrat und Rate der Nukleotide stehen, ist gut, aber zu unauffällig. Vorrat groß in Nukleotid-Farbe, Rate gut lesbar darunter (Bilanz grün/rot wie Punkt 57), z. B. als eigene kleine Kennzahl-Karte. Gleiches für die DNA im Generations-Tab prüfen.
63. ✅ **Nach dem Generationswechsel direkt zum Stammbaum:** Nach dem Wechsel öffnet sich automatisch der Gen-Stammbaum (Techtree), damit man die neue DNA gleich ausgeben kann. Knoten, die jetzt bezahlbar sind, kurz hervorheben. **Im Stammbaum die verfügbare DNA direkt und gut sichtbar zeigen** (fest oben über dem Baum, groß in DNA-Farbe, bleibt beim Scrollen stehen), damit man beim Kaufen immer sieht, wie viel man noch hat. An jedem Knoten die Kosten in DNA-Farbe.
64. ✅ **Gen amyE (Amylase ab Start) zu früh und zu billig:** Aktuell Ebene 2 im Stoffwechsel-Ast für nur 10 DNA. Amylase ab Start nimmt der ersten Phase jeder Generation viel. Deutlich teurer machen und weiter nach hinten im Baum (z. B. Ebene 3–4). Dabei die Abhängigkeit prüfen: relA (Sparsamkeit) hängt bisher an amyE und soll dadurch nicht ebenfalls nach hinten rutschen; ggf. relA direkt an ptsG hängen und amyE darüber.
65. ✅ **Tor-Hinweise verständlicher (Beispiel Nuklease):** Auf dem Knopf steht „Noch 3 Nukleoid · dann [7,8k]“. Unklar ist, was das ist und wo man es bekommt. Besser ein ganzer Satz mit Ort, z. B. „**Braucht 3 Nukleoide** (Zelle-Tab, du hast 0) · danach [7,8k Proteine]“. Antippen springt direkt zur Struktur im Zelle-Tab. Plural richtig („Nukleoide“). Gilt für alle Tore (Punkt 54).
66. ✅ **Musik und Sound:** Ruhige Hintergrundmusik passend zum Thema (sanft, „unter dem Mikroskop“, eher Ambient) und dezente Soundeffekte: Kauf (kleines „Blubb“), Meilenstein (heller Klang), Spezialisierung (größerer Effekt), Kampf (Sieg/Niederlage), Generationswechsel. Am besten per Web Audio selbst erzeugt (keine fremden Dateien, keine Lizenzfragen). In den Optionen: Musik und Sound getrennt ein/aus plus Lautstärke. Handy-Browser starten Ton erst nach der ersten Berührung, das berücksichtigen. Nicht nerven: Kauf-Sounds bei „Max“-Käufen nur einmal.
67. ✅ **Stoffwechsel-Upgrades skalieren nicht (Generation 2):** Die Upgrades geben feste Werte (z. B. Aminosäure-Transporter „+0,61 Aminosäuren/s“), das ist später bedeutungslos. Auf **prozentuale bzw. mitwachsende Boni** umstellen, z. B. Aminosäure-Transporter **„+1–2 % Aminosäure-Bildung pro Stufe“** (Tobi: 10 % wäre für den Preis zu viel; kleine Prozente reichen, bleiben aber auch später relevant) oder an Struktur-Anzahl gekoppelt; ebenso Glykogenspeicher und De-novo-Nukleotidsynthese prüfen. **Balancing Generation 2:** Aminosäuren sind dort der knappste Faktor und bremsen zu stark. Aminosäure-Quellen (Zytoplasma-Spezial, Transporter, Proteasen) für spätere Generationen nachjustieren, ohne die gute erste Generation (Referenz) zu verändern. **Messwert von Tobi (Gen 2):** Es fehlen zeitweise rund **4.500 Aminosäuren/s** gegenüber dem Bedarf der Ribosomen. Vermutlich wächst der Bedarf (Ribosomen-Anzahl × Ertrag-Stufen × Spezialisierung) viel schneller als die Aminosäure-Quellen. Ziel: Fehlmengen in einer Größenordnung, die sich mit ein paar gezielten Upgrades schließen lässt, nicht ein Vielfaches der Bildung. Hinweis: Tobi hat die Ribosomen absichtlich genauso hochgerüstet wie alles andere. Genau dieser „gleichmäßige“ Spielstil soll ohne riesige Lücke funktionieren.
68. ✅ **Sparsamkeit am Anfang teurer:** Die Sparsamkeits-Pfade der Strukturen sind zu Beginn zu günstig. Startkosten anheben (Kurve danach ggf. flacher), mit der Simulation prüfen. Rückmeldung zu v0.11.0: Sound und Musik passen perfekt.
69. ✅ **Neue Icons im Fluoreszenz-Stil (Weg 1: SVG von Claude Code):** Alle 27 Platzhalter-Icons in `src/assets/icons` neu zeichnen. Große Bilder (Titelbild, Evolutionsstufen, Boss-Gegner) kommen später per KI-Bildgenerator (Weg 2).
    - **Stil:** passend zum Dunkel-Design wie Fluoreszenzmikroskopie: leuchtende Linien in der jeweiligen Ressourcen-/Akzentfarbe, wenige halbtransparente Flächen, einheitliche Strichstärke und gleiches Raster (z. B. viewBox 32×32), runde Linienenden. Leuchten ohne aufwendige Filter (z. B. zweite, breitere Linie mit geringer Deckkraft), damit es auf dem Handy flüssig bleibt.
    - **Biologisch korrekt, aber vereinfacht:** z. B. Ribosom mit großer und kleiner Untereinheit und mRNA-Strang · Zellmembran als Ausschnitt einer Lipid-Doppelschicht · Geißel mit Motor und Filament · Plasmid als Ring mit Genmarkierungen · Nukleoid als verdrillte DNA-Schleife · Glukose als Sechsring · Stärke als Kette von Sechsringen · Aminosäure als einzelner Baustein bzw. Perle · Protein als gefaltete Kette · ATP mit drei Phosphaten · DNA als Doppelhelix · Nukleotid (Base, Zucker, Phosphat) · Enzym mit Substrat in der Bindungstasche · Beutereste als zerfallene Zelle · Jägerzelle · Merkmale (Zellwand, Toxin, Kapsel) · Tab-Icons.
    - Auf kleiner Größe (16–20 px) gut erkennbar, im hellen Design ebenfalls gut sichtbar (Farbvarianten).
    - Ein Übersichtsbild bzw. eine Testseite mit allen Icons nebeneinander erzeugen, damit Tobi sie auf einen Blick prüfen kann.
70. ✅ **Neue Ebene „Enzyme“ als Ressource:** Kette wird **Biomasse + Aminosäuren → Proteine → Enzyme → Upgrades** (wie die zusätzlichen Ebenen in CIFI).
    - **Biologischer Hintergrund (vereinfacht, bewusst spielerisch):** Enzyme sind gefaltete, aktive Proteine. Eine neue Struktur **Chaperone** (z. B. GroEL/GroES) faltet Proteine zu Enzymen, kostet Proteine und ATP. Später ggf. **Cofaktoren** (Metallionen, Vitamine; passt zu den geplanten Spurenelementen). Dass Zellen in Wirklichkeit immer Enzyme brauchen, ist Tobi klar, im Spiel ist es eine eigene Ebene.
    - **Freischaltung über ein Gen „groEL“ im Stammbaum**, erreichbar etwa in Generation 2–3. Die erste Generation (Referenz) bleibt unverändert.
    - **Verwendung:** Proteine bleiben für die Grundlagen (Ertrag-Pfade, Kampf-Merkmale). **Enzyme zahlen die höheren Upgrades**, die Prozesse beschleunigen: Sparsamkeit, Spezial, Stoffwechsel-Upgrades (Verdauung, Aufnahme, Synthese und Speicher), ggf. Spezialisierungen. Genaue Aufteilung so festlegen, dass Generation 1 unverändert bleibt und es keine verwirrenden Währungswechsel mitten im Lauf gibt.
    - **Name:** Ressource heißt „Enzyme“; der Bereich mit Amylase/Protease/Nuklease heißt „Verdauung“ (Punkt 60), damit es keine Verwechslung gibt.
    - **Leiste:** dann fünf Werte (Biomasse, Aminosäuren, Proteine, Enzyme, ATP) in einer Zeile, Enzyme erst ab Freischaltung. Eigene Fluoreszenzfarbe und Icon (Enzym mit Substrat).
    - Bilanz-Anzeige (Punkt 57), Tore (Punkt 54) und Balancing über mehrere Generationen einbeziehen.
71. ✅ **Meilenstein-Ton im Kampf eine Stufe zu früh (Fehler):** Beim Verbessern eines Merkmals ertönt der Meilenstein-Klang schon bei der Stufe **vor** dem Meilenstein. Der Klang soll genau dann kommen, wenn die Meilenstein-Stufe gekauft wird. Ursache vermutlich in `CombatTab.svelte`: `nextIsMilestone` wird erst nach `buyTrait()` ausgewertet und bezieht sich dann schon auf die nächste Stufe. Wert vor dem Kauf merken. Gleiche Stelle bei Strukturen/Upgrades prüfen.
72. ✅ **Proteinkosten der Spezialisierungen viel zu niedrig:** Beispiel: Biomasse-Anteil 2 µg ist gerade so erreichbar, der Protein-Anteil liegt bei 3k, vorhanden sind aber 2M Proteine. Der Protein-Anteil spielt dadurch keine Rolle. Proteinkosten so anheben, dass beide Anteile ähnlich fordernd sind (Verhältnis zum typischen Vorrat zum Zeitpunkt der Freischaltung). Ggf. mit Punkt 70 prüfen, ob Spezialisierungen in Enzymen statt Proteinen bezahlt werden.
73. ✅ **Kleine Animationen im Kampf:** Den Kampf lebendiger machen, ohne das Handy zu belasten: Zellen schwimmen bzw. wackeln leicht, kurzer Vorstoß beim Angriff, Treffer lassen das Ziel kurz aufblitzen, besiegte Gegner zerplatzen (Lyse) bzw. werden verschlungen (Phagozytose, später), Toxin als kleine Partikelwolke, kleine Schadenszahlen, die aufsteigen und verblassen, kurzes Leuchten bei Sieg. Dezent halten, passend zum Fluoreszenz-Stil. Bei „Animationen reduzieren“ (Systemeinstellung) abschaltbar.
74. ✅ **Zahlen in der Leiste wieder größer:** Seit v0.13.0 (fünfter Wert Enzyme) wird die Schrift in der Leiste verkleinert (`.many`: Werte 0,8 rem, Raten 0,62 rem), das ist schlechter lesbar. Schriftgrößen wie vorher beibehalten und den Platz anders gewinnen: Abstände und Innenrand verringern, Zahlen kompakter (höchstens 3 gültige Stellen, z. B. „13,7k“), Biomasse-Bereich schmaler. **Icons nicht verkleinern** (Tobi). **Ruhiges Layout:** Jeder Wert bekommt eine feste Spalte bzw. Breite, Icons stehen an fester Position und wandern nicht nach links oder rechts, wenn sich die Länge der Zahl ändert (feste Spaltenbreiten, gleich breite Ziffern, Zahl innerhalb der Spalte ausgerichtet). Erst wenn es dann noch nicht passt, über eine Alternative nachdenken (z. B. ATP nur als Balken mit Zahl beim Antippen).
75. ✅ **Chaperone ausbauen und Faltung sichtbar machen:**
    - **Stoffwechsel, Bereich „Synthese und Speicher“ (Aufbau):** neues Upgrade für die Chaperone, z. B. „Proteinqualitätskontrolle“: mehr Enzyme pro gefaltetem Protein bzw. schnellere Faltung (prozentual, ca. +1–2 % pro Stufe wie Punkt 67).
    - **Stammbaum:** im Ast der Enzym-Ebene weitere Gene, z. B. **dnaK/dnaJ** (zweite große Chaperon-Familie, Hsp70) als Multiplikator auf die Faltung, ggf. ein Hitzeschock-Gen (rpoH) als Kreuzung.
    - **Anzeige:** Klar zeigen, dass gefaltete Proteine verbraucht werden: bei den Chaperonen „faltet [X Proteine/s] → [Y Enzyme/s]“, und in den Protein-Details den Verbrauch durch Faltung als eigene Zeile.
76. ✅ **Jeder Gärungsweg mit klarem Vor- und Nachteil:** Bisher ist Milchsäure der einfachen Gärung immer überlegen (gleich viel ATP, Aufnahme ×1,3, kein Nachteil), Ethanol hat ebenfalls keinen Nachteil. Neu:
    - **Einfache Gärung:** kein Bonus, kein Nachteil (sichere Wahl)
    - **Milchsäuregärung:** Aufnahme ×1,3, aber Lactat säuert die Umgebung an: Biomasse-Wachstum ca. −10 %
    - **Gemischte Säuregärung:** bleibt (2,5 ATP pro Glukose, Aufnahme ×0,9)
    - **Ethanolgärung:** Schaden ×1,3, aber Ethanol ist auch für die eigene Zelle giftig: Lebenspunkte der Jägerzellen ca. −15 %
    - Werte per Balancing; die Wertezeile mit grünen/roten Pfeilen (Punkt 58) zeigt beides.
78. ✅ **Kampf-Upgrades mit Enzymen:** 1–2 zusätzliche Kampf-Upgrades, die mit Enzymen bezahlt werden (ab Enzym-Ära), z. B.:
    - **Lysozym:** spaltet die Zellwände der Gegner (Peptidoglykan): mehr Schaden, besonders gegen gepanzerte Gegner
    - **Katalase/Superoxid-Dismutase:** entgiftet reaktive Sauerstoffverbindungen und Gegnergifte: Jägerzellen nehmen weniger Schaden
    - (Später passend zu den Viren beim Eukaryoten: Restriktionsenzyme als Abwehr.)
    - Mit Meilenstein-System der Merkmale (Punkt 24) und Balancing abstimmen.
79. ✅ **Grafiken für den Kampfbildschirm (SVG von Claude Code, zusammen mit Punkt 73 Animationen):** Statt einfacher Kreise eigene Figuren im Fluoreszenz-Stil der neuen Icons, animierbar.
    - **Eigene Jägerzelle mit sichtbaren Merkmalen:** Geißel, dickere Zellwand, Kapsel als Hülle, Toxin-Bläschen; wachsen mit den Stufen (Prinzip wie in der Zellansicht, Punkt 48). Später Lysozym/Katalase (Punkt 78) als kleine Details.
    - **Normale Gegner, biologisch passend geformt:** Kokken-Kolonie (Kugeln in Haufen), Stäbchen-Schwarm (Stäbchen), Spirillen (Schrauben), Vibrionen (Kommaform).
    - **Bosse mit eigenem Look:** Bdellovibrio (kleines, schnelles Räuberbakterium mit Geißel), Myxobakterien-Schwarm, Streptomyces mit Antibiotika-Wolke, Bakteriophage T4 (Kopf, Schwanz, Schwanzfasern), Biofilm-Konsortium, Cyanobakterien-Matte.
    - Gegner mit steigender Welle leicht stärker aussehen lassen (Farbe/Größe), Bosse deutlich größer.
    - Übersichtsseite mit allen Kampffiguren zum Prüfen (wie bei den Icons).
    - Optional später: ein großes Boss-Porträt per KI-Bildgenerator beim Erreichen einer Boss-Welle.
80. ✅ **Tempo insgesamt ruhiger (Kosten anheben):** Aktuell gibt es oft sehr viel zu tun: Man kommt nach kurzer Pause zurück, hat sehr viele Ressourcen, gibt sie aus, bekommt dadurch einen starken Schub und kann sofort wieder viel kaufen (Kaskade). Ziel für ein Idle Game mit „ein paar Mal am Tag reinschauen“:
    - Nach einer Pause eine überschaubare Zahl sinnvoller Käufe (Richtwert 5–10), danach ist eine Weile nichts mehr bezahlbar.
    - Ein Kauf soll den nächsten nicht sofort bezahlbar machen: Kosten steiler wachsen lassen bzw. Boni pro Kauf etwas kleiner, damit keine Kaufkaskaden entstehen.
    - In der Simulation messen: Anzahl Käufe pro Rückkehr nach 15 min, 1 h und 4 h Pause, und Zeit, bis wieder etwas bezahlbar ist.
    - Die gute erste Generation (Referenz) möglichst wenig verändern; die Kaskaden treten vor allem später auf. Balancing-Ziele in GAME_DESIGN.md entsprechend ergänzen.
81. ✅ **Hinweistexte springen, wenn sich Zahlen ändern (v0.15.0):** Beispiel ATP-Details oben: „Es fehlen 63,9/s: Alle Prozesse laufen langsamer. Mehr Zucker aufnehmen hilft …“. Je nach Länge der Zahl bricht der Text an anderer Stelle um, die Zeilen springen ständig. Lösung: Zahlen nicht im Fließtext, sondern an fester Stelle (eigene Zeile oder rechtsbündige Spalte mit fester Breite, gleich breite Ziffern), der erklärende Satz darunter bleibt unverändert. Gilt für alle Hinweise mit live wechselnden Zahlen (auch die roten Hinweise auf den Strukturkarten, z. B. „Bei voller Energie wären es 149 pg/s“).
82. ✅ **ATP-Bereich in der Leiste ragt rechts zu weit:** Der ATP-Block (hinterlegte Fläche und Balken) reicht rechts bis an bzw. über den runden Rand der Membran-Leiste, der Balken wirkt dadurch zu lang und abgeschnitten. Innenabstand rechts einhalten, Balken innerhalb der Rundung enden lassen, Fläche an die Rundung anpassen. Bei 360 px Breite prüfen.
83. ✅ **Performance und Akku verbessern:** Im Hintergrund ist schon alles gut (Schleife pausiert, Offline-Fortschritt wird nachgerechnet, Ton pausiert). Solange das Spiel offen ist, kostet es aber unnötig Akku:
    - **Anzeige seltener aktualisieren:** Bisher laufen Spiellogik und komplette Anzeige in jedem Bildschirmbild (60–120 Hz, `requestAnimationFrame` in `game.svelte.ts`). Spiellogik in festen, groberen Schritten rechnen und Zahlen/Anzeige nur 4–10-mal pro Sekunde aktualisieren. Animationen bleiben flüssig (CSS/Transform).
    - **Leuchten ohne Weichzeichner:** In `CellView.svelte` und `GeneTree.svelte` werden Blur-Filter genutzt; durch günstigere Varianten ersetzen (z. B. zweite, breitere Linie mit geringer Deckkraft wie bei den Icons).
    - **Animationen nur im sichtbaren Tab:** Zellansicht, Kampf und Stammbaum animieren nur, wenn sie gerade angezeigt werden.
    - **Energiesparmodus in den Optionen** (optional): weniger Animationen, seltenere Aktualisierung.
    - Vorher/Nachher kurz messen (z. B. Bildrate und CPU-Last im Browser), Ergebnis im CHANGELOG notieren. Optisch soll nichts verloren gehen.
84. ✅ **Endboss der Prokaryoten-Stufe als Bedingung für den Eukaryoten:** Neuer Boss **Asgard-Archaeon** (z. B. Lokiarchaeota) nach der Cyanobakterien-Matte, etwa Welle 35 oder 40 (per Balancing passend zu 10–15 Generationen). Biologischer Hintergrund: Der Vorfahr der Eukaryoten war sehr wahrscheinlich ein Asgard-Archaeon, das später ein Alphaproteobakterium aufnahm (unser Mitochondrium-Boss). Im Spiel: Nach dem Sieg „übernimmt“ man seine Fähigkeiten (Aktin-ähnliche Proteine, Membranausstülpungen), damit wird die Kernhülle möglich.
    - **Ein Sieg reicht** und bleibt über alle Generationen gespeichert.
    - Kernhülle-Knoten im Stammbaum zeigt beide Bedingungen (Boss besiegt ✓/✗, DNA-Kosten), Tor-Hinweis nach Punkt 65.
    - Eigener Look im Kampf (Fluoreszenz-Stil, mit Membranausstülpungen), größer als andere Bosse.
    - Der Eukaryot selbst wird weiterhin noch nicht gebaut; der Knoten bleibt „bald“, bis Stufe 2 freigegeben ist.
    - **Boss-Porträt (von Tobi mit Leonardo erstellt):** `public/bosses/asgard.webp` (768×768, dunkler Hintergrund ähnlich dem Spiel). Einblenden, wenn die Asgard-Welle erreicht wird (kurzes Intro mit Name und einem Satz Biologie), und im Kampf als großer Boss. Kanten weich in den Hintergrund auslaufen lassen (runde Maske bzw. Vignette), damit kein Quadrat sichtbar ist. Biologisch: Die Ausstülpungen entsprechen *Prometheoarchaeum*, das Gitter der Hülle lässt sich als S-Layer lesen, die blauen Fäden innen als Aktin-ähnliche Filamente (kein Zellkern; Archaeen haben keinen). Weitere Boss-Bilder mit diesem Bild als Stil-Referenz.
85. ✅ **Einheitliche Schreibweise: Faktoren statt Prozent:** Bisher gemischt (×1,2 und +2 %). **Entschieden (vorerst):** Alle Boni und Abzüge als **Faktor** schreiben: +2 % → ×1,02, +25 % → ×1,25, Meilensteine ×2/×3, Abzüge z. B. „ATP-Bedarf ×0,9“. Gilt überall: Knöpfe, Effekt-Zeilen, Gene, Meilensteine, Gärungs-Wertezeile, Details. Höchstens 2 Nachkommastellen, Komma als Dezimaltrennzeichen. Kann später geändert werden, falls es sich nicht bewährt; deshalb die Formatierung zentral an einer Stelle umsetzen.
86. ✅ **Aminosäuren-Anzeige bei Engpass immer noch verwirrend:** In der Leiste steht z. B. Vorrat „0,7“ und darunter „−600/s“. Der Vorrat kann nicht negativ werden, bleibt also um 0 und springt kurz hoch, wenn Beute verdaut wird; das wirkt seltsam. Neu: Ist der Bedarf größer als die Bildung, zeigt die Leiste statt des winzigen Vorrats klar einen **Engpass-Zustand**, z. B. „**leer**“ bzw. „0“ in Rot und darunter „**fehlen 600/s**“. Kleine Vorräte unterhalb von etwa einer Sekunde Bedarf als 0/„leer“ anzeigen, damit nichts flackert. Beute-Schübe nur in den Details erwähnen. Prinzip für alle Ressourcen mit Verbrauchern.
87. ✅ **Spezialisierungen erst über den Stammbaum freischalten:** In der ersten Generation (über Nacht laufen gelassen) ließen sich bereits Spezialisierungen kaufen. Neu: Spezialisierungen brauchen ein Gen im Stammbaum (z. B. ein Knoten pro Struktur oder ein gemeinsamer Knoten), erreichbar frühestens ab Generation 2. Bis dahin auf der Upgrades-Ansicht als gesperrt mit Tor-Hinweis anzeigen („Braucht Gen … im Stammbaum“). Die erste Generation (Referenz) bleibt sonst unverändert.
88. ✅ **Knopf „Alle +1“ je Upgrade-Art (aus Punkt 80):** Weniger einzelne Tipps nach einer Pause, ohne dass das Spiel alles allein ausgibt. Man entscheidet selbst, welche Art man gerade verbessert. **Entschieden (Tobi, 2.12.):**
    - **Ein Knopf je Art von Upgrade**, nicht je Tab: z. B. „Strukturen: Alle +1“ (je ein Stück mehr), „Ertrag: Alle +1“, „Sparsamkeit: Alle +1“, „Spezial: Alle +1“, „Merkmale: Alle +1“, „Enzym-Stufen: Alle +1“. Vorteil: Jede Art wird in einer Währung bezahlt, am Knopf steht eine einzige Summe.
    - Am Knopf stehen die **Gesamtkosten** für das ganze +1.
    - Der Knopf geht **nur, wenn das ganze +1 bezahlbar ist**; bis dahin zeigt er die Gesamtkosten und was fehlt. Kein Teilkauf (sonst wäre es ein verstecktes „Alles ausgeben“).
    - **Gene (Stammbaum) bekommen keinen solchen Knopf.**
    - Name: **„Alle +1“**.
    - In der Simulation zählt ein Klick als eine Kaufhandlung (Messung wie bei Punkt 80).
89. ✅ **Nach Generation 1 zu viel im Stammbaum kaufbar (v0.17.0):** Mit der DNA aus dem ersten Wechsel ließen sich groEL/groES (also direkt die Enzym-Ebene), relA, rpoS sowie je eine Stufe rrn-Operons, ptsG (2×), Bakteriozin-Cluster, mur-Gene und dnaE kaufen. Das ist zu viel und nimmt den späteren Generationen die Ziele (Enzym-Ebene war für Generation 2–3 geplant, Punkt 70).
    - **Weg (Tobi):** DNA-Ertrag am Anfang etwas senken und dafür über die Erbgut-Gene (dnaE, Polymerase, Replikation …) stärker steigern; zusätzlich Kosten der wichtigen Freischalt-Gene (groEL, relA, rpoS, Spezialisierungs-Gene) anheben.
    - **Richtwert:** Nach Generation 1 etwa 2–4 Käufe, typischerweise der erste Erbgut-Knoten und ein, zwei kleine Boni. groEL realistisch in Generation 2–3.
    - In der Simulation über mehrere Generationen prüfen (DNA pro Wechsel, gekaufte Knoten nach Gen 1/2/3/5/10) und in den Balancing-Zielen festhalten. Erste Generation selbst (Referenz) nicht verändern.
90. ✅ **ATP-Zahl in der Leiste fehlt (v0.17.0):** Mit fünf Werten (Enzyme dazu) zeigt der ATP-Bereich nur noch Icon und Balken, die Zahl („187/s“) ist verschwunden. Die ATP-Zahl muss immer sichtbar sein. Platz gewinnen, ohne Schrift oder Icons zu verkleinern: z. B. den Enzym-Wert erst anzeigen, wenn es mindestens ein Chaperon gibt (vorher steht dort nur „0 / +0/s“), Biomasse-Bereich schmaler, kompakte Zahlen. Bei 360 px prüfen.
91. ✅ **Einheit „/s“ fehlt bei der Engpass-Anzeige:** In der Leiste steht bei Aminosäuren „leer · fehlen 1,16“ ohne „/s“. Muss „fehlen 1,16/s“ heißen (alle Raten immer mit „/s“). Passt die Zeile nicht, lieber kürzer formulieren (z. B. „−1,16/s“ in Rot unter „leer“) statt die Einheit wegzulassen.
92. ✅ **Neue Leiste: vier Stoffe in festen Spalten, ATP als Energiebalken über die ganze Breite (Entwurf mit Tobi abgestimmt):** Löst auch Punkt 90 und 91.
    - **Oben vier gleich breite, feste Spalten** (Biomasse etwas breiter): Biomasse · Aminosäuren · Proteine · Enzyme (Enzyme ab Freischaltung, vorher bleibt die Spalte leer bzw. Platz für Biomasse). Jede Spalte: Icon + Wert, darunter die Rate mit „/s“. Schrift und Icons in der bisherigen Größe.
    - **Darunter ATP als Energiebalken über die volle Breite** der Membran-Leiste: Blitz-Icon links, Balken (Erzeugung im Verhältnis zum Bedarf), rechts die Zahl „187/s“. Bei Mangel orange mit Deckung „187/s · 74 %“. Antippen öffnet die ATP-Details.
    - Engpass bei Stoffen: „leer“ in Rot, darunter „−1,16/s“ in Rot (Punkt 86/91).
    - Feste Positionen, gleich breite Ziffern, nichts springt (Punkt 74/81).
    - **Für später (Eukaryot, neue Stoffe wie Lipide):** Die Leiste zeigt pro Stufe die vier wichtigsten Stoffe, weitere Stoffe stehen in den passenden Tabs.
    - Leiste wird dadurch nur etwas höher; bei 360 px prüfen.
93. ✅ **Chaperone falten höchstens die Hälfte der neuen Proteine:** Bisher nehmen die Chaperone alle neu gebildeten Proteine bis zu ihrer Kapazität; der Protein-Vorrat wächst dann gar nicht mehr (Tobi: 11,6 Proteine/s komplett zu 5,8 Enzymen/s gefaltet). Proteine werden aber weiter für Ertrag-Pfade und Kampf-Merkmale gebraucht. **Entschieden (Tobi):** feste Aufteilung, Chaperone falten **höchstens 50 %** der neu gebildeten Proteine, der Rest geht immer in den Vorrat (in `tick.ts`: `foldUse = min(foldMax × eff, proteinRate × 0,5)`). Kein Schalter (Punkt 77 bleibt Beobachtung).
    - **Hinweis umdrehen (Tobi):** Der eigentlich nützliche Hinweis ist „**zu wenig Chaperone**“: Liegt die Faltkapazität unter der Hälfte der neuen Proteine, z. B. „Mehr Chaperone falten mehr: bis zu [X/s] Proteine wären möglich“. Ist der Höchstwert (50 %) erreicht, nur neutral: „Falten die Hälfte aller neuen Proteine (Höchstwert). Mehr Enzyme gibt es nur mit mehr Ribosomen.“
    - **Kapazität sichtbar machen:** Auf der Karte neben „faltet [X/s] → [Y/s]“ auch die maximale Faltkapazität der Chaperone zeigen, getrennt beschriftet (keine „X von Y“-Kästchen), z. B. „faltet [11,6/s] → [5,8/s] · Kapazität 20/s“.
94. ✅ **Zellansicht wieder flüssig:** Seit v0.16.0 wirken die Bewegungen ruckelig. Ursache: Die Animationen wurden zum Akkusparen auf Stufen gestellt (`CellView.svelte`: Geißeln `wiggle … steps(5)`, Pulsieren/Leuchten `steps(6)`). Diese Animationen ändern nur `transform`/`opacity` und laufen auf dem Grafikchip, kosten also kaum Akku. **Wieder auf weiche Übergänge (ease-in-out) stellen**, im normalen Modus flüssig. Die Stufen höchstens im Energiesparmodus verwenden. Gleiches im Kampf und im Stammbaum prüfen.
    - Balancing der Enzym-Kosten an die halbierte Menge anpassen (Simulation).

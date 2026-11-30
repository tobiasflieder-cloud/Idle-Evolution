# Idle Evolution – Game Design & Auftrag

## Arbeitsweise
- Tobi erklärt, was er will. Claude stellt Rückfragen, wenn etwas unklar ist.
- **Programmiert wird erst auf das Kommando „bauen bitte“.**
- Dieses Dokument ist die Referenz. Neue Entscheidungen werden hier nachgetragen.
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
| **Nukleotide** | Aus Beuteresten. Erhöhen die DNA-Ausbeute beim Generationswechsel. |
| **DNA** | Prestige-Ressource, bleibt erhalten (siehe Prestige). |
| **Population** | Keine Währung, sondern Anzeige oder Multiplikator (mehr Individuen erzeugen mehr Biomasse). |

### Freischaltung der Nährstoffe (jeweils über ein Enzym)
1. **Glukose**: sofort nutzbar, wenig ATP (nur Glykolyse)
2. ✅ **Stärke**: reichlich vorhanden, braucht **Amylase** (erstes großes Upgrade)
3. ✅ **Beutereste** von besiegten Wellen: **Proteasen** liefern Aminosäuren, **Nukleasen** liefern Nukleotide
4. ✅ **Lipide**: über **Lipase**, sehr viel ATP (β-Oxidation) plus Membranbaustoff (Kapazität/Zellgröße)
5. ✅ **Sauerstoff** (Sauerstoffkatastrophe): Multiplikator auf die ATP-Ausbeute, anfangs giftig
6. ✅ **Licht**: über Chloroplasten, passive Glukose
7. ✅ **Spurenelemente** (Eisen, Magnesium): knapp, für spezielle Proteine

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
- **Kreaturen aus Merkmalen:** Jede Kreatur hat Slots für Merkmale wie Geißel (Tempo), Zellwand (Verteidigung), Toxin (Schaden) oder Photosynthese (Einkommen). Neue Merkmale werden über Mutationen freigeschaltet. Später gibt es spezialisierte Linien (Räuber, Pflanzenfresser, Symbionten). Es soll viele Kreaturen und viele Möglichkeiten geben.
- **Auto-Battle:** Der Kampf läuft komplett automatisch, ohne Taktik-Einstellung. Der Spieler beeinflusst ihn nur über Kreaturen und Merkmale.
- **Beute liefert Baustoffe, die es sonst nicht gibt** (Aminosäuren, Nukleotide, später Lipide). Damit hängt der Kampf direkt an der Wirtschaft.

## Prestige: Generationswechsel
- Beim Neustart einer Generation ist **alles weg außer der DNA**.
- **Genomgröße**: steigt nur, gibt einen passiven Multiplikator auf alles.
- **Gene**: werden mit neu gewonnener DNA gekauft, sind dauerhafte Upgrades. *Offen: Welche Werte genau an der DNA hängen.*
- Die DNA-Ausbeute richtet sich nach dem Run: maximale Biomasse, erreichte Stufe, besiegte Wellen, Nukleotide.

## Events: Erdzeitalter (aktive Phasen)
Sauerstoffkatastrophe, Schneeball-Erde, Kambrische Explosion, Massenaussterben. Sie dauern ein paar Stunden. In der Zeit gibt es mehr zu tun und mehr zu holen.

## Endziel
Es gibt ein echtes Ende (z. B. Besiedlung des Planeten). Danach kann man weiterspielen, mit einem neuen, quasi endlosen Ziel.

## Optik
- **Organisch:** keine eckigen Panels, sondern membranartige, leicht pulsierende Formen. Menüs poppen wie Vesikel auf.
- **Illustrationsstil:** wie gezeichnete Lehrbuch-Abbildungen. Realistische Grundstrukturen, gemalt und abstrahiert (Aquarell/Gouache, feine Tuschekonturen, gedämpfte Farben, Querschnitte). Nicht zu realistisch, nicht zu cartoonig.
- Heller Papierhintergrund.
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
- **Strukturen freischalten:** Ribosomen, Geißel, Plasmide und Nukleoid werden per Klick freigeschaltet und kosten dafür Biomasse: 200 pg / 500 pg / 800 pg / 2,5 ng. Zytoplasma und Membran sind von Anfang an da.
- **Kampf-Freischaltung:** erst nach der Amylase („Die Stärkequelle lockt Konkurrenten an“), ab der 2. Generation sofort. Proteasen und Nukleasen kommen dadurch ebenfalls später.
- **Energie:** Zucker wird aufgenommen, begrenzt durch Transportkapazität (Membran) und Nahrungsangebot (Glukose, nach Amylase auch Stärke; Geißeln erhöhen das Angebot). Glykolyse liefert netto 2 ATP pro Glukose. Das ATP wird **automatisch und anteilig** auf Wachstum, Proteinsynthese, Bewegung und Kampf verteilt. Reicht es nicht, laufen alle Prozesse gleichmäßig langsamer. Eine Engpass-Anzeige im Stoffwechsel sagt, woran es liegt (Membran-Transport oder Nahrungsangebot) und was hilft.
- **Geißel und ATP:** Der Geißelmotor läuft biologisch über den Protonengradienten. Unter Gärung baut die ATP-Synthase diesen Gradienten aus ATP auf, deshalb kostet Bewegung im Spiel ATP (im Infotext erklärt).
- **Strukturen Stufe 1:** Zytoplasma (Biomasse + Aminosäuren), Zellmembran (Zuckertransport), Ribosomen (Aminosäuren → Proteine, 5 : 1), Geißel (Nahrungsangebot), Plasmide (+5 % Produktion), Nukleoid (+10 % Biomasse, +25 % DNA-Ausbeute). Effizienz-Level kosten Proteine.
- **Enzyme:** Amylase (Stärke, 700 Proteine), Proteasen (Beutereste → Aminosäuren, ab Welle 1, 80 Proteine), Nukleasen (Beutereste → Nukleotide, ab Welle 3, 250 Proteine). Jedes Enzym zeigt seine Wirkung als Vorher/Nachher (z. B. Zuckerangebot, Zuckeraufnahme, ATP; Aminosäuren bzw. Nukleotide pro Sekunde).
- **Kampf:** Kreatur „Jägerzelle“ mit 2 Merkmal-Slots (3. Slot ab Welle 8). Merkmale: Geißel (Tempo), Zellwand (Lebenspunkte), Bakteriozin (Schaden), Kapsel (Schutz). Keine Taktik-Einstellung. Feste Wellen, alle 5 Wellen ein Boss (z. B. Bdellovibrio, Myxobakterien, Streptomyces, Phage T4). Nach einer Niederlage kämpft der Schwarm 10 Siege lang auf der Welle davor und versucht es dann erneut.
- **Kampfstärke:** Stärke = √(Gesamt-Lebenspunkte × Gesamt-Schaden). Im Kampfmodell (Lanchester) gewinnt die Seite mit dem größeren Produkt. Angezeigt wird die Stärke des Schwarms gegen die der aktuellen Welle, und jedes Merkmal zeigt Vorher/Nachher für seinen Wert (LP, Schaden/s, Schutz) und für die Gesamtstärke.
- **Ressourcen-Menü:** Ausklappmenü oben rechts mit allen Ressourcen, Stand und Rate (Biomasse, ATP, Aminosäuren, Proteine, Beutereste, Nukleotide, DNA).
- **Population:** In Stufe 1 wird keine Zellzahl angezeigt (sie wäre nur Biomasse ÷ 1 pg). Zellmasse und Zellteilung kommen als eigene Mechanik beim Eukaryoten bzw. Vielzeller.
- **Generationswechsel:** ab 100 ng maximaler Biomasse. DNA-Ausbeute aus max. Biomasse (log), höchster Welle, Nukleotiden und Nukleoiden. **Genomgröße** = gesamte jemals gewonnene DNA in kbp, gibt +2 % auf alles pro kbp.
- **Gene (erste Liste):** *ptsG* (Zuckeraufnahme), *rrn*-Operons (Proteinsynthese, max. 7 wie bei E. coli), *amyE* (Amylase von Beginn an), Bakteriozin-Cluster (Schaden), *mur*-Gene (Lebenspunkte), *spo0A* (Sporulation: +4 h Offline-Fortschritt).
- **Offline:** bis 8 h (+ *spo0A*), in groben Schritten nachgerechnet, Kämpfe inklusive.
- **Tempo (Startwerte):** Strukturen, Effizienz-Level, Enzyme, Jägerzellen und Merkmale sind teurer geworden, die Produktion ist gleich geblieben. Ziel: Ribosomen nach ca. 5 min, Amylase nach 20–30 min, erster Kampf nach ca. 1 h.
- **Balancing-Stand** (Bot-Simulation, `npm run sim`, Bot tippt in der ersten halben Stunde 1× pro Sekunde): Ribosomen nach ca. 4,5 min, Amylase nach ca. 21 min, erste Jägerzelle und erster Kampf nach ca. 1 h 10 min, Generationswechsel möglich nach ca. 1 h. Die folgenden Generationen laufen deutlich schneller.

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

**Aktuelle Rückmeldung von Tobi (30.11.)**
- Fühlt sich insgesamt noch sehr schnell an. Allerdings waren die Testläufe bisher kurz. Deshalb auch längere Läufe simulieren und prüfen.

## Feedback-Liste (gesammelt; ✅ = umgesetzt)
1. ✅ **Zellzahl neben der Biomasse ist überflüssig:** Sie wird 1:1 aus der Biomasse berechnet (1 pg = 1 Zelle) und zeigt nichts Neues. Optionen:
   - **Zellmasse als eigener Wert:** Zellen werden durch Upgrades größer (Prokaryot ≈ 1 pg, Eukaryot 1–10 ng). Zellen = Biomasse ÷ Zellmasse. Das ergibt den Trade-off wenige große, starke Zellen gegen viele kleine (Verteidigung gegen Schwarm).
   - **Zellteilung als Mechanik:** Teilung kostet ATP und braucht eine Mindestmasse. Wachstum und Teilung konkurrieren ums Energiebudget.
   - Claudes Empfehlung: beides kombinieren. Einfachste Alternative: Zellzahl in Stufe 1 ausblenden, Population erst ab Vielzellern.
   - **Entschieden:** In Stufe 1 (Prokaryot) wird die Zellzahl ausgeblendet. Zellmasse und Zellteilung kommen als eigene Mechanik beim Übergang zum Eukaryoten bzw. Vielzeller. Dann noch zu klären: Woher kommen neue Zellen (Teilung oder Biomasse ÷ Zellmasse)? Was bringt die Zellzahl (Produktion, Kreaturen, DNA)? Was bringt große Zellmasse? Wodurch wächst sie?
2. **Strukturen per Klick freischalten statt automatisch:** Ribosomen, Geißel und Plasmide erscheinen bisher von selbst, sobald die maximale Biomasse eine Schwelle erreicht (Ribosomen 200 pg, Geißel 500 pg, Plasmide 800 pg; Nukleoid 2500 pg). Gewünscht: Der Spieler schaltet sie bewusst durch Anklicken frei. **Entschieden:** Das Freischalten kostet Biomasse, und zwar genau die bisherigen Schwellen (Ribosomen 200 pg, Geißel 500 pg, Plasmide 800 pg, Nukleoid 2500 pg). Gilt auch fürs Nukleoid.
3. **Ressourcen-Menü oben rechts:** ein Ausklappmenü, das alle Ressourcen mit aktuellem Stand (und ggf. Rate) zeigt.
4. **Aminosäuren deutlicher als Ressource zeigen:** Aktuell ist nicht klar erkennbar, dass Aminosäuren eine eigene Ressource sind (hängt mit Punkt 3 zusammen).
5. **Der Anfang ist zu schnell:** Entweder die automatische Produktion schwächer machen oder die Upgrades teurer. Claudes Empfehlung: eher die Kosten anheben (Grundkosten und/oder Kostenanstieg der ersten Strukturen), weil sich schwächere Produktion schnell zäh anfühlt. Vorher ein Ziel-Tempo festlegen, z. B. nach wie vielen Minuten Ribosomen, Amylase und der erste Kampf erreichbar sein sollen. *Entscheidung offen.*
6. **Kampf-Upgrades am Anfang zu billig:** Die ersten Kampf-Upgrades kosten nur wenige pg, damit schafft man sofort sehr viel. Teurer machen (passt zu Punkt 5).
7. **Kampfausrichtung streichen:** Der Kampf läuft komplett automatisch ab, ohne Taktik-Einstellung. Der Spieler beeinflusst ihn nur über Kreaturen und Merkmale. **Entschieden.**
8. ✅ **ATP-Verteilung stresst:** Ständig abwägen zu müssen, wie die Energie gewichtet wird, fühlt sich nicht gut an. Claudes Vorschlag: ATP bleibt eine Leistung pro Sekunde, wird aber **automatisch verteilt** (z. B. anteilig auf alle laufenden Prozesse). Reicht sie nicht, läuft alles gleichmäßig langsamer, und die Anzeige zeigt klar den Engpass. Der Spieler kümmert sich nur darum, mehr ATP zu erzeugen. **Entschieden:** automatische Verteilung wie beschrieben, keine manuelle Gewichtung und vorerst auch kein „Bevorzugen“.
9. ✅ **Merkmale („Ausrüstung“) im Kampf: Wirkung direkter zeigen:** Beim Ausrüsten und beim Stufen-Upgrade muss sofort erkennbar sein, was sich verbessert. Vorschlag: Vorher/Nachher-Werte direkt am Button bzw. an der Karte (z. B. „Angriff 12 → 15“, „Verteidigung +20 %“), dazu die Auswirkung auf die Gesamtstärke der Kreaturen im Vergleich zur aktuellen Welle.
10. ✅ **Enzyme (Amylase, Nuklease, Protease): Effekt-Zeile ergänzen:** Jedes Enzym bekommt eine Zeile, die direkt den konkreten Effekt zeigt (z. B. „Amylase: +60 Glukose/s aus Stärke“, „Protease: +4 Aminosäuren pro Beuterest“), am besten wie bei Punkt 9 mit Vorher/Nachher.
11. ✅ **Ressourcen immer sichtbar statt Ausklappmenü:** Das Ausklappmenü aus Punkt 3 wird ersetzt. Alle Ressourcen stehen nebeneinander in der oberen Leiste, damit man sie immer sieht. Für die Handybreite: Icon + kompakte Zahl, nur bereits freigeschaltete Ressourcen; Details (z. B. Rate) beim Antippen. Jede Ressource ist farbcodiert (farbiges Kästchen hinter dem Wert), dieselbe Farbe in der Übersicht und bei allen Freischaltungen und Upgrades (Kosten, Effekte, Raten). **Entschieden.**
12. **Zellmembran-Karte zeigt Kapazität als „Aufnahme“:** Auf der Karte steht z. B. „51,6/s Glukose-Aufnahme“, tatsächlich aufgenommen werden aber nur 12/s, weil die Aufnahme das Minimum aus Membran-Transport und Nahrungsangebot ist. Das verwirrt. Vorschlag: „12 von 51,6/s genutzt · Transportkapazität“, und wenn das Nahrungsangebot der Engpass ist, ein Hinweis direkt auf der Karte („Mehr Membran bringt gerade nichts, es fehlt Nahrung: Geißeln oder Amylase“). Gilt sinngemäß auch für andere Strukturen, deren Wert eine Obergrenze ist. Konkret außerdem:
    - **Aminosäuren:** Die Ressourcenleiste zeigt nur Vorrat und Netto-Rate. Verbrauchen die Ribosomen alles sofort, steht dort 0 und ±0, obwohl Aminosäuren gebildet werden (wirkt wie ein Fehler). Beim Antippen deshalb Bildung und Verbrauch getrennt zeigen, z. B. „+2,2/s gebildet · −2,2/s von Ribosomen verbraucht“.
    - **Ribosomen-Karte:** Auslastung zeigen, z. B. „56 % ausgelastet · es fehlen Aminosäuren“, damit klar ist, dass mehr Ribosomen gerade nichts bringen, mehr Zytoplasma aber schon.
13. **Mini-Tutorial im Spiel:** Kurze, kontextbezogene Hinweise statt eines langen Tutorials am Anfang. Jeder Hinweis erscheint genau einmal, wenn er gebraucht wird, als kleines Vesikel mit 1–2 Sätzen. Das betroffene Element pulsiert kurz. Hinweise sind wegtippbar, der Fortschritt wird gespeichert, und in den Optionen gibt es „Tipps aus“ bzw. „Tipps zurücksetzen“. Ablauf:
    1. **Start:** Auf die Zelle tippen, um Nahrung aufzunehmen (gibt es schon als Karte).
    2. **Erstes Zytoplasma:** Der Stoffwechsel läuft jetzt von selbst. Hinweis auf die Ressourcenleiste: Antippen zeigt Details.
    3. **Erster ATP-Engpass:** ATP ist Leistung pro Sekunde und wird automatisch verteilt. Verweis auf den Stoffwechsel-Tab, der den Engpass zeigt.
    4. **Erste Freischaltung möglich (Ribosomen):** Strukturen werden mit Biomasse freigeschaltet. Ribosomen machen aus Aminosäuren Proteine.
    5. **Erste Proteine:** Proteine bezahlen Effizienz-Level und Enzyme.
    6. **Amylase verfügbar:** Enzyme erschließen neue Nährstoffe (Stärke).
    7. **Kampf freigeschaltet:** Jägerzellen kämpfen automatisch gegen Wellen. Beute liefert Baustoffe, die es sonst nicht gibt.
    8. **Generationswechsel möglich:** Alles wird zurückgesetzt außer der DNA. Gene machen die nächste Generation stärker.
    *Offen: Abstimmung der Texte mit Tobi.*
14. **DNA-Bonus beim Generationswechsel aktiv verstärken:** Bisher zählt nur, was man hat bzw. erreicht hat (max. Biomasse, höchste Welle, Nukleotid-Vorrat, Nukleoide). Gewünscht: Ressourcen bewusst ausgeben, um mehr DNA zu bekommen. Ideen:
    - **DNA-Polymerase** als Enzym mit Stufen: kostet Proteine, jede Stufe gibt mehr DNA beim Wechsel.
    - **Replikation vorbereiten:** Nukleotide werden aktiv investiert statt nur gezählt.
    - **Aufschlüsselung im Generations-Tab:** welcher Faktor wie viel DNA bringt.
    *Grundsätzlich entschieden (ja); welche der Ideen bzw. ob beide, ist offen.*
15. **Merkmale ohne Ausrüsten:** Das Ausrüsten mit Slots im Kampf fällt weg. Alle entwickelten Merkmale wirken immer. Slots, „Ausrüsten/Ablegen“ und die Slot-Anzeige entfernen; Vorher/Nachher-Anzeige beim Verbessern bleibt. **Entschieden.**
16. **Ressourcenleiste springt:** Wenn sich Zahlen ändern, ändert sich die Breite der Kästchen, und das letzte Kästchen springt zwischen den Zeilen hin und her. Lösung: feste Breiten bzw. ein festes Raster (z. B. gleich breite Spalten), sodass das Layout stabil bleibt, egal wie die Zahlen aussehen.

## Offene Punkte
- Welche Werte genau an der DNA hängen (Gen-Liste)
- Balancing und Zahlenkurven (erste Version steht, siehe oben)
- Details zum Kampf
- Name des Spiels (Arbeitstitel: Idle Evolution)

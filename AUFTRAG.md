# Bauauftrag v0.73.0: Energie, Kampf und Verdauung im Eukaryoten, Genom-Strang füllt sich, weniger Scrollen

Ausgangsstand ist `main` (v0.72.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`. Danach in `FEEDBACK.md` die **Punkte 279, 283, 284 und 285** und in `docs/design/balancing.md` den Befund zu Punkt 279 (Stand v0.72.0).

## Hintergrund
Im Eukaryoten fühlen sich mehrere Systeme bedeutungslos an.

- **Energie:** Die ATP-Auslastung liegt laut Simulation nach der ersten Generation bei 0–2 %. Damit sind Globine und alle anderen Energie-Ausbauten egal.
- **Kampf:** Er geht so schnell, dass die Phagozytose, also Kleines sofort verschlingen, nichts bringt.
- **Schneller Vollausbau:** Phagozytose und Lysosomen sind schnell voll ausgebaut.
- **Genom-Strang:** Die Vorschau leuchtet in einem Bereich, der schon farbig ist. Das verwirrt.

Tobis Grundsätze gelten weiter: Kosten statt Sperren, keine Regler, keine vielen Entscheidungen, kein Lauf darf schlechter werden.

## 1. Energie im Eukaryoten wieder zum Thema machen (279)
- Ein fester Faktor ist keine Lösung. Der Versuch in v0.72.0 mit 20-fachem `STAGE3.atp` hat den Anfang abgewürgt und am Ende nichts gebracht.
- Baue deinen Vorschlag aus v0.72.0: **Der ATP-Bedarf wächst mit der Größe der Zelle.** Das ist dasselbe Prinzip wie bei den Zelltypen im Verbund. Biologisch: Mehr Organellen, Membranen und Transport kosten mehr Erhaltungsenergie.
- **Ziel:** Der Anfang einer Generation bleibt, wie er ist. Ab der zweiten Eukaryot-Generation liegt die Auslastung im Median bei etwa **30–60 %**, mit Spitzen über 100 %.
- Prüfe, dass der Zellverbund dadurch nicht kippt. Dort liegt der Median heute bei 44–52 %.

## 2. Kampf dauert länger, Phagozytose wird Fressen (283)
- **Längere Kämpfe:** Gib den Gegnern mehr Lebenspunkte, ohne dass sich das Kräfteverhältnis ändert. Wann man gewinnt und wann verliert, bleibt also gleich, nur braucht jede Welle spürbar mehr Zeit.
  - Gilt für die Stufen 3 und 4, in den Stufen 1 und 2 nur, wenn es dort auch passt.
  - Die Boss-Zeitpunkte aus v0.72.0 (Welle 15, 20, 35, 40) dürfen sich in Kalendertagen nicht deutlich verschieben. Gleiche das über das Tempo aus.
- **Phagozytose verschlingt sofort** (wie bisher) und spart damit jetzt echte Zeit.
- **Verdauung:** Verschlungene Gegner werden im Lysosom verdaut und geben **zusätzlich Biomasse, Aminosäuren und Nukleotide**. Der Ertrag wächst mit Stufe und Wirkung der Lysosomen und Hydrolasen.
  - Zeige es im Kampf an, z. B. „verschlungen: +…“, und in der Beute-Übersicht.
  - Infotext zur Biologie: Amöben ernähren sich genau so. Phagosom und Lysosom verschmelzen, Hydrolasen zerlegen die Beute in Bausteine.
- **Kosten statt Sperren:**
  - **Phagozytose** (`PHAGO`): Preis je Stufe ×1,6 statt ×1,3. Stufe 25 ist künftig ein Knick statt Maximum: danach schwächere Wirkung je Stufe und Preis ×2 je Stufe.
  - **Hydrolase-Ausbauten** (`HYDRO_UP`): Die Maxima werden zu Knickstufen, danach wirken die Stufen schwächer und werden steiler teurer. Das gilt nicht für die Große Nahrungsvakuole, denn sie ist ein Schalter.
  - Prüfe in der Simulation die **Lysosomen-Struktur** (Preis ×1,25, Pfad Saurer pH): Wird sie zu schnell voll, gleiche sie an.

## 3. Globine mit spürbarer Wirkung (283)
- **Entgiftung:** Viele Einzeller entgiften Stickstoffmonoxid und andere reaktive Gifte mit **Flavohämoglobin**. Globine senken deshalb den **Giftschaden** (Gegner der Art `gift`, *Pseudomonas*, Legionellen) um einen festen Anteil je Globin-Meilenstein. Text und Info anpassen.
- **ATP:** Statt ×(1 + 0,25 × ln(…)) gibt es **feste Schritte je Globin-Meilenstein**, damit die Wirkung auch bei knapper Energie spürbar ist.

## 4. Genom-Strang: Abschnitte füllen sich (284)
- Bereits **erreichte Abschnitte** sind ganz farbig.
- Der **Abschnitt, auf den man hinarbeitet**, ist grau und füllt sich mit dem Fortschritt von links nach rechts mit Farbe. Heute sieht man das nur im Balken darunter. Ist er voll, wird er freigeschaltet, leuchtet kurz auf und bleibt farbig.
- Alle Abschnitte dahinter bleiben grau.
- **Vorschau des nächsten Wechsels:** Der Teil, den der nächste Wechsel zusätzlich füllen würde, pulsiert heller im grauen Bereich. Reicht der Wechsel weiter, geht er über mehrere Abschnitte. Liegt ein Meilenstein darin, pulsiert seine Raute.
- Den Balken darunter und die Texte („Noch … bis Abschnitt …“, „Nächste Freischaltung …“) passend dazu lassen. Der Balken darf die Vorschau zusätzlich zeigen.

## 5. Weniger Scrollen (Punkt 285)
Tobi findet das Scrollen bei den Organellen, den Erträgen und im Kampf nervig. Er hat sich für die Entwürfe **A, C und D** entschieden: `docs/entwuerfe/scrollen-a-kacheln.png`, `scrollen-c-tabelle.png`, `scrollen-d-kampf.png`, Quelle `scrollen-entwuerfe.html`. Die Symbole in den Entwürfen sind nur Platzhalter, nimm die vorhandenen Piktogramme und halte dich an `docs/design/optik.md`.
- **A, Strukturen als Kachel-Raster** (Reiter Zelle bzw. Verbund, Ansicht Strukturen):
  - Zwei Spalten. Jede Kachel zeigt Piktogramm, Name, Anzahl, Punkt „Upgrade bezahlbar“, die Pfad-Stufen als kleine Marken (grün = bezahlbar) und den Kauf-Knopf mit Menge und Preis.
  - Noch gesperrte Strukturen als Kachel mit „Freischalten“.
  - Ein Tipp auf die Kachel öffnet wie bisher die Upgrades der Struktur.
  - Die Zelle oben klappt beim Scrollen zu einem schmalen Streifen ein und lässt sich durch Antippen wieder öffnen. Bisher ist sie angeheftet und nimmt viel Platz.
  - Prüfe die Darstellung auf 360 und 412 px Breite. Werden Preise zu lang, die Schrift in der Kachel verkleinern, nicht umbrechen.
- **C, Upgrades als Tabelle** (Ansicht Upgrades):
  - Eine Zeile je Struktur, Spalten **Ertrag · Sparsamkeit · Spezial**. Gibt es in einer Stufe weitere Pfade wie Tempo oder Kapazität, bekommen sie eine eigene Spalte. Bei mehr als vier Spalten darf die Tabelle waagerecht wischen, die Namensspalte bleibt dabei stehen.
  - Jede Zelle zeigt die Stufe. Ein Tipp kauft +1, ein langer Druck öffnet die Info mit Wirkung und Preis.
  - Farben: grün = bezahlbar, grau = zu teuer, lila = Knick erreicht oder voll, „–“ = gibt es nicht. Gesperrte Pfade zeigen ein Schloss.
  - Darunter die Knöpfe **„Alle bezahlbaren +1“** und **„Nur Ertrag +1“**, angelehnt an das bestehende „Alle +1“.
  - Die bisherigen Filter (Upgrade-Art) entfallen oder werden zu einer Spaltenauswahl.
- **D, Kampf kompakt** (Reiter Kampf):
  - Oben steht fest eine kompakte **Kampfanzeige**: Welle und Gegner, LP-Balken beider Seiten, Schaden und LP des Schwarms, Auto-Schalter, „Boss in n Wellen“. Sie bleibt beim Scrollen stehen.
  - Darunter **Unterreiter**: **Merkmale · Enzyme · Fressen · Symbionten**. „Fressen“ umfasst Phagozytose und Hydrolasen, Symbionten gibt es erst in Stufe 3. Unterreiter, die in der aktuellen Stufe nichts enthalten, ausblenden.
  - Bezahlbares im Unterreiter mit Punkt markieren, wie bei den anderen Reitern.
  - Endosymbionten: Die Karte „Aufnehmen“ erscheint weiter gut sichtbar unter der Kampfanzeige.

## Abschluss
- **Tests:**
  - Der ATP-Bedarf wächst mit der Zellgröße.
  - Längere Kämpfe ändern nichts an Sieg oder Niederlage.
  - Verdauungs-Beute beim Verschlingen.
  - Knickstufen bei Phagozytose und Hydrolasen.
  - Globine senken Giftschaden und geben feste ATP-Schritte.
  - Füllstand und Vorschau des Strangs, auch wenn mehrere Abschnitte überschritten werden.
  - Kauf über die Upgrade-Tabelle (Tipp kauft +1, „Alle bezahlbaren +1“).
- `npm run check` und `npm test` sind grün.
- **Simulation** mit den Profilen `ziel`, `dna` und `viel`:
  - ATP-Auslastung in Stufe 3 und 4 vorher und nachher
  - Dauer je Welle
  - Boss-Tage der Stufe 3
  - Tagesziele aller Stufen
  - Ersetze den Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`.
- Version **0.73.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. Den Text für „Was ist neu“ kurz und auf Deutsch.
- Punkte 279, 283, 284 und 285 mit ✅ nach `docs/archiv/erledigt.md` verschieben. `docs/design/eukaryot.md`, `docs/design/umsetzung.md` und `docs/design/optik.md` nachziehen.
- Diese Datei `AUFTRAG.md` löschen.
- **Den Stand auf `main` bringen**, nach Rückfrage bei Tobi.

# Bauauftrag v0.73.0: Energie, Kampf und Verdauung im Eukaryoten, Genom-Strang füllt sich

Ausgangsstand ist `main` (v0.72.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`. Danach in `FEEDBACK.md` die **Punkte 279, 283 und 284** und in `docs/design/balancing.md` den Befund zu Punkt 279 (Stand v0.72.0).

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

## Abschluss
- **Tests:**
  - Der ATP-Bedarf wächst mit der Zellgröße.
  - Längere Kämpfe ändern nichts an Sieg oder Niederlage.
  - Verdauungs-Beute beim Verschlingen.
  - Knickstufen bei Phagozytose und Hydrolasen.
  - Globine senken Giftschaden und geben feste ATP-Schritte.
  - Füllstand und Vorschau des Strangs, auch wenn mehrere Abschnitte überschritten werden.
- `npm run check` und `npm test` sind grün.
- **Simulation** mit den Profilen `ziel`, `dna` und `viel`:
  - ATP-Auslastung in Stufe 3 und 4 vorher und nachher
  - Dauer je Welle
  - Boss-Tage der Stufe 3
  - Tagesziele aller Stufen
  - Ersetze den Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`.
- Version **0.73.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. Den Text für „Was ist neu“ kurz und auf Deutsch.
- Punkte 279, 283 und 284 mit ✅ nach `docs/archiv/erledigt.md` verschieben. `docs/design/eukaryot.md` und `docs/design/umsetzung.md` nachziehen.
- Diese Datei `AUFTRAG.md` löschen.
- **Den Stand auf `main` bringen**, nach Rückfrage bei Tobi.

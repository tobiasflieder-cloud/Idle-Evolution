# Bauauftrag v0.67.0: Genom-Strang, Meilensteine, Replikation

Ausgangsstand ist `main` (v0.66.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, danach die **Punkte 271, 272 und 273** in `FEEDBACK.md`. Dort stehen Begründung, Biologie und alle Entscheidungen von Tobi.

## Hintergrund
Tobi ist jetzt Eukaryot. Ihn stört, dass sich die Läufe zu ähnlich anfühlen und nur durch mehr DNA besser werden. Die Genomgröße wirkt stark, man sieht sie aber kaum. Der Genom-Strang soll den Fortschritt über mehrere Läufe sichtbar machen, und Meilensteine auf dem Strang sollen etwa alle 2–3 Läufe etwas spürbar Neues freischalten.

Tobis Grundsätze: Kosten statt Sperren, keine Regler, keine vielen Entscheidungen, kein Lauf darf schlechter werden als der vorige.

## 1. Genom-Strang (Punkt 271)
- **Gleiche Wirkung, aber in Stufen:** Der Genom-Bonus (`genomeMult` in `core/tick/mults.ts`) gilt künftig je erreichtem **Genom-Abschnitt**. Ab einer Startgröße kommt mit jeder Verdopplung der Genomgröße ein Abschnitt dazu.
  - Der Bonus eines Abschnitts ist der heutige Formelwert an seiner Schwelle oder, falls das im Schnitt besser passt, an seinem Mittelpunkt. Wähle die Variante, bei der die Simulation praktisch gleich viel ergibt wie heute.
  - Die Stufen-Potenz und die Gene IS-Elemente, Spleißosom und Kohesin wirken unverändert weiter.
- **Neuer direkter DNA-Hebel:** Jeder erreichte Abschnitt gibt **+1 % DNA beim Wechsel, additiv**. Er steht als eigener Faktor „Genomgröße“ in der DNA-Aufschlüsselung.
- **Darstellung:** ein eigener Bereich im Evolution-Reiter mit einem waagerechten DNA-Doppelstrang.
  - Erreichte Abschnitte sind farbig, der nächste ist grau und hat einen Fortschrittsbalken: „noch X kbp bis Abschnitt n: ×… auf alles, +1 % DNA“.
  - Auf dem Handy waagerecht wischbar. Beim Öffnen springt die Ansicht zum aktuellen Abschnitt.
  - Kommen beim Wechsel neue Abschnitte dazu, leuchten sie kurz auf.
  - Bisher steht die Genomgröße nur als eine Zeile im Evolution-Reiter. Diese Zeile wird durch den Strang ersetzt oder verweist auf ihn.
- **Benannte Meilensteine:** Etwa jeder 5. Abschnitt ist ein Meilenstein mit Namen und kurzer Biologie dazu, wie Genome wachsen (siehe 2).
- **Biologie im Infotext:** Genome wachsen durch Genverdopplung, Transposons, horizontalen Gentransfer, Introns und Polyploidie. Ein größeres Genom bedeutet, dass bei jeder Teilung mehr DNA kopiert wird.

## 2. Meilensteine auf dem Strang (Punkt 272)
Jeder benannte Meilenstein schaltet etwas spürbar Neues frei, nicht nur eine größere Zahl. Umweltbedingungen gibt es **nicht**, Tobi hat sie gestrichen. Die Reihenfolge ist ein Vorschlag, die genaue Zuordnung zu den Abschnitten legst du fest:
- **Genduplikation:** Jeder Lauf startet mit einem Grundstock, z. B. 10 Membranen und 5 Ribosomen, passend zur Stufe. Der Anfang eines Laufs wird dadurch schneller.
- **Transposons:** Eine neue Auto-Funktion, z. B. Labor-Aufträge automatisch nachstellen. Wenn es die schon gibt, wähle eine andere sinnvolle Auto-Funktion.
- **Horizontaler Gentransfer:** ein zusätzlicher Labor-Platz für einen weiteren gleichzeitigen Auftrag.
- **Operons:** Gene eines Zweigs lassen sich im Paket kaufen, also „alle bezahlbaren Stufen dieses Zweigs“.
- **Neue Labor-Ausbauten:** Je weiterem Meilenstein kommen ein bis zwei neue Ausbauten dazu. Sie sind additiv, haben viele Stufen und werden mit den vorhandenen Cofaktoren bezahlt. Ausbauten mit zwei Cofaktoren kosten beide.
  - **Pyruvat-Dehydrogenase-Komplex** (NAD⁺ + CoA): +1 % ATP und Lipide je Stufe. Er verbindet Glykolyse und Fettsäuresynthese über Acetyl-CoA.
  - **Acyl-Carrier-Protein** (CoA): +1 % Lipide und Biomasse je Stufe. Es trägt die wachsende Fettsäure.
  - **Serin-Hydroxymethyltransferase** (PLP + Folat): +1 % Aminosäuren und Nukleotide je Stufe. Sie wandelt Serin in Glycin um und liefert dabei die C1-Einheit für die Nukleotidsynthese.
  - **Succinat-Dehydrogenase** (FAD + Häm): +1 % ATP und Enzyme je Stufe. Als Komplex II gehört sie zum Citratzyklus und zur Atmungskette.
  - **Myoglobin** (Häm): +1 % Kampf und ATP je Stufe. Es speichert Sauerstoff. Den Namen „Globine“ nicht verwenden, den gibt es schon als Gen und Struktur der Stufe 3.
  - Einen DNA-Ausbau im Labor gibt es nicht (Punkt 247). Die Namen dürfen nicht mit vorhandenen Ausbauten oder Genen kollidieren, prüfe das.
- **Verteilung:** Bei 1–2 Abschnitten je Wechsel soll etwa alle 2–3 Läufe ein Meilenstein kommen. Tobi hat schon eine große Genomgröße. Berechne seinen aktuellen Abschnitt aus der Summe seiner DNA-Gewinne, der Analyse-Ausgabe des Protokolls vom 26.12. oder aus `prestige.genome`. Lege die Meilensteine so, dass er beim Update ein bis zwei schon erreicht hat. Die bekommt er sofort und sieht sie in einer Meldung „Neu freigeschaltet“. Die übrigen liegen gleichmäßig vor ihm. Neue Spieler erreichen den ersten Meilenstein in Stufe 1 nach einigen Wechseln.
- **Meldung:** Wird ein Meilenstein beim Wechsel erreicht, erscheint ein kurzes Fenster mit Name, Biologie und Freischaltung.

## 3. „Replikation vorbereiten“ stärker (Punkt 273)
- `DNA_BOOST.replikation` in `core/data/progress.ts`: `add` 0,1 → **0,15**, `addLate` 0,05 → **0,075**, Knick weiter bei Stufe 10. Die Kosten bleiben unverändert.
- Der Infotext zeigt die neuen Werte.

## 4. Simulation
- Prüfe mit den Profilen `ziel`, `dna` und `viel` (`SIM_GENS=20` und mehr):
  - Der Genom-Strang in Stufen bringt im Ergebnis etwa dasselbe wie die bisherige Kurve. Gib die Abweichung an.
  - Die Tagesziele der Stufen bleiben erhalten, obwohl mit +1 % je Abschnitt und der stärkeren Replikation mehr DNA kommt. Passe dafür die Preise für Mitochondrium, Eukaryot und Zellverbund an. Tobi ist schon Eukaryot, dort darf sich also etwas ändern.
  - Meilensteine kommen etwa alle 2–3 Wechsel.
- Ersetze den neuen Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`.

## Abschluss
- Tests:
  - Schwellen der Abschnitte und Bonus je Abschnitt.
  - DNA-Faktor „Genomgröße“.
  - Meilensteine werden genau einmal freigeschaltet und bleiben über Generationen erhalten.
  - Grundstock beim Laufstart, zusätzlicher Labor-Platz, Paketkauf.
  - Neue Labor-Ausbauten mit zwei Cofaktoren.
  - Neue Werte der Replikation.
  - Alter Spielstand: Abschnitte und schon erreichte Meilensteine werden aus der vorhandenen Genomgröße berechnet.
- `npm run check` und `npm test` müssen grün sein.
- Version **0.67.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. Die Texte für „Was ist neu“ kurz und auf Deutsch.
- Punkte 271–273 mit ✅ nach `docs/archiv/erledigt.md` verschieben. `docs/design/umsetzung.md` und `docs/design/biosynthese.md` nachziehen.
- Lösche diese Datei `AUFTRAG.md`.
- Bring den Stand auf `main`, nach Rückfrage bei Tobi wie in `CLAUDE.md`.

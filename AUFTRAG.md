# Bauauftrag v0.77.0: Alte Stammbäume im Balancing, Spieldauer-Übersicht, Labor-Reihenfolge, ruhigere Anzeige

Ausgangsstand ist `main` (v0.76.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, dann die **Punkte 294–298** in `FEEDBACK.md`. Die Entwürfe zu 298 liegen in `docs/entwuerfe/cifi-*.png` (Quelle `cifi-ideen.html`). Symbole und Zahlen darin sind Platzhalter, halte dich an `docs/design/optik.md`.

## 1. Alte Stammbäume realistisch mitrechnen (294, 295)
Tobi hat bisher alle früheren Stammbäume voll ausgebaut, **außer den Kampf-Genen**. Als Eukaryot könnte er jetzt sehr viele alte Kampf-Gene auf einmal kaufen. Er testet das gerade im Spiel und schickt danach ein Protokoll. Bau trotzdem schon diesen Teil:
- **Kaufregeln des Bots** in `sim.test.ts` vereinheitlichen und oben in der Datei sowie in `docs/design/balancing.md` dokumentieren: Welcher Anteil der DNA geht in alte Stammbäume, in welcher Reihenfolge, und wie werden Kampf-Gene getrennt behandelt? Heute gilt in Stufe 3 „alles Offene, billigstes zuerst“, in Stufe 2 mit Mitochondrium „alte Bäume bis 2 % der DNA“. Beim Start aus einem Zwischenstand (`SIM_SNAP_IN`) werden nur Gene der Stufe 3 gekauft.
- **Schalter** für die Simulation: `SIM_OLDCOMBAT=0` kauft keine Kampf-Gene alter Stammbäume (Tobis bisherige Spielweise), `=1` kauft alles (Standard). Beide Varianten müssen die Tagesziele halten:
  - Mit allen Kampf-Genen darf der Kampf der Stufe 3 nicht durchrauschen. Das Wimpertierchen kommt etwa nach einer Woche, das Mimivirus kurz bevor *csaA* bezahlbar ist (Punkt 282).
  - Ohne sie muss der Kampf schaffbar bleiben, höchstens etwas später.
- Passt eine der Varianten nicht, gleiche über die Wellenkurve der Stufe 3 aus oder dämpfe die Kampf-Gene alter Stufen in Stufe 3 leicht. Wähle die einfachere Lösung und begründe sie im Abschluss.
- Halte die Regel in `docs/design/balancing.md` fest: **Frühere Stammbäume werden in allen Profilen realistisch mitgerechnet.**

## 2. Übersicht über die Spieldauer (296)
- Oben im Evolution-Unterreiter **Chronik** kommt eine waagerechte Zeitleiste:
  - Für jede Stufe ein **kleines Zellbild** (Bakterium, Proto-Eukaryot, Eukaryot, Zellverbund) aus der Zellzeichnung.
  - Darunter die **Dauer** (Tage, Stunden) und die Zahl der Generationen.
  - Die laufende Stufe ist hervorgehoben, mit „seit …“. Noch nicht erreichte Stufen sind grau.
  - Darüber steht die **Gesamtspielzeit** seit Spielbeginn.
- Die Zeitpunkte der Stufenwechsel und den Spielbeginn speichern: neues Feld im Spielstand, Standardwert in `state.ts`. Für alte Spielstände aus vorhandenen Daten zurückrechnen (Chronik, Generationen, Spielbeginn), soweit das geht. Sonst „unbekannt“ anzeigen.

## 3. Labor: Reihenfolge tauschen (297)
Reihenfolge im Labor: **Syntheseplätze** oben, darunter der **Synthese-Baum** (Ausbau und Wirkung), ganz unten die **Erfahrung der Synthesewege**.

## 4. Ruhigere Anzeige nach dem Vorbild CIFI (298, Teile 1, 2, 3, 4, 6 und 7)
Teil 5 (Kopfleiste je Reiter) wird **nicht** gebaut. Die übrigen Teile gelten als Anzeige-Regeln überall. Trag sie auch in `docs/design/optik.md` ein.
1. **Eine große Zahl je Karte** (`cifi-1-grosse-zahl.png`): Beschriftungen klein und grau, die Wirkung mittel, nur der wichtigste Wert groß, meist der Preis im Kauffeld. Gilt für Kacheln, Listen, Labor und Kampf.
2. **Ein Kauf-Feld je Gruppe** (`cifi-2-gruppe.png`): Zusammengehörige Ausbauten stehen in einem Rahmen mit Überschrift, rechts ein großes Kauf-Feld „Alle +1“ mit dem Gesamtpreis. Einzeln kauft man durch Tippen auf eine Zeile, die Info öffnet ein langer Druck. Zuerst für **Merkmale** und **Kampf-Enzyme**. Prüfe, ob es auch für die Labor-Ausbauten je Cofaktor passt.
3. **Feste Spalten** (`cifi-3-spalten.png`): Werte stehen rechtsbündig in einer Spalte, mit gleich breiten Ziffern (`font-variant-numeric: tabular-nums`). Das Piktogramm der Ressource steht direkt am Wert, und **die Farbe des Werts ist die Farbe der Ressource**.
4. **Stufe als Marke** (`cifi-4-stufe-marke.png`): Die Stufe steht als Marke, z. B. „82 / 100“ bis zum nächsten Meilenstein oder Knick, mit einem kleinen Balken und klein dem nächsten Ziel („nächster ×1,2 bei 100“). Sie steht nicht mehr im Fließtext.
6. **„Alle +1“ und Sortierung oben** (`cifi-6-alle-oben.png`): In langen Listen stehen „Alle +1“ mit einem Satz Erklärung und eine Sortierung (nach Kosten oder Standard) **oben**. Das betrifft die Upgrade-Tabelle („Alle bezahlbaren +1“, „Nur Ertrag +1“), die Merkmale und das Labor. Die Sortierung wird gespeichert.
7. **Zahlenformat** (`core/num.ts`, `fmt`):
   - **Bis T** gibt es Kürzel: k · M · G · T.
   - **Darüber** bleibt die **e-Schreibweise**. Tobi will keine Qa, Qi usw., weil keiner weiß, was größer ist.
   - **Überall drei gültige Stellen**, auch in der e-Schreibweise („2,70e16“, „780 T“, „93,2 kg“).
   - **Ein Leerzeichen vor der Einheit** („5,10e19 U“, „+113 g/s“).
   - Die Schreibweise ist in Kopfleiste, Kacheln, Tabellen, Kampf und Labor gleich.
   - Passe die Tests für die Formatierung an.

## Abschluss
- **Tests:**
  - Schalter `SIM_OLDCOMBAT`
  - Zeitpunkte der Stufenwechsel, auch die Rückrechnung für alte Spielstände
  - Zahlenformat
  - Gruppen-Kauf „Alle +1“
- `npm run check` und `npm test` müssen grün sein.
- **Simulation** mit den Profilen `ziel`, `dna` und `viel`, jeweils mit `SIM_OLDCOMBAT=0` und `=1`: Boss-Tage der Stufe 3 und Tagesziele. Ersetze den Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`.
- Prüfe die Darstellung auf 360 und 412 px Breite.
- Version **0.77.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`.
- Punkte 295–298 mit ✅ nach `docs/archiv/erledigt.md` verschieben. **Punkt 294 bleibt offen**, bis Tobis Protokoll aus dem Kampf-Test ausgewertet ist; trag dort das Ergebnis der Simulation ein. `docs/design/optik.md` und `docs/design/balancing.md` nachziehen.
- Lösche `AUFTRAG.md`.
- **Bring den Stand auf `main`**, nach Rückfrage bei Tobi.

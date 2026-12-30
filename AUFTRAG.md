# Bauauftrag v0.76.0: Sparsamkeit, Maternale Enzyme, Kampf ohne Doppelungen, Meilensteine bis 1000, ruhige Labor-Liste

Ausgangsstand ist `main` (v0.75.1). Lies `CLAUDE.md`, `GAME_DESIGN.md` und in `FEEDBACK.md` die **Punkte 290, 291, 292 und 293**. Die Entwürfe liegen in `docs/entwuerfe/`. Die Symbole und Zahlen darin sind Platzhalter: Nimm die vorhandenen Piktogramme und halte dich an `docs/design/optik.md`.

## 1. Sparsamkeit: echte Wirkung zeigen (290a)
- Zeige im Info-Fenster jeder Spar-Stufe, also beim langen Druck in der Upgrade-Tabelle und in der Info zur Struktur, was die **nächste Stufe am gesamten ATP-Bedarf** ändert, z. B. „nächste Stufe: −1,8 % ATP-Bedarf gesamt (249 % → 245 %)“.
- Rechne dafür mit der echten Vorschau (`impactOf` bzw. `energyBudget`), mit Arbeits- und Erhaltungsbedarf (`cellSize`, Punkt 279).
- Die Stärke der Sparsamkeit bleibt, wie sie ist.

## 2. Gen „Maternale Enzyme“ (290b, Stammbaum Stufe 3)
- **Biologie für den Infotext:** Bei der Teilung erbt die Tochterzelle Zytoplasma mit fertigen Enzymen und mRNAs der Mutterzelle (zytoplasmatische Vererbung).
- **Wirkung:** Jede Stufe lässt jeden Lauf mit **+2 Stufen in allen Stoffwechsel-Upgrades** starten, die Amylase eingeschlossen. Pro Upgrade höchstens bis zu seiner Knickstufe (Punkt 269). Vorschlag: 5 Stufen.
- Die Start-Stufen gelten als gekauft. Sie zählen in die Preisberechnung wie bisher, auch so wie der Grundstock aus der Genduplikation.
- Ordne das Gen in den Stammbaum 3 ein, ohne Generations-Tor. Der DNA-Preis bestimmt den Zeitpunkt.

## 3. Kampf-Reiter ohne Doppelungen (291)
Entwurf: `docs/entwuerfe/kampf-kompakt.png` (Quelle `kampf-kompakt.html`).
- **Fester Kopf, alles nur einmal:**
  - Die aktuelle Welle mit dem Vergleich **„Du gegen Welle n“** (nicht gegen den Boss) und das Ergebnis, z. B. „Sieg sicher · ×12,7“.
  - In einer kleinen Zeile die Prognose: „aufgelöst in 26 s · halten 63 s“ und der Schaden.
  - Der **wartende Boss als eine Zeile** mit Name, Stärke und Verhältnis („×1,7 stärker“) und dem Knopf „Kampf“.
  - Die **Beute als Marken.** Tippen auf Fremdgene öffnet den Abbau-Schalter, Tippen auf Beutereste die Umwandlung in Nukleotide, beides als kleines Fenster.
- **Diese Teile fallen aus dem Unterreiter weg:** Boss-Karte, Prognose-Karte, Karten für Beutereste und Fremdgene. Fremdgene und Beutereste haben zusätzlich einen Platz im Unterreiter „Fressen“, falls das dort besser passt.
- **Kampfbild:** Es erscheint nur noch auf Wunsch. Tippen auf den Kopf blendet es ein oder aus, die Einstellung bleibt gespeichert, Standard ist aus. Der Hinweis „Jede Welle: +0,5 % DNA … jetzt +7 %“ steht klein im Kopf oder im Info-Fenster.
- **Empfehlung** (Angriff oder Verteidigung) nur noch als Marke am empfohlenen Merkmal. Der Text „Angriff bringt mehr …“ kommt ins Info-Fenster.
- **Merkmale als kurze Zeilen:** Name, Stufe und Wirkung in einer kleinen Zeile, Kauf-Knopf mit Preis rechts. Die Jägerzellen stehen als erste Zeile mit Mengenwahl, „Alle Merkmale +1“ als letzte Zeile. Enzyme, Fressen und Symbionten bekommen dasselbe ruhige Zeilenformat.
- Prüfe die Darstellung auf 360 und 412 px. Ziel: Der Merkmale-Reiter lässt sich auf dem Handy ohne oder fast ohne Scrollen bedienen.

## 4. Meilensteine bis 1000 (292)
- In `core/milestones.ts` reichen Zytoplasma, Membran, Ribosomen und Geißel bis 1000: 11 Stufen, große Boosts bei 100, 500 und 1000.
- **Diese Ketten nach demselben Muster bis 1000 verlängern:** Chaperone (bisher 100), Golgi (100), Lysosomen (100), glattes ER (100), Fettsäure-Transporter (100), Globine (250). Große Boosts bei 500 und 1000, dazwischen kleinere, jeweils mit Name und kurzer, stimmiger Biologie.
- Plasmid und Nukleoid (Stufe 1, kleine Zahlen) bleiben, wie sie sind.
- Prüfe in der Simulation, dass nichts durchrauscht.

## 5. Labor-Liste „Wirkung“ ruhig (293, Entwurf A)
Entwurf: `docs/entwuerfe/labor-a-liste.png` (Quelle `labor-entwuerfe.html`).
- **Je Ausbau:** Piktogramm des Cofaktors, Name in **einer** Zeile mit kleiner Stufe dahinter (zu lange Namen sinnvoll kürzen, nicht umbrechen), darunter **eine** Zeile Wirkung.
- **Wirkung:** die **Gesamtwirkung**, z. B. „Biomasse ×1,64“, und klein der Zuwachs je Stufe („+0,7 %“). Nicht mehr „30,3 g/s → 30,5 g/s“. Hinweise auf Meilensteine („Stufe 50: ×1,2“) ins Info-Fenster.
- **Kauf-Knopf:** feste Breite, Preis mit Piktogramm, grün wenn bezahlbar, grau wenn nicht.
- **Info:** Tippen auf den Namen öffnet sie. Kein ⓘ-Knopf, kein farbiger Balken links.
- Das gilt für alle Labor-Listen, also für Ausbau und Wirkung.

## Abschluss
- **Tests:**
  - Vorschau der Sparsamkeit
  - Maternale Enzyme: Start-Stufen, Grenze an der Knickstufe
  - neue Meilensteine
  - Kampf-Kopf vergleicht mit der aktuellen Welle
- `npm run check` und `npm test` sind grün.
- **Simulation:** kurz prüfen, dass die Tagesziele bleiben (Maternale Enzyme, Meilensteine). Den Stand in `docs/design/balancing.md` ersetzen, den alten nach `docs/archiv/balancing-verlauf.md` verschieben.
- Version **0.76.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`.
- Punkte 290–293 mit ✅ nach `docs/archiv/erledigt.md` verschieben. `docs/design/optik.md`, `docs/design/eukaryot.md` und `docs/design/biosynthese.md` nachziehen.
- `AUFTRAG.md` löschen.
- **Den Stand auf `main` bringen**, nach Rückfrage bei Tobi.

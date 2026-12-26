# Bauauftrag v0.71.0: Zellverbund, Schritt 3 von 3 (Kampf, Abwehr, Erbgut, Balancing, Freigabe)

Ausgangsstand ist `main` (v0.70.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, danach `docs/design/zellverbund.md` vollständig. Wichtig sind dort die entschiedenen Abschnitte und beide Umsetzungs-Abschnitte (v0.69.0, v0.70.0), vor allem die Listen „Für das Balancing in Schritt 3“. Schau dir außerdem `docs/design/balancing.md` an.

**Hinweis zu den Zweigen:** v0.70.0 wurde auf `claude/amazing-brahmagupta-o8it8t` gebaut und nicht nach `main` gebracht. Ich habe `main` inzwischen darauf vorgespult. Bring den Stand diesmal am Ende nach `main` (Rückfrage bei Tobi wie in `CLAUDE.md`). Jeder Push veröffentlicht, und ein späterer Push von einem älteren Stand würde das Spiel zurücksetzen.

## 1. Kampf im Verbund (entschieden, Variante A)
- **Schutzzellen** sind der sechste Zelltyp (bisher „kommt bald“) und die **neuen Jägerzellen**:
  - Die Anzahl wächst durch Zellteilung und kostet Biomasse.
  - Die Stärke wächst über die Typ-Stufe und kostet cAMP.
  - Merkmale (die eukaryotischen Entsprechungen von Geißel, Zellwand usw.) und Kampf-Enzyme wirken weiter obendrauf.
  - Der Kampf-Reiter bleibt. Kampf-Hinweis und Kopfzeile anpassen (Punkt 145/151/168).
  - Biologie für den Infotext: Die Sentinel-Zellen von *Dictyostelium* sammeln Bakterien und Gifte ein und werden von der Schnecke zurückgelassen.
- **Neue Wellen für Stufe 4** nach dem Muster von Stufe 3 (`wave(n, 4)`, eigener Offset und eigene Einstiegswellen). Die Stärke soll dort beginnen, wo man am Ende von Stufe 3 steht, damit es nicht wieder zu leicht wird (siehe Punkt 274f).
- **Gegnertypen**, freigeschaltet über die Lebensräume (Feld `foe` aus v0.70.0):

| Gegner | Profil | ab |
|---|---|---|
| **Myxobakterien-Schwarm** | viele, schnell, wenig Lebenspunkte | Anfang |
| **Pilzhyphen** | sehr viele Lebenspunkte, langsam | Laubstreu |
| **Fadenwürmer** | großer Schaden | Waldboden |
| ***Pseudomonas*-Biofilm** | zäh, macht Giftschaden | Tierkot |

  Wenn ein Gegnertyp gerade nicht freigeschaltet ist, kommt ein anderer an seine Stelle. Jeder Typ bekommt einen Infotext mit Biologie.

- **Bosse** alle 5 Wellen:

| Welle | Boss | Biologie |
|---|---|---|
| 5–15 | *Bdellovibrio*, Wimpertierchen-Schwarm, *Vampirella* | dringt in Bakterien ein; Ciliaten im Verband; Amöbe, die Zellen anbohrt und aussaugt |
| 20 | **Zwischenboss *Myxococcus*-Fruchtkörper** | Porträt: `public/bosses/myxococcus.webp` |
| 25–35 | Schleimpilz-Rivale *Physarum*, nematodenfangender Pilz mit Fangschlingen | – |
| 40 | **Finale *Dictyostelium caveatum*** | frisst andere Verbünde von innen; Porträt: `public/bosses/dictyostelium-caveatum.webp` |

- **Keine neuen Endosymbionten** in dieser Stufe. Die vorhandenen wirken weiter.
- Ein Sieg über *D. caveatum* schaltet das nächste Ziel frei, „Schwarm“, aber nur als „kommt bald“. Die Stufe ist nicht spielbar, genau wie es *csaA* bisher war.

## 2. Stammbaum 4: Zweige Abwehr und Erbgut
Diese Gene ersetzen die restlichen verdeckten Plätze (`TREE4_SOON`):
- **Abwehr:**
  - **TirA** (Rezeptor der Sentinel-Zellen): mehr Kampfkraft der Schutzzellen
  - **DNA-Fallen** (extrazelluläre DNA-Netze): mehr Schaden
  - **tgrB/tgrC** (Verwandten-Erkennung gegen Betrüger-Zellen): mehr Lebenspunkte
- **Erbgut:**
  - **Kooperation**: zählend, +x % je Zelle im Verbund (Prinzip aus Punkt 188)
  - **Makrozyste** (sexueller Zyklus): mehr DNA beim Wechsel
- Zusätzliche kleine Gene nach dem Muster „pro X“ darfst du ergänzen, z. B. je Fruchtkörper im Lauf, je Lebensraum oder je Boss-Sieg. Biologie und Namen müssen passen.

## 3. Balancing der ganzen Stufe
Behebe die offenen Punkte aus den Umsetzungs-Abschnitten:
1. **Die DNA je Wechsel wächst kaum.** Mit den Erbgut-Genen und dem Kampf soll sie je Wechsel etwa ×2 wachsen, wie in den anderen Stufen.
2. **Die Zellzahl bleibt bei etwa 200 je Typ stehen**, auch über Generationen. Sorge dafür, dass sie über die Generationen spürbar wächst, z. B. über günstigere Zellteilung durch Gene, Lebensräume oder den Bonus aus „Kooperation“.
3. **Baumstumpf und Waldlichtung sind in neun Generationen nicht in Sicht.** Ziel ist, dass die Waldlichtung am Ende der Stufe erreichbar ist.
4. **Startzellen und Startfläche helfen der DNA kaum.** Prüfe, ob sie spürbarer werden sollen, z. B. mit weniger Dämpfung oder mit Startzellen, die nicht in die Preis-Zählung eingehen. Die Grundsätze bleiben: kein Lauf schlechter, keine Entscheidungen.
5. **Laubstreu und Waldboden kommen sehr schnell nacheinander.** Die Schwellen etwas auseinanderziehen.
6. **ATP ist kein Engpass (Auslastung etwa 0 %).** Energiezellen und der Puffer der Speicherzellen sollen eine Aufgabe haben. Dafür steigt der ATP-Bedarf im Verbund, z. B. über `STAGE4.atp` oder Kosten je Zelle (Biologie: Zellen in Bewegung und Signalgebung kosten Energie). Ziel ist eine Auslastung, die zeitweise über 100 % geht, wie in den anderen Stufen.
7. **Die ersten Käufe nach dem Wechsel rauschen durch**, weil viel Genom-Bonus mitkommt. Die Preise am Anfang leicht anheben.
8. **Kampf:** Das Wellen-Tempo der ersten Verbund-Generation soll ähnlich sein wie bei den ersten Generationen der früheren Stufen. Welle 20 ist eine spürbare Hürde, *D. caveatum* das Ziel gegen Ende der Stufe.

**Gesamtdauer:** Vom Eintritt bis zum Sieg über *D. caveatum* sollen im Ziel-Profil etwa **3–4 Wochen** vergehen, mit Generationen von etwa einem Tag, später auch länger. Dafür auch den Preis von *csaA* prüfen (heute 300 T DNA), damit der Eintritt nach dem Mimivirus gut erreichbar ist. Simuliere mit `SIM_PROFILE=ziel`, `dna` und `viel` und mit `SIM_VERBUND=1`. Lass auch die ganze Strecke von Stufe 3 in Stufe 4 laufen, wenn möglich.

Ersetze den Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`. Nimm das Tagesziel der Stufe 4 dort auf.

## 4. Freigabe
- Wenn 1–3 fertig sind und die Simulation passt: **`soon: true` bei *csaA* entfernen.** Die Stufe ist damit nach dem Mimivirus spielbar.
- Im Generations-Reiter steht in Stufe 3 nach dem Mimivirus „Zellverbund“ als nächster großer Schritt, nicht mehr „bald“.
- Prüfe den Willkommens-Bildschirm. Alles, was dort „kommt bald“ hieß, ist jetzt da.

## Abschluss
- Tests:
  - Schutzzellen kämpfen.
  - Die Wellen der Stufe 4 haben die richtigen Gegnertypen je Lebensraum.
  - Bosse kommen an ihren Wellen, *D. caveatum* schaltet „Schwarm (kommt bald)“ frei.
  - Die Gene von Abwehr und Erbgut wirken.
  - *csaA* ist nach dem Mimivirus kaufbar.
  - Ein alter Spielstand in Stufe 3 lädt und kann wechseln.
- `npm run check` und `npm test` sind grün.
- Version **0.71.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. „Was ist neu“: Der Zellverbund ist fertig und nach dem Mimivirus erreichbar. Kurz die Neuerungen nennen.
- Ergänze `docs/design/zellverbund.md` um „Umsetzung (v0.71.0, Schritt 3 von 3)“. In `CLAUDE.md` die Zeile „Zellverbund (Planung; …)“ anpassen. `GAME_DESIGN.md` und den Fahrplan nachziehen.
- Lösche diese Datei `AUFTRAG.md`.
- Den Stand auf `main` bringen, nach Rückfrage bei Tobi.

# Balancing

Ziele und aktueller Stand. Frühere Stände: `docs/archiv/balancing-verlauf.md`.

## Balancing-Ziele
Messlatte für alle Zahlen. Tobi legt fest, wie es sich anfühlen soll; Claude Code stellt die Werte so ein, dass die Bot-Simulation (`npm run sim`) diese Ziele trifft. Danach testet Tobi und gibt Rückmeldung („zäh“ / „zu schnell“). Die Werte sind Startwerte und dürfen angepasst werden.

**Neue Ziele (Tobi, 15.12.; gelten vor allen älteren Angaben unten und in den Feedback-Punkten)**
Das Spiel soll deutlich länger tragen. Zeiten sind **Kalendertage** (echte Zeit inklusive Offline-Phasen und Nächte), nicht reine Spielzeit.
- **Generationsdauer:** die ersten Generationen etwa **12–24 h**, spätere gerne **mehrere Tage**. Die alten Angaben „erste Generation 1–2 h, spätere deutlich schneller“ und „4–14 h je Generation“ (Punkt 192) gelten nicht mehr.
- **Stufen nach Kalenderzeit:** **Proto-Eukaryot nach 10–14 Tagen** (Asgard/Kernhülle weiter etwa Generation 11–13; das passt zu Generationen um einen Tag), **Eukaryot nach 21–28 Tagen** (Proto-Eukaryoten-Phase also etwa 1,5–2 Wochen, mit längeren Generationen entsprechend weniger Generationen als bisher). Eukaryot bleibt lang.
- **Zellverbund (Tobi, 26.12.):** vom Eintritt bis zum Sieg über *D. caveatum* etwa **3–4 Wochen** im Ziel-Profil, Generationen etwa ein Tag, später auch länger; ATP-Auslastung zeitweise über 100 %, die Waldlichtung am Ende der Stufe erreichbar.
- **DNA je Wechsel:** bleibt Balancing-Frage; Richtwert weiter etwa ×2–4 (Punkt 171). Wichtig ist der Reiz: **Jeder Wechsel soll etwas freischalten oder kaufbar machen, wodurch die Zahlen merklich steigen** (neues Gen, Stammbaum-Knoten, spürbarer Sprung in der nächsten Generation).
- **Replikationszyklen (Punkt 195):** erster nach 10 min, +32 % Wartezeit je Zyklus → nach 24 h höchstens 13 Zyklen. Seit v0.63.0 (Punkt 263) bringt Zyklus n +(10 + n) %: nach 24 h ×3,2, nach 48 h etwa ×4. Sie sind der Takt, an dem sich die Generationsdauer orientiert.
- **Kauftempo:** wie bisher (Kauf alle 2–5 min aktiv) ist ok, **darf auch etwas seltener** sein (etwa alle 3–8 min). „Etwas Neues alle 15–30 min“ bezieht sich auf aktive Spielzeit.
- **Weiter gültig:** keine langen Phasen aktiv ohne Kauf, jedes Upgrade spürbar, weiche Wand am Ende einer Generation, Rückkehr nach einer Pause mit einigen sinnvollen Käufen, Bosse halten spürbar auf.
- **Spielweise (Simulation, Ziel-Profil; Punkt 213):** etwa **1 h aktiv pro Tag**, verteilt auf **6 Besuche à 10 min**; dazwischen und nachts offline. Darauf beziehen sich alle Tagesziele. Das **Vielspieler-Profil** (40 Kurzbesuche à 1,75 min, ~70 min/Tag, wie Tobis Protokoll 13.–17.12.) ist nur Gegenprobe: keine Wand, kein Durchrauschen, darf schneller sein. Schalter siehe „Balancing-Stand v0.50.0“.
- **Offline-Grenze: Start bei 12 h** statt 8 h (`PRESTIGE.offlineBaseHours` 12, weiter +4 h je *spo0A*), damit eine Nacht durchläuft.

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


## Aktueller Balancing-Stand

- **Balancing-Stand v0.71.0 (Zellverbund; Profile `ziel`, `dna`, `viel`, je 43–46 Generationen ab Spielstart):** In Stufe 1 bis 3 ist außer dem Preis von *csaA* nichts verändert; Einzelheiten dazu beim Stand v0.68.0 in `docs/archiv/balancing-verlauf.md`.
  - **Tagesziele (Kalendertag ab Spielstart):**

    | | Proto-Eukaryot | Eukaryot | Mimivirus besiegt | Zellverbund | *D. caveatum* besiegt | Eintritt → Sieg |
    |---|---|---|---|---|---|---|
    | Ziel-Profil | 12,1 | 22,0 | 23,3 | 43,6 | 64,0 | **20,4 Tage** ✔ |
    | DNA zuerst | 12,1 | 23,0 | 23,6 | 43,0 | 64,0 | **21,0 Tage** ✔ |
    | Vielspieler | 10,5 | 19,5 | 20,0 | 37,5 | 58,0 | **20,5 Tage** ✔ |

    Das ist die untere Kante des Ziels (3–4 Wochen). Wer später mit mehr DNA und mehr Genen eintritt, ist etwas schneller (Start aus Generation 33: gut 17 Tage).
  - **Wege im Verbund (Ziel-Profil, Tage nach dem Eintritt):** Laubstreu 0,4 · Welle 15 nach 6 · Myxococcus 13 · Waldboden 13 · Tierkot 17 · Baumstumpf 19 · *D. caveatum* 20 · Waldlichtung 21.
  - **Preis von *csaA*: 150 T (vorher 300 T).** Der Eintritt kommt einen Wechsel früher, *D. caveatum* fällt trotzdem fast am selben Tag. **Zu beobachten:** Zwischen Mimivirus und Eintritt liegen 18–20 Tage. Das liegt an der DNA der Stufe 3 (×1,0–2,5 je Wechsel), nicht am Preis: Auch 100 T brächten keinen früheren Wechsel.
  - **DNA je Wechsel im Verbund (Ziel-Profil, Billionen):** 325 · 406 · 759 · 850 · 1.780 · 4.170 · 7.590 · 62.800 · 228.000 · 920.000 · 3,0 Mio. · 7,4 Mio. (Sieg); im Schnitt ×2,5 je Wechsel. Erste sieben Generationen ×1,1–2,3, dann ein Durchbruch (×8, sobald Welle 25 fällt), danach ×2,4–4,8. Mit den doppelten Genpreisen (`G4` 1e13) stand die DNA fünf Generationen lang fast still.
  - **Dauer der Generationen (Ziel-Profil):** in den ersten acht 48–59 h, danach 14–32 h. **Nicht getroffen:** Gewünscht war es andersherum (erst etwa ein Tag, später länger). Der Bot wartet, solange die DNA in 12 h noch um 25 % steigt; am Anfang der Stufe tut sie das lange.
  - **Kampf (Ziel-Profil):** erste Generation Welle 5 nach 9 s, Welle 10 nach 1,5 min, Ende bei 14. Myxococcus fällt in der sechsten Generation, *D. caveatum* in der zwölften.
  - **Zellen je Typ (Fresszellen, Ende der Generation 1–16):** 117 · 136 · 142 · 144 · 147 · 149 · 159 · 183 · 202 · 273 · 316 · 374 · 427 · 450 · 460 · 481 (vorher gleichbleibend um 200). Startzellen 58 → 804, Startfläche 0,4 cm² → 70 dm².
  - **ATP-Auslastung (Median, Anteil über 100 %):** Ziel 43 %, 13 % · DNA 43 %, 10 % · Vielspieler 46 %, 10 % (vorher rund 0 %). Knapp am Anfang (offline 90 %-Quantil 545 % in der ersten, 179 % in der fünften Generation), locker nach dem Finale.

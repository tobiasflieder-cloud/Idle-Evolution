# Balancing

Ziele und aktueller Stand. Frühere Stände: `docs/archiv/balancing-verlauf.md`.

## Balancing-Ziele
Messlatte für alle Zahlen. Tobi legt fest, wie es sich anfühlen soll; Claude Code stellt die Werte so ein, dass die Bot-Simulation (`npm run sim`) diese Ziele trifft. Danach testet Tobi und gibt Rückmeldung („zäh“ / „zu schnell“). Die Werte sind Startwerte und dürfen angepasst werden.

**Neue Ziele (Tobi, 15.12.; gelten vor allen älteren Angaben unten und in den Feedback-Punkten)**
Das Spiel soll deutlich länger tragen. Zeiten sind **Kalendertage** (echte Zeit inklusive Offline-Phasen und Nächte), nicht reine Spielzeit.
- **Generationsdauer:** die ersten Generationen etwa **12–24 h**, spätere gerne **mehrere Tage**. Die alten Angaben „erste Generation 1–2 h, spätere deutlich schneller“ und „4–14 h je Generation“ (Punkt 192) gelten nicht mehr.
- **Stufen nach Kalenderzeit:** **Proto-Eukaryot nach 10–14 Tagen** (Asgard/Kernhülle weiter etwa Generation 11–13; das passt zu Generationen um einen Tag), **Eukaryot nach 21–28 Tagen** (Proto-Eukaryoten-Phase also etwa 1,5–2 Wochen, mit längeren Generationen entsprechend weniger Generationen als bisher). Eukaryot bleibt lang.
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

- **Balancing-Stand v0.68.0 (Punkte 275–278; Profile `ziel`, `dna`, `viel`, je 32 Generationen ab Spielstart):** Energie-Hebel angeglichen, Sparsamkeit mit Knick. Genom-Strang und Meilensteine wie in v0.67.0 (`docs/archiv/balancing-verlauf.md`).
  - **Zuwachs je Verdopplung der Kosten** (ln Faktor ÷ ln Preisverhältnis): Affinität 0,32, mit dem Mitochondrium 0,28 (vorher 0,35) · Bindeproteine 0,23 (0,14) · Cristae 0,25 (0,11) · Amylase 0,23 (0,10, gilt für das Stärke-Angebot; die Aufnahme wächst nur mit dem Logarithmus davon).
  - **Tagesziele (v0.67.0 → v0.68.0):**

    | | Asgard | Proto-Eukaryot | Mitochondrium | Eukaryot |
    |---|---|---|---|---|
    | Ziel-Profil | 6,5 → 6,3 | 12,0 → **12,1** ✔ | 13,6 → 13,0 | 22,1 → **22,0** ✔ |
    | DNA zuerst | 6,5 → 6,3 | 12,0 → **12,1** ✔ | 12,6 → 13,6 | 22,0 → **24,0** ✔ |
    | Vielspieler | 6,1 → 6,2 | 11,5 → **10,5** ✔ | 12,5 → 11,5 | 19,5 → 19,5 |

    Mit der Kernhülle zu 20 M kam der Proto-Eukaryot schon an Tag 10,0 (ein Lauf weniger), darum 25 M. Beim Vielspieler bringen einzelne frühe Läufe weniger DNA als vorher (Generation 1–9), der Proto-Eukaryot kommt trotzdem früher.
  - **Energie-Empfehlung, Anteil je Hebel (v0.67.0 → v0.68.0):**

    | | Affinität | Cristae | Bindeproteine | Amylase | Rest |
    |---|---|---|---|---|---|
    | Stufe 2, Ziel-Profil | 88 → 57 % | 3 → 31 % | – | 4 → 6 % | 6 → 5 % |
    | Stufe 3, Ziel-Profil | 87 → 64 % | 1 → 12 % | 7 → 20 % | 0 → 1 % | 3 → 2 % |
    | Stufe 2, DNA zuerst | 95 → 59 % | 3 → 34 % | – | 0 → 2 % | 1 → 6 % |
    | Stufe 3, DNA zuerst | 86 → 56 % | 2 → 16 % | 8 → 25 % | 0 → 1 % | 3 → 3 % |
    | Stufe 2, Vielspieler | 96 → 70 % | 1 → 27 % | – | 1 → 2 % | 1 → 1 % |
    | Stufe 3, Vielspieler | 92 → 80 % | 1 → 10 % | 4 → 8 % | 0 → 0 % | 3 → 2 % |

  - **Energiemangel (Auslastung über 100 %) in den ersten 2 h, ganze Zeit:** Stufe 1: Ziel und DNA 17 → 7 %, Vielspieler 20 → 23 %. Stufe 2: Ziel 40 → 43 %, DNA 54 → 34 %, Vielspieler 24 → 28 %. Stufe 3: 0 → 0–1 %.
  - **Schwankung in Stufe 2 (Punkt 262), offline 90 %-Quantil der Auslastung:** Ziel 270 → 122 %, DNA 375 → 78 %, Vielspieler 205 → 79 %.
  - **ATP-Auslastung, Median (Ziel-Profil):** Stufe 1 89 → 59 %, Stufe 2 21 → 4 %, Stufe 3 3 → 0 %. **Nicht erreicht:** In Stufe 3 ist Energie für den Bot kein Engpass, schon vor v0.68.0. Auch ein elfmal so hoher Bedarf (4.000) ändert den Median nicht, weil alle Hebel als Faktoren wirken und der Bedarf langsamer wächst. Ein fester Faktor trifft nur den Start eines Laufs.
  - **Endosymbionten (Punkt 277):** Welle 15, 20 und 35 fallen in allen drei Profilen in jeder Eukaryot-Generation (Ziel und DNA 14 von 14, Vielspieler 12 von 12). In der ersten: Welle 15 nach 3–24 min, Welle 20 nach 8 min bis 2 h 45 min, Welle 35 nach 48 min bis 5 h 30 min; ab der vierten Generation alle drei meist in den ersten Minuten. Keine Anpassung.

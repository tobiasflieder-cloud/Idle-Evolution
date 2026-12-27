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

- **Balancing-Stand v0.74.0 (Aminosäuren im Eukaryoten, Punkt 286; Profile `ziel`, `dna`, `viel`):** Drei durchgehende Läufe über 45 Generationen, verglichen mit denselben Läufen auf v0.73.0. Stufe 1 ist unverändert.
  - **Zeit mit Aminosäure-Mangel (Anteil der aktiven Zeit, `riboLimit` = `amino`; in Klammern v0.73.0):**

    | | Eukaryot, ganzer Lauf | Eukaryot, zweite Hälfte | Zellverbund, ganzer Lauf | Zellverbund, zweite Hälfte |
    |---|---|---|---|---|
    | **Ziel-Profil** | **19 %** (99 %) | **16 %** (100 %) | 43 % (56 %) | 43 % (52 %) |
    | **DNA zuerst** | **15 %** (100 %) | **14 %** (100 %) | 49 % (58 %) | 49 % (55 %) |
    | **Vielspieler** | **14 %** (100 %) | **10 %** (100 %) | 72 % (90 %) | 76 % (88 %) |

    Ziel unter 50 % ✔ im Eukaryoten. Die Verdauungs-Beute aus v0.73.0 allein half nicht. Deckung (Bildung ÷ Leistung der Ribosomen) im Median meist 0,9–1,1 statt 0,01–0,02 (ab *Genomduplikation* vorher 0,6–0,75).
  - **Ausnahme erste Generation als Eukaryot:** 56–74 % der Zeit, zweite Hälfte 75–100 %. Der Mangel ist dort aber mild (Deckung im Median 0,85–0,88), ab der zweiten Generation 0–38 %.
  - **Zellverbund, zu beobachten:** In den ersten 7–8 Generationen fehlen weiter meist Aminosäuren (Deckung 0,6–1,0 statt 0,02). Dort endet der Zytoplasma-Ertrag bis Welle 25 bei Stufe 19 (Tor), die Bildung kann also kaum wachsen. Danach ist der Mangel fast weg.
  - **Proteine:** Rate je Generation im Eukaryoten am Ende im Ziel- und DNA-Profil meist ×0,7–1,6 gegenüber v0.73.0 (einmal ×2,9), kein Überlauf. Autophagie ×1,25; mit ×1,5 stieg die Rate auf etwa das 1,7-Fache, mit ×2 auf das 2,7- bis 4,4-Fache.
  - **Tagesziele (Kalendertag ab Spielstart, in Klammern v0.73.0):**

    | | Eukaryot | Wimpertierchen | Mimivirus besiegt | Zellverbund | *D. caveatum* besiegt | Dauer Eukaryot | Dauer Verbund |
    |---|---|---|---|---|---|---|---|
    | **Ziel-Profil** | 22,0 (22,0) | 29,0 (28,0) | 39,0 (38,0) | 41,0 (40,0) | 62,1 (61,1) | 19,0 (18,0) | **21,1** ✔ (21,1) |
    | **DNA zuerst** | 23,0 (23,0) | 27,0 (26,3) | 37,5 (37,6) | 39,6 (38,3) | 59,2 (63,5) | 16,6 (15,3) | 19,6 (25,2) |
    | **Vielspieler** | 19,1 (19,5) | 22,5 (22,4) | 33,3 (32,3) | 34,0 (32,3) | 56,5 (58,2) | 14,9 (12,8) | 22,5 (25,9) |

    Verschiebungen von etwa einem Tag sind eine Generation Unterschied. Die Werte weichen vom Stand v0.73.0 im Archiv ab, weil dort ab dem Eukaryoten aus einem Lauf von v0.72.0 gerechnet wurde.
  - **ATP-Auslastung:** Eukaryot im Median 41 / 38 / 40 % (40 / 38 / 41 %), Ziel 30–60 % ✔. Zellverbund 35 / 34 / 46 % (35 / 38 / 58 %), über 100 % 9 / 9 / 16 % der Zeit (9 / 11 / 23 %).
  - **Stufe 2, nicht Teil des Auftrags:** Dort fehlen weiter fast immer Aminosäuren (83–96 % der Zeit). Der Bot kauft in Stufe 1 und 2 wie bisher, damit die Läufe vergleichbar bleiben.
  - **Aufgefallen:** Der Spezial-Pfad der Ribosomen (Proteine je Aminosäure) bringt im Eukaryoten nichts mehr, weil die Ausbeute schon vorher an der Grenze 5 : 1 liegt.

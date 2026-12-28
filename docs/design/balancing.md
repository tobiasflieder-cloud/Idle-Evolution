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

- **Balancing-Stand v0.75.0 (Dreiklang im Eukaryoten, Punkt 288; Profile `ziel`, `dna`, `viel`):** Drei Läufe vom Schritt zum Eukaryoten bis nach *D. caveatum* (21 Generationen), verglichen mit v0.74.0. Stufe 1 und 2 sind unverändert.
  - **Woher die Bausteine kommen (Mittel über die aktive Zeit, bei allen Profilen fast gleich):** Bis v0.74.0 kamen alle Aminosäuren aus dem Zytoplasma, ebenso alle Biomasse, im Verbund zusammen mit den Fresszellen.

    | | Eukaryot | Zellverbund |
    |---|---|---|
    | **Aminosäuren:** Zytoplasma | 61–63 % | 39–41 % |
    | Lysosomen | 23–24 % | 46–48 % |
    | Mitochondrium | 13–15 % | 13 % |
    | **Biomasse:** Zytoplasma | 92–95 % | 21–22 % |
    | Glattes ER | 5–8 % | 19–21 % |
    | Fresszellen | – | 57–60 % |

    Das glatte ER gibt es erst ab dem Gen Fettsäure-Synthase, in den letzten drei bis vier Eukaryot-Generationen. Dort liefert es 9–14 %. Im Verbund fällt sein Anteil von etwa 25 % auf wenige Prozent, weil die Fresszellen am Ende fast alles tragen.
  - **Zeit mit Aminosäure-Mangel (in Klammern v0.74.0):**

    | | Eukaryot, ganzer Lauf | Eukaryot, zweite Hälfte | Zellverbund, ganzer Lauf | Zellverbund, zweite Hälfte |
    |---|---|---|---|---|
    | **Ziel-Profil** | **13 %** (19 %) | **7 %** (16 %) | 45 % (43 %) | 49 % (43 %) |
    | **DNA zuerst** | **8 %** (15 %) | **0 %** (14 %) | 42 % (49 %) | 50 % (49 %) |
    | **Vielspieler** | **10 %** (14 %) | **3 %** (10 %) | 63 % (72 %) | 67 % (76 %) |

  - **Tagesziele (Kalendertag ab Spielstart, in Klammern v0.74.0):** Der Eintritt als Eukaryot ist gleich gesetzt.

    | | Eukaryot | Wimpertierchen | Mimivirus besiegt | Zellverbund | *D. caveatum* besiegt | Dauer Eukaryot | Dauer Verbund |
    |---|---|---|---|---|---|---|---|
    | **Ziel-Profil** | 22,0 | 28,5 (29,0) | 38,2 (39,0) | 39,2 (41,0) | 63,0 (62,1) | 17,2 (19,0) | **23,8** ✔ (21,1) |
    | **DNA zuerst** | 23,0 | 27,2 (27,0) | 37,0 (37,5) | 38,0 (39,6) | 61,2 (59,2) | 15,0 (16,6) | 23,2 (19,6) |
    | **Vielspieler** | 19,1 | 21,6 (22,5) | 30,7 (33,3) | 32,1 (34,0) | 54,4 (56,5) | 13,0 (14,9) | 22,3 (22,5) |

    Der Eukaryot geht knapp 2 Tage schneller, seine Preise bleiben mit Absicht gleich: Dort bremste der Dreiklang.
  - **Ausgleich im Zellverbund:** Preise für Biomasse ×3, für Proteine und Enzyme ×4 (`STAGE4.scale`). Ohne Ausgleich dauerte die Stufe nur 15–17 Tage.
  - **Proteine:** Rate am Ende einer Eukaryot-Generation, gleiche Generation wie in v0.74.0: am Anfang im Ziel-Profil weniger (×0,4–0,7 in Gen 20–21), danach in allen Profilen ×1,3–3. Letzte Generation des Eukaryoten gegen letzte Generation: ×8 / ×4 / ×6. Kampf-Upgrades scheitern beim Bot im Ziel-Profil weiter so oft an Proteinen wie vorher, sie laufen also nicht über.
  - **ATP-Auslastung:** Eukaryot im Median 41 / 40 / 42 % (41 / 38 / 40 %), Ziel 30–60 % ✔. Zellverbund 50 / 53 / 64 %, über 100 % 13 / 15 / 28 % der Zeit ✔ (Ziel: zeitweise über 100 %).

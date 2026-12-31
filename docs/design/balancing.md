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

**Frühere Stammbäume werden in allen Profilen realistisch mitgerechnet (Tobi, 31.12., Punkt 295).** Der Bot (`simShop.ts`) kauft nach jedem Wechsel in dieser Reihenfolge:
1. den Schritt zur nächsten Stufe, sobald er bezahlbar ist,
2. alte Stammbäume, das Billigste zuerst, jede Gen-Stufe für höchstens 5 % der DNA,
3. den eigenen Stammbaum: DNA-Gene früh, neue Knoten zuerst, dann die billigste Stufe. In Stufe 2 spart er auf den Eukaryoten, ab Stufe 3 auf den nächsten neuen Knoten.

`SIM_OLDCOMBAT=1` (Standard) kauft auch die alten Kampf-Gene, `SIM_OLDCOMBAT=0` lässt sie weg (Tobis bisherige Spielweise). **Beide Varianten müssen die Tagesziele halten:** Mit allen Kampf-Genen fällt das Wimpertierchen etwa nach einer Woche und das Mimivirus kurz bevor *csaA* bezahlbar ist. Ohne sie bleibt alles schaffbar und dauert höchstens etwas länger.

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

- **Balancing-Stand v0.77.0 (alte Stammbäume, Punkte 294 und 295; Profile `ziel`, `dna`, `viel`, je mit und ohne alte Kampf-Gene):** Sechs Läufe vom Schritt zum Eukaryoten bis nach *D. caveatum* (22 bzw. 25 Generationen). Stufe 1 und 2 sind unverändert.
  - **Befund:** Schaden- und LP-Gene multiplizieren sich, und die alten sind später billig. Mit voller Wirkung fiel das Wimpertierchen im Ziel-Profil mit ihnen nach 5, ohne sie nach 10 Tagen. *D. caveatum* fiel mit ihnen nach 21 Tagen im Verbund, ohne sie in 21 Generationen gar nicht.
  - **Lösung:** Ab Stufe 3 zählen die Schaden- und LP-Gene früherer Stammbäume im Kampf halb (`OLD_COMBAT`, Exponent 0,5: zwei Stufen wirken wie eine). Das gilt für *bacteriocin*, *mur*, *rpoH* (nur LP), Aktin, Tubulin und im Verbund auch Myosin II und Spektrin. Dafür ist der steile Abschnitt der Stufe 3 flacher (`STAGE3_WAVE.steep` 3 → 2,4) und der Verbund leichter (`STAGE4_WAVE.offset` 97 → 76). Die Wellenkurve allein reicht nicht: Sie verschiebt beide Spielweisen gleich, der Abstand bleibt.
  - **Tagesziele (Kalendertag ab Spielstart; 1 = mit alten Kampf-Genen, 0 = ohne):**

    | | Eukaryot | Wimpertierchen | Mimivirus besiegt | Zellverbund | *D. caveatum* besiegt | Dauer Eukaryot | Dauer Verbund |
    |---|---|---|---|---|---|---|---|
    | **Ziel-Profil, 1** | 22,0 | 27,3 | 37,2 | 38,0 | 60,0 | 16,0 | **22,0** ✔ |
    | **Ziel-Profil, 0** | 22,0 | 30,2 | 40,0 | 41,0 | 66,6 | 19,0 | **25,6** ✔ |
    | **DNA zuerst, 1** | 23,0 | 27,3 | 37,3 | 38,5 | 58,5 | 15,5 | 20,0 |
    | **DNA zuerst, 0** | 22,0 | 27,6 | 39,0 | 40,0 | 64,5 | 18,0 | 24,5 |
    | **Vielspieler, 1** | 18,5 | 23,6 | 32,8 | 34,5 | 52,5 | 16,0 | 18,0 |
    | **Vielspieler, 0** | 17,4 | 25,6 | 33,9 | 34,4 | 59,9 | 17,0 | 25,5 |

    Das Wimpertierchen fällt 4–8 Tage nach dem Schritt zum Eukaryoten, das Mimivirus einen halben bis knapp zwei Tage vor *csaA*. Ohne die alten Kampf-Gene dauert der Eukaryot 1–3 Tage und der Verbund 4–8 Tage länger, bleibt aber schaffbar.
  - **ATP-Auslastung (Median, Reihenfolge ziel / dna / viel):** Eukaryot mit 39 / 40 / 41 %, ohne 41 / 40 / 42 %. Verbund mit 50 / 53 / 52 %, ohne 34 / 29 / 45 %.
  - **Zeit mit Aminosäure-Mangel:** Eukaryot mit 17 / 17 / 9 %, ohne 19 / 15 / 25 %. Verbund mit 23 / 36 / 64 %, ohne 26 / 28 / 69 %. Beim Vielspieler im Verbund weiter hoch, beobachten.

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

- **Nachtrag v0.63.1 (Punkt 266, `SIM_GENS=20`):** Jede Welle +0,5 % DNA statt +2 % je Welle über dem Rekord, Kernhülle 8 M → 12 M DNA. Asgard / Proto-Eukaryot / Mitochondrium / Eukaryot: Ziel-Profil 8,3 / **13,6** / 15,1 / **23,3** ✔, Vielspieler 6,2 / 11,0 / 11,5 / 20,5 (9,5 Tage als Proto ✔). Mit +1 % je Welle kam der Proto-Eukaryot im Ziel-Profil an Tag 9,3. Zuwachs in Stunde 10–12 ÷ Schnitt mindestens 0,75. ATP-Median Stufe 1 / 2 / 3: 87 / 23 / 32 % und 86 / 18 / 36 %. Die übrigen Werte unten gelten für v0.63.0.
- **Balancing-Stand v0.63.0 (Punkte 263–265; `SIM_PROFILE=ziel SIM_GENS=21 npm run sim`, Vielspieler `SIM_PROFILE=viel`):** neue DNA-Quellen (steigende Zyklen, Wellen über dem Rekord, Membran, Reparatur), 12 Teil-Gene.
  - **Tagesziele:**

    | | Asgard | Proto-Eukaryot | Mitochondrium | Eukaryot | Tage als Proto |
    |---|---|---|---|---|---|
    | Ziel-Profil v0.62.0 | 10,0 | 13,1 | 15,0 | 24,0 | 10,9 |
    | **Ziel-Profil v0.63.0** | 8,2 | **14,0** ✔ | **15,5** | **25,6** ✔ | 11,6 |
    | Vielspieler v0.62.0 | 8,5 | 11,5 | 12,6 | 20,1 | 8,6 |
    | **Vielspieler v0.63.0** | 6,3 | 10,0 | 11,1 | 20,0 | **10,0** ✔ |

  - **Preise (gezeigte DNA):** Kernhülle 800 k → 8 M, Mitochondrium 1 M → 100 M, Eukaryot 1,5 Mrd. → 120 Mrd.; Stammbaum 3 ×50 (`GENE_SCALE` 1e-4 → 5e-3), damit er zur DNA beim Start als Eukaryot passt. Mit den alten Preisen kam der Proto-Eukaryot an Tag 8,6 und der Eukaryot an Tag 13,1 (Vielspieler 7,1 / 10,1).
  - **DNA je Wechsel:** ×2,4–3,1 in Stufe 2 (erste Proto-Generation ×4,6, Vielspieler ×7,0), auch der letzte Wechsel vor dem Eukaryoten noch ×2,4 (v0.62: ×1,4). Ausreißer: Generation 6 im Ziel-Profil ×13 (Vielspieler ×4,5).
  - **DNA im Lauf (Leitlinie Punkt 263):** Zuwachs je Stunde in Stunde 10–12 ÷ Schnitt der ersten 12 h: Ziel-Profil 0,83–4,7, Vielspieler 0,78–2,3 (Ziel mindestens ⅓ ✔).
  - **Weiterspielen gegen Wechseln** (selber Spielstand, 24 h am Stück ÷ zwei Läufe zu je rund 12 h, Summe der DNA): Ziel-Profil Gen. 4 / 9 / 13 / 17: 0,75 / 1,09 / 1,31 / 0,94; Vielspieler Gen. 9 / 14: 0,93 / 0,79. Im Mittel 0,97, also etwa gleich; in einzelnen Generationen bleibt Wechseln bis 25 % besser. 48 h bringen das 1,8- bis 3,3-Fache von 24 h: Lange Läufe wachsen etwa gleichmäßig weiter und laufen nicht davon. Darum bleibt es bei +(10 + n) % je Zyklus.
  - **Neue Investitionen:** Der Bot erreicht in Stufe 1 bei der Reparatur etwa so viele Stufen wie bei der Polymerase (19 gegen 22), in Stufe 2 Membran 15 und Reparatur 23 gegen Polymerase 17 und Replikation 19. Lipide gibt es erst ab dem Proto-Eukaryoten, die Membran also auch.
  - **ATP-Auslastung (Median aktiv):** Stufe 1 / 2 / 3: Ziel-Profil 87 / 20 / 29 % (v0.62: 82 / 27 / 44 %), Vielspieler 89 / 17 / 36 % (83 / 23 / 52 %). Zeit über 100 % in Stufe 2: 27 % (30 %) und 15 % (22 %). Also seltener knapp, aber am Ende noch lockerer; Punkt 262 bleibt offen.
  - **Messen:** `SIM_STARTS_OUT=pfad` speichert den Beginn jeder Generation; von dort mit `SIM_SNAP_IN`, `SIM_TOBI_TARGET=0` und gleichen Werten für `SIM_MIN_HOURS`, `SIM_TOBI_MIN_H`, `SIM_TOBI_MAX_H` feste Laufzeiten vergleichen.

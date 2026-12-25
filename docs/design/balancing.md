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

- **Balancing-Stand v0.65.0 (Punkte 269, 270; `SIM_GENS=20`, Profile `ziel`, `dna`, `viel`):** Energie-Kette ohne Tore, Stoffwechsel-Upgrades ohne festes Maximum.
  - **Tagesziele (vorher → nachher; einzelne Läufe streuen um etwa einen Tag):**

    | | Asgard | Proto-Eukaryot | Mitochondrium | Eukaryot | Tage als Proto |
    |---|---|---|---|---|---|
    | Ziel-Profil | 8,1 → 7,1 | 13,0 → 12,6 | 15,0 → 14,1 | 23,1 → **22,0** ✔ | 10,1 → **9,4** ✔ |
    | DNA zuerst | 8,1 → 7,1 | 13,0 → 12,6 | 14,3 → 14,0 | 22,0 → **21,5** | 9,0 → **8,9** ✔ |
    | Vielspieler | 6,2 → 6,2 | 11,5 → 10,5 | 12,6 → 11,5 | 19,0 → 18,1 | 7,5 → **7,6** ✔ |

  - **Früher Energiemangel (Anteil der Zeit mit ATP-Auslastung über 100 %):**

    | | Stufe 1, erste 2 h | Stufe 1, bis Welle 20 | Stufe 2, erste 2 h | Stufe 2, bis Welle 20 |
    |---|---|---|---|---|
    | Ziel-Profil | 20 → 18 % | 58 → 37 % | 67 → 51 % | 87 → 9 % |
    | DNA zuerst | 20 → 18 % | 58 → 37 % | 66 → 52 % | 60 → 27 % |
    | Vielspieler | 28 → 22 % | 62 → 46 % | 62 → 41 % | 92 → 41 % |

    Nur die aktiven Minuten der ersten 2 h in Stufe 2 bleiben im Ziel-Profil knapp (79 → 74 %, DNA zuerst 91 → 82 %, Vielspieler 61 → 43 %): Der Bot kauft dort in kurzer Zeit alles, was er bezahlen kann, auch Verbraucher. Stufe 3 bis Welle 20 (wenige Minuten) unverändert über 90 %.
  - **Kauftempo im Stoffwechsel, Stunde 4–12 eines Laufs (Käufe je Stunde, Schnitt der Läufe):** Ziel-Profil Stufe 1 / 2 / 3: 1,8 / 3,3 / 0,6 → 2,8 / 3,3 / 2,0; DNA zuerst 1,8 / 3,2 / 0,2 → 2,8 / 3,4 / 0,9; Vielspieler 1,5 / 3,0 / 0,4 → 1,4 / 1,4 / 1,4. Einzelne Läufe zeigen 0, wenn diese Stunden in die Nacht fallen. **Je aktiver Stunde im ruhigsten Lauf (mindestens 5 aktive Minuten):** Ziel-Profil 12 / 10 / 6 → 28 / 32 / 32, DNA zuerst 12 / 12 / 6 → 28 / 32 / 28, Vielspieler 7 / 8 / 5 → 18 / 22 / 19.
  - **ATP-Auslastung (Median aktiv) Stufe 1 / 2 / 3:** Ziel-Profil 89 / 24 / 29 %, DNA zuerst 89 / 24 / 32 %, Vielspieler 88 / 19 / 24 %. **Punkt 262** (Schwankung in Stufe 2): Zeit über 100 % aktiv 31 → 29 / 33 → 27 / 21 → 16 %, 90-%-Quantil offline 240 → 204 / 347 → 267 / 351 → 166 %. Die Spitzen sind kleiner, der Median ist noch etwas lockerer; der Punkt bleibt offen.
  - **Werte:** Kostensprung ×3 bei Membran-Affinität 10 und 20 und Amylase 5, läuft über 4 Stufen aus (`JUMP_FADE`). Ein **bleibender** Sprung ×3 wurde verworfen: Er machte jede spätere Membran-Stufe 9-mal so teuer, der Mangel in Stufe 1 stieg im Ziel-Profil von 29 auf 70 % der aktiven Zeit, Proto-Eukaryot erst Tag 14,6. Knick: Wirkung ⅓, Preisanstieg zusätzlich ×1,5 je Stufe (`META_KNICK`). Am Ende der Stufe 2 (Vielspieler): Transporter 34 (Knick 25), Qualitätskontrolle 38 (25), Lipidtröpfchen 28 (20), Cristae 17 (12), De novo 21 (20); Anabolismus mit 28 noch unter dem Knick (40).
  - **Preise der Gene unverändert** (Kernhülle 12 M, Mitochondrium 100 M, Eukaryot 120 G). Stand der vier DNA-Gene: `docs/archiv/balancing-verlauf.md`, v0.64.0.
  - **Messung neu:** Zeilen „Früh Stufe …“ und „Früh Gen …“ in der Ausgabe der Simulation.

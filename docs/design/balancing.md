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

- **Balancing-Stand v0.64.0 (Punkt 268; `SIM_GENS=20`, Profile `ziel`, `dna`, `viel`):** vier DNA-Gene für die späte Stufe 2, neuer Käufer „DNA zuerst“ (`SIM_PROFILE=dna`, in anderen Profilen `SIM_DNA_FIRST=1`): baut in Stufe 2 alle DNA-Gene zuerst voll aus, kauft vom Rest alles andere und spart erst ab 40 % des Eukaryot-Preises.
  - **Tagesziele:**

    | | Asgard | Proto-Eukaryot | Mitochondrium | Eukaryot | Tage als Proto |
    |---|---|---|---|---|---|
    | Ziel-Profil v0.63.1 | 8,3 | 13,6 | 15,1 | 23,3 | 9,7 |
    | **Ziel-Profil v0.64.0** | 8,1 | **13,0** ✔ | 15,0 | **23,1** ✔ | **10,1** ✔ |
    | **DNA zuerst v0.64.0** | 8,1 | 13,0 | 14,3 | 22,0 | **9,0** ✔ |
    | Vielspieler v0.63.1 | 6,2 | 11,0 | 11,5 | 20,5 | 9,5 |
    | **Vielspieler v0.64.0** | 6,2 | 11,5 | 12,6 | 19,0 | **7,5** ✔ |

  - **Preise (gezeigte DNA):** Eukaryot bleibt bei 120 G, Mitochondrium 100 M, Kernhülle 12 M. Neue Gene, erste Stufe: ORC 20 M, Kernporen-Vorläufer 50 M, MCM-Helikase 150 M, Kondensin 400 M; je 15 Stufen, Anstieg ×1,35, je Stufe +0,015 (zusammen voll ×2,25).
  - **DNA je Wechsel in Stufe 2:** Ziel-Profil ×2,5–4,9, „DNA zuerst“ ×2,6–3,9, Vielspieler ×2,4–3,9. Nach jedem Wechsel waren Gene kaufbar.
  - **Tobis Lage (alte DNA-Gene voll, letzter Wechsel rund 8 G, neue Gene auf 0, Käufer „DNA zuerst“):** Eukaryot nach 3 Wechseln in gut 4 Tagen (27 → 71 → 181 G; Vielspieler 21 → 53 → 163 G). Ohne die neuen Gene ebenfalls 3 Wechsel, aber 5,5–6 Tage. Der in Punkt 268 geschätzte Faktor ×1,3–1,5 je Wechsel zeigte sich in der Simulation auch ohne die Gene nicht (×1,6–4,1), dafür wurden die Läufe bis zu 3 Tage lang.
  - **Korrektur am Bot:** Er kaufte bisher höchstens 50 Gen-Stufen je Wechsel. Seit den vielen Genen aus v0.62/v0.63 blieb dadurch DNA liegen, die Zahlen für v0.63 sind also etwas zu langsam. Die Grenze liegt jetzt bei 1000.
  - **ATP-Auslastung (Median aktiv) Stufe 1 / 2 / 3:** Ziel-Profil 88 / 26 / 31 %, DNA zuerst 88 / 27 / 46 %, Vielspieler 85 / 23 / 45 %. Punkt 262 bleibt offen.
  - **Geprüft in vollen Läufen:** Proto-Eukaryot Tag 10–14,5, Ziel-Profil und DNA zuerst 8–12 Tage als Proto, Vielspieler mindestens 7.

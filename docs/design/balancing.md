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

- **Balancing-Stand v0.67.0 (Punkte 271–273; Profile `ziel`, `dna`, `viel`, je 32 Generationen ab Spielstart):** Genom-Strang, Meilensteine, stärkere Replikation. Der Kampf der ersten Eukaryot-Generation (v0.66.0) ist nicht verändert; seine Zahlen stehen in `docs/archiv/balancing-verlauf.md`.
  - **Strang gegen Kurve:** Über alle Abschnitte im Schnitt +0,2 %, innerhalb eines Abschnitts von +11 % (Beginn) bis −10 % (Ende), ab Stufe 2 +9 bis −8 %. Nur der Strang, ohne DNA-Bonus und mit alter Replikation (Ziel-Profil): Proto-Eukaryot Tag 12,1 statt 12,6, Eukaryot unverändert Tag 22,0.
  - **Tagesziele (v0.65.0 → v0.67.0):**

    | | Asgard | Proto-Eukaryot | Mitochondrium | Eukaryot |
    |---|---|---|---|---|
    | Ziel-Profil | 7,1 → 6,5 | 12,6 → **12,0** ✔ | 14,1 → 13,6 | 22,0 → **22,1** ✔ |
    | DNA zuerst | 7,1 → 6,5 | 12,6 → **12,0** ✔ | 14,0 → 12,6 | 21,5 → **22,0** ✔ |
    | Vielspieler | 6,2 → 6,1 | 10,5 → **11,5** ✔ | 11,5 → 12,5 | 18,1 → 19,5 |

    Mit den alten Preisen kam der Proto-Eukaryot schon an Tag 9,5 und der Eukaryot an Tag 15,4–17,1. Neu: Kernhülle 20 M (12), Mitochondrium 200 M (100), Eukaryot 500 G (120).
  - **Meilensteine (Ziel-Profil, erreicht mit dem Ende von Generation):** Genduplikation 5 · Operons 7 · Transposons 18–19 · Gentransfer 21 · Exon-Mischung 24 · Genfamilien 27 · Gene aus dem Mitochondrium 28 · Polyploidie 31. Ab dem Eukaryoten also alle 1–3 Wechsel, meist 2–3. Zwischen 7 und 18 liegen nur die beiden Wegmarken.
  - **DNA je Wechsel als Eukaryot (Ziel-Profil):** 1,9 · 5,4 · 16 · 24 · 27 · 42 · 65 · 137 · 144 · 165 · 203 · 204 · 338 Billionen (v0.66.0: 0,75 · 2,2 · 5,2 · 9,4 · 13 · 15 · 13 · 23 · 28 · 30 · 66 · 69 · 65). Etwa das 2- bis 6-Fache: mehr DNA je Lauf und ein späterer, reicherer Einstieg.
  - **Folge:** Stammbaum 3 ist in der 8.–9. Eukaryot-Generation vollständig angefangen (Cytochrom P450), vorher in der 12.–14. Seine Preise sind bewusst nicht erhöht, damit für einen laufenden Eukaryoten nichts teurer wird. Der Zellverbund (noch gesperrt) steht dafür auf 300 T (100 T), etwa zwei Wechsel nach dem letzten Gen.

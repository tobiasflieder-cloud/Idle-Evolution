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

- **Balancing-Stand v0.66.0 (Punkt 274; Profile `ziel`, `dna`, `viel`, je 13 Generationen ab dem Eukaryoten):** Eukaryot-Paket. Stufe 1 und 2 sind unverändert, ihre Zahlen stehen beim Stand v0.65.0 in `docs/archiv/balancing-verlauf.md` (Proto-Eukaryot Tag 10,5–12,6, Eukaryot Tag 18–22).
  - **Kampf, erste Generation als Eukaryot (v0.65.0 → v0.66.0):**

    | | Welle 20 (Wimpertierchen) | Welle 30 | Welle 40 (Mimivirus) |
    |---|---|---|---|
    | Ziel-Profil | 1 min → 1 h | 1,5 min → 2,8 h | 4 min → 32 h |
    | DNA zuerst | 1,5 min → 24 h | 2 min → 27 h | 5 min → zweite Generation |
    | Vielspieler | 1 min → 20 min | 1,5 min → 39 min | 24 min → 24 h |

    Zum Vergleich Welle 30 in der ersten Proto-Generation: Ziel-Profil 13 h. Ab der vierten Generation als Eukaryot fällt Welle 30 wieder in 2 bis 24 Minuten, keine Wand; die höchste Welle steigt von 39–44 auf 69–74 nach 13 Generationen (v0.65.0: 54–63 → 79). „DNA zuerst“ kauft Kampf-Gene erst nach den DNA-Genen und hängt darum am Wimpertierchen länger. Kleinere Werte waren zu leicht: Mit 52 fiel Welle 30 im Ziel-Profil in 12 min, mit 58 in 47 min.
  - **Gene der Stufe 3, gekauft vor der n-ten Eukaryot-Generation (Spanne der drei Profile):** V-ATPase 1 · Arp2/3 3–4 · RNAi 4 · Mitochondriale Teilung 4–5 · Fettsäure-Synthase 5–6 · Virus-Elemente 6 · Metabolon 7 · Cycline/CDK 8–9 · Vitamin-Transporter 9–10 · Kinetochor 9–11 · AMPK 10–12 · Genomduplikation 11–13 · Cytochrom P450 12–14. Mit den alten Toren: 5 / 8 / 8 / 8 / 10 / 10 / 12 / 12 / 12 / 12 / 12 / 15 / 15. Es wird also in fast jeder Generation etwas Neues bezahlbar. Der Bot spart dafür auf den nächsten Knoten (neu in der Simulation).
  - **DNA je Wechsel (Ziel-Profil):** 0,75 · 2,2 · 5,2 · 9,4 · 13 · 15 · 13 · 23 · 28 · 30 · 66 · 69 · 65 Billionen (v0.65.0: 0,6 · 1,7 · 4,6 · 13 · 14, dann bis zur elften Generation um 15).
  - **Energie:** ATP-Bedarf `STAGE3.atp` 350 statt 150. Auslastung (Median aktiv) in den ersten drei Generationen: Ziel-Profil 22 / 10 / 9 %, DNA zuerst 30 / 22 / 7 %, Vielspieler 27 / 16 / 8 %. Zeit über 100 %: 1 %. Kampf und DNA bleiben gegenüber 150 praktisch gleich. Später wird Energie wie bisher locker (vorher ab der fünften Generation um 5 %). **Punkt 262** betrifft Stufe 2 und ist unverändert offen. Die Läufe über 13 Generationen liefen noch mit 150, die ersten drei Generationen wurden mit 350 nachgemessen.
  - **Vorsicht bei Zwischenständen:** `SIM_SNAP_OUT` speichert direkt nach dem Kauf des Eukaryoten. Bis v0.65.0 blieb die übrige DNA beim Start mit `SIM_SNAP_IN` liegen; jetzt gibt der Bot sie zuerst aus. Ohne das sah die erste Generation viel zu schwer aus.
  - **Messung neu:** Zeilen „Gene der Stufe 3“, „Endosymbionten“ und „Wellen Gen … St …“ in der Ausgabe der Simulation.

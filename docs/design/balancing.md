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

- **Balancing-Stand v0.72.0 (Eukaryot: Kampf und DNA; Profile `ziel`, `dna`, `viel`):** Stufe 1 und 2 sind unverändert. Gerechnet ab dem Beginn der Stufe Eukaryot aus dem durchgehenden Lauf, bis hinter das Ende des Zellverbunds.
  - **Tagesziele (Kalendertag ab Spielstart):**

    | | Eukaryot | Mimivirus besiegt | Zellverbund | *D. caveatum* besiegt | Dauer Eukaryot | Dauer Verbund |
    |---|---|---|---|---|---|---|
    | Ziel-Profil v0.71.0 | 22,0 | 23,3 | 43,6 | 64,0 | 21,6 | 20,4 |
    | **Ziel-Profil** | 22,0 | **40,0** | 42,0 | 64,3 | **20,0** | **22,3** ✔ |
    | **DNA zuerst** | 23,0 | 39,0 | 40,0 | 64,1 | **17,0** | **24,1** ✔ |
    | **Vielspieler** | 19,5 | 34,5 | 36,0 | 57,7 | **16,5** | **21,7** ✔ |

  - **Kampf im Eukaryoten (Tage nach dem Eintritt):**

    | | Welle 15 | Welle 20 | Welle 35 | Welle 40 | *csaA* bezahlbar | Zellverbund |
    |---|---|---|---|---|---|---|
    | Ziel laut Auftrag | 1. oder 2. Generation | ~7 | ~14 | wie *csaA* | | ~21 |
    | Ziel-Profil | 0,5 (1. Gen.) | 7,0 | 15,2 | 18,0 | 17,1 | 20,0 |
    | DNA zuerst | 0,5 (1. Gen.) | 5,1 | 13,2 | 16,0 | 15,2 | 17,0 |
    | Vielspieler | 0,1 (1. Gen.) | 4,5 | 12,6 | 15,0 | 14,3 | 16,5 |

  - **DNA je Wechsel im Eukaryoten (T):** Ziel 1,65 · 4,17 · 10,6 · 27,1 · 30,9 · 69 · 172 · 328, im Schnitt **×2,1** (v0.71.0: ×1,8). DNA zuerst 3,18 · 8,64 · 20,1 · 26,9 · 66,4 · 167 · 181 (×2,0). Vielspieler 1,86 · 5,65 · 14,5 · 20,6 · 30 · 55,7 · 152 · 211 (×2,0). **Bleibt:** In jedem Profil gibt es ein bis zwei schwache Wechsel (×1,1–1,5), um 25–30 T und direkt vor dem Verbund.
  - **Punkt 277, wieder geprüft:** Welle 15 fällt in jeder Generation, Welle 20 ab der zweiten bis dritten in jeder. Welle 35 fällt in den letzten beiden, der Nitroplast kommt also nur auf Stufe 2. Beim Eintritt in den Verbund: Chromatophor 8, Chlorella 6, Nitroplast 2, zusammen +96 % DNA.
  - **Punkt 279, ATP-Auslastung im Eukaryoten:** erste Generation 2–6 % (Median aktiv), danach 0–2 %, in keinem Profil länger als 1 % der Zeit über 100 %. Energie ist dauerhaft kein Thema. **Versuch mit 20-fachem Bedarf (`STAGE3.atp` 20.000, nicht gebaut):** erste Generation 407 %, die folgenden 28 · 28 · 20 · 16 · 7 · 0 · 0 %, Zellverbund 2 Tage später. Ein fester Faktor würgt also den Anfang ab und fehlt am Ende. **Vorschlag:** ein Bedarf, der mit der Größe der Zelle wächst (wie bei den Zelltypen im Verbund), so dass der Anfang bleibt und die Auslastung ab der zweiten Generation bei etwa 30–60 % liegt.
  - **Zellverbund:** Die DNA des ersten Laufs liegt mit 273–414 T wie vorher (325 T). *Myxococcus* fällt 13–16 Tage nach dem Eintritt, die Waldlichtung öffnet kurz nach *D. caveatum*. ATP-Auslastung im Median 44–52 %.

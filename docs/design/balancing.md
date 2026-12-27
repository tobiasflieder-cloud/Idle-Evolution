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

- **Balancing-Stand v0.73.0 (Eukaryot: Energie, Kampfdauer, Verdauung; Profile `ziel`, `dna`, `viel`):** Stufe 1 und 2 sind unverändert. Gerechnet ab dem Beginn der Stufe Eukaryot aus dem durchgehenden Lauf von v0.72.0, bis hinter das Ende des Zellverbunds.
  - **Tagesziele (Kalendertag ab Spielstart, in Klammern v0.72.0):**

    | | Eukaryot | Mimivirus besiegt | Zellverbund | *D. caveatum* besiegt | Dauer Eukaryot | Dauer Verbund |
    |---|---|---|---|---|---|---|
    | **Ziel-Profil** | 22,0 | 39,5 (40,0) | 40,3 (42,0) | 65,1 (64,3) | 18,3 (20,0) | **24,8** ✔ (22,3) |
    | **DNA zuerst** | 23,0 | 39,1 (39,0) | 41,1 (40,0) | 64,1 (64,1) | 18,1 (17,0) | **23,0** ✔ (24,1) |
    | **Vielspieler** | 19,5 | 34,5 (34,5) | 35,6 (36,0) | 56,6 (57,7) | 16,1 (16,5) | **21,0** ✔ (21,7) |

  - **Kampf im Eukaryoten (Tage nach dem Eintritt, in Klammern v0.72.0):**

    | | Welle 15 | Welle 20 | Welle 35 | Welle 40 | Zellverbund |
    |---|---|---|---|---|---|
    | Ziel-Profil | 0,6 (0,5) | 7,0 (7,0) | 15,1 (15,2) | 17,5 (18,0) | 18,3 (20,0) |
    | DNA zuerst | 0,5 (0,5) | **7,0 (5,1)** | 14,0 (13,2) | 16,1 (16,0) | 18,1 (17,0) |
    | Vielspieler | 0,1 (0,1) | 4,5 (4,5) | 13,1 (12,6) | 15,0 (15,0) | 16,1 (16,5) |

    Die Bosse stehen fast überall am selben Tag. **Ausnahme:** Im Profil „DNA zuerst“ fällt das Wimpertierchen eine Generation später.
  - **Punkt 279, ATP-Auslastung im Eukaryoten (Median aktiv je Generation, `UPKEEP`):** Ziel 56 · 44 · 41 · 34 · 39 · 38 · 29 %, DNA zuerst 47 · 43 · 35 · 40 · 39 · 31 · 29 %, Vielspieler 50 · 44 · 38 · 43 · 40 · 40 · 31 · 30 %. Median der Stufe **39 / 39 / 41 %** (v0.72.0: 1 %), Ziel 30–60 % ✔. Über 100 % nur kurz, höchstens 1 % der Zeit. Der Fortschritt wird dadurch nicht langsamer.
  - **ATP im Zellverbund:** Median 45 / 44 / 54 %, über 100 % 15 / 11 / 9 % der Zeit (v0.72.0: 44 / 47 / 52 %, 11 / 11 / 7 %). **Zu beobachten:** Die erste Generation ist knapper, im Ziel-Profil 101 % im Median. Dort tritt der Bot zwei Tage früher und mit weniger DNA ein, und die Globine bringen weniger ATP als bis v0.72.0.
  - **Dauer der Kämpfe (Median je Generation):** Bosse 9–22 s (v0.72.0: 1–6 s). Kämpfe gegen normale Gegner, die nicht verschlungen werden, meist 2–8 s; Verschlungenes 0,3 s. In den meisten Generationen verschlingt der Schwarm mehr als die Hälfte der Gegner. In der ersten Generation ohne Arp2/3 braucht er für die Wellen 1–5 gut 5 min statt 3,6.
  - **DNA je Wechsel im Eukaryoten (T):** Ziel 1,67 · 4,08 · 10,6 · 23,8 · 54,1 · 87,4 · 231 (Ø ×2,3). DNA zuerst 3,48 · 9,84 · 24,6 · 34,8 · 61,6 · 159 · 291 (×2,1). Vielspieler 1,8 · 5,53 · 15,1 · 22,4 · 42,9 · 53,5 · 138 · 199 (×2,0).
  - **Punkt 283, Ausbau (Ziel-Profil):** Phagozytose im Eukaryoten 25 in der ersten Generation mit *Arp2/3*, dann 30 · 33 · 34 · 57; im Verbund 32 → 38. Lipasen und Nukleasen 14–22, im Verbund 9–14. Der Knick kommt also weiter früh, danach geht es langsam weiter. Lysosomen 109 → 146 Stück und Saurer pH 36 → 53 wachsen über die ganze Stufe mit, dort war nichts anzugleichen.

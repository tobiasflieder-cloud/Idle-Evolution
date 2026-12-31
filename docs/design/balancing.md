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

- **Balancing-Stand v0.78.0 (Labor langsamer, bis Stufe 200, Punkt 302; Profile `ziel`, `dna`, `viel`, je mit und ohne alte Kampf-Gene):** Sechs Läufe vom Schritt zum Eukaryoten an (22 bzw. 25 Generationen), dazu Stufe 1 und 2 neu gerechnet.
  - **Stufe 2 unverändert schnell:** Mit 3 statt 2 NAD⁺, FAD und Coenzym A je Auftrag sind die Cofaktoren je Stunde am Anfang wie vorher, zum Ende der Stufe niedriger. Der Eukaryot kommt am selben Tag (± 1).

    | Cofaktoren je Stunde (Ziel-Profil, grob) | v0.77.0 | v0.78.0 |
    |---|---|---|
    | Tag 15 / 16 / 17 | 6 / 13 / 29 | 10 / 11 / 25 |
    | Tag 18 / 19 | 80 / 180 | 62 / 118 |
    | Eukaryot, Tag 5–6 | 940 | 320 |
    | Eukaryot, Tag 15 | 8.000 | 1.100 |
    | Eukaryot, Tag 22–23 | 12.600 | 750 |

  - **Labor-Stufe 100:** die ersten Ausbauten nach 12–15 Tagen im Eukaryoten (vorher 6–7), alle Haupt-Ausbauten nach 25–28 Tagen, also schon im Zellverbund (vorher 7–10). Danach geht es mit dem Gen *Enzym-Kondensate* weiter: Am Ende der Läufe stehen die Ausbauten bei 106–131. **Von 100 bis 150** dauert es etwa zwei Monate (hochgerechnet, so lang laufen die Simulationen nicht).
  - **Ausgleich:** Weil die Labor-Boni später kommen, dauerte der Eukaryot zunächst 25 statt 16 Tage und das Wimpertierchen fiel erst nach 9–16 Tagen. Dagegen: `STAGE3_WAVE.steep` 2,4 → 2, *csaA* 1,5 Mio. → 1,1 Mio. × G3.
  - **Tagesziele (Kalendertag ab Spielstart; 1 = mit alten Kampf-Genen, 0 = ohne):**

    | | Eukaryot | Wimpertierchen | Mimivirus besiegt | Zellverbund | *D. caveatum* besiegt | Dauer Eukaryot | Dauer Verbund |
    |---|---|---|---|---|---|---|---|
    | **Ziel-Profil, 1** | 22,0 | 28,5 | 42,6 | 44,0 | 65,6 | 22,0 | **21,6** ✔ |
    | **Ziel-Profil, 0** | 22,0 | 30,2 | 43,6 | 44,0 | 73,1 | 22,0 | 29,1 |
    | **DNA zuerst, 1** | 23,0 | 30,0 | 43,2 | 44,1 | 67,6 | 21,1 | 23,5 |
    | **DNA zuerst, 0** | 21,0 | 29,6 | 43,6 | 45,0 | 70,6 | 24,0 | 25,6 |
    | **Vielspieler, 1** | 18,5 | 24,8 | 37,5 | 39,5 | 56,9 | 21,0 | 17,4 |
    | **Vielspieler, 0** | 18,1 | 26,6 | 38,5 | 40,1 | nach 25 Tagen Welle 39 von 40 | 22,0 | über 25 |

    Das Wimpertierchen fällt 6–9 Tage nach dem Schritt zum Eukaryoten, das Mimivirus einen halben bis zwei Tage vor *csaA*. **Der Eukaryot dauert damit 4–6 Tage länger als in v0.77.0**, eine Folge des langsameren Labors.
  - **ATP-Auslastung (Median, ziel / dna / viel):** Eukaryot überall 42–43 %. Verbund mit alten Kampf-Genen 76 / 69 / 86 %, ohne 59 / 57 / 68 %, zeitweise über 100 % (wie gewünscht).
  - **Zeit mit Aminosäure-Mangel:** Eukaryot mit 13 / 22 / 14 %, ohne 14 / 18 / 16 %. Verbund mit 26 / 32 / 58 %, ohne 40 / 37 / 60 %. Beim Vielspieler im Verbund weiter hoch, beobachten.

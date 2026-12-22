# Balancing

Ziele und aktueller Stand. Frühere Stände: `docs/archiv/balancing-verlauf.md`.

## Balancing-Ziele
Messlatte für alle Zahlen. Tobi legt fest, wie es sich anfühlen soll; Claude Code stellt die Werte so ein, dass die Bot-Simulation (`npm run sim`) diese Ziele trifft. Danach testet Tobi und gibt Rückmeldung („zäh“ / „zu schnell“). Die Werte sind Startwerte und dürfen angepasst werden.

**Neue Ziele (Tobi, 15.12.; gelten vor allen älteren Angaben unten und in den Feedback-Punkten)**
Das Spiel soll deutlich länger tragen. Zeiten sind **Kalendertage** (echte Zeit inklusive Offline-Phasen und Nächte), nicht reine Spielzeit.
- **Generationsdauer:** die ersten Generationen etwa **12–24 h**, spätere gerne **mehrere Tage**. Die alten Angaben „erste Generation 1–2 h, spätere deutlich schneller“ und „4–14 h je Generation“ (Punkt 192) gelten nicht mehr.
- **Stufen nach Kalenderzeit:** **Proto-Eukaryot nach 10–14 Tagen** (Asgard/Kernhülle weiter etwa Generation 11–13; das passt zu Generationen um einen Tag), **Eukaryot nach 21–28 Tagen** (Proto-Eukaryoten-Phase also etwa 1,5–2 Wochen, mit längeren Generationen entsprechend weniger Generationen als bisher). Eukaryot bleibt lang.
- **DNA je Wechsel:** bleibt Balancing-Frage; Richtwert weiter etwa ×2–4 (Punkt 171). Wichtig ist der Reiz: **Jeder Wechsel soll etwas freischalten oder kaufbar machen, wodurch die Zahlen merklich steigen** (neues Gen, Stammbaum-Knoten, spürbarer Sprung in der nächsten Generation).
- **Replikationszyklen (Punkt 195):** erster nach 10 min, +32 % Wartezeit je Zyklus → nach 24 h höchstens ×2,95, nach 48 h etwa ×3,4. Sie sind der Takt, an dem sich die Generationsdauer orientiert.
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

- **Balancing-Stand v0.61.0 (Punkt 245; Ziel-Profil `SIM_PROFILE=ziel SIM_GENS=20 npm run sim`, Vielspieler `SIM_PROFILE=viel SIM_GENS=20 npm run sim`):** DNA-Gene flacher, Stufe 2 länger und tiefer.
  - **DNA-Gene addieren statt multiplizieren:** Neues Feld `add` in `GeneDef`: Wirkung `1 + add × Stufe` statt `mult^Stufe` (`geneFactor` in `tick.ts`). dnaE +0,5 je Stufe (×4 bei 6), gyrA +1 (×11 bei 10, vorher ×1,6 je Stufe = ×110), Histone +4,5 % bis 20 Stufen (×1,9, vorher ×1,5 je Stufe), Telomerase +3 % (×1,18). Produkt aller DNA-Gene bei Maximum ≈ ×99 (Test `v061.test.ts`: höchstens ×100, kein Gen über ×11). Den Sprung beim Eintritt trägt jetzt das größere Genom: **Eukaryotisches Genom ×3 → ×50**, Stufe 3 ×10 → ×150.
  - **Stufe-2-Gene tiefer:** sec61 7 → 20 Stufen, Fettsäure-Transporter und COPII 10 → 25, Seipin 4 → 12, Topo II, SRP, Dynein, Spleißosom und TOR 5 → 15, Recycling 8 → 20. Wirkung je Stufe kleiner (z. B. sec61 ×1,4 → ×1,21), Preisanstieg je Stufe flacher (z. B. COPII 2,8 → 1,65), sodass die letzten Stufen über 100 M DNA kosten und bis zum Eukaryoten reichen. Die volle Wirkung liegt etwas über der alten (sec61 ×43 statt ×10,5), damit die späte Stufe 2 weiter wächst. Bestehende Stufen bleiben erhalten (Tobis 7/7 werden 7/20).
  - **Preise:** Kernhülle 1e6 → 5e5 DNA (Stufe 1 hielt ohne den gyrA-Hebel sonst nicht Tag 14), Mitochondrium 2,5e10 → 1e10, Eukaryot 2,5e12 → 1,5e12.
  - **Kalibrierung an Tobis Verlauf (alte Werte):** Mit Spielstand am Start der Stufe 2, Mitochondrium zum alten Preis und frühem Wechsel (`SIM_SNAP_IN`, `SIM_TOBI_MITO=1`, `SIM_TOBI_MIN_H=6`) lieferte die Simulation 4,8 M → 12,4 M → 33,5 M → 99 M und den Eukaryoten nach 4 Tagen; Tobi: 4,2 M → 28 M → 67 M, Eukaryot nach ~4 Generationen. Passt ungefähr. Derselbe Lauf mit v0.61.0: 2,3 M → 6,7 M → 15,9 M → 45 M → 71 M → 146 M, Eukaryot nach **8,5 Tagen**.
  - **Tagesziele:**

    | | Asgard | Proto-Eukaryot | Mitochondrium | Eukaryot | Tage als Proto |
    |---|---|---|---|---|---|
    | Ziel-Profil v0.58.0 | – | 14,0 | 15,1 | 25,0 | 11,0 |
    | Ziel-Profil v0.60.0 | 12,0 | 14,0 | 15,1 | 24,6 | 10,6 |
    | **Ziel-Profil v0.61.0** | 11,0 | **14,0** ✔ | **16,1** ✔ | **25,6** ✔ | 11,6 |
    | Vielspieler v0.58.0 | – | 12,5 | 13,3 | 22,5 | 10,0 |
    | Vielspieler v0.60.0 | 10,4 | 12,5 | 13,3 | 21,5 | 9,0 |
    | **Vielspieler v0.61.0** | 9,0 | 12,7 | 14,6 | 22,5 | **9,8** ✔ |

    Die Simulation lag auch vorher im Ziel; der Unterschied zu Tobis Spiel kam aus dem gyrA-Hebel (×69 bei gyrA 9), den der Bot nicht nachkaufte, und den alten Preisen in Tobis Spielstand. Jetzt hat gyrA höchstens ×11, auch Tobis Weg verlängert sich darum deutlich.
  - **DNA je Wechsel in Stufe 2:** Ziel-Profil 1,57 M → 4,1 M → 12 M → 30 M → 60 M → 130 M (×2,0–3,0); Vielspieler 1,32 M → 3,5 M → 8,8 M → 24,8 M → 61 M → 89 M → 174 M (×1,4–2,8). v0.60.0 Vielspieler: 4,3 M → 10,9 M → 29,8 M → 53 M → 84 M → 139 M.
  - **Kaufmöglichkeit:** Neue Messung „Stufe 2 ohne Gen-Kauf aus der DNA eines Wechsels“ (ein mehrstufiges Stufe-2-Gen, das die DNA dieses Wechsels bezahlen kann): in beiden Profilen 0 % der Zeit, längste Phase 0 Tage. Die Simulation prüft bei vollen Läufen beider Profile die Tagesziele und diese Kennzahl.
  - **DNA-Aufschlüsselung eines typischen Wechsels (Vielspieler, Gen. 13, 24,8 M):** Maximale Biomasse ×184 · Replikationszyklen ×2,95 · Zellkern ×3,25 · DNA-Polymerase ×2,30 · Replikation vorbereiten ×2,40 · dnaE ×4 · gyrA ×8 · Eukaryotisches Genom ×50 · Histone ×1,5. Zum Vergleich Tobis Wechsel in v0.60.0 (215 M): Biomasse ×308 · Zyklen ×2,65 · Zellkern ×4,3 · Polymerase ×2,25 · Replikation ×2,4 · dnaE ×4,83 · **gyrA ×68,7 · Histone ×11,4** · Genom ×3. Die Gene trugen damals ×3.780, jetzt ×48.
  - **Stufe 1:** Proto-Eukaryot unverändert an Tag 14,0 (Vielspieler 12,7 statt 12,5). Asgard kommt einen Tag früher (Kernhülle billiger), weiter etwa zusammen mit der DNA. DNA je Wechsel ×1,5–3,9 wie bisher.

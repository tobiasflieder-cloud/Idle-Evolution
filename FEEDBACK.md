# Feedback

**Nächste freie Nummer: 292.** Neue Punkte hier eintragen, Erledigtes mit ✅ nach `docs/archiv/erledigt.md` verschieben.

## Feedback-Liste (offen)

77. **Beobachtungspunkt (noch nicht bauen): Fokus-Schalter Proteine/Enzyme.** Falls sich zeigt, dass man Proteinmangel bei Enzymüberschuss hat (oder umgekehrt), einen einfachen Dreifach-Schalter einbauen: Fokus Proteine · ausgeglichen · Fokus Enzyme (Anteil der neuen Proteine, den die Chaperone falten). Bewusst kein stufenloser Regler (vgl. die frühere ATP-Verteilung, die gestresst hat). Erst bauen, wenn Tobi es beim Spielen braucht.


*Notiz (Tobi, 11.12.):* Fremdgene sind derzeit meist der Mangel; die Mengen bleiben so. Punkt 160 (Abbau → Nukleotide) kommt dazu.

*Feedback v0.35.0 aus Tobis Protokoll-Auswertung (10.–13.12., Generationen 1–9), Datei `Feedback-v0.35.md`:* Insgesamt läuft der Fortschritt zu schnell. Positiv: eine Generation dauert 4–14 h (passt), Offline-Gewinne stimmen mit den Raten überein.

*Protokoll-Auswertung 15.12. (v0.45.0, neuer Spielstand seit 13.12. 13 Uhr, Tag 2, Generation 5):* Gen. 1: 16,4 h, Welle 24, +218 DNA · Gen. 2: 8,7 h, Welle 28, +539 · Gen. 3: 7,5 h, Welle 29, +1.174 · Gen. 4: 13,6 h, Welle 28, +2.114 · Gen. 5 (erste mit groEL): nach 3,2 h Welle 25, Zyklus 6 nach ~2,2 h (wie geplant).

204. **Energie-Überschuss nach amyE:** ATP-Auslastung Gen. 5 nur 22–27 % (Gen. 4: 86–91 %); wahrscheinlich durch *amyE* (Stärke ab Start). Beobachten; Senke ist Anabolismus (Biomasse gegen ATP).
205. **Zu viele Käufe nach Pausen:** erster Kaufschub nach 5–30 min Pause Median 17, nach 30 min–2 h 30, nach über 2 h 70 (Ziel 5–10, Punkt 170); dazu 5.469 Tipps auf die Zelle. Beobachten, kein eigener Bau.

174. **Start als Eukaryot (Generation 9) im Kampf zäh:** Welle 4 zweimal verloren. Nach dem Rebalancing beobachten (kein eigener Bau).

224. **Idee für später: mehr Auto, wenn das Labor mehr Gewicht hat (Tobi, 19.12.):** Nach Punkt 220 gibt es Auto nur für Strukturen. Später, wenn das Labor wichtiger wird und mehr Aufmerksamkeit braucht, könnten weitere Bereiche wieder Auto bekommen. Noch offen, was automatisiert werden soll. Leitidee (Vorschlag Claude): automatisieren, was Routine ohne Entscheidung ist; von Hand lassen, wo eine echte Wahl steckt. **Nicht bauen, erst wieder besprechen.**

243. **Idee für Schritt 2 (später, nicht bauen):** Zelle reagiert aufs Spiel – Energie sichtbar (matt/langsam bei Mangel, leuchtend bei vollem ATP), Kauf-Puls bei neuer Struktur, Labor-Leuchten im Cofaktor-Farbton bei fertigem Auftrag, Kampf (Membran zuckt bei Treffern, Phagozytose sichtbar), Zellteilung beim Generationswechsel.

247. **DNA-Steigerung im Labor (Tobi, 22.12.) – Tobi: so lassen, nicht bauen.** Tobi wünscht einen Labor-Ausbau, der die DNA steigert. Es gibt bereits **„Methionin-Synthase“ (Cobalamin): DNA beim Wechsel +0,5 % je Stufe** – zu schwach und zu versteckt (B12-Aufträge dauern 5 h). **Vorschlag Claude:** spürbarer machen (z. B. +2 % je Stufe wie die anderen Wirkungs-Ausbauten, im Rahmen der flacheren DNA-Gene aus Punkt 245 balanciert) und in der Labor-Liste klar als „DNA beim Wechsel“ beschriften; ggf. zweiter DNA-Ausbau über Folat/Nukleotide („Nukleotid-Vorrat für die Replikation“). Additiv zu den übrigen DNA-Faktoren, damit nichts explodiert.
262. **Energie in Stufe 2 schwankt stark (Simulation v0.62.0):** Kurz vor und nach dem Mitochondrium ist ATP sehr knapp (Auslastung bis 484 %), in den letzten Generationen vor dem Eukaryoten locker (16–19 %; Ziel 50–90 %). Ein höherer fester Faktor verschärft nur den Anfang. **Offen, nicht entschieden:** erst Tobis Eindruck im Spiel abwarten. v0.63.0: seltener knapp, am Ende noch lockerer (Median Stufe 2: 20 % statt 27 %). Mögliche Hebel: Bedarf mit der Genomgröße wachsen lassen oder Membran-Ertrag flacher (×1,25 je Stufe). v0.65.0: Spitzen kleiner (90-%-Quantil offline 166–267 % statt 240–351 %), Median 19–24 %.
267. **Nach dem Wechsel schnell an der Wand, danach passiert stundenlang wenig (Tobi, 24.12., Protokoll v0.63.1):** Lauf seit 13:30 (Wechsel brachte 10,9 G DNA, alles im Stammbaum ausgegeben, Rest 6 M). Nach 2,5 h steht der Lauf schon bei Welle 42 und 1,1e14 Biomasse, nach 4,2 h bei Welle 49 und 1,7e15 (Vorlauf nach 16 h: Welle 48, 8,5e15). Käufe je Stunde: 13 Uhr 521, 15 Uhr 506, 16 Uhr 97, 17 Uhr 68. Zyklus 7 nach 4,2 h, die Wartezeit wächst +32 % je Zyklus. Mit DNA kann Tobi nichts mehr kaufen, bis zum Eukaryoten (120 G) fehlen etwa 2–3 Wechsel. Gefühl: „Das dauert ewig, ohne dass etwas passiert.“
   - Ursache: Nach einem großen DNA-Sprung holt man den Vorlauf in 3–4 h ein; danach wächst nur noch die DNA-Vorschau (Zyklen, Wellen), sichtbar ist davon wenig. Die weiche Wand ist gewollt, aber sie kommt nach jedem Wechsel zu früh und dauert zu lang.
   - **Vorschläge Claude (offen, mit Tobi abstimmen):**
     1. **Zwischenziele im Lauf (DNA-Meilensteine):** Erreicht die DNA-Vorschau eine Schwelle (z. B. ×2, ×4, ×8 des letzten Wechsels), schaltet sich für diesen Lauf ein spürbarer Bonus frei (Biologie z. B. „Chromatin-Domänen öffnen“: +X % auf Biomasse oder Fremdgene). Man sieht ein Ziel und bekommt nach dem Erreichen wieder Kaufschübe.
     2. **DNA-Vorschau sichtbar machen:** in der Leiste oder im Evolution-Reiter „DNA beim Wechsel: X (+Y/h)“, damit der Fortschritt auch an der Wand sichtbar ist.
   - **Tobi (24.12.): Zwischenziele (1) nein, DNA-Vorschau mit /h (2) nein** (DNA pro Stunde hängt an zu vielen Variablen). Schnellere Zyklen (3) ebenfalls nicht (Tobi, 24.12.). Lösung über mehr DNA-Hebel, siehe 268.
     3. **Zyklen in Stufe 2 schneller** (z. B. +25 % statt +32 % Wartezeit), damit an der Wand öfter etwas passiert.
288. **Dreiklang, Teil 3: Flexiblere Kosten (Tobi, 28.12., Eukaryot):** Einige Ertrag- und Spezial-Upgrades auch mit Lipiden oder Enzymen bezahlbar (z. B. Membran-Pfade mit Lipiden, Synthese-Pfade mit Enzymen), damit nicht alles an Proteinen hängt.
   - **Tobi (28.12.): vorerst nicht bauen.** Teile 1 (weitere Organellen liefern Bausteine) und 2 (neue Gene) sind mit v0.75.0 umgesetzt, siehe `docs/archiv/erledigt.md`.
290. **Sparsamkeit spürt man nicht, Grundausstattung im Stoffwechsel (Tobi, 29.12., v0.75.1, Screenshot):**
   - **a) Sparsamkeit:** Tobi hat 2 Stufen Sparsamkeit gekauft (Zytoplasma 13, Geißel 14, beide über dem Knick bei 6), an der Energie (118 %) hat sich nichts sichtbar getan. Ursache: Über dem Knick wirkt jede Stufe nur ×0,95, und zwar nur auf den Anteil dieser einen Struktur am Bedarf (Arbeitsbedarf und, seit 279, ihr Gewicht in der Zellgröße `cellSize` für den Erhaltungsbedarf). Zwei Stufen am Zytoplasma ändern den Gesamtbedarf so nur um wenige Prozent. **Vorschlag Claude:** (1) In der Upgrade-Tabelle bzw. im Info-Fenster zu jeder Spar-Stufe die echte Wirkung auf die Gesamt-Auslastung zeigen („−1,8 % ATP-Bedarf gesamt“), damit man sieht, ob es sich lohnt. (2) Über dem Knick etwas stärker (z. B. ×0,92 statt ×0,95), oder Sparsamkeit zusätzlich auf den Erhaltungsbedarf wirken lassen; mit Sim prüfen.
   - **b) Gen „Grundausstattung“ für den Stoffwechsel:** Wie es für Organellen einen Grundstock gibt (Genom-Meilenstein Genduplikation), soll ein freischaltbares Gen jeden Lauf mit Stufen im Reiter Stoffwechsel starten lassen. Vorschlag Claude: Gen **„Maternale Enzyme“** (Biologie: Die Tochterzelle erbt bei der Teilung Zytoplasma mit fertigen Enzymen und mRNAs der Mutterzelle, zytoplasmatische Vererbung): je Stufe startet jeder Lauf mit +X Stufen in allen Stoffwechsel-Upgrades (höchstens bis zur Knickstufe, Amylase eingeschlossen), z. B. 5 Stufen à +2. Stammbaum der Stufe, in der es sinnvoll ist (Vorschlag: Stufe 2 oder 3), über DNA-Preis eingeordnet.
   - **Tobi (29.12.):** a) Info-Fenster mit der echten Wirkung auf den Gesamtbedarf: ja (Vorschlag 1); Vorschlag 2 (stärker über dem Knick) vorerst nicht. b) Gen „Maternale Enzyme“: ja, **im Stammbaum der Stufe 3**.
291. **Kampf-Reiter: viel Scrollen und Doppelungen (Tobi, 29.12., v0.75.1, 3 Screenshots):** Im Unterreiter Merkmale steht untereinander: Boss-Karte (Schwarm 1,41e21 / Boss 2,4e21, ×1,7), Kampfbild mit DNA-Hinweis und Beute, Prognose-Karte (Schwarm 1,41e21 / Welle 14 1,11e20, aufgelöst 26 s / halten 63 s, Empfehlung), Karten Beutereste und Fremdgene, Jägerzellen, „Alle Merkmale +1“, Merkmal-Karten. Die Kampfkraft steht damit dreimal da (Kopf, Boss-Karte, Prognose), die Beute zweimal (Marken im Kopf, Karten). Verwirrend außerdem: Der Kopf vergleicht „Du gegen Boss“, obwohl gerade Welle 14 läuft.
   - **Vorschlag Claude** (Entwurf `docs/entwuerfe/kampf-kompakt.png`): Alles Einmalige in den festen Kopf: aktuelle Welle mit „Du gegen Welle n“, Ergebnis („Sieg sicher · ×12,7“) und Prognose (aufgelöst / halten) in einer Zeile; der wartende Boss als **eine Zeile** mit Stärke-Verhältnis und Knopf „Kampf“; Beute als Marken (Tippen auf Fremdgene öffnet den Abbau-Schalter, Tippen auf Beutereste die Umwandlung). Aus der Liste fallen weg: Boss-Karte, Prognose-Karte, Beute-Karten (Abbau-Schalter wandert hinter die Marke bzw. in „Fressen“). Kampfbild nur noch auf Wunsch (Tippen auf den Kopf, Einstellung merken). Empfehlung (Angriff/Verteidigung) nur noch als Marke am empfohlenen Merkmal. Merkmale als kurze Zeilen mit Kauf-Knopf (wie die Kacheln/Tabelle bei den Organellen).
   - **Tobi (29.12.): passt so, in den nächsten Bauauftrag** (zusammen mit 290).

## Offene Punkte
- Welche Werte genau an der DNA hängen (Gen-Liste)
- Balancing und Zahlenkurven (Stand siehe `docs/design/balancing.md`; Rückmeldung von Tobi zur Länge der ersten Generation)
- Details zum Kampf
- Name des Spiels (Arbeitstitel: Idle Evolution)

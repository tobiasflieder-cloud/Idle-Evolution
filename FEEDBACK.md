# Feedback

**Nächste freie Nummer: 283.** Neue Punkte hier eintragen, Erledigtes mit ✅ nach `docs/archiv/erledigt.md` verschieben.

## Feedback-Liste (offen)
280. **Beobachten (Simulation v0.71.0, noch nicht bauen): lange Zeit zwischen Mimivirus und Zellverbund.** Der Bot besiegt das Mimivirus an Tag 23, kann *csaA* aber erst an Tag 43 kaufen, auch wenn es nur 100 T kostet. Ursache: Die DNA der Stufe 3 wächst in den letzten Generationen nur ×1,0–2,5 je Wechsel. Mögliche Hebel: DNA-Gene im Stammbaum 3 oder ein DNA-Bonus für den Sieg über das Mimivirus. Mit Tobis Protokollen vergleichen.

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
279. **Eukaryot: ATP-Auslastung nach v0.68.0 wieder sehr gering (Tobi, 26.12., Beobachtung):** Nach dem Angleichen der Energie-Hebel (276) und der längeren Sparsamkeit (278) ist die Auslastung im Eukaryoten wieder niedrig (Energie kein Thema mehr). Tobi testet nach der nächsten Generation erneut und schickt ggf. ein Protokoll. Dann prüfen: welcher Hebel überschießt (Cristae ×1,5, Sparsamkeit über Stufe 6, Globine aus 274d, Chromatophor/Chlorella) und ob die Stufe-3-Werte gedämpft werden müssen.
281. **Genom-Strang: Vorschau des nächsten Wechsels (Tobi, 27.12.):** Auf dem Strang soll der Bereich leuchten (z. B. pulsierend hervorgehoben), den man mit dem nächsten Wechsel erreichen würde: aktuelle Genomgröße + DNA-Vorschau des laufenden Laufs → Abschnitte bis dorthin markiert, wächst live mit der Vorschau. Liegt darin ein Meilenstein, ist er ebenfalls hervorgehoben („beim nächsten Wechsel: …“). Code: `core/genome.ts`, Strang-Ansicht im Evolution-Reiter.
282. **Eukaryot: Mimivirus schon in der 2. Generation, danach ~3 Wochen ohne Kampfziel (Tobi, 27.12., v0.71.0):** Tobi würde das Mimivirus (Welle 40) in der zweiten Eukaryot-Generation schaffen, bekommt etwa 1 T DNA je Wechsel, *csaA* kostet 150 T. Die Sim zeigt dasselbe (`balancing.md`, v0.71.0): Eukaryot Tag 22,0, Mimivirus Tag 23,3, Zellverbund Tag 43,6; „Zwischen Mimivirus und Eintritt liegen 18–20 Tage“, DNA der Stufe 3 wächst nur ×1,0–2,5 je Wechsel. Folge: Der Kampf ist nach einem Tag „durch“, danach fehlt ihm drei Wochen lang ein Ziel (nur noch Symbionten-Stufen).
   - **Vorschlag Claude (offen):** Die Wellenkurve der Stufe 3 so steiler machen (Wachstum je Welle nach der Einstiegsphase, ggf. Mimivirus-Stärke `MIMI.strength`), dass das Mimivirus etwa dann fällt, wenn *csaA* bezahlbar wird (Ziel-Profil ~Tag 38–42), Wimpertierchen (20) etwa zur Mitte der Stufe, Symbiont-Bosse verteilt (15 früh, 35 spät; vgl. 277). Kampf begleitet so die ganze Stufe. Preis *csaA* bleibt. Zusätzlich prüfen, ob die DNA der Stufe 3 je Wechsel etwas stärker wachsen kann (×1,0–2,5 → näher ×2), damit 1 T → 150 T sich nicht wie Stillstand anfühlt.

## Offene Punkte
- Welche Werte genau an der DNA hängen (Gen-Liste)
- Balancing und Zahlenkurven (Stand siehe `docs/design/balancing.md`; Rückmeldung von Tobi zur Länge der ersten Generation)
- Details zum Kampf
- Name des Spiels (Arbeitstitel: Idle Evolution)

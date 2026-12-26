# Feedback

**Nächste freie Nummer: 275.** Neue Punkte hier eintragen, Erledigtes mit ✅ nach `docs/archiv/erledigt.md` verschieben.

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
271. **Genomgröße sichtbarer machen (Tobi, 25.12., Idee):** Der Genom-Bonus (`genomeMult` in `core/tick/mults.ts`: 1 + 0,25 × kbp^0,3, ab Stufe 2 hoch 0,8, × IS-Elemente × Spleißosom × Kohesin) wirkt über `globalMult` auf alles (Aufnahme, ATP, Aminosäuren, Produktion). Die Genomgröße wächst bei jedem Wechsel um die gewonnene DNA (`prestige.ts`, sinkt nie, Ausgeben ändert nichts). Angezeigt wird sie nur als eine Zeile im Evolution-Reiter („Genomgröße: X kbp → ×Y auf alles“). Tobi wünscht ein eigenes Menü und eine Kopplung an Stufen. **Tobi (25.12.):** Man arbeitet sich an einem DNA-Strang entlang und bekommt je nach Genomgröße Boni. Am Ende soll es **wie jetzt wirken**, nur in Stufen statt stetig: gleicher Effekt, andere Darstellung und Freischaltung, damit es sichtbarer und motivierender wird.
   - **Vorschlag Claude:** **Genom-Abschnitt je Verdopplung** der Genomgröße (ab einer Startgröße). Der Bonus eines erreichten Abschnitts ist genau der heutige Formelwert an seiner Schwelle (Treppe unter der heutigen Kurve; je Abschnitt etwa ×1,23, ab Stufe 2 ×1,18). Optional Bonus am Mittelpunkt, damit im Schnitt gleich viel herauskommt. Zahlen der Gene (IS-Elemente, Spleißosom, Kohesin) und die Stufen-Potenz bleiben. Darstellung: eigener Bereich im Evolution-Reiter als waagerechter DNA-Strang (Doppelhelix), erreichte Abschnitte farbig, der nächste grau mit Fortschrittsbalken („noch X kbp bis Abschnitt n: ×… auf alles“), nach dem Wechsel Animation, wenn Abschnitte dazukommen. Alle 5 Abschnitte ein benannter Meilenstein mit kurzer Biologie, wie Genome wachsen (Genduplikation, Transposons, horizontaler Gentransfer, Introns, Polyploidie …), nur Text, ohne eigene Wirkung.
   - **Tobi (25.12.): zusätzlich direkter DNA-Hebel.** Je erreichtem Genom-Abschnitt **+1 % DNA beim Wechsel, additiv** (Abschnitt 30: ×1,3), als eigener Faktor „Genomgröße“ in der DNA-Aufschlüsselung. Biologie: Ein größeres Genom heißt, bei jeder Teilung wird mehr DNA kopiert. Neu, daher Eukaryot-Preis (und Mitochondrium) in der Sim nachprüfen (Profile ziel, dna, viel).
272. **Läufe sind sich zu ähnlich, Meilensteine über mehrere Läufe (Tobi, 25.12.):** Jeder Lauf geht etwa gleich lang und gleich weit und wird nur besser, weil die Gene mehr DNA bringen. Tobi wünscht Meilensteine, die man alle 2–3 Läufe erreicht und die sich belohnender anfühlen als nur mehr DNA. (Nicht verwechseln mit den abgelehnten Zwischenzielen *im* Lauf, 267.)
   - **Vorschlag Claude (offen):** Die benannten Genom-Meilensteine aus 271 (alle 5 Abschnitte, bei 1–2 Abschnitten je Wechsel also etwa alle 3 Läufe) bekommen statt nur Text eine **spürbare, neue Freischaltung**, keine reine Zahl:
     - **Genduplikation:** Jeder Lauf startet mit einem Grundstock (z. B. 10 Membranen, 5 Ribosomen) → der Anfang wird schneller, der Lauf fühlt sich anders an.
     - **Transposons:** neue Auto-Funktion (z. B. Kampf-Upgrades oder Labor-Aufträge automatisch nachstellen).
     - **Horizontaler Gentransfer:** zusätzlicher Labor-Platz (zwei Aufträge gleichzeitig).
     - **Operons:** Gene eines Zweigs lassen sich im Paket kaufen.
     - **Alternatives Spleißen:** Zu Laufbeginn eine von drei **Umweltbedingungen** wählen (z. B. Hitze: mehr Tempo, weniger Lebenspunkte; Nährstoffmangel: weniger Zucker, mehr Fremdgene; Säure: weniger Wachstum, mehr DNA) → Läufe werden unterschiedlich.
     - Weitere Meilensteine mit neuen Gegnertypen, neuen Zell-Strukturen in der Zellansicht oder einem neuen Gärungsweg.
   - **Tobi (25.12.): Ideen gut.** Sorge bei den Umweltbedingungen: Ein Lauf könnte schlechter werden als der vorige, und alles müsste neu ausbalanciert werden. Vorschlag Claude: Umweltbedingungen **nur mit Vorteil, ohne Nachteil** (jede verstärkt einen anderen Bereich gleich stark, z. B. +25 % Kampf, +25 % Biomasse oder +25 % Labor-Ertrag) → kein Lauf schlechter, nur anders gewichtet; oder ganz weglassen. **Tobi (25.12.): Umweltbedingungen ganz weglassen** (gute Idee, passt aber nicht zu diesem Spiel). Statt „Alternatives Spleißen“ einen anderen Meilenstein wählen.
   - **Tobi (25.12.): neue Labor-Ausbauten als Meilenstein-Belohnung** — keine neuen Ressourcen, sondern neue Boni und Kombi-Boni, die man aufwerten kann (mit den vorhandenen Cofaktoren). Vorschlag Claude, je Meilenstein ein bis zwei neue Ausbauten, additiv, viele Stufen:
     - **Pyruvat-Dehydrogenase-Komplex** (NAD⁺ + CoA): +1 % ATP und Lipide je Stufe (verbindet Glykolyse und Fettsäuresynthese über Acetyl-CoA).
     - **Acyl-Carrier-Protein** (CoA, trägt die wachsende Fettsäure): +1 % Lipide und Biomasse je Stufe. (Nicht „Fettsäure-Synthase“: so heißt schon ein Gen der Stufe 3.)
     - **Serin-Hydroxymethyltransferase** (PLP + Folat): +1 % Aminosäuren und Nukleotide je Stufe (Serin → Glycin, liefert die C1-Einheit für die Nukleotidsynthese).
     - **Succinat-Dehydrogenase** (FAD + Häm): +1 % ATP und Enzyme je Stufe (Komplex II: Citratzyklus und Atmungskette in einem).
     - **Myoglobin** (Häm): +1 % Kampf und ATP je Stufe (Sauerstoff speichern). (Nicht „Globine“: so heißen schon Gen und Struktur der Stufe 3.)
     - Namen kollidieren nicht mit vorhandenen Ausbauten (Acetyl-CoA-Carboxylase, Transaminasen, Häm-Enzyme, Methionin-Synthase gibt es schon).
     - Ausbauten mit zwei Cofaktoren kosten beide. Kein DNA-Ausbau im Labor (247). Zuordnung zu den Meilensteinen und genaue Werte mit Sim festlegen.
   - Liste mit Tobi abstimmen; zusammen mit 271 bauen.
273. **„Replikation vorbereiten“ (Nukleotide) etwas stärker (Tobi, 25.12.):** Biologisch naheliegend (dNTPs sind der Rohstoff der Kopie), und der Abbau der Fremdgene zu Nukleotiden fühlt sich dann belohnender an. „Nicht übertreiben, aber etwas anheben.“ Heute `DNA_BOOST.replikation` (`core/data/progress.ts`): +10 % je Stufe, ab Stufe 11 +5 %, Kosten ×4. **Entschieden (Vorschlag Claude): +15 % je Stufe bis Stufe 10, danach +7,5 %** (Stufe 10: ×2,5 statt ×2,0; Stufe 20: ×3,25 statt ×2,5, also etwa ×1,3 mehr). Kosten unverändert. Eukaryot-Preis in der Sim mitprüfen (zusammen mit 271).
   - **Zeitpunkt (Tobi, 25.12.): 271–273 erst bauen, wenn Tobi Eukaryot ist.** Der Eukaryot-Preis soll nicht kurz vor dem Ziel wieder steigen.

## Offene Punkte
- Welche Werte genau an der DNA hängen (Gen-Liste)
- Balancing und Zahlenkurven (Stand siehe `docs/design/balancing.md`; Rückmeldung von Tobi zur Länge der ersten Generation)
- Details zum Kampf
- Name des Spiels (Arbeitstitel: Idle Evolution)

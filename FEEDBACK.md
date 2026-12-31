# Feedback

**Nächste freie Nummer: 305.** Neue Punkte hier eintragen, Erledigtes mit ✅ nach `docs/archiv/erledigt.md` verschieben.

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
294. **Alte Stammbäume voller billiger Kampf-Gene (Tobi, 31.12., Eukaryot, hängt am Boss Welle 20):** Schon Stammbaum 1 hat sehr viele Kampf-Upgrades; als Eukaryot könnte Tobi davon sehr viele auf einmal kaufen und damit das Kampf-Balancing der Stufe 3 aushebeln. Befund im Code (korrigiert): Der Sim-Bot kauft in Stufe 3 im normalen Ablauf **alle** offenen Gene aller Stammbäume, das billigste zuerst (`sim.test.ts`, Zweig `stageOf(s) >= 3`); nur beim Start aus einem Zwischenstand (`SIM_SNAP_IN`) gibt er Rest-DNA ausschließlich für Stufe-3-Gene aus. In Stufe 2 mit Mitochondrium kauft er alte Bäume nur bis 2 % der DNA. Die Sim rechnet die alten Kampf-Gene in Stufe 3 also eher **voll** mit; dass Tobi am Wimpertierchen hängt, kann daran liegen, dass er sie (noch) nicht gekauft hat. Tobi testet es im Spiel (alles Bezahlbare in alten Bäumen kaufen) und schickt danach ein Protokoll. Dann entscheiden: (a) Bot kauft auch alte Bäume mit und Wellen neu einstellen, oder (b) Preise alter Bäume mit dem Stufen-Maßstab mitwachsen lassen, oder (c) Kampf-Gene alter Stufen in Stufe 3 abgeschwächt.
   - **Simulation v0.77.0:** Mit voller Wirkung lagen zwischen „alle alten Kampf-Gene“ und „keine“ etwa 5 Tage bis zum Wimpertierchen, und *D. caveatum* fiel ohne sie nicht. Umgesetzt ist deshalb (c): Schaden- und LP-Gene früherer Stammbäume zählen ab Stufe 3 im Kampf halb, die Wellen in Stufe 3 und 4 sind dafür leichter. Danach fällt das Wimpertierchen im Ziel-Profil nach 5 (mit) bzw. 8 Tagen (ohne), das Mimivirus nach 15 bzw. 18 Tagen, kurz vor *csaA*.
   - **Offen:** Tobis Protokoll aus dem Kampf-Test auswerten und mit diesen Zahlen vergleichen.

304. **Nach v0.78.1: Zahlen zu klein, Stoffwechsel zu kräftig, DNA-Rechnung kürzer (Tobi, 31.12.):**
   1. **Kopfleiste:** Die Zahlen sind etwas zu klein. Ursache: Piktogramm, Zahl und gleich große Einheit teilen sich bei 360 px nur 64 px, deshalb 0,67–0,74 rem (`ResourceBar.svelte`, `@container`-Regeln). **Vorschlag Claude:** Zahnrad (`.gear`) aus der oberen Zeile in die Zeile mit dem Energiebalken, rechts neben „Auto“. Jedes Kästchen gewinnt etwa 9 px, die Zahlen werden etwa 12,5 px (360) bzw. 14 px (412) groß statt 10,7 und 11,8.
   2. **Stoffwechsel-Kästchen:** Der Hintergrund ist etwas zu intensiv, die farbige Schrift teils schwer zu lesen (`MetabolismTab.svelte`, `.node` 24 %). **Vorschlag Claude:** Fläche etwa 16 %, Rahmen bleibt 85 %, Überschriften etwas aufgehellt; Auswahl und Engpass entsprechend schwächer (etwa 24 %).
   3. **Wie sich die DNA ergibt** (`GenerationTab.svelte`, Liste aus `dnaBreakdown`): nur den Wert der Biomasse und den gesamten Multiplikator zeigen, die einzelnen Faktoren zum Ausklappen. **Vorschlag Claude:** drei Zeilen „Maximale Biomasse · Basis aus 415 t“, „× Alle Boni“ (Produkt aller übrigen Faktoren) und die Summe; Tippen auf „Alle Boni“ klappt die Faktoren auf, zugeklappt beim Öffnen.

## Offene Punkte
- Welche Werte genau an der DNA hängen (Gen-Liste)
- Balancing und Zahlenkurven (Stand siehe `docs/design/balancing.md`; Rückmeldung von Tobi zur Länge der ersten Generation)
- Details zum Kampf
- Name des Spiels (Arbeitstitel: Idle Evolution)

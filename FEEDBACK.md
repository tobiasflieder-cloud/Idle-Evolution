# Feedback

**Nächste freie Nummer: 266.** Neue Punkte hier eintragen, Erledigtes mit ✅ nach `docs/archiv/erledigt.md` verschieben.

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
262. **Energie in Stufe 2 schwankt stark (Simulation v0.62.0):** Kurz vor und nach dem Mitochondrium ist ATP sehr knapp (Auslastung bis 484 %), in den letzten Generationen vor dem Eukaryoten locker (16–19 %; Ziel 50–90 %). Ein höherer fester Faktor verschärft nur den Anfang. **Offen, nicht entschieden:** erst Tobis Eindruck im Spiel abwarten. Mögliche Hebel: Bedarf mit der Genomgröße wachsen lassen oder Membran-Ertrag flacher (×1,25 je Stufe).
263. **Proto-Eukaryot zieht sich, wann wechseln? (Tobi, 24.12., Protokoll v0.62.0):** Gen 16 lief 23,9 h → 189 M DNA, Gen 17 nur 12,6 h → 659 M (×3,5). Kürzere Läufe lohnen sich mehr, weil die DNA-Gene sofort wirken. Im laufenden Lauf (Gen 18, 11 h) nach der Nacht kaum Fortschritt: Kampf steht bei Welle 48 (Boss 45 gewartet, Niederlagen bei 49), Labor kauft nur noch einzelne Stufen. Schätzung für +12 h: Biomasse ×10–100 → Basis ×1,8–3,1 (Exponent dort nur noch ≈ 0,25), Zyklen 11 → ~18 → ×1,2, Replikation/Polymerase kaum (×4 Kosten je Stufe) → gesamt etwa ×2–3,5 DNA. Ein neuer Lauf brachte zuletzt ×3,5 in 12 h → Wechsel nach ~12 h ist richtig.
   - Problem: Nach ~6–8 h fehlt im Lauf ein Ziel (Kampf-Wand, Labor ohne spürbare Wirkung).
   - **Vorschläge Claude (offen, mit Tobi abstimmen):**
     1. **DNA pro Stunde anzeigen:** im Evolution-Tab neben der DNA-Vorschau „+X DNA/h (letzte Stunde)“ und „Ø seit Laufbeginn“; sinkt die letzte Stunde deutlich unter den Schnitt → Hinweis „Wechsel lohnt sich“. Beantwortet die Frage im Spiel selbst.
     2. **Kampf als DNA-Ziel:** Wellenrekord im Lauf zählt in die DNA (z. B. +2 % je Welle über der Rekordwelle des letzten Laufs, additiv) → Bosse und Wellen lohnen sich auch spät.
     3. **Labor-Meilensteine im Lauf:** je 10 erledigte Aufträge im Lauf +X % auf etwas Spürbares (z. B. Fremdgene oder Kampf), sichtbar als Fortschrittsbalken.
   - **Tobi (24.12.): Vorschlag 2 nehmen** (Wellen über dem Rekord des letzten Laufs: +2 % DNA je Welle, additiv). 1 und 3 vorerst nicht.
   - **Tobi (24.12.): DNA-Zuwachs je Replikationszyklus soll steigen** statt fallen (heute +15 % bis Zyklus 12, danach +5 %, Knick aus Punkt 214). Vorschlag Claude: Zyklus n bringt +(10 + n) % (Zyklus 1: +11 %, 10: +20 %, 20: +30 %), additiv, kein Knick. 11 Zyklen: ×2,76 (heute ×2,65), 18 Zyklen: ×4,5 (heute ×3,1) → +12 h bringen dann ~×1,6 allein aus Zyklen, zusammen mit Biomasse ~×4, etwa gleichauf mit einem neuen Lauf (×3,5): Weiterspielen und Wechseln sind beide sinnvoll. Mit Sim prüfen (Ziel- und Vielspieler), dass sehr lange Läufe nicht davonlaufen; ggf. +(10 + n/2) %.
   - **Leitlinie Tobi (24.12.):** Tobi mag lange Läufe, aber man muss spüren, dass man etwas bekommt; die DNA ist dafür das Wichtigste. → Die DNA-Vorschau soll auch spät im Lauf sichtbar weiter steigen (Ziel: jede Stunde spürbar mehr, kein Stillstand nach 6–8 h). Lange Läufe dürfen gleichauf oder leicht besser sein als Wechseln, nicht schlechter. Daher +(10 + n) % bevorzugen, nur bei klar davonlaufender Sim abschwächen.
264. **Stammbaum: mehr Gene statt größerer Gene (Tobi, 24.12., korrigiert):** Rein psychologisch: man soll immer viel kaufen können. Gemeint sind **mehr Gene im Baum**, nicht mehr Stufen je Gen. Große bestehende Gene werden in mehrere eigene Gene (Knoten) aufgeteilt, z. B. ein Gen mit ×X wird zu 2–3 verwandten Genen mit je etwa X^(1/2) bzw. X^(1/3) (biologisch passende Teilschritte, etwa Untereinheiten eines Enzyms oder Teile eines Signalwegs), Gesamtwirkung und ungefähre Gesamtkosten bleiben gleich. Bereits gekaufte Stufen auf die neuen Gene übertragen (Speicher-Migration), niemand verliert etwas. Zusätzlich die 17 neuen kleinen Gene aus 248 (in v0.62.0 gebaut). **Konkrete Aufteilung (welche Gene, Namen, Biologie) vor dem Bau mit Tobi abstimmen.**
   - **Vorschlag Claude (24.12.):** Stufe 1: **gyrA → gyrA + gyrB** (Gyrase-Untereinheiten) · **dnaE → dnaE (α) + dnaQ (ε, Korrekturlesen) + dnaN (β-Klammer)** · **rrn → rrn (rRNA) + rpl/rps (ribosomale Proteine)** · **ptsG → ptsG + ptsHI (HPr, Enzym I)**. Stufe 2: **Histone → H2A/H2B + H3/H4** · **Sec61 → Sec61 + Signalpeptidase** · **TOR → TOR + Raptor** · **Spleißosom → U1/U2 + U4/U5/U6**. Stufe 3: **Telomerase → TERT + TERC** · **Cytochrom-c-Oxidase → mitochondriale + kerncodierte Untereinheiten** · **Kohesin → Kohesin + Separase**. Neue Teil-Gene liegen als Zweig hinter dem Original.
265. **Alle Ressourcen sollen für die DNA zählen (Tobi, 24.12.):** Für die DNA zählen am Ende nur Biomasse (Basis, Zellkern) und Nukleotide (Replikation vorbereiten), dazu Proteine über die DNA-Polymerase; Lipide und Enzyme verstärkt man ohne Grund. Mit Kampf-DNA (263) teils aufgebrochen. **Vorschlag Claude:** zwei weitere DNA-Investitionen nach dem Muster von DNA_BOOST (+10 % je Stufe, ab Stufe 11 +5 %, Kosten ×4):
   - **Membran für die Tochterzelle** (Lipide): Bei der Teilung muss die Zelle ihre Membranfläche verdoppeln, sonst entsteht keine lebensfähige Tochterzelle.
   - **DNA-Reparatur** (Enzyme): Ligase, Mismatch-Reparatur und Topoisomerasen sichern die Kopie; weniger Fehler = mehr verwertbare DNA.
   - **Tobi (24.12.): beide so nehmen.**
   - **Achtung Eukaryot-Preis:** Tobi sah am 24.12. 150 M (v0.61.0-Stand, versehentlich neu veröffentlicht, siehe unten); in v0.62.0 kostet der Eukaryot 1,5e13 (1,5 Mrd. DNA), Tobi hat 500 M. Mit 263 (Kampf-DNA, steigende Zyklen) und 265 (zwei neue DNA-Investitionen) kommt noch mehr DNA → Preis des Eukaryoten (und Mitochondrium) in der Sim neu einstellen, sonst wird Stufe 2 wieder zu kurz.
   - Damit hat jede Ressource einen DNA-Weg: Biomasse (Basis), Proteine (Polymerase), Nukleotide (Replikation), Lipide (Membran), Enzyme (Reparatur), Fremdgene/Kampf (Wellenrekord, 251).

## Offene Punkte
- Welche Werte genau an der DNA hängen (Gen-Liste)
- Balancing und Zahlenkurven (Stand siehe `docs/design/balancing.md`; Rückmeldung von Tobi zur Länge der ersten Generation)
- Details zum Kampf
- Name des Spiels (Arbeitstitel: Idle Evolution)

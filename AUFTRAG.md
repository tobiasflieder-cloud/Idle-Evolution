# Aktueller Bauauftrag

Umsetzung der offenen Punkte 23–32 aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort).

## 1. Kleinigkeiten
- **23:** Pop-up nach besiegten Wellen streichen.
- **25:** Alle Zahlen über die zentrale Formatierung (fmt), auch die Prozentwerte bei Plasmiden und Nukleoid („+15.000000000000002 %“). Alle Anzeigen auf weitere unformatierte Zahlen prüfen.
- **27:** Zahlenformat: k, M, G, danach wissenschaftlich mit e (z. B. 1,23e12). Statt „Tsd.“. Gilt überall, Biomasse behält ihre Masseneinheiten, Komma als Dezimaltrennzeichen.
- **30:** Freischalten einer Struktur gibt sofort 1 Stück.

## 2. Enzymkosten (26)
- Protease und Nuklease teurer als die Amylase (Startwerte: Protease ca. 1.000–1.500, Nuklease ca. 2.000–3.000 Proteine). Mit der Simulation prüfen.

## 3. Meilenstein-Boni im Kampf (24)
- Merkmale laufen in Blöcken von 10 Stufen: Stufe 1–9 kleiner Bonus, Stufe 10 großer Bonus (Startwert ×2).
- Anzeige: Fortschritt bis zum nächsten Meilenstein („7/10 · bei 10: ×2 Schaden“), Meilenstein-Kauf optisch hervorgehoben.
- Nur für die Kampf-Merkmale.

## 4. Benannte Meilensteine für Strukturen (28)
- Liste der Meilensteine pro Struktur steht in GAME_DESIGN.md (Zytoplasma, Zellmembran, Ribosomen, Geißel, Plasmide, Nukleoid), jeweils mit Name, Effekt und kurzer Biologie-Erklärung.
- Zusätzlich großer Boost bei 100 Stück (Startwert ×3 auf eine bestimmte Ressource).
- Karte zeigt den nächsten Meilenstein mit Fortschritt („Polysomen bei 25 Ribosomen (18/25)“). Beim Erreichen ein kurzer Hinweis.

## 5. Spezialisierung von Strukturen (29)
- Ab einer Schwelle kann eine Struktur sich zu einer höheren Form umbauen: Zellmembran → Doppelmembran, Geißel → peritriche Begeißelung, Zytoplasma → Dichtes Zytoplasma, Ribosomen → Bindungsbooster.
- Kostet viel (z. B. Proteine plus Biomasse), gibt einen dauerhaften großen Multiplikator **innerhalb der Generation**, wird beim Generationswechsel zurückgesetzt.
- Neues Aussehen der Struktur in der Zellansicht.
- **Nicht „Evolution“ nennen.** Arbeitstitel „Spezialisierung“.

## 6. Unterpunkte pro Struktur (31)
- Pfade **Ertrag** (bisherige Effizienz, ab Beginn), **Sparsamkeit** (weniger ATP-Bedarf) und **Spezial** (eigener Effekt pro Struktur, Liste in GAME_DESIGN.md).
- Sparsamkeit und Spezial werden über **Gene mit DNA** im Generations-Tab freigeschaltet, erreichbar im Schnitt in der 2. oder 3. Generation.
- Die schon gebaute Aminosäure-Synthese wird zum Spezial-Pfad des Zytoplasmas und kommt damit ebenfalls erst per Gen.
- Handy-UI: Antippen der Struktur öffnet eine Detailansicht mit allen Unterpunkten, Spezialisierung und Meilensteinen; auf der Karte bleibt nur der Kauf-Button.
- Alte Spielstände sauber übernehmen.

## 7. Generationswechsel teurer (32)
- Schwelle von 100 ng maximaler Biomasse anheben, sodass die erste Generation ca. 1–2 Stunden dauert (Startwert-Vorschlag 1–10 µg, per Simulation festlegen). DNA-Formel so anpassen, dass sich der erste Wechsel trotzdem lohnt.

## 8. Balancing
- Alles gegen die Balancing-Ziele prüfen, mit Simulation über mehrere Generationen.
- Wichtig: In Generation 1 muss sich der Aminosäure-Engpass ohne Aminosäure-Synthese lösen lassen (mehr Zytoplasma, Ertrag, Proteasen).
- Ergebnisse im Balancing-Stand dokumentieren.

## Danach
- Erledigte Punkte in der Feedback-Liste abhaken und nach „Erledigt“ verschieben.
- Entscheidungen in die passenden Abschnitte von GAME_DESIGN.md eintragen.
- Diese Datei löschen, wenn alles erledigt ist.

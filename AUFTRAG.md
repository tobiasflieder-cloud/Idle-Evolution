# Aktueller Bauauftrag

Umsetzung der offenen Punkte 57–67 aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort).
Ergebnis als **v0.11.0**.

## 1. Anzeigen verständlicher
- **Bilanz in der Leiste (57):** Aminosäuren (und alle Ressourcen mit Verbrauchern) zeigen Bildung minus Bedarf: grün „+X/s“, rot „−X/s“ bei Fehlmenge. Details beim Antippen.
- **Gärungswege auf einen Blick (58):** Pro Option eine Wertezeile mit Pfeilen und Farben auf Basis der aktuellen Zahlen (z. B. „ATP ↑ +25 % · Zuckeraufnahme ↑ ×1,3 · Schaden =“). Ehrlich anzeigen, wenn eine Option gerade nichts bringt (z. B. Milchsäure, wenn Nahrung statt Transport fehlt). Erklärtext klein darunter.
- **Stoffwechsel-Tab nach Funktion gliedern (60):** Verdauung · Aufnahme · Synthese und Speicher · Gärungsweg, jeweils mit Überschrift, einem Satz Erklärung, eigenem Icon. Optional Reiter oben im Tab.
- **Geißel: „Erreichbarer Zucker“ (61):** echte Menge in Glukose-Farbe statt „Nahrung ×162“; Begriff überall einheitlich.
- **Nukleotide und DNA als Kennzahl-Karten (62)** im Generations-Tab.
- **Tor-Hinweise mit Ort und Sprung (65):** z. B. „Braucht 3 Nukleoide (Zelle-Tab, du hast 0) · danach [7,8k Proteine]“, Antippen springt zur Struktur. Für alle Tore.

## 2. Stammbaum
- **Nach dem Generationswechsel direkt zum Stammbaum (63)**, bezahlbare Knoten hervorheben, verfügbare DNA fest oben sichtbar.
- **amyE teurer und weiter hinten (64)**; relA so umhängen, dass „Sparsamkeit“ nicht später kommt.

## 3. Balancing
- **Kampf-Merkmale teurer (59)**, erste Jägerzelle klar vor nennenswerten Merkmal-Stufen; Merkmale erst ab der ersten Jägerzelle (als Tor).
- **Stoffwechsel-Upgrades prozentual (67):** statt fester Werte ca. +1–2 % pro Stufe (Aminosäure-Transporter; Glykogen und De-novo prüfen).
- **Aminosäuren in Generation 2+ (67):** Defizit von zeitweise ~4.500/s beheben. Spielstil „alles gleichmäßig hochrüsten“ muss ohne riesige Lücke funktionieren. Erste Generation (Referenz) nicht verändern. Simulation über mehrere Generationen.

## 4. Musik und Sound (66)
- Ruhige Ambient-Musik und dezente Effekte (Kauf, Meilenstein, Spezialisierung, Kampf, Generationswechsel), per Web Audio selbst erzeugt.
- Optionen: Musik und Sound getrennt ein/aus plus Lautstärke. Start erst nach erster Berührung. Bei „Max“-Käufen nur ein Sound.

## Danach
- Version v0.11.0, CHANGELOG.md und „Was ist neu“ ergänzen.
- Erledigte Punkte abhaken und nach „Erledigt“ verschieben, Entscheidungen in GAME_DESIGN.md eintragen.
- Diese Datei löschen.

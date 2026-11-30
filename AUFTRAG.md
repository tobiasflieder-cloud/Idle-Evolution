# Aktueller Bauauftrag

Umsetzung der offenen Punkte aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort).

## 1. Genutzt statt nur Kapazität zeigen (Feedback 12)
- Zellmembran-Karte: „X von Y/s genutzt · Transportkapazität“. Ist das Nahrungsangebot der Engpass, Hinweis direkt auf der Karte („Mehr Membran bringt gerade nichts, es fehlt Nahrung: Geißeln oder Amylase“).
- Ribosomen-Karte: Auslastung zeigen, z. B. „56 % ausgelastet · es fehlen Aminosäuren“.
- Aminosäuren in der Ressourcenleiste: beim Antippen Bildung und Verbrauch getrennt zeigen („+2,2/s gebildet · −2,2/s von Ribosomen verbraucht“).
- Andere Werte, die nur eine Obergrenze sind, genauso behandeln.

## 2. Mini-Tutorial (Feedback 13)
- Kontextbezogene Hinweise als kleines Vesikel (1–2 Sätze), jeweils genau einmal, das betroffene Element pulsiert kurz. Wegtippbar, Fortschritt im Spielstand gespeichert.
- Optionen: „Tipps aus“ und „Tipps zurücksetzen“.
- Die 8 Momente stehen in GAME_DESIGN.md. Texte formulierst du (kurz, freundlich, biologisch korrekt) und listest sie danach in GAME_DESIGN.md auf, damit Tobi sie prüfen kann.

## 3. DNA-Bonus aktiv verstärken (Feedback 14)
- Generations-Tab: Aufschlüsselung, welcher Faktor wie viel DNA bringt (Biomasse, Wellen, Nukleotide, Nukleoide, neue Faktoren).
- **DNA-Polymerase** als Enzym mit Stufen: kostet Proteine, jede Stufe erhöht die DNA-Ausbeute.
- **Replikation vorbereiten:** Nukleotide aktiv investieren (statt nur den Vorrat zu zählen), mit spürbarem Effekt auf die DNA-Ausbeute.
- Beides so balancieren, dass sich Investieren lohnt, aber kein Muss für den ersten Wechsel ist.

## 4. Merkmale ohne Ausrüsten (Feedback 15)
- Slots, „Ausrüsten/Ablegen“ und die Slot-Anzeige entfernen. Alle entwickelten Merkmale wirken immer.
- Vorher/Nachher beim Verbessern bleibt.
- Alte Spielstände sauber übernehmen.

## 5. Ressourcenleiste stabil (Feedback 16)
- Festes Raster (z. B. gleich breite Spalten), damit die Kästchen nicht zwischen den Zeilen springen, wenn sich die Zahlen ändern.

## 6. Balancing nach den neuen Balancing-Zielen
- Abschnitt „Balancing-Ziele“ in GAME_DESIGN.md ist die Messlatte.
- Merkmale: Problem „Kosten ×1,8, Wirkung nur additiv“ lösen (multiplikativ oder flachere Kostenkurve).
- Simulation auch für lange Läufe (mehrere Stunden, mehrere Generationen) laufen lassen und die Ergebnisse im Balancing-Stand dokumentieren.

## Danach
- Feedback-Liste aufräumen: Die Punkte 2–7 sind laut deinem Commit umgesetzt, aber nicht abgehakt. Alles Erledigte abhaken und in einen Abschnitt „Erledigt“ ganz unten verschieben, damit oben nur Offenes steht.
- Entscheidungen in die passenden Abschnitte von GAME_DESIGN.md eintragen.
- Diese Datei löschen, wenn alles erledigt ist.

# Aktueller Bauauftrag → v0.20.0

Umsetzung der offenen Punkte 95–97 aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort).

1. **Seite bleibt stehen, nur der Inhalt scrollt (96):** `html, body` nicht scrollbar, App-Rahmen fest auf den sichtbaren Bereich, nur `main` scrollt. Ressourcenleiste oben und Navigation unten bleiben immer an ihrem Platz, keine leere Fläche unten. In allen Tabs auf dem Handy prüfen (auch wenn die Browserleiste ein- und ausfährt).
2. **Flüssiges Scrollen im Zelle-Tab (95):** Zellansicht beim Scrollen nicht über die Höhe verkleinern, sondern per `transform: scale(...)` oder in zwei Zuständen per Schwellwert; Scroll-Ereignisse höchstens einmal pro Bild verarbeiten. Ziel: so flüssig wie die anderen Tabs.
3. **Gen-Käufe spürbar stärker (97):** Gene der ersten Ebene stärker (z. B. ×1,5 bis ×2 pro Stufe bei wichtigen Produktionsgenen) und/oder etwas mehr DNA, sodass 2–4 Käufe nach einer Generation einen deutlichen Schub geben. Große Freischalt-Gene bleiben teuer. Simulation: Generation 2 soll bis zu denselben Meilensteinen etwa 1,5–2× schneller sein als Generation 1; DNA pro Wechsel bei 1 h, 2 h, 4 h Laufzeit prüfen (längerer Lauf lohnt sich, mit abnehmendem Zuwachs). Gilt sinngemäß auch für den neuen Stammbaum des Proto-Eukaryoten.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken und nach „Erledigt“ verschieben, Ergebnisse im Balancing-Stand eintragen, Tag `v0.20.0`, diese Datei löschen, committen und pushen.

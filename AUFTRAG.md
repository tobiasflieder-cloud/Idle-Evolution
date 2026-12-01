# Aktueller Bauauftrag

Umsetzung der offenen Punkte 45–56 aus der Feedback-Liste in GAME_DESIGN.md (Details stehen dort).
**In zwei Teilen bauen:** Teil 1 fertigstellen, als eigene Version committen und pushen (damit Tobi sofort testen kann), danach Teil 2 als nächste Version.

---

## Teil 1: Kleinere Sachen und Optik (v0.9.0)

1. **Ressourcenleiste entschlacken (49):** Nur Biomasse, Aminosäuren, Proteine und ATP. Nukleotide und DNA nur im Generations-Tab, Beutereste im Kampf- und Stoffwechsel-Tab. Kein Wischen mehr.
2. **Layout-Fehler (55):** Kauf-Knopf ragt aus der Strukturkarte, Strich links neben dem ATP-Balken. Alle Karten und die Leiste bei 360 px Breite prüfen.
3. **Hinweise unten statt oben (45):** Meilenstein- und andere Kurzhinweise über der Navigationsleiste, betroffene Ressource oben kurz aufleuchten lassen.
4. **Wirkung auf den Upgrade-Knöpfen (46):** z. B. „×1,25 Biomasse · [Kosten]“ statt „+1“, Stufe klein dazu. Auch bei Merkmalen und Genen.
5. **Meilenstein-Balken ab 0 (50):** Balken zeigt den Weg vom letzten zum nächsten Meilenstein.
6. **Generationswechsel mit aktueller Biomasse (52):** Schwelle muss im Moment des Wechsels vorhanden sein, Anzeige live. DNA-Ausbeute hängt weiter am Höchststand des Laufs.
7. **Effekt nach Spezialisierung (47):** Kurzer Effekt an der betroffenen Stelle der Zelle beim Schließen des Upgrade-Fensters, auch bei großen Meilensteinen (100/500/1000).
8. **Zellansicht wächst sichtbar weiter (48):** Jeder Kauf ist sichtbar. Geißeln bis 10. Verstärkungs-Runden: normal → dicker → länger → je Farbe (weiß → gelb → blau → orange → lila → grün → …) kurz/dünn → dick → dick und lang → pulsierend. Ab den Farbstufen alle 5 Käufe eine Änderung, sinngemäß für alle Elemente (Plasmide/Nukleoid weiter bei jedem Kauf). Nach 1000: neue Form, Farbstufen von vorn.

Danach: Version v0.9.0, CHANGELOG.md und „Was ist neu“ ergänzen, Punkte in der Feedback-Liste abhaken, committen und pushen.

---

## Teil 2: Die großen Systeme (v0.10.0)

Diese Punkte hängen eng zusammen, gemeinsam planen und balancieren.

1. **ATP-Überschuss beheben (51):** Ursache finden (welche Zuckerquelle wächst zu stark), Deckung meist bei 80–150 % halten, mit Phasen, in denen Energie knapp wird. Kein Bonus für Überschuss.
2. **Stoffwechsel-Upgrades (53):** Amylase/Protease/Nuklease mit Stufen, Glykogenspeicher, De-novo-Nukleotidsynthese, Aminosäure-Transporter, Gärungswege als Wahl. ATP-Überschuss nicht verschärfen.
3. **Gestaffelte Kosten und Tore (54):** Unterschiedliche Kostenkurven; Tore zwischen Zelle, Stoffwechsel und Kampf (Beispiele in GAME_DESIGN.md). Tore auf den Knöpfen klar anzeigen.
4. **Gene als Stammbaum (56):** Wurzel unten, Äste Wachstum/Stoffwechsel/Kampf/Erbgut, Kreuzungen, Kernhülle als Spitze (der Knoten selbst bleibt noch gesperrt bzw. als „bald“ markiert, der Eukaryot wird noch nicht gebaut). Bisherige Gene einsortieren, alte Spielstände sauber übernehmen.
5. **Balancing:** Alles gegen die Balancing-Ziele prüfen, Simulation über viele Generationen, Ergebnisse dokumentieren.

Danach: Version v0.10.0, CHANGELOG.md und „Was ist neu“ ergänzen, Punkte abhaken und nach „Erledigt“ verschieben, Entscheidungen in GAME_DESIGN.md eintragen, diese Datei löschen.

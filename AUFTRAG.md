# Aktueller Bauauftrag → v0.21.0 und v0.22.0

Umsetzung der offenen Punkte 98–130 aus der Feedback-Liste in GAME_DESIGN.md. **Die Details stehen dort, bitte jeden Punkt vor der Umsetzung dort nachlesen.** Zwei Teile, nacheinander, jeweils mit eigenem Tag. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

---

## Teil 1 → v0.21.0: Protokoll und Fehler

Ziel: schnell eine Version, mit der Tobi Spieldaten sammeln kann. Kein Balancing in diesem Teil.

1. **Spielprotokoll mit Export (118):** Aktionen mit Zeitstempel (Käufe aller Art mit ID, Stufe, Kosten, Bulk-Modus; Kampf-Aktionen; Reiter- und Fensterwechsel; Generationswechsel; App offen/zu inkl. Offline-Zeit) plus etwa minütlich ein Schnappschuss (Ressourcen, Raten, Generation, Stufe, Welle, Kampfkraft, ATP-Auslastung). Nur lokal, Ringpuffer etwa 7 Tage. In den Optionen „Protokoll exportieren“ (JSON, auf dem Handy über Teilen bzw. Herunterladen) und „Protokoll löschen“. Dazu ein Auswerteskript `npm run analyze -- datei.json` mit den Kennzahlen aus Punkt 118.
2. **phaC (109, 121):** phaC wirkt nur in Stufe 1. In Stufe 2 startet jede Generation bei 0 Biomasse; im Stammbaum bei phaC „gilt nur als Prokaryot“ anzeigen. In Stufe 1 den Fehler beheben, dass ein direkt nach dem Wechsel gekauftes Start-Gen nicht mehr für den Start wirkt (Differenz nachreichen oder Baum vor dem Start zeigen). Andere Start-Gene (z. B. amyE) gleich mitprüfen.
3. **Boss-Pause und „Zum Kampf“ (107):** Vor jeder Boss-Welle automatisch pausieren (auch bei „Automatisch weiter“), Boss mit Stärkevergleich und Einschätzung zeigen, Start mit „Kampf beginnen“ oder „Später“. „Zum Kampf“ im Boss-Fenster springt in den Kampf-Tab.
4. **UI-Fehler und Kleinigkeiten:** Nukleotide bei „Replikation vorbereiten“ (98), Blinken beim Öffnen der Upgrades (99), Kaufknopf nach Spezialisierung (100), Hinweise neutral statt rot (101), Meilenstein-Balken für Lysozym und Katalase (103), Zahlenformat mit T und e-Schreibweise ab 1e15 (116), Reiter „Energie“ im Stoffwechsel nach rechts (123), ×1/×10/Max-Auswahl bleibt beim Scrollen sichtbar (112, zweiter Teil).

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken und nach „Erledigt“ verschieben, Tag `v0.21.0`, committen und pushen. **Dann direkt mit Teil 2 weitermachen.**

---

## Teil 2 → v0.22.0: Balancing und neue Anzeigen

### A. Simulation zuerst

Vor den Änderungen die Simulation (`npm run sim`) so erweitern, dass sie über **15 Generationen in Stufe 1** und **mehrere Generationen in Stufe 2** Folgendes ausgibt: Welle pro Generation, Kampfkraft, DNA pro Wechsel (bei 1 h, 2 h, 4 h, 11 h Laufzeit), Generation, in der Asgard-Boss bzw. Kernhülle (und in Stufe 2 Alpha-Boss bzw. Mitochondrium-Gen) erreichbar sind, Anteil der Kampf-Biomasse an der Gesamt-Biomasse, Käufe pro Rückkehr (nach 15 min, 1 h, 4 h), Zeit bis wieder etwas bezahlbar ist, Kampfkraft-Zuwachs pro Ressource für „eine Zelle mehr“ vs. „ein Upgrade mehr“. Ergebnisse vorher und nachher im Balancing-Stand in GAME_DESIGN.md festhalten.

**Messwerte von Tobi als Abgleich** (Simulation soll diese Größenordnungen vor der Änderung ungefähr treffen): Gen 3 ca. 1k DNA; Gen 4 nach 11 h 111k DNA, Kampfkraft 7G; Gen 5 nach 20 min mg-Biomasse und Kampfkraft 10M, nach 2,5 h 4M DNA, Kampfkraft 750G, später 1e13, Biomasse g, Proteine 1e13, Enzyme G; Stufe 2: Gen 1 schon 2G DNA, Gen 2 genug für das Mitochondrium (3 Mrd.).

### B. Ziele des Balancings

1. **DNA und Stammbaum (106, 110):** Kernhülle bleibt bei 200M (Tobi: passt). DNA-Wachstum zwischen den Generationen abflachen, sodass die Kernhülle nach etwa **10–15 Generationen** erreichbar ist; lange Läufe mit abnehmendem Zuwachs. Kleiner DNA-Boost nach Gen 1, deutliche Boosts erst ab Gen 4–5. DNA-Boosts höher in den Baum und teurer. Nach jeder Generation ist nur ein Teil des Baums bezahlbar. **Steuerung nur über Kosten, keine Sperren.**
2. **Kampf und Boss (106, 108, 119):** Wellen steiler, Wellen vor dem Boss deutlich zäher, normale Wellen fallen nicht mehr sofort. Asgard-Boss etwa 10–100× stärker als die Welle davor, erreichbar nach 10–15 Generationen; Zielstärke per Simulation (Tobi nannte 1T bis 5T und hält auch ~1e18 für möglich, solange der Sprung nicht zu heftig ist). Kämpfe dauern sichtbar: normale Wellen einige Sekunden, Boss 20–30 s bei ausgeglichener Stärke (über Kampftempo regeln). Stärke-Einschätzung vor dem Boss und Fortschritt nach einer Niederlage zeigen. Zellen und Upgrades sollen beide bis zum Schluss sinnvoll sein.
3. **Beute (113):** Biomasse pro normaler Welle etwa 5–20 Sekunden Eigenproduktion, Bosse mehr; Beutereste entsprechend prüfen. Beute-Schübe dürfen die Energie nicht schlagartig einbrechen lassen (Ribosomen springen auf volle Last); im Stoffwechsel anzeigen, warum sich der Bedarf geändert hat.
4. **Upgrade-Kosten und Kaufkaskaden (102, 105, 111, 115, 125):** Enzym-Upgrades am Anfang der Enzym-Ära teurer. Upgrades in späten Läufen steiler. Kostenkurven je Upgrade-Art klar unterscheiden. Ziel wie Punkt 80: nach einer Pause etwa 5–10 sinnvolle Käufe, dann eine Weile nichts. Gen 1 als Referenz und die weiche Wand am Laufende erhalten.
5. **Weniger Upgrades gleichzeitig (104, 122):** Upgrade-Arten gestaffelt freischalten (z. B. Sparsamkeit erst ab einer bestimmten Ertrag-Stufe, Spezial danach; Enzym- und Stoffwechsel-Upgrades nacheinander). Spezialisierungen nacheinander erreichbar.
6. **Spezialisierungen (114):** Preis beim Start der Generation festlegen (Gen 3/4 als Referenz). Danach in großen Stufen aufwertbar, etwa eine zusätzliche Stufe pro Generation, nur über Kosten.
7. **×10 und Alle +1 (111, 112):** ×10 (und Max) erst ab Generation 3 mit kurzem Hinweis. „Alle +1“ beim Kampf behalten; bei den Strukturen anhand der Simulation entscheiden.
8. **Zucker und Membran (129):** Geißel/Umgebung und Membran sollen sich als Engpass abwechseln (heute ist der erreichbare Zucker immer um Größenordnungen höher).
9. **Milchsäuregärung (127):** Prüfen, ob sie bei ATP-Mangel immer gewinnt; Gärungsarten sollen eine echte Wahl bleiben.
10. **Stufe 2 (126):** DNA-Ertrag senken und/oder Kosten anheben, sodass Alpha-Boss und Mitochondrium-Gen erst nach mehreren Generationen erreichbar sind. Tempo der ersten beiden Generationen erhalten.
11. **Lipide (124):** Obergrenze des Lipid-Speichers entfernen; Lipidtröpfchen und Seipin geben stattdessen mehr Lipide pro Sekunde (Texte anpassen).

### C. Neue Anzeigen und Funktionen

1. **Kapazität und Auslastung (128):** ATP-Leiste zeigt Bildung (Kapazität) und Auslastung in %. Upgrades und Strukturkäufe zeigen ihren zusätzlichen ATP-Bedarf bzw. die Auslastung danach. Gleiches für Aminosäuren (Bildung vs. Verbrauch, Hinweis, ob ein Proteinsynthese-Upgrade einen Mangel auslöst).
2. **Reiter „Upgrades“ in der Zellübersicht (115):** alle Upgrades aller Strukturen auf einer Seite, nach Struktur gruppiert, mit Effektzeile, Kosten, Kaufknopf; bezahlbare neutral hervorgehoben; ×1/×10/Max auch hier und mitscrollend. Upgrade-Fenster bleiben.
3. **Kampfkraft immer sichtbar (120):** im Kampf-Bereich fest oben, nach jedem Kauf kurz den Zuwachs einblenden.
4. **Auto-Knopf (117):** neues teures Gen direkt vor der Kernhülle (Genregulation/Operon), erreichbar etwa in Gen 6–7. Nur für Strukturen (alles mit Biomasse bezahlt), **ohne Kampfzellen**. Schalter pro Struktur, etwa alle 5 s eine Stufe, Limit umschaltbar „Ohne Limit“ / „Limit 50 %“. In die Simulation aufnehmen.

Danach: CHANGELOG.md und „Was ist neu“, Punkte abhaken und nach „Erledigt“ verschieben, Ergebnisse der Simulation (vorher/nachher) im Balancing-Stand eintragen, Tag `v0.22.0`, **diese Datei löschen**, committen und pushen.

**Hinweis:** Punkt 130 (Stufe Eukaryot) ist nicht Teil dieses Auftrags; den planen Tobi und Claude danach gemeinsam.

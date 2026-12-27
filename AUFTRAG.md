# Bauauftrag v0.72.0: Kampf und DNA im Eukaryoten, Genom-Vorschau

Ausgangsstand ist `main` (v0.71.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, danach in `FEEDBACK.md` die **Punkte 280, 281 und 282** sowie den Stand v0.71.0 in `docs/design/balancing.md`.

## Hintergrund
Tobi würde das Mimivirus (Welle 40) schon in seiner **zweiten** Eukaryot-Generation besiegen. Er bekommt etwa 1 T DNA je Wechsel, *csaA* kostet aber 150 T. Die Simulation zeigt dasselbe:

| Ereignis | Kalendertag |
|---|---|
| Eukaryot | 22,0 |
| Mimivirus besiegt | 23,3 |
| Zellverbund | 43,6 |

Die DNA der Stufe 3 wächst je Wechsel nur ×1,0–2,5. Der Kampf ist also nach einem Tag erledigt und hat danach drei Wochen lang kein Ziel mehr, und der Weg zu 150 T fühlt sich wie Stillstand an. **Die Dauer der Stufe (etwa 3 Wochen) bleibt so.** Nur Kampf und DNA sollen sie gleichmäßig begleiten.

## 1. Wellenkurve der Stufe 3 steiler (282)
- Mach die Wellenstärke in Stufe 3 so steiler, dass die Bosse über die ganze Stufe verteilt fallen:
  - Stellschrauben: Wachstum je Welle nach der Einstiegsphase, Offset 60 und Einstiegswellen nur, wenn nötig, `MIMI.strength`, `WIMPER.strength`.
  - Die Einstiegswellen und die ersten Stunden der ersten Eukaryot-Generation bleiben ungefähr, wie sie sind (Punkt 274f).
- **Ziel** (Ziel-Profil, Kalendertage nach dem Eintritt in Stufe 3):
  - **Welle 15** (Cyanobakterium, Symbiont): in der ersten oder zweiten Generation
  - **Welle 20** (Wimpertierchen mit *Chlorella*): etwa nach einer Woche
  - **Welle 35** (UCYN-A, Symbiont): etwa nach zwei Wochen
  - **Welle 40** (Mimivirus): etwa dann, wenn *csaA* bezahlbar wird, also kurz vor dem Eintritt in den Zellverbund. Das Mimivirus darf nicht deutlich später fallen als *csaA* bezahlbar ist, sonst wartet man auf den Kampf.
- Prüfe mit den Profilen `ziel`, `dna` und `viel`. Der Vielspieler darf etwas schneller sein, aber nicht in der zweiten Generation durch sein.
- Prüfe auch Punkt 277: In späteren Generationen sollen die Symbiont-Bosse regelmäßig wieder erreicht werden, damit man die Symbionten aufwerten kann.

## 2. DNA der Stufe 3 gleichmäßiger (280, 282)
- Ziel: Jeder Wechsel in Stufe 3 bringt im Ziel-Profil etwa **×2** statt ×1,0–2,5, damit der Weg von 1 T zu 150 T sichtbar vorangeht. Die Gesamtdauer der Stufe bleibt bei etwa 3 Wochen. Wenn die DNA am Ende schneller wächst, gleiche das über den Anfang oder die Preise aus, nicht über einen späteren Eintritt.
- **Mögliche Hebel** (wähle, was in der Simulation am saubersten wirkt):
  - mehr oder stärkere DNA-Gene im Stammbaum 3, vor allem in der zweiten Hälfte der Stufe
  - ein **DNA-Bonus für Boss-Siege der Stufe 3** (Wimpertierchen, Mimivirus), z. B. als zählender Bonus „je Boss-Sieg“
  - die Wellen über dem Rekord (Punkt 263) wirken mit der steileren Kurve vermutlich schon von selbst stärker; prüfen
- Der Preis von *csaA* bleibt bei 150 T.

## 3. Genom-Strang: Vorschau des nächsten Wechsels (281)
- Auf dem Genom-Strang im Evolution-Reiter leuchtet der Bereich, den man **mit dem nächsten Wechsel erreichen würde**: aktuelle Genomgröße plus DNA-Vorschau des laufenden Laufs.
  - Die Abschnitte bis dorthin sind sichtbar hervorgehoben, z. B. mit sanft pulsierendem Leuchten in der Farbe des Strangs.
  - Der Bereich wächst live mit der Vorschau.
- Liegt in diesem Bereich ein **Meilenstein**, wird er zusätzlich hervorgehoben, mit dem Hinweis „beim nächsten Wechsel: …“ (Name und Freischaltung).
- Code: `core/genome.ts`, Strang-Ansicht im Evolution-Reiter. Die Leistung auf dem Handy muss flüssig bleiben.

## 4. Nebenbei prüfen (279)
Tobi hatte nach v0.68.0 im Eukaryoten eine sehr niedrige ATP-Auslastung. Gib in der Simulation die ATP-Auslastung der Stufe 3 an, in den ersten Stunden und später im Lauf. Ist Energie dort dauerhaft kein Thema, schlage im Abschluss eine Dämpfung vor, ohne sie zu bauen. Tobi testet das noch selbst.

## Abschluss
- **Tests:**
  - neue Wellenstärke: Mimivirus deutlich stärker als in v0.71.0, Einstiegswellen unverändert
  - DNA-Hebel
  - Vorschau-Bereich auf dem Strang, inklusive Meilenstein im Bereich
- `npm run check` und `npm test` sind grün.
- **Simulation:**
  - neue Tagesziele (Eukaryot, Welle 15/20/35, Mimivirus, *csaA* bezahlbar, Zellverbund) und DNA je Wechsel in Stufe 3
  - in `docs/design/balancing.md` ersetzen, den alten Stand nach `docs/archiv/balancing-verlauf.md`
- Version **0.72.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts` („Was ist neu“ kurz und auf Deutsch).
- Punkte 280, 281 und 282 mit ✅ nach `docs/archiv/erledigt.md`, `docs/design/eukaryot.md` nachziehen.
- Diese Datei `AUFTRAG.md` löschen.
- **Den Stand auf `main` bringen**, nach Rückfrage bei Tobi.

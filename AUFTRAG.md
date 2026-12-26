# Bauauftrag v0.68.0: Cofaktor-Leiste, Energie-Hebel, Sparsamkeit

Ausgangsstand ist `main` (v0.67.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, danach die **Punkte 275 bis 278** in `FEEDBACK.md`. Dort stehen Zahlen, Code-Stellen und Tobis Entscheidungen. Der Zellverbund (`docs/design/zellverbund.md`) ist fertig geplant, gehört aber **nicht** in diesen Auftrag.

## 1. Cofaktor-Leiste in zwei Zeilen (275)
- Die 8 Cofaktoren stehen in der Vorratsleiste des Labors bisher in einer Zeile. Der achte, Cobalamin, wird abgeschnitten.
- Neu ist ein festes Raster mit **2 Zeilen zu je 4** gleich breiten Kacheln: Piktogramm, Zahl rechtsbündig, kein waagerechtes Scrollen.
- Auf schmalen Geräten wird die Schrift etwas kleiner, die Piktogramme behalten ihre Größe.
- Das gilt an allen Stellen, an denen die Cofaktor-Vorräte angezeigt werden.
- Prüfe auf 360 px und 412 px Breite.

## 2. Energie-Hebel angleichen (276)
Heute ist die Transporter-Affinität der Membran mit Abstand der beste Hebel. Maßstab ist „Zuwachs je Verdopplung der Kosten“, also ln(Faktor) ÷ ln(Preisverhältnis):

| Hebel | heute | Wert |
|---|---|---|
| Transporter-Affinität | ×1,25 je Stufe, Preis ×1,9 | 0,35 |
| Bindeproteine | ×1,12, Preis ×2,2 | 0,14 |
| Cristae | ×1,2, Preis ×5 | 0,11 |
| Amylase | ×1,1, Preis ×2,6 | 0,10 |

Tobi hat entschieden: Die anderen Hebel werden stärker, die Membran wird nur leicht gedämpft. So wird kein Lauf schlechter.
- **Cristae** (`META` in `core/data/metabolism.ts`): ×1,2 → **×1,5** je Stufe. Text und Info anpassen.
- **Amylase** (`ENZYMES.amylase.lvl.mult`): ×1,1 → **×1,25**.
- **Bindeproteine** (Membran `special`, `core/data/structures.ts`): ×1,12 → **×1,2**.
- **Transporter-Affinität** (Membran `eff`): Preisverhältnis 1,9 → **2,2**. Die Kostensprünge an Stufe 10 und 20 (Punkt 270) bleiben.
- Gilt die Affinität auch in Stufe 2 und 3 mit eigenen Werten (Zeilen um 279 und 309 in `structures.ts`), gleiche sie im selben Sinn an.
- Ziel ist ein Wert von etwa 0,25–0,3 für alle Hebel. Die Energie-Empfehlung (`core/energy.ts`) soll danach je nach Lage verschiedene Hebel empfehlen, nicht immer die Affinität.

## 3. Sparsamkeit mit Knick statt Maximum (278)
- Heute ist `ECO_MAX` 6 (`core/tick/mults.ts`): je Stufe −15 %, danach Schluss, insgesamt ×0,38.
- Neu: Bis Stufe 6 bleibt alles unverändert. Danach senkt jede Stufe den Bedarf um **−5 %** (×0,95), und das Preisverhältnis ist ab dem Knick **×1,5** so steil.
- Untergrenze ist **×0,15** des Grundbedarfs, denn ganz ohne Energie läuft kein Stoffwechsel. Ist sie erreicht, ist der Pfad voll.
- Wie bei Punkt 269 zeigt die Anzeige ab Stufe 6 „ab Stufe 6 schwächer“, und die Vorschau zeigt die echte Wirkung. „Alle +1“ und Auto-Kauf müssen damit umgehen können.

## 4. Prüfung: Endosymbionten erreichbar? (277)
- Prüfe in der Simulation mit den Profilen `ziel`, `dna` und `viel`: In welcher Eukaryot-Generation werden die Symbiont-Bosse bei Welle 15, 20 und 35 zum ersten Mal und danach regelmäßig erreicht?
- Ziel: Welle 15 und 20 in fast jeder Generation, Welle 35 ab etwa der Mitte der Stufe.
- Liegt das deutlich daneben, passe die Wellenstärke oder die Bosse an. Trag das Ergebnis in `docs/design/balancing.md` ein.

## 5. Simulation
- Prüfe 2 und 3 zusammen. Die ATP-Auslastung darf nicht dauerhaft weit unter 100 % fallen, sonst ist Energie kein Thema mehr. Punkt 262 (ATP-Schwankung) darf nicht schlechter werden. Die Tagesziele der Stufen bleiben.
- Gib vorher und nachher an:
  - wie oft die Empfehlung auf welchen Hebel zeigt
  - die Zeit mit Energiemangel in den ersten Stunden eines Laufs
- Ersetze den Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`.

## Abschluss
- Tests für:
  - die neuen Faktoren und Preise
  - die Sparsamkeit über Stufe 6 mit der Untergrenze ×0,15
  - das Raster der Cofaktor-Leiste, falls es sich sinnvoll testen lässt
- `npm run check` und `npm test` müssen grün sein.
- Version **0.68.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. „Was ist neu“ kurz und auf Deutsch.
- Punkte 275 bis 278 mit ✅ nach `docs/archiv/erledigt.md` verschieben und `docs/design/umsetzung.md` und `docs/design/optik.md` nachziehen.
- Lösche diese Datei `AUFTRAG.md`.
- Bring den Stand auf `main`, nach Rückfrage bei Tobi wie in `CLAUDE.md`.

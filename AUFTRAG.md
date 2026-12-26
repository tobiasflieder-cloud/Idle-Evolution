# Bauauftrag v0.66.0: Eukaryot-Paket

Ausgangsstand ist `main` (v0.65.0). Lies zuerst `CLAUDE.md`, `GAME_DESIGN.md` und `docs/design/eukaryot.md`, danach **Punkt 274** (a bis f) in `FEEDBACK.md`. Die Punkte 271–273 (Genom-Strang, Meilensteine, Replikation) kommen erst in den nächsten Auftrag und gehören **nicht** hierher.

## Hintergrund
Tobi ist seit dem 26.12. Eukaryot (Gen. 22). Sein erster Eindruck: Beim Wechsel kommt nichts Neues, die spannenden Gene hängen hinter Generations-Toren, der Eukaryot sieht kaum anders aus als der Proto-Eukaryot, die Globine wirken kaum, und der Kampf ist viel zu leicht (Welle 34 nach 86 Minuten, davon nur gut 2 Minuten für Welle 10–34). Tobis Vorgaben: **Kosten statt Sperren**, **keine Regler**, **keine vielen Entscheidungen**, etwas Neues soll sich kurz und belohnend anfühlen.

## 1. Generations-Tore der Stufe 3 streichen (274a)
- In `core/data/genes.ts` fällt `gate: { type: 'generation', … }` bei folgenden Genen weg: V-ATPase (5), Arp2/3 (8), Fettsäure-Synthase (10), Virus-Elemente (10), Metabolon (12), Cycline/CDK (12), Genomduplikation (15), Cytochrom P450 (15).
- Die Reihenfolge bestimmen künftig die DNA-Preise. Stelle die Preise in der Simulation so ein, dass nichts durchrauscht: Späte Gene sollen ungefähr so spät kommen wie bisher, frühe Gene wie Lysosomen und Phagozytose aber in den ersten 1–3 Eukaryot-Generationen erreichbar sein.
- Die Stufe-2-Tore (Cofaktor 2, Spleißvarianten 3, Epigenetik 4, TOR 4) bleiben, wie sie sind.

## 2. Willkommens-Bildschirm „Eukaryot“ (274c, von Tobi bestätigt)
- Der Bildschirm erscheint einmal beim Eintritt in Stufe 3, im Stil der bisherigen Willkommens-Fenster. Er zeigt kurz und mit Piktogrammen, was neu ist: Sauerstoff, neue Gegner, Endosymbionten, Lysosomen und Hydrolasen, Phagozytose, Zellkern und Stammbaum 3.
- Was erst über ein Gen kommt, ist als „im Stammbaum“ markiert.
- Später lässt sich der Bildschirm im Evolution-Reiter noch einmal öffnen.

## 3. Endosymbionten (274e, Idee 4, Test)
Eine neue, eukaryotische Mechanik ohne Regler und ohne Verwaltung.
- **Ablauf:** Nach dem Sieg über bestimmte Bosse der Stufe 3 erscheint der Knopf **„Aufnehmen“**. Mit einem Tipp wird der besiegte Organismus zum Endosymbionten. Die Boss-Beute gibt es trotzdem, Aufnehmen kostet also nichts und verlangt keine Abwägung.
- **Dauerhaft:** Endosymbionten bleiben über Generationen, wie das Mitochondrium. Wird derselbe Symbiont in einer späteren Generation erneut aufgenommen, steigt er um eine Stufe, höchstens eine Stufe je Generation. Die Wirkung ist additiv und hat viele Stufen. Startwerte stehen unten, die genauen Werte kommen aus der Simulation.
- **Biologie** (echt, bitte in den Infotexten so erklären):
  - **Cyanobakterium → Chromatophor:** Die Amöbe *Paulinella* hat vor etwa 100 Millionen Jahren unabhängig vom Chloroplasten ein Cyanobakterium aufgenommen. Wirkung: Zucker aus Licht, etwa +15 % Zuckeraufnahme je Stufe.
  - **Stickstoff-Fixierer → Nitroplast:** Das Bakterium UCYN-A lebt in der Alge *Braarudosphaera* und wurde 2024 als Organell erkannt. Wirkung: mehr Aminosäuren, etwa +15 % je Stufe.
  - **Grünalge *Chlorella*:** Sie lebt in *Paramecium bursaria* und liefert Zucker und Sauerstoff. Wirkung: mehr Sauerstoff und mehr ATP aus der Atmung, etwa +10 % je Stufe.
- **Bosse:** Viren, Mykobakterien, Legionellen und Amöben eignen sich nicht als Symbionten. Legionellen leben zwar in Amöben, aber als Parasiten. Deshalb:
  - Welle 15 Legionellen-Biofilm → **Cyanobakterien-Matte**
  - Welle 35 Mycobacterium-Kapsel → **Stickstoff-Fixierer (UCYN-A)**
  - Das **Wimpertierchen** (Welle 20) trägt *Chlorella* in sich. Nach dem Sieg lassen sich seine Grünalgen aufnehmen.
  - Die übrigen Bosse bleiben. Gegnertyp und Profil der beiden neuen Bosse passend wählen (`BOSSES3`, `BOSS_PROFILE` in `core/data/waves.ts`, ggf. neuer Gegnertyp „Alge/Cyanobakterium“), mit eigenen Infotexten.
- **Anzeige:**
  - Im Kampf-Reiter erscheint nach dem Boss-Sieg eine gut sichtbare Karte „Aufnehmen“.
  - Ein kleiner Bereich „Endosymbionten“ zeigt Stufe und Wirkung, z. B. im Zelle- oder Evolution-Reiter.
  - In der Zellansicht sind aufgenommene Symbionten als eigene, kleine Bläschen zu sehen: der Chromatophor blaugrün, *Chlorella* grün, der Nitroplast rund.
- **Speicherstand:** neues Feld mit Standardwert in `state.ts`. Es bleibt beim Generationswechsel erhalten.
- **Auto-Kampf:** Läuft der Kampf automatisch weiter, soll das Aufnehmen nicht verloren gehen. Entweder bleibt die Karte stehen, bis Tobi tippt, oder es gibt eine Auto-Option „Symbionten automatisch aufnehmen“. Wähle die einfachere Lösung.

## 4. Kampf der Stufe 3 neu einstellen (274f)
- Heute ist `STAGE3_WAVE.offset` 26: Eine Welle n der Stufe 3 ist so stark wie Welle n + 26 der Stufe 1. Tobi hat in Stufe 2 Welle 57 geschafft, das entspricht Stufe-1-Welle 75, und er behält alle Kampf-Gene. Deshalb ist Stufe 3 schwächer als das, was er schon kann.
- Erhöhe den Offset deutlich oder lass die Wellenstärke zusätzlich mit dem Stufen-Maßstab wachsen. Startwert: Stufe-3-Welle 1 entspricht ungefähr der Stärke, die man am Ende von Stufe 2 erreicht (Offset etwa 45–50). Die Einstiegswellen (`introWaves`) anpassen.
- Ziel in der Simulation (Profile `ziel`, `dna`, `viel`): Die erste Eukaryot-Generation kommt im Kampf ähnlich voran wie die erste Proto-Generation. Welle 30 nach einigen Stunden, nicht nach Minuten, und Bosse als spürbare Hürden. Wimpertierchen (20) und Mimivirus (40) bleiben die großen Ziele der Stufe.
- Prüfe auch spätere Eukaryot-Generationen: Es darf keine Wand entstehen, an der man tagelang nicht weiterkommt.

## 5. Globine spürbar machen (274d)
- Heute steigt die Atmung um ×(1 + `OXY.globinAtp` 0,15 × ln(1 + Globine × …)) in `core/tick/eukaryote.ts`. Das flacht sofort ab und ist kaum zu spüren.
- Mach die Wirkung stärker und sichtbar, z. B. mit `globinAtp` 0,5 oder festen Schritten an den Globin-Meilensteinen. Die Vorschau beim Kauf soll eine merkliche Änderung zeigen.
- Prüfe in der Simulation, dass Energie in Stufe 3 nicht durchrauscht. Punkt 262 (ATP-Schwankung) darf nicht schlechter werden.

## 6. Eigene Optik für den Eukaryoten (274b)
In `core/cellScene.ts` und `ui/cellDraw.ts`, aufbauend auf dem Prototyp `docs/prototyp-zelle.html`. Der Eukaryot soll sich auf einen Blick vom Proto-Eukaryoten unterscheiden:
- Die Zelle ist größer, unregelmäßig und amöboid, mit langsam wandernden Scheinfüßchen (Aktin-Rand).
- Der Zellkern hat einen deutlichen Nukleolus und sichtbare Kernporen in der Hülle.
- Statt einem Mitochondrium gibt es mehrere, die von der Stufe des Gens *Mitochondriale Teilung* abhängen.
- Der Golgi erscheint als gestapelte Zisternen. Dazu ein Zentrosom mit zwei Zentriolen, Lysosomen und Peroxisomen als eigene Bläschen (sobald freigeschaltet) und die Endosymbionten (siehe 3).
- Eine eigene, etwas wärmere Farbstimmung, damit der Stufenwechsel sichtbar ist.
- Das Tempo auf dem Handy muss flüssig bleiben.

## Abschluss
- Tests:
  - Gene ohne Generations-Tor sind kaufbar.
  - Aufnehmen, Stufenaufstieg (höchstens eine Stufe je Generation) und Erhalt beim Generationswechsel funktionieren.
  - Neue Bosse an den Wellen 15 und 35.
  - Die Globine wirken stärker.
- `npm run check` und `npm test` sind grün.
- Den neuen Simulationsstand in `docs/design/balancing.md` eintragen, den alten nach `docs/archiv/balancing-verlauf.md` verschieben.
- Version **0.66.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. Die Texte für „Was ist neu“ kurz und auf Deutsch.
- Punkt 274 mit ✅ nach `docs/archiv/erledigt.md` verschieben, `docs/design/eukaryot.md` und `docs/design/optik.md` nachziehen.
- Diese Datei `AUFTRAG.md` löschen.
- Den Stand auf `main` bringen, nach Rückfrage bei Tobi wie in `CLAUDE.md`.

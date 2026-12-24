# Bauauftrag v0.63.0

Ausgangsstand: `main` (v0.62.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, dann die Punkte **263, 264 und 265** in `FEEDBACK.md`. Dort stehen Begründung, Biologie und Zahlen. Hier steht, was gebaut wird und in welcher Reihenfolge.

## Hintergrund
Tobi spielt gerade die Stufe 2 (Proto-Eukaryot). Nach 6–8 Stunden in einem Lauf fehlt ihm ein Ziel: Der Kampf steht an einer Wand, das Labor bringt kaum noch etwas, und die DNA-Vorschau steigt kaum noch. **Leitlinie von Tobi:** Er mag lange Läufe, will aber spüren, dass er etwas bekommt. Die DNA ist dafür das Wichtigste. Lange Läufe dürfen gleich gut oder etwas besser sein als ein Wechsel, aber nie schlechter. Außerdem soll jede Ressource einen Weg zur DNA haben, und der Stammbaum soll mehr Gene bekommen, damit man öfter etwas kaufen kann.

## 1. Replikationszyklen: Der Zuwachs steigt (Punkt 263)
- Heute: +15 % DNA je Zyklus bis Zyklus 12, danach +5 % (`CYCLE.dnaPer`, `dnaKnee`, `dnaPerLate` in `core/data/progress.ts`, `cycleDnaMult` in `core/cycles.ts`).
- Neu: Zyklus n bringt **+(10 + n) %**, additiv und ohne Knick. Zyklus 1 bringt +11 %, Zyklus 10 +20 %, Zyklus 20 +30 %. Faktor nach n Zyklen: 1 + Σ(10 + k)/100.
- Die Anzeige im DNA-Aufbau sowie die Vorschau „nach dem nächsten Zyklus“ (`dnaNextCycle`, `cycleDnaStep`) anpassen.
- Abschwächen auf +(10 + n/2) % nur dann, wenn die Simulation zeigt, dass sehr lange Läufe klar davonlaufen (siehe Abschnitt 5).

## 2. Kampf zählt für die DNA (Punkt 263)
- Jede Welle über der **Rekordwelle des letzten Laufs** bringt beim Wechsel **+2 % DNA**, additiv.
- Ist die höchste Welle des letzten Laufs noch nicht gespeichert, ein Feld für die letzte Generation anlegen (Standardwert in `state.ts`, für alte Spielstände die beste Welle des laufenden Laufs bzw. 0).
- Der Wert steht als eigener Faktor im DNA-Aufbau, z. B. „Wellen über dem Rekord: 3 × +2 %“. Im Kampf-Reiter dezent anzeigen: „Rekord letzter Lauf: Welle X · jede Welle darüber +2 % DNA“.

## 3. Zwei neue DNA-Investitionen (Punkt 265)
Nach dem Muster von `DNA_BOOST` (Polymerase kostet Proteine, Replikation kostet Nukleotide): +10 % je Stufe, ab Stufe 11 nur +5 %, Kosten ×4 je Stufe.
- **Membran für die Tochterzelle**, kostet **Lipide**. Info: Bei der Teilung muss die Zelle ihre Membranfläche verdoppeln, sonst entsteht keine lebensfähige Tochterzelle.
- **DNA-Reparatur**, kostet **Enzyme**. Info: Ligase, Mismatch-Reparatur und Topoisomerasen sichern die Kopie; weniger Fehler bedeuten mehr verwertbare DNA.
- Startpreise so wählen, dass beide in Stufe 1 ungefähr gleichzeitig mit den bestehenden zwei Investitionen erreichbar sind; in Stufe 2 und 3 über den Preis-Maßstab der Stufe wie die anderen.
- Anzeige wie die bestehenden DNA-Investitionen, eigener Faktor im DNA-Aufbau, Auto-Kauf wie dort, falls vorhanden.

## 4. Stammbaum: mehr Gene (Punkt 264)
Große Gene werden auf mehrere Gene aufgeteilt. Die Gesamtwirkung bei vollem Ausbau und die ungefähren Gesamtkosten bleiben gleich: Ein Faktor ×X wird bei 2 Genen zu je X^(1/2), bei 3 Genen zu je X^(1/3), additive Werte werden geteilt. Die neuen Teil-Gene hängen als Zweig hinter dem Original (Original als Eltern-Gen), mit eigenen Infotexten.
- Stufe 1: **gyrA** → gyrA + **gyrB** (Gyrase-Untereinheiten) · **dnaE** → dnaE (α) + **dnaQ** (ε, Korrekturlesen) + **dnaN** (β-Gleitklammer) · **rrn** → rrn (rRNA) + **rpl/rps** (ribosomale Proteine) · **ptsG** → ptsG + **ptsHI** (HPr und Enzym I).
- Stufe 2: **Histone** → H2A/H2B + **H3/H4** · **Sec61** → Sec61 + **Signalpeptidase** · **TOR-Kinase** → TOR + **Raptor** · **Spleißosom** → U1/U2 + **U4/U5/U6**.
- Stufe 3: **Telomerase** → TERT + **TERC** (RNA-Teil) · **Cytochrom-c-Oxidase** → mitochondriale + **kerncodierte Untereinheiten** · **Kohesin** → Kohesin + **Separase**.
- **Migration** (`SAVE_VERSION` erhöhen, `save.ts`): Gekaufte Stufen eines aufgeteilten Gens werden so übertragen, dass die Wirkung vorher und nachher gleich ist (z. B. Original behält seine Stufen und die Teil-Gene bekommen dieselbe Stufenzahl, wenn die Stufenzahlen gleich bleiben und nur der Wert je Stufe geteilt wird). Tobi darf durch das Update nichts verlieren. Test dafür.
- Die Liste ist mit Tobi besprochen. Passt ein Gen technisch nicht (z. B. Sonderwirkung, die sich nicht teilen lässt), lass es ungeteilt und vermerke das in `FEEDBACK.md`.

## 5. Balancing und Preise der Stufenwechsel
- Punkte 1–3 bringen deutlich mehr DNA. **Mitochondrium und Eukaryot** (heute 1,5e13 × `GENE_SCALE`) sowie die Kernhülle in der Simulation neu einstellen, sodass die Stufen-Tageziele aus `docs/design/balancing.md` gehalten werden und Stufe 2 nicht kürzer wird.
- Prüfen mit `SIM_PROFILE=ziel SIM_GENS=20 npm run sim` und dem Vielspieler-Profil:
  - Die DNA-Vorschau steigt in einem Lauf auch nach 8–12 Stunden noch sichtbar (in der Simulation: DNA-Zuwachs je Stunde in Stunde 10–12 mindestens etwa ein Drittel des Laufschnitts).
  - 12 Stunden weiterspielen bringt etwa so viel wie ein Wechsel nach 12 Stunden oder etwas mehr. Sehr lange Läufe (24 h und mehr) laufen nicht davon.
  - Lipide und Enzyme werden vom Bot für die neuen Investitionen genutzt (Bot-Prioritäten ergänzen).
- Den neuen Stand in `docs/design/balancing.md` ersetzen, den alten nach `docs/archiv/balancing-verlauf.md`.
- Punkt 262 (ATP-Schwankung in Stufe 2) nicht verschlimmern; wenn es sich nebenbei mit lösen lässt, gerne, sonst offen lassen.

## Abschluss
- `npm run check` und `npm test` grün.
- Version **0.63.0** in `package.json`, `CHANGELOG.md`, `src/ui/version.ts` („Was ist neu“, kurz und auf Deutsch).
- Punkte 263–265 mit ✅ nach `docs/archiv/erledigt.md`, `docs/design/` nachziehen (`umsetzung.md`, `eukaryot.md`, `balancing.md`).
- Diese Datei `AUFTRAG.md` löschen.
- Auf `main` bringen (nach Rückfrage bei Tobi wie in `CLAUDE.md`), damit das veröffentlichte Spiel aktuell ist.

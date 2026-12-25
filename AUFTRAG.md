# Bauauftrag v0.65.0

Ausgangsstand: `main` (v0.64.0). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, dann die **Punkte 269 und 270** in `FEEDBACK.md`. Tobis Grundsatz dazu: **Kosten statt Sperren** (siehe `UEBERGABE_CHAT.md`).

## Hintergrund
Tobi findet die DNA jetzt in Ordnung. Zäh fühlen sich zwei andere Dinge an:
1. Die Stoffwechsel-Enzyme schaltet man am Anfang eines Laufs schnell frei und baut sie ebenso schnell voll aus. Danach gibt es im Stoffwechsel nichts mehr zu tun.
2. Am Anfang jedes Laufs hängen Amylase, Kampf und Plasmamembran aneinander. Bis Welle 20 geschafft ist, herrscht dauerhaft Energiemangel.

## 1. Stoffwechsel ohne festes Maximum (Punkt 269)
- Betroffen ist `META` in `core/data/metabolism.ts`: Anabolismus (40), Aminosäure-Transporter (25), Glykogen (10), De novo (20), Qualitätskontrolle (25), Lipidtröpfchen (20), Cristae (12). Das alte `max` wird zur **Knickstufe**.
- Bis zur Knickstufe bleibt alles wie bisher.
- Jede Stufe über dem Knick:
  - bringt ⅓ der bisherigen Wirkung je Stufe: additiv also Wert/3, bei einem Faktor Faktor^(1/3);
  - kostet steiler, nämlich Preisverhältnis × 1,5 ab dem Knick (Startwert, die Simulation entscheidet).
- Auch die ATP-Kosten je Stufe (z. B. `aaAtpShare`, `nucAtpShare`, `anabAtp`) wachsen über dem Knick nur mit ⅓. Sonst wird die Stufe zur Falle.
- **Glykogen:** Prüfe, ob eine offene Obergrenze dort Sinn ergibt. Das Glykogen ist ein Speicher, und `glyMobilize` ist auf 0,5 begrenzt. Ergibt sie keinen Sinn, bleibt Glykogen begrenzt. Vermerke das dann in `FEEDBACK.md`.
- **Anzeige:** keine „Max“-Markierung mehr. Ab dem Knick steht ein kleiner Hinweis da, z. B. „ab Stufe 40 schwächer“. Die Vorschau der nächsten Stufe zeigt die echte, kleinere Wirkung. Auto-Kauf und „Alle +1“ müssen mit offenen Stufen umgehen können.
- Alte Spielstände haben höchstens das alte Maximum, deshalb ist keine Migration nötig.

## 2. Keine Sperren mehr in der Energie-Kette (Punkt 270)
- `structures.ts`, `membran.eff.gates`: Das Tor ab Stufe 10 (Welle 10) und das Tor ab Stufe 20 (Amylase Stufe 5) fallen weg.
- `metabolism.ts`, `ENZYMES.amylase.lvl.gates`: Das Tor ab Stufe 5 (Welle 20) fällt weg.
- Dafür springen die Kosten an den alten Torstufen, damit es nicht durchrauscht: Membran-Affinität ab Stufe 10 und ab Stufe 20, Amylase ab Stufe 5, jeweils etwa ×3 (Startwert, die Simulation entscheidet). Wenn es sauberer ist, kann der Sprung auch ein steileres Preisverhältnis ab dieser Stufe sein.
- Die Stoffwechsel-Upgrades, die an Amylase-Stufen hängen (Anabolismus ab 2, Aminosäure-Transporter ab 3, Glykogen ab 4), bleiben so. Sie kommen damit von selbst früher.
- Die Energie-Empfehlung (`core/energy.ts`) und die Texte zu den Toren anpassen, falls sie die alten Bedingungen nennen.

## 3. Simulation
- Prüfe mit `SIM_PROFILE=ziel SIM_GENS=20`, mit `dna` und mit `viel`:
  - Die Tagesziele der Stufen bleiben in `docs/design/balancing.md` (Asgard, Proto-Eukaryot, Mitochondrium, Eukaryot) etwa gleich.
  - Die ATP-Auslastung in den ersten 2 Stunden eines Laufs liegt nicht mehr dauerhaft über 100 %. Gib den Anteil der Zeit über 100 % vorher und nachher an.
  - In Stunde 4–12 eines Laufs fällt das Kauftempo im Stoffwechsel nicht auf null. Gib die Käufe pro Stunde vorher und nachher an.
- Punkt 262 (ATP-Schwankung in Stufe 2) darf nicht schlechter werden.
- Ersetze den neuen Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`.

## Abschluss
- Tests: Wirkung und Kosten über dem Knick, Membran und Amylase ohne Tore kaufbar, Kostensprung an den alten Torstufen.
- `npm run check` und `npm test` müssen grün sein.
- Version **0.65.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts` („Was ist neu“ kurz und auf Deutsch).
- Punkte 269 und 270 mit ✅ nach `docs/archiv/erledigt.md` verschieben, `docs/design/umsetzung.md` nachziehen.
- Lösche diese Datei `AUFTRAG.md`.
- Bring den Stand auf `main`, nach Rückfrage bei Tobi wie in `CLAUDE.md`.

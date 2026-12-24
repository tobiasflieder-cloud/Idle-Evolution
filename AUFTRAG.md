# Bauauftrag v0.64.0

Ausgangsstand: `main` (v0.63.1). Lies zuerst `CLAUDE.md` und `GAME_DESIGN.md`, dann **Punkt 268** in `FEEDBACK.md` (Begründung und Zahlen). Punkt 267 bleibt unverändert offen: keine Zwischenziele, keine Anzeige „DNA pro Stunde“, keine schnelleren Zyklen.

## Hintergrund
Tobi ist seit dem 19.12. Proto-Eukaryot und hat alle DNA-Gene der Stufe 2 voll ausgebaut: H2A/H2B, H3/H4, Lamin und Topo II. Die übrigen Gene wirken nur über die Biomasse, und deren Exponent in der DNA-Formel liegt bei etwa 0,25. Jeder Wechsel bringt deshalb nur noch etwa ×1,3–1,5 statt ×2,4–3. Seine DNA-Vorschau liegt nach 4,5 Stunden bei 6,06 G, der letzte Wechsel brachte 10,9 G, der Eukaryot kostet 120 G. Das wären 6–8 Wechsel ohne einen Hebel. Die Simulation hat das nicht gezeigt, weil der Bot die DNA-Gene später ausbaut.

## 1. Neue DNA-Gene im Stammbaum der Stufe 2
Vier neue Gene im Zweig `erbgut`, nach dem Muster von H2A/H2B: additiv über `add` (DNA-Faktor beim Generationswechsel), viele Stufen, Preis steigt je Stufe. Wo sie im Baum hängen, legst du so fest, dass sie nach den Histonen kommen und sich nicht alle gleichzeitig freischalten.
- **ORC (Origin-Erkennung):** Der Origin Recognition Complex markiert die Startpunkte der Replikation. Eukaryoten kopieren ihre langen Chromosomen von vielen Origins gleichzeitig, sonst dauerte eine Kopie Wochen.
- **MCM-Helikase:** Der MCM2–7-Ring wird am Origin geladen und öffnet die Doppelhelix, damit die Polymerase kopieren kann. Die passende Eltern-Beziehung ist ORC → MCM, biologisch ist das genau die Reihenfolge.
- **Kondensin:** Verdichtet die Chromosomen vor der Teilung, damit sie sich sauber trennen lassen. Nicht mit Kohesin verwechseln, das in Stufe 3 die Schwesterchromatiden zusammenhält.
- **Kernporen-Vorläufer:** Frühe Kernporen bringen Proteine und Nukleotide in den Kern und mRNA heraus. Abgrenzung zu den Kernporen (`nup`) der Stufe 3: Diese hier sind einfache Vorläufer, und der Text soll das sagen. Wirkt auf die DNA, nicht über den Zellkern-Faktor, damit `nup` nicht doppelt zählt.
- **Größenordnung:** Alle vier zusammen voll ausgebaut ungefähr so viel wie H2A/H2B und H3/H4 zusammen (×1,9), eher etwas mehr. Die genauen Werte kommen aus der Simulation (Abschnitt 2). Die Preise sollen so steigen, dass man nach jedem Wechsel einige Stufen kaufen kann und die Gene erst gegen Ende der Stufe 2 voll werden.
- Infotexte im Stil der anderen Gene, mit der Biologie oben und der Wirkung in Zahlen („Je Stufe +… DNA-Faktor beim Generationswechsel“).

## 2. Eukaryot-Preis mit einem Bot „DNA zuerst“
- Neues Simulationsprofil (z. B. `SIM_PROFILE=dna`) oder ein Schalter für den Bot: Der Bot kauft im Stammbaum die DNA-Gene zuerst und voll, wie Tobi. Sonst gleicher Tagesablauf wie das Ziel-Profil (6 Besuche à 10 min).
- Den Preis für Eukaryot (heute `baseCost` 1,2e15, also 120 G gezeigt) und wenn nötig für das Mitochondrium so einstellen, dass in **beiden** Profilen (Ziel-Profil und „DNA zuerst“) gilt:
  - Vom Proto-Eukaryoten zum Eukaryoten dauert es 8–12 Kalendertage (Tagesziele in `docs/design/balancing.md`), mit dem Profil „DNA zuerst“ eher am unteren Ende.
  - Jeder Wechsel in Stufe 2 bringt mindestens etwa ×2, auch nachdem die alten DNA-Gene voll sind. Es gibt keine Strecke mit mehreren Wechseln unter ×1,5.
  - Nach jedem Wechsel lässt sich im Stammbaum etwas Sinnvolles kaufen.
- Prüfen auch mit dem Vielspieler-Profil (`SIM_PROFILE=viel`): kein Durchrauschen.
- **Tobis aktuellen Stand berücksichtigen:** Er ist seit dem 19.12. Proto und hat 10,9 G beim letzten Wechsel bekommen. Mit den neuen Genen und dem neuen Preis soll er den Eukaryoten in etwa 3–5 Wechseln erreichen.
- Neuen Stand in `docs/design/balancing.md` ersetzen, den alten nach `docs/archiv/balancing-verlauf.md`.

## Abschluss
- Tests für die vier Gene (Wirkung, Eltern, Speicherstand ohne die Gene lädt mit Stufe 0).
- `npm run check` und `npm test` grün.
- Version **0.64.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts` („Was ist neu“ auf Deutsch, kurz).
- Punkt 268 mit ✅ nach `docs/archiv/erledigt.md`, `docs/design/eukaryot.md` nachziehen.
- Diese Datei `AUFTRAG.md` löschen.
- Auf `main` bringen (nach Rückfrage bei Tobi wie in `CLAUDE.md`).

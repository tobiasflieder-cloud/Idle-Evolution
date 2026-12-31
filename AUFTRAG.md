# Bauauftrag v0.78.0: Labor überarbeitet, Kampf-Ausbauten im Labor, Genom-Strang mit Bonus je Abschnitt, ruhigere Kopfleiste, alle Wirkungen auf den Kacheln

Ausgangsstand: `main` (v0.77.0). Lies `CLAUDE.md`, `GAME_DESIGN.md` und in `FEEDBACK.md` die **Punkte 299, 300, 301 und 302**. Halte dich an `docs/design/optik.md`.

## 1. Labor überarbeiten (302)
Alle Wirkungs-Ausbauten in `core/synth.ts` haben `max: 100`. Tobi ist bei vielen am Ende, danach hat das Labor kein Ziel mehr.
- **Kosten statt Sperren** (wie bei Punkt 269 und 278):
  - Stufe 100 wird bei allen Wirkungs-Ausbauten sowie bei Tempo und Ertrag zur **Knickstufe**, nach oben offen.
  - Über dem Knick bringt jede Stufe ⅓ der bisherigen Wirkung, und der Preis steigt steiler (Startwert: Preisverhältnis ×1,5).
  - Die Meilenstein-Sprünge gehen kleiner weiter, z. B. ×1,1 bei 150, 200, 300 und so weiter.
  - Anzeige als Marke (Punkt 298, Teil 4), z. B. „112 · Knick 100“.
  - Bestehende Spielstände brauchen keine Migration.
- **Tempo und Ertrag schwächer**, von Tobi gewünscht, auch wenn seine Aufträge dadurch langsamer werden:
  - `tempo` und `ertrag`: **+1 % je Stufe** (statt 2 %), **×1,1 alle 25 Stufen** (statt ×1,2). Bei Stufe 100 ergibt das je ×2,9 statt ×6,2.
  - Die Auftragsdauern (`RECIPE.dur`) werden **etwa ×1,5** so lang.
  - Prüfe in der Simulation, dass neue Spieler in Stufe 2 nicht zu wenig Cofaktoren je Stunde bekommen. Passe sonst die Erträge je Auftrag an.
- **Zwei neue Kampf-Ausbauten** (ab Stufe 3, sobald die Lysosomen da sind, also nach der V-ATPase). Beide additiv, mit vielen Stufen, mit Knickstufe wie oben:
  - **NADPH-Oxidase (oxidativer Burst)**, bezahlt mit **FAD + Häm**: **Schaden der Jägerzellen +1 % je Stufe**. Biologie: Fresszellen (Amöben wie *Dictyostelium*, aber auch unsere Neutrophilen) bilden damit Superoxid in der Nahrungsvakuole und töten aufgenommene Bakterien.
  - **Myeloperoxidase**, bezahlt mit **Häm**: **mehr Schaden gegen zähe Gegner** (Biofilm, Mykobakterien, Bosse mit vielen LP), z. B. +1,5 % je Stufe gegen diese Profile. Biologie: Sie macht aus Wasserstoffperoxid und Chlorid Hypochlorit, also Bleiche.
- **Erfahrung prüfen:** Wachsen die Cofaktor-Erträge (Erfahrung der Synthesewege, Ertrag) so mit, dass man über Stufe 100 hinaus vorankommt? Gib im Abschluss an, wie lange man ungefähr von Stufe 100 bis 150 braucht.

## 2. Genom-Strang: Bonus je Abschnitt sichtbar (299)
- Unter jedem Abschnitt steht klein, was er bringt, z. B. „×1,18 · +1 %“. Meilenstein-Abschnitte zeigen zusätzlich ihr Symbol bzw. ihren Namen.
- **Tippen auf einen Abschnitt** öffnet ein kleines Fenster mit dem Bonus dieses Abschnitts (auf alles und DNA), der Schwelle in kbp und, falls vorhanden, dem Meilenstein mit seiner Freischaltung.
- Direkt unter der Überschrift steht eine Zeile: **„Je Abschnitt: ×… auf alles · +1 % DNA“**.

## 3. Kopfleiste: gleich große Zahlen, keine farbige Schrift (300)
- **Farbige Schrift entfällt.** Werte sind weiß, Raten darunter hellgrau. Die Ressource erkennt man am **farbigen Hintergrund bzw. Rahmen und am Piktogramm**. Warnungen wie „AS“ bleiben farbig.
- **Alle Werte der Kopfleiste gleich groß:** eine feste Schriftgröße, die auch für die längste Form passt (z. B. „2,48e20 U“), ohne automatische Verkleinerung. Die Einheit „U“ darf kleiner gesetzt sein. Prüfe das auf 360 und 412 px.
- Ändere die Regel in `docs/design/optik.md`: **Die Farbe der Ressource zeigen Hintergrund, Rahmen und Piktogramm, nicht die Schrift.** Das gilt auch für Kacheln, Tabellen, Labor und Kampf. Nimm die farbige Schrift aus v0.77.0 (Punkt 298, Teil 3) dort zurück.

## 4. Kacheln zeigen alle Wirkungen (301)
- Auf jeder Struktur-Kachel stehen **alle** Wirkungen als kleine Marken mit Piktogramm, im Stil der vorhandenen Marken. Keine Wirkung darf nur im Info-Fenster stehen. Beispiele:
  - **Golgi:** „Enzyme ×…“ und eine Kampf-Marke „Schaden ×…“. Heute fehlt der Schaden absichtlich, siehe `case 'golgi'` in `ui/structInfo.ts`.
  - **Globine:** „ATP ×6,25“ und „Gift ×0,52“ als Marken statt Fließtext.
- Prüfe alle Kacheln: Vergleiche die Kurzform in `structInfo.ts` mit der vollständigen Erklärung. Bei Platzmangel ist eine zweite Zeile mit Marken erlaubt.

## Abschluss
- **Tests:** Knickstufe im Labor (Wirkung und Preis über 100), neue Werte für Tempo und Ertrag, die beiden Kampf-Ausbauten (Freischaltung, Wirkung, Gegnerprofil bei der Myeloperoxidase), Bonus je Genom-Abschnitt, Golgi-Kachel mit Schaden.
- `npm run check` und `npm test` müssen grün sein.
- **Simulation** mit den Profilen `ziel`, `dna` und `viel`: Cofaktoren je Stunde vorher und nachher, Dauer bis Labor-Stufe 100, Boss-Tage der Stufe 3 (mit den neuen Kampf-Ausbauten) und die Tagesziele. Ersetze den Stand in `docs/design/balancing.md` und verschiebe den alten nach `docs/archiv/balancing-verlauf.md`.
- Version **0.78.0** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`. In „Was ist neu“ ehrlich erwähnen, dass Laborausbauten jetzt langsamer gehen.
- Punkte 299–302 mit ✅ nach `docs/archiv/erledigt.md` verschieben. `docs/design/biosynthese.md` und `docs/design/optik.md` nachziehen.
- Lösche `AUFTRAG.md`.
- **Bring den Stand auf `main`**, nach Rückfrage bei Tobi.

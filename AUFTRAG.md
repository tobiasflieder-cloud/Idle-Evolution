# Bauauftrag v0.78.1: Kopfleiste und Stoffwechsel-Kästchen reparieren

Ausgangsstand: `main` (v0.78.0). Lies `CLAUDE.md` und **Punkt 303** in `FEEDBACK.md`. Vorlage für die Kästchen: `docs/entwuerfe/stoffwechsel-vergleich.png`, mittlere Zeile „Vorschlag“.

## Hintergrund
Mit v0.78.0 (Punkt 300) wurde die Kopfleiste geändert, und Tobi findet das Ergebnis „katastrophal“:
- Die Piktogramme sind ein blasses Wasserzeichen unten rechts (`.line1 .ic` absolut positioniert, `opacity 0.32`).
- Die Einheiten sind kleiner gesetzt (`.val small` mit 0,72 em).

Außerdem wirken die Stoffwechsel-Kästchen blasser, weil Werte und Untertitel jetzt weiß bzw. grau sind.

## 1. Kopfleiste (`ui/components/ResourceBar.svelte`)
- Das Piktogramm steht wieder **vorn links neben der Zahl**, voll sichtbar und in der Farbe der Ressource, so wie bis v0.77.0. Kein Wasserzeichen.
- Die Einheit ist **gleich groß wie die Zahl**, also keine kleinere Schrift für „U“, „kg“, „T“ usw.
- So bleibt es: **weiße Schrift** für die Werte, hellgraue für die Raten, **eine feste Schriftgröße für alle Werte** (Punkt 300), Warnungen wie „AS“ farbig.
- Prüfe auf 360 und 412 px mit langen Werten wie „2,36e22 U“ und „+1,54e18 U/s“. Ist es zu eng, verkleinerst du lieber alle Werte gleich ein wenig, als einzelne zu verkleinern oder das Piktogramm zu verstecken.

## 2. Stoffwechsel-Kästchen (`ui/tabs/MetabolismTab.svelte`, `.node`, `.nl`, `.nv`, `.nc`)
- **Hintergrund** etwa 24 % der Ressourcenfarbe (`color-mix`), **Rahmen** etwa 85 %.
- **Überschrift** (`.nl`, z. B. „Energie“, „Lipide“, „Wachstum“) in der **Ressourcenfarbe**.
- **Wert** (`.nv`) weiß, **Untertitel** (`.nc`) grau, Upgrade-Zeile weiß wie bisher.
- Zustände prüfen: ausgewählt (`.on`), Engpass (`.bad`, rot), knapp (`.lim`). Sie müssen auf der kräftigeren Fläche gut erkennbar bleiben.

## 3. Regel in `docs/design/optik.md`
Ergänze: Die Farbe der Ressource zeigen Fläche, Rahmen, Piktogramm und gegebenenfalls Überschriften. Werte sind weiß. Piktogramme werden nie als Wasserzeichen gezeigt, und Einheiten sind so groß wie die Zahl.

## Abschluss
- `npm run check` und `npm test` müssen grün sein.
- Version **0.78.1** in `package.json`, `CHANGELOG.md` und `src/ui/version.ts`.
- Punkt 303 mit ✅ nach `docs/archiv/erledigt.md` verschieben.
- `AUFTRAG.md` löschen.
- **Den Stand auf `main` bringen**, nach Rückfrage bei Tobi.

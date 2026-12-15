# Aktueller Bauauftrag → v0.42.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**, dort unter **„Feedback-Liste (offen)“** die Punkte **193 und 194** (Diagnosen und Entscheidungen), dazu Punkt 171/192 (DNA-Ziel, Pacing) und die Oberflächen-Grundregeln (Punkt 167/168/182).
- **Nicht** Teil dieses Auftrags: Stufe Zellverbund (nur Planung) und „Ideen für später“.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` mit `METAS`/`anabol`, `PRESTIGE` inkl. `dnaPerWave`; `actions.ts` mit `dnaBreakdown`, `quoteMeta`, `upBudget`; `tick.ts`; `state.ts`; `save.ts`), Oberfläche in `src/ui` (`tabs/EvolutionTab.svelte` mit der Karte Generation, `tabs/MetabolismTab.svelte`). „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check`, `npm test`, `npm run sim` (beide Profile: Bot und „Tobi-Profil“; Ergebnisse im Balancing-Stand).
- **Spielstände:** Tobi spielt ein neues Spiel (Stufe 1); es muss weiterlaufen. Laufende Generation beim Update: Zyklen sinnvoll nachrechnen (z. B. aus bisheriger Laufzeit und Biomasse; Nukleotid-Bedingung für bereits vergangene Zyklen erlassen) oder bei 0 beginnen, aber ohne dass die DNA-Vorschau plötzlich stark einbricht. Migration in `save.ts`.
- **Aktueller Stand:** v0.41.0. Punkt 77 ist nur eine Beobachtung, Punkt 174 nur beobachten.

## 1. Umfang

1. **Anabolismus-Enzyme teurer (193):** `anabol` ist ein langfristiger Hebel: deutlich steilere Kostenkurve (Richtwert ×2 bis ×2,5 je Stufe) und/oder höherer Grundpreis, ggf. Stufen-Deckel, der mit Generation/Genen steigt. Prüfen **getrennt für die Protein-Phase** (vor *groEL*, bezahlt mit Proteinen) **und die Enzym-Phase**: je Generation einige Stufen, ATP spürbares Gegengewicht. Andere Stoffwechsel-Upgrades (Aminosäure-Transporter, Nukleotidsynthese, Qualitätskontrolle) mit derselben Kennzahl prüfen und bei Bedarf anpassen. Neue Sim-Kennzahl: Anteil gekaufter Stufen je Upgrade nach 1 h und am Ende der Generation.
2. **Replikationszyklen (194):**
   - Ein Zyklus ist abgeschlossen, wenn **alle drei** Bedingungen erfüllt sind: **Biomasse** (Schwelle verdoppelt sich je Zyklus), **Zeit** seit dem vorigen Zyklus (steigt je Zyklus) und **Nukleotide** (Menge steigt je Zyklus, wird beim Abschluss verbraucht).
   - Neuer Faktor **„Replikationszyklen“** in `dnaBreakdown` (+x % je Zyklus, addiert); der Faktor **„Besiegte Wellen“ entfällt** (`PRESTIGE.dnaPerWave`). Sonst bleibt die Formel (Biomasse-Basis, Nukleoide, DNA-Investitionen, Gene, Rekord-Dämpfung).
   - Zähler der Zyklen im Lauf speichern, beim Generationswechsel zurücksetzen; im Protokoll einen Eintrag je abgeschlossenem Zyklus.
   - **Anzeige** im Evolution-Reiter (Karte Generation): „Replikationszyklus n abgeschlossen, Zyklus n+1 bei X (Biomasse), Y Nukleotide und frühestens in Z min“, **drei Balken** (Biomasse, Zeit, Nukleotide); DNA-Vorschau zeigt, was der nächste Zyklus bringt. Kleiner Hinweis (z. B. Abzeichen am Reiter Evolution), wenn ein Zyklus abgeschlossen wurde. Nukleotid-Verbrauch der Zyklen im Stoffwechsel-Glied „Nukleotide“ als Verbraucher zeigen.
   - Texte im Kampf/DNA-Bereich, die die Wellen als DNA-Bonus nennen, anpassen.
3. **Balancing:** Richtwert 10–30 Zyklen in einer Generation von 4–14 h; Nukleotide meist nicht die letzte offene Bedingung; DNA-Ziel ×2–4 je Wechsel (Punkt 171) und Pacing aus Punkt 192 halten; Asgard etwa Generation 11–13, Eukaryot lang.

## 2. Simulation

`npm run sim` mit beiden Profilen ab Spielstart über alle Stufen; neue Kennzahlen (Zyklen je Generation, welche Bedingung zuletzt erfüllt wird, Anteil gekaufter Stoffwechsel-Stufen). Vorher/Nachher im Balancing-Stand eintragen.

## 3. Abschluss

`npm run check` und `npm test` grün (Tests: Zyklus nur bei allen drei Bedingungen, Nukleotid-Verbrauch, Reset beim Wechsel, DNA-Faktor ohne Wellen, Migration). Auf 360 px und ≈ 412 px prüfen. `package.json` 0.42.0, CHANGELOG.md (Commit v0.41.0 in der Tabelle nachtragen), „Was ist neu“ (kurz, für Tobi verständlich). Punkte 193 und 194 abhaken und nach „Erledigt“. Commit „v0.42.0: …“, Tag `v0.42.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

# Aktueller Bauauftrag → v0.25.0 und v0.26.0

Dieser Auftrag ist so geschrieben, dass eine **neue Claude-Code-Sitzung ohne Vorwissen** damit arbeiten kann. Er hat **zwei Teile mit je eigener Version**. Erst Teil A vollständig abschließen (inkl. Tag und Push), dann Teil B.

## 0. Einstieg (zuerst lesen)

- **Projekt:** „Idle Evolution“, ein Idle-Spiel für das Handy (mobile-first, Hochformat, Touch) mit Biologie-Thema. Auftraggeber ist Tobi (Molekularbiologe). Die Biologie soll stimmen: vereinfacht, aber nicht falsch.
- **Branch:** `claude/confident-bohr-844pwg`. Zuerst `git pull` auf diesem Branch, dort arbeiten, committen und pushen.
- **Lies zuerst** `CLAUDE.md` und **`GAME_DESIGN.md`**:
  - Für Teil A unter **„Feedback-Liste (offen)“** die Punkte **146, 147, 148** (genaue Beschreibung und Diagnose).
  - Für Teil B im Abschnitt **„Stufe 2: Eukaryot“** den gesamten Block **„Planung Stufe Eukaryot (Tobi, 9.12.)“** sowie „Fahrplan der Evolutionsstufen“ (Punkt 2b) und die Umsetzung des Proto-Eukaryoten (v0.19.0) als Vorbild.
  - Dieser Auftrag fasst nur zusammen und legt die Reihenfolge fest. Bei Widersprüchen gilt GAME_DESIGN.md; Unklares kurz in GAME_DESIGN.md als Annahme notieren.
- **Technik:** Svelte 5 + TypeScript + Vite (PWA). Spiellogik in `src/core` (`data.ts` Werte und Inhalte, `tick.ts` Simulation pro Tick, `actions.ts` Käufe, Kosten und Vorschau, `state.ts` Spielstand, `save.ts` Speichern/Migration, `num.ts` Zahlenformat). Oberfläche in `src/ui` (`App.svelte`, `game.svelte.ts`, `log.ts`, `tabs/*`, `components/*`, `combatArt.ts`). Versionstexte „Was ist neu“ in `src/ui/version.ts`.
- **Werkzeuge:** `npm run check` (Typen), `npm test` (Tests), `npm run sim` (Balancing-Simulation, z. B. `SIM_GENS=40 npm run sim`; Ergebnisse im Abschnitt „Balancing-Stand“ in GAME_DESIGN.md), `npm run analyze -- datei.json` (Auswertung eines Spielprotokolls).
- **Spielstände:** Tobi spielt mit einem bestehenden Spielstand. Nichts darf beim Laden abstürzen oder verloren gehen; Änderungen brauchen eine saubere Migration in `save.ts` (Spielstand-Version hochzählen).
- **Aktueller Stand:** v0.24.0. Punkt 77 ist nur eine Beobachtung und wird nicht gebaut.

---

# Teil A → v0.25.0: Punkte 146–148

1. **Kampf-Kopfzeile mit Vorräten (146):** In die feste Kopfzeile des Kampf-Reiters (`row-head sticky` in `src/ui/tabs/CombatTab.svelte`) eine kompakte Zeile mit Icon + Zahl für **Fremdgene, Proteine, Beutereste** (Enzyme dazu, sobald Kampf-Enzyme freigeschaltet sind). Fehlt etwas für das nächste Upgrade, Zahl in der Mangelfarbe. Kopfzeile so niedrig wie möglich. Große Kacheln oben bleiben.
2. **Upgrade-Wege verteilen (147):**
   - **Spezial-Pfad entfällt in Stufe 1 und Stufe 2** (Proto-Eukaryot) und kommt erst mit der Stufe Eukaryot (Teil B, Gen *Genomduplikation*).
   - **Spezialisierungen** bleiben in Stufe 1, Gen *rpoS* rückt weiter nach hinten im Stammbaum (höhere Ebene, z. B. nach *relA*, höhere DNA-Kosten), typischerweise erst etwa Generation 3–4. Schwellen und Tore bleiben.
   - Gen *Paraloge Gene* verliert seine Freischalt-Wirkung: neue sinnvolle Wirkung geben oder umbauen; Stammbaum muss erreichbar bleiben (*tra*, *IS-Elemente* hängen daran). Entscheidung in GAME_DESIGN.md notieren.
   - Filter „Spezial“: in Stufe 1/2 nur Spezialisierungen, gesperrt bis *rpoS*.
   - **Migration:** gekaufte Spezial-Pfad-Stufen entfernen und Kosten erstatten; *Paraloge Gene* erstatten bzw. umdeuten.
3. **Mitochondrium wirkt sofort und dauerhaft (148):** Mit Alpha-Sieg + Gen *Mitochondrium* wirkt die **Zellatmung sofort im Proto-Eukaryoten** (Glukose → etwa 30 statt 2 ATP; genaue Zahl per Simulation) plus Biomasse-Bonus. **Dauerhaft** in jeder folgenden Generation von Anfang an. **Kein Sauerstoff-Bedarf** im Proto-Eukaryoten. Inszenierung (Bakterium wandert in die Zelle), Info-Texte, Gen-Text, Energie-Reiter (Umwandlung „Zellatmung“) anpassen. Gen *Eukaryot* bleibt in Teil A noch „bald“.

**Simulation Teil A:** Gesamttempo von Stufe 1 bleibt etwa gleich (Asgard etwa Generation 11–13); nach dem Mitochondrium ist ATP eine Weile kein Engpass, die restlichen Proto-Generationen laufen aber nicht davon. Ergebnisse im Balancing-Stand eintragen.

**Abschluss Teil A:** `npm run check` und `npm test` grün. `package.json` 0.25.0, CHANGELOG.md (Commit v0.24.0 in der Tabelle nachtragen), „Was ist neu“. Punkte 146–148 abhaken und nach „Erledigt“. Commit „v0.25.0: …“, Tag `v0.25.0`, pushen inkl. Tags.

---

# Teil B → v0.26.0: Stufe Eukaryot (Punkt 130)

Grundlage ist der Block **„Planung Stufe Eukaryot (Tobi, 9.12.)“** in GAME_DESIGN.md. Zusammenfassung:

## B1. Übergang und Rahmen
- Gen **Eukaryot** im Stammbaum 2 wird kaufbar (heute „bald“, 1 Bio. DNA; Preis per Simulation) und ist biologisch die **Aktomyosin**-Wurzel des neuen Stammbaums 3. Bedingung: Mitochondrium vorhanden.
- Großes Evolutions-Event wie beim Proto-Eukaryoten. **Neue Stufe 3** (`prestige.stage = 3`), dauerhaft: jede weitere Generation startet als Eukaryot.
- **Bleibt:** DNA, Genomgröße, alle Gene aus Stammbaum 1 und 2 mit Wirkung, Mitochondrium, Einstellungen. **Fällt auf 0:** alle Anzahlen und Vorräte.
- **Preis-Maßstab** für Stufe 3 wie `STAGE2.scale` (Höhe per Simulation), DNA-Faktor entsprechend.
- **Stammbaum 3** mit Umschalter Stufe 1 / 2 / 3, DNA gemeinsam.
- Die **Eukaryot-Phase soll lange dauern**: deutlich mehr Generationen als der Proto-Eukaryot (dort 8). Große Neuerungen dürfen weit auseinanderliegen, **4–5 Generationen ohne Neuerung sind in Ordnung**.

## B2. Strukturen und Ressourcen
- Alle Proto-Strukturen bleiben (eukaryotische Texte prüfen). Die Geißel kann als eukaryotische Geißel/Zilien bleiben.
- **Mitochondrium:** ein einzelnes, dauerhaftes Organell (keine Anzahl), Ausbau über Upgrades und Gene.
- **Neu: Sauerstoff** (Ressource, erst ab dieser Stufe). Grundmenge über die Membran (wie Aminosäuren beim Zytoplasma), zweiter Weg über die neue Struktur **Globine** (je Stück mehr Sauerstoff-Aufnahme, wie Fettsäure-Transporter). Zellatmung und β-Oxidation verbrauchen Sauerstoff; ohne genug Sauerstoff fällt die Zelle auf Gärung zurück. Ereignis „Sauerstoffkatastrophe“ in der Stufe (Sauerstoffgehalt der Umgebung steigt). In Energie-Reiter und Leiste einbauen (Engpass-Logik aus Punkt 143).
- **Neu: Lysosomen** (freischaltbare Struktur, Gen *V-ATPase*): stellen stetig **Hydrolasen** (neue Ressource) aus Proteinen her; verdauen außerdem Beutereste schneller zu Nukleotiden.
- **Neu: Glattes ER** (freischaltbare Struktur, Gen *Fettsäure-Synthase*): eigene **Lipid-Synthese**. Ganz hinten im Baum (Gen *Cytochrom P450*) die **Entgiftung**: Giftlast der Umgebung gegen Entgiftungsleistung, Anzeige wie die ATP-Deckung, unter 100 % sinkt die Effizienz aller Strukturen; Giftlast steigt stufenweise und angekündigt.
- **β-Oxidation** (Gen *Carnitin-Shuttle*): Lipide werden im Mitochondrium zu ATP; zweite Energiequelle neben der Zellatmung.
- **Spezial-Pfad** (Gen *Genomduplikation*) mit eukaryotischen Inhalten pro Struktur (Vorschlag machen, biologisch passend).
- Wirtschaft bleibt **planbar**: Aminosäuren und Lipide kommen **nicht** aus dem Kampf.

## B3. Stammbaum 3 (Entwurf, Feinschliff erlaubt)
Wurzel **Aktomyosin** → Ebene 1: Cytochrom-c-Oxidase (Zellatmung effizienter, weniger Sauerstoff je ATP), **Globine** → Ebene 2: **V-ATPase** (Lysosomen), M6P-Rezeptor (Hydrolasen ×) → Ebene 3: **Arp2/3-Komplex** (Phagozytose), **Carnitin-Shuttle** (β-Oxidation) → Ebene 4: RNA-Interferenz (weniger Schaden durch Viren), **Genomduplikation** (Spezial-Pfad) → Ebene 5: **Fettsäure-Synthase** (glattes ER), Mitochondriale Teilung (Mitochondrium-Ausbau stärker) → Ebene 6: **Cytochrom P450** (Entgiftung) → Spitze **„Zellverbund: bald“**. Weitere Ausbau-Gene zwischen den großen Neuerungen sind erwünscht.

## B4. Kampf
- Wellen neu ab 1, neue Gegner mit **klarem Profil**, sodass mal Angriff, mal Verteidigung mehr bringt (Kampf-Hinweis aus Punkt 145 nutzen): z. B. **Viren** als normale Gegner (wenig LP, hoher Schaden → Verteidigung), **Mykobakterien** (Wachshülle, sehr viel LP → Angriff), weitere passende Gegner vorschlagen (z. B. Legionellen). Keine Infektions-Mechanik.
- **Bosse:** **Wimpertierchen** etwa in der Mitte der Stufe (nach der Phagozytose), **Mimivirus** als Finale. Porträts liegen bereits im Repo: `public/bosses/wimpertierchen.webp`, `public/bosses/mimivirus.webp` (768×768). Einbau wie Asgard/Alpha (Intro mit Name und einem Satz Biologie, großer Boss, weiche Kanten). Wellen per Balancing.
- **Neue Figur für die Jägerzelle** (eukaryotisch, im SVG-Stil von `combatArt.ts`).
- **Phagozytose** als eigenes Kampf-Upgrade (kleine Gegner werden sofort verschlungen, gegen große wirkungslos). **Hydrolasen-Upgrades** als eigene Kampf-Upgrades (z. B. größere Gegner verschlingen, Wachshülle der Mykobakterien knacken).
- Nach dem Mimivirus: **„Zellverbund: bald“**.

## B5. Simulation Teil B
`SIM_GENS` so hoch, dass die ganze Stufe durchläuft. Ziele: Stufe Eukaryot deutlich länger als der Proto-Eukaryot; erste Eukaryot-Generation mit spürbarem Neustart, aber ohne lange Kauflücken; Sauerstoff wird spürbar zum Engpass, Lipide und β-Oxidation lohnen sich; Hydrolasen sind gezielte Engpässe für die Spezial-Kampf-Upgrades; Wimpertierchen etwa in der Mitte; Entgiftung erst spät. Ergebnisse im Balancing-Stand eintragen.

## B6. Abschluss Teil B
`npm run check` und `npm test` grün (neue Tests für Übergang, Migration, Sauerstoff-Engpass, Phagozytose). `package.json` 0.26.0, CHANGELOG.md, „Was ist neu“ (kurz, für Tobi verständlich). Punkt 130 abhaken und nach „Erledigt“; im Abschnitt „Stufe 2: Eukaryot“ eine „Umsetzung Stufe Eukaryot (v0.26.0)“ wie beim Proto-Eukaryoten ergänzen. Commit „v0.26.0: …“, Tag `v0.26.0`, **diese Datei löschen**, committen und auf `claude/confident-bohr-844pwg` pushen inkl. Tags.

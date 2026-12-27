# Idle Evolution – Game Design & Auftrag

## Arbeitsweise
- Tobi erklärt, was er will. Claude stellt Rückfragen, wenn etwas unklar ist.
- **Programmiert wird erst auf das Kommando „bauen bitte“.**
- Dieses Dokument ist der Überblick. Einzelheiten stehen in `docs/design/`, offene Punkte in `FEEDBACK.md` (Wegweiser in `CLAUDE.md`). Neue Entscheidungen werden in der passenden Datei nachgetragen.
- Bei jedem Bauauftrag wird die Version hochgezählt (`package.json`), die Änderungen kommen in `CHANGELOG.md` und als „Was ist neu“ ins Spiel (`src/ui/version.ts`).
- Tobi ist promovierter Molekularbiologe: Die Biologie soll stimmen (vereinfacht, aber nicht falsch).

## Vision
Ein Idle/Incremental Game über Evolution: von der ersten Zelle in der Ursuppe bis zur Besiedlung des Planeten. Die Systemtiefe orientiert sich an **CIFI (Cell: Idle Factory Incremental)**: viele Ebenen, Abwechslung, große Zahlen. Das Thema ist biologisch statt Sci-Fi. Der Kampf beginnt früher als in CIFI und spielt eine größere Rolle.

## Rahmen
- **Plattform:** Handy (Hochformat, Touch). Mobile-first.
- **Spielrhythmus:** ein paar Mal am Tag reinschauen, lange Loops. Offline-Fortschritt ist Pflicht. Zwischendurch gibt es aktive Phasen (Events), in denen mehr zu tun ist.
- **Technik:** Web-App, als PWA installierbar (Details siehe Abschnitt „Technik“).

## Ressourcen
| Ressource | Rolle |
|---|---|
| **Biomasse** | Hauptwährung (wie Cells in CIFI). Wächst ständig, kauft Organellen und Level. Einheiten von Pikogramm bis Gigatonnen. |
| **ATP** | **Leistungsbudget pro Sekunde**, keine Lagerware. Jeder laufende Prozess verbraucht dauerhaft ATP (Synthese, Bewegung, Kreaturen im Kampf). Reicht die Leistung nicht, läuft alles gleichmäßig langsamer. Die Verteilung läuft automatisch; der Spieler kümmert sich nur darum, mehr ATP zu erzeugen. |
| **Nährstoffe** | Input aus der Umgebung, Basis für ATP. |
| **Aminosäuren → Proteine** | Baustoff. Proteine sind die Spezialwährung für Effizienz-Level, Enzyme, Kreaturen und Merkmale. |
| **Enzyme** | Gefaltete Proteine (Chaperone, ab Gen *groEL*). Feste Währung für Sparsamkeit, Spezial-Pfade, Proteinqualitätskontrolle, Cristae und Kampf-Enzyme; diese Upgrades gibt es erst mit Enzymen. Ertrag, Enzym-Stufen und die übrigen Stoffwechsel-Upgrades kosten immer Proteine (v0.45.0, Punkt 200). |
| **Nukleotide** | Aus Beuteresten (Nukleasen) und später De-novo-Synthese. Werden in „Replikation vorbereiten“ investiert und erhöhen so die DNA-Ausbeute beim Generationswechsel. |
| **Fremdgene** | Kampf-Ressource (v0.23.0): DNA-Stücke besiegter Gegner, aufgenommen durch horizontalen Gentransfer. Zusätzliche Kosten für Merkmale (Kampf-Enzyme seit v0.46.0 nur Enzyme). Nur im Kampf-Tab sichtbar, verfallen beim Generationswechsel. |
| **cAMP** | Botenstoff des Zellverbunds (Stufe 4): bezahlt die Stufen der Zelltypen. |
| **Reichweite** | Besiedelte Fläche des Zellverbunds (Stufe 4): mehr erreichbare Glukose, an festen Schwellen neue Lebensräume. Quellen: Wanderzellen und Fruchtkörper. |
| **DNA** | Prestige-Ressource, bleibt erhalten (siehe Prestige). |
| **Population** | Keine Währung, sondern Anzeige oder Multiplikator (mehr Individuen erzeugen mehr Biomasse). |

### Freischaltung der Nährstoffe (jeweils über ein Enzym)
✅ = im Spiel umgesetzt; die übrigen kommen in späteren Stufen.
1. ✅ **Glukose**: sofort nutzbar, wenig ATP (nur Glykolyse)
2. ✅ **Stärke**: reichlich vorhanden, braucht **Amylase** (erstes großes Upgrade)
3. ✅ **Beutereste** von besiegten Wellen: **Nukleasen** liefern Nukleotide (die Proteasen für Aminosäuren gibt es seit v0.23.0 nicht mehr, Feedback 135)
4. **Lipide**: über **Lipase**, sehr viel ATP (β-Oxidation) plus Membranbaustoff (Kapazität/Zellgröße) *(Gestrichen in v0.27.0, Punkt 149: Lipide sind reines Baumaterial.)*
5. **Sauerstoff** (Sauerstoffkatastrophe): Multiplikator auf die ATP-Ausbeute, anfangs giftig
6. **Licht**: über Chloroplasten, passive Glukose
7. **Spurenelemente** (Eisen, Magnesium): knapp, für spezielle Proteine

## Evolutionsstufen
Jede Stufe schaltet neue Systeme frei (wie neue Schiffe in CIFI):
Ursuppe/Prokaryot → Eukaryot → Vielzeller → Organismus → Ökosystem → Planet.

## Produktion: Strukturen und Organellen (≙ Schiffe in CIFI)
**Stufe 1, Prokaryot (keine Organellen):**
Zytoplasma (Grundproduktion, Aminosäuren), Ribosomen (Proteinsynthese), Zellmembran (Kapazität), Nukleoid (DNA-Basis), Plasmide (schnelle, kleine Boni), Geißel (Sammeln und Kampf)

**Übergang zum Eukaryoten:** Das Nukleoid wird zum **Zellkern**. Das ist ein großes Freischalt-Event.

**Eukaryot:**
- **Zellkern**: grundlegende Verbesserungen, Verbindung zur DNA
- **Raues ER/Ribosomen**: Proteinsynthese, Enzyme
- **Golgi**: Modifikation (Glykosylierung als Qualitäts-Multiplikator) und Export, also Toxine und Verdauungsenzyme nach außen. Das ist die Schnittstelle zum Kampf.
- **Lysosomen**: Verarbeitung von Material aus der Umgebung und von Beute
- **Mitochondrium** (Endosymbiose-Event, inszeniert): alles rund um ATP
- **Chloroplast** (zweite Endosymbiose, später): Licht zu Glukose
- Optional: **Peroxisomen** (Entgiftung, passt zur Sauerstoffkatastrophe), **Vakuole** (Lager), **Zytoskelett** (Form, Bewegung, Teilung, Grundlage für Vielzeller)

### Leveln
- **Anzahl** (mehr Mitochondrien, Ribosomen …): lineares Wachstum, kostet Biomasse
- **Effizienz-Level**: Multiplikatoren, kostet Proteine/Enzyme
- **Mutationen** als Mods: Sonderfähigkeiten pro Organell, bleiben über die DNA erhalten

## Kampf
- Beginnt **früh** (Stufe 1). Thema: Fressen und Gefressenwerden, Konkurrenz um Nährstoffe.
- **Feste Gegnerwellen.**
- **Kreaturen aus Merkmalen:** Jede Kreatur hat Merkmale wie Geißel (Tempo), Zellwand (Verteidigung), Toxin (Schaden) oder Photosynthese (Einkommen). Die Merkmale sind das Fundament: Alle entwickelten Merkmale wirken immer, ohne Plätze. Neue Merkmale werden über Mutationen freigeschaltet. Später gibt es spezialisierte Linien (Räuber, Pflanzenfresser, Symbionten). Es soll viele Kreaturen und viele Möglichkeiten geben.
- **Keine Fähigkeiten, keine Gegnertypen (v0.48.0, Punkt 211):** Die Fähigkeiten mit Plätzen und Typ-Matchups aus v0.47.0 (Punkt 210) sind wieder entfernt: zu viel Verwaltung für den Rhythmus „ein paar Mal am Tag reinschauen“, und ein Kauf gegen die Schwäche brachte nur 1–2 % Kampfkraft. Kampf-Upgrades sind Merkmale (Proteine + Fremdgene) und die Kampf-Enzyme Lysozym und Katalase & SOD (nur Enzyme, ab groEL).
- **Auto-Battle:** Der Kampf läuft komplett automatisch, ohne Taktik-Einstellung. Der Spieler beeinflusst ihn über Kreaturen, Merkmale und Kampf-Enzyme. Mit dem Gen *lac-Operon* gibt es auch dafür Auto-Kauf (seit v0.48.0).
- **Beute liefert Baustoffe, die es sonst nicht gibt:** Beutereste für Nukleotide (und damit DNA) und **Fremdgene** für Kampf-Upgrades. Wellen geben keine Biomasse und keine Aminosäuren (seit v0.23.0, Feedback 135, 136; Ausnahme ab Stufe 3 seit v0.73.0: per Phagozytose Verschlungenes wird verdaut). Damit hängt der Kampf an der DNA, die Produktion bleibt gleichmäßig.

## Prestige: Generationswechsel
- Beim Neustart einer Generation ist **alles weg außer der DNA**.
- **Genomgröße**: steigt nur. Jede Verdopplung ist ein Abschnitt am **Genom-Strang**: mehr Bonus auf alles und +1 % DNA beim Wechsel. Meilensteine am Strang schalten alle paar Wechsel etwas Neues frei (v0.67.0).
- **Gene**: werden mit neu gewonnener DNA gekauft, sind dauerhafte Upgrades. *Offen: Welche Werte genau an der DNA hängen.*
- Die DNA-Ausbeute richtet sich nach dem Run: maximale Biomasse, erreichte Stufe, abgeschlossene Replikationszyklen (seit v0.42.0 statt besiegter Wellen, Punkt 194), Nukleoide, erreichte Wellen (je +0,5 %), dazu aktive Investitionen (DNA-Polymerase, Replikation vorbereiten, Membran für die Tochterzelle, DNA-Reparatur). Jede Ressource hat so einen Weg zur DNA; lange Läufe lohnen sich etwa so sehr wie ein Wechsel (v0.63.0).

## Events: Erdzeitalter (aktive Phasen)
Sauerstoffkatastrophe, Schneeball-Erde, Kambrische Explosion, Massenaussterben. Sie dauern ein paar Stunden. In der Zeit gibt es mehr zu tun und mehr zu holen.

## Endziel
Es gibt ein echtes Ende (z. B. Besiedlung des Planeten). Danach kann man weiterspielen, mit einem neuen, quasi endlosen Ziel.

## Technik (bestätigt)
Tobi kennt die einzelnen Werkzeuge nicht. Claude trifft die technischen Detailentscheidungen selbst und erklärt kurz und verständlich, was gebaut wurde und wie man es testet.

| Bereich | Entscheidung |
|---|---|
| Sprache & Build | TypeScript + Vite |
| UI | Svelte 5 |
| Grafik | DOM + SVG + CSS, keine Game-Engine. Canvas (PixiJS) erst, falls der Kampf später viele Einheiten zeigt. |
| Große Zahlen | break_infinity.js hinter eigenem Wrapper; Formatierung mit Einheiten (Pikogramm bis Gigatonnen) |
| Architektur | Spiellogik als reiner TS-Kern ohne DOM (`src/core`), UI getrennt (`src/ui`). Inhalte (Strukturen, Enzyme, Gene, Wellen) als Datentabellen. |
| Spielschleife | Feste Logik-Ticks (ca. 10/s), Darstellung per `requestAnimationFrame`, Zeit über Zeitstempel |
| Offline-Fortschritt | Nachsimulation in groben Schritten mit Obergrenze; Kämpfe offline vereinfacht ausgewertet |
| Speicherstand | localStorage, JSON mit Versionsnummer und Migrationen; Autosave ca. alle 10 s und beim App-Wechsel; Export/Import als Text-Backup; `navigator.storage.persist()` |
| PWA | vite-plugin-pwa |
| Tests | Vitest für den Spielkern, inkl. headless Simulation ganzer Runs fürs Balancing |
| Hosting | GitHub Pages, automatisch per GitHub Actions; Testen direkt auf dem Handy über die URL |
| Assets | Zentrales Asset-Verzeichnis mit Zuordnung ID → Datei, damit SVG-Platzhalter später austauschbar sind |
| Später optional | Capacitor, falls das Spiel in die App Stores soll |

## Fahrplan der Evolutionsstufen
Jede Stufe bringt eine neue Ebene dazu (wie die Ebenen in CIFI), nicht nur mehr vom Gleichen. **Alles bleibt auf Zellebene** (Tobi, 2.12.): keine höheren Organismen, sondern Zellen, die kooperieren und sich als Schwarm ausbreiten.
1. **Prokaryot:** eine Zelle, Strukturen kaufen (umgesetzt)
2. **Proto-Eukaryot** (biologisch etwa „FECA“, der erste gemeinsame Vorfahr der Eukaryoten): Kernhülle, raues ER und Golgi, Lipide (Aufnahme, Baumaterial, Speicher). **Großes Finale: Mitochondrium-Boss** (Alphaproteobakterium, Endosymbiose) plus Gen; der Sieg ist der Schritt zur nächsten Stufe.
2b. **Eukaryot** (umgesetzt v0.26.0; biologisch etwa „LECA“, der letzte gemeinsame Vorfahr aller heutigen Eukaryoten): β-Oxidation (Lipide → viel ATP im Mitochondrium), **Phagozytose** (Lipid-Schwelle), Sterole (Gen, Sauerstoff), Lysosomen, glattes ER (Lipid-Synthese). Bosse: in der Mitte der Stufe ein **Wimpertierchen** (großer Räuber-Einzeller, der selbst Phagozytose kann; Duell auf Augenhöhe), als **großes Finale das Mimivirus** (Riesenvirus, das Amöben befällt; passt zur Viren-Mechanik). Der Sieg über das Mimivirus ist der Schritt zum Zellverbund.
3. **Zellverbund** (umgesetzt v0.69.0 bis v0.71.0, nach dem Mimivirus mit dem Gen *csaA* erreichbar; Schutzzellen kämpfen, Zwischenboss *Myxococcus*-Fruchtkörper in Welle 20, Finale *Dictyostelium caveatum* in Welle 40. Der Sieg ist der Schritt zum Schwarm): Vorbild soziale Amöben (*Dictyostelium*): einzelne Zellen, die bei Nahrungsmangel zusammenkommen, kooperieren und sich die Arbeit teilen, ohne feste Gewebe. Hier kommen **Zellteilung, Zellmasse und Zelltypen** dazu (wenige große oder viele kleine Zellen; z. B. Fresszellen, Fortpflanzungszellen, Schutzzellen) sowie **Signalstoffe** als neue Ressource (Quorum Sensing, cAMP; passt zu luxI/luxR im Stammbaum). Sterole können Vorstufe für Signalstoffe sein.
3b. **Photosynthese (Tobi, 14.12.):** eigene Stufe **nach** dem Zellverbund/Vielzeller: erst den Verbund freischalten, im nächsten Schritt den **Chloroplasten**, der nur in einer **Teilpopulation** des Verbunds vorkommt (Arbeitsteilung: grüne Zellen liefern Zucker, andere jagen/verdauen). Biologisch als Symbiose bzw. Endosymbiose eines Cyanobakteriums darstellen (Vorbilder: *Paulinella* mit eigener, junger Chloroplasten-Aufnahme; Grüne Hydra mit Algen in ihren Zellen). Dazu **Tag und Nacht in Echtzeit**: Photosynthese nur am echten Tag.
4. **Schwarm** (als Nächstes; im Spiel „kommt bald“)**:** Der Zellverbund breitet sich aus. Neu: **Expeditionen** (wie die Missionen in CIFI): Teile des Schwarms ziehen für echte Stunden in Lebensräume (Tiefsee-Schlote, Gezeitentümpel, Eis, heiße Quellen) und bringen seltene Stoffe zurück (Spurenelemente wie Eisen, Schwefel, Phosphat) für bestimmte Upgrades. Zeitpunkt der Expeditionen ggf. anpassen, je nachdem, wie sich die Stufen entwickeln.
5. **Planet besiedeln:** echtes Ende (der Schwarm besiedelt den ganzen Planeten).
6. **Panspermie (Endlos-Ebene):** Leben verbreitet sich auf einen neuen Planeten; man beginnt wieder als Prokaryot, aber mit dauerhaften Boni. Oberste Prestige-Ebene über den Generationen.

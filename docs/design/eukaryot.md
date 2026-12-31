# Proto-Eukaryot und Eukaryot

## Stufe 2: Eukaryot (Proto-Eukaryot gebaut in v0.19.0, Stufe Eukaryot gebaut in v0.26.0)
Der Proto-Eukaryot (bis zum Mitochondrium) und die Stufe Eukaryot (bis zum Mimivirus) sind gebaut, siehe „Umsetzung Proto-Eukaryot (v0.19.0)“ und „Umsetzung Stufe Eukaryot (v0.26.0)“ am Ende dieses Abschnitts. Danach folgt der Zellverbund (seit v0.71.0 spielbar, siehe `zellverbund.md`).

**Entschieden**
- **Der Übergang ist eine echte Evolution und dauerhaft:** Ist der Eukaryot einmal erreicht, startet jede neue Generation direkt als Eukaryot. Die Prokaryoten-Stufe spielt man also nur einmal.
- **Late-Late-Game (Idee für später):** Eventuell gibt es irgendwann eine noch höhere Ebene, bei der man wieder ganz von vorne anfangen muss (eine Prestige-Ebene über den Generationen).
- **Umbau statt neuer Systeme:** Die Prokaryoten-Strukturen werden zu ihren eukaryotischen Gegenstücken umgebaut, die Grundmechanik (Anzahl kaufen, Upgrade-Pfade, Meilensteine, Spezialisierung, ATP, Aminosäuren/Proteine) bleibt erhalten. Kein extra Bonus beim Übergang, weil er eine Art Neustart ist. **Beim Übergang fallen alle Anzahlen auf 0** (wie bei einem Generationswechsel), danach kauft man die eukaryotischen Strukturen neu.
  - Nukleoid → Zellkern · Ribosomen → 80S-Ribosomen mit rauem ER · Zellmembran → Plasmamembran plus Endomembransystem · Geißel → eukaryotische Geißel bzw. Zilien · **Plasmide fallen weg** (keine besondere Fähigkeit)
- **Freischaltung über ein teures Gen „Kernhülle“** (mit DNA kaufen). Erreichbar im Schnitt nach **10–15 Generationen**. **Zusätzlich muss der Endboss der Prokaryoten-Stufe einmal besiegt werden** (Asgard-Archaeon, siehe Feedback 84); ein Sieg reicht und gilt für alle folgenden Generationen. Das in die Balancing-Ziele übernehmen. **Keine weitere Bedingung im Lauf:** Der Schritt zum Eukaryoten ist einfach ein Upgrade, das man mit genug DNA kauft. Dafür wird er **prominent dargestellt** (eigener, auffälliger Bereich im Generations-Tab mit Fortschritt in DNA und kurzer Vorschau, was einen erwartet).
- **Phagozytose:** Eukaryotische Jägerzellen können Gegner direkt verschlingen (neue Angriffsart bzw. neues Merkmal).
- **Neue Gegner im Kampf:** Mit dem Eukaryoten ändern sich die Gegner: eine Reihe **neuer Bakterien** (andere als in der Prokaryoten-Stufe) und **Viren**. Ideen: Streptokokken (Ketten), Staphylokokken (Trauben), Spirochäten (schnell, schraubig), Myxobakterien (jagen im Rudel), Bdellovibrio (Räuberbakterium, das andere Bakterien befällt); bei den Viren z. B. Riesenviren wie das Mimivirus, die Einzeller befallen. Viren könnten eine eigene Mechanik bekommen (befallen die Zelle statt direkt zu kämpfen, z. B. Produktion sinkt, bis die Infektion abgewehrt ist).

**Geplante Reihenfolge der neuen Organellen**
Zellkern → ER → Golgi → Lysosomen → Mitochondrium (Endosymbiose als großes Event) → später als Weggabelung der Chloroplast. Biologisch ist umstritten, ob das Mitochondrium vor oder nach dem Zellkern kam; fürs Spiel kommt es als Höhepunkt später.

**Mitochondrium-Event (Endosymbiose)**
- Das Mitochondrium bekommt man über den Kampf: Ein bestimmter Boss ist ein **Alphaproteobakterium**. Nach dem Sieg wird es aufgenommen, aber nicht verdaut, und wird zum Mitochondrium. Das ist biologisch die Endosymbionten-Theorie.
- Inszenierung: großer Moment mit kurzer Erklärung, das Bakterium wandert sichtbar in die Zelle.
- Gleiches Muster später für den **Chloroplasten**: Boss **Cyanobakterium**.
- **Dauerhaft:** Das Mitochondrium bleibt nach dem Boss-Sieg für immer (auch über Generationswechsel), wie der Eukaryot selbst. Gilt sinngemäß auch für den Chloroplasten.
- **Wirkung:** Schaltet die **Zellatmung** frei, eine Glukose liefert dann rund 30 statt 2 ATP (riesiger Energiesprung, ATP ist danach eine Weile kein Engpass). Zusätzlich ein **Bonus auf Biomasse**, weil sie die Kernressource ist (Höhe per Balancing).
- Welle des Bosses: per Test und Simulation festlegen.

**Zellmasse und Zellteilung** sind auf Stufe 3 (Vielzeller) verschoben: Dort ist die Zellzahl wirklich wichtig. Der Eukaryot bleibt eine einzelne Zelle.

**Offen**
- Weitere neue Kreaturen und Merkmale auf eukaryotischer Seite

**Entscheidungen 2.12. (Tobi)**
- **Keine Zellwand beim Eukaryoten:** Die Zellwand fällt weg; erst der Verlust der starren Wand plus Zytoskelett macht Phagozytose möglich. (Eine Zellwand könnte später zu einer pflanzlichen Weggabelung mit Chloroplast gehören.)
- **Lipide als neue Ressource:**
  - **Quellen:** Aufnahme aus der Umgebung, ein kleiner Teil über das Zytoplasma, der Großteil über **Fettsäure-Transporter**; später eigene Synthese im **glatten ER**. Passende Gene im Stammbaum.
  - **Energie (Zusatz):** Upgrade, bei dem pro Stufe ein größerer Anteil der Lipide über β-Oxidation (im Mitochondrium) zu ATP wird. Wer viel Energie braucht, muss irgendwann Lipide mitnutzen.
  - **Baumaterial:** Organellen brauchen Membran. Organellen-Upgrades brauchen ab bestimmten Stufen (z. B. 10, 50) zusätzlich Lipide (als Tore); mehr Mitochondrien brauchen Lipide.
  - **Speicher:** Lipidtröpfchen als Energiepuffer.
  - **Phagozytose:** wird ab einer bestimmten Menge Lipide bzw. über ein Lipid-Upgrade freigeschaltet (flexible Membran zum Verschlingen).
- **Sterole:** Freischaltung über ein **Gen**, verbessern mit Lipiden. Wirkung: Membran stabiler und zugleich beweglicher, dadurch stärkere Phagozytose (größere Gegner verschlingbar), mehr Lebenspunkte im Kampf, höhere Obergrenze für Organellen. Synthese braucht **Sauerstoff** (Kopplung an die Sauerstoffkatastrophe als Event). Später Vorstufe für Signalstoffe (Stufe 3).
- **Mitochondrium:** wie geplant über den Boss (Alphaproteobakterium) **plus ein Gen** im Stammbaum.
- **Aufteilung in zwei Evolutionsstufen (Tobi, 2.12.):** Proto-Eukaryot (bis zum Mitochondrium-Boss als großes Finale) und Eukaryot (Phagozytose und der Rest). Biologisch gut gedeckt: Eine verbreitete Annahme ist, dass erst die Energie der Mitochondrien aufwendige Dinge wie Phagozytose ermöglicht hat. **Nicht in jeder Generation etwas Neues:** Pro Stufe nur wenige große Neuerungen, dazwischen Generationen zum Ausbauen.
- **Verteilung über den Stammbaum:** Beim Eukaryoten kommt viel Neues dazu. Nicht alles auf einmal freischalten, sondern über einen eigenen Eukaryoten-Stammbaum verteilen. Vorschlag für die Reihenfolge (noch abzustimmen): Kernhülle → raues ER/Golgi → Lipid-Aufnahme (Fettsäure-Transporter) → Mitochondrium (Boss + Gen) → β-Oxidation → Phagozytose (Lipid-Schwelle) → Sterole (Gen, Sauerstoff) → Lysosomen → glattes ER (Lipid-Synthese).

**Planung Stufe Eukaryot (Tobi, 9.12.)**
- **Kampf bleibt keine Nahrungsquelle (gilt bis v0.72.0, seit v0.73.0 gibt Verschlungenes Nährstoffe, siehe unten):** Aminosäuren und Lipide kommen nicht aus dem Kampf (Phagozytose/Lysosomen), weil das schwankt, schlecht planbar ist und plötzlich Mängel erzeugt. Die Wirtschaft bleibt planbar; Beute bleibt wie bisher (Beutereste → Nukleotide, Fremdgene).
- **Viren als normale Gegner** (keine Infektions-Mechanik), mit Fokus darauf, dass man **deutlich mehr Verteidigung** braucht. Allgemein soll der Kampf flexibler werden: Gegnertypen mit unterschiedlichem Profil, die mal mehr Angriff, mal mehr Verteidigung verlangen (passt zum Kampf-Hinweis aus Punkt 145).
- **Sauerstoff als Ressource (Vorschlag angenommen):** kommt aus der Umgebung und wird über die Membran aufgenommen (wie Glukose; eigene Bildung erst mit dem Chloroplasten). Die Zellatmung verbraucht Sauerstoff; ohne genug Sauerstoff fällt die Zelle auf Gärung zurück (2 statt ~30 ATP), Sauerstoff wird so zum neuen Engpass. Mehr Sauerstoff über Upgrades/Gene (z. B. sauerstoffbindende Proteine) und ein Ereignis in der Stufe, bei dem der Sauerstoffgehalt der Umgebung steigt (Sauerstoffkatastrophe).
- **Ablauf Mitochondrium → Eukaryot:** Das Alphaproteobakterium (Welle 30) bleibt der letzte Boss des Proto-Eukaryoten, kein weiterer Boss. Mit Alpha-Sieg + Gen *Mitochondrium* wirkt die **Zellatmung sofort, schon im Proto-Eukaryoten** (heute erst „mit der nächsten Stufe“). Danach noch einige Proto-Generationen mit viel Energie, bis das vorhandene Gen *Eukaryot* (1 Bio. DNA) gekauft wird und die Evolution auslöst. Vorschlag Claude: das Gen biologisch als **Aktomyosin/Zytoskelett** darstellen (formbare Zelle, Voraussetzung für Phagozytose).
- **Gegner mit Profil:** Jeder Gegnertyp verlangt erkennbar etwas anderes, z. B. Viren (wenig LP, hoher Schaden → Verteidigung), Mykobakterien (Wachshülle, sehr viel LP, kaum Schaden → Angriff), Spirochäten (schnell, häufige Treffer → Mischung). Bosse wie geplant: Wimpertierchen in der Mitte, Mimivirus als Finale.
- **Sterole und Ähnliches erst in späteren Evolutionsstufen** (nicht im Eukaryoten).
- **Sauerstoff erst ab Eukaryot:** Im Proto-Eukaryoten liefert die Zellatmung nach dem Mitochondrium einfach viel Energie (Energiephase ohne neuen Engpass). Ab der Stufe Eukaryot braucht die Zellatmung Sauerstoff.
- **Kern der Stufe Eukaryot (Tobi: erstmal gut):**
  - **Phagozytose** als reine Kampffähigkeit: kleine Gegner werden sofort verschlungen, gegen große wirkt sie nicht.
  - **Lysosomen** verdauen Beutereste schneller zu Nukleotiden (mehr DNA).
  - **Wirtschaft:** zwei Energiequellen, die man ausbalanciert: Zellatmung (Glukose + Sauerstoff) und β-Oxidation (Lipide + Sauerstoff, im Mitochondrium); glattes ER für eigene Lipid-Synthese.
  - Spezial-Pfad mit eukaryotischen Inhalten (Punkt 147) prüfen, ob er hierher besser passt als in den Proto-Eukaryoten.
- **Die Eukaryot-Phase soll lange dauern** (Tobi): deutlich mehr Generationen als der Proto-Eukaryot (dort 8), Neuerungen weit über den Stammbaum 3 verteilt.
- **Lysosomen → Hydrolasen (neue Ressource):** Lysosomen (freischaltbare Struktur) stellen stetig **Hydrolasen** aus Proteinen her (biologisch: im rauen ER gebildet, im Golgi markiert); planbar, nicht aus der Beute. Verwendung: **spezielle Kampf-Upgrades**, v. a. rund um die Phagozytose (z. B. größere Gegner verschlingen, Wachshülle der Mykobakterien knacken). Zusätzlich verdauen Lysosomen Beutereste schneller zu Nukleotiden.
- **Glattes ER (freischaltbare Struktur):** eigene **Lipid-Synthese**; später **Entgiftung**: Giftlast der Umgebung gegen Entgiftungsleistung (Cytochrom-P450), Anzeige wie die ATP-Deckung, unter 100 % sinkt die Effizienz aller Strukturen. Giftlast steigt stufenweise und angekündigt (z. B. Antibiotika von Konkurrenten, Schwermetalle). **Die Gift-Mechanik kommt weit hinten im Stammbaum 3** (Tobi).
- **Weitere Entscheidungen (Tobi, 9.12.):**
  - **Mitochondrium** bleibt ein einzelnes, dauerhaftes Organell (keine Anzahl), Ausbau nur über Upgrades und Gene.
  - **Sauerstoff-Aufnahme:** Grundmenge über die Membran (wie Aminosäuren beim Zytoplasma), dazu ein **eigener zweiter Weg** als Struktur. Vorschlag Claude: **Globine** (sauerstoffbindende Proteine; Wimpertierchen wie *Tetrahymena* haben echte Hämoglobine), je Stück mehr Sauerstoff-Aufnahme, wie die Fettsäure-Transporter.
  - **Übergang:** wie beim Proto-Eukaryoten, alle Anzahlen und Vorräte auf 0, ab dann startet jede Generation als Eukaryot; DNA, Gene (Stammbaum 1 und 2 mit Wirkung) und Mitochondrium bleiben. Wieder ein Preis-Maßstab für die Stufe (Höhe per Simulation).
  - **Spezial-Pfad** (Punkt 147) kommt in die Stufe Eukaryot, als eines der späteren Gene.
  - **Kampf:** neue Figur für die Jägerzelle; **Phagozytose** und **Hydrolasen** sind jeweils eigene Upgrades. Welche Gegner in welche Wellen kommen und wo Wimpertierchen und Mimivirus stehen, legt das Balancing fest.
  - **Nach dem Mimivirus:** Schritt zum Zellverbund (seit v0.71.0 spielbar, vorher „bald“).
  - **Boss-Porträts:** Tobi erstellt Wimpertierchen und Mimivirus mit Leonardo (`public/bosses/wimpertierchen.webp`, `public/bosses/mimivirus.webp`, 768×768). **Beide liegen im Repo (9.12.).** Einbau wie beim Asgard- und Alpha-Boss (Intro mit Name und einem Satz Biologie, großer Boss im Kampf, weiche Kanten).
- **Stammbaum 3 (Entwurf, Tobi: passt erstmal):** Wurzel **Aktomyosin** (Schritt zum Eukaryoten) → Ebene 1: Cytochrom-c-Oxidase (Zellatmung effizienter, weniger Sauerstoff je ATP), **Globine** (zweiter Sauerstoffweg) → Ebene 2: **V-ATPase** (Lysosomen), M6P-Rezeptor (Hydrolasen ×) → Ebene 3: **Arp2/3-Komplex** (Phagozytose), **Carnitin-Shuttle** (β-Oxidation; ab v0.27.0 ersetzt durch den **TOM/TIM-Komplex**, Punkt 149) → Ebene 4: RNA-Interferenz (weniger Schaden durch Viren), **Genomduplikation** (Spezial-Pfad, Punkt 147) → Ebene 5: **Fettsäure-Synthase** (glattes ER, Lipid-Synthese), Mitochondriale Teilung (Mitochondrium-Ausbau stärker) → Ebene 6: **Cytochrom P450** (Entgiftung, zusammen mit der Giftlast) → Spitze „Zellverbund: bald“. Fett = große Neuerung. Wimpertierchen etwa in der Mitte (nach der Phagozytose), Mimivirus als Finale.
- **Tempo der Neuerungen (Tobi):** Große Neuerungen dürfen weit auseinanderliegen; **4–5 Generationen ohne Neuerung sind in Ordnung** (dazwischen Ausbau-Gene und Wachstum). Für die Simulation als Ziel übernehmen.

**Festgelegt für den Bau des Proto-Eukaryoten (Tobi, 2.12.)**
- **Übergang:** Bedingungen Asgard-Boss besiegt + Gen Kernhülle. Großes Evolutions-Event mit Animation (Kernhülle schließt sich um das Nukleoid). Bleibt: DNA, Genomgröße, alle bisherigen Gene samt Wirkung, Einstellungen. Fällt auf 0: alle Anzahlen und Vorräte. Ab dann startet jede Generation als Proto-Eukaryot.
- **Umbau der Strukturen:** Nukleoid → Zellkern · Ribosomen → Ribosomen am rauen ER · Zellmembran → Plasmamembran · Geißel → eukaryotische Geißel · Zytoplasma und Chaperone bleiben · Plasmide fallen weg · **neu: Golgi** (Export, Qualität, Schnittstelle zum Kampf).
- **Neue Ressource Lipide:** Quellen Umgebung (kleiner Teil über Zytoplasma, Großteil über Fettsäure-Transporter). Verwendung: Baumaterial (Organellen-Stufen ab z. B. 10/50 brauchen zusätzlich Lipide, als Tore) und Speicher (Lipidtröpfchen). Energie aus Lipiden erst mit dem Mitochondrium (Stufe Eukaryot).
- **Leiste:** zeigt die Stoffe, mit denen man bezahlt: **Biomasse · Proteine · Enzyme · Lipide**, darunter ATP als Energiebalken. Zwischenprodukte wie Aminosäuren stehen nicht fest in der Leiste, sondern erscheinen dort nur als Warnung, wenn sie der Engpass sind (z. B. unter Proteine: „Aminosäuren fehlen 3/s“); Details beim Antippen. Prinzip gilt für alle Stufen.
- **Neuer Stammbaum pro Stufe:** Der Proto-Eukaryot bekommt einen eigenen, neuen Baum (Wurzel „Kernhülle“), z. B. mit Genen für Fettsäure-Transporter, Golgi-Ausbau, Lipidspeicher und dem Mitochondrium-Gen an der Spitze. Der alte Baum bleibt mit seinen Wirkungen erhalten und ist über einen Umschalter (Stufe 1 / Stufe 2) einsehbar; DNA wird gemeinsam genutzt.
- **Kampf:** neue Gegner (Streptokokken, Staphylokokken, Spirochäten, Myxobakterien), Wellenzählung neu ab 1. **Finale: Alphaproteobakterium** als Boss; Sieg plus Gen bringt das Mitochondrium und den Schritt zur Stufe Eukaryot (die selbst noch nicht gebaut wird; danach „bald“). **Boss-Porträt (von Tobi mit Leonardo):** `public/bosses/alphaproteobakterium.webp` (Doppelmembran, cristae-artige innere Membranen, Geißel; orange-rot wie MitoTracker-Färbung). Einbau wie beim Asgard-Boss (Intro mit Name und einem Satz Biologie, großer Boss im Kampf, weiche Kanten).

**Umsetzung Proto-Eukaryot (v0.19.0)**
- `prestige.stage` (1/2) und `prestige.alpha` bleiben dauerhaft. Gen *Kernhülle* (200 Mio. DNA, Tor Asgard-Sieg; seit v0.37.0: 100 k DNA, Asgard-Sieg und frühestens ab Generation 10) löst `evolve()` aus: neuer Lauf in Stufe 2, Gene und DNA bleiben. Generationsnummer läuft weiter.
- **Preis-Maßstab** `STAGE2.scale`: Biomasse, Proteine und Enzyme ×300 für alle Preise (Strukturen, Freischalten, Pfade, Merkmale, Jägerzellen, Enzyme, Spezialisierungen, Polymerase), Tippen, Wellen-Biomasse und Wechsel-Schwelle (3 µg × 300). Die DNA-Formel rechnet mit der unskalierten Schwelle weiter, dazu der Faktor „Eukaryotisches Genom“ ×10.000.
- **Strukturen:** gleiche Zahlen, eukaryotische Texte (`STAGE2_STRUCT`, `MILESTONES2`). Neu: Fettsäure-Transporter (0,1 Lipide/s je Stück, Ertrag ×1,25, ATP 1,5) und Golgi-Apparat (je Stück +4 % Enzyme und +3 % Schaden × Ausbau, ATP 2, freischalten 40.000 × 300 pg). Plasmide fehlen.
- **Lipide:** Zytoplasma 0,005/s je Stück, Speicher 400 × 1,5^Lipidtröpfchen × 2^Seipin. Lipid-Bedarf je Stück ab Nr. 10: Grundwert × 1,12^(n−10), ab Nr. 50 ×3 (Plasmamembran 60, Raues ER 40, Geißel 80, Golgi 120, Zellkern 800). Energie aus Lipiden erst mit dem Mitochondrium (Stufe Eukaryot).
- **Kampf:** Stufe-2-Wellen so stark wie Stufe-1-Welle n + 25; Bosse alle 5 Wellen; Alphaproteobakterium Welle 30, Stärke ×1.000. Merkmale: Zellkortex statt Zellwand, Porenbildner statt Bakteriozin, Glykokalyx statt Kapsel.
- **Stammbaum 2:** Sec61 (Proteinsynthese ×1,2), FATP (Lipide ×1,25), Aktin (Schaden ×1,25), Histone (DNA ×1,5, max. 6), COPII (Golgi ×1,25), Seipin (Lipid-Speicher ×2), Tubulin (LP ×1,25), Topoisomerase II (Zellkern-DNA ×1,1), SRP (Enzyme ×1,15), Dynein (Geißeln ×1,2), Spleißosom (Genom ×1,1), Mitochondrium (3 Mrd. DNA + Alpha-Sieg; Wirkung kommt mit der Stufe Eukaryot), darüber „Eukaryot: bald“.
- **DNA-Gene der späten Stufe 2 (v0.64.0, Punkt 268):** ORC markiert die Startpunkte der Replikation, die MCM-Helikase wird dort geladen und öffnet die Doppelhelix, Kondensin verdichtet die Chromosomen vor der Teilung, Kernporen-Vorläufer öffnen den jungen Zellkern. Zusammen voll ×2,25 DNA. Nicht verwechseln mit Kohesin und den fertigen Kernporen (Stufe 3).
- **Balancing (Simulation, `SIM_GENS=22 npm run sim`):** Asgard in Generation 11, Evolution direkt danach. Erste Proto-Eukaryot-Generation: Wechsel möglich nach 1 h 43 min, Kauf alle 19 s, längste Kauflücke 1 min 48 s, 26-mal Neues. Gen-Käufe je Wechsel in Stufe 2: 2 / 2 / 2 / 2 / 2, dann viele (DNA steigt ab Generation 17 stark). Alpha-Sieg und Mitochondrium in Generation 19 (8 Generationen Proto-Eukaryot).
- **Beobachtung:** Enzyme stapeln sich in späten Generationen beider Stufen (wenige Ausgaben, viele Upgrades sind voll). Ein höherer Enzym-Maßstab bremste in der Simulation alles; besser später neue Verwendungen für Enzyme schaffen. Lipide liegen oft am Speicher: als Baumaterial spürbar, aber selten knapp; Rückmeldung von Tobi abwarten.

**Umsetzung Stufe Eukaryot (v0.26.0)**
- **Übergang:** Gen *Eukaryot* (Stammbaum 2, seit v0.67.0 500 Mrd. DNA, Eltern: Mitochondrium; biologisch die Aktomyosin-Wurzel von Stammbaum 3) löst `evolve3()` aus: `prestige.stage = 3`, dauerhaft. Bleiben: DNA, Genomgröße, alle Gene aus Stammbaum 1 und 2, Mitochondrium, Einstellungen, Siege über Asgard und Alpha. Fällt auf 0: alle Anzahlen und Vorräte. Großes Ereignis mit Animation (Zelle streckt Scheinfüßchen, Aktinnetz). Ab dann startet jede Generation als Eukaryot. Alte Spielstände brauchen keine neue Migration (`fillDefaults` ergänzt die neuen Felder; Test lädt einen Stand der Version 3).
- **Preis-Maßstab** `STAGE3.scale`: Biomasse, Proteine und Enzyme ×3.000 (Stufe 2: ×300), DNA-Faktor „Eukaryotisches Genom“ ×30.000 (seit v0.37.0: Biomasse ×35, Proteine und Enzyme ×40, Stufe 2: ×3 bzw. ×2; Eukaryotisches Genom ×3 bzw. ×10, siehe „Balancing-Stand v0.37.0“). **ATP-Bedarf** aller Verbraucher außer Kampf ×6 (`STAGE3.atp`): Eine eukaryotische Zelle hält viel mehr Proteine und Membranen in Betrieb; ohne Sauerstoff für das Mitochondrium reicht Gärung nicht.
- **Strukturen:** alle Proto-Strukturen bleiben (eukaryotische Texte, Geißel als eukaryotische Geißel/Zilien). Neu, jeweils mit Gen aus Stammbaum 3: **Globine** (Gen *Globine*, 300 × Maßstab, ×1,15, je Stück 40 O₂/s, Ertrag ×1,2), **Lysosomen** (Gen *V-ATPase*, 5.000, ×1,25; verbrauchen je Stück 0,5 Proteine/s und bilden daraus 0,5 Hydrolasen je Protein; verdauen Beutereste je Stück +4 % schneller), **Glattes ER** (Gen *Fettsäure-Synthase*, 20.000, ×1,25; je Stück 0,4 Lipide/s eigene Synthese, mit P450 Entgiftung). Alle drei brauchen ab Nr. 10 Lipide als Baumaterial und haben Meilensteine.
- **Mitochondrium:** ein einzelnes, dauerhaftes Organell ohne Anzahl. Kapazität 400 Glukose/s × Cristae (Stoffwechsel-Upgrade, ×1,35 je Stufe, bis 40, bezahlt mit Enzymen) × Gen *Mitochondriale Teilung* (×1,5 je Stufe) × globale Boni. *(Seit v0.53.0 ein Anteil der Zuckeraufnahme; seit v0.62.0, Punkt 246, erhöhen Cristae das ATP je veratmeter Glukose, nicht mehr die Kapazität. Siehe `umsetzung.md`.)*
- **Sauerstoff** (`OXY`): Angebot = Membran-Anzahl × 1.000 (Diffusion, hängt an der Fläche, nicht am Zucker-Ertrag) + Globine; beides × globale Boni × Umgebung. Zellatmung braucht 6 O₂ je Glukose (C₆H₁₂O₆ + 6 O₂; Gen *Cytochrom-c-Oxidase* ×0,85 je Stufe). Veratmet wird das Kleinste aus aufgenommener Glukose, Kapazität des Mitochondriums und Sauerstoff/6; der Rest wird vergoren (2 statt 30 ATP). **Sauerstoffkatastrophe:** beim ersten Sieg über Welle 15 der Stufe 3 steigt der Sauerstoff der Umgebung dauerhaft ×2,5 (Toast, Hinweis im Energie-Reiter). Energie-Reiter: Kette zeigt „O₂ x %“ bei der Umwandlung, Engpass „Sauerstoff“ bzw. „Mitochondrium“ mit Sprüngen (Globine/Gen Globine, Membran, Cristae), eigener Kasten Sauerstoff (Angebot je Quelle, Bedarf, Deckung, veratmet/Kapazität). Leiste: ATP-Details mit Sauerstoff-Deckung, gelbes O₂-Zeichen im ATP-Balken bei Sauerstoffmangel.
- **β-Oxidation** (Upgrade, Tor Gen *Carnitin-Shuttle*, je Stufe 8 % der gebildeten Lipide, bis 10): verbraucht 6 O₂ je Lipid und liefert 1,5 ATP je Lipid (× Carnitin ab Stufe 2). Läuft nur mit Sauerstoff, der nach der Zellatmung übrig ist. *(Gestrichen in v0.27.0, Punkt 149: Lipide sind reines Baumaterial.)*
- **Entgiftung** (`TOX`, Gen *Cytochrom P450*): erschließt nährstoffreiche, belastete Lebensräume (erreichbarer Zucker ×2), dafür Giftlast nach höchster Welle in angekündigten Stufen (ab Welle 0 / 12 / 24 / 34: 4 / 15 / 60 / 250, × globale Boni). Glattes ER entgiftet je Stück 1 × Ertrag × Meilensteine × P450. Deckung unter 100 %: alle Produktion ×(0,4 + 0,6 × Deckung). Anzeige im Energie-Reiter wie die ATP-Deckung, nächste Stufe angekündigt.
- **Spezial-Pfad** (Gen *Genomduplikation*): alle Strukturen mit eukaryotischen Inhalten (z. B. Zytoplasma „Proteasom-Recycling“, Plasmamembran „Makropinozytose“, Raues ER „Polysomen“, Geißel „Zilien-Strudel“), gleiche Wirkungsarten wie früher in Stufe 1.
- **Stammbaum 3** (Kosten × 2·10¹⁰ DNA): Ebene 1 Globine (4), Cytochrom-c-Oxidase (5), Myosin II (3, Schaden ×1,25), Telomerase (4, DNA ×1,3) → Ebene 2 V-ATPase (12, Kreuzung), Spektrin (8, LP ×1,25), Kernporen (10, Zellkern-DNA ×1,15) → Ebene 3 M6P-Rezeptor (50, Hydrolasen ×1,3), Carnitin-Shuttle (60; ab v0.27.0 TOM/TIM-Komplex, Zellatmung ×1,2), Arp2/3 (80, Phagozytose, Kreuzung), Kohesin (60, Genom ×1,1) → Ebene 4 RNA-Interferenz (800, Schaden durch Viren ×0,85), Genomduplikation (1.500, Kreuzung) → Ebene 5 Fettsäure-Synthase (300), Mitochondriale Teilung (300) → Ebene 6 Cytochrom P450 (600) → Spitze „Zellverbund: bald“ (Tor Mimivirus). Freischalt-Gene wirken ab Stufe 2 als Verstärker. Umschalter 1 · 2 · 3 über dem Baum.
- **Kampf:** Wellen ab 1, so stark wie Stufe-1-Welle n + 28 (Einstieg über 6 Wellen). Normale Gegner im Wechsel mit Profil (LP/Schaden): Viren-Schwarm (0,35/2,8, klein → Verteidigung), Pseudomonaden (0,8/1,3, klein), Mykobakterien (3,2/0,3, mittel, Wachshülle → Angriff), Legionellen (1/1, mittel). Bosse alle 5 Wellen mit eigenem Profil (Marseillevirus, Mykobakterien-Kolonie, Legionellen-Biofilm, Pandoravirus, Naegleria, Mycobacterium-Kapsel, sonst Rivalen-Amöben). **Wimpertierchen** Welle 20 (×8), **Mimivirus** Welle 40 (×70), beide mit Porträt, Intro und SVG-Figur. Der Kampf-Reiter zeigt Gegnertyp, Größe und was hilft. Neue Jägerzelle (amöboid mit Scheinfüßchen, Zellkern, Mitochondrium, Lysosomen).
- **Phagozytose** (Kampf-Upgrade, Gen *Arp2/3*, Enzyme 600 × Maßstab × 2^Stufe plus Fremdgene, bis 25): kleine Gegner (ab Hydrolasen-Upgrade „Große Nahrungsvakuole“ auch mittlere) werden sofort verschlungen, wenn der Schwarm mindestens 60 % × 0,9^(Stufe−1) so stark ist. Nie gegen Bosse. **Hydrolasen-Upgrades** (bezahlt mit Hydrolasen): Große Nahrungsvakuole (einmalig), Lipasen gegen Wachs (LP der Mykobakterien ×0,8 je Stufe, bis 15), Nukleasen im Endosom (Schaden durch Viren ×0,85 je Stufe, bis 15).
- **Keine Aminosäuren oder Lipide aus dem Kampf;** Beute bleibt Beutereste (Nukleotide) und Fremdgene.
- **Generations-Reiter:** Ziel „Schritt zum Eukaryoten“ nach dem Mitochondrium, als Eukaryot „Schritt zum Zellverbund“ mit Bedingung Mimivirus (bis v0.70.0 „bald“).

**Eukaryot-Paket (v0.66.0, Punkt 274; ersetzt oben die Angaben zu Toren, Wellenstärke und den Bossen 15 und 35)**
- **Grundsatz (Tobi):** Kosten statt Sperren, keine Regler, keine vielen Entscheidungen. Neues soll sich kurz und belohnend anfühlen.
- **Stammbaum 3 ohne Generations-Tore:** Die Reihenfolge tragen allein die Preise (1 Einheit = `G3` × `GENE_SCALE[3]` = 100 Mio. DNA). Einstieg der gespreizten Gene in Mrd. DNA: V-ATPase 150 · M6P und Peroxine 400 · TOM/TIM 500 · Arp2/3 800 · RNAi 2.000 · Mitochondriale Teilung 3.000 · Fettsäure-Synthase 5.000 · Virus-Elemente 4.000 · Metabolon 6.000 · Cycline/CDK und Kinetochor 8.000 (bis v0.71.0: 8.000, 12.000, 12.000, 15.000) · Vitamin-Transporter 15.000 · AMPK 16.000 · Genomduplikation 25.000 · Cytochrom P450 35.000. Je Stufe steigen sie nur noch ×1,5–1,7. Die Tore der Stufe 2 bleiben.
- **Endosymbionten (Test, `core/data/symbionts.ts`, `core/symbionts.ts`):** Nach dem Boss-Sieg erscheint im Kampf-Reiter die Karte „Aufnehmen“ (kostenlos, die Beute gibt es trotzdem). Dauerhaft, je Generation höchstens eine Stufe je Art, additiv, ohne Höchststufe.

  | Boss | Symbiont | Vorbild | Wirkung je Stufe |
  |---|---|---|---|
  | 15 Cyanobakterien-Matte | Chromatophor | *Paulinella*, vor etwa 100 Mio. Jahren | Zuckeraufnahme +15 % |
  | 20 Wimpertierchen | Chlorella | *Paramecium bursaria* | ATP der Atmung +10 % |
  | 35 Stickstoff-Fixierer (UCYN-A) | Nitroplast | *Braarudosphaera bigelowii*, seit 2024 als Organell anerkannt | Aminosäure-Bildung +15 % |

  - Das Angebot wird aus dem Spielstand abgeleitet (Boss in dieser Generation besiegt, noch nicht aufgenommen). Es bleibt darum bei Auto-Kampf und offline stehen; beim Generationswechsel wird Offenes von selbst aufgenommen.
  - Nicht geeignet sind Viren, Mykobakterien, Legionellen (Parasiten von Amöben) und Räuber-Amöben. Diese Bosse bleiben reine Kämpfe.
- **Kampf:** Wellen so stark wie Stufe-1-Welle n + 60 (Einstieg über 3 Wellen). Neuer Gegnertyp Cyanobakterium: zäh (LP ×1,7), wenig Schaden (×0,6).
- **Globine (bis v0.72.0):** ATP der Atmung ×(1 + 0,25 × ln(1 + Globine × Ertrag × Gen) × Meilensteine). Der ATP-Bedarf der Stufe 3 steigt dafür (`STAGE3.atp` 150 → 350).
- **Willkommens-Fenster:** einmal beim Eintritt in die Stufe, danach im Evolution-Reiter unter „Was ist neu als Eukaryot?“. Was erst ein Gen freischaltet, trägt die Marke „im Stammbaum“.

**Kampf und DNA begleiten die ganze Stufe (v0.72.0, Punkte 280, 282)**
- **Warum:** Das Mimivirus fiel nach einem Tag, danach fehlten dem Kampf drei Wochen lang die Ziele. Ein frischer Eukaryot bringt alle Kampf-Gene mit und wird im ersten Lauf sehr schnell stark, danach wächst die Kampfkraft viel langsamer.
- **Wellenkurve (`stage3Base`):** Welle 1–5 wie bisher. Zwischen Welle 5 und 20 zählt jede Welle 3 Stufen zusätzlich, ab Welle 20 ist sie also so stark wie Stufe-1-Welle n + 105. Danach wächst die Stärke wieder normal. Wimpertierchen Stärke 1,5, Mimivirus 60.
- **Fremdgene** folgen der Stärke: Ein Gegner bringt so viel wie ein gleich starker vorher. Sonst fehlten die Fremdgene für die Merkmale.
- **Tore:** Wellen-Tore verlangen in Stufe 3 höchstens Welle 10 (`STAGE3_WAVE.gateMax`). Das Tor „Welle 25“ der Stoffwechsel-Enzyme bremste sonst die ganze Stufe: DNA des ersten Laufs 0,23 statt 1,7 T.
- **Sauerstoffkatastrophe** bleibt bei Welle 15, der Cyanobakterien-Matte, und kommt damit weiter am ersten Tag.
- **Gentransfer der Endosymbionten:** +6 % DNA beim Wechsel je Stufe, alle Gäste zusammen (`symbiontDnaMult`). Offene Angebote zählen mit, weil der Wechsel sie von selbst aufnimmt. Vorbild: Von den Genen im Kern der Pflanzen stammt ein beträchtlicher Teil vom früheren Cyanobakterium, auch *Paulinella* hat schon Gene des Chromatophors im Kern. Der Bonus bleibt im Zellverbund erhalten, wächst dort aber nicht weiter.
- **Billigere Gene:** Um 25–30 T DNA standen sechs teure Gene hintereinander, die wenig zum Wachstum beitragen. Dort stand die DNA fast still.

**Energie, Kampf und Verdauung (v0.73.0, Punkte 279, 283)**
- **Warum:** Energie, Globine und Phagozytose fühlten sich bedeutungslos an. Die ATP-Auslastung lag bei 0–2 %, Kämpfe waren in Sekundenbruchteilen vorbei.
- **Erhaltungsbedarf (`UPKEEP`, `upkeepAtp`):** Jede Organelle kostet einen Anteil dessen, was gerade ein Stück Membran an ATP liefert (Prinzip wie `CELL_ATP`). Sparsame Strukturen zählen weniger. Mehr Membranen entlasten voll, Ertrag, Cristae und Globine zum Teil: Ein Energie-Ausbau hilft also immer, macht das Thema aber nicht auf einen Schlag überflüssig. Eine kleine Zelle zahlt fast nichts (`half`), so bleibt der Anfang einer Generation wie vorher. Im Verbund übernehmen die Zelltypen diese Rolle, dort gilt er nicht.
- **Kampfdauer (`FIGHT_TIME`, `fightPace`):** Aus der bisherigen Dauer T wird 10 s × T^0,35 (Boss 18 s), nie kürzer als vorher. Der Faktor gilt für beide Seiten, der Ausgang bleibt also gleich. Mehr Lebenspunkte hätten auch die angezeigte Stärke der Gegner verändert.
- **Verdauung:** Phagosom und Lysosom verschmelzen, Hydrolasen zerlegen die Beute in Bausteine. Eine verschlungene Beute bringt im ausgebauten Zustand etwa eine halbe Sekunde der laufenden Bildung (`digestSecs`), addiert aus Lysosomen, Saurem pH, Hydrolasen und Phagozytose. Weil sie an der Bildung hängt, passt sie in jeder Größenordnung.
- **Kosten statt Sperren:** Phagozytose Stufe 25 und Hydrolasen Stufe 15 sind Knicke: danach ein Drittel der Wirkung je Stufe und ein Aufschlag auf den Preis. Die Große Nahrungsvakuole bleibt ein Schalter.
- **Globine:** sieben Meilensteine, jeder bringt einen festen Schritt ATP je veratmeter Glukose (Häm-Affinität und Gen vergrößern den Schritt) und senkt den Schaden giftiger Gegner um 15 %. Vorbild sind Flavohämoglobine, die Stickstoffmonoxid entgiften; *Dictyostelium* hat zwei davon.

**Aminosäuren (v0.74.0, Punkt 286)**
- **Warum:** Der Vorrat war in der zweiten Hälfte eines Laufs dauerhaft leer. Der Ribosomen-Ertrag steigt je Stufe ×1,45, die Bildung nur ×1,2, und der Auto-Kauf kaufte ihn trotz Mangel weiter. So lief die Leistung der Ribosomen der Bildung bis zum 200-Fachen davon, und kein Ausbau half mehr.
- **Regel (`riboEffIdle`, `AUTO.riboReserve`, bis v0.74.0 1,2, seit v0.75.0 1,35):** Auto-Kauf, „Alle bezahlbaren +1“ und „Nur Ertrag +1“ kaufen den Ribosomen-Ertrag erst, wenn die Bildung mindestens 1,35-mal so groß ist wie die Leistung der Ribosomen. Danach fehlt kurz etwas, bis die Bildung nachgewachsen ist. Zieht *trpL* die Bildung noch mit hoch, wird gekauft. Die einzelne Stufe bleibt kaufbar (keine Sperre) und sagt, dass sie gerade kaum etwas bringt.
- **Autophagie:** In v0.74.0 ein fester Faktor ×1,25 auf die ganze Bildung, seit v0.75.0 durch die eigene Leistung der Lysosomen ersetzt (unten).

**Dreiklang Biomasse, Aminosäuren, Proteine (v0.75.0, Punkt 288)**
- **Warum:** Biomasse, Aminosäuren und damit auch Proteine hingen allein am Zytoplasma und am rauen ER. Jetzt liefern fünf statt zwei Organellen.
- **Neue Quellen ab Stufe 3 (`SOURCE`, `aminoShares`, `serBioShare`), auch für die Kernzellen im Verbund:**

  | Organelle | liefert | wächst mit | Biologie |
  |---|---|---|---|
  | Mitochondrium | Aminosäuren | Cristae, Kapazität der Zellatmung (u. a. Mitochondriale Teilung), Transaminasen | α-Ketoglutarat → Glutamat, Oxalacetat → Aspartat |
  | Lysosomen | Aminosäuren | Anzahl, Saurer pH, Meilensteine, V-ATPase, M6P, Hydrolasen-Upgrades, *ATG* | Autophagie |
  | Glattes ER | Biomasse | Anzahl, Ertrag, Meilensteine, Fettsäure-Synthase | Membranlipide fürs Wachstum |

- **Rechnung:** Jede Quelle ist ein Anteil der Bildung im Zytoplasma. Lysosomen und glattes ER: Anteil × √(Leistung der Organelle ÷ Leistung des Zytoplasmas). Eine Ertrag-Stufe hebt ihren Beitrag damit um knapp 10 %. Mitochondrium: Anteil × veratmeter Anteil des Zuckers × Cristae-Faktor^0,3, also gut 10 % je Stufe Cristae. Eine feste Menge wäre nach wenigen Generationen bedeutungslos oder allein bestimmend, weil die Leistungen um viele Größenordnungen auseinanderlaufen.
- **Früher Zellverbund:** Dort hält ein Tor das Zytoplasma klein. Die Organellen springen ein, ist eine aber stärker als das Zytoplasma, wächst ihr Anteil nur noch langsam (`late`). Ohne diese Bremse kamen bis zu 93 % der Aminosäuren aus den Lysosomen.
- **Die Verdauungs-Beute** aus v0.73.0 bleibt daneben bestehen. Sie rechnet mit der gesamten Bildung und steigt also mit.
- **Mitochondrium ohne Kachel:** Es wird nur über Cristae ausgebaut. Sein Beitrag steht deshalb bei den Cristae im Stoffwechsel und in der Aufschlüsselung der Aminosäuren.
- **Sieben neue Gene im Stammbaum 3**, ohne Generations-Tore. Preise in Mrd. DNA:

  | Gen | Eltern | Wirkung je Stufe | Stufen | Einstieg |
  |---|---|---|---|---|
  | eIF4E | Calmodulin | Proteine ×1,1 | 6 | 150 |
  | rDNA-Kopien | eIF4E | Kosten der Ribosomen ×0,75 | 6 | 250 |
  | Glutamin-Synthetase | Calmodulin | Aminosäuren ×1,1 | 6 | 400 |
  | ATG-Gene | M6P-Rezeptor | Autophagie ×1,1 | 6 | 600 |
  | S6-Kinase | eIF4E | Leistung der Ribosomen ×1,1 | 6 | 1.000 |
  | Proteasom | ATG-Gene | Aminosäuren +0,5 % je 10 Chaperone | 5 | 1.200 |
  | Cyclin D | Cycline/CDK | Biomasse ×1,15 | 6 | 10.000 |

- **Maternale Enzyme (v0.76.0, Punkt 290):** achtes Gen dieser Reihe, hinter eIF4E, 5 Stufen ab 500 Mrd. DNA (×3 je Stufe). Jeder Lauf ab Stufe 3 startet mit +2 Stufen je Gen-Stufe in allen Stoffwechsel-Upgrades und der Amylase (`startMeta`), höchstens bis zur Knickstufe. Die Stufen gelten als gekauft, die nächste kostet also entsprechend mehr. Nuklease nicht enthalten. Biologie: zytoplasmatische Vererbung.
- **Enzym-Kondensate (v0.78.0, Punkt 302):** Gen hinter *Peroxine*, 1 Stufe, 60.000 × G3: hebt die Grenze der Labor-Ausbauten von 100 auf 200 (siehe `biosynthese.md`). *csaA* kostet seitdem 1,1 statt 1,5 Mio. × G3.
- **Meilensteine bis 1000 (v0.76.0, Punkt 292):** auch Chaperone, Golgi, Lysosomen, glattes ER, Fettsäure-Transporter und Globine. Globine: 500 zählt zwei, 1000 drei O₂-Schritte.
- **Sparsamkeit sichtbar (v0.76.0, Punkt 290):** Die nächste Spar-Stufe zeigt, wie sich der gesamte ATP-Bedarf ändert (`ecoGain`), Stärke unverändert. Über dem Knick sind es oft nur Bruchteile eines Prozents.
- **S6-Kinase ohne Eltern aus Stammbaum 2:** TOR und Raptor stehen nur im Infotext. Als Voraussetzung hätten sie eine Linie in einen anderen Baum gebraucht.

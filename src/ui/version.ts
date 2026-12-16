// Versionsnummer und „Was ist neu“ in Spielersprache. Bei jedem Bauauftrag Version hochzählen
// (package.json) und hier sowie in CHANGELOG.md eintragen.
export const VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';
export const COMMIT = typeof __APP_COMMIT__ !== 'undefined' ? __APP_COMMIT__ : '';
export const BUILD_DATE = typeof __APP_DATE__ !== 'undefined' ? __APP_DATE__ : '';

export const WHATS_NEW: Record<string, string[]> = {
  '0.46.0': [
    'Die Kernhülle (Schritt zum Proto-Eukaryoten) geht ohne Mindest-Generation: Sieg über das Asgard-Archaeon und genug DNA reichen. Dafür kostet sie mehr DNA.',
    'Kampf-Enzyme kosten nur noch Enzyme. Die Fremdgene bleiben ganz für die Merkmale.',
    'Auto-Kauf (lac-Operon) jetzt auch für Upgrades und den Stoffwechsel: Schalter an jeder Zeile, oben „Alle Auto an/aus“. Die günstigste Stufe kommt zuerst, der Kampf bleibt Handarbeit.',
    'Auto überspringt Käufe, die gerade nichts bringen (z. B. Membran ohne erreichbaren Zucker), und zeigt dann „pausiert“.',
    '„Willkommen zurück“ zeigt, wie viel gebildet und wie viel davon automatisch ausgegeben wurde, und was gekauft wurde.',
  ],
  '0.45.0': [
    'Jedes Upgrade kostet jetzt immer dieselbe Währung, auch nach groEL: Ertrag, Enzym-Stufen und die meisten Stoffwechsel-Upgrades Proteine; Sparsamkeit, Spezial-Pfade, Proteinqualitätskontrolle und Cristae Enzyme.',
    'Sparsamkeit und Spezial-Pfade gibt es erst mit Enzymen (Gen groEL). Vorher zeigen sie „Braucht Enzyme (Gen groEL)“.',
    'Neue Preise: Ab Proto-Eukaryot kosten Enzym-Stufen und Stoffwechsel-Upgrades Proteine zu passenden Preisen. Das Gen Eukaryot kostet doppelt so viel DNA, damit das Tempo gleich bleibt.',
    'Bereits gekaufte Stufen bleiben erhalten.',
  ],
  '0.44.0': [
    'Enzyme stehen als Prokaryot jetzt oben in der Leiste, sobald du sie freigeschaltet hast. Die Nukleotide findest du in der Übersicht; ein Punkt meldet, wenn der nächste Zyklus nur noch auf sie wartet.',
    'Späte Replikationszyklen kommen schneller: ab Zyklus 17 wird die Wartezeit nur noch 10 % länger statt 32 %.',
    'Ribosomen mit trpL: Fehlen Aminosäuren, zeigt der Hinweis, wie viel ein weiteres Ribosom noch bringt.',
    'Kürzere Hinweise bei Chaperonen und Globinen: Die wichtigen Zahlen sind jetzt auch auf kleinen Bildschirmen zu sehen.',
  ],
  '0.43.0': [
    'Offline-Fortschritt jetzt bis 12 h (vorher 8 h), damit eine Nacht ganz durchläuft. Mit spo0A weiter +4 h je Stufe.',
    'Replikationszyklen dauern länger: der erste nach 10 min, jeder weitere 32 % länger als der vorige, und sie brauchen mehr Nukleotide. Bereits abgeschlossene Zyklen bleiben.',
    'Das Spiel ist jetzt auf längere Generationen ausgelegt: anfangs etwa ein Tag, später mehrere Tage.',
    'In der ersten Generation zählt die DNA über 200 nur noch gedämpft (Start-Rekord 100), wie später über dem doppelten Rekord.',
  ],
  '0.42.0': [
    'Neu: Replikationszyklen. Bei jeder Teilung kopiert die Zelle ihr Genom: Ein Zyklus ist fertig, wenn genug Biomasse, genug Zeit und genug Nukleotide da sind. Jeder Zyklus bringt +15 % DNA beim Wechsel.',
    'Im Reiter Evolution siehst du, wann der nächste Zyklus kommt (drei Balken), und was er an DNA bringt. Ein Punkt am Reiter meldet einen neuen Zyklus.',
    'Besiegte Wellen zählen nicht mehr für die DNA. Der Kampf bringt weiter Fremdgene, Nukleotide und die Bosse der Stufen.',
    'Anabolismus-Enzyme sind ein langfristiger Hebel: jede Stufe deutlich teurer, wirkt dafür doppelt so stark. Aminosäure-Transporter und Qualitätskontrolle sind etwas teurer.',
  ],
  '0.41.0': [
    'Kaufmenge getrennt: Strukturen, Upgrades und Jägerzellen merken sich ×1 · ×5 · ×10 · Max jeweils für sich. Leuchtende Punkte zeigen immer, ob eine Stufe bezahlbar ist.',
    'Stoffwechsel → Wachstum: neue Anabolismus-Enzyme bringen mehr Biomasse, kosten aber ATP. Lohnt sich, wenn Energie übrig ist.',
    'Neue Wachstums-Gene im Stammbaum: ftsZ, TOR-Kinase und Cycline/CDK. Das Nukleoid gibt dafür nur noch DNA.',
    'Fortschritt etwas langsamer: das Zytoplasma bildet weniger Biomasse, die neuen Hebel gleichen einen Teil aus.',
  ],
  '0.40.0': [
    'Neue Gene im Stammbaum, die mit deinem Fortschritt wachsen: z. B. CRISPR-Spacer (stärker je besiegtem Gegnertyp) oder Epigenetik (mehr Fremdgene je Boss-Sieg). Ohne Obergrenze.',
    'Ressourcenleiste: vier feste Ressourcen je Stufe. Antippen zeigt alle mit Vorrat und Rate; ein roter Punkt warnt, wenn eine andere knapp wird.',
    'Stoffwechsel: Nukleotide sind jetzt ein eigenes Glied. Der Aufbau zeigt immer, was mehr Aminosäuren bringt.',
  ],
  '0.39.0': [
    'Stoffwechsel: Im geöffneten Glied stehen die Upgrades jetzt ganz oben, Erklärungen darunter zum Aufklappen. Jedes Glied zeigt, was darin steckt.',
    'Ein Engpass zeigt jetzt „Was hilft“: alle Hebel, auch aus anderen Reitern, und wer die knappe Ressource verbraucht.',
    '„Alle +1“ sagt jetzt, was gekauft wird, und steht direkt über diesen Upgrades. Stoffwechsel-Upgrades sind ab dem Proto-Eukaryoten teurer.',
    'Neu: Ein Timer im Reiter Evolution zeigt, wie lange die Generation schon läuft, auch die Zeit offline.',
  ],
  '0.38.0': [
    'Neue Reiterleiste: Zelle · Stoffwechsel · Kampf · Labor · Evolution. Die Optionen findest du oben rechts am Zahnrad.',
    'Stoffwechsel als Fluss: ein Bild von der Umgebung bis zum Wachstum, der Engpass ist rot. Tippe ein Glied an, um es auszubauen.',
    'Evolution: Generation, Stammbaum und neu die Chronik deiner Generationen (ab jetzt aufgezeichnet).',
  ],
  '0.37.0': [
    'Neu ausbalanciert: Der Fortschritt ist etwas langsamer, DNA wächst gleichmäßiger, Bosse sind härter.',
    'Ein Protein braucht jetzt mindestens 5 Aminosäuren. Die Kernhülle gibt es frühestens ab Generation 10.',
    'Weniger ATP-Spitzen: Bei Energiemangel drosselt die Zelle zuerst die Proteinsynthese.',
  ],
  '0.36.0': [
    'Die Kopfzeile im Kampf bleibt ruhig: Kampfkraft mit fester Breite, der Zuwachs blendet sich kurz darüber ein.',
    'Generation: Unter der Schwelle siehst du jetzt, wie viel DNA es an der Schwelle ungefähr gäbe.',
  ],
  '0.35.0': [
    'Keine springenden Zeilen mehr: Vorräte, Preise und Werte bleiben an ihrem Platz, auch wenn die Zahlen wachsen (z. B. die Vorräte oben im Kampf-Reiter).',
    'Kaufknöpfe zeigen oben die Wirkung und darunter Preis und Stufe.',
  ],
  '0.34.0': [
    'Deine Zelle lebt: Glukose, Aminosäuren und Nukleotide schwirren herum, Glukose kommt durch die Transporter herein, an den Ribosomen wachsen Aminosäure-Ketten und ATP blitzt auf. Bei Mangel siehst du weniger Teilchen.',
    'In den Optionen stellst du die Animationen auf an, reduziert oder aus.',
    'Strukturen/Upgrades und die Kaufmenge stehen wieder in einer Zeile.',
  ],
  '0.33.0': [
    'Fremdgene, die die Restriktionsenzyme abbauen, werden jetzt zu Nukleotiden. Die Kachel im Kampf zeigt, wie viele pro Sekunde.',
    'Neue Kaufmenge ×5 zwischen ×1 und ×10. Leuchtende Punkte zeigen jetzt auch an den Upgrade-Filtern und im Stoffwechsel, wo du etwas kaufen kannst.',
    'Aminosäuren in der Vorschau: „reicht“ oder „Mangel“ mit Zahl; mit trpL siehst du, dass die Bildung mitzieht (Probelauf, sag Bescheid, ob es hilft).',
    'Als Eukaryot sind alle bekannten Strukturen in jeder Generation sofort frei, kein Freikaufen mehr.',
  ],
  '0.32.0': [
    'Neu ab dem Proto-Eukaryoten: das Gen Cofaktor-Synthese öffnet den Reiter Synthese. Dort stellen Aufträge in einigen Minuten Cofaktoren wie NAD⁺, FAD oder Häm her, auch während du weg bist.',
    'Mit den Cofaktoren kaufst du Upgrades im Synthese-Baum: mehr Plätze, schnellere Aufträge, Auto-Wiederholung und Boni für deine Zelle. Alles gilt nur für die laufende Generation.',
  ],
  '0.31.0': [
    'Der Schalter für den Fremdgen-Abbau sitzt jetzt direkt auf der Fremdgen-Kachel im Kampf.',
    'Ruhigere Karten: Die Knöpfe wandern beim schnellen Kaufen nicht mehr. In die Upgrades springst du nur noch über den Namen mit „›“.',
    'Die Zelle leuchtet: kräftigere Farben, neue Bausteine durch Meilensteine und Kampf-Merkmale (zum Beispiel Polysomen, Kapsel, Mikrotubuli). Mit der Lupe siehst du sie groß, Antippen zeigt den Namen.',
  ],
  '0.30.0': [
    'Restriktionsenzyme lassen sich abschalten: im Kampf bei den Fremdgenen (Info) und in den Optionen. Ausgeschaltet wird nichts abgebaut.',
    'Das Gen phaC ist gestrichen, spo0A hängt jetzt an trpL. Gekaufte Stufen bekommst du als DNA zurück.',
    'Große Gene brauchen jetzt eine Mindest-Generation: relA ab Generation 3, rpoS ab 4, groEL und Paraloge Gene ab 5 (als Eukaryot auch einige Gene von Stammbaum 3). Was du schon hast, bleibt. Die kleinen Gene sind etwas teurer.',
  ],
  '0.29.0': [
    'Restriktionsenzyme: Fremde DNA, die deine Zelle nicht braucht, wird abgebaut. Du behältst immer genug für je eine weitere Stufe aller Kampf-Upgrades, was darüber liegt, zerfällt mit einer Halbwertszeit von 1 Minute.',
  ],
  '0.28.0': [
    'Kampf: Deine Kampfkraft steht groß in einer Plakette oben, darunter die Stärke der nächsten Welle (grün: reicht, gelb: knapp, rot: zu schwach). Die Vorräte daneben haben jetzt ihre Ressourcenfarben.',
    'Fremdgene sind knapper: Nur der erste Sieg über Welle 1 gibt den großen Bonus, nicht mehr jede neue Welle. Dafür gibt jede Welle etwas mehr.',
  ],
  '0.27.0': [
    'β-Oxidation ist gestrichen: Lipide sind reines Baumaterial. Gekaufte Stufen bekommst du zurückerstattet.',
    'Neues Gen TOM/TIM-Komplex statt Carnitin-Shuttle: importiert Proteine ins Mitochondrium, Zellatmung ×1,2 pro Stufe. Deine Stufen bleiben erhalten.',
    'In der Zelle zu sehen: Mitochondrium mit Cristae, glattes ER, Lysosomen und Globine. Der Eukaryot bekommt eine amöboide Form.',
  ],
  '0.26.0': [
    'Neue Stufe Eukaryot: Nach dem Mitochondrium bringt dich das Gen Eukaryot (Aktomyosin) in die nächste Stufe, mit eigenem Stammbaum 3.',
    'Sauerstoff: Die Zellatmung braucht jetzt O₂. Er kommt über die Membran und die neuen Globine. Fehlt er, wird ein Teil des Zuckers nur vergoren. Achte auf die Sauerstoffkatastrophe!',
    'Neue Organellen: Lysosomen bilden Hydrolasen, das glatte ER baut selbst Lipide und entgiftet mit Cytochrom P450. β-Oxidation verbrennt Lipide im Mitochondrium.',
    'Kampf: neue Gegner (Viren brauchen Verteidigung, Mykobakterien Angriff), Phagozytose verschlingt kleine Gegner, Hydrolasen-Upgrades knacken Wachshüllen und Viren. Bosse: Wimpertierchen und Mimivirus.',
  ],
  '0.25.0': [
    'Kampf-Tab: Fremdgene, Proteine und Beutereste bleiben oben stehen, auch beim Scrollen. Rot heißt: Für das nächste Upgrade fehlt etwas.',
    'Der Spezial-Pfad kommt erst mit der Stufe Eukaryot. Schon gekaufte Stufen bekommst du zurückerstattet.',
    'Paraloge Gene: Doppelte Gene für Translationsfaktoren, Proteinausbeute ×3 pro Stufe. Das Gen rpoS (Spezialisierungen) liegt jetzt hinter relA.',
    'Mitochondrium: Die Zellatmung wirkt sofort und in jeder weiteren Generation, rund 30 statt 2 ATP pro Glukose und mehr Biomasse.',
  ],
  '0.24.0': [
    'Die erste Jägerzelle gewinnt Welle 1 jetzt sicher, auch beim Start als Proto-Eukaryot. Der erste Sieg über eine Welle gibt viel mehr Fremdgene.',
    'Fremdgene sind teurer und werden mit jeder Generation teurer. Beutereste und Fremdgene stehen groß oben im Kampf-Tab.',
    'Kampf-Tab: Du siehst, wie schnell dein Schwarm den Gegner auflöst und wie lange er durchhält, und ob Angriff oder Verteidigung gerade mehr bringt. Passende Merkmale sind markiert.',
    'Die ATP- und Aminosäure-Vorschau beim Kauf rechnet Meilensteine mit (★). Kein Mangel mehr aus heiterem Himmel.',
    'Energie-Tab: Rot ist jetzt immer der echte Engpass. Ein anderer Gärungsweg steht nur noch als Alternative darunter.',
    'Upgrades starten auf „Ertrag“, „Alle“ steht rechts, und dein Filter bleibt beim Antippen einer Struktur erhalten.',
  ],
  '0.23.0': [
    'Neu: Fremdgene. Besiegte Wellen hinterlassen DNA-Stücke, Bosse viel mehr. Merkmale und Kampf-Enzyme kosten jetzt zusätzlich Fremdgene. Sie verfallen beim Generationswechsel.',
    'Kampf gibt keine Biomasse mehr. Beute liefert nur noch Nukleotide, die Protease ist weg (alte Ausgaben bekommst du zurück). Dafür zählt jede besiegte Welle mehr für die DNA.',
    'Tippe eine Strukturkarte an: Du landest bei ihren Upgrades. Der Upgrades-Reiter hat einen Filter Alle · Ertrag · Sparsamkeit · Spezial.',
    'Energie-Tab: Die Kette Umgebung → Aufnahme → Gärung → ATP zeigt, welches Glied bremst, mit Sprung zur Lösung. Der größte Verbraucher ist markiert.',
    'Farben: Rot heißt Mangel, Gelb heißt „dieser Kauf würde knapp“. Die Kauf-Anzeige ist kürzer und hat Symbole.',
    'Spezialisierungen kosten mehr und jede deutlich mehr als die vorige.',
  ],
  '0.22.0': [
    'Neu: Reiter „Upgrades“ in der Zellübersicht. Alle Upgrades aller Strukturen auf einer Seite.',
    'Neu: Gen lac-Operon. Danach kauft „Auto“ an einer Struktur alle 5 Sekunden eine Stufe, wahlweise ohne Limit oder mit höchstens 50 % deines Vorrats.',
    'Energie im Blick: Die ATP-Leiste zeigt Bildung und Auslastung, jeder Kauf zeigt, wie viel ATP er zusätzlich braucht.',
    'Kampf: Wellen werden steiler, Kämpfe dauern länger, Bosse spürbar. Das Asgard-Archaeon ist jetzt etwa 20-mal so stark wie Welle 40 statt unerreichbar. Kampfkraft steht fest oben.',
    'Spezialisierungen kommen nacheinander, haben einen festen Preis pro Generation und lassen sich in Stufen aufwerten.',
    '×10 und Max gibt es ab Generation 3. Weniger Beute, langsamere DNA-Explosion, Lipide ohne Speichergrenze.',
  ],
  '0.21.0': [
    'Neu: Spielprotokoll. In den Optionen kannst du es exportieren und zur Auswertung weitergeben (bleibt nur auf deinem Gerät).',
    'Vor einem neuen Boss hält der Kampf an: Du siehst die Stärke im Vergleich und startest mit „Kampf beginnen“. Bis dahin sammelt dein Schwarm weiter Beute.',
    'phaC wirkt auch, wenn du es direkt nach dem Wechsel kaufst; in einer neuen Stufe startest du bei 0.',
    'Kleinigkeiten: Zahlen mit T, Nukleotide auf der Replikations-Karte, Meilensteine für Lysozym und Katalase, ×1/×10/Max bleibt sichtbar, Ausbau-Tipps nicht mehr rot.',
  ],
  '0.20.0': [
    'Die Seite bleibt beim Scrollen stehen: Leiste oben und Navigation unten verrutschen nicht mehr.',
    'Der Zelle-Tab scrollt flüssig: Die Zellansicht wechselt nur noch zwischen groß und klein.',
    'Gene wirken stärker: ptsG und rrn-Operons ×1,4 pro Stufe, und der Genom-Bonus gibt am Anfang mehr. Die zweite Generation läuft deutlich schneller.',
  ],
  '0.19.0': [
    'Neue Stufe: der Proto-Eukaryot. Nach dem Sieg über das Asgard-Archaeon führt das Gen Kernhülle zur Evolution: Zellkern, raues ER, größere Zelle ohne Wand.',
    'Neu: Lipide als Baumaterial (Fettsäure-Transporter), der Golgi-Apparat und ein eigener Stammbaum mit Umschalter zum alten.',
    'Neue Gegner: Streptokokken, Staphylokokken, Spirochäten, Myxobakterien. Finale: das Alphaproteobakterium, der Vorfahr der Mitochondrien.',
  ],
  '0.18.0': [
    'Neu: Knöpfe „Alle +1“. Ein Tipp hebt alle Strukturen, alle Ertrag-Pfade, alle Merkmale usw. um eine Stufe; am Knopf stehen die Gesamtkosten.',
    'Neue Leiste: vier feste Spalten (Biomasse, Aminosäuren, Proteine, Enzyme), darunter ATP als Energiebalken mit Zahl.',
    'Stammbaum: Nach der ersten Generation gibt es weniger DNA, dafür wächst sie über dnaE stärker. groEL, relA und rpoS kosten mehr.',
    'Chaperone zeigen ihre Kapazität und sagen, ob mehr Chaperone etwas bringen.',
    'Zelle, Kampf und Hinweise bewegen sich wieder flüssig.',
  ],
  '0.17.0': [
    'Endboss in Welle 40: das Asgard-Archaeon, ein naher Verwandter des Vorfahren aller Eukaryoten.',
    'Ein Sieg reicht für immer. Danach rückt die Kernhülle (der Schritt zum Eukaryoten) in Reichweite.',
    'Die Kernhülle im Stammbaum zeigt jetzt, was noch fehlt: Sieg und DNA.',
    'Chaperone falten höchstens die Hälfte der neuen Proteine, damit nie alle Proteine fehlen.',
  ],
  '0.16.0': [
    'Spart Akku: Die Anzeige rechnet seltener, Leuchten ohne teure Filter. Neu: Energiesparmodus in den Optionen.',
    'Engpass klar erkennbar: Fehlen Aminosäuren, steht in der Leiste „leer“ und darunter, wie viel fehlt.',
    'Hinweise springen nicht mehr: Zahlen stehen an fester Stelle, der Satz darunter bleibt ruhig.',
    'Alle Boni und Abzüge einheitlich als Faktor, z. B. „ATP-Bedarf ×0,85“.',
    'Spezialisierungen brauchen jetzt das Gen rpoS im Stammbaum (ab Generation 2).',
  ],
  '0.15.0': [
    'Neuer Kampfbildschirm: Deine Jägerzellen zeigen ihre Merkmale (Geißeln, Zellwand, Kapsel, Toxine, Kampf-Enzyme).',
    'Gegner in echten Bakterienformen: Kokken, Stäbchen, Spirillen, Vibrionen. Bosse wie Bdellovibrio, Phage T4 oder Streptomyces.',
    'Kleine Animationen: Schwimmen, Vorstoß, Treffer, Toxinwolke, Schadenszahlen und Lyse beim Sieg.',
  ],
  '0.14.0': [
    'Ruhigeres Tempo ab Generation 2: Kosten steigen etwas steiler, die Generationen wachsen gleichmäßiger.',
    'Gärungswege mit echtem Nachteil: Milchsäure bremst das Wachstum, Ethanol schwächt die eigenen Jägerzellen.',
    'Kampf-Enzyme Lysozym und Katalase (mit Enzymen bezahlt), Proteinqualitätskontrolle und die Gene dnaK/dnaJ und rpoH für mehr Faltung.',
    'Spezialisierungen kosten Proteine passend zu deiner Proteinbildung.',
    'Leiste in festen Spalten mit großer Schrift; mit fünf Werten zeigt ATP nur den Balken (Zahl beim Antippen).',
    '„Neues Spiel starten“ steht jetzt ganz oben in den Optionen.',
  ],
  '0.13.0': [
    'Neue Ebene: Enzyme. Das Gen groEL schaltet Chaperone frei, die Proteine zu Enzymen falten.',
    'Mit Enzymen bezahlst du dann die höheren Upgrades: Sparsamkeit, Spezial, Enzym-Stufen und Stoffwechsel-Upgrades.',
    'Tipp: groEL direkt nach dem Generationswechsel kaufen, dann gilt es sofort.',
  ],
  '0.12.0': [
    'Neue Icons im Fluoreszenz-Stil: Ribosom mit Untereinheiten, Membran als Lipid-Doppelschicht, ATP mit drei Phosphaten und mehr.',
    'Der Pfad „Sparsamkeit“ ist am Anfang teurer.',
  ],
  '0.11.0': [
    'Musik und Sound: ruhige Klänge unter dem Mikroskop. Einstellbar in den Optionen.',
    'Neues Gen trpL (Attenuation): Fehlen den Ribosomen Aminosäuren, fährt die Zelle die Synthese hoch. Tipp für Generation 2!',
    'Leiste zeigt bei Aminosäuren die Bilanz: grün = reicht, rot = es fehlt.',
    'Stoffwechsel mit Unterreitern (Energie, Verdauung, Aufbau); Gärungswege zeigen ihre Wirkung mit Pfeilen.',
    'Gesperrte Knöpfe sagen, wo die Bedingung zu finden ist; Antippen springt hin.',
    'Merkmale erst ab der ersten Jägerzelle; amyE sitzt weiter oben im Stammbaum.',
  ],
  '0.10.0': [
    'Energie ist wieder ein echter Engpass: Wer schneller wächst, braucht mehr ATP. Das Nahrungsangebot schwankt.',
    'Stoffwechsel mit eigenen Upgrades: Enzym-Stufen, Glykogenspeicher, Aminosäure-Transporter, De-novo-Nukleotide.',
    'Wähle deinen Gärungsweg: Milchsäure, gemischte Säuren (mehr ATP) oder Ethanol (hilft im Kampf).',
    'Tore: Manche Upgrades brauchen Fortschritt in einem anderen Bereich, der Knopf sagt dir, was fehlt.',
    'Gene als Stammbaum mit vier Ästen, Kreuzungen und der Kernhülle als fernes Ziel.',
  ],
  '0.9.0': [
    'Schlankere Leiste: nur Biomasse, Aminosäuren, Proteine und ATP. Beutereste stehen im Kampf und im Stoffwechsel, Nukleotide bei der Generation.',
    'Die Zelle wächst sichtbar weiter: bis zu 10 Geißeln, danach werden die Teile dicker, länger und bekommen Rang-Farben (weiß → gelb → blau → orange → lila → grün).',
    'Spezialisierungen und große Meilensteine zeigen einen kurzen Effekt in der Zelle.',
    'Upgrade-Knöpfe zeigen direkt ihre Wirkung, z. B. „×1,25 Biomasse“.',
    'Meldungen erscheinen unten; die betroffene Ressource leuchtet oben kurz auf.',
    'Generationswechsel: Die 3 µg Biomasse musst du im Moment des Wechsels besitzen.',
  ],
  '0.8.0': [
    'Neue Ressourcenleiste als Membran: Biomasse links groß, Baustoffe in der Mitte (wischbar), ATP rechts mit Deckungsbalken.',
    'Die Zelle bleibt oben im Zelle-Reiter stehen und wird beim Scrollen kleiner. Neue Teile ploppen kurz auf.',
    'Kompakte Strukturkarten; ein Punkt am Knopf „Upgrades“ zeigt, wenn du dir etwas leisten kannst.',
    'Gesperrte Knöpfe sagen zuerst, was noch fehlt, z. B. „Noch 15 Zytoplasma“.',
    'Kampf: Nach einer Niederlage siehst du, wann der nächste Versuch kommt.',
  ],
  '0.7.0': [
    'Neues Aussehen: Dunkelfeld-Mikroskop mit leuchtenden Farben. Das helle Papier-Design gibt es weiter in den Optionen.',
    'Upgrades (Ertrag, Sparsamkeit, Spezial) direkt auf den Strukturkarten.',
    'Meilensteine bis 1000 Stück, jeder mit eigenem biologischen Namen.',
    'Generations-Reiter: alle Effekte farbig, Gene zeigen Vorher/Nachher.',
    'Versionsnummer in den Optionen, und diese Übersicht nach jedem Update.',
  ],
};

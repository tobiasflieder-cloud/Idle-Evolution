// Fortschritt: DNA, Generationswechsel, Replikationszyklen, Preis-Maßstab der Stufen, Freischaltungen

/**
 * Gestaffelte Upgrade-Pfade (Feedback 122): Sparsamkeit erst ab Ertrag-Stufe `ecoFromEff`, Spezial erst ab
 * Sparsamkeit-Stufe `specialFromEco` (Strukturen ohne Sparsamkeit: ab Ertrag-Stufe `specialFromEff`).
 */
export const PATH_STAGGER = { ecoFromEff: 5, specialFromEco: 2, specialFromEff: 8 };
/**
 * Spezialisierungen in Stufen (Feedback 114): Stufe L wirkt mit 1 + (Bonus − 1) × L (×2 → ×3 → ×4 …),
 * jede weitere Stufe kostet das `costMult`-Fache der vorigen. Der Grundpreis an Proteinen wird beim Start
 * der Generation festgelegt (aus dem Genom-Bonus) und ändert sich im Lauf nicht.
 */
export const SPEC_LVL = { costMult: 30, proteinGenomeExp: 2 };

/** Investitionen in die DNA-Ausbeute (gelten für die laufende Generation) */
export const DNA_BOOST = {
  polymerase: {
    name: 'DNA-Polymerase',
    info: 'Das Enzym, das die DNA kopiert. Jede Stufe macht die Replikation schneller und genauer: mehr DNA beim Generationswechsel.',
    res: 'protein' as const,
    baseCost: 150,
    ratio: 4,
    /** Feedback 171: +x je Stufe (linear statt ×1,1 je Stufe) */
    add: 0.1,
    /** Punkt 214 (v0.51.0): ab Stufe knee + 1 nur noch +addLate je Stufe */
    knee: 10,
    addLate: 0.05,
  },
  replikation: {
    name: 'Replikation vorbereiten',
    info: 'Die Zelle legt einen Vorrat an Nukleotiden (dNTPs) für die Kopie des Chromosoms an. Jede Stufe bringt mehr DNA beim Generationswechsel.',
    res: 'nukleotid' as const,
    baseCost: 25,
    ratio: 4,
    // Punkt 273 (v0.67.0): vorher 0,1 und 0,05; dNTPs sind der Rohstoff der Kopie
    add: 0.15,
    knee: 10,
    addLate: 0.075,
  },
  // Punkt 265 (v0.63.0): Auch Lipide und Enzyme haben einen Weg zur DNA. Lipide gibt es ab dem Proto-Eukaryoten, Enzyme ab groEL.
  membran: {
    name: 'Membran für die Tochterzelle',
    info: 'Bei der Teilung muss die Zelle ihre Membranfläche verdoppeln, sonst entsteht keine lebensfähige Tochterzelle. Jede Stufe bringt mehr DNA beim Generationswechsel.',
    res: 'lipid' as const,
    baseCost: 150,
    ratio: 4,
    add: 0.1,
    knee: 10,
    addLate: 0.05,
  },
  reparatur: {
    name: 'DNA-Reparatur',
    info: 'Ligase, Mismatch-Reparatur und Topoisomerasen sichern die Kopie. Weniger Fehler bedeuten mehr verwertbare DNA beim Generationswechsel.',
    res: 'enzym' as const,
    baseCost: 150,
    ratio: 4,
    add: 0.1,
    knee: 10,
    addLate: 0.05,
  },
};

/** Punkt 266 (v0.63.1): DNA beim Wechsel je erreichter Welle dieses Laufs (addiert) */
export const WAVE_DNA = { per: 0.005 };

/**
 * Kostenkurven werden mit jeder Generation steiler (v0.22.0, Feedback 115). v0.37.0 geprüft (Feedback 170): steiler
 * (Strukturen oder nur Upgrades) verlängert die Sparphasen kaum, bremst aber den Fortschritt stark; darum unverändert.
 */
export const TEMPO = { step: 0.03, max: 1.2 };

export type DnaBoostId = keyof typeof DNA_BOOST;

export const PRESTIGE = {
  minBiomass: 3e6, // 3 µg
  /** Genom-Bonus = 1 + genomeFactor × kbp^genomeExp */
  genomeFactor: 0.25,
  genomeExp: 0.3,
  /**
   * DNA-Basis aus der maximalen Biomasse (Punkt 214, v0.51.0; ersetzt die Rekord-Dämpfung aus Punkt 171),
   * x = max. Biomasse / minBiomass, x₀ = dnaFlatFrom (Stufe 1) bzw. dnaFlatFromEuk (Stufe 2 und 3):
   * bis x₀ wie bisher dnaBase × x^dnaExp, darüber dnaBase × x₀^dnaExp × (1 + ln(x / x₀) / dnaFlat)^(dnaExp × dnaFlat).
   * Der Exponent sinkt dort mit der Größe (dnaExp / (1 + ln(x / x₀) / dnaFlat)): Die Basis wächst immer weiter, nur
   * immer langsamer. Stufe 2 und 3 setzen später an (ihre Zellen sind etwa 1000-mal größer), sonst stockt dort der
   * Fortschritt. Vorher (bis v0.50.0): dnaBase × x^dnaExp, dazu die Rekord-Dämpfung.
   */
  dnaBase: 2,
  dnaExp: 1 / 3,
  dnaFlatFrom: 1,
  dnaFlatFromEuk: 1e3,
  dnaFlat: 40,
  /** Punkt 195 (v0.43.0, Tobi 15.12.): 12 h statt 8 h, damit eine Nacht durchläuft */
  offlineBaseHours: 12,
  offlinePerSpo0A: 4,
};

/**
 * Replikationszyklen (Punkt 194, v0.42.0): Bei jeder Teilung kopiert die Zelle ihr Genom. Ein Zyklus ist
 * abgeschlossen, wenn alle drei Bedingungen erfüllt sind (Höchststand der Biomasse, Zeit seit dem vorigen Zyklus,
 * Nukleotide; diese werden verbraucht). Jeder Zyklus bringt etwas mehr DNA beim Wechsel als der vorige (addiert, `dnaBase`, `dnaStep`) und
 * ersetzt den früheren Faktor „Besiegte Wellen“ (+9 % je Welle).
 * Zyklus n (ab 0): Biomasse `bio × 2ⁿ` (× Maßstab der Stufe), Zeit `time × timeRatio ⁿ` s, Nukleotide
 * `nucPerBio ×` Biomasse-Schwelle (die Genomkopie wächst mit der Zelle), erst ab Zyklus `nucFrom + 1`.
 * Die Nukleotid-Produktion folgt in allen Stufen grob der Biomasse (Simulation: 4–500 % der Höchst-Biomasse
 * je Generation), darum dieser Bezug statt einer festen Kurve.
 * Punkt 195 (v0.43.0, Tobi 15.12.): Zyklen langsamer und teurer, sie geben den Takt längerer Generationen vor.
 * Erster Zyklus nach 10 min (vorher 3 min), Wartezeit stufenlos +32 % je Zyklus (vorher +10 %): Bei reiner
 * Zeitbremse Zyklus 8 nach 4,3 h, 10 nach 7,8 h, 12 nach 14,1 h, 14 erst nach 24,9 h, also nach 24 h höchstens
 * 13 Zyklen = DNA ×3,2 (seit v0.63.0; vorher ×2,95). Nukleotide 1 % statt 0,5 % der Biomasse-Schwelle.
 */
export const CYCLE = {
  /** Punkt 263 (v0.63.0): Zyklus n bringt dnaBase + dnaStep × n (+11 %, +12 % …), addiert, ohne Knick. Späte Zyklen lohnen sich mehr. */
  dnaBase: 0.1,
  dnaStep: 0.01,
  bio: 1e4,
  time: 600,
  timeRatio: 1.32,
  /**
   * Feedback 196 (v0.44.0, Tobi 15.12.): Ab Zyklus 17 wächst die Wartezeit nur noch um 10 % (Zyklus 17 = Zyklus 16 × 1,1).
   * Mit +32 % wurde es bei mehrtägigen Generationen zu zäh (Zyklus 17 nach 14 h, 20 nach über einem Tag). Bei reiner
   * Zeitbremse: Zyklus 16 nach 43,7 h, 17 nach 2 d 7 h, 20 nach 4 d 2 h, 24 nach 7 d 10 h; bis 24 h unverändert.
   */
  slowFrom: 17,
  timeRatioLate: 1.1,
  nucPerBio: 0.01,
  nucFrom: 3,
};

/**
 * Stufe 2 fühlt sich wie ein frischer Start an: Alle Gene der Bakterienzeit wirken weiter, darum sind
 * alle Preise (und die Schwelle für den Generationswechsel) um feste Faktoren höher (per Simulation eingestellt).
 */
export const STAGE2 = {
  // v0.37.0: Genom und DNA wachsen langsamer (Feedback 171), darum viel kleinere Faktoren als bis v0.36 (70)
  /**
   * `meta`: zusätzlicher Faktor nur für die Stoffwechsel-Upgrades (Feedback 185). Die Produktion profitiert zu
   * Beginn der Stufe von allen Genen der Bakterienzeit; ohne ihn waren in der ersten Proto-Generation fast alle
   * Stoffwechsel-Stufen kaufbar. Ein höherer Maßstab für alle Enzym-/Proteinpreise hätte auch den Kampf gebremst.
   * `upProt` (v0.45.0, Punkt 200): Faktor für Proteinpreise der Upgrades (außer Ertrag) nach groEL. Seit diese
   * Upgrades fest in Proteinen kosten, fehlt der Umweg über die viel größere Enzymproduktion von Stufe 2/3
   * (Proteine wachsen dort nur ~1/1000 so schnell). 0,01 hält den Ausbau etwa auf dem Stand von v0.44.
   */
  // v0.53.0 (Punkt 219): bio 3 → 6, prot 2 → 5, enz 2 → 4 (Start in Stufe 2 langsamer)
  scale: { bio: 6, prot: 5, enz: 4, meta: 3e4, upProt: 0.01 },
  /** v0.53.0 (Punkt 222): ATP-Bedarf aller Verbraucher außer Kampf (größere Zelle; wie STAGE3.atp) */
  atp: 0.8, // v0.62.0 (Punkte 246, 248): 1,6 → 0,8, weil zählende Gene auf Biomasse und Proteine jetzt selbst ATP kosten
  /** Punkt 246 (v0.62.0): dazu ab dem Mitochondrium (fest; ersetzt den Bedarf, der mit dem veratmeten Anteil wuchs) */
  atpMito: 14, // v0.68.0 (Punkt 276): 7 → 14, weil Cristae, Bindeproteine und Amylase mehr ATP bringen
  /** v0.53.0 (Punkt 219): Genom-Bonus ab Stufe 2 nur hoch diese Potenz (abgeschwächt) */
  genomePow: 0.8,
  /**
   * DNA beim Generationswechsel: Eukaryoten haben ein größeres Genom (sichtbarer Faktor in der Aufschlüsselung).
   * v0.37.0: ×3 statt ×700, damit die Gene nicht gratis werden und der Stufenwechsel keinen DNA-Sprung macht (Feedback 171).
   */
  // v0.61.0 (Punkt 245): 3 → 50. Histone und gyrA trugen vorher ×190 in die Stufe; das größere Genom trägt jetzt den Sprung.
  dna: 50,
};
/** Stufe 3 (Eukaryot): eigener Preis-Maßstab und DNA-Faktor (per Simulation eingestellt) */
export const STAGE3 = {
  // v0.37.0: kleinere Faktoren als bis v0.36 (Preise 3000, DNA ×30.000), passend zur gedämpften DNA (Feedback 171)
  // meta 1: jeder höhere Faktor bremste Stufe 3 deutlich (Cristae sind dort der wichtigste ATP-Hebel), Feedback 185
  // upProt 0,01: wie Stufe 2 (Punkt 200, v0.45.0)
  scale: { bio: 35, prot: 40, enz: 40, meta: 1, upProt: 0.01 },
  dna: 150, // v0.61.0 (Punkt 245): 10 → 150 (Verhältnis zu Stufe 2 wie bisher, flachere DNA-Gene)
  /**
   * ATP-Bedarf aller Verbraucher: Eine eukaryotische Zelle ist viel größer und hält viel mehr Proteine und Membranen
   * in Betrieb (Energie je Gen weit über der eines Bakteriums). Darum reicht Gärung allein nicht mehr: Ohne genug
   * Kapazität der Mitochondrien fehlt ATP.
   */
  atp: 1000, // v0.68.0 (Punkt 276): 350 → 1000, weil Cristae, Bindeproteine und Amylase mehr ATP bringen; v0.66.0 (Punkt 274d): 150 → 350, weil Globine, Chromatophor und Chlorella mehr ATP bringen; v0.62.0 (Punkt 246): fester Faktor; vorher 7 × (1 + 8 × veratmeter Anteil), dazu mehr ATP je Glukose durch Cristae
  /**
   * Punkt 286 (v0.74.0): Aminosäure-Bildung ab Stufe 3. Autophagie: Lysosomen und Proteasom zerlegen ausgediente
   * Proteine, ihre Aminosäuren gehen zurück in den Vorrat. Wirkt auf die ganze Bildung, wächst also mit Zytoplasma, Transportern und Labor.
   */
  amino: 1.25,
};

/**
 * Erhaltungsbedarf der Zelle (Punkt 279, v0.73.0, nur Stufe 3): Organellen, Membranen und Transport wollen in Betrieb
 * gehalten werden. Größe = alle Organellen zusammen, sparsame zählen weniger (Pfad Sparsamkeit). Gemessen wird wie bei den
 * Zelltypen (`CELL_ATP`) in Membranen: Je Organelle `need` × so viel ATP, wie gerade ein Stück Membran liefert. Mehr
 * Membranen entlasten also voll, mehr Ertrag, Cristae und Globine zum Teil (Exponenten `eff`, `cristae`, `globin`; bei
 * `ref` gilt `need`, darunter höchstens ref/min-fach). `half`: Größe, bei der die halbe Last erreicht ist; eine kleine
 * Zelle zahlt fast nichts. Im Verbund übernehmen die Zelltypen diese Rolle.
 */
export const UPKEEP = { need: 0.13, half: 600, eff: 0.12, cristae: 0.18, globin: 0.18, ref: 11, min: 6 };

/** Stufe 4 (Zellverbund, v0.69.0): geschätzte Startwerte nach dem Muster von STAGE3, das Balancing folgt mit Schritt 3 */
export const STAGE4 = {
  scale: { bio: 1000, prot: 1e4, enz: 1e4, meta: 1, upProt: 0.01 },
  dna: 13000, // v0.72.0: 25.000 → 13.000, gleicht den Gentransfer der Endosymbionten aus (beim Eintritt etwa ×2)
  /** ATP-Bedarf der Kernzellen (viele Zellen statt einer); die Energiezellen liefern ihren Teil dazu */
  atp: 3000,
};

/** Sichtbarkeit von Tabs/Systemen nach maximaler Biomasse im Run (Kampf: nach Amylase) */
export const UNLOCK = {
  generation: 3e5,
};

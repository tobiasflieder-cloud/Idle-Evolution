// Produktionswerte: Raten, Sauerstoff, Lipide, Golgi, Lysosomen, Mitochondrium, Tippen

// Produktionswerte pro Stück (vor Multiplikatoren)
export const PROD = {
  zytoBiomass: 0.65, // pg/s (v0.41.0, Feedback 192: ×0,65, Ausgleich für Anabolismus und etwas langsameres Tempo)
  zytoAmino: 1.2, // Aminosäuren/s (v0.37.0: Einheit ×10, damit die Protein-Ausbeute bei 50 : 1 beginnt)
  membranTransport: 1.15, // Glukose/s (v0.53.0: 3 → 1,15, Punkt 222: Energie nur über die Membran, soll spürbar bleiben)
  riboAmino: 6, // verbrauchte Aminosäuren/s
  /** Bestes Verhältnis Aminosäuren : Protein (Obergrenze der Ausbeute, Feedback 169) */
  aminoPerProtein: 5,
  /** Startverhältnis Aminosäuren : Protein ohne Ausbeute-Faktoren (Feedback 169, Variante B) */
  aminoPerProteinStart: 50,
  /** Feedback 176: Ein Aminosäure-Vorrat wird über so viele Sekunden verteilt verbraucht (glättet den ATP-Bedarf) */
  aminoStockSec: 60,
  /** Feedback 176: bei ATP-Mangel zuerst die Proteinsynthese drosseln (1 = an) */
  atpProteinLast: 1,
  /** Untergrenze dafür: mindestens dieser Teil des gleichmäßigen Anteils (stringente Antwort drosselt, stoppt aber nicht) */
  atpProteinFloor: 0.5,
  glycolysisAtp: 2, // netto ATP pro Glukose
  /** Punkt 223 (v0.53.0): Stärke nach Amylase als Faktor auf die Aufnahme: 1 + starchUptake × Wirkung der Amylase */
  starchUptake: 0.5,
  /** Punkt 223: Beute-Faktor je Geißel (Chemotaxis): Beutereste und Fremdgene je Sieg +x je Geißel (bei voller Energie) */
  geisselPrey: 0.04,
  plasmidBonus: 0.05,
  nukleoidDna: 0.1,
  lootDigestRate: 0.03, // Anteil Beutereste pro Sekunde (Feedback 113: gleichmäßiger, keine ATP-Sprünge)
  nukleaseNuc: 0.5, // Nukleotide pro Beuterest
  chapProtein: 1, // Proteine/s, die ein Chaperon höchstens faltet
  enzymePerProtein: 0.5, // Enzyme pro gefaltetem Protein
  /** Enzym-Ära (Gen groEL): mehr brauchbare Proteine, weil weniger fehlgefaltet verloren gehen */
  groelProtein: 1.6,
  foldShareMax: 0.5, // höchstens dieser Anteil der neuen Proteine wird gefaltet
  zytoLipid: 0.005, // Lipide/s je Zytoplasma (Stufe 2, kleiner Teil)
  transLipid: 0.1, // Lipide/s je Fettsäure-Transporter (Stufe 2, Großteil)
  /** Upgrades in Enzymen (Sparsamkeit, Spezial, Qualitätskontrolle, Cristae; Punkt 200): Grundpreis × Faktor */
  enzymeCostFactor: 1.5, // Feedback 102: Enzym-Upgrades zu Beginn der Enzym-Ära nicht mehr wie ein Rabatt
  /** Punkt 200 (v0.45.0): Enzym-Stufen und Stoffwechsel-Upgrades in Proteinen kosten mit groEL so viel mehr (Ausgleich für Proteine ×1,6) */
  upProtGroel: 1.6,
  /**
   * ATP-Bedarf wächst mit der Arbeit (Feedback 51): Bedarf pro Stück × (Leistung pro Stück)^atpWorkExp.
   * Wer schneller Biomasse aufbaut, verbraucht auch mehr ATP.
   */
  atpWorkExp: 1,
  /** Nahrungsangebot schwankt (Nährstoffpulse): ±envSwing, Periode envPeriod s */
  envSwing: 0.25,
  envPeriod: 1200,
};

/**
 * Zellatmung (ab dem Gen Mitochondrium, Stufe 2 und 3), seit v0.53.0 (Punkt 223):
 * - Die Membran bestimmt allein, wie viel Zucker hereinkommt. Sauerstoff diffundiert frei und ist kein Engpass.
 * - Cristae (Stoffwechsel, v0.62.0, Punkt 246): mehr ATP je veratmeter Glukose; Membran = mehr Zucker, Cristae = mehr ATP je Zucker.
 * - Veratmet wird bis zur Kapazität der Mitochondrien: Anteil `mitoShare` der Aufnahme × Gene (Cytochrom-c-Oxidase,
 *   TOM/TIM, Mitochondriale Teilung) × Genom-Bonus. Was darüber hinaus aufgenommen wird, wird vergoren (2 ATP).
 * - `o2PerGlc` (C₆H₁₂O₆ + 6 O₂) dient nur der Anzeige des Sauerstoffverbrauchs.
 * - Globine (Stufe 3): ATP je veratmeter Glukose ×(1 + `globinAtp` × ln(1 + Globine × Ertrag × Gen) × Meilensteine), hilft immer, flacht ab.
 * - Lipide werden nicht verbrannt (β-Oxidation gestrichen, Punkt 149): Sie sind nur Baumaterial.
 * - Sauerstoffkatastrophe: ab Welle `eventWave` der Stufe (einmal, dauerhaft) Kapazität der Zellatmung ×`eventMult`.
 */
export const OXY = {
  o2PerGlc: 6,
  /** Anteil der Zuckeraufnahme, den die Mitochondrien ohne Ausbau veratmen (ab dem Gen Mitochondrium, Stufe 2 und 3) */
  mitoShare: 0.15,
  /** Stufe 3: Anteil × (größere Zelle, mehr Mitochondrien) */
  mitoShare3: 1,
  /**
   * Globine (Punkt 283, v0.73.0): feste Schritte statt Logarithmus. Jeder Globin-Meilenstein bringt `globinStep` ATP der
   * Atmung dazu; Häm-Affinität vergrößert den Schritt um `globinAff` je Stufe, das Gen Globine um `globinGene` je weitere
   * Stufe (beides addiert).
   */
  globinStep: 0.25,
  globinAff: 0.05,
  globinGene: 0.15,
  /** Flavohämoglobin entgiftet Stickstoffmonoxid und reaktive Gifte: Schaden giftiger Gegner × je Globin-Meilenstein */
  globinDetox: 0.85,
  eventWave: 15,
  /** Sauerstoffkatastrophe: Kapazität der Zellatmung × */
  eventMult: 1.5,
};

/**
 * Entgiftung (Stufe 3, Gen Cytochrom P450): Mit P450 erschließt die Zelle nährstoffreiche, aber giftige Lebensräume
 * (Nahrung ×`envBonus`, Multiplikator auf die Aufnahme der Membran). Die Giftlast steigt mit der höchsten Welle stufenweise (Konkurrenten wehren sich),
 * das glatte ER entgiftet. Deckung unter 100 %: Produktion ×(`floor` + (1 − `floor`) × Deckung).
 */
export const TOX = {
  envBonus: 2,
  perSer: 1,
  floor: 0.4,
  steps: [
    { wave: 0, load: 4, name: 'Ethanol und Säuren der Nachbarn' },
    { wave: 12, load: 15, name: 'Antibiotika aus Pilzen' },
    { wave: 24, load: 60, name: 'Schwermetalle' },
    { wave: 34, load: 250, name: 'Mykotoxine' },
  ],
};

/** Lysosomen (Stufe 3): verbrauchen Proteine, bilden Hydrolasen; verdauen Beutereste schneller */
export const LYSO = { protein: 0.5, hydroPerProtein: 0.5, digestPer: 0.04 };
/** Glattes ER (Stufe 3): Lipide/s je Stück */
export const SER = { lipid: 0.4 };

/**
 * Punkt 288 (v0.75.0): Bausteine aus weiteren Organellen (ab Stufe 3), als Anteil dessen, was das Zytoplasma bildet.
 * `lyso` (Autophagie → Aminosäuren) und `ser` (Membranlipide → Biomasse): Anteil × Verhältnis^`pow`, mit dem Verhältnis aus
 * Leistung der Organelle und des Zytoplasmas (ohne Boni), siehe `sourceShare`. Ist die Organelle stärker als das Zytoplasma
 * (Tor im frühen Zellverbund), wächst der Anteil nur noch mit `late`: Sie springt ein, übernimmt aber nicht allein.
 * `mito` (Citratzyklus → Aminosäuren): Anteil × veratmeter Anteil des Zuckers × Cristae-Faktor^`cristae`.
 */
export const SOURCE = { pow: 0.5, late: 0.12, cristae: 0.3, mito: 0.06, lyso: 0.35, ser: 0.7, /** je Hydrolasen-Upgrade */ perHydro: 0.1 };

/** Lipide (Stufe 2): Baumaterial, unbegrenzt wie alle Ressourcen (Feedback 124) */
export const LIPID = {
  /** Strukturen ab dieser Anzahl brauchen zusätzlich Lipide (Membranen) */
  from: 10,
  ratio: 1.12,
  /** ab 50 Stück dreifacher Lipidbedarf */
  bigFrom: 50,
  bigMult: 3,
  /** Punkt 234 (v0.57.0): Faktor auf alle Lipid-Preise (Lipide sollen bei Organellen öfter der Engpass sein) */
  mult: 7000,
  /** zusätzlicher Faktor im Eukaryoten (Stufe 3): dort wachsen die Lipide über das glatte ER langsamer mit */
  mult3: 0.2,
};

/** Golgi-Apparat: Wirkung pro Stück (addiert, × Ausbau) */
export const GOLGI = { enzPer: 0.04, dmgPer: 0.03 };
/**
 * Feedback 148: Mit dem Gen Mitochondrium atmet die Zelle sofort und dauerhaft (jede weitere Generation).
 * Glukose wird vollständig zu CO₂ oxidiert: rund 30 ATP statt 2 aus der Gärung (Lehrbuch: 30–32).
 * Ohne Gärungsprodukte fallen auch deren Vor- und Nachteile weg. Biomasse ×1,5: Mehr Energie und
 * Zwischenprodukte des Citratzyklus als Bausteine. Sauerstoff braucht der Proto-Eukaryot noch nicht.
 */
export const MITO = { atp: 30, biomass: 1.5 };

/** Tippen auf die Zelle = Nahrung aufnehmen */
export const TAP = {
  base: 1, // pg pro Tipp (× Genom-Multiplikator)
  rateSeconds: 1, // später: ein Tipp = so viele Sekunden Produktion
};

// Alle Inhalte als Datentabellen. Balancing passiert hier.

// ---------- Strukturen (Stufe 1: Prokaryot) ----------
export type StructureId = 'zytoplasma' | 'membran' | 'ribosom' | 'geissel' | 'plasmid' | 'nukleoid';
export type SinkId = 'wachstum' | 'protein' | 'bewegung' | 'kampf';

export interface StructureDef {
  id: StructureId;
  name: string;
  short: string;
  info: string;
  baseCost: number; // Biomasse (pg)
  costRatio: number;
  /** Freischalten per Klick kostet so viel Biomasse (0 = von Anfang an da) */
  unlockCost: number;
  /** Sonderpreis für das allererste Exemplar */
  firstCost?: number;
  /** Effizienz-Level möglich? (kostet Proteine) */
  eff?: { baseCost: number; ratio: number; mult: number; label: string };
  /** Pfad „Sparsamkeit“: weniger ATP-Bedarf (Freischaltung per Gen relA) */
  eco?: { baseCost: number; ratio: number; mult: number; label: string; info: string };
  /** Pfad „Spezial“: eigener Effekt (Freischaltung per Gen „Genduplikation“) */
  special?: { baseCost: number; ratio: number; mult: number; label: string; info: string; kind: BoostKind };
  /** Benannte Meilensteine bei Anzahl-Schwellen (inkl. großem Boost bei 100) */
  milestones?: Milestone[];
  /** Spezialisierung: Umbau zu einer höheren Form (gilt nur in dieser Generation) */
  spec?: Specialization;
  sink?: SinkId;
  /** ATP/s Bedarf pro Stück (wenn sink gesetzt) */
  atp?: number;
}

/** Wofür ein Boost gilt */
export type BoostKind = 'biomass' | 'amino' | 'uptake' | 'env' | 'ribo' | 'protOut' | 'plasmid' | 'nukDna' | 'loot';

export const BOOST_LABEL: Record<BoostKind, string> = {
  biomass: 'Biomasse',
  amino: 'Aminosäure-Bildung',
  uptake: 'Zuckeraufnahme',
  env: 'Nahrungsangebot',
  ribo: 'Proteinsynthese',
  protOut: 'Proteine pro Aminosäure',
  plasmid: 'Plasmid-Bonus',
  nukDna: 'DNA-Bonus der Nukleoide',
  loot: 'Beutereste',
};

export interface Milestone {
  at: number;
  name: string;
  info: string;
  boosts: Partial<Record<BoostKind, number>>;
}

export interface Specialization {
  name: string;
  info: string;
  /** ab dieser Anzahl möglich */
  at: number;
  biomass: number; // pg, Mindest-Belohnung (sonst Sekunden der eigenen Produktion)
  proteins: number;
  boosts: Partial<Record<BoostKind, number>>;
}

const ECO_INFO = 'Weniger ATP-Bedarf pro Stück.';

export const STRUCTURES: StructureDef[] = [
  {
    id: 'zytoplasma',
    name: 'Zytoplasma',
    short: 'Grundproduktion: Biomasse und Aminosäuren',
    info: 'Im Zytoplasma laufen Glykolyse und die Synthese von Aminosäuren und Zellbausteinen. Mehr Zytoplasma bedeutet mehr Wachstum, braucht aber dauerhaft ATP.',
    baseCost: 20,
    costRatio: 1.18,
    unlockCost: 0,
    firstCost: 150,
    eff: { baseCost: 10, ratio: 1.9, mult: 1.25, label: 'Stoffwechsel-Enzyme' },
    eco: { baseCost: 20, ratio: 2, mult: 0.85, label: 'Sparsame Stoffwechselwege', info: `${ECO_INFO} Enzyme mit höherer Affinität verschwenden weniger Energie.` },
    special: {
      baseCost: 15, ratio: 1.9, mult: 1.3, kind: 'amino',
      label: 'Aminosäure-Synthese',
      info: 'Enzyme der Aminosäure-Biosynthese (z. B. Transaminasen). Verstärken nur die Bildung von Aminosäuren, nicht die Biomasse.',
    },
    milestones: [
      { at: 10, name: 'Glykolyse-Enzymkomplexe', info: 'Die Enzyme der Glykolyse lagern sich zusammen; Zwischenprodukte wandern direkt weiter.', boosts: { biomass: 1.5 } },
      { at: 25, name: 'Metabolon', info: 'Enzyme aufeinanderfolgender Schritte arbeiten im Verbund, auch bei der Aminosäure-Synthese.', boosts: { amino: 1.5 } },
      { at: 50, name: 'Stoffwechsel-Netzwerk', info: 'Abbau- und Aufbauwege greifen eng ineinander.', boosts: { biomass: 1.5, amino: 1.5 } },
      { at: 100, name: 'Hochleistungs-Zytoplasma', info: 'Das ganze Zytoplasma ist auf Aufbau getrimmt.', boosts: { amino: 3 } },
    ],
    spec: {
      name: 'Dichtes Zytoplasma', at: 50, biomass: 3e6, proteins: 4000, boosts: { biomass: 2 },
      info: 'Makromolekulares Crowding: Im dicht gepackten Zytoplasma treffen Enzyme und Substrate öfter aufeinander, Reaktionen laufen schneller.',
    },
    sink: 'wachstum',
    atp: 1,
  },
  {
    id: 'membran',
    name: 'Zellmembran',
    short: 'Transportkapazität für Zucker',
    info: 'Transporter in der Membran nehmen Zucker aus der Umgebung auf. Die Membran bestimmt, wie viel Glukose pro Sekunde in die Zelle kommt, und damit, wie viel ATP die Glykolyse liefern kann.',
    baseCost: 30,
    costRatio: 1.2,
    unlockCost: 0,
    eff: { baseCost: 12, ratio: 1.9, mult: 1.25, label: 'Transporter-Affinität' },
    special: {
      baseCost: 20, ratio: 1.9, mult: 1.2, kind: 'env',
      label: 'Bindeproteine',
      info: 'Bindeproteine fangen Zucker auch bei niedriger Konzentration ein und reichen ihn an die Transporter weiter: mehr nutzbare Nahrung.',
    },
    milestones: [
      { at: 10, name: 'Porine', info: 'Kanalproteine lassen kleine Moleküle wie Zucker leichter passieren.', boosts: { uptake: 1.5 } },
      { at: 25, name: 'ABC-Transporter', info: 'Transporter, die Zucker unter ATP-Verbrauch auch gegen ein Gefälle in die Zelle pumpen.', boosts: { uptake: 2 } },
      { at: 100, name: 'Transporter-Teppich', info: 'Die Membran ist dicht mit Transportern besetzt.', boosts: { uptake: 3 } },
    ],
    spec: {
      name: 'Doppelmembran', at: 25, biomass: 1.5e6, proteins: 2500, boosts: { uptake: 2 },
      info: 'Eine äußere Membran (wie bei gramnegativen Bakterien) umschließt den Periplasma-Raum. Dort sammeln Bindeproteine Zucker und reichen ihn an die Transporter weiter.',
    },
  },
  {
    id: 'ribosom',
    name: 'Ribosomen',
    short: 'Proteinsynthese aus Aminosäuren',
    info: 'Ribosomen verknüpfen Aminosäuren zu Proteinen. Jede Peptidbindung kostet Energie (rund 4 ATP-Äquivalente). Proteine sind der Baustoff für Enzyme, Effizienz-Level und Kreaturen.',
    baseCost: 100,
    costRatio: 1.22,
    unlockCost: 200,
    eff: { baseCost: 15, ratio: 1.95, mult: 1.3, label: 'Translationsfaktoren' },
    eco: { baseCost: 25, ratio: 2, mult: 0.85, label: 'Energiesparende Translation', info: `${ECO_INFO} Weniger GTP-Verbrauch pro verknüpfter Aminosäure.` },
    special: {
      baseCost: 25, ratio: 1.9, mult: 1.15, kind: 'protOut',
      label: 'Genauere Translation',
      info: 'Weniger fehlerhafte Proteine, die wieder abgebaut werden müssen: Aus denselben Aminosäuren entstehen mehr brauchbare Proteine.',
    },
    milestones: [
      { at: 25, name: 'Polysomen', info: 'Mehrere Ribosomen lesen gleichzeitig dieselbe mRNA ab.', boosts: { ribo: 2 } },
      { at: 50, name: 'Gekoppelte Transkription und Translation', info: 'Bei Bakterien beginnen Ribosomen schon an der mRNA, während sie noch abgelesen wird.', boosts: { ribo: 1.5 } },
      { at: 100, name: 'Ribosomen-Fabrik', info: 'Ein großer Teil der Zellmasse besteht jetzt aus Ribosomen.', boosts: { protOut: 3 } },
    ],
    spec: {
      name: 'Bindungsbooster', at: 25, biomass: 2e6, proteins: 3000, boosts: { ribo: 2 },
      info: 'Elongationsfaktoren (z. B. EF-Tu, EF-G) beschleunigen jeden Schritt: Beladene tRNAs kommen schneller an, das Ribosom rückt schneller weiter.',
    },
    sink: 'protein',
    atp: 2,
  },
  {
    id: 'geissel',
    name: 'Geißel',
    short: 'Chemotaxis: erschließt mehr Nahrung',
    info: 'Mit der Geißel schwimmt die Zelle gezielt zu Nahrungsquellen (Chemotaxis). Mehr Geißeln vergrößern das Nährstoffangebot. Der Motor läuft über den Protonengradienten; den baut die ATP-Synthase unter Gärung aus ATP auf, deshalb kostet Bewegung hier ATP.',
    baseCost: 500,
    costRatio: 1.26,
    unlockCost: 500,
    eff: { baseCost: 25, ratio: 2, mult: 1.25, label: 'Motorproteine' },
    eco: { baseCost: 30, ratio: 2, mult: 0.85, label: 'Effizienter Motor', info: `${ECO_INFO} Der Geißelmotor nutzt den Protonengradienten besser.` },
    special: {
      baseCost: 30, ratio: 1.9, mult: 1.25, kind: 'loot',
      label: 'Beute-Chemotaxis',
      info: 'Die Zelle folgt den Spuren besiegter Gegner: mehr Beutereste pro Welle.',
    },
    milestones: [
      { at: 5, name: 'Chemorezeptoren', info: 'Rezeptor-Cluster an der Zellspitze spüren kleinste Änderungen der Zuckerkonzentration.', boosts: { env: 1.5 } },
      { at: 15, name: 'Schwärmen', info: 'Viele Zellen bewegen sich gemeinsam über Oberflächen und erschließen neue Nahrung.', boosts: { env: 2 } },
      { at: 100, name: 'Schwarm-Navigation', info: 'Die Zelle findet zielsicher jede Nahrungsquelle.', boosts: { env: 3 } },
    ],
    spec: {
      name: 'Peritriche Begeißelung', at: 15, biomass: 2e6, proteins: 3000, boosts: { env: 2 },
      info: 'Geißeln über die ganze Zelloberfläche verteilt (wie bei E. coli): Sie bündeln sich zum Schwimmen und lassen die Zelle bei Bedarf schnell die Richtung wechseln.',
    },
    sink: 'bewegung',
    atp: 3,
  },
  {
    id: 'plasmid',
    name: 'Plasmide',
    short: '+5 % auf Biomasse, Aminosäuren und Proteine',
    info: 'Kleine ringförmige DNA-Moleküle mit Zusatzgenen. Jedes Plasmid gibt einen kleinen Bonus auf die Produktion, kostet kein ATP, wird aber schnell teurer.',
    baseCost: 2000,
    costRatio: 2.3,
    unlockCost: 800,
    milestones: [
      { at: 3, name: 'Konjugation', info: 'Plasmide werden über einen Pilus an Nachbarzellen weitergegeben; nützliche Gene verbreiten sich.', boosts: { plasmid: 2 } },
    ],
  },
  {
    id: 'nukleoid',
    name: 'Nukleoid',
    short: '+10 % Biomasse, +10 % DNA beim Generationswechsel',
    info: 'Das ringförmige Chromosom liegt frei im Zytoplasma, verdichtet zum Nukleoid. Mehr Genkopien steigern die Genexpression und die DNA-Ausbeute beim Generationswechsel.',
    baseCost: 10000,
    costRatio: 3.8,
    unlockCost: 20000,
    milestones: [
      { at: 3, name: 'Nukleoid-assoziierte Proteine', info: 'Proteine wie HU und H-NS falten das Chromosom geordnet und erleichtern die Replikation.', boosts: { nukDna: 1.5 } },
    ],
  },
];

export const STRUCT = Object.fromEntries(STRUCTURES.map((s) => [s.id, s])) as Record<StructureId, StructureDef>;

// Produktionswerte pro Stück (vor Multiplikatoren)
export const PROD = {
  zytoBiomass: 1, // pg/s
  zytoAmino: 0.12, // Aminosäuren/s
  membranTransport: 3, // Glukose/s
  riboAmino: 0.6, // verbrauchte Aminosäuren/s
  aminoPerProtein: 5,
  glycolysisAtp: 2, // netto ATP pro Glukose
  envGlucose: 12, // Glukose/s im Umfeld
  envStarch: 60, // Glukose-Äquivalente/s nach Amylase
  geisselEnv: 0.5, // +50 % Nahrungsangebot pro Geißel (bei voller Energie)
  plasmidBonus: 0.05,
  nukleoidBiomass: 0.1,
  nukleoidDna: 0.1,
  lootDigestRate: 0.08, // Anteil Beutereste pro Sekunde
  proteaseAmino: 4, // Aminosäuren pro Beuterest
  nukleaseNuc: 0.5, // Nukleotide pro Beuterest
};

export const SINKS: { id: SinkId; name: string; info: string }[] = [
  { id: 'wachstum', name: 'Wachstum', info: 'Zytoplasma: Biomasse und Aminosäuren' },
  { id: 'protein', name: 'Proteinsynthese', info: 'Ribosomen: Aminosäuren → Proteine' },
  { id: 'bewegung', name: 'Bewegung', info: 'Geißeln: mehr Nahrung im Umfeld' },
  { id: 'kampf', name: 'Kampf', info: 'Jägerzellen im Gefecht' },
];

// ---------- Enzyme ----------
export type EnzymeId = 'amylase' | 'protease' | 'nuklease';
export interface EnzymeDef {
  id: EnzymeId;
  name: string;
  info: string;
  cost: number; // Proteine
  requiresWave: number; // höchste besiegte Welle
}
export const ENZYMES: EnzymeDef[] = [
  {
    id: 'amylase',
    name: 'Amylase',
    info: 'Wird nach außen abgegeben und spaltet Stärke zu Maltose und Glukose. Erschließt eine große, neue Zuckerquelle. Mehr Nahrung lockt allerdings Konkurrenten an.',
    cost: 1500,
    requiresWave: 0,
  },
  {
    id: 'protease',
    name: 'Proteasen',
    info: 'Bauen die Proteine in Beuteresten zu Aminosäuren ab. Mehr Aminosäuren, mehr Proteine.',
    cost: 1200,
    requiresWave: 1,
  },
  {
    id: 'nuklease',
    name: 'Nukleasen',
    info: 'Bauen die Nukleinsäuren in Beuteresten zu Nukleotiden ab. Nukleotide erhöhen die DNA-Ausbeute beim Generationswechsel.',
    cost: 2500,
    requiresWave: 3,
  },
];
export const ENZ = Object.fromEntries(ENZYMES.map((e) => [e.id, e])) as Record<EnzymeId, EnzymeDef>;

// ---------- Kampf ----------
export type TraitId = 'geissel' | 'zellwand' | 'toxin' | 'kapsel';
export interface TraitDef {
  id: TraitId;
  name: string;
  role: string;
  info: string;
  baseCost: number; // Proteine
  ratio: number;
  /** Multiplikator pro Stufe (Zellwand: LP, Geißel: Tempo, Bakteriozin: Schaden, Kapsel: weniger Schaden) */
  mult: number;
}
export const TRAITS: TraitDef[] = [
  { id: 'geissel', name: 'Geißel', role: 'Tempo', info: 'Schneller beim Gegner: mehr Angriffe pro Sekunde.', baseCost: 40, ratio: 1.6, mult: 1.1 },
  { id: 'zellwand', name: 'Zellwand', role: 'Lebenspunkte', info: 'Dickeres Peptidoglykan hält mehr aus.', baseCost: 40, ratio: 1.6, mult: 1.15 },
  { id: 'toxin', name: 'Bakteriozin', role: 'Schaden', info: 'Abgegebene Toxine, die konkurrierende Bakterien abtöten.', baseCost: 50, ratio: 1.6, mult: 1.15 },
  { id: 'kapsel', name: 'Kapsel', role: 'Schutz', info: 'Eine Schleimhülle aus Polysacchariden. Gegner können schlechter angreifen.', baseCost: 50, ratio: 1.6, mult: 1.1 },
];
/** Meilensteine der Merkmale: alle 10 Stufen ein großer Bonus */
export const TRAIT_BLOCK = { size: 10, mult: 2 };
export const TRAIT = Object.fromEntries(TRAITS.map((t) => [t.id, t])) as Record<TraitId, TraitDef>;

export const CREATURE = {
  name: 'Jägerzelle',
  baseCost: 120000,
  costRatio: 1.32,
  hp: 20,
  dps: 2,
  atp: 0.5, // pro Kreatur im Kampf
  pauseAfterWin: 1.5, // s
  recoverAfterLoss: 6, // s
  farmAfterLoss: 10, // Siege auf der Welle davor, dann neuer Versuch
};

const ENEMY_NAMES = [
  'Kokken-Kolonie',
  'Stäbchen-Schwarm',
  'Spirillen',
  'Vibrionen',
];
const BOSSES: Record<number, string> = {
  5: 'Bdellovibrio (Räuberbakterium)',
  10: 'Myxobakterien-Schwarm',
  15: 'Streptomyces (Antibiotika)',
  20: 'Bakteriophagen T4',
  25: 'Biofilm-Konsortium',
  30: 'Cyanobakterien-Matte',
};

export interface WaveDef {
  n: number;
  name: string;
  boss: boolean;
  hp: number;
  dps: number;
  loot: number; // Beutereste
  biomass: number; // pg
}

export function wave(n: number): WaveDef {
  const boss = n % 5 === 0;
  const name = BOSSES[n] ?? (boss ? `Rivalen-Kolonie ${n}` : ENEMY_NAMES[(n - 1) % ENEMY_NAMES.length]);
  return {
    n,
    name,
    boss,
    hp: 30 * Math.pow(1.5, n - 1) * (boss ? 2.5 : 1),
    dps: 1.5 * Math.pow(1.42, n - 1) * (boss ? 1.6 : 1),
    // Polynomial statt exponentiell, damit sich der Kampf nicht selbst hochschaukelt
    loot: 3 * Math.pow(n, 1.5) * (boss ? 3 : 1),
    biomass: 15 * Math.pow(1.35, n - 1) * (boss ? 3 : 1),
  };
}

// ---------- Prestige: Gene ----------
export type GeneId = 'ptsG' | 'rrn' | 'amyE' | 'bacteriocin' | 'mur' | 'spo0A' | 'relA' | 'paralog';
export interface GeneDef {
  id: GeneId;
  name: string;
  title: string;
  info: string;
  baseCost: number; // DNA
  ratio: number;
  max: number;
  /** Wirkung pro Stufe (Multiplikator), wo es eine gibt */
  mult: number;
}
export const GENES: GeneDef[] = [
  { id: 'ptsG', name: 'ptsG', title: 'Glukose-Transporter', info: '+25 % Zuckeraufnahme der Membran pro Stufe.', baseCost: 3, ratio: 2.5, max: 50, mult: 1.25 },
  { id: 'rrn', name: 'rrn-Operons', title: 'Ribosomale RNA', info: '+50 % Proteinsynthese pro Stufe. E. coli hat 7 rrn-Operons.', baseCost: 5, ratio: 2.5, max: 7, mult: 1.5 },
  { id: 'amyE', name: 'amyE', title: 'Amylase-Gen', info: 'Amylase ist ab Beginn jeder Generation vorhanden.', baseCost: 10, ratio: 1, max: 1, mult: 1 },
  { id: 'bacteriocin', name: 'Bakteriozin-Cluster', title: 'Toxin-Gene', info: '+25 % Schaden der Jägerzellen pro Stufe.', baseCost: 4, ratio: 2.5, max: 50, mult: 1.25 },
  { id: 'mur', name: 'mur-Gene', title: 'Peptidoglykan-Synthese', info: '+25 % Lebenspunkte der Jägerzellen pro Stufe.', baseCost: 4, ratio: 2.5, max: 50, mult: 1.25 },
  { id: 'spo0A', name: 'spo0A', title: 'Sporulation', info: 'Als Endospore übersteht die Zelle lange Pausen: +4 h Offline-Fortschritt pro Stufe.', baseCost: 8, ratio: 3, max: 4, mult: 1 },
  { id: 'relA', name: 'relA', title: 'Stringente Antwort', info: 'Schaltet den Pfad „Sparsamkeit“ frei: Strukturen brauchen weniger ATP. RelA steuert, wie die Zelle bei Mangel Ressourcen spart.', baseCost: 40, ratio: 1, max: 1, mult: 1 },
  { id: 'paralog', name: 'Paraloge Gene', title: 'Genduplikation', info: 'Schaltet den Pfad „Spezial“ aller Strukturen frei. Verdoppelte Gene können neue Aufgaben übernehmen.', baseCost: 150, ratio: 1, max: 1, mult: 1 },
];
export const GENE = Object.fromEntries(GENES.map((g) => [g.id, g])) as Record<GeneId, GeneDef>;

/** Investitionen in die DNA-Ausbeute (gelten für die laufende Generation) */
export const DNA_BOOST = {
  polymerase: {
    name: 'DNA-Polymerase',
    info: 'Das Enzym, das die DNA kopiert. Jede Stufe macht die Replikation schneller und genauer: mehr DNA beim Generationswechsel.',
    res: 'protein' as const,
    baseCost: 150,
    ratio: 3,
    mult: 1.08,
  },
  replikation: {
    name: 'Replikation vorbereiten',
    info: 'Die Zelle legt einen Vorrat an Nukleotiden (dNTPs) für die Kopie des Chromosoms an. Jede Stufe bringt mehr DNA beim Generationswechsel.',
    res: 'nukleotid' as const,
    baseCost: 25,
    ratio: 3,
    mult: 1.08,
  },
};
export type DnaBoostId = keyof typeof DNA_BOOST;

export const PRESTIGE = {
  minBiomass: 3e6, // 3 µg
  /** Genom-Bonus = 1 + genomeFactor × kbp^genomeExp */
  genomeFactor: 0.1,
  genomeExp: 0.5,
  /** DNA-Basis = dnaBase × (max. Biomasse / minBiomass)^dnaExp */
  dnaBase: 10,
  dnaExp: 1 / 3,
  offlineBaseHours: 8,
  offlinePerSpo0A: 4,
};

/** Sichtbarkeit von Tabs/Systemen nach maximaler Biomasse im Run (Kampf: nach Amylase) */
export const UNLOCK = {
  generation: 3e5,
};

/** Tippen auf die Zelle = Nahrung aufnehmen */
export const TAP = {
  base: 1, // pg pro Tipp (× Genom-Multiplikator)
  rateSeconds: 1, // später: ein Tipp = so viele Sekunden Produktion
};

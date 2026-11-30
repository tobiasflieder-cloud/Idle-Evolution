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
  /** Ab welcher maximalen Biomasse im Run sichtbar (außer Zytoplasma erst, wenn Zytoplasma läuft) */
  unlockAt: number;
  /** Sonderpreis für das allererste Exemplar */
  firstCost?: number;
  /** Effizienz-Level möglich? (kostet Proteine) */
  eff?: { baseCost: number; ratio: number; mult: number; label: string };
  sink?: SinkId;
  /** ATP/s Bedarf pro Stück (wenn sink gesetzt) */
  atp?: number;
}

export const STRUCTURES: StructureDef[] = [
  {
    id: 'zytoplasma',
    name: 'Zytoplasma',
    short: 'Grundproduktion: Biomasse und Aminosäuren',
    info: 'Im Zytoplasma laufen Glykolyse und die Synthese von Aminosäuren und Zellbausteinen. Mehr Zytoplasma bedeutet mehr Wachstum, braucht aber dauerhaft ATP.',
    baseCost: 10,
    costRatio: 1.14,
    unlockAt: 0,
    firstCost: 150,
    eff: { baseCost: 3, ratio: 1.75, mult: 1.25, label: 'Stoffwechsel-Enzyme' },
    sink: 'wachstum',
    atp: 1,
  },
  {
    id: 'membran',
    name: 'Zellmembran',
    short: 'Transportkapazität für Zucker',
    info: 'Transporter in der Membran nehmen Zucker aus der Umgebung auf. Die Membran bestimmt, wie viel Glukose pro Sekunde in die Zelle kommt, und damit, wie viel ATP die Glykolyse liefern kann.',
    baseCost: 15,
    costRatio: 1.16,
    unlockAt: 0,
    eff: { baseCost: 4, ratio: 1.8, mult: 1.25, label: 'Transporter-Affinität' },
  },
  {
    id: 'ribosom',
    name: 'Ribosomen',
    short: 'Proteinsynthese aus Aminosäuren',
    info: 'Ribosomen verknüpfen Aminosäuren zu Proteinen. Jede Peptidbindung kostet Energie (rund 4 ATP-Äquivalente). Proteine sind der Baustoff für Enzyme, Effizienz-Level und Kreaturen.',
    baseCost: 40,
    costRatio: 1.17,
    unlockAt: 200,
    eff: { baseCost: 5, ratio: 1.85, mult: 1.3, label: 'Translationsfaktoren' },
    sink: 'protein',
    atp: 2,
  },
  {
    id: 'geissel',
    name: 'Geißel',
    short: 'Chemotaxis: erschließt mehr Nahrung',
    info: 'Mit der Geißel schwimmt die Zelle gezielt zu Nahrungsquellen (Chemotaxis). Mehr Geißeln vergrößern das Nährstoffangebot. Der Motor läuft über den Protonengradienten; den baut die ATP-Synthase unter Gärung aus ATP auf, deshalb kostet Bewegung hier ATP.',
    baseCost: 150,
    costRatio: 1.22,
    unlockAt: 500,
    eff: { baseCost: 8, ratio: 1.9, mult: 1.25, label: 'Motorproteine' },
    sink: 'bewegung',
    atp: 3,
  },
  {
    id: 'plasmid',
    name: 'Plasmide',
    short: '+5 % auf Biomasse, Aminosäuren und Proteine',
    info: 'Kleine ringförmige DNA-Moleküle mit Zusatzgenen. Jedes Plasmid gibt einen kleinen Bonus auf die Produktion, kostet kein ATP, wird aber schnell teurer.',
    baseCost: 250,
    costRatio: 2.1,
    unlockAt: 800,
  },
  {
    id: 'nukleoid',
    name: 'Nukleoid',
    short: '+10 % Biomasse, +25 % DNA beim Generationswechsel',
    info: 'Das ringförmige Chromosom liegt frei im Zytoplasma, verdichtet zum Nukleoid. Mehr Genkopien steigern die Genexpression und die DNA-Ausbeute beim Generationswechsel.',
    baseCost: 1500,
    costRatio: 3.5,
    unlockAt: 2500,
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
  nukleoidDna: 0.25,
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
    cost: 25,
    requiresWave: 0,
  },
  {
    id: 'protease',
    name: 'Proteasen',
    info: 'Bauen die Proteine in Beuteresten zu Aminosäuren ab. Mehr Aminosäuren, mehr Proteine.',
    cost: 15,
    requiresWave: 1,
  },
  {
    id: 'nuklease',
    name: 'Nukleasen',
    info: 'Bauen die Nukleinsäuren in Beuteresten zu Nukleotiden ab. Nukleotide erhöhen die DNA-Ausbeute beim Generationswechsel.',
    cost: 60,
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
  perLevel: number;
}
export const TRAITS: TraitDef[] = [
  { id: 'geissel', name: 'Geißel', role: 'Tempo', info: 'Schneller beim Gegner: mehr Angriffe pro Sekunde.', baseCost: 6, ratio: 1.7, perLevel: 0.3 },
  { id: 'zellwand', name: 'Zellwand', role: 'Lebenspunkte', info: 'Dickeres Peptidoglykan hält mehr aus.', baseCost: 6, ratio: 1.7, perLevel: 0.5 },
  { id: 'toxin', name: 'Bakteriozin', role: 'Schaden', info: 'Abgegebene Toxine, die konkurrierende Bakterien abtöten.', baseCost: 8, ratio: 1.7, perLevel: 0.45 },
  { id: 'kapsel', name: 'Kapsel', role: 'Schutz', info: 'Eine Schleimhülle aus Polysacchariden. Gegner können schlechter angreifen.', baseCost: 8, ratio: 1.7, perLevel: 0.25 },
];
export const TRAIT = Object.fromEntries(TRAITS.map((t) => [t.id, t])) as Record<TraitId, TraitDef>;

export const CREATURE = {
  name: 'Jägerzelle',
  baseCost: 30,
  costRatio: 1.3,
  hp: 20,
  dps: 2,
  atp: 0.5, // pro Kreatur im Kampf
  slotsBase: 2,
  slot3Wave: 8,
  pauseAfterWin: 1.5, // s
  recoverAfterLoss: 6, // s
  farmAfterLoss: 10, // Siege auf der Welle davor, dann neuer Versuch
};

export type Tactic = 'angriff' | 'ausgewogen' | 'verteidigung';
export const TACTICS: Record<Tactic, { name: string; dmg: number; taken: number }> = {
  angriff: { name: 'Angriff', dmg: 1.3, taken: 1.3 },
  ausgewogen: { name: 'Ausgewogen', dmg: 1, taken: 1 },
  verteidigung: { name: 'Verteidigung', dmg: 0.75, taken: 0.65 },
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
    loot: 3 * Math.pow(1.4, n - 1) * (boss ? 3 : 1),
    biomass: 15 * Math.pow(1.6, n - 1) * (boss ? 3 : 1),
  };
}

// ---------- Prestige: Gene ----------
export type GeneId = 'ptsG' | 'rrn' | 'amyE' | 'bacteriocin' | 'mur' | 'spo0A';
export interface GeneDef {
  id: GeneId;
  name: string;
  title: string;
  info: string;
  baseCost: number; // DNA
  ratio: number;
  max: number;
}
export const GENES: GeneDef[] = [
  { id: 'ptsG', name: 'ptsG', title: 'Glukose-Transporter', info: '+50 % Zuckeraufnahme der Membran pro Stufe.', baseCost: 3, ratio: 2, max: 50 },
  { id: 'rrn', name: 'rrn-Operons', title: 'Ribosomale RNA', info: '+50 % Proteinsynthese pro Stufe. E. coli hat 7 rrn-Operons.', baseCost: 5, ratio: 2, max: 7 },
  { id: 'amyE', name: 'amyE', title: 'Amylase-Gen', info: 'Amylase ist ab Beginn jeder Generation vorhanden.', baseCost: 10, ratio: 1, max: 1 },
  { id: 'bacteriocin', name: 'Bakteriozin-Cluster', title: 'Toxin-Gene', info: '+40 % Schaden der Jägerzellen pro Stufe.', baseCost: 4, ratio: 2, max: 50 },
  { id: 'mur', name: 'mur-Gene', title: 'Peptidoglykan-Synthese', info: '+40 % Lebenspunkte der Jägerzellen pro Stufe.', baseCost: 4, ratio: 2, max: 50 },
  { id: 'spo0A', name: 'spo0A', title: 'Sporulation', info: 'Als Endospore übersteht die Zelle lange Pausen: +4 h Offline-Fortschritt pro Stufe.', baseCost: 8, ratio: 3, max: 4 },
];
export const GENE = Object.fromEntries(GENES.map((g) => [g.id, g])) as Record<GeneId, GeneDef>;

export const PRESTIGE = {
  minBiomass: 1e5, // 100 ng
  genomeMultPerKbp: 0.02,
  offlineBaseHours: 8,
  offlinePerSpo0A: 4,
};

/** Sichtbarkeit von Tabs/Systemen nach maximaler Biomasse im Run (Kampf: nach Amylase) */
export const UNLOCK = {
  generation: 2e4,
};

/** Tippen auf die Zelle = Nahrung aufnehmen */
export const TAP = {
  base: 1, // pg pro Tipp (× Genom-Multiplikator)
  rateSeconds: 1, // später: ein Tipp = so viele Sekunden Produktion
};

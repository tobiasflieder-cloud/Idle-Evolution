import { MILESTONES } from './milestones';

// Alle Inhalte als Datentabellen. Balancing passiert hier.

// ---------- Strukturen (Stufe 1: Prokaryot) ----------
export type StructureId = 'zytoplasma' | 'membran' | 'ribosom' | 'geissel' | 'plasmid' | 'nukleoid' | 'chaperon';
export type SinkId = 'wachstum' | 'protein' | 'bewegung' | 'kampf' | 'synthese' | 'faltung';

/**
 * „Tor“: Bedingung aus einem anderen Bereich (Feedback 54). Ab einer bestimmten Stufe braucht ein Upgrade
 * Fortschritt in Zelle, Stoffwechsel oder Kampf. Auf dem Knopf wird die fehlende Bedingung zuerst genannt.
 */
export type Gate =
  | { type: 'wave'; level: number }
  | { type: 'enzyme'; id: EnzymeId; level: number }
  | { type: 'trait'; id: TraitId; level: number }
  | { type: 'structure'; id: StructureId; level: number }
  | { type: 'gene'; id: GeneId }
  | { type: 'boss' };
/** Tor ab einer Stufe: Für Stufe `from` und höher wird `need` verlangt. */
export interface GateAt { from: number; need: Gate }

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
  eff?: { baseCost: number; ratio: number; mult: number; label: string; gates?: GateAt[] };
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
export type BoostKind = 'biomass' | 'amino' | 'uptake' | 'env' | 'ribo' | 'protOut' | 'plasmid' | 'nukDna' | 'loot' | 'fold';

export const BOOST_LABEL: Record<BoostKind, string> = {
  biomass: 'Biomasse',
  amino: 'Aminosäure-Bildung',
  uptake: 'Zuckeraufnahme',
  env: 'Erreichbarer Zucker',
  ribo: 'Proteinsynthese',
  protOut: 'Proteine pro Aminosäure',
  plasmid: 'Plasmid-Bonus',
  nukDna: 'DNA-Bonus der Nukleoide',
  loot: 'Beutereste',
  fold: 'Faltung zu Enzymen',
};

export interface Milestone {
  at: number;
  name: string;
  info: string;
  boosts: Partial<Record<BoostKind, number>>;
}

export interface Specialization {
  /** Bedingung aus einem anderen Bereich */
  gate?: Gate;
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
    // billig mit flachem Anstieg, dafür Tore
    eff: { baseCost: 10, ratio: 1.7, mult: 1.2, label: 'Stoffwechsel-Enzyme', gates: [
      { from: 10, need: { type: 'enzyme', id: 'amylase', level: 2 } },
      { from: 20, need: { type: 'wave', level: 25 } },
    ] },
    eco: { baseCost: 150, ratio: 1.8, mult: 0.85, label: 'Sparsame Stoffwechselwege', info: `${ECO_INFO} Enzyme mit höherer Affinität verschwenden weniger Energie.` },
    special: {
      baseCost: 15, ratio: 2.5, mult: 1.1, kind: 'amino',
      label: 'Aminosäure-Synthese',
      info: 'Enzyme der Aminosäure-Biosynthese (z. B. Transaminasen). Verstärken nur die Bildung von Aminosäuren, nicht die Biomasse.',
    },
    milestones: MILESTONES.zytoplasma,
    spec: {
      gate: { type: 'wave', level: 10 },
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
    eff: { baseCost: 12, ratio: 1.9, mult: 1.2, label: 'Transporter-Affinität', gates: [
      { from: 10, need: { type: 'wave', level: 10 } },
      { from: 20, need: { type: 'enzyme', id: 'amylase', level: 5 } },
    ] },
    special: {
      baseCost: 20, ratio: 1.9, mult: 1.2, kind: 'env',
      label: 'Bindeproteine',
      info: 'Bindeproteine fangen Zucker auch bei niedriger Konzentration ein und reichen ihn an die Transporter weiter: mehr nutzbare Nahrung.',
    },
    milestones: MILESTONES.membran,
    spec: {
      gate: { type: 'enzyme', id: 'amylase', level: 2 },
      name: 'Doppelmembran', at: 25, biomass: 1.5e6, proteins: 2500, boosts: { uptake: 1.5 },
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
    // teuer mit steilem Anstieg, große Schritte
    eff: { baseCost: 40, ratio: 2.4, mult: 1.45, label: 'Translationsfaktoren', gates: [
      { from: 10, need: { type: 'enzyme', id: 'protease', level: 3 } },
    ] },
    eco: { baseCost: 200, ratio: 1.8, mult: 0.85, label: 'Energiesparende Translation', info: `${ECO_INFO} Weniger GTP-Verbrauch pro verknüpfter Aminosäure.` },
    special: {
      baseCost: 25, ratio: 1.9, mult: 1.15, kind: 'protOut',
      label: 'Genauere Translation',
      info: 'Weniger fehlerhafte Proteine, die wieder abgebaut werden müssen: Aus denselben Aminosäuren entstehen mehr brauchbare Proteine.',
    },
    milestones: MILESTONES.ribosom,
    spec: {
      gate: { type: 'enzyme', id: 'protease', level: 2 },
      name: 'Bindungsbooster', at: 25, biomass: 2e6, proteins: 3000, boosts: { ribo: 2 },
      info: 'Elongationsfaktoren (z. B. EF-Tu, EF-G) beschleunigen jeden Schritt: Beladene tRNAs kommen schneller an, das Ribosom rückt schneller weiter.',
    },
    sink: 'protein',
    atp: 2,
  },
  {
    id: 'geissel',
    name: 'Geißel',
    short: 'Chemotaxis: macht mehr Zucker erreichbar',
    info: 'Mit der Geißel schwimmt die Zelle gezielt zu Nahrungsquellen (Chemotaxis). Mehr Geißeln vergrößern das Nährstoffangebot. Der Motor läuft über den Protonengradienten; den baut die ATP-Synthase unter Gärung aus ATP auf, deshalb kostet Bewegung hier ATP.',
    baseCost: 500,
    costRatio: 1.26,
    unlockCost: 500,
    eff: { baseCost: 25, ratio: 2, mult: 1.25, label: 'Motorproteine', gates: [
      { from: 10, need: { type: 'trait', id: 'geissel', level: 5 } },
    ] },
    eco: { baseCost: 250, ratio: 1.8, mult: 0.85, label: 'Effizienter Motor', info: `${ECO_INFO} Der Geißelmotor nutzt den Protonengradienten besser.` },
    special: {
      baseCost: 30, ratio: 1.9, mult: 1.25, kind: 'loot',
      label: 'Beute-Chemotaxis',
      info: 'Die Zelle folgt den Spuren besiegter Gegner: mehr Beutereste pro Welle.',
    },
    milestones: MILESTONES.geissel,
    spec: {
      gate: { type: 'trait', id: 'geissel', level: 10 },
      name: 'Peritriche Begeißelung', at: 15, biomass: 2e6, proteins: 3000, boosts: { env: 1.5 },
      info: 'Geißeln über die ganze Zelloberfläche verteilt (wie bei E. coli): Sie bündeln sich zum Schwimmen und lassen die Zelle bei Bedarf schnell die Richtung wechseln.',
    },
    sink: 'bewegung',
    atp: 3,
  },
  {
    id: 'plasmid',
    name: 'Plasmide',
    short: 'Produktion ×1,05 je Plasmid (Boni addieren sich)',
    info: 'Kleine ringförmige DNA-Moleküle mit Zusatzgenen. Jedes Plasmid gibt einen kleinen Bonus auf die Produktion, kostet kein ATP, wird aber schnell teurer.',
    baseCost: 2000,
    costRatio: 2.3,
    unlockCost: 800,
    milestones: MILESTONES.plasmid,
  },
  {
    id: 'nukleoid',
    name: 'Nukleoid',
    short: 'Biomasse und DNA beim Generationswechsel ×1,1 je Nukleoid (Boni addieren sich)',
    info: 'Das ringförmige Chromosom liegt frei im Zytoplasma, verdichtet zum Nukleoid. Mehr Genkopien steigern die Genexpression und die DNA-Ausbeute beim Generationswechsel.',
    baseCost: 10000,
    costRatio: 3.8,
    unlockCost: 20000,
    milestones: MILESTONES.nukleoid,
  },
  {
    id: 'chaperon',
    name: 'Chaperone',
    short: 'Falten Proteine zu aktiven Enzymen',
    info: 'GroEL/GroES bilden ein Fass mit Deckel: Ein ungefaltetes Protein wird darin eingeschlossen und kann sich ungestört in seine aktive Form falten. Jeder Durchgang kostet ATP. Im Spiel werden so Proteine zu Enzymen, mit denen du die höheren Upgrades bezahlst.',
    baseCost: 50000,
    costRatio: 1.3,
    unlockCost: 100000,
    eff: { baseCost: 400, ratio: 2, mult: 1.25, label: 'Schnellere Faltungszyklen' },
    milestones: MILESTONES.chaperon,
    sink: 'faltung',
    atp: 3,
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
  chapProtein: 1, // Proteine/s, die ein Chaperon höchstens faltet
  enzymePerProtein: 0.5, // Enzyme pro gefaltetem Protein
  foldShareMax: 0.5, // höchstens dieser Anteil der neuen Proteine wird gefaltet
  /** Höhere Upgrades kosten in der Enzym-Ära Enzyme statt Proteine: Proteinpreis × Faktor */
  enzymeCostFactor: 1,
  /**
   * ATP-Bedarf wächst mit der Arbeit (Feedback 51): Bedarf pro Stück × (Leistung pro Stück)^atpWorkExp.
   * Wer schneller Biomasse aufbaut, verbraucht auch mehr ATP.
   */
  atpWorkExp: 1,
  /** Nahrungsangebot schwankt (Nährstoffpulse): ±envSwing, Periode envPeriod s */
  envSwing: 0.25,
  envPeriod: 1200,
};

// ---------- Stoffwechsel-Upgrades (Feedback 53) ----------
export type MetaId = 'glykogen' | 'denovo' | 'aaTransport' | 'qualitaet';
export interface MetaDef {
  id: MetaId;
  name: string;
  short: string;
  info: string;
  baseCost: number; // Proteine
  ratio: number;
  /** Höchststufe */
  max: number;
  gate?: Gate;
}
export const METAS: MetaDef[] = [
  {
    id: 'aaTransport', name: 'Aminosäure-Transporter', short: 'Aminosäuren direkt aus der Umgebung aufnehmen',
    info: 'ABC-Transporter holen freie Aminosäuren aus der Umgebung (z. B. aus zerfallenen Zellen). Jede Stufe: Aminosäure-Bildung ×1,02 (Stufen addieren sich); der Transport kostet ATP (Wachstums-Bedarf ×1,01 je Stufe).',
    baseCost: 60, ratio: 1.55, max: 25, // billig, flacher Anstieg
  },
  {
    id: 'glykogen', name: 'Glykogenspeicher', short: 'Puffert Phasen mit knapper Nahrung',
    info: 'Überschüssige Glukose wird als Glykogen eingelagert und bei Nahrungsmangel wieder abgebaut. Viele Bakterien legen so Vorräte für schlechte Zeiten an.',
    baseCost: 400, ratio: 2.2, max: 10, gate: { type: 'enzyme', id: 'amylase', level: 1 },
  },
  {
    id: 'denovo', name: 'De-novo-Nukleotidsynthese', short: 'Nukleotide ohne Beute, langsam und ATP-hungrig',
    info: 'Die Zelle baut Purine und Pyrimidine aus Ribose-5-phosphat, Aminosäuren und CO₂ selbst auf. Je Stufe wird ein kleiner Teil der Aminosäure-Bausteine (2 je 1.000) zu Nukleotiden; das kostet viel ATP (×1,01 des Wachstums-Bedarfs je Stufe), läuft aber stetig.',
    baseCost: 800, ratio: 2.6, max: 20, gate: { type: 'structure', id: 'nukleoid', level: 1 },
  },
  {
    id: 'qualitaet', name: 'Proteinqualitätskontrolle', short: 'Mehr Enzyme pro gefaltetem Protein',
    info: 'Proteasen wie Lon und ClpXP bauen fehlgefaltete Proteine ab, bevor sie verklumpen; ihre Bausteine gehen in neue Faltungsversuche. Jede Stufe: Enzyme pro gefaltetem Protein ×1,02 (Stufen addieren sich).',
    baseCost: 600, ratio: 1.6, max: 25, gate: { type: 'structure', id: 'chaperon', level: 1 },
  },
];
export const META = Object.fromEntries(METAS.map((m) => [m.id, m])) as Record<MetaId, MetaDef>;
/** Werte der Stoffwechsel-Upgrades pro Stufe */
export const META_VAL = {
  aaPerLevel: 0.02, // +2 % der Aminosäure-Bildung pro Stufe
  aaAtpShare: 0.01, // ATP-Kosten je Stufe: Wachstums-Bedarf ×1,01
  glyStoreSeconds: 60, // Speicher pro Stufe: so viele Sekunden der Transportkapazität (Glukose)
  glyMobilize: 0.5, // höchstens so viel des ATP-Bedarfs kann aus Glykogen kommen
  nucPerLevel: 0.002, // Nukleotide/s je Stufe: 0,2 % der Aminosäure-Bildung
  qualPerLevel: 0.02, // Enzyme pro gefaltetem Protein ×1,02 je Stufe
  nucAtpShare: 0.01, // ATP-Kosten je Stufe: +1 % des ATP-Bedarfs fürs Wachstum (de novo ist teuer)
};

// ---------- Gärungswege (Wahl) ----------
export type FermentId = 'keine' | 'milch' | 'gemischt' | 'ethanol';
/** Gärungswege mit Vor- und Nachteil (Feedback 76): growth = Biomasse-Wachstum, hp = Lebenspunkte der Jägerzellen */
export const FERMENTS: { id: FermentId; name: string; info: string; atp: number; uptake: number; damage: number; growth: number; hp: number }[] = [
  { id: 'keine', name: 'Einfache Gärung', info: 'Glykolyse mit Rückgewinnung von NAD⁺: 2 ATP pro Glukose. Kein Bonus, kein Nachteil: die sichere Wahl.', atp: 2, uptake: 1, damage: 1, growth: 1, hp: 1 },
  { id: 'milch', name: 'Milchsäuregärung', info: 'Pyruvat wird zu Lactat. Der Zucker läuft rascher durch die Glykolyse (Aufnahme ×1,3), aber das Lactat säuert die Umgebung an: Biomasse-Wachstum ×0,9.', atp: 2, uptake: 1.3, damage: 1, growth: 0.9, hp: 1 },
  { id: 'gemischt', name: 'Gemischte Säuregärung', info: 'Wie bei E. coli: Ein Teil des Pyruvats wird über Acetyl-CoA zu Acetat, die Acetatkinase liefert dabei zusätzliches ATP (2,5 pro Glukose). Der Umweg bremst die Aufnahme etwas (×0,9).', atp: 2.5, uptake: 0.9, damage: 1, growth: 1, hp: 1 },
  { id: 'ethanol', name: 'Ethanolgärung', info: 'Pyruvat wird zu Ethanol und CO₂. Ethanol schädigt Konkurrenten (Schaden der Jägerzellen ×1,3), ist aber auch für die eigenen Zellen giftig: Lebenspunkte der Jägerzellen ×0,85.', atp: 2, uptake: 1, damage: 1.3, growth: 1, hp: 0.85 },
];
export const FERMENT = Object.fromEntries(FERMENTS.map((f) => [f.id, f])) as Record<FermentId, (typeof FERMENTS)[number]>;

export const SINKS: { id: SinkId; name: string; info: string }[] = [
  { id: 'wachstum', name: 'Wachstum', info: 'Zytoplasma: Biomasse und Aminosäuren' },
  { id: 'protein', name: 'Proteinsynthese', info: 'Ribosomen: Aminosäuren → Proteine' },
  { id: 'bewegung', name: 'Bewegung', info: 'Geißeln: mehr erreichbarer Zucker' },
  { id: 'kampf', name: 'Kampf', info: 'Jägerzellen im Gefecht' },
  { id: 'synthese', name: 'Synthese & Transport', info: 'Aminosäure-Transporter und De-novo-Nukleotide' },
  { id: 'faltung', name: 'Faltung', info: 'Chaperone falten Proteine zu Enzymen' },
];

// ---------- Enzyme ----------
export type EnzymeId = 'amylase' | 'protease' | 'nuklease';
export interface EnzymeDef {
  id: EnzymeId;
  name: string;
  info: string;
  cost: number; // Proteine
  requiresWave: number; // höchste besiegte Welle
  /** Weitere Stufen (Stufe 2, 3, …): Kosten, Wirkung pro Stufe und Tore */
  lvl: { baseCost: number; ratio: number; mult: number; label: string; gates?: GateAt[] };
}
export const ENZYMES: EnzymeDef[] = [
  {
    id: 'amylase',
    name: 'Amylase',
    info: 'Wird nach außen abgegeben und spaltet Stärke zu Maltose und Glukose. Erschließt eine große, neue Zuckerquelle. Mehr Nahrung lockt allerdings Konkurrenten an.',
    cost: 1500,
    requiresWave: 0,
    lvl: { baseCost: 2500, ratio: 2.6, mult: 1.1, label: 'Stärke-Angebot', gates: [{ from: 5, need: { type: 'wave', level: 20 } }] },
  },
  {
    id: 'protease',
    name: 'Proteasen',
    info: 'Bauen die Proteine in Beuteresten zu Aminosäuren ab. Mehr Aminosäuren, mehr Proteine.',
    cost: 1200,
    requiresWave: 1,
    lvl: { baseCost: 1500, ratio: 2.3, mult: 1.2, label: 'Aminosäuren aus Beute', gates: [{ from: 4, need: { type: 'structure', id: 'ribosom', level: 50 } }] },
  },
  {
    id: 'nuklease',
    name: 'Nukleasen',
    info: 'Bauen die Nukleinsäuren in Beuteresten zu Nukleotiden ab. Nukleotide erhöhen die DNA-Ausbeute beim Generationswechsel.',
    cost: 2500,
    requiresWave: 3,
    lvl: { baseCost: 3000, ratio: 2.6, mult: 1.15, label: 'Nukleotide aus Beute', gates: [{ from: 3, need: { type: 'structure', id: 'nukleoid', level: 3 } }] },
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
  { id: 'geissel', name: 'Geißel', role: 'Tempo', info: 'Schneller beim Gegner: mehr Angriffe pro Sekunde.', baseCost: 100, ratio: 1.6, mult: 1.1 },
  { id: 'zellwand', name: 'Zellwand', role: 'Lebenspunkte', info: 'Dickeres Peptidoglykan hält mehr aus.', baseCost: 100, ratio: 1.6, mult: 1.15 },
  { id: 'toxin', name: 'Bakteriozin', role: 'Schaden', info: 'Abgegebene Toxine, die konkurrierende Bakterien abtöten.', baseCost: 125, ratio: 1.6, mult: 1.15 },
  { id: 'kapsel', name: 'Kapsel', role: 'Schutz', info: 'Eine Schleimhülle aus Polysacchariden. Gegner können schlechter angreifen.', baseCost: 125, ratio: 1.6, mult: 1.1 },
];
// ---------- Kampf-Enzyme (Feedback 78), bezahlt mit Enzymen ab der Enzym-Ära ----------
export type CombatEnzId = 'lysozym' | 'katalase';
export const COMBAT_ENZ: { id: CombatEnzId; name: string; role: string; info: string; baseCost: number; ratio: number; mult: number; boss?: number }[] = [
  {
    id: 'lysozym', name: 'Lysozym', role: 'Schaden',
    info: 'Spaltet das Peptidoglykan der Zellwand gegnerischer Bakterien. Schaden ×1,12 pro Stufe, gegen gepanzerte Bosse zusätzlich ×1,05.',
    baseCost: 400, ratio: 1.7, mult: 1.12, boss: 1.05,
  },
  {
    id: 'katalase', name: 'Katalase & SOD', role: 'Schutz',
    info: 'Katalase und Superoxid-Dismutase entgiften reaktive Sauerstoffverbindungen und Gegnergifte. Erlittener Schaden ×0,92 pro Stufe.',
    baseCost: 400, ratio: 1.7, mult: 0.92,
  },
];
export const CENZ = Object.fromEntries(COMBAT_ENZ.map((e) => [e.id, e])) as Record<CombatEnzId, (typeof COMBAT_ENZ)[number]>;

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

/**
 * Endboss der Prokaryoten-Stufe (Feedback 84): ein Asgard-Archaeon. Deutlich stärker als eine normale
 * Boss-Welle, damit er erst nach etwa 10–15 Generationen fällt. Ein Sieg reicht und bleibt für immer.
 */
export const ASGARD = {
  wave: 40,
  name: 'Asgard-Archaeon',
  /** Faktor auf die Stärke (Wurzel aus LP × Schaden) gegenüber einer normalen Boss-Welle 40 */
  strength: 2.2e8,
  info: 'Ein Archaeon aus der Asgard-Gruppe, vermutlich nah am Vorfahren aller Eukaryoten. Lange, verzweigte Ausstülpungen wie bei Prometheoarchaeum, eine Hülle aus einem S-Layer-Gitter und Aktin-ähnliche Fäden im Inneren, aber kein Zellkern.',
};

export function wave(n: number): WaveDef {
  const boss = n % 5 === 0;
  const asgard = n === ASGARD.wave;
  const name = asgard ? ASGARD.name : BOSSES[n] ?? (boss ? `Rivalen-Kolonie ${n}` : ENEMY_NAMES[(n - 1) % ENEMY_NAMES.length]);
  const am = asgard ? ASGARD.strength : 1; // gleich auf LP und Schaden verteilt
  return {
    n,
    name,
    boss,
    hp: 30 * Math.pow(1.5, n - 1) * (boss ? 2.5 : 1) * am,
    dps: 1.5 * Math.pow(1.42, n - 1) * (boss ? 1.6 : 1) * am,
    // Polynomial statt exponentiell, damit sich der Kampf nicht selbst hochschaukelt
    loot: 3 * Math.pow(n, 1.5) * (boss ? 3 : 1) * (asgard ? 20 : 1),
    biomass: 15 * Math.pow(1.35, n - 1) * (boss ? 3 : 1),
  };
}

// ---------- Prestige: Gene ----------
export type GeneId =
  | 'ptsG' | 'rrn' | 'amyE' | 'bacteriocin' | 'mur' | 'spo0A' | 'relA' | 'paralog'
  | 'trpL' | 'rpoS' | 'groEL' | 'dnaK' | 'rpoH' | 'phaC' | 'isel' | 'crp' | 'ilv' | 'exo' | 'quorum' | 'dnaE' | 'tra' | 'gyrA' | 'kernhuelle';
/** Äste des Stammbaums (Feedback 56) */
export type BranchId = 'wachstum' | 'stoffwechsel' | 'kampf' | 'erbgut';
export const BRANCHES: { id: BranchId; name: string; res: string }[] = [
  { id: 'wachstum', name: 'Wachstum', res: 'biomasse' },
  { id: 'stoffwechsel', name: 'Stoffwechsel', res: 'atp' },
  { id: 'kampf', name: 'Kampf', res: 'beutereste' },
  { id: 'erbgut', name: 'Erbgut', res: 'dna' },
];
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
  branch: BranchId;
  /** Höhe im Baum (1 = direkt über der Wurzel) */
  tier: number;
  /** Spalte 0–3 (Wachstum, Stoffwechsel, Kampf, Erbgut); Kreuzungen dürfen dazwischen liegen */
  col: number;
  /** Diese Gene müssen vorher erworben sein (zwei Eltern = Kreuzung). Leer = direkt an der Wurzel. */
  parents: GeneId[];
  /** Noch nicht erwerbbar (Ausblick) */
  soon?: boolean;
}
export const GENES: GeneDef[] = [
  // Ebene 1: direkt an der Wurzel
  { id: 'rrn', name: 'rrn-Operons', title: 'Ribosomale RNA', info: '×1,2 Proteinsynthese pro Stufe. E. coli hat 7 rrn-Operons.', baseCost: 5, ratio: 2.5, max: 7, mult: 1.2, branch: 'wachstum', tier: 1, col: 0, parents: [] },
  { id: 'ptsG', name: 'ptsG', title: 'Glukose-Transporter', info: '×1,15 Zuckeraufnahme der Membran pro Stufe (höchstens 10 Stufen).', baseCost: 3, ratio: 2.5, max: 10, mult: 1.15, branch: 'stoffwechsel', tier: 1, col: 1, parents: [] },
  // Zwischen Ebene 1 und 2: Kreuzung aus Wachstum und Stoffwechsel, frühestens für Generation 2 erreichbar (Feedback 87)
  { id: 'rpoS', name: 'rpoS', title: 'Sigmafaktor σS', info: 'Der Stationärphase-Sigmafaktor schaltet ganze Genprogramme um, mit denen Zellen sich dauerhaft umbauen. Schaltet die Spezialisierungen aller Strukturen frei (Dichtes Zytoplasma, Doppelmembran, Bindungsbooster, Peritriche Begeißelung). Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 25, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 1.5, col: 1.5, parents: ['rrn', 'ptsG'] },
  { id: 'bacteriocin', name: 'Bakteriozin-Cluster', title: 'Toxin-Gene', info: '×1,25 Schaden der Jägerzellen pro Stufe.', baseCost: 4, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 1, col: 2, parents: [] },
  { id: 'dnaE', name: 'dnaE', title: 'DNA-Polymerase III', info: 'Das Hauptenzym der Replikation in Bakterien. ×1,1 DNA beim Generationswechsel pro Stufe.', baseCost: 6, ratio: 2.6, max: 5, mult: 1.1, branch: 'erbgut', tier: 1, col: 3, parents: [] },
  // Ebene 2
  { id: 'phaC', name: 'phaC', title: 'PHB-Speicher', info: 'Polyhydroxybutyrat-Granula: ein Kohlenstoffvorrat, den die Tochterzelle mitbekommt. Jede Generation startet mit etwas Biomasse.', baseCost: 15, ratio: 3, max: 4, mult: 1, branch: 'wachstum', tier: 3, col: 0, parents: ['trpL'] },
  { id: 'mur', name: 'mur-Gene', title: 'Peptidoglykan-Synthese', info: '×1,25 Lebenspunkte der Jägerzellen pro Stufe.', baseCost: 4, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 2, col: 2, parents: ['bacteriocin'] },
  { id: 'paralog', name: 'Paraloge Gene', title: 'Genduplikation', info: 'Schaltet den Pfad „Spezial“ aller Strukturen frei. Verdoppelte Gene können neue Aufgaben übernehmen. Kreuzung aus Wachstum und Erbgut.', baseCost: 150, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 2, col: 3, parents: ['dnaE', 'rrn'] },
  // Ebene 3
  { id: 'spo0A', name: 'spo0A', title: 'Sporulation', info: 'Als Endospore übersteht die Zelle lange Pausen: +4 h Offline-Fortschritt pro Stufe.', baseCost: 8, ratio: 3, max: 4, mult: 1, branch: 'wachstum', tier: 4, col: 0, parents: ['phaC'] },
  { id: 'relA', name: 'relA', title: 'Stringente Antwort', info: 'Schaltet den Pfad „Sparsamkeit“ frei: Strukturen brauchen weniger ATP. RelA steuert, wie die Zelle bei Mangel Ressourcen spart.', baseCost: 40, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 2, col: 1, parents: ['ptsG'] },
  { id: 'groEL', name: 'groEL/groES', title: 'Chaperonin', info: 'Das Fass-Chaperon GroEL mit Deckel GroES faltet Proteine. Schaltet die Struktur Chaperone und die Ressource Enzyme frei (in den ersten 10 Minuten einer Generation sofort, sonst ab der nächsten): Sparsamkeit, Spezial-Pfade, Enzym-Stufen und Stoffwechsel-Upgrades kosten dann Enzyme statt Proteine.', baseCost: 60, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 3, col: 1, parents: ['relA'] },
  { id: 'dnaK', name: 'dnaK/dnaJ', title: 'Hsp70-Chaperone', info: 'Die zweite große Chaperon-Familie: DnaK und DnaJ halten frisch gebildete Ketten in Form und reichen sie an GroEL weiter. Faltung der Chaperone ×1,2 pro Stufe.', baseCost: 200, ratio: 3, max: 5, mult: 1.2, branch: 'stoffwechsel', tier: 5, col: 2.5, parents: ['groEL'] },
  { id: 'rpoH', name: 'rpoH', title: 'Hitzeschock-Sigmafaktor σ32', info: 'Schaltet bei Stress (Hitze, Kampf) alle Chaperone gleichzeitig an: Faltung ×1,1 und Lebenspunkte der Jägerzellen ×1,1 pro Stufe. Kreuzung aus Stoffwechsel und Kampf.', baseCost: 800, ratio: 3, max: 5, mult: 1.1, branch: 'kampf', tier: 6, col: 2.5, parents: ['dnaK', 'quorum'] },
  { id: 'trpL', name: 'trpL', title: 'Attenuation', info: 'Leader-Peptide wie beim trp-Operon messen, ob die Ribosomen auf Aminosäuren warten. Stocken sie, wird die Aminosäure-Synthese hochgefahren: Die Lücke zum Bedarf der Ribosomen schließt sich größtenteils, höchstens ×(1 + 2 je Stufe).', baseCost: 25, ratio: 2.5, max: 6, mult: 1, branch: 'wachstum', tier: 2, col: 0, parents: ['rrn'] },
  { id: 'amyE', name: 'amyE', title: 'Amylase-Gen', info: 'Amylase ist ab Beginn jeder Generation vorhanden. Spart die ganze erste Phase einer Generation, darum teuer.', baseCost: 300, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 4, col: 1, parents: ['groEL'] },
  { id: 'exo', name: 'Exoenzyme', title: 'Lytische Exoenzyme', info: 'Ausgeschiedene Enzyme lösen besiegte Zellen auf: ×1,25 Beutereste pro Stufe.', baseCost: 30, ratio: 2.8, max: 10, mult: 1.25, branch: 'kampf', tier: 3, col: 2, parents: ['mur'] },
  { id: 'tra', name: 'tra-Gene', title: 'Konjugation', info: 'Horizontaler Gentransfer: Plasmide werden zwischen Zellen weitergegeben. ×1,1 Plasmid-Bonus pro Stufe. Kreuzung aus Kampf und Erbgut.', baseCost: 120, ratio: 3, max: 5, mult: 1.1, branch: 'erbgut', tier: 3, col: 3, parents: ['paralog', 'mur'] },
  // Ebene 4
  { id: 'isel', name: 'IS-Elemente', title: 'Transposons', info: 'Springende Gene vergrößern und verändern das Genom: Genom-Bonus ×1,1 pro Stufe. Kreuzung aus Wachstum und Erbgut.', baseCost: 400, ratio: 3, max: 5, mult: 1.1, branch: 'wachstum', tier: 5, col: 0, parents: ['spo0A', 'paralog'] },
  { id: 'crp', name: 'crp', title: 'cAMP-Rezeptorprotein', info: 'Globaler Regulator der Katabolitrepression: Amylase, Proteasen und Nukleasen wirken ×1,2 stärker pro Stufe.', baseCost: 300, ratio: 3, max: 5, mult: 1.2, branch: 'stoffwechsel', tier: 5, col: 1, parents: ['amyE'] },
  { id: 'quorum', name: 'luxI/luxR', title: 'Quorum Sensing', info: 'Zellen messen ihre Dichte über Signalstoffe und greifen gemeinsam an: Jägerzellen kosten ×0,85 pro Stufe.', baseCost: 350, ratio: 3, max: 5, mult: 0.85, branch: 'kampf', tier: 4, col: 2, parents: ['exo'] },
  { id: 'gyrA', name: 'gyrA', title: 'DNA-Gyrase', info: 'Die Gyrase verdrillt die DNA (Supercoiling) und verdichtet so das Nukleoid: DNA-Bonus der Nukleoide ×1,1 pro Stufe.', baseCost: 500, ratio: 3, max: 5, mult: 1.1, branch: 'erbgut', tier: 4, col: 3, parents: ['tra'] },
  // Ebene 5
  { id: 'ilv', name: 'ilv-Operon', title: 'Aminosäure-Synthese', info: 'Gene für den Aufbau verzweigter Aminosäuren (Isoleucin, Leucin, Valin): Aminosäure-Bildung ×1,25 pro Stufe. Kreuzung aus Stoffwechsel und Wachstum.', baseCost: 1500, ratio: 3, max: 5, mult: 1.25, branch: 'stoffwechsel', tier: 6, col: 0.5, parents: ['crp', 'isel'] },
  // Spitze
  { id: 'kernhuelle', name: 'Kernhülle', title: 'Schritt zum Eukaryoten', info: 'Eine Doppelmembran umschließt das Erbgut: der Zellkern. Das große Ziel der Bakterienzeit: braucht einen Sieg über das Asgard-Archaeon (Welle 40) und viel DNA. Kommt mit Stufe 2.', baseCost: 1e6, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 7, col: 1.5, parents: ['ilv', 'quorum', 'gyrA'], soon: true },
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
    mult: 1.06,
  },
  replikation: {
    name: 'Replikation vorbereiten',
    info: 'Die Zelle legt einen Vorrat an Nukleotiden (dNTPs) für die Kopie des Chromosoms an. Jede Stufe bringt mehr DNA beim Generationswechsel.',
    res: 'nukleotid' as const,
    baseCost: 25,
    ratio: 3,
    mult: 1.06,
  },
};
export type DnaBoostId = keyof typeof DNA_BOOST;

export const PRESTIGE = {
  minBiomass: 3e6, // 3 µg
  /** Genom-Bonus = 1 + genomeFactor × kbp^genomeExp */
  genomeFactor: 0.1,
  genomeExp: 0.37,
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

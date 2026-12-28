// Strukturen und Organellen: Typen, Tore, Preise, Upgrade-Pfade, Stufen-Umbau, Meilenstein- und Spezialisierungstypen
import { MILESTONES } from '../milestones';
import type { TraitId } from './combat';
import type { GeneId } from './genes';
import type { EnzymeId } from './metabolism';

// Alle Inhalte als Datentabellen. Balancing passiert hier.

// ---------- Strukturen (Stufe 1: Prokaryot) ----------
export type StructureId = 'zytoplasma' | 'membran' | 'ribosom' | 'geissel' | 'plasmid' | 'nukleoid' | 'chaperon' | 'fettsaeure' | 'golgi' | 'globin' | 'lysosom' | 'ser';
/** Evolutionsstufe: 1 = Prokaryot, 2 = Proto-Eukaryot, 3 = Eukaryot */
export type Stage = 1 | 2 | 3 | 4;
export type SinkId = 'wachstum' | 'protein' | 'bewegung' | 'kampf' | 'synthese' | 'faltung' | 'erhalt' | 'zellen';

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
  | { type: 'boss' }
  | { type: 'alpha' }
  | { type: 'mimi' }
  | { type: 'caveatum' }
  /** Mindest-Generation innerhalb der Stufe `stage` (Feedback 156); Gene früherer Stufen sind nie gesperrt */
  | { type: 'generation'; level: number; stage: Stage };
/**
 * Kostensprung statt eines Tors (Punkt 270): Stufe `from` kostet `mult`-mal so viel; der Aufschlag läuft über `JUMP_FADE`
 * Stufen aus. Ein bleibender Aufschlag machte jede spätere Membran-Stufe 9-mal so teuer und den Energiemangel größer.
 */
export interface CostJump { from: number; mult: number }
export const JUMP_FADE = { levels: 4 };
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
  eff?: { baseCost: number; ratio: number; /** Preisanstieg, sobald das Mitochondrium da ist (Punkt 276) */ ratioMito?: number; mult: number; label: string; gates?: GateAt[]; jumps?: CostJump[] };
  /** Pfad „Sparsamkeit“: weniger ATP-Bedarf (Freischaltung per Gen relA) */
  eco?: { baseCost: number; ratio: number; mult: number; label: string; info: string };
  /** Pfad „Spezial“: eigener Effekt (Feedback 147: erst als Eukaryot, Gen Genomduplikation) */
  special?: { baseCost: number; ratio: number; mult: number; label: string; info: string; kind: BoostKind };
  /** Benannte Meilensteine bei Anzahl-Schwellen (inkl. großem Boost bei 100) */
  milestones?: Milestone[];
  /** Spezialisierung: Umbau zu einer höheren Form (gilt nur in dieser Generation) */
  spec?: Specialization;
  sink?: SinkId;
  /** ATP/s Bedarf pro Stück (wenn sink gesetzt) */
  atp?: number;
  /** Nur in diesen Stufen vorhanden (sonst in allen) */
  stages?: Stage[];
  /** Erst sichtbar mit diesem Gen (Stufe 3: Globine, Lysosomen, glattes ER) */
  gene?: GeneId;
  /** Lipide als Baumaterial ab Anzahl 10 (Stufe 2): Grundbedarf pro Stück */
  lipid?: number;
}

/** Wofür ein Boost gilt */
export type BoostKind = 'biomass' | 'amino' | 'uptake' | 'ribo' | 'protOut' | 'plasmid' | 'nukDna' | 'loot' | 'fold' | 'lipid' | 'golgi' | 'o2' | 'hydro' | 'detox';

export const BOOST_LABEL: Record<BoostKind, string> = {
  biomass: 'Biomasse',
  amino: 'Aminosäure-Bildung',
  uptake: 'Zuckeraufnahme',
  ribo: 'Proteinsynthese',
  protOut: 'Proteine pro Aminosäure',
  plasmid: 'Plasmid-Bonus',
  nukDna: 'DNA-Bonus der Nukleoide',
  loot: 'Beutereste',
  fold: 'Faltung zu Enzymen',
  lipid: 'Lipid-Aufnahme',
  golgi: 'Golgi-Wirkung',
  o2: 'Schritt mehr ATP der Atmung, weniger Giftschaden',
  hydro: 'Hydrolasen',
  detox: 'Entgiftung',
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
/**
 * Sparsamkeit mit Knick statt Maximum (Punkt 278, v0.68.0): bis `knick` je Stufe × `mult`, darüber × `late`, und der Preis
 * steigt je Stufe zusätzlich um `cost`. Unter `min` des Grundbedarfs geht es nicht: Ganz ohne Energie läuft kein Stoffwechsel.
 */
export const ECO = { knick: 6, mult: 0.85, late: 0.95, min: 0.15, cost: 1.5 };
/** Anteil des Grundbedarfs bei einer Stufe */
export function ecoFactor(n: number): number {
  return Math.max(ECO.min, Math.pow(ECO.mult, Math.min(n, ECO.knick)) * Math.pow(ECO.late, Math.max(0, n - ECO.knick)));
}
/** Letzte Stufe, die noch etwas bringt (Untergrenze erreicht) */
export function ecoMax(): number {
  return ECO.knick + Math.ceil(Math.log(ECO.min / Math.pow(ECO.mult, ECO.knick)) / Math.log(ECO.late) - 1e-9);
}
/** Preisfaktor der nächsten Stufe (von `owned` auf `owned + 1`) durch den Knick */
export function ecoCostMult(owned: number): number {
  return Math.pow(ECO.cost, Math.max(0, owned + 1 - ECO.knick));
}

/**
 * Grundpreise der Spezialisierungen (Feedback 104, 137): in der Staffel-Reihenfolge Membran → Ribosomen →
 * Geißel → Zytoplasma kostet jede ein Vielfaches der vorigen (Proteine ×SPEC_STEP), damit nach einer Pause
 * höchstens eine neue bezahlbar ist.
 */
const SPEC_STEP = 3;
const SPEC_COST = {
  membran: { bio: 2e6, prot: 6000 },
  ribosom: { bio: 5e6, prot: 6000 * SPEC_STEP },
  geissel: { bio: 1.2e7, prot: 6000 * SPEC_STEP ** 2 },
  zytoplasma: { bio: 3e7, prot: 6000 * SPEC_STEP ** 3 },
};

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
    eco: { baseCost: 150, ratio: 2.4, mult: 0.85, label: 'Sparsame Stoffwechselwege', info: `${ECO_INFO} Enzyme mit höherer Affinität verschwenden weniger Energie.` },
    special: {
      baseCost: 15, ratio: 2.8, mult: 1.1, kind: 'amino',
      label: 'Aminosäure-Synthese',
      info: 'Enzyme der Aminosäure-Biosynthese (z. B. Transaminasen). Verstärken nur die Bildung von Aminosäuren, nicht die Biomasse.',
    },
    milestones: MILESTONES.zytoplasma,
    spec: {
      gate: { type: 'wave', level: 10 },
      name: 'Dichtes Zytoplasma', at: 50, biomass: SPEC_COST.zytoplasma.bio, proteins: SPEC_COST.zytoplasma.prot, boosts: { biomass: 2 },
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
    // v0.68.0 (Punkt 276): Preis je Stufe ×1,9 → ×2,0, mit dem Mitochondrium ×2,2; vorher fehlen Cristae und Bindeproteine als Ausgleich
    eff: { baseCost: 12, ratio: 2, ratioMito: 2.2, mult: 1.25, label: 'Transporter-Affinität', jumps: [ // Punkt 270 (v0.65.0): vorher Tore Welle 10 und Amylase Stufe 5
      { from: 10, mult: 3 },
      { from: 20, mult: 3 },
    ] },
    special: {
      baseCost: 20, ratio: 2.2, mult: 1.2, kind: 'uptake', // v0.68.0 (Punkt 276): ×1,12 → ×1,2
      label: 'Bindeproteine',
      info: 'Bindeproteine fangen Zucker auch bei niedriger Konzentration ein und reichen ihn an die Transporter weiter: mehr Zuckeraufnahme.',
    },
    milestones: MILESTONES.membran,
    lipid: 5, // v0.58.0 (Punkt 237): 60 → 5, sonst blieb die Membran in Stufe 2 bei 10 Stück und die Energie brach ein
    spec: {
      gate: { type: 'enzyme', id: 'amylase', level: 2 },
      name: 'Doppelmembran', at: 20, biomass: SPEC_COST.membran.bio, proteins: SPEC_COST.membran.prot, boosts: { uptake: 1.5 },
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
      { from: 10, need: { type: 'enzyme', id: 'nuklease', level: 2 } },
    ] },
    eco: { baseCost: 200, ratio: 2.4, mult: 0.85, label: 'Energiesparende Translation', info: `${ECO_INFO} Weniger GTP-Verbrauch pro verknüpfter Aminosäure.` },
    special: {
      baseCost: 25, ratio: 2.2, mult: 1.15, kind: 'protOut',
      label: 'Genauere Translation',
      info: 'Weniger fehlerhafte Proteine, die wieder abgebaut werden müssen: Aus denselben Aminosäuren entstehen mehr brauchbare Proteine.',
    },
    milestones: MILESTONES.ribosom,
    lipid: 40,
    spec: {
      gate: { type: 'enzyme', id: 'nuklease', level: 1 },
      name: 'Bindungsbooster', at: 30, biomass: SPEC_COST.ribosom.bio, proteins: SPEC_COST.ribosom.prot, boosts: { ribo: 2 },
      info: 'Elongationsfaktoren (z. B. EF-Tu, EF-G) beschleunigen jeden Schritt: Beladene tRNAs kommen schneller an, das Ribosom rückt schneller weiter.',
    },
    sink: 'protein',
    atp: 2,
  },
  {
    id: 'geissel',
    name: 'Geißel',
    short: 'Chemotaxis: findet Beute, mehr Beutereste und Fremdgene je Sieg',
    info: 'Mit der Geißel schwimmt die Zelle gezielt Lockstoffen nach (Chemotaxis), auch zu geschwächten oder toten Zellen. Mehr Geißeln: mehr Beutereste und Fremdgene je Sieg. Der Motor läuft über den Protonengradienten; den baut die ATP-Synthase unter Gärung aus ATP auf, deshalb kostet Bewegung hier ATP.',
    baseCost: 500,
    costRatio: 1.26,
    unlockCost: 500,
    eff: { baseCost: 25, ratio: 2, mult: 1.15, label: 'Motorproteine', gates: [
      { from: 10, need: { type: 'trait', id: 'geissel', level: 5 } },
    ] },
    eco: { baseCost: 250, ratio: 2.4, mult: 0.85, label: 'Effizienter Motor', info: `${ECO_INFO} Der Geißelmotor nutzt den Protonengradienten besser.` },
    special: {
      baseCost: 30, ratio: 2.2, mult: 1.25, kind: 'loot',
      label: 'Beute-Chemotaxis',
      info: 'Die Zelle folgt den Spuren besiegter Gegner: mehr Beutereste pro Welle.',
    },
    milestones: MILESTONES.geissel,
    lipid: 80,
    spec: {
      gate: { type: 'trait', id: 'geissel', level: 10 },
      name: 'Peritriche Begeißelung', at: 25, biomass: SPEC_COST.geissel.bio, proteins: SPEC_COST.geissel.prot, boosts: { loot: 1.5 },
      info: 'Geißeln über die ganze Zelloberfläche verteilt (wie bei E. coli): Sie bündeln sich zum Schwimmen und lassen die Zelle schnell die Richtung wechseln, wenn sie Beute wittert.',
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
    stages: [1],
  },
  {
    id: 'nukleoid',
    name: 'Nukleoid',
    short: 'DNA beim Generationswechsel ×1,1 je Nukleoid (Boni addieren sich)',
    info: 'Das ringförmige Chromosom liegt frei im Zytoplasma, verdichtet zum Nukleoid. Mehr Chromosomenkopien (schnell wachsende Bakterien beginnen die nächste Replikation, bevor die letzte fertig ist) steigern die DNA-Ausbeute beim Generationswechsel.',
    baseCost: 10000,
    costRatio: 3.8,
    unlockCost: 20000,
    milestones: MILESTONES.nukleoid,
    lipid: 800,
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
  // ---------- nur Stufe 2 (Proto-Eukaryot) ----------
  {
    id: 'fettsaeure',
    name: 'Fettsäure-Transporter',
    short: 'Nehmen Fettsäuren auf: Lipide',
    info: 'Transportproteine in der Plasmamembran (wie FATP) holen Fettsäuren aus der Umgebung. Daraus baut die Zelle Phospholipide für ihre vielen Membranen: Kernhülle, ER, Golgi.',
    baseCost: 800,
    costRatio: 1.2,
    unlockCost: 1500,
    eff: { baseCost: 60, ratio: 2, mult: 1.25, label: 'Transporter-Affinität' },
    milestones: MILESTONES.fettsaeure,
    sink: 'synthese',
    atp: 1.5,
    stages: [2, 3, 4],
  },
  {
    id: 'golgi',
    name: 'Golgi-Apparat',
    short: 'Sortiert und exportiert Proteine: mehr Enzyme, mehr Schaden',
    info: 'Gestapelte Membransäckchen. Proteine aus dem ER werden hier verändert (z. B. mit Zuckerketten versehen), sortiert und in Vesikeln verschickt. Bessere Verarbeitung heißt mehr aktive Enzyme; ausgeschüttete Stoffe helfen den Jägerzellen.',
    baseCost: 3000,
    costRatio: 1.25,
    unlockCost: 40000,
    eff: { baseCost: 200, ratio: 2.2, mult: 1.2, label: 'Glykosylierung' },
    milestones: MILESTONES.golgi,
    sink: 'synthese',
    atp: 2,
    stages: [2, 3, 4],
    lipid: 120,
  },
  // ---------- nur Stufe 3 (Eukaryot), jeweils mit einem Gen aus Stammbaum 3 ----------
  {
    id: 'globin',
    name: 'Globine',
    short: 'Halten Sauerstoff bereit: mehr ATP je veratmeter Glukose',
    info: 'Sauerstoffbindende Proteine mit einer Hämgruppe. Auch Einzeller haben sie: Wimpertierchen wie Tetrahymena besitzen echte Hämoglobine. Globine halten Sauerstoff an den Mitochondrien bereit, damit die Atmungskette auch in sauerstoffarmen Ecken der Zelle voll läuft. Flavohämoglobine machen außerdem Stickstoffmonoxid und andere Atemgifte unschädlich, mit denen Bakterien angreifen. Jeder Meilenstein bringt einen festen Schritt mehr ATP je veratmeter Glukose und senkt den Schaden giftiger Gegner.',
    baseCost: 300,
    costRatio: 1.15,
    unlockCost: 30000,
    eff: { baseCost: 80, ratio: 2, mult: 1.2, label: 'Häm-Affinität' },
    milestones: MILESTONES.globin,
    sink: 'synthese',
    atp: 1,
    stages: [3, 4],
    gene: 'globine',
    lipid: 40,
  },
  {
    id: 'lysosom',
    name: 'Lysosomen',
    short: 'Bilden Hydrolasen, gewinnen Aminosäuren zurück (Autophagie), verdauen Beute schneller',
    info: 'Saure Verdauungsbläschen. Eine Protonenpumpe (V-ATPase) hält den pH-Wert bei etwa 5, die Hydrolasen darin werden im rauen ER gebildet und im Golgi mit Mannose-6-phosphat markiert. Lysosomen bauen aufgenommene Beute zu Bausteinen ab. Auch eigene alte und fehlgefaltete Proteine zerlegen sie wieder zu Aminosäuren (Autophagie).',
    baseCost: 5000,
    costRatio: 1.25,
    unlockCost: 80000,
    eff: { baseCost: 150, ratio: 2.1, mult: 1.2, label: 'Saurer pH' },
    milestones: MILESTONES.lysosom,
    sink: 'synthese',
    atp: 2,
    stages: [3, 4],
    gene: 'vatpase',
    lipid: 150,
  },
  {
    id: 'ser',
    name: 'Glattes ER',
    short: 'Lipid-Synthese und Membranen fürs Wachstum (Biomasse); mit Cytochrom P450 Entgiftung',
    info: 'Das ER ohne Ribosomen. Hier baut die Zelle aus Acetyl-CoA Fettsäuren und Phospholipide selbst auf, statt sie nur aufzunehmen. Aus den Phospholipiden entstehen neue Membranen; ohne sie kann keine Zelle wachsen, darum zählt ein Teil als Biomasse. Mit Cytochrom-P450-Enzymen in seiner Membran macht es außerdem Giftstoffe unschädlich.',
    baseCost: 20000,
    costRatio: 1.25,
    unlockCost: 300000,
    eff: { baseCost: 400, ratio: 2.2, mult: 1.2, label: 'Fettsäure-Synthase-Komplexe' },
    milestones: MILESTONES.ser,
    sink: 'synthese',
    atp: 3,
    stages: [3, 4],
    gene: 'fas',
    lipid: 300,
  },
];

/**
 * Stufe 3 (Eukaryot): Texte wie Stufe 2, dazu der Spezial-Pfad mit eukaryotischen Inhalten (Gen Genomduplikation,
 * Feedback 147). Gleiche Wirkungsart und Zahlen wie früher in Stufe 1, nur andere Biologie.
 */
export const STAGE3_SPECIAL: Partial<Record<StructureId, { label: string; info: string }>> = {
  zytoplasma: { label: 'Proteasom-Recycling', info: 'Das Proteasom zerlegt alte und markierte Proteine zu kurzen Stücken; die Aminosäuren gehen zurück in den Vorrat.' },
  membran: { label: 'Makropinozytose', info: 'Die Membran stülpt große Falten aus und schließt Flüssigkeit mit gelösten Nährstoffen ein: mehr Zucker in Reichweite.' },
  ribosom: { label: 'Polysomen', info: 'Viele Ribosomen lesen gleichzeitig dieselbe mRNA ab; jede Abschrift liefert mehrere Proteine.' },
  geissel: { label: 'Zilien-Strudel', info: 'Schlagende Zilien erzeugen einen Wasserstrom, der Beute zum Zellmund treibt, wie bei Wimpertierchen.' },
};

/**
 * Umbau der Strukturen in Stufe 2 (Proto-Eukaryot): gleiche Mechanik, eukaryotische Gegenstücke.
 * Nur Texte, Meilensteine und Spezialisierungen ändern sich; Zahlen bleiben gleich.
 */
export const STAGE2_STRUCT: Partial<Record<StructureId, Partial<StructureDef>>> = {
  zytoplasma: {
    info: 'Im Zytoplasma laufen Glykolyse und die Synthese von Aminosäuren und Zellbausteinen, nun in einer viel größeren Zelle. Ein kleiner Teil der Fettsäuren entsteht hier selbst.',
  },
  membran: {
    name: 'Plasmamembran',
    short: 'Transportkapazität für Zucker',
    info: 'Die äußere Membran der Zelle, ohne starre Zellwand. Transporter nehmen Zucker auf; die Membran ist beweglich und kann sich einstülpen.',
    spec: { gate: { type: 'enzyme', id: 'amylase', level: 2 }, name: 'Endozytose', at: 20, biomass: SPEC_COST.membran.bio, proteins: SPEC_COST.membran.prot, boosts: { uptake: 1.5 },
      info: 'Die Membran stülpt sich ein und schnürt Bläschen mit Nahrung ab (z. B. mit Clathrin). So kommt mehr Zucker in die Zelle; ein Vorläufer des späteren Verschlingens.' },
  },
  ribosom: {
    name: 'Raues ER',
    short: 'Ribosomen am ER: Proteinsynthese',
    info: 'Ribosomen (80S) sitzen auf dem rauen endoplasmatischen Retikulum, einem Membrannetz, das an die Kernhülle anschließt. Neue Proteine wandern direkt ins ER, werden dort gefaltet und weitergeschickt.',
    spec: { gate: { type: 'enzyme', id: 'nuklease', level: 1 }, name: 'Elongationsfaktoren', at: 30, biomass: SPEC_COST.ribosom.bio, proteins: SPEC_COST.ribosom.prot, boosts: { ribo: 2 },
      info: 'eEF1A bringt beladene tRNAs, eEF2 schiebt das Ribosom weiter: Jeder Schritt der Translation läuft schneller.' },
  },
  geissel: {
    name: 'Geißel (9+2)',
    short: 'Schwimmen: findet Beute, mehr Beutereste und Fremdgene je Sieg',
    info: 'Eine eukaryotische Geißel ist ganz anders gebaut als die bakterielle: ein Bündel aus 9 + 2 Mikrotubuli, von Membran umhüllt. Dynein-Motoren verbiegen es und verbrauchen dabei direkt ATP.',
    spec: { gate: { type: 'trait', id: 'geissel', level: 10 }, name: 'Zwei Geißeln', at: 25, biomass: SPEC_COST.geissel.bio, proteins: SPEC_COST.geissel.prot, boosts: { loot: 1.5 },
      info: 'Viele Einzeller haben zwei Geißeln, die unterschiedlich schlagen: eine zieht, eine steuert.' },
  },
  nukleoid: {
    name: 'Zellkern',
    short: 'Biomasse und DNA beim Generationswechsel ×1,1 je Ausbaustufe (Boni addieren sich)',
    info: 'Die Kernhülle, eine Doppelmembran mit Kernporen, umschließt das Erbgut. Jede Ausbaustufe bringt mehr Kernporen und geordnetes Chromatin: mehr Genexpression und mehr DNA beim Generationswechsel.',
  },
  chaperon: {
    info: 'Im Zytoplasma der Eukaryoten faltet das Chaperonin TRiC (CCT) Proteine, ein Verwandter von GroEL mit acht verschiedenen Untereinheiten. Im Spiel werden so Proteine zu Enzymen.',
  },
};

/**
 * Stufe 4 (Zellverbund): Dieselben Strukturen, nur gelten sie für alle Kernzellen des Verbunds. Zahlen, Pfade und
 * Meilensteine wie Stufe 3; hier stehen nur Texte, die mehrzellig anders klingen müssen.
 */
export const STAGE4_STRUCT: Partial<Record<StructureId, Partial<StructureDef>>> = {
  zytoplasma: {
    info: 'Im Zytoplasma aller Kernzellen laufen Glykolyse und die Synthese von Aminosäuren und Zellbausteinen. Jeder Ausbau gilt für den ganzen Zentralverbund. Ein kleiner Teil der Fettsäuren entsteht hier selbst.',
  },
  membran: {
    info: 'Jede Kernzelle behält ihre eigene Plasmamembran und nimmt selbst Zucker auf. An der Oberfläche sitzt jetzt auch das Haftprotein csA: Es greift in die csA-Proteine der Nachbarn und hält den Verbund zusammen.',
  },
  geissel: {
    info: 'Ein Bündel aus 9 + 2 Mikrotubuli, von Membran umhüllt; Dynein-Motoren verbiegen es. Die Amöben von Dictyostelium kriechen nur, aber andere Schleimpilze wie Physarum bilden weiter begeißelte Schwärmzellen, die Beute finden.',
  },
  nukleoid: {
    info: 'Jede Kernzelle hat ihren eigenen Zellkern mit demselben Genom. Zellen im Verbund unterscheiden sich nur darin, welche Gene sie ablesen. Jede Ausbaustufe bringt mehr Kernporen und geordnetes Chromatin: mehr Genexpression und mehr DNA beim Generationswechsel.',
  },
};

export const STRUCT = Object.fromEntries(STRUCTURES.map((s) => [s.id, s])) as Record<StructureId, StructureDef>;

export const SINKS: { id: SinkId; name: string; info: string }[] = [
  { id: 'wachstum', name: 'Wachstum', info: 'Zytoplasma: Biomasse und Aminosäuren' },
  { id: 'protein', name: 'Proteinsynthese', info: 'Ribosomen: Aminosäuren → Proteine' },
  { id: 'bewegung', name: 'Bewegung', info: 'Geißeln: Chemotaxis zur Beute (mehr Beutereste und Fremdgene je Sieg)' },
  { id: 'kampf', name: 'Kampf', info: 'Jäger- oder Schutzzellen im Gefecht' },
  { id: 'synthese', name: 'Synthese & Transport', info: 'Aminosäure-Transporter, De-novo-Nukleotide, Fettsäure-Transporter, Golgi, Globine, Lysosomen und glattes ER' },
  { id: 'faltung', name: 'Faltung', info: 'Chaperone falten Proteine zu Enzymen' },
  { id: 'erhalt', name: 'Erhaltung', info: 'Organellen, Membranen und Transport in Betrieb halten: wächst mit der Größe der Zelle, Sparsamkeit senkt ihn' },
  { id: 'zellen', name: 'Zellen des Verbunds', info: 'Kriechen, Phagozytose und cAMP-Signale der Zelltypen; Energiezellen versorgen sich selbst' },
];

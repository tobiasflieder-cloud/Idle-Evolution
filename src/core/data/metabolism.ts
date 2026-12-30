// Stoffwechsel-Upgrades, Gärungswege und Enzyme
import type { CostJump, Gate, GateAt, Stage } from './structures';

// ---------- Stoffwechsel-Upgrades (Feedback 53) ----------
export type MetaId = 'glykogen' | 'denovo' | 'aaTransport' | 'qualitaet' | 'lipidtropfen' | 'cristae' | 'anabol';
export interface MetaDef {
  id: MetaId;
  name: string;
  short: string;
  info: string;
  baseCost: number; // Proteine
  ratio: number;
  /** Knickstufe (Punkt 269, v0.65.0): darüber wirkt jede Stufe schwächer und kostet steiler, siehe `META_KNICK` */
  knick?: number;
  /** Feste Höchststufe, nur wo mehr Stufen nichts bringen (Glykogen) */
  max?: number;
  gate?: Gate;
  stages?: Stage[];
  /** Bezahlt mit Enzymen auch außerhalb der Enzym-Ära (Mitochondrium) */
  group?: 'mito';
}
export const METAS: MetaDef[] = [
  {
    // Feedback 191 (Variante D): Biomasse-Hebel am Glied Wachstum, kostet zusätzlich ATP
    id: 'anabol', name: 'Anabolismus-Enzyme', short: 'Mehr Glukose wird zu Zellmasse, kostet ATP',
    info: 'Mehr Enzyme der Aufbauwege (Synthese von Zellwand, Membranlipiden und Speicherstoffen) setzen mehr Glukose in Zellmasse um. Aufbau kostet Energie: Jede Stufe bringt Biomasse +10 % und erhöht den ATP-Bedarf des Wachstums um 20 % (Stufen addieren sich). Ein langfristiger Hebel: Jede Stufe kostet mehr als das Doppelte der vorigen. Lohnt sich, solange ATP übrig ist.',
    baseCost: 100, ratio: 2.2, knick: 40, gate: { type: 'enzyme', id: 'amylase', level: 2 }, // v0.42.0: 50 × 1,4 → 100 × 2,2 (Punkt 193)
  },
  {
    id: 'aaTransport', name: 'Aminosäure-Transporter', short: 'Aminosäuren direkt aus der Umgebung aufnehmen',
    info: 'ABC-Transporter holen freie Aminosäuren aus der Umgebung (z. B. aus zerfallenen Zellen). Jede Stufe: Aminosäure-Bildung ×1,02 (Stufen addieren sich); der Transport kostet ATP (Wachstums-Bedarf ×1,01 je Stufe).',
    baseCost: 60, ratio: 1.75, knick: 25, gate: { type: 'enzyme', id: 'amylase', level: 3 }, // billig; nacheinander (Feedback 122); v0.42.0 steiler (1,55 → 1,75, Punkt 193)
  },
  {
    id: 'glykogen', name: 'Glykogenspeicher', short: 'Puffert Phasen mit knapper Nahrung',
    info: 'Überschüssige Glukose wird als Glykogen eingelagert und bei Nahrungsmangel wieder abgebaut. Viele Bakterien legen so Vorräte für schlechte Zeiten an.',
    // Punkt 269: bleibt begrenzt. Ein Speicher überbrückt nur Lücken (höchstens die Hälfte des Bedarfs, `glyMobilize`), 10 Minuten reichen dafür
    baseCost: 400, ratio: 2.2, max: 10, gate: { type: 'enzyme', id: 'amylase', level: 4 },
  },
  {
    id: 'denovo', name: 'De-novo-Nukleotidsynthese', short: 'Nukleotide ohne Beute, langsam und ATP-hungrig',
    info: 'Die Zelle baut Purine und Pyrimidine aus Ribose-5-phosphat, Aminosäuren und CO₂ selbst auf. Je Stufe wird ein kleiner Teil der Aminosäure-Bausteine (2 je 1.000) zu Nukleotiden; das kostet viel ATP (×1,01 des Wachstums-Bedarfs je Stufe), läuft aber stetig.',
    baseCost: 800, ratio: 2.6, knick: 20, gate: { type: 'structure', id: 'nukleoid', level: 1 },
  },
  {
    id: 'qualitaet', name: 'Proteinqualitätskontrolle', short: 'Mehr Enzyme pro gefaltetem Protein',
    info: 'Proteasen wie Lon und ClpXP bauen fehlgefaltete Proteine ab, bevor sie verklumpen; ihre Bausteine gehen in neue Faltungsversuche. Jede Stufe: Enzyme pro gefaltetem Protein ×1,02 (Stufen addieren sich).',
    baseCost: 600, ratio: 1.8, knick: 25, gate: { type: 'structure', id: 'chaperon', level: 1 }, // v0.42.0: 1,6 → 1,8 (Punkt 193)
  },
  {
    id: 'lipidtropfen', name: 'Lipidtröpfchen', short: 'Mehr Lipide pro Sekunde',
    info: 'Fettsäuren werden als Neutralfette in Tröpfchen eingelagert, umhüllt von einer einzelnen Lipidschicht. So nimmt die Zelle mehr auf, ohne dass freie Fettsäuren die Membranen stören. Jede Stufe: Lipide ×1,1.',
    baseCost: 300, ratio: 1.9, knick: 20, stages: [2, 3, 4], gate: { type: 'structure', id: 'fettsaeure', level: 1 },
  },
  // ---------- Mitochondrium (ab dem Gen Mitochondrium, Stufe 2 und 3): Ausbau nur über Upgrades und Gene ----------
  {
    id: 'cristae', name: 'Cristae', short: 'Mehr Atmungskette: mehr ATP je Glukose', group: 'mito',
    info: 'Die innere Mitochondrienmembran faltet sich zu Cristae. Mehr Fläche heißt mehr Atmungsketten und ATP-Synthasen, weniger Protonen gehen ungenutzt verloren: mehr ATP aus jeder veratmeten Glukose. Jede Stufe: ATP der Atmung ×1,5. Der Bedarf steigt dadurch nicht. Ab dem Eukaryoten gibt der Citratzyklus außerdem Vorstufen für Aminosäuren ab: Aus α-Ketoglutarat wird Glutamat, aus Oxalacetat Aspartat. (Vereinfacht: In echten Zellen ist bei rund 30 ATP je Glukose Schluss.)',
    baseCost: 400, ratio: 5, knick: 12, stages: [2, 3, 4], // v0.62.0 (Punkt 246): wenige, dafür spürbare Stufen (vorher ratio 3, max 40, je ×1,12)
  },
];
export const META = Object.fromEntries(METAS.map((m) => [m.id, m])) as Record<MetaId, MetaDef>;
/**
 * Punkt 269 (v0.65.0): Kosten statt Sperren. Über der Knickstufe zählt jede Stufe nur noch zu einem Drittel (Wirkung und
 * ATP-Kosten: additiv Wert ÷ 3, Faktoren hoch 1/3), und der Preis steigt je Stufe zusätzlich um `cost`.
 */
export const META_KNICK = { eff: 1 / 3, cost: 1.5 };
/** Wirksame Stufen: bis zum Knick voll, darüber ein Drittel */
export function metaEff(id: MetaId, lvl: number): number {
  const d = META[id];
  if (d.max !== undefined) return Math.min(lvl, d.max);
  const k = d.knick ?? Infinity;
  return lvl <= k ? lvl : k + (lvl - k) * META_KNICK.eff;
}
/** Preisfaktor der nächsten Stufe (von `owned` auf `owned + 1`) durch den Knick */
export function metaCostMult(id: MetaId, owned: number): number {
  return Math.pow(META_KNICK.cost, Math.max(0, owned + 1 - (META[id].knick ?? Infinity)));
}
/** Gen Maternale Enzyme (Punkt 290b): Start-Stufen je Gen-Stufe */
export const MATERNAL_PER = 2;
/** Start-Stufen eines Stoffwechsel-Upgrades, höchstens bis zum Knick (bzw. zur Höchststufe) */
export function startMeta(id: MetaId, gene: number): number {
  return Math.min(MATERNAL_PER * gene, META[id].knick ?? META[id].max ?? Infinity);
}
/** Werte der Stoffwechsel-Upgrades pro Stufe */
export const META_VAL = {
  aaPerLevel: 0.02, // +2 % der Aminosäure-Bildung pro Stufe
  aaAtpShare: 0.01, // ATP-Kosten je Stufe: Wachstums-Bedarf ×1,01
  glyStoreSeconds: 60, // Speicher pro Stufe: so viele Sekunden der Transportkapazität (Glukose)
  glyMobilize: 0.5, // höchstens so viel des ATP-Bedarfs kann aus Glykogen kommen
  nucPerLevel: 0.002, // Nukleotide/s je Stufe: 0,2 % der Aminosäure-Bildung
  qualPerLevel: 0.02, // Enzyme pro gefaltetem Protein ×1,02 je Stufe
  nucAtpShare: 0.01, // ATP-Kosten je Stufe: +1 % des ATP-Bedarfs fürs Wachstum (de novo ist teuer)
  lipidDrop: 1.1, // Lipide/s ×1,1 je Stufe Lipidtröpfchen (Feedback 124: kein Speicher-Limit mehr)
  cristae: 1.5, // ATP je veratmeter Glukose je Stufe Cristae (Punkt 246, v0.62.0; v0.68.0: ×1,2 → ×1,5, Punkt 276)
  anabBio: 0.1, // Biomasse +10 % je Stufe Anabolismus (addiert; v0.42.0: weniger, dafür größere Stufen, Punkt 193)
  anabAtp: 0.2, // ATP-Bedarf des Wachstums +20 % je Stufe
};

// ---------- Gärungswege (Wahl) ----------
export type FermentId = 'keine' | 'milch' | 'gemischt' | 'ethanol';
/** Gärungswege mit Vor- und Nachteil (Feedback 76): growth = Biomasse-Wachstum, hp = Lebenspunkte der Jägerzellen */
export const FERMENTS: { id: FermentId; name: string; info: string; atp: number; uptake: number; damage: number; growth: number; hp: number }[] = [
  { id: 'keine', name: 'Einfache Gärung', info: 'Glykolyse mit Rückgewinnung von NAD⁺: 2 ATP pro Glukose. Kein Bonus, kein Nachteil: die sichere Wahl.', atp: 2, uptake: 1, damage: 1, growth: 1, hp: 1 },
  // Feedback 127: Milchsäure etwas schwächer, damit sie bei ATP-Mangel nicht immer gewinnt
  { id: 'milch', name: 'Milchsäuregärung', info: 'Pyruvat wird zu Lactat. Der Zucker läuft rascher durch die Glykolyse (Aufnahme ×1,2), aber das Lactat säuert die Umgebung an: Biomasse-Wachstum ×0,85. Lohnt sich, wenn die Membran der Engpass ist.', atp: 2, uptake: 1.2, damage: 1, growth: 0.85, hp: 1 },
  { id: 'gemischt', name: 'Gemischte Säuregärung', info: 'Wie bei E. coli: Ein Teil des Pyruvats wird über Acetyl-CoA zu Acetat, die Acetatkinase liefert dabei zusätzliches ATP (2,5 pro Glukose). Der Umweg bremst die Aufnahme etwas (×0,9). Lohnt sich, wenn der erreichbare Zucker der Engpass ist.', atp: 2.5, uptake: 0.9, damage: 1, growth: 1, hp: 1 },
  { id: 'ethanol', name: 'Ethanolgärung', info: 'Pyruvat wird zu Ethanol und CO₂. Ethanol schädigt Konkurrenten (Schaden der Jägerzellen ×1,3), ist aber auch für die eigenen Zellen giftig: Lebenspunkte der Jägerzellen ×0,85.', atp: 2, uptake: 1, damage: 1.3, growth: 1, hp: 0.85 },
];
export const FERMENT = Object.fromEntries(FERMENTS.map((f) => [f.id, f])) as Record<FermentId, (typeof FERMENTS)[number]>;

// ---------- Enzyme ----------
// Feedback 135: Proteasen entfallen (Beute liefert nur noch Nukleotide, die Produktion bleibt gleichmäßig)
export type EnzymeId = 'amylase' | 'nuklease';
export interface EnzymeDef {
  id: EnzymeId;
  name: string;
  info: string;
  cost: number; // Proteine
  requiresWave: number; // höchste besiegte Welle
  /** Weitere Stufen (Stufe 2, 3, …): Kosten, Wirkung pro Stufe und Tore */
  lvl: { baseCost: number; ratio: number; mult: number; label: string; gates?: GateAt[]; jumps?: CostJump[] };
}
export const ENZYMES: EnzymeDef[] = [
  {
    id: 'amylase',
    name: 'Amylase',
    info: 'Wird nach außen abgegeben und spaltet Stärke zu Maltose und Glukose. Erschließt eine große, neue Zuckerquelle. Mehr Nahrung lockt allerdings Konkurrenten an.',
    cost: 1500,
    requiresWave: 0,
    lvl: { baseCost: 2500, ratio: 2.6, mult: 1.25, label: 'Stärke-Angebot', jumps: [{ from: 5, mult: 3 }] }, // Punkt 270 (v0.65.0): vorher Tor Welle 20; v0.68.0 (Punkt 276): ×1,1 → ×1,25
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

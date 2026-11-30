import { D, costSeries, affordable, fmtMass, type Num } from './num';
import {
  STRUCT, ENZ, TRAIT, GENE, CREATURE, PRESTIGE, PROD, TAP, DNA_BOOST, type DnaBoostId,
  type StructureId, type EnzymeId, type TraitId, type GeneId,
} from './data';
import { newRun, type GameState } from './state';
import { genomeMult, envSupply, transportCap } from './tick';

export interface Quote {
  n: number; // wie viele Käufe
  cost: Num;
  ok: boolean;
}

function quote(budget: Num, base: number, ratio: number, owned: number, want: 1 | 10 | 'max', max = Infinity): Quote {
  const room = Math.max(0, max - owned);
  let n: number;
  if (want === 'max') n = Math.min(room, Math.max(1, affordable(budget, base, ratio, owned)));
  else n = Math.min(room, want);
  if (n <= 0) return { n: 0, cost: D(0), ok: false };
  const cost = costSeries(base, ratio, owned, n);
  return { n, cost, ok: budget.gte(cost) };
}

// ---------- Strukturen ----------

export function quoteStructure(s: GameState, id: StructureId): Quote {
  const d = STRUCT[id];
  if (!structureUnlocked(s, id)) return { n: 0, cost: D(0), ok: false };
  const owned = s.run.structures[id].count;
  if (owned === 0 && d.firstCost) {
    const cost = D(d.firstCost);
    return { n: 1, cost, ok: s.run.biomass.gte(cost) };
  }
  return quote(s.run.biomass, d.baseCost, d.costRatio, s.run.structures[id].count, s.settings.buyAmount);
}

/** Freigeschaltet: von Anfang an da (Kosten 0), per Klick freigeschaltet oder schon gebaut. */
export function structureUnlocked(s: GameState, id: StructureId): boolean {
  return STRUCT[id].unlockCost === 0 || s.run.unlocked[id] || s.run.structures[id].count > 0;
}

/** Sichtbar (gebaut oder als Freischalt-Karte), sobald der Stoffwechsel läuft. Zytoplasma immer. */
export function structureVisible(s: GameState, id: StructureId): boolean {
  return id === 'zytoplasma' || s.run.structures.zytoplasma.count > 0;
}

export function unlockStructure(s: GameState, id: StructureId): boolean {
  if (structureUnlocked(s, id) || !structureVisible(s, id)) return false;
  const c = STRUCT[id].unlockCost;
  if (s.run.biomass.lt(c)) return false;
  s.run.biomass = s.run.biomass.sub(c);
  s.run.unlocked[id] = true;
  return true;
}

/** Tippen auf die Zelle: Nahrung aufnehmen, wird sofort zu Biomasse. Gibt den Zuwachs zurück. */
export function tap(s: GameState): Num {
  const base = TAP.base * genomeMult(s);
  const fromRate = s.live.biomassRate.mul(TAP.rateSeconds);
  const gain = fromRate.gt(base) ? fromRate : D(base);
  s.run.biomass = s.run.biomass.add(gain);
  if (s.run.biomass.gt(s.run.maxBiomass)) s.run.maxBiomass = s.run.biomass;
  return gain;
}

/** Kampf ist frei, sobald die Stärkequelle erschlossen ist (oder ab der 2. Generation). */
export function combatUnlocked(s: GameState): boolean {
  return s.run.enzymes.amylase || s.prestige.generation > 1;
}

export function buyStructure(s: GameState, id: StructureId): boolean {
  const q = quoteStructure(s, id);
  if (!q.ok) return false;
  s.run.biomass = s.run.biomass.sub(q.cost);
  s.run.structures[id].count += q.n;
  return true;
}

export function quoteEff(s: GameState, id: StructureId): Quote | null {
  const e = STRUCT[id].eff;
  if (!e) return null;
  return quote(s.run.proteins, e.baseCost, e.ratio, s.run.structures[id].eff, 1);
}

export function buyEff(s: GameState, id: StructureId): boolean {
  const q = quoteEff(s, id);
  if (!q || !q.ok) return false;
  s.run.proteins = s.run.proteins.sub(q.cost);
  s.run.structures[id].eff += q.n;
  return true;
}

export function quoteEff2(s: GameState, id: StructureId): Quote | null {
  const e = STRUCT[id].eff2;
  if (!e) return null;
  return quote(s.run.proteins, e.baseCost, e.ratio, s.run.structures[id].eff2, 1);
}

export function buyEff2(s: GameState, id: StructureId): boolean {
  const q = quoteEff2(s, id);
  if (!q || !q.ok) return false;
  s.run.proteins = s.run.proteins.sub(q.cost);
  s.run.structures[id].eff2 += q.n;
  return true;
}

// ---------- Enzyme ----------

export function enzymeAvailable(s: GameState, id: EnzymeId): boolean {
  return s.run.highestWave >= ENZ[id].requiresWave;
}

export function buyEnzyme(s: GameState, id: EnzymeId): boolean {
  const d = ENZ[id];
  if (s.run.enzymes[id] || !enzymeAvailable(s, id) || s.run.proteins.lt(d.cost)) return false;
  s.run.proteins = s.run.proteins.sub(d.cost);
  s.run.enzymes[id] = true;
  return true;
}

// ---------- Kampf ----------

export function quoteCreature(s: GameState): Quote {
  if (!combatUnlocked(s)) return { n: 0, cost: D(0), ok: false };
  return quote(s.run.biomass, CREATURE.baseCost, CREATURE.costRatio, s.run.creatures, s.settings.buyAmount);
}

export function buyCreature(s: GameState): boolean {
  const q = quoteCreature(s);
  if (!q.ok) return false;
  s.run.biomass = s.run.biomass.sub(q.cost);
  s.run.creatures += q.n;
  return true;
}

export function quoteTrait(s: GameState, id: TraitId): Quote {
  const d = TRAIT[id];
  return quote(s.run.proteins, d.baseCost, d.ratio, s.run.traits[id], 1);
}

export function buyTrait(s: GameState, id: TraitId): boolean {
  const q = quoteTrait(s, id);
  if (!q.ok) return false;
  s.run.proteins = s.run.proteins.sub(q.cost);
  s.run.traits[id] += 1;
  return true;
}

// ---------- Generationswechsel ----------

export interface DnaFactor {
  id: string;
  label: string;
  /** Basis: absoluter Wert; sonst Multiplikator */
  value: number;
  detail: string;
}

/** Aufschlüsselung der DNA-Ausbeute: Basis aus der Biomasse × Faktoren. */
export function dnaBreakdown(s: GameState): { total: number; raw: number; factors: DnaFactor[] } {
  const r = s.run;
  // Potenzgesetz: 100 ng → 2 DNA, 100 µg → 20 DNA, 100 mg → 200 DNA. Länger spielen lohnt sich.
  const base = r.maxBiomass.lt(PRESTIGE.minBiomass) ? 0 : PRESTIGE.dnaBase * Math.pow(r.maxBiomass.div(PRESTIGE.minBiomass).toNumber(), PRESTIGE.dnaExp);
  const factors: DnaFactor[] = [
    { id: 'biomasse', label: 'Maximale Biomasse', value: base, detail: `Basis aus ${fmtMassShort(r.maxBiomass)}` },
    { id: 'wellen', label: 'Besiegte Wellen', value: 1 + 0.1 * r.highestWave, detail: `Welle ${r.highestWave}: +10 % je Welle` },
    { id: 'nukleoid', label: 'Nukleoide', value: 1 + PROD.nukleoidDna * r.structures.nukleoid.count, detail: `${r.structures.nukleoid.count} × +25 %` },
    { id: 'polymerase', label: DNA_BOOST.polymerase.name, value: Math.pow(DNA_BOOST.polymerase.mult, r.dnaBoost.polymerase), detail: `Stufe ${r.dnaBoost.polymerase}` },
    { id: 'replikation', label: DNA_BOOST.replikation.name, value: Math.pow(DNA_BOOST.replikation.mult, r.dnaBoost.replikation), detail: `Stufe ${r.dnaBoost.replikation}` },
  ];
  const raw = factors.reduce((a, f) => a * f.value, 1);
  return { total: Math.floor(raw), raw, factors };
}

export function dnaGain(s: GameState): number {
  return dnaBreakdown(s).total;
}

function fmtMassShort(x: Num): string {
  return fmtMass(x);
}

export function quoteDnaBoost(s: GameState, id: DnaBoostId): Quote {
  const d = DNA_BOOST[id];
  const budget = d.res === 'protein' ? s.run.proteins : s.run.nucleotides;
  return quote(budget, d.baseCost, d.ratio, s.run.dnaBoost[id], 1);
}

export function buyDnaBoost(s: GameState, id: DnaBoostId): boolean {
  const q = quoteDnaBoost(s, id);
  if (!q.ok) return false;
  if (DNA_BOOST[id].res === 'protein') s.run.proteins = s.run.proteins.sub(q.cost);
  else s.run.nucleotides = s.run.nucleotides.sub(q.cost);
  s.run.dnaBoost[id] += 1;
  return true;
}

export function prestige(s: GameState): number {
  const gain = dnaGain(s);
  if (gain <= 0) return 0;
  s.prestige.dna = s.prestige.dna.add(gain);
  s.prestige.genome = s.prestige.genome.add(gain);
  s.prestige.generation += 1;
  s.run = newRun(s.prestige);
  return gain;
}

export function geneCost(s: GameState, id: GeneId): Num {
  const g = GENE[id];
  return D(g.baseCost).mul(D(g.ratio).pow(s.prestige.genes[id]));
}

export function buyGene(s: GameState, id: GeneId): boolean {
  const g = GENE[id];
  const lvl = s.prestige.genes[id];
  if (lvl >= g.max) return false;
  const c = geneCost(s, id);
  if (s.prestige.dna.lt(c)) return false;
  s.prestige.dna = s.prestige.dna.sub(c);
  s.prestige.genes[id] = lvl + 1;
  if (id === 'amyE') s.run.enzymes.amylase = true;
  return true;
}

export function offlineCapHours(s: GameState): number {
  return PRESTIGE.offlineBaseHours + PRESTIGE.offlinePerSpo0A * s.prestige.genes.spo0A;
}

// ---------- Vorschau: was bringt ein Enzym? ----------

export interface EffectLine {
  label: string;
  before: number;
  after: number;
  unit: string;
}

export interface EnzymePreview {
  lines: EffectLine[];
  note?: string;
}

export function enzymePreview(s: GameState, id: EnzymeId): EnzymePreview {
  const r = s.run;
  const has = r.enzymes[id];
  if (id === 'amylase') {
    const withA = { ...s, run: { ...r, enzymes: { ...r.enzymes, amylase: true } } } as GameState;
    const without = { ...s, run: { ...r, enzymes: { ...r.enzymes, amylase: false } } } as GameState;
    const move = s.live.sinkEff.bewegung;
    const envB = envSupply(without, move);
    const envA = envSupply(withA, move);
    const cap = transportCap(s);
    const upB = Math.min(cap, envB);
    const upA = Math.min(cap, envA);
    return {
      lines: [
        { label: 'Zuckerangebot', before: envB, after: envA, unit: 'Glukose/s' },
        { label: 'Zuckeraufnahme', before: upB, after: upA, unit: 'Glukose/s' },
        { label: 'ATP', before: upB * PROD.glycolysisAtp, after: upA * PROD.glycolysisAtp, unit: 'ATP/s' },
      ],
      note: upA < envA ? 'Die Membran begrenzt die Aufnahme: mehr Membran nutzt die Stärke voll aus.' : undefined,
    };
  }
  const anyDigest = r.enzymes.protease || r.enzymes.nuklease;
  const digest = r.loot.toNumber() * PROD.lootDigestRate; // Beutereste/s (Näherung)
  const curDigest = anyDigest ? s.live.lootDigest : 0;
  const perLoot = id === 'protease' ? PROD.proteaseAmino : PROD.nukleaseNuc;
  const unit = id === 'protease' ? 'Aminosäuren/s' : 'Nukleotide/s';
  const before = has ? curDigest * perLoot : 0;
  const after = has ? before : (anyDigest ? curDigest : digest) * perLoot;
  return {
    lines: [{ label: id === 'protease' ? 'Aminosäuren aus Beute' : 'Nukleotide aus Beute', before, after, unit }],
    note: `${fmtPer(perLoot)} ${id === 'protease' ? 'Aminosäuren' : 'Nukleotide'} pro Beuterest. Die Rate gilt für den jetzigen Vorrat an Beuteresten; Nachschub gibt es für besiegte Wellen.`,
  };
}

function fmtPer(x: number): string {
  return x.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

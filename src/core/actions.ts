import { D, costSeries, affordable, type Num } from './num';
import {
  STRUCT, ENZ, TRAIT, GENE, CREATURE, PRESTIGE, PROD, TAP,
  type StructureId, type EnzymeId, type TraitId, type GeneId,
} from './data';
import { newRun, type GameState } from './state';
import { slots, genomeMult } from './tick';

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
  const owned = s.run.structures[id].count;
  if (owned === 0 && d.firstCost) {
    const cost = D(d.firstCost);
    return { n: 1, cost, ok: s.run.biomass.gte(cost) };
  }
  return quote(s.run.biomass, d.baseCost, d.costRatio, s.run.structures[id].count, s.settings.buyAmount);
}

/** Sichtbar, sobald die Biomasse-Schwelle erreicht ist; alles außer Zytoplasma erst, wenn der Stoffwechsel läuft. */
export function structureVisible(s: GameState, id: StructureId): boolean {
  if (id === 'zytoplasma') return true;
  return s.run.structures.zytoplasma.count > 0 && s.run.maxBiomass.gte(STRUCT[id].unlockAt);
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
  const first = s.run.traits[id] === 0;
  s.run.traits[id] += 1;
  if (first && s.run.equipped.length < slots(s)) s.run.equipped.push(id);
  return true;
}

export function toggleEquip(s: GameState, id: TraitId): boolean {
  const eq = s.run.equipped;
  const i = eq.indexOf(id);
  if (i >= 0) { eq.splice(i, 1); return true; }
  if (s.run.traits[id] <= 0 || eq.length >= slots(s)) return false;
  eq.push(id);
  return true;
}

// ---------- Generationswechsel ----------

export function dnaGain(s: GameState): number {
  const r = s.run;
  const b = r.maxBiomass.log10() - Math.log10(PRESTIGE.minBiomass) + 1;
  if (b < 1) return 0;
  const waves = 1 + 0.15 * r.highestWave;
  const nuc = 1 + 0.5 * Math.log10(1 + r.nucleotides.toNumber());
  const nuk = 1 + PROD.nukleoidDna * r.structures.nukleoid.count;
  return Math.floor(2 * b * b * waves * nuc * nuk);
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

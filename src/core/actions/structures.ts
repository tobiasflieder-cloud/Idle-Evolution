// Strukturen: Texte je Stufe, freischalten, kaufen, Tippen
import { LIPID, STAGE2_STRUCT, STAGE3_SPECIAL, STAGE4_STRUCT, STRUCT, STRUCTURES, TAP, type StructureDef, type StructureId } from '../data';
import { MILESTONES2 } from '../milestones';
import { D, costSeries, type Num } from '../num';
import type { GameState } from '../state';
import { geneMult, genomeMult, scaleOf, stageOf } from '../tick';
import { emit } from './log';
import { buyAmountOf, quote, steep, type BuyAmount, type Quote } from './quotes';

// ---------- Stufe 2: Umbau der Strukturen (gleiche Zahlen, eukaryotische Texte) ----------

/** Struktur mit den Texten der aktuellen Stufe */
export function structDef(s: GameState, id: StructureId): StructureDef {
  const d = STRUCT[id];
  const st = stageOf(s);
  if (st < 2) return d;
  const o = STAGE2_STRUCT[id];
  const merged: StructureDef = { ...d, ...o, ...(st === 4 ? STAGE4_STRUCT[id] : undefined), milestones: MILESTONES2[id] ?? d.milestones };
  // Stufe 3: Spezial-Pfad mit eukaryotischen Inhalten (Gen Genomduplikation)
  const sp = st >= 3 ? STAGE3_SPECIAL[id] : undefined;
  if (sp && merged.special) merged.special = { ...merged.special, label: sp.label, info: sp.info };
  return merged;
}
/** Gibt es die Struktur in dieser Stufe? (Plasmide nur in Stufe 1, Golgi ab Stufe 2, neue Organellen der Stufe 3 erst mit ihrem Gen) */
export function structureInStage(s: GameState, d: StructureDef): boolean {
  if (d.stages && !d.stages.includes(stageOf(s))) return false;
  return !d.gene || (s.prestige.genes[d.gene] ?? 0) > 0;
}
/** Strukturen der aktuellen Stufe */
export function structuresOf(s: GameState): StructureDef[] {
  return STRUCTURES.filter((d) => structureInStage(s, d)).map((d) => structDef(s, d.id));
}

// ---------- Strukturen ----------

/**
 * Lipide als Baumaterial (Stufe 2): Membran-Strukturen brauchen ab dem 10. Stück zusätzlich Lipide,
 * ab dem 50. Stück dreimal so viel. Summe für die Stücke owned … owned + n − 1.
 */
export function lipidCostFor(s: GameState, id: StructureId, owned: number, n: number): Num {
  const base = STRUCT[id].lipid;
  if (stageOf(s) < 2 || !base) return D(0);
  let sum = 0;
  for (let k = owned; k < owned + n; k++) {
    if (k + 1 < LIPID.from) continue;
    sum += base * LIPID.mult * (stageOf(s) >= 3 ? LIPID.mult3 : 1) * Math.pow(LIPID.ratio, k + 1 - LIPID.from) * (k + 1 >= LIPID.bigFrom ? LIPID.bigMult : 1);
  }
  return D(sum * structCostMult(s, id));
}

/** Preisfaktor einer Struktur: rDNA-Kopien (Nukleolus) machen Ribosomen billiger (Punkt 288) */
export function structCostMult(s: GameState, id: StructureId): number {
  return id === 'ribosom' ? geneMult(s, 'rdna') : 1;
}

export function quoteStructure(s: GameState, id: StructureId, want: BuyAmount = buyAmountOf(s, 'struct')): Quote {
  const d = STRUCT[id];
  if (!structureUnlocked(s, id)) return { n: 0, cost: D(0), ok: false };
  const owned = s.run.structures[id].count;
  const sc = scaleOf(s, 'bio') * structCostMult(s, id);
  if (owned === 0 && d.firstCost) {
    const cost = D(d.firstCost * sc);
    return { n: 1, cost, ok: s.run.biomass.gte(cost) };
  }
  const q = quote(s.run.biomass, d.baseCost * sc, steep(s, d.costRatio), owned, want);
  if (stageOf(s) < 2 || !d.lipid) return q;
  // Lipide begrenzen „Max“ zusätzlich
  let n = q.n;
  let lip = lipidCostFor(s, id, owned, n);
  if (want === 'max') {
    while (n > 1 && lip.gt(s.run.lipids)) { n--; lip = lipidCostFor(s, id, owned, n); }
  }
  const cost = n === q.n ? q.cost : costSeries(d.baseCost * sc, steep(s, d.costRatio), owned, n);
  return { n, cost, lipids: lip, ok: n > 0 && s.run.biomass.gte(cost) && s.run.lipids.gte(lip) };
}

/** Kosten fürs Freischalten (im Maßstab der Stufe) */
export function unlockCostOf(s: GameState, id: StructureId): number {
  return STRUCT[id].unlockCost * scaleOf(s, 'bio');
}

/** Freigeschaltet: von Anfang an da (Kosten 0), per Klick freigeschaltet oder schon gebaut. */
export function structureUnlocked(s: GameState, id: StructureId): boolean {
  return STRUCT[id].unlockCost === 0 || s.run.unlocked[id] || s.run.structures[id].count > 0 || knownFree(s, id);
}

/**
 * Feedback 164: Ab der Stufe Eukaryot startet jede Generation mit allen bekannten Strukturen freigeschaltet
 * (Anzahl 0, kein Freikauf): alles aus Bakterium und Proto-Eukaryot sowie Eukaryot-Strukturen, die schon
 * einmal freigeschaltet waren. Stufe 1 und 2 unverändert.
 */
export function knownFree(s: GameState, id: StructureId): boolean {
  if (stageOf(s) < 3 || !structureInStage(s, STRUCT[id])) return false;
  const st = STRUCT[id].stages;
  if (!st || st.some((x) => x < 3)) return true;
  return !!s.prestige.known?.[id];
}

/** Eukaryot-Strukturen, die in dieser Generation freigeschaltet sind, für die folgenden merken */
export function rememberKnown(s: GameState) {
  if (stageOf(s) < 3) return;
  s.prestige.known ??= {} as GameState['prestige']['known'];
  for (const d of STRUCTURES) if (s.run.unlocked[d.id] || s.run.structures[d.id].count > 0) s.prestige.known[d.id] = true;
}

/** Sichtbar (gebaut oder als Freischalt-Karte), sobald der Stoffwechsel läuft. Zytoplasma immer. */
export function structureVisible(s: GameState, id: StructureId): boolean {
  if (!structureInStage(s, STRUCT[id])) return false;
  if (id === 'chaperon') return s.run.enzymeEra && s.run.structures.zytoplasma.count > 0;
  return id === 'zytoplasma' || s.run.structures.zytoplasma.count > 0;
}

export function unlockStructure(s: GameState, id: StructureId): boolean {
  if (structureUnlocked(s, id) || !structureVisible(s, id)) return false;
  const c = unlockCostOf(s, id);
  if (s.run.biomass.lt(c)) return false;
  s.run.biomass = s.run.biomass.sub(c);
  s.run.unlocked[id] = true;
  rememberKnown(s);
  // Freischalten gibt direkt das erste Stück
  if (s.run.structures[id].count === 0) s.run.structures[id].count = 1;
  emit({ a: 'unlock', id, cost: String(c), res: 'biomasse' });
  return true;
}

/** Tippen auf die Zelle: Nahrung aufnehmen, wird sofort zu Biomasse. Gibt den Zuwachs zurück. */
export function tap(s: GameState): Num {
  const base = TAP.base * genomeMult(s) * scaleOf(s, 'bio');
  const fromRate = s.live.biomassRate.mul(TAP.rateSeconds);
  const gain = fromRate.gt(base) ? fromRate : D(base);
  s.run.biomass = s.run.biomass.add(gain);
  if (s.run.biomass.gt(s.run.maxBiomass)) s.run.maxBiomass = s.run.biomass;
  emit({ a: 'tap' });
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
  if (q.lipids) s.run.lipids = s.run.lipids.sub(q.lipids);
  s.run.structures[id].count += q.n;
  emit({ a: 'struct', id, lvl: s.run.structures[id].count, n: q.n, cost: q.cost.toString(), res: 'biomasse', mode: String(buyAmountOf(s)) });
  return true;
}

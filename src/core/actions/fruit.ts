// Fruchtkörper (Stufe 4, v0.70.0): kostet Biomasse und cAMP, dauert einige Minuten, immer nur einer auf einmal
import { FRUIT } from '../data';
import { D, type Num } from '../num';
import type { GameState } from '../state';
import { cellCount, colonyOpen, fruitActive, fruitTime, fruitYield, geneMult } from '../tick';
import { cellTypesOf, quoteCell, quoteCellLevel } from './cells';
import { emit } from './log';

export interface FruitQuote { bio: Num; camp: Num; time: number; area: number; spores: number; cells: number; okBio: boolean; okCamp: boolean; ok: boolean; why: 'cells' | 'busy' | null }

/** Der Preis wächst mit dem Verbund: einige Zellteilungen je Typ und eine mittlere Typ-Stufe. Gen DIF-1 senkt ihn. */
export function quoteFruit(s: GameState): FruitQuote {
  const types = cellTypesOf(s), dif = geneMult(s, 'dif1');
  let bio = D(0), camp = D(0);
  for (const id of types) {
    bio = bio.add(quoteCell(s, id, 1).cost);
    camp = camp.add(quoteCellLevel(s, id, 1).cost);
  }
  bio = bio.mul(FRUIT.divisions * dif);
  camp = camp.mul((FRUIT.levels * dif) / Math.max(1, types.length));
  const cells = cellCount(s);
  const why = !colonyOpen(s) || cells < FRUIT.minCells ? 'cells' : fruitActive(s) ? 'busy' : null;
  const okBio = s.run.biomass.gte(bio), okCamp = s.run.camp.gte(camp);
  return { bio, camp, time: fruitTime(s), ...fruitYield(s), cells, okBio, okCamp, ok: !why && okBio && okCamp, why };
}
export function startFruit(s: GameState): boolean {
  const q = quoteFruit(s);
  if (!q.ok) return false;
  s.run.biomass = s.run.biomass.sub(q.bio);
  s.run.camp = s.run.camp.sub(q.camp);
  const mix = { ...s.run.fruit.mix };
  for (const id of Object.keys(mix) as (keyof typeof mix)[]) mix[id] = s.run.cells[id].n;
  s.run.fruit = { left: q.time, total: q.time, area: q.area, spores: q.spores, mix };
  emit({ a: 'fruit', lvl: s.run.fruits + 1, n: q.spores, cost: q.bio.toString(), res: 'biomasse' });
  return true;
}

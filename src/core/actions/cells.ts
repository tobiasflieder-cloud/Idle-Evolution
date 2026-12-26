// Zelltypen des Verbunds (Stufe 4): Zellteilung kostet Biomasse, die Stufe eines Typs kostet cAMP
import { CELL, CELL_LEVEL, CELL_TYPES, type CellTypeId } from '../data';
import type { GameState } from '../state';
import { colonyOpen, geneMult, scaleOf } from '../tick';
import { emit } from './log';
import { buyAmountOf, quote, steep, type BuyAmount, type Quote } from './quotes';

const NONE = (s: GameState): Quote => ({ n: 0, cost: s.run.camp.mul(0), ok: false });

/** Kaufbar: Stufe 4 und schon im Spiel (Wander- und Schutzzellen folgen) */
export function cellOpen(s: GameState, id: CellTypeId): boolean {
  return colonyOpen(s) && !CELL[id].soon;
}
/** Kaufbare Zelltypen */
export const cellTypesOf = (s: GameState): CellTypeId[] => CELL_TYPES.filter((c) => cellOpen(s, c.id)).map((c) => c.id);

/** Zellteilung: weitere Zellen des Typs (Biomasse) */
export function quoteCell(s: GameState, id: CellTypeId, want: BuyAmount = buyAmountOf(s, 'struct')): Quote {
  if (!cellOpen(s, id)) return NONE(s);
  return quote(s.run.biomass, CELL[id].baseCost * scaleOf(s, 'bio'), steep(s, CELL[id].ratio), s.run.cells[id].n, want);
}
export function buyCell(s: GameState, id: CellTypeId, want?: BuyAmount): boolean {
  const q = quoteCell(s, id, want);
  if (!q.ok) return false;
  s.run.biomass = s.run.biomass.sub(q.cost);
  s.run.cells[id].n += q.n;
  emit({ a: 'cell', id, lvl: s.run.cells[id].n, n: q.n, cost: q.cost.toString(), res: 'biomasse' });
  return true;
}

/** Stufe eines Typs (cAMP); gilt für alle Zellen des Typs, auch für spätere. Gen carA senkt den Preis. */
export function quoteCellLevel(s: GameState, id: CellTypeId, want: BuyAmount = buyAmountOf(s, 'struct')): Quote {
  if (!cellOpen(s, id)) return NONE(s);
  return quote(s.run.camp, CELL_LEVEL.baseCost * geneMult(s, 'carA'), steep(s, CELL_LEVEL.ratio), s.run.cells[id].lvl, want);
}
export function buyCellLevel(s: GameState, id: CellTypeId, want?: BuyAmount): boolean {
  const q = quoteCellLevel(s, id, want);
  if (!q.ok) return false;
  s.run.camp = s.run.camp.sub(q.cost);
  s.run.cells[id].lvl += q.n;
  emit({ a: 'cellLvl', id, lvl: s.run.cells[id].lvl, n: q.n, cost: q.cost.toString(), res: 'camp' });
  return true;
}

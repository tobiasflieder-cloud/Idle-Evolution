// Zellverbund (Stufe 4): was die Zelltypen leisten. Leistung = Anzahl × Stufen-Faktor × Boni; läuft von selbst.
import { CAMP, CELL, CELL_BUFFER, CELL_LEVEL, type CellTypeId } from '../data';
import type { GameState } from '../state';
import { respirationAtp } from './eukaryote';
import { geneMult, globalMult, transportPer } from './mults';
import { habitatMult } from './reach';
import { stageOf } from './stage';

/** Gibt es Zelltypen und cAMP? */
export function colonyOpen(s: GameState): boolean {
  return stageOf(s) === 4;
}
/** Faktor eines Typs bei Stufe `lvl`: Stufen und cAMP-Wellen (Gen pdsA) */
export function cellFactor(s: GameState, id: CellTypeId, lvl = s.run.cells[id].lvl): number {
  return Math.pow(CELL_LEVEL.mult, lvl) * geneMult(s, 'pdsA');
}
/** Anzahl × Leistung je Zelle × Faktor, in Stück der passenden Kern-Struktur (Signalzellen: cAMP/s vor Boni); 0 vor Stufe 4 */
export function cellWork(s: GameState, id: CellTypeId): number {
  if (!colonyOpen(s) || CELL[id].soon) return 0;
  return s.run.cells[id].n * CELL[id].per * cellFactor(s, id) * (id === 'speicher' ? habitatMult(s, 'speicher') : 1);
}
/** Energiezellen: ATP/s aus eigenem Zucker, ganz veratmet (vor den Boni auf das ATP-Angebot) */
export function cellAtp(s: GameState, food: number): number {
  const w = cellWork(s, 'energie');
  return w > 0 ? w * transportPer(s) * food * respirationAtp(s) : 0;
}
/** Speicherzellen: Anteil des fehlenden ATP, den sie aus ihren Reserven decken (0 bis CELL_BUFFER.max) */
export function cellBuffer(s: GameState): number {
  const x = cellWork(s, 'speicher') / CELL.speicher.per;
  return CELL_BUFFER.max * (x / (x + CELL_BUFFER.half));
}
/** cAMP/s: Grundmenge der Kernzellen (sobald der Stoffwechsel läuft) und Signalzellen */
export function campRate(s: GameState): { core: number; signal: number } {
  if (!colonyOpen(s)) return { core: 0, signal: 0 };
  const k = geneMult(s, 'acaA') * Math.pow(globalMult(s), CAMP.globalPow);
  return { core: s.run.structures.zytoplasma.count > 0 ? CAMP.core * k : 0, signal: cellWork(s, 'signal') * k };
}
/** Alle Zellen der Zelltypen */
export function cellCount(s: GameState): number {
  return Object.values(s.run.cells).reduce((a, c) => a + c.n, 0);
}

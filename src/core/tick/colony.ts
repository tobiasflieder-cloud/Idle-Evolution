// Zellverbund (Stufe 4): was die Zelltypen leisten. Leistung = Anzahl × Stufen-Faktor × Boni; läuft von selbst.
import { CAMP, CELL, CELL_ATP, CELL_BUFFER, CELL_TYPES, CELL_LEVEL, type CellTypeId } from '../data';
import type { GameState } from '../state';
import { cristaeMult, globinMult, respirationAtp } from './eukaryote';
import { effMult, geneMult, globalMult, structMult, transportPer } from './mults';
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
  if (!colonyOpen(s)) return 0;
  // Signal- und Wanderzellen werden bei ATP-Mangel langsamer (die übrigen Typen rechnet der Tick)
  const atp = id === 'signal' || id === 'wander' ? s.live?.sinkEff?.zellen ?? 1 : 1;
  return s.run.cells[id].n * CELL[id].per * cellFactor(s, id) * atp * (id === 'speicher' ? habitatMult(s, 'speicher') : 1);
}
/** Energiezellen: ATP/s aus eigenem Zucker, ganz veratmet (vor den Boni auf das ATP-Angebot) */
export function cellAtp(s: GameState, food: number): number {
  const w = cellWork(s, 'energie');
  return w > 0 ? w * transportPer(s) * food * respirationAtp(s) : 0;
}
/** ATP-Bedarf aller Zellen des Verbunds (ATP/s); Energiezellen versorgen sich selbst */
export function cellDemand(s: GameState, food: number): number {
  if (!colonyOpen(s)) return 0;
  // Was die Generation selbst ausgebaut hat; Gene, Genom und Symbionten wirken auf Angebot und Bedarf gleich
  const run = effMult(s, 'membran') * structMult(s, 'membran', 'uptake') * cristaeMult(s) * globinMult(s) * food;
  const y = transportPer(s) * food * respirationAtp(s);
  return CELL_ATP.need * y * Math.pow(Math.max(CELL_ATP.min, run) / CELL_ATP.ref, CELL_ATP.pow - 1) * CELL_TYPES.reduce((a, c) => a + c.atp * s.run.cells[c.id].n * cellFactor(s, c.id), 0);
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

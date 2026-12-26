// Evolutionsstufe und Preis-Maßstab
import { STAGE2, STAGE3, STAGE4, type Stage } from '../data';
import type { GameState } from '../state';

// ---------- Stufe ----------

export function stageOf(s: GameState): Stage {
  return s.prestige.stage ?? 1;
}

/** Preis-Maßstab der Stufe (Stufe 1 = 1): Stufe 2 fühlt sich wie ein frischer Start an */
export function scaleOf(s: GameState, res: 'bio' | 'prot' | 'enz' | 'meta' | 'upProt'): number {
  const st = stageOf(s);
  return st === 4 ? STAGE4.scale[res] : st === 3 ? STAGE3.scale[res] : st === 2 ? STAGE2.scale[res] : 1;
}

/** Kämpfer: Jägerzellen, im Zellverbund die Schutzzellen */
export const fighters = (s: GameState): number => (stageOf(s) === 4 ? s.run.cells.schutz.n : s.run.creatures);
/** Wie die Kämpfer der Stufe heißen (Einzahl) */
export const fighterName = (stage: number): string => (stage === 4 ? 'Schutzzelle' : 'Jägerzelle');

/** Eukaryotische Stufe (ab Proto-Eukaryot): Lipide, Golgi, Fettsäure-Transporter */
export function eukStage(s: GameState): boolean {
  return stageOf(s) >= 2;
}

// Punkt 298.4 (v0.77.0): Die Stufe steht als Marke „82 / 100“ bis zum nächsten Ziel (Meilenstein, Knick oder Ende),
// dazu ein kleiner Balken und klein das Ziel („nächster ×1,2 bei 100“).
import { TRAIT_BLOCK } from '../core/data';
import { SYNTH_UP, SYNTH_MS, nextMilestone, type SynthUpId } from '../core/synth';
import { fmtFactor } from '../core/num';

export interface Goal { lvl: number; /** voriges Ziel */ from: number; /** nächstes Ziel, null = keins mehr */ to: number | null; text: string }

/** Marke „82 / 100“, ohne Ziel nur „82“ */
export const goalMark = (g: Goal): string => (g.to === null ? `${g.lvl}` : `${g.lvl} / ${g.to}`);
export const goalFrac = (g: Goal): number => (g.to === null || g.to <= g.from ? 1 : Math.max(0, Math.min(1, (g.lvl - g.from) / (g.to - g.from))));

/** Merkmale und Kampf-Enzyme: alle 10 Stufen ein Sprung */
export function blockGoal(lvl: number): Goal {
  const from = Math.floor(lvl / TRAIT_BLOCK.size) * TRAIT_BLOCK.size, to = from + TRAIT_BLOCK.size;
  return { lvl, from, to, text: `${fmtFactor(TRAIT_BLOCK.mult)} bei ${to}` };
}

/** Upgrades mit Knickstufe: bis dahin volle Wirkung, danach kein Ziel mehr */
export function knickGoal(lvl: number, knick?: number, max?: number): Goal {
  if (knick !== undefined && lvl < knick) return { lvl, from: 0, to: knick, text: `ab ${knick} schwächer` };
  if (max !== undefined && lvl < max) return { lvl, from: 0, to: max, text: `voll bei ${max}` };
  return { lvl, from: 0, to: null, text: '' };
}

/** Labor: alle 25 Stufen ein Sprung, sonst Knick oder letzte Stufe */
export function labGoal(id: SynthUpId, lvl: number): Goal {
  const u = SYNTH_UP[id], ms = nextMilestone(id, lvl);
  if (ms !== null) return { lvl, from: ms - SYNTH_MS, to: ms, text: `${fmtFactor(u.ms ?? 1)} bei ${ms}` };
  return knickGoal(lvl, u.knee, u.max);
}

// Fester Kopf des Kampf-Reiters (Punkt 291, v0.76.0): „Du gegen Welle n“ mit Ergebnis, Prognose und wartendem Boss.
// Verglichen wird immer mit der aktuellen Welle; der Boss steht als eigene Zeile darunter.
import { battleForecast, creatureStats, fighters, squadStrength, waveOf, waveStrengthFor } from '../core/tick';
import type { GameState } from '../core/state';
import { fmtTimes } from '../core/num';

export interface FightHead {
  wave: number;
  ours: number;
  theirs: number;
  /** Ergebnis in Worten und wievielmal so stark die stärkere Seite ist */
  verdict: string;
  times: string;
  win: boolean;
  /** Prognose für die aktuelle Welle (null ohne Jägerzellen) */
  fc: { kill: number; hold: number; win: boolean } | null;
  boss: { wave: number; name: string; strength: number; stronger: boolean; times: string } | null;
}

/** Verhältnis der stärkeren zur schwächeren Seite, z. B. „×12,7“: unter 100 mit einer, nahe 1 mit zwei Nachkommastellen */
export function ratioText(a: number, b: number): string {
  const f = a > 0 && b > 0 ? Math.max(a, b) / Math.min(a, b) : 0;
  if (f <= 0) return '';
  if (f < 1.095) return '×' + f.toFixed(2).replace('.', ',');
  return f >= 9.95 && f < 99.95 ? '×' + f.toFixed(1).replace('.', ',') : fmtTimes(f);
}

export function verdictOf(ours: number, theirs: number): string {
  return ours >= theirs * 1.15 ? 'Sieg sicher' : ours >= theirs ? 'knapper Sieg' : ours >= theirs * 0.85 ? 'sehr knapp' : 'zu schwach';
}

/** `energy`: Anteil der Schlagkraft bei ATP-Mangel (1 = voll) */
export function fightHead(s: GameState, energy = 1): FightHead {
  const b = s.run.battle;
  const n = fighters(s);
  const cs = creatureStats(s);
  const ours = n > 0 ? squadStrength(s, { ...cs, dps: cs.dps * energy }, n) : 0;
  const theirs = waveStrengthFor(s, b.wave);
  const bs = b.bossWait ? waveStrengthFor(s, b.bossWait) : 0;
  return {
    wave: b.wave, ours, theirs,
    verdict: n > 0 ? verdictOf(ours, theirs) : '',
    times: ratioText(ours, theirs),
    win: ours >= theirs,
    fc: n > 0 ? battleForecast(s, b.wave, energy) : null,
    boss: b.bossWait ? { wave: b.bossWait, name: waveOf(s, b.bossWait).name, strength: bs, stronger: bs > ours, times: ratioText(ours, bs) } : null,
  };
}

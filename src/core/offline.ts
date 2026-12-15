import { D, type Num } from './num';
import { tick } from './tick';
import { offlineCapHours, autoBuy } from './actions';
import type { GameState } from './state';

export interface OfflineReport {
  seconds: number; // simulierte Zeit
  away: number; // tatsächliche Abwesenheit
  biomass: Num;
  proteins: Num;
  wins: number;
  losses: number;
  newHighest: number;
  /** Replikationszyklen, die offline abgeschlossen wurden (Nummern) */
  cycles: number[];
}

const MAX_STEPS = 6000;

/** Spielt die verpasste Zeit in groben Schritten nach. */
export function simulateOffline(s: GameState, awaySec: number): OfflineReport | null {
  // Timer (v0.39.0): die ganze Abwesenheit zählt zur Laufzeit, auch über die Offline-Obergrenze hinaus
  s.run.away = (s.run.away ?? 0) + Math.max(0, awaySec);
  if (awaySec < 10) return null;
  const capped = Math.min(awaySec, offlineCapHours(s) * 3600);
  const dt = Math.max(0.5, capped / MAX_STEPS);
  const b0 = s.run.biomass;
  const p0 = s.run.proteins;
  const h0 = s.run.highestWave;
  let wins = 0;
  let losses = 0;
  const cycles: number[] = [];
  let t = 0;
  while (t < capped) {
    const step = Math.min(dt, capped - t);
    for (const e of tick(s, step)) {
      if (e.type === 'win') wins++;
      else if (e.type === 'loss') losses++;
      else if (e.type === 'cycle') cycles.push(e.n);
    }
    autoBuy(s, step);
    t += step;
  }
  return {
    seconds: capped,
    away: awaySec,
    biomass: D(s.run.biomass.sub(b0).max(0)),
    proteins: D(s.run.proteins.sub(p0).max(0)),
    wins,
    losses,
    newHighest: s.run.highestWave > h0 ? s.run.highestWave : 0,
    cycles,
  };
}

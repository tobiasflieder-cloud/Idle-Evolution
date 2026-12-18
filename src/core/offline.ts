import { D, type Num } from './num';
import { tick } from './tick';
import { offlineCapHours, autoBuy, newAutoStats, autoLabel } from './actions';
import type { GameState } from './state';

export interface OfflineReport {
  seconds: number; // simulierte Zeit
  away: number; // tatsächliche Abwesenheit
  /** Gebildet (Endstand − Anfang + automatisch ausgegeben, Punkt 207) */
  biomass: Num;
  proteins: Num;
  enzymes: Num;
  /** Davon automatisch ausgegeben */
  spent: { biomass: Num; proteins: Num; enzymes: Num };
  /** Auto-Käufe je Eintrag (Name, Stufen), meiste zuerst */
  bought: { name: string; n: number }[];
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
  const e0 = s.run.enzStock ?? D(0);
  const st = newAutoStats();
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
    autoBuy(s, step, st);
    t += step;
  }
  return {
    seconds: capped,
    away: awaySec,
    biomass: D(s.run.biomass.sub(b0).add(st.spent.biomasse).max(0)),
    proteins: D(s.run.proteins.sub(p0).add(st.spent.protein).max(0)),
    enzymes: D((s.run.enzStock ?? D(0)).sub(e0).add(st.spent.enzym).max(0)),
    spent: { biomass: st.spent.biomasse, proteins: st.spent.protein, enzymes: st.spent.enzym },
    bought: Object.entries(st.bought).map(([k, n]) => ({ name: autoLabel(s, k), n })).sort((a, b) => b.n - a.n),
    wins,
    losses,
    newHighest: s.run.highestWave > h0 ? s.run.highestWave : 0,
    cycles,
  };
}

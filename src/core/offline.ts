import { D, type Num } from './num';
import { tick } from './tick';
import { offlineCapHours, autoBuy, newAutoStats, autoLabel } from './actions';
import type { GameState } from './state';
import { synthOpen, slotCount, recipeCost, recipeOpen, expMult, expPer, RECIPES, type CofactorId } from './synth';

/** Punkt 226: Labor während der Abwesenheit */
export interface LabReport {
  /** hergestellte Cofaktoren je Weg, mit Zahl der fertigen Aufträge */
  made: { id: CofactorId; n: number; orders: number }[];
  /** Wege, deren Ertrag durch Erfahrung spürbar (mind. 1 Prozentpunkt) gestiegen ist */
  exp: { id: CofactorId; from: number; to: number }[];
  /** freie Plätze jetzt, mit Grund */
  free: { slot: number; why: string }[];
}

/** Bilanz des Labors zwischen zwei Ständen (Cofaktoren und Erfahrung vorher) */
export function labReport(s: GameState, cof0: Record<CofactorId, number>, exp0: Record<CofactorId, number>): LabReport | null {
  if (!synthOpen(s)) return null;
  const sy = s.run.synth;
  const made: LabReport['made'] = [];
  const exp: LabReport['exp'] = [];
  for (const r of RECIPES) {
    const orders = (sy.exp[r.id] ?? 0) - (exp0[r.id] ?? 0);
    if (orders <= 0) continue;
    made.push({ id: r.id, n: Math.round((sy.cof[r.id] - (cof0[r.id] ?? 0)) * 100) / 100, orders });
    const now = expMult(s, r.id) - 1;
    const before = expPer(r.id) * (exp0[r.id] ?? 0);
    if (now - before >= 0.01) exp.push({ id: r.id, from: before, to: now });
  }
  const free: LabReport['free'] = [];
  for (let i = 0; i < slotCount(s); i++) {
    const sl = sy.slots[i];
    if (sl.order) continue;
    let why = 'kein Auftrag';
    if (sl.last && recipeOpen(s, sl.last)) {
      if (!recipeCost(s, sl.last).every((c) => c.ok)) why = 'Einsatz fehlt';
      else if (!(sy.up.auto > 0)) why = 'ohne Rückkopplung';
      else if (!sl.repeat) why = 'Wiederholen aus';
    }
    free.push({ slot: i + 1, why });
  }
  return { made: made.sort((a, b) => b.orders - a.orders), exp, free };
}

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
  /** Stufe 4: neue Fläche (µm²) und fertige Fruchtkörper */
  reach: number;
  fruits: number;
  /** Punkt 226: Labor (null ohne Labor) */
  lab: LabReport | null;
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
  const cof0 = { ...(s.run.synth?.cof ?? {}) } as Record<CofactorId, number>;
  const exp0 = { ...(s.run.synth?.exp ?? {}) } as Record<CofactorId, number>;
  const reach0 = s.run.reach;
  let fruits = 0;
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
      else if (e.type === 'fruit') fruits++;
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
    reach: s.run.reach - reach0,
    fruits,
    lab: labReport(s, cof0, exp0),
  };
}

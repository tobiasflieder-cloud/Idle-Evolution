// Replikationszyklen (Punkt 194, v0.42.0): Die DNA beim Generationswechsel wächst in sichtbaren Schritten.
// Ein Zyklus ist abgeschlossen, wenn alle drei Bedingungen erfüllt sind: Höchststand der Biomasse (verdoppelt sich
// je Zyklus), Zeit seit dem vorigen Zyklus (steigt je Zyklus) und Nukleotide (steigen je Zyklus, werden verbraucht).
import { D, type Num } from './num';
import { CYCLE } from './data';
import type { GameState } from './state';
import { scaleOf } from './tick';

export interface CycleNeed {
  /** Höchststand der Biomasse (pg) */
  bio: Num;
  /** Sekunden seit dem vorigen Zyklus (bzw. seit Beginn der Generation) */
  time: number;
  /** Nukleotide, die beim Abschluss verbraucht werden */
  nuc: Num;
}

/**
 * Maßstab der Biomasse-Schwelle: Preis-Maßstab der Stufe. Bewusst ohne Genom-Bonus: Spätere Generationen erreichen
 * mehr Biomasse und damit mehr Zyklen (wie früher höhere Wellen); dann bremst die Zeit-Bedingung.
 */
export function cycleBioScale(s: GameState): number {
  return scaleOf(s, 'bio');
}

/** Bedingungen für Zyklus Nummer n + 1 (n = bereits abgeschlossene Zyklen) */
/**
 * Wartezeit von Zyklus n (ab 0, also Zyklus Nummer n + 1). Feedback 196 (v0.44.0): bis Zyklus `slowFrom − 1` (16)
 * +32 % je Zyklus, ab Zyklus `slowFrom` (17) nur noch `timeRatioLate` (+10 %) je Zyklus.
 */
export function cycleTime(n: number): number {
  const k = CYCLE.slowFrom - 2; // n des letzten Zyklus mit dem steilen Anstieg
  return CYCLE.time * Math.pow(CYCLE.timeRatio, Math.min(n, k)) * Math.pow(CYCLE.timeRatioLate, Math.max(0, n - k));
}

export function cycleNeed(s: GameState, n = s.run.cycles ?? 0): CycleNeed {
  const bio = D(CYCLE.bio * cycleBioScale(s)).mul(D(2).pow(n));
  return {
    bio,
    time: cycleTime(n),
    nuc: n < CYCLE.nucFrom ? D(0) : bio.mul(CYCLE.nucPerBio).floor(),
  };
}

export interface CycleStatus {
  /** abgeschlossene Zyklen */
  done: number;
  need: CycleNeed;
  /** Fortschritt je Bedingung (0–1) */
  bio: number;
  time: number;
  nuc: number;
  /** verbleibende Sekunden bis zur Zeit-Bedingung */
  wait: number;
  /** zuletzt noch offene Bedingung(en) */
  open: ('bio' | 'time' | 'nuc')[];
}

export function cycleStatus(s: GameState): CycleStatus {
  const r = s.run;
  const need = cycleNeed(s);
  const since = r.time - (r.cycleAt ?? 0);
  const frac = (a: Num, b: Num) => (b.lte(0) ? 1 : Math.min(1, a.div(b).toNumber()));
  const bio = frac(r.maxBiomass, need.bio);
  const time = need.time <= 0 ? 1 : Math.min(1, since / need.time);
  const nuc = frac(r.nucleotides, need.nuc);
  const open: CycleStatus['open'] = [];
  if (bio < 1) open.push('bio');
  if (time < 1) open.push('time');
  if (nuc < 1) open.push('nuc');
  return { done: r.cycles ?? 0, need, bio, time, nuc, wait: Math.max(0, need.time - since), open };
}

/**
 * Im Tick: Zyklus abschließen, sobald alle Bedingungen erfüllt sind (Nukleotide werden verbraucht).
 * Gibt die Nummern der in diesem Schritt abgeschlossenen Zyklen zurück (höchstens einer je Schritt, weil die Zeit
 * nach jedem Abschluss neu zählt).
 */
export function cycleStep(s: GameState): number[] {
  const r = s.run;
  const need = cycleNeed(s);
  if (r.time - (r.cycleAt ?? 0) < need.time || r.maxBiomass.lt(need.bio) || r.nucleotides.lt(need.nuc)) return [];
  r.nucleotides = r.nucleotides.sub(need.nuc);
  r.cycles = (r.cycles ?? 0) + 1;
  r.cycleAt = r.time;
  return [r.cycles];
}

/** DNA-Faktor der Zyklen (addiert; ab CYCLE.dnaKnee flacher, Punkt 214) */
export function cycleDnaMult(n: number): number {
  const k = CYCLE.dnaKnee;
  return 1 + CYCLE.dnaPer * Math.min(n, k) + CYCLE.dnaPerLate * Math.max(0, n - k);
}

/** Zuwachs des nächsten Zyklus (Zyklus n + 1) */
export function cycleDnaStep(n: number): number {
  return n < CYCLE.dnaKnee ? CYCLE.dnaPer : CYCLE.dnaPerLate;
}

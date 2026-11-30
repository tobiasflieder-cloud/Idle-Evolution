// Dünner Wrapper um break_infinity.js. Der Rest des Codes importiert nur von hier,
// damit die Bibliothek später austauschbar bleibt.
import Decimal from 'break_infinity.js';

export type Num = Decimal;
export type NumLike = Decimal | number | string;

export const D = (x: NumLike): Num => new Decimal(x);
export const ZERO = (): Num => new Decimal(0);

export const isNum = (x: unknown): x is Num => x instanceof Decimal;

/** Kosten von `n` Käufen ab `owned` bei geometrischer Preissteigerung. */
export function costSeries(base: number, ratio: number, owned: number, n: number): Num {
  if (n <= 0) return ZERO();
  return Decimal.sumGeometricSeries(n, base, ratio, owned);
}

/** Wie viele Käufe sind mit `budget` möglich? */
export function affordable(budget: Num, base: number, ratio: number, owned: number): number {
  const n = Decimal.affordGeometricSeries(budget, base, ratio, owned).toNumber();
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

// ---------- Formatierung (deutsch) ----------

const SUFFIXES = ['', 'Tsd.', 'Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.'];

function fmtSmall(x: number, digits: number): string {
  return x.toLocaleString('de-DE', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

/** Allgemeine Zahl: 12,3 · 4.512 · 1,23 Mio. · 4,56e21 */
export function fmt(xIn: NumLike, digits = 2): string {
  const x = D(xIn);
  if (x.lt(0)) return '−' + fmt(x.neg(), digits);
  if (x.lt(1e4)) {
    const v = x.toNumber();
    const d = v >= 100 ? 0 : v >= 10 ? Math.min(1, digits) : digits;
    return fmtSmall(v, d);
  }
  const e = x.exponent;
  const tier = Math.floor(e / 3);
  if (tier < SUFFIXES.length) {
    const v = x.div(D(10).pow(tier * 3)).toNumber();
    return `${fmtSmall(v, v >= 100 ? 1 : 2)} ${SUFFIXES[tier]}`;
  }
  return `${fmtSmall(x.mantissa, 2)}e${e}`;
}

export const fmtInt = (x: NumLike): string => fmt(D(x).floor(), 0);

const MASS_UNITS: [number, string][] = [
  [27, 'Gt'], [24, 'Mt'], [21, 'kt'], [18, 't'], [15, 'kg'], [12, 'g'], [9, 'mg'], [6, 'µg'], [3, 'ng'], [0, 'pg'],
];

/** Masse in Pikogramm → passende Einheit (pg … Gt). */
export function fmtMass(pgIn: NumLike): string {
  const pg = D(pgIn);
  if (pg.lte(0)) return '0 pg';
  const e = pg.exponent;
  for (const [exp, unit] of MASS_UNITS) {
    if (e >= exp) {
      const v = pg.div(D(10).pow(exp));
      if (exp === 27 && v.gte(1e4)) return `${fmt(v)} Gt`;
      const n = v.toNumber();
      return `${fmtSmall(n, n >= 100 ? 0 : n >= 10 ? 1 : 2)} ${unit}`;
    }
  }
  return `${fmtSmall(pg.toNumber(), 3)} pg`;
}

export function fmtTime(sec: number): string {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min ${s} s`;
  return `${s} s`;
}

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

/** Kürzel bis T (Tera, 1e12); ab 1e15 e-Schreibweise (Feedback 116) */
const SUFFIXES = ['', 'k', 'M', 'G', 'T'];

function fmtSmall(x: number, digits: number): string {
  return x.toLocaleString('de-DE', { maximumFractionDigits: digits, minimumFractionDigits: 0, useGrouping: false });
}

/** Ziffern nach dem Komma je nach Größe (3 gültige Stellen) */
const smartDigits = (v: number, max: number) => Math.min(max, v >= 100 ? 0 : v >= 10 ? 1 : 2);

/** Allgemeine Zahl: 12,3 · 4,51 k · 1,23 M · 7,8 G · 3,2 T · 4,56e21 (Komma als Dezimaltrennzeichen) */
export function fmt(xIn: NumLike, digits = 2): string {
  const x = D(xIn);
  if (x.lt(0)) return '−' + fmt(x.neg(), digits);
  const v0 = x.toNumber();
  if (x.lt(1e3) && Number(v0.toFixed(smartDigits(v0, digits))) < 1000) {
    return fmtSmall(v0, smartDigits(v0, digits));
  }
  const e = x.exponent;
  let tier = Math.floor(e / 3);
  if (tier < SUFFIXES.length) {
    let v = x.div(D(10).pow(tier * 3)).toNumber();
    // Rundung auf 1.000 → nächste Stufe (z. B. 999,96 k → 1 M)
    if (Number(v.toFixed(smartDigits(v, 2))) >= 1000) { tier += 1; v /= 1000; }
    if (tier < SUFFIXES.length) return `${fmtSmall(v, smartDigits(v, 2))} ${SUFFIXES[tier]}`;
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
  for (const [i, [exp, unit]] of MASS_UNITS.entries()) {
    if (e >= exp) {
      const v = pg.div(D(10).pow(exp));
      if (exp === 27 && v.gte(1e4)) return `${fmt(v)} Gt`;
      const n = v.toNumber();
      // Rundung auf 1000 → nächste Einheit (999,7 pg → 1 ng), wie bei `fmt`
      if (i > 0 && n >= 999.5) return `1 ${MASS_UNITS[i - 1][1]}`;
      return `${fmtSmall(n, n >= 100 ? 0 : n >= 10 ? 1 : 2)} ${unit}`;
    }
  }
  return `${fmtSmall(pg.toNumber(), 3)} pg`;
}

/**
 * Punkt 287 (v0.74.0): kürzeste Schreibweise für enge Stellen (Preise in der Upgrade-Tabelle): höchstens zwei Ziffern
 * oder die ganze Zahl vor dem Komma. „1,23 k“ → „1,2 k“, „45,6 M“ → „46 M“, „4,56e21“ → „4,6e21“.
 */
export function compact(text: string): string {
  const m = /^(\d+(?:,\d+)?)(.*)$/.exec(text);
  if (!m) return text;
  const v = Number(m[1].replace(',', '.'));
  const n = v >= 9.95 ? Math.round(v) : Math.round(v * 10) / 10;
  return (v > 0 && n === 0 ? m[1] : String(n).replace('.', ',')) + m[2];
}

/** Punkt 287: Wievielmal so stark? „×1,3“, „×45“, „×3.000“, ab einer Million mit Kürzel */
export function fmtTimes(x: number): string {
  if (!Number.isFinite(x)) return '×∞';
  if (x >= 999500) return '×' + compact(fmt(x));
  if (x < 9.95) return '×' + fmtSmall(x, 1);
  const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 1));
  return '×' + (Math.round(x / p) * p).toLocaleString('de-DE', { useGrouping: true, maximumFractionDigits: 0 });
}

const AREA_UNITS: [number, string][] = [[1e18, 'km²'], [1e12, 'm²'], [1e10, 'dm²'], [1e8, 'cm²'], [1e6, 'mm²']];
/** Fläche in µm² → passende Einheit (µm² … km²), drei gültige Stellen; unter 0,01 mm² in µm² */
export function fmtArea(um2: number): string {
  if (!(um2 > 0)) return '0 µm²';
  const dig = (v: number) => (v >= 99.95 ? 0 : v >= 9.995 ? 1 : 2);
  if (um2 < 9999.5) return `${fmtSmall(um2, dig(um2))} µm²`;
  if (um2 >= 9.995e23) return `${fmt(um2 / 1e18)} km²`;
  for (const [u, name] of AREA_UNITS) if (um2 >= u * 0.99995) return `${fmtSmall(um2 / u, dig(um2 / u))} ${name}`;
  return `${fmtSmall(um2 / 1e6, 2)} mm²`;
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

/** Uhr für den Timer: „5:07:03“, ab einem Tag „2 d 5:07:03“ */
export function fmtClock(sec: number): string {
  sec = Math.max(0, Math.floor(sec));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const two = (x: number) => String(x).padStart(2, '0');
  return `${d > 0 ? `${d} d ` : ''}${h}:${two(m)}:${two(s)}`;
}

/**
 * Einheitliche Schreibweise für Boni und Abzüge (Feedback 85): immer als Faktor, höchstens 2 Nachkommastellen,
 * Komma als Dezimaltrennzeichen. Beispiele: 1.02 → „×1,02“, 0.85 → „×0,85“, 2 → „×2“.
 * Zentral an einer Stelle, damit die Schreibweise später leicht geändert werden kann.
 */
export function fmtFactor(x: number): string {
  if (x >= 1000) return '×' + fmt(x);
  return '×' + x.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

/** Verhältnis „9 : 1“ bzw. „6,3 : 1“ (Aminosäuren je Protein, Feedback 169) */
export function fmtRatio(x: number): string {
  return `${x >= 10 ? Math.round(x) : String(Math.round(x * 10) / 10).replace('.', ',')} : 1`;
}

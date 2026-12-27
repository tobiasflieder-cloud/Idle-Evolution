// v0.74.0: Aminosäure-Mangel im Eukaryoten (286), kurze Preise und Stärke-Verhältnis (287)
import { describe, expect, it } from 'vitest';
import { STAGE3 } from '../data';
import { affordCount, AUTO, autoBadgeOf, autoBuy, autoKey, buyAffordable, buyPath, riboEffIdle, setAuto } from '../actions';
import { energyBudget, tick } from '../tick';
import { compact, D, fmt, fmtMass, fmtTimes } from '../num';
import { newGame, type GameState } from '../state';

/** Eukaryot mit Ras/MAPK (Auto für den Ertrag) und einstellbarem Ribosomen-Ertrag */
function euk(riboEff: number, trpL = 0): GameState {
  const s = newGame(0);
  s.prestige.stage = 3;
  s.prestige.generation = 20;
  s.prestige.genes = { ...s.prestige.genes, mito: 1, mapk: 1, trpL } as GameState['prestige']['genes'];
  s.run.proteins = D('1e40');
  s.run.biomass = s.run.maxBiomass = D('1e20');
  for (const id of ['zytoplasma', 'membran', 'ribosom'] as const) s.run.structures[id].count = 60;
  s.run.structures.membran.eff = 40;
  s.run.structures.ribosom.eff = riboEff;
  for (let i = 0; i < 5; i++) tick(s, 0.1);
  return s;
}

describe('286: Aminosäure-Mangel', () => {
  it('Ribosomen-Ertrag lohnt erst mit genug Aminosäuren', () => {
    const lack = euk(8), rich = euk(0);
    rich.live.aminoProd = 2 * rich.live.riboMax;
    expect(lack.live.riboLimit).toBe('amino');
    expect(riboEffIdle(lack)).toBe(true);
    expect(riboEffIdle(rich)).toBe(false);
    rich.live.aminoImport = 0;
    rich.live.aminoProd = 0.99 * AUTO.riboReserve * rich.live.riboMax;
    expect(riboEffIdle(rich)).toBe(true);
  });
  it('solange trpL die Bildung nachzieht, lohnt die Stufe', () => {
    const s = euk(8, 6);
    s.live.aminoAtt = 5;
    expect(riboEffIdle(s)).toBe(false);
    s.live.aminoAtt = 13;
    expect(riboEffIdle(s)).toBe(true);
  });
  it('Auto-Kauf pausiert ihn bei Mangel und kauft die anderen Pfade weiter', () => {
    const s = euk(8);
    for (const id of ['ribosom', 'membran'] as const) setAuto(s, autoKey.eff(id), true);
    const r0 = s.run.structures.ribosom.eff, m0 = s.run.structures.membran.eff;
    autoBuy(s, AUTO.every);
    expect(s.run.structures.ribosom.eff).toBe(r0);
    expect(s.run.structures.membran.eff).toBe(m0 + 1);
    expect(autoBadgeOf(s, 'eff:ribosom')).toEqual({ on: true, paused: true });
    s.live.aminoProd = 10 * s.live.riboMax;
    s.live.riboLimit = 'none';
    autoBuy(s, AUTO.every);
    expect(s.run.structures.ribosom.eff).toBe(r0 + 1);
  });
  it('„Alle bezahlbaren +1“ lässt ihn aus, einzeln bleibt er kaufbar', () => {
    const s = euk(8);
    const r0 = s.run.structures.ribosom.eff, n = affordCount(s, ['eff']);
    expect(buyAffordable(s, ['eff'])).toBe(n);
    expect(s.run.structures.ribosom.eff).toBe(r0);
    expect(buyPath(s, 'ribosom', 'eff', 1)).toBe(true);
  });
  it('Autophagie: ab dem Eukaryoten mehr Aminosäuren, Proteine folgen weiter Ribosomen und Aminosäuren', () => {
    const s = euk(8);
    const pot = energyBudget(s, 1).aminoPot;
    s.prestige.stage = 2;
    const b2 = energyBudget(s, 1);
    expect(pot / b2.aminoPot).toBeCloseTo(STAGE3.amino, 6);
    expect(STAGE3.amino).toBeGreaterThan(1);
    expect(STAGE3.amino).toBeLessThanOrEqual(1.5); // moderat
    const rate = (e: number, z: number, zEff = 0) => { const x = euk(e); x.run.structures.zytoplasma.count = z; x.run.structures.zytoplasma.eff = zEff; x.run.amino = D(0); for (let i = 0; i < 50; i++) tick(x, 0.1); return x.live.proteinRate; };
    expect(rate(8, 90)).toBeGreaterThan(1.4 * rate(8, 60)); // Mangel: mehr Aminosäuren helfen
    expect(rate(1, 60, 25)).toBeGreaterThan(1.3 * rate(0, 60, 25)); // genug Aminosäuren: mehr Ribosomen-Leistung hilft
  });
});

describe('287: kurze Preise und Verhältnis der Kampfkraft', () => {
  it('höchstens zwei Ziffern oder die ganze Zahl', () => {
    expect(compact(fmt(1234))).toBe('1,2 k');
    expect(compact(fmt(45.6e6))).toBe('46 M');
    expect(compact(fmt(123e9))).toBe('123 G');
    expect(compact(fmt('4.56e21'))).toBe('4,6e21');
    expect(compact(fmtMass(3.04e15))).toBe('3 kg');
    expect(compact(fmt(9.97))).toBe('10');
  });
  it('Verhältnis mit Tausenderpunkt, sehr große kurz', () => {
    expect(fmtTimes(1.26)).toBe('×1,3');
    expect(fmtTimes(45.4)).toBe('×45');
    expect(fmtTimes(3021)).toBe('×3.000');
    expect(fmtTimes(2.6e25 / 8.6e18)).toBe('×3 M');
    expect(fmtTimes(Infinity)).toBe('×∞');
  });
});

// v0.51.0 (Punkt 214): DNA ohne Rekord-Dämpfung; abflachende Grundkurve und flachere DNA-Faktoren
import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { D } from '../num';
import { dnaBaseOf, dnaBreakdown, dnaBoostMult, dnaBoostStep, dnaNextCycle } from '../actions';
import { cycleDnaMult, cycleDnaStep } from '../cycles';
import { DNA_BOOST, PRESTIGE } from '../data';
import * as DATA from '../data';

function bigCell(bio: number) {
  const s = newGame(0);
  s.run.maxBiomass = D(bio);
  s.run.biomass = D(bio);
  s.run.cycles = 16;
  s.run.dnaBoost.polymerase = 14;
  s.run.dnaBoost.replikation = 12;
  s.run.structures.nukleoid.count = 5;
  s.prestige.genes.dnaE = 3;
  s.prestige.genes.gyrA = 4;
  s.prestige.dnaRecord = 1; // alter Rekord weit unter der Ausbeute: früher stark gedämpft
  return s;
}

describe('v0.51.0: keine Rekord-Dämpfung (Punkt 214)', () => {
  it('kein Faktor „Über dem Rekord“, keine Dämpfung im Code', () => {
    const b = dnaBreakdown(bigCell(3e15));
    expect(b.factors.some((f) => f.id === 'rekord' || f.label.includes('Rekord'))).toBe(false);
    expect('DNA_DAMP' in DATA).toBe(false);
    expect(b.total).toBe(Math.floor(b.raw));
  });

  it('alle Faktoren der Aufschlüsselung sind mindestens 1', () => {
    for (const bio of [3e6, 3e9, 3e12, 3e15, 3e20]) {
      const b = dnaBreakdown(bigCell(bio));
      for (const f of b.factors) expect(f.value, `${f.id} bei ${bio}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('der Rekord ändert die Ausbeute nicht mehr', () => {
    const a = bigCell(3e14);
    const b = bigCell(3e14);
    b.prestige.dnaRecord = 1e12;
    expect(dnaBreakdown(a).total).toBe(dnaBreakdown(b).total);
  });

  it('Vorschau des nächsten Zyklus ohne Dämpfung', () => {
    const s = bigCell(3e14);
    const n = dnaNextCycle(s);
    expect(n.next / n.now).toBeCloseTo(cycleDnaMult(17) / cycleDnaMult(16), 3);
  });
});

describe('v0.51.0: abflachende Grundkurve (Punkt 214)', () => {
  const m0 = PRESTIGE.minBiomass;
  it('bis zum Einsatzpunkt unverändert dnaBase × x^dnaExp (Stufe 1 ab der Schwelle, Stufe 2 und 3 ab dnaFlatFromEuk)', () => {
    expect(dnaBaseOf(D(m0 * PRESTIGE.dnaFlatFrom))).toBeCloseTo(PRESTIGE.dnaBase * Math.pow(PRESTIGE.dnaFlatFrom, PRESTIGE.dnaExp), 6);
    for (const x of [1, 10, PRESTIGE.dnaFlatFromEuk]) for (const st of [2, 3]) expect(dnaBaseOf(D(m0 * x), st)).toBeCloseTo(PRESTIGE.dnaBase * Math.pow(x, PRESTIGE.dnaExp), 6);
    // darüber kleiner als die alte Kurve
    expect(dnaBaseOf(D(m0 * 1e7))).toBeLessThan(PRESTIGE.dnaBase * Math.pow(1e7, PRESTIGE.dnaExp) * 0.5);
  });

  it('monoton steigend, stetig und abflachend (lokaler Exponent sinkt)', () => {
    for (const st of [1, 2, 3]) {
      let prev = 0;
      let prevExp = Infinity;
      for (let e = 0; e <= 30; e += 0.5) {
        const x = Math.pow(10, e);
        const b = dnaBaseOf(D(m0 * x), st);
        expect(b).toBeGreaterThan(prev);
        const exp = Math.log(dnaBaseOf(D(m0 * x * 1.01), st) / b) / Math.log(1.01);
        expect(exp).toBeLessThanOrEqual(prevExp + 1e-6);
        prev = b;
        prevExp = exp;
      }
    }
    // stetig am Einsatzpunkt
    const x0 = PRESTIGE.dnaFlatFromEuk;
    expect(dnaBaseOf(D(m0 * x0 * 1.0001), 2) / dnaBaseOf(D(m0 * x0), 2)).toBeCloseTo(1, 3);
    // wächst immer weiter (keine Obergrenze): ×1000 Biomasse bringt auch weit oben noch mehr als +20 %
    expect(dnaBaseOf(D(m0 * 1e30)) / dnaBaseOf(D(m0 * 1e27))).toBeGreaterThan(1.2);
  });

  it('DNA bei 3-facher Biomasse deutlich weniger als 3-fach', () => {
    for (const bio of [3e12, 3e15, 3e18]) {
      const r = dnaBreakdown(bigCell(bio * 3)).total / dnaBreakdown(bigCell(bio)).total;
      expect(r).toBeGreaterThan(1);
      expect(r).toBeLessThan(Math.pow(3, PRESTIGE.dnaExp)); // höchstens wie die alte Kurve (×1,44)
    }
    // weit oben: 3-fache Biomasse nur noch etwa +25 % oder weniger (alte Kurve +44 %)
    expect(dnaBreakdown(bigCell(9e18)).total / dnaBreakdown(bigCell(3e18)).total).toBeLessThan(1.25);
  });
});

describe('v0.51.0: Zyklen und DNA-Investitionen ab der Schwelle flacher (Punkt 214)', () => {
  it('Zyklen (seit Punkt 263): Zyklus n bringt +(10 + n) %, addiert, ohne Knick', () => {
    let sum = 1;
    expect(cycleDnaMult(0)).toBe(1);
    for (let n = 1; n <= 20; n++) {
      expect(cycleDnaStep(n - 1)).toBeCloseTo((10 + n) / 100, 9);
      sum += (10 + n) / 100;
      expect(cycleDnaMult(n)).toBeCloseTo(sum, 9);
    }
  });

  it('alle DNA-Investitionen: bis knee +add, danach +addLate', () => {
    for (const id of ['polymerase', 'replikation', 'membran', 'reparatur'] as const) {
      const d = DNA_BOOST[id];
      expect(dnaBoostMult(id, d.knee)).toBeCloseTo(1 + d.add * d.knee, 9);
      expect(dnaBoostMult(id, d.knee + 6)).toBeCloseTo(1 + d.add * d.knee + 6 * d.addLate, 9);
      expect(dnaBoostStep(id, d.knee - 1)).toBe(d.add);
      expect(dnaBoostStep(id, d.knee)).toBe(d.addLate);
    }
  });
});

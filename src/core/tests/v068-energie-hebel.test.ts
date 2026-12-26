import { describe, expect, it } from 'vitest';
import { ECO, ecoCostMult, ecoFactor, ecoMax, ENZ, META, META_VAL, STRUCT } from '../data';
import { bulkPlan, buyBulk, buyPath, quotePath, steep } from '../actions';
import { D } from '../num';
import { newGame, type GameState } from '../state';
import { atpPerUnit, cristaeMult, transportCap } from '../tick';

function rich(): GameState {
  const s = newGame(0);
  s.prestige.genes.relA = 1;
  s.run.enzymeEra = true;
  s.run.enzStock = D(1e40);
  s.run.proteins = D(1e40);
  for (const id of ['zytoplasma', 'membran', 'ribosom', 'geissel'] as const) { s.run.structures[id].count = 10; s.run.structures[id].eff = 5; }
  return s;
}

describe('v0.68.0: Energie-Hebel (Punkt 276)', () => {
  it('Faktoren: Affinität ×1,25, Bindeproteine ×1,2, Cristae ×1,5, Amylase ×1,25', () => {
    const s = rich();
    const cap = transportCap(s);
    s.run.structures.membran.eff += 1;
    expect(transportCap(s) / cap).toBeCloseTo(1.25);
    s.run.structures.membran.eff2 = 1;
    expect(transportCap(s) / cap).toBeCloseTo(1.25 * 1.2);
    const c = cristaeMult(s);
    s.run.meta.cristae = 1;
    expect(cristaeMult(s) / c).toBeCloseTo(1.5);
    expect(META.cristae.info).toContain('×1,5');
    expect(ENZ.amylase.lvl.mult).toBe(1.25);
  });

  it('Zuwachs je Kosten: Affinität, Bindeproteine, Cristae und Amylase liegen beieinander', () => {
    const w = (f: number, r: number) => Math.log(f) / Math.log(r);
    const m = STRUCT.membran;
    const all = [w(m.eff!.mult, m.eff!.ratioMito!), w(m.special!.mult, m.special!.ratio), w(META_VAL.cristae, META.cristae.ratio), w(ENZ.amylase.lvl.mult, ENZ.amylase.lvl.ratio)];
    for (const x of all) { expect(x).toBeGreaterThan(0.22); expect(x).toBeLessThan(0.3); }
  });

  it('Affinität: Preis je Stufe ×2,0, mit dem Mitochondrium ×2,2', () => {
    const s = rich();
    const cost = (n: number) => { s.run.structures.membran.eff = n; return quotePath(s, 'membran', 'eff', 1)!.cost.toNumber(); };
    expect(cost(6) / cost(5)).toBeCloseTo(steep(s, 2));
    s.prestige.genes.mito = 1;
    expect(cost(6) / cost(5)).toBeCloseTo(steep(s, 2.2));
  });
});

describe('v0.68.0: Sparsamkeit mit Knick (Punkt 278)', () => {
  it('bis Stufe 6 unverändert, danach ×0,95, nie unter ×0,15', () => {
    for (let n = 0; n <= 6; n++) expect(ecoFactor(n)).toBeCloseTo(Math.pow(0.85, n), 10);
    expect(ecoFactor(7) / ecoFactor(6)).toBeCloseTo(0.95);
    expect(ecoFactor(ecoMax())).toBe(ECO.min);
    expect(ecoFactor(ecoMax() - 1)).toBeGreaterThan(ECO.min); // die letzte Stufe bringt noch etwas
    expect(ecoFactor(500)).toBe(0.15);
  });

  it('Preis ab dem Knick steiler, bis Stufe 6 wie vorher', () => {
    expect(ecoCostMult(5)).toBe(1);
    expect(ecoCostMult(6)).toBeCloseTo(1.5);
    expect(ecoCostMult(8)).toBeCloseTo(1.5 ** 3);
    const s = rich();
    const cost = (n: number) => { s.run.structures.ribosom.eco = n; return quotePath(s, 'ribosom', 'eco', 1)!.cost.toNumber(); };
    expect(cost(5) / cost(4)).toBeCloseTo(2.4);
    expect(cost(7) / cost(6)).toBeCloseTo(2.4 * 1.5);
  });

  it('„Max“ kauft über den Knick bis zur Untergrenze, dann ist der Pfad voll', () => {
    const s = rich();
    const base = atpPerUnit(s, 'ribosom');
    expect(buyPath(s, 'ribosom', 'eco', 'max')).toBe(true);
    expect(s.run.structures.ribosom.eco).toBe(ecoMax());
    expect(atpPerUnit(s, 'ribosom') / base).toBeCloseTo(0.15);
    expect(quotePath(s, 'ribosom', 'eco', 1)!.n).toBe(0);
    expect(buyPath(s, 'ribosom', 'eco', 1)).toBe(false);
  });

  it('„Alle +1“: teure Stufen über dem Knick blockieren die billigen nicht', () => {
    const s = rich();
    s.run.structures.ribosom.eco = 15;
    s.run.enzStock = quotePath(s, 'zytoplasma', 'eco', 1)!.cost.add(quotePath(s, 'geissel', 'eco', 1)!.cost).mul(1.01);
    expect(bulkPlan(s, 'eco')).toMatchObject({ n: 2, ok: true });
    expect(buyBulk(s, 'eco')).toBe(2);
    expect(s.run.structures.ribosom.eco).toBe(15);
    s.run.enzStock = D(1e40);
    expect(buyBulk(s, 'eco')).toBe(3);
    expect(s.run.structures.ribosom.eco).toBe(16);
  });
});

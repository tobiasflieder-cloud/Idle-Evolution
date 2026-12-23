// v0.56.0: Ribosomen vor dem Labor (Punkt 229), Labor-Listen sortiert (Punkt 230), Kosten sichtbar (Punkt 231)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { tick, AMINO_RESERVE } from '../tick';
import { prestige } from '../actions';
import {
  RECIPE, RECIPES, SYNTH_UPS, startOrder, synthTick, recipeRank, upRank, upDone, sortByRank, recipeMissing, synthAminoDraw,
} from '../synth';

function proto(): GameState {
  const s = newGame(0);
  s.prestige.stage = 2;
  s.prestige.generation = 20;
  s.prestige.genes.cofaktor = 1;
  s.run.biomass = D(1e12);
  s.run.nucleotides = D(1e12);
  s.run.amino = D(1e12);
  s.run.lipids = D(1e12);
  return s;
}

describe('v0.56.0: Ribosomen zuerst (Punkt 229)', () => {
  /** neue Generation einer kleinen Proto-Zelle, wahlweise mit vier weiterlaufenden Labor-Aufträgen */
  function newGen(orders: boolean): GameState {
    const s = proto();
    s.run.synth.up.plaetze = 3;
    s.run.synth.up.auto = 1;
    s.run.synth.up.wegB6 = 1;
    s.run.synth.up.wegFolat = 1;
    if (orders) for (const [i, id] of (['coa', 'haem', 'folat', 'b6'] as const).entries()) {
      expect(startOrder(s, i, id)).toBe(true);
      s.run.synth.slots[i].repeat = true;
    }
    s.run.maxBiomass = D(1e30);
    s.run.biomass = D(1e30);
    prestige(s);
    s.run.structures.zytoplasma.count = 2;
    s.run.structures.ribosom.count = 60;
    return s;
  }

  it('neue Generation mit laufenden Labor-Aufträgen: Proteine ab dem ersten Tick', () => {
    const s = newGen(true);
    // Die Aufträge wollen viel mehr Aminosäuren, als die kleine Zelle bildet
    expect(synthAminoDraw(s)).toBeGreaterThan(10 * s.run.structures.zytoplasma.count);
    tick(s, 1);
    expect(s.live.proteinRate).toBeGreaterThan(0);
    expect(s.run.proteins.toNumber()).toBeGreaterThan(0);
    // Das Labor nimmt höchstens seine Reserve: Den Ribosomen bleiben mindestens 75 % (AMINO_RESERVE, Punkt 229).
    // Bis v0.61 bremste hier der ATP-Mangel die Ribosomen, darum blieb die Reserve unbenutzt und beide Werte waren gleich.
    const t = newGen(false);
    tick(t, 1);
    expect(t.live.atpDemand).toBeLessThanOrEqual(t.live.atpSupply);
    expect(s.live.aminoUse / t.live.aminoUse).toBeGreaterThanOrEqual(1 - AMINO_RESERVE - 1e-9);
    expect(s.live.synthAaFrac).toBeLessThan(1);
    expect(s.live.synthAa).toBeGreaterThan(0);
  });

  it('Labor-Aufträge laufen langsamer, wenn wenig übrig bleibt', () => {
    const s = proto();
    expect(startOrder(s, 0, 'coa')).toBe(true);
    const left = s.run.synth.slots[0].left;
    synthTick(s, 100, 0.25);
    expect(left - s.run.synth.slots[0].left).toBeCloseTo(25);
    // NAD⁺ braucht keine Aminosäuren und läuft immer mit vollem Tempo
    const t = proto();
    t.run.synth.up.plaetze = 1;
    startOrder(t, 0, 'nad');
    synthTick(t, RECIPE.nad.dur, 0);
    expect(t.run.synth.cof.nad).toBeGreaterThan(0);
  });
});

describe('v0.56.0: Labor-Listen (Punkt 230)', () => {
  it('bezahlbar zuerst, dann zu teuer, zuletzt gesperrt; Reihenfolge innerhalb fest', () => {
    const s = proto();
    s.run.nucleotides = D(0); // NAD⁺, FAD, CoA, Folat brauchen Nukleotide
    const order = sortByRank(RECIPES.map((r) => r.id), (id) => recipeRank(s, id));
    const ranks = order.map((id) => recipeRank(s, id));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    expect(recipeRank(s, 'haem')).toBe(0);
    expect(recipeRank(s, 'nad')).toBe(1);
    expect(recipeRank(s, 'biotin')).toBe(2);
    expect(order[0]).toBe('haem');
    expect(order.indexOf('nad')).toBeLessThan(order.indexOf('fad'));
  });

  it('Ausbauten: bezahlbar oben, Maximalstufe erledigt (ausgeblendet)', () => {
    const s = proto();
    s.run.synth.cof.nad = 100;
    s.run.synth.up.auto = 1;
    s.run.synth.up.wegB6 = 1;
    expect(upDone(s, 'auto')).toBe(true);
    expect(upDone(s, 'plaetze')).toBe(false);
    expect(upRank(s, 'auto')).toBe(3);
    expect(upRank(s, 'plaetze')).toBe(0);
    expect(upRank(s, 'tempo')).toBe(1); // kein FAD
    const order = sortByRank(SYNTH_UPS.map((u) => u.id), (id) => upRank(s, id));
    expect(order.slice(-2)).toEqual(['auto', 'wegB6']);
    expect(order.indexOf('plaetze')).toBeLessThan(order.indexOf('tempo'));
  });
});

describe('v0.56.0: Kosten sichtbar (Punkt 231)', () => {
  it('fehlende Menge je Ressource', () => {
    const s = proto();
    s.run.nucleotides = D(1e6);
    const m = recipeMissing(s, 'nad');
    expect(m.map((x) => x.res)).toEqual(['nukleotide']);
    expect(m[0].amount.toNumber()).toBeCloseTo(2.4e7 - 1e6);
    expect(recipeMissing(proto(), 'nad')).toEqual([]);
  });
});

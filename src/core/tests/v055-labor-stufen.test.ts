// v0.55.0: Labor dauerhaft (Punkt 227) und Labor im Willkommen-zurück (Punkt 226)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { prestige, evolve3 } from '../actions';
import { fromJSON, serialize, oldSynthMult, OLD_SYNTH_PER } from '../save';
import { simulateOffline } from '../offline';
import { GENE } from '../data';
import {
  RECIPE, startOrder, synthTick, buySynthUp, synthMult, upMultAt, isLong, nextMilestone, recipeYield, expMult, SYNTH_UP,
  SYNTH_MS, type SynthUpId,
} from '../synth';

function proto(stage: 2 | 3 = 2): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.prestige.generation = 20;
  s.prestige.genes.cofaktor = 1;
  s.run.biomass = D(1e12);
  s.run.nucleotides = D(1e12);
  s.run.amino = D(1e12);
  s.run.lipids = D(1e12);
  return s;
}

describe('v0.55.0: Labor bleibt dauerhaft', () => {
  it('über den Generationswechsel: Stufen, Vorräte, Erfahrung, Aufträge', () => {
    const s = proto();
    s.run.synth.cof.nad = 50;
    s.run.synth.exp.nad = 12;
    expect(buySynthUp(s, 'glykolyse')).toBe(true);
    expect(startOrder(s, 0, 'fad')).toBe(true);
    s.run.maxBiomass = D(1e30);
    s.run.biomass = D(1e30);
    expect(prestige(s)).toBeGreaterThan(0);
    expect(s.run.synth.up.glykolyse).toBe(1);
    expect(s.run.synth.exp.nad).toBe(12);
    expect(s.run.synth.slots[0].order).toBe('fad');
    expect(s.run.synth.cof.nad).toBe(48);
  });

  it('über den Stufenwechsel zum Eukaryoten', () => {
    const s = proto();
    s.run.synth.up.tempo = 30;
    s.run.synth.cof.haem = 7;
    s.run.synth.exp.coa = 5;
    evolve3(s);
    expect(s.prestige.stage).toBe(3);
    expect(s.run.synth.up.tempo).toBe(30);
    expect(s.run.synth.cof.haem).toBe(7);
    expect(s.run.synth.exp.coa).toBe(5);
  });
});

describe('v0.55.0: ~100 Stufen mit Meilensteinen', () => {
  it('Ertrag-Upgrades reichen bis Stufe 100, mit Gen bis 200 (Punkt 302)', () => {
    for (const id of ['tempo', 'ertrag', 'glykolyse', 'ero1', 'acetyl', 'cytochrom', 'carboxylase', 'transaminase', 'purin', 'methyl'] as SynthUpId[]) {
      expect(isLong(id)).toBe(true);
    }
  });

  it('Sprung bei 25/50/75/100', () => {
    const ms = SYNTH_UP.glykolyse.ms ?? 1;
    expect(ms).toBeGreaterThan(1);
    for (const n of [25, 50, 75, 100]) {
      const before = upMultAt('glykolyse', n - 1);
      const at = upMultAt('glykolyse', n);
      // normaler Schritt: +2 %-Punkte linear; am Meilenstein zusätzlich ×ms
      expect(at / before).toBeGreaterThan(ms);
      const step = upMultAt('glykolyse', n - 1) / upMultAt('glykolyse', n - 2);
      expect(step).toBeLessThan(1.03);
    }
    expect(nextMilestone('glykolyse', 0)).toBe(SYNTH_MS);
    expect(nextMilestone('glykolyse', 30)).toBe(50);
    expect(nextMilestone('glykolyse', 100, 100)).toBeNull();
  });

  it('Preise steigen exponentiell', () => {
    const s = proto();
    s.run.synth.cof.nad = 1e9;
    const before = s.run.synth.cof.nad;
    buySynthUp(s, 'glykolyse');
    const c1 = before - s.run.synth.cof.nad;
    s.run.synth.up.glykolyse = 50;
    const b2 = s.run.synth.cof.nad;
    buySynthUp(s, 'glykolyse');
    const c51 = b2 - s.run.synth.cof.nad;
    expect(c51 / c1).toBeGreaterThan(20);
  });
});

describe('v0.55.0: Gerichtete Evolution (Erfahrung)', () => {
  it('jede fertige Synthese zählt und hebt den Ertrag dieses Wegs', () => {
    const s = proto();
    const y0 = recipeYield(s, 'nad');
    startOrder(s, 0, 'nad');
    synthTick(s, RECIPE.nad.dur);
    expect(s.run.synth.exp.nad).toBe(1);
    expect(s.run.synth.exp.fad).toBe(0);
    s.run.synth.exp.nad = 100;
    expect(expMult(s, 'nad')).toBeCloseTo(1.1);
    expect(recipeYield(s, 'nad')).toBeGreaterThan(y0);
    expect(recipeYield(s, 'fad')).toBeCloseTo(RECIPE.fad.yield);
  });
});

describe('v0.55.0: Gene für das Labor', () => {
  it('Cofaktor-Recycling (Stufe 2) und Vitamin-Transporter (Stufe 3) heben den Ertrag aller Aufträge', () => {
    const s = proto(3);
    const y0 = recipeYield(s, 'coa');
    s.prestige.genes.recycling = 2;
    const y1 = recipeYield(s, 'coa');
    expect(y1 / y0).toBeCloseTo(GENE.recycling.mult ** 2, 2); // v0.61.0: 20 flachere Stufen (Punkt 245)
    s.prestige.genes.vittrans = 1;
    expect(recipeYield(s, 'coa') / y1).toBeCloseTo(1.15, 1);
  });
});

describe('v0.55.0: alte Stufen werden umgerechnet', () => {
  it('gleiche Wirkung auf der neuen Skala, Vorräte bleiben, Erfahrung startet bei 0', () => {
    const s = proto();
    s.run.synth.up = { ...s.run.synth.up, plaetze: 2, auto: 1, tempo: 4, ertrag: 3, glykolyse: 6, acetyl: 5, methyl: 2 };
    s.run.synth.cof.nad = 33;
    const raw = JSON.parse(serialize(s));
    raw.version = 11;
    delete raw.run.synth.exp;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.run.synth.up.plaetze).toBe(2);
    expect(back.run.synth.up.auto).toBe(1);
    expect(back.run.synth.cof.nad).toBe(33);
    expect(back.run.synth.exp.nad).toBe(0);
    for (const id of ['tempo', 'ertrag', 'glykolyse', 'acetyl', 'methyl'] as SynthUpId[]) {
      const old = oldSynthMult(id, s.run.synth.up[id] ?? 0);
      expect(OLD_SYNTH_PER[id]).toBeDefined();
      expect(Math.abs(synthMult(back, id) / old - 1)).toBeLessThan(0.05);
      expect(back.run.synth.up[id]).toBeGreaterThan(s.run.synth.up[id] ?? 0);
    }
  });
});

describe('v0.55.0: Willkommen zurück zeigt das Labor', () => {
  it('fertige Aufträge, Cofaktoren und freie Plätze mit Grund', () => {
    const s = proto();
    s.run.synth.up.auto = 1;
    s.run.synth.up.plaetze = 1;
    s.run.synth.slots[0].repeat = true;
    startOrder(s, 0, 'nad');
    const r = simulateOffline(s, 4 * 3600);
    expect(r?.lab).toBeTruthy();
    const nad = r!.lab!.made.find((m) => m.id === 'nad');
    expect(nad).toBeTruthy();
    expect(nad!.orders).toBeGreaterThanOrEqual(5);
    expect(nad!.n).toBeGreaterThan(0);
    expect(r!.lab!.free.length).toBeGreaterThan(0);
    expect(r!.lab!.free[0].why).toBeTruthy();
  });
});

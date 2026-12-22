import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { tick } from '../tick';
import { prestige } from '../actions';
import { fromJSON, serialize } from '../save';
import { simulateOffline } from '../offline';
import { D } from '../num';
import { synthOpen, startOrder, synthTick, buySynthUp, recipeCost, slotCount, synthMult, RECIPE, synthAminoDraw } from '../synth';

/** Proto-Eukaryot mit Gen Cofaktor-Synthese und gefüllten Vorräten */
function proto(): GameState {
  const s = newGame(0);
  s.prestige.stage = 2;
  s.prestige.generation = 20;
  s.prestige.stageStart = 17;
  s.prestige.genes.kernhuelle = 1;
  s.prestige.genes.fatp = 1;
  s.prestige.genes.seipin = 1;
  s.prestige.genes.cofaktor = 1;
  s.run.biomass = D(1e9);
  s.run.nucleotides = D(1e9);
  s.run.amino = D(1e9);
  s.run.lipids = D(1e9);
  return s;
}

describe('v0.32.0: Biosynthese', () => {
  it('erst mit dem Gen und erst ab dem Proto-Eukaryoten', () => {
    const s = newGame(0);
    expect(synthOpen(s)).toBe(false);
    s.prestige.genes.cofaktor = 1; // Stufe 1: bleibt zu
    expect(synthOpen(s)).toBe(false);
    expect(synthOpen(proto())).toBe(true);
  });

  it('Auftrag ist nach seiner Dauer fertig und bringt Cofaktoren', () => {
    const s = proto();
    expect(startOrder(s, 0, 'nad')).toBe(true);
    expect(startOrder(s, 0, 'fad')).toBe(false); // Platz belegt
    synthTick(s, RECIPE.nad.dur - 1);
    expect(s.run.synth.cof.nad).toBe(0);
    synthTick(s, 1);
    expect(s.run.synth.cof.nad).toBe(RECIPE.nad.yield);
    expect(s.run.synth.slots[0].order).toBeNull();
  });

  it('Einsatz wird abgezogen (feste Menge der Stufe, v0.54.0)', () => {
    const s = proto();
    const c = recipeCost(s, 'nad').find((x) => x.res === 'nukleotide')!;
    expect(c.amount.toNumber()).toBe(RECIPE.nad.price[2].nukleotide!);
    const before = s.run.nucleotides.toNumber();
    startOrder(s, 0, 'nad');
    expect(s.run.nucleotides.toNumber()).toBe(before - c.amount.toNumber());
  });

  it('Aminosäuren werden nicht vorab bezahlt, sondern während der Laufzeit abgezweigt', () => {
    const s = proto();
    s.live.aminoProd = 500;
    s.live.aminoImport = 0;
    const c = recipeCost(s, 'coa').find((x) => x.res === 'aminosaeure')!;
    expect(c.flow).toBe(true);
    s.run.amino = D(0); // Vorrat leer, wie meist bei vollen Ribosomen
    expect(startOrder(s, 0, 'coa')).toBe(true);
    expect(synthAminoDraw(s)).toBeCloseTo(c.amount.toNumber() / s.run.synth.slots[0].total);
    synthTick(s, RECIPE.coa.dur);
    expect(synthAminoDraw(s)).toBe(0);
  });

  it('läuft offline weiter und wird dort fertig', () => {
    const s = proto();
    startOrder(s, 0, 'fad');
    simulateOffline(s, RECIPE.fad.dur + 60);
    expect(s.run.synth.cof.fad).toBe(RECIPE.fad.yield);
  });

  it('Auto-Wiederholung startet fertige Aufträge neu', () => {
    const s = proto();
    s.run.synth.cof.nad = 100;
    expect(buySynthUp(s, 'plaetze')).toBe(true);
    expect(slotCount(s)).toBe(2);
    expect(buySynthUp(s, 'auto')).toBe(true);
    startOrder(s, 0, 'nad');
    for (let i = 0; i < 2.5 * RECIPE.nad.dur; i += 10) tick(s, 10);
    // zwei fertige Runden, die dritte läuft
    expect(s.run.synth.cof.nad).toBe(100 - 4 - 8 + 2 * RECIPE.nad.yield);
    expect(s.run.synth.slots[0].order).toBe('nad');
  });

  it('Synthese-Baum bleibt über den Generationswechsel (v0.55.0, Punkt 227), das Gen auch', () => {
    const s = proto();
    s.run.synth.cof.nad = 50;
    expect(buySynthUp(s, 'glykolyse')).toBe(true);
    expect(synthMult(s, 'glykolyse')).toBeCloseTo(1.02);
    startOrder(s, 0, 'coa');
    s.run.maxBiomass = D(1e30);
    s.run.biomass = D(1e30);
    expect(prestige(s)).toBeGreaterThan(0);
    expect(s.run.synth.cof.nad).toBe(48);
    expect(s.run.synth.up.glykolyse).toBe(1);
    expect(s.run.synth.slots[0].order).toBe('coa');
    expect(s.prestige.genes.cofaktor).toBe(1);
    expect(synthMult(s, 'glykolyse')).toBeCloseTo(1.02);
  });

  it('alter Spielstand ohne Biosynthese lädt mit leeren Werten', () => {
    const s = proto();
    const raw = JSON.parse(serialize(s));
    delete raw.run.synth;
    delete raw.prestige.genes.cofaktor;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.run.synth.slots.length).toBe(4);
    expect(back.run.synth.cof.nad).toBe(0);
    expect(back.prestige.genes.cofaktor).toBe(0);
    expect(synthOpen(back)).toBe(false);
  });
});

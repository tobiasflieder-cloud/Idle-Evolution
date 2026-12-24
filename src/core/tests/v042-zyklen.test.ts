import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { tick } from '../tick';
import { serialize, fromJSON, estimateCycles, OLD_DNA_PER_WAVE } from '../save';
import { dnaBreakdown, prestige, quoteMeta, dnaNextCycle, evolve } from '../actions';
import { cycleNeed, cycleStatus, cycleStep, cycleDnaMult } from '../cycles';
import { CYCLE, META, PRESTIGE } from '../data';
import { D } from '../num';

/** Bakterium mit genug Biomasse für einen Generationswechsel */
function base(): GameState {
  const s = newGame(0);
  s.prestige.generation = 3;
  s.run.biomass = D(1e9);
  s.run.maxBiomass = D(1e9);
  return s;
}

describe('v0.42.0: Replikationszyklen (Punkt 194)', () => {
  it('Zyklus nur, wenn Biomasse, Zeit und Nukleotide alle erfüllt sind', () => {
    const s = base();
    // die ersten Zyklen brauchen keine Nukleotide; ab Zyklus nucFrom + 1 schon
    s.run.cycles = CYCLE.nucFrom;
    const need = cycleNeed(s);
    expect(need.nuc.gt(0)).toBe(true);
    s.run.maxBiomass = need.bio.mul(4);
    s.run.nucleotides = need.nuc.mul(2);
    s.run.cycleAt = 0;
    // Zeit fehlt
    s.run.time = need.time - 1;
    expect(cycleStep(s)).toEqual([]);
    expect(cycleStatus(s).open).toEqual(['time']);
    // Biomasse fehlt
    s.run.time = need.time + 1;
    s.run.maxBiomass = need.bio.mul(0.99);
    expect(cycleStep(s)).toEqual([]);
    expect(cycleStatus(s).open).toEqual(['bio']);
    // Nukleotide fehlen
    s.run.maxBiomass = need.bio;
    s.run.nucleotides = need.nuc.mul(0.99);
    expect(cycleStep(s)).toEqual([]);
    expect(cycleStatus(s).open).toEqual(['nuc']);
    // alles erfüllt
    s.run.nucleotides = need.nuc;
    expect(cycleStep(s)).toEqual([CYCLE.nucFrom + 1]);
    expect(s.run.cycles).toBe(CYCLE.nucFrom + 1);
    expect(s.run.cycleAt).toBe(s.run.time);
  });

  it('Nukleotide werden beim Abschluss verbraucht; Schwellen steigen je Zyklus', () => {
    const s = base();
    s.run.cycles = 5;
    const need = cycleNeed(s);
    s.run.maxBiomass = need.bio;
    s.run.nucleotides = need.nuc.add(123);
    s.run.time = need.time;
    cycleStep(s);
    expect(s.run.nucleotides.toNumber()).toBeCloseTo(123, 6);
    const next = cycleNeed(s);
    expect(next.bio.div(need.bio).toNumber()).toBeCloseTo(2, 9);
    expect(next.time).toBeGreaterThan(need.time);
    expect(next.nuc.gt(need.nuc)).toBe(true);
    // die Zeit zählt ab dem letzten Zyklus neu
    expect(cycleStatus(s).time).toBe(0);
  });

  it('Zyklen entstehen im Tick und melden sich als Ereignis', () => {
    const s = base();
    s.run.time = CYCLE.time - 0.5;
    expect(tick(s, 0.1).some((e) => e.type === 'cycle')).toBe(false);
    const ev = tick(s, 1);
    expect(ev).toContainEqual({ type: 'cycle', n: 1 });
    expect(s.run.cycles).toBe(1);
  });

  it('DNA-Faktor „Replikationszyklen“ statt „Besiegte Wellen“', () => {
    const s = base();
    s.run.highestWave = 30;
    const f0 = dnaBreakdown(s).factors;
    expect(f0.find((f) => f.id === 'wellen')!.value).toBeCloseTo(1.15, 9); // seit v0.63.1 wieder da, klein (Punkt 266)
    expect('dnaPerWave' in PRESTIGE).toBe(false);
    expect(f0.find((f) => f.id === 'zyklen')!.value).toBe(1);
    const raw0 = dnaBreakdown(s).raw;
    s.run.cycles = 10;
    expect(dnaBreakdown(s).factors.find((f) => f.id === 'zyklen')!.value).toBeCloseTo(1 + 10 * 0.1 + 0.55, 9) /* Punkt 263: +11 % … +20 % */;
    expect(dnaBreakdown(s).raw / raw0).toBeCloseTo(cycleDnaMult(10), 9);
    // Vorschau: nächster Zyklus bringt cycleDnaStep (ohne Rekord keine Dämpfung)
    const nx = dnaNextCycle(s);
    expect(nx.next / nx.now).toBeCloseTo(cycleDnaMult(11) / cycleDnaMult(10), 1);
  });

  it('Zähler wird beim Generationswechsel und bei der Evolution zurückgesetzt', () => {
    const s = base();
    s.run.biomass = D(1e12);
    s.run.maxBiomass = D(1e12);
    s.run.cycles = 7;
    s.run.cycleAt = 500;
    expect(prestige(s)).toBeGreaterThan(0);
    expect(s.run.cycles).toBe(0);
    expect(s.run.cycleAt).toBe(0);
    s.run.cycles = 3;
    evolve(s);
    expect(s.run.cycles).toBe(0);
  });

  it('Migration: laufende Generation bekommt nachgerechnete Zyklen, DNA-Vorschau bricht nicht ein', () => {
    const s = base();
    s.run.time = 3 * 3600;
    s.run.highestWave = 20;
    const j = JSON.parse(serialize(s));
    j.version = 7;
    delete j.run.cycles;
    delete j.run.cycleAt;
    const t = fromJSON(JSON.stringify(j));
    // Biomasse 1 mg: so viele Zyklen, wie Biomasse und Zeit erlaubt hätten (Nukleotide erlassen)
    let n = 0, tt = 0;
    while (t.run.maxBiomass.gte(cycleNeed(t, n).bio) && tt + cycleNeed(t, n).time <= t.run.time) { tt += cycleNeed(t, n).time; n++; }
    expect(n).toBeGreaterThan(0);
    while (cycleDnaMult(n) < 1 + OLD_DNA_PER_WAVE * 20 - 1e-9) n++;
    expect(t.run.cycles).toBe(n);
    expect(t.run.cycleAt).toBe(t.run.time);
    // mindestens so viel wie der alte Wellen-Faktor
    expect(cycleDnaMult(t.run.cycles)).toBeGreaterThanOrEqual(1 + OLD_DNA_PER_WAVE * 20 - 1e-9);
    // neue Spielstände behalten ihren Zähler
    s.run.cycles = 4;
    expect(fromJSON(serialize(s)).run.cycles).toBe(4);
  });

  it('Migration am Anfang einer Generation: keine Zyklen, wenn noch nichts erreicht ist', () => {
    const s = newGame(0);
    estimateCycles(s);
    expect(s.run.cycles).toBe(0);
  });
});

describe('v0.42.0: Anabolismus-Enzyme teurer (Punkt 193)', () => {
  it('steilere Kostenkurve und höherer Grundpreis', () => {
    expect(META.anabol.ratio).toBeGreaterThanOrEqual(2);
    expect(META.anabol.baseCost).toBeGreaterThan(50);
    const s = base();
    s.run.enzymes.amylase = true;
    s.run.enzLvl.amylase = 2;
    const c0 = quoteMeta(s, 'anabol').cost;
    s.run.meta.anabol = 10;
    // zehn Stufen später mindestens ×2^10 teurer
    expect(quoteMeta(s, 'anabol').cost.div(c0).toNumber()).toBeGreaterThan(2 ** 10);
  });
});

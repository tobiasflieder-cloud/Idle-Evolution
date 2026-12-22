import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { aminoPerProtein, yieldFactor } from '../tick';
import { buyGene, dnaBoostMult, dnaBreakdown, geneOpen, prestige, geneGenWait } from '../actions';
import { wave, PROD, GENE } from '../data';
import { serialize, fromJSON } from '../save';
import { D } from '../num';

describe('v0.37.0', () => {
  it('169: Protein-Ausbeute beginnt bei 50 : 1 und endet bei 5 : 1', () => {
    const s = newGame(0);
    expect(aminoPerProtein(s)).toBeCloseTo(PROD.aminoPerProteinStart);
    s.prestige.genes.paralog = 1;
    expect(aminoPerProtein(s)).toBeCloseTo(PROD.aminoPerProteinStart / yieldFactor(s));
    s.prestige.genes.paralog = 5;
    expect(yieldFactor(s)).toBeGreaterThan(10);
    expect(aminoPerProtein(s)).toBe(PROD.aminoPerProtein);
  });

  it('173: Boss-Welle etwa ×10 Lebenspunkte gegenüber der Welle davor', () => {
    for (const n of [10, 20, 30]) {
      const jump = wave(n).hp / wave(n - 1).hp;
      expect(jump).toBeGreaterThan(9);
      expect(jump).toBeLessThan(11);
    }
  });

  it('172 (aufgehoben in v0.46.0, Punkt 201): Kernhülle ohne Generations-Hürde', () => {
    const s = newGame(0);
    for (const p of GENE.kernhuelle.parents) s.prestige.genes[p] = 1;
    s.prestige.asgard = true;
    s.prestige.dna = D(1e9);
    s.prestige.generation = 5;
    expect(geneGenWait(s, 'kernhuelle')).toBeNull();
    expect(geneOpen(s, 'kernhuelle')).toBe(true);
    expect(buyGene(s, 'kernhuelle')).toBe(true);
    expect(s.prestige.stage).toBe(2);
  });

  it('171: Polymerase linear (bis Stufe 10, danach flacher; Punkt 214)', () => {
    expect(dnaBoostMult('polymerase', 10)).toBeCloseTo(2);
    expect(dnaBoostMult('polymerase', 20)).toBeCloseTo(2.5);
  });

  it('171: Rekord wird beim Wechsel gemerkt (Statistik); keine Dämpfung mehr (Punkt 214)', () => {
    const s = newGame(0);
    s.run.maxBiomass = D(3e9);
    s.run.biomass = D(3e9);
    const first = prestige(s);
    expect(first).toBeGreaterThan(0);
    expect(s.prestige.dnaRecord).toBe(first);
    s.run.maxBiomass = D(3e15);
    s.run.biomass = D(3e15);
    const b = dnaBreakdown(s);
    expect(b.factors.some((f) => f.id === 'rekord')).toBe(false);
    expect(b.total).toBe(Math.floor(b.raw));
  });

  it('Migration v6 → v7: Aminosäuren ×10, DNA-Zahlen und Vorräte im neuen Maßstab der Stufe', () => {
    const s = newGame(0);
    s.prestige.stage = 3;
    s.prestige.generation = 9;
    s.prestige.dna = D(5e12);
    s.prestige.genome = D(2e13);
    s.run.amino = D(1234);
    s.run.proteins = D(3e9);
    s.run.biomass = D(6e12);
    const raw = JSON.parse(serialize(s));
    raw.version = 6;
    delete raw.prestige.dnaRecord;
    const m = fromJSON(JSON.stringify(raw));
    expect(m.run.amino.toNumber()).toBeCloseTo(12340);
    expect(m.prestige.dna.toNumber()).toBeCloseTo(5e8);
    expect(m.prestige.genome.toNumber()).toBeCloseTo(2e9);
    expect(m.run.proteins.toNumber()).toBeCloseTo(3e9 * (40 / 3000));
    expect(m.run.biomass.toNumber()).toBeCloseTo(6e12 * (35 / 3000));
    expect(m.prestige.dnaRecord).toBeGreaterThan(0);
    // Laden und ein Spieltakt laufen ohne Fehler
    expect(Number.isFinite(dnaBreakdown(m).raw)).toBe(true);
  });
});

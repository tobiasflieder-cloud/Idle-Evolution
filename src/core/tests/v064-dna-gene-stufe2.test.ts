// v0.64.0 (Punkt 268): vier DNA-Gene für die späte Stufe 2 (ORC, MCM-Helikase, Kondensin, Kernporen-Vorläufer)
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D } from '../num';
import { GENE, GENE_SCALE, type GeneId } from '../data';
import { geneFactor, geneMult } from '../tick';
import { buyGene, dnaBreakdown, geneCost, geneMissingParents, geneOpen } from '../actions';
import { fromJSON, serialize } from '../save';

const NEW = ['orc', 'porvor', 'mcm', 'kondensin'] as const satisfies readonly GeneId[];

function proto(): GameState {
  const s = newGame(0);
  s.prestige.stage = 2;
  s.prestige.generation = 16;
  s.run = newRun(s.prestige);
  s.run.biomass = s.run.maxBiomass = D(1e18);
  s.prestige.genes.kernhuelle = 1;
  return s;
}

describe('v0.64.0: DNA-Gene der späten Stufe 2 (Punkt 268)', () => {
  it('additiv wie die Histone, zusammen voll ausgebaut etwas mehr als die Histone (×1,9)', () => {
    for (const id of NEW) {
      const g = GENE[id];
      expect(g.stage).toBe(2);
      expect(g.branch).toBe('erbgut');
      for (const n of [1, 5, g.max]) expect(geneFactor(id, n)).toBeCloseTo(1 + g.add! * n, 9);
    }
    const all = NEW.reduce((a, id) => a * geneFactor(id, GENE[id].max), 1);
    expect(all).toBeGreaterThan(1.9);
    expect(all).toBeLessThan(2.5);
  });

  it('wirken auf die DNA beim Wechsel: eine gemeinsame Zeile, der Zellkern-Faktor bleibt gleich', () => {
    const s = proto();
    s.run.structures.nukleoid.count = 10;
    const kern = () => dnaBreakdown(s).factors.find((f) => f.id === 'nukleoid')!.value;
    const raw = dnaBreakdown(s).raw, k = kern();
    expect(dnaBreakdown(s).factors.some((f) => f.id === 'chromosom')).toBe(false);
    s.prestige.genes.orc = 4;
    s.prestige.genes.porvor = 2;
    const f = dnaBreakdown(s).factors.find((x) => x.id === 'chromosom')!;
    expect(f.value).toBeCloseTo(geneMult(s, 'orc') * geneMult(s, 'porvor'), 9);
    expect(f.detail).toBe('4 + 2');
    expect(dnaBreakdown(s).raw / raw).toBeCloseTo(f.value, 6);
    expect(kern()).toBe(k);
  });

  it('Eltern: nach den Histonen, ORC vor MCM, MCM vor Kondensin; nie alle zugleich offen', () => {
    const s = proto();
    s.prestige.dna = D(1e15);
    for (const id of NEW) expect(geneOpen(s, id), id).toBe(false);
    s.prestige.genes.histon = s.prestige.genes.h3h4 = 1;
    expect(NEW.filter((id) => geneOpen(s, id))).toEqual(['orc']);
    expect(geneMissingParents(s, 'mcm')).toEqual(['orc']);
    expect(buyGene(s, 'mcm')).toBe(false);
    expect(buyGene(s, 'orc')).toBe(true);
    expect(buyGene(s, 'mcm')).toBe(true);
    expect(geneOpen(s, 'kondensin')).toBe(false); // braucht auch Topo II
    s.prestige.genes.topo2 = 1;
    expect(buyGene(s, 'kondensin')).toBe(true);
    s.prestige.genes.lamin = 1;
    expect(buyGene(s, 'porvor')).toBe(true);
  });

  it('Preise versetzt und steigend, die letzten Stufen reichen bis in die Zeit vor dem Eukaryoten', () => {
    const s = proto();
    const first = NEW.map((id) => geneCost(s, id).toNumber());
    expect([...first].sort((a, b) => a - b)).toEqual(first);
    for (const id of NEW) s.prestige.genes[id] = GENE[id].max - 1;
    const euk = GENE.eukaryot.baseCost * GENE_SCALE[2];
    expect(geneCost(s, 'kondensin').toNumber()).toBeGreaterThan(euk * 0.05); // v0.67.0: 5 statt 10 %, der Eukaryot kostet jetzt 500 G; die letzte Stufe weiter 27 G
    for (const id of NEW) expect(geneCost(s, id).toNumber(), id).toBeLessThan(euk);
  });

  it('Spielstand ohne die Gene lädt mit Stufe 0, alles andere bleibt', () => {
    const s = proto();
    s.prestige.genes.histon = 20;
    s.prestige.dna = D(6e6);
    const j = JSON.parse(serialize(s));
    for (const id of NEW) delete j.prestige.genes[id];
    const t = fromJSON(JSON.stringify(j));
    for (const id of NEW) expect(t.prestige.genes[id], id).toBe(0);
    expect(t.prestige.genes.histon).toBe(20);
    expect(t.prestige.dna.toNumber()).toBe(6e6);
    expect(dnaBreakdown(t).raw).toBeCloseTo(dnaBreakdown(s).raw, 6);
  });
});

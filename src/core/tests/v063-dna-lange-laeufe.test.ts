// v0.63.0: Zyklen immer wertvoller, Wellen über dem Rekord (Punkt 263), geteilte Gene (264), Lipide und Enzyme für DNA (265)
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D } from '../num';
import { CYCLE, DNA_BOOST, GENE, GENES, GENE_SCALE, PARTS, WAVE_DNA, type DnaBoostId, type GeneId } from '../data';
import { geneMult, genomeMult, groupFactor } from '../tick';
import { buyDnaBoost, dnaBoosts, dnaBoostStock, dnaBreakdown, dnaNextCycle, evolve, prestige, quoteDnaBoost, wavesOver } from '../actions';
import { cycleDnaMult, cycleDnaStep } from '../cycles';
import { counterValue } from '../counts';
import { fromJSON, serialize } from '../save';

function cell(stage: 1 | 2 | 3 = 1): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.prestige.generation = 11;
  s.run = newRun(s.prestige);
  s.run.biomass = s.run.maxBiomass = D(1e18);
  return s;
}
const factor = (s: GameState, id: string) => dnaBreakdown(s).factors.find((f) => f.id === id);

/** Werte vor v0.63.0: [Wirkung je Stufe, addiert?, Startpreis, Anstieg, Stufen] */
const G3 = 2e10;
const OLD: Partial<Record<GeneId, [number, boolean, number, number, number]>> = {
  ptsG: [1.25, false, 12, 2.5, 6], rrn: [1.4, false, 15, 2.5, 7], dnaE: [0.5, true, 12, 3, 6], gyrA: [1, true, 200, 3.5, 10],
  sec61: [1.207, false, 1.5e7, 2, 20], histon: [0.045, true, 2e7, 2, 20], spliceo: [1.052, false, 6e8, 2, 15], tor: [1.102, false, 2e9, 1.85, 15],
  cox: [1.15, false, 5 * G3, 3, 4], telomer: [0.03, true, 4 * G3, 2.5, 6], kohesin: [1.1, false, 60 * G3, 3, 5],
};

describe('v0.63.0: lange Läufe (Punkt 263)', () => {
  it('jeder Zyklus bringt 1 % mehr als der vorige; Aufbau und Vorschau rechnen damit', () => {
    const s = cell();
    s.run.cycles = 12;
    expect(cycleDnaMult(12)).toBeCloseTo(1 + 1.2 + 0.78, 9);
    expect(cycleDnaStep(12)).toBeCloseTo(0.23, 9);
    expect(factor(s, 'zyklen')!.value).toBeCloseTo(cycleDnaMult(12), 9);
    expect(factor(s, 'zyklen')!.detail).toBe('12 × +11–22 %');
    const n = dnaNextCycle(s);
    expect(n.next).toBeGreaterThan(n.now);
    expect('dnaKnee' in CYCLE).toBe(false);
  });

  it('Wellen über dem Rekord des vorigen Laufs: je +2 % DNA, addiert', () => {
    const s = cell();
    s.run.highestWave = 9;
    expect(factor(s, 'wellen')).toBeUndefined(); // noch kein Vergleich
    expect(prestige(s)).toBeGreaterThan(0);
    expect(s.prestige.lastWave).toBe(9);
    s.run.biomass = s.run.maxBiomass = D(1e18);
    s.run.highestWave = 7;
    expect(factor(s, 'wellen')!.value).toBe(1);
    s.run.highestWave = 12;
    expect(wavesOver(s)).toBe(3);
    expect(factor(s, 'wellen')!.value).toBeCloseTo(1 + 3 * WAVE_DNA.per, 9);
    expect(factor(s, 'wellen')!.detail).toBe('3 × +2 %');
    // auch ein schwächerer Lauf wird der neue Vergleich (Rekord des letzten Laufs, nicht aller Zeiten)
    s.run.highestWave = 4;
    prestige(s);
    expect(s.prestige.lastWave).toBe(4);
  });

  it('Evolution: neue Stufe, andere Gegner, also kein Rekord', () => {
    const s = cell();
    s.prestige.lastWave = 30;
    evolve(s);
    expect(s.prestige.lastWave).toBe(0);
  });
});

describe('v0.63.0: jede Ressource führt zur DNA (Punkt 265)', () => {
  it('Lipide ab dem Proto-Eukaryoten, Enzyme ab groEL; Kauf zahlt aus dem richtigen Vorrat', () => {
    const s = cell();
    s.run.enzymeEra = false;
    expect(dnaBoosts(s)).toEqual(['polymerase', 'replikation']);
    s.run.enzStock = D(1e9);
    s.run.lipids = D(1e9);
    expect(buyDnaBoost(s, 'membran')).toBe(false);
    expect(buyDnaBoost(s, 'reparatur')).toBe(false);
    s.run.enzymeEra = true;
    expect(dnaBoosts(s)).toContain('reparatur');
    for (const id of ['reparatur', 'membran'] as DnaBoostId[]) {
      const t = cell(2);
      t.run.enzymeEra = true;
      t.run.enzStock = t.run.lipids = t.run.proteins = t.run.nucleotides = D(1e9);
      const cost = quoteDnaBoost(t, id).cost, before = dnaBreakdown(t).raw;
      expect(buyDnaBoost(t, id)).toBe(true);
      expect(dnaBoostStock(t, id).toNumber()).toBeCloseTo(1e9 - cost.toNumber(), 3);
      expect(t.run.proteins.toNumber()).toBe(1e9);
      expect(dnaBreakdown(t).raw / before).toBeCloseTo(1 + DNA_BOOST[id].add, 6);
      expect(factor(t, id)!.detail).toBe('Stufe 1');
    }
  });

  it('alte Spielstände ohne die neuen Felder laden mit Stufe 0', () => {
    const j = JSON.parse(serialize(cell(2)));
    j.version = 12;
    j.run.dnaBoost = { polymerase: 3, replikation: 2 };
    expect(fromJSON(JSON.stringify(j)).run.dnaBoost).toEqual({ polymerase: 3, replikation: 2, membran: 0, reparatur: 0 });
  });
});

describe('v0.63.0: große Gene geteilt (Punkt 264)', () => {
  it('jede Gruppe: gleiche Wirkung je Stufe und gleiche Gesamtkosten wie das frühere Gen', () => {
    expect(Object.keys(PARTS).sort()).toEqual(Object.keys(OLD).sort());
    for (const [root, [eff, add, cost, ratio, max]] of Object.entries(OLD) as [GeneId, [number, boolean, number, number, number]][]) {
      const ids = PARTS[root]!;
      for (let n = 0; n <= max; n++)
        expect(groupFactor(root, Object.fromEntries(ids.map((g) => [g, n]))), `${root} ${n}`).toBeCloseTo(add ? 1 + eff * n : eff ** n, 6);
      const sum = ids.reduce((a, g) => a + GENE[g].baseCost, 0);
      expect(sum / cost, root).toBeCloseTo(1, 9);
      for (const g of ids) {
        expect(GENE[g].ratio, g).toBe(ratio);
        expect(GENE[g].max, g).toBe(max);
        expect(GENE[g].stage, g).toBe(GENE[root].stage);
      }
    }
    expect(GENE_SCALE[1]).toBe(1);
  });

  it('Teil-Gene hängen am Original oder am vorigen Teil und haben eigene Texte', () => {
    const parts = GENES.filter((g) => g.part);
    expect(parts).toHaveLength(12);
    for (const g of parts) {
      expect(PARTS[g.part!]).toContain(g.parents[0]);
      expect(g.info.length, g.id).toBeGreaterThan(60);
    }
    expect(new Set(GENES.map((g) => g.info)).size).toBe(GENES.length);
  });

  it('Migration 12 → 13: gekaufte Stufen wirken genau wie vorher, nichts geht verloren', () => {
    for (const stage of [1, 2, 3] as const) {
      const s = cell(stage);
      s.prestige.dna = D(1234567);
      const lv: Partial<Record<GeneId, number>> = {};
      for (const [root, o] of Object.entries(OLD) as [GeneId, [number, boolean, number, number, number]][])
        if ((GENE[root].stage ?? 1) <= stage) lv[root] = Math.max(1, o[4] - 2);
      const j = JSON.parse(serialize(s));
      j.version = 12;
      const parts = GENES.filter((g) => g.part).map((g) => g.id);
      for (const id of parts) delete j.prestige.genes[id];
      Object.assign(j.prestige.genes, lv);
      delete j.prestige.lastWave;
      const t = fromJSON(JSON.stringify(j));
      expect(t.version).toBe(13);
      expect(t.prestige.dna.toNumber()).toBe(1234567);
      let genome = 1, dna = 1;
      for (const [root, n] of Object.entries(lv) as [GeneId, number][]) {
        const [eff, add] = OLD[root]!;
        const old = add ? 1 + eff * n : eff ** n;
        expect(t.prestige.genes[root], root).toBe(n);
        expect(geneMult(t, root), root).toBeCloseTo(old, 6);
        if (root === 'spliceo' || root === 'kohesin') genome *= old;
        if (add) dna *= old;
      }
      expect(genomeMult(t) / genomeMult(s)).toBeCloseTo(genome, 6);
      const got = ['dnaE', 'gyrA', 'histon', 'telomer'].reduce((a, id) => a * (factor(t, id)?.value ?? 1), 1);
      expect(got).toBeCloseTo(dna, 6);
      // das Netzwerk aus Gen-Stufen zählt geteilte Gene zusammen wie vorher
      expect(counterValue(t, 'geneLv')).toBe(Object.values(lv).reduce((a, b) => a! + b!, 0));
      // zweites Laden ändert nichts mehr
      expect(fromJSON(serialize(t)).prestige.genes).toEqual(t.prestige.genes);
    }
  });

  it('Migration: Rekordwelle kommt aus der Chronik, nicht aus einer früheren Stufe', () => {
    const s = cell(2);
    prestige(s);
    const load = (stage: number, wave: number) => {
      const j = JSON.parse(serialize(s));
      j.version = 12;
      delete j.prestige.lastWave;
      const h = j.prestige.history.at(-1);
      h.stage = stage; h.wave = wave;
      return fromJSON(JSON.stringify(j)).prestige.lastWave;
    };
    expect(load(2, 17)).toBe(17);
    expect(load(1, 17)).toBe(0);
  });
});

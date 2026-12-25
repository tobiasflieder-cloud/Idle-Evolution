// v0.56.1: Labor vor De novo in der Aminosäure-Reserve (Punkt 232)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { tick, AMINO_RESERVE } from '../tick';
import { RECIPE, startOrder, synthAminoDraw } from '../synth';

/** Proto-Eukaryot, dessen Ribosomen mehr wollen, als die Zelle bildet, und dessen De novo mehr als die Reserve will */
function cell(): GameState {
  const s = newGame(0);
  s.prestige.stage = 2;
  s.prestige.generation = 20;
  s.prestige.genes.cofaktor = 1;
  s.run.biomass = D(1e30);
  s.run.nucleotides = D(1e30);
  s.run.lipids = D(1e30);
  s.run.amino = D(0);
  s.run.structures.zytoplasma.count = 400;
  s.run.structures.ribosom.count = 400;
  s.run.meta.denovo = 1160; // wirksam 400 Stufen (Punkt 269): will 80 % der Aminosäure-Bildung, weit über der Reserve
  return s;
}

describe('v0.56.1: Labor vor De novo (Punkt 232)', () => {
  it('Labor-Auftrag mit Aminosäuren läuft in normaler Dauer, die Ribosomen merken nichts', () => {
    const mk = (order: boolean) => {
      const s = cell();
      tick(s, 1); // Raten einschwingen
      const inflow = s.live.aminoProd + s.live.aminoImport;
      expect(inflow).toBeGreaterThan(0);
      if (order) {
        expect(startOrder(s, 0, 'haem')).toBe(true);
        // Die kleine Testzelle bildet wenig: Bedarf des Auftrags auf ein Zehntel der Reserve setzen (im Spiel ~20 k/s)
        s.run.synth.slots[0].aa = 0.1 * AMINO_RESERVE * inflow;
        expect(synthAminoDraw(s)).toBeLessThan(AMINO_RESERVE * inflow);
      }
      return s;
    };
    const s = mk(true);
    const twin = mk(false);
    // De novo will mehr als die Reserve
    expect(s.run.meta.denovo).toBeGreaterThan(0);
    tick(s, 10);
    tick(twin, 10);
    // Das Labor bekommt alles, was es braucht; den Anteil gibt De novo ab, nicht die Ribosomen
    expect(s.live.synthAaFrac).toBeCloseTo(1, 6);
    expect(s.live.aminoUse / twin.live.aminoUse).toBeCloseTo(1, 6);
    expect(s.live.nucDeNovo).toBeLessThanOrEqual(twin.live.nucDeNovo);
    expect(s.live.nucDeNovo).toBeGreaterThan(0);
    // normale Dauer
    const total = s.run.synth.slots[0].total;
    let t = 10;
    while (s.run.synth.slots[0].order && t < total * 2) {
      tick(s, 10);
      t += 10;
      expect(s.live.synthAaFrac).toBeCloseTo(1, 6);
    }
    expect(s.run.synth.slots[0].order).toBeNull();
    expect(t).toBeLessThanOrEqual(Math.ceil(total / 10) * 10);
    expect(s.run.synth.cof.haem).toBeGreaterThanOrEqual(RECIPE.haem.yield);
  });
});

describe('v0.56.1: Ribosomen bekommen weiter mindestens 75 %', () => {
  it('auch wenn das Labor viel mehr will', () => {
    const mk = (order: boolean) => {
      const s = cell();
      s.run.meta.denovo = 0;
      tick(s, 1);
      if (order) {
        expect(startOrder(s, 0, 'haem')).toBe(true);
        s.run.synth.slots[0].aa = 10 * (s.live.aminoProd + s.live.aminoImport);
      }
      s.run.amino = D(0);
      tick(s, 1);
      return s;
    };
    const s = mk(true);
    const alone = mk(false);
    const inf = s.live.aminoProd + s.live.aminoImport;
    // so viel, wie die Ribosomen allein verarbeiten, höchstens auf 75 % des Zustroms gekürzt
    expect(s.live.aminoUse).toBeGreaterThanOrEqual(Math.min(alone.live.aminoUse, (1 - AMINO_RESERVE) * inf) * 0.999);
    expect(s.live.synthAaFrac).toBeLessThan(1);
  });
});

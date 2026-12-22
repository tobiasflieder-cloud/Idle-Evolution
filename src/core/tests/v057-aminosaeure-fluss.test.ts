// v0.57.0: Aminosäuren als Fluss (Punkt 233), Lipide teurer (Punkt 234), N-terminale Acetylierung (Punkt 235)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { tick } from '../tick';
import { lipidCostFor } from '../actions';
import { fromJSON, serialize } from '../save';
import { STRUCT, LIPID } from '../data';
import { SYNTH_UP, synthMult } from '../synth';
import { aminoFlowText } from '../../ui/resStatus';

function proto(stage: 2 | 3 = 2): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.prestige.generation = 20;
  s.prestige.genes.cofaktor = 1;
  s.run.biomass = D(1e12);
  s.run.lipids = D(1e12);
  s.run.structures.zytoplasma.count = 20;
  s.run.structures.ribosom.count = 10;
  return s;
}

describe('v0.57.0: Aminosäuren als Fluss (Punkt 233)', () => {
  it('Anzeige ist der Zufluss, nicht die Menge', () => {
    const s = proto();
    s.run.amino = D(0);
    tick(s, 1);
    const inflow = s.live.aminoProd + s.live.aminoImport;
    expect(inflow).toBeGreaterThan(0);
    const txt = aminoFlowText(s);
    expect(txt.startsWith('⟳ ')).toBe(true);
    expect(txt.endsWith('/s')).toBe(true);
    // auch mit leerem Vorrat steht dort ein Zufluss, keine 0
    expect(txt).not.toBe('⟳ 0/s');
  });
});

describe('v0.57.0: N-terminale Acetylierung (Punkt 235)', () => {
  it('erhöht Proteine, nicht Lipide', () => {
    expect(SYNTH_UP.acetyl.name).toBe('N-terminale Acetylierung');
    const a = proto();
    tick(a, 1);
    const b = proto();
    b.run.synth.up.acetyl = 25;
    tick(b, 1);
    expect(synthMult(b, 'acetyl')).toBeCloseTo((1 + 0.02 * 25) * 1.2);
    expect(b.live.proteinRate / a.live.proteinRate).toBeCloseTo(synthMult(b, 'acetyl'), 6);
    expect(b.live.lipidRate).toBeCloseTo(a.live.lipidRate, 9);
  });

  it('bestehende Stufen bleiben beim Laden erhalten, die Wirkung gilt jetzt für Proteine', () => {
    const s = proto();
    s.run.synth.up.acetyl = 12;
    const back = fromJSON(serialize(s));
    expect(back.run.synth.up.acetyl).toBe(12);
    expect(synthMult(back, 'acetyl')).toBeCloseTo(1.24);
  });
});

describe('v0.57.0: Lipide teurer (Punkt 234)', () => {
  it('Membran-Organellen kosten deutlich mehr Lipide, Zytoplasma keine', () => {
    const s = proto();
    expect(STRUCT.zytoplasma.lipid ?? 0).toBe(0);
    expect(lipidCostFor(s, 'zytoplasma', 50, 5).toNumber()).toBe(0);
    expect(LIPID.mult).toBeGreaterThanOrEqual(1000);
    // das 10. Stück der Plasmamembran: Grundpreis × Faktor
    expect(lipidCostFor(s, 'membran', 9, 1).toNumber()).toBeCloseTo(STRUCT.membran.lipid! * LIPID.mult);
    // Eukaryot: eigener Faktor
    const e = proto(3);
    expect(lipidCostFor(e, 'membran', 9, 1).toNumber()).toBeCloseTo(STRUCT.membran.lipid! * LIPID.mult * LIPID.mult3);
    // Stufe 1 ohne Lipide
    const b = newGame(0);
    expect(lipidCostFor(b, 'membran', 20, 1).toNumber()).toBe(0);
  });
});

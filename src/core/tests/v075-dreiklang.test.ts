// v0.75.0: Mehr Wege für Biomasse, Aminosäuren und Proteine im Eukaryoten (Punkt 288)
import { describe, expect, it } from 'vitest';
import { GENE, genesOf, GENES, type GeneId } from '../data';
import { geneMissingParents, lipidCostFor, quoteStructure } from '../actions';
import { aminoShares, serBioShare, tick } from '../tick';
import { D } from '../num';
import { fromJSON, serialize } from '../save';
import { newGame, type GameState } from '../state';
import { zytoAmino, zytoBio } from '../../ui/structInfo';

const NEU: GeneId[] = ['eif4e', 'rdna', 's6k', 'glnA', 'atg', 'proteasom', 'cyclinD'];

/** Eukaryot mit allen Organellen und reichlich ATP */
function euk(stage: 2 | 3 | 4 = 3): GameState {
  const s = newGame();
  s.prestige.stage = stage;
  s.prestige.generation = 20;
  Object.assign(s.prestige.genes, { mito: 1, globine: 1, vatpase: 1, fas: 1 });
  const st = s.run.structures;
  st.zytoplasma.count = 50; st.membran.count = 400; st.ribosom.count = 30; st.lysosom.count = 20; st.ser.count = 20;
  st.membran.eff = 40; // genug ATP
  s.run.enzymeEra = true;
  st.chaperon.count = 40;
  s.run.biomass = D(1e30); s.run.lipids = D(1e30);
  return s;
}
const live = (f?: (s: GameState) => void, stage: 2 | 3 | 4 = 3) => {
  const s = euk(stage);
  f?.(s);
  tick(s, 0.1);
  return { s, L: s.live, bio: s.live.biomassRate.toNumber() };
};

describe('v0.75.0: weitere Organellen liefern Bausteine', () => {
  it('Mitochondrium, Lysosomen und glattes ER tragen bei, die Summe stimmt', () => {
    for (const stage of [3, 4] as const) {
      const { s, L, bio } = live(undefined, stage);
      expect(L.sinkEff.wachstum).toBe(1);
      for (const x of [L.aminoMito, L.aminoLyso, L.bioSer]) expect(x).toBeGreaterThan(0);
      expect(zytoAmino(s) + L.aminoMito + L.aminoLyso).toBeCloseTo(L.aminoProd, 6);
      expect(zytoBio(s).toNumber() + L.bioSer + L.cells.bio).toBeCloseTo(bio, 6);
    }
  });
  it('Stufe 2 bleibt wie vorher', () => {
    const { s, L } = live(undefined, 2);
    expect(aminoShares(s)).toEqual({ mito: 0, lyso: 0 });
    expect(serBioShare(s)).toBe(0);
    expect(L.aminoMito + L.aminoLyso + L.bioSer).toBe(0);
  });
  it('ohne die Organelle kein Beitrag', () => {
    const { L } = live((s) => { s.run.structures.lysosom.count = 0; s.run.structures.ser.count = 0; });
    expect(L.aminoLyso).toBe(0);
    expect(L.bioSer).toBe(0);
  });
  it('jeder Ausbau der Organelle hebt ihren Beitrag, ohne den des Zytoplasmas zu ändern', () => {
    const a = live();
    const more = (f: (s: GameState) => void) => live(f);
    const up = {
      cristae: more((s) => { s.run.meta.cristae = 3; }),
      lyso: more((s) => { s.run.structures.lysosom.count += 5; }),
      ph: more((s) => { s.run.structures.lysosom.eff += 5; }),
      hydro: more((s) => { s.run.hydro.wachs = 3; }),
      m6p: more((s) => { s.prestige.genes.m6p = 2; }),
      atg: more((s) => { s.prestige.genes.atg = 1; }),
      teilung: more((s) => { s.prestige.genes.mitoteil = 1; }),
    };
    for (const k of ['cristae', 'teilung'] as const) expect(up[k].L.aminoMito, k).toBeGreaterThan(a.L.aminoMito * 1.02);
    for (const k of ['lyso', 'ph', 'hydro', 'm6p', 'atg'] as const) expect(up[k].L.aminoLyso, k).toBeGreaterThan(a.L.aminoLyso * 1.02);
    for (const u of Object.values(up)) expect(zytoAmino(u.s)).toBeCloseTo(zytoAmino(a.s), 6);
    const ser = live((s) => { s.run.structures.ser.eff += 5; });
    expect(ser.L.bioSer).toBeGreaterThan(a.L.bioSer * 1.2);
    expect(zytoBio(ser.s).toNumber()).toBeCloseTo(zytoBio(a.s).toNumber(), 6);
  });
});

describe('v0.75.0: Gene für den Dreiklang', () => {
  it('keine doppelten Namen, keine Generations-Tore, Eltern sind billiger', () => {
    const names = GENES.map((g) => g.name.replace(/\u00AD/g, '').toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    for (const id of NEU) {
      expect(genesOf(3).some((g) => g.id === id)).toBe(true);
      expect(GENE[id].gate).toBeUndefined();
      expect(GENE[id].minGen).toBeUndefined();
      for (const p of GENE[id].parents) expect(GENE[p].baseCost, `${p} → ${id}`).toBeLessThanOrEqual(GENE[id].baseCost);
    }
  });
  it('jedes neue Gen wirkt', () => {
    const a = live();
    const g = (id: GeneId, n = 1) => live((s) => { s.prestige.genes[id] = n; });
    expect(g('eif4e').L.proteinRate / a.L.proteinRate).toBeCloseTo(GENE.eif4e.mult, 6);
    expect(g('s6k').L.riboMax / a.L.riboMax).toBeCloseTo(GENE.s6k.mult, 6);
    expect(g('glnA').L.aminoProd / a.L.aminoProd).toBeCloseTo(GENE.glnA.mult, 6);
    expect(g('atg').L.aminoLyso / a.L.aminoLyso).toBeCloseTo(GENE.atg.mult, 6);
    expect(g('proteasom', 2).L.aminoProd / a.L.aminoProd).toBeCloseTo(1 + 2 * 0.005 * 4, 6);
    expect(g('cyclinD').bio / a.bio).toBeCloseTo(GENE.cyclinD.mult, 6);
  });
  it('rDNA-Kopien: Ribosomen kosten weniger Biomasse und Lipide, andere Strukturen nicht', () => {
    const s = euk();
    const ask = () => ({ r: quoteStructure(s, 'ribosom', 1), m: quoteStructure(s, 'membran', 1), l: lipidCostFor(s, 'ribosom', 30, 5) });
    const a = ask();
    s.prestige.genes.rdna = 2;
    const b = ask();
    expect(b.r.cost.div(a.r.cost).toNumber()).toBeCloseTo(GENE.rdna.mult ** 2, 9);
    if (a.l.gt(0)) expect(b.l.div(a.l).toNumber()).toBeCloseTo(GENE.rdna.mult ** 2, 9);
    expect(b.m.cost.eq(a.m.cost)).toBe(true);
  });
  it('alte Spielstände laden: neue Gene stehen auf 0, die Eltern gelten', () => {
    const j = JSON.parse(serialize(euk()));
    for (const id of NEU) delete j.prestige.genes[id];
    const s = fromJSON(JSON.stringify(j));
    for (const id of NEU) expect(s.prestige.genes[id]).toBe(0);
    expect(geneMissingParents(s, 'glnA').length).toBeGreaterThan(0);
    tick(s, 0.1);
    expect(Number.isFinite(s.live.biomassRate.toNumber())).toBe(true);
    expect(s.live.aminoLyso).toBeGreaterThan(0);
  });
});

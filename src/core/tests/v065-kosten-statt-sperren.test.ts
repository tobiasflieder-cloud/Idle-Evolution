// v0.65.0: Stoffwechsel ohne festes Maximum (Punkt 269), Energie-Kette ohne Tore (Punkt 270)
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D } from '../num';
import { ENZ, JUMP_FADE, META, METAS, META_KNICK, META_VAL, STRUCT, metaEff, type MetaId } from '../data';
import { cristaeMult, energyBudget, lipidBoost, tick } from '../tick';
import { bulkPlan, buyBulk, buyEnzymeLevel, buyMeta, buyPath, enzymeLevelGate, pathGate, quoteEnzymeLevel, quoteMeta, quotePath, steep, autoBuy, autoKey, jumpMult, setAuto } from '../actions';
import { energyOptions } from '../energy';

const OPEN: MetaId[] = ['anabol', 'aaTransport', 'denovo', 'qualitaet', 'lipidtropfen', 'cristae'];

function cell(stage: 1 | 2 = 1): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.run = newRun(s.prestige);
  if (stage === 2) s.prestige.genes.mito = 1;
  s.run.enzymes.amylase = true;
  s.run.enzLvl.amylase = 4;
  s.run.enzymeEra = true;
  const st = s.run.structures;
  st.zytoplasma.count = 20; st.membran.count = 60; st.ribosom.count = 5; st.nukleoid.count = 1; st.chaperon.count = 1;
  if (stage === 2) st.fettsaeure.count = 5;
  s.run.proteins = D(1e60); s.run.enzStock = D(1e60);
  return s;
}

describe('v0.65.0: Stoffwechsel-Upgrades mit Knick (Punkt 269)', () => {
  it('Knickstufen = alte Höchststufen; nur Glykogen bleibt begrenzt', () => {
    expect(Object.fromEntries(METAS.map((m) => [m.id, m.knick ?? null]))).toEqual({ anabol: 40, aaTransport: 25, glykogen: null, denovo: 20, qualitaet: 25, lipidtropfen: 20, cristae: 12 });
    expect(META.glykogen.max).toBe(10);
    const s = cell();
    s.run.meta.glykogen = 10;
    expect(buyMeta(s, 'glykogen')).toBe(false);
  });

  it('Wirkung: bis zum Knick voll, darüber ein Drittel je Stufe', () => {
    for (const id of OPEN) {
      const k = META[id].knick!;
      for (const l of [0, 1, k]) expect(metaEff(id, l)).toBe(l);
      expect(metaEff(id, k + 1)).toBeCloseTo(k + 1 / 3);
      expect(metaEff(id, k + 6)).toBeCloseTo(k + 2);
    }
    // Faktoren: hoch 1/3
    const s = cell(2);
    s.run.meta.cristae = 12; s.run.meta.lipidtropfen = 20;
    const c = cristaeMult(s), l = lipidBoost(s);
    s.run.meta.cristae = 13; s.run.meta.lipidtropfen = 21;
    expect(cristaeMult(s) / c).toBeCloseTo(Math.cbrt(META_VAL.cristae));
    expect(lipidBoost(s) / l).toBeCloseTo(Math.cbrt(META_VAL.lipidDrop));
  });

  it('Anabolismus: Biomasse und ATP-Kosten wachsen über dem Knick beide mit einem Drittel', () => {
    const run = (lvl: number) => { const s = cell(); s.run.structures.membran.count = 1e6; s.run.meta.anabol = lvl; tick(s, 1); return s.live; };
    const [a, b, c] = [run(39), run(40), run(41)];
    const bio = (x: typeof a) => x.biomassRate.toNumber();
    expect((bio(c) - bio(b)) / (bio(b) - bio(a))).toBeCloseTo(1 / 3, 5);
    expect((c.sinkDemand.wachstum - b.sinkDemand.wachstum) / (b.sinkDemand.wachstum - a.sinkDemand.wachstum)).toBeCloseTo(1 / 3, 5);
  });

  it('Transporter und De novo: ATP-Kosten über dem Knick ein Drittel', () => {
    for (const id of ['aaTransport', 'denovo'] as const) {
      const at = (lvl: number) => { const s = cell(); s.run.meta[id] = lvl; return energyBudget(s, 1).demand.synthese; };
      const k = META[id].knick!;
      expect((at(k + 1) - at(k)) / (at(k) - at(k - 1))).toBeCloseTo(1 / 3, 5);
    }
  });

  it('Kosten: bis zum Knick wie bisher, danach steigt der Preis je Stufe zusätzlich', () => {
    for (const id of OPEN) {
      const s = cell(2);
      const k = META[id].knick!, r = steep(s, META[id].ratio);
      const at = (l: number) => { s.run.meta[id] = l; return quoteMeta(s, id).cost; };
      expect(at(k - 1).div(at(k - 2)).toNumber()).toBeCloseTo(r, 6);
      expect(at(k).div(at(k - 1)).toNumber()).toBeCloseTo(r * META_KNICK.cost, 6);
      expect(at(k + 5).div(at(k + 4)).toNumber()).toBeCloseTo(r * META_KNICK.cost, 6);
    }
  });

  it('„Alle +1“: teure Stufen über dem Knick blockieren den Knopf nicht', () => {
    const s = cell();
    s.run.meta.aaTransport = 25; s.run.meta.anabol = 1; s.run.meta.denovo = 1; s.run.meta.glykogen = 10;
    const over = quoteMeta(s, 'aaTransport').cost;
    const need = quoteMeta(s, 'anabol').cost.add(quoteMeta(s, 'denovo').cost);
    s.run.proteins = need;
    expect(over.gt(need)).toBe(true);
    expect(bulkPlan(s, 'meta')).toMatchObject({ n: 2, ok: true });
    s.run.proteins = need.add(over);
    expect(bulkPlan(s, 'meta').n).toBe(3);
    expect(buyBulk(s, 'meta')).toBe(3);
    expect(s.run.meta.aaTransport).toBe(26);
    // alles über dem Knick, nichts bezahlbar: der Knopf zeigt das nächste Ziel und kauft nichts
    s.run.proteins = D(0);
    expect(bulkPlan(s, 'meta', ['aaTransport'])).toMatchObject({ n: 1, ok: false });
    expect(buyBulk(s, 'meta', ['aaTransport'])).toBe(0);
  });
});

describe('v0.65.0: keine Tore in der Energie-Kette (Punkt 270)', () => {
  it('Membran-Affinität und Amylase sind ohne Welle und ohne Enzymstufe kaufbar', () => {
    const s = cell();
    s.run.enzymes.amylase = false; s.run.enzLvl.amylase = 0;
    expect(s.run.highestWave).toBe(0);
    for (const l of [9, 19]) {
      s.run.structures.membran.eff = l;
      expect(pathGate(s, 'membran', 'eff')).toBeNull();
      expect(buyPath(s, 'membran', 'eff', 1)).toBe(true);
    }
    s.run.enzymes.amylase = true; s.run.enzLvl.amylase = 3;
    expect(enzymeLevelGate(s, 'amylase')).toBeNull();
    expect(buyEnzymeLevel(s, 'amylase')).toBe(true);
  });

  it('Kostensprung genau an den alten Torstufen, läuft über vier Stufen aus, der Preis fällt dabei nie', () => {
    const j3 = [{ from: 10, mult: 3 }];
    expect(jumpMult(j3, 9)).toBe(1);
    expect(jumpMult(j3, 10)).toBe(3);
    expect(jumpMult(j3, 11)).toBeCloseTo(3 ** 0.75);
    expect(jumpMult(j3, 10 + JUMP_FADE.levels)).toBe(1);
    expect(jumpMult(undefined, 50)).toBe(1);
    const s = cell();
    const e = STRUCT.membran.eff!, r = steep(s, e.ratio);
    const price = (l: number) => { s.run.structures.membran.eff = l - 1; return quotePath(s, 'membran', 'eff', 1)!.cost; };
    for (let l = 2; l <= 24; l++) {
      const q = price(l).div(price(l - 1)).toNumber();
      expect(q, `Stufe ${l}`).toBeCloseTo((r * jumpMult(e.jumps, l)) / jumpMult(e.jumps, l - 1), 6);
      expect(q, `Stufe ${l}`).toBeGreaterThan(1);
    }
    expect(e.jumps!.map((x) => x.from)).toEqual([10, 20]);
    const a = ENZ.amylase.lvl, ra = steep(s, a.ratio);
    const ap = (l: number) => { s.run.enzLvl.amylase = l - 2; return quoteEnzymeLevel(s, 'amylase')!.cost; }; // Preis der Enzym-Stufe l
    expect(ap(4).div(ap(3)).toNumber()).toBeCloseTo(ra, 6);
    expect(ap(5).div(ap(4)).toNumber()).toBeCloseTo(ra * a.jumps![0].mult, 6);
    expect(ap(10).div(ap(9)).toNumber()).toBeCloseTo(ra, 6);
  });

  it('Kaufmenge über den Sprung hinweg kostet so viel wie die einzelnen Stufen, Max gibt nie zu viel aus', () => {
    const s = cell();
    const at = (l: number) => { s.run.structures.membran.eff = l; return quotePath(s, 'membran', 'eff', 1)!.cost; };
    const sum = [7, 8, 9, 10, 11].reduce((a, l) => a.add(at(l)), D(0));
    s.run.structures.membran.eff = 7;
    expect(quotePath(s, 'membran', 'eff', 5)!.cost.div(sum).toNumber()).toBeCloseTo(1, 9);
    s.run.proteins = sum.mul(1.01);
    expect(quotePath(s, 'membran', 'eff', 'max')).toMatchObject({ n: 5, ok: true });
    s.run.proteins = sum.mul(0.99);
    expect(quotePath(s, 'membran', 'eff', 'max')).toMatchObject({ n: 4, ok: true });
    s.run.proteins = D(0);
    expect(quotePath(s, 'membran', 'eff', 'max')).toMatchObject({ n: 1, ok: false });
  });

  it('Auto-Kauf und Energie-Empfehlung rechnen mit dem Sprung', () => {
    const s = cell();
    s.run.structures.membran.eff = 9;
    const q = quotePath(s, 'membran', 'eff', 1)!.cost.toNumber();
    expect(energyOptions(s).find((x) => x.id === 'membranEff')!.cost[0].amount).toBeCloseTo(q, 6);
    // Auto-Kauf gibt höchstens die Hälfte aus: ohne den Sprung reichte es, mit ihm nicht
    s.prestige.genes.mapk = 1;
    setAuto(s, autoKey.eff('membran'), true);
    s.run.proteins = D(q);
    autoBuy(s, 60);
    expect(s.run.structures.membran.eff).toBe(9);
    s.run.proteins = D(q * 2.01);
    autoBuy(s, 60);
    expect(s.run.structures.membran.eff).toBe(10);
    expect(s.run.proteins.toNumber()).toBeCloseTo(q * 1.01, 3);
  });
});

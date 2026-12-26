import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { tick } from '../tick';
import { serialize, fromJSON } from '../save';
import { buyAmountOf, setBuyAmount, quoteStructure, quotePath, quoteCreature, quoteMeta, buyMeta } from '../actions';
import { META_VAL, PROD, GENE, GENES } from '../data';
import { D } from '../num';

/** Bakterium ab Generation 3 (alle Kaufmengen erlaubt) mit Vorräten */
function rich() {
  const s = newGame(0);
  s.prestige.generation = 3;
  s.run.biomass = D(1e15);
  s.run.proteins = D(1e15);
  s.run.enzymes.amylase = true;
  s.run.enzLvl.amylase = 5;
  s.run.structures.zytoplasma.count = 20;
  s.run.structures.membran.count = 10;
  s.run.structures.ribosom.count = 5;
  s.run.creatures = 3;
  return s;
}

describe('v0.41.0', () => {
  it('190: Kaufmenge getrennt für Strukturen, Upgrades und Kampf', () => {
    const s = rich();
    setBuyAmount(s, 'struct', 10);
    expect(buyAmountOf(s, 'struct')).toBe(10);
    expect(buyAmountOf(s, 'up')).toBe(1);
    expect(buyAmountOf(s, 'fight')).toBe(1);
    expect(quoteStructure(s, 'zytoplasma').n).toBe(10);
    expect(quotePath(s, 'zytoplasma', 'eff')!.n).toBe(1);
    expect(quoteCreature(s).n).toBe(1);
    setBuyAmount(s, 'up', 5);
    setBuyAmount(s, 'fight', 'max');
    expect(quotePath(s, 'zytoplasma', 'eff')!.n).toBe(5);
    expect(quoteCreature(s).n).toBeGreaterThan(10);
    // Generation 1–2 als Bakterium: überall ×1
    s.prestige.generation = 2;
    expect(quoteStructure(s, 'zytoplasma').n).toBe(1);
  });

  it('190: alte Spielstände: alte Auswahl gilt für Strukturen und Kampf, Upgrades starten mit ×1', () => {
    const s = rich();
    const j = JSON.parse(serialize(s));
    j.settings.buyAmount = 10;
    delete j.settings.buyUp;
    delete j.settings.buyFight;
    const t = fromJSON(JSON.stringify(j));
    expect(t.settings.buyAmount).toBe(10);
    expect(t.settings.buyFight).toBe(10);
    expect(t.settings.buyUp).toBe(1);
    // neue Spielstände behalten ihre eigene Auswahl
    s.settings.buyFight = 5;
    expect(fromJSON(serialize(s)).settings.buyFight).toBe(5);
  });

  it('190: leuchtende Punkte rechnen mit ×1, unabhängig von der Kaufmenge', () => {
    const s = rich();
    s.run.proteins = D(0);
    const one = quotePath(s, 'zytoplasma', 'eff', 1)!;
    s.run.proteins = one.cost; // genau eine Stufe bezahlbar
    setBuyAmount(s, 'up', 10);
    expect(quotePath(s, 'zytoplasma', 'eff')!.ok).toBe(false);
    expect(quotePath(s, 'zytoplasma', 'eff', 1)!.ok).toBe(true);
  });

  it('191: Anabolismus bringt Biomasse und kostet ATP fürs Wachstum', () => {
    const s = rich();
    s.run.biomass = D(0);
    tick(s, 1);
    const bio0 = s.live.biomassRate.toNumber();
    const atp0 = s.live.sinkDemand.wachstum;
    const eff0 = s.live.sinkEff.wachstum;
    expect(quoteMeta(s, 'anabol').n).toBe(1);
    for (let i = 0; i < 4; i++) expect(buyMeta(s, 'anabol')).toBe(true);
    tick(s, 1);
    expect(s.live.sinkDemand.wachstum / atp0).toBeCloseTo(1 + 4 * META_VAL.anabAtp, 5);
    // Biomasse bei gleicher Energieversorgung des Wachstums: +anabBio je Stufe
    const bioPerEff = s.live.biomassRate.toNumber() / s.live.sinkEff.wachstum;
    expect(bioPerEff / (bio0 / eff0)).toBeCloseTo(1 + 4 * META_VAL.anabBio, 5);
  });

  it('191: Nukleoid gibt keine Biomasse mehr, nur DNA; neue Biomasse-Gene', () => {
    expect((PROD as Record<string, unknown>).nukleoidBiomass).toBeUndefined();
    const s = rich();
    s.run.biomass = D(0);
    tick(s, 1);
    const b0 = s.live.biomassRate.toNumber();
    s.run.structures.nukleoid.count = 5;
    tick(s, 1);
    expect(s.live.biomassRate.toNumber()).toBeCloseTo(b0, 6);
    for (const id of ['ftsZ', 'tor', 'cdk'] as const) {
      expect(GENE[id].branch).toBe('wachstum');
      expect(GENE[id].max).toBeGreaterThan(1);
      if (id !== 'cdk') expect(GENE[id].gate?.type).toBe('generation'); // v0.66.0: Stufe 3 ohne Generations-Tore
    }
    s.prestige.genes.ftsZ = 2;
    tick(s, 1);
    expect(s.live.biomassRate.toNumber() / b0).toBeCloseTo(GENE.ftsZ.mult ** 2, 4);
    expect(GENES.filter((g) => ['ftsZ', 'tor', 'cdk'].includes(g.id)).map((g) => g.stage ?? 1)).toEqual([1, 2, 3]);
  });
});

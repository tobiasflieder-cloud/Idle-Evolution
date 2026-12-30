import { describe, it, expect } from 'vitest';
import { GENE, GENES, MATERNAL_PER, META, METAS, STRUCT, startMeta, STRUCTURES, type StructureId, type GeneId } from '../data';
import { MILESTONES, MILESTONES2 } from '../milestones';
import { newGame, newRun, type GameState } from '../state';
import { fromJSON, serialize } from '../save';
import { buyCreature, buyPath, ecoGain, quoteMeta } from '../actions';
import { energyBudget, globinSteps, tick, waveStrengthFor } from '../tick';
import { SYNTH_UPS, SYNTH_UP } from '../synth';
import { fightHead, ratioText } from '../../ui/fightInfo';
import { labFx, labMilestone, labName } from '../../ui/labInfo';
import { D } from '../num';

function euk(genes: Partial<Record<GeneId, number>> = {}): GameState {
  const s = newGame(0);
  const p = s.prestige;
  p.stage = 3; p.generation = 25; p.genome = D(1e12);
  Object.assign(p.genes, { amyE: 1, relA: 1, groEL: 1, mito: 1, globine: 1, vatpase: 1, fas: 1 }, genes);
  s.run = newRun(p);
  for (const d of STRUCTURES) if (d.id !== 'plasmid') Object.assign(s.run.structures[d.id], { count: 60, eff: 8 });
  tick(s, 1);
  return s;
}

describe('290a: Sparsamkeit zeigt die Wirkung auf den ganzen ATP-Bedarf', () => {
  it('Vorschau = echter Kauf, mit Arbeit und Erhaltung', () => {
    const s = euk();
    s.run.enzStock = D('1e60');
    for (const id of ['zytoplasma', 'ribosom', 'geissel'] as StructureId[]) {
      const before = energyBudget(s, 0.1).totalDemand;
      const g = ecoGain(s, id)!;
      expect(g.share, id).toBeLessThan(0);
      expect(g.load).toBeLessThan(g.loadNow);
      expect(buyPath(s, id, 'eco', 1), id).toBe(true);
      expect(energyBudget(s, 0.1).totalDemand / before - 1).toBeCloseTo(g.share, 9);
    }
  });
  it('ohne Struktur keine Anzeige', () => {
    const s = euk();
    s.run.structures.geissel.count = 0;
    expect(ecoGain(s, 'geissel')).toBeNull();
  });
});

describe('290b: Gen Maternale Enzyme', () => {
  it('steht im Stammbaum 3, ohne Generations-Tor', () => {
    expect(GENE.maternal).toMatchObject({ stage: 3, max: 5 });
    expect(GENE.maternal.minGen).toBeUndefined();
    expect(GENE.maternal.gate).toBeUndefined();
    expect(GENES.filter((g) => g.stage === 3 && g.tier === GENE.maternal.tier && g.col === GENE.maternal.col)).toHaveLength(1);
  });
  it('+2 Stufen je Gen-Stufe in allen Stoffwechsel-Upgrades und der Amylase, sie zählen in den Preis', () => {
    for (const n of [1, 3, 5]) {
      const s = euk({ maternal: n });
      for (const m of METAS) expect(s.run.meta[m.id], m.id).toBe(Math.min(MATERNAL_PER * n, m.knick ?? m.max ?? Infinity));
      expect(s.run.enzymes.amylase).toBe(true);
      expect(s.run.enzLvl).toEqual({ amylase: MATERNAL_PER * n, nuklease: 0 });
      expect(quoteMeta(s, 'anabol').cost.gt(quoteMeta(euk(), 'anabol').cost)).toBe(true);
    }
  });
  it('nie über die Knickstufe', () => {
    for (const m of METAS) expect(startMeta(m.id, 100)).toBe(m.knick ?? m.max);
    expect(startMeta('cristae', 7)).toBe(META.cristae.knick);
  });
  it('ohne Gen und vor Stufe 3 bleibt alles wie bisher, alte Spielstände laden', () => {
    expect(Object.values(euk().run.meta).every((x) => x === 0)).toBe(true);
    const s = newGame(0);
    s.prestige.genes.maternal = 5;
    expect(Object.values(newRun(s.prestige).meta).every((x) => x === 0)).toBe(true);
    const raw = JSON.parse(serialize(euk()));
    delete raw.prestige.genes.maternal;
    expect(fromJSON(JSON.stringify(raw)).prestige.genes.maternal).toBe(0);
  });
});

describe('292: Meilensteine bis 1000', () => {
  const LONG: StructureId[] = ['zytoplasma', 'membran', 'ribosom', 'geissel', 'chaperon', 'golgi', 'lysosom', 'ser', 'fettsaeure', 'globin'];
  const size = (b: object) => Object.values(b).reduce((a: number, x) => a * (x as number), 1);
  it('jede Kette steigt bis 1000, große Boosts bei 500 und 1000', () => {
    for (const id of LONG) {
      const l = MILESTONES[id];
      expect(l.at(-1)!.at, id).toBe(1000);
      for (let i = 1; i < l.length; i++) expect(l[i].at, id).toBeGreaterThan(l[i - 1].at);
      expect(new Set(l.map((m) => m.name)).size, id).toBe(l.length);
      const at = (n: number) => size(l.find((m) => m.at === n)!.boosts);
      for (const n of [300, 400, 750]) { expect(at(500), id).toBeGreaterThan(at(n)); expect(at(1000), id).toBeGreaterThan(at(n)); }
    }
  });
  it('Plasmid und Nukleoid bleiben kurz', () => {
    expect(MILESTONES.plasmid.at(-1)!.at).toBe(20);
    expect(MILESTONES.nukleoid.at(-1)!.at).toBe(20);
  });
  it('eukaryotische Chaperone: gleiche Schwellen, eigene Namen', () => {
    const l = MILESTONES2.chaperon!;
    expect(l.map((m) => m.at)).toEqual(MILESTONES.chaperon.map((m) => m.at));
    expect(l.find((m) => m.at === 750)!.name).toContain('HSF1');
  });
  it('Globine: große Stufen zählen mehrfach', () => {
    const s = euk();
    const n = (x: number) => { s.run.structures.globin.count = x; return globinSteps(s); };
    expect(n(500) - n(499)).toBe(2);
    expect(n(1000) - n(999)).toBe(3);
    expect(STRUCT.globin.milestones!.length).toBe(12);
  });
});

describe('291: Kampf-Kopf', () => {
  it('vergleicht mit der aktuellen Welle, der Boss steht für sich', () => {
    const s = euk();
    s.run.biomass = D('1e60');
    buyCreature(s);
    s.run.creatures = 20;
    s.run.highestWave = 14;
    s.run.battle.wave = 14;
    s.run.battle.bossWait = 15;
    const h = fightHead(s);
    expect(h.wave).toBe(14);
    expect(h.theirs).toBe(waveStrengthFor(s, 14));
    expect(h.boss).toMatchObject({ wave: 15, strength: waveStrengthFor(s, 15) });
    expect(h.fc!.win).toBe(h.win);
    s.run.battle.bossWait = 0;
    expect(fightHead(s).boss).toBeNull();
  });
  it('Verhältnis kurz und immer als Faktor der stärkeren Seite', () => {
    expect(ratioText(127, 10)).toBe('×12,7');
    expect(ratioText(10, 17)).toBe('×1,7');
    expect(ratioText(101, 100)).toBe('×1,01');
    expect(ratioText(0, 10)).toBe('');
  });
});

describe('293: Labor-Liste', () => {
  it('Gesamtwirkung und Zuwachs je Stufe, Meilenstein nur in der Erklärung', () => {
    expect(labFx('purin', 47)).toEqual({ label: 'Nukleotide', total: '×2,33', step: '+1,0 %' });
    expect(labFx('purin', 49).step).toBe('+1,0 %'); // Stufe 50 ist ein Meilenstein, der Sprung steht in der Erklärung
    expect(labMilestone('purin', 47)).toContain('Stufe 50, ×1,2 (noch 3)');
    expect(labFx('methyl', SYNTH_UP.methyl.max).step).toBe('');
  });
  it('Namen passen in eine Zeile', () => {
    for (const u of SYNTH_UPS) expect(labName(u.id).length, u.name).toBeLessThanOrEqual(19);
  });
});

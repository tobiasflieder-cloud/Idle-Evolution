// v0.62.0: Cristae (Punkt 246), 17 kleine zählende Gene (248), NAD⁺-Pool bis 100 (249), Protein-Kachel (250)
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D } from '../num';
import { energyBudget, respirationAtp, tick, waveGenes, creatureStats } from '../tick';
import { countBonus, countParts, countRule, countShare, counterValue, countTargets, upgradesBought } from '../counts';
import { COUNTERS, GENE, GENES, META, META_VAL, type CountTarget, type GeneId } from '../data';
import { energyOptions } from '../energy';
import { buyGene, dnaBreakdown, geneCost, geneOpen, quoteMeta } from '../actions';
import { labGeneMult, startOrder, synthTick, SYNTH_UP, upMultAt } from '../synth';
import { fromJSON, serialize } from '../save';
import { treeEdges } from '../treeLayout';
import barSrc from '../../ui/components/ResourceBar.svelte?raw';

const NEW: GeneId[] = ['sigma70', 'ppgpp', 'hfq', 'sidero', 'toxanti', 'porin', 'kinesin', 'ubiquitin', 'hsp90', 'clathrin', 'nadkinase', 'lamin', 'peroxin', 'integrin', 'kinetochor', 'calmodulin', 'ampk'];

function cell(stage: 1 | 2 | 3 = 2): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.prestige.generation = 11;
  s.run = newRun(s.prestige);
  for (const id of ['zytoplasma', 'ribosom', 'membran', 'chaperon'] as const) s.run.structures[id].count = 20;
  if (stage >= 2) s.prestige.genes.mito = 1;
  return s;
}

describe('v0.62.0: Cristae (Punkt 246)', () => {
  it('mehr ATP je veratmeter Glukose, gleicher Bedarf, gleicher Anteil', () => {
    const s = cell();
    const a = energyBudget(s, 1);
    s.run.meta.cristae = 5;
    const b = energyBudget(s, 1);
    expect(b.respAtp / a.respAtp).toBeCloseTo(Math.pow(META_VAL.cristae, 5));
    expect(b.respired).toBeCloseTo(a.respired);
    expect(b.totalDemand).toBeCloseTo(a.totalDemand);
    expect(b.apg).toBeGreaterThan(a.apg);
  });

  it('ab Stufe 12 schwächer (v0.65.0, Punkt 269; vorher Höchststufe 12)', () => {
    const s = cell();
    s.run.meta.cristae = META.cristae.knick!;
    const voll = respirationAtp(s);
    s.run.meta.cristae = 15;
    expect(respirationAtp(s) / voll).toBeCloseTo(META_VAL.cristae); // drei Stufen über dem Knick = eine volle
    expect(quoteMeta(s, 'cristae').n).toBe(1);
  });

  it('zählende Gene auf Biomasse und Proteine kosten ATP wie andere Mehrarbeit', () => {
    const s = cell(1);
    const a = energyBudget(s, 1).demand;
    s.prestige.genes.sigma70 = 5;
    s.run.cycles = 10;
    s.prestige.genes.ppgpp = 5;
    const b = energyBudget(s, 1).demand;
    expect(b.wachstum / a.wachstum).toBeCloseTo(countBonus(s, 'biomasse'));
    expect(b.protein / a.protein).toBeCloseTo(countBonus(s, 'protein'));
  });

  it('eine Stufe ist spürbar (mindestens +5 % ATP) und steht so in der Empfehlung', () => {
    for (const st of [2, 3] as const) {
      const s = cell(st);
      s.run.highestWave = 20;
      tick(s, 1);
      const o = energyOptions(s).find((x) => x.id === 'cristae')!;
      expect(o.gain).toBeGreaterThan(0.05);
      expect(o.net).toBeCloseTo(o.gain);
    }
  });
});

describe('v0.62.0: kleine zählende Gene (Punkt 248)', () => {
  it('17 neue Gene mit 5–10 Stufen, alle additiv, jeder Stammbaum bekommt welche', () => {
    expect(NEW).toHaveLength(17);
    for (const id of NEW) {
      expect(GENE[id].max, id).toBeGreaterThanOrEqual(5);
      expect(GENE[id].max, id).toBeLessThanOrEqual(10);
      expect(GENE[id].count, id).toBeTruthy();
    }
    expect([1, 2, 3].map((st) => NEW.filter((id) => (GENE[id].stage ?? 1) === st).length)).toEqual([6, 6, 5]);
  });

  it('Stufe × Anteil × Zählerstand ÷ Schritt, höchstens bis zur Maximalstufe', () => {
    const s = cell(1);
    const n = counterValue(s, 'structs');
    expect(n).toBe(80);
    expect(countShare(s, 'sigma70')).toBeCloseTo(0.08); // Vorschau vor dem Kauf: Stufe 1
    expect(countBonus(s, 'biomasse')).toBe(1);
    s.prestige.genes.sigma70 = 3;
    expect(countBonus(s, 'biomasse')).toBeCloseTo(1.24);
    expect(countShare(s, 'sigma70', 99)).toBeCloseTo(0.08 * GENE.sigma70.max);
    // additiv mit den alten Zähl-Genen
    s.prestige.genes.zweikomp = 1;
    expect(countBonus(s, 'biomasse')).toBeCloseTo(1.24 + 0.05);
  });

  it('Kombi-Gene wirken auf alle ihre Größen', () => {
    const s = cell(3);
    s.prestige.orders = 400;
    s.prestige.genes.calmodulin = 2;
    for (const to of GENE.calmodulin.count!.to) expect(countBonus(s, to), to).toBeCloseTo(1.08);
    expect(countBonus(s, 'dna')).toBe(1);
    expect(countTargets('kinesin')).toBe('Biomasse und Lipide');
    expect(countRule('kinesin')).toBe('Pro Stufe +1 % Biomasse und Lipide je 10 gekaufte Upgrades (diese Generation)');
    expect(countRule('crispr')).toBe('+1 % Kampfkraft je besiegtem Gegnertyp (gesamt, bleibt)');
  });

  it('jede Zielgröße kommt in der Simulation an', () => {
    const measure = (s: GameState): Record<CountTarget, number> => {
      s.run.nucleotides = D(0);
      s.run.loot = D(1e6);
      s.run.enzymes.nuklease = true;
      tick(s, 0.1);
      return {
        biomasse: s.live.biomassRate.toNumber(), protein: s.live.proteinRate, enzym: s.live.enzymeRate, lipid: s.live.lipidRate, nukleotid: s.live.nucleotideRate,
        atp: s.live.atpSupply, kampf: creatureStats(s).dps, fremdgen: waveGenes(s, 3), labor: labGeneMult(s), dna: dnaBreakdown(s, D(1e12)).raw, aminosaeure: s.live.aminoProd,
      };
    };
    const mk = () => { const s = cell(2); s.prestige.orders = 1000; s.prestige.bossWins = 50; s.prestige.foes = ['a', 'b']; s.run.cycles = 10; s.run.structures.membran.count = 2000; s.run.structures.fettsaeure.count = 5; return s; };
    const base = measure(mk());
    const cases: [CountTarget, GeneId][] = [['biomasse', 'sigma70'], ['protein', 'ppgpp'], ['enzym', 'hsp90'], ['lipid', 'kinesin'], ['nukleotid', 'calmodulin'], ['atp', 'porin'], ['kampf', 'integrin'], ['fremdgen', 'clathrin'], ['labor', 'nadkinase'], ['dna', 'lamin'], ['aminosaeure', 'proteasom']];
    for (const [to, id] of cases) {
      const s = mk();
      if (id === 'kinesin') s.run.traits.toxin = 50;
      s.prestige.genes[id] = 2;
      const k = countBonus(s, to);
      expect(k, id).toBeGreaterThan(1);
      const got = measure(s)[to] / base[to];
      // Enzyme hängen zusätzlich an den Proteinen (Hsp90 hebt beide), sonst genau der Faktor
      if (to === 'enzym') expect(got, id).toBeGreaterThanOrEqual(k - 1e-6);
      else expect(got, id).toBeCloseTo(k, 3);
    }
  });

  it('DNA: ein gemeinsamer, additiver Faktor in der Aufschlüsselung', () => {
    const s = cell(2);
    s.run.cycles = 10;
    s.run.maxBiomass = D(1e12);
    expect(dnaBreakdown(s).factors.some((f) => f.id === 'zaehl')).toBe(false);
    s.prestige.genes.toxanti = 2; // 10 Generationen × 0,5 % × 2 = 10 %
    s.prestige.genes.lamin = 2; // 10 Zyklen × 0,5 % × 2 = 10 %
    const f = dnaBreakdown(s).factors.find((x) => x.id === 'zaehl')!;
    expect(f.value).toBeCloseTo(1.2);
    expect(countParts(s, 'dna')).toHaveLength(2);
  });

  it('Zähler der laufenden Generation: Upgrades und Labor-Aufträge beginnen neu', () => {
    const s = cell(2);
    const u0 = upgradesBought(s);
    s.run.structures.membran.eff += 3;
    s.run.enzLvl.amylase += 2;
    s.run.traits.toxin += 1;
    expect(upgradesBought(s) - u0).toBe(6);
    s.prestige.genes.cofaktor = 1;
    s.run.nucleotides = D(1e12);
    s.run.biomass = D(1e12);
    expect(startOrder(s, 0, 'nad')).toBe(true);
    synthTick(s, 1e5);
    expect(counterValue(s, 'labRun')).toBe(1);
    expect(s.prestige.orders).toBe(1);
    expect(newRun(s.prestige).labOrders).toBe(0);
    expect(COUNTERS.labRun.scope).toBe('laufend');
  });

  it('alte Spielstände: neue Gene stehen auf 0, gekaufte Gene bleiben', () => {
    const s = cell(2);
    s.prestige.genes.gyrA = 7;
    s.run.meta.cristae = 9;
    const raw = JSON.parse(serialize(s));
    for (const id of NEW) delete raw.prestige.genes[id];
    delete raw.run.labOrders;
    const t = fromJSON(JSON.stringify(raw));
    for (const id of NEW) expect(t.prestige.genes[id], id).toBe(0);
    expect(t.prestige.genes.gyrA).toBe(7);
    expect(t.run.meta.cristae).toBe(9);
    expect(t.run.labOrders).toBe(0);
    tick(t, 1);
    expect(Number.isFinite(t.live.atpSupply)).toBe(true);
  });

  it('kaufbar, sobald der Vorgänger da ist; jedes Gen steht im Baum über seinen Eltern', () => {
    const s = cell(1);
    s.prestige.dna = D(1e9);
    expect(geneOpen(s, 'porin')).toBe(false);
    s.prestige.genes.ptsG = 1;
    expect(buyGene(s, 'porin')).toBe(true);
    expect(geneCost(s, 'porin').toNumber()).toBeCloseTo(GENE.porin.baseCost * GENE.porin.ratio);
    for (const g of GENES) for (const p of g.parents) expect(GENE[p].tier, `${p} → ${g.id}`).toBeLessThan(g.tier);
    for (const st of [1, 2, 3] as const) for (const g of GENES.filter((x) => (x.stage ?? 1) === st)) expect(treeEdges(st).some((e) => e.child === g.id)).toBe(true);
  });
});

describe('v0.62.0: NAD⁺-Pool (Punkt 249)', () => {
  it('100 Stufen: bis 25 je +2 %, danach +1 %, alle 25 Stufen ×1,2', () => {
    expect(SYNTH_UP.nadpool.max).toBe(100);
    expect(upMultAt('nadpool', 25)).toBeCloseTo(1.5 * 1.2); // wie bisher
    expect(upMultAt('nadpool', 26)).toBeCloseTo(1.51 * 1.2);
    expect(upMultAt('nadpool', 100)).toBeCloseTo(2.25 * Math.pow(1.2, 4));
    expect(upMultAt('glykolyse', 100)).toBeCloseTo(3 * Math.pow(1.2, 4)); // andere unverändert
  });
});

describe('v0.62.0: Protein-Kachel (Punkt 250)', () => {
  it('zeigt immer die Rate, der Mangel ist nur ein Kürzel ohne Zahl', () => {
    expect(barSrc).toContain("aminoShort ? 'AS' : undefined");
    expect(barSrc).not.toContain('c.warn ??');
    expect(barSrc).toContain('class:short');
  });
});

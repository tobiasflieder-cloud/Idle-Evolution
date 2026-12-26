// v0.67.0: Genom-Strang, Meilensteine, Replikation (Punkte 271, 272, 273)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { fromJSON, serialize } from '../save';
import { DNA_BOOST, GENOME, GENOME_MILES, START_STOCK, STAGE2 } from '../data';
import { genomeMult, genomeMultFor, genomeStepFor, tick, creatureStats } from '../tick';
import { genomeSection, hasMilestone, milestoneOf, newMilestones, sectionOf, sectionProgress, sectionStart, seeMilestones } from '../genome';
import { autoBuy, autoEntries, autoKey, autoTraitEntries, AUTO, branchPlan, buyBranch, dnaBoostMult, dnaBreakdown, geneCost, minBiomassOf, prestige, setAuto, evolve, evolve3 } from '../actions';
import { atpSupplyOf } from '../energy';
import { buySynthUp, canBuyUp, labMult, slotCount, slotMax, startOrder, SYNTH_UPS, upCofs, upCost, upKnown, upLock, type SynthUpId } from '../synth';

/** Zelle mit einer Genomgröße genau an der Schwelle des Abschnitts */
function at(section: number, stage: 1 | 2 | 3 = 1): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.prestige.generation = 5;
  s.prestige.genome = D(section > 0 ? sectionStart(section) : 0);
  return s;
}
function ready(s: GameState): GameState {
  s.run.biomass = s.run.maxBiomass = D(minBiomassOf(s) * 10);
  return s;
}

describe('v0.67.0: Genom-Abschnitte (271)', () => {
  it('ein Abschnitt je Verdopplung, ab der Startgröße', () => {
    expect(sectionOf(0)).toBe(0);
    expect(sectionOf(GENOME.start - 1)).toBe(0);
    for (let n = 1; n <= 60; n++) {
      expect(sectionOf(sectionStart(n))).toBe(n);
      expect(sectionOf(sectionStart(n) * 1.99)).toBe(n);
    }
    expect(sectionProgress(150)).toEqual({ frac: 0.5, left: 50 });
  });
  it('Bonus fest im Abschnitt, steigt von Abschnitt zu Abschnitt, im Schnitt wie die Kurve', () => {
    let log = 0, c = 0, prev = 0;
    for (let n = 1; n <= 45; n++) {
      const v = genomeStepFor(sectionStart(n));
      expect(genomeStepFor(sectionStart(n) * 1.9)).toBe(v);
      expect(v).toBeGreaterThan(prev);
      prev = v;
      for (let i = 0; i < 20; i++) { log += Math.log(v / genomeMultFor(sectionStart(n) * Math.pow(2, i / 20))); c++; }
    }
    expect(Math.abs(Math.exp(log / c) - 1)).toBeLessThan(0.02);
    // vor dem ersten Abschnitt kein Rückschritt: Kurve, und der erste Abschnitt liegt darüber
    expect(genomeStepFor(50)).toBe(genomeMultFor(50));
    expect(genomeStepFor(GENOME.start)).toBeGreaterThan(genomeStepFor(GENOME.start - 1));
  });
  it('Stufen-Potenz und Gene wirken weiter', () => {
    const s = at(20, 2);
    const base = genomeMult(s);
    expect(base).toBeCloseTo(Math.pow(genomeStepFor(sectionStart(20)), STAGE2.genomePow));
    s.prestige.genes.isel = 1;
    expect(genomeMult(s)).toBeGreaterThan(base);
  });
  it('DNA-Faktor „Genomgröße“: +1 % je Abschnitt, addiert', () => {
    const s = ready(at(30));
    const f = dnaBreakdown(s).factors.find((x) => x.id === 'genom')!;
    expect(f.label).toBe('Genomgröße');
    expect(f.value).toBeCloseTo(1.3);
    expect(dnaBreakdown(ready(at(0))).factors.some((x) => x.id === 'genom')).toBe(false);
  });
});

describe('v0.67.0: Meilensteine (272)', () => {
  it('Reihenfolge steigt, jeder genau einmal gemeldet, bleibt über Generationen und Stufen', () => {
    expect(GENOME_MILES.map((m) => m.at)).toEqual([...GENOME_MILES.map((m) => m.at)].sort((a, b) => a - b));
    const s = at(milestoneOf('genduplikation').at - 1);
    expect(newMilestones(s)).toEqual([]);
    s.prestige.genome = D(sectionStart(milestoneOf('genduplikation').at) - 1);
    ready(s);
    expect(prestige(s)).toBeGreaterThan(0);
    expect(newMilestones(s).map((m) => m.id)).toEqual(['genduplikation']);
    seeMilestones(s);
    expect(newMilestones(s)).toEqual([]);
    ready(s);
    prestige(s);
    expect(newMilestones(s)).toEqual([]);
    evolve(s);
    expect(hasMilestone(s, 'genduplikation')).toBe(true);
    s.prestige.dna = D(0); // Ausgeben ändert nichts
    expect(hasMilestone(fromJSON(serialize(s)), 'genduplikation')).toBe(true);
    expect(newMilestones(fromJSON(serialize(s)))).toEqual([]);
  });
  it('Grundstock beim Start jeder Generation, passend zur Stufe', () => {
    const s = ready(at(milestoneOf('genduplikation').at));
    prestige(s);
    for (const [id, n] of Object.entries(START_STOCK[1])) expect(s.run.structures[id as 'membran'].count).toBe(n);
    evolve(s);
    expect(s.run.structures.fettsaeure.count).toBe(START_STOCK[2].fettsaeure);
    evolve3(s);
    expect(s.run.structures.membran.count).toBe(START_STOCK[3].membran);
    const t = ready(at(3));
    prestige(t);
    expect(t.run.structures.membran.count).toBe(1);
    expect(t.run.structures.zytoplasma.count).toBe(0);
    // der Grundstock läuft von allein: die Zelle wächst ohne Kauf und (als Bakterium) ohne ATP-Mangel
    const u = ready(at(milestoneOf('genduplikation').at));
    prestige(u);
    for (let i = 0; i < 60; i++) tick(u, 1);
    expect(u.run.biomass.gt(0)).toBe(true);
    expect(u.live.atpSupply).toBeGreaterThan(u.live.atpDemand);
  });
  it('Operons: alle bezahlbaren Stufen eines Asts, Preis wie einzeln, Evolutionsschritte nie dabei', () => {
    const s = at(milestoneOf('operons').at);
    s.prestige.asgard = true;
    s.prestige.generation = 30;
    s.prestige.dna = D(5e9);
    const plan = branchPlan(s, 'wachstum', 1);
    expect(plan.ids.length).toBeGreaterThan(3);
    let sum = D(0);
    const ref = fromJSON(serialize(s));
    for (const id of plan.ids) { sum = sum.add(geneCost(ref, id)); ref.prestige.genes[id]++; }
    expect(plan.cost.toNumber()).toBeCloseTo(sum.toNumber());
    expect(buyBranch(s, 'wachstum', 1)).toBe(plan.ids.length);
    expect(s.prestige.dna.toNumber()).toBeCloseTo(5e9 - sum.toNumber());
    for (const b of ['stoffwechsel', 'kampf', 'erbgut'] as const) buyBranch(s, b, 1);
    expect(s.prestige.genes.kernhuelle).toBe(0);
    expect(s.prestige.stage).toBe(1);
    // ohne Meilenstein nichts, mit wenig DNA nie über den Vorrat
    const t = at(milestoneOf('operons').at - 1);
    t.prestige.dna = D(1e9);
    expect(branchPlan(t, 'wachstum', 1).ids).toEqual([]);
    const u = at(milestoneOf('operons').at);
    u.prestige.dna = D(300);
    expect(branchPlan(u, 'wachstum', 1).cost.lte(300)).toBe(true);
  });
  it('Transposons: Auto-Kauf für Merkmale, startet aus, hält die Grenze von 50 % ein', () => {
    const s = at(milestoneOf('transposons').at, 3);
    expect(autoTraitEntries(at(milestoneOf('transposons').at - 1, 3))).toEqual([]);
    expect(autoTraitEntries(s).every((e) => !e.on)).toBe(true);
    s.run.creatures = 1;
    s.run.proteins = D(1e15);
    s.run.fremdgene = D(1e15);
    expect(autoBuy(s, AUTO.every)).toBe(0);
    setAuto(s, autoKey.trait('toxin'), true);
    expect(autoBuy(s, AUTO.every)).toBe(1);
    expect(s.run.traits.toxin).toBe(1);
    expect(s.run.traits.zellwand).toBe(0);
    s.run.fremdgene = D(0);
    expect(autoBuy(s, AUTO.every)).toBe(0);
    s.run.fremdgene = D(1e15);
    s.run.creatures = 0;
    expect(autoBuy(s, AUTO.every)).toBe(0);
    // die Einstellung bleibt beim Laden
    expect(fromJSON(serialize(s)).settings.auto[autoKey.trait('toxin')]).toBe(true);
    expect(autoEntries(s).some((e) => e.key.startsWith('trait'))).toBe(false);
  });
  it('Horizontaler Gentransfer: ein Syntheseplatz mehr, auch in alten Spielständen', () => {
    const s = at(milestoneOf('gentransfer').at, 3);
    s.prestige.genes.cofaktor = 1;
    expect(slotCount(s)).toBe(2);
    s.run.synth.up.plaetze = 3;
    expect(slotCount(s)).toBe(5);
    expect(slotMax(s)).toBe(5);
    expect(slotMax(at(milestoneOf('gentransfer').at - 1, 3))).toBe(4);
    const raw = JSON.parse(serialize(s));
    raw.run.synth.slots.length = 4;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.run.synth.slots.length).toBe(5);
    back.run.biomass = back.run.nucleotides = D(1e12);
    expect(startOrder(back, 4, 'nad')).toBe(true);
  });
});

describe('v0.67.0: Labor-Ausbauten aus dem Genom-Strang', () => {
  const ids = SYNTH_UPS.filter((u) => u.mile).map((u) => u.id);
  function lab(): GameState {
    const s = at(milestoneOf('polyploidie').at, 3);
    s.prestige.genes.cofaktor = 1;
    s.run.synth.up.wegB6 = s.run.synth.up.wegFolat = 1;
    return s;
  }
  it('erst mit dem Meilenstein bekannt und kaufbar', () => {
    expect(ids.sort()).toEqual(['acp', 'myoglobin', 'pdh', 'sdh', 'shmt']);
    const s = lab();
    for (const id of ids) {
      expect(upKnown(s, id)).toBe(true);
      expect(upLock(s, id)).toBeNull();
      const t = lab();
      t.prestige.genome = D(sectionStart(milestoneOf(SYNTH_UPS.find((u) => u.id === id)!.mile!).at) * 0.99);
      expect(upKnown(t, id)).toBe(false);
      expect(upLock(t, id)).toContain('Genom-Abschnitt');
    }
  });
  it('zwei Cofaktoren kosten beide', () => {
    const s = lab();
    expect(upCofs('pdh')).toEqual(['nad', 'coa']);
    const c = upCost(s, 'pdh');
    s.run.synth.cof.nad = 10;
    expect(canBuyUp(s, 'pdh')).toBe(false);
    s.run.synth.cof.coa = 10;
    expect(buySynthUp(s, 'pdh')).toBe(true);
    expect(s.run.synth.cof.nad).toBe(10 - c);
    expect(s.run.synth.cof.coa).toBe(10 - c);
    expect(s.run.synth.up.pdh).toBe(1);
  });
  it('+1 % je Stufe, addiert, auf die genannten Größen', () => {
    const s = lab();
    const atp = () => atpSupplyOf(s);
    s.run.structures.membran.count = 20;
    const [a0, k0] = [atp(), creatureStats(s)];
    Object.assign(s.run.synth.up, { pdh: 10, sdh: 5, myoglobin: 5 } as Record<SynthUpId, number>);
    expect(labMult(s, 'atp')).toBeCloseTo(1.2);
    expect(labMult(s, 'lipid')).toBeCloseTo(1.1);
    expect(labMult(s, 'enzym')).toBeCloseTo(1.05);
    expect(labMult(s, 'biomasse')).toBe(1);
    expect(atp() / a0).toBeCloseTo(1.2);
    expect(creatureStats(s).hp / k0.hp).toBeCloseTo(1.05);
    expect(creatureStats(s).dps / k0.dps).toBeCloseTo(1.05);
  });
  it('kein Labor-Ausbau aus dem Strang wirkt auf DNA (247)', () => {
    for (const u of SYNTH_UPS) if (u.mile) expect(u.to).toHaveLength(2);
  });
});

describe('v0.67.0: Replikation (273) und alte Spielstände', () => {
  it('+15 % je Stufe bis 10, danach +7,5 %; Kosten unverändert', () => {
    expect(dnaBoostMult('replikation', 10)).toBeCloseTo(2.5);
    expect(dnaBoostMult('replikation', 20)).toBeCloseTo(3.25);
    expect(dnaBoostMult('polymerase', 10)).toBeCloseTo(2);
    expect([DNA_BOOST.replikation.baseCost, DNA_BOOST.replikation.ratio]).toEqual([25, 4]);
  });
  it('alter Spielstand: Abschnitt und Meilensteine aus der vorhandenen Genomgröße', () => {
    const s = at(0, 3);
    s.prestige.genome = D(3e11);
    const raw = JSON.parse(serialize(s));
    delete raw.prestige.milesSeen;
    delete raw.settings.seenSection;
    for (const id of ['pdh', 'acp', 'shmt', 'sdh', 'myoglobin']) delete raw.run.synth.up[id];
    raw.run.synth.slots.length = 4;
    const back = fromJSON(JSON.stringify(raw));
    expect(genomeSection(back)).toBe(32);
    expect(newMilestones(back).map((m) => m.id)).toEqual(['genduplikation', 'operons']);
    expect(back.run.synth.up.pdh).toBe(0);
    seeMilestones(back);
    expect(newMilestones(back)).toEqual([]);
  });
});

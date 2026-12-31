// v0.77.0: alte Stammbäume im Bot (295), Spieldauer je Stufe (296), Zahlenformat und Gruppen-Kauf (298)
import { describe, expect, it } from 'vitest';
import { bulkPlan, buyBulk, buyGene, prestige } from '../actions';
import { GENES, TRAITS } from '../data';
import { creatureStats } from '../tick';
import { D, fmt, fmtArea, fmtDays, fmtMass } from '../num';
import { fromJSON, serialize } from '../save';
import { newGame, type ChronEntry, type GameState } from '../state';
import { estimateSteps, stageSpans, totalPlayTime } from '../timeline';
import { affordUps, buyAllUps, upCofs, upCost } from '../synth';
import { blockGoal, goalFrac, goalMark, knickGoal, labGoal } from '../../ui/goals';
import { isOldCombat, OLD_SHARE, shopGenes } from './simShop';

const DAY = 86400;
const entry = (gen: number, stage: 1 | 2 | 3 | 4, days: number, more: Partial<ChronEntry> = {}): ChronEntry => ({ gen, stage, time: days * DAY, real: days * DAY, wave: 5, dna: 1, events: [], ...more });

describe('295: Bot kauft alte Stammbäume', () => {
  const euk = () => { const s = newGame(0); s.prestige.stage = 3; s.prestige.generation = 20; for (const id of ['kernhuelle', 'mito', 'eukaryot'] as const) s.prestige.genes[id] = 1; s.prestige.dna = D(1e13); return s; };
  const shop = (oldCombat: boolean) => { const s = euk(); shopGenes(s, 1e13, { dnaFirst: false, viel: false, oldCombat, onStage: () => {} }); return s; };
  const levels = (s: GameState, f: (g: (typeof GENES)[number]) => boolean) => GENES.filter(f).reduce((a, g) => a + s.prestige.genes[g.id], 0);
  it('SIM_OLDCOMBAT=0 lässt nur die alten Kampf-Gene weg', () => {
    const all = shop(true), none = shop(false), oldC = (g: (typeof GENES)[number]) => isOldCombat(all, g);
    expect(levels(all, oldC)).toBeGreaterThan(50);
    expect(levels(none, oldC)).toBe(0);
    expect(levels(none, (g) => (g.stage ?? 1) < 3 && !oldC(g))).toBeGreaterThan(50);
    // Kampf-Gene des laufenden Stammbaums kauft der Bot in beiden Fällen
    expect(GENES.some((g) => g.branch === 'kampf' && g.stage === 3 && !isOldCombat(none, g))).toBe(true);
  });
  it('eine alte Gen-Stufe kostet höchstens 5 % der DNA', () => { expect(OLD_SHARE).toBe(0.05); });
});

describe('294: Kampf-Gene alter Stammbäume zählen ab Stufe 3 halb', () => {
  const st = (stage: 1 | 2 | 3 | 4, genes: Partial<GameState['prestige']['genes']>) => { const s = newGame(0); s.prestige.stage = stage; Object.assign(s.prestige.genes, genes); return creatureStats(s); };
  const gain = (stage: 1 | 2 | 3 | 4, id: 'mur' | 'bacteriocin' | 'tubulin' | 'myosin' | 'spektrin', what: 'hp' | 'dps') => st(stage, { [id]: 4 })[what] / st(stage, {})[what];
  const full = Math.pow(1.25, 4), half = Math.pow(1.25, 2);
  it('bis Stufe 2 voll, danach wirken zwei Stufen wie eine', () => {
    expect(gain(1, 'mur', 'hp')).toBeCloseTo(full, 6);
    expect(gain(2, 'bacteriocin', 'dps')).toBeCloseTo(full, 6);
    expect(gain(3, 'mur', 'hp')).toBeCloseTo(half, 6);
    expect(gain(3, 'bacteriocin', 'dps')).toBeCloseTo(half, 6);
    expect(gain(3, 'tubulin', 'hp')).toBeCloseTo(half, 6);
  });
  it('der eigene Stammbaum zählt voll, eine Stufe später halb', () => {
    expect(gain(3, 'myosin', 'dps')).toBeCloseTo(full, 6);
    expect(gain(4, 'myosin', 'dps')).toBeCloseTo(half, 6);
    expect(gain(4, 'spektrin', 'hp')).toBeCloseTo(half, 6);
  });
  it('jede Stufe bringt weiter etwas', () => { expect(st(3, { mur: 5 }).hp).toBeGreaterThan(st(3, { mur: 4 }).hp); });
});

describe('296: Spieldauer je Stufe', () => {
  it('neues Spiel merkt den Beginn, die Evolution den Wechsel', () => {
    const s = newGame(1000);
    expect(s.prestige.steps).toEqual([{ at: 1000, gen: 1 }]);
    s.prestige.generation = 11;
    s.prestige.dna = D(1e30);
    s.prestige.asgard = true;
    for (let i = 0; i < 400 && s.prestige.stage === 1; i++) for (const g of GENES) if ((g.stage ?? 1) === 1 && buyGene(s, g.id) && s.prestige.stage > 1) break;
    expect(s.prestige.stage).toBe(2);
    expect(s.prestige.steps).toHaveLength(2);
    expect(s.prestige.steps[1].gen).toBe(11);
    expect(Math.abs(s.prestige.steps[1].at! - Date.now())).toBeLessThan(5000);
    expect(fromJSON(serialize(s)).prestige.steps).toEqual(s.prestige.steps);
  });
  it('Dauer und Generationen, spätere Stufen offen', () => {
    const s = newGame(0);
    s.prestige.stage = 2; s.prestige.generation = 14; s.prestige.steps = [{ at: 0, gen: 1 }, { at: 11 * DAY * 1000, gen: 11 }];
    const [a, b, c] = stageSpans(s, 13 * DAY * 1000);
    expect([a.time, a.gens, a.now]).toEqual([11 * DAY, 10, false]);
    expect([b.time, b.gens, b.now]).toEqual([2 * DAY, 4, true]);
    expect([c.reached, c.time, c.gens]).toEqual([false, null, null]);
    expect(totalPlayTime(s, 13 * DAY * 1000)).toBe(13 * DAY);
  });
  const old = (history: ChronEntry[], stage: 1 | 2 | 3 | 4, generation: number, stageStart: number) => {
    const s = newGame(0);
    Object.assign(s.prestige, { stage, generation, stageStart, history });
    s.run.started = 100 * DAY * 1000;
    return s;
  };
  it('alter Spielstand mit vollständiger Chronik: alles zurückgerechnet', () => {
    const s = old([entry(1, 1, 2), entry(2, 1, 1), entry(3, 2, 4, { events: ['Evolution: Proto-Eukaryot'] }), entry(4, 3, 3)], 3, 5, 4);
    const raw = JSON.parse(serialize(s)); delete raw.prestige.steps;
    const t = fromJSON(JSON.stringify(raw));
    expect(t.prestige.steps.map((x) => [x.at! / 1000 / DAY, x.gen])).toEqual([[90, 1], [93, 3], [97, 4]]);
    expect(t.prestige.steps.every((x) => x.est)).toBe(true);
  });
  it('ohne echte Dauer (vor v0.39.0) zählt die gespielte Zeit', () => {
    const s = old([entry(1, 1, 2, { real: undefined })], 1, 2, 1);
    expect(estimateSteps(s)[0].at).toBe(98 * DAY * 1000);
  });
  it('unvollständige Chronik: Beginn unbekannt, belegte Wechsel bleiben', () => {
    const s = old([entry(7, 2, 2), entry(8, 3, 3)], 3, 9, 8);
    s.prestige.steps = estimateSteps(s);
    expect(s.prestige.steps).toMatchObject([{ at: null, gen: 1 }, { at: null, gen: null }, { at: 97 * DAY * 1000, gen: 8 }]);
    expect(totalPlayTime(s)).toBeNull();
    const sp = stageSpans(s, 101 * DAY * 1000);
    expect(sp.map((x) => x.time)).toEqual([null, null, 4 * DAY, null]);
    expect(sp.map((x) => x.gens)).toEqual([null, null, 2, null]);
  });
  it('eine Lücke in der Chronik beendet das Zurückrechnen', () => {
    const s = old([entry(1, 1, 2), entry(4, 1, 3)], 1, 5, 1);
    expect(estimateSteps(s)).toEqual([{ at: null, gen: 1 }]);
  });
  it('Generationswechsel ändert die Zeitpunkte nicht', () => {
    const s = newGame(5);
    s.run.biomass = s.run.maxBiomass = D('1e30');
    expect(prestige(s)).toBeGreaterThan(0);
    expect(s.prestige.steps).toEqual([{ at: 5, gen: 1 }]);
  });
  it('lange Dauer kurz', () => { expect([fmtDays(3 * DAY + 7300), fmtDays(DAY - 1), fmtDays(90)]).toEqual(['3 d 2 h', '23 h 59 min', '1 min 30 s']); });
});

describe('298: Zahlenformat, überall drei gültige Stellen', () => {
  it.each([[0, '0'], [15, '15'], [999, '999'], [2.5, '2,50'], [12.34, '12,3'], [0.5, '0,5'], [1200, '1,20 k'], [45e6, '45,0 M'], [7.8e9, '7,80 G'], [780e12, '780 T'], [999.4e12, '999 T'], [2.7e16, '2,70e16'], ['9.999e15', '1,00e16'], ['5.1e19', '5,10e19'], [-1234, '−1,23 k'], [999.7, '1,00 k']] as [number | string, string][])('%s → %s', (x, t) => { expect(fmt(x)).toBe(t); });
  it('keine Kürzel über T', () => { for (let e = 15; e < 40; e++) expect(fmt(`3e${e}`)).toBe(`3,00e${e}`); });
  it('Massen und Flächen', () => {
    expect([12, 93.2e15, 4.1e20, 113e12].map(fmtMass)).toEqual(['12 pg', '93,2 kg', '410 t', '113 g']);
    expect(fmtArea(9.5e10)).toBe('9,50 dm²');
  });
});

describe('298: Gruppen-Kauf „Alle +1“ und Stufen-Marke', () => {
  const fighter = () => { const s = newGame(0); s.run.creatures = 3; s.run.enzymeEra = true; s.run.proteins = s.run.fremdgene = s.run.enzStock = D(1e12); return s; };
  it('hebt jedes Merkmal um eine Stufe zum gezeigten Preis', () => {
    const s = fighter(), p = bulkPlan(s, 'trait');
    expect(p.n).toBe(TRAITS.length);
    expect(buyBulk(s, 'trait')).toBe(TRAITS.length);
    expect(TRAITS.every((t) => s.run.traits[t.id] === 1)).toBe(true);
    expect(s.run.proteins.toNumber()).toBeCloseTo(1e12 - p.cost.toNumber(), 0);
    expect(s.run.fremdgene.toNumber()).toBeCloseTo(1e12 - p.genes.toNumber(), 0);
    expect(buyBulk(s, 'cenz')).toBe(2);
  });
  it('kauft nichts, wenn das Ganze nicht reicht', () => {
    const s = fighter(); s.run.fremdgene = D(0);
    expect(buyBulk(s, 'trait')).toBe(0);
    expect(TRAITS.every((t) => s.run.traits[t.id] === 0)).toBe(true);
  });
  it('Labor: bezahlbare Ausbauten, billigste zuerst, je eine Stufe, nie mehr als der Vorrat', () => {
    const s = newGame(0);
    s.prestige.stage = 2; s.prestige.genes.kernhuelle = s.prestige.genes.cofaktor = 1;
    for (const k in s.run.synth.cof) s.run.synth.cof[k as 'nad'] = 5;
    const plan = affordUps(s), cost = plan.map((id) => upCost(s, id));
    expect(plan.length).toBeGreaterThan(1);
    expect([...cost].sort((a, b) => a - b)).toEqual(cost);
    expect(new Set(plan).size).toBe(plan.length);
    const used: Record<string, number> = {};
    plan.forEach((id, i) => upCofs(id).forEach((k) => (used[k] = (used[k] ?? 0) + cost[i])));
    expect(buyAllUps(s)).toEqual(plan);
    for (const k in used) expect(s.run.synth.cof[k as 'nad']).toBe(5 - used[k]);
  });
  it('Marke bis zum nächsten Meilenstein oder Knick', () => {
    expect([goalMark(blockGoal(62)), blockGoal(62).from]).toEqual(['62 / 70', 60]);
    expect([goalMark(labGoal('nadpool', 82)), labGoal('nadpool', 82).text]).toEqual(['82 / 100', '×1,2 bei 100']);
    expect(goalMark(knickGoal(12, 25))).toBe('12 / 25');
    expect([goalMark(knickGoal(30, 25)), goalFrac(knickGoal(30, 25))]).toEqual(['30', 1]);
  });
  it('Sortierung wird gespeichert, alte Spielstände starten mit Standard', () => {
    const s = newGame(0); s.settings.sort.lab = 'cost';
    expect(fromJSON(serialize(s)).settings.sort).toEqual({ up: 'std', trait: 'std', lab: 'cost' });
    const raw = JSON.parse(serialize(s)); delete raw.settings.sort;
    expect(fromJSON(JSON.stringify(raw)).settings.sort).toEqual({ up: 'std', trait: 'std', lab: 'std' });
  });
});

// v0.70.0: Zellverbund, Schritt 2 von 3: Reichweite, Wanderzellen, Fruchtkörper, „Sporen keimen“, Lebensräume, Gene
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D, fmtArea } from '../num';
import { AREA, CELL_TYPES, FRUIT, GENE, GENES, HABITATS } from '../data';
import { cellCount, cellWork, foodMult, fruitActive, fruitTime, fruitYield, globalMult, habitatAt, habitatMult, habitatNow, newHabitats, reachFood, reachRate, seeHabitats, sporeSeed, tick } from '../tick';
import { buyCell, buyGene, evolve4, geneOpen, prestige, quoteCell, quoteFruit, startFruit } from '../actions';
import { fromJSON, serialize } from '../save';
import { simulateOffline } from '../offline';
import { cellScene } from '../cellScene';
import { resStatus } from '../../ui/resStatus';
import { wechselText, wechselWort } from '../../ui/wechsel';

function euk(): GameState {
  const s = newGame(0);
  const p = s.prestige;
  p.stage = 3; p.generation = 40; p.stageStart = 30; p.asgard = p.alpha = p.wimper = p.mimi = true; p.o2Event = true;
  for (const g of GENES) if ((g.stage ?? 1) < 4 && !g.soon) p.genes[g.id] = Math.min(g.max, 5);
  p.genome = D(1e15); p.dna = D(1e30);
  s.run = newRun(p);
  return s;
}
function verbund(n = 20): GameState {
  const s = euk();
  evolve4(s);
  for (const id of ['zytoplasma', 'membran', 'ribosom', 'fettsaeure'] as const) s.run.structures[id].count = 20;
  for (const c of CELL_TYPES) s.run.cells[c.id].n = n;
  s.run.biomass = D(1e30); s.run.camp = D(1e30);
  tick(s, 0.1);
  return s;
}
/** Fruchtkörper starten und fertig werden lassen */
function finish(s: GameState) {
  expect(startFruit(s)).toBe(true);
  for (let i = 0; i < 1000 && fruitActive(s); i++) tick(s, 10);
}

describe('Reichweite und Wanderzellen', () => {
  it('Wanderzellen erzeugen laufend Fläche, ohne sie wächst nichts', () => {
    const s = verbund();
    s.run.cells.wander.n = 0;
    const r0 = s.run.reach;
    tick(s, 10);
    expect(s.run.reach).toBe(r0);
    s.run.cells.wander.n = 0;
    expect(buyCell(s, 'wander', 5)).toBe(true);
    const rate = reachRate(s);
    expect(rate).toBeCloseTo(cellWork(s, 'wander'), 9);
    tick(s, 10);
    expect(s.run.reach - r0).toBeCloseTo(rate * 10, 3);
    expect(s.live.reachRate).toBeCloseTo(reachRate(s), 9);
  });
  it('mehr Fläche, mehr erreichbare Glukose, aber gedämpft', () => {
    const s = verbund();
    s.run.reach = 0;
    const f0 = foodMult(s);
    expect(reachFood(s)).toBe(1);
    s.run.reach = AREA.mm2 * 0.99;
    const f1 = foodMult(s);
    s.run.reach = AREA.mm2 * 9.9;
    const f2 = foodMult(s);
    expect(f1).toBeGreaterThan(f0);
    expect(f2 / f1).toBeGreaterThan(1);
    expect(f2 / f1).toBeLessThan(2); // zehnfache Fläche, weniger als doppelt so viel Zucker
  });
  it('vor Stufe 4 ohne jede Wirkung', () => {
    const s = euk();
    s.run.reach = 1e15; s.run.cells.wander.n = 100; s.run.biomass = D(1e30); s.run.camp = D(1e30);
    expect(reachFood(s)).toBe(1);
    expect(habitatNow(s)).toBe(0);
    expect(habitatMult(s, 'alles')).toBe(1);
    expect(reachRate(s)).toBe(0);
    expect(startFruit(s)).toBe(false);
    expect(sporeSeed(s).total).toBe(0);
  });
  it('Anzeige wechselt die Einheit', () => {
    expect([0, 500, 5e4, 1.5e6, 2.5e8, 3e10, 1e12].map(fmtArea)).toEqual(['0 µm²', '500 µm²', '0,05 mm²', '1,50 mm²', '2,50 cm²', '3,00 dm²', '1,00 m²']);
    expect(fmtArea(999.99e6)).toBe('10,0 cm²');
    expect(resStatus(verbund()).find((x) => x.id === 'reichweite')?.show).toBe(true);
    expect(resStatus(euk()).find((x) => x.id === 'reichweite')?.show).toBe(false);
  });
});

describe('Fruchtkörper', () => {
  it('kostet Biomasse und cAMP, dauert einige Minuten, bringt dann einen Sprung; die Zellen bleiben', () => {
    const s = verbund();
    s.run.cells.wander.n = 0;
    const q = quoteFruit(s), bio = s.run.biomass, camp = s.run.camp, n = cellCount(s), reach = s.run.reach;
    expect(q.bio.gt(0) && q.camp.gt(0)).toBe(true);
    expect(q.time).toBeGreaterThanOrEqual(300);
    expect(q.time).toBeLessThanOrEqual(1800);
    expect(startFruit(s)).toBe(true);
    expect(bio.sub(s.run.biomass).eq(bio.sub(bio.sub(q.bio)))).toBe(true);
    expect(s.run.camp.eq(camp.sub(q.camp))).toBe(true);
    tick(s, q.time / 2);
    expect(s.run.reach).toBe(reach);
    expect(cellScene(s).colony!.fruit).toBeCloseTo(0.5, 6);
    tick(s, q.time / 2 + 1);
    expect(s.run.reach - reach).toBeCloseTo(q.area, 3);
    expect(s.run.fruits).toBe(1);
    expect(cellCount(s)).toBe(n);
    expect(cellScene(s).colony!.fruit).toBeUndefined();
  });
  it('immer nur einer gleichzeitig; ohne genug Zellen oder Vorrat keiner', () => {
    const s = verbund();
    expect(startFruit(s)).toBe(true);
    const bio = s.run.biomass;
    expect(quoteFruit(s).why).toBe('busy');
    expect(startFruit(s)).toBe(false);
    expect(s.run.biomass.eq(bio)).toBe(true);
    expect(quoteFruit(verbund(0)).why).toBe('cells');
    const p = verbund();
    p.run.camp = D(0);
    expect(quoteFruit(p).okCamp).toBe(false);
    expect(startFruit(p)).toBe(false);
  });
  it('läuft offline weiter und steht im Bericht', () => {
    const s = verbund();
    startFruit(s);
    const area = s.run.fruit.area;
    const rep = simulateOffline(s, 2 * 3600)!;
    expect(fruitActive(s)).toBe(false);
    expect(rep.fruits).toBe(1);
    expect(rep.reach).toBeGreaterThan(area);
  });
  it('Sporen und Fläche hängen an der Größe beim Start, 80 % werden Sporen', () => {
    const s = verbund(20);
    expect(fruitYield(s).spores).toBe(Math.floor(120 * FRUIT.spores));
    startFruit(s);
    const spores = s.run.fruit.spores;
    s.run.cells.fress.n = 5000; // später dazugekommene Zellen zählen nicht
    while (fruitActive(s)) tick(s, 60);
    expect(s.run.bestFruit.spores).toBe(spores);
    expect(s.run.bestFruit.mix.fress).toBe(20);
  });
  it('gemerkt wird der beste: ein kleinerer verschlechtert nichts', () => {
    const s = verbund(50);
    finish(s);
    const best = { ...s.run.bestFruit, mix: { ...s.run.bestFruit.mix } };
    for (const c of CELL_TYPES) s.run.cells[c.id].n = 5;
    s.run.cells.fress.n = 40;
    finish(s);
    expect(s.run.bestFruit.spores).toBe(best.spores);
    expect(s.run.bestFruit.mix).toEqual(best.mix);
    expect(s.run.bestFruit.area).toBeGreaterThan(best.area);
  });
});

describe('Sporen keimen', () => {
  it('nächste Generation beginnt mit Startzellen (verteilt wie der Verbund) und Startfläche', () => {
    const s = verbund(40);
    s.run.cells.fress.n = 90;
    s.run.maxBiomass = D(1e30);
    finish(s);
    const seed = sporeSeed(s), reach = s.run.bestFruit.area, gen = s.prestige.generation;
    expect(seed.total).toBe(Math.round(Math.pow(s.run.bestFruit.spores, FRUIT.startPow)));
    expect(Object.values(seed.cells).reduce((a, b) => a + b, 0)).toBe(seed.total);
    expect(seed.cells.fress).toBeGreaterThan(seed.cells.signal);
    expect(seed.cells.schutz).toBeGreaterThan(0);
    expect(prestige(s)).toBeGreaterThan(0);
    expect(s.prestige.generation).toBe(gen + 1);
    expect(cellCount(s)).toBe(seed.total);
    expect(s.run.cells.fress.n).toBe(seed.cells.fress);
    expect(s.run.reach).toBeCloseTo(reach * FRUIT.startArea, 3);
    // der beste Fruchtkörper gilt je Generation
    expect(s.run.bestFruit.spores).toBe(0);
    expect(s.run.fruits).toBe(0);
    expect(s.prestige.history.at(-1)!.events.some((e) => e.startsWith('Bester Fruchtkörper'))).toBe(true);
  });
  it('10.000 Sporen geben rund 400 Startzellen (v0.71.0, vorher 100)', () => {
    const s = verbund();
    s.run.bestFruit = { spores: 10000, area: 4e8, mix: { ...s.run.bestFruit.mix, fress: 1, signal: 1 } };
    expect(sporeSeed(s).total).toBe(398);
    expect(sporeSeed(s).cells.fress).toBe(199);
  });
  it('ohne Fruchtkörper beginnt der Lauf bei null; ein unfertiger zählt nicht', () => {
    const s = verbund();
    s.run.maxBiomass = D(1e30);
    startFruit(s);
    expect(prestige(s)).toBeGreaterThan(0);
    expect(cellCount(s)).toBe(0);
    expect(s.run.reach).toBe(0);
    expect(fruitActive(s)).toBe(false);
  });
  it('Startzellen zählen nicht beim Preis (v0.71.0): Die nächste Zelle kostet so viel wie ohne sie', () => {
    const a = verbund(0), b = verbund(0);
    a.run.cells.fress.n = a.run.cells.fress.seed = 50;
    expect(quoteCell(a, 'fress', 1).cost.eq(quoteCell(b, 'fress', 1).cost)).toBe(true);
    buyCell(a, 'fress', 5); buyCell(b, 'fress', 5);
    expect(a.run.cells.fress.n).toBe(55);
    expect(quoteCell(a, 'fress', 1).cost.eq(quoteCell(b, 'fress', 1).cost)).toBe(true);
  });
  it('Texte heißen in Stufe 4 „Keimen“, davor bleibt „Wechsel“', () => {
    expect(wechselWort(3)).toBe('beim Wechsel');
    expect(wechselWort(4)).toBe('beim Keimen');
    expect(wechselText(4, 'mehr DNA beim Generationswechsel.')).toBe('mehr DNA beim Keimen der Sporen.');
    expect(wechselText(3, 'mehr DNA beim Generationswechsel.')).toBe('mehr DNA beim Generationswechsel.');
  });
});

describe('Lebensräume', () => {
  it('schalten genau an ihren Flächen frei', () => {
    expect(HABITATS.map((h) => h.name)).toEqual(['Bodenkrümel', 'Laubstreu', 'Waldboden', 'Tierkot', 'Baumstumpf', 'Waldlichtung']);
    expect(HABITATS.map((h) => h.at)).toEqual([0, 1e6, 5e8, 2.5e9, 2e10, 1e12]);
    HABITATS.forEach((h, i) => {
      expect(habitatAt(h.at)).toBe(i);
      if (i) expect(habitatAt(h.at * 0.999)).toBe(i - 1);
    });
  });
  it('ihre Boni wirken, alle erreichten zusammen', () => {
    const s = verbund();
    s.run.structures.membran.count = 5000; // genug ATP für alle Zellen
    const at = (reach: number) => { s.run.reach = reach; return s; };
    expect(habitatMult(at(9e5), 'biomasse')).toBe(1);
    const bio0 = (tick(s, 0.001), s.live.cells.bio);
    expect(habitatMult(at(1e6), 'biomasse')).toBe(HABITATS[1].boosts.biomasse);
    tick(s, 0.001);
    expect(s.live.cells.bio / bio0).toBeCloseTo(1.5, 2);
    const store = cellWork(s, 'speicher');
    expect(cellWork(at(HABITATS[2].at), 'speicher') / store).toBeCloseTo(1.5, 9);
    const sugar = foodMult(at(HABITATS[3].at * 0.9999), 0);
    expect(foodMult(at(HABITATS[3].at), 0) / sugar).toBeCloseTo(2, 2);
    const reach = reachRate(s);
    expect(reachRate(at(HABITATS[4].at)) / reach).toBeCloseTo(2, 9);
    const all = globalMult(s);
    expect(globalMult(at(1e12)) / all).toBeCloseTo(2, 9);
    expect(habitatMult(s, 'biomasse')).toBe(1.5);
  });
  it('das Fenster meldet jeden neuen Lebensraum einmal, auch über Generationen', () => {
    const s = verbund();
    s.run.reach = HABITATS[2].at;
    tick(s, 0.1);
    expect(newHabitats(s).map((h) => h.id)).toEqual(['laub', 'wald']);
    seeHabitats(s);
    expect(newHabitats(s)).toEqual([]);
    s.run.maxBiomass = D(1e30);
    prestige(s);
    expect(habitatNow(s)).toBe(0);
    s.run.reach = 2e6;
    tick(s, 0.1);
    expect(newHabitats(s)).toEqual([]);
    s.run.reach = HABITATS[3].at;
    tick(s, 0.1);
    expect(newHabitats(s).map((h) => h.id)).toEqual(['kot']);
  });
});

describe('Stammbaum 4: Wanderung und Fruchtkörper', () => {
  it('sechs neue Gene in ihrer Reihenfolge', () => {
    const s = verbund();
    for (const id of ['phototaxis', 'schleim', 'dif1', 'stiel', 'sporenhuelle'] as const) expect(geneOpen(s, id), id).toBe(false);
    for (const id of ['chemotaxis', 'phototaxis', 'schleim', 'acaA', 'carA', 'pdsA', 'dif1', 'stiel', 'sporenhuelle'] as const) expect(buyGene(s, id), id).toBe(true);
  });
  it('jedes Gen wirkt', () => {
    const s = verbund();
    s.run.structures.membran.count = 3000; tick(s, 0.1); // genug ATP für die Wanderzellen (Punkt 288: mehr Aminosäuren, mehr Proteinsynthese)
    s.run.reach = 0;
    const g = s.prestige.genes;
    const r0 = reachRate(s), y0 = fruitYield(s), q0 = quoteFruit(s), t0 = fruitTime(s);
    g.chemotaxis = 1;
    expect(reachRate(s) / r0).toBeCloseTo(GENE.chemotaxis.mult, 9);
    expect(fruitYield(s).area).toBe(y0.area);
    g.schleim = 1;
    expect(reachRate(s) / r0).toBeCloseTo(GENE.chemotaxis.mult * GENE.schleim.mult, 9);
    g.phototaxis = 1;
    expect(fruitYield(s).area / y0.area).toBeCloseTo(GENE.phototaxis.mult, 9);
    g.dif1 = 1;
    expect(quoteFruit(s).bio.div(q0.bio).toNumber()).toBeCloseTo(GENE.dif1.mult, 9);
    expect(quoteFruit(s).camp.div(q0.camp).toNumber()).toBeCloseTo(GENE.dif1.mult, 9);
    g.stiel = 1;
    expect(fruitTime(s) / t0).toBeCloseTo(GENE.stiel.mult, 9);
    g.stiel = GENE.stiel.max;
    expect(fruitTime(s)).toBeGreaterThanOrEqual(300);
    g.sporenhuelle = 1;
    expect(fruitYield(s).spores).toBe(Math.floor(120 * FRUIT.spores * GENE.sporenhuelle.mult));
    expect(fruitYield(s).area / y0.area).toBeCloseTo(GENE.phototaxis.mult * GENE.sporenhuelle.mult, 9);
  });
});

describe('Spielstand', () => {
  it('ein Stand aus v0.69.0 ohne die neuen Felder lädt und läuft weiter', () => {
    const s = verbund();
    const old = JSON.parse(serialize(s));
    for (const k of ['reach', 'fruit', 'fruits', 'bestFruit']) delete old.run[k];
    delete old.prestige.habitat; delete old.prestige.habSeen;
    for (const g of ['chemotaxis', 'phototaxis', 'schleim', 'dif1', 'stiel', 'sporenhuelle']) delete old.prestige.genes[g];
    const n = fromJSON(JSON.stringify(old));
    tick(n, 1);
    expect(n.run.reach).toBeGreaterThan(0);
    expect(n.prestige.genes.dif1).toBe(0);
    expect(startFruit(n)).toBe(true);
    tick(n, 1);
    expect(Number.isFinite(n.run.biomass.toNumber())).toBe(true);
  });
  it('ein laufender Fruchtkörper übersteht Speichern und Laden', () => {
    const s = verbund();
    startFruit(s);
    tick(s, 100);
    const n = fromJSON(serialize(s));
    expect(n.run.fruit).toEqual(s.run.fruit);
    expect(n.run.reach).toBe(s.run.reach);
  });
});

// v0.69.0: Zellverbund, Schritt 1 von 3 (Grundgerüst): Stufe 4, Zelltypen, cAMP, Stammbaum 4 (Zweig Signale)
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D } from '../num';
import { CELL_BUFFER, CELL_LEVEL, CELL_TYPES, GENE, GENES, STRUCTURES, TREE4_SOON, genesOf } from '../data';
import { campRate, cellAtp, cellBuffer, cellCount, cellWork, stageOf, tick } from '../tick';
import { autoBuy, autoCellEntries, autoKey, branchPlan, bulkPlan, buyBulk, buyCell, buyCellLevel, buyGene, cellTypesOf, dnaGain, evolve3, evolve4, geneCost, geneOpen, gateMissing, prestige, quoteCell, quoteCellLevel, quoteStructure, setAuto, setAutoAll, structDef } from '../actions';
import { fromJSON, serialize } from '../save';
import { cellScene, colonyShown } from '../cellScene';
import { colonyOrder } from '../../ui/colonyDraw';
import { barCols, resStatus } from '../../ui/resStatus';
import { simulateOffline } from '../offline';
import { symbiontOpen } from '../symbionts';

function euk(): GameState {
  const s = newGame(0);
  const p = s.prestige;
  p.stage = 3; p.generation = 40; p.stageStart = 30; p.asgard = p.alpha = p.wimper = p.mimi = true; p.o2Event = true;
  for (const g of GENES) if ((g.stage ?? 1) < 4 && !g.soon) p.genes[g.id] = Math.min(g.max, 5);
  p.genome = D(1e15); p.dna = D(1e20); p.symb.chlorella = 4;
  s.run = newRun(p);
  return s;
}
/** Stufe 4 mit laufendem Kern; nur in Tests, im Spiel führt noch kein Weg dorthin */
function verbund(): GameState {
  const s = euk();
  evolve4(s);
  for (const id of ['zytoplasma', 'membran', 'ribosom', 'fettsaeure'] as const) s.run.structures[id].count = 20;
  s.run.biomass = D(1e9);
  tick(s, 0.1);
  return s;
}

describe('Stufe 4 ist für Spieler noch nicht erreichbar', () => {
  it('csaA bleibt „kommt bald“: auch mit Mimivirus-Sieg, allen Eltern und unbegrenzt DNA nicht kaufbar', () => {
    const s = euk();
    s.prestige.dna = D('1e300');
    expect(GENE.csaA.soon).toBe(true);
    expect(gateMissing(s, GENE.csaA.gate)).toBeNull();
    for (const p of GENE.csaA.parents) expect(s.prestige.genes[p], p).toBeGreaterThan(0);
    expect(geneOpen(s, 'csaA')).toBe(false);
    expect(buyGene(s, 'csaA')).toBe(false);
    expect(branchPlan(s, 'erbgut', 3).ids).not.toContain('csaA');
    expect(stageOf(s)).toBe(3);
  });
  it('vor Stufe 4: keine Zelltypen, kein cAMP, keine Gene aus Stammbaum 4, Leiste und Bild unverändert', () => {
    const s = euk();
    s.run.structures.zytoplasma.count = 10; s.run.biomass = D(1e30); s.run.camp = D(1e30);
    tick(s, 10);
    expect(cellTypesOf(s)).toEqual([]);
    expect(buyCell(s, 'fress')).toBe(false);
    expect(buyCellLevel(s, 'fress')).toBe(false);
    expect(campRate(s)).toEqual({ core: 0, signal: 0 });
    expect(geneOpen(s, 'acaA')).toBe(false);
    expect(autoCellEntries(s)).toEqual([]);
    expect(barCols(3)).toEqual(['biomasse', 'protein', 'enzym', 'lipid']);
    expect(cellScene(s).colony).toBeUndefined();
  });
});

describe('Übergang evolve4', () => {
  it('behält alles Dauerhafte und setzt Anzahlen und Vorräte auf 0', () => {
    const s = euk();
    s.run.structures.zytoplasma.count = 50; s.run.biomass = D(1e12); s.run.proteins = D(1e9);
    s.run.synth.up.tempo = 7; s.run.synth.cof.nad = 123; s.settings.autoAdvance = false;
    const genes = { ...s.prestige.genes };
    evolve4(s);
    expect(stageOf(s)).toBe(4);
    expect(s.prestige.dna.toNumber()).toBe(1e20);
    expect(s.prestige.genome.toNumber()).toBe(1e15);
    expect(s.prestige.genes).toEqual(genes);
    expect(s.prestige.genes.mito).toBeGreaterThan(0);
    expect(s.prestige.symb.chlorella).toBe(4);
    expect(s.run.synth.up.tempo).toBe(7);
    expect(s.run.synth.cof.nad).toBe(123);
    expect(s.settings.autoAdvance).toBe(false);
    expect(s.run.biomass.toNumber()).toBe(0);
    expect(s.run.proteins.toNumber()).toBe(0);
    expect(cellCount(s)).toBe(0);
    expect(s.run.camp.toNumber()).toBe(0);
    expect(s.settings.seenVerbund).toBe(false);
  });
  it('alles kostet mehr, der Wechsel bringt aber mehr DNA als mit demselben Lauf in Stufe 3', () => {
    const a = euk(), b = euk();
    evolve4(b);
    expect(quoteStructure(b, 'zytoplasma', 1).cost.gt(quoteStructure(a, 'zytoplasma', 1).cost)).toBe(true);
    for (const s of [a, b]) { s.run.biomass = D(1e24); s.run.maxBiomass = D(1e24); s.run.structures.nukleoid.count = 5; }
    expect(dnaGain(b)).toBeGreaterThan(dnaGain(a));
  });
  it('ein Generationswechsel bleibt in Stufe 4, Zellen und cAMP beginnen neu', () => {
    const s = verbund();
    buyCell(s, 'fress', 5);
    s.run.biomass = D(1e30); s.run.maxBiomass = D(1e30);
    expect(prestige(s)).toBeGreaterThan(0);
    expect(stageOf(s)).toBe(4);
    expect(cellCount(s)).toBe(0);
  });
  it('alle Strukturen des Eukaryoten gibt es auch im Kern', () => {
    const e = euk(), s = verbund();
    for (const d of STRUCTURES) if (!d.stages || d.stages.includes(3)) {
      if (d.stages) expect(d.stages, d.id).toContain(4);
      expect(structDef(s, d.id).name, d.id).toBe(structDef(e, d.id).name);
    }
  });
  it('im Zellverbund kommen keine neuen Endosymbionten dazu', () => {
    const s = verbund();
    s.run.highestWave = 80;
    expect(symbiontOpen(s, 'chlorella')).toBe(false);
  });
});

describe('Zelltypen', () => {
  it('fünf Typen kaufbar (Wanderzellen seit v0.70.0), Schutzzellen „kommt bald“', () => {
    expect(cellTypesOf(verbund())).toEqual(['fress', 'energie', 'speicher', 'signal', 'wander']);
    expect(CELL_TYPES.filter((c) => c.soon).map((c) => c.id)).toEqual(['schutz']);
  });
  it('Zellteilung kostet Biomasse, eine Typ-Stufe cAMP und gilt für alle Zellen des Typs', () => {
    const s = verbund();
    const bio = s.run.biomass, q = quoteCell(s, 'fress', 5);
    expect(buyCell(s, 'fress', 5)).toBe(true);
    expect(s.run.biomass.toNumber()).toBeCloseTo(bio.sub(q.cost).toNumber(), 3);
    expect(s.run.cells.fress.n).toBe(5);
    const w = cellWork(s, 'fress');
    s.run.camp = D(0);
    expect(buyCellLevel(s, 'fress', 1)).toBe(false);
    s.run.camp = quoteCellLevel(s, 'fress', 1).cost;
    const b2 = s.run.biomass;
    expect(buyCellLevel(s, 'fress', 1)).toBe(true);
    expect(s.run.camp.toNumber()).toBeCloseTo(0, 6);
    expect(s.run.biomass.eq(b2)).toBe(true);
    expect(cellWork(s, 'fress') / w).toBeCloseTo(CELL_LEVEL.mult, 9);
  });
  it('jeder Typ liefert das Seine', () => {
    const rates = (id?: 'fress' | 'energie' | 'speicher' | 'signal') => {
      const s = verbund();
      if (id) s.run.cells[id].n = 50;
      tick(s, 0.1);
      const L = s.live;
      return { bio: L.biomassRate.toNumber(), atp: L.atpSupply, lipid: L.lipidRate, camp: L.campRate, cells: { ...L.cells } };
    };
    const a = rates();
    const f = rates('fress'), e = rates('energie'), sp = rates('speicher'), si = rates('signal');
    expect(f.bio).toBeGreaterThan(a.bio);
    expect(e.atp - a.atp).toBeCloseTo(e.cells.atp, 0);
    expect(e.cells.atp).toBeGreaterThan(0);
    expect(sp.lipid).toBeGreaterThan(a.lipid);
    expect(si.camp).toBeGreaterThan(a.camp);
    expect(a.camp).toBeGreaterThan(0); // Grundmenge der Kernzellen
  });
  it('Speicherzellen mildern ATP-Mangel, höchstens zur Hälfte', () => {
    const lack = (n: number) => {
      const s = verbund();
      s.run.structures.membran.count = 1; s.run.structures.zytoplasma.count = 400; s.run.cells.speicher.n = n;
      tick(s, 0.1);
      return s.live;
    };
    const a = lack(0), b = lack(60);
    expect(a.atpSupply).toBeLessThan(a.atpDemand);
    expect(b.sinkEff.wachstum).toBeGreaterThan(a.sinkEff.wachstum);
    expect(b.cells.buffer).toBeGreaterThan(0);
    const s = verbund();
    s.run.cells.speicher.n = 1e9;
    expect(cellBuffer(s)).toBeLessThanOrEqual(CELL_BUFFER.max);
  });
  it('„Alle +1“ und Auto-Kauf', () => {
    const s = verbund();
    expect(bulkPlan(s, 'cell').n).toBe(5);
    expect(buyBulk(s, 'cell')).toBe(5);
    expect(cellCount(s)).toBe(5);
    s.run.camp = D(1e6);
    expect(buyBulk(s, 'cellLvl')).toBe(5);
    s.run.biomass = D(1e12);
    setAutoAll(s, true, 'cell');
    expect(autoBuy(s, 10)).toBeGreaterThan(0);
    expect(cellCount(s)).toBe(10);
    setAutoAll(s, false, 'cell');
    setAuto(s, autoKey.cell('signal'), true);
    autoBuy(s, 10);
    expect(s.run.cells.signal.n).toBe(3);
    expect(s.run.cells.fress.n).toBe(2);
  });
  it('offline arbeiten die Zelltypen weiter', () => {
    const s = verbund();
    buyCell(s, 'signal', 5);
    const c = s.run.camp;
    simulateOffline(s, 3600);
    expect(s.run.camp.gt(c)).toBe(true);
    expect(Number.isFinite(s.run.camp.toNumber())).toBe(true);
  });
});

describe('Stammbaum 4: Zweig Signale', () => {
  it('acaA: mehr cAMP, carA: günstigere Stufen, pdsA: alle Zelltypen stärker', () => {
    const s = verbund();
    for (const c of ['fress', 'energie', 'speicher', 'signal'] as const) s.run.cells[c].n = 10;
    s.prestige.dna = D(1e30);
    const camp = campRate(s), cost = quoteCellLevel(s, 'fress', 1).cost;
    expect(geneOpen(s, 'pdsA')).toBe(false); // braucht acaA und carA
    expect(buyGene(s, 'acaA')).toBe(true);
    expect(campRate(s).core / camp.core).toBeCloseTo(GENE.acaA.mult, 9);
    expect(campRate(s).signal / camp.signal).toBeCloseTo(GENE.acaA.mult, 9);
    expect(buyGene(s, 'carA')).toBe(true);
    expect(quoteCellLevel(s, 'fress', 1).cost.lt(cost)).toBe(true);
    const work = ['fress', 'energie', 'speicher', 'signal'].map((c) => cellWork(s, c as 'fress'));
    const atp = cellAtp(s, 1);
    expect(buyGene(s, 'pdsA')).toBe(true);
    ['fress', 'energie', 'speicher', 'signal'].forEach((c, i) => expect(cellWork(s, c as 'fress') / work[i]).toBeCloseTo(GENE.pdsA.mult, 9));
    expect(cellAtp(s, 1)).toBeGreaterThan(atp);
  });
  it('eigener Kostenmaßstab; verdeckte Plätze liegen nicht auf Genen', () => {
    const s = verbund();
    expect(geneCost(s, 'acaA').toNumber()).toBeGreaterThan(1e12);
    const taken = genesOf(4).map((g) => `${g.tier}:${g.col}`);
    for (const x of TREE4_SOON) for (const g of genesOf(4)) if (g.tier === x.tier) expect(Math.abs(g.col - x.col), `${x.branch} ${x.tier}`).toBeGreaterThanOrEqual(1);
    expect(new Set([...taken, ...TREE4_SOON.map((x) => `${x.tier}:${x.col}`)]).size).toBe(taken.length + TREE4_SOON.length);
  });
});

describe('Spielstand und Anzeige', () => {
  it('ein Stand ohne die neuen Felder lädt fehlerfrei und läuft weiter', () => {
    const s = euk();
    const old = JSON.parse(serialize(s));
    delete old.run.cells; delete old.run.camp; delete old.settings.seenVerbund; delete old.settings.colony;
    for (const g of ['csaA', 'acaA', 'carA', 'pdsA']) delete old.prestige.genes[g];
    old.prestige.genes.zellverbund = 0; // früherer Name des Platzhalters
    const back = fromJSON(JSON.stringify(old));
    expect(back.run.cells.fress).toEqual({ n: 0, lvl: 0 });
    expect(back.run.camp.toNumber()).toBe(0);
    expect(back.prestige.genes.csaA).toBe(0);
    expect(stageOf(back)).toBe(3);
    expect(() => tick(back, 1)).not.toThrow();
  });
  it('Stufe 4 übersteht Speichern und Laden', () => {
    const s = verbund();
    buyCell(s, 'signal', 5); s.run.cells.signal.lvl = 2; s.run.camp = D(42);
    const back = fromJSON(serialize(s));
    expect(back.run.cells.signal).toEqual({ n: 5, lvl: 2 });
    expect(back.run.camp.toNumber()).toBe(42);
    expect(stageOf(back)).toBe(4);
  });
  it('Leiste mit cAMP und Reichweite; Kolonie zeigt je Typ höchstens 7 Zellen', () => {
    const s = verbund();
    expect(barCols(4)).toEqual(['biomasse', 'protein', 'camp', 'reichweite']);
    expect(resStatus(s).find((x) => x.id === 'camp')?.show).toBe(true);
    s.run.cells.fress.n = 1e6; s.run.cells.signal.n = 2;
    const c = cellScene(s).colony!;
    expect(c.n.fress).toBe(7);
    expect(colonyOrder(c.n).filter((k) => k === 'kern').length).toBe(3);
    expect(colonyOrder(c.n).length).toBe(3 + 7 + 2);
    expect([0, 1, 3, 4, 8, 1000].map(colonyShown)).toEqual([0, 1, 3, 4, 5, 7]);
  });
  it('Stufe 3 bleibt Stufe 3', () => {
    const s = euk();
    evolve3(s);
    expect(stageOf(s)).toBe(3);
  });
});

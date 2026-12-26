// v0.66.0: Eukaryot-Paket (Punkt 274): Gene ohne Tore, Endosymbionten, neue Bosse, Globine, eigene Zellform
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D } from '../num';
import { GENES, OXY, STRUCT, SYMBIONT, SYMBIONTS, wave } from '../data';
import { energyBudget, globinMult, tick } from '../tick';
import { buyGene, geneOpen, prestige } from '../actions';
import { fromJSON, serialize } from '../save';
import { symbiontFactor, symbiontLevel, symbiontMult, symbiontOffers, symbiontOpen, takeSymbiont } from '../symbionts';
import { cellScene } from '../cellScene';

function euk(): GameState {
  const s = newGame(0);
  const p = s.prestige;
  p.stage = 3; p.generation = 30; p.stageStart = 30; p.asgard = true; p.o2Event = true;
  for (const g of GENES) if ((g.stage ?? 1) < 3) p.genes[g.id] = Math.min(g.max, 5);
  s.run = newRun(p);
  const st = s.run.structures;
  for (const id of ['zytoplasma', 'membran', 'ribosom', 'nukleoid', 'chaperon', 'fettsaeure', 'golgi'] as const) st[id].count = 20;
  s.run.biomass = D(1e6); s.run.proteins = D(1e6);
  return s;
}

describe('274a: Stammbaum 3 ohne Generations-Tore', () => {
  it('kein Gen der Stufe 3 hat ein Generations-Tor, die Tore der Stufe 2 bleiben', () => {
    expect(GENES.filter((g) => g.stage === 3 && g.gate?.type === 'generation')).toEqual([]);
    expect(GENES.filter((g) => g.stage === 2 && g.gate?.type === 'generation').length).toBeGreaterThanOrEqual(4);
  });
  it('mit den Eltern-Genen und genug DNA ist jedes Gen sofort kaufbar', () => {
    const s = euk();
    s.prestige.dna = D(1e80);
    const todo = GENES.filter((g) => g.stage === 3 && !g.soon).map((g) => g.id);
    for (let pass = 0; pass < 12; pass++) for (const id of todo) if (s.prestige.genes[id] === 0 && geneOpen(s, id)) buyGene(s, id);
    for (const id of ['vatpase', 'arp23', 'fas', 'metabolon', 'cdk', 'genomdup'] as const) expect(s.prestige.genes[id], id).toBeGreaterThan(0);
  });
});

describe('274e: Endosymbionten', () => {
  it('Boss-Wellen: 15 Cyanobakterien-Matte, 20 Wimpertierchen, 35 Stickstoff-Fixierer, mit Infotext', () => {
    expect(SYMBIONTS.map((x) => [x.id, x.wave])).toEqual([['chromatophor', 15], ['chlorella', 20], ['nitroplast', 35]]);
    expect(wave(15, 3)).toMatchObject({ name: 'Cyanobakterien-Matte', kind: 'cyano', boss: true });
    expect(wave(35, 3)).toMatchObject({ name: 'Stickstoff-Fixierer (UCYN-A)', kind: 'cyano', boss: true });
    expect(wave(15, 3).info).toBeTruthy();
    expect(wave(20, 3).name).toContain('Wimper');
    expect(wave(15, 2).kind).not.toBe('cyano');
  });
  it('Angebot erst nach dem Boss-Sieg, höchstens eine Stufe je Generation, danach wieder', () => {
    const s = euk();
    s.run.highestWave = 14;
    expect(symbiontOffers(s)).toEqual([]);
    expect(takeSymbiont(s, 'chromatophor')).toBe(false);
    s.run.highestWave = 15;
    expect(symbiontOffers(s)).toEqual(['chromatophor']);
    expect(takeSymbiont(s, 'chromatophor')).toBe(true);
    expect(takeSymbiont(s, 'chromatophor')).toBe(false);
    expect(symbiontLevel(s, 'chromatophor')).toBe(1);
    s.prestige.generation++;
    expect(symbiontOpen(s, 'chromatophor')).toBe(true);
    s.run.highestWave = 0;
    expect(symbiontOpen(s, 'chromatophor')).toBe(false);
  });
  it('bleibt beim Generationswechsel; ein vergessenes Angebot wird dabei aufgenommen', () => {
    const s = euk();
    s.run.highestWave = 22;
    takeSymbiont(s, 'chromatophor');
    s.run.biomass = D(1e30); s.run.maxBiomass = D(1e30);
    expect(prestige(s)).toBeGreaterThan(0);
    expect(symbiontLevel(s, 'chromatophor')).toBe(1);
    expect(symbiontLevel(s, 'chlorella')).toBe(1);
    expect(symbiontLevel(s, 'nitroplast')).toBe(0);
    expect(symbiontOffers(s)).toEqual([]);
    s.run.highestWave = 20;
    expect(symbiontOffers(s)).toEqual(['chromatophor', 'chlorella']);
  });
  it('alte Spielstände bekommen leere Endosymbionten, neue Stufen werden gespeichert', () => {
    const s = euk();
    const old = JSON.parse(serialize(s));
    delete old.prestige.symb; delete old.prestige.symbGen; delete old.settings.seenEuk;
    const back = fromJSON(JSON.stringify(old));
    expect(back.prestige.symb).toEqual({ chromatophor: 0, chlorella: 0, nitroplast: 0 });
    expect(back.settings.seenEuk).toBe(false);
    s.run.highestWave = 15; takeSymbiont(s, 'chromatophor');
    expect(fromJSON(serialize(s)).prestige.symb.chromatophor).toBe(1);
  });
  it('Wirkung additiv ohne Höchststufe: Zucker, ATP der Atmung, Aminosäuren', () => {
    expect(symbiontFactor('chromatophor', 40)).toBeCloseTo(1 + 40 * SYMBIONT.chromatophor.per);
    const s = euk();
    const a = energyBudget(s, 1);
    s.prestige.symb = { chromatophor: 2, chlorella: 0, nitroplast: 0 };
    expect(energyBudget(s, 1).cap / a.cap).toBeCloseTo(symbiontFactor('chromatophor', 2));
    s.prestige.symb = { chromatophor: 0, chlorella: 2, nitroplast: 0 };
    expect(energyBudget(s, 1).respAtp / a.respAtp).toBeCloseTo(symbiontFactor('chlorella', 2));
    s.prestige.symb = { chromatophor: 0, chlorella: 0, nitroplast: 2 };
    expect(energyBudget(s, 1).aminoBase / a.aminoBase).toBeCloseTo(symbiontFactor('nitroplast', 2));
    s.prestige.stage = 2;
    expect(symbiontMult(s, 'nitroplast')).toBe(1);
  });
});

describe('274d: Globine spürbar', () => {
  it('jeder Meilenstein hebt die ganze Wirkung, 25 Globine verdoppeln das ATP der Atmung ungefähr', () => {
    const s = euk();
    s.prestige.genes.globine = 1;
    const at = (n: number) => { s.run.structures.globin.count = n; return globinMult(s); };
    expect(at(0)).toBe(1);
    for (const m of STRUCT.globin.milestones!) {
      const before = at(m.at - 1), after = at(m.at);
      expect(after / before, `Meilenstein ${m.at}`).toBeGreaterThan(1.05);
    }
    expect(at(25)).toBeGreaterThan(1.9);
    // deutlich mehr als bis v0.65.0 (×(1 + 0,15 × ln(1 + 25 × 1,5 × 1,5)))
    expect(at(25) - 1).toBeGreaterThan(1.3 * 0.15 * Math.log(1 + 25 * 2.25));
    expect(OXY.globinAtp).toBeGreaterThanOrEqual(0.25);
  });
});

describe('274b: Zellansicht Eukaryot', () => {
  it('mehrere Mitochondrien je Stufe des Gens mitoteil, Peroxisomen und Endosymbionten', () => {
    const s = euk();
    s.prestige.genes.mito = 1;
    tick(s, 1);
    const a = cellScene(s);
    expect(a.symb).toEqual({ chromatophor: 0, chlorella: 0, nitroplast: 0 });
    expect(a.perox).toBe(0);
    s.prestige.genes.mitoteil = 3; s.prestige.genes.peroxin = 1;
    s.prestige.symb = { chromatophor: 1, chlorella: 5, nitroplast: 0 };
    const b = cellScene(s);
    expect(b.mitos).toBe(a.mitos + 3);
    expect(b.perox).toBeGreaterThan(0);
    expect(b.symb).toEqual({ chromatophor: 1, chlorella: 2, nitroplast: 0 });
  });
});

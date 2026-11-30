import { describe, it, expect } from 'vitest';
import { newGame } from './state';
import { tick, allocate } from './tick';
import { buyStructure, prestige, dnaGain, buyGene, tap, combatUnlocked, buyEnzyme, quoteStructure } from './actions';
import { fromJSON, serialize } from './save';
import { simulateOffline } from './offline';
import { D, fmt, fmtMass } from './num';

describe('Energieverteilung', () => {
  it('verteilt nach Priorität und gibt Überschuss weiter', () => {
    const e = allocate(10, { wachstum: 4, protein: 20, bewegung: 0, kampf: 0 }, { wachstum: 1, protein: 1, bewegung: 1, kampf: 1 });
    expect(e.wachstum).toBe(1);
    expect(e.protein).toBeCloseTo(6 / 20);
    expect(e.bewegung).toBe(1);
  });
  it('Priorität 0 bekommt nichts', () => {
    const e = allocate(100, { wachstum: 4, protein: 2, bewegung: 0, kampf: 0 }, { wachstum: 0, protein: 1, bewegung: 1, kampf: 1 });
    expect(e.wachstum).toBe(0);
    expect(e.protein).toBe(1);
  });
});

describe('Spielablauf', () => {
  it('Start: nur Tippen, kein automatisches Wachstum', () => {
    const s = newGame(0);
    for (let i = 0; i < 100; i++) tick(s, 0.1);
    expect(s.run.biomass.toNumber()).toBe(0);
    expect(tap(s).toNumber()).toBe(1);
    expect(s.run.biomass.toNumber()).toBe(1);
  });
  it('Erstes Zytoplasma kostet 150 pg, danach läuft die Biomasse', () => {
    const s = newGame(0);
    s.settings.buyAmount = 10;
    s.run.biomass = D(149);
    expect(buyStructure(s, 'zytoplasma')).toBe(false);
    s.run.biomass = D(150);
    expect(quoteStructure(s, 'zytoplasma').n).toBe(1);
    expect(buyStructure(s, 'zytoplasma')).toBe(true);
    expect(s.run.biomass.toNumber()).toBe(0);
    const b0 = s.run.biomass;
    for (let i = 0; i < 100; i++) tick(s, 0.1);
    expect(s.run.biomass.gt(b0)).toBe(true);
  });
  it('Kauf zieht Kosten ab', () => {
    const s = newGame(0);
    s.run.biomass = D(100);
    s.run.structures.zytoplasma.count = 1;
    expect(buyStructure(s, 'zytoplasma')).toBe(true);
    expect(s.run.structures.zytoplasma.count).toBe(2);
    expect(s.run.biomass.toNumber()).toBeCloseTo(100 - 10 * 1.14);
  });
  it('Generationswechsel behält nur DNA', () => {
    const s = newGame(0);
    s.run.maxBiomass = D(1e7);
    s.run.biomass = D(1e7);
    s.run.structures.zytoplasma.count = 50;
    const g = dnaGain(s);
    expect(g).toBeGreaterThan(0);
    expect(prestige(s)).toBe(g);
    expect(s.prestige.dna.toNumber()).toBe(g);
    expect(s.prestige.genome.toNumber()).toBe(g);
    expect(s.run.structures.zytoplasma.count).toBe(0);
    expect(s.prestige.generation).toBe(2);
    expect(buyGene(s, 'ptsG')).toBe(true);
    expect(s.prestige.genome.toNumber()).toBe(g);
  });
});

describe('Kampf-Freischaltung', () => {
  it('erst nach der Amylase', () => {
    const s = newGame(0);
    expect(combatUnlocked(s)).toBe(false);
    s.run.proteins = D(100);
    expect(buyEnzyme(s, 'amylase')).toBe(true);
    expect(combatUnlocked(s)).toBe(true);
  });
});

describe('Speicherstand', () => {
  it('übersteht Hin- und Rückweg', () => {
    const s = newGame(0);
    s.run.biomass = D('1.5e40');
    s.run.structures.ribosom.count = 7;
    const t = fromJSON(serialize(s));
    expect(t.run.biomass.eq(s.run.biomass)).toBe(true);
    expect(t.run.structures.ribosom.count).toBe(7);
  });
  it('ergänzt fehlende Felder', () => {
    const t = fromJSON(JSON.stringify({ version: 1, run: { creatures: 3 } }));
    expect(t.run.creatures).toBe(3);
    expect(t.run.structures.zytoplasma.count).toBe(0);
    expect(t.settings.priorities.wachstum).toBe(3);
  });
});

describe('Offline', () => {
  it('rechnet Zeit nach, begrenzt auf 8 h', () => {
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 1;
    const r = simulateOffline(s, 24 * 3600)!;
    expect(r.seconds).toBe(8 * 3600);
    expect(r.biomass.gt(0)).toBe(true);
  });
});

describe('Formatierung', () => {
  it('Massen und Zahlen', () => {
    expect(fmtMass(D(1500))).toBe('1,5 ng');
    expect(fmtMass(D(3e12))).toBe('3 g');
    expect(fmt(D(1234567))).toBe('1,23 Mio.');
  });
});

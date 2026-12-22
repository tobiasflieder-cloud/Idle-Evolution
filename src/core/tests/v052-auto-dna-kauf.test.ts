// v0.52.0: Menü „Automatisierung“ (Punkt 215), zweiteiliger DNA-Balken (216), DNA-Käufe bestätigen (217)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import {
  autoEntries, autoActiveCount, setAuto, setAutoAll, autoLimitOf, setAutoLimit, autoBuy, AUTO,
  dnaGoalBar, dnaBreakdown, canPrestige, buyGene, geneCost,
} from '../actions';
import { confirmTap, confirmCancel, type Pending } from '../confirm';

function base(): GameState {
  const s = newGame(0);
  s.prestige.generation = 5;
  s.prestige.genes.operon = 1;
  s.run.biomass = D(1e9);
  s.run.maxBiomass = D(1e9);
  s.run.structures.zytoplasma.count = 20;
  s.run.structures.ribosom.count = 20;
  s.run.structures.membran.count = 20;
  return s;
}

describe('v0.52.0/v0.53.0: Menü „Automatisierung“ (Punkt 215, 220)', () => {
  it('nur Strukturen, mit Sperrgrund', () => {
    const s = base();
    const e = autoEntries(s);
    expect(e.every((x) => !x.key.includes(':'))).toBe(true);
    expect(e.find((x) => x.key === 'ribosom')?.lock).toBeNull();
  });

  it('zählt nur eingeschaltete, freie Einträge', () => {
    const s = base();
    expect(autoActiveCount(s)).toBe(0);
    setAuto(s, 'ribosom', true);
    setAuto(s, 'zytoplasma', true);
    setAuto(s, 'eff:ribosom', true); // kein Struktur-Eintrag: zählt nicht
    expect(autoActiveCount(s)).toBe(2);
    setAuto(s, 'ribosom', false);
    expect(autoActiveCount(s)).toBe(1);
    s.prestige.genes.operon = 0;
    expect(autoActiveCount(s)).toBe(0);
  });

  it('„Alle an/aus“ schaltet die freien Strukturen', () => {
    const s = base();
    setAutoAll(s, true);
    expect(autoEntries(s).filter((x) => !x.lock).every((x) => x.on)).toBe(true);
    setAutoAll(s, false);
    expect(autoEntries(s).every((x) => !x.on)).toBe(true);
  });

  it('Ausgabegrenze für Biomasse, ohne eigene Wahl die alte gemeinsame', () => {
    const s = base();
    s.settings.autoLimit = 'half';
    expect(autoLimitOf(s)).toBe('half');
    setAutoLimit(s, 'none');
    expect(autoLimitOf(s)).toBe('none');
    setAuto(s, 'zytoplasma', true);
    s.run.biomass = D(1e30);
    expect(autoBuy(s, AUTO.every)).toBeGreaterThan(0);
  });
});

describe('v0.52.0: DNA-Balken der nächsten Evolution (Punkt 216)', () => {
  function cell(bio: number, dna: number) {
    const s = newGame(0);
    s.prestige.generation = 8;
    s.run.biomass = D(bio);
    s.run.maxBiomass = D(bio);
    s.prestige.dna = D(dna);
    return s;
  }
  it('Vorschau = DNA beim Wechsel jetzt, gedeckelt auf den Rest', () => {
    const s = cell(3e9, 100);
    expect(canPrestige(s)).toBe(true);
    const gain = dnaBreakdown(s).total;
    expect(gain).toBeGreaterThan(0);
    const cost = D(100 + gain * 3);
    const b = dnaGoalBar(s, cost);
    expect(b.gain).toBe(gain);
    expect(b.have).toBeCloseTo(100 / cost.toNumber(), 9);
    expect(b.extra).toBeCloseTo(gain / cost.toNumber(), 9);
    expect(b.enough).toBe(false);
    expect(b.text).toMatch(/^Noch .* DNA · mit Wechsel jetzt noch /);
    // Preis kleiner als Vorrat + Wechsel: gedeckelt, beide Teile füllen genau den Balken
    const small = D(100 + gain / 2);
    const b2 = dnaGoalBar(s, small);
    expect(b2.have + b2.extra).toBeCloseTo(1, 9);
    expect(b2.enough).toBe(true);
    expect(b2.text).toMatch(/mit Wechsel jetzt ✓ genug$/);
  });
  it('Vorrat reicht: „✓ DNA“, kein Zusatz', () => {
    const b = dnaGoalBar(cell(3e9, 1e6), D(1e5));
    expect(b.met).toBe(true);
    expect(b.extra).toBe(0);
    expect(b.text).toBe('✓ DNA');
  });
  it('unter der Schwelle bringt der Wechsel nichts', () => {
    const s = cell(10, 5);
    expect(canPrestige(s)).toBe(false);
    const b = dnaGoalBar(s, D(1000));
    expect(b.gain).toBe(0);
    expect(b.extra).toBe(0);
    expect(b.text).toBe('Noch 995 DNA');
  });
});

describe('v0.52.0: DNA-Käufe bestätigen (Punkt 217)', () => {
  it('Genkauf erst nach dem zweiten Tipp', () => {
    const s = newGame(0);
    s.prestige.dna = D(1e9);
    const p: Pending = { key: null };
    const before = s.prestige.dna;
    const buy = () => buyGene(s, 'rrn');
    expect(confirmTap(p, 'gene:rrn', buy)).toBe(false);
    expect(p.key).toBe('gene:rrn');
    expect(s.prestige.genes.rrn ?? 0).toBe(0);
    expect(s.prestige.dna.eq(before)).toBe(true);
    expect(confirmTap(p, 'gene:rrn', buy)).toBe(true);
    expect(s.prestige.genes.rrn).toBe(1);
    expect(p.key).toBeNull();
  });
  it('Rückgängig oder ein anderer Kauf bricht ab', () => {
    const s = newGame(0);
    s.prestige.dna = D(1e9);
    const p: Pending = { key: null };
    confirmTap(p, 'gene:rrn', () => buyGene(s, 'rrn'));
    confirmCancel(p);
    expect(confirmTap(p, 'gene:rrn', () => buyGene(s, 'rrn'))).toBe(false); // wieder nur vorgemerkt
    // Tipp auf einen anderen DNA-Kauf merkt diesen vor, kauft aber nichts
    const c = geneCost(s, 'rrn');
    expect(confirmTap(p, 'gene:other', () => true)).toBe(false);
    expect(p.key).toBe('gene:other');
    expect(s.prestige.genes.rrn ?? 0).toBe(0);
    expect(s.prestige.dna.eq(D(1e9))).toBe(true);
    expect(c.gt(0)).toBe(true);
  });
});

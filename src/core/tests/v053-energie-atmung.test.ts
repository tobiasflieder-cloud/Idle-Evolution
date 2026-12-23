// v0.53.0: Energie nur über die Membran (Punkt 223), Auto nur für Strukturen (220), Labor (221), Balancing (218, 219, 222)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { energyBudget, transportCap, sugarUptakeOf, preyMult, mitoShare, mitoCapacity, globinMult, respirationAtp, tick } from '../tick';
import { setAuto, dropNonStructAuto, autoEntries } from '../actions';
import { labStocks } from '../synth';
import { GENE, MITO, STAGE2, STAGE3 } from '../data';

function cell(stage: 1 | 2 | 3 = 1): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.run.structures.zytoplasma.count = 8;
  s.run.structures.ribosom.count = 8;
  s.run.structures.membran.count = 4;
  return s;
}

describe('v0.53.0: Energie nur über die Membran (Punkt 223)', () => {
  it('Zuckeraufnahme = Transport der Membran × Nahrung; mehr Membran, mehr Zucker', () => {
    const s = cell();
    const a = energyBudget(s, 1);
    expect(a.uptake).toBeCloseTo(transportCap(s) * a.food);
    s.run.structures.membran.count = 8;
    expect(sugarUptakeOf(s)).toBeCloseTo(2 * a.uptake);
  });

  it('andere Strukturen ändern die Aufnahme nicht', () => {
    const s = cell();
    const a = sugarUptakeOf(s);
    s.run.structures.zytoplasma.count = 30;
    s.run.structures.ribosom.count = 30;
    expect(sugarUptakeOf(s)).toBeCloseTo(a);
  });

  it('Geißeln bringen Beute (Chemotaxis), aber kein ATP', () => {
    const s = cell();
    const before = energyBudget(s, 1).uptake;
    const prey0 = preyMult(s);
    s.run.structures.geissel.count = 5;
    expect(energyBudget(s, 1).uptake).toBeCloseTo(before);
    expect(preyMult(s)).toBeGreaterThan(prey0);
  });
});

describe('v0.53.0: Atmung nur durch die Mitochondrien begrenzt (Punkt 222, 223)', () => {
  it('veratmet wird min(Aufnahme, Kapazität); Kapazität = Anteil × Aufnahme', () => {
    const s = cell(2);
    s.prestige.genes.mito = 1;
    const e = energyBudget(s, 1);
    expect(mitoCapacity(s)).toBeCloseTo(mitoShare(s) * sugarUptakeOf(s));
    expect(e.respired).toBeCloseTo(Math.min(e.uptake, mitoCapacity(s)));
    expect(e.respired).toBeGreaterThan(0);
  });

  it('Gene erhöhen den veratmeten Anteil, der Schub startet klein (v0.62.0: nicht mehr die Cristae, Punkt 246)', () => {
    const s = cell(2);
    s.prestige.genes.mito = 1;
    const a = mitoShare(s);
    expect(a).toBeLessThan(0.25);
    s.run.meta.cristae = 5;
    expect(mitoShare(s)).toBe(a);
    s.prestige.genes.cox = 2;
    expect(mitoShare(s)).toBeGreaterThan(a);
  });

  it('Globine (Stufe 3) wirken als Faktor auf das ATP je veratmeter Glukose, abflachend', () => {
    const s = cell(3);
    s.prestige.genes.mito = 1;
    expect(globinMult(s)).toBe(1);
    s.run.structures.globin.count = 10;
    const g10 = globinMult(s);
    expect(g10).toBeGreaterThan(1);
    expect(respirationAtp(s)).toBeCloseTo(MITO.atp * g10);
    s.run.structures.globin.count = 100;
    const g100 = globinMult(s);
    expect(g100).toBeGreaterThan(g10);
    expect(g100 - 1).toBeLessThan(10 * (g10 - 1)); // ln: zehnmal so viele Globine, weit weniger als zehnmal die Wirkung
  });

  it('mit dem Mitochondrium fester Mehrbedarf, Ausbau der Atmung erhöht ihn nicht (v0.62.0, Punkt 246)', () => {
    const s = cell(2);
    const ohne = energyBudget(s, 1).totalDemand;
    s.prestige.genes.mito = 1;
    const a = energyBudget(s, 1).totalDemand;
    expect(a / ohne).toBeCloseTo(STAGE2.atpMito);
    s.run.meta.cristae = 8;
    s.prestige.genes.cox = 2;
    expect(energyBudget(s, 1).totalDemand).toBeCloseTo(a);
  });
});

describe('v0.53.0: Auto nur für Strukturen (Punkt 220)', () => {
  it('Menü zeigt nur Strukturen; alte Einträge außerhalb werden beim Laden entfernt', () => {
    const s = cell();
    s.prestige.generation = 5;
    s.prestige.genes.operon = 1;
    expect(autoEntries(s).every((x) => !x.key.includes(':'))).toBe(true);
    setAuto(s, 'ribosom', true);
    s.settings.auto!['eff:ribosom'] = true;
    s.settings.auto!['enz:amylase'] = true;
    dropNonStructAuto(s);
    expect(Object.keys(s.settings.auto!)).toEqual(['ribosom']);
  });
});

describe('v0.53.0: Labor (Punkt 221)', () => {
  it('Vorräte der Einsatz-Ressourcen, Lipide erst ab Stufe 2', () => {
    const s = cell();
    s.run.amino = D(1234);
    const a = labStocks(s);
    expect(a.map((x) => x.res)).toEqual(['biomasse', 'nukleotide', 'aminosaeure']);
    expect(a.find((x) => x.res === 'aminosaeure')!.v.toNumber()).toBe(1234);
    s.prestige.stage = 2;
    expect(labStocks(s).map((x) => x.res)).toContain('lipid');
  });
});

describe('v0.53.0: Balancing (Punkte 218, 219, 222)', () => {
  it('Mitochondrium und Gentransfer deutlich teurer (rund 1–2 Tage als Proto-Eukaryot)', () => {
    const g = (id: 'mito' | 'endogen') => GENE[id];
    expect(g('mito').baseCost).toBeGreaterThanOrEqual(1e10); // v0.52: 3e9; v0.61.0: 1e10 bei flacheren DNA-Genen (Punkt 245)
    expect(g('endogen').baseCost).toBeGreaterThanOrEqual(1e11); // v0.52: 5e9
  });

  it('Stufe 2 startet langsamer: höhere Preise, abgeschwächter Genom-Bonus', () => {
    expect(STAGE2.scale.bio).toBeGreaterThan(3);
    expect(STAGE2.genomePow).toBeLessThan(1);
    expect(STAGE3.atp).toBeGreaterThan(1);
  });

  it('ein Tick mit Mitochondrium läuft ohne Fehler und mit begrenzter ATP-Auslastung', () => {
    const s = cell(2);
    s.prestige.genes.mito = 1;
    s.run.biomass = D(1e6);
    tick(s, 1);
    expect(Number.isFinite(s.live.atpPerGlucose)).toBe(true);
    expect(s.live.atpPerGlucose).toBeGreaterThan(2);
  });
});

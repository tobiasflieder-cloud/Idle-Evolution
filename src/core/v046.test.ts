import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from './state';
import { GENE } from './data';
import {
  buyGene, geneOpen, geneGenWait, buyCombatEnz, quoteCombatEnz, autoBuy, quotePath, AUTO, autoPointless, buyPath,
} from './actions';
import { simulateOffline } from './offline';
import { D } from './num';

function base(): GameState {
  const s = newGame(0);
  s.prestige.generation = 5;
  s.run.biomass = D(1e9);
  s.run.maxBiomass = D(1e9);
  s.run.structures.zytoplasma.count = 20;
  s.run.structures.ribosom.count = 20;
  s.run.structures.membran.count = 20;
  return s;
}
/** Auto-Kauf einmal auslösen (Takt 5 s) */
function autoTick(s: GameState) { return autoBuy(s, AUTO.every); }

describe('v0.46.0: Kernhülle (201)', () => {
  it('Kernhülle schon in Generation 5 erwerbbar (Asgard-Sieg und genug DNA)', () => {
    const s = base();
    for (const p of GENE.kernhuelle.parents) s.prestige.genes[p] = 1;
    s.prestige.dna = D(1e9);
    expect(geneOpen(s, 'kernhuelle')).toBe(false); // Asgard fehlt
    s.prestige.asgard = true;
    expect(geneGenWait(s, 'kernhuelle')).toBeNull();
    expect(buyGene(s, 'kernhuelle')).toBe(true);
    expect(s.prestige.stage).toBe(2);
  });
  it('Titel: Schritt zum Proto-Eukaryoten, danach zum Eukaryoten', () => {
    expect(GENE.kernhuelle.title).toBe('Schritt zum Proto-Eukaryoten');
    expect(GENE.kernhuelle.info).not.toContain('Generation 10');
    expect(GENE.eukaryot.title).toContain('Schritt zum Eukaryoten');
  });
});

describe('v0.46.0: Kampf-Enzyme ohne Fremdgene (202)', () => {
  it('kaufbar ohne Fremdgene, Vorrat bleibt', () => {
    const s = base();
    s.run.enzymeEra = true;
    s.run.creatures = 3;
    s.run.enzStock = D(1e9);
    s.run.fremdgene = D(0);
    const q = quoteCombatEnz(s, 'katalase');
    expect(q.genes).toBeUndefined();
    expect(q.ok).toBe(true);
    expect(buyCombatEnz(s, 'katalase')).toBe(true);
    expect(s.run.cEnz.katalase).toBe(1);
    expect(s.run.fremdgene.toNumber()).toBe(0);
    expect(s.run.enzStock.lt(1e9)).toBe(true);
  });
});

describe('v0.46.0: Auto-Kauf für Upgrades und Stoffwechsel (206, 208)', () => {
  function rich(): GameState {
    const s = base();
    s.prestige.genes.operon = 1;
    s.settings.autoLimit = 'none';
    return s;
  }
  it('nur mit lac-Operon', () => {
    const s = base();
    s.settings.auto = { 'eff:ribosom': true };
    s.run.proteins = D(1e12);
    expect(autoTick(s)).toBe(0);
    expect(s.run.structures.ribosom.eff).toBe(0);
    s.prestige.genes.operon = 1;
    expect(autoTick(s)).toBe(1);
    expect(s.run.structures.ribosom.eff).toBe(1);
  });

  it('je Eintrag höchstens eine Stufe je Takt, auch bei großer Kaufmenge', () => {
    const s = rich();
    s.settings.buyUp = 'max';
    s.settings.auto = { 'eff:ribosom': true };
    s.run.proteins = D(1e15);
    expect(autoTick(s)).toBe(1);
    expect(s.run.structures.ribosom.eff).toBe(1);
    expect(autoBuy(s, 1)).toBe(0); // Takt noch nicht um
  });

  it('günstigster Eintrag zuerst', () => {
    const s = rich();
    s.run.structures.zytoplasma.eff = 6; // teurer als Ribosomen-Ertrag Stufe 0
    s.settings.auto = { 'eff:zytoplasma': true, 'eff:ribosom': true };
    const cz = quotePath(s, 'zytoplasma', 'eff', 1)!.cost;
    const cr = quotePath(s, 'ribosom', 'eff', 1)!.cost;
    expect(cr.lt(cz)).toBe(true);
    // reicht für den teuren oder den billigen, nicht für beide
    s.run.proteins = cz.add(cr.mul(0.5));
    expect(autoTick(s)).toBe(1);
    expect(s.run.structures.ribosom.eff).toBe(1);
    expect(s.run.structures.zytoplasma.eff).toBe(6);
  });

  it('Limit 50 % je Ressource', () => {
    const s = rich();
    s.settings.auto = { 'eff:ribosom': true };
    const c = quotePath(s, 'ribosom', 'eff', 1)!.cost;
    s.run.proteins = c.mul(1.5);
    s.settings.autoLimit = 'half';
    expect(autoTick(s)).toBe(0);
    s.run.proteins = c.mul(2.01);
    expect(autoTick(s)).toBe(1);
    expect(s.run.proteins.gte(c)).toBe(true);
  });

  it('Sperren werden übersprungen: Sparsamkeit vor groEL, nie Kampf', () => {
    const s = rich();
    s.prestige.genes.relA = 1;
    s.run.structures.ribosom.eff = 5;
    s.run.proteins = D(1e15);
    s.run.enzStock = D(1e15);
    s.run.creatures = 5;
    s.run.fremdgene = D(1e15);
    s.settings.auto = { 'eco:ribosom': true, geissel: false, 'trait:geissel': true, 'cenz:katalase': true };
    expect(autoTick(s)).toBe(0);
    expect(s.run.structures.ribosom.eco ?? 0).toBe(0);
    expect(s.run.traits.geissel).toBe(0);
    s.run.enzymeEra = true;
    expect(autoTick(s)).toBe(1);
    expect(s.run.structures.ribosom.eco).toBe(1);
    expect(s.run.cEnz.katalase).toBe(0);
  });

  it('Enzym-Stufen und Stoffwechsel-Upgrades', () => {
    const s = rich();
    s.run.enzymes.amylase = true;
    s.run.enzLvl.amylase = 3; // Tor des Aminosäure-Transporters
    s.run.highestWave = 40; // Tore der Enzym-Stufen
    s.run.proteins = D(1e15);
    s.settings.auto = { 'enz:amylase': true, 'meta:aaTransport': true };
    expect(autoTick(s)).toBe(2);
    expect(s.run.meta.aaTransport).toBe(1);
    expect(s.run.enzLvl.amylase).toBe(4);
  });

  it('208: Membran wird übersprungen, solange erreichbarer Zucker fehlt', () => {
    const s = rich();
    s.settings.auto = { membran: true, 'eff:membran': true };
    s.run.proteins = D(1e15);
    s.live.envSupply = 1;
    s.live.transportCap = 10;
    expect(autoPointless(s, 'membran')).toBe(true);
    expect(autoPointless(s, 'eff:membran')).toBe(true);
    expect(autoPointless(s, 'eco:membran')).toBe(false);
    expect(autoTick(s)).toBe(0);
    expect(s.run.structures.membran.count).toBe(20);
    s.live.envSupply = 100;
    expect(autoTick(s)).toBe(2);
    expect(s.run.structures.membran.count).toBe(21);
    expect(s.run.structures.membran.eff).toBe(1);
  });

  it('Auto-Käufe landen nicht im Spielprotokoll als Spieleraktion, Handkauf schon', async () => {
    const { setActionHook } = await import('./actions');
    const seen: string[] = [];
    setActionHook((e) => seen.push(e.a));
    try {
      const s = rich();
      s.settings.auto = { 'eff:ribosom': true };
      s.run.proteins = D(1e15);
      autoTick(s);
      expect(seen).toEqual([]);
      buyPath(s, 'ribosom', 'eff', 1);
      expect(seen).toEqual(['path-eff']);
    } finally { setActionHook(null); }
  });
});

describe('v0.46.0: Willkommen zurück (207)', () => {
  it('zeigt Gebildetes, automatisch Ausgegebenes und die Auto-Käufe', () => {
    const s = base();
    s.prestige.genes.operon = 1;
    s.settings.autoLimit = 'none';
    s.settings.auto = { zytoplasma: true };
    s.run.biomass = D(0);
    const before = s.run.structures.zytoplasma.count;
    const rep = simulateOffline(s, 3600)!;
    const n = s.run.structures.zytoplasma.count - before;
    expect(n).toBeGreaterThan(0);
    expect(rep.spent.biomass.gt(0)).toBe(true);
    expect(rep.biomass.gte(rep.spent.biomass)).toBe(true);
    expect(rep.bought[0]).toEqual({ name: 'Zytoplasma', n });
  });
});

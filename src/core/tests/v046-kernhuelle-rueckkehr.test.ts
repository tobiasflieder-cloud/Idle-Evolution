import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { GENE } from '../data';
import {
  buyGene, geneOpen, geneGenWait, buyCombatEnz, quoteCombatEnz, autoBuy, AUTO, buyPath,
} from '../actions';
import { simulateOffline } from '../offline';
import { D } from '../num';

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
    const q = quoteCombatEnz(s, 'lysozym');
    expect(q.genes).toBeUndefined();
    expect(q.ok).toBe(true);
    expect(buyCombatEnz(s, 'lysozym')).toBe(true);
    expect(s.run.cEnz.lysozym).toBe(1);
    expect(s.run.fremdgene.toNumber()).toBe(0);
    expect(s.run.enzStock.lt(1e9)).toBe(true);
  });
});

// v0.53.0 (Punkt 220): Auto-Kauf für Upgrades und Stoffwechsel zurückgenommen, die Tests dazu entfallen
describe('v0.46.0: Auto-Käufe im Spielprotokoll', () => {
  it('Auto-Käufe landen nicht im Spielprotokoll als Spieleraktion, Handkauf schon', async () => {
    const { setActionHook } = await import('../actions');
    const seen: string[] = [];
    setActionHook((e) => seen.push(e.a));
    try {
      const s = base();
      s.prestige.genes.operon = 1;
      s.settings.autoLimit = 'none';
      s.settings.auto = { zytoplasma: true };
      expect(autoTick(s)).toBe(1);
      expect(seen).toEqual([]);
      s.run.proteins = D(1e15);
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

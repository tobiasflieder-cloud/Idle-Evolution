// v0.61.1: Fehlerbehebung (Punkte 251–261); 252 und 258 stecken in der Oberfläche (src/ui/game.svelte.ts)
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { newGame, type GameState } from '../state';
import { D, fmtMass } from '../num';
import { tick } from '../tick';
import { bulkPlan, buyBulk, dnaBreakdown, nukDnaPer, setBuyAmount } from '../actions';
import { brokenSaves, exportBroken, exportSave, importSave, load, readBroken, save, serialize } from '../save';

const KEY = 'idle-evolution-save';

/** localStorage mit Obergrenze (Zeichen) */
function fakeStorage(limit = Infinity) {
  const m = new Map<string, string>();
  const size = (skip: string) => [...m].reduce((a, [k, v]) => a + (k === skip ? 0 : v.length), 0);
  return {
    m,
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { if (size(k) + v.length > limit) throw new Error('QuotaExceededError'); m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
  };
}
let ls: ReturnType<typeof fakeStorage>;
const use = (x: ReturnType<typeof fakeStorage>) => { ls = x; vi.stubGlobal('localStorage', x); };
beforeEach(() => use(fakeStorage()));
afterEach(() => vi.unstubAllGlobals());

function gen(n: number): GameState {
  const s = newGame(0);
  s.prestige.generation = n;
  return s;
}

describe('v0.61.1: Speichern und Laden', () => {
  it('251: unlesbarer Stand wird aufgehoben, bevor das neue Spiel ihn überschreibt', () => {
    const broken = serialize(gen(7)).slice(0, -5);
    ls.m.set(KEY, broken);
    expect(load()).toEqual({ s: null, failed: true });
    expect(save(newGame(0))).toBe(true);
    expect(brokenSaves().map((b) => b.raw)).toEqual([broken]);
    expect(() => readBroken(brokenSaves()[0])).toThrow();
    // derselbe Stand wird nicht doppelt aufgehoben
    ls.m.set(KEY, broken);
    load();
    expect(brokenSaves()).toHaveLength(1);
    expect(new TextDecoder().decode(Uint8Array.from(atob(exportBroken(brokenSaves()[0])), (c) => c.charCodeAt(0)))).toBe(broken);
  });

  it('251: passt die Kopie nicht in den Speicher, bleibt der alte Stand stehen', () => {
    const broken = serialize(gen(7)).slice(0, -5);
    use(fakeStorage(broken.length + 100));
    ls.m.set(KEY, broken);
    load();
    expect(save(newGame(0))).toBe(false);
    expect(ls.m.get(KEY)).toBe(broken);
    // sobald Platz ist, wird erst die Kopie geschrieben, dann gespeichert
    const roomy = fakeStorage();
    roomy.m.set(KEY, broken);
    use(roomy);
    expect(save(newGame(0))).toBe(true);
    expect(brokenSaves()[0].raw).toBe(broken);
    expect(load().s?.prestige.generation).toBe(1);
  });

  it('251: kein Stand ist kein Fehler, ein guter Stand lädt', () => {
    expect(load()).toEqual({ s: null, failed: false });
    save(gen(7), 1234);
    expect(load().s?.prestige.generation).toBe(7);
    expect(load().s?.lastSaved).toBe(1234);
  });

  it('253: voller Speicher: Platz schaffen und noch einmal versuchen, sonst false', () => {
    const n = serialize(gen(3)).length + 50;
    use(fakeStorage(n + 1000));
    ls.m.set('ie-log-a', 'x'.repeat(600));
    ls.m.set('ie-log-b', 'x'.repeat(600));
    const free = () => { const k = [...ls.m.keys()].find((x) => x.startsWith('ie-log-')); if (!k) return false; ls.m.delete(k); return true; };
    expect(save(gen(3), 1)).toBe(false);
    expect(save(gen(3), 1, free)).toBe(true);
    expect(ls.m.has('ie-log-b')).toBe(true); // nur so viel löschen wie nötig
    use(fakeStorage(10));
    expect(save(gen(3), 1, free)).toBe(false);
  });

  it('259: Import verlangt einen Spielstand', () => {
    for (const x of ['{}', '[]', 'null', '5', '{"run":1,"prestige":{}}', '{"run":{}}']) expect(() => importSave(btoa(x)), x).toThrow();
    expect(importSave(exportSave(gen(4))).prestige.generation).toBe(4);
  });
});

describe('v0.61.1: Spielregeln und Anzeige', () => {
  it('254: „Alle +1“ hebt um genau eine Stufe, egal welche Kaufmenge gewählt ist', () => {
    const mk = () => {
      const s = gen(5);
      s.prestige.genes.relA = 1;
      s.run.enzymeEra = true;
      s.run.proteins = D(1e30);
      s.run.enzStock = D(1e30);
      for (const id of ['zytoplasma', 'ribosom', 'membran'] as const) { s.run.structures[id].count = 30; s.run.structures[id].eff = 5; }
      return s;
    };
    const one = mk();
    for (const amount of [5, 10, 'max'] as const) {
      const s = mk();
      setBuyAmount(s, 'up', amount);
      for (const k of ['eff', 'eco'] as const) {
        expect(bulkPlan(s, k).cost.toString()).toBe(bulkPlan(one, k).cost.toString());
        const before = s.run.structures.zytoplasma[k] ?? 0;
        expect(buyBulk(s, k)).toBeGreaterThan(1);
        expect(s.run.structures.zytoplasma[k]).toBe(before + 1);
        buyBulk(one, k);
      }
      for (const id of ['zytoplasma', 'ribosom', 'membran'] as const) Object.assign(one.run.structures[id], { eff: 5, eco: 0 });
    }
  });

  it('255: wartet ein Boss, rückt der Schwarm bis zur Welle davor auf und bleibt dort', () => {
    const s = gen(2);
    for (const id of ['zytoplasma', 'membran'] as const) s.run.structures[id].count = 100;
    s.run.creatures = 3000;
    s.run.highestWave = 9;
    Object.assign(s.run.battle, { wave: 5, bossWait: 10, farm: 0 });
    for (let i = 0; i < 6000; i++) tick(s, 0.1);
    expect(s.run.battle.wave).toBe(9);
    expect(s.run.battle.bossWait).toBe(10);
    expect(s.run.highestWave).toBe(9);
  });

  it('256: die Netto-Rate der Proteine entspricht dem echten Zuwachs, auch mit Lysosomen', () => {
    const s = gen(30);
    s.prestige.stage = 3;
    s.run.enzymeEra = true;
    for (const id of ['zytoplasma', 'ribosom', 'chaperon', 'lysosom'] as const) s.run.structures[id].count = 60;
    s.run.structures.membran.count = 200;
    for (let i = 0; i < 50; i++) tick(s, 0.1);
    const p = s.run.proteins.toNumber();
    tick(s, 1);
    expect(s.live.lysoProtein).toBeGreaterThan(0);
    expect(s.run.proteins.toNumber() - p).toBeCloseTo(s.live.proteinNet, 6);
  });

  it('257: die Nukleoid-Karte (nukDnaPer) rechnet wie der Generationswechsel', () => {
    const s = gen(20);
    s.prestige.stage = 2;
    s.prestige.genes.topo2 = 3;
    s.run.structures.nukleoid.count = 10;
    s.run.maxBiomass = D(1e30);
    const f = dnaBreakdown(s).factors.find((x) => x.id === 'nukleoid')!;
    expect(1 + nukDnaPer(s) * 10).toBeCloseTo(f.value, 9);
  });

  it('261: Massen runden in die nächste Einheit', () => {
    expect(fmtMass(999.4)).toBe('999 pg');
    expect(fmtMass(999.7)).toBe('1,00 ng');
    expect(fmtMass(999700)).toBe('1,00 µg');
    expect(fmtMass(1000)).toBe('1,00 ng');
  });
});

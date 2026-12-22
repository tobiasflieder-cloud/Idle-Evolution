// v0.60.0: neuer Zell-Look nach Prototyp (Punkt 244). Gezeichnet wird auf Canvas; geprüft wird hier, was die
// Zellansicht aus dem Spielstand ableitet (cellScene) und die Farbrechnung „kräftig“ (vivid).
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { cellScene, vivid } from '../cellScene';

function stage(n: 1 | 2 | 3): GameState {
  const s = newGame(0);
  s.prestige.stage = n;
  s.prestige.generation = n === 1 ? 1 : n === 2 ? 14 : 40;
  for (const id of ['zytoplasma', 'ribosom', 'membran'] as const) s.run.structures[id].count = 20;
  return s;
}

describe('v0.60.0: Zellansicht aus dem Spielstand (Punkt 244)', () => {
  it('Bakterium: Nukleoid, freie Ribosomen, Zellwand-Stufe; kein Kern, ER, Golgi, Mitochondrium, Zytoskelett', () => {
    const s = stage(1);
    s.run.traits.zellwand = 3;
    const c = cellScene(s);
    expect(c.stage).toBe(1);
    expect(c.nucleoid).toBeGreaterThanOrEqual(4);
    expect(c.ribos).toBeGreaterThan(0);
    expect(c.wall).toBe(2);
    expect(c.er).toHaveLength(0);
    expect(c.golgi + c.vesicles + c.mitos + c.pores + c.mts + c.cargo + c.cortex).toBe(0);
    expect(c.fatT).toHaveLength(0);
  });

  it('Proto-Eukaryot: ER-Stapel, Kernporen; Mikrotubuli über Zytoplasma-Meilensteine oder Tubulin, Kortex mit Aktin', () => {
    const s = stage(2);
    expect(cellScene(s).mts).toBeGreaterThan(0); // 20 Zytoplasma: erster Meilenstein
    s.run.structures.zytoplasma.count = 1;
    let c = cellScene(s);
    expect(c.stage).toBe(2);
    expect(c.er.length).toBeGreaterThan(0);
    expect(c.pores).toBeGreaterThanOrEqual(4);
    expect(c.mts).toBe(0);
    expect(c.cortex).toBe(0);
    expect(c.ribos).toBe(0);
    s.prestige.genes.tubulin = 1;
    s.prestige.genes.aktin = 1;
    c = cellScene(s);
    expect(c.mts).toBeGreaterThanOrEqual(5);
    expect(c.cargo).toBe(3);
    expect(c.cortex).toBe(1);
    s.prestige.genes.dynein = 1;
    expect(cellScene(s).cargo).toBe(8);
  });

  it('Mitochondrien nur mit dem Gen, Lipidtröpfchen nach Vorrat, Geißeln höchstens 2 sichtbar', () => {
    const s = stage(2);
    expect(cellScene(s).mitos).toBe(0);
    s.prestige.genes.mito = 1;
    expect(cellScene(s).mitos).toBeGreaterThanOrEqual(2);
    s.run.lipids = D(0);
    expect(cellScene(s).drops).toBe(0);
    s.run.lipids = D(1e4);
    const few = cellScene(s).drops;
    s.run.lipids = D(1e12);
    const many = cellScene(s).drops;
    expect(many).toBeGreaterThan(few);
    expect(many).toBeLessThanOrEqual(7);
    s.run.structures.geissel.count = 50;
    const c = cellScene(s);
    expect(c.flag.n).toBe(2);
    expect(c.flag.speed).toBeGreaterThan(1);
  });

  it('Eukaryot: glattes ER, Lysosomen und Globine erst in Stufe 3', () => {
    const s2 = stage(2);
    for (const id of ['ser', 'lysosom', 'globin'] as const) if (s2.run.structures[id]) s2.run.structures[id].count = 10;
    const c2 = cellScene(s2);
    expect(c2.ser.length + c2.lyso.length + c2.globins).toBe(0);
    const s3 = stage(3);
    for (const id of ['ser', 'lysosom', 'globin'] as const) if (s3.run.structures[id]) s3.run.structures[id].count = 10;
    const c3 = cellScene(s3);
    expect(c3.stage).toBe(3);
    expect(c3.ser.length).toBeGreaterThan(0);
    expect(c3.lyso.length).toBeGreaterThan(0);
    expect(c3.globins).toBeGreaterThan(0);
  });

  it('Teilchen der Strömung begrenzt, weniger bei Energiemangel; Mangel macht das Bild matter', () => {
    const s = stage(2);
    s.run.structures.zytoplasma.count = 5000;
    s.live.atpSupply = 10; s.live.atpDemand = 10;
    const full = cellScene(s);
    expect(full.parts).toBeLessThanOrEqual(240);
    s.live.atpSupply = 0;
    const low = cellScene(s);
    expect(low.parts).toBeLessThan(full.parts);
    s.live.sinkEff.wachstum = 0.3;
    expect(cellScene(s).starved).toBe(true);
  });
});

describe('v0.60.0: Farben „kräftig“ wie saturate(1.4) brightness(1.12) contrast(1.05)', () => {
  it('Grau bleibt grau (nur heller), Farben werden satter, Werte bleiben in 0..255', () => {
    const [r, g, b] = vivid(128, 128, 128);
    expect(r).toBe(g);
    expect(g).toBe(b);
    expect(r).toBeGreaterThan(128);
    const o = vivid(250, 175, 105);
    expect(o[0] - o[2]).toBeGreaterThan(250 - 105);
    for (const c of [vivid(255, 255, 255), vivid(0, 0, 0), vivid(255, 0, 40)]) for (const x of c) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(255); }
  });
});

import { describe, it, expect } from 'vitest';
import { newGame, SAVE_VERSION, type GameState } from '../state';
import { upRes, pathLock, buyPath, buyMeta, metaVisible, GROEL_LOCK, quoteMeta, buyEnzymeLevel } from '../actions';
import { META, type MetaId } from '../data';
import { serialize, fromJSON } from '../save';
import { D } from '../num';

function rich(): GameState {
  const s = newGame(0);
  s.run.biomass = D(1e14);
  s.run.maxBiomass = D(1e14);
  s.run.proteins = D(1e14);
  s.run.enzStock = D(1e14);
  s.run.structures.zytoplasma.count = 50;
  s.run.structures.zytoplasma.eff = 8;
  s.prestige.genes.relA = 1;
  return s;
}

describe('v0.45.0: feste Währung je Upgrade (Punkt 200)', () => {
  it('Währung hängt nur am Upgrade, nicht an groEL', () => {
    expect(upRes('eff')).toBe('protein');
    expect(upRes('enzLvl')).toBe('protein');
    expect(upRes('eco')).toBe('enzym');
    expect(upRes('special')).toBe('enzym');
    expect(upRes('qualitaet')).toBe('enzym');
    expect(upRes('cristae')).toBe('enzym');
    for (const id of ['anabol', 'aaTransport', 'glykogen', 'denovo', 'lipidtropfen'] as MetaId[]) {
      expect(upRes(id)).toBe('protein');
    }
    for (const id of Object.keys(META) as MetaId[]) {
      expect(upRes(id)).toBe(META[id].group === 'mito' || id === 'qualitaet' ? 'enzym' : 'protein');
    }
  });

  it('Sparsamkeit ist vor groEL gesperrt, danach in Enzymen kaufbar', () => {
    const s = rich();
    s.run.enzymeEra = false;
    expect(pathLock(s, 'zytoplasma', 'eco')).toBe(GROEL_LOCK);
    expect(pathLock(s, 'zytoplasma', 'special')).toBe(GROEL_LOCK);
    expect(buyPath(s, 'zytoplasma', 'eco')).toBe(false);
    s.run.enzymeEra = true;
    expect(pathLock(s, 'zytoplasma', 'eco')).toBeNull();
    const p0 = s.run.proteins, e0 = s.run.enzStock;
    expect(buyPath(s, 'zytoplasma', 'eco')).toBe(true);
    expect(s.run.proteins.eq(p0)).toBe(true);
    expect(s.run.enzStock.lt(e0)).toBe(true);
  });

  it('Ertrag und Enzym-Stufen kosten vor und nach groEL Proteine', () => {
    for (const era of [false, true]) {
      const s = rich();
      s.run.enzymeEra = era;
      s.run.enzymes.amylase = true;
      const e0 = s.run.enzStock;
      let p0 = s.run.proteins;
      expect(buyPath(s, 'zytoplasma', 'eff')).toBe(true);
      expect(s.run.proteins.lt(p0)).toBe(true);
      p0 = s.run.proteins;
      if (buyEnzymeLevel(s, 'amylase')) expect(s.run.proteins.lt(p0)).toBe(true);
      expect(s.run.enzStock.eq(e0)).toBe(true);
    }
  });

  it('Stufe 2: Stoffwechsel-Upgrades in Proteinen, nur Qualitätskontrolle in Enzymen', () => {
    const s = rich();
    s.prestige.stage = 2;
    s.run.enzymeEra = true;
    s.run.enzymes.amylase = true;
    s.run.enzLvl.amylase = 10;
    s.run.structures.fettsaeure.count = 5;
    s.run.structures.nukleoid.count = 5;
    s.run.structures.chaperon.count = 5;
    let tested = 0;
    for (const id of Object.keys(META) as MetaId[]) {
      if (!metaVisible(s, id) || !quoteMeta(s, id).ok) continue;
      const p0 = s.run.proteins, e0 = s.run.enzStock;
      expect(buyMeta(s, id)).toBe(true);
      if (upRes(id) === 'protein') {
        expect(s.run.proteins.lt(p0)).toBe(true);
        expect(s.run.enzStock.eq(e0)).toBe(true);
      } else {
        expect(s.run.enzStock.lt(e0)).toBe(true);
        expect(s.run.proteins.eq(p0)).toBe(true);
      }
      tested++;
    }
    expect(tested).toBeGreaterThanOrEqual(5);
  });

  it('Spielstand aus v0.44 lädt mit allen Stufen', () => {
    const s = rich();
    s.run.enzymeEra = true;
    s.run.structures.zytoplasma.eco = 4;
    s.run.meta.anabol = 3;
    s.run.meta.qualitaet = 2;
    const j = JSON.parse(serialize(s));
    j.version = SAVE_VERSION;
    const t = fromJSON(JSON.stringify(j));
    expect(t.run.structures.zytoplasma.eco).toBe(4);
    expect(t.run.structures.zytoplasma.eff).toBe(8);
    expect(t.run.meta.anabol).toBe(3);
    expect(t.run.meta.qualitaet).toBe(2);
    expect(t.run.enzymeEra).toBe(true);
  });
});

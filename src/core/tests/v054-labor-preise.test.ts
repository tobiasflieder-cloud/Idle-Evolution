// v0.54.0: Labor aufräumen (Punkt 225): Abbrechen, feste Preise, Cofaktor-Symbole
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { RECIPES, RECIPE, startOrder, cancelOrder, synthTick, recipeCost, recipePrice } from '../synth';
import { COF_STYLE } from '../../ui/cofactors';

function proto(stage: 2 | 3 = 2): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.prestige.generation = 20;
  s.prestige.genes.cofaktor = 1;
  s.run.biomass = D(1e12);
  s.run.nucleotides = D(1e12);
  s.run.amino = D(1e12);
  s.run.lipids = D(1e12);
  return s;
}

describe('v0.54.0: Abbrechen schaltet Wiederholen aus', () => {
  it('ein Tipp reicht: der Auftrag startet nicht neu', () => {
    const s = proto();
    s.run.synth.up.auto = 1;
    s.run.synth.slots[0].repeat = true;
    expect(startOrder(s, 0, 'nad')).toBe(true);
    expect(cancelOrder(s, 0)).toBe(true);
    expect(s.run.synth.slots[0].repeat).toBe(false);
    synthTick(s, 10);
    expect(s.run.synth.slots[0].order).toBeNull();
    // die anderen Plätze bleiben unberührt
    expect(s.run.synth.slots[1].repeat).toBe(true);
  });
});

describe('v0.54.0: feste Preise je Stufe', () => {
  it('Einsatz hängt nicht an der laufenden Produktion', () => {
    const s = proto();
    s.live.nucleotideRate = 10;
    s.live.biomassRate = D(10);
    const a = recipeCost(s, 'nad').map((c) => c.amount.toNumber());
    s.live.nucleotideRate = 1e9;
    s.live.biomassRate = D(1e9);
    s.live.aminoProd = 1e9;
    const b = recipeCost(s, 'nad').map((c) => c.amount.toNumber());
    expect(b).toEqual(a);
    expect(a).toEqual(Object.values(RECIPE.nad.price[2]));
  });

  it('Stufe 3 hat eine eigene Tabelle; jedes Rezept hat Preise für beide Stufen', () => {
    for (const r of RECIPES) for (const st of [2, 3] as const) {
      const p = Object.values(r.price[st]);
      expect(p.length).toBeGreaterThan(0);
      expect(p.every((x) => x !== undefined && x > 0)).toBe(true);
    }
    expect(recipePrice(proto(3), 'nad')).toEqual(RECIPE.nad.price[3]);
  });

  it('zu wenig Vorrat: Auftrag startet nicht', () => {
    const s = proto();
    s.run.nucleotides = D(RECIPE.nad.price[2].nukleotide! - 1);
    expect(startOrder(s, 0, 'nad')).toBe(false);
  });
});

describe('v0.54.0: Cofaktor-Symbole', () => {
  it('jeder Cofaktor hat Symbol und eigene, kräftige Farbe', () => {
    const colors = new Set<string>();
    for (const r of RECIPES) {
      const st = COF_STYLE[r.id];
      expect(st, r.id).toBeDefined();
      expect(st.svg).toContain('#fff');
      expect(st.color).toMatch(/^#[0-9a-f]{6}$/i);
      // weißes Symbol braucht ein dunkles bis mittleres Kästchen (relative Helligkeit klein)
      const [R, G, B] = [1, 3, 5].map((k) => parseInt(st.color.slice(k, k + 2), 16) / 255);
      expect(0.2126 * R + 0.7152 * G + 0.0722 * B, r.id).toBeLessThan(0.55);
      colors.add(st.color.toLowerCase());
    }
    expect(colors.size).toBe(RECIPES.length);
  });
});

import { describe, it, expect } from 'vitest';
import { newGame, SAVE_VERSION, type GameState } from './state';
import * as DATA from './data';
import { CENZ, GENE } from './data';
import {
  autoBuy, AUTO, autoKey, autoLabel, quoteCombatEnz, buyCombatEnz, quoteTrait, quoteCreature, newAutoStats,
} from './actions';
import * as ACTIONS from './actions';
import { creatureStats, waveOf } from './tick';
import { serialize, fromJSON } from './save';
import { D } from './num';

/** Kampfbereite Zelle mit Auto-Kauf (lac-Operon) */
function fighter(): GameState {
  const s = newGame(0);
  s.prestige.generation = 5;
  s.prestige.genes.operon = 1;
  s.run.creatures = 5;
  s.run.biomass = D(0);
  s.run.proteins = D(0);
  s.run.enzStock = D(0);
  s.run.fremdgene = D(0);
  s.settings.auto = {};
  s.settings.autoLimit = 'none';
  return s;
}
function autoTick(s: GameState, st = newAutoStats()) { return autoBuy(s, AUTO.every, st); }

describe('v0.48.0: Fähigkeiten entfernt (Punkt 211)', () => {
  it('keine Fähigkeiten, Plätze oder Gegnertypen mehr', () => {
    const d = DATA as Record<string, unknown>;
    expect(d.ABILITIES).toBeUndefined();
    expect(d.ABILITY_SLOTS).toBeUndefined();
    expect(d.foeTypeOf).toBeUndefined();
    expect((ACTIONS as Record<string, unknown>).setAbilitySlot).toBeUndefined();
    const s = newGame(0);
    expect((s.settings as unknown as Record<string, unknown>).abSlots).toBeUndefined();
    expect((s.run as unknown as Record<string, unknown>).abil).toBeUndefined();
    expect((waveOf(s, 15) as unknown as Record<string, unknown>).type).toBeUndefined();
  });
  it('Kampf-Enzyme Lysozym und Katalase wie in v0.46.0, Bossnamen aus v0.47.0', () => {
    expect(Object.keys(CENZ).sort()).toEqual(['katalase', 'lysozym']);
    const s = newGame(0);
    expect(waveOf(s, 10).name).toBe('Bacillus-Kolonie');
    expect(waveOf(s, 35).name).toBe('Biofilm-Konsortium');
  });
  it('Kampf-Enzyme nur mit Enzymen und erst ab groEL', () => {
    const s = fighter();
    s.run.enzStock = D(1e9);
    s.run.proteins = D(1e9);
    s.run.fremdgene = D(1e9);
    expect(buyCombatEnz(s, 'lysozym')).toBe(false);
    s.run.enzymeEra = true;
    const q = quoteCombatEnz(s, 'lysozym');
    expect(q.genes).toBeUndefined();
    expect(buyCombatEnz(s, 'lysozym')).toBe(true);
    expect(s.run.enzStock.toNumber()).toBeCloseTo(1e9 - q.cost.toNumber());
    expect(s.run.proteins.toNumber()).toBe(1e9);
    expect(s.run.fremdgene.toNumber()).toBe(1e9);
  });
  it('Lysozym wirkt wieder als Schaden', () => {
    const s = fighter();
    const d0 = creatureStats(s).dps;
    s.run.cEnz.lysozym = 10;
    expect(creatureStats(s).dps).toBeGreaterThan(d0 * 2);
  });
});

describe('v0.48.0: Migration v0.47 → v0.48', () => {
  function save47(abil: Record<string, number>): string {
    const raw = JSON.parse(serialize(newGame(0))) as Record<string, Record<string, unknown>> & { version: number };
    raw.version = 9;
    raw.run.abil = abil;
    raw.run.cEnz = { katalase: 2 };
    raw.settings.abSlots = ['colicin', 'lysozym'];
    return JSON.stringify(raw);
  }
  it('Lysozym-Stufe wird Kampf-Enzym, Rest und Plätze entfallen', () => {
    const s = fromJSON(save47({ colicin: 12, lysozym: 9, dispersin: 3, amp: 1 }));
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.run.cEnz.lysozym).toBe(9);
    expect(s.run.cEnz.katalase).toBe(2);
    expect((s.run as unknown as Record<string, unknown>).abil).toBeUndefined();
    expect((s.settings as unknown as Record<string, unknown>).abSlots).toBeUndefined();
  });
  it('v0.46-Spielstand lädt unverändert', () => {
    const raw = JSON.parse(serialize(newGame(0))) as Record<string, Record<string, unknown>> & { version: number };
    raw.version = 8;
    raw.run.cEnz = { lysozym: 4, katalase: 1 };
    const s = fromJSON(JSON.stringify(raw));
    expect(s.run.cEnz.lysozym).toBe(4);
    expect(s.run.cEnz.katalase).toBe(1);
  });
});

describe('v0.48.0: Auto-Kauf im Kampf', () => {
  it('nur mit lac-Operon', () => {
    const s = fighter();
    s.prestige.genes.operon = 0;
    s.run.biomass = D(1e30);
    s.settings.auto = { [autoKey.creature()]: true };
    expect(autoTick(s)).toBe(0);
    expect(s.run.creatures).toBe(5);
    s.prestige.genes.operon = 1;
    expect(autoTick(s)).toBe(1);
    expect(s.run.creatures).toBe(6);
  });
  it('günstigster zuerst bei gleicher Ressource', () => {
    const s = fighter();
    s.run.traits.geissel = 4; // teurer als Zellwand Stufe 0
    s.run.fremdgene = D(1e30);
    s.settings.auto = { [autoKey.trait('geissel')]: true, [autoKey.trait('zellwand')]: true };
    const cheap = quoteTrait(s, 'zellwand').cost;
    expect(cheap.lt(quoteTrait(s, 'geissel').cost)).toBe(true);
    s.run.proteins = cheap.mul(1.01);
    expect(autoTick(s)).toBe(1);
    expect(s.run.traits.zellwand).toBe(1);
    expect(s.run.traits.geissel).toBe(4);
  });
  it('Grenze 50 % je Ressource, Fremdgene eingeschlossen', () => {
    const s = fighter();
    s.settings.autoLimit = 'half';
    s.settings.auto = { [autoKey.trait('toxin')]: true };
    const q = quoteTrait(s, 'toxin');
    s.run.proteins = q.cost.mul(10);
    s.run.fremdgene = q.genes!.mul(1.5); // reicht, aber über der Hälfte
    expect(autoTick(s)).toBe(0);
    s.run.fremdgene = q.genes!.mul(2.01);
    const st = newAutoStats();
    expect(autoTick(s, st)).toBe(1);
    expect(s.run.traits.toxin).toBe(1);
    expect(st.genes.toNumber()).toBeCloseTo(q.genes!.toNumber());
    expect(st.bought[autoKey.trait('toxin')]).toBe(1);
  });
  it('Jägerzellen kosten Biomasse, Grenze 50 %', () => {
    const s = fighter();
    s.settings.autoLimit = 'half';
    s.settings.auto = { [autoKey.creature()]: true };
    const c = quoteCreature(s, 1).cost;
    s.run.biomass = c.mul(1.5);
    expect(autoTick(s)).toBe(0);
    s.run.biomass = c.mul(2.01);
    expect(autoTick(s)).toBe(1);
    expect(s.run.creatures).toBe(6);
  });
  it('überspringt Gesperrtes: Kampf-Enzyme vor groEL, Merkmale ohne Jägerzelle', () => {
    const s = fighter();
    s.run.enzStock = D(1e30);
    s.run.proteins = D(1e30);
    s.run.fremdgene = D(1e30);
    s.settings.auto = { [autoKey.cenz('lysozym')]: true, [autoKey.cenz('katalase')]: true };
    expect(autoTick(s)).toBe(0);
    s.run.enzymeEra = true;
    expect(autoTick(s)).toBe(2);
    expect(s.run.cEnz.lysozym).toBe(1);
    expect(s.run.cEnz.katalase).toBe(1);
    s.run.creatures = 0;
    s.settings.auto = { [autoKey.trait('kapsel')]: true, [autoKey.cenz('lysozym')]: true };
    expect(autoTick(s)).toBe(0);
  });
  it('Namen für „Willkommen zurück“; Gen-Text lac-Operon nennt den Kampf', () => {
    const s = fighter();
    expect(autoLabel(s, autoKey.creature())).toContain('Jägerzelle');
    expect(autoLabel(s, autoKey.trait('geissel'))).toBe(DATA.TRAIT.geissel.name);
    expect(autoLabel(s, autoKey.cenz('lysozym'))).toBe(CENZ.lysozym.name);
    expect(GENE.operon.info).toContain('Kampf');
    expect(GENE.operon.info).not.toContain('Handarbeit');
  });
});

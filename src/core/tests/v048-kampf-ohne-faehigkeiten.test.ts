import { describe, it, expect } from 'vitest';
import { newGame, SAVE_VERSION, type GameState } from '../state';
import * as DATA from '../data';
import { CENZ, GENE } from '../data';
import {
  autoBuy, AUTO, quoteCombatEnz, buyCombatEnz, newAutoStats,
} from '../actions';
import * as ACTIONS from '../actions';
import { creatureStats, waveOf } from '../tick';
import { serialize, fromJSON } from '../save';
import { D } from '../num';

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

// v0.53.0 (Punkt 220): Auto-Kauf im Kampf zurückgenommen
describe('v0.48.0/v0.53.0: kein Auto-Kauf im Kampf', () => {
  it('alte Kampf-Einträge kaufen nichts', () => {
    const s = fighter();
    s.run.biomass = D(1e30);
    s.run.proteins = D(1e30);
    s.run.fremdgene = D(1e30);
    s.settings.auto = { creature: true, 'trait:geissel': true, 'cenz:lysozym': true };
    expect(autoTick(s)).toBe(0);
    expect(s.run.creatures).toBe(5);
    expect(GENE.operon.info).toContain('Strukturen');
  });
});

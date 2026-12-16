import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from './state';
import { foeTypeOf, matchOf, MATCH, ABILITIES, ABILITY, type AbilityId, type FoeType } from './data';
import { abilityLock, buyAbility, quoteAbility, setAbilitySlot, bossFightActive, prestige } from './actions';
import { abilityMult, abilityBonus, creatureStats, waveOf } from './tick';
import { serialize, fromJSON } from './save';
import { D } from './num';

function fighter(): GameState {
  const s = newGame(0);
  s.prestige.generation = 3;
  s.run.creatures = 5;
  s.run.proteins = D(1e12);
  s.run.enzStock = D(1e12);
  return s;
}

describe('v0.47.0: Gegnertypen je Welle (Punkt 210)', () => {
  it('Welle 1–10 abwechselnd, dann Abschnitte, Bosse passend', () => {
    expect(foeTypeOf(1)).toBe('gramneg');
    expect(foeTypeOf(2)).toBe('grampos');
    expect(foeTypeOf(5)).toBe('gramneg'); // Bdellovibrio
    expect(foeTypeOf(10)).toBe('grampos'); // Bacillus-Kolonie
    for (let n = 11; n <= 20; n++) expect(foeTypeOf(n)).toBe('gramneg');
    for (let n = 21; n <= 30; n++) expect(foeTypeOf(n)).toBe('grampos');
    for (let n = 31; n <= 39; n++) expect(foeTypeOf(n)).toBe('biofilm');
    expect(foeTypeOf(40)).toBe('archaeon');
    expect(foeTypeOf(41)).not.toBeNull();
  });
  it('Stufe 2 und 3: Gegner ohne Typ', () => {
    expect(foeTypeOf(12, 2)).toBeNull();
    expect(foeTypeOf(12, 3)).toBeNull();
  });
  it('Wellen tragen Typ und Namen; Boss 40 ist das Asgard-Archaeon', () => {
    const s = newGame(0);
    expect(waveOf(s, 15).type).toBe('gramneg');
    expect(waveOf(s, 15).name).toContain('Myxobakterien');
    expect(waveOf(s, 40).type).toBe('archaeon');
    expect(waveOf(s, 40).name).toContain('Asgard');
  });
});

describe('v0.47.0: Matchup-Faktoren', () => {
  const table: [AbilityId, FoeType, number][] = [
    ['colicin', 'gramneg', 3], ['colicin', 'grampos', 0.5], ['colicin', 'biofilm', 1], ['colicin', 'archaeon', 1],
    ['lysozym', 'grampos', 3], ['lysozym', 'gramneg', 0.5], ['lysozym', 'biofilm', 0.5], ['lysozym', 'archaeon', 0],
    ['dispersin', 'biofilm', 3], ['dispersin', 'gramneg', 0.5], ['dispersin', 'grampos', 0.5], ['dispersin', 'archaeon', 1],
    ['amp', 'archaeon', 3], ['amp', 'grampos', 0.5], ['amp', 'gramneg', 1], ['amp', 'biofilm', 1],
  ];
  it.each(table)('%s gegen %s: ×%s', (id, t, f) => expect(matchOf(id, t)).toBe(f));
  it('ohne Typ neutral', () => { for (const a of ABILITIES) expect(matchOf(a.id, null)).toBe(MATCH.neutral); });
  it('Bonus wirkt mit dem Faktor, Grundschaden bleibt', () => {
    const s = fighter();
    s.run.abil.colicin = 10;
    const b = abilityBonus('colicin', 10);
    expect(abilityMult(s, 'gramneg')).toBeCloseTo(1 + 3 * (b - 1));
    expect(abilityMult(s, 'grampos')).toBeCloseTo(1 + 0.5 * (b - 1));
    expect(abilityMult(s, 'biofilm')).toBeCloseTo(b);
  });
});

describe('v0.47.0: Plätze', () => {
  it('nur belegte Fähigkeiten wirken', () => {
    const s = fighter();
    s.run.enzymeEra = true;
    s.run.abil.lysozym = 15;
    s.run.battle.wave = 22; // Gram-positiv
    const without = creatureStats(s).dps;
    expect(setAbilitySlot(s, 1, 'lysozym')).toBe(true);
    expect(creatureStats(s).dps).toBeGreaterThan(without * 10);
    expect(setAbilitySlot(s, 1, null)).toBe(true);
    expect(creatureStats(s).dps).toBeCloseTo(without);
  });
  it('schwache Fähigkeit nie schlechter als keine; wirkungslose wie keine', () => {
    const s = fighter();
    s.run.enzymeEra = true;
    s.run.abil.lysozym = 20;
    s.settings.abSlots = [null, null];
    s.run.battle.wave = 15; // Gram-negativ: Lysozym schwach
    const none = creatureStats(s).dps;
    s.settings.abSlots = [null, 'lysozym'];
    expect(creatureStats(s).dps).toBeGreaterThanOrEqual(none);
    s.run.battle.wave = 40; // Archaeon: wirkungslos
    const none40 = (() => { s.settings.abSlots = [null, null]; return creatureStats(s).dps; })();
    s.settings.abSlots = [null, 'lysozym'];
    expect(creatureStats(s).dps).toBeCloseTo(none40);
  });
  it('Tausch: steht die Fähigkeit auf dem anderen Platz, wechseln beide', () => {
    const s = fighter();
    s.run.enzymeEra = true;
    s.settings.abSlots = ['colicin', 'lysozym'];
    expect(setAbilitySlot(s, 0, 'lysozym')).toBe(true);
    expect(s.settings.abSlots).toEqual(['lysozym', 'colicin']);
  });
  it('kein Tausch während eines laufenden Bosskampfs', () => {
    const s = fighter();
    s.run.battle.wave = 5;
    s.run.battle.active = true;
    s.run.battle.enemyHp = 100;
    expect(bossFightActive(s)).toBe(true);
    expect(setAbilitySlot(s, 1, 'colicin')).toBe(false);
    expect(s.settings.abSlots).toEqual(['colicin', null]);
  });
  it('neue Spielstände: Colicine auf Platz 1; Plätze bleiben beim Generationswechsel, Stufen verfallen', () => {
    const s = newGame(0);
    expect(s.settings.abSlots).toEqual(['colicin', null]);
    s.run.enzymeEra = true;
    s.settings.abSlots = ['colicin', 'dispersin'];
    s.run.abil.dispersin = 7;
    s.run.biomass = D(1e30);
    s.run.maxBiomass = D(1e30);
    s.run.highestWave = 12;
    prestige(s);
    expect(s.settings.abSlots).toEqual(['colicin', 'dispersin']);
    expect(s.run.abil.dispersin ?? 0).toBe(0);
  });
});

describe('v0.47.0: Freischaltungen', () => {
  it('Colicine von Anfang an, Lysozym und Dispersin mit groEL, AMP nach Boss 30', () => {
    const s = fighter();
    expect(abilityLock(s, 'colicin')).toBeNull();
    expect(abilityLock(s, 'lysozym')).not.toBeNull();
    expect(abilityLock(s, 'dispersin')).not.toBeNull();
    expect(abilityLock(s, 'amp')).not.toBeNull();
    expect(buyAbility(s, 'lysozym')).toBe(false);
    s.run.enzymeEra = true;
    expect(abilityLock(s, 'lysozym')).toBeNull();
    expect(abilityLock(s, 'dispersin')).toBeNull();
    s.run.highestWave = 29;
    expect(abilityLock(s, 'amp')).not.toBeNull();
    s.run.highestWave = 30;
    expect(abilityLock(s, 'amp')).toBeNull();
  });
  it('Kauf kostet die richtige Währung und hebt die Stufe', () => {
    const s = fighter();
    s.run.enzymeEra = true;
    const p0 = s.run.proteins, e0 = s.run.enzStock;
    const qc = quoteAbility(s, 'colicin');
    expect(buyAbility(s, 'colicin')).toBe(true);
    expect(s.run.proteins.toNumber()).toBeCloseTo(p0.sub(qc.cost).toNumber());
    const ql = quoteAbility(s, 'lysozym');
    expect(buyAbility(s, 'lysozym')).toBe(true);
    expect(s.run.enzStock.toNumber()).toBeCloseTo(e0.sub(ql.cost).toNumber());
    expect(s.run.abil.colicin).toBe(1);
    expect(s.run.abil.lysozym).toBe(1);
    expect(ABILITY.lysozym.res).toBe('enzym');
  });
  it('ohne Jägerzelle kein Kauf', () => {
    const s = fighter();
    s.run.creatures = 0;
    expect(buyAbility(s, 'colicin')).toBe(false);
  });
});

describe('v0.47.0: Migration v0.46 → v0.47', () => {
  function oldSave(lyso: number): string {
    const s = newGame(0);
    const raw = JSON.parse(serialize(s)) as Record<string, Record<string, unknown>> & { version: number };
    raw.version = 8;
    (raw.run as Record<string, unknown>).cEnz = { lysozym: lyso, katalase: 4 };
    delete (raw.run as Record<string, unknown>).abil;
    delete raw.settings.abSlots;
    return JSON.stringify(raw);
  }
  it('Lysozym-Stufen werden Fähigkeitsstufen, Lysozym auf Platz 2', () => {
    const s = fromJSON(oldSave(13));
    expect(s.run.abil.lysozym).toBe(13);
    expect(s.run.cEnz.katalase).toBe(4);
    expect((s.run.cEnz as Record<string, number>).lysozym).toBeUndefined();
    expect(s.settings.abSlots).toEqual(['colicin', 'lysozym']);
  });
  it('ohne Lysozym: Colicine auf Platz 1, Platz 2 leer', () => {
    const s = fromJSON(oldSave(0));
    expect(s.settings.abSlots).toEqual(['colicin', null]);
    expect(s.run.abil.colicin).toBe(0);
  });
});

import { describe, it, expect } from 'vitest';
import { newGame, SAVE_VERSION, type GameState } from './state';
import { serialize, fromJSON } from './save';
import { offlineCapHours, dnaDamping, dnaRecordOf } from './actions';
import { simulateOffline } from './offline';
import { cycleNeed } from './cycles';
import { CYCLE, PRESTIGE, DNA_DAMP } from './data';
import { D } from './num';

function base(): GameState {
  const s = newGame(0);
  s.prestige.generation = 3;
  s.run.biomass = D(1e9);
  s.run.maxBiomass = D(1e9);
  return s;
}

describe('v0.43.0: Zyklen langsamer, Offline 12 h (Punkt 195)', () => {
  it('Zyklen-Werte: erster nach 10 min, +32 % je Zyklus, 1 % Nukleotide; nach 24 h höchstens 14 Zyklen', () => {
    const s = base();
    expect(CYCLE.time).toBe(600);
    expect(CYCLE.timeRatio).toBe(1.32);
    expect(cycleNeed(s, 0).time).toBe(600);
    expect(cycleNeed(s, 5).time).toBeCloseTo(600 * 1.32 ** 5, 6);
    expect(cycleNeed(s, CYCLE.nucFrom).nuc.toNumber()).toBe(Math.floor(cycleNeed(s, CYCLE.nucFrom).bio.toNumber() * 0.01));
    // reine Zeitbremse: Zyklus 14 erst nach gut 24 h, also nach 24 h höchstens ×2,95
    let t = 0, n = 0;
    while (t + cycleNeed(s, n).time <= 24 * 3600) { t += cycleNeed(s, n).time; n++; }
    expect(n).toBe(13);
    expect(1 + CYCLE.dnaPer * n).toBeCloseTo(2.95, 9);
  });

  it('Laden eines v0.42-Spielstands: abgeschlossene Zyklen bleiben (keine neue Umrechnung)', () => {
    const s = base();
    s.run.time = 14 * 3600;
    s.run.cycles = 27;
    s.run.cycleAt = 13 * 3600;
    const j = JSON.parse(serialize(s));
    expect(j.version).toBe(SAVE_VERSION);
    j.version = 8; // Stand v0.42.0
    const t = fromJSON(JSON.stringify(j));
    expect(t.run.cycles).toBe(27);
    expect(t.run.cycleAt).toBe(13 * 3600);
    // der nächste Zyklus folgt den neuen Werten
    expect(cycleNeed(t).time).toBeCloseTo(600 * 1.32 ** 15 * 1.1 ** 12, 3); // ab Zyklus 17 nur +10 % (v0.44.0)
  });

  it('Offline-Grenze 12 h (+4 h je spo0A): eine Nacht von 10 h wird ganz nachgerechnet', () => {
    const s = base();
    expect(PRESTIGE.offlineBaseHours).toBe(12);
    expect(offlineCapHours(s)).toBe(12);
    s.prestige.genes.spo0A = 2;
    expect(offlineCapHours(s)).toBe(20);
    s.prestige.genes.spo0A = 0;
    const rep = simulateOffline(s, 10 * 3600)!;
    expect(rep.seconds).toBe(10 * 3600);
    expect(simulateOffline(base(), 15 * 3600)!.seconds).toBe(12 * 3600);
  });

  it('Start-Rekord: Generation 1 dämpft ab 2 × 100 DNA, danach zählt der echte Rekord', () => {
    const s = newGame(0);
    expect(DNA_DAMP.first).toBe(100);
    expect(dnaRecordOf(s)).toBe(100);
    expect(dnaDamping(s, 200)).toBe(1);
    expect(dnaDamping(s, 400)).toBeCloseTo((200 * Math.pow(2, DNA_DAMP.exp)) / 400, 9);
    s.prestige.dnaRecord = 500;
    expect(dnaRecordOf(s)).toBe(500);
    expect(dnaDamping(s, 1000)).toBe(1);
  });
});

import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { tick } from '../tick';
import { bulkPlan, buyBulk, BULK_LABEL, quoteMeta, runRealTime, chronicleNow, buyGene } from '../actions';
import { simulateOffline } from '../offline';
import { fmtClock } from '../num';
import { STAGE2, STAGE3 } from '../data';
import { serialize, fromJSON } from '../save';
import { D } from '../num';

/** Bakterium mit Amylase Stufe 5 (Stoffwechsel-Upgrades sichtbar) und vielen Proteinen */
function rich() {
  const s = newGame(0);
  s.run.enzymes.amylase = true;
  s.run.enzLvl.amylase = 5;
  s.run.structures.zytoplasma.count = 20;
  s.run.structures.membran.count = 10;
  s.run.structures.ribosom.count = 5;
  s.run.structures.nukleoid.count = 1;
  s.run.proteins = D(1e12);
  return s;
}

describe('v0.39.0', () => {
  it('183: „Alle +1“ lässt sich auf die Upgrades eines Glieds beschränken', () => {
    const s = rich();
    const all = bulkPlan(s, 'meta');
    expect(all.n).toBeGreaterThanOrEqual(2);
    const one = bulkPlan(s, 'meta', ['aaTransport']);
    expect(one.n).toBe(1);
    expect(one.cost.lt(all.cost)).toBe(true);
    const before = { ...s.run.meta };
    expect(buyBulk(s, 'meta', ['aaTransport', 'glykogen'])).toBe(2);
    expect(s.run.meta.aaTransport).toBe(before.aaTransport + 1);
    expect(s.run.meta.glykogen).toBe(before.glykogen + 1);
    expect(s.run.meta.denovo).toBe(before.denovo);
    // Die Beschriftung nennt, was gekauft wird
    expect(BULK_LABEL.meta).toBe('Stoffwechsel-Upgrades');
    expect(BULK_LABEL.eff).toBe('Ertrags-Stufen');
  });

  it('184: Die De-novo-Nukleotidsynthese verbraucht Aminosäuren', () => {
    const a = rich();
    const b = rich();
    b.run.meta.denovo = 10;
    for (let i = 0; i < 30; i++) { tick(a, 1); tick(b, 1); }
    expect(b.live.nucDeNovo).toBeGreaterThan(0);
    // Bilanz enthält alle Verbraucher
    const L = b.live;
    expect(L.aminoRate).toBeCloseTo(L.aminoProd + L.aminoImport - L.nucDeNovo - L.synthAa - L.aminoUse, 6);
    // Weniger Aminosäuren für die Ribosomen bzw. im Vorrat als ohne Nukleotidsynthese
    expect(b.run.amino.add(b.live.aminoUse * 30).toNumber()).toBeLessThan(a.run.amino.add(a.live.aminoUse * 30).toNumber() + 1e-9);
  });

  it('185: Stoffwechsel-Upgrades haben ab Stufe 2 einen eigenen, höheren Maßstab', () => {
    expect(STAGE2.scale.meta).toBeGreaterThan(1000);
    expect(STAGE3.scale.meta).toBeGreaterThanOrEqual(1);
    const s = rich();
    const q1 = quoteMeta(s, 'aaTransport').cost;
    s.prestige.stage = 2;
    const q2 = quoteMeta(s, 'aaTransport').cost;
    expect(q2.div(q1).toNumber()).toBeGreaterThan(1000);
  });

  it('Alter Spielstand ohne neue Felder lädt weiter', () => {
    const s = rich();
    const raw = JSON.parse(serialize(s));
    delete raw.live;
    const t = fromJSON(JSON.stringify(raw));
    expect(t).not.toBeNull();
    tick(t!, 1);
    expect(Number.isFinite(t!.live.synthAa)).toBe(true);
  });

  it('Timer: Laufzeit der Generation zählt auch Offline-Zeit über die Obergrenze hinaus', () => {
    const s = rich();
    const t0 = Date.now();
    s.run.started = t0 - 30 * 3600 * 1000; // vor 30 h begonnen
    s.run.time = 2 * 3600;
    simulateOffline(s, 20 * 3600); // 20 h weg, nachgerechnet werden höchstens 12 h (v0.43.0)
    expect(s.run.away).toBe(20 * 3600);
    expect(runRealTime(s, t0)).toBeCloseTo(30 * 3600, 0);
    expect(chronicleNow(s, 0).away).toBe(20 * 3600);
    // nie kürzer als die gespielte Zeit
    s.run.started = t0;
    expect(runRealTime(s, t0)).toBeGreaterThanOrEqual(s.run.time);
    expect(fmtClock(3723)).toBe('1:02:03');
    expect(fmtClock(90000)).toBe('1 d 1:00:00');
  });

  it('Timer: läuft über eine Evolution weiter, alter Spielstand bekommt eine Schätzung', () => {
    const s = rich();
    s.run.started = 12345;
    s.run.away = 99;
    s.prestige.dna = D(1e30);
    s.prestige.generation = 20;
    s.prestige.asgard = true;
    if (buyGene(s, 'kernhuelle')) {
      expect(s.run.started).toBe(12345);
      expect(s.run.away).toBe(99);
    }
    const raw = JSON.parse(serialize(rich()));
    delete raw.run.started;
    delete raw.run.away;
    raw.run.time = 3600;
    raw.lastSaved = 1e12;
    const t = fromJSON(JSON.stringify(raw));
    expect(t.run.started).toBe(1e12 - 3600 * 1000);
    expect(t.run.away).toBe(0);
  });
});

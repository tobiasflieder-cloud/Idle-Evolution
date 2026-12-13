import { describe, it, expect } from 'vitest';
import { newGame } from './state';
import { tick } from './tick';
import { bulkPlan, buyBulk, BULK_LABEL } from './actions';
import { STAGE2, STAGE3 } from './data';
import { serialize, fromJSON } from './save';
import { D } from './num';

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

  it('185: Enzyme und Proteine sind ab Stufe 2 teurer als Biomasse', () => {
    expect(STAGE2.scale.enz).toBeGreaterThan(STAGE2.scale.bio);
    expect(STAGE2.scale.prot).toBeGreaterThan(STAGE2.scale.bio);
    expect(STAGE3.scale.enz).toBeGreaterThan(STAGE3.scale.bio);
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
});

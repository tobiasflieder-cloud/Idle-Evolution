// v0.58.0: Energie nachvollziehbar (Punkt 236), Balancing (237), Lipid-Mangel (238), NAD⁺-Pool (239)
import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { D } from '../num';
import { tick, effMult } from '../tick';
import { energyOptions, bestEnergyOpt, atpSupplyOf, SEC_FLOOR } from '../energy';
import { fromJSON, serialize } from '../save';
import { SYNTH_UP, synthMult } from '../synth';
import { STRUCT } from '../data';
import cellSrc from '../../ui/tabs/CellTab.svelte?raw';
import barSrc from '../../ui/components/ResourceBar.svelte?raw';

/** Bakterium mit Membran, Ribosomen und Vorräten */
function bact(): GameState {
  const s = newGame(0);
  s.run.biomass = D(1e9);
  s.run.proteins = D(1e9);
  s.run.highestWave = 10;
  s.run.structures.zytoplasma.count = 20;
  s.run.structures.membran.count = 20;
  s.run.structures.ribosom.count = 5;
  tick(s, 1);
  return s;
}
/** Proto-Eukaryot mit Mitochondrium und Labor */
function proto(): GameState {
  const s = newGame(0);
  s.prestige.stage = 2;
  s.prestige.generation = 12;
  s.prestige.genes.mito = 1;
  s.prestige.genes.cofaktor = 1;
  s.run.biomass = D(1e12);
  s.run.lipids = D(1e12);
  s.run.proteins = D(1e12);
  s.run.enzStock = D(1e15);
  s.run.highestWave = 20;
  s.run.structures.zytoplasma.count = 20;
  s.run.structures.membran.count = 20;
  s.run.structures.ribosom.count = 5;
  tick(s, 1);
  return s;
}

describe('v0.58.0: Energie-Empfehlung rechnet (Punkt 236)', () => {
  it('Probe-Rechnung stimmt: Transporter-Affinität +1 bringt genau ×1,25 ATP', () => {
    const s = bact();
    const o = energyOptions(s).find((x) => x.id === 'membranEff')!;
    expect(o).toBeTruthy();
    expect(1 + o.gain).toBeCloseTo(STRUCT.membran.eff!.mult, 6);
    // die Kopie ändert den Spielstand nicht
    expect(s.run.structures.membran.eff).toBe(0);
    expect(effMult(s, 'membran')).toBe(1);
  });

  it('empfiehlt den Kauf mit dem größten ATP-Zuwachs je Kosten', () => {
    const s = bact();
    const opts = energyOptions(s);
    expect(opts.length).toBeGreaterThan(1);
    const best = bestEnergyOpt(opts)!;
    for (const o of opts) {
      expect(o.score).toBeCloseTo(o.net / (o.secs + SEC_FLOOR), 12);
      if (!o.swap) expect(best.score).toBeGreaterThanOrEqual(o.score);
    }
    // nach Zuwachs je Kosten sortiert
    for (let i = 1; i < opts.length; i++) expect(opts[i - 1].score).toBeGreaterThanOrEqual(opts[i].score);
  });

  it('Cristae werden nicht empfohlen, wenn Amylase mehr bringt', () => {
    const s = proto();
    // Membran-Upgrades aus dem Vergleich nehmen: nur Amylase gegen Cristae
    s.run.structures.membran.eff = 20; // Stufe 21 braucht Amylase Stufe 5 (gesperrt)
    tick(s, 1);
    const opts = energyOptions(s);
    const amy = opts.find((x) => x.id === 'amylase')!;
    const cri = opts.find((x) => x.id === 'cristae')!;
    expect(amy && cri).toBeTruthy();
    // Cristae erhöhen auch den Bedarf (mehr Atmung): netto bringen sie weniger als ihr ATP-Zuwachs
    expect(cri.demandGain).toBeGreaterThan(0);
    expect(cri.net).toBeLessThan(cri.gain);
    expect(amy.net).toBeGreaterThan(cri.net);
    expect(bestEnergyOpt(opts)!.id).not.toBe('cristae');
  });
});

describe('v0.58.0: NAD⁺-Pool (Punkt 239)', () => {
  it('erhöht das ATP-Angebot um den Faktor des Ausbaus', () => {
    const a = proto();
    const b = proto();
    b.run.synth.up.nadpool = 25;
    tick(a, 1);
    tick(b, 1);
    expect(synthMult(b, 'nadpool')).toBeCloseTo((1 + 0.02 * 25) * 1.2);
    expect(b.live.atpSupply / a.live.atpSupply).toBeCloseTo(synthMult(b, 'nadpool'), 3);
    expect(atpSupplyOf(b) / atpSupplyOf(a)).toBeCloseTo(synthMult(b, 'nadpool'), 6);
  });

  it('steht in der Empfehlung mit +2 % ATP je Stufe', () => {
    const s = proto();
    s.run.synth.cof.nad = 100;
    const o = energyOptions(s).find((x) => x.id === 'nadpool')!;
    expect(o).toBeTruthy();
    expect(o.gain).toBeCloseTo(0.02, 6);
    expect(o.ok).toBe(true);
  });

  it('Umbenennung: „Glykolyse-Zwischenprodukte“ behält die Stufen', () => {
    expect(SYNTH_UP.glykolyse.name).toBe('Glykolyse-Zwischenprodukte');
    expect(SYNTH_UP.nadpool.name).toBe('NAD⁺-Pool');
    const s = proto();
    s.run.synth.up.glykolyse = 17;
    const back = fromJSON(serialize(s));
    expect(back.run.synth.up.glykolyse).toBe(17);
    expect(back.run.synth.up.nadpool ?? 0).toBe(0);
  });
});

describe('v0.58.0: Lipid-Mangel (Punkt 238) und Balancing (Punkt 237)', () => {
  it('kein roter Text in der Struktur-Karte, Tipps im Lipid-Fenster', () => {
    expect(cellSrc).not.toContain('Lipide fehlen');
    expect(cellSrc).not.toContain('lipmiss');
    // Kosten-Chip wird rot markiert wie bei fehlender Biomasse
    expect(cellSrc).toContain('class:short');
    expect(barSrc).toContain('Lipidtröpfchen');
  });

  it('Membran-Lipide günstiger (60 → 5)', () => {
    expect(STRUCT.membran.lipid).toBe(5);
  });
});

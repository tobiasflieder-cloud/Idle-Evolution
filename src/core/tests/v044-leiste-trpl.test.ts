import { describe, it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { tick } from '../tick';
import { trpLRiboGain } from '../actions';
import { cycleNeed, cycleTime } from '../cycles';
import { barCols, hiddenWarn } from '../../ui/resStatus';
import { D } from '../num';

function base(): GameState {
  const s = newGame(0);
  s.run.biomass = D(1e9);
  s.run.maxBiomass = D(1e9);
  s.run.structures.zytoplasma.count = 5;
  return s;
}

describe('v0.44.0: Feedback 196–199', () => {
  it('198: Leiste in Stufe 1 mit Enzymen statt Nukleotiden, ab Stufe 2 unverändert', () => {
    expect(barCols(1)).toEqual(['biomasse', 'aminosaeure', 'protein', 'nukleotid']);
    expect(barCols(1, false)).toEqual(['biomasse', 'aminosaeure', 'protein', 'nukleotid']);
    expect(barCols(1, true)).toEqual(['biomasse', 'aminosaeure', 'protein', 'enzym']);
    expect(barCols(2, true)).toEqual(['biomasse', 'protein', 'enzym', 'lipid']);
    expect(barCols(2, false)).toEqual(['biomasse', 'protein', 'enzym', 'lipid']);
  });

  it('198: Nukleotide in der Übersicht: Warnpunkt, wenn der nächste Zyklus nur noch auf Nukleotide wartet', () => {
    const s = base();
    s.run.enzymeEra = true;
    s.run.meta.denovo = 1; // Nukleotide sind freigeschaltet
    s.run.cycles = 5; // braucht Nukleotide
    s.run.cycleAt = 0;
    s.run.time = cycleNeed(s).time + 1;
    s.run.maxBiomass = cycleNeed(s).bio.mul(2);
    s.run.nucleotides = D(0);
    expect(hiddenWarn(s)).toContain('nukleotid');
    // genug Nukleotide: kein Warnpunkt
    s.run.nucleotides = cycleNeed(s).nuc.mul(2);
    expect(hiddenWarn(s)).not.toContain('nukleotid');
    // Zeit fehlt noch: kein Mangel der Nukleotide
    s.run.nucleotides = D(0);
    s.run.time = 1;
    expect(hiddenWarn(s)).not.toContain('nukleotid');
    // ohne Enzyme stehen die Nukleotide in der Leiste: kein Warnpunkt
    s.run.time = cycleNeed(s).time + 1;
    s.run.enzymeEra = false;
    expect(hiddenWarn(s)).not.toContain('nukleotid');
  });

  it('196: Wartezeit bis Zyklus 16 +32 %, ab Zyklus 17 nur +10 %', () => {
    // Zyklus Nummer k hat n = k − 1
    expect(cycleTime(15)).toBeCloseTo(600 * 1.32 ** 15, 6); // Zyklus 16
    expect(cycleTime(16)).toBeCloseTo(cycleTime(15) * 1.1, 6); // Zyklus 17
    expect(cycleTime(17)).toBeCloseTo(cycleTime(16) * 1.1, 6); // Zyklus 18
    expect(cycleTime(14) * 1.32).toBeCloseTo(cycleTime(15), 6);
    // bis 24 h unverändert 13 Zyklen; Zyklus 16 nach etwa 43,7 h, Zyklus 17 nach etwa 2 d 7 h
    let t = 0;
    const at: number[] = [];
    for (let n = 0; n < 24; n++) { t += cycleTime(n); at.push(t / 3600); }
    expect(at.filter((h) => h <= 24)).toHaveLength(13);
    expect(at[15]).toBeCloseTo(43.7, 1);
    expect(at[16]).toBeGreaterThan(54.5);
    expect(at[16]).toBeLessThan(56);
  });

  it('197: trpL-Hinweis: Grenzertrag eines Ribosoms unter der Obergrenze, sonst kein Ertrag', () => {
    const s = base();
    s.run.structures.ribosom.count = 20;
    s.run.amino = D(0);
    // ohne trpL: Mangel, aber kein Grenzertrag
    tick(s, 1);
    expect(s.live.riboLimit).toBe('amino');
    expect(trpLRiboGain(s)).toBeNull();
    // mit trpL: Attenuation unter der Obergrenze → +((21/20)^0,85 − 1)
    s.prestige.genes.trpL = 1;
    s.live.aminoAtt = 1.5;
    const g = trpLRiboGain(s)!;
    expect(g.max).toBe(3);
    expect(g.gain).toBeCloseTo(Math.pow(21 / 20, 0.85) - 1, 9);
    // kurz vor der Obergrenze: nur bis zur Grenze
    s.live.aminoAtt = 2.99;
    expect(trpLRiboGain(s)!.gain).toBeCloseTo(3 / 2.99 - 1, 9);
    // an der Obergrenze: roter Hinweis wie bisher
    s.live.aminoAtt = 3;
    expect(trpLRiboGain(s)).toBeNull();
    // kein Mangel: kein Hinweis
    s.live.aminoAtt = 1.5;
    s.live.riboLimit = 'none';
    expect(trpLRiboGain(s)).toBeNull();
  });
});

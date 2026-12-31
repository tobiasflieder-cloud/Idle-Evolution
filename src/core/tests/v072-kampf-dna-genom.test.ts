// v0.72.0: Wellenkurve der Stufe 3 (Punkt 282), DNA aus dem Gentransfer der Endosymbionten (280, 282), Vorschau am Genom-Strang (281)
import { describe, expect, it } from 'vitest';
import { GENOME_MILES, MIMI, STAGE3_WAVE, SYMB_DNA, WIMPER, stage3Base, wave } from '../data';
import { dnaBreakdown, gateMissing, prestige } from '../actions';
import { genomePreview, sectionStart, strandPos } from '../genome';
import { symbiontDnaMult, symbiontLevels } from '../symbionts';
import { waveStrength } from '../tick';
import { D } from '../num';
import { newGame, type GameState } from '../state';

/** Stärke einer Welle der Stufe 3 bis v0.71.0: ohne den steilen Abschnitt, sonst gleich */
function before(n: number): number {
  const keep = STAGE3_WAVE.steep;
  STAGE3_WAVE.steep = 0;
  try { return waveStrength(n, 3); } finally { STAGE3_WAVE.steep = keep; }
}
function euk(): GameState {
  const s = newGame(0);
  s.prestige.stage = 3;
  s.prestige.generation = 20;
  s.run.biomass = s.run.maxBiomass = D('1e30');
  return s;
}

describe('282: Wellenkurve der Stufe Eukaryot', () => {
  it('Einstiegswellen bleiben gleich', () => {
    for (let n = 1; n <= STAGE3_WAVE.steepFrom; n++) expect(waveStrength(n, 3)).toBeCloseTo(before(n), 6);
    expect(stage3Base(1)).toBe(1);
  });
  it('Symbiont-Bosse, Wimpertierchen und Mimivirus sind deutlich stärker', () => {
    expect(waveStrength(15, 3) / before(15)).toBeGreaterThan(5e3); // v0.78.0: steep 2,4 → 2
    expect(waveStrength(WIMPER.wave, 3) / before(WIMPER.wave)).toBeGreaterThan(1e5);
    expect(waveStrength(MIMI.wave, 3) / before(MIMI.wave)).toBeGreaterThan(1e5);
  });
  it('jede Welle hat eine höhere Grundstufe als die davor; Mimivirus bleibt der stärkste Gegner bis Welle 40', () => {
    for (let n = 2; n <= 60; n++) expect(stage3Base(n)).toBeGreaterThan(stage3Base(n - 1));
    for (let n = 1; n < MIMI.wave; n++) expect(waveStrength(n, 3)).toBeLessThan(waveStrength(MIMI.wave, 3));
  });
  it('stärkere Gegner bringen mehr Fremdgene; ohne steilen Abschnitt wie vorher', () => {
    const g = (n: number) => wave(n, 3).genes;
    const keep = STAGE3_WAVE.steep;
    STAGE3_WAVE.steep = 0;
    const old = [5, 14, 41].map(g);
    STAGE3_WAVE.steep = keep;
    const now = [5, 14, 41].map(g);
    expect(now[0]).toBeCloseTo(old[0], 6);
    expect(now[1] / old[1]).toBeCloseTo(1.3 ** (keep * (14 - STAGE3_WAVE.steepFrom)), 3);
    expect(now[2] / old[2]).toBeCloseTo(1.3 ** (keep * (STAGE3_WAVE.steepTo - STAGE3_WAVE.steepFrom)), 0);
  });
  it('Wellen-Tore verlangen im Eukaryoten höchstens Welle 10', () => {
    const s = euk();
    s.run.highestWave = 9;
    expect(gateMissing(s, { type: 'wave', level: 25 })).toBe('Welle 10 besiegen');
    expect(gateMissing(s, { type: 'wave', level: 3 })).toBeNull();
    s.run.highestWave = 10;
    expect(gateMissing(s, { type: 'wave', level: 25 })).toBeNull();
    s.prestige.stage = 2;
    expect(gateMissing(s, { type: 'wave', level: 25 })).toBe('Welle 25 besiegen');
  });
  it('die übrigen Stufen sind unberührt', () => {
    expect(wave(20, 1).hp / wave(19, 1).hp).toBeGreaterThan(1);
    const keep = STAGE3_WAVE.steep, v = [1, 2, 4].map((st) => waveStrength(20, st as 1 | 2 | 4));
    STAGE3_WAVE.steep = 0;
    expect([1, 2, 4].map((st) => waveStrength(20, st as 1 | 2 | 4))).toEqual(v);
    STAGE3_WAVE.steep = keep;
  });
});

describe('280/282: Gene der Endosymbionten im Zellkern', () => {
  it('jede Aufwertung bringt gleich viel DNA dazu', () => {
    const s = euk();
    const base = dnaBreakdown(s).raw;
    s.prestige.symb = { chromatophor: 2, chlorella: 1, nitroplast: 0 };
    expect(symbiontLevels(s)).toBe(3);
    expect(symbiontDnaMult(s)).toBeCloseTo(1 + 3 * SYMB_DNA.per, 9);
    const b = dnaBreakdown(s);
    expect(b.raw / base).toBeCloseTo(1 + 3 * SYMB_DNA.per, 6);
    expect(b.factors.find((f) => f.id === 'symb')?.detail).toContain('3 ×');
  });
  it('ein besiegter Symbiont-Boss zählt sofort, der Wechsel nimmt den Gast auf', () => {
    const s = euk();
    s.run.highestWave = 15;
    const now = dnaBreakdown(s);
    expect(symbiontDnaMult(s)).toBeCloseTo(1 + SYMB_DNA.per, 9);
    expect(prestige(s)).toBe(now.total);
    expect(symbiontLevels(s)).toBe(1);
    expect(symbiontDnaMult(s)).toBeCloseTo(1 + SYMB_DNA.per, 9);
  });
  it('vor dem Eukaryoten wirkungslos, im Zellverbund wirken die Stufen weiter', () => {
    const s = euk();
    s.prestige.symb = { chromatophor: 2, chlorella: 0, nitroplast: 0 };
    s.prestige.stage = 2;
    expect(symbiontDnaMult(s)).toBe(1);
    s.prestige.stage = 4;
    s.run.highestWave = 40;
    expect(symbiontDnaMult(s)).toBeCloseTo(1 + 2 * SYMB_DNA.per, 9);
  });
});

describe('281: Vorschau am Genom-Strang', () => {
  it('Stelle auf dem Strang: erreichte Abschnitte sind voll, der nächste füllt sich (Punkt 284)', () => {
    expect(strandPos(0)).toBe(0);
    expect(strandPos(sectionStart(1))).toBe(1);
    expect(strandPos(sectionStart(5))).toBeCloseTo(5, 9);
    expect(strandPos(1.5 * sectionStart(5))).toBeCloseTo(5.5, 9);
  });
  it('Bereich von jetzt bis nach dem Wechsel, wächst mit der DNA', () => {
    const k = sectionStart(10);
    const a = genomePreview(k, 0.2 * k)!, b = genomePreview(k, 3 * k)!;
    expect(a).toMatchObject({ section: 10, added: 0, miles: [] });
    expect(a.from).toBeCloseTo(10, 9);
    expect(a.to).toBeCloseTo(10.2, 9);
    expect(b).toMatchObject({ section: 12, added: 2 });
    expect(b.to).toBeGreaterThan(a.to);
    expect(genomePreview(k, 0)).toBeNull();
  });
  it('nennt Meilensteine im Bereich, erreichte nicht mehr', () => {
    const m = GENOME_MILES.find((x) => x.unlock)!;
    const k = sectionStart(m.at - 1);
    expect(genomePreview(k, k)!.miles.map((x) => x.id)).toEqual([m.id]);
    expect(genomePreview(k, 0.9 * k)!.miles).toEqual([]);
    expect(genomePreview(sectionStart(m.at), 0.5 * k)!.miles).toEqual([]);
  });
});

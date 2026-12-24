// v0.61.0 (Punkt 245): DNA-Gene flacher (Stufen addieren sich), Stufe-2-Gene tiefer, Stufe 2 länger.
import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { GENE, GENES, PARTS, STAGE2, type GeneId } from '../data';
import { geneMult, groupFactor } from '../tick';
import { dnaBreakdown, geneCost } from '../actions';

/** Stufe n für ein Gen und seine Teil-Gene (Punkt 264): Wirkung der ganzen Gruppe */
const geneFactor = (id: GeneId, n: number) => groupFactor(id, Object.fromEntries((PARTS[id] ?? [id]).map((g) => [g, n])));
/** früherer Wert je Stufe: Summe der Teile */
const addOf = (id: GeneId) => (PARTS[id] ?? [id]).reduce((a, g) => a + GENE[g].add!, 0);
/** Gene, deren Wirkung die DNA beim Generationswechsel direkt vervielfacht */
const DNA_GENES = ['dnaE', 'gyrA', 'histon', 'telomer'] as const;

describe('v0.61.0: DNA-Gene flacher (Punkt 245)', () => {
  it('Stufen addieren sich: 1 + add × Stufe, höchstens bis zur Maximalstufe', () => {
    const g = GENE.gyrA;
    expect(g.add).toBeGreaterThan(0);
    expect(geneFactor('gyrA', 0)).toBe(1);
    expect(geneFactor('gyrA', 3)).toBeCloseTo(1 + 3 * addOf('gyrA'), 9);
    expect(geneFactor('gyrA', g.max + 5)).toBeCloseTo(1 + g.max * addOf('gyrA'), 9);
  });

  it('Produkt aller DNA-Gene bei voll ausgebauten Genen höchstens etwa zweistellig', () => {
    const prod = DNA_GENES.reduce((a, id) => a * geneFactor(id, GENE[id].max), 1);
    expect(prod).toBeLessThanOrEqual(100);
    // kein einzelnes Gen beherrscht die DNA: jedes höchstens ×11
    for (const id of DNA_GENES) expect(geneFactor(id, GENE[id].max)).toBeLessThanOrEqual(11);
  });

  it('dnaE wirkt in Stufe 1 fast wie bisher (×1,3 je Stufe), gyrA viel flacher als ×1,6 je Stufe', () => {
    for (let n = 1; n <= 6; n++) expect(geneFactor('dnaE', n) / 1.3 ** n).toBeGreaterThan(0.8);
    expect(geneFactor('gyrA', 9)).toBeLessThan(1.6 ** 9 / 5);
  });

  it('Aufschlüsselung wie in Tobis Spielstand (gyrA 9, Histone 6, dnaE 6): Gene zusammen viel kleiner', () => {
    const s = newGame(0);
    s.prestige.stage = 2;
    s.prestige.genes.gyrA = 9;
    s.prestige.genes.histon = 6;
    s.prestige.genes.dnaE = 6;
    s.prestige.genes.gyrB = 9;
    s.prestige.genes.h3h4 = 6;
    s.prestige.genes.dnaQ = s.prestige.genes.dnaN = 6;
    const genes = dnaBreakdown(s).factors.filter((f) => ['gyrA', 'histon', 'dnaE'].includes(f.id)).reduce((a, f) => a * f.value, 1);
    // vorher 68,7 × 11,4 × 4,83 ≈ 3.780
    expect(genes).toBeLessThan(60);
    expect(geneMult(s, 'gyrA')).toBeCloseTo(10, 9);
    // das größere Genom des Eukaryoten trägt jetzt mehr
    expect(dnaBreakdown(s).factors.find((f) => f.id === 'euk')?.value).toBe(STAGE2.dna);
  });
});

describe('v0.61.0: Stufe-2-Gene tiefer (Punkt 245)', () => {
  it('mehrstufige Gene des Proto-Eukaryoten haben mindestens 12 Stufen und reichen preislich bis weit in die Stufe', () => {
    const s = newGame(0);
    for (const g of GENES.filter((x) => x.stage === 2 && x.max > 1 && !x.count)) { // kleine zählende Gene (Punkt 248) haben bewusst nur 5–10 Stufen
      expect(g.max, g.id).toBeGreaterThanOrEqual(12);
      s.prestige.genes[g.id] = g.max - 1;
      // letzte Stufe kostet mindestens 100 M DNA (Eukaryot-Bereich)
      expect(geneCost(s, g.id).toNumber(), g.id).toBeGreaterThanOrEqual(1e8);
    }
  });

  it('volle Wirkung nur maßvoll über der bisherigen (höchstens hoch 1,65), damit die späte Stufe 2 noch wächst', () => {
    const old: Record<string, [number, number]> = { sec61: [1.4, 7], fatp: [1.25, 10], copii: [1.25, 10], seipin: [1.5, 4], srp: [1.15, 5], dynein: [1.2, 5], tor: [1.2, 5] };
    for (const [id, [m, n]] of Object.entries(old)) {
      const now = geneFactor(id as keyof typeof GENE, GENE[id as keyof typeof GENE].max);
      expect(now, id).toBeGreaterThanOrEqual(m ** n * 0.99);
      expect(now, id).toBeLessThanOrEqual((m ** n) ** 1.65);
    }
  });
});

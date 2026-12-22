import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { dnaBreakdown, minBiomassOf } from '../actions';
import { D } from '../num';

describe('v0.36.0', () => {
  it('177: unter der Schwelle 0 DNA, aber Vorschau mit der Schwellen-Biomasse', () => {
    const s = newGame(0);
    s.run.maxBiomass = D(minBiomassOf(s) / 2);
    const b = dnaBreakdown(s);
    expect(b.below).toBe(true);
    expect(b.total).toBe(0);
    expect(b.preview).toBeGreaterThan(0);
    s.run.maxBiomass = D(minBiomassOf(s));
    const at = dnaBreakdown(s);
    expect(at.below).toBe(false);
    expect(at.total).toBe(b.preview);
  });
});

import { describe, it, expect } from 'vitest';
import { GENE, genesOf, wave, WAVE, ASGARD, ramp1, type Stage } from '../data';
import { treeEdges, edgeRoute, farParents, MAX_EDGE_COL, MAX_EDGE_TIER } from '../treeLayout';
import { dnaNeedText } from '../actions';
import { D } from '../num';

const STAGES: Stage[] = [1, 2, 3];
const strength = (n: number) => Math.sqrt(wave(n).hp * wave(n).dps);

describe('v0.49.0: Stammbaum aufgeräumt (Punkt 209)', () => {
  it('keine lange Linie ohne Schild: Linien nur bis 1,5 Spalten und 1,5 Ebenen, sonst „braucht auch“', () => {
    for (const st of STAGES) {
      for (const e of treeEdges(st)) {
        if (!e.parent) continue;
        const a = GENE[e.parent], b = GENE[e.child];
        const far = Math.abs(a.col - b.col) > MAX_EDGE_COL || b.tier - a.tier > MAX_EDGE_TIER;
        if (e.pts) {
          expect(far, `${e.parent} → ${e.child}`).toBe(false);
          expect(b.tier - a.tier).toBeGreaterThanOrEqual(1);
        } else expect(farParents(e.child)).toContain(e.parent);
        if (far) expect(edgeRoute(e.parent, e.child)).toBeNull();
      }
    }
  });

  it('Linien sind rechtwinklig, der Knick liegt in der Lücke zwischen zwei Ebenen', () => {
    for (const st of STAGES) {
      for (const e of treeEdges(st)) {
        if (!e.pts) continue;
        for (let i = 0; i < e.pts.length - 1; i++) {
          const p = e.pts[i], q = e.pts[i + 1];
          expect(p.col === q.col || p.tier === q.tier).toBe(true);
          if (p.tier === q.tier) expect(Math.abs((p.tier % 1) - 0.5) < 1e-9 || Math.abs(p.tier % 1) < 1e-9).toBe(true);
        }
      }
    }
  });

  it('je Stufe nur wenige Schilder', () => {
    const shields = STAGES.map((st) => genesOf(st).reduce((n, g) => n + farParents(g.id).length, 0));
    // v0.62.0 (Punkt 248): 17 Gene mehr. Die neuen stehen oben im Baum, hängen aber teils an frühen Genen (Schild statt
    // langer Linie), damit sie früh kaufbar sind. Vorher 5 / 0 / 1.
    // v0.63.0 (Punkt 264): Teil-Gen dnaN und U4/U5/U6 stehen oben im Baum (Schild), wo Platz ist.
    expect(shields[0]).toBeLessThanOrEqual(10);
    expect(shields[1]).toBeLessThanOrEqual(5) /* v0.64.0 (Punkt 268): ORC ← Histone, Kondensin ← Topo II */;
    expect(shields[2]).toBeLessThanOrEqual(8) /* v0.63.0: Separase und Genomverdopplung; v0.75.0: ATG ← M6P */;
  });

  it('Gen-Karten überlappen nicht', () => {
    for (const st of STAGES) {
      const gs = genesOf(st);
      for (let i = 0; i < gs.length; i++)
        for (let j = i + 1; j < gs.length; j++) {
          const a = gs[i], b = gs[j];
          expect(Math.abs(a.tier - b.tier) >= 1 || Math.abs(a.col - b.col) >= 0.95, `${a.id}/${b.id}`).toBe(true);
        }
    }
  });
});

describe('v0.49.0: Wellen 31–40 sanft schwerer (Punkt 212)', () => {
  it('Wellen 30–40 werden stetig stärker (normale Wellen und Bosse je für sich)', () => {
    for (let n = 31; n <= 40; n++) {
      const prev = n % 5 === 0 ? n - 5 : (n - 1) % 5 === 0 ? n - 2 : n - 1;
      expect(wave(n).hp).toBeGreaterThan(wave(prev).hp);
      expect(wave(n).dps).toBeGreaterThan(wave(prev).dps);
    }
  });

  it('Zusatzfaktor wächst sanft: keine Stufe zwischen zwei Wellen', () => {
    expect(ramp1(WAVE.rampFrom)).toBe(1);
    for (let n = WAVE.rampFrom + 1; n <= 40; n++) {
      const step = ramp1(n) / ramp1(n - 1);
      const prev = n - 1 > WAVE.rampFrom ? ramp1(n - 1) / ramp1(n - 2) : 1;
      expect(step).toBeGreaterThan(prev);
      expect(step - prev).toBeCloseTo(WAVE.rampStep, 9);
    }
  });

  it('kein Sprung über dem üblichen Boss-Sprung: Asgard liegt höchstens so weit über Welle 39 wie früher', () => {
    // normaler Wellensprung bei Welle 39 und Boss-Sprung bei Welle 35 (ohne Rampe)
    const bossJump35 = strength(35) / strength(34);
    const jump40 = strength(40) / strength(39);
    expect(jump40).toBeLessThan(60); // v0.48.0: etwa 59-fach
    expect(jump40).toBeLessThan(bossJump35 * 3);
    // Asgard selbst ist nicht schwächer als eine normale Boss-Welle 40 eine Stufe zuvor
    expect(ASGARD.strength).toBeGreaterThan(0.25);
    // jede normale Welle 31–39 höchstens etwa so viel stärker als die Welle davor wie ein Boss über seinem Vorgänger
    for (let n = 31; n <= 39; n++) if (n % 5 !== 0 && n !== 36) expect(strength(n) / strength(n - 1)).toBeLessThan(bossJump35);
  });
});

describe('v0.49.0: „Noch X DNA“ (Punkt 212)', () => {
  it('zeigt nur die fehlende DNA, kein „x / y“', () => {
    const t = dnaNeedText(D(72.9), D(800000));
    expect(t.met).toBe(false);
    expect(t.text).toMatch(/^Noch .+ DNA$/);
    expect(t.text).not.toContain('/');
    expect(t.text).not.toMatch(/Generation/);
  });
  it('genug DNA: „✓ DNA“', () => {
    expect(dnaNeedText(D(1e6), D(800000))).toEqual({ met: true, text: '✓ DNA' });
    expect(dnaNeedText(D(800000), D(800000)).met).toBe(true);
  });
});

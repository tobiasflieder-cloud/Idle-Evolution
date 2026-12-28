import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { tick, creatureStats, waveGenes } from '../tick';
import { serialize, fromJSON } from '../save';
import { countBonus, counterValue, countShare, noteWin, foeKey, fmtShare } from '../counts';
import { GENE, GENES, ASGARD, wave } from '../data';
import { flowNodeFor } from '../../ui/nav';
import { barCols, hiddenWarn } from '../../ui/resStatus';
import { D } from '../num';

describe('v0.40.0', () => {
  it('188: Zähler laufen bei Erstsiegen mit (Gegnertypen einmal, Bosse je Generation)', () => {
    const s = newGame(0);
    noteWin(s, 1, 1);
    noteWin(s, 1, 1);
    expect(s.prestige.foes).toEqual([foeKey(1, wave(1, 1).name)]);
    noteWin(s, 1, 5);
    noteWin(s, 1, 5);
    expect(s.prestige.bossWins).toBe(2);
    expect(counterValue(s, 'foes')).toBe(2);
    // Stufe 3: Virus-Wellen zählen getrennt
    const vir = Array.from({ length: 20 }, (_, i) => i + 1).find((n) => wave(n, 3).kind === 'virus')!;
    noteWin(s, 3, vir);
    expect(s.prestige.virusWins).toBe(1);
  });

  it('188: zählende Gene wirken erst nach dem Kauf, addieren sich und gehen in die Raten ein', () => {
    const s = newGame(0);
    s.prestige.foes = Array.from({ length: 10 }, (_, i) => `1:${i}`);
    s.prestige.virusWins = 100;
    const before = creatureStats(s);
    expect(countBonus(s, 'kampf')).toBe(1);
    expect(countShare(s, 'crispr')).toBeCloseTo(0.1);
    s.prestige.genes.crispr = 1;
    expect(countBonus(s, 'kampf')).toBeCloseTo(1.1);
    s.prestige.genes.eve = 1;
    // addiert, nicht multipliziert: 1 + 0,10 + 0,10
    expect(countBonus(s, 'kampf')).toBeCloseTo(1.2);
    const after = creatureStats(s);
    expect(after.hp / before.hp).toBeCloseTo(1.2);
    expect(after.dps / before.dps).toBeCloseTo(1.2);
    // Fremdgene: Boss-Erinnerung
    const g0 = waveGenes(s, 3);
    s.prestige.bossWins = 100;
    s.prestige.genes.bossmem = 1;
    expect(waveGenes(s, 3) / g0).toBeCloseTo(1.2);
    // Biomasse: Netzwerk (Ertrag-Stufen der laufenden Generation) und Generationen
    s.run.structures.zytoplasma.count = 10;
    s.run.structures.membran.count = 200; // genug ATP: der Zuwachs kostet seit v0.62.0 selbst Energie (Punkt 248)
    tick(s, 1);
    const b0 = s.live.biomassRate.toNumber();
    s.prestige.generation = 21; // 20 abgeschlossene
    s.prestige.genes.zweikomp = 1;
    tick(s, 1);
    expect(s.live.biomassRate.toNumber() / b0).toBeCloseTo(1.1, 2);
    expect(fmtShare(0.045)).toBe('+4,5 %');
  });

  it('188: jedes zählende Gen hat Zähler, Ziel und Platz ohne Überlappung im Baum', () => {
    const cnt = GENES.filter((g) => g.count);
    expect(cnt.length).toBe(8 + 17 + 4 + 1); // v0.75.0: Proteasom; v0.62.0: 17 kleine Gene dazu (Punkt 248), v0.71.0: 4 im Zellverbund
    for (const g of cnt) expect(g.count!.to.length, g.id).toBeGreaterThan(0);
    for (const st of [1, 2, 3] as const) {
      const gs = GENES.filter((g) => (g.stage ?? 1) === st);
      for (const a of gs) for (const b of gs) {
        if (a === b) continue;
        // Knoten sind 22 % breit (knapp eine Spalte) und etwa eine halbe Ebene hoch
        const near = Math.abs(a.col - b.col) < 0.9 && Math.abs(a.tier - b.tier) < 0.5;
        expect(near, `${a.id} / ${b.id}`).toBe(false);
      }
    }
    expect(GENE.crispr.parents).toEqual(['gyrB']);
  });

  it('188: alte Spielstände bekommen die Zähler aus Chronik und Boss-Siegen', () => {
    const s = newGame(0);
    s.prestige.generation = 4;
    s.prestige.asgard = true;
    s.prestige.history = [
      { gen: 1, stage: 1, time: 3600, wave: 12, dna: 10, events: [] },
      { gen: 2, stage: 1, time: 3600, wave: 20, dna: 30, events: [] },
      { gen: 3, stage: 1, time: 3600, wave: 41, dna: 90, events: [] },
    ];
    s.run.highestWave = 7;
    const raw = JSON.parse(serialize(s));
    delete raw.prestige.foes;
    delete raw.prestige.bossWins;
    delete raw.prestige.virusWins;
    delete raw.prestige.orders;
    const t = fromJSON(JSON.stringify(raw));
    // Bosse: 2 + 4 + 8 (Chronik) + 1 (laufend)
    expect(t.prestige.bossWins).toBe(15);
    // Gegnertypen: alle Namen der Wellen 1–41 der Stufe 1 (Asgard besiegt)
    const names = new Set(Array.from({ length: Math.max(41, ASGARD.wave) }, (_, i) => wave(i + 1, 1).name));
    expect(t.prestige.foes.length).toBe(names.size);
    expect(t.prestige.orders).toBe(0);
    // Ein neuer Spielstand mit Zählern wird nicht überschrieben
    s.prestige.bossWins = 3;
    expect(fromJSON(serialize(s)).prestige.bossWins).toBe(3);
  });

  it('189: vier feste Spalten je Stufe; Warnpunkt nur für nicht angezeigte Ressourcen', () => {
    expect(barCols(1)).toEqual(['biomasse', 'aminosaeure', 'protein', 'nukleotid']);
    expect(barCols(2)).toEqual(['biomasse', 'protein', 'enzym', 'lipid']);
    expect(barCols(3)).toHaveLength(4);
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 5;
    s.run.enzymeEra = true;
    s.run.enzStock = D(0);
    s.live.enzymeRate = -2;
    // v0.44.0 (Feedback 198): mit Enzymen stehen sie auch in Stufe 1 in der Leiste, kein Warnpunkt
    expect(hiddenWarn(s)).not.toContain('enzym');
    // Stufe 2: Enzyme stehen in der Leiste, kein Warnpunkt
    s.prestige.stage = 2;
    expect(hiddenWarn(s)).not.toContain('enzym');
    // v0.53.0 (Punkt 223): Sauerstoff ist kein eigener Engpass mehr, kein Warnpunkt
    s.prestige.stage = 3;
    expect(hiddenWarn(s)).not.toContain('sauerstoff');
  });

  it('187: die Nukleotidsynthese gehört zum Glied Nukleotide', () => {
    expect(flowNodeFor('meta-denovo')).toBe('nukleotide');
  });
});

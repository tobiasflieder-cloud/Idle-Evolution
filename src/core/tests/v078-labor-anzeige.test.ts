// v0.78.0: Labor mit Grenze 100/200 und Kampf-Ausbauten (302), Bonus je Genom-Abschnitt (299), Kacheln zeigen alle Wirkungen (301)
import { describe, expect, it } from 'vitest';
import { GENE, GENOME, GENOME_MILES, HABITATS, STRUCTURES, wave } from '../data';
import { genomeDnaMult, sectionStart } from '../genome';
import { buyGene, dnaBreakdown } from '../actions';
import { D } from '../num';
import { newGame, type GameState } from '../state';
import { battleForecast, creatureStats, effectiveWave, genomeMultAt, globinDetox, golgiBonus, tick } from '../tick';
import { buySynthUp, expPer, isLong, labMult, nextMilestone, RECIPE, recipeDur, recipeYield, SYNTH_UPS, upCost, upDone, upKnown, upLock, upMax, upMultAt } from '../synth';
import { goalMark, labGoal } from '../../ui/goals';
import { labFx } from '../../ui/labInfo';
import barSrc from '../../ui/components/ResourceBar.svelte?raw';
import { effectOf, FX, mainEffect } from '../../ui/structInfo';

function euk(stage: 2 | 3 | 4 = 3): GameState {
  const s = newGame(0);
  s.prestige.stage = stage;
  s.prestige.generation = 20;
  for (const id of ['kernhuelle', 'cofaktor', 'mito', 'eukaryot'] as const) s.prestige.genes[id] = 1;
  return s;
}
const LONG_UPS = SYNTH_UPS.filter((u) => isLong(u.id));

describe('302: Grenze 100, mit dem Gen Enzym-Kondensate 200', () => {
  it('gilt für Tempo, Ertrag und alle Wirkungs-Ausbauten', () => {
    const ids = LONG_UPS.map((u) => u.id);
    for (const u of SYNTH_UPS) expect(ids.includes(u.id), u.id).toBe(u.group === 'wirkung' || u.id === 'tempo' || u.id === 'ertrag');
    const s = euk();
    s.run.synth.up.glykolyse = 100;
    s.run.synth.cof.nad = 1e60;
    expect(upDone(s, 'glykolyse')).toBe(true);
    expect(buySynthUp(s, 'glykolyse')).toBe(false);
    s.prestige.genes.kondensat = 1;
    expect(upDone(s, 'glykolyse')).toBe(false);
    expect(buySynthUp(s, 'glykolyse')).toBe(true);
    s.run.synth.up.glykolyse = 200;
    expect(buySynthUp(s, 'glykolyse')).toBe(false);
    expect(upMax(s, 'plaetze')).toBe(3);
  });
  it('das Gen steht in Stammbaum 3 und ist einmal kaufbar', () => {
    const s = euk();
    s.prestige.genes.peroxin = 1;
    s.prestige.dna = D(1e60);
    expect(GENE.kondensat).toMatchObject({ stage: 3, max: 1 });
    expect(buyGene(s, 'kondensat')).toBe(true);
    expect(upMax(s, 'glykolyse')).toBe(200);
  });
  it('über Stufe 100 volle Wirkung, dieselben Sprünge und derselbe Preisanstieg', () => {
    expect(upMultAt('glykolyse', 100)).toBeCloseTo(3 * 1.2 ** 4);
    expect(upMultAt('glykolyse', 200)).toBeCloseTo(5 * 1.2 ** 8);
    const s = euk();
    s.run.synth.up.myoglobin = 160;
    expect(labMult(s, 'kampf')).toBeCloseTo(2.6);
    s.run.synth.up.glykolyse = 149;
    const a = upCost(s, 'glykolyse');
    s.run.synth.up.glykolyse = 150;
    expect(upCost(s, 'glykolyse') / a).toBeCloseTo(1.07, 3);
  });
  it('Marke bis zum nächsten Sprung, an der Grenze ohne Ziel', () => {
    expect(goalMark(labGoal('glykolyse', 82, 100))).toBe('82 / 100');
    expect(goalMark(labGoal('glykolyse', 100, 100))).toBe('100');
    expect(goalMark(labGoal('glykolyse', 112, 200))).toBe('112 / 125');
    expect(goalMark(labGoal('pdh', 40, 100))).toBe('40 / 100');
    expect(goalMark(labGoal('pdh', 140, 200))).toBe('140 / 200');
    expect(goalMark(labGoal('plaetze', 2))).toBe('2 / 3');
    expect(nextMilestone('glykolyse', 199)).toBe(200);
    expect(nextMilestone('glykolyse', 200)).toBeNull();
    expect(labFx('glykolyse', 100, undefined, 100).step).toBe('');
  });
});

describe('302: Tempo, Ertrag und Dauern', () => {
  it('je +1 % und ×1,1 alle 25 Stufen: bei 100 zusammen ×2,9', () => {
    for (const id of ['tempo', 'ertrag'] as const) {
      expect(upMultAt(id, 1)).toBeCloseTo(1.01);
      expect(upMultAt(id, 25)).toBeCloseTo(1.25 * 1.1);
      expect(upMultAt(id, 100)).toBeCloseTo(2.93, 2);
    }
  });
  it('Aufträge dauern 1,5-mal so lang', () => {
    expect([RECIPE.nad.dur, RECIPE.fad.dur, RECIPE.coa.dur, RECIPE.haem.dur, RECIPE.biotin.dur, RECIPE.b6.dur, RECIPE.folat.dur, RECIPE.b12.dur])
      .toEqual([1800, 3000, 3000, 4800, 6000, 6000, 9000, 18000].map((x) => x * 1.5));
    // Erfahrung je Synthese bleibt wie vor v0.78.0, sonst bekämen alte Spielstände Bonus geschenkt
    expect(expPer('nad')).toBeCloseTo(0.001);
    expect(expPer('b12')).toBeCloseTo(0.01);
    const s = euk();
    s.run.synth.up.tempo = 100;
    expect(recipeDur(s, 'nad')).toBeCloseTo(2700 / upMultAt('tempo', 100));
    s.run.synth.up.ertrag = 100;
    expect(recipeYield(s, 'nad')).toBeCloseTo(RECIPE.nad.yield * upMultAt('ertrag', 100), 1);
  });
});

describe('302: Kampf-Ausbauten', () => {
  it('erst als Eukaryot und mit der V-ATPase (Lysosomen)', () => {
    for (const id of ['nox', 'mpo'] as const) {
      expect(upKnown(euk(2), id)).toBe(false);
      const s = euk();
      s.run.synth.cof.fad = s.run.synth.cof.haem = 100;
      expect(upLock(s, id)).toBe('Braucht V-ATPase');
      expect(buySynthUp(s, id)).toBe(false);
      s.prestige.genes.vatpase = 1;
      expect(upLock(s, id)).toBeNull();
      expect(buySynthUp(s, id)).toBe(true);
    }
  });
  it('NADPH-Oxidase kostet FAD und Häm und hebt nur den Schaden, addiert mit Myoglobin', () => {
    const s = euk();
    s.prestige.genes.vatpase = 1;
    s.run.synth.cof.fad = s.run.synth.cof.haem = 10;
    const a = creatureStats(s);
    buySynthUp(s, 'nox');
    expect([s.run.synth.cof.fad, s.run.synth.cof.haem]).toEqual([8, 8]);
    s.run.synth.up.nox = 50;
    const b = creatureStats(s);
    expect(b.dps / a.dps).toBeCloseTo(1.5);
    expect(b.hp).toBeCloseTo(a.hp);
    s.run.synth.up.myoglobin = 50;
    expect(creatureStats(s).dps / a.dps).toBeCloseTo(2);
    expect(creatureStats(s).hp / a.hp).toBeCloseTo(1.5);
  });
  it('Myeloperoxidase wirkt nur gegen zähe Gegner, in Vorhersage und Kampf gleich', () => {
    const s = euk();
    s.run.creatures = 50;
    const kinds = new Set<string>();
    for (const stage of [3, 4] as const) {
      s.prestige.stage = stage;
      for (let k = 0; k < 160; k++) {
        const n = 1 + (k % 40);
        s.run.reach = HABITATS[Math.floor(k / 40)].at; // jeder Lebensraum hat andere Gegner
        s.run.synth.up.mpo = 0;
        const a = effectiveWave(s, n);
        s.run.synth.up.mpo = 40;
        const b = effectiveWave(s, n);
        expect(a.hp / b.hp, `Stufe ${stage} Welle ${n}`).toBeCloseTo(a.tough ? 1.6 : 1);
        expect(b.dps).toBe(a.dps);
        if (a.tough) kinds.add(a.kind!);
        else expect(['myko', 'gift', 'pilz', 'cyano']).not.toContain(a.kind);
      }
    }
    for (const k of ['myko', 'gift', 'pilz', 'cyano', 'protist']) expect([...kinds]).toContain(k);
    expect(wave(3, 3).tough).toBe(true); // Mykobakterien
    expect(wave(1, 3).tough).toBe(false); // Viren
    // die Prognose rechnet mit denselben Werten
    s.prestige.stage = 3;
    const f = (lvl: number) => { s.run.synth.up.mpo = lvl; return JSON.stringify(battleForecast(s, 3)); };
    expect(f(40)).not.toBe(f(0));
  });
});

describe('299: Bonus je Genom-Abschnitt', () => {
  it('jeder Abschnitt hebt alles um einen festen Faktor und die DNA um 1 %', () => {
    const s = euk();
    const step = (k: number) => genomeMultAt(s, sectionStart(k)) / genomeMultAt(s, sectionStart(k - 1));
    for (let k = 2; k <= 60; k++) expect(step(k), `Abschnitt ${k}`).toBeGreaterThan(1.01);
    // der Faktor bis zum Abschnitt ist das Produkt der angezeigten Schritte
    let m = genomeMultAt(s, sectionStart(1));
    for (let k = 2; k <= 30; k++) m *= step(k);
    expect(m).toBeCloseTo(genomeMultAt(s, sectionStart(30)), 4);
    expect(genomeDnaMult(12) - genomeDnaMult(11)).toBeCloseTo(GENOME.dna);
  });
  it('kurze Namen der Meilensteine passen unter einen Abschnitt', () => {
    for (const m of GENOME_MILES) expect(m.short.length, m.short).toBeLessThanOrEqual(14);
  });
});

describe('301: Kacheln zeigen alle Wirkungen', () => {
  const full = () => {
    const s = euk();
    for (const id of ['vatpase', 'p450', 'arp23'] as const) s.prestige.genes[id] = 1;
    s.run.biomass = D(1e12);
    s.run.phago = 1;
    for (const d of STRUCTURES) s.run.structures[d.id].count = 20;
    for (let i = 0; i < 5; i++) tick(s, 1);
    return s;
  };
  const def = (id: string) => STRUCTURES.find((d) => d.id === id)!;
  const fxOf = (s: GameState, id: string) => mainEffect(s, def(id)).flat().map((m) => ('fx' in m ? m.fx : m.res));
  it('Golgi: Enzyme und Schaden, Globine: ATP und Gift', () => {
    const s = full();
    const g = mainEffect(s, def('golgi')).flat();
    expect(g.map((m) => 'fx' in m && FX[m.fx].label)).toEqual(['Enzyme', 'Schaden']);
    expect(golgiBonus(s).dmg).toBeGreaterThan(1);
    expect(g[1].value).toMatch(/^×/);
    expect(fxOf(s, 'globin')).toEqual(['atp', 'gift']);
    expect(globinDetox(s)).toBeLessThan(1);
    expect(fxOf(s, 'ser')).toEqual(['lipid', 'biomasse', 'entgiftung']);
    expect(fxOf(s, 'lysosom')).toEqual(['hydrolase', 'aminosaeure', 'verdauung']);
    expect(fxOf(s, 'geissel')).toEqual(['reste', 'fremdgen']);
  });
  it('höchstens zwei Zeilen; jede gebildete Ressource der Erklärung steht auch auf der Kachel', () => {
    const s = full();
    // Verbrauch (Ausgangsstoffe) steht nur in der Erklärung
    const input: Record<string, string[]> = { ribosom: ['aminosaeure'], chaperon: ['protein'], lysosom: ['protein'], geissel: ['beutereste'] };
    for (const d of STRUCTURES) {
      const lines = mainEffect(s, d), on = fxOf(s, d.id) as string[];
      expect(lines.length, d.id).toBeLessThanOrEqual(2);
      for (const g of effectOf(s, d).segs) if (typeof g !== 'string' && !(input[d.id] ?? []).includes(g.res)) expect(on, `${d.id}: ${g.res}`).toContain(g.res);
    }
  });
});

describe('303: Kopfleiste', () => {
  it('Piktogramm vorn und voll sichtbar, Einheit so groß wie die Zahl', () => {
    expect(barSrc).not.toMatch(/\.line1 \.ic\s*\{/);
    expect(barSrc).not.toMatch(/\.(val|rate) small/);
    expect(barSrc.indexOf('class="line1"><span class="ic">')).toBeGreaterThan(0);
  });
});

describe('304: DNA-Rechnung', () => {
  it('Biomasse × alle Boni ergibt die Summe, der Multiplikator ist das Produkt der übrigen Faktoren', () => {
    const s = euk();
    s.run.maxBiomass = D(1e30);
    s.run.cycles = 5;
    s.run.highestWave = 12;
    const b = dnaBreakdown(s);
    expect(b.factors[0].id).toBe('biomasse');
    expect(b.mult).toBeGreaterThan(1);
    expect(b.factors.slice(1).reduce((a, f) => a * f.value, 1) / b.mult).toBeCloseTo(1);
    expect((b.factors[0].value * b.mult) / b.raw).toBeCloseTo(1);
  });
});

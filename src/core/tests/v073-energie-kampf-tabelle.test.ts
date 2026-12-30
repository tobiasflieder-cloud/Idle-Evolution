// v0.73.0: Erhaltungsbedarf (279), längere Kämpfe, Verdauung, Knickstufen, Globine (283), Genom-Strang (284), Upgrade-Tabelle (285)
import { describe, expect, it } from 'vitest';
import { FIGHT_TIME, HYDRO_UP, OXY, PHAGO, STRUCT, UPKEEP, wave, type StructureId } from '../data';
import { affordCount, buyAffordable, buyPhago, pathLevel, quoteHydro, quotePath, quotePhago } from '../actions';
import { battleForecast, cellSize, digest, digestSecs, effectiveWave, energyBudget, fightPace, globinDetox, globinMult, globinSteps, phagoGenes, tick, upkeepAtp } from '../tick';
import { genomePreview, sectionStart, strandPos } from '../genome';
import { D } from '../num';
import { newGame, type GameState } from '../state';

function euk(n = 100): GameState {
  const s = newGame(0);
  s.prestige.stage = 3;
  s.prestige.generation = 20;
  s.prestige.genes = { ...s.prestige.genes, mito: 1, globine: 1, vatpase: 1, arp23: 1 };
  s.run.biomass = s.run.maxBiomass = D('1e30');
  s.run.proteins = D('1e30');
  s.run.loot = D('1e30');
  s.run.fremdgene = s.run.enzStock = D('1e40');
  for (const id of ['zytoplasma', 'membran', 'ribosom', 'geissel', 'chaperon', 'golgi'] as StructureId[]) s.run.structures[id].count = n;
  return s;
}

describe('279: Erhaltungsbedarf wächst mit der Größe der Zelle', () => {
  it('mehr Organellen, mehr Bedarf; eine kleine Zelle zahlt fast nichts', () => {
    const need = (n: number) => { const s = euk(n); return upkeepAtp(s, 1, 30); };
    expect(need(200)).toBeGreaterThan(2 * need(100));
    expect(need(5) / 5).toBeLessThan(0.1 * (need(200) / 200));
    expect(need(0)).toBe(0);
  });
  it('steht im Budget und nur im Eukaryoten; Sparsamkeit senkt die Größe', () => {
    const s = euk();
    const b = energyBudget(s, 1);
    expect(b.demand.erhalt).toBeGreaterThan(0);
    expect(b.totalDemand).toBeGreaterThanOrEqual(b.demand.erhalt);
    const before = cellSize(s);
    s.run.structures.zytoplasma.eco = 6;
    expect(cellSize(s)).toBeLessThan(before);
    for (const st of [1, 2, 4] as const) { s.prestige.stage = st; expect(upkeepAtp(s, 1, 30)).toBe(0); }
  });
  it('eine weitere Membran entlastet: Das Angebot wächst schneller als der Bedarf (Punkt 246)', () => {
    const load = (m: number) => { const s = euk(150); s.run.structures.membran.count = m; const b = energyBudget(s, 1); return b.demand.erhalt / (b.uptake * b.apg); };
    expect(load(160)).toBeLessThan(load(150));
    expect(UPKEEP.eff + UPKEEP.cristae + UPKEEP.globin).toBeGreaterThan(0);
  });
  it('mehr Ertrag der Membran entlastet ebenfalls', () => {
    const load = (e: number) => { const s = euk(150); s.run.structures.membran.eff = e; const b = energyBudget(s, 1); return b.demand.erhalt / (b.uptake * b.apg); };
    expect(load(40)).toBeLessThan(load(30));
  });
});

describe('283: Kämpfe dauern länger, der Ausgang bleibt', () => {
  it('ab Stufe 3 langsamer, nie schneller; davor unverändert', () => {
    const s = euk();
    for (const [k, h] of [[0.01, 5], [1, 2], [3, 2], [40, 30], [5000, 6000]]) for (const boss of [false, true]) {
      s.prestige.stage = 1;
      const old = fightPace(s, boss, k, h);
      s.prestige.stage = 3;
      const now = fightPace(s, boss, k, h);
      expect(now).toBeLessThanOrEqual(old + 1e-12);
      expect(now).toBeGreaterThan(0);
    }
    expect(FIGHT_TIME.boss).toBeGreaterThan(FIGHT_TIME.base);
  });
  it('Sieg und Niederlage hängen nur vom Verhältnis der Seiten ab', () => {
    for (const st of [3, 4] as const) for (const creatures of [1, 30, 3000, 3e6]) for (const n of [1, 6, 11, 15]) {
      const s = euk();
      s.prestige.stage = st;
      s.run.creatures = creatures;
      const f = battleForecast(s, n, 1);
      if (!Number.isFinite(f.hold) || !Number.isFinite(f.kill)) continue;
      const base = { ...FIGHT_TIME };
      Object.assign(FIGHT_TIME, { base: 0, boss: 0 }); // Tempo wie bis v0.72.0
      const old = battleForecast(s, n, 1);
      Object.assign(FIGHT_TIME, base);
      expect(f.win).toBe(old.win);
      expect((f.hold / f.kill) / (old.hold / old.kill)).toBeCloseTo(1, 6);
    }
  });
});

describe('283: Verdauung und Knickstufen', () => {
  it('Beute aus Biomasse, Aminosäuren und Nukleotiden, wächst mit Lysosomen und Phagozytose', () => {
    const s = euk();
    s.run.structures.lysosom.count = 10;
    s.run.phago = 1;
    tick(s, 1);
    const a = digest(s), t = digestSecs(s);
    expect(a.biomass.gt(0)).toBe(true);
    expect(a.amino).toBeGreaterThan(0);
    expect(a.nuc).toBeGreaterThan(0);
    s.run.structures.lysosom.count = 60;
    expect(digestSecs(s)).toBeGreaterThan(t);
    const u = digestSecs(s);
    s.run.phago = 10;
    expect(digestSecs(s)).toBeGreaterThan(u);
  });
  it('im Kampf gutgeschrieben, sobald ein Gegner verschlungen ist', () => {
    const s = euk();
    s.run.structures.lysosom.count = 10;
    s.run.structures.membran.count = 1000;
    s.run.creatures = 1e6;
    s.run.phago = 25;
    s.run.battle.wave = 1;
    s.settings.fighting = true;
    for (let i = 0; i < 40; i++) tick(s, 0.1);
    expect(s.run.battle.eaten ?? 0).toBeGreaterThan(0);
    expect(s.run.battle.meal!.biomass).toBeGreaterThan(0);
  });
  it('Phagozytose geht über Stufe 25 hinaus, kostet dort aber deutlich mehr', () => {
    const s = euk();
    const step = (l: number) => phagoGenes(s, l + 1) / phagoGenes(s, l);
    expect(step(5)).toBeCloseTo(PHAGO.fremd.ratio, 1);
    expect(step(PHAGO.knick + 3)).toBeCloseTo(PHAGO.fremd.ratio * PHAGO.late, 1);
    s.run.creatures = 1;
    s.run.phago = PHAGO.knick;
    expect(quotePhago(s).ok).toBe(true);
    expect(buyPhago(s)).toBe(true);
    expect(s.run.phago).toBe(PHAGO.knick + 1);
  });
  it('Hydrolasen: Wachs und Virus mit Knick statt Maximum, nur die Große Nahrungsvakuole bleibt einmalig', () => {
    for (const h of HYDRO_UP) {
      if (h.id === 'gross') { expect(h.max).toBe(1); continue; }
      expect(h.max).toBeUndefined();
      expect(h.knick).toBe(15);
      const s = euk();
      const cost = (l: number) => { s.run.hydro = { ...s.run.hydro!, [h.id]: l }; return quoteHydro(s, h.id).cost.toNumber(); };
      expect(cost(21) / cost(20)).toBeGreaterThan(cost(6) / cost(5));
    }
  });
});

describe('283: Globine', () => {
  it('feste Schritte je Meilenstein, dazwischen nichts', () => {
    const s = euk();
    const at = (n: number) => { s.run.structures.globin.count = n; return globinMult(s); };
    const ms = STRUCT.globin.milestones!;
    for (const m of ms) expect(at(m.at) - at(m.at - 1)).toBeCloseTo(m.boosts.o2! * OXY.globinStep, 9); // Punkt 292: 500 und 1000 zählen mehrfach
    expect(at(ms[0].at + 1)).toBe(at(ms[0].at));
    expect(at(1000)).toBeCloseTo(1 + ms.reduce((a, m) => a + m.boosts.o2!, 0) * OXY.globinStep, 9);
  });
  it('senken den Schaden giftiger Gegner um einen festen Anteil je Meilenstein, andere nicht', () => {
    const s = euk();
    const toxic = Array.from({ length: 40 }, (_, i) => i + 1).find((n) => wave(n, 3).toxic || wave(n, 3).kind === 'gift')!;
    const plain = Array.from({ length: 40 }, (_, i) => i + 1).find((n) => !wave(n, 3).toxic && wave(n, 3).kind !== 'gift')!;
    s.run.structures.globin.count = 0;
    const a = effectiveWave(s, toxic).dps, p = effectiveWave(s, plain).dps;
    s.run.structures.globin.count = 30;
    const n = globinSteps(s);
    expect(n).toBeGreaterThan(0);
    expect(globinDetox(s)).toBeCloseTo(Math.pow(OXY.globinDetox, n), 9);
    expect(effectiveWave(s, toxic).dps / a).toBeCloseTo(globinDetox(s), 9);
    expect(effectiveWave(s, plain).dps).toBeCloseTo(p, 9);
  });
});

describe('284: Genom-Strang füllt sich', () => {
  it('Füllstand: erreichte Abschnitte voll, der nächste anteilig', () => {
    const a = sectionStart(7), b = sectionStart(8);
    expect(strandPos(a)).toBeCloseTo(7, 9);
    expect(strandPos(a + 0.4 * (b - a))).toBeCloseTo(7.4, 9);
    expect(strandPos(b)).toBeCloseTo(8, 9);
  });
  it('Vorschau beginnt am Füllstand und reicht auch über mehrere Abschnitte', () => {
    const a = sectionStart(7), gain = sectionStart(10) * 1.2 - a;
    const p = genomePreview(a, gain)!;
    expect(p.from).toBeCloseTo(strandPos(a), 9);
    expect(p.to).toBeCloseTo(strandPos(a + gain), 9);
    expect(p.to - p.from).toBeGreaterThan(3);
    expect(p.added).toBe(3);
  });
});

describe('285: Upgrade-Tabelle', () => {
  const kinds = ['eff', 'eco'] as const;
  it('„Alle bezahlbaren +1“ hebt jeden Pfad genau einmal', () => {
    const s = euk();
    const n = affordCount(s, kinds);
    expect(n).toBeGreaterThan(3);
    const before = pathLevel(s, 'zytoplasma', 'eff');
    expect(buyAffordable(s, kinds)).toBe(n);
    expect(pathLevel(s, 'zytoplasma', 'eff')).toBe(before + 1);
    expect(s.run.proteins.gte(0)).toBe(true);
  });
  it('kauft einen Teil, wenn nicht alles bezahlbar ist, billigste zuerst', () => {
    const s = euk();
    const cost = (id: StructureId) => quotePath(s, id, 'eff', 1)!.cost;
    const ids: StructureId[] = ['zytoplasma', 'membran', 'ribosom', 'geissel', 'chaperon', 'golgi'];
    const min = ids.map(cost).reduce((a, b) => (b.lt(a) ? b : a));
    s.run.proteins = min;
    expect(affordCount(s, ['eff'])).toBe(1);
    expect(buyAffordable(s, ['eff'])).toBe(1);
    s.run.proteins = D(0);
    expect(buyAffordable(s, ['eff'])).toBe(0);
  });
  it('„Nur Ertrag +1“ rührt die Sparsamkeit nicht an', () => {
    const s = euk();
    const eco = pathLevel(s, 'zytoplasma', 'eco');
    buyAffordable(s, ['eff']);
    expect(pathLevel(s, 'zytoplasma', 'eco')).toBe(eco);
  });
});

// v0.71.0: Zellverbund, Schritt 3 von 3: Kampf mit Schutzzellen, Gegner und Bosse der Stufe 4, Abwehr, Erbgut, Freigabe
import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { D } from '../num';
import { CAVEATUM, CELL_LEVEL, ENEMY4, GENE, GENES, HABITATS, MIMI, MYXO, TRAITS, foe4, foesAt, genesOf, wave, type GeneId } from '../data';
import { cellCount, cellWork, creatureStats, fighterName, fighters, geneMult, squadStrength, stageOf, tick, waveOf, waveStrengthFor, type GameEvent } from '../tick';
import { autoTraitEntries, buyCell, buyCreature, buyGene, canPrestige, dnaBreakdown, evolve4, gateInfo, geneOpen, prestige, quoteCell, quoteCreature, startBoss, traitText } from '../actions';
import { energyOptions } from '../energy';
import { fromJSON, serialize } from '../save';
import { simulateOffline } from '../offline';
import { wechselText } from '../../ui/wechsel';
import { BOSS_NAMES, FOE_NAMES, boss, foe } from '../../ui/combatArt';

function euk(): GameState {
  const s = newGame(0);
  const p = s.prestige;
  p.stage = 3; p.generation = 40; p.stageStart = 30; p.asgard = p.alpha = p.wimper = p.mimi = true; p.o2Event = true;
  for (const g of GENES) if ((g.stage ?? 1) < 4 && g.id !== 'csaA') p.genes[g.id] = Math.min(g.max, 5);
  p.genome = D(1e15); p.dna = D(1e30);
  s.run = newRun(p);
  return s;
}
function verbund(schutz = 20): GameState {
  const s = euk();
  evolve4(s);
  for (const id of ['zytoplasma', 'membran', 'ribosom', 'fettsaeure'] as const) s.run.structures[id].count = 20;
  s.run.structures.membran.count = 200;
  s.run.cells.schutz.n = schutz;
  s.run.biomass = D(1e30); s.run.camp = D(1e30);
  s.settings.fighting = true; s.settings.autoAdvance = true;
  tick(s, 0.1);
  return s;
}
/** Welle n als besonders starker Verbund kämpfen, bis sie entschieden ist */
function fight(s: GameState, n: number): GameEvent[] {
  s.run.highestWave = n - 1;
  s.run.battle.wave = n; s.run.battle.active = false; s.run.battle.cooldown = 0; s.run.battle.farm = 0;
  for (const t of TRAITS) s.run.traits[t.id] = 400;
  const ev: GameEvent[] = [];
  for (let i = 0; i < 400 && s.run.highestWave < n; i++) { if (s.run.battle.bossWait) startBoss(s); ev.push(...tick(s, 0.5)); }
  return ev;
}

describe('Schutzzellen kämpfen', () => {
  it('ihre Anzahl ist der Schwarm; Jägerzellen spielen in Stufe 4 keine Rolle mehr', () => {
    const s = verbund(12);
    s.run.creatures = 500;
    expect(fighters(s)).toBe(12);
    expect(squadStrength(s)).toBeCloseTo(squadStrength(s, creatureStats(s), 12), 6);
    expect(fighterName(4)).toBe('Schutzzelle');
    const e = euk();
    e.run.creatures = 7;
    expect(fighters(e)).toBe(7);
    expect(fighterName(3)).toBe('Jägerzelle');
  });
  it('Kauf im Kampf-Reiter ist dieselbe Zellteilung wie im Verbund', () => {
    const s = verbund(0);
    expect(quoteCreature(s).cost.eq(quoteCell(s, 'schutz').cost)).toBe(true);
    expect(buyCreature(s)).toBe(true);
    expect(s.run.cells.schutz.n).toBeGreaterThan(0);
    expect(s.run.creatures).toBe(0);
  });
  it('die Typ-Stufe (cAMP) macht stärker, Merkmale kommen obendrauf', () => {
    const s = verbund();
    const a = creatureStats(s);
    s.run.cells.schutz.lvl += 1;
    const b = creatureStats(s);
    expect(b.hp / a.hp).toBeCloseTo(CELL_LEVEL.mult, 9);
    expect(b.dps / a.dps).toBeCloseTo(CELL_LEVEL.mult, 9);
    s.run.traits.zellwand += 1;
    expect(creatureStats(s).hp).toBeGreaterThan(b.hp);
  });
  it('sie gewinnen Wellen, auch offline', () => {
    const s = verbund(50);
    for (const t of TRAITS) s.run.traits[t.id] = 150;
    for (let i = 0; i < 100; i++) tick(s, 0.5);
    expect(s.run.highestWave).toBeGreaterThan(0);
    const w = s.run.highestWave;
    simulateOffline(s, 3600);
    expect(s.run.highestWave).toBeGreaterThanOrEqual(w);
  });
  it('Texte: Schutzzelle statt Jägerzelle, Scheinfüßchen statt Geißel', () => {
    expect(wechselText(4, 'Schaden der Jägerzellen')).toBe('Schaden der Schutzzellen');
    expect(wechselText(3, 'Schaden der Jägerzellen')).toBe('Schaden der Jägerzellen');
    expect(traitText(verbund(), 'geissel').name).toBe('Scheinfüßchen');
    expect(autoTraitEntries(verbund()).length).toBeGreaterThanOrEqual(0);
  });
});

describe('Gegner je Lebensraum', () => {
  it('jeder Lebensraum bringt seinen Typ mit', () => {
    expect([0, 1, 2, 3, 4].map((h) => foesAt(h).length)).toEqual([1, 2, 3, 4, 4]);
    expect(foesAt(0)).toEqual(['myxo']);
    for (let n = 1; n < 40; n++) expect(foesAt(1)).toContain(Object.entries(ENEMY4).find(([, e]) => e === foe4(n, 1))![0]);
    const all = new Set([1, 2, 3, 4, 6, 7, 8, 9].map((n) => wave(n, 4, 5).name));
    expect(all).toEqual(new Set(Object.values(ENEMY4).map((e) => e.name)));
  });
  it('gesperrte Typen werden ersetzt; mit der Fläche kommen sie dazu, jeder mit Text', () => {
    const s = verbund();
    s.run.reach = 0;
    for (const n of [1, 2, 3, 4]) expect(waveOf(s, n).name).toBe(ENEMY4.myxo.name);
    s.run.reach = HABITATS[3].at;
    expect(new Set([1, 2, 3, 4].map((n) => waveOf(s, n).name)).size).toBe(4);
    for (const e of Object.values(ENEMY4)) expect(e.info.length).toBeGreaterThan(40);
  });
  it('Welle für Welle stärker, Beginn ohne Sprung', () => {
    const s = verbund();
    for (let n = 2; n <= 50; n++) if (n - 1 !== MYXO.wave && n - 1 !== CAVEATUM.wave && (n - 1) % 5) expect(waveStrengthFor(s, n), `Welle ${n}`).toBeGreaterThan(waveStrengthFor(s, n - 1) * 0.9);
  });
  it('jeder Gegner und jeder Boss hat eine eigene Figur', () => {
    const names = Object.values(ENEMY4).map((e) => e.name);
    expect(new Set(names.map((n) => foe(n, '#fff'))).size).toBe(4);
    for (const n of names.slice(1)) expect(FOE_NAMES).toContain(n);
    const bosses = [5, 10, 15, 20, 25, 30, 35, 40].map((n) => wave(n, 4).name);
    expect(new Set(bosses.map((n) => boss(n, '#fff'))).size).toBe(8);
    for (const n of bosses) { expect(BOSS_NAMES).toContain(n); expect(boss(n, '#fff')).not.toMatch(/NaN|undefined/); }
  });
});

describe('Bosse', () => {
  it('stehen alle fünf Wellen an ihrem Platz, mit Text', () => {
    const names = Object.fromEntries([5, 10, 15, 20, 25, 30, 35, 40].map((n) => [n, wave(n, 4).name]));
    expect(names).toEqual({ 5: 'Bdellovibrio-Rudel', 10: 'Wimpertierchen-Schwarm', 15: 'Vampirella', 20: MYXO.name, 25: 'Physarum (Schleimpilz)', 30: 'Arthrobotrys (Fangpilz)', 35: 'Betrüger-Verbund', 40: CAVEATUM.name });
    for (const n of [5, 10, 15, 20, 25, 30, 35, 40]) { const w = wave(n, 4); expect(w.boss).toBe(true); expect(w.info!.length).toBeGreaterThan(40); }
    expect(wave(MIMI.wave, 3).name).toBe(MIMI.name); // Stufe 3 unverändert
  });
  it('Welle 20 merkt sich den Myxococcus-Fruchtkörper, Welle 40 Dictyostelium caveatum', () => {
    const s = verbund(500);
    fight(s, MYXO.wave);
    expect(s.prestige.myxo).toBe(true);
    expect(s.prestige.caveatum).toBe(false);
    const ev = fight(s, CAVEATUM.wave);
    expect(s.prestige.caveatum).toBe(true);
    // das Ziel „Schwarm“ ist erreicht, aber noch nicht spielbar
    expect(ev.some((e) => e.type === 'unlock' && /Schwarm, kommt bald/.test(e.text))).toBe(true);
    expect(stageOf(s)).toBe(4);
    expect(fromJSON(serialize(s)).prestige.caveatum).toBe(true);
    expect(gateInfo(s, { type: 'caveatum' }).need).toContain(CAVEATUM.name);
  });
});

describe('Stammbaum 4: Abwehr und Erbgut', () => {
  it('der Baum ist vollständig: fünf Äste, alle Gene erreichbar, kein „bald“', () => {
    const s = verbund();
    s.prestige.dna = D('1e200');
    expect(new Set(genesOf(4).map((g) => g.branch))).toEqual(new Set(['signale', 'wanderung', 'frucht', 'erbgut', 'abwehr']));
    expect(genesOf(4).some((g) => g.soon)).toBe(false);
    let left = genesOf(4).map((g) => g.id);
    for (let i = 0; i < 20 && left.length; i++) left = left.filter((id) => !buyGene(s, id));
    expect(left).toEqual([]);
  });
  it('Abwehr: TirA stärkt beides, DNA-Fallen den Schaden, TgrB/TgrC die Lebenspunkte', () => {
    const s = verbund();
    const a = creatureStats(s), g = s.prestige.genes;
    g.tirA = 1;
    const b = creatureStats(s);
    expect(b.hp / a.hp).toBeCloseTo(GENE.tirA.mult, 9);
    expect(b.dps / a.dps).toBeCloseTo(GENE.tirA.mult, 9);
    g.dnaFalle = 1; g.tgrB = 1;
    const c = creatureStats(s);
    expect(c.dps / b.dps).toBeCloseTo(GENE.dnaFalle.mult, 9);
    expect(c.hp / b.hp).toBeCloseTo(GENE.tgrB.mult, 9);
  });
  it('Countin senkt den Preisanstieg, Kooperation zählt die Zellen', () => {
    const s = verbund();
    s.run.cells.fress.n = 100;
    const q = quoteCell(s, 'fress', 1).cost;
    s.prestige.genes.countin = 1;
    expect(quoteCell(s, 'fress', 1).cost.lt(q)).toBe(true);
    s.prestige.genes.kooperation = 5;
    const rate = () => (tick(s, 0.001), s.live.biomassRate.toNumber());
    const r1 = rate();
    s.run.cells.wander.n += 2000;
    expect(rate()).toBeGreaterThan(r1);
  });
  it('Makrozyste und parasexueller Zyklus bringen DNA und stehen in der Aufschlüsselung', () => {
    const s = verbund();
    s.run.maxBiomass = D(1e30);
    const a = dnaBreakdown(s).total;
    s.prestige.genes.makrozyste = 1; s.prestige.genes.parasex = 1;
    const b = dnaBreakdown(s);
    expect(b.total / a).toBeCloseTo(GENE.makrozyste.mult * GENE.parasex.mult, 3);
    expect(geneMult(s, 'makrozyste')).toBeCloseTo(GENE.makrozyste.mult, 9);
  });
});

describe('ATP im Verbund', () => {
  it('Zellen brauchen ATP, Energiezellen nicht; mehr Zellen, mehr Bedarf', () => {
    const s = verbund(0);
    const dem = () => (tick(s, 0.001), s.live.sinkDemand.zellen);
    expect(dem()).toBe(0);
    s.run.cells.energie.n = 100;
    expect(dem()).toBe(0);
    s.run.cells.fress.n = 50;
    const a = dem();
    expect(a).toBeGreaterThan(0);
    s.run.cells.fress.n = 100;
    expect(dem() / a).toBeCloseTo(2, 3);
    const cov = s.live.atpSupply / s.live.atpDemand;
    s.run.cells.energie.n = 400;
    tick(s, 0.001);
    expect(s.live.atpSupply / s.live.atpDemand).toBeGreaterThan(cov);
  });
  it('Mangel trifft nur die Zelltypen, nie den Kern: Eine neue Zelle macht nichts langsamer', () => {
    const s = verbund(0);
    tick(s, 0.001);
    const core = { ...s.live.sinkEff }, bio = s.live.biomassRate.toNumber();
    s.run.cells.fress.n = 5000;
    tick(s, 0.001);
    expect(s.live.atpDemand).toBeGreaterThan(s.live.atpSupply);
    expect(s.live.sinkEff.zellen).toBeLessThan(1);
    expect(s.live.sinkEff.wachstum).toBeCloseTo(core.wachstum, 6);
    expect(s.live.biomassRate.toNumber()).toBeGreaterThanOrEqual(bio * 0.999999);
  });
  it('jeder Energie-Ausbau entlastet die Zellen', () => {
    const s = verbund(50);
    s.run.structures.membran.eff = 60; s.run.meta.cristae = 20;
    for (const c of ['fress', 'wander', 'signal'] as const) s.run.cells[c].n = 500;
    for (const o of energyOptions(s)) if (!o.swap && o.gain > 0) expect(o.net, o.label).toBeGreaterThan(o.gain * 0.15);
  });
  it('die Energie-Empfehlung kennt Energiezellen; vor Stufe 4 gibt es keinen Bedarf der Zellen', () => {
    const s = verbund();
    const o = energyOptions(s);
    expect(o.find((x) => x.id === 'zellen')!.gain).toBeGreaterThan(0);
    s.run.cells.energie.n = 5;
    expect(energyOptions(s).find((x) => x.id === 'zellStufe')!.gain).toBeGreaterThan(0);
    expect(energyOptions(euk()).some((x) => x.id === 'zellen')).toBe(false);
    const e = euk();
    tick(e, 0.1);
    expect(e.live.sinkDemand.zellen).toBe(0);
  });
});

describe('Freigabe', () => {
  it('nach dem Mimivirus ist csaA kaufbar und führt in den Zellverbund', () => {
    const s = euk();
    s.run.creatures = 30;
    expect(geneOpen(s, 'csaA')).toBe(true);
    expect(buyGene(s, 'csaA')).toBe(true);
    expect(stageOf(s)).toBe(4);
    expect(s.prestige.genes.mito).toBeGreaterThan(0);
    expect(cellCount(s)).toBe(0);
    expect(fighters(s)).toBe(0);
  });
  it('kein Gen und kein Text verweist noch auf „kommt bald“ für den Zellverbund', () => {
    for (const g of GENES) { expect(g.soon, g.id).toBeFalsy(); expect(g.info, g.id).not.toMatch(/kommt (bald|später)/); }
  });
  it('ein Stand aus v0.70.0 (Stufe 3) ohne die neuen Felder lädt, läuft und kann wechseln', () => {
    const old = JSON.parse(serialize(euk()));
    const neu: GeneId[] = ['far1', 'regA', 'countin', 'kooperation', 'makrozyste', 'parasex', 'tirA', 'dnaFalle', 'tgrB', 'nox'];
    for (const g of neu) delete old.prestige.genes[g];
    delete old.prestige.myxo; delete old.prestige.caveatum; delete old.settings.seenMyxo; delete old.settings.seenCaveatum;
    for (const c of Object.values(old.run.cells) as { seed?: number }[]) delete c.seed;
    const s = fromJSON(JSON.stringify(old));
    tick(s, 1);
    expect(s.prestige.caveatum).toBe(false);
    expect(buyGene(s, 'csaA')).toBe(true);
    s.run.structures.zytoplasma.count = 5; s.run.structures.membran.count = 5; s.run.biomass = D(1e20);
    tick(s, 1);
    expect(buyCell(s, 'schutz', 1)).toBe(true);
    tick(s, 1);
    expect(Number.isFinite(s.run.biomass.toNumber())).toBe(true);
    expect(cellWork(s, 'schutz')).toBeGreaterThan(0);
    s.run.maxBiomass = D(1e30);
    expect(canPrestige(s)).toBe(true);
    expect(prestige(s)).toBeGreaterThan(0);
  });
});

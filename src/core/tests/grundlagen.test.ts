import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { tick, allocate } from '../tick';
import { buyStructure, prestige, canPrestige, dnaGain, buyGene, tap, combatUnlocked, buyEnzyme, quoteStructure, unlockStructure, structureUnlocked } from '../actions';
import { fromJSON, serialize } from '../save';
import { simulateOffline } from '../offline';
import { D, fmt, fmtMass } from '../num';
import { STRUCT, ENZ, GENE, STAGE2, OXY, LIPID, META_VAL } from '../data';
import { pathUnlocked, buyPath, specialize, impactOf } from '../actions';
import { atpPerUnit, structMult, traitMult, energyPath } from '../tick';

describe('Energieverteilung', () => {
  it('bei Mangel wird zuerst die Proteinsynthese gedrosselt (mit der Faltung)', () => {
    const e = allocate(12, { wachstum: 4, protein: 16, bewegung: 0, kampf: 0, synthese: 0, faltung: 4, erhalt: 0, zellen: 0 });
    expect(e.wachstum).toBe(1);
    expect(e.protein).toBeCloseTo(0.4);
    expect(e.faltung).toBeCloseTo(0.4);
    // starker Mangel: Translation gedrosselt, aber nicht null (halber gleichmäßiger Anteil 0,5 · 6/24)
    const m = allocate(6, { wachstum: 4, protein: 16, bewegung: 0, kampf: 0, synthese: 0, faltung: 4, erhalt: 0, zellen: 0 });
    expect(m.protein).toBeCloseTo(0.125);
    expect(m.wachstum).toBeCloseTo(0.875);
  });
  it('genug Energie: alles läuft voll', () => {
    const e = allocate(100, { wachstum: 4, protein: 2, bewegung: 0, kampf: 0, synthese: 0, faltung: 0, erhalt: 0, zellen: 0 });
    expect(e.wachstum).toBe(1);
    expect(e.protein).toBe(1);
  });
});

describe('Spielablauf', () => {
  it('Start: nur Tippen, kein automatisches Wachstum', () => {
    const s = newGame(0);
    for (let i = 0; i < 100; i++) tick(s, 0.1);
    expect(s.run.biomass.toNumber()).toBe(0);
    expect(tap(s).toNumber()).toBe(1);
    expect(s.run.biomass.toNumber()).toBe(1);
  });
  it('Erstes Zytoplasma kostet 150 pg, danach läuft die Biomasse', () => {
    const s = newGame(0);
    s.settings.buyAmount = 10;
    s.run.biomass = D(149);
    expect(buyStructure(s, 'zytoplasma')).toBe(false);
    s.run.biomass = D(150);
    expect(quoteStructure(s, 'zytoplasma').n).toBe(1);
    expect(buyStructure(s, 'zytoplasma')).toBe(true);
    expect(s.run.biomass.toNumber()).toBe(0);
    const b0 = s.run.biomass;
    for (let i = 0; i < 100; i++) tick(s, 0.1);
    expect(s.run.biomass.gt(b0)).toBe(true);
  });
  it('Kauf zieht Kosten ab', () => {
    const s = newGame(0);
    s.run.biomass = D(100);
    s.run.structures.zytoplasma.count = 1;
    expect(buyStructure(s, 'zytoplasma')).toBe(true);
    expect(s.run.structures.zytoplasma.count).toBe(2);
    expect(s.run.biomass.toNumber()).toBeCloseTo(100 - STRUCT.zytoplasma.baseCost * STRUCT.zytoplasma.costRatio);
  });
  it('Generationswechsel behält nur DNA', () => {
    const s = newGame(0);
    s.run.maxBiomass = D(1e9);
    s.run.biomass = D(1e9);
    s.run.structures.zytoplasma.count = 50;
    const g = dnaGain(s);
    expect(g).toBeGreaterThan(0);
    s.run.biomass = D(1e6); // ausgegeben: Schwelle aktuell nicht erreicht
    expect(canPrestige(s)).toBe(false);
    expect(prestige(s)).toBe(0);
    s.run.biomass = D(1e9);
    expect(prestige(s)).toBe(g);
    expect(s.prestige.dna.toNumber()).toBe(g);
    expect(s.prestige.genome.toNumber()).toBe(g);
    expect(s.run.structures.zytoplasma.count).toBe(0);
    expect(s.prestige.generation).toBe(2);
    expect(buyGene(s, 'ptsG')).toBe(true);
    expect(s.prestige.genome.toNumber()).toBe(g);
  });
});

describe('Strukturen freischalten', () => {
  it('Ribosomen kosten 200 pg zum Freischalten', () => {
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 1;
    s.run.biomass = D(10000);
    expect(buyStructure(s, 'ribosom')).toBe(false);
    expect(unlockStructure(s, 'ribosom')).toBe(true);
    expect(s.run.biomass.toNumber()).toBe(9800);
    expect(structureUnlocked(s, 'ribosom')).toBe(true);
    expect(s.run.structures.ribosom.count).toBe(1);
    expect(buyStructure(s, 'ribosom')).toBe(true);
    expect(s.run.structures.ribosom.count).toBe(2);
  });
  it('Sparsamkeit und Spezial erst mit Gen und gestaffelt (Feedback 122)', () => {
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 5;
    s.run.proteins = D(1e6);
    expect(pathUnlocked(s, 'zytoplasma', 'eco')).toBe(false);
    expect(buyPath(s, 'zytoplasma', 'eco')).toBe(false);
    s.prestige.genes.relA = 1;
    expect(buyPath(s, 'zytoplasma', 'eco')).toBe(false); // erst ab Ertrag-Stufe 5
    s.run.structures.zytoplasma.eff = 5;
    expect(buyPath(s, 'zytoplasma', 'eco')).toBe(false); // Punkt 200: kostet Enzyme, erst mit groEL
    s.run.enzymeEra = true;
    s.run.enzStock = D(1e6);
    expect(buyPath(s, 'zytoplasma', 'eco')).toBe(true);
    expect(atpPerUnit(s, 'zytoplasma')).toBeCloseTo(0.85);
    // Feedback 147: Spezialpfad gibt es als Bakterium und Proto-Eukaryot nicht mehr
    s.prestige.genes.paralog = 1;
    expect(buyPath(s, 'zytoplasma', 'eco')).toBe(true);
    expect(pathUnlocked(s, 'zytoplasma', 'special')).toBe(false);
    expect(buyPath(s, 'zytoplasma', 'special')).toBe(false);
  });
  it('Meilensteine und Spezialisierung', () => {
    const s = newGame(0);
    s.run.structures.ribosom.count = 24;
    expect(structMult(s, 'ribosom', 'ribo')).toBeCloseTo(1.3);
    s.run.structures.ribosom.count = 30;
    expect(structMult(s, 'ribosom', 'ribo')).toBeCloseTo(2.6);
    s.run.biomass = D(1e12);
    s.run.proteins = D(1e6);
    expect(specialize(s, 'ribosom')).toBe(false); // Tor: Gen rpoS (Feedback 87)
    s.prestige.genes.rpoS = 1;
    expect(specialize(s, 'ribosom')).toBe(false); // Tor: Nukleasen (Feedback 135, früher Proteasen)
    s.run.enzymes.nuklease = true;
    expect(specialize(s, 'ribosom')).toBe(true);
    expect(structMult(s, 'ribosom', 'ribo')).toBeCloseTo(5.2);
    // Aufwertung auf Stufe 2 (Feedback 114): ×2 → ×3, Kosten ×30
    s.run.proteins = D(1e9);
    expect(specialize(s, 'ribosom')).toBe(true);
    expect(s.run.structures.ribosom.specLvl).toBe(2);
    expect(structMult(s, 'ribosom', 'ribo')).toBeCloseTo(7.8);
    prestige(Object.assign(s, { run: { ...s.run, maxBiomass: D(1e7) } }));
    expect(s.run.structures.ribosom.spec).toBe(false);
  });
  it('Merkmale: alle 10 Stufen ×2', () => {
    expect(traitMult('zellwand', 10) / traitMult('zellwand', 9)).toBeCloseTo(1.15 * 2);
  });
});

describe('Kampf-Freischaltung', () => {
  it('erst nach der Amylase', () => {
    const s = newGame(0);
    expect(combatUnlocked(s)).toBe(false);
    s.run.proteins = D(ENZ.amylase.cost);
    expect(buyEnzyme(s, 'amylase')).toBe(true);
    expect(combatUnlocked(s)).toBe(true);
  });
});

describe('Speicherstand', () => {
  it('übersteht Hin- und Rückweg', () => {
    const s = newGame(0);
    s.run.biomass = D('1.5e40');
    s.run.structures.ribosom.count = 7;
    const t = fromJSON(serialize(s));
    expect(t.run.biomass.eq(s.run.biomass)).toBe(true);
    expect(t.run.structures.ribosom.count).toBe(7);
  });
  it('ergänzt fehlende Felder', () => {
    const t = fromJSON(JSON.stringify({ version: 1, run: { creatures: 3 } }));
    expect(t.run.creatures).toBe(3);
    expect(t.run.structures.zytoplasma.count).toBe(0);
    expect(t.settings.autoAdvance).toBe(true);
  });
});

describe('Offline', () => {
  it('rechnet Zeit nach, begrenzt auf 12 h (v0.43.0)', () => {
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 1;
    const r = simulateOffline(s, 24 * 3600)!;
    expect(r.seconds).toBe(12 * 3600);
    expect(r.biomass.gt(0)).toBe(true);
  });
});

describe('Formatierung', () => {
  it('Massen und Zahlen', () => {
    expect(fmtMass(D(1500))).toBe('1,50 ng');
    expect(fmtMass(D(3e12))).toBe('3,00 g');
    expect(fmt(D(1234567))).toBe('1,23 M');
    expect(fmt(D(999))).toBe('999');
    expect(fmt(D(4512))).toBe('4,51 k');
    expect(fmt(D(7.8e9))).toBe('7,80 G');
    expect(fmt(D(1.234e12))).toBe('1,23 T');
    expect(fmt(D(4.56e15))).toBe('4,56e15');
    expect(fmt(15.000000000000002)).toBe('15');
    expect(fmt(999999)).toBe('1,00 M');
  });
});

import { looks } from '../visual';
describe('Zellansicht wächst weiter', () => {
  it('Geißeln: bis 10 neu, dann dicker/länger, dann Farbstufen alle 5 Käufe', () => {
    expect(looks(7, 10).length).toBe(7);
    expect(looks(11, 10).map((l) => l.stage)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(looks(30, 10).every((l) => l.stage === 2)).toBe(true);
    expect(looks(34, 10)[0].stage).toBe(2);
    expect(looks(35, 10)[0].stage).toBe(3);
    expect(looks(35, 10)[0].color).toBe(0);
    expect(looks(230, 10).every((l) => l.stage === 6 && l.pulse)).toBe(true);
    expect(looks(235, 10)[0].color).toBe(1);
    expect(looks(1000, 10)[0].form).toBe(1);
  });
  it('Plasmide ändern sich bei jedem Kauf', () => {
    expect(looks(19, 6, 1)[0].stage).toBe(3);
  });
});

import { gateMissing, pathGate, geneMissingParents, buyEnzymeLevel } from '../actions';
import { newGame as ng } from '../state';
describe('Tore und Stammbaum', () => {
  it('Ribosomen-Ertrag über Stufe 10 braucht Nukleasen Stufe 2', () => {
    const s = ng(0);
    s.run.structures.ribosom.count = 5;
    s.run.structures.ribosom.eff = 9;
    s.run.proteins = D(1e12);
    expect(pathGate(s, 'ribosom', 'eff')).toBe('Nukleasen Stufe 2');
    expect(buyPath(s, 'ribosom', 'eff')).toBe(false);
    s.run.enzymes.nuklease = true;
    s.run.enzLvl.nuklease = 1;
    expect(buyPath(s, 'ribosom', 'eff')).toBe(true);
    expect(gateMissing(s, { type: 'wave', level: 3 })).toBe('Welle 3 besiegen');
  });
  it('Amylase Stufe 5 ohne Welle 20 (v0.65.0, Punkt 270)', () => {
    const s = ng(0);
    s.run.enzymes.amylase = true;
    s.run.enzLvl.amylase = 3;
    s.run.proteins = D(1e12);
    expect(s.run.highestWave).toBe(0);
    expect(buyEnzymeLevel(s, 'amylase')).toBe(true);
  });
  it('Gene brauchen ihre Eltern; Kreuzungen beide', () => {
    const s = ng(0);
    s.prestige.dna = D(1e9);
    s.prestige.generation = 5; // Generations-Tore (Feedback 156)
    expect(buyGene(s, 'amyE')).toBe(false);
    expect(buyGene(s, 'ptsG')).toBe(true);
    expect(buyGene(s, 'relA')).toBe(false); // braucht ptsHI (Punkt 264)
    expect(buyGene(s, 'ptsHI')).toBe(true);
    expect(buyGene(s, 'amyE')).toBe(false); // braucht relA
    expect(buyGene(s, 'relA')).toBe(true);
    expect(buyGene(s, 'amyE')).toBe(false); // braucht groEL
    expect(buyGene(s, 'groEL')).toBe(true);
    expect(buyGene(s, 'amyE')).toBe(true);
    expect(geneMissingParents(s, 'paralog')).toEqual(['dnaQ', 'rpl']);
    expect(buyGene(s, 'kernhuelle')).toBe(false);
  });
});

import { traitGate, buyTrait } from '../actions';
describe('Merkmale und Attenuation', () => {
  it('Merkmale erst mit der ersten Jägerzelle', () => {
    const s = ng(0);
    s.run.proteins = D(1e9);
    expect(traitGate(s)).toBe('erste Jägerzelle');
    expect(buyTrait(s, 'zellwand')).toBe(false);
    s.run.creatures = 1;
    // Fremdgene sind die zweite Kostenart (Feedback 136)
    expect(buyTrait(s, 'zellwand')).toBe(false);
    s.run.fremdgene = D(1e6);
    expect(buyTrait(s, 'zellwand')).toBe(true);
    expect(s.run.fremdgene.toNumber()).toBeLessThan(1e6);
  });
  it('trpL schließt eine Aminosäure-Lücke', () => {
    const mk = (trp: number) => {
      const s = ng(0);
      s.run.structures.zytoplasma.count = 10;
      s.run.structures.ribosom.count = 40;
      s.run.structures.ribosom.eff = 6;
      s.prestige.genes.trpL = trp;
      tick(s, 0.1);
      return s.live.aminoProd;
    };
    expect(mk(2)).toBeGreaterThan(mk(0) * 2);
  });
});

import { newRun } from '../state';
import { quotePath, buyPath as bp, upgradeRes } from '../actions';
describe('Enzym-Ebene', () => {
  it('groEL wirkt erst ab der nächsten Generation, dann kosten höhere Upgrades Enzyme', () => {
    const s = ng(0);
    s.run.time = 3600;
    s.prestige.dna = D(1e6);
    s.prestige.generation = 5; // Generations-Tor groEL (Feedback 156)
    s.prestige.genes.ptsG = 1; s.prestige.genes.relA = 1;
    expect(buyGene(s, 'groEL')).toBe(true);
    expect(upgradeRes(s)).toBe('protein'); // mitten im Lauf: unverändert
    s.run = newRun(s.prestige);
    expect(upgradeRes(s)).toBe('enzym');
    s.prestige.genes.relA = 1;
    s.run.structures.zytoplasma.count = 5;
    s.run.structures.zytoplasma.eff = 5;
    s.run.proteins = D(1e9);
    expect(bp(s, 'zytoplasma', 'eco')).toBe(false); // keine Enzyme
    s.run.enzStock = D(1e6);
    const q = quotePath(s, 'zytoplasma', 'eco')!;
    expect(bp(s, 'zytoplasma', 'eco')).toBe(true);
    expect(s.run.enzStock.toNumber()).toBeCloseTo(1e6 - q.cost.toNumber());
    expect(s.run.proteins.toNumber()).toBe(1e9);
  });
  it('Chaperone falten nur aus dem Zufluss', () => {
    const s = ng(0);
    s.prestige.genes.groEL = 1;
    s.run = newRun(s.prestige);
    s.run.structures.zytoplasma.count = 20;
    s.run.structures.ribosom.count = 5;
    s.run.structures.chaperon.count = 50;
    s.run.proteins = D(1000);
    for (let i = 0; i < 50; i++) tick(s, 0.1);
    expect(s.run.enzStock.toNumber()).toBeGreaterThan(0);
    expect(s.run.proteins.toNumber()).toBeGreaterThanOrEqual(999.99);
  });
});

import { wave as waveDef, ASGARD as AS } from '../data';
import { prestige as doPrestige } from '../actions';
describe('Endboss Asgard-Archaeon', () => {
  it('ist viel stärker als eine normale Boss-Welle und bleibt nach einem Sieg gespeichert', () => {
    expect(waveDef(AS.wave).name).toBe('Asgard-Archaeon');
    // Feedback 108: deutlich stärker als die Welle davor, aber kein riesiger Sprung (10–100-fache Stärke)
    const str = (n: number) => Math.sqrt(waveDef(n).hp * waveDef(n).dps);
    expect(str(AS.wave) / str(AS.wave - 1)).toBeGreaterThan(10);
    expect(str(AS.wave) / str(AS.wave - 1)).toBeLessThan(100);
    const s = ng(0);
    s.run.creatures = 1;
    s.settings.fighting = true;
    s.run.battle = { active: true, wave: AS.wave, enemyHp: 1e-9, enemyMaxHp: 1, squadHp: 1e30, squadMaxHp: 1e30, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
    tick(s, 0.5);
    expect(s.prestige.asgard).toBe(true);
    s.run.biomass = D(1e7); s.run.maxBiomass = D(1e7);
    doPrestige(s);
    expect(s.prestige.asgard).toBe(true);
    expect(gateMissing(s, { type: 'boss' })).toBeNull();
  });
});

describe('Alle +1 (Feedback 88)', () => {
  it('hebt alles einer Art um eine Stufe, nur wenn das Ganze bezahlbar ist', async () => {
    const { bulkPlan, buyBulk } = await import('../actions');
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 5;
    s.run.unlocked.ribosom = true;
    s.run.structures.ribosom.count = 2;
    const plan = bulkPlan(s, 'struct');
    expect(plan.n).toBe(3); // Zytoplasma, Membran, Ribosomen
    s.run.biomass = plan.cost.sub(1);
    expect(bulkPlan(s, 'struct').ok).toBe(false);
    expect(buyBulk(s, 'struct')).toBe(0);
    s.run.biomass = plan.cost;
    expect(buyBulk(s, 'struct')).toBe(3);
    expect(s.run.structures.zytoplasma.count).toBe(6);
    expect(s.run.structures.ribosom.count).toBe(3);
    expect(s.run.biomass.toNumber()).toBeCloseTo(0, 6);
  });
});

describe('Stufe 2: Proto-Eukaryot', () => {
  it('Kernhülle braucht den Asgard-Sieg; Evolution behält DNA und Gene, setzt den Lauf zurück', async () => {
    const { buyGene, geneOpen, structuresOf, quoteStructure, lipidCostFor, minBiomassOf } = await import('../actions');
    const s = newGame(0);
    for (const id of ['ilv', 'quorum', 'gyrA'] as const) s.prestige.genes[id] = 1;
    s.prestige.dna = D(1e9);
    s.run.structures.zytoplasma.count = 30;
    expect(geneOpen(s, 'kernhuelle')).toBe(false); // Asgard fehlt
    s.prestige.asgard = true;
    expect(buyGene(s, 'kernhuelle')).toBe(true);
    expect(s.prestige.stage).toBe(2);
    expect(s.prestige.dna.toNumber()).toBeCloseTo(1e9 - GENE.kernhuelle.baseCost, 3);
    expect(s.prestige.genes.ilv).toBe(1);
    expect(s.run.structures.zytoplasma.count).toBe(0);
    expect(s.run.enzymeEra).toBe(true);
    // Umbau: Plasmide weg, Golgi und Fettsäure-Transporter neu, Nukleoid heißt Zellkern
    const ids = structuresOf(s).map((d) => d.id);
    expect(ids).not.toContain('plasmid');
    expect(ids).toContain('golgi');
    expect(structuresOf(s).find((d) => d.id === 'nukleoid')!.name).toBe('Zellkern');
    // Preise und Wechsel-Schwelle im Maßstab der Stufe
    expect(quoteStructure(s, 'zytoplasma').cost.toNumber()).toBe(150 * STAGE2.scale.bio);
    expect(minBiomassOf(s)).toBe(3e6 * STAGE2.scale.bio);
    // Lipide als Baumaterial erst ab dem 10. Stück
    expect(lipidCostFor(s, 'membran', 5, 1).toNumber()).toBe(0);
    expect(lipidCostFor(s, 'membran', 9, 1).toNumber()).toBe(STRUCT.membran.lipid! * LIPID.mult); // v0.57.0: Lipid-Preise × LIPID.mult (Punkt 234); v0.58.0: Membran 60 → 5 (Punkt 237)
    expect(lipidCostFor(s, 'zytoplasma', 20, 1).toNumber()).toBe(0);
  });

  it('Lipide werden gebildet (ohne Obergrenze); Mitochondrium braucht den Alpha-Sieg', async () => {
    const { buyGene, geneOpen, evolve } = await import('../actions');
    const s = newGame(0);
    evolve(s);
    s.run.structures.zytoplasma.count = 10;
    s.run.structures.fettsaeure.count = 5;
    for (let i = 0; i < 100; i++) tick(s, 1);
    expect(s.live.lipidRate).toBeGreaterThan(0);
    const before = s.run.lipids.toNumber();
    for (let i = 0; i < 100000; i += 100) tick(s, 100);
    expect(s.run.lipids.toNumber()).toBeGreaterThan(before + 1000);
    for (const id of ['srp', 'dynein', 'spliceo'] as const) s.prestige.genes[id] = 1;
    s.prestige.dna = D(1e12);
    expect(geneOpen(s, 'mito')).toBe(false);
    s.prestige.alpha = true;
    expect(buyGene(s, 'mito')).toBe(true);
  });

  it('Alter Spielstand ohne Stufe lädt als Stufe 1', () => {
    const s = newGame(0);
    const raw = JSON.parse(serialize(s));
    delete raw.prestige.stage;
    delete raw.run.lipids;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.prestige.stage).toBe(1);
    expect(back.run.lipids.toNumber()).toBe(0);
  });
});

describe('Teil 1 v0.21.0', () => {
  it('Boss-Pause: vor einer neuen Boss-Welle wartet der Kampf, bis er gestartet wird', async () => {
    const { startBoss } = await import('../actions');
    const s = newGame(0);
    s.run.creatures = 1;
    s.run.highestWave = 4;
    s.settings.fighting = true;
    s.run.battle = { active: true, wave: 4, enemyHp: 1e-9, enemyMaxHp: 1, squadHp: 1, squadMaxHp: 1, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
    tick(s, 0.5);
    expect(s.run.battle.bossWait).toBe(5);
    expect(s.run.battle.wave).toBe(4); // spielt weiter die Welle davor
    expect(startBoss(s)).toBe(true);
    expect(s.run.battle.wave).toBe(5);
    expect(s.run.battle.bossWait).toBe(0);
  });
});

describe('v0.23.0: Beute, Fremdgene, Proteasen', () => {
  it('Wellen geben keine Biomasse, aber Beutereste und Fremdgene', () => {
    const s = newGame(0);
    s.run.creatures = 1;
    s.settings.fighting = true;
    s.run.battle = { active: true, wave: 3, enemyHp: 1e-9, enemyMaxHp: 1, squadHp: 1, squadMaxHp: 1, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
    tick(s, 0.1);
    expect(s.run.biomass.toNumber()).toBe(0);
    expect(s.run.loot.toNumber()).toBeGreaterThan(0);
    expect(s.run.fremdgene.toNumber()).toBeGreaterThan(0);
  });
  it('Bosse geben deutlich mehr Fremdgene', () => {
    expect(waveDef(5).genes).toBeGreaterThan(3 * waveDef(4).genes);
  });
  it('Fremdgene verfallen beim Generationswechsel', () => {
    const s = newGame(0);
    s.run.fremdgene = D(500);
    s.run.biomass = D(1e7); s.run.maxBiomass = D(1e7);
    expect(doPrestige(s)).toBeGreaterThan(0);
    expect(s.run.fremdgene.toNumber()).toBe(0);
  });
  it('alter Spielstand: Proteasen werden entfernt und erstattet', () => {
    const s = newGame(0);
    s.run.proteins = D(100);
    const raw = JSON.parse(serialize(s));
    raw.version = 1;
    raw.run.enzymes.protease = true;
    raw.run.enzLvl.protease = 2;
    delete raw.run.fremdgene;
    const back = fromJSON(JSON.stringify(raw));
    expect('protease' in back.run.enzymes).toBe(false);
    expect('protease' in back.run.enzLvl).toBe(false);
    // 100 + 1200 (Bilden) + 1500 + 1500 × 2,3 (zwei Stufen)
    expect(back.run.proteins.toNumber()).toBeCloseTo(100 + 1200 + 1500 + 1500 * 2.3, 3);
    expect(back.run.fremdgene.toNumber()).toBe(0);
    tick(back, 0.1);
  });
  it('Nukleasen verdauen Beute nur zu Nukleotiden', () => {
    const s = newGame(0);
    s.run.enzymes.nuklease = true;
    s.run.loot = D(1000);
    tick(s, 1);
    expect(s.run.nucleotides.toNumber()).toBeGreaterThan(0);
    expect(s.run.amino.toNumber()).toBe(0);
  });
});

describe('v0.24.0: Kauf-Vorschau über Meilensteine (Feedback 140)', () => {
  it('Vorschau vor dem Kauf = tatsächlicher Bedarf nach dem Kauf (Ribosom Nr. 25, Polysomen)', () => {
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 30;
    s.run.structures.membran.count = 20;
    s.run.structures.ribosom.count = 24;
    s.run.amino = D(1e12);
    tick(s, 0.1);
    const before = s.live.atpDemand;
    const perUnit = s.live.structAtp.ribosom / 24;
    const im = impactOf(s, 'ribosom', 'struct', 1)!;
    expect(im.milestone).toBe(true);
    // Die alte lineare Hochrechnung (ein Stück mehr) läge weit darunter
    expect(im.atp).toBeGreaterThan(perUnit * 1.5);
    s.run.structures.ribosom.count = 25;
    tick(s, 0.1);
    expect(s.live.atpDemand).toBeCloseTo(before + im.atp, 6);
    expect(s.live.riboMax).toBeCloseTo(im.aminoNeed!, 6);
  });
  it('×10 über mehrere Meilensteine und Pfad-Stufen stimmen ebenfalls', () => {
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 45;
    s.run.structures.membran.count = 20;
    s.run.structures.ribosom.count = 5;
    s.run.amino = D(1e12);
    tick(s, 0.1);
    const before = s.live.atpDemand;
    const im = impactOf(s, 'zytoplasma', 'struct', 10)!;
    s.run.structures.zytoplasma.count = 55;
    tick(s, 0.1);
    expect(s.live.atpDemand).toBeCloseTo(before + im.atp, 6);
    const b2 = s.live.atpDemand;
    const ip = impactOf(s, 'zytoplasma', 'eff', 3)!;
    s.run.structures.zytoplasma.eff = (s.run.structures.zytoplasma.eff ?? 0) + 3;
    tick(s, 0.1);
    expect(s.live.atpDemand).toBeCloseTo(b2 + ip.atp, 6);
  });
});

describe('v0.24.0: Einstieg in den Kampf (Feedback 141, 142)', () => {
  it('eine Jägerzelle ohne Merkmale gewinnt Welle 1 (auch mit halbem ATP) und bezahlt danach ein Merkmal', async () => {
    const { battleForecast } = await import('../tick');
    const { quoteTrait } = await import('../actions');
    const s = newGame(0);
    s.run.creatures = 1;
    expect(battleForecast(s, 1, 1).win).toBe(true);
    expect(battleForecast(s, 1, 0.5).win).toBe(true);
    // echter Kampf
    s.settings.fighting = true;
    s.settings.autoAdvance = false;
    s.run.battle = { active: false, wave: 1, enemyHp: 0, enemyMaxHp: 1, squadHp: 0, squadMaxHp: 0, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
    const evs = [] as string[];
    for (let i = 0; i < 600 && !evs.length; i++) for (const e of tick(s, 0.1)) if (e.type === 'win' || e.type === 'loss') evs.push(e.type);
    expect(evs[0]).toBe('win');
    s.run.proteins = D(1e9);
    expect(quoteTrait(s, 'toxin').ok).toBe(true);
  });
  it('Stufe 2: die erste Jägerzelle gewinnt Welle 1 ebenfalls, auch ohne Gene', async () => {
    const { battleForecast } = await import('../tick');
    const { evolve, quoteTrait } = await import('../actions');
    const s = newGame(0);
    s.prestige.generation = 13;
    evolve(s);
    s.run.creatures = 1;
    expect(battleForecast(s, 1, 0.5).win).toBe(true);
    s.settings.fighting = true;
    s.settings.autoAdvance = false;
    s.run.battle = { active: false, wave: 1, enemyHp: 0, enemyMaxHp: 1, squadHp: 0, squadMaxHp: 0, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
    const evs = [] as string[];
    for (let i = 0; i < 600 && !evs.length; i++) for (const e of tick(s, 0.1)) if (e.type === 'win' || e.type === 'loss') evs.push(e.type);
    expect(evs[0]).toBe('win');
    s.run.proteins = D(1e15);
    expect(quoteTrait(s, 'toxin').genes!.lte(s.run.fremdgene)).toBe(true);
  });
  it('Vorhersage stimmt mit dem Kampf überein: Sieg genau dann, wenn die Zellen länger halten', async () => {
    const { battleForecast } = await import('../tick');
    for (const [n, cr] of [[2, 1], [2, 2], [6, 3], [6, 6]] as const) {
      const s = newGame(0);
      s.run.creatures = cr;
      s.settings.fighting = true;
      s.settings.autoAdvance = false;
      s.run.structures.zytoplasma.count = 0;
      s.run.battle = { active: false, wave: n, enemyHp: 0, enemyMaxHp: 1, squadHp: 0, squadMaxHp: 0, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
      const f = battleForecast(s, n, 1);
      const evs = [] as string[];
      for (let i = 0; i < 3000 && !evs.length; i++) for (const e of tick(s, 0.1)) if (e.type === 'win' || e.type === 'loss') evs.push(e.type);
      if (Math.abs(f.hold / f.kill - 1) > 0.05) expect(evs[0]).toBe(f.win ? 'win' : 'loss');
    }
  });
});

describe('v0.25.0', () => {
  it('alter Spielstand: Spezialpfad-Stufen werden entfernt und erstattet, Paraloge Gene bleiben', () => {
    const s = newGame(0);
    s.run.proteins = D(100);
    s.prestige.genes.paralog = 1;
    const raw = JSON.parse(serialize(s));
    raw.version = 2;
    raw.run.structures.zytoplasma.eff2 = 2;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.run.structures.zytoplasma.eff2).toBe(0);
    expect(back.run.proteins.toNumber()).toBeGreaterThan(100);
    expect(back.prestige.genes.paralog).toBe(1);
  });
  it('rpoS liegt hinter relA', () => {
    const s = ng(0);
    s.prestige.dna = D(1e9);
    expect(geneMissingParents(s, 'rpoS')).toEqual(['relA', 'trpL']);
  });
  it('Mitochondrium: Zellatmung wirkt sofort (veratmeter Anteil 30 statt 2 ATP je Glukose), ohne Gärungsfolgen', () => {
    const s = newGame(0);
    s.run.structures.zytoplasma.count = 10;
    s.run.structures.membran.count = 5;
    s.run.ferment = 'ethanol';
    tick(s, 1);
    expect(s.live.atpPerGlucose).toBe(2);
    s.prestige.genes.mito = 1;
    tick(s, 1);
    // v0.53.0: veratmet wird ein Anteil der Aufnahme (OXY.mitoShare), der Rest wird vergoren
    expect(s.live.atpPerGlucose).toBeCloseTo(OXY.mitoShare * 30 + (1 - OXY.mitoShare) * 2);
    expect(energyPath(s).damage).toBe(1);
    expect(energyPath(s).growth).toBeCloseTo(1.5);
  });
});

describe('v0.26.0: Stufe Eukaryot', () => {
  /** Proto-Eukaryot mit Mitochondrium, Sieg über das Alphaproteobakterium und genug DNA */
  const proto = async () => {
    const { evolve } = await import('../actions');
    const s = newGame(0);
    s.prestige.generation = 30;
    evolve(s);
    s.prestige.genes.mito = 1;
    s.prestige.alpha = true;
    s.prestige.dna = D(1e13);
    return s;
  };
  const euk = async () => {
    const s = await proto();
    expect(buyGene(s, 'eukaryot')).toBe(true);
    return s;
  };

  it('Übergang: Gen Aktomyosin macht dauerhaft zum Eukaryoten; DNA, Gene und Einstellungen bleiben, Vorräte fallen auf 0', async () => {
    const { geneOpen } = await import('../actions');
    const { stageOf } = await import('../tick');
    const s = await proto();
    s.prestige.genes.bacteriocin = 7;
    s.settings.buyAmount = 10;
    s.run.biomass = D(1e9);
    s.run.structures.zytoplasma.count = 40;
    expect(geneOpen(s, 'eukaryot')).toBe(true);
    const dna = s.prestige.dna;
    expect(buyGene(s, 'eukaryot')).toBe(true);
    expect(stageOf(s)).toBe(3);
    expect(s.prestige.dna.lt(dna)).toBe(true);
    expect(s.prestige.genes.bacteriocin).toBe(7);
    expect(s.prestige.genes.mito).toBe(1);
    expect(s.settings.buyAmount).toBe(10);
    expect(s.run.biomass.toNumber()).toBe(0);
    expect(s.run.structures.zytoplasma.count).toBe(0);
    // Stammbaum 3 ist offen, Zellverbund kommt erst
    expect(geneOpen(s, 'globine')).toBe(true);
    expect(geneOpen(s, 'csaA')).toBe(false);
    // Der nächste Generationswechsel bleibt in Stufe 3
    s.run.maxBiomass = D(1e12);
    s.run.biomass = D(1e12);
    prestige(s);
    expect(stageOf(s)).toBe(3);
  });

  it('neue Organellen erscheinen erst mit ihrem Gen; Plasmide gibt es nicht mehr', async () => {
    const { structureVisible } = await import('../actions');
    const s = await euk();
    s.run.structures.zytoplasma.count = 1;
    expect(structureVisible(s, 'globin')).toBe(false);
    expect(structureVisible(s, 'plasmid')).toBe(false);
    expect(structureVisible(s, 'golgi')).toBe(true);
    s.prestige.genes.globine = 1;
    expect(structureVisible(s, 'globin')).toBe(true);
  });

  it('alter Spielstand (Version 3) bekommt die neuen Felder', () => {
    const s = newGame(0);
    s.prestige.stage = 2;
    const raw = JSON.parse(serialize(s));
    raw.version = 3;
    delete raw.run.hydrolases;
    delete raw.run.phago;
    delete raw.run.hydro;
    delete raw.prestige.mimi;
    delete raw.prestige.genes.globine;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.prestige.stage).toBe(2);
    expect(back.run.hydrolases.toNumber()).toBe(0);
    expect(back.run.phago).toBe(0);
    expect(back.run.hydro.wachs).toBe(0);
    expect(back.prestige.mimi).toBe(false);
    expect(back.prestige.genes.globine).toBe(0);
  });

  it('v0.53.0: Atmung nur durch die Mitochondrien begrenzt, Globine heben ATP je Glukose', async () => {
    const s = await euk();
    s.run.structures.zytoplasma.count = 40;
    s.run.structures.membran.count = 40;
    s.run.structures.membran.eff = 30;
    s.run.meta.cristae = 0;
    tick(s, 1);
    // viel Aufnahme, wenig Kapazität: ein Teil wird nur vergoren
    expect(s.live.respired).toBeLessThan(s.live.sugarUptake);
    const uptake = s.live.sugarUptake, atp0 = s.live.respAtp;
    const before = s.live.respired;
    s.run.meta.cristae = 10;
    tick(s, 1);
    // v0.62.0 (Punkt 246): Cristae ändern die Kapazität nicht, sondern das ATP je Glukose; mehr Kapazität bringen Gene
    expect(s.live.respired / s.live.sugarUptake).toBeCloseTo(before / uptake);
    expect(s.live.respAtp).toBeCloseTo(atp0 * Math.pow(META_VAL.cristae, 10));
    s.prestige.genes.cox = 2;
    tick(s, 1);
    expect(s.live.respired / s.live.sugarUptake).toBeGreaterThan(before / uptake);
    const atp = s.live.respAtp;
    s.prestige.genes.globine = 1;
    s.run.structures.globin.count = 40;
    tick(s, 1);
    expect(s.live.globinMult).toBeGreaterThan(1);
    expect(s.live.respAtp).toBeGreaterThan(atp);
  });

  it('Phagozytose verschlingt kleine Gegner sofort, Bosse nie', async () => {
    const { engulfs, squadStrength, waveStrengthFor } = await import('../tick');
    const { wave } = await import('../data');
    const s = await euk();
    s.prestige.genes.arp23 = 1;
    s.run.creatures = 20000; // v0.66.0: Gegner der Stufe 3 sind deutlich stärker
    // Welle 2: Pseudomonaden (klein); Welle 3: Mykobakterien (mittel); Welle 5: Boss
    expect(wave(2, 3).size).toBe(1);
    expect(wave(3, 3).size).toBe(2);
    expect(engulfs(s, 2)).toBe(false); // ohne Upgrade
    s.run.phago = 1;
    expect(squadStrength(s)).toBeGreaterThan(0.6 * waveStrengthFor(s, 2));
    expect(engulfs(s, 2)).toBe(true);
    expect(engulfs(s, 3)).toBe(false); // mittelgroß: erst mit großer Nahrungsvakuole
    s.run.hydro.gross = 1;
    expect(engulfs(s, 3, 1e30)).toBe(true);
    expect(engulfs(s, 5, 1e30)).toBe(false); // Boss
    // echter Kampf: sofortiger Sieg mit Markierung
    s.settings.fighting = true;
    s.settings.autoAdvance = false;
    s.run.battle = { active: false, wave: 2, enemyHp: 0, enemyMaxHp: 1, squadHp: 0, squadMaxHp: 0, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
    let won: { engulfed?: boolean } | undefined;
    for (let i = 0; i < 50 && !won; i++) for (const e of tick(s, 0.1)) if (e.type === 'win') won = e;
    expect(won?.engulfed).toBe(true);
  });
});

describe('v0.27.0: β-Oxidation entfällt, TOM/TIM-Komplex (Feedback 149)', () => {
  it('alter Spielstand (Version 4): Carnitin-Shuttle wird TOM/TIM, β-Oxidation wird erstattet', () => {
    const s = newGame(0);
    s.run.proteins = D(100);
    const raw = JSON.parse(serialize(s));
    raw.version = 4;
    raw.prestige.genes.carnitin = 3;
    delete raw.prestige.genes.tomtim;
    raw.run.meta.betaox = 4;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.prestige.genes.tomtim).toBe(3);
    expect((back.prestige.genes as Record<string, number>).carnitin).toBeUndefined();
    expect((back.run.meta as Record<string, number>).betaox).toBeUndefined();
    expect(back.run.proteins.toNumber()).toBeGreaterThan(100);
  });
  it('TOM/TIM-Komplex hebt die Kapazität der Zellatmung um ×1,2 je Stufe', async () => {
    const { mitoCapacity } = await import('../tick');
    const s = newGame(0);
    s.prestige.genes.mito = 1;
    s.run.structures.zytoplasma.count = 10;
    const before = mitoCapacity(s);
    expect(before).toBeGreaterThan(0);
    s.prestige.genes.tomtim = 2;
    expect(mitoCapacity(s)).toBeCloseTo(before * 1.44);
  });
});

describe('v0.28.0: Fremdgene knapper (Feedback 152)', () => {
  const winOnce = (wave: number, highest: number) => {
    const s = newGame(0);
    s.run.creatures = 1;
    s.run.highestWave = highest;
    s.settings.fighting = true;
    s.settings.autoAdvance = false;
    s.run.battle = { active: true, wave, enemyHp: 1e-9, enemyMaxHp: 1, squadHp: 1, squadMaxHp: 1, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } };
    tick(s, 0.1);
    return s.run.fremdgene.toNumber();
  };
  it('Erstsieg-Bonus gilt nur für Welle 1, nicht für jede neue Höchstwelle', async () => {
    const { FREMD } = await import('../data');
    const { waveGenes } = await import('../tick');
    const s = newGame(0);
    expect(winOnce(1, 0)).toBeCloseTo(waveGenes(s, 1) * FREMD.first, 0); // über der Schwelle beginnt der Abbau (v0.29.0)
    expect(winOnce(1, 1)).toBeCloseTo(waveGenes(s, 1));
    // Neue Höchstwelle 3: nur der normale Ertrag
    expect(winOnce(3, 2)).toBeCloseTo(waveGenes(s, 3));
  });
});

describe('v0.29.0: Restriktionsenzyme (Feedback 153)', () => {
  it('Vorrat über der Schwelle zerfällt mit Halbwertszeit 1 min, darunter bleibt er', async () => {
    const { fremdCap } = await import('../tick');
    const s = newGame(0);
    s.run.creatures = 1;
    s.settings.fighting = false;
    const cap = fremdCap(s);
    // Schwelle: je eine Stufe aller vier Merkmale (4 × 14), mindestens 3 × billigster Preis
    expect(cap).toBe(4 * 14);
    s.run.fremdgene = D(cap + 1000);
    tick(s, 60);
    expect(s.run.fremdgene.toNumber()).toBeCloseTo(cap + 500, 0);
    expect(s.live.fremdDecay).toBeGreaterThan(0);
    s.run.fremdgene = D(cap - 10);
    tick(s, 600);
    expect(s.run.fremdgene.toNumber()).toBeCloseTo(cap - 10, 6);
  });
  it('„Alle +1“ bei den Merkmalen bleibt bezahlbar: Schwelle deckt alle nächsten Preise', async () => {
    const { fremdCap } = await import('../tick');
    const { bulkPlan } = await import('../actions');
    const s = newGame(0);
    s.prestige.generation = 5;
    s.run.creatures = 3;
    s.run.traits = { geissel: 12, zellwand: 9, toxin: 15, kapsel: 10 } as typeof s.run.traits;
    s.run.fremdgene = D(fremdCap(s));
    s.run.proteins = D(1e30);
    expect(bulkPlan(s, 'trait').ok).toBe(true);
  });
  it('ohne Jägerzellen kein Abbau', () => {
    const s = newGame(0);
    s.run.fremdgene = D(1e6);
    tick(s, 3600);
    expect(s.run.fremdgene.toNumber()).toBe(1e6);
  });
});

describe('v0.30.0: Schalter, phaC, Generations-Tore (Feedback 154–156)', () => {
  it('Restriktionsenzyme aus: kein Abbau', () => {
    const s = newGame(0);
    s.run.creatures = 1;
    s.settings.fighting = false;
    s.settings.restriction = false;
    s.run.fremdgene = D(1e6);
    tick(s, 600);
    expect(s.run.fremdgene.toNumber()).toBe(1e6);
    s.settings.restriction = true;
    tick(s, 600);
    expect(s.run.fremdgene.toNumber()).toBeLessThan(1e6);
  });
  it('alter Spielstand: Schalter steht auf an', () => {
    const raw = JSON.parse(serialize(newGame(0)));
    raw.version = 5;
    delete raw.settings.restriction;
    expect(fromJSON(JSON.stringify(raw)).settings.restriction).toBe(true);
  });
  it('alter Spielstand (Version 5): phaC wird mit DNA erstattet und entfernt', () => {
    const s = newGame(0);
    s.prestige.dna = D(100);
    const raw = JSON.parse(serialize(s));
    raw.version = 5;
    raw.prestige.genes.phaC = 2;
    const back = fromJSON(JSON.stringify(raw));
    expect((back.prestige.genes as Record<string, number>).phaC).toBeUndefined();
    expect(back.prestige.dna.toNumber()).toBe(100 + 15 + 45);
  });
  it('spo0A hängt an trpL', async () => {
    const { geneMissingParents } = await import('../actions');
    expect(geneMissingParents(newGame(0), 'spo0A')).toEqual(['trpL']);
  });
  it('Generations-Tore: relA erst ab Generation 3, rpoS ab 4, groEL und Paraloge Gene ab 5', async () => {
    const { geneOpen, gateMissing } = await import('../actions');
    const { GENE } = await import('../data');
    const s = newGame(0);
    s.prestige.dna = D(1e6);
    s.prestige.genes.ptsHI = 1;
    s.prestige.genes.rpl = 1;
    s.prestige.genes.dnaQ = 1;
    s.prestige.generation = 2;
    expect(geneOpen(s, 'relA')).toBe(false);
    expect(gateMissing(s, GENE.relA.gate)).toBe('ab Generation 3');
    expect(buyGene(s, 'relA')).toBe(false);
    s.prestige.generation = 3;
    expect(buyGene(s, 'relA')).toBe(true);
    s.prestige.genes.trpL = 1;
    expect(geneOpen(s, 'rpoS')).toBe(false);
    s.prestige.generation = 4;
    expect(geneOpen(s, 'rpoS')).toBe(true);
    expect(geneOpen(s, 'groEL')).toBe(false);
    expect(geneOpen(s, 'paralog')).toBe(false);
    s.prestige.generation = 5;
    expect(geneOpen(s, 'groEL')).toBe(true);
    expect(geneOpen(s, 'paralog')).toBe(true);
  });
  it('Stufe 3: Generationen zählen ab dem Übergang, die Gene haben keine Tore mehr (v0.66.0); Gene früherer Stufen sind nie gesperrt', async () => {
    const { geneOpen, evolve, evolve3, stageGeneration } = await import('../actions');
    const s = newGame(0);
    s.prestige.generation = 30;
    evolve(s);
    s.prestige.generation = 40;
    evolve3(s);
    expect(stageGeneration(s)).toBe(1);
    s.prestige.genes.ptsHI = 1;
    expect(geneOpen(s, 'relA')).toBe(true);
    s.prestige.genes.globine = 1;
    s.prestige.genes.cox = 1;
    expect(geneOpen(s, 'vatpase')).toBe(true);
    s.prestige.generation = 44;
    expect(stageGeneration(s)).toBe(5);
    expect(geneOpen(s, 'vatpase')).toBe(true);
  });
  it('alter Spielstand in Stufe 3 ohne Stufenbeginn: Tore sind offen, gekaufte Gene bleiben', () => {
    const s = newGame(0);
    s.prestige.stage = 3;
    s.prestige.generation = 40;
    s.prestige.genes.relA = 1;
    const raw = JSON.parse(serialize(s));
    raw.version = 5;
    delete raw.prestige.stageStart;
    const back = fromJSON(JSON.stringify(raw));
    expect(back.prestige.stageStart).toBe(1);
    expect(back.prestige.genes.relA).toBe(1);
  });
});

describe('v0.31.0: Zellbild (Feedback 159)', () => {
  it('zählt erreichte Meilensteine für die Bild-Elemente', async () => {
    const { milestonesReached } = await import('../actions');
    expect(milestonesReached('ribosom', 0)).toBe(0);
    expect(milestonesReached('ribosom', 10)).toBe(1);
    expect(milestonesReached('zytoplasma', 300)).toBeGreaterThanOrEqual(7);
  });
});

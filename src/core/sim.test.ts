// Balancing-Simulation: ein einfacher Bot spielt eine Generation durch und protokolliert Meilensteine.
// Ausführen mit: npm run sim
import { it, expect } from 'vitest';
import { newGame, type GameState } from './state';
import { tick } from './tick';
import {
  quoteStructure, buyStructure, quoteEff, buyEff, buyEnzyme, enzymeAvailable,
  quoteCreature, buyCreature, quoteTrait, buyTrait, dnaGain, prestige, buyGene, geneCost,
  structureVisible, structureUnlocked, unlockStructure, combatUnlocked, tap,
} from './actions';
import { STRUCTURES, ENZYMES, TRAITS, GENES, type StructureId } from './data';
import { fmtMass, fmtTime } from './num';

function bot(s: GameState) {
  const r = s.run;
  const L = s.live;
  for (const e of ENZYMES) if (enzymeAvailable(s, e.id)) buyEnzyme(s, e.id);

  // Biomasse: Engpass zuerst
  const want: StructureId[] = [];
  const short = L.atpSupply < L.atpDemand * 1.05;
  if (short) want.push(L.envSupply <= L.transportCap ? 'geissel' : 'membran');
  if (r.structures.ribosom.count < r.structures.zytoplasma.count / 3) want.push('ribosom');
  want.push('zytoplasma');
  for (const id of ['plasmid', 'nukleoid'] as StructureId[]) {
    const q = quoteStructure(s, id);
    if (structureUnlocked(s, id) && q.cost.lt(r.biomass.mul(0.25))) want.unshift(id);
  }
  // Freischalten, sobald es höchstens ein Drittel der Biomasse kostet
  for (const d of STRUCTURES) {
    if (structureVisible(s, d.id) && !structureUnlocked(s, d.id) && r.biomass.mul(0.34).gte(d.unlockCost)) unlockStructure(s, d.id);
  }
  for (const id of want) {
    if (!structureUnlocked(s, id)) continue;
    if (buyStructure(s, id)) break;
    if (short) break; // auf den Engpass sparen
  }
  const qc = quoteCreature(s);
  if (combatUnlocked(s) && qc.cost.lt(r.biomass.mul(0.3))) buyCreature(s);

  // Proteine: billigstes Effizienz-Level oder Merkmal (Enzyme haben Vorrang, wenn bald erreichbar)
  const opts: { cost: number; buy: () => boolean }[] = [];
  for (const d of STRUCTURES) {
    const q = quoteEff(s, d.id);
    if (q && r.structures[d.id].count > 0) opts.push({ cost: q.cost.toNumber(), buy: () => buyEff(s, d.id) });
  }
  if (r.creatures > 0) for (const t of TRAITS) {
    if (r.traits[t.id] === 0 && !r.equipped.includes(t.id) && r.equipped.length >= 2) continue;
    opts.push({ cost: quoteTrait(s, t.id).cost.toNumber() * 0.8, buy: () => buyTrait(s, t.id) });
  }
  const pendingEnz = ENZYMES.find((e) => !r.enzymes[e.id] && enzymeAvailable(s, e.id));
  if (!pendingEnz) {
    opts.sort((a, b) => a.cost - b.cost);
    opts[0]?.buy();
  }
}

function playGeneration(s: GameState, maxSec: number, log: string[], label: string) {
  const marks = new Map<string, number>();
  const mark = (k: string, cond: boolean) => { if (cond && !marks.has(k)) marks.set(k, s.run.time); };
  const dt = 0.5;
  let lastDna = 0;
  let stall = 0;
  while (s.run.time < maxSec) {
    for (let i = 0; i < 2; i++) tick(s, dt);
    // Am Anfang tippt der Bot gemütlich (etwa 1,5 Tipps pro Sekunde)
    if (s.run.structures.zytoplasma.count === 0) { tap(s); if (Math.round(s.run.time) % 2 === 0) tap(s); }
    // In der ersten halben Stunde spielt der Bot aktiv mit (1 Tipp pro Sekunde)
    else if (s.run.time < 1800) tap(s);
    bot(s);
    const r = s.run;
    mark('1. Zytoplasma', r.structures.zytoplasma.count > 0);
    mark('Ribosomen', r.structures.ribosom.count > 0);
    mark('1 ng', r.maxBiomass.gte(1e3));
    mark('1 µg', r.maxBiomass.gte(1e6));
    mark('1 mg', r.maxBiomass.gte(1e9));
    mark('Amylase', r.enzymes.amylase);
    mark('1. Jägerzelle', r.creatures > 0);
    mark('Welle 1', r.highestWave >= 1);
    mark('Welle 5', r.highestWave >= 5);
    mark('Welle 10', r.highestWave >= 10);
    mark('Welle 15', r.highestWave >= 15);
    mark('Welle 20', r.highestWave >= 20);
    mark('Prestige möglich', dnaGain(s) > 0);
    // Abbruch, wenn DNA-Zuwachs stagniert (Bot würde wechseln)
    if (Math.floor(r.time) % 600 === 0) {
      const g = dnaGain(s);
      if (g > 0 && g < lastDna * 1.1) stall++;
      else stall = 0;
      lastDna = g;
      if (stall >= 3) break;
    }
  }
  log.push(`--- ${label} (Genom ${s.prestige.genome.toNumber()} kbp) ---`);
  for (const [k, t] of marks) log.push(`  ${k.padEnd(18)} nach ${fmtTime(t)}`);
  const r = s.run;
  log.push(`  Ende nach ${fmtTime(r.time)}: max ${fmtMass(r.maxBiomass)}, Welle ${r.highestWave}, ` +
    `Zyto ${r.structures.zytoplasma.count}, Mem ${r.structures.membran.count}, Ribo ${r.structures.ribosom.count}, ` +
    `Geißel ${r.structures.geissel.count}, Plasm ${r.structures.plasmid.count}, Nuk ${r.structures.nukleoid.count}, ` +
    `Jäger ${r.creatures}, Nukleotide ${r.nucleotides.toNumber().toFixed(0)} → DNA ${dnaGain(s)}`);
}

it('Balancing: drei Generationen', () => {
  const s = newGame(0);
  const log: string[] = [];
  for (let g = 1; g <= 3; g++) {
    playGeneration(s, 6 * 3600, log, `Generation ${g}`);
    const gain = prestige(s);
    expect(gain).toBeGreaterThan(0);
    // Gene kaufen: billigstes zuerst
    for (let k = 0; k < 50; k++) {
      const c = GENES.filter((x) => s.prestige.genes[x.id] < x.max).sort((a, b) => geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
      if (!c || !buyGene(s, c.id)) break;
    }
    log.push(`  Gene: ${JSON.stringify(s.prestige.genes)}`);
  }
  console.log(log.join('\n'));
}, 120_000);

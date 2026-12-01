// Balancing-Simulation: ein Bot spielt mehrere Generationen und misst die Balancing-Ziele
// aus GAME_DESIGN.md (Kauf-Abstände, Abstände zwischen neuen Dingen, Generationsdauer).
// Ausführen mit: npm run sim
import { it, expect } from 'vitest';
import { newGame, type GameState } from './state';
import { tick } from './tick';
import { dnaBreakdown } from './actions';
import { genomeMult, globalMult } from './tick';
import {
  quoteStructure, buyStructure, quoteEff, buyEff, buyEnzyme, enzymeAvailable,
  quoteCreature, buyCreature, quoteTrait, buyTrait, dnaGain, prestige, canPrestige, buyGene, geneCost,
  structureVisible, structureUnlocked, unlockStructure, combatUnlocked, tap,
  quoteDnaBoost, buyDnaBoost, quotePath, buyPath, pathUnlocked, canSpecialize, specialize,
  pathGate, quoteEnzymeLevel, buyEnzymeLevel, enzymeLevelGate, quoteMeta, buyMeta, gateMissing, chooseFerment, fermentAvailable,
  geneMissingParents, upgradeRes,
} from './actions';
import { STRUCTURES, ENZYMES, TRAITS, GENES, METAS, META, type StructureId } from './data';
import { fmtMass, fmtTime } from './num';

interface Tracker {
  /** ATP-Deckung (Angebot/Bedarf) je Bot-Zug in der aktiven Phase */
  cover: number[];
  /** Aminosäure-Deckung (Bildung / Bedarf der Ribosomen) */
  amino: number[];
  /** Merkmal-Stufen bei der ersten Jägerzelle */
  traitsAtFirst?: number;
  buys: number[]; // Zeitpunkte von Käufen
  news: { t: number; what: string }[]; // Zeitpunkte von „etwas Neuem“
}

/** Ein Bot-Zug. Gibt zurück, wie viele Käufe er gemacht hat. */
function bot(s: GameState, tr: Tracker): void {
  const r = s.run;
  const L = s.live;
  const t = r.time;
  const buy = (ok: boolean) => { if (ok) tr.buys.push(t); return ok; };
  const news = (what: string) => tr.news.push({ t, what });

  for (const e of ENZYMES) if (enzymeAvailable(s, e.id) && !r.enzymes[e.id] && buy(buyEnzyme(s, e.id))) news(e.name);

  // Freischalten, sobald es höchstens ein Drittel der Biomasse kostet
  for (const d of STRUCTURES) {
    if (structureVisible(s, d.id) && !structureUnlocked(s, d.id) && r.biomass.mul(0.34).gte(d.unlockCost) && buy(unlockStructure(s, d.id))) news(d.name);
  }

  // Biomasse: Engpass zuerst
  for (let k = 0; k < 20; k++) {
    const want: StructureId[] = [];
    const short = L.atpSupply < L.atpDemand * 0.95;
    if (short) want.push(L.envSupply <= L.transportCap ? 'geissel' : 'membran');
    if (r.structures.ribosom.count < r.structures.zytoplasma.count / 3) want.push('ribosom');
    if (r.enzymeEra && r.structures.chaperon.count < r.structures.zytoplasma.count / 6) want.push('chaperon');
    want.push('zytoplasma');
    for (const id of ['plasmid', 'nukleoid'] as StructureId[]) {
      if (structureUnlocked(s, id) && quoteStructure(s, id).cost.lt(r.biomass.mul(0.25))) want.unshift(id);
    }
    let bought = false;
    for (const id of want) {
      if (!structureUnlocked(s, id)) continue;
      if (buy(buyStructure(s, id))) { bought = true; break; }
      if (short) break; // auf den Engpass sparen
    }
    if (!bought) break;
  }
  const qc = quoteCreature(s);
  if (combatUnlocked(s) && qc.cost.lt(r.biomass.mul(0.3))) {
    const first = r.creatures === 0;
    if (buy(buyCreature(s)) && first) news('Jägerzelle');
  }

  // Proteine: billigstes Effizienz-Level, Merkmal oder Polymerase (Enzyme haben Vorrang)
  const pendingEnz = ENZYMES.find((e) => !r.enzymes[e.id] && enzymeAvailable(s, e.id));
  for (let k = 0; k < 10 && !pendingEnz; k++) {
    const opts: { cost: number; buy: () => boolean; what?: string; res?: 'protein' | 'enzym' }[] = [];
    for (const d of STRUCTURES) {
      const q = quoteEff(s, d.id);
      if (q && r.structures[d.id].count > 0 && !pathGate(s, d.id, 'eff')) opts.push({ cost: q.cost.toNumber(), buy: () => buyEff(s, d.id) });
    }
    // Aminosäure-Synthese, wenn die Ribosomen auf Aminosäuren warten
    // Sparsamkeit und Spezial (per Gen freigeschaltet)
    for (const d of STRUCTURES) {
      if (r.structures[d.id].count === 0) continue;
      for (const p of ['eco', 'special'] as const) {
        if (!pathUnlocked(s, d.id, p)) continue;
        const q = quotePath(s, d.id, p);
        if (q && q.n > 0) opts.push({ res: upgradeRes(s), cost: q.cost.toNumber() * (p === 'special' && d.id === 'zytoplasma' && L.riboLimit === 'amino' ? 0.7 : 1.2), buy: () => buyPath(s, d.id, p) });
      }
    }
    if (r.creatures > 0) for (const tr2 of TRAITS) {
      opts.push({ cost: quoteTrait(s, tr2.id).cost.toNumber() * 0.8, buy: () => buyTrait(s, tr2.id), what: r.traits[tr2.id] === 0 ? tr2.name : undefined });
    }
    if (dnaGain(s) > 0) opts.push({ cost: quoteDnaBoost(s, 'polymerase').cost.toNumber() * 1.5, buy: () => buyDnaBoost(s, 'polymerase') });
    // Enzym-Stufen und Stoffwechsel-Upgrades
    for (const e of ENZYMES) {
      const q = quoteEnzymeLevel(s, e.id);
      if (q && !enzymeLevelGate(s, e.id)) opts.push({ res: upgradeRes(s), cost: q.cost.toNumber() * 1.3, buy: () => buyEnzymeLevel(s, e.id), what: r.enzLvl[e.id] === 0 ? `${e.name} Stufe 2` : undefined });
    }
    for (const m of METAS) {
      if (gateMissing(s, META[m.id].gate)) continue;
      const q = quoteMeta(s, m.id);
      if (q.n > 0) opts.push({ res: upgradeRes(s), cost: q.cost.toNumber() * (m.id === 'aaTransport' && L.riboLimit === 'amino' ? 0.8 : 1.5), buy: () => buyMeta(s, m.id), what: r.meta[m.id] === 0 ? m.name : undefined });
    }
    opts.sort((a, b) => a.cost - b.cost);
    // Je Kasse (Proteine, Enzyme) wie bisher: die billigste Option kaufen, sonst darauf sparen
    let o: (typeof opts)[number] | undefined;
    for (const kasse of ['protein', 'enzym'] as const) {
      const c = opts.find((x) => (x.res ?? 'protein') === kasse);
      if (c && c.buy()) { o = c; break; }
    }
    if (!o) break;
    buy(true);
    if (o.what) news(o.what.includes('Stufe') || METAS.some((m) => m.name === o.what) ? o.what : `Merkmal ${o.what}`);
  }
  while (buy(buyDnaBoost(s, 'replikation')));
  // Gärungsweg: gemischte Säuregärung bei ATP-Mangel, sonst Milchsäure (schnellere Aufnahme)
  if (fermentAvailable(s)) {
    const want = L.atpSupply < L.atpDemand ? (L.envSupply <= L.transportCap ? 'gemischt' : 'milch') : r.creatures > 0 ? 'ethanol' : 'milch';
    if (r.ferment !== want) { if (r.ferment === 'keine') news('Gärungsweg'); chooseFerment(s, want); }
  }
  if (t < 2 * 3600 && L.atpDemand > 0) tr.cover.push(L.atpSupply / L.atpDemand);
  if (t < 2 * 3600 && L.riboMax > 0) tr.amino.push((L.aminoProd + L.aminoFromLoot + L.aminoImport) / L.riboMax);
  if (r.creatures > 0 && tr.traitsAtFirst === undefined) tr.traitsAtFirst = Object.values(r.traits).reduce((a, b) => a + b, 0);
  // Spezialisierung, sobald möglich und höchstens die halbe Biomasse kostet
  for (const d of STRUCTURES) {
    if (d.spec && canSpecialize(s, d.id).ok && r.biomass.mul(0.5).gte(d.spec.biomass) && buy(specialize(s, d.id))) news(d.spec.name);
  }
  // Zusätzliche Käufe zählen nur einmal pro Zug (ein „Kaufmoment“)
  const last = tr.buys.length;
  if (last > 1) {
    const now = tr.buys.filter((x) => x === t).length;
    if (now > 1) tr.buys.splice(last - now + 1, now - 1);
  }
}

interface GenResult {
  seconds: number;
  dna: number;
  log: string[];
}

/**
 * Spielt eine Generation. Aktive Phase: in den ersten 2 Stunden handelt der Bot jede Sekunde
 * (in der ersten halben Stunde tippt er dazu 1× pro Sekunde). Danach schaut er nur alle 30 Minuten rein.
 * Er wechselt die Generation, wenn die DNA pro Stunde nicht mehr steigt.
 */
function playGeneration(s: GameState, label: string): GenResult {
  const tr: Tracker = { buys: [], news: [], cover: [], amino: [] };
  const marks = new Map<string, number>();
  const mark = (k: string, cond: boolean) => { if (cond && !marks.has(k)) marks.set(k, s.run.time); };
  const snaps = new Map<number, number>();
  let checkT = 0;
  let checkGain = 0;
  let lastWave = 0;
  const maxSec = 12 * 3600;
  while (s.run.time < maxSec) {
    const active = s.run.time < 2 * 3600;
    const step = active ? 1 : 1800;
    // Grobe Schritte außerhalb der aktiven Phase (wie Offline-Fortschritt)
    const dt = active ? 0.5 : 2;
    for (let i = 0; i < step / dt; i++) tick(s, dt);
    if (s.run.structures.zytoplasma.count === 0) { tap(s); if (Math.round(s.run.time) % 2 === 0) tap(s); }
    else if (s.run.time < 1800) tap(s);
    bot(s, tr);
    const r = s.run;
    if (r.highestWave > lastWave) { tr.news.push({ t: r.time, what: `Welle ${r.highestWave}` }); lastWave = r.highestWave; }
    mark('1. Zytoplasma', r.structures.zytoplasma.count > 0);
    mark('Ribosomen', r.structures.ribosom.count > 0);
    mark('Amylase', r.enzymes.amylase);
    mark('1. Jägerzelle', r.creatures > 0);
    mark('Welle 1', r.highestWave >= 1);
    mark('Welle 10', r.highestWave >= 10);
    mark('1. Chaperon', r.structures.chaperon.count > 0);
    mark('Wechsel möglich', dnaGain(s) > 0);
    for (const h of [1, 2, 3]) if (Math.abs(r.time - h * 3600) < 1 && !snaps.has(h)) snaps.set(h, dnaGain(s));
    // Wechsel, wenn die DNA-Ausbeute in 30 Minuten um weniger als 40 % gestiegen ist
    if (r.time - checkT >= 1800) {
      const g = dnaGain(s);
      if (g > 0 && checkGain > 0 && g < checkGain * 1.4) break;
      checkT = r.time;
      checkGain = g;
    }
  }

  // Auswertung der Balancing-Ziele (nur die aktive Phase der ersten 2 h)
  const active = (x: number) => x <= 2 * 3600;
  const gaps = (ts: number[]) => ts.slice(1).map((x, i) => x - ts[i]);
  const startBuy = marks.get('1. Zytoplasma') ?? 0;
  const buyTimes = [...new Set(tr.buys)].filter((x) => active(x) && x >= startBuy).sort((a, b) => a - b);
  const buyGaps = gaps(buyTimes);
  const newsTimes = [...new Set(tr.news.map((n) => Math.round(n.t)))].filter(active).sort((a, b) => a - b);
  const newsGaps = gaps(newsTimes);
  const max = (a: number[]) => (a.length ? Math.max(...a) : 0);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const longBuyGaps = buyGaps.filter((x) => x > 300).length;

  const r = s.run;
  const log: string[] = [];
  log.push(`--- ${label} (Genom ${s.prestige.genome.toNumber()} kbp) ---`);
  log.push('  ' + [...marks].map(([k, t]) => `${k} ${fmtTime(t)}`).join(' · '));
  log.push(`  DNA-Ausbeute bei Wechsel nach 1 h / 2 h / 3 h: ${[1, 2, 3].map((h) => snaps.get(h) ?? '–').join(' / ')}`);
  log.push(`  Käufe (aktive Phase): ${buyTimes.length}, Abstand Ø ${fmtTime(avg(buyGaps))}, max ${fmtTime(max(buyGaps))}, Lücken > 5 min: ${longBuyGaps}`);
  log.push(`  Neues (aktive Phase): ${newsTimes.length}×, Abstand Ø ${fmtTime(avg(newsGaps))}, max ${fmtTime(max(newsGaps))}`);
  const cv = [...tr.cover].sort((a, b) => a - b);
  const pct = (f: (x: number) => boolean) => Math.round((100 * cv.filter(f).length) / Math.max(1, cv.length));
  const Lv = s.live;
  log.push(`  DNA-Faktoren: ${dnaBreakdown(s).factors.map((f) => `${f.label} ${f.value.toFixed(2)}`).join(' · ')} · Genom ×${genomeMult(s).toFixed(1)} · global ×${globalMult(s).toFixed(1)}`);
  log.push(`  ATP-Diagnose: Kapazität ${Math.round(Lv.transportCap)} · Angebot ${Math.round(Lv.envSupply)} Glukose/s · Bedarf ${JSON.stringify(Object.fromEntries(Object.entries(Lv.sinkDemand).map(([k, v]) => [k, Math.round(v)])))} · Membran-Ertrag ${r.structures.membran.eff} · Zyto-Ertrag ${r.structures.zytoplasma.eff} · Sparsamkeit ${r.structures.zytoplasma.eco}`);
  const am = [...tr.amino].sort((a, b) => a - b);
  log.push(`  Aminosäure-Deckung der Ribosomen: Median ${Math.round(100 * (am[Math.floor(am.length / 2)] ?? 0))} %, schlechteste 10 % ${Math.round(100 * (am[Math.floor(am.length / 10)] ?? 0))} %, am Ende ${Math.round((100 * (s.live.aminoProd + s.live.aminoFromLoot + s.live.aminoImport)) / Math.max(1e-9, s.live.riboMax))} % (Bildung ${Math.round(s.live.aminoProd)} · Beute ${Math.round(s.live.aminoFromLoot)} · Transport ${Math.round(s.live.aminoImport)} · Bedarf ${Math.round(s.live.riboMax)}/s · Zyto-Spezial ${s.run.structures.zytoplasma.eff2} · Proteasen ${s.run.enzLvl.protease}) · Merkmal-Stufen bei 1. Jägerzelle: ${tr.traitsAtFirst ?? '–'}`);
  log.push(`  ATP-Deckung (aktive Phase): Median ${Math.round(100 * (cv[Math.floor(cv.length / 2)] ?? 0))} %, unter 80 %: ${pct((x) => x < 0.8)} %, 80–150 %: ${pct((x) => x >= 0.8 && x <= 1.5)} %, über 150 %: ${pct((x) => x > 1.5)} %; am Ende ${Math.round((100 * s.live.atpSupply) / Math.max(1e-9, s.live.atpDemand))} %`);
  log.push(`  Wechsel nach ${fmtTime(r.time)}: max ${fmtMass(r.maxBiomass)}, Welle ${r.highestWave}, ` +
    `Zyto ${r.structures.zytoplasma.count}, Mem ${r.structures.membran.count}, Ribo ${r.structures.ribosom.count}, ` +
    `Geißel ${r.structures.geissel.count}, Plasm ${r.structures.plasmid.count}, Nuk ${r.structures.nukleoid.count}, ` +
    `Jäger ${r.creatures}, Spez ${STRUCTURES.filter((d) => r.structures[d.id].spec).map((d) => d.id).join('/') || '–'}, Merkmale ${JSON.stringify(r.traits)}, Polymerase ${r.dnaBoost.polymerase}, Replikation ${r.dnaBoost.replikation}, Enzymstufen ${JSON.stringify(r.enzLvl)}, Stoffwechsel ${JSON.stringify(r.meta)}, Gärung ${r.ferment}, Chaperone ${r.structures.chaperon.count}, Enzyme ${Math.round(r.enzStock.toNumber())} (+${Math.round(s.live.enzymeRate)}/s) → DNA ${dnaGain(s)}`);
  if (label.endsWith(' 1')) log.push('  Neues: ' + tr.news.filter((n) => active(n.t)).map((n) => `${fmtTime(n.t)} ${n.what}`).join(', '));
  return { seconds: r.time, dna: dnaGain(s), log };
}

it('Balancing: fünf Generationen', () => {
  const s = newGame(0);
  const log: string[] = [];
  let total = 0;
  for (let g = 1; g <= 5; g++) {
    const res = playGeneration(s, `Generation ${g}`);
    total += res.seconds;
    log.push(...res.log);
    // Schwelle muss im Moment des Wechsels vorhanden sein: ggf. ohne Kaufen warten
    let wait = 0;
    while (!canPrestige(s) && wait < 3 * 3600) { tick(s, 2); wait += 2; }
    if (wait > 0) log.push(`  Gewartet auf Wechsel-Schwelle: ${fmtTime(wait)}`);
    const gain = prestige(s);
    expect(gain).toBeGreaterThan(0);
    // Gene kaufen: billigstes zuerst
    for (let k = 0; k < 50; k++) {
      // Neue Knoten zuerst (Spieler schalten gern Neues frei), sonst das billigste
      const c = GENES.filter((x) => s.prestige.genes[x.id] < x.max && !x.soon && geneMissingParents(s, x.id).length === 0).sort((a, b) => (s.prestige.genes[a.id] > 0 ? 1 : 0) - (s.prestige.genes[b.id] > 0 ? 1 : 0) || geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
      if (!c || !buyGene(s, c.id)) break;
    }
    log.push(`  Gene: ${JSON.stringify(s.prestige.genes)} · Spielzeit gesamt ${fmtTime(total)}`);
  }
  console.log(log.join('\n'));
}, 300_000);

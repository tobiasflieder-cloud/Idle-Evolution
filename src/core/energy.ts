// Punkt 236 (v0.58.0): Energie-Empfehlung rechnen statt raten.
// Für jeden möglichen nächsten Energie-Kauf wird der Kauf auf einer Kopie des Zustands ausprobiert und das ATP-Angebot
// mit `energyBudget` neu gerechnet. Verglichen wird der Zuwachs je Kosten; Kosten in verschiedenen Währungen werden
// in „Sekunden Einkommen“ umgerechnet, damit sie vergleichbar sind: Kosten ÷ (Rate + Vorrat ÷ 10 min). Der Vorrat zählt
// wie zehn Minuten Einkommen, sonst wirkt eine Währung mit vollem Lager, aber ohne laufende Bildung, unbezahlbar.
import type { GameState } from './state';
import type { Num } from './num';
import { colonyOpen, energyBudget, hasMito, stageOf } from './tick';
import { countBonus } from './counts';
import { labMult, synthMult, synthOpen, upLock, upCost, SYNTH_UP, recipeDur, recipeYield } from './synth';
import {
  quoteStructure, structureUnlocked, structDef, pathUnlocked, pathGate, quotePath, upRes,
  enzymeAvailable, enzymeCost, quoteEnzymeLevel, enzymeLevelGate, metaVisible, quoteMeta,
  fermentAvailable, fermentPreview, quoteCell, quoteCellLevel,
} from './actions';
import { FERMENTS, type FermentId } from './data';

export type EnergyOptId = 'membran' | 'membranEff' | 'membranSpecial' | 'amylase' | 'cristae' | 'nadpool' | 'ferment' | 'zellen' | 'zellStufe';
export type EnergyCostRes = 'biomasse' | 'lipid' | 'protein' | 'enzym' | 'nad' | 'camp';
export interface EnergyCost { res: EnergyCostRes; amount: number }
export interface EnergyOpt {
  id: EnergyOptId;
  label: string;
  /** Glied der Energiekette, an dem der Kauf ansetzt */
  link: 'aufnahme' | 'umwandlung' | 'bonus';
  /** relativer Zuwachs des ATP-Angebots (0,05 = +5 %) */
  gain: number;
  /** relativer Zuwachs des ATP-Bedarfs (die heutigen Energie-Käufe ändern ihn nicht) */
  demandGain: number;
  /** relativer Zuwachs der Deckung (Angebot ÷ Bedarf); danach wird verglichen */
  net: number;
  cost: EnergyCost[];
  /** jetzt bezahlbar */
  ok: boolean;
  /** Kosten in Sekunden Einkommen (größte der Währungen); 0 = kostenlos */
  secs: number;
  /** Zuwachs je Kosten: net ÷ (Sekunden + 60) */
  score: number;
  /** Gärungsweg: ein kostenloser Tausch, kein Ausbau (zählt nicht für „lohnt am meisten“) */
  swap?: boolean;
  /** Ziel für den Sprung */
  jump: { tab: 'zelle' | 'stoffwechsel' | 'labor'; focus: string };
}

/** ATP-Angebot ohne Glykogen (Glukose/s × ATP je Glukose × Boni), wie im Tick */
export function atpSupplyOf(s: GameState): number {
  const b = energyBudget(s, 1);
  return (b.uptake * b.apg + b.colonyAtp) * countBonus(s, 'atp') * synthMult(s, 'nadpool') * labMult(s, 'atp');
}

/** Kopie der Teile des Zustands, die ein Energie-Kauf ändert (der Rest wird nur gelesen) */
function probe(s: GameState): GameState {
  const r = s.run;
  return {
    ...s,
    run: {
      ...r,
      structures: { ...r.structures, membran: { ...r.structures.membran } },
      enzymes: { ...r.enzymes },
      enzLvl: { ...r.enzLvl },
      meta: { ...r.meta },
      cells: { ...r.cells, energie: { ...r.cells.energie } },
      synth: r.synth ? { ...r.synth, up: { ...r.synth.up } } : r.synth,
    },
  } as GameState;
}

const num = (x: number | Num | undefined): number => (x === undefined ? 0 : typeof x === 'number' ? x : x.toNumber());

/** Sockel der Kosten: Käufe unter etwa einer Minute Einkommen werden vor allem nach ihrem Zuwachs verglichen */
export const SEC_FLOOR = 60;
/** Wie viele Sekunden Einkommen der Vorrat zählt */
export const STOCK_SECS = 600;
function stockOf(s: GameState, res: EnergyCostRes): number {
  const r = s.run;
  switch (res) {
    case 'biomasse': return num(r.biomass);
    case 'lipid': return num(r.lipids);
    case 'protein': return num(r.proteins);
    case 'enzym': return num(r.enzStock);
    case 'nad': return r.synth?.cof.nad ?? 0;
    case 'camp': return num(r.camp);
  }
}
/** Einkommen je Währung (pro Sekunde) */
function rateOf(s: GameState, res: EnergyCostRes): number {
  const L = s.live;
  switch (res) {
    case 'biomasse': return num(L.biomassRate);
    case 'lipid': return L.lipidRate;
    case 'protein': return Math.max(0, L.proteinNet); // was nach Faltung und Lysosomen übrig bleibt
    case 'enzym': return L.enzymeRate;
    case 'camp': return L.campRate;
    case 'nad': {
      // laufende NAD⁺-Aufträge; ohne Auftrag: was ein Platz liefern würde
      const sy = s.run.synth;
      const per = recipeYield(s, 'nad') / Math.max(1, recipeDur(s, 'nad'));
      const n = sy ? sy.slots.filter((x) => x.order === 'nad').length : 0;
      return per * Math.max(1, n);
    }
  }
}

/** Alle möglichen nächsten Energie-Käufe mit Probe-Rechnung; der beste (Zuwachs je Kosten) steht vorn */
export function energyOptions(s: GameState): EnergyOpt[] {
  const base = energyBudget(s, 1);
  const sup0 = atpSupplyOf(s);
  const dem0 = base.totalDemand;
  const out: EnergyOpt[] = [];
  const add = (id: EnergyOptId, label: string, link: EnergyOpt['link'], cost: EnergyCost[], ok: boolean, jump: EnergyOpt['jump'], mut: (c: GameState) => void, swap = false) => {
    const c = probe(s);
    mut(c);
    const sup = atpSupplyOf(c);
    const dem = energyBudget(c, 1).totalDemand;
    const gain = sup0 > 0 ? sup / sup0 - 1 : sup > 0 ? 1 : 0;
    const demandGain = dem0 > 0 ? dem / dem0 - 1 : 0;
    const net = (1 + gain) / (1 + demandGain) - 1;
    let secs = 0;
    for (const k of cost) if (k.amount > 0) secs = Math.max(secs, k.amount / Math.max(1e-9, rateOf(s, k.res) + stockOf(s, k.res) / STOCK_SECS));
    const score = net / (secs + SEC_FLOOR);
    out.push({ id, label, link, gain, demandGain, net, cost, ok, secs, score, swap, jump });
  };
  const mem = structDef(s, 'membran').name;

  // Membran +1 (Biomasse, ab Stufe 2 dazu Lipide)
  if (structureUnlocked(s, 'membran')) {
    const q = quoteStructure(s, 'membran', 1);
    if (q.n > 0) {
      const cost: EnergyCost[] = [{ res: 'biomasse', amount: num(q.cost) }];
      if (q.lipids && num(q.lipids) > 0) cost.push({ res: 'lipid', amount: num(q.lipids) });
      add('membran', `${mem} +1`, 'aufnahme', cost, q.ok, { tab: 'zelle', focus: 'struct-membran' }, (c) => { c.run.structures.membran.count += 1; });
    }
  }
  // Membran-Upgrades: Ertrag (Transporter-Affinität) und Spezial (Bindeproteine)
  if (s.run.structures.membran.count > 0 && pathUnlocked(s, 'membran', 'eff') && !pathGate(s, 'membran', 'eff')) {
    const q = quotePath(s, 'membran', 'eff', 1);
    if (q && q.n > 0) add('membranEff', `${structDef(s, 'membran').eff?.label ?? 'Ertrag'} +1`, 'aufnahme', [{ res: upRes('eff'), amount: num(q.cost) }], q.ok, { tab: 'zelle', focus: 'up-membran' }, (c) => { c.run.structures.membran.eff = (c.run.structures.membran.eff ?? 0) + 1; });
  }
  if (s.run.structures.membran.count > 0 && structDef(s, 'membran').special?.kind === 'uptake' && pathUnlocked(s, 'membran', 'special')) {
    const q = quotePath(s, 'membran', 'special', 1);
    if (q && q.n > 0) add('membranSpecial', `${structDef(s, 'membran').special?.label ?? 'Spezial'} +1`, 'aufnahme', [{ res: upRes('special'), amount: num(q.cost) }], q.ok, { tab: 'zelle', focus: 'up-membran' }, (c) => { c.run.structures.membran.eff2 = (c.run.structures.membran.eff2 ?? 0) + 1; });
  }
  // Amylase: bilden oder eine Stufe mehr (Stärke als Nahrung)
  if (!s.run.enzymes.amylase) {
    if (enzymeAvailable(s, 'amylase')) {
      const cost = enzymeCost(s, 'amylase');
      add('amylase', 'Amylase bilden', 'aufnahme', [{ res: 'protein', amount: cost }], s.run.proteins.gte(cost), { tab: 'stoffwechsel', focus: 'enz-amylase' }, (c) => { c.run.enzymes.amylase = true; });
    }
  } else if (!enzymeLevelGate(s, 'amylase')) {
    const q = quoteEnzymeLevel(s, 'amylase');
    if (q && q.n > 0) add('amylase', 'Amylase +1', 'aufnahme', [{ res: 'protein', amount: num(q.cost) }], q.ok, { tab: 'stoffwechsel', focus: 'enz-amylase' }, (c) => { c.run.enzLvl.amylase = (c.run.enzLvl.amylase ?? 0) + 1; });
  }
  // Cristae (ATP je veratmeter Glukose, Punkt 246)
  if (hasMito(s) && metaVisible(s, 'cristae')) {
    const q = quoteMeta(s, 'cristae');
    if (q.n > 0) add('cristae', 'Cristae +1', 'umwandlung', [{ res: upRes('cristae'), amount: num(q.cost) }], q.ok, { tab: 'stoffwechsel', focus: 'meta-cristae' }, (c) => { c.run.meta.cristae = (c.run.meta.cristae ?? 0) + 1; });
  }
  // NAD⁺-Pool im Labor (Punkt 239)
  if (synthOpen(s) && !upLock(s, 'nadpool') && (s.run.synth.up.nadpool ?? 0) < SYNTH_UP.nadpool.max) {
    const cost = upCost(s, 'nadpool');
    add('nadpool', 'NAD⁺-Pool +1', 'bonus', [{ res: 'nad', amount: cost }], s.run.synth.cof.nad >= cost, { tab: 'labor', focus: 'synth' }, (c) => { c.run.synth.up.nadpool = (c.run.synth.up.nadpool ?? 0) + 1; });
  }
  // Zellverbund (Stufe 4): Energiezellen und ihre Stufe; sie liefern ATP, ohne selbst welches zu brauchen
  if (colonyOpen(s)) {
    const q = quoteCell(s, 'energie', 1), l = quoteCellLevel(s, 'energie', 1);
    add('zellen', 'Energiezelle +1', 'bonus', [{ res: 'biomasse', amount: num(q.cost) }], q.ok, { tab: 'zelle', focus: 'cell-energie' }, (c) => { c.run.cells.energie.n += 1; });
    if (s.run.cells.energie.n > 0) add('zellStufe', 'Energiezellen Stufe +1', 'bonus', [{ res: 'camp', amount: num(l.cost) }], l.ok, { tab: 'zelle', focus: 'cell-energie' }, (c) => { c.run.cells.energie.lvl += 1; });
  }
  // Gärungsweg (Stufe 1, vor dem Mitochondrium): kostenloser Tausch, wenn ein anderer Weg mehr ATP bringt
  if (!hasMito(s) && fermentAvailable(s) && stageOf(s) === 1) {
    const cur = (s.run.ferment ?? 'keine') as FermentId;
    const curAtp = fermentPreview(s, cur).atp;
    const best = FERMENTS.map((f) => ({ f, atp: fermentPreview(s, f.id).atp })).reduce((a, b) => (b.atp > a.atp + 1e-9 ? b : a));
    if (best.f.id !== cur && best.atp > curAtp * 1.005) add('ferment', `Gärungsweg: ${best.f.name}`, 'umwandlung', [], true, { tab: 'stoffwechsel', focus: 'ferment' }, (c) => { c.run.ferment = best.f.id; }, true);
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Der Kauf, der am meisten lohnt (größter Zuwachs je Kosten, ohne kostenlosen Tausch); null, wenn keiner ATP bringt */
export function bestEnergyOpt(opts: EnergyOpt[]): EnergyOpt | null {
  let best: EnergyOpt | null = null;
  for (const o of opts) if (!o.swap && o.net > 1e-6 && (!best || o.score > best.score)) best = o;
  return best;
}

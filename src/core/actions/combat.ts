// Kampf-Käufe: Jägerzellen, Merkmale, Kampf-Enzyme, Phagozytose, Hydrolasen, Boss-Start
import { CENZ, CREATURE, FREMD, HYDRO, HYDRO4, knickCost, META_KNICK, PHAGO, TRAIT, TRAIT2, TRAIT4, type CombatEnzId, type HydroUpId, type TraitId } from '../data';
import { D, type Num } from '../num';
import type { GameState } from '../state';
import { fighterName, fighters, fremdPrice, geneMult, phagoGenes, scaleOf, stageOf } from '../tick';
import { buyCell, quoteCell } from './cells';
import { gateMissing } from './gates';
import { emit } from './log';
import { buyAmountOf, quote, steep, type BuyAmount, type Quote } from './quotes';
import { combatUnlocked } from './structures';

/** Merkmal-Name und -Text der aktuellen Stufe (keine Zellwand beim Eukaryoten) */
export function traitText(s: GameState, id: TraitId): { name: string; info: string } {
  if (stageOf(s) === 4 && TRAIT4[id]) return TRAIT4[id];
  return stageOf(s) >= 2 ? TRAIT2[id] : { name: TRAIT[id].name, info: TRAIT[id].info };
}

// ---------- Kampf ----------

/** Weitere Kämpfer: Jägerzellen, im Zellverbund Zellteilung der Schutzzellen (derselbe Kauf wie unter „Zelltypen“) */
export function quoteCreature(s: GameState, want: BuyAmount = buyAmountOf(s, 'fight')): Quote {
  if (stageOf(s) === 4) return quoteCell(s, 'schutz', want);
  if (!combatUnlocked(s)) return { n: 0, cost: D(0), ok: false };
  return quote(s.run.biomass, CREATURE.baseCost * geneMult(s, 'quorum') * scaleOf(s, 'bio'), steep(s, CREATURE.costRatio), s.run.creatures, want);
}

export function buyCreature(s: GameState): boolean {
  if (stageOf(s) === 4) return buyCell(s, 'schutz', buyAmountOf(s, 'fight'));
  const q = quoteCreature(s);
  if (!q.ok) return false;
  s.run.biomass = s.run.biomass.sub(q.cost);
  s.run.creatures += q.n;
  emit({ a: 'creature', lvl: s.run.creatures, n: q.n, cost: q.cost.toString(), res: 'biomasse', mode: String(buyAmountOf(s, 'fight')) });
  return true;
}

/** Fremdgen-Kosten einer Merkmal-Stufe (Feedback 136, 142; Kampf-Enzyme seit v0.46.0 ohne Fremdgene, Punkt 202) */
export function genesFor(s: GameState, kind: 'trait', level: number): Num {
  return D(fremdPrice(s, FREMD[kind], level));
}

export function quoteTrait(s: GameState, id: TraitId): Quote {
  const d = TRAIT[id];
  const q = quote(s.run.proteins, d.baseCost * scaleOf(s, 'prot'), steep(s, d.ratio), s.run.traits[id], 1);
  const genes = genesFor(s, 'trait', s.run.traits[id]);
  return { ...q, genes, ok: q.ok && (s.run.fremdgene ?? D(0)).gte(genes) };
}

// ---------- Kampf-Enzyme (Feedback 78): nur in der Enzym-Ära, bezahlt nur mit Enzymen (Punkt 202) ----------
export function quoteCombatEnz(s: GameState, id: CombatEnzId): Quote {
  const d = CENZ[id];
  return quote(s.run.enzStock ?? D(0), d.baseCost * scaleOf(s, 'enz'), steep(s, d.ratio), s.run.cEnz?.[id] ?? 0, 1);
}

export function buyCombatEnz(s: GameState, id: CombatEnzId): boolean {
  if (!s.run.enzymeEra || fighters(s) <= 0) return false;
  const q = quoteCombatEnz(s, id);
  if (!q.ok) return false;
  s.run.enzStock = s.run.enzStock.sub(q.cost);
  s.run.cEnz[id] += 1;
  emit({ a: 'cenz', id, lvl: s.run.cEnz[id], cost: q.cost.toString(), res: 'enzym' });
  return true;
}

// ---------- Stufe 3: Phagozytose (Gen Arp2/3) und Hydrolasen-Upgrades ----------

/** Phagozytose verfügbar: Stufe Eukaryot, Gen Arp2/3, mindestens eine Jägerzelle */
export function phagoOpen(s: GameState): boolean {
  return stageOf(s) >= 3 && (s.prestige.genes.arp23 ?? 0) > 0 && fighters(s) > 0;
}
export function quotePhago(s: GameState): Quote {
  const lvl = s.run.phago ?? 0;
  const q = quote(s.run.enzStock ?? D(0), PHAGO.baseCost * scaleOf(s, 'enz'), steep(s, PHAGO.ratio), lvl, 1, Infinity, (n) => knickCost(PHAGO.knick, PHAGO.late, n));
  const genes = D(phagoGenes(s, lvl));
  return { ...q, genes, ok: q.ok && (s.run.fremdgene ?? D(0)).gte(genes) };
}
export function buyPhago(s: GameState): boolean {
  if (!phagoOpen(s)) return false;
  const q = quotePhago(s);
  if (!q.ok) return false;
  s.run.enzStock = s.run.enzStock.sub(q.cost);
  s.run.fremdgene = s.run.fremdgene.sub(q.genes!);
  s.run.phago = (s.run.phago ?? 0) + 1;
  emit({ a: 'phago', lvl: s.run.phago, cost: q.cost.toString(), res: 'enzym', fg: q.genes!.toString() });
  return true;
}

/** Hydrolasen-Upgrades: ab dem ersten Lysosom (Gen V-ATPase) */
export function hydroOpen(s: GameState): boolean {
  return stageOf(s) >= 3 && (s.run.structures.lysosom?.count ?? 0) > 0 && fighters(s) > 0;
}
export function quoteHydro(s: GameState, id: HydroUpId): Quote {
  const d = HYDRO[id];
  return quote(s.run.hydrolases ?? D(0), d.baseCost * scaleOf(s, 'prot'), steep(s, d.ratio), s.run.hydro?.[id] ?? 0, 1, d.max ?? Infinity, (n) => knickCost(d.knick, META_KNICK.cost, n));
}
/** Name und Text eines Hydrolasen-Upgrades in der aktuellen Stufe */
export function hydroText(s: GameState, id: HydroUpId): { name: string; info: string } {
  return stageOf(s) === 4 ? HYDRO4[id] : HYDRO[id];
}
export function hydroGate(s: GameState, id: HydroUpId): string | null {
  if (id === 'gross' && (s.run.phago ?? 0) <= 0) return 'Phagozytose';
  return gateMissing(s, HYDRO[id].gate);
}
export function buyHydro(s: GameState, id: HydroUpId): boolean {
  if (!hydroOpen(s) || hydroGate(s, id)) return false;
  const q = quoteHydro(s, id);
  if (!q.ok) return false;
  s.run.hydrolases = s.run.hydrolases.sub(q.cost);
  s.run.hydro[id] = (s.run.hydro[id] ?? 0) + 1;
  emit({ a: 'hydro', id, lvl: s.run.hydro[id], cost: q.cost.toString(), res: 'hydrolase' });
  return true;
}

/** Tor: Merkmale erst, wenn es mindestens eine Jägerzelle gibt (Feedback 59) */
export function traitGate(s: GameState): string | null {
  return fighters(s) > 0 ? null : `erste ${fighterName(stageOf(s))}`;
}

export function buyTrait(s: GameState, id: TraitId): boolean {
  const q = quoteTrait(s, id);
  if (!q.ok || traitGate(s)) return false;
  s.run.proteins = s.run.proteins.sub(q.cost);
  s.run.fremdgene = s.run.fremdgene.sub(q.genes!);
  s.run.traits[id] += 1;
  emit({ a: 'trait', id, lvl: s.run.traits[id], cost: q.cost.toString(), res: 'protein', fg: q.genes!.toString() });
  return true;
}

// ---------- Boss-Pause (Feedback 107) ----------
/** Boss-Welle, die auf den Start durch den Spieler wartet, beginnen */
export function startBoss(s: GameState): boolean {
  const b = s.run.battle;
  if (!b.bossWait) return false;
  emit({ a: 'bossStart', lvl: b.bossWait });
  b.wave = b.bossWait;
  b.bossWait = 0;
  b.farm = 0;
  b.active = false;
  return true;
}

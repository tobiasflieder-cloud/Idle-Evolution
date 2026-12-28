// „Alle +1“
import { CENZ, ECO, ENZ, META, STRUCT, TRAIT } from '../data';
import { D, costSeries, type Num } from '../num';
import type { GameState } from '../state';
import { fighters, scaleOf } from '../tick';
import { riboEffIdle } from './auto';
import { buyCell, buyCellLevel, cellTypesOf, quoteCell, quoteCellLevel } from './cells';
import { buyCombatEnz, buyTrait, quoteCombatEnz, quoteTrait, traitGate } from './combat';
import { emit, setBulkCtx } from './log';
import { buyEnzymeLevel, buyMeta, enzymeLevelGate, metaVisible, quoteEnzymeLevel, quoteMeta } from './metabolism';
import { steep } from './quotes';
import { lipidCostFor, structCostMult, structureUnlocked, structureVisible } from './structures';
import { buyPath, pathGate, pathUnlocked, quotePath, upRes, type PathId } from './upgrades';

// ---------- „Alle +1“ (Feedback 88) ----------
/**
 * Ein Knopf je Art von Upgrade: hebt alles dieser Art um genau eine Stufe. Jede Art hat genau eine Währung,
 * am Knopf stehen die Gesamtkosten. Gekauft wird nur, wenn das ganze +1 bezahlbar ist (kein Teilkauf).
 * Nicht dabei: was gesperrt ist (Gen fehlt, Tor offen, Höchststufe erreicht). Gene haben keinen solchen Knopf.
 * Stoffwechsel-Upgrades (Punkt 269) und Sparsamkeit (Punkt 278) über ihrer Knickstufe sind Zugabe: Sie steigen mit, wenn nach allem anderen noch genug
 * übrig ist. Sonst würde ein sehr teures Upgrade über dem Knick den ganzen Knopf blockieren.
 */
export type BulkId = 'struct' | 'eff' | 'eco' | 'special' | 'trait' | 'enzLvl' | 'meta' | 'metaE' | 'cenz' | 'cell' | 'cellLvl';
export type BulkRes = 'biomasse' | 'protein' | 'enzym' | 'camp';
export interface BulkPlan {
  /** Wie viele Dinge um +1 steigen */
  n: number;
  cost: Num;
  res: BulkRes;
  ok: boolean;
  /** Fehlbetrag, wenn nicht bezahlbar */
  missing: Num;
  /** Stufe 2: zusätzlich Lipide (nur Strukturen) */
  lipids: Num;
  /** Kampf-Upgrades: zusätzlich Fremdgene */
  genes: Num;
}
/** Was „Alle … +1“ kauft (Feedback 183: die Beschriftung nennt es) */
export const BULK_LABEL: Record<BulkId, string> = {
  struct: 'Strukturen', eff: 'Ertrags-Stufen', eco: 'Sparsamkeits-Stufen', special: 'Spezial-Stufen', trait: 'Merkmale', enzLvl: 'Enzym-Stufen', meta: 'Stoffwechsel-Upgrades', metaE: 'Stoffwechsel-Upgrades', cenz: 'Kampf-Enzyme', cell: 'Zelltypen', cellLvl: 'Typ-Stufen',
};

interface BulkItem { cost: Num; buy: () => boolean; lipids?: Num; genes?: Num; /** Zugabe über der Knickstufe */ extra?: boolean }

function bulkItems(s: GameState, id: BulkId, only?: readonly string[]): { res: BulkRes; items: BulkItem[] } {
  const r = s.run;
  const items: BulkItem[] = [];
  switch (id) {
    case 'struct':
      for (const d of Object.values(STRUCT)) {
        if (!structureVisible(s, d.id) || !structureUnlocked(s, d.id)) continue;
        const owned = r.structures[d.id].count;
        const sc = scaleOf(s, 'bio');
        const cost = owned === 0 && d.firstCost ? D(d.firstCost * sc) : costSeries(d.baseCost * sc * structCostMult(s, d.id), steep(s, d.costRatio), owned, 1);
        const lipids = lipidCostFor(s, d.id, owned, 1);
        items.push({ cost, lipids, buy: () => {
          if (r.biomass.lt(cost) || r.lipids.lt(lipids)) return false;
          r.biomass = r.biomass.sub(cost); r.lipids = r.lipids.sub(lipids); r.structures[d.id].count += 1; return true;
        } });
      }
      return { res: 'biomasse', items };
    case 'eff': case 'eco': case 'special':
      for (const d of Object.values(STRUCT)) {
        if (!d[id] || r.structures[d.id].count <= 0 || !pathUnlocked(s, d.id, id) || pathGate(s, d.id, id)) continue;
        if (id === 'eff' && d.id === 'ribosom' && riboEffIdle(s)) continue; // Punkt 286: Ribosomen warten auf Aminosäuren
        const q = quotePath(s, d.id, id, 1); // Punkt 254: immer genau +1, unabhängig von der Kaufmenge
        if (!q || q.n <= 0) continue;
        items.push({ cost: q.cost, buy: () => buyPath(s, d.id, id, 1), extra: id === 'eco' && (r.structures[d.id].eco ?? 0) >= ECO.knick });
      }
      return { res: upRes(id), items };
    case 'trait':
      if (traitGate(s)) return { res: 'protein', items };
      for (const t of Object.values(TRAIT)) { const q = quoteTrait(s, t.id); items.push({ cost: q.cost, genes: q.genes, buy: () => buyTrait(s, t.id) }); }
      return { res: 'protein', items };
    case 'enzLvl':
      for (const e of Object.values(ENZ)) {
        const q = quoteEnzymeLevel(s, e.id);
        if (!q || q.n <= 0 || enzymeLevelGate(s, e.id)) continue;
        items.push({ cost: q.cost, buy: () => buyEnzymeLevel(s, e.id) });
      }
      return { res: 'protein', items };
    case 'meta': case 'metaE':
      // Punkt 200: „meta“ = Stoffwechsel-Upgrades in Proteinen, „metaE“ = die in Enzymen
      for (const m of Object.values(META)) {
        if (!metaVisible(s, m.id) || (only && !only.includes(m.id)) || upRes(m.id) !== (id === 'meta' ? 'protein' : 'enzym')) continue;
        const q = quoteMeta(s, m.id);
        if (q.n <= 0) continue;
        items.push({ cost: q.cost, buy: () => buyMeta(s, m.id), extra: r.meta[m.id] >= (m.knick ?? Infinity) });
      }
      return { res: id === 'meta' ? 'protein' : 'enzym', items };
    case 'cenz':
      if (!r.enzymeEra || fighters(s) <= 0) return { res: 'enzym', items };
      for (const c of Object.values(CENZ)) { const q = quoteCombatEnz(s, c.id); items.push({ cost: q.cost, buy: () => buyCombatEnz(s, c.id) }); }
      return { res: 'enzym', items };
    case 'cell':
      for (const c of cellTypesOf(s)) items.push({ cost: quoteCell(s, c, 1).cost, buy: () => buyCell(s, c, 1) });
      return { res: 'biomasse', items };
    case 'cellLvl':
      for (const c of cellTypesOf(s)) items.push({ cost: quoteCellLevel(s, c, 1).cost, buy: () => buyCellLevel(s, c, 1) });
      return { res: 'camp', items };
  }
}

function bulkBudget(s: GameState, res: BulkRes): Num {
  return res === 'biomasse' ? s.run.biomass : res === 'protein' ? s.run.proteins : res === 'camp' ? s.run.camp : (s.run.enzStock ?? D(0));
}

/** Was der Knopf jetzt kauft: alles Übliche, dazu Zugaben (billigste zuerst), solange der Vorrat reicht */
function bulkSelect(s: GameState, id: BulkId, only?: readonly string[]): { res: BulkRes; items: BulkItem[] } {
  const { res, items } = bulkItems(s, id, only);
  const extra = items.filter((x) => x.extra).sort((a, b) => a.cost.cmp(b.cost));
  if (extra.length === 0) return { res, items };
  const pick = items.filter((x) => !x.extra);
  let left = pick.reduce((a, x) => a.sub(x.cost), bulkBudget(s, res));
  for (const x of extra) {
    if (left.lt(x.cost)) break;
    left = left.sub(x.cost);
    pick.push(x);
  }
  // Alles über dem Knick und nichts bezahlbar: das billigste als nächstes Ziel zeigen
  return { res, items: pick.length > 0 ? pick : [extra[0]] };
}

/** `only`: nur diese Stoffwechsel-Upgrades (ein Glied im Flussbild, Feedback 183) */
export function bulkPlan(s: GameState, id: BulkId, only?: readonly string[]): BulkPlan {
  const { res, items } = bulkSelect(s, id, only);
  const cost = items.reduce((a, x) => a.add(x.cost), D(0));
  const lipids = items.reduce((a, x) => a.add(x.lipids ?? 0), D(0));
  const genes = items.reduce((a, x) => a.add(x.genes ?? 0), D(0));
  const have = bulkBudget(s, res);
  const ok = items.length > 0 && have.gte(cost) && s.run.lipids.gte(lipids) && (s.run.fremdgene ?? D(0)).gte(genes);
  return { n: items.length, cost, res, ok, missing: have.gte(cost) ? D(0) : cost.sub(have).max(0), lipids, genes };
}

/** Kauft alles der Art um +1, nur wenn das Ganze bezahlbar ist. Gibt die Zahl der gestiegenen Dinge zurück. */
export function buyBulk(s: GameState, id: BulkId, only?: readonly string[]): number {
  const plan = bulkPlan(s, id, only);
  if (!plan.ok) return 0;
  let n = 0;
  emit({ a: 'bulk', id, n: plan.n, cost: plan.cost.toString(), res: plan.res });
  setBulkCtx(id);
  try { for (const it of bulkSelect(s, id, only).items) if (it.buy()) n++; } finally { setBulkCtx(null); }
  return n;
}

// ---------- Upgrade-Tabelle (Punkt 285, v0.73.0) ----------
/** Bezahlbare Pfad-Stufen je +1, billigste zuerst, solange die Vorräte reichen (jeder Pfad höchstens einmal) */
function affordItems(s: GameState, kinds: readonly PathId[]): BulkItem[] {
  const left = { protein: bulkBudget(s, 'protein'), enzym: bulkBudget(s, 'enzym') };
  return kinds.flatMap((k) => bulkItems(s, k).items.map((it) => ({ it, res: upRes(k) })))
    .sort((a, b) => a.it.cost.cmp(b.it.cost))
    .filter(({ it, res }) => { if (left[res].lt(it.cost)) return false; left[res] = left[res].sub(it.cost); return true; })
    .map((x) => x.it);
}
/** Wie viele Upgrades „Alle bezahlbaren +1“ jetzt hebt */
export function affordCount(s: GameState, kinds: readonly PathId[]): number {
  return affordItems(s, kinds).length;
}
/** Hebt jedes bezahlbare Upgrade dieser Pfade um eine Stufe; gibt die Zahl der Käufe zurück */
export function buyAffordable(s: GameState, kinds: readonly PathId[]): number {
  const items = affordItems(s, kinds);
  if (items.length === 0) return 0;
  emit({ a: 'bulk', id: kinds.length === 1 ? kinds[0] : 'alle', n: items.length });
  setBulkCtx(kinds[0]);
  let n = 0;
  try { for (const it of items) if (it.buy()) n++; } finally { setBulkCtx(null); }
  return n;
}

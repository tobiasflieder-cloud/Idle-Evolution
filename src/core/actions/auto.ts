// Auto-Kauf (Strukturen und Ertrag)
import { CELL, GENE, PROD, STRUCT, TRAITS, TRAIT, type StructureId, type CellTypeId, type TraitId } from '../data';
import { hasMilestone } from '../genome';
import { D, costSeries, type Num } from '../num';
import type { GameState } from '../state';
import { scaleOf } from '../tick';
import type { BulkRes } from './bulk';
import { buyCell, cellTypesOf, quoteCell } from './cells';
import { buyTrait, quoteTrait, traitGate, traitText } from './combat';
import { setAutoCtx } from './log';
import { trpLRiboGain } from './prestige';
import { steep } from './quotes';
import { lipidCostFor, structCostMult, structDef, structureUnlocked, structureVisible, structuresOf } from './structures';
import { pathGate, pathLock, pathUnlocked, quotePath, upBudget, upPay, upRes } from './upgrades';

// ---------- Auto-Kauf (Feedback 117, 208; Punkt 220: nur Strukturen) ----------
export const AUTO = { every: 5, /** Punkt 286: Aminosäuren je Ribosomen-Leistung, ab der Auto den Ribosomen-Ertrag kauft */ riboReserve: 1.35 };
/** Auto-Kauf freigeschaltet (Gen lac-Operon)? */
export function autoUnlocked(s: GameState): boolean {
  return (s.prestige.genes.operon ?? 0) > 0;
}
/**
 * Schlüssel im Spielstand (`settings.auto`): Strukturen mit ihrer Kennung. Seit v0.53.0 (Punkt 220) gibt es Auto nur
 * noch für Strukturen bzw. Organellen; die Schlüssel für Upgrades, Stoffwechsel und Kampf aus v0.46–v0.52
 * (`eff:…`, `enz:…`, `meta:…`, `kampf:jaeger`, `trait:…`, `cenz:…`) werden beim Laden entfernt.
 */
export const autoKey = {
  struct: (id: StructureId) => id as string,
  /** v0.59.0 (Punkt 241): Ertrag-Pfad einer Struktur, freigeschaltet mit dem Gen Ras/MAPK */
  eff: (id: StructureId) => `eff:${id}`,
  /** v0.67.0 (Punkt 272): Merkmal der Jägerzellen, freigeschaltet mit dem Meilenstein Transposons */
  trait: (id: TraitId) => `trait:${id}`,
  /** v0.69.0: Zellteilung eines Zelltyps (Stufe 4), wie die Strukturen ab dem lac-Operon */
  cell: (id: CellTypeId) => `zelltyp:${id}`,
};
/** Gehört der Schlüssel zu einer Struktur? (alles mit Doppelpunkt stammt aus den zurückgenommenen Bereichen) */
export function isStructAutoKey(key: string): boolean { return !key.includes(':') && key in STRUCT; }
/** Punkt 241: Schlüssel eines Ertrag-Pfads (`eff:<Struktur>`) */
export function isEffAutoKey(key: string): boolean {
  if (!key.startsWith('eff:')) return false;
  const id = key.slice(4);
  return id in STRUCT && !!STRUCT[id as StructureId].eff;
}
/** Punkt 241: Auto für die Ertrag-Pfade (Gen Ras/MAPK, Stammbaum des Proto-Eukaryoten) */
export function effAutoUnlocked(s: GameState): boolean {
  return (s.prestige.genes.mapk ?? 0) > 0;
}
/** Punkt 272: Schlüssel eines Merkmals (`trait:<Merkmal>`) */
export function isTraitAutoKey(key: string): boolean { return key.startsWith('trait:') && key.slice(6) in TRAIT; }
/** Punkt 272: Auto für die Merkmale (Meilenstein Transposons) */
export function traitAutoUnlocked(s: GameState): boolean { return hasMilestone(s, 'transposons'); }
/** v0.69.0: Schlüssel eines Zelltyps (`zelltyp:<Typ>`) */
export function isCellAutoKey(key: string): boolean { return key.startsWith('zelltyp:') && key.slice(8) in CELL; }
export function autoOn(s: GameState, key: string): boolean {
  if (isTraitAutoKey(key)) return traitAutoUnlocked(s) && !!s.settings.auto?.[key];
  if (isEffAutoKey(key)) return effAutoUnlocked(s) && !!s.settings.auto?.[key];
  if (isCellAutoKey(key)) return cellTypesOf(s).includes(key.slice(8) as CellTypeId) && !!s.settings.auto?.[key];
  return isStructAutoKey(key) && !!s.settings.auto?.[key];
}
export function setAuto(s: GameState, key: string, on: boolean): void {
  if (!isStructAutoKey(key) && !isEffAutoKey(key) && !isTraitAutoKey(key) && !isCellAutoKey(key)) return;
  if (!s.settings.auto) s.settings.auto = {};
  s.settings.auto[key] = on;
}
/** Punkt 220: alte Auto-Einträge außerhalb der Strukturen entfernen (Laden eines Spielstands bis v0.52) */
export function dropNonStructAuto(s: GameState): void {
  const a = s.settings.auto ?? {};
  for (const k of Object.keys(a)) if (!isStructAutoKey(k)) delete a[k];
}
/** Anzeigename eines Auto-Eintrags (Willkommen zurück, Punkt 207) */
export function autoLabel(s: GameState, key: string): string {
  if (isEffAutoKey(key)) { const id = key.slice(4) as StructureId; return `${structDef(s, id).name}: ${STRUCT[id].eff?.label ?? 'Ertrag'}`; }
  if (isCellAutoKey(key)) return CELL[key.slice(8) as CellTypeId].name;
  if (isTraitAutoKey(key)) return traitText(s, key.slice(6) as TraitId).name;
  return STRUCT[key as StructureId] ? structDef(s, key as StructureId).name : key;
}
/**
 * Punkt 286 (v0.74.0): Lohnt eine weitere Ertrag-Stufe der Ribosomen (×1,45) gerade nicht? Erst wenn die Zelle mindestens
 * `AUTO.riboReserve`-mal so viele Aminosäuren bekommt, wie die Ribosomen schaffen, oder solange trpL die Bildung noch mit
 * hochzieht. Vorher kaufte der Auto-Kauf den Ertrag trotz Mangel weiter; die Ribosomen konnten dann bis zu 200-mal mehr
 * verarbeiten, als die Zelle bildet, und kein Ausbau kam mehr dagegen an.
 */
export function riboEffIdle(s: GameState): boolean {
  const L = s.live;
  if (L.riboMax <= 0) return false;
  const lvl = Math.min(s.prestige.genes.trpL ?? 0, GENE.trpL.max);
  if (lvl > 0 && L.aminoAtt < 1 + 2 * lvl - 1e-9) return false;
  return L.aminoProd + L.aminoImport < AUTO.riboReserve * L.riboMax;
}
/**
 * Punkt 208: Ein Kauf bringt gerade nichts (gleiche Bedingung wie der Hinweis an der Struktur). Ribosomen: es fehlen
 * Aminosäuren und trpL zieht nicht mehr nach; Chaperone: falten schon die Hälfte aller neuen Proteine (Höchstwert).
 * Punkt 286 (v0.74.0): auch der Ertrag der Ribosomen pausiert (`riboEffIdle`).
 * Membran und Geißel entfallen seit v0.53.0 (Punkt 223): Die Membran bringt immer mehr Energie, die Geißel mehr Beute.
 */
export function autoPointless(s: GameState, key: string): boolean {
  const L = s.live;
  switch (key) {
    // v0.53.0: auch bei ATP-Mangel der Proteinsynthese pausieren (sonst kauft der Auto-Kauf Ribosomen, die noch mehr ATP brauchen)
    case 'eff:ribosom': return L.riboLimit === 'atp' || riboEffIdle(s);
    case 'ribosom': return (L.riboLimit === 'amino' && !trpLRiboGain(s)) || L.riboLimit === 'atp';
    case 'chaperon': {
      const half = L.proteinRate * PROD.foldShareMax;
      return half > 0 && L.foldMax >= half * 0.98;
    }
  }
  return false;
}
/**
 * Punkt 215 (v0.52.0): Menü „Automatisierung“, seit Punkt 220 nur mit den Strukturen der Zelle. Ein Eintrag, der nie
 * eingeschaltet wurde, ist aus (kein Schlüssel im Spielstand); „alle an“ betrifft nur freie Einträge, darum starten
 * später freigeschaltete Einträge immer aus.
 */
export interface AutoEntry { key: string; name: string; lock: string | null; on: boolean; paused: boolean }
export function autoEntries(s: GameState): AutoEntry[] {
  return structuresOf(s).filter((d) => structureVisible(s, d.id)).map((d) => {
    const key = autoKey.struct(d.id);
    const lock = structureUnlocked(s, d.id) ? null : 'erst freischalten';
    const on = autoOn(s, key);
    return { key, name: autoLabel(s, key), lock, on, paused: !lock && on && autoPointless(s, key) };
  });
}
/**
 * Punkt 241 (v0.59.0): Gruppe „Ertrag“ im Menü, nur mit dem Gen Ras/MAPK. Je sichtbare Struktur mit Ertrag-Pfad ein
 * Eintrag; gesperrt, solange die Struktur nicht freigeschaltet ist; „pausiert“, solange ein Tor die nächste Stufe sperrt.
 */
export function autoEffEntries(s: GameState): AutoEntry[] {
  if (!effAutoUnlocked(s)) return [];
  return structuresOf(s).filter((d) => d.eff && structureVisible(s, d.id)).map((d) => {
    const key = autoKey.eff(d.id);
    const lock = !structureUnlocked(s, d.id) ? 'erst freischalten' : !pathUnlocked(s, d.id, 'eff') ? (pathLock(s, d.id, 'eff') ?? 'gesperrt') : null;
    const on = autoOn(s, key);
    return { key, name: autoLabel(s, key), lock, on, paused: !lock && on && (!!pathGate(s, d.id, 'eff') || autoPointless(s, key)) };
  });
}
/** Punkt 272: Gruppe „Merkmale“ im Menü, nur mit dem Meilenstein Transposons */
export function autoTraitEntries(s: GameState): AutoEntry[] {
  if (!traitAutoUnlocked(s)) return [];
  const wait = !!traitGate(s);
  return TRAITS.map((d) => {
    const key = autoKey.trait(d.id);
    const on = autoOn(s, key);
    return { key, name: autoLabel(s, key), lock: null, on, paused: on && wait };
  });
}
/** v0.69.0: Gruppe „Zelltypen“ im Menü, nur im Zellverbund; dieselbe Grenze wie die Strukturen */
export function autoCellEntries(s: GameState): AutoEntry[] {
  if (!autoUnlocked(s)) return [];
  return cellTypesOf(s).map((id) => {
    const key = autoKey.cell(id);
    return { key, name: autoLabel(s, key), lock: null, on: autoOn(s, key), paused: false };
  });
}
/** Abzeichen „Auto“ an einer Zeile: läuft der Eintrag automatisch, und ist er gerade pausiert? */
export function autoBadgeOf(s: GameState, key: string): { on: boolean; paused: boolean } {
  if (isEffAutoKey(key)) {
    const id = key.slice(4) as StructureId;
    const on = autoOn(s, key);
    return { on, paused: on && (!!pathGate(s, id, 'eff') || autoPointless(s, key)) };
  }
  if (isTraitAutoKey(key)) { const on = autoOn(s, key); return { on, paused: on && !!traitGate(s) }; }
  const on = autoUnlocked(s) && autoOn(s, key);
  return { on, paused: on && autoPointless(s, key) };
}
/** Menü und Knopf „Auto“ sichtbar: lac-Operon (Strukturen) oder Ras/MAPK (Ertrag) */
export function autoMenuOpen(s: GameState): boolean {
  return autoUnlocked(s) || effAutoUnlocked(s) || traitAutoUnlocked(s);
}
/** Zahl der aktiven Einträge (eingeschaltet und frei) für den Auto-Knopf */
export function autoActiveCount(s: GameState): number {
  return [...(autoUnlocked(s) ? autoEntries(s) : []), ...autoEffEntries(s), ...autoTraitEntries(s), ...autoCellEntries(s)].filter((e) => e.on && !e.lock).length;
}
export type AutoGroup = 'struct' | 'eff' | 'trait' | 'cell';
/** „Alle an/aus“ einer Gruppe: nur freie Einträge; gesperrte bleiben, wie sie sind */
export function setAutoAll(s: GameState, on: boolean, group: AutoGroup = 'struct'): void {
  for (const e of group === 'eff' ? autoEffEntries(s) : group === 'trait' ? autoTraitEntries(s) : group === 'cell' ? autoCellEntries(s) : autoEntries(s)) if (!e.lock) setAuto(s, e.key, on);
}
/**
 * Ausgabegrenze je Währung: Biomasse (und die Lipide, die Strukturen ab Stufe 2 mitkosten; ohne eigene Wahl das alte
 * `autoLimit`) und seit Punkt 241 Proteine für die Ertrag-Pfade (Standard 50 %).
 */
export function autoLimitOf(s: GameState, res: 'biomasse' | 'protein' = 'biomasse'): 'none' | 'half' {
  if (res === 'protein') return s.settings.autoLimits?.protein ?? 'half';
  return s.settings.autoLimits?.biomasse ?? s.settings.autoLimit ?? 'half';
}
export function setAutoLimit(s: GameState, v: 'none' | 'half', res: 'biomasse' | 'protein' = 'biomasse'): void {
  s.settings.autoLimits = { ...(s.settings.autoLimits ?? {}), [res]: v };
}
/** Was der Auto-Kauf ausgegeben und gekauft hat (Willkommen zurück, Punkt 207) */
export interface AutoStats { spent: Record<BulkRes, Num>; genes: Num; bought: Record<string, number> }
export function newAutoStats(): AutoStats { return { spent: { biomasse: D(0), protein: D(0), enzym: D(0), camp: D(0) }, genes: D(0), bought: {} }; }

interface AutoCand { key: string; cost: Num; lipids: Num; buy: () => boolean }
/** Alle eingeschalteten, kaufbaren Strukturen mit dem Preis eines Stücks (gesperrte und nutzlose übersprungen) */
function autoCands(s: GameState): AutoCand[] {
  const r = s.run;
  const out: AutoCand[] = [];
  for (const d of Object.values(STRUCT)) {
    if (!structureVisible(s, d.id) || !structureUnlocked(s, d.id)) continue;
    const k = autoKey.struct(d.id);
    if (!autoOn(s, k) || autoPointless(s, k)) continue;
    const owned = r.structures[d.id].count;
    const sc = scaleOf(s, 'bio');
    const cost = owned === 0 && d.firstCost ? D(d.firstCost * sc) : costSeries(d.baseCost * sc * structCostMult(s, d.id), steep(s, d.costRatio), owned, 1);
    const lipids = lipidCostFor(s, d.id, owned, 1);
    out.push({ key: k, cost, lipids, buy: () => {
      r.biomass = r.biomass.sub(cost); r.lipids = r.lipids.sub(lipids); r.structures[d.id].count += 1; return true;
    } });
  }
  for (const id of cellTypesOf(s)) {
    const k = autoKey.cell(id);
    if (autoOn(s, k)) out.push({ key: k, cost: quoteCell(s, id, 1).cost, lipids: D(0), buy: () => buyCell(s, id, 1) });
  }
  return out;
}
/**
 * Etwa alle 5 Sekunden je eingeschalteter Struktur höchstens ein Stück, die günstigste zuerst. Mit „Limit 50 %“ nur,
 * wenn das Stück höchstens die Hälfte des Vorrats an Biomasse (und Lipiden) kostet.
 */
export function autoBuy(s: GameState, dt: number, stats?: AutoStats): number {
  if (!autoMenuOpen(s)) return 0;
  const r = s.run;
  r.autoT = (r.autoT ?? 0) + dt;
  if (r.autoT < AUTO.every) return 0;
  r.autoT = 0;
  const half = autoLimitOf(s) !== 'none';
  const cands = autoUnlocked(s) ? autoCands(s).sort((a, b) => a.cost.cmp(b.cost)) : [];
  let n = 0;
  setAutoCtx(true);
  try {
    for (const c of cands) {
      const budget = half ? r.biomass.mul(0.5) : r.biomass;
      const lipBudget = half ? r.lipids.mul(0.5) : r.lipids;
      if (budget.lt(c.cost) || lipBudget.lt(c.lipids)) continue;
      if (!c.buy()) continue;
      n++;
      if (stats) {
        stats.spent.biomasse = stats.spent.biomasse.add(c.cost);
        stats.bought[c.key] = (stats.bought[c.key] ?? 0) + 1;
      }
    }
    n += autoBuyEff(s, stats);
    n += autoBuyTraits(s, stats);
  } finally { setAutoCtx(false); }
  return n;
}
/**
 * Punkt 241: Ertrag-Pfade (Gen Ras/MAPK). Je eingeschaltetem Pfad höchstens eine Stufe, die günstigste zuerst, mit der
 * Proteingrenze (50 %: nur, wenn die Stufe höchstens die Hälfte des Vorrats kostet). Tore (z. B. Welle, Enzymstufe) werden
 * beachtet.
 */
function autoBuyEff(s: GameState, stats?: AutoStats): number {
  if (!effAutoUnlocked(s)) return 0;
  const r = s.run;
  const half = autoLimitOf(s, 'protein') !== 'none';
  const res = upRes('eff');
  const cands: { id: StructureId; cost: Num }[] = [];
  for (const d of Object.values(STRUCT)) {
    if (!d.eff || !structureVisible(s, d.id) || !structureUnlocked(s, d.id)) continue;
    if (!autoOn(s, autoKey.eff(d.id)) || !pathUnlocked(s, d.id, 'eff') || pathGate(s, d.id, 'eff') || autoPointless(s, autoKey.eff(d.id))) continue;
    const q = quotePath(s, d.id, 'eff', 1);
    if (!q || q.n === 0) continue;
    cands.push({ id: d.id, cost: q.cost });
  }
  cands.sort((a, b) => a.cost.cmp(b.cost));
  let n = 0;
  for (const c of cands) {
    const have = upBudget(s, res);
    if ((half ? have.mul(0.5) : have).lt(c.cost)) continue;
    upPay(s, res, c.cost);
    r.structures[c.id].eff = (r.structures[c.id].eff ?? 0) + 1;
    n++;
    if (stats) {
      stats.spent[res] = stats.spent[res].add(c.cost);
      const k = autoKey.eff(c.id);
      stats.bought[k] = (stats.bought[k] ?? 0) + 1;
    }
  }
  return n;
}
/**
 * Punkt 272: Merkmale der Jägerzellen (Meilenstein Transposons). Je eingeschaltetem Merkmal höchstens eine Stufe, die
 * günstigste zuerst, bezahlt mit Proteinen und Fremdgenen; die Proteingrenze (50 %) gilt für beide.
 */
function autoBuyTraits(s: GameState, stats?: AutoStats): number {
  if (!traitAutoUnlocked(s) || traitGate(s)) return 0;
  const half = autoLimitOf(s, 'protein') !== 'none' ? 0.5 : 1;
  const cands = TRAITS.filter((d) => autoOn(s, autoKey.trait(d.id))).map((d) => ({ id: d.id, q: quoteTrait(s, d.id) }));
  cands.sort((a, b) => a.q.cost.cmp(b.q.cost));
  let n = 0;
  for (const { id, q } of cands) {
    const genes = q.genes ?? D(0);
    if (s.run.proteins.mul(half).lt(q.cost) || s.run.fremdgene.mul(half).lt(genes) || !buyTrait(s, id)) continue;
    n++;
    if (stats) {
      stats.spent.protein = stats.spent.protein.add(q.cost);
      stats.genes = stats.genes.add(genes);
      const k = autoKey.trait(id);
      stats.bought[k] = (stats.bought[k] ?? 0) + 1;
    }
  }
  return n;
}

// Biosynthese (v0.32.0, Planung „Neuer Zweig: Biosynthese“ in GAME_DESIGN.md): zeitbasierte Aufträge in
// Syntheseplätzen stellen Cofaktoren her; mit ihnen kauft man Upgrades im Synthese-Baum. Ab dem
// Proto-Eukaryoten über das Gen „Cofaktor-Synthese“ (Stammbaum 2). Alles hier gehört zum Lauf und fällt
// beim Generationswechsel auf 0 zurück (wie Strukturen); das Gen bleibt.
import { D, type Num } from './num';
import type { GameState } from './state';

export type CofactorId = 'nad' | 'fad' | 'coa' | 'haem' | 'biotin' | 'b6' | 'folat' | 'b12';
/** Einsatz eines Auftrags: Ressourcen des Laufs */
export type SynthRes = 'biomasse' | 'nukleotide' | 'aminosaeure' | 'lipid';
export type SynthUpId =
  | 'plaetze' | 'tempo' | 'ertrag' | 'auto' | 'wegBiotin' | 'wegB6' | 'wegFolat'
  | 'glykolyse' | 'ero1' | 'acetyl' | 'cytochrom' | 'carboxylase' | 'transaminase' | 'purin' | 'methyl';

export interface SynthSlot {
  /** laufender Auftrag (null = Platz frei) */
  order: CofactorId | null;
  /** Aminosäuren, die der Auftrag während der Laufzeit pro Sekunde aus dem Zustrom abzweigt */
  aa?: number;
  /** verbleibende und gesamte Dauer (s) */
  left: number;
  total: number;
  /** zuletzt gestartetes Rezept (für die Auto-Wiederholung) */
  last: CofactorId | null;
  /** Auto-Wiederholung für diesen Platz (wirkt erst mit dem Upgrade) */
  repeat: boolean;
}

export interface SynthState {
  cof: Record<CofactorId, number>;
  slots: SynthSlot[];
  up: Record<SynthUpId, number>;
  /** fertige Aufträge seit dem letzten Blick in den Reiter (Abzeichen) */
  done: number;
}

export interface Recipe {
  id: CofactorId;
  name: string;
  /** kurze Biologie */
  info: string;
  /**
   * Einsatz je Stufe (Punkt 225, v0.54.0): feste Mengen, nicht mehr an die laufende Produktion gekoppelt.
   * Zu Beginn einer Generation kosten Aufträge spürbar, mit der wachsenden Zelle werden sie günstiger.
   * Aminosäuren: Gesamtmenge, die der Auftrag während der Laufzeit nach und nach aus dem Zustrom abzweigt.
   */
  price: Record<2 | 3, Partial<Record<SynthRes, number>>>;
  /** Dauer in s */
  dur: number;
  /** Ertrag je Auftrag */
  yield: number;
  /** nötiges Upgrade (Syntheseweg) bzw. Stufe Eukaryot */
  need?: SynthUpId | 'stage3';
}

export const RECIPES: Recipe[] = [
  { id: 'nad', name: 'NAD⁺', info: 'Nicotinamid-Adenin-Dinukleotid: nimmt in der Glykolyse Elektronen auf. Aus einem Nukleotid (Adenin) und Ribose aus Zucker.', price: { 2: { nukleotide: 8e6, biomasse: 2e6 }, 3: { nukleotide: 1.6e7, biomasse: 4e6 } }, dur: 180, yield: 2 },
  { id: 'fad', name: 'FAD', info: 'Flavin-Adenin-Dinukleotid: Riboflavin (Vitamin B2) entsteht aus GTP und einem Zucker-Phosphat, dazu kommt ATP. Cofaktor vieler Oxidasen.', price: { 2: { nukleotide: 8e6, biomasse: 2e6 }, 3: { nukleotide: 1.6e7, biomasse: 4e6 } }, dur: 300, yield: 2 },
  { id: 'coa', name: 'Coenzym A', info: 'Trägt Acetylgruppen, etwa für die Fettsäure-Synthese. Aus Pantothensäure (Vitamin B5), Cystein und ATP.', price: { 2: { nukleotide: 5e6, aminosaeure: 5e7 }, 3: { nukleotide: 1e7, aminosaeure: 1e8 } }, dur: 300, yield: 2 },
  { id: 'haem', name: 'Häm', info: 'Eisen im Porphyrinring aus Glycin und Succinyl-CoA. Steckt in Cytochromen und in der Katalase.', price: { 2: { aminosaeure: 1e8, biomasse: 2e6 }, 3: { aminosaeure: 2e8, biomasse: 4e6 } }, dur: 480, yield: 1 },
  { id: 'biotin', name: 'Biotin', info: 'Vitamin B7, aus Pimelinsäure (Fettsäure-Stoffwechsel) und Alanin. Cofaktor der Carboxylasen.', price: { 2: { lipid: 3e5, aminosaeure: 5e7 }, 3: { lipid: 6e5, aminosaeure: 1e8 } }, dur: 600, yield: 1, need: 'wegBiotin' },
  { id: 'b6', name: 'Pyridoxalphosphat', info: 'Aktive Form von Vitamin B6, aus Zucker-Bausteinen und Glutamin. Cofaktor der Transaminasen.', price: { 2: { biomasse: 5e6, aminosaeure: 2.5e7 }, 3: { biomasse: 1e7, aminosaeure: 5e7 } }, dur: 600, yield: 1, need: 'wegB6' },
  { id: 'folat', name: 'Folat', info: 'Vitamin B9 aus GTP, p-Aminobenzoesäure und Glutamat. Überträgt C1-Gruppen für den Bau von Nukleotiden.', price: { 2: { nukleotide: 1.2e7, aminosaeure: 5e7 }, 3: { nukleotide: 2.5e7, aminosaeure: 1e8 } }, dur: 900, yield: 1, need: 'wegFolat' },
  { id: 'b12', name: 'Cobalamin', info: 'Vitamin B12, einer der längsten Synthesewege der Natur (rund 30 Enzyme, Cobalt im Corrinring). Für die Methionin-Synthase.', price: { 2: { aminosaeure: 4e8, nukleotide: 3e7 }, 3: { aminosaeure: 4e8, nukleotide: 3e7 } }, dur: 1800, yield: 1, need: 'stage3' },
];
export const RECIPE = Object.fromEntries(RECIPES.map((r) => [r.id, r])) as Record<CofactorId, Recipe>;

export interface SynthUp {
  id: SynthUpId;
  name: string;
  info: string;
  /** bezahlt mit diesem Cofaktor */
  cof: CofactorId;
  base: number;
  ratio: number;
  max: number;
  /** Wirkung je Stufe (Faktor 1 + per × Stufe bzw. Dauer ×(1 − per)^Stufe) */
  per?: number;
  /** braucht dieses Upgrade (mindestens Stufe 1) */
  parent?: SynthUpId;
  /** nur als Eukaryot */
  stage3?: boolean;
  group: 'ausbau' | 'wirkung';
}

export const SYNTH_UPS: SynthUp[] = [
  // Ausbau der Synthese
  { id: 'plaetze', name: 'Weiterer Syntheseplatz', info: 'Mehr Enzymsätze arbeiten nebeneinander: ein Auftrag mehr gleichzeitig.', cof: 'nad', base: 4, ratio: 3, max: 3, group: 'ausbau' },
  { id: 'tempo', name: 'Mehr Synthese-Enzyme', info: 'Die Zelle bildet mehr Enzyme der Synthesewege. Dauer ×0,85 pro Stufe.', cof: 'fad', base: 3, ratio: 2.2, max: 5, per: 0.15, group: 'ausbau' },
  { id: 'ertrag', name: 'Weniger Nebenprodukte', info: 'Zwischenprodukte gehen seltener verloren. Ertrag +25 % pro Stufe.', cof: 'coa', base: 3, ratio: 2.2, max: 5, per: 0.25, group: 'ausbau' },
  { id: 'auto', name: 'Rückkopplung', info: 'Fehlt ein Cofaktor, schaltet die Zelle den Syntheseweg selbst wieder an: Fertige Aufträge starten von allein neu, wenn der Einsatz da ist.', cof: 'nad', base: 8, ratio: 1, max: 1, parent: 'plaetze', group: 'ausbau' },
  { id: 'wegBiotin', name: 'Biotin-Weg', info: 'Schaltet den Auftrag Biotin frei.', cof: 'coa', base: 4, ratio: 1, max: 1, group: 'ausbau' },
  { id: 'wegB6', name: 'Vitamin-B6-Weg', info: 'Schaltet den Auftrag Pyridoxalphosphat frei.', cof: 'nad', base: 6, ratio: 1, max: 1, group: 'ausbau' },
  { id: 'wegFolat', name: 'Folat-Weg', info: 'Schaltet den Auftrag Folat frei.', cof: 'fad', base: 6, ratio: 1, max: 1, parent: 'wegB6', group: 'ausbau' },
  // Wirkung auf die Zelle (nur in dieser Generation)
  { id: 'glykolyse', name: 'NAD⁺ für die Glykolyse', info: 'NAD⁺ nimmt in der Glykolyse Elektronen auf und muss ständig nachkommen. Mehr NAD⁺ erhöht den Durchsatz (nicht den Ertrag pro Glukose): Biomasse +6 % pro Stufe.', cof: 'nad', base: 2, ratio: 1.6, max: 10, per: 0.06, group: 'wirkung' },
  { id: 'ero1', name: 'Ero1 (FAD)', info: 'Die FAD-abhängige Oxidase Ero1 knüpft im ER Disulfidbrücken in neue Proteine. Enzyme aus der Faltung +10 % pro Stufe.', cof: 'fad', base: 2, ratio: 1.6, max: 10, per: 0.1, group: 'wirkung' },
  { id: 'acetyl', name: 'Acetyl-CoA', info: 'Coenzym A liefert Acetylgruppen für die Fettsäure-Synthese. Lipide +10 % pro Stufe.', cof: 'coa', base: 2, ratio: 1.6, max: 10, per: 0.1, group: 'wirkung' },
  { id: 'cytochrom', name: 'Häm-Enzyme', info: 'Häm in Cytochromen und Katalase schützt vor Sauerstoffradikalen: Lebenspunkte der Jägerzellen +10 % pro Stufe.', cof: 'haem', base: 1, ratio: 1.7, max: 10, per: 0.1, group: 'wirkung' },
  { id: 'carboxylase', name: 'Acetyl-CoA-Carboxylase', info: 'Das Biotin-Enzym für den ersten Schritt der Fettsäure-Synthese. Lipide +10 % pro Stufe.', cof: 'biotin', base: 1, ratio: 1.7, max: 10, per: 0.1, parent: 'wegBiotin', group: 'wirkung' },
  { id: 'transaminase', name: 'Transaminasen', info: 'Pyridoxalphosphat-Enzyme verteilen Aminogruppen: Aminosäure-Bildung +10 % pro Stufe.', cof: 'b6', base: 1, ratio: 1.7, max: 10, per: 0.1, parent: 'wegB6', group: 'wirkung' },
  { id: 'purin', name: 'Purin-Synthese', info: 'Folat liefert C1-Gruppen für den Bau neuer Nukleotide: Nukleotide +15 % pro Stufe.', cof: 'folat', base: 1, ratio: 1.8, max: 10, per: 0.15, parent: 'wegFolat', group: 'wirkung' },
  { id: 'methyl', name: 'Methionin-Synthase', info: 'Cobalamin und Folat halten den Methyl-Kreislauf in Gang, den die Zelle für DNA und Chromatin braucht: DNA beim Generationswechsel +5 % pro Stufe.', cof: 'b12', base: 1, ratio: 2, max: 5, per: 0.05, stage3: true, group: 'wirkung' },
];
export const SYNTH_UP = Object.fromEntries(SYNTH_UPS.map((u) => [u.id, u])) as Record<SynthUpId, SynthUp>;

/** Höchstzahl der Plätze (1 + Upgrades) */
export const SLOT_MAX = 4;

export function newSynth(): SynthState {
  return {
    cof: Object.fromEntries(RECIPES.map((r) => [r.id, 0])) as Record<CofactorId, number>,
    slots: Array.from({ length: SLOT_MAX }, () => ({ order: null, left: 0, total: 0, last: null, repeat: true })),
    up: Object.fromEntries(SYNTH_UPS.map((u) => [u.id, 0])) as Record<SynthUpId, number>,
    done: 0,
  };
}

// ---------- Abfragen ----------

/** Ist die Biosynthese freigeschaltet (Gen Cofaktor-Synthese, ab Proto-Eukaryot)? */
export function synthOpen(s: GameState): boolean {
  return (s.prestige.stage ?? 1) >= 2 && (s.prestige.genes.cofaktor ?? 0) > 0;
}

export function synthOf(s: GameState): SynthState {
  return s.run.synth;
}

/** Wirkungsfaktor eines Synthese-Upgrades (1 ohne Biosynthese) */
export function synthMult(s: GameState, id: SynthUpId): number {
  const lvl = s.run.synth?.up?.[id] ?? 0;
  if (lvl <= 0) return 1;
  return 1 + (SYNTH_UP[id].per ?? 0) * lvl;
}

export function slotCount(s: GameState): number {
  return Math.min(SLOT_MAX, 1 + (s.run.synth.up.plaetze ?? 0));
}

export function recipeOpen(s: GameState, id: CofactorId): boolean {
  const need = RECIPE[id].need;
  if (!need) return true;
  if (need === 'stage3') return (s.prestige.stage ?? 1) >= 3;
  return (s.run.synth.up[need] ?? 0) > 0;
}

function stockOf(s: GameState, res: SynthRes): Num {
  const r = s.run;
  switch (res) {
    case 'biomasse': return r.biomass;
    case 'nukleotide': return r.nucleotides;
    case 'aminosaeure': return r.amino;
    case 'lipid': return r.lipids;
  }
}
/** Punkt 221: Vorräte der Einsatz-Ressourcen oben im Labor (Lipide erst ab Stufe 2) */
export function labStocks(s: GameState): { res: SynthRes; v: Num }[] {
  const ids: SynthRes[] = (s.prestige.stage ?? 1) >= 2 ? ['biomasse', 'nukleotide', 'aminosaeure', 'lipid'] : ['biomasse', 'nukleotide', 'aminosaeure'];
  return ids.map((res) => ({ res, v: stockOf(s, res) }));
}
function take(s: GameState, res: SynthRes, x: Num) {
  const r = s.run;
  switch (res) {
    case 'biomasse': r.biomass = r.biomass.sub(x); break;
    case 'nukleotide': r.nucleotides = r.nucleotides.sub(x); break;
    case 'aminosaeure': r.amino = r.amino.sub(x); break;
    case 'lipid': r.lipids = r.lipids.sub(x); break;
  }
}

/** flow: wird nicht vorab bezahlt, sondern während der Laufzeit aus dem Zustrom abgezweigt (Aminosäuren) */
export interface SynthCost { res: SynthRes; amount: Num; ok: boolean; flow?: boolean }

/** Preis-Tabelle der Stufe (Stufe 1 hat kein Labor; vorsichtshalber wie Stufe 2) */
export function recipePrice(s: GameState, id: CofactorId): Partial<Record<SynthRes, number>> {
  return RECIPE[id].price[(s.prestige.stage ?? 1) >= 3 ? 3 : 2];
}

/** Einsatz eines Auftrags: feste Menge je Stufe (Punkt 225), unabhängig von der laufenden Produktion */
export function recipeCost(s: GameState, id: CofactorId): SynthCost[] {
  return (Object.entries(recipePrice(s, id)) as [SynthRes, number][]).map(([res, n]) => {
    const amount = D(n);
    // Aminosäuren werden von den Ribosomen laufend verbraucht, ein Vorrat bildet sich kaum:
    // der Auftrag zweigt sie deshalb während der Laufzeit aus dem Zustrom ab
    if (res === 'aminosaeure') return { res, amount, ok: true, flow: true };
    return { res, amount, ok: stockOf(s, res).gte(amount) };
  });
}

/** Dauer eines Auftrags mit den Tempo-Upgrades */
export function recipeDur(s: GameState, id: CofactorId): number {
  return RECIPE[id].dur * Math.pow(1 - (SYNTH_UP.tempo.per ?? 0), s.run.synth.up.tempo ?? 0);
}

export function recipeYield(s: GameState, id: CofactorId): number {
  return Math.round(RECIPE[id].yield * synthMult(s, 'ertrag') * 100) / 100;
}

export function canStart(s: GameState, slot: number, id: CofactorId): boolean {
  if (!synthOpen(s) || slot < 0 || slot >= slotCount(s)) return false;
  if (s.run.synth.slots[slot].order) return false;
  if (!recipeOpen(s, id)) return false;
  return recipeCost(s, id).every((c) => c.ok);
}

/** Auftrag in einem freien Platz starten; Einsatz wird sofort abgezogen */
export function startOrder(s: GameState, slot: number, id: CofactorId): boolean {
  if (!canStart(s, slot, id)) return false;
  const sl = s.run.synth.slots[slot];
  const d = recipeDur(s, id);
  sl.aa = 0;
  for (const c of recipeCost(s, id)) {
    if (c.flow) sl.aa = c.amount.toNumber() / d;
    else take(s, c.res, c.amount);
  }
  sl.order = id;
  sl.left = d;
  sl.total = d;
  sl.last = id;
  return true;
}

/** Laufenden Auftrag abbrechen (Einsatz verfällt); schaltet für den Platz auch das Wiederholen aus (Punkt 225) */
export function cancelOrder(s: GameState, slot: number): boolean {
  const sl = s.run.synth.slots[slot];
  if (!sl?.order) return false;
  sl.repeat = false;
  sl.order = null;
  sl.left = 0;
  sl.total = 0;
  sl.aa = 0;
  return true;
}

/** Aminosäure-Bedarf aller laufenden Aufträge pro Sekunde (wird im Tick vor den Ribosomen abgezweigt) */
export function synthAminoDraw(s: GameState): number {
  const sy = s.run.synth;
  if (!sy || !synthOpen(s)) return 0;
  let a = 0;
  for (const sl of sy.slots) if (sl.order) a += sl.aa ?? 0;
  return a;
}

export function upCost(s: GameState, id: SynthUpId): number {
  const u = SYNTH_UP[id];
  return Math.ceil(u.base * Math.pow(u.ratio, s.run.synth.up[id] ?? 0));
}

/** Fehlende Bedingung eines Synthese-Upgrades als Text, sonst null */
export function upLock(s: GameState, id: SynthUpId): string | null {
  const u = SYNTH_UP[id];
  if (u.stage3 && (s.prestige.stage ?? 1) < 3) return 'Erst als Eukaryot';
  if (u.parent && (s.run.synth.up[u.parent] ?? 0) <= 0) return `Braucht ${SYNTH_UP[u.parent].name}`;
  return null;
}

export function canBuyUp(s: GameState, id: SynthUpId): boolean {
  if (!synthOpen(s) || upLock(s, id)) return false;
  const u = SYNTH_UP[id];
  if ((s.run.synth.up[id] ?? 0) >= u.max) return false;
  return s.run.synth.cof[u.cof] >= upCost(s, id);
}

export function buySynthUp(s: GameState, id: SynthUpId): boolean {
  if (!canBuyUp(s, id)) return false;
  const u = SYNTH_UP[id];
  s.run.synth.cof[u.cof] -= upCost(s, id);
  s.run.synth.up[id] = (s.run.synth.up[id] ?? 0) + 1;
  return true;
}

/** Anzahl freier, nutzbarer Plätze (Abzeichen am Reiter) */
export function freeSlots(s: GameState): number {
  if (!synthOpen(s)) return 0;
  let n = 0;
  for (let i = 0; i < slotCount(s); i++) if (!s.run.synth.slots[i].order) n++;
  return n;
}

// ---------- Ablauf ----------

/**
 * Aufträge laufen in Echtzeit weiter, auch offline (der Offline-Fortschritt ruft den Tick auf).
 * Fertige Aufträge werden gutgeschrieben; mit dem Upgrade „Rückkopplung“ startet der Platz das
 * Rezept neu, sobald der Einsatz da ist.
 */
export function synthTick(s: GameState, dt: number): number {
  if (!synthOpen(s)) return 0;
  const sy = s.run.synth;
  let finished = 0;
  const n = slotCount(s);
  for (let i = 0; i < n; i++) {
    const sl = sy.slots[i];
    let t = dt;
    // Mehrere Runden in einem großen Schritt (offline) nacheinander abarbeiten
    for (let guard = 0; guard < 50 && t > 0; guard++) {
      if (!sl.order) {
        if (sy.up.auto > 0 && sl.repeat && sl.last && startOrder(s, i, sl.last)) continue;
        break;
      }
      const step = Math.min(t, sl.left);
      sl.left -= step;
      t -= step;
      if (sl.left > 1e-9) break;
      sy.cof[sl.order] = Math.round((sy.cof[sl.order] + recipeYield(s, sl.order)) * 100) / 100;
      sl.order = null;
      sl.left = 0;
      sl.total = 0;
      sl.aa = 0;
      finished++;
    }
  }
  sy.done += finished;
  // Feedback 188: Gesamtzähler der fertigen Aufträge (Metabolon)
  if (finished > 0) s.prestige.orders = (s.prestige.orders ?? 0) + finished;
  return finished;
}

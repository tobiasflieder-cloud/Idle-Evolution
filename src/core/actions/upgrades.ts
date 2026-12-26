// Upgrade-Pfade (Ertrag, Sparsamkeit, Spezial), ihre Währung, Meilensteine, Spezialisierung
import { ecoCostMult, ecoMax, META, PATH_STAGGER, PROD, SPEC_LVL, STRUCT, type Gate, type MetaId, type Milestone, type Stage, type StructureId } from '../data';
import { MILESTONES2 } from '../milestones';
import { D, type Num } from '../num';
import type { GameState } from '../state';
import { genomeMult, hasMito, scaleOf, stageOf } from '../tick';
import { gateFor, gateMissing, openGate } from './gates';
import { emit } from './log';
import { buyAmountOf, jumpMult, quote, steep, type BuyAmount, type Quote } from './quotes';

// ---------- Upgrade-Pfade pro Struktur ----------

/** Ertrag (Effizienz), Sparsamkeit (weniger ATP) und Spezial (eigener Effekt) */
export type PathId = 'eff' | 'eco' | 'special';

/** Stand eines Pfads im Spielstand (Spezial nutzt das alte Feld eff2) */
export const pathField = (p: PathId) => (p === 'special' ? 'eff2' : p) as 'eff' | 'eco' | 'eff2';

export function pathLevel(s: GameState, id: StructureId, p: PathId): number {
  return s.run.structures[id][pathField(p)] ?? 0;
}

/** Pfad vorhanden und freigeschaltet (Gen und gestaffelte Stufe, Feedback 122)? */
export function pathUnlocked(s: GameState, id: StructureId, p: PathId): boolean {
  return !!STRUCT[id][p] && pathLock(s, id, p) === null;
}
/** Gibt es den Spezialpfad in dieser Stufe? (Feedback 147: erst als Eukaryot) */
export function specialPathsActive(s: GameState): boolean {
  return stageOf(s) >= 3 && (s.prestige.genes.genomdup ?? 0) > 0;
}
/** Sperrtext für Enzym-Upgrades vor groEL (Punkt 200) */
export const GROEL_LOCK = 'Braucht Enzyme (Gen groEL)';
/** Warum ein Pfad noch gesperrt ist (null = frei) */
export function pathLock(s: GameState, id: StructureId, p: PathId): string | null {
  const d = STRUCT[id];
  if (!d[p]) return 'Kein solcher Pfad';
  const st = s.run.structures[id];
  // Punkt 200: Sparsamkeit und Spezial kosten Enzyme, erst mit groEL
  if ((p === 'eco' || p === 'special') && !s.run.enzymeEra) return GROEL_LOCK;
  if (p === 'eco') {
    if (!(s.prestige.genes.relA > 0)) return 'Gen relA nötig';
    if (st.eff < PATH_STAGGER.ecoFromEff) return `ab Ertrag-Stufe ${PATH_STAGGER.ecoFromEff}`;
  }
  if (p === 'special') {
    // Feedback 147: der Spezialpfad gehört erst zur Stufe Eukaryot (Gen Genomduplikation)
    if (!specialPathsActive(s)) return 'erst als Eukaryot (Gen Genomduplikation)';
    if (d.eco ? (st.eco ?? 0) < PATH_STAGGER.specialFromEco : st.eff < PATH_STAGGER.specialFromEff) {
      return d.eco ? `ab Sparsamkeit-Stufe ${PATH_STAGGER.specialFromEco}` : `ab Ertrag-Stufe ${PATH_STAGGER.specialFromEff}`;
    }
  }
  return null;
}

// ---------- Währung der Upgrades (Feedback 70, ab v0.44.0 Punkt 200) ----------
/**
 * Punkt 200 (v0.45.0): feste Währung je Upgrade statt eines Wechsels mit groEL. Immer Proteine: Ertrag, Enzym-Stufen,
 * Stoffwechsel-Upgrades außer Qualitätskontrolle und Cristae. Immer Enzyme (erst ab groEL kaufbar): Sparsamkeit,
 * Spezial, Proteinqualitätskontrolle, Cristae.
 */
export type UpRes = 'protein' | 'enzym';
/** Art eines Upgrades für die Währung: Pfad, Enzym-Stufe oder Stoffwechsel-Upgrade */
export type UpKind = PathId | 'enzLvl' | MetaId;
export function upRes(kind: UpKind): UpRes {
  if (kind === 'eco' || kind === 'special' || kind === 'qualitaet') return 'enzym';
  if (kind in META && META[kind as MetaId].group === 'mito') return 'enzym';
  return 'protein';
}
/** Phase der Generation (nur noch zur Anzeige und Auswertung): Enzyme freigeschaltet oder nicht */
export function upgradeRes(s: GameState): UpRes {
  return s.run.enzymeEra ? 'enzym' : 'protein';
}
export function upBudget(s: GameState, res: UpRes): Num {
  return res === 'enzym' ? (s.run.enzStock ?? D(0)) : s.run.proteins;
}
/**
 * Grundpreis in der Währung. Enzyme: × `PROD.enzymeCostFactor` × Enzym-Maßstab der Stufe. Proteine: × Protein-Maßstab;
 * Enzym-Stufen und Stoffwechsel-Upgrades (vorher nach groEL in Enzymen) zusätzlich × `PROD.upProtGroel`, sobald
 * groEL die Proteine ×1,6 macht (Punkt 200 c), damit sie nicht relativ billiger werden.
 */
export function upBase(s: GameState, kind: UpKind, base: number): number {
  if (upRes(kind) === 'enzym') return base * PROD.enzymeCostFactor * scaleOf(s, 'enz');
  // Enzym-Stufen und Stoffwechsel-Upgrades: Ausgleich für groEL (c) und Protein-Skala der Stufen 2 und 3 (b)
  const g = kind !== 'eff' && s.run.enzymeEra ? PROD.upProtGroel * scaleOf(s, 'upProt') : 1;
  return base * scaleOf(s, 'prot') * g;
}
export function upPay(s: GameState, res: UpRes, cost: Num) {
  if (res === 'enzym') s.run.enzStock = s.run.enzStock.sub(cost);
  else s.run.proteins = s.run.proteins.sub(cost);
}
/** Welche Währung ein Pfad kostet */
export function pathRes(_s: GameState, p: PathId): UpRes {
  return upRes(p);
}
/** Welche Währung ein Stoffwechsel-Upgrade kostet */
export function metaRes(id: MetaId): UpRes {
  return upRes(id);
}

export function quotePath(s: GameState, id: StructureId, p: PathId, want: BuyAmount = buyAmountOf(s, 'up')): Quote | null {
  const e = STRUCT[id][p];
  if (!e) return null;
  const jumps = p === 'eff' ? STRUCT[id].eff?.jumps : undefined;
  const ratio = p === 'eff' && hasMito(s) ? STRUCT[id].eff?.ratioMito ?? e.ratio : e.ratio;
  // Kostensprünge (Punkt 270) oder Knick der Sparsamkeit (Punkt 278)
  const extra = p === 'eco' ? ecoCostMult : jumps && ((n: number) => jumpMult(jumps, n + 1));
  // Eigene Kaufmenge der Upgrades (Feedback 115, 190)
  return quote(upBudget(s, upRes(p)), upBase(s, p, e.baseCost), steep(s, ratio), pathLevel(s, id, p), want, p === 'eco' ? ecoMax() : Infinity, extra);
}

/** Tor eines Pfads für die nächste Stufe (nur Ertrag hat Tore) */
export function pathGateObj(s: GameState, id: StructureId, p: PathId): Gate | null {
  return p === 'eff' ? openGate(s, STRUCT[id].eff?.gates, pathLevel(s, id, p) + 1) : null;
}

export function pathGate(s: GameState, id: StructureId, p: PathId): string | null {
  if (p !== 'eff') return null;
  return gateFor(s, STRUCT[id].eff?.gates, pathLevel(s, id, p) + 1);
}

export function buyPath(s: GameState, id: StructureId, p: PathId, want?: BuyAmount): boolean {
  if (!pathUnlocked(s, id, p) || pathGate(s, id, p)) return false;
  const q = quotePath(s, id, p, want);
  if (!q || !q.ok) return false;
  upPay(s, upRes(p), q.cost);
  s.run.structures[id][pathField(p)] = pathLevel(s, id, p) + q.n;
  emit({ a: 'path-' + p, id, lvl: pathLevel(s, id, p), cost: q.cost.toString(), res: pathRes(s, p) });
  return true;
}

// Bisherige Namen, damit Aufrufer einfach bleiben
export const quoteEff = (s: GameState, id: StructureId) => quotePath(s, id, 'eff');
export const buyEff = (s: GameState, id: StructureId) => buyPath(s, id, 'eff');

// ---------- Meilensteine und Spezialisierung ----------

/** Nächster benannter Meilenstein einer Struktur (oder null, wenn alle erreicht) */
function msList(id: StructureId, stage: Stage): Milestone[] {
  return (stage >= 2 ? MILESTONES2[id] : undefined) ?? STRUCT[id].milestones ?? [];
}
export function nextMilestone(id: StructureId, count: number, stage: Stage = 1): Milestone | null {
  return msList(id, stage).find((m) => count < m.at) ?? null;
}

/** Anzahl erreichter Meilensteine einer Struktur (Zellbild, Feedback 159) */
export function milestonesReached(id: StructureId, count: number, stage: Stage = 1): number {
  return msList(id, stage).filter((m) => count >= m.at).length;
}

/** Meilensteine, die zwischen zwei Anzahlen erreicht wurden (für Hinweise nach dem Kauf) */
export function milestonesBetween(id: StructureId, before: number, after: number, stage: Stage = 1): Milestone[] {
  return msList(id, stage).filter((m) => before < m.at && after >= m.at);
}

/** Auf 2 gültige Stellen runden (Preise) */
const round2 = (x: number) => { if (x <= 0) return 0; const mag = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / mag) * mag; };
/** Nächste Stufe der Spezialisierung (1 = erster Umbau) */
export function specNext(s: GameState, id: StructureId): number {
  const st = s.run.structures[id];
  return st.spec ? Math.max(1, st.specLvl ?? 1) + 1 : 1;
}
/**
 * Proteinkosten einer Spezialisierung (Feedback 114): beim Start der Generation festgelegt, nämlich aus dem
 * Genom-Bonus (ändert sich im Lauf nicht), nicht mehr aus der laufenden Proteinbildung. Jede weitere Stufe ×30.
 */
export function specProteins(s: GameState, id: StructureId): number {
  const sp = STRUCT[id].spec;
  if (!sp) return 0;
  const base = sp.proteins * scaleOf(s, 'prot') * Math.max(1, Math.pow(genomeMult(s), SPEC_LVL.proteinGenomeExp));
  return round2(base * Math.pow(SPEC_LVL.costMult, specNext(s, id) - 1));
}

/** Biomasse-Kosten der nächsten Spezialisierungs-Stufe (im Maßstab der Stufe) */
export function specBiomass(s: GameState, id: StructureId): number {
  return (STRUCT[id].spec?.biomass ?? 0) * scaleOf(s, 'bio') * Math.pow(SPEC_LVL.costMult, specNext(s, id) - 1);
}

/** Tor einer Spezialisierung: erst das Gen rpoS (Feedback 87), dann die eigene Bedingung */
export const SPEC_GENE: Gate = { type: 'gene', id: 'rpoS' };
export function specGate(s: GameState, id: StructureId): Gate | null {
  if (gateMissing(s, SPEC_GENE)) return SPEC_GENE;
  const g = STRUCT[id].spec?.gate;
  return g && gateMissing(s, g) ? g : null;
}

export function canSpecialize(s: GameState, id: StructureId): { ok: boolean; reason?: string } {
  const sp = STRUCT[id].spec;
  const st = s.run.structures[id];
  if (!sp) return { ok: false, reason: 'Keine Spezialisierung' };
  if (gateMissing(s, SPEC_GENE)) return { ok: false, reason: 'Gen rpoS fehlt' };
  if (st.count < sp.at) return { ok: false, reason: `Ab ${sp.at} Stück möglich` };
  const g = gateMissing(s, sp.gate);
  if (g) return { ok: false, reason: g };
  if (s.run.biomass.lt(specBiomass(s, id)) || s.run.proteins.lt(specProteins(s, id))) return { ok: false, reason: 'Zu wenig Biomasse oder Proteine' };
  return { ok: true };
}

export function specialize(s: GameState, id: StructureId): boolean {
  if (!canSpecialize(s, id).ok) return false;
  s.run.biomass = s.run.biomass.sub(specBiomass(s, id));
  s.run.proteins = s.run.proteins.sub(specProteins(s, id));
  const lvl = specNext(s, id);
  s.run.structures[id].spec = true;
  s.run.structures[id].specLvl = lvl;
  emit({ a: 'spec', id, lvl });
  return true;
}

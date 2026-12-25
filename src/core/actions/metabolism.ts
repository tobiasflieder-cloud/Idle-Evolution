// Enzyme, Stoffwechsel-Upgrades, Gärungswege
import { ENZ, FERMENT, META, PROD, metaCostMult, type EnzymeId, type FermentId, type Gate, type MetaId } from '../data';
import type { GameState } from '../state';
import { RESPIRATION, energyPath, enzymeLevel, enzymePower, foodMult, hasMito, scaleOf, stageOf, transportCap } from '../tick';
import { gateFor, gateMissing, openGate } from './gates';
import { emit } from './log';
import { jumpMult, quote, steep, type Quote } from './quotes';
import { upBase, upBudget, upPay, upRes } from './upgrades';

// ---------- Enzyme ----------

export function enzymeAvailable(s: GameState, id: EnzymeId): boolean {
  return s.run.highestWave >= ENZ[id].requiresWave;
}

/** Proteinkosten für das erste Bilden eines Enzyms (im Maßstab der Stufe) */
export function enzymeCost(s: GameState, id: EnzymeId): number {
  return ENZ[id].cost * scaleOf(s, 'prot');
}

export function buyEnzyme(s: GameState, id: EnzymeId): boolean {
  const c = enzymeCost(s, id);
  if (s.run.enzymes[id] || !enzymeAvailable(s, id) || s.run.proteins.lt(c)) return false;
  s.run.proteins = s.run.proteins.sub(c);
  s.run.enzymes[id] = true;
  emit({ a: 'enzyme', id, lvl: 1, cost: String(c), res: 'protein' });
  return true;
}

/** Nächste Enzym-Stufe (ab Stufe 2) */
export function quoteEnzymeLevel(s: GameState, id: EnzymeId): Quote | null {
  if (!s.run.enzymes[id]) return null;
  const l = ENZ[id].lvl;
  return quote(upBudget(s, 'protein'), upBase(s, 'enzLvl', l.baseCost), steep(s, l.ratio), s.run.enzLvl[id], 1, Infinity, l.jumps && ((n) => jumpMult(l.jumps, n + 2))); // enzLvl 0 = Enzym-Stufe 1
}

export function enzymeLevelGateObj(s: GameState, id: EnzymeId): Gate | null {
  return openGate(s, ENZ[id].lvl.gates, enzymeLevel(s, id) + 1);
}

export function enzymeLevelGate(s: GameState, id: EnzymeId): string | null {
  return gateFor(s, ENZ[id].lvl.gates, enzymeLevel(s, id) + 1);
}

export function buyEnzymeLevel(s: GameState, id: EnzymeId): boolean {
  const q = quoteEnzymeLevel(s, id);
  if (!q || !q.ok || enzymeLevelGate(s, id)) return false;
  upPay(s, 'protein', q.cost);
  s.run.enzLvl[id] += 1;
  emit({ a: 'enzLvl', id, lvl: s.run.enzLvl[id] + 1, cost: q.cost.toString(), res: 'protein' });
  return true;
}

export function quoteMeta(s: GameState, id: MetaId): Quote {
  const d = META[id];
  return quote(upBudget(s, upRes(id)), upBase(s, id, d.baseCost) * scaleOf(s, 'meta'), steep(s, d.ratio), s.run.meta[id], 1, d.max ?? Infinity, d.knick === undefined ? undefined : (n) => metaCostMult(id, n));
}

/** Stoffwechsel-Upgrade in dieser Stufe vorhanden und Tor offen */
export function metaVisible(s: GameState, id: MetaId): boolean {
  const m = META[id];
  if (m.stages && !m.stages.includes(stageOf(s))) return false;
  // Cristae erst mit dem Mitochondrium (v0.53.0: schon in Stufe 2)
  if (m.group === 'mito' && !hasMito(s)) return false;
  return !gateMissing(s, m.gate);
}

export function buyMeta(s: GameState, id: MetaId): boolean {
  const q = quoteMeta(s, id);
  if (!q.ok || !metaVisible(s, id)) return false;
  upPay(s, upRes(id), q.cost);
  s.run.meta[id] += 1;
  emit({ a: 'meta', id, lvl: s.run.meta[id], cost: q.cost.toString(), res: upRes(id) });
  return true;
}

/** Vorschau eines Gärungswegs mit den aktuellen Zahlen (Feedback 58) */
export interface FermentPreview { atp: number; uptake: number; damage: number; growth: number; hp: number }
export function fermentPreview(s: GameState, id: FermentId): FermentPreview {
  const cur = energyPath(s);
  const f = hasMito(s) ? RESPIRATION : FERMENT[id];
  // Punkt 223: Aufnahme = Membran × Nahrung, kein Engpass der Umgebung mehr
  const uptake = (transportCap(s) / cur.uptake) * f.uptake * foodMult(s);
  return { atp: uptake * f.atp, uptake, damage: f.damage, growth: f.growth, hp: f.hp };
}

/** Gärungswege stehen nach der Amylase zur Wahl; Wechsel jederzeit, ohne Kosten. */
export function fermentAvailable(s: GameState): boolean {
  return s.run.enzymes.amylase;
}

export function chooseFerment(s: GameState, id: FermentId): boolean {
  if (!fermentAvailable(s) && id !== 'keine') return false;
  if (s.run.ferment !== id) emit({ a: 'ferment', id });
  s.run.ferment = id;
  return true;
}

// ---------- Vorschau: was bringt ein Enzym? ----------

export interface EffectLine {
  label: string;
  before: number;
  after: number;
  unit: string;
}

export interface EnzymePreview {
  lines: EffectLine[];
  note?: string;
}

export function enzymePreview(s: GameState, id: EnzymeId): EnzymePreview {
  const r = s.run;
  const has = r.enzymes[id];
  if (id === 'amylase') {
    const withA = { ...s, run: { ...r, enzymes: { ...r.enzymes, amylase: true } } } as GameState;
    const without = { ...s, run: { ...r, enzymes: { ...r.enzymes, amylase: false } } } as GameState;
    // Punkt 223: Stärke wirkt als Faktor auf die Aufnahme der Membran
    const cap = transportCap(s);
    const upB = cap * foodMult(without);
    const upA = cap * foodMult(withA);
    return {
      lines: [
        { label: 'Zuckeraufnahme', before: upB, after: upA, unit: 'Glukose/s' },
        { label: 'ATP', before: upB * PROD.glycolysisAtp, after: upA * PROD.glycolysisAtp, unit: 'ATP/s' },
      ],
      note: 'Stärke wirkt auf die Aufnahme der Membran: mehr Membran nutzt sie mit.',
    };
  }
  // Nukleasen: Beutereste → Nukleotide (die einzige Verwertung der Beute, Feedback 135)
  const digest = has ? s.live.lootDigest : r.loot.toNumber() * PROD.lootDigestRate; // Beutereste/s (Näherung)
  const perLoot = PROD.nukleaseNuc * enzymePower(s, id);
  const before = has ? digest * perLoot : 0;
  return {
    lines: [{ label: 'Nukleotide aus Beute', before, after: digest * perLoot, unit: 'Nukleotide/s' }],
    note: `${fmtPer(perLoot)} Nukleotide pro Beuterest. Die Rate gilt für den jetzigen Vorrat an Beuteresten; Nachschub gibt es für besiegte Wellen.`,
  };
}

function fmtPer(x: number): string {
  return x.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

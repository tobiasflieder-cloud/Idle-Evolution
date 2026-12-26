// Vorschau: Wirkung eines Kaufs auf ATP und Aminosäuren
import { GENE, type StructureId } from '../data';
import type { GameState } from '../state';
import { energyBudget, stageOf } from '../tick';
import { milestonesBetween, pathField, type PathId } from './upgrades';

// ---------- Kapazität und Auslastung (Feedback 128) ----------
/** Folgen eines Kaufs für Energie und Aminosäuren: zusätzlicher ATP-Bedarf, Auslastung danach, Aminosäure-Lage */
export interface Impact {
  atp: number;
  /** Auslastung danach und jetzt (über 1 = Mangel) */
  load: number;
  loadNow: number;
  /** Ribosomen: Aminosäure-Bedarf danach und jetzt, dazu die Bildung danach */
  aminoNeed?: number;
  aminoNow?: number;
  aminoHave?: number;
  /** Feedback 161 (Probelauf): trpL zieht die Bildung nach; Faktor danach und Deckel (×(1 + 2 je Stufe)) */
  att?: number;
  attMax?: number;
  /** Der Kauf erreicht mindestens einen Meilenstein (Sprung im Bedarf, Feedback 140) */
  milestone?: boolean;
}

/** Spielstand-Ansicht nach dem Kauf: flache Kopie mit Anzahl bzw. Pfadstufe + n (der echte Stand bleibt unberührt) */
function afterPurchase(s: GameState, id: StructureId, what: 'struct' | PathId, n: number): GameState {
  const st = s.run.structures[id];
  const next = what === 'struct' ? { ...st, count: st.count + n } : { ...st, [pathField(what)]: (st[pathField(what)] ?? 0) + n };
  return { ...s, run: { ...s.run, structures: { ...s.run.structures, [id]: next } } };
}

/**
 * Was ein Kauf für Energie und Aminosäuren bedeutet (Feedback 128, 140): Bedarf vor und nach dem Kauf mit
 * derselben Rechnung wie im Tick (`energyBudget`), also inklusive Meilensteinen, Spezialisierung, Genen und
 * Plasmiden. Ändert der Kauf die Zuckeraufnahme (Membran, Geißel), ändert sich auch das Angebot.
 */
export function impactOf(s: GameState, id: StructureId, what: 'struct' | PathId, n = 1): Impact | null {
  const L = s.live;
  if (n <= 0) return null;
  const dt = 0.1;
  const a = energyBudget(s, dt);
  const b = energyBudget(afterPurchase(s, id, what, n), dt);
  let atp = b.totalDemand - a.totalDemand;
  if (Math.abs(atp) < 1e-12 * Math.max(1, a.totalDemand)) atp = 0;
  const supplyAfter = L.atpSupply + (b.uptake * b.apg - a.uptake * a.apg) + (b.colonyAtp - a.colonyAtp);
  const loadNow = L.atpSupply > 0 ? L.atpDemand / L.atpSupply : 0;
  const load = supplyAfter > 0 ? (L.atpDemand + atp) / supplyAfter : 0;
  const out: Impact = { atp, load, loadNow };
  if (what === 'struct' && milestonesBetween(id, s.run.structures[id].count, s.run.structures[id].count + n, stageOf(s)).length > 0) out.milestone = true;
  if (id === 'ribosom' && b.riboMax !== a.riboMax) {
    const w = L.sinkEff?.wachstum ?? 1;
    const ws = L.sinkEff?.synthese ?? 1;
    out.aminoNeed = b.riboMax;
    out.aminoNow = a.riboMax;
    out.aminoHave = L.aminoProd + L.aminoImport + (b.aminoPot - a.aminoPot) * w + (b.aaPot - a.aaPot) * ws;
    const tl = Math.min(s.prestige.genes.trpL ?? 0, GENE.trpL.max);
    if (tl > 0) { out.att = b.att; out.attMax = 1 + 2 * tl; }
  }
  if (atp === 0 && out.aminoNeed === undefined) return null;
  return out;
}

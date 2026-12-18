// Stammbaum-Linien (Punkt 209, v0.49.0): rechtwinklige Linien nur zwischen nahen Genen, sonst ein Schild am Gen.
// Gemeinsam für die Anzeige (GeneTree.svelte) und die Tests.
import { GENE, genesOf, type GeneId, type Stage } from './data';

/** Ein Punkt im Baum: Spalte (0–3) und Ebene (1 = unten, die Wurzel liegt auf Ebene 0) */
export interface TreePt { col: number; tier: number }

/** Linien nur bis zu diesem Abstand (Spalten und Ebenen); weiter entfernte Eltern stehen als Schild am Gen */
export const MAX_EDGE_COL = 1.5;
export const MAX_EDGE_TIER = 1.5;
/** halbe Breite einer Gen-Karte in Spalten (Karte 22 % bei 25 % je Spalte), breite Karten 34 % */
const HALF_W = 0.44;
const HALF_W_WIDE = 0.68;
/** halbe Höhe einer Gen-Karte in Ebenen (eine Ebene = 100 px, Karten bis gut 70 px hoch) */
const HALF_H = 0.36;
/** Abstand der Linie zum Kartenrand */
const PAD = 0.03;

/** Große Gene (Evolutionsschritte) haben breitere Karten */
export const WIDE_GENES: readonly GeneId[] = ['kernhuelle', 'mito', 'eukaryot', 'zellverbund'];
const halfW = (id: GeneId) => (WIDE_GENES.includes(id) ? HALF_W_WIDE : HALF_W);

const ptOf = (id: GeneId): TreePt => ({ col: GENE[id].col, tier: GENE[id].tier });

/** Liegt ein Linienstück (waagrecht oder senkrecht) unter einer fremden Gen-Karte? */
function hitsCard(a: TreePt, b: TreePt, others: GeneId[]): boolean {
  for (const id of others) {
    const c = ptOf(id);
    const hw = halfW(id) + PAD, hh = HALF_H;
    if (a.col === b.col) {
      if (a.col > c.col - hw && a.col < c.col + hw && Math.min(a.tier, b.tier) < c.tier + hh && Math.max(a.tier, b.tier) > c.tier - hh) return true;
    } else if (a.tier > c.tier - hh && a.tier < c.tier + hh && Math.min(a.col, b.col) < c.col + hw && Math.max(a.col, b.col) > c.col - hw) return true;
  }
  return false;
}

/**
 * Rechtwinklige Linie vom Eltern-Gen zum Gen: senkrecht hoch, Knick in der Lücke zwischen zwei Ebenen, waagrecht,
 * senkrecht hoch. Erst wird die Lücke unter dem Gen versucht, dann die über dem Eltern-Gen.
 * null: zu weit weg oder nur unter einer Karte hindurch möglich (dann Schild statt Linie).
 */
export function edgeRoute(parent: GeneId, child: GeneId): TreePt[] | null {
  const a = ptOf(parent), b = ptOf(child);
  const dt = b.tier - a.tier;
  if (dt < 1 || dt > MAX_EDGE_TIER || Math.abs(a.col - b.col) > MAX_EDGE_COL) return null;
  const stage = GENE[child].stage ?? 1;
  const others = genesOf(stage).map((g) => g.id).filter((id) => id !== parent && id !== child);
  const knicks = dt > 1 ? [b.tier - 0.5, a.tier + 0.5] : [b.tier - 0.5];
  for (const y of knicks) {
    const pts: TreePt[] = a.col === b.col ? [a, b] : [a, { col: a.col, tier: y }, { col: b.col, tier: y }, b];
    let ok = true;
    for (let i = 0; i < pts.length - 1 && ok; i++) if (hitsCard(pts[i], pts[i + 1], others)) ok = false;
    if (ok) return pts;
  }
  return null;
}

/** Linie von der Wurzel (Mitte, Ebene 0) zu einem Gen der untersten Ebene */
export function rootRoute(child: GeneId): TreePt[] {
  const b = ptOf(child);
  const r = { col: 1.5, tier: 0 };
  return [r, { col: r.col, tier: b.tier - 0.5 }, { col: b.col, tier: b.tier - 0.5 }, b];
}

export interface TreeEdge {
  parent: GeneId | null;
  child: GeneId;
  /** Linienzug; null = zu weit weg, das Gen zeigt stattdessen ein Schild „braucht auch: …“ */
  pts: TreePt[] | null;
}

/** Alle Verbindungen eines Stammbaums */
export function treeEdges(stage: Stage): TreeEdge[] {
  return genesOf(stage).flatMap((g): TreeEdge[] =>
    g.parents.length ? g.parents.map((p) => ({ parent: p, child: g.id, pts: edgeRoute(p, g.id) })) : [{ parent: null, child: g.id, pts: rootRoute(g.id) }],
  );
}

/** Eltern eines Gens, die nicht über eine Linie erreichbar sind (Schild am Gen) */
export function farParents(id: GeneId): GeneId[] {
  return GENE[id].parents.filter((p) => !edgeRoute(p, id));
}

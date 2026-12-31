// Gen-Käufe des Simulations-Bots (v0.77.0, Punkte 294/295). Regeln: siehe Kopf von sim.test.ts und docs/design/balancing.md.
import { buyGene, geneCost, geneOpen } from '../actions';
import { GENES, type GeneDef, type GeneId } from '../data';
import type { GameState } from '../state';
import { stageOf } from '../tick';

/** Eine Gen-Stufe aus einem alten Stammbaum darf höchstens diesen Anteil der vorhandenen DNA kosten */
export const OLD_SHARE = 0.05;
/** Stufe 2 mit Mitochondrium: Anteil der DNA je Gen-Stufe im eigenen Baum, der Rest wird für den Eukaryoten gespart */
const SAVE_SHARE = { ziel: 0.02, viel: 0.5 };
/** Ab diesem Anteil des Eukaryot-Preises kauft „DNA zuerst“ nichts mehr, sondern spart */
const DNA_SAVE = 0.4;
const STAGE_GENES = ['kernhuelle', 'mito', 'csaA', 'eukaryot'] as const;

export interface ShopOpts {
  /** Profil „DNA zuerst“ */
  dnaFirst: boolean;
  viel: boolean;
  /** Kampf-Gene alter Stammbäume kaufen */
  oldCombat: boolean;
  onStage: (id: string) => void;
}

const stageGene = (g: GeneDef) => (STAGE_GENES as readonly string[]).includes(g.id);
/** Kampf-Gen eines früheren Stammbaums */
export const isOldCombat = (s: GameState, g: GeneDef): boolean => g.branch === 'kampf' && (g.stage ?? 1) < stageOf(s);

export function shopGenes(s: GameState, gain: number, o: ShopOpts): void {
  const dna = () => s.prestige.dna;
  const lvl = (g: GeneDef) => s.prestige.genes[g.id];
  const cost = (g: GeneDef) => geneCost(s, g.id);
  const allowed = (g: GeneDef) => !stageGene(g) && geneOpen(s, g.id) && (o.oldCombat || !isOldCombat(s, g));
  const cheapest = (l: GeneDef[]) => l.sort((a, b) => cost(a).cmp(cost(b)))[0];
  /** neue Knoten zuerst, sonst die billigste Stufe */
  const newFirst = (l: GeneDef[]) => l.sort((a, b) => (lvl(a) > 0 ? 1 : 0) - (lvl(b) > 0 ? 1 : 0) || cost(a).cmp(cost(b)))[0];
  const early = (ids: GeneId[], share: number) => ids.some((id) => geneOpen(s, id) && geneCost(s, id).lte(dna().mul(share)) && buyGene(s, id));

  for (let k = 0; k < 2000; k++) {
    // 1. nächste Stufe
    const step = STAGE_GENES.find((id) => geneOpen(s, id) && buyGene(s, id));
    if (step) { o.onStage(step); continue; }
    const st = stageOf(s);
    const saving = st === 2 && s.prestige.genes.mito > 0;
    if (o.dnaFirst && saving && dna().gte(geneCost(s, 'eukaryot').mul(DNA_SAVE))) break;
    // 2. alte Stammbäume: billigstes zuerst, je Stufe höchstens OLD_SHARE der DNA
    const old = cheapest(GENES.filter((g) => (g.stage ?? 1) < st && allowed(g) && cost(g).lte(dna().mul(OLD_SHARE))));
    if (old) { if (!buyGene(s, old.id)) break; continue; }
    // 3. eigener Stammbaum
    const own = GENES.filter((g) => (g.stage ?? 1) === st && allowed(g));
    const can = own.filter((g) => cost(g).lte(dna()));
    let c: GeneDef | undefined;
    if (o.dnaFirst && st === 2) {
      c = cheapest(can.filter((g) => g.add || g.count?.to.includes('dna') || g.id === 'topo2')) ?? cheapest(can);
    } else if (st === 1) {
      if (early(['dnaE', 'dnaQ', 'dnaN'], 0.5)) continue;
      c = newFirst(own); // spart auf den nächsten neuen Knoten
    } else if (st === 2) {
      if (early(['histon', 'h3h4'], 0.5) || early(['orc', 'porvor', 'mcm', 'kondensin'], 0.1)) continue;
      c = saving && s.prestige.alpha ? cheapest(can.filter((g) => cost(g).lte(dna().mul(o.viel ? SAVE_SHARE.viel : SAVE_SHARE.ziel)))) : newFirst(own);
    } else {
      // Ist der nächste neue Knoten in Reichweite (höchstens 4-fache DNA des letzten Wechsels), kosten Stufen bis dahin höchstens 5 %
      const next = cheapest(own.filter((g) => lvl(g) === 0));
      const lim = next && cost(next).gt(dna()) && cost(next).lte(gain * 4) ? dna().mul(0.05) : dna();
      c = newFirst(can.filter((g) => cost(g).lte(lim)));
    }
    if (!c || !buyGene(s, c.id)) break;
  }
}

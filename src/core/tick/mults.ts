// Multiplikatoren: Genom, Gene, Strukturen, Enzyme, Zucker, Golgi, Lipide
import {
  ENZ, GENE, GOLGI, META_VAL, metaEff, PARTS, PRESTIGE, PROD, STAGE2, STRUCT, STRUCTURES, TOX, type BoostKind, type EnzymeId, type GeneId,
  type StructureId,
} from '../data';
import { countBonus } from '../counts';
import type { GameState } from '../state';
import { symbiontMult } from '../symbionts';
import { labMult, synthMult } from '../synth';
import { sectionOf, sectionStart } from '../genome';
import { energyPath, toxinActive } from './eukaryote';
import { stageOf } from './stage';

/** Produkt aller Faktoren der Protein-Ausbeute (genauere Translation, Paraloge Gene, Plasmide, groEL) */
export function yieldFactor(s: GameState): number {
  return structMult(s, 'ribosom', 'protOut') * geneMult(s, 'paralog') * (1 + plasmidBonus(s)) * (s.run.enzymeEra ? PROD.groelProtein : 1);
}

/**
 * Feedback 169 (Variante B): Aminosäuren je Protein. Start bei 50 : 1, die Ausbeute-Faktoren senken das
 * Verhältnis bis höchstens 5 : 1 (vollständig genutzte Aminosäuren, kein Verlust durch Fehlfaltung und Abbruch).
 */
export function aminoPerProtein(s: GameState): number {
  return Math.max(PROD.aminoPerProtein, PROD.aminoPerProteinStart / yieldFactor(s));
}

/** Ausbeute-Faktor, ab dem die Grenze 5 : 1 erreicht ist (darüber: Maximum erreicht) */
export function yieldCap(): number {
  return PROD.aminoPerProteinStart / PROD.aminoPerProtein;
}

export function genomeMultFor(genomeKbp: number): number {
  return 1 + PRESTIGE.genomeFactor * Math.pow(Math.max(0, genomeKbp), PRESTIGE.genomeExp);
}

/**
 * Punkt 271 (v0.67.0): Bonus in Stufen. Innerhalb eines Abschnitts fest: Wert der Kurve in seiner Mitte (Schwelle × √2),
 * im Schnitt also wie die Kurve. Vor dem ersten Abschnitt gilt die Kurve selbst.
 */
export function genomeStepFor(kbp: number): number {
  const n = sectionOf(kbp);
  return genomeMultFor(n > 0 ? sectionStart(n) * Math.SQRT2 : kbp);
}

export function genomeMult(s: GameState): number {
  // Punkt 219 (v0.53.0): Ab Stufe 2 zählt der Genom-Bonus abgeschwächt (Potenz), damit die neue Stufe nicht im
  // Nachkauf-Tempo startet. Die Gene (IS-Elemente, Spleißosom, Kohesin) wirken unverändert.
  return genomeMultAt(s, s.prestige.genome.toNumber());
}
/** Genom-Bonus dieser Zelle bei einer anderen Genomgröße (Vorschau) */
export function genomeMultAt(s: GameState, kbp: number): number {
  const pow = stageOf(s) >= 2 ? STAGE2.genomePow : 1;
  return Math.pow(genomeStepFor(kbp), pow) * geneMult(s, 'isel') * geneMult(s, 'spliceo') * geneMult(s, 'kohesin');
}

/** Wirkung eines Gens bei Stufe n (höchstens bis zur Maximalstufe): mult^n, bei `add` 1 + add × n (Punkt 245) */
export function geneFactor(id: GeneId, n: number): number {
  const g = GENE[id];
  const k = Math.max(0, Math.min(n, g.max));
  return g.add ? 1 + g.add * k : Math.pow(g.mult, k);
}

/** Gen, dessen erste Stufe etwas freischaltet: Wirkung erst ab der zweiten Stufe */
export function geneExtra(s: GameState, id: GeneId): number {
  return geneFactor(id, (s.prestige.genes[id] ?? 0) - 1);
}

/** Wirkung eines Gens: Multiplikator hoch Stufe (höchstens bis zur Maximalstufe) */
export function geneMult(s: GameState, id: GeneId): number {
  return groupFactor(id, s.prestige.genes);
}

/**
 * Wirkung einer Gen-Gruppe (Punkt 264): Das Original `id` und seine Teil-Gene tragen zusammen die frühere Wirkung.
 * Additive Anteile summieren sich (1 + Σ add × Stufe), Faktoren multiplizieren sich. Ohne Teil-Gene wie `geneFactor`.
 */
export function groupFactor(id: GeneId, lvls: Partial<Record<GeneId, number>>): number {
  const ids = PARTS[id];
  if (!ids) return geneFactor(id, lvls[id] ?? 0);
  if (GENE[id].add) return ids.reduce((a, g) => a + geneFactor(g, lvls[g] ?? 0) - 1, 1);
  return ids.reduce((a, g) => a * geneFactor(g, lvls[g] ?? 0), 1);
}

/** Enzym-Stufe (0 = nicht gebildet) */
export function enzymeLevel(s: GameState, id: EnzymeId): number {
  return s.run.enzymes[id] ? 1 + (s.run.enzLvl?.[id] ?? 0) : 0;
}

/** Wirkungsfaktor eines Enzyms aus Stufen und Gen crp */
export function enzymePower(s: GameState, id: EnzymeId): number {
  return Math.pow(ENZ[id].lvl.mult, s.run.enzLvl?.[id] ?? 0) * geneMult(s, 'crp');
}

/** Schwankendes Nahrungsangebot (Nährstoffpulse) */
export function envFactor(t: number): number {
  return 1 + PROD.envSwing * Math.sin((2 * Math.PI * t) / PROD.envPeriod);
}

export function plasmidBonus(s: GameState): number {
  return PROD.plasmidBonus * s.run.structures.plasmid.count * structMult(s, 'plasmid', 'plasmid') * geneMult(s, 'tra');
}

export function globalMult(s: GameState): number {
  return genomeMult(s) * (1 + plasmidBonus(s));
}

/** Boost einer Struktur für eine Wirkung: Meilensteine, Spezialisierung und Spezial-Pfad. */
export function structMult(s: GameState, id: StructureId, kind: BoostKind, count = s.run.structures[id].count): number {
  const d = STRUCT[id];
  const st = s.run.structures[id];
  let m = 1;
  for (const ms of d.milestones ?? []) if (count >= ms.at && ms.boosts[kind]) m *= ms.boosts[kind]!;
  // Spezialisierung in Stufen: 1 + (Bonus − 1) × Stufe (Feedback 114)
  if (st.spec && d.spec?.boosts[kind]) m *= 1 + (d.spec.boosts[kind]! - 1) * Math.max(1, st.specLvl ?? 1);
  if (d.special?.kind === kind) m *= Math.pow(d.special.mult, st.eff2 ?? 0);
  return m;
}

export const ECO_MAX = 6;
/** ATP-Bedarf pro Stück nach dem Pfad „Sparsamkeit“ */
export function atpPerUnit(s: GameState, id: StructureId): number {
  const d = STRUCT[id];
  return (d.atp ?? 0) * ecoFactor(s.run.structures[id].eco ?? 0);
}

/**
 * Sparsamkeit: jede Stufe −15 % ATP-Bedarf, höchstens ECO_MAX Stufen (dann ×0,38).
 * Begrenzt, damit Energie nicht bedeutungslos wird (Feedback 51).
 */
export function ecoFactor(n: number): number {
  return Math.pow(0.85, Math.min(n, ECO_MAX));
}

export const effMult = (s: GameState, id: keyof GameState['run']['structures']) => {
  const def = STRUCTURES.find((x) => x.id === id)!;
  return def.eff ? Math.pow(def.eff.mult, s.run.structures[id].eff) : 1;
};

export function transportCap(s: GameState): number {
  return s.run.structures.membran.count * PROD.membranTransport * effMult(s, 'membran') * geneMult(s, 'ptsG') * structMult(s, 'membran', 'uptake') * energyPath(s).uptake * symbiontMult(s, 'chromatophor') * globalMult(s);
}

/**
 * Punkt 223 (v0.53.0): Nur die Membran treibt die Energie. Die Umgebung begrenzt nicht mehr; was sie bietet, wirkt als
 * Faktor auf die Aufnahme der Membran: Stärke (Amylase spaltet sie zu Glukose), Nährstoffpulse und in Stufe 3 die
 * giftigen, aber nährstoffreichen Lebensräume (Cytochrom P450).
 */
export function foodMult(s: GameState, t = s.run.time): number {
  // Stärke: wächst mit der Wirkung der Amylase, aber abflachend (log₂), damit die Nahrung die Energie nicht entwertet (Punkt 222)
  const starch = s.run.enzymes.amylase ? 1 + PROD.starchUptake * (1 + Math.log2(Math.max(1, enzymePower(s, 'amylase')))) : 1;
  const tox = toxinActive(s) ? TOX.envBonus : 1;
  return starch * tox * envFactor(t);
}
/** Zuckeraufnahme (Glukose/s) = Transport der Membran × Nahrung */
export function sugarUptakeOf(s: GameState, t = s.run.time): number {
  return transportCap(s) * foodMult(s, t);
}
/**
 * Punkt 223: Geißeln finden Beute (Chemotaxis). Faktor auf Beutereste und Fremdgene je Sieg. Bei ATP-Mangel schlagen
 * die Geißeln schwächer, aber höchstens auf 60 %.
 */
export function preyMult(s: GameState): number {
  const g = s.run.structures.geissel?.count ?? 0;
  const move = Math.max(0.6, s.live?.sinkEff?.bewegung ?? 1);
  return (1 + PROD.geisselPrey * g * effMult(s, 'geissel') * geneMult(s, 'dynein') * move) * structMult(s, 'geissel', 'loot');
}

/** Golgi-Apparat (Stufe 2): Wirkung je Stück aus Ausbau, Meilensteinen und Gen COPII */
export function golgiWork(s: GameState): number {
  return effMult(s, 'golgi') * structMult(s, 'golgi', 'golgi') * geneMult(s, 'copii');
}
/** Golgi: Faktor auf die Enzyme und auf den Schaden der Jägerzellen */
export function golgiBonus(s: GameState): { enz: number; dmg: number } {
  const n = s.run.structures.golgi?.count ?? 0;
  if (n <= 0) return { enz: 1, dmg: 1 };
  const w = golgiWork(s);
  return { enz: 1 + GOLGI.enzPer * n * w, dmg: 1 + GOLGI.dmgPer * n * w };
}

/** Lipid-Bildung (Stufe 2, Feedback 124): Faktor aus Lipidtröpfchen und Gen Seipin; kein Speicher-Limit */
export function lipidBoost(s: GameState): number {
  return Math.pow(META_VAL.lipidDrop, metaEff('lipidtropfen', s.run.meta.lipidtropfen ?? 0)) * geneMult(s, 'seipin') * synthMult(s, 'carboxylase') * labMult(s, 'lipid') * countBonus(s, 'lipid');
}

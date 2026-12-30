// Atmung und Stufe 3: Sauerstoff, Mitochondrium, Globine, Entgiftung, Lysosomen
import { FERMENT, HYDRO, knickEff, META_VAL, metaEff, MITO, OXY, SOURCE, STRUCT, TOX } from '../data';
import type { GameState } from '../state';
import { symbiontMult } from '../symbionts';
import { effMult, geneExtra, geneMult, globalMult, structMult, sugarUptakeOf } from './mults';
import { stageOf } from './stage';

/** Hat die Zelle ein Mitochondrium? (Feedback 148: wirkt sofort und dauerhaft) */
export function hasMito(s: GameState): boolean {
  return (s.prestige.genes.mito ?? 0) > 0;
}
/** Zellatmung als Energieweg: ersetzt die Gärung, sobald das Mitochondrium da ist */
export const RESPIRATION = { id: 'atmung', name: 'Zellatmung', info: '', atp: MITO.atp, uptake: 1, damage: 1, growth: MITO.biomass, hp: 1 } as const;
/** Aktiver Energieweg: Zellatmung mit Mitochondrium, sonst der gewählte Gärungsweg */
export function energyPath(s: GameState): { atp: number; uptake: number; damage: number; growth: number; hp: number } {
  return hasMito(s) ? RESPIRATION : FERMENT[s.run.ferment ?? 'keine'];
}

// ---------- Stufe 3: Sauerstoff, Mitochondrium, Lysosomen, Entgiftung ----------

/** Sauerstoffkatastrophe (Stufe 3): mehr Sauerstoff in der Umgebung, die Mitochondrien veratmen dauerhaft mehr */
export function envO2(s: GameState): number {
  return s.prestige.o2Event ? OXY.eventMult : 1;
}
/** Sauerstoff je veratmeter Glukose (C₆H₁₂O₆ + 6 O₂); nur noch Anzeige, kein Engpass (Punkt 223) */
export function o2PerGlucose(_s: GameState): number {
  return OXY.o2PerGlc;
}
/**
 * Anteil der aufgenommenen Glukose, den die Mitochondrien veratmen können (0–1). Seit v0.53.0 (Punkt 222/223) der
 * einzige Engpass der Atmung, ab dem Gen Mitochondrium in Stufe 2 und 3. Die Zahl der Mitochondrien wächst mit der
 * Zelle mit; mehr veratmen lassen Gene (Cytochrom-c-Oxidase, TOM/TIM, Mitochondriale Teilung) und die
 * Sauerstoffkatastrophe. Cristae wirken seit v0.62.0 (Punkt 246) nicht mehr hier, sondern auf das ATP je Glukose.
 */
export function mitoShare(s: GameState): number {
  const st = stageOf(s);
  const raw = OXY.mitoShare * (st >= 3 ? OXY.mitoShare3 : 1) * geneMult(s, 'cox') * geneMult(s, 'tomtim') * geneMult(s, 'mitoteil') * envO2(s);
  return Math.min(1, raw);
}
/** Kapazität der Zellatmung (Glukose/s) = Anteil × Zuckeraufnahme */
export function mitoCapacity(s: GameState): number {
  return mitoShare(s) * sugarUptakeOf(s);
}
/**
 * Punkt 223: Globine halten Sauerstoff an den Mitochondrien bereit, so läuft die Atmungskette überall voll aus: mehr ATP
 * je veratmeter Glukose (wirkt immer, Faktor wie bei den Plasmiden additiv je Stück).
 */
export function globinMult(s: GameState): number {
  return 1 + globinSteps(s) * globinStep(s);
}
/** Schritte aus den erreichten Globin-Meilensteinen (Punkt 283); die großen bei 500 und 1000 zählen mehrfach (Punkt 292) */
export function globinSteps(s: GameState): number {
  if (stageOf(s) < 3) return 0;
  const n = s.run.structures.globin?.count ?? 0;
  return STRUCT.globin.milestones!.reduce((a, m) => a + (m.at <= n ? m.boosts.o2 ?? 0 : 0), 0);
}
/** ATP der Atmung je Globin-Meilenstein: fester Schritt, größer mit Häm-Affinität und Gen */
export function globinStep(s: GameState): number {
  return OXY.globinStep * (1 + OXY.globinAff * (s.run.structures.globin?.eff ?? 0)) * (1 + OXY.globinGene * Math.max(0, (s.prestige.genes.globine ?? 0) - 1));
}
/** Flavohämoglobin: Schaden giftiger Gegner */
export function globinDetox(s: GameState): number {
  return Math.pow(OXY.globinDetox, globinSteps(s));
}
/**
 * Punkt 246 (v0.62.0): Cristae vergrößern die innere Membran: Platz für mehr Atmungsketten und ATP-Synthasen, mehr ATP
 * je veratmeter Glukose. Gegenstück zur Membran (mehr Zucker); erhöht den Bedarf nicht.
 */
export function cristaeMult(s: GameState): number {
  return Math.pow(META_VAL.cristae, metaEff('cristae', s.run.meta.cristae ?? 0));
}
/** ATP je veratmeter Glukose */
export function respirationAtp(s: GameState): number {
  return MITO.atp * globinMult(s) * cristaeMult(s) * symbiontMult(s, 'chlorella'); // Punkt 274e: Sauerstoff der Grünalgen
}
/** Leistung einer Organelle im Verhältnis zum Zytoplasma (Anzahl × Ertrag), gedämpft (Punkt 288) */
function sourceShare(s: GameState, id: 'lysosom' | 'ser', boost: number): number {
  const z = s.run.structures.zytoplasma.count * effMult(s, 'zytoplasma');
  const x = (s.run.structures[id]?.count ?? 0) * effMult(s, id) * boost;
  if (stageOf(s) < 3 || z <= 0) return 0;
  return Math.pow(x / z, x > z ? SOURCE.late : SOURCE.pow);
}
/**
 * Punkt 288 (v0.75.0): Aminosäuren aus weiteren Organellen, als Anteil der Bildung im Zytoplasma.
 * Mitochondrium: α-Ketoglutarat und Oxalacetat des Citratzyklus werden zu Glutamat und Aspartat transaminiert.
 * Lysosomen: Autophagie zerlegt alte Proteine; wächst mit Zahl, Saurem pH, Meilensteinen, Hydrolasen und den ATG-Genen.
 */
export function aminoShares(s: GameState): { mito: number; lyso: number } {
  if (stageOf(s) < 3) return { mito: 0, lyso: 0 };
  const hy = 1 + SOURCE.perHydro * (hydroLevel(s, 'gross') + hydroLevel(s, 'wachs') + hydroLevel(s, 'virus'));
  return {
    mito: hasMito(s) ? SOURCE.mito * mitoShare(s) * Math.pow(cristaeMult(s), SOURCE.cristae) : 0,
    lyso: SOURCE.lyso * sourceShare(s, 'lysosom', structMult(s, 'lysosom', 'hydro') * geneExtra(s, 'vatpase') * geneMult(s, 'm6p') * hy) * geneMult(s, 'atg'),
  };
}
/** Punkt 288: Biomasse aus dem glatten ER (Membranlipide fürs Wachstum), als Anteil der Bildung im Zytoplasma */
export function serBioShare(s: GameState): number {
  return SOURCE.ser * sourceShare(s, 'ser', structMult(s, 'ser', 'lipid') * geneExtra(s, 'fas'));
}
/** Entgiftung aktiv (Gen Cytochrom P450, Stufe 3) */
export function toxinActive(s: GameState): boolean {
  return stageOf(s) >= 3 && (s.prestige.genes.p450 ?? 0) > 0;
}
/** Giftlast-Stufe nach höchster Welle und die nächste (angekündigte) Stufe */
export function toxinStep(s: GameState): { step: (typeof TOX.steps)[number]; next: (typeof TOX.steps)[number] | null } {
  const w = s.run.highestWave;
  let i = 0;
  for (let k = 0; k < TOX.steps.length; k++) if (w >= TOX.steps[k].wave) i = k;
  return { step: TOX.steps[i], next: TOX.steps[i + 1] ?? null };
}
/** Giftlast gegen Entgiftung: Deckung und Wirkung auf die Produktion */
export function toxinState(s: GameState): { load: number; detox: number; cover: number; eff: number } {
  if (!toxinActive(s)) return { load: 0, detox: 0, cover: 1, eff: 1 };
  const gm = globalMult(s);
  const load = toxinStep(s).step.load * gm;
  const n = s.run.structures.ser?.count ?? 0;
  const detox = n * TOX.perSer * effMult(s, 'ser') * structMult(s, 'ser', 'detox') * geneExtra(s, 'p450') * gm;
  const cover = load > 0 ? Math.min(1, detox / load) : 1;
  return { load, detox, cover, eff: TOX.floor + (1 - TOX.floor) * cover };
}
/** Hydrolasen-Upgrade (Stufe) */
export function hydroLevel(s: GameState, id: keyof typeof HYDRO): number {
  return s.run.hydro?.[id] ?? 0;
}
/** Wirkung eines Hydrolasen-Upgrades: Faktor hoch wirksame Stufen (über dem Knick ein Drittel, Punkt 283) */
export function hydroMult(s: GameState, id: keyof typeof HYDRO, lvl = hydroLevel(s, id)): number {
  return Math.pow(HYDRO[id].mult, knickEff(HYDRO[id].knick, lvl));
}

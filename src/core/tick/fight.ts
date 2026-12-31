// Kampfwerte: Jägerzelle, Wellen, Prognose, Phagozytose, Fremdgene
import { countBonus } from '../counts';
import { CENZ, CREATURE, DIGEST, FIGHT_TIME, FREMD, GENE, knickCost, knickEff, OLD_COMBAT, PHAGO, TRAIT, TRAIT_BLOCK, wave, type GeneId, type Stage, type TraitId, type WaveDef } from '../data';
import { D, type Num } from '../num';
import type { GameState } from '../state';
import { labMult, synthMult } from '../synth';
import { energyPath, globinDetox, hydroLevel, hydroMult } from './eukaryote';
import { cellFactor } from './colony';
import { geneMult, golgiBonus, preyMult } from './mults';
import { habitatNow } from './reach';
import { fighters, stageOf } from './stage';

/** Welle in der aktuellen Stufe */
export function waveOf(s: GameState, n: number): WaveDef {
  return wave(n, stageOf(s), habitatNow(s));
}

// ---------- Kampfwerte ----------

export interface CreatureStats {
  hp: number;
  dps: number;
  /** Anteil des Schadens, der ankommt (Kapsel senkt ihn) */
  taken: number;
}

/** Ist das ein Kampf-Gen eines früheren Stammbaums, das im Kampf nur noch halb zählt? (OLD_COMBAT) */
export const fightGeneHalf = (s: GameState, id: GeneId): boolean => stageOf(s) >= OLD_COMBAT.from && (GENE[id].stage ?? 1) < stageOf(s);
/** Wirkung eines Schaden- oder LP-Gens im Kampf */
export const fightGene = (s: GameState, id: GeneId, mult = geneMult(s, id)): number => (fightGeneHalf(s, id) ? Math.pow(mult, OLD_COMBAT.pow) : mult);

/** Werte einer Jägerzelle für beliebige Merkmal-Stufen und Ausrüstung (für Vorher/Nachher-Vergleiche). */
export function creatureStatsFor(s: GameState, traits: Record<TraitId, number>): CreatureStats {
  const m = (t: TraitId) => traitMult(t, traits[t]);
  const hp = CREATURE.hp * m('zellwand') * fightGene(s, 'mur') * fightGene(s, 'rpoH') * fightGene(s, 'tubulin') * fightGene(s, 'spektrin') * energyPath(s).hp * synthMult(s, 'cytochrom');
  let dpsOut = CREATURE.dps * m('geissel') * m('toxin') * fightGene(s, 'bacteriocin') * fightGene(s, 'aktin') * fightGene(s, 'myosin') * golgiBonus(s).dmg * energyPath(s).damage;
  // Kampf-Enzyme: Stufenwirkung mit dem Meilenstein-System der Merkmale (alle 10 Stufen ×2)
  const ce = s.run.cEnz ?? { lysozym: 0, katalase: 0 };
  const lys = Math.pow(CENZ.lysozym.mult, ce.lysozym) * Math.pow(TRAIT_BLOCK.mult, Math.floor(ce.lysozym / TRAIT_BLOCK.size));
  const kat = Math.pow(CENZ.katalase.mult, ce.katalase) / Math.pow(TRAIT_BLOCK.mult, Math.floor(ce.katalase / TRAIT_BLOCK.size));
  dpsOut *= lys;
  const taken = kat / m('kapsel');
  // Feedback 188: zählende Boni auf die Kampfkraft (Lebenspunkte und Schaden gleich)
  const cb = countBonus(s, 'kampf') * labMult(s, 'kampf');
  // Punkt 302: NADPH-Oxidase, addiert sich beim Schaden zum Myoglobin
  dpsOut *= labMult(s, 'kampf', 'schaden') / labMult(s, 'kampf');
  // Stufe 4: Schutzzellen. Typ-Stufe und cAMP-Wellen wirken wie bei allen Zelltypen, dazu der Zweig Abwehr
  if (stageOf(s) === 4) {
    const w = cellFactor(s, 'schutz') * geneMult(s, 'tirA') * cb;
    return { hp: hp * w * geneMult(s, 'tgrB'), dps: dpsOut * w * geneMult(s, 'dnaFalle'), taken };
  }
  return { hp: hp * cb, dps: dpsOut * cb, taken };
}

/** Merkmal-Wirkung: kleiner Bonus pro Stufe, alle 10 Stufen ein großer Meilenstein-Bonus. */
export function traitMult(t: TraitId, level: number): number {
  return Math.pow(TRAIT[t].mult, level) * Math.pow(TRAIT_BLOCK.mult, Math.floor(level / TRAIT_BLOCK.size));
}

export function creatureStats(s: GameState): CreatureStats {
  return creatureStatsFor(s, s.run.traits);
}

/**
 * Kampfstärke des Schwarms. Im Kampfmodell gewinnt, wer das größere Produkt aus
 * Gesamt-Lebenspunkten und Gesamt-Schaden hat (Lanchester). Angezeigt wird die Wurzel.
 */
export function squadStrength(s: GameState, cs: CreatureStats = creatureStats(s), creatures = fighters(s)): number {
  return Math.sqrt(creatures * (cs.hp / cs.taken) * creatures * cs.dps);
}

/** Beutereste einer Welle: Geißeln (Chemotaxis, Punkt 223) und Spezial-Pfad der Geißel */
export function waveLoot(s: GameState, n: number): number {
  return waveOf(s, n).loot * preyMult(s) * geneMult(s, 'exo');
}

/** Fremdgene einer Welle (Feedback 136), mit dem Beute-Faktor der Geißeln (Punkt 223). Wellen geben keine Biomasse mehr (Feedback 135). */
export function waveGenes(s: GameState, n: number): number {
  return waveOf(s, n).genes * preyMult(s) * countBonus(s, 'fremdgen');
}

/**
 * Gegner einer Welle mit den Wirkungen der Stufe 3: Lipasen gegen die Wachshülle der Mykobakterien (LP),
 * RNA-Interferenz und Nukleasen im Endosom gegen Viren (Schaden).
 */
export function effectiveWave(s: GameState, n: number): WaveDef {
  const w = waveOf(s, n);
  if (!w.kind) return w;
  let hp = w.hp, dps = w.dps;
  // Punkt 302: Myeloperoxidase, mehr Schaden gegen zähe Gegner (hier: entsprechend weniger Lebenspunkte)
  if (w.tough) hp /= labMult(s, 'zaeh');
  if (w.kind === 'myko') hp *= hydroMult(s, 'wachs');
  if (w.kind === 'virus') dps *= geneMult(s, 'rnai') * hydroMult(s, 'virus');
  // Stufe 4: dieselben Hydrolasen-Upgrades gegen Pilze und Würmer; Katalase wirkt gegen Biofilm-Gifte zusätzlich
  if (w.kind === 'pilz') hp *= hydroMult(s, 'wachs');
  if (w.kind === 'wurm') dps *= hydroMult(s, 'virus');
  if (w.kind === 'gift') dps *= Math.pow(CENZ.katalase.detox ?? 1, s.run.cEnz?.katalase ?? 0);
  // Punkt 283: Globine (Flavohämoglobin) bauen Stickstoffmonoxid und reaktive Gifte ab
  if (w.kind === 'gift' || w.toxic) dps *= globinDetox(s);
  return { ...w, hp, dps };
}
/** Größte Gegnergröße, die verschlungen werden kann (0 = keine Phagozytose) */
export function phagoSize(s: GameState): number {
  if ((s.run.phago ?? 0) <= 0) return 0;
  return hydroLevel(s, 'gross') > 0 ? 2 : 1;
}
/** Phagozytose: Ist diese Welle klein genug und der Schwarm stark genug, wird der Gegner sofort verschlungen */
export function engulfs(s: GameState, n: number, strength = squadStrength(s)): boolean {
  const w = effectiveWave(s, n);
  const size = phagoSize(s);
  if (size <= 0 || w.boss || (w.size ?? 3) > size) return false;
  return strength >= phagoNeed(s) * Math.sqrt(w.hp * w.dps);
}
/**
 * Verdauung im Phagolysosom (Punkt 283): Sekunden der laufenden Bildung, die eine verschlungene Beute bringt. Wächst mit
 * Lysosomen (Zahl und Saurer pH), Hydrolasen-Upgrades und Phagozytose; feste Schritte, addiert.
 */
export function digestSecs(s: GameState): number {
  const l = s.run.structures.lysosom;
  const hy = hydroLevel(s, 'gross') + hydroLevel(s, 'wachs') + hydroLevel(s, 'virus');
  return DIGEST.base * (1 + DIGEST.perLyso * (l?.count ?? 0) + DIGEST.perPh * (l?.eff ?? 0) + DIGEST.perHydro * hy + DIGEST.perPhago * (s.run.phago ?? 0));
}
/** Was eine verschlungene Beute bringt: Biomasse, Aminosäuren, Nukleotide */
export function digest(s: GameState): { biomass: Num; amino: number; nuc: number } {
  const t = digestSecs(s);
  return { biomass: s.live.biomassRate.mul(t), amino: s.live.aminoProd * t, nuc: s.live.nucleotideRate * t };
}
/** Nötige Stärke für die Phagozytose (Anteil der Gegnerstärke) */
export function phagoNeed(s: GameState, lvl = s.run.phago ?? 0): number {
  return PHAGO.need * Math.pow(PHAGO.step, Math.max(0, knickEff(PHAGO.knick, lvl) - 1));
}

/**
 * Kampftempo (Punkt 283, v0.73.0): Faktor auf den Schaden beider Seiten, entscheidet also nie über Sieg oder Niederlage.
 * `kill`/`hold`: Zeit bis zum Sieg bzw. zur Niederlage bei Tempo 1. Bis Stufe 2 fest. Ab Stufe 3 ist der Raum groß und die
 * Beute wehrt sich: Aus der bisherigen Dauer T wird `base` × T^`pow` (Bosse `boss`), nie kürzer als bisher.
 */
export function fightPace(s: GameState, boss: boolean, kill: number, hold: number): number {
  const p = boss ? CREATURE.bossPace : CREATURE.pace;
  if (stageOf(s) < 3 || !Number.isFinite(kill) || kill <= 0) return p;
  // Dauer eines Kampfes, in dem beide Seiten mit ihren Lebenspunkten schwächer werden (Lanchester)
  const lo = Math.min(kill, hold), hi = Math.max(kill, hold);
  const t0 = (Number.isFinite(hi) && hi > 0 ? Math.sqrt(lo * hi) * Math.atanh(Math.min(0.9999, Math.sqrt(lo / hi))) : lo) / p;
  const t1 = Math.max(t0, (boss ? FIGHT_TIME.boss : FIGHT_TIME.base) * Math.pow(t0, FIGHT_TIME.pow));
  return t0 > 0 ? (p * t0) / t1 : p;
}

/**
 * Kampf-Vorhersage für eine Welle (Feedback 141, 145), mit denselben Größen wie `combat`: Schaden und
 * Lebenspunkte der Jägerzellen (Merkmale, Kampf-Enzyme, Gene, Gärungsweg), Lysozym gegen Bosse, ATP im Kampf.
 * `kill`: so lange bräuchten die Zellen, um den Gegner aufzulösen; `hold`: so lange halten sie durch
 * (jeweils bei voller Stärke beider Seiten). Weil im Kampf beide Seiten mit ihren Lebenspunkten schwächer
 * werden (Lanchester), gilt genau: Sieg, wenn `hold` > `kill`.
 */
export function battleForecast(s: GameState, n: number, energy?: number, cs: CreatureStats = creatureStats(s), creatures = fighters(s)): { kill: number; hold: number; win: boolean } {
  const w = effectiveWave(s, n);
  const e = energy ?? (s.live.sinkEff?.kampf ?? 1);
  const bossBonus = w.boss ? Math.pow(CENZ.lysozym.boss ?? 1, s.run.cEnz?.lysozym ?? 0) : 1;
  const ourDps = creatures * cs.dps * bossBonus * e;
  const theirDps = w.dps * cs.taken;
  const kill0 = ourDps > 0 ? w.hp / ourDps : Infinity;
  const hold0 = theirDps > 0 ? (creatures * cs.hp) / theirDps : Infinity;
  const pace = fightPace(s, w.boss, kill0, hold0);
  const kill = kill0 / pace, hold = hold0 / pace;
  return { kill, hold, win: creatures > 0 && hold > kill };
}

/** Fremdgen-Preis einer Stufe (Feedback 136, 142): base × g × ratio^Stufe, g wächst je Generation bis genMax */
export function fremdPrice(s: GameState, c: { base: number; ratio: number }, level: number): number {
  const g = Math.min(FREMD.genMax, 1 + FREMD.genStep * Math.max(0, s.prestige.generation - 1));
  return Math.ceil(c.base * g * Math.pow(c.ratio, level));
}

/** Fremdgen-Preis der nächsten Phagozytose-Stufe, über dem Knick steiler (Punkt 283) */
export function phagoGenes(s: GameState, lvl = s.run.phago ?? 0): number {
  return Math.ceil(fremdPrice(s, { ...PHAGO.fremd, base: stageOf(s) === 4 ? PHAGO.base4 : PHAGO.base3 }, lvl) * knickCost(PHAGO.knick, PHAGO.late, lvl));
}

/** Fremdgen-Preise aller nächsten Kampf-Upgrades (Merkmale, Phagozytose; Kampf-Enzyme ohne Fremdgene seit v0.46.0) */
export function fremdNextPrices(s: GameState): number[] {
  const r = s.run;
  if (fighters(s) <= 0) return [];
  const out = Object.values(r.traits).map((lvl) => fremdPrice(s, FREMD.trait, lvl));
  const ph = r.phago ?? 0;
  if (stageOf(s) >= 3 && (s.prestige.genes.arp23 ?? 0) > 0) out.push(phagoGenes(s, ph));
  return out;
}

/**
 * Schwelle der Restriktionsenzyme (Feedback 153): je eine weitere Stufe aller Kampf-Upgrades, mindestens
 * capMin × billigster Preis. Ohne Jägerzellen 0 (kein Abbau, es kommen ohnehin keine Fremdgene herein).
 */
export function fremdCap(s: GameState): number {
  const p = fremdNextPrices(s);
  if (!p.length) return 0;
  return Math.max(FREMD.capMin * Math.min(...p), p.reduce((a, b) => a + b, 0));
}

/** Restriktionsenzyme bauen überzählige Fremdgene ab; gibt die daraus gewonnenen Nukleotide je Sekunde zurück (Feedback 160) */
export function restriction(s: GameState, dt: number): number {
  const r = s.run;
  const cap = fremdCap(s);
  s.live.fremdCap = cap;
  s.live.fremdDecay = 0;
  s.live.fremdNuc = 0;
  // Schalter in Kampf-Reiter und Optionen (Feedback 154): aus = kein Abbau
  if (s.settings.restriction === false) return 0;
  if (cap <= 0 || !r.fremdgene || r.fremdgene.lte(cap)) return 0;
  const excess = r.fremdgene.sub(cap);
  const keep = excess.mul(Math.pow(0.5, dt / FREMD.halfLife));
  const gone = excess.sub(keep);
  s.live.fremdDecay = dt > 0 ? gone.toNumber() / dt : 0;
  r.fremdgene = D(cap).add(keep);
  // Exonukleasen zerlegen die Schnipsel zu Nukleotiden, die die Zelle wiederverwertet
  const per = FREMD.nucPer * countBonus(s, 'nukleotid');
  r.nucleotides = r.nucleotides.add(gone.mul(per));
  s.live.fremdNuc = s.live.fremdDecay * per;
  return s.live.fremdNuc;
}

/** Stärke einer Welle mit den Wirkungen der Stufe 3 (Wachs, Viren) */
export function waveStrengthFor(s: GameState, n: number): number {
  const w = effectiveWave(s, n);
  return Math.sqrt(w.hp * w.dps);
}

export function waveStrength(n: number, stage: Stage = 1): number {
  const w = wave(n, stage);
  return Math.sqrt(w.hp * w.dps);
}

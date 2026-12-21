import { cycleStep } from './cycles';
import { D } from './num';
import { synthMult, synthTick, freeSlots, synthAminoDraw } from './synth';
import {
  PROD, STRUCTURES, STRUCT, SINKS, CREATURE, TRAIT, TRAIT_BLOCK, CENZ, ASGARD, ALPHA, PRESTIGE, UNLOCK, GENE, ENZ, META_VAL, FERMENT, MITO, GOLGI, STAGE2, STAGE3, FREMD, OXY, TOX, LYSO, SER, HYDRO, PHAGO, WIMPER, MIMI, wave,
  type SinkId, type TraitId, type StructureId, type BoostKind, type GeneId, type EnzymeId, type Stage, type WaveDef,
} from './data';
import { noteEvent, type GameState } from './state';
import { countBonus, noteWin } from './counts';

export type GameEvent =
  | { type: 'bossWait'; wave: number }
  | { type: 'win'; wave: number; name: string; firstTime: boolean; dur: number; engulfed?: boolean }
  | { type: 'o2Event' }
  | { type: 'loss'; wave: number; name: string; dur: number }
  | { type: 'unlock'; text: string }
  | { type: 'synth' }
  /** Replikationszyklus n abgeschlossen (Punkt 194) */
  | { type: 'cycle'; n: number };

// ---------- Stufe ----------

export function stageOf(s: GameState): Stage {
  return s.prestige.stage ?? 1;
}

/** Preis-Maßstab der Stufe (Stufe 1 = 1): Stufe 2 fühlt sich wie ein frischer Start an */
export function scaleOf(s: GameState, res: 'bio' | 'prot' | 'enz' | 'meta' | 'upProt'): number {
  const st = stageOf(s);
  return st === 3 ? STAGE3.scale[res] : st === 2 ? STAGE2.scale[res] : 1;
}

/** Eukaryotische Stufe (Proto-Eukaryot oder Eukaryot): Lipide, Golgi, Fettsäure-Transporter */
export function eukStage(s: GameState): boolean {
  return stageOf(s) >= 2;
}

/** Welle in der aktuellen Stufe */
export function waveOf(s: GameState, n: number): WaveDef {
  return wave(n, stageOf(s));
}

// ---------- Multiplikatoren ----------

/** Bonus aus der Genomgröße. Wächst bewusst langsamer als linear, damit Generationen nicht explodieren. */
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

export function genomeMult(s: GameState): number {
  // Punkt 219 (v0.53.0): Ab Stufe 2 zählt der Genom-Bonus abgeschwächt (Potenz), damit die neue Stufe nicht im
  // Nachkauf-Tempo startet. Die Gene (IS-Elemente, Spleißosom, Kohesin) wirken unverändert.
  const pow = stageOf(s) >= 2 ? STAGE2.genomePow : 1;
  return Math.pow(genomeMultFor(s.prestige.genome.toNumber()), pow) * geneMult(s, 'isel') * geneMult(s, 'spliceo') * geneMult(s, 'kohesin');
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
  return geneFactor(id, s.prestige.genes[id] ?? 0);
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
  return s.run.structures.membran.count * PROD.membranTransport * effMult(s, 'membran') * geneMult(s, 'ptsG') * structMult(s, 'membran', 'uptake') * energyPath(s).uptake * globalMult(s);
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
 * Zelle mit; ausgebaut wird über Cristae (Fläche der Atmungskette, je Generation neu), Gene (Cytochrom-c-Oxidase,
 * TOM/TIM, Mitochondriale Teilung) und die Sauerstoffkatastrophe. Der Schub startet klein und wächst (Punkt 222).
 */
export function mitoShare(s: GameState): number {
  const st = stageOf(s);
  const raw = OXY.mitoShare * (st >= 3 ? OXY.mitoShare3 : 1) * Math.pow(META_VAL.cristae, s.run.meta.cristae ?? 0) * geneMult(s, 'cox') * geneMult(s, 'tomtim') * geneMult(s, 'mitoteil') * envO2(s);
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
  if (stageOf(s) < 3) return 1;
  const n = s.run.structures.globin?.count ?? 0;
  // abflachend (ln): hilft immer etwas, kann die Energie aber nicht entwerten (Punkt 222)
  return 1 + OXY.globinAtp * Math.log(1 + n * effMult(s, 'globin') * structMult(s, 'globin', 'o2') * geneExtra(s, 'globine'));
}
/** ATP je veratmeter Glukose */
export function respirationAtp(s: GameState): number {
  return MITO.atp * globinMult(s);
}
/** Entgiftung aktiv (Gen Cytochrom P450, Stufe 3) */
export function toxinActive(s: GameState): boolean {
  return stageOf(s) === 3 && (s.prestige.genes.p450 ?? 0) > 0;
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
  return Math.pow(META_VAL.lipidDrop, s.run.meta.lipidtropfen ?? 0) * geneMult(s, 'seipin') * synthMult(s, 'carboxylase');
}

// ---------- Kampfwerte ----------

export interface CreatureStats {
  hp: number;
  dps: number;
  /** Anteil des Schadens, der ankommt (Kapsel senkt ihn) */
  taken: number;
}

/** Werte einer Jägerzelle für beliebige Merkmal-Stufen und Ausrüstung (für Vorher/Nachher-Vergleiche). */
export function creatureStatsFor(s: GameState, traits: Record<TraitId, number>): CreatureStats {
  const m = (t: TraitId) => traitMult(t, traits[t]);
  const hp = CREATURE.hp * m('zellwand') * geneMult(s, 'mur') * geneMult(s, 'rpoH') * geneMult(s, 'tubulin') * geneMult(s, 'spektrin') * energyPath(s).hp * synthMult(s, 'cytochrom');
  let dpsOut = CREATURE.dps * m('geissel') * m('toxin') * geneMult(s, 'bacteriocin') * geneMult(s, 'aktin') * geneMult(s, 'myosin') * golgiBonus(s).dmg * energyPath(s).damage;
  // Kampf-Enzyme: Stufenwirkung mit dem Meilenstein-System der Merkmale (alle 10 Stufen ×2)
  const ce = s.run.cEnz ?? { lysozym: 0, katalase: 0 };
  const lys = Math.pow(CENZ.lysozym.mult, ce.lysozym) * Math.pow(TRAIT_BLOCK.mult, Math.floor(ce.lysozym / TRAIT_BLOCK.size));
  const kat = Math.pow(CENZ.katalase.mult, ce.katalase) / Math.pow(TRAIT_BLOCK.mult, Math.floor(ce.katalase / TRAIT_BLOCK.size));
  dpsOut *= lys;
  const taken = kat / m('kapsel');
  // Feedback 188: zählende Boni auf die Kampfkraft (Lebenspunkte und Schaden gleich)
  const cb = countBonus(s, 'kampf');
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
export function squadStrength(s: GameState, cs: CreatureStats = creatureStats(s), creatures = s.run.creatures): number {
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
 * Kampf-Vorhersage für eine Welle (Feedback 141, 145), mit denselben Größen wie `combat`: Schaden und
 * Lebenspunkte der Jägerzellen (Merkmale, Kampf-Enzyme, Gene, Gärungsweg), Lysozym gegen Bosse, ATP im Kampf.
 * `kill`: so lange bräuchten die Zellen, um den Gegner aufzulösen; `hold`: so lange halten sie durch
 * (jeweils bei voller Stärke beider Seiten). Weil im Kampf beide Seiten mit ihren Lebenspunkten schwächer
 * werden (Lanchester), gilt genau: Sieg, wenn `hold` > `kill`.
 */
/**
 * Gegner einer Welle mit den Wirkungen der Stufe 3: Lipasen gegen die Wachshülle der Mykobakterien (LP),
 * RNA-Interferenz und Nukleasen im Endosom gegen Viren (Schaden).
 */
export function effectiveWave(s: GameState, n: number): WaveDef {
  const w = waveOf(s, n);
  if (!w.kind) return w;
  let hp = w.hp, dps = w.dps;
  if (w.kind === 'myko') hp *= Math.pow(HYDRO.wachs.mult, hydroLevel(s, 'wachs'));
  if (w.kind === 'virus') dps *= geneMult(s, 'rnai') * Math.pow(HYDRO.virus.mult, hydroLevel(s, 'virus'));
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
/** Nötige Stärke für die Phagozytose (Anteil der Gegnerstärke) */
export function phagoNeed(s: GameState, lvl = s.run.phago ?? 0): number {
  return PHAGO.need * Math.pow(PHAGO.step, Math.max(0, lvl - 1));
}

export function battleForecast(s: GameState, n: number, energy?: number, cs: CreatureStats = creatureStats(s), creatures = s.run.creatures): { kill: number; hold: number; win: boolean } {
  const w = effectiveWave(s, n);
  const e = energy ?? (s.live.sinkEff?.kampf ?? 1);
  const bossBonus = w.boss ? Math.pow(CENZ.lysozym.boss ?? 1, s.run.cEnz?.lysozym ?? 0) : 1;
  const pace = w.boss ? CREATURE.bossPace : CREATURE.pace;
  const ourDps = creatures * cs.dps * bossBonus * e * pace;
  const theirDps = w.dps * cs.taken * pace;
  const kill = ourDps > 0 ? w.hp / ourDps : Infinity;
  const hold = theirDps > 0 ? (creatures * cs.hp) / theirDps : Infinity;
  return { kill, hold, win: creatures > 0 && hold > kill };
}

/** Fremdgen-Preis einer Stufe (Feedback 136, 142): base × g × ratio^Stufe, g wächst je Generation bis genMax */
export function fremdPrice(s: GameState, c: { base: number; ratio: number }, level: number): number {
  const g = Math.min(FREMD.genMax, 1 + FREMD.genStep * Math.max(0, s.prestige.generation - 1));
  return Math.ceil(c.base * g * Math.pow(c.ratio, level));
}

/** Fremdgen-Preise aller nächsten Kampf-Upgrades (Merkmale, Phagozytose; Kampf-Enzyme ohne Fremdgene seit v0.46.0) */
export function fremdNextPrices(s: GameState): number[] {
  const r = s.run;
  if (r.creatures <= 0) return [];
  const out = Object.values(r.traits).map((lvl) => fremdPrice(s, FREMD.trait, lvl));
  const ph = r.phago ?? 0;
  if (stageOf(s) === 3 && (s.prestige.genes.arp23 ?? 0) > 0 && ph < PHAGO.max) out.push(fremdPrice(s, PHAGO.fremd, ph));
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

/** Restriktionsenzyme bauen fremde DNA über der Schwelle ab (Halbwertszeit FREMD.halfLife) */
/** Restriktionsenzyme bauen überzählige Fremdgene ab; gibt die daraus gewonnenen Nukleotide je Sekunde zurück (Feedback 160) */
function restriction(s: GameState, dt: number): number {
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
  r.nucleotides = r.nucleotides.add(gone.mul(FREMD.nucPer));
  s.live.fremdNuc = s.live.fremdDecay * FREMD.nucPer;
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


// ---------- Energie verteilen ----------

/**
 * Automatische Verteilung: Reicht das ATP nicht, laufen alle Prozesse gleichmäßig langsamer.
 * Feedback 176: Bei Energiemangel drosselt die Zelle zuerst die Proteinsynthese (stringente Antwort bei Bakterien,
 * AMPK/mTOR bei Eukaryoten). Die Ribosomen bekommen nur, was die übrigen Prozesse übrig lassen, damit ein großer
 * Ribosomen-Bedarf nicht das ganze Wachstum lahmlegt.
 */
export function allocate(supply: number, demand: Record<SinkId, number>): Record<SinkId, number> {
  const total = SINKS.reduce((a, k) => a + demand[k.id], 0);
  if (!PROD.atpProteinLast) {
    const f = total > 0 ? Math.min(1, supply / total) : 1;
    return { wachstum: f, protein: f, bewegung: f, kampf: f, synthese: f, faltung: f };
  }
  // Proteinsynthese und Faltung (Chaperone falten nur, was die Ribosomen liefern) bekommen den Rest.
  const last = demand.protein + demand.faltung;
  const rest = total - last;
  // Untergrenze: Auch bei starkem Mangel läuft die Translation gedrosselt weiter, nicht auf null
  // (`PROD.atpProteinFloor` × der Anteil, den sie bei gleichmäßiger Verteilung hätte).
  const fair = total > 0 ? Math.min(1, supply / total) : 1;
  const p = last > 0 ? Math.min(1, Math.max(fair * PROD.atpProteinFloor, (supply - rest) / last)) : 1;
  const f = rest > 0 ? Math.min(1, Math.max(0, supply - last * p) / rest) : 1;
  return { wachstum: f, protein: p, bewegung: f, kampf: f, synthese: f, faltung: p };
}

// ---------- Tick ----------

/**
 * Angebot und Bedarf an Zucker, ATP und Aminosäuren aus dem Spielstand, ohne ihn zu verändern (Feedback 140).
 * Gemeinsam genutzt von `tick` und der Kauf-Vorschau (`impactOf`), damit Vorschau und Spiel immer
 * übereinstimmen, auch über Meilensteine und Boni hinweg. `dt` nur für den Aminosäure-Vorrat (wie im Tick).
 */
/** Punkt 229: Anteil des Aminosäure-Zustroms, den De novo und Labor trotz Vorrang der Ribosomen bekommen dürfen */
export const AMINO_RESERVE = 0.25;

export function energyBudget(s: GameState, dt: number) {
  const r = s.run;
  const st = r.structures;
  const live = s.live;
  const gm = globalMult(s);
  // Zucker → ATP
  const cap = transportCap(s);
  const food = foodMult(s);
  const uptake = cap * food;
  let apg = energyPath(s).atp;
  // Zellatmung (ab dem Gen Mitochondrium): begrenzt nur durch die Kapazität der Mitochondrien (Punkt 223);
  // der Rest wird vergoren (2 ATP). Globine erhöhen das ATP je veratmeter Glukose.
  const s3 = stageOf(s) === 3;
  let respired = 0, mitoCap = 0, o2Glc = 0, o2Used = 0, respAtp = 0;
  if (hasMito(s)) {
    mitoCap = mitoCapacity(s);
    o2Glc = o2PerGlucose(s);
    respAtp = respirationAtp(s);
    respired = Math.min(uptake, mitoCap);
    apg = uptake > 0 ? (respired * respAtp + (uptake - respired) * FERMENT.keine.atp) / uptake : FERMENT.keine.atp;
    o2Used = respired * o2Glc;
  }
  // Biosynthese: NAD⁺ für die Glykolyse (v0.32.0)

  // Bedarf: wächst mit der Arbeit pro Stück (Feedback 51)
  const W = PROD.atpWorkExp;
  const zytoMult = effMult(s, 'zytoplasma');
  // Feedback 191: Das Nukleoid gibt keine Biomasse mehr (nur DNA). Anabolismus-Enzyme: mehr Biomasse, mehr ATP fürs Wachstum.
  const nukBio = 1;
  const anabLvl = r.meta.anabol ?? 0;
  // Globale Boni (Genom, Plasmide) gelten für Angebot und Bedarf gleichermaßen
  const zytoWork = zytoMult * structMult(s, 'zytoplasma', 'biomass') * nukBio;
  const aminoBase = st.zytoplasma.count * PROD.zytoAmino * zytoMult * structMult(s, 'zytoplasma', 'amino') * geneMult(s, 'ilv') * gm;
  const riboWork = effMult(s, 'ribosom') * geneMult(s, 'rrn') * geneMult(s, 'sec61') * structMult(s, 'ribosom', 'ribo');
  // Der Genom-Bonus gilt für Bildung und Verarbeitung der Aminosäuren gleichermaßen (in Generation 1 = 1)
  const gen = genomeMult(s);
  const riboMax = st.ribosom.count * PROD.riboAmino * riboWork * gen;
  // Attenuation (Gen trpL): Warten die Ribosomen auf Aminosäuren, fährt die Zelle die Synthese hoch.
  // Schließt den Großteil der Lücke (Verhältnis hoch 0,85), höchstens ×(1 + 2·Stufe).
  const attLvl = Math.min(s.prestige.genes.trpL ?? 0, GENE.trpL.max);
  const att = attLvl > 0 && aminoBase > 0 ? Math.min(1 + 2 * attLvl, Math.max(1, Math.pow(riboMax / aminoBase, 0.85))) : 1;
  const aminoPot = aminoBase * att * synthMult(s, 'transaminase');
  const meta = r.meta;
  const aaLvl = meta.aaTransport ?? 0;
  // Transporter: +x % der Aminosäure-Bildung je Stufe (wächst mit, Feedback 67)
  const aaPot = aaLvl > 0 ? aminoPot * META_VAL.aaPerLevel * aaLvl : 0;
  const nucLvl = meta.denovo ?? 0;
  // De novo: ein kleiner Anteil des Aminosäure-Stoffwechsels geht in Nukleotide (wächst mit)
  const nucPot = nucLvl > 0 ? aminoPot * META_VAL.nucPerLevel * nucLvl : 0;
  // Feedback 176: Den Vorrat verbrauchen die Ribosomen über etwa eine Minute verteilt. Vorher reichte schon ein kleiner
  // Vorrat für volle Last: Der ATP-Bedarf sprang auf das Mehrfache der Bildung, danach liefen die Aminosäuren leer.
  const aminoAvail = r.amino.toNumber() / Math.max(dt, PROD.aminoStockSec) + aminoPot + aaPot - nucPot;
  const riboLoad = riboMax > 0 ? Math.min(1, aminoAvail / riboMax) : 0;
  const geisselWork = effMult(s, 'geissel');

  // Chaperone (Enzym-Ära): falten einen Teil der neu gebildeten Proteine zu Enzymen
  const chapWork = effMult(s, 'chaperon') * structMult(s, 'chaperon', 'fold') * geneMult(s, 'dnaK') * geneMult(s, 'rpoH');
  const foldMax = r.enzymeEra ? st.chaperon.count * PROD.chapProtein * chapWork * gm : 0;
  const zytoGrowthAtp = st.zytoplasma.count * atpPerUnit(s, 'zytoplasma') * Math.pow(zytoWork, W) * gm;
  // Stufe 2: Fettsäure-Transporter und Golgi arbeiten mit ATP (Verbraucher „Synthese & Transport“)
  const stage2 = stageOf(s) >= 2;
  const fatWork = effMult(s, 'fettsaeure') * structMult(s, 'fettsaeure', 'lipid') * geneMult(s, 'fatp');
  const fatAtp = stage2 ? (st.fettsaeure?.count ?? 0) * atpPerUnit(s, 'fettsaeure') * Math.pow(effMult(s, 'fettsaeure'), W) * gm : 0;
  const golgiAtp = stage2 ? (st.golgi?.count ?? 0) * atpPerUnit(s, 'golgi') * Math.pow(effMult(s, 'golgi'), W) * gm : 0;
  // Stufe 3: Globine, Lysosomen und glattes ER arbeiten mit ATP (Verbraucher „Synthese & Transport“)
  const s3Unit = (id: 'globin' | 'lysosom' | 'ser') => (s3 ? (st[id]?.count ?? 0) * atpPerUnit(s, id) * Math.pow(effMult(s, id), W) * gm : 0);
  const globinAtp = s3Unit('globin'), lysoAtp = s3Unit('lysosom'), serAtp = s3Unit('ser');
  const s2Atp = fatAtp + golgiAtp + globinAtp + lysoAtp + serAtp;
  const fightingNow = r.battle.active && r.battle.cooldown <= 0;
  const demand: Record<SinkId, number> = {
    wachstum: zytoGrowthAtp * (1 + META_VAL.anabAtp * anabLvl),
    protein: st.ribosom.count * atpPerUnit(s, 'ribosom') * riboLoad * Math.pow(riboWork, W) * gen,
    bewegung: st.geissel.count * atpPerUnit(s, 'geissel') * Math.pow(geisselWork, W),
    kampf: fightingNow ? r.creatures * CREATURE.atp : 0,
    // Kosten als Anteil am ATP des Wachstums, damit sie mit der Zelle mitwachsen, aber nicht explodieren
    synthese: zytoGrowthAtp * (META_VAL.aaAtpShare * aaLvl + META_VAL.nucAtpShare * nucLvl) + s2Atp,
    faltung: r.enzymeEra ? st.chaperon.count * atpPerUnit(s, 'chaperon') * Math.pow(chapWork, W) * gm : 0,
  };
  // Punkt 222 (v0.53.0): Mit der Atmung leistet sich die Zelle mehr Gene, Proteine und Membranen (Energie je Gen,
  // Lane & Martin 2010): Der Bedarf wächst mit dem veratmeten Anteil mit. So hilft jeder Ausbau der Mitochondrien,
  // Energie bleibt aber ein spürbares Budget.
  const share = hasMito(s) ? mitoShare(s) : 0;
  const stageAtp = (s3 ? STAGE3.atp : stage2 ? STAGE2.atp : 1) * (1 + OXY.atpPerShare * share);
  if (stageAtp !== 1) for (const k of Object.keys(demand) as SinkId[]) if (k !== 'kampf') demand[k] *= stageAtp;
  const totalDemand = demand.wachstum + demand.protein + demand.bewegung + demand.kampf + demand.synthese + demand.faltung;
  return { cap, food, uptake, apg, zytoMult, nukBio, aminoBase, riboWork, gen, riboMax, att, aminoPot, aaPot, nucPot, riboLoad, foldMax, fatWork, fatAtp, golgiAtp, globinAtp, lysoAtp, serAtp, stage2, s3, demand, totalDemand, gm, respired, mitoCap, o2Glc, o2Used, respAtp, stageAtp };
}

export function tick(s: GameState, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const r = s.run;
  const st = r.structures;
  const live = s.live;
  const gm = globalMult(s);
  const prevMax = r.maxBiomass;

  const { cap, food, uptake, apg, zytoMult, nukBio, riboMax, att, aminoPot, aaPot, nucPot, riboLoad, foldMax, fatWork, fatAtp, golgiAtp, globinAtp, lysoAtp, serAtp, stage2, s3, demand, totalDemand, respired, mitoCap, o2Glc, o2Used, respAtp, stageAtp } = energyBudget(s, dt);
  const tox = toxinState(s);
  const meta = r.meta;

  // Glykogen: Überschuss einlagern, bei Mangel abbauen
  const glyCap = (meta.glykogen ?? 0) * META_VAL.glyStoreSeconds * cap;
  const need = totalDemand / apg; // Glukose/s für vollen Betrieb
  let glyFlow = 0;
  let gly = Math.min(r.glycogen ?? 0, glyCap);
  if (glyCap > 0) {
    if (uptake > need) glyFlow = Math.min(uptake - need, (glyCap - gly) / dt);
    else glyFlow = -Math.min(need - uptake, gly / dt, need * META_VAL.glyMobilize);
    gly += glyFlow * dt;
  }
  r.glycogen = gly;
  // Punkt 239 (v0.58.0): NAD⁺-Pool im Labor, ATP auf das gesamte Angebot
  const supply = (uptake + Math.max(0, -glyFlow)) * apg * countBonus(s, 'atp') * synthMult(s, 'nadpool');
  const eff = allocate(supply, demand);

  // Produktion
  const bioRate = D(st.zytoplasma.count * PROD.zytoBiomass * zytoMult * structMult(s, 'zytoplasma', 'biomass') * gm * nukBio * eff.wachstum * energyPath(s).growth * tox.eff * synthMult(s, 'glykolyse') * countBonus(s, 'biomasse') * (1 + META_VAL.anabBio * (r.meta.anabol ?? 0)) * geneMult(s, 'ftsZ') * geneMult(s, 'tor') * geneMult(s, 'cdk'));
  const aminoProd = aminoPot * eff.wachstum;
  const aminoImport = aaPot * eff.synthese;
  let amino = r.amino.toNumber() + (aminoProd + aminoImport) * dt;
  // Punkt 229 (v0.56.0): Die Ribosomen haben Vorrang, De novo und Labor dürfen sich aber zusammen bis zu AMINO_RESERVE
  // des Zustroms nehmen (sonst bekämen sie nie etwas: die Ribosomen könnten fast immer mehr verarbeiten, als die Zelle
  // bildet). Die Ribosomen erhalten so mindestens 75 %.
  // Punkt 232 (v0.56.1): Innerhalb der Reserve kommt das Labor vor De novo (es braucht mit festen Preisen nur wenig).
  // Reihenfolge: Ribosomen (≥ 75 %) → Labor (nur was die Aufträge brauchen) → De novo (Rest der Reserve).
  const nucWant = nucPot * eff.synthese;
  const synthDraw = synthAminoDraw(s);
  const resCap = AMINO_RESERVE * (aminoProd + aminoImport);
  const labRes = Math.min(synthDraw, resCap);
  const nucRes = Math.min(nucWant, resCap - labRes);
  const aminoUse = Math.max(0, Math.min(riboMax * riboLoad * eff.protein, amino / dt - labRes - nucRes));
  amino -= aminoUse * dt;
  // Labor-Aufträge zweigen ihre Aminosäuren nach und nach ab; reicht es nicht, laufen sie langsamer
  const synthAa = Math.min(synthDraw, amino / dt);
  amino -= synthAa * dt;
  // De-novo-Nukleotidsynthese (Feedback 184): verbraucht wirklich Aminosäuren (Glutamin, Glycin, Aspartat), 1 : 1
  const nucDeNovo = Math.min(nucWant, amino / dt);
  amino -= nucDeNovo * dt;
  const synthAaFrac = synthDraw > 0 ? synthAa / synthDraw : 1;
  // Punkt 235 (v0.57.0): N-terminale Acetylierung (Labor) schützt neue Proteine vor vorzeitigem Abbau
  const proteinRate = (aminoUse / aminoPerProtein(s)) * tox.eff * countBonus(s, 'protein') * synthMult(s, 'acetyl');

  // Beutereste verdauen: nur noch Nukleotide (Nukleasen, Feedback 135)
  let lootDigest = 0;
  let nucRate = 0;
  // Stufe 3: Lysosomen verdauen Beutereste schneller (auch ohne Nukleasen)
  const lysoN = s3 ? (st.lysosom?.count ?? 0) : 0;
  if (r.enzymes.nuklease || lysoN > 0) {
    const l = r.loot.toNumber();
    const rate = PROD.lootDigestRate * (1 + LYSO.digestPer * lysoN * structMult(s, 'lysosom', 'loot'));
    const d = l * (1 - Math.exp(-rate * dt));
    lootDigest = d / dt;
    r.loot = D(Math.max(0, l - d));
    const nn = PROD.nukleaseNuc * (r.enzymes.nuklease ? enzymePower(s, 'nuklease') : 1) * synthMult(s, 'purin');
    r.nucleotides = r.nucleotides.add(d * nn);
    nucRate = lootDigest * nn;
  }
  if (nucDeNovo > 0) {
    const nd = nucDeNovo * synthMult(s, 'purin');
    r.nucleotides = r.nucleotides.add(nd * dt);
    nucRate += nd;
  }

  r.biomass = r.biomass.add(bioRate.mul(dt));
  r.amino = D(Math.max(0, amino));
  // Faltung nur aus dem laufenden Zufluss, nie aus dem Vorrat: Proteine bleiben für Käufe verfügbar
  // Höchstens die Hälfte der neuen Proteine wird gefaltet, sonst blieben keine für Ertrag und Merkmale
  // (entspricht „ausgeglichen“ aus Feedback 77; ein Schalter folgt erst bei Bedarf)
  const foldUse = Math.min(foldMax * eff.faltung, proteinRate * PROD.foldShareMax);
  const enzymeRate = foldUse * PROD.enzymePerProtein * (1 + META_VAL.qualPerLevel * (meta.qualitaet ?? 0)) * golgiBonus(s).enz * geneMult(s, 'srp') * synthMult(s, 'ero1') * countBonus(s, 'enzym');
  // Lysosomen (Stufe 3): bilden Hydrolasen aus einem Teil der neuen Proteine
  let lysoProt = 0, hydroRate = 0;
  if (lysoN > 0) {
    const want = lysoN * LYSO.protein * effMult(s, 'lysosom') * geneExtra(s, 'vatpase') * gm * eff.synthese;
    lysoProt = Math.min(want, Math.max(0, proteinRate - foldUse) * 0.4);
    hydroRate = lysoProt * LYSO.hydroPerProtein * structMult(s, 'lysosom', 'hydro') * geneMult(s, 'm6p');
    r.hydrolases = (r.hydrolases ?? D(0)).add(hydroRate * dt);
  }
  r.proteins = r.proteins.add((proteinRate - foldUse - lysoProt) * dt);
  if (enzymeRate > 0) r.enzStock = (r.enzStock ?? D(0)).add(enzymeRate * dt);

  // Lipide (Stufe 2): kleiner Teil aus dem Zytoplasma, Großteil über Fettsäure-Transporter; begrenzter Speicher
  let lipZ = 0, lipT = 0, lipS = 0;
  if (stage2) {
    const lb = lipidBoost(s);
    lipZ = st.zytoplasma.count * PROD.zytoLipid * zytoMult * eff.wachstum * lb * tox.eff;
    lipT = (st.fettsaeure?.count ?? 0) * PROD.transLipid * fatWork * eff.synthese * lb * tox.eff;
    // Glattes ER (Stufe 3): eigene Synthese
    if (s3) lipS = (st.ser?.count ?? 0) * SER.lipid * effMult(s, 'ser') * structMult(s, 'ser', 'lipid') * geneExtra(s, 'fas') * eff.synthese * lb * tox.eff;
    r.lipids = (r.lipids ?? D(0)).add((lipZ + lipT + lipS) * dt);
  }

  // Kampf
  combat(s, dt, eff.kampf, ev);
  nucRate += restriction(s, dt);
  // Biosynthese: Aufträge laufen weiter (auch offline)
  if (synthTick(s, dt, synthAaFrac) > 0 && freeSlots(s) > 0) ev.push({ type: 'synth' });

  if (r.biomass.gt(r.maxBiomass)) r.maxBiomass = r.biomass;
  r.time += dt;
  // Replikationszyklen (Punkt 194): nach der Produktion prüfen, Nukleotide werden beim Abschluss verbraucht
  for (const n of cycleStep(s)) ev.push({ type: 'cycle', n });

  if (prevMax.lt(UNLOCK.generation) && r.maxBiomass.gte(UNLOCK.generation) && s.prestige.generation === 1) ev.push({ type: 'unlock', text: 'Neu: Generationswechsel' });

  // Live-Werte
  live.sugarUptake = uptake;
  live.transportCap = cap;
  live.foodMult = food;
  live.atpSupply = supply;
  live.atpDemand = totalDemand;
  live.envFactor = envFactor(r.time);
  live.glyCap = glyCap;
  live.glyFlow = glyFlow;
  live.aminoImport = aminoImport;
  live.nucDeNovo = nucDeNovo;
  live.synthAa = synthAa;
  live.atpPerGlucose = apg;
  live.aminoAtt = att;
  live.foldUse = foldUse;
  live.foldMax = foldMax;
  live.enzymeRate = enzymeRate;
  live.proteinNet = proteinRate - foldUse;
  live.sinkDemand = demand;
  live.structAtp = { zytoplasma: demand.wachstum, ribosom: demand.protein, geissel: demand.bewegung, chaperon: demand.faltung, fettsaeure: fatAtp * stageAtp, golgi: golgiAtp * stageAtp, globin: globinAtp * stageAtp, lysosom: lysoAtp * stageAtp, ser: serAtp * stageAtp };
  live.sinkEff = eff;
  live.biomassRate = bioRate;
  live.aminoRate = aminoProd + aminoImport - nucDeNovo - synthAa - aminoUse;
  live.proteinRate = proteinRate;
  live.aminoProd = aminoProd;
  live.aminoUse = aminoUse;
  live.synthAaFrac = synthAaFrac;
  live.riboMax = riboMax;
  live.riboLimit = riboMax <= 0 ? 'none' : riboLoad < 0.98 ? 'amino' : eff.protein < 0.98 ? 'atp' : 'none';
  live.lipidZyto = lipZ;
  live.lipidTrans = lipT;
  live.lipidRate = lipZ + lipT + lipS;
  live.lipidSer = lipS;
  live.o2Used = o2Used;
  live.respAtp = respAtp;
  live.globinMult = globinMult(s);
  live.respired = respired;
  live.mitoCap = mitoCap;
  live.o2PerGlc = o2Glc;
  live.hydroRate = hydroRate;
  live.lysoProtein = lysoProt;
  live.toxLoad = tox.load;
  live.toxDetox = tox.detox;
  live.toxCover = tox.cover;
  live.toxEff = tox.eff;
  live.lootDigest = lootDigest;
  live.nucleotideRate = nucRate;
  live.globalMult = gm;
  return ev;
}

/**
 * Boss-Pause (Feedback 107): Vor einer Boss-Welle, die in dieser Generation noch nicht besiegt ist, hält der
 * Kampf an (auch bei „Automatisch weiter“); der Schwarm spielt so lange die Welle davor und sammelt Beute.
 * Ausnahme: Ist der Schwarm deutlich stärker (mindestens BOSS_PAUSE.clear-fach), geht es ohne Pause weiter,
 * damit leichte Bosse späterer Generationen den Leerlauf nicht anhalten.
 */
export const BOSS_PAUSE = { clear: 3 };
export function bossPauseFor(s: GameState, n: number): boolean {
  const w = waveOf(s, n);
  if (!w.boss || n <= s.run.highestWave) return false;
  return squadStrength(s) < BOSS_PAUSE.clear * waveStrengthFor(s, n);
}

function startWave(s: GameState) {
  const b = s.run.battle;
  const w = effectiveWave(s, b.wave);
  const cs = creatureStats(s);
  b.active = true;
  b.enemyMaxHp = w.hp;
  b.enemyHp = w.hp;
  b.squadMaxHp = s.run.creatures * cs.hp;
  b.squadHp = b.squadMaxHp;
  b.cooldown = 0;
  b.t = 0;
}

function combat(s: GameState, dt: number, energy: number, ev: GameEvent[]) {
  const r = s.run;
  const b = r.battle;
  if (!s.settings.fighting || r.creatures <= 0) {
    b.active = false;
    b.cooldown = 0;
    return;
  }
  if (!b.active) { startWave(s); return; }

  let t = dt;
  while (t > 1e-9) {
    if (b.cooldown > 0) {
      const c = Math.min(b.cooldown, t);
      b.cooldown -= c;
      t -= c;
      if (b.cooldown <= 1e-9) startWave(s);
      continue;
    }
    const h = Math.min(0.25, t);
    t -= h;
    const w = effectiveWave(s, b.wave);
    const cs = creatureStats(s);
    // Phagozytose (Stufe 3): kleine Gegner werden sofort verschlungen
    const engulfed = b.enemyHp > 0 && engulfs(s, b.wave, squadStrength(s, cs));
    // Neue Kreaturen oder Merkmale während des Kampfes übernehmen
    const max = r.creatures * cs.hp;
    if (max > b.squadMaxHp) { b.squadHp += max - b.squadMaxHp; }
    b.squadMaxHp = max;
    b.squadHp = Math.min(b.squadHp, max);

    // Lysozym wirkt gegen gepanzerte Bosse zusätzlich
    const bossBonus = w.boss ? Math.pow(CENZ.lysozym.boss ?? 1, r.cEnz?.lysozym ?? 0) : 1;
    const pace = w.boss ? CREATURE.bossPace : CREATURE.pace;
    const ourDps = r.creatures * cs.dps * bossBonus * energy * (b.squadHp / b.squadMaxHp) * pace;
    const theirDps = w.dps * (b.enemyHp / b.enemyMaxHp) * cs.taken * pace;
    b.t = (b.t ?? 0) + h;
    if (engulfed) b.enemyHp = 0;
    else {
      b.enemyHp -= ourDps * h;
      b.squadHp -= theirDps * h;
    }

    if (b.enemyHp <= 0) {
      const first = b.wave > r.highestWave;
      r.loot = r.loot.add(waveLoot(s, b.wave));
      // Erstsieg-Bonus nur für Welle 1: bezahlt das erste Merkmal (Feedback 141, 152)
      r.fremdgene = (r.fremdgene ?? D(0)).add(waveGenes(s, b.wave) * (first && b.wave === 1 ? FREMD.first : 1));
      if (first) r.highestWave = b.wave;
      if (first) noteWin(s, stageOf(s), b.wave);
      if (stageOf(s) === 1 && b.wave === ASGARD.wave && !s.prestige.asgard) {
        s.prestige.asgard = true;
        noteEvent(s, `Sieg: ${ASGARD.name}`);
        ev.push({ type: 'unlock', text: 'Das Asgard-Archaeon ist besiegt! Die Kernhülle rückt in Reichweite.' });
      }
      if (stageOf(s) === 2 && b.wave === ALPHA.wave && !s.prestige.alpha) {
        s.prestige.alpha = true;
        noteEvent(s, `Sieg: ${ALPHA.name}`);
        ev.push({ type: 'unlock', text: 'Das Alphaproteobakterium ist besiegt! Mit dem Gen Mitochondrium bleibt es in der Zelle.' });
      }
      if (stageOf(s) === 3) {
        if (b.wave === WIMPER.wave && !s.prestige.wimper) {
          s.prestige.wimper = true;
          noteEvent(s, `Sieg: ${WIMPER.name}`);
          ev.push({ type: 'unlock', text: 'Das Wimpertierchen ist besiegt! Ein Räuber auf Augenhöhe weniger.' });
        }
        if (b.wave === MIMI.wave && !s.prestige.mimi) {
          s.prestige.mimi = true;
          noteEvent(s, `Sieg: ${MIMI.name}`);
          ev.push({ type: 'unlock', text: 'Das Mimivirus ist besiegt! Der Zellverbund rückt näher (kommt bald).' });
        }
        if (b.wave >= OXY.eventWave && !s.prestige.o2Event) {
          s.prestige.o2Event = true;
          noteEvent(s, 'Sauerstoffkatastrophe');
          ev.push({ type: 'o2Event' });
        }
      }
      ev.push({ type: 'win', wave: b.wave, name: w.name, firstTime: first, dur: b.t ?? 0, engulfed });
      if (b.lastBoss && b.lastBoss.wave === b.wave) b.lastBoss = { wave: 0, hp: 0 };
      if (s.settings.autoAdvance) {
        if (b.farm > 0) b.farm -= 1;
        else if (b.bossWait) { /* wartet auf „Kampf beginnen“: Welle davor weiter spielen */ }
        else if (bossPauseFor(s, b.wave + 1)) { b.bossWait = b.wave + 1; ev.push({ type: 'bossWait', wave: b.wave + 1 }); }
        else b.wave += 1;
      }
      b.cooldown = CREATURE.pauseAfterWin;
      b.enemyHp = 0;
    } else if (b.squadHp <= 0) {
      ev.push({ type: 'loss', wave: b.wave, name: w.name, dur: b.t ?? 0 });
      // Fortschritt beim Boss merken (Feedback 108): „Boss bei 62 % Lebenspunkten“
      if (w.boss) b.lastBoss = { wave: b.wave, hp: Math.max(0, b.enemyHp / b.enemyMaxHp) };
      if (s.settings.autoAdvance && b.wave > 1) {
        b.wave -= 1;
        b.farm = CREATURE.farmAfterLoss;
      }
      b.squadHp = 0;
      b.cooldown = CREATURE.recoverAfterLoss;
    }
  }
}

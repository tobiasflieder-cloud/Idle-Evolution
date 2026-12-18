import { cycleDnaMult } from './cycles';
import { D, costSeries, affordable, fmtMass, fmt as fmtNum, type Num } from './num';
import { synthMult } from './synth';
import {
  STRUCT, STRUCTURES, TRAITS, COMBAT_ENZ, STAGE2_STRUCT, STAGE2, STAGE3, STAGE3_SPECIAL, PHAGO, HYDRO, type HydroUpId, MIMI, WIMPER, PATH_STAGGER, SPEC_LVL, ENZ, TRAIT, TRAIT2, GENE, META, FERMENT, CENZ, ASGARD, ALPHA, LIPID, FREMD, type CombatEnzId, type Milestone, CREATURE, PRESTIGE, CYCLE, PROD, TAP, DNA_BOOST, GENE_SCALE, TEMPO, type DnaBoostId,
  type StructureId, type EnzymeId, type TraitId, type GeneId, type Gate, type GateAt, type MetaId, type FermentId, type StructureDef, type Stage,
} from './data';
import { MILESTONES2 } from './milestones';
import { newRun, noteEvent, CHRONICLE_MAX, type GameState, type ChronEntry } from './state';
import { genomeMult, envSupply, transportCap, structMult, geneMult, enzymeLevel, enzymePower, ECO_MAX, stageOf, scaleOf, energyBudget, energyPath, hasMito, RESPIRATION, fremdPrice } from './tick';

// ---------- Spielprotokoll (Feedback 118): jede Spieleraktion als Ereignis ----------
/** Ereignis einer Spieleraktion: a = Art, id, neue Stufe, Anzahl, Kosten (als Text) und Währung */
export interface ActionEvent { a: string; id?: string; lvl?: number; n?: number; cost?: string; res?: string; mode?: string; bulk?: string; /** Fremdgene (Feedback 136) */ fg?: string }
let actionHook: ((e: ActionEvent) => void) | null = null;
let bulkCtx: string | null = null;
/** Die Oberfläche hängt hier das Protokoll an; der Kern bleibt ohne Abhängigkeit (Simulation: kein Haken). */
export function setActionHook(fn: ((e: ActionEvent) => void) | null) { actionHook = fn; }
/** Während des Auto-Kaufs keine Spieleraktionen ins Protokoll (wie bisher bei den Strukturen, Punkt 206) */
let autoCtx = false;
function emit(e: ActionEvent) { if (actionHook && !autoCtx) actionHook(bulkCtx ? { ...e, bulk: bulkCtx } : e); }

// ---------- Stufe 2: Umbau der Strukturen (gleiche Zahlen, eukaryotische Texte) ----------

/** Struktur mit den Texten der aktuellen Stufe */
export function structDef(s: GameState, id: StructureId): StructureDef {
  const d = STRUCT[id];
  const st = stageOf(s);
  if (st < 2) return d;
  const o = STAGE2_STRUCT[id];
  const merged: StructureDef = { ...d, ...o, milestones: MILESTONES2[id] ?? d.milestones };
  // Stufe 3: Spezial-Pfad mit eukaryotischen Inhalten (Gen Genomduplikation)
  const sp = st === 3 ? STAGE3_SPECIAL[id] : undefined;
  if (sp && merged.special) merged.special = { ...merged.special, label: sp.label, info: sp.info };
  return merged;
}
/** Gibt es die Struktur in dieser Stufe? (Plasmide nur in Stufe 1, Golgi ab Stufe 2, neue Organellen der Stufe 3 erst mit ihrem Gen) */
export function structureInStage(s: GameState, d: StructureDef): boolean {
  if (d.stages && !d.stages.includes(stageOf(s))) return false;
  return !d.gene || (s.prestige.genes[d.gene] ?? 0) > 0;
}
/** Strukturen der aktuellen Stufe */
export function structuresOf(s: GameState): StructureDef[] {
  return STRUCTURES.filter((d) => structureInStage(s, d)).map((d) => structDef(s, d.id));
}
/** Merkmal-Name und -Text der aktuellen Stufe (keine Zellwand beim Eukaryoten) */
export function traitText(s: GameState, id: TraitId): { name: string; info: string } {
  return stageOf(s) >= 2 ? TRAIT2[id] : { name: TRAIT[id].name, info: TRAIT[id].info };
}

// ---------- Tore (Feedback 54) ----------

/** Fehlende Bedingung eines Tors als Text („Nukleasen Stufe 2“), oder null, wenn erfüllt. */
export function gateMissing(s: GameState, g: Gate | undefined): string | null {
  if (!g) return null;
  const r = s.run;
  switch (g.type) {
    case 'wave': return r.highestWave >= g.level ? null : `Welle ${g.level} besiegen`;
    case 'enzyme': return enzymeLevel(s, g.id) >= g.level ? null : `${ENZ[g.id].name} Stufe ${g.level}`;
    case 'trait': return r.traits[g.id] >= g.level ? null : `Merkmal ${TRAIT[g.id].name} Stufe ${g.level}`;
    case 'structure': return r.structures[g.id].count >= g.level ? null : `${g.level} ${structWord(g.id, g.level, stageOf(s))}`;
    case 'gene': return (s.prestige.genes[g.id] ?? 0) > 0 ? null : `Gen ${GENE[g.id].name}`;
    case 'boss': return s.prestige.asgard ? null : `Sieg über das ${ASGARD.name}`;
    case 'alpha': return s.prestige.alpha ? null : `Sieg über das ${ALPHA.name}`;
    case 'mimi': return s.prestige.mimi ? null : `Sieg über das ${MIMI.name}`;
    case 'generation': return genGateOk(s, g) ? null : genGateText(g);
  }
}

/** Generation innerhalb der aktuellen Stufe (Stufe 1: die Generationsnummer; danach ab dem Wechsel der Stufe gezählt) */
export function stageGeneration(s: GameState): number {
  return s.prestige.generation - (s.prestige.stageStart ?? 1) + 1;
}
const STAGE_WORD: Record<number, string> = { 2: 'Proto-Eukaryot', 3: 'Eukaryot' };
function genGateOk(s: GameState, g: { level: number; stage: Stage }): boolean {
  return stageOf(s) > g.stage || stageGeneration(s) >= g.level;
}
/** „ab Generation 3“ bzw. „ab der 5. Generation als Eukaryot“ (Feedback 156) */
export function genGateText(g: { level: number; stage: Stage }): string {
  return g.stage === 1 ? `ab Generation ${g.level}` : `ab der ${g.level}. Generation als ${STAGE_WORD[g.stage]}`;
}

/** Plural/Singular der Strukturen für Sätze wie „Braucht 3 Nukleoide“ */
const STRUCT_WORD: Record<StructureId, [string, string]> = {
  zytoplasma: ['Zytoplasma', 'Zytoplasma'],
  membran: ['Zellmembran', 'Zellmembran'],
  ribosom: ['Ribosom', 'Ribosomen'],
  geissel: ['Geißel', 'Geißeln'],
  plasmid: ['Plasmid', 'Plasmide'],
  nukleoid: ['Nukleoid', 'Nukleoide'],
  chaperon: ['Chaperon', 'Chaperone'],
  fettsaeure: ['Fettsäure-Transporter', 'Fettsäure-Transporter'],
  golgi: ['Golgi-Stapel', 'Golgi-Stapel'],
  globin: ['Globin', 'Globine'],
  lysosom: ['Lysosom', 'Lysosomen'],
  ser: ['Glattes ER', 'Glattes ER'],
};
const STRUCT_WORD2: Partial<Record<StructureId, [string, string]>> = {
  membran: ['Plasmamembran', 'Plasmamembran'],
  ribosom: ['Raues ER', 'Raues ER'],
  geissel: ['Geißel', 'Geißeln'],
  nukleoid: ['Zellkern-Ausbaustufe', 'Zellkern-Ausbaustufen'],
};
export function structWord(id: StructureId, n: number, stage: Stage = 1): string {
  return ((stage >= 2 && STRUCT_WORD2[id]) || STRUCT_WORD[id])[n === 1 ? 0 : 1];
}

/** Tor als ganzer Satz mit Ort und Sprungziel (Feedback 65) */
export interface GateInfo {
  /** „Braucht 3 Nukleoide“ */
  need: string;
  /** „Zelle-Tab, du hast 0“ */
  where: string;
  tab: 'zelle' | 'stoffwechsel' | 'kampf' | 'generation';
  /** Element, das beim Sprung hervorgehoben wird */
  focus: string;
}
export function gateInfo(s: GameState, g: Gate): GateInfo {
  const r = s.run;
  switch (g.type) {
    case 'wave': return { need: `Braucht Sieg über Welle ${g.level}`, where: `Kampf-Tab, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'enzyme': return { need: `Braucht ${ENZ[g.id].name} Stufe ${g.level}`, where: `Stoffwechsel-Tab, ${enzymeLevel(s, g.id) > 0 ? `du hast Stufe ${enzymeLevel(s, g.id)}` : 'noch nicht gebildet'}`, tab: 'stoffwechsel', focus: `enz-${g.id}` };
    case 'trait': return { need: `Braucht Merkmal ${TRAIT[g.id].name} Stufe ${g.level}`, where: `Kampf-Tab, du hast Stufe ${r.traits[g.id]}`, tab: 'kampf', focus: `trait-${g.id}` };
    case 'structure': return { need: `Braucht ${g.level} ${structWord(g.id, g.level, stageOf(s))}`, where: `Zelle-Tab, du hast ${r.structures[g.id].count}`, tab: 'zelle', focus: `struct-${g.id}` };
    case 'alpha': return { need: `Braucht einen Sieg über das ${ALPHA.name}`, where: `Kampf-Tab, Welle ${ALPHA.wave}, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'boss': return { need: `Braucht einen Sieg über das ${ASGARD.name}`, where: `Kampf-Tab, Welle ${ASGARD.wave}, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'mimi': return { need: `Braucht einen Sieg über das ${MIMI.name}`, where: `Kampf-Tab, Welle ${MIMI.wave}, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'gene': return { need: `Braucht Gen ${GENE[g.id].name} im Stammbaum`, where: 'Reiter Evolution, mit DNA nach dem Generationswechsel', tab: 'generation', focus: 'tree' };
    case 'generation': {
      const n = stageGeneration(s);
      return { need: `Erst ${genGateText(g)}`, where: g.stage === 1 ? `jetzt Generation ${n}` : `jetzt die ${n}.`, tab: 'generation', focus: 'tree' };
    }
  }
}

/** Erstes offenes Tor einer Liste für die nächste Stufe */
export function openGate(s: GameState, gates: GateAt[] | undefined, nextLevel: number): Gate | null {
  for (const g of gates ?? []) if (nextLevel >= g.from && gateMissing(s, g.need)) return g.need;
  return null;
}

/** Tor für die nächste Stufe (Stufe = jetzige Stufe + 1) */
export function gateFor(s: GameState, gates: GateAt[] | undefined, nextLevel: number): string | null {
  for (const g of gates ?? []) if (nextLevel >= g.from) {
    const m = gateMissing(s, g.need);
    if (m) return m;
  }
  return null;
}

export interface Quote {
  n: number; // wie viele Käufe
  cost: Num;
  ok: boolean;
  /** Stufe 2: zusätzlich Lipide als Baumaterial */
  lipids?: Num;
  /** Kampf-Upgrades: zusätzlich Fremdgene (Feedback 136) */
  genes?: Num;
}

export type BuyAmount = 1 | 5 | 10 | 'max';
/** Bereich mit eigener Kaufmenge (Feedback 190): Strukturen, Upgrades (Ertrag/Sparsamkeit/Spezial), Kampf (Jägerzellen) */
export type BuyArea = 'struct' | 'up' | 'fight';
/** ×10 und Max erst ab Generation 3 (Feedback 112), in Stufe 2 immer */
export function buyAmountOf(s: GameState, area: BuyArea = 'struct'): BuyAmount {
  if (s.prestige.generation < 3 && stageOf(s) === 1) return 1;
  const st = s.settings;
  return area === 'up' ? st.buyUp ?? 1 : area === 'fight' ? st.buyFight ?? st.buyAmount : st.buyAmount;
}
export function setBuyAmount(s: GameState, area: BuyArea, v: BuyAmount): void {
  if (area === 'up') s.settings.buyUp = v;
  else if (area === 'fight') s.settings.buyFight = v;
  else s.settings.buyAmount = v;
}

function quote(budget: Num, base: number, ratio: number, owned: number, want: 1 | 5 | 10 | 'max', max = Infinity): Quote {
  const room = Math.max(0, max - owned);
  let n: number;
  if (want === 'max') n = Math.min(room, Math.max(1, affordable(budget, base, ratio, owned)));
  else n = Math.min(room, want);
  if (n <= 0) return { n: 0, cost: D(0), ok: false };
  const cost = costSeries(base, ratio, owned, n);
  return { n, cost, ok: budget.gte(cost) };
}

// ---------- Tempo späterer Generationen (Feedback 80) ----------
/**
 * Ab Generation 2 wachsen alle Kosten steiler: Der Anstieg pro Stufe (ratio − 1) wird mit
 * 1 + RATIO_STEP · (Generation − 1) multipliziert, höchstens ×RATIO_MAX. Generation 1 bleibt unverändert.
 * So gibt es nach einer Pause weniger Käufe und keine Kaufkaskaden.
 */
export function steep(s: GameState, ratio: number): number {
  const k = Math.min(TEMPO.max, 1 + TEMPO.step * Math.max(0, s.prestige.generation - 1));
  return 1 + (ratio - 1) * k;
}

// ---------- Strukturen ----------

/**
 * Lipide als Baumaterial (Stufe 2): Membran-Strukturen brauchen ab dem 10. Stück zusätzlich Lipide,
 * ab dem 50. Stück dreimal so viel. Summe für die Stücke owned … owned + n − 1.
 */
export function lipidCostFor(s: GameState, id: StructureId, owned: number, n: number): Num {
  const base = STRUCT[id].lipid;
  if (stageOf(s) < 2 || !base) return D(0);
  let sum = 0;
  for (let k = owned; k < owned + n; k++) {
    if (k + 1 < LIPID.from) continue;
    sum += base * Math.pow(LIPID.ratio, k + 1 - LIPID.from) * (k + 1 >= LIPID.bigFrom ? LIPID.bigMult : 1);
  }
  return D(sum);
}

export function quoteStructure(s: GameState, id: StructureId, want: BuyAmount = buyAmountOf(s, 'struct')): Quote {
  const d = STRUCT[id];
  if (!structureUnlocked(s, id)) return { n: 0, cost: D(0), ok: false };
  const owned = s.run.structures[id].count;
  const sc = scaleOf(s, 'bio');
  if (owned === 0 && d.firstCost) {
    const cost = D(d.firstCost * sc);
    return { n: 1, cost, ok: s.run.biomass.gte(cost) };
  }
  const q = quote(s.run.biomass, d.baseCost * sc, steep(s, d.costRatio), owned, want);
  if (stageOf(s) < 2 || !d.lipid) return q;
  // Lipide begrenzen „Max“ zusätzlich
  let n = q.n;
  let lip = lipidCostFor(s, id, owned, n);
  if (want === 'max') {
    while (n > 1 && lip.gt(s.run.lipids)) { n--; lip = lipidCostFor(s, id, owned, n); }
  }
  const cost = n === q.n ? q.cost : costSeries(d.baseCost * sc, steep(s, d.costRatio), owned, n);
  return { n, cost, lipids: lip, ok: n > 0 && s.run.biomass.gte(cost) && s.run.lipids.gte(lip) };
}

/** Kosten fürs Freischalten (im Maßstab der Stufe) */
export function unlockCostOf(s: GameState, id: StructureId): number {
  return STRUCT[id].unlockCost * scaleOf(s, 'bio');
}

/** Freigeschaltet: von Anfang an da (Kosten 0), per Klick freigeschaltet oder schon gebaut. */
export function structureUnlocked(s: GameState, id: StructureId): boolean {
  return STRUCT[id].unlockCost === 0 || s.run.unlocked[id] || s.run.structures[id].count > 0 || knownFree(s, id);
}

/**
 * Feedback 164: Ab der Stufe Eukaryot startet jede Generation mit allen bekannten Strukturen freigeschaltet
 * (Anzahl 0, kein Freikauf): alles aus Bakterium und Proto-Eukaryot sowie Eukaryot-Strukturen, die schon
 * einmal freigeschaltet waren. Stufe 1 und 2 unverändert.
 */
export function knownFree(s: GameState, id: StructureId): boolean {
  if (stageOf(s) < 3 || !structureInStage(s, STRUCT[id])) return false;
  const st = STRUCT[id].stages;
  if (!st || st.some((x) => x < 3)) return true;
  return !!s.prestige.known?.[id];
}

/** Eukaryot-Strukturen, die in dieser Generation freigeschaltet sind, für die folgenden merken */
function rememberKnown(s: GameState) {
  if (stageOf(s) < 3) return;
  s.prestige.known ??= {} as GameState['prestige']['known'];
  for (const d of STRUCTURES) if (s.run.unlocked[d.id] || s.run.structures[d.id].count > 0) s.prestige.known[d.id] = true;
}

/** Sichtbar (gebaut oder als Freischalt-Karte), sobald der Stoffwechsel läuft. Zytoplasma immer. */
export function structureVisible(s: GameState, id: StructureId): boolean {
  if (!structureInStage(s, STRUCT[id])) return false;
  if (id === 'chaperon') return s.run.enzymeEra && s.run.structures.zytoplasma.count > 0;
  return id === 'zytoplasma' || s.run.structures.zytoplasma.count > 0;
}

export function unlockStructure(s: GameState, id: StructureId): boolean {
  if (structureUnlocked(s, id) || !structureVisible(s, id)) return false;
  const c = unlockCostOf(s, id);
  if (s.run.biomass.lt(c)) return false;
  s.run.biomass = s.run.biomass.sub(c);
  s.run.unlocked[id] = true;
  rememberKnown(s);
  // Freischalten gibt direkt das erste Stück
  if (s.run.structures[id].count === 0) s.run.structures[id].count = 1;
  emit({ a: 'unlock', id, cost: String(c), res: 'biomasse' });
  return true;
}

/** Tippen auf die Zelle: Nahrung aufnehmen, wird sofort zu Biomasse. Gibt den Zuwachs zurück. */
export function tap(s: GameState): Num {
  const base = TAP.base * genomeMult(s) * scaleOf(s, 'bio');
  const fromRate = s.live.biomassRate.mul(TAP.rateSeconds);
  const gain = fromRate.gt(base) ? fromRate : D(base);
  s.run.biomass = s.run.biomass.add(gain);
  if (s.run.biomass.gt(s.run.maxBiomass)) s.run.maxBiomass = s.run.biomass;
  emit({ a: 'tap' });
  return gain;
}

/** Kampf ist frei, sobald die Stärkequelle erschlossen ist (oder ab der 2. Generation). */
export function combatUnlocked(s: GameState): boolean {
  return s.run.enzymes.amylase || s.prestige.generation > 1;
}

export function buyStructure(s: GameState, id: StructureId): boolean {
  const q = quoteStructure(s, id);
  if (!q.ok) return false;
  s.run.biomass = s.run.biomass.sub(q.cost);
  if (q.lipids) s.run.lipids = s.run.lipids.sub(q.lipids);
  s.run.structures[id].count += q.n;
  emit({ a: 'struct', id, lvl: s.run.structures[id].count, n: q.n, cost: q.cost.toString(), res: 'biomasse', mode: String(buyAmountOf(s)) });
  return true;
}

// ---------- Upgrade-Pfade pro Struktur ----------

/** Ertrag (Effizienz), Sparsamkeit (weniger ATP) und Spezial (eigener Effekt) */
export type PathId = 'eff' | 'eco' | 'special';

/** Stand eines Pfads im Spielstand (Spezial nutzt das alte Feld eff2) */
const pathField = (p: PathId) => (p === 'special' ? 'eff2' : p) as 'eff' | 'eco' | 'eff2';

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
function upBudget(s: GameState, res: UpRes): Num {
  return res === 'enzym' ? (s.run.enzStock ?? D(0)) : s.run.proteins;
}
/**
 * Grundpreis in der Währung. Enzyme: × `PROD.enzymeCostFactor` × Enzym-Maßstab der Stufe. Proteine: × Protein-Maßstab;
 * Enzym-Stufen und Stoffwechsel-Upgrades (vorher nach groEL in Enzymen) zusätzlich × `PROD.upProtGroel`, sobald
 * groEL die Proteine ×1,6 macht (Punkt 200 c), damit sie nicht relativ billiger werden.
 */
function upBase(s: GameState, kind: UpKind, base: number): number {
  if (upRes(kind) === 'enzym') return base * PROD.enzymeCostFactor * scaleOf(s, 'enz');
  // Enzym-Stufen und Stoffwechsel-Upgrades: Ausgleich für groEL (c) und Protein-Skala der Stufen 2 und 3 (b)
  const g = kind !== 'eff' && s.run.enzymeEra ? PROD.upProtGroel * scaleOf(s, 'upProt') : 1;
  return base * scaleOf(s, 'prot') * g;
}
function upPay(s: GameState, res: UpRes, cost: Num) {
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
  // Eigene Kaufmenge der Upgrades (Feedback 115, 190)
  return quote(upBudget(s, upRes(p)), upBase(s, p, e.baseCost), steep(s, e.ratio), pathLevel(s, id, p), want, p === 'eco' ? ECO_MAX : Infinity);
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

/**
 * Proteinkosten einer Spezialisierung (Feedback 72): mindestens der Grundwert, sonst so viele Proteine,
 * wie die Ribosomen in SPEC_PROTEIN_SECONDS bilden können (Kapazität, begrenzt durch die Aminosäuren; auf 2 Stellen gerundet).
 * So bleibt der Protein-Anteil auch in späteren Generationen fordernd; in Generation 1 gilt meist der Grundwert.
 */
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
  const sp = STRUCT[id].spec!;
  s.run.biomass = s.run.biomass.sub(specBiomass(s, id));
  s.run.proteins = s.run.proteins.sub(specProteins(s, id));
  const lvl = specNext(s, id);
  s.run.structures[id].spec = true;
  s.run.structures[id].specLvl = lvl;
  emit({ a: 'spec', id, lvl });
  return true;
}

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
  return quote(upBudget(s, 'protein'), upBase(s, 'enzLvl', l.baseCost), steep(s, l.ratio), s.run.enzLvl[id], 1);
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
  return quote(upBudget(s, upRes(id)), upBase(s, id, d.baseCost) * scaleOf(s, 'meta'), steep(s, d.ratio), s.run.meta[id], 1, d.max);
}

/** Stoffwechsel-Upgrade in dieser Stufe vorhanden und Tor offen */
export function metaVisible(s: GameState, id: MetaId): boolean {
  const m = META[id];
  if (m.stages && !m.stages.includes(stageOf(s))) return false;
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
export interface FermentPreview { atp: number; uptake: number; damage: number; growth: number; hp: number; limitedByFood: boolean }
export function fermentPreview(s: GameState, id: FermentId): FermentPreview {
  const cur = energyPath(s);
  const f = hasMito(s) ? RESPIRATION : FERMENT[id];
  const cap = (transportCap(s) / cur.uptake) * f.uptake;
  const env = s.live.envSupply;
  const uptake = Math.min(cap, env);
  return { atp: uptake * f.atp, uptake, damage: f.damage, growth: f.growth, hp: f.hp, limitedByFood: env < cap };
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

// ---------- Kampf ----------

export function quoteCreature(s: GameState, want: BuyAmount = buyAmountOf(s, 'fight')): Quote {
  if (!combatUnlocked(s)) return { n: 0, cost: D(0), ok: false };
  return quote(s.run.biomass, CREATURE.baseCost * geneMult(s, 'quorum') * scaleOf(s, 'bio'), steep(s, CREATURE.costRatio), s.run.creatures, want);
}

export function buyCreature(s: GameState): boolean {
  const q = quoteCreature(s);
  if (!q.ok) return false;
  s.run.biomass = s.run.biomass.sub(q.cost);
  s.run.creatures += q.n;
  emit({ a: 'creature', lvl: s.run.creatures, n: q.n, cost: q.cost.toString(), res: 'biomasse', mode: String(buyAmountOf(s, 'fight')) });
  return true;
}

/** Fremdgen-Kosten einer Merkmal-Stufe (Feedback 136, 142; Kampf-Enzyme seit v0.46.0 ohne Fremdgene, Punkt 202) */
export function genesFor(s: GameState, kind: 'trait', level: number): Num {
  return D(fremdPrice(s, FREMD[kind], level));
}

export function quoteTrait(s: GameState, id: TraitId): Quote {
  const d = TRAIT[id];
  const q = quote(s.run.proteins, d.baseCost * scaleOf(s, 'prot'), steep(s, d.ratio), s.run.traits[id], 1);
  const genes = genesFor(s, 'trait', s.run.traits[id]);
  return { ...q, genes, ok: q.ok && (s.run.fremdgene ?? D(0)).gte(genes) };
}

// ---------- Kampf-Enzyme (Feedback 78): nur in der Enzym-Ära, bezahlt nur mit Enzymen (Punkt 202) ----------
export function quoteCombatEnz(s: GameState, id: CombatEnzId): Quote {
  const d = CENZ[id];
  return quote(s.run.enzStock ?? D(0), d.baseCost * scaleOf(s, 'enz'), steep(s, d.ratio), s.run.cEnz?.[id] ?? 0, 1);
}

export function buyCombatEnz(s: GameState, id: CombatEnzId): boolean {
  if (!s.run.enzymeEra || s.run.creatures <= 0) return false;
  const q = quoteCombatEnz(s, id);
  if (!q.ok) return false;
  s.run.enzStock = s.run.enzStock.sub(q.cost);
  s.run.cEnz[id] += 1;
  emit({ a: 'cenz', id, lvl: s.run.cEnz[id], cost: q.cost.toString(), res: 'enzym' });
  return true;
}

// ---------- Stufe 3: Phagozytose (Gen Arp2/3) und Hydrolasen-Upgrades ----------

/** Phagozytose verfügbar: Stufe Eukaryot, Gen Arp2/3, mindestens eine Jägerzelle */
export function phagoOpen(s: GameState): boolean {
  return stageOf(s) === 3 && (s.prestige.genes.arp23 ?? 0) > 0 && s.run.creatures > 0;
}
export function quotePhago(s: GameState): Quote {
  const lvl = s.run.phago ?? 0;
  const q = quote(s.run.enzStock ?? D(0), PHAGO.baseCost * scaleOf(s, 'enz'), steep(s, PHAGO.ratio), lvl, 1, PHAGO.max);
  const genes = D(fremdPrice(s, PHAGO.fremd, lvl));
  return { ...q, genes, ok: q.ok && (s.run.fremdgene ?? D(0)).gte(genes) };
}
export function buyPhago(s: GameState): boolean {
  if (!phagoOpen(s)) return false;
  const q = quotePhago(s);
  if (!q.ok) return false;
  s.run.enzStock = s.run.enzStock.sub(q.cost);
  s.run.fremdgene = s.run.fremdgene.sub(q.genes!);
  s.run.phago = (s.run.phago ?? 0) + 1;
  emit({ a: 'phago', lvl: s.run.phago, cost: q.cost.toString(), res: 'enzym', fg: q.genes!.toString() });
  return true;
}

/** Hydrolasen-Upgrades: ab dem ersten Lysosom (Gen V-ATPase) */
export function hydroOpen(s: GameState): boolean {
  return stageOf(s) === 3 && (s.run.structures.lysosom?.count ?? 0) > 0 && s.run.creatures > 0;
}
export function quoteHydro(s: GameState, id: HydroUpId): Quote {
  const d = HYDRO[id];
  return quote(s.run.hydrolases ?? D(0), d.baseCost * scaleOf(s, 'prot'), steep(s, d.ratio), s.run.hydro?.[id] ?? 0, 1, d.max);
}
export function hydroGate(s: GameState, id: HydroUpId): string | null {
  if (id === 'gross' && (s.run.phago ?? 0) <= 0) return 'Phagozytose';
  return gateMissing(s, HYDRO[id].gate);
}
export function buyHydro(s: GameState, id: HydroUpId): boolean {
  if (!hydroOpen(s) || hydroGate(s, id)) return false;
  const q = quoteHydro(s, id);
  if (!q.ok) return false;
  s.run.hydrolases = s.run.hydrolases.sub(q.cost);
  s.run.hydro[id] = (s.run.hydro[id] ?? 0) + 1;
  emit({ a: 'hydro', id, lvl: s.run.hydro[id], cost: q.cost.toString(), res: 'hydrolase' });
  return true;
}

/** Tor: Merkmale erst, wenn es mindestens eine Jägerzelle gibt (Feedback 59) */
export function traitGate(s: GameState): string | null {
  return s.run.creatures > 0 ? null : 'erste Jägerzelle';
}

export function buyTrait(s: GameState, id: TraitId): boolean {
  const q = quoteTrait(s, id);
  if (!q.ok || traitGate(s)) return false;
  s.run.proteins = s.run.proteins.sub(q.cost);
  s.run.fremdgene = s.run.fremdgene.sub(q.genes!);
  s.run.traits[id] += 1;
  emit({ a: 'trait', id, lvl: s.run.traits[id], cost: q.cost.toString(), res: 'protein', fg: q.genes!.toString() });
  return true;
}

// ---------- Generationswechsel ----------

export interface DnaFactor {
  id: string;
  label: string;
  /** Basis: absoluter Wert; sonst Multiplikator */
  value: number;
  detail: string;
}

/** Aufschlüsselung der DNA-Ausbeute: Basis aus der Biomasse × Faktoren. */
export function dnaBreakdown(s: GameState, maxBio?: Num): { total: number; raw: number; factors: DnaFactor[]; below: boolean; preview: number; previewRaw: number } {
  const r = s.run;
  const mb = maxBio ?? r.maxBiomass;
  // Basis aus der Biomasse, flacht nach oben ab (Punkt 214). Länger spielen lohnt sich, immer etwas weniger.
  // Stufe 2: Schwelle im Maßstab der Stufe, die DNA-Formel rechnet weiter wie in Stufe 1 (große Zahlen wie am Ende der Bakterienzeit)
  const below = mb.lt(minBiomassOf(s));
  const baseFor = (m: Num) => dnaBaseOf(m, stageOf(s));
  const base = below ? 0 : baseFor(mb);
  const factors: DnaFactor[] = [
    { id: 'biomasse', label: 'Maximale Biomasse', value: base, detail: below ? `zählt erst ab ${fmtMassShort(D(minBiomassOf(s)))}` : `Basis aus ${fmtMassShort(mb)}` },
    // Punkt 194 (v0.42.0): Replikationszyklen statt „Besiegte Wellen“
    { id: 'zyklen', label: 'Replikationszyklen', value: cycleDnaMult(r.cycles ?? 0), detail: (r.cycles ?? 0) <= CYCLE.dnaKnee ? `${r.cycles ?? 0} × +${Math.round(CYCLE.dnaPer * 100)} %` : `${CYCLE.dnaKnee} × +${Math.round(CYCLE.dnaPer * 100)} %, ${(r.cycles ?? 0) - CYCLE.dnaKnee} × +${Math.round(CYCLE.dnaPerLate * 100)} %` },
    { id: 'nukleoid', label: stageOf(s) >= 2 ? 'Zellkern' : 'Nukleoide', value: 1 + nukDnaPer(s) * r.structures.nukleoid.count, detail: `${r.structures.nukleoid.count} × +${fmtNum(nukDnaPer(s) * 100)} %` },
    { id: 'polymerase', label: DNA_BOOST.polymerase.name, value: dnaBoostMult('polymerase', r.dnaBoost.polymerase), detail: `Stufe ${r.dnaBoost.polymerase}` },
    { id: 'replikation', label: DNA_BOOST.replikation.name, value: dnaBoostMult('replikation', r.dnaBoost.replikation), detail: `Stufe ${r.dnaBoost.replikation}` },
  ];
  if (s.prestige.genes.dnaE > 0) factors.push({ id: 'dnaE', label: 'Gen dnaE', value: geneMult(s, 'dnaE'), detail: `Stufe ${s.prestige.genes.dnaE}` });
  if (s.prestige.genes.gyrA > 0) factors.push({ id: 'gyrA', label: 'Gen gyrA', value: geneMult(s, 'gyrA'), detail: `Stufe ${s.prestige.genes.gyrA}` });
  if (stageOf(s) === 2) factors.push({ id: 'euk', label: 'Eukaryotisches Genom', value: STAGE2.dna, detail: 'größeres Genom als ein Bakterium' });
  if (stageOf(s) === 3) factors.push({ id: 'euk', label: 'Eukaryotisches Genom', value: STAGE3.dna, detail: 'lineare Chromosomen, noch mehr DNA' });
  if ((s.prestige.genes.telomer ?? 0) > 0) factors.push({ id: 'telomer', label: 'Gen Telomerase', value: geneMult(s, 'telomer'), detail: `Stufe ${s.prestige.genes.telomer}` });
  if ((s.prestige.genes.histon ?? 0) > 0) factors.push({ id: 'histon', label: 'Gen Histone', value: geneMult(s, 'histon'), detail: `Stufe ${s.prestige.genes.histon}` });
  if ((s.run.synth?.up?.methyl ?? 0) > 0) factors.push({ id: 'methyl', label: 'Methionin-Synthase (B12)', value: synthMult(s, 'methyl'), detail: `Stufe ${s.run.synth.up.methyl}` });
  const raw = factors.reduce((a, f) => a * f.value, 1);
  // Punkt 214 (v0.51.0): keine Rekord-Dämpfung mehr; die Basis flacht von selbst ab (dnaBaseOf).
  // Vorschau unter der Schwelle (Feedback 177): so viel DNA gäbe es mit genau der Schwellen-Biomasse
  const pRaw = below ? factors.slice(1).reduce((a, f) => a * f.value, baseFor(D(minBiomassOf(s)))) : raw;
  const preview = Math.floor(pRaw);
  return { total: Math.floor(raw), raw, factors, below, preview, previewRaw: pRaw };
}

/**
 * Punkt 194: DNA beim Wechsel jetzt und nach dem nächsten Replikationszyklus (gleiche Biomasse).
 * Unter der Schwelle die Vorschau an der Schwelle.
 */
export function dnaNextCycle(s: GameState): { now: number; next: number } {
  const b = dnaBreakdown(s);
  const n = s.run.cycles ?? 0;
  const k = cycleDnaMult(n + 1) / cycleDnaMult(n);
  const rawNow = b.below ? b.previewRaw : b.raw;
  const now = b.below ? b.preview : b.total;
  const raw = rawNow * k;
  return { now, next: Math.floor(raw) };
}

/** Faktor einer DNA-Investition (Feedback 171: linear statt exponentiell; Punkt 214: ab Stufe knee flacher) */
export function dnaBoostMult(id: DnaBoostId, lvl: number): number {
  const d = DNA_BOOST[id];
  return 1 + d.add * Math.min(lvl, d.knee) + d.addLate * Math.max(0, lvl - d.knee);
}

/** Zuwachs der nächsten Stufe einer DNA-Investition */
export function dnaBoostStep(id: DnaBoostId, lvl: number): number {
  const d = DNA_BOOST[id];
  return lvl < d.knee ? d.add : d.addLate;
}

/**
 * Punkt 214 (v0.51.0): DNA-Basis aus der maximalen Biomasse, ohne Rekord-Vergleich. Bis x₀ (Stufe 1: dnaFlatFrom,
 * Stufe 2 und 3: dnaFlatFromEuk) wie dnaBase × x^dnaExp, darüber sinkt der Exponent mit der Größe:
 * Die Basis steigt immer weiter, nur immer langsamer.
 */
export function dnaBaseOf(m: Num, stage = 1): number {
  const x = m.div(PRESTIGE.minBiomass).toNumber();
  if (!(x > 0)) return 0;
  const x0 = stage >= 2 ? PRESTIGE.dnaFlatFromEuk : PRESTIGE.dnaFlatFrom;
  if (x <= x0) return PRESTIGE.dnaBase * Math.pow(x, PRESTIGE.dnaExp);
  const k = PRESTIGE.dnaFlat;
  return PRESTIGE.dnaBase * Math.pow(x0, PRESTIGE.dnaExp) * Math.pow(1 + Math.log(x / x0) / k, PRESTIGE.dnaExp * k);
}

/** DNA-Faktor der Stufe (eukaryotisches Genom) */
export function stageDnaOf(s: GameState): number {
  const st = stageOf(s);
  return st === 3 ? STAGE3.dna : st === 2 ? STAGE2.dna : 1;
}

/**
 * Feedback 197 (v0.44.0): Grenzertrag eines weiteren Ribosoms bei Aminosäure-Mangel mit trpL. Die Attenuation hebt
 * die Bildung mit dem Bedarf (Verhältnis hoch 0,85), darum steigt die Proteinbildung um ((n+1)/n)^0,85, solange die
 * Obergrenze ×(1 + 2·Stufe) nicht erreicht ist. null: kein trpL, kein Mangel oder Obergrenze erreicht.
 */
export function trpLRiboGain(s: GameState): { gain: number; att: number; max: number } | null {
  const lvl = Math.min(s.prestige.genes.trpL ?? 0, GENE.trpL.max);
  const n = s.run.structures.ribosom.count;
  const L = s.live;
  if (lvl <= 0 || n <= 0 || L.riboLimit !== 'amino') return null;
  const max = 1 + 2 * lvl;
  const att = L.aminoAtt ?? 1;
  if (att >= max - 1e-9) return null;
  const next = Math.min(max, att * Math.pow((n + 1) / n, 0.85));
  return { gain: next / att - 1, att, max };
}

/** DNA-Bonus pro Nukleoid (Meilensteine und Gen gyrA) */
export function nukDnaPer(s: GameState): number {
  return PROD.nukleoidDna * structMult(s, 'nukleoid', 'nukDna') * geneMult(s, 'topo2') * geneMult(s, 'nup');
}

export function dnaGain(s: GameState): number {
  return dnaBreakdown(s).total;
}

/**
 * Feedback 180: grobe Hochrechnung der DNA beim Wechsel in `sec` Sekunden, wenn die Biomasse mit der
 * aktuellen Rate weiterwächst (ohne weitere Käufe). Unter der Schwelle 0.
 */
export function dnaGainIn(s: GameState, sec: number): number {
  const r = s.run;
  const grown = r.biomass.add(s.live.biomassRate.max(0).mul(sec));
  return dnaBreakdown(s, grown.gt(r.maxBiomass) ? grown : r.maxBiomass).total;
}

function fmtMassShort(x: Num): string {
  return fmtMass(x);
}

export function quoteDnaBoost(s: GameState, id: DnaBoostId): Quote {
  const d = DNA_BOOST[id];
  const budget = d.res === 'protein' ? s.run.proteins : s.run.nucleotides;
  return quote(budget, d.baseCost * scaleOf(s, 'prot'), d.ratio, s.run.dnaBoost[id], 1);
}

export function buyDnaBoost(s: GameState, id: DnaBoostId): boolean {
  const q = quoteDnaBoost(s, id);
  if (!q.ok) return false;
  if (DNA_BOOST[id].res === 'protein') s.run.proteins = s.run.proteins.sub(q.cost);
  else s.run.nucleotides = s.run.nucleotides.sub(q.cost);
  s.run.dnaBoost[id] += 1;
  emit({ a: 'dnaBoost', id, lvl: s.run.dnaBoost[id], cost: q.cost.toString(), res: DNA_BOOST[id].res });
  return true;
}

/** Wechsel nur, wenn die Schwelle im Moment vorhanden ist (Feedback 52). Die Ausbeute hängt am Höchststand. */
/** Schwelle für den Generationswechsel (im Maßstab der Stufe) */
export function minBiomassOf(s: GameState): number {
  return PRESTIGE.minBiomass * scaleOf(s, 'bio');
}

export function canPrestige(s: GameState): boolean {
  return s.run.biomass.gte(minBiomassOf(s)) && dnaGain(s) > 0;
}

export function prestige(s: GameState): number {
  const gain = dnaGain(s);
  if (gain <= 0 || !canPrestige(s)) return 0;
  s.prestige.dna = s.prestige.dna.add(gain);
  // Rekord im Maßstab der Stufe 1 speichern, damit er über Stufenwechsel vergleichbar bleibt
  s.prestige.dnaRecord = Math.max(s.prestige.dnaRecord ?? 0, gain / stageDnaOf(s));
  s.prestige.genome = s.prestige.genome.add(gain);
  // Feedback 180: Chronik
  const hist = (s.prestige.history ??= []);
  hist.push(chronicleNow(s, gain));
  if (hist.length > CHRONICLE_MAX) hist.splice(0, hist.length - CHRONICLE_MAX);
  s.prestige.generation += 1;
  rememberKnown(s);
  s.run = newRun(s.prestige);
  emit({ a: 'prestige', lvl: s.prestige.generation, n: gain });
  return gain;
}

export function geneCost(s: GameState, id: GeneId): Num {
  const g = GENE[id];
  return D(g.baseCost * (GENE_SCALE[g.stage ?? 1] ?? 1)).mul(D(g.ratio).pow(s.prestige.genes[id]));
}

/** Frühe Phase einer Generation (erste 10 Minuten): groEL wirkt dann sofort */
export function groelNow(s: GameState): boolean {
  return s.run.time < 600;
}

/** Stammbaum: fehlende Eltern-Gene (leer = erwerbbar) */
export function geneMissingParents(s: GameState, id: GeneId): GeneId[] {
  return GENE[id].parents.filter((p) => (s.prestige.genes[p] ?? 0) <= 0);
}

/** Gen erwerbbar? (Stufe, Eltern, Endboss) – ohne DNA-Prüfung */
export function geneOpen(s: GameState, id: GeneId): boolean {
  const g = GENE[id];
  if ((g.stage ?? 1) > stageOf(s) || g.soon) return false;
  if ((s.prestige.genes[id] ?? 0) >= g.max) return false;
  return geneMissingParents(s, id).length === 0 && !gateMissing(s, g.gate) && !geneGenWait(s, id);
}

/** Feedback 172: zusätzliches Generations-Tor eines Gens (z. B. Kernhülle ab Generation 10); Text oder null */
export function geneGenWait(s: GameState, id: GeneId): string | null {
  const g = GENE[id];
  if (!g.minGen) return null;
  return gateMissing(s, { type: 'generation', level: g.minGen, stage: g.stage ?? 1 });
}

/**
 * Evolution zum Proto-Eukaryoten (Gen Kernhülle): dauerhaft. DNA, Genomgröße und alle Gene bleiben,
 * alle Anzahlen und Vorräte fallen auf 0. Ab jetzt startet jede Generation als Proto-Eukaryot.
 */
export function evolve(s: GameState): void {
  s.prestige.stage = 2;
  s.prestige.stageStart = s.prestige.generation;
  freshRunKeepChronicle(s);
}

/** Neuer Lauf in derselben Generation (Evolution): Ereignisse, Zeit und höchste Welle zählen für die Chronik weiter */
function freshRunKeepChronicle(s: GameState): void {
  const old = s.run;
  s.run = newRun(s.prestige);
  s.run.events = [...(old.events ?? [])];
  s.run.carry = { time: (old.carry?.time ?? 0) + old.time, wave: Math.max(old.carry?.wave ?? 0, old.highestWave) };
  // Timer: Die Generation läuft weiter, auch über eine Evolution hinweg
  s.run.started = old.started;
  s.run.away = old.away ?? 0;
}

/**
 * Timer (v0.39.0): echte Laufzeit der Generation in Sekunden, inklusive aller Offline-Zeit (auch über die
 * Offline-Obergrenze hinaus). Nie kürzer als die gespielte Zeit (falls die Uhr des Geräts zurückgestellt wurde).
 */
export function runRealTime(s: GameState, now = Date.now()): number {
  const played = (s.run.carry?.time ?? 0) + s.run.time;
  if (!s.run.started) return played;
  return Math.max(played, (now - s.run.started) / 1000);
}

/** Chronik-Eintrag der laufenden Generation (auch für die Vorschau der laufenden Zeile) */
export function chronicleNow(s: GameState, dna: number): ChronEntry {
  const r = s.run;
  return {
    gen: s.prestige.generation,
    stage: stageOf(s),
    time: (r.carry?.time ?? 0) + r.time,
    wave: Math.max(r.carry?.wave ?? 0, r.highestWave),
    dna,
    events: [...(r.events ?? [])],
    real: runRealTime(s),
    away: r.away ?? 0,
  };
}
/**
 * Evolution zum Eukaryoten (Gen Aktomyosin, Wurzel von Stammbaum 3): dauerhaft. DNA, Genom, die Gene der
 * Stammbäume 1 und 2 (auch das Mitochondrium) und die Einstellungen bleiben; alle Anzahlen und Vorräte fallen auf 0.
 */
export function evolve3(s: GameState): void {
  s.prestige.stage = 3;
  s.prestige.stageStart = s.prestige.generation;
  freshRunKeepChronicle(s);
}

export function buyGene(s: GameState, id: GeneId): boolean {
  const g = GENE[id];
  const lvl = s.prestige.genes[id];
  if (!geneOpen(s, id)) return false;
  const c = geneCost(s, id);
  if (s.prestige.dna.lt(c)) return false;
  s.prestige.dna = s.prestige.dna.sub(c);
  s.prestige.genes[id] = lvl + 1;
  emit({ a: 'gene', id, lvl: lvl + 1, cost: c.toString(), res: 'dna' });
  if (id === 'kernhuelle' && stageOf(s) === 1) { noteEvent(s, 'Evolution: Proto-Eukaryot'); evolve(s); return true; }
  if (id === 'eukaryot' && stageOf(s) === 2) { noteEvent(s, 'Evolution: Eukaryot'); evolve3(s); return true; }
  if (id === 'mito') noteEvent(s, 'Endosymbiose: Mitochondrium');
  if (id === 'amyE') s.run.enzymes.amylase = true;
  // groEL direkt nach dem Generationswechsel gekauft: gilt sofort, sonst ab der nächsten Generation
  if (id === 'groEL' && groelNow(s)) s.run.enzymeEra = true;
  return true;
}

export function offlineCapHours(s: GameState): number {
  return PRESTIGE.offlineBaseHours + PRESTIGE.offlinePerSpo0A * s.prestige.genes.spo0A;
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
    const move = s.live.sinkEff.bewegung;
    const envB = envSupply(without, move);
    const envA = envSupply(withA, move);
    const cap = transportCap(s);
    const upB = Math.min(cap, envB);
    const upA = Math.min(cap, envA);
    return {
      lines: [
        { label: 'Zuckerangebot', before: envB, after: envA, unit: 'Glukose/s' },
        { label: 'Zuckeraufnahme', before: upB, after: upA, unit: 'Glukose/s' },
        { label: 'ATP', before: upB * PROD.glycolysisAtp, after: upA * PROD.glycolysisAtp, unit: 'ATP/s' },
      ],
      note: upA < envA ? 'Die Membran begrenzt die Aufnahme: mehr Membran nutzt die Stärke voll aus.' : undefined,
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

// ---------- „Alle +1“ (Feedback 88) ----------
/**
 * Ein Knopf je Art von Upgrade: hebt alles dieser Art um genau eine Stufe. Jede Art hat genau eine Währung,
 * am Knopf stehen die Gesamtkosten. Gekauft wird nur, wenn das ganze +1 bezahlbar ist (kein Teilkauf).
 * Nicht dabei: was gesperrt ist (Gen fehlt, Tor offen, Höchststufe erreicht). Gene haben keinen solchen Knopf.
 */
export type BulkId = 'struct' | 'eff' | 'eco' | 'special' | 'trait' | 'enzLvl' | 'meta' | 'metaE' | 'cenz';
export type BulkRes = 'biomasse' | 'protein' | 'enzym';
export interface BulkPlan {
  /** Wie viele Dinge um +1 steigen */
  n: number;
  cost: Num;
  res: BulkRes;
  ok: boolean;
  /** Fehlbetrag, wenn nicht bezahlbar */
  missing: Num;
  /** Stufe 2: zusätzlich Lipide (nur Strukturen) */
  lipids: Num;
  /** Kampf-Upgrades: zusätzlich Fremdgene */
  genes: Num;
}
/** Was „Alle … +1“ kauft (Feedback 183: die Beschriftung nennt es) */
export const BULK_LABEL: Record<BulkId, string> = {
  struct: 'Strukturen', eff: 'Ertrags-Stufen', eco: 'Sparsamkeits-Stufen', special: 'Spezial-Stufen', trait: 'Merkmale', enzLvl: 'Enzym-Stufen', meta: 'Stoffwechsel-Upgrades', metaE: 'Stoffwechsel-Upgrades', cenz: 'Kampf-Enzyme',
};

interface BulkItem { cost: Num; buy: () => boolean; lipids?: Num; genes?: Num }

function bulkItems(s: GameState, id: BulkId, only?: readonly string[]): { res: BulkRes; items: BulkItem[] } {
  const r = s.run;
  const items: BulkItem[] = [];
  switch (id) {
    case 'struct':
      for (const d of Object.values(STRUCT)) {
        if (!structureVisible(s, d.id) || !structureUnlocked(s, d.id)) continue;
        const owned = r.structures[d.id].count;
        const sc = scaleOf(s, 'bio');
        const cost = owned === 0 && d.firstCost ? D(d.firstCost * sc) : costSeries(d.baseCost * sc, steep(s, d.costRatio), owned, 1);
        const lipids = lipidCostFor(s, d.id, owned, 1);
        items.push({ cost, lipids, buy: () => {
          if (r.biomass.lt(cost) || r.lipids.lt(lipids)) return false;
          r.biomass = r.biomass.sub(cost); r.lipids = r.lipids.sub(lipids); r.structures[d.id].count += 1; return true;
        } });
      }
      return { res: 'biomasse', items };
    case 'eff': case 'eco': case 'special':
      for (const d of Object.values(STRUCT)) {
        if (!d[id] || r.structures[d.id].count <= 0 || !pathUnlocked(s, d.id, id) || pathGate(s, d.id, id)) continue;
        const q = quotePath(s, d.id, id);
        if (!q || q.n <= 0) continue;
        items.push({ cost: q.cost, buy: () => buyPath(s, d.id, id) });
      }
      return { res: upRes(id), items };
    case 'trait':
      if (traitGate(s)) return { res: 'protein', items };
      for (const t of Object.values(TRAIT)) { const q = quoteTrait(s, t.id); items.push({ cost: q.cost, genes: q.genes, buy: () => buyTrait(s, t.id) }); }
      return { res: 'protein', items };
    case 'enzLvl':
      for (const e of Object.values(ENZ)) {
        const q = quoteEnzymeLevel(s, e.id);
        if (!q || q.n <= 0 || enzymeLevelGate(s, e.id)) continue;
        items.push({ cost: q.cost, buy: () => buyEnzymeLevel(s, e.id) });
      }
      return { res: 'protein', items };
    case 'meta': case 'metaE':
      // Punkt 200: „meta“ = Stoffwechsel-Upgrades in Proteinen, „metaE“ = die in Enzymen
      for (const m of Object.values(META)) {
        if (!metaVisible(s, m.id) || (only && !only.includes(m.id)) || upRes(m.id) !== (id === 'meta' ? 'protein' : 'enzym')) continue;
        const q = quoteMeta(s, m.id);
        if (q.n <= 0) continue;
        items.push({ cost: q.cost, buy: () => buyMeta(s, m.id) });
      }
      return { res: id === 'meta' ? 'protein' : 'enzym', items };
    case 'cenz':
      if (!r.enzymeEra || r.creatures <= 0) return { res: 'enzym', items };
      for (const c of Object.values(CENZ)) { const q = quoteCombatEnz(s, c.id); items.push({ cost: q.cost, buy: () => buyCombatEnz(s, c.id) }); }
      return { res: 'enzym', items };
  }
}

function bulkBudget(s: GameState, res: BulkRes): Num {
  return res === 'biomasse' ? s.run.biomass : res === 'protein' ? s.run.proteins : (s.run.enzStock ?? D(0));
}

/** `only`: nur diese Stoffwechsel-Upgrades (ein Glied im Flussbild, Feedback 183) */
export function bulkPlan(s: GameState, id: BulkId, only?: readonly string[]): BulkPlan {
  const { res, items } = bulkItems(s, id, only);
  const cost = items.reduce((a, x) => a.add(x.cost), D(0));
  const lipids = items.reduce((a, x) => a.add(x.lipids ?? 0), D(0));
  const genes = items.reduce((a, x) => a.add(x.genes ?? 0), D(0));
  const have = bulkBudget(s, res);
  const ok = items.length > 0 && have.gte(cost) && s.run.lipids.gte(lipids) && (s.run.fremdgene ?? D(0)).gte(genes);
  return { n: items.length, cost, res, ok, missing: have.gte(cost) ? D(0) : cost.sub(have).max(0), lipids, genes };
}

/** Kauft alles der Art um +1, nur wenn das Ganze bezahlbar ist. Gibt die Zahl der gestiegenen Dinge zurück. */
export function buyBulk(s: GameState, id: BulkId, only?: readonly string[]): number {
  const plan = bulkPlan(s, id, only);
  if (!plan.ok) return 0;
  let n = 0;
  emit({ a: 'bulk', id, n: plan.n, cost: plan.cost.toString(), res: plan.res });
  bulkCtx = id;
  try { for (const it of bulkItems(s, id, only).items) if (it.buy()) n++; } finally { bulkCtx = null; }
  return n;
}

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
  const supplyAfter = L.atpSupply + (b.uptake * b.apg - a.uptake * a.apg);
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

/**
 * Punkt 212 (v0.49.0): DNA-Bedingung der großen Evolutionsschritte als fehlende Menge („Noch 727 k DNA“) statt
 * „DNA 72,9 / 800 k“; ist genug da, nur „✓ DNA“. Keine Schätzung in Generationen.
 */
export function dnaNeedText(have: Num, cost: Num): { met: boolean; text: string } {
  return have.gte(cost) ? { met: true, text: '✓ DNA' } : { met: false, text: `Noch ${fmtNum(cost.sub(have))} DNA` };
}

/**
 * Punkt 216 (v0.52.0): DNA-Balken der nächsten Evolution, zweiteilig. `have` = Anteil des Vorrats am Preis,
 * `extra` = Anteil der DNA aus dem Wechsel jetzt (gleicher Wert wie auf „Neue Generation beginnen“), gedeckelt auf
 * den Rest bis zum Preis. Ist der Wechsel noch nicht möglich, bringt er nichts (`gain` 0).
 */
export function dnaGoalBar(s: GameState, cost: Num): { have: number; extra: number; gain: number; met: boolean; enough: boolean; text: string } {
  const dna = s.prestige.dna;
  const c = cost.toNumber();
  const have = c > 0 ? Math.min(1, dna.div(cost).toNumber()) : 1;
  const met = dna.gte(cost);
  const gain = canPrestige(s) ? dnaBreakdown(s).total : 0;
  const rest = Math.max(0, cost.sub(dna).toNumber());
  const extra = c > 0 ? Math.min(gain, rest) / c : 0;
  const enough = !met && gain > 0 && gain >= rest;
  const need = dnaNeedText(dna, cost).text;
  const text = met ? need : gain <= 0 ? need : enough ? `${need} · mit Wechsel jetzt ✓ genug` : `${need} · mit Wechsel jetzt noch ${fmtNum(rest - gain)}`;
  return { have, extra, gain, met, enough, text };
}

// ---------- Auto-Kauf (Feedback 117, 206, 208) ----------
export const AUTO = { every: 5 };
/** Auto-Kauf freigeschaltet (Gen lac-Operon)? */
export function autoUnlocked(s: GameState): boolean {
  return (s.prestige.genes.operon ?? 0) > 0;
}
/**
 * Schlüssel im Spielstand (`settings.auto`): Strukturen mit ihrer Kennung (wie bisher), Pfade `eff:ribosom`,
 * Enzym-Stufen `enz:amylase`, Stoffwechsel-Upgrades `meta:anabol` (Punkt 206).
 */
export const autoKey = {
  struct: (id: StructureId) => id as string,
  path: (p: PathId, id: StructureId) => `${p}:${id}`,
  enz: (id: EnzymeId) => `enz:${id}`,
  meta: (id: MetaId) => `meta:${id}`,
  /** v0.48.0 (Punkt 211): Kampf */
  creature: () => 'kampf:jaeger',
  trait: (id: TraitId) => `trait:${id}`,
  cenz: (id: CombatEnzId) => `cenz:${id}`,
};
export function autoOn(s: GameState, key: string): boolean { return !!s.settings.auto?.[key]; }
export function setAuto(s: GameState, key: string, on: boolean): void {
  if (!s.settings.auto) s.settings.auto = {};
  s.settings.auto[key] = on;
}
/** Anzeigename eines Auto-Eintrags (Willkommen zurück, Punkt 207) */
export function autoLabel(s: GameState, key: string): string {
  const [a, b] = key.includes(':') ? key.split(':') : ['struct', key];
  const PN: Record<string, string> = { eff: 'Ertrag', eco: 'Sparsamkeit', special: 'Spezial' };
  if (a === 'struct') return STRUCT[b as StructureId] ? structDef(s, b as StructureId).name : b;
  if (a in PN) return `${PN[a]} ${STRUCT[b as StructureId] ? structDef(s, b as StructureId).name : b}`;
  if (a === 'enz') return ENZ[b as EnzymeId]?.name ?? b;
  if (a === 'meta') return META[b as MetaId]?.name ?? b;
  if (a === 'kampf') return `${CREATURE.name}n`;
  if (a === 'trait') return TRAIT[b as TraitId]?.name ?? b;
  if (a === 'cenz') return CENZ[b as CombatEnzId]?.name ?? b;
  return key;
}
/**
 * Punkt 208: Ein Kauf bringt gerade nichts (gleiche Bedingung wie der Hinweis an der Struktur). Gilt für die
 * Struktur und ihren Ertrag-Pfad (der dieselbe Kapazität hebt). Membran: es fehlt erreichbarer Zucker;
 * Ribosomen: es fehlen Aminosäuren und trpL zieht nicht mehr nach; Chaperone: falten schon die Hälfte aller
 * neuen Proteine (Höchstwert).
 */
export function autoPointless(s: GameState, key: string): boolean {
  const [a, id] = key.includes(':') ? key.split(':') : ['struct', key];
  if (a !== 'struct' && a !== 'eff') return false;
  const L = s.live;
  switch (id) {
    case 'membran': return L.envSupply < L.transportCap;
    case 'ribosom': return L.riboLimit === 'amino' && !trpLRiboGain(s);
    case 'chaperon': {
      const half = L.proteinRate * PROD.foldShareMax;
      return half > 0 && L.foldMax >= half * 0.98;
    }
  }
  return false;
}
/**
 * Punkt 215 (v0.52.0): Menü „Automatisierung“. Alle Auto-Einträge nach Reiter gruppiert, mit Sperrgrund. Ein Eintrag,
 * der nie eingeschaltet wurde, ist aus (kein Schlüssel im Spielstand); „alle an“ betrifft nur freie Einträge, darum
 * starten später freigeschaltete Einträge immer aus.
 */
export type AutoGroup = 'zelle' | 'upgrades' | 'stoffwechsel' | 'kampf';
export const AUTO_GROUPS: { id: AutoGroup; name: string }[] = [
  { id: 'zelle', name: 'Zelle' }, { id: 'upgrades', name: 'Upgrades' }, { id: 'stoffwechsel', name: 'Stoffwechsel' }, { id: 'kampf', name: 'Kampf' },
];
export interface AutoEntry { key: string; group: AutoGroup; name: string; lock: string | null; on: boolean; paused: boolean }
export function autoEntries(s: GameState): AutoEntry[] {
  const r = s.run;
  const out: AutoEntry[] = [];
  const add = (key: string, group: AutoGroup, lock: string | null) =>
    out.push({ key, group, name: autoLabel(s, key), lock, on: autoOn(s, key), paused: !lock && autoOn(s, key) && autoPointless(s, key) });
  const structs = structuresOf(s).filter((d) => structureVisible(s, d.id));
  for (const d of structs) add(autoKey.struct(d.id), 'zelle', structureUnlocked(s, d.id) ? null : 'erst freischalten');
  const paths: PathId[] = specialPathsActive(s) ? ['eff', 'eco', 'special'] : ['eff', 'eco'];
  for (const d of structs) for (const p of paths) {
    if (!d[p]) continue;
    const lock = !structureUnlocked(s, d.id) || r.structures[d.id].count <= 0 ? `erst ${d.name} bauen`
      : pathLock(s, d.id, p) ?? (p === 'eco' && pathLevel(s, d.id, p) >= ECO_MAX ? 'voll ausgebaut' : pathGate(s, d.id, p));
    add(autoKey.path(p, d.id), 'upgrades', lock);
  }
  for (const e of Object.values(ENZ)) if (r.enzymes[e.id]) add(autoKey.enz(e.id), 'stoffwechsel', enzymeLevelGate(s, e.id));
  for (const m of Object.values(META)) {
    if (m.stages && !m.stages.includes(stageOf(s))) continue;
    const gate = gateMissing(s, m.gate);
    add(autoKey.meta(m.id), 'stoffwechsel', gate ?? (m.max !== undefined && r.meta[m.id] >= m.max ? 'voll ausgebaut' : null));
  }
  if (combatUnlocked(s)) {
    add(autoKey.creature(), 'kampf', null);
    const tg = traitGate(s);
    for (const t of TRAITS) add(autoKey.trait(t.id), 'kampf', tg);
    for (const e of COMBAT_ENZ) add(autoKey.cenz(e.id), 'kampf', !r.enzymeEra ? GROEL_LOCK : tg);
  }
  return out;
}
/** Zahl der aktiven Einträge (eingeschaltet und frei) für den Auto-Knopf */
export function autoActiveCount(s: GameState): number {
  if (!autoUnlocked(s)) return 0;
  return autoEntries(s).filter((e) => e.on && !e.lock).length;
}
/** „Alle an/aus“ einer Gruppe: nur freie Einträge; gesperrte bleiben, wie sie sind */
export function setAutoGroup(s: GameState, group: AutoGroup, on: boolean): void {
  for (const e of autoEntries(s)) if (e.group === group && !e.lock) setAuto(s, e.key, on);
}
/** Ausgabegrenze je Ressource (Punkt 215); ohne eigene Wahl gilt die alte gemeinsame Grenze */
export type AutoLimRes = BulkRes | 'fremdgen';
export const AUTO_LIM_RES: AutoLimRes[] = ['biomasse', 'protein', 'enzym', 'fremdgen'];
export function autoLimitOf(s: GameState, res: AutoLimRes): 'none' | 'half' {
  return s.settings.autoLimits?.[res] ?? s.settings.autoLimit ?? 'half';
}
export function setAutoLimit(s: GameState, res: AutoLimRes, v: 'none' | 'half'): void {
  s.settings.autoLimits = { ...(s.settings.autoLimits ?? {}), [res]: v };
}
/** Was der Auto-Kauf ausgegeben und gekauft hat (Willkommen zurück, Punkt 207) */
export interface AutoStats { spent: Record<BulkRes, Num>; genes: Num; bought: Record<string, number> }
export function newAutoStats(): AutoStats { return { spent: { biomasse: D(0), protein: D(0), enzym: D(0) }, genes: D(0), bought: {} }; }

/** `genes`: Fremdgene (Merkmale), mit eigener Ausgabegrenze wie die Lipide */
interface AutoCand { key: string; res: BulkRes; cost: Num; lipids: Num; genes?: Num; buy: () => boolean }
/** Alle eingeschalteten, kaufbaren Auto-Einträge mit dem Preis einer Stufe (gesperrte und nutzlose übersprungen) */
function autoCands(s: GameState): AutoCand[] {
  const r = s.run;
  const out: AutoCand[] = [];
  const on = (k: string) => autoOn(s, k) && !autoPointless(s, k);
  for (const d of Object.values(STRUCT)) {
    if (!structureVisible(s, d.id) || !structureUnlocked(s, d.id)) continue;
    if (on(autoKey.struct(d.id))) {
      const owned = r.structures[d.id].count;
      const sc = scaleOf(s, 'bio');
      const cost = owned === 0 && d.firstCost ? D(d.firstCost * sc) : costSeries(d.baseCost * sc, steep(s, d.costRatio), owned, 1);
      out.push({ key: d.id, res: 'biomasse', cost, lipids: lipidCostFor(s, d.id, owned, 1), buy: () => {
        r.biomass = r.biomass.sub(cost); r.lipids = r.lipids.sub(lipidCostFor(s, d.id, owned, 1)); r.structures[d.id].count += 1; return true;
      } });
    }
    if (r.structures[d.id].count <= 0) continue;
    for (const p of ['eff', 'eco', 'special'] as const) {
      const k = autoKey.path(p, d.id);
      if (!d[p] || !on(k) || !pathUnlocked(s, d.id, p) || pathGate(s, d.id, p)) continue;
      const q = quotePath(s, d.id, p, 1);
      if (!q || q.n <= 0) continue;
      out.push({ key: k, res: upRes(p), cost: q.cost, lipids: D(0), buy: () => buyPath(s, d.id, p, 1) });
    }
  }
  for (const e of Object.values(ENZ)) {
    const k = autoKey.enz(e.id);
    if (!on(k) || enzymeLevelGate(s, e.id)) continue;
    const q = quoteEnzymeLevel(s, e.id);
    if (!q || q.n <= 0) continue;
    out.push({ key: k, res: 'protein', cost: q.cost, lipids: D(0), buy: () => buyEnzymeLevel(s, e.id) });
  }
  for (const m of Object.values(META)) {
    const k = autoKey.meta(m.id);
    if (!on(k) || !metaVisible(s, m.id)) continue;
    const q = quoteMeta(s, m.id);
    if (q.n <= 0) continue;
    out.push({ key: k, res: upRes(m.id), cost: q.cost, lipids: D(0), buy: () => buyMeta(s, m.id) });
  }
  // v0.48.0 (Punkt 211): Kampf: Jägerzellen (Biomasse), Merkmale (Proteine + Fremdgene), Kampf-Enzyme (Enzyme, ab groEL)
  if (combatUnlocked(s)) {
    const kc = autoKey.creature();
    if (on(kc)) {
      const q = quoteCreature(s, 1);
      if (q.n > 0) out.push({ key: kc, res: 'biomasse', cost: q.cost, lipids: D(0), buy: () => {
        r.biomass = r.biomass.sub(q.cost); r.creatures += 1; return true;
      } });
    }
    if (!traitGate(s)) for (const t of TRAITS) {
      const k = autoKey.trait(t.id);
      if (!on(k)) continue;
      const q = quoteTrait(s, t.id);
      out.push({ key: k, res: 'protein', cost: q.cost, lipids: D(0), genes: q.genes, buy: () => buyTrait(s, t.id) });
    }
    if (r.enzymeEra && r.creatures > 0) for (const e of COMBAT_ENZ) {
      const k = autoKey.cenz(e.id);
      if (!on(k)) continue;
      const q = quoteCombatEnz(s, e.id);
      out.push({ key: k, res: 'enzym', cost: q.cost, lipids: D(0), buy: () => buyCombatEnz(s, e.id) });
    }
  }
  return out;
}
/**
 * Etwa alle 5 Sekunden je eingeschaltetem Eintrag höchstens eine Stufe (Strukturen, Upgrades, Stoffwechsel,
 * seit v0.48.0 auch Kampf). Zuerst der günstigste (Punkt 206). Mit „Limit 50 %“ nur, wenn die Stufe höchstens die
 * Hälfte des Vorrats ihrer Ressource kostet. Seit v0.52.0 (Punkt 215) eine Grenze je Ressource (Biomasse, Proteine,
 * Enzyme, Fremdgene); Lipide folgen der Biomasse.
 */
export function autoBuy(s: GameState, dt: number, stats?: AutoStats): number {
  if (!autoUnlocked(s)) return 0;
  const r = s.run;
  r.autoT = (r.autoT ?? 0) + dt;
  if (r.autoT < AUTO.every) return 0;
  r.autoT = 0;
  // Punkt 215: Grenze je Ressource; Lipide folgen der Biomasse (sie werden mit ihr für Strukturen bezahlt)
  const half = (x: AutoLimRes) => autoLimitOf(s, x) !== 'none';
  const cands = autoCands(s).sort((a, b) => a.cost.cmp(b.cost));
  let n = 0;
  autoCtx = true;
  try {
    for (const c of cands) {
      const have = bulkBudget(s, c.res);
      const budget = half(c.res) ? have.mul(0.5) : have;
      const lipBudget = half('biomasse') ? r.lipids.mul(0.5) : r.lipids;
      if (budget.lt(c.cost) || lipBudget.lt(c.lipids)) continue;
      const fg = r.fremdgene ?? D(0);
      if (c.genes && (half('fremdgen') ? fg.mul(0.5) : fg).lt(c.genes)) continue;
      if (!c.buy()) continue;
      n++;
      if (stats) {
        stats.spent[c.res] = stats.spent[c.res].add(c.cost);
        if (c.genes) stats.genes = stats.genes.add(c.genes);
        stats.bought[c.key] = (stats.bought[c.key] ?? 0) + 1;
      }
    }
  } finally { autoCtx = false; }
  return n;
}

// ---------- Boss-Pause (Feedback 107) ----------
/** Boss-Welle, die auf den Start durch den Spieler wartet, beginnen */
export function startBoss(s: GameState): boolean {
  const b = s.run.battle;
  if (!b.bossWait) return false;
  emit({ a: 'bossStart', lvl: b.bossWait });
  b.wave = b.bossWait;
  b.bossWait = 0;
  b.farm = 0;
  b.active = false;
  return true;
}
/** Kampf-Einstellungen und Wellenwahl fürs Protokoll */
export function logCombat(what: string, value?: number) { emit({ a: 'combat-' + what, lvl: value }); }

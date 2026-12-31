import { D, isNum, costSeries } from './num';
import { newGame, emptyLive, SAVE_VERSION, type GameState } from './state';
import { PROD, STRUCT, STRUCTURES, GENES } from './data';
import { cycleDnaMult, cycleNeed } from './cycles';
import { steep, stageDnaOf, dropNonStructAuto } from './actions';
import { scaleOf, stageOf } from './tick';
import { estimateCounters } from './counts';
import { estimateSteps } from './timeline';
import { SLOT_ALL, LAB_CAP, SYNTH_UP, newSlot, upMultAt, type SynthUpId } from './synth';

const KEY = 'idle-evolution-save';

// Decimals werden als { $d: "1e5" } gespeichert.
function toJSON(s: GameState): string {
  const { live: _live, ...rest } = s;
  // Decimal hat ein eigenes toJSON; darum auf den Originalwert im Elternobjekt schauen.
  return JSON.stringify(rest, function (this: Record<string, unknown>, k, v) {
    const orig = this[k];
    return isNum(orig) ? { $d: orig.toString() } : v;
  });
}

function revive(_k: string, v: unknown): unknown {
  if (v && typeof v === 'object' && '$d' in (v as Record<string, unknown>)) return D((v as { $d: string }).$d);
  return v;
}

/** Fehlende Felder aus einem frischen Spielstand ergänzen (rekursiv). */
function fillDefaults<T>(target: T, defaults: T): T {
  if (Array.isArray(defaults) || isNum(defaults) || typeof defaults !== 'object' || defaults === null) {
    return target === undefined ? defaults : target;
  }
  const out = (target && typeof target === 'object' ? target : {}) as Record<string, unknown>;
  for (const [k, dv] of Object.entries(defaults as Record<string, unknown>)) {
    out[k] = fillDefaults(out[k], dv);
  }
  return out as T;
}

/** Werte der entfallenen Proteasen (bis v0.22.0), nur für die Erstattung beim Laden alter Spielstände */
export const OLD_PROTEASE = { cost: 1200, lvlBase: 1500, lvlRatio: 2.3 };

/**
 * Version 1 → 2 (Feedback 135): Proteasen entfallen. Ausgegebene Kosten werden erstattet: das Bilden in Proteinen,
 * die weiteren Stufen in der Währung der laufenden Generation (Enzyme in der Enzym-Ära, sonst Proteine).
 * Läuft nach dem Auffüllen der Standardwerte, damit die Preisfunktionen einen vollständigen Spielstand sehen.
 */
function dropProtease(s: GameState) {
  const r = s.run as GameState['run'] & { enzymes: Record<string, boolean>; enzLvl: Record<string, number> };
  const had = !!r.enzymes?.protease;
  const lvl = Math.max(0, Number(r.enzLvl?.protease ?? 0) || 0);
  if (had) {
    r.proteins = r.proteins.add(OLD_PROTEASE.cost * scaleOf(s, 'prot'));
    if (lvl > 0) {
      const era = r.enzymeEra;
      const base = era ? OLD_PROTEASE.lvlBase * PROD.enzymeCostFactor * scaleOf(s, 'enz') : OLD_PROTEASE.lvlBase * scaleOf(s, 'prot');
      const back = costSeries(base, steep(s, OLD_PROTEASE.lvlRatio), 0, lvl);
      if (era) r.enzStock = r.enzStock.add(back);
      else r.proteins = r.proteins.add(back);
    }
  }
  if (r.enzymes) delete r.enzymes.protease;
  if (r.enzLvl) delete r.enzLvl.protease;
}

/**
 * Version 2 → 3 (Feedback 147): Der Spezialpfad gibt es erst als Eukaryot. Gekaufte Stufen (Feld eff2) werden
 * entfernt und erstattet, in der Währung, in der sie bezahlt wurden (Enzyme in der Enzym-Ära, sonst Proteine).
 * Paraloge Gene bleiben gekauft und wirken jetzt als Genom-Bonus (umgedeutet, nichts geht verloren).
 */
function dropSpecialPaths(s: GameState) {
  const r = s.run;
  if (stageOf(s) >= 3) return;
  for (const d of STRUCTURES) {
    const st = r.structures[d.id];
    const lvl = Math.max(0, Number(st?.eff2 ?? 0) || 0);
    const e = STRUCT[d.id].special;
    if (!st || lvl <= 0) continue;
    st.eff2 = 0;
    if (!e) continue;
    const era = r.enzymeEra;
    const base = era ? e.baseCost * PROD.enzymeCostFactor * scaleOf(s, 'enz') : e.baseCost * scaleOf(s, 'prot');
    const back = costSeries(base, steep(s, e.ratio), 0, lvl);
    if (era) r.enzStock = r.enzStock.add(back);
    else r.proteins = r.proteins.add(back);
  }
}

/** Werte des entfallenen Upgrades β-Oxidation (v0.26.0), nur für die Erstattung beim Laden */
export const OLD_BETAOX = { baseCost: 1500, ratio: 2.1 };

/**
 * Version 4 → 5 (Punkt 149, roh): Gen Carnitin-Shuttle wird zum TOM/TIM-Komplex (gleiche Stelle im Stammbaum).
 * Gekaufte Stufen bleiben erhalten und wirken jetzt auf die Kapazität des Mitochondriums.
 */
function carnitinToTomTim(raw: Record<string, unknown>) {
  const genes = (raw.prestige as { genes?: Record<string, number> } | undefined)?.genes;
  if (!genes || genes.carnitin === undefined) return;
  genes.tomtim = Math.max(genes.tomtim ?? 0, Number(genes.carnitin) || 0);
  delete genes.carnitin;
}

/**
 * Version 4 → 5 (Punkt 149): Das Stoffwechsel-Upgrade β-Oxidation entfällt. Gekaufte Stufen werden erstattet,
 * in der Währung der Stoffwechsel-Upgrades (Enzyme in der Enzym-Ära, sonst Proteine).
 */
function dropBetaOx(s: GameState) {
  const r = s.run;
  const meta = r.meta as Record<string, number>;
  const lvl = Math.max(0, Number(meta.betaox ?? 0) || 0);
  delete meta.betaox;
  if (lvl <= 0) return;
  const era = r.enzymeEra;
  const base = era ? OLD_BETAOX.baseCost * PROD.enzymeCostFactor * scaleOf(s, 'enz') : OLD_BETAOX.baseCost * scaleOf(s, 'prot');
  const back = costSeries(base, steep(s, OLD_BETAOX.ratio), 0, lvl);
  if (era) r.enzStock = r.enzStock.add(back);
  else r.proteins = r.proteins.add(back);
}

/** Werte des entfallenen Gens phaC (PHB-Speicher, bis v0.29.0), nur für die Erstattung beim Laden */
export const OLD_PHAC = { baseCost: 15, ratio: 3 };

/**
 * Version 5 → 6 (Punkt 155, roh): Das Gen phaC entfällt. Gekaufte Stufen werden mit DNA erstattet
 * (Summe der damaligen Preise), die Startbiomasse-Wirkung entfällt ab der nächsten Generation.
 */
function dropPhaC(raw: Record<string, unknown>) {
  const p = raw.prestige as { genes?: Record<string, number>; dna?: unknown } | undefined;
  const genes = p?.genes;
  if (!p || !genes || genes.phaC === undefined) return;
  const lvl = Math.max(0, Number(genes.phaC) || 0);
  delete genes.phaC;
  if (lvl <= 0) return;
  const back = costSeries(OLD_PHAC.baseCost, OLD_PHAC.ratio, 0, lvl);
  p.dna = (isNum(p.dna) ? p.dna : D(Number(p.dna) || 0)).add(back);
}

/** Maßstäbe bis v0.36 (für die Umrechnung beim Laden) */
export const OLD_SCALE = { 2: { bio: 70, prot: 70, enz: 70 }, 3: { bio: 3000, prot: 3000, enz: 3000 } } as const;
/** Damaliger Gen-Preis-Maßstab der Stufen 2 und 3 (fest: spätere Preisänderungen dürfen alte Vorräte nicht anders umrechnen) */
const GENE_SCALE_V037 = 1e-4;
/** Bis v0.36: DNA-Faktor der Stufe beim Generationswechsel */
export const OLD_STAGE_DNA = { 1: 1, 2: 700, 3: 3e4 } as const;

/**
 * Version 6 → 7 (v0.37.0, Feedback 169, 171, 176): großes Rebalancing.
 * - Aminosäuren: Einheit ×10 (Protein-Ausbeute beginnt bei 50 : 1), Vorrat und laufende Biosynthese-Aufträge ×10.
 * - Ab Proto-Eukaryot: Gene der Stammbäume 2 und 3 kosten ein Zehntausendstel; DNA-Vorrat und Genomgröße werden
 *   ebenso umgerechnet, damit die Gene gleich viel kosten wie vorher. Vorräte der laufenden Generation im neuen
 *   Preis-Maßstab der Stufe (Biomasse, Proteine, Enzyme, Hydrolasen, Nukleotide), damit nichts verloren geht.
 * - DNA-Rekord (bis v0.50.0 für die Dämpfung, seit v0.51.0 nur Statistik): geschätzt als die Hälfte der Genomgröße (im Maßstab der Stufe 1).
 */
function rebalance037(s: GameState) {
  const r = s.run;
  r.amino = r.amino.mul(10);
  for (const sl of r.synth?.slots ?? []) if (sl.order && typeof sl.aa === 'number') sl.aa *= 10;
  const st = stageOf(s);
  if (st >= 2) {
    const k = GENE_SCALE_V037;
    s.prestige.dna = s.prestige.dna.mul(k);
    s.prestige.genome = s.prestige.genome.mul(k);
    const old = OLD_SCALE[st as 2 | 3];
    const f = (res: 'bio' | 'prot' | 'enz') => scaleOf(s, res) / old[res];
    r.biomass = r.biomass.mul(f('bio'));
    r.maxBiomass = r.maxBiomass.mul(f('bio'));
    r.proteins = r.proteins.mul(f('prot'));
    r.nucleotides = r.nucleotides.mul(f('prot'));
    r.enzStock = (r.enzStock ?? D(0)).mul(f('enz'));
    r.hydrolases = (r.hydrolases ?? D(0)).mul(f('prot'));
  }
  if (s.prestige.generation > 1 && !(s.prestige.dnaRecord > 0)) s.prestige.dnaRecord = s.prestige.genome.toNumber() * 0.5 / stageDnaOf(s);
}

/** Bis v0.41.0: DNA-Faktor je besiegter Welle (nur für die Umrechnung beim Laden) */
export const OLD_DNA_PER_WAVE = 0.09;

/**
 * Version 7 → 8 (v0.42.0, Punkt 194): Replikationszyklen ersetzen den DNA-Faktor „Besiegte Wellen“. Für die laufende
 * Generation werden die Zyklen nachgerechnet: so viele, wie Höchststand der Biomasse und gespielte Zeit schon
 * erlaubt hätten (die Nukleotide werden für diese vergangenen Zyklen erlassen). Damit die DNA-Vorschau nicht
 * einbricht, mindestens so viele Zyklen, wie dem bisherigen Wellen-Faktor entsprechen. Die Zeit für den nächsten
 * Zyklus zählt ab dem Laden.
 */
export function estimateCycles(s: GameState): void {
  const r = s.run;
  let n = 0;
  let t = 0;
  for (; n < 200; n++) {
    const need = cycleNeed(s, n);
    if (r.maxBiomass.lt(need.bio) || t + need.time > r.time) break;
    t += need.time;
  }
  while (cycleDnaMult(n) < 1 + OLD_DNA_PER_WAVE * (r.highestWave ?? 0) - 1e-9) n++;
  r.cycles = n;
  r.cycleAt = r.time;
}

/**
 * Version 9 → 10 (v0.48.0, Punkt 211): Die Fähigkeiten aus v0.47.0 entfallen. Die Stufen von Lysozym werden
 * wieder Kampf-Enzym-Stufen; Colicine, Dispersin, AMP und die Plätze entfallen ohne Erstattung. (Version 8 aus
 * v0.46.0 hat keine Fähigkeiten und braucht nichts.)
 */
function abilityToLysozym(raw: Record<string, unknown>) {
  const run = raw.run as Record<string, unknown> | undefined;
  if (run) {
    const ab = run.abil as Record<string, number> | undefined;
    const ce = (run.cEnz ??= {}) as Record<string, number>;
    ce.lysozym = Math.max(Number(ce.lysozym ?? 0) || 0, Number(ab?.lysozym ?? 0) || 0);
    delete run.abil;
  }
  const st = raw.settings as Record<string, unknown> | undefined;
  if (st) delete st.abSlots;
}

/** Bis v0.54.0: Wirkung je Stufe der Synthese-Upgrades (Faktor 1 + per × Stufe; Tempo: Dauer × 0,85^Stufe) */
export const OLD_SYNTH_PER: Partial<Record<SynthUpId, number>> = { tempo: 0.15, ertrag: 0.25, glykolyse: 0.06, ero1: 0.1, acetyl: 0.1, cytochrom: 0.1, carboxylase: 0.1, transaminase: 0.1, purin: 0.15, methyl: 0.05 };
/** Alte Wirkung eines Upgrades bei Stufe lvl (Tempo als Tempo-Faktor, wie die neue Skala) */
export function oldSynthMult(id: SynthUpId, lvl: number): number {
  const per = OLD_SYNTH_PER[id] ?? 0;
  return id === 'tempo' ? 1 / Math.pow(1 - per, lvl) : 1 + per * lvl;
}
/**
 * Version 11 → 12 (v0.55.0, Punkt 227): Labor dauerhaft mit ~100 Stufen. Alte Stufen (höchstens 10) werden auf die
 * Stufe der neuen Skala umgerechnet, deren Wirkung der alten am nächsten liegt. Vorräte, Plätze, Wege, Rückkopplung
 * und laufende Aufträge bleiben; die Erfahrung startet bei 0. Aufträge dauern jetzt etwa zehnmal so lang: der
 * Gesamtzähler (Metabolon) wird durch 10 geteilt, damit dessen Bonus gleich bleibt (Wirkung je Auftrag ×10).
 */
function labPermanent(s: GameState): void {
  const up = s.run.synth?.up;
  if (up) for (const id of Object.keys(OLD_SYNTH_PER) as SynthUpId[]) {
    const old = up[id] ?? 0;
    if (old <= 0) continue;
    const want = Math.log(oldSynthMult(id, old));
    let best = 0;
    for (let n = 0; n <= Math.min(LAB_CAP.base, SYNTH_UP[id].max); n++) if (Math.abs(Math.log(upMultAt(id, n)) - want) < Math.abs(Math.log(upMultAt(id, best)) - want)) best = n;
    up[id] = best;
  }
  s.prestige.orders = Math.round((s.prestige.orders ?? 0) / 10);
}

/**
 * Version 12 → 13 (v0.63.0, Punkt 264): Große Gene sind auf mehrere Gene aufgeteilt. Die Teil-Gene bekommen die
 * Stufenzahl des Originals; weil nur der Wert je Stufe geteilt wurde, ist die Wirkung danach genau dieselbe.
 */
function splitGenes(s: GameState): void {
  const g = s.prestige.genes;
  for (const d of GENES) if (d.part) g[d.id] = Math.min(d.max, Math.max(g[d.id] ?? 0, g[d.part] ?? 0));
}

// Migrationen: MIGRATIONS[n] hebt einen Spielstand von Version n auf n+1 (roh, vor dem Auffüllen),
// LATE[n] läuft danach auf dem vollständigen Spielstand.
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => void> = { 4: carnitinToTomTim, 5: dropPhaC, 9: abilityToLysozym };
/** Version 10 → 11 (v0.53.0, Punkt 220): Auto nur noch für Strukturen; andere Auto-Einträge aus */
const LATE: Record<number, (s: GameState) => void> = { 1: dropProtease, 2: dropSpecialPaths, 4: dropBetaOx, 6: rebalance037, 7: estimateCycles, 10: dropNonStructAuto, 11: labPermanent, 12: splitGenes };

export function fromJSON(json: string): GameState {
  const raw = JSON.parse(json, revive) as Record<string, unknown>;
  const from = typeof raw.version === 'number' ? raw.version : 1;
  let v = from;
  while (v < SAVE_VERSION) {
    MIGRATIONS[v]?.(raw);
    v++;
  }
  raw.version = SAVE_VERSION;
  const hadTimer = typeof (raw.run as Record<string, unknown> | undefined)?.started === 'number';
  // Feedback 190: alte Kaufmenge gilt für Strukturen und Kampf, Upgrades starten mit ×1
  const rs = raw.settings as Record<string, unknown> | undefined;
  if (rs && rs.buyFight === undefined && rs.buyAmount !== undefined) rs.buyFight = rs.buyAmount;
  const hadCounters = Array.isArray((raw.prestige as Record<string, unknown> | undefined)?.foes);
  const hadSteps = Array.isArray((raw.prestige as Record<string, unknown> | undefined)?.steps);
  const s = fillDefaults(raw as unknown as GameState, newGame());
  // Zählende Boni (v0.40.0): Gesamtzähler aus Chronik und Boss-Siegen schätzen
  if (!hadCounters) estimateCounters(s);
  // Timer (v0.39.0): ältere Spielstände kennen den Beginn der Generation nicht; geschätzt aus der gespielten Zeit
  if (!hadTimer) {
    s.run.started = (s.lastSaved || Date.now()) - ((s.run.carry?.time ?? 0) + s.run.time) * 1000;
    s.run.away = 0;
  }
  // Punkt 296 (v0.77.0): Spielbeginn und Stufenwechsel aus der Chronik zurückrechnen
  if (!hadSteps) s.prestige.steps = estimateSteps(s);
  s.live = emptyLive();
  // Punkt 272: fünfter Syntheseplatz (Listen füllt fillDefaults nicht auf)
  while (s.run.synth.slots.length < SLOT_ALL) s.run.synth.slots.push(newSlot());
  for (let k = from; k < SAVE_VERSION; k++) LATE[k]?.(s);
  return s;
}

/**
 * Fremden oder gespeicherten Text lesen (Punkt 259): Gültiges JSON allein ist noch kein Spielstand. `fromJSON` füllt
 * Lücken auf und würde aus `{}` still ein neues Spiel machen.
 */
function readSave(json: string): GameState {
  const raw = JSON.parse(json) as Record<string, unknown> | null;
  const obj = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(raw) || !obj(raw!.run) || !obj(raw!.prestige)) throw new Error('Kein Spielstand');
  return fromJSON(json);
}

/**
 * Schreiben mit zweitem Versuch (Punkt 253): Ist der Speicher voll, gibt `free` Platz frei (Protokolltage) und meldet,
 * ob das ging. false = nicht gespeichert.
 */
function put(key: string, value: string, free?: () => boolean): boolean {
  for (;;) {
    try { localStorage.setItem(key, value); return true; } catch { if (!free?.()) return false; }
  }
}

/** Speichern. `now` ist der Zeitpunkt, bis zu dem gerechnet ist: Ab da zählt die Offline-Zeit (Punkt 252). */
export function save(s: GameState, now = Date.now(), free?: () => boolean): boolean {
  // Ein unlesbarer Stand wird erst überschrieben, wenn seine Kopie sicher liegt (Punkt 251)
  if (pending !== null && !keepBroken(pending, free)) return false;
  s.lastSaved = now;
  return put(KEY, toJSON(s), free);
}

// ---------- Unlesbare Spielstände (Punkt 251): aufheben statt überschreiben ----------
const BROKEN = KEY + '-defekt-';
/** Unlesbarer Stand, dessen Kopie noch nicht geschrieben werden konnte */
let pending: string | null = null;

export interface BrokenSave { key: string; at: number; raw: string }
/** Aufgehobene unlesbare Spielstände, neueste zuerst */
export function brokenSaves(): BrokenSave[] {
  const out: BrokenSave[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(BROKEN)) out.push({ key, at: Number(key.slice(BROKEN.length)) || 0, raw: localStorage.getItem(key) ?? '' });
    }
  } catch { /* gesperrt */ }
  return out.sort((a, b) => b.at - a.at);
}
function keepBroken(raw: string, free?: () => boolean): boolean {
  const ok = brokenSaves().some((b) => b.raw === raw) || put(BROKEN + Date.now(), raw, free);
  pending = ok ? null : raw;
  return ok;
}
export function dropBroken(key: string): void {
  try { localStorage.removeItem(key); } catch { /* egal */ }
}
/** Aufgehobenen Stand noch einmal lesen (z. B. nach einem Update); wirft, wenn er weiter unlesbar ist */
export const readBroken = (b: BrokenSave): GameState => readSave(b.raw);
export const exportBroken = (b: BrokenSave): string => encode(b.raw);

/** Spielstand laden; `failed`: Es gab einen, er war aber nicht lesbar (Kopie liegt in `brokenSaves`) */
export function load(free?: () => boolean): { s: GameState | null; failed: boolean } {
  let j: string | null;
  try { j = localStorage.getItem(KEY); } catch { return { s: null, failed: false }; }
  if (!j) return { s: null, failed: false };
  try {
    return { s: readSave(j), failed: false };
  } catch {
    keepBroken(j, free);
    return { s: null, failed: true };
  }
}

export function clearSave(): void {
  try { localStorage.removeItem(KEY); } catch { /* egal */ }
}

function encode(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
export function exportSave(s: GameState): string {
  return encode(toJSON(s));
}

export function importSave(text: string): GameState {
  const bin = atob(text.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return readSave(new TextDecoder().decode(bytes));
}

export function serialize(s: GameState): string {
  return toJSON(s);
}

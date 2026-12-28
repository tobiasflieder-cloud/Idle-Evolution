// Balancing-Simulation: ein Bot spielt mehrere Generationen und misst die Balancing-Ziele
// aus docs/design/balancing.md (Kauf-Abstände, Abstände zwischen neuen Dingen, Generationsdauer).
// Ausführen mit: npm run sim
import { it, expect } from 'vitest';
import { newGame, type GameState } from '../state';
import { tick } from '../tick';
import { dnaBreakdown } from '../actions';
import { cellWork, fighters, genomeMult, globalMult, squadStrength, waveStrength, waveGenes, creatureStats, creatureStatsFor, waveOf } from '../tick';
import {
  quoteStructure, buyStructure, quoteEff, buyEff, buyEnzyme, enzymeAvailable,
  quoteCreature, buyCreature, quoteTrait, buyTrait, dnaGain, prestige, canPrestige, buyGene, geneCost,
  structureVisible, structureUnlocked, unlockStructure, combatUnlocked, tap,
  quoteDnaBoost, buyDnaBoost, dnaBoosts, quotePath, buyPath, pathUnlocked, canSpecialize, specialize,
  pathGate, quoteEnzymeLevel, buyEnzymeLevel, enzymeLevelGate, quoteMeta, buyMeta, chooseFerment, fermentAvailable,
  upgradeRes, upRes, quoteCombatEnz, buyCombatEnz, bulkPlan, buyBulk, type BulkId,
  unlockCostOf, specBiomass, specProteins, geneOpen, startBoss, autoBuy, autoUnlocked, effAutoUnlocked, autoKey, autoPointless, metaVisible, offlineCapHours,
  buyCell, buyCellLevel, cellTypesOf, quoteCell, evolve4, startFruit,
  phagoOpen, quotePhago, buyPhago, hydroOpen, hydroGate, quoteHydro, buyHydro,
} from '../actions';
import * as DATA from '../data';
import { countShare } from '../counts';
import { META_VAL } from '../data';
import { LIPID, STRUCTURES, ENZYMES, TRAITS, GENES, METAS, COMBAT_ENZ, ASGARD, ALPHA, MIMI, WIMPER, FREMD, HYDRO_UP, type StructureId } from '../data';
import { waveStrengthFor, toxinState, toxinStep, yieldFactor as proteinFactor } from '../tick';
import { habitatNow, sporeSeed, stageOf, effMult, geneMult, structMult, foodMult, enzymePower } from '../tick';
import { fmtArea, fmtMass, fmtTime, fmt as fmtNum } from '../num';
import { serialize, fromJSON } from '../save';
import { takeAllSymbionts } from '../symbionts';
import { cycleNeed, cycleStatus } from '../cycles';
import { bestEnergyOpt, energyOptions } from '../energy';
import { upCost, upCofs, synthOpen, RECIPES, canBuyUp, buySynthUp, upLock, slotCount, startOrder, recipeOpen, SYNTH_UP, synthMult, labGeneMult, expMult, type CofactorId, type SynthUpId } from '../synth';

/** Summe aller gekauften Einheiten (zum Zählen von Käufen) */
function units(s: GameState): number {
  const r = s.run;
  let n = fighters(s) + Object.values(r.dnaBoost).reduce((a, b) => a + b, 0);
  for (const st of Object.values(r.structures)) n += st.count + st.eff + (st.eff2 ?? 0) + (st.eco ?? 0) + (st.spec ? 1 : 0);
  for (const v of Object.values(r.traits)) n += v;
  for (const v of Object.values(r.enzLvl ?? {})) n += v;
  for (const v of Object.values(r.meta ?? {})) n += v;
  for (const v of Object.values(r.enzymes)) n += v ? 1 : 0;
  return n;
}

/**
 * Rückkehr nach einer Pause (Feedback 80): Wie viele Käufe sind dann möglich (Kaskade eingeschlossen),
 * und wie lange dauert es danach, bis wieder etwas bezahlbar ist?
 */
/** Schlüssel aller kaufbaren Dinge mit ihrer Stufe (eine „Kaufhandlung“ = ein Ding wurde erhöht, egal um wie viel) */
function levels(s: GameState): Map<string, number> {
  const r = s.run;
  const m = new Map<string, number>();
  for (const [k, st] of Object.entries(r.structures)) { m.set(k, st.count); m.set(k + 'e', st.eff); m.set(k + 's', st.eff2 ?? 0); m.set(k + 'o', st.eco ?? 0); }
  for (const [k, v] of Object.entries(r.traits)) m.set('t' + k, v);
  for (const [k, v] of Object.entries(r.enzLvl ?? {})) m.set('z' + k, v);
  for (const [k, v] of Object.entries(r.meta ?? {})) m.set('m' + k, v);
  m.set('creat', fighters(s)); for (const [k, v] of Object.entries(r.dnaBoost)) m.set('dna-' + k, v);
  return m;
}

function returnTest(s0: GameState, pause: number): { buys: number; items: number; wait: number; specs: number } {
  const s = fromJSON(serialize(s0));
  setAutos(s, true);
  for (let t = 0; t < pause; t += 2) { tick(s, 2); autoBuy(s, 2); }
  const tr: Tracker = { buys: [], news: [], cover: [], amino: [], o2: [] };
  const u0 = units(s);
  const lv0 = levels(s);
  const spec0 = specLevels(s);
  for (let k = 0; k < 200; k++) {
    const before = units(s);
    bot(s, tr);
    tick(s, 0.5);
    if (units(s) === before) break;
  }
  const specs = specLevels(s) - spec0;
  const buys = units(s) - u0;
  const after = levels(s);
  const items = [...after].filter(([k, v]) => v > (lv0.get(k) ?? 0)).length;
  let wait = 0;
  const u1 = units(s);
  while (wait < 4 * 3600) {
    for (let i = 0; i < 10; i++) tick(s, 1);
    wait += 10;
    bot(s, tr);
    if (units(s) > u1) break;
  }
  return { buys, items, wait, specs };
}
/** Summe der Spezialisierungs-Stufen (Feedback 137: nach einer Pause höchstens eine neue) */
function specLevels(s: GameState): number {
  return Object.values(s.run.structures).reduce((a, st) => a + (st.spec ? Math.max(1, st.specLvl ?? 1) : 0), 0);
}

/**
 * Rückkehr mit „Alle +1“ (Feedback 88): Der Spieler tippt nur noch die Knöpfe „Alle +1“, solange einer bezahlbar ist.
 * Ein Tipp = eine Kaufhandlung.
 */
const BULKS: BulkId[] = ['struct', 'eff', 'eco', 'special', 'trait', 'enzLvl', 'meta', 'cenz'];
function returnBulk(s0: GameState, pause: number): { clicks: number; buys: number } {
  const s = fromJSON(serialize(s0));
  for (let t = 0; t < pause; t += 2) tick(s, 2);
  const u0 = units(s);
  let clicks = 0;
  for (let k = 0; k < 300; k++) {
    const ok = BULKS.filter((b) => bulkPlan(s, b).ok);
    if (!ok.length) break;
    for (const b of ok) if (buyBulk(s, b) > 0) clicks++;
    tick(s, 0.5);
  }
  return { clicks, buys: units(s) - u0 };
}

interface Tracker {
  /** Zeitpunkte größerer Käufe (Upgrades mit Proteinen, Enzymen, Hydrolasen; ohne Strukturen und Jägerzellen, die das Spiel automatisch kauft) */
  big?: number[];
  /** ATP-Deckung (Angebot/Bedarf) je Bot-Zug in der aktiven Phase */
  cover: number[];
  /** Aminosäure-Deckung (Bildung / Bedarf der Ribosomen) */
  amino: number[];
  /** Merkmal-Stufen bei der ersten Jägerzelle */
  traitsAtFirst?: number;
  buys: number[]; // Zeitpunkte von Käufen
  news: { t: number; what: string }[]; // Zeitpunkte von „etwas Neuem“
  /** Kampf-Upgrade wäre mit Proteinen/Enzymen bezahlbar, aber es fehlen Fremdgene (bzw. umgekehrt) */
  fgBlock?: number;
  protBlock?: number;
  /** Stufe 3: Hydrolasen reichen nicht für das billigste Upgrade */
  hydroBlock?: number;
  /** Stufe 3: Sauerstoff-Deckung (Angebot/Bedarf der Atmung) */
  o2: number[];
  /** Fremdgen-Vorrat ÷ Fremdgen-Preis des billigsten nächsten Kampf-Upgrades, je Bot-Zug (Feedback 152) */
  fg?: number[];
  /** v0.53.0 (Punkte 219, 222): aktive Sekunden, ATP-Auslastung (Bedarf/Bildung) alle 10 aktiven s, Käufe (Bot + Auto) in den ersten 15/30 aktiven min, Welle nach 10/60 aktiven min */
  act?: number;
  load?: number[];
  /** v0.58.0 (Punkt 237): Auslastung offline (alle 10 min Spielzeit) */
  loadOff?: number[];
  peak?: { ld: number; t: number; txt: string };
  /** Punkt 286 (v0.74.0): alle 10 aktiven s: Ribosomen warten auf Aminosäuren (0/1), Deckung, Proteinrate */
  aaLack?: number[];
  aaCov?: number[];
  protR?: number[];
  /** Punkt 288: Anteile an Aminosäuren (Mitochondrium, Lysosomen) und Biomasse (glattes ER) */
  src?: number[][];
  b15?: number;
  b30?: number;
  w10?: number;
  w60?: number;
  rates?: string[];
  ord0?: number;
  /** v0.57.0 (Punkt 234): Membran-Organellen, die am nächsten Stück scheitern – an Lipiden bzw. an Biomasse (je aktive 10 s) */
  lipBlk?: number;
  bioBlk?: number;
  /** Punkt 246: welcher Energie-Kauf lohnt am meisten (je aktive 10 s, ab dem Mitochondrium) */
  best?: Record<string, number>;
}

/** Ein Bot-Zug. Gibt zurück, wie viele Käufe er gemacht hat. */
function ENV0() { return (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}; }
/** Biosynthese (v0.32.0): Ausbau zuerst, dann Wirkung; freie Plätze mit dem Cofaktor füllen, der gerade fehlt */
const SYNTH_PRIO: SynthUpId[] = ['auto', 'plaetze', 'glykolyse', 'nadpool', 'acetyl', 'wegB6', 'tempo', 'ertrag', 'wegBiotin', 'wegFolat', 'ero1', 'cytochrom', 'transaminase', 'carboxylase', 'purin', 'methyl'];
/** Punkt 272: Ausbauten aus dem Genom-Strang, gekauft, solange sie höchstens halb so viel kosten wie der Haupt-Ausbau ihres Cofaktors */
const SYNTH_COMBI: [SynthUpId, SynthUpId][] = [['pdh', 'glykolyse'], ['acp', 'acetyl'], ['myoglobin', 'cytochrom'], ['sdh', 'ero1'], ['shmt', 'transaminase']];
function synthBot(s: GameState) {
  const sy = s.run.synth;
  // v0.54.0: wie ein Spieler auf das wichtigere Upgrade sparen (Cofaktor nicht für spätere Upgrades ausgeben)
  for (let k = 0; k < 40; k++) {
    const saved = new Set<CofactorId>();
    let u: SynthUpId | undefined;
    // v0.58.0 (Punkt 239): NAD⁺-Pool (ATP) und Glykolyse-Zwischenprodukte (Biomasse) teilen sich das NAD⁺ abwechselnd
    const prio = (sy.up.nadpool ?? 0) <= (sy.up.glykolyse ?? 0) ? SYNTH_PRIO.map((x) => (x === 'glykolyse' ? 'nadpool' : x === 'nadpool' ? 'glykolyse' : x)) : [...SYNTH_PRIO];
    prio.unshift(...SYNTH_COMBI.filter(([id, main]) => !upLock(s, id) && upCost(s, id) <= 0.5 * upCost(s, main)).map(([id]) => id));
    prio.push(...SYNTH_COMBI.map(([id]) => id));
    for (const id of prio) {
      if (upLock(s, id) || (sy.up[id] ?? 0) >= SYNTH_UP[id].max) continue;
      if (upCofs(id).some((c) => saved.has(c))) continue;
      if (canBuyUp(s, id)) { u = id; break; }
      for (const c of upCofs(id)) saved.add(c);
    }
    if (!u || !buySynthUp(s, u)) break;
  }
  // gesuchter Cofaktor: der des ersten noch nicht bezahlbaren Upgrades in der Reihenfolge
  const want = SYNTH_PRIO.find((id) => !upLock(s, id) && (sy.up[id] ?? 0) < SYNTH_UP[id].max);
  const order = RECIPES.filter((r) => recipeOpen(s, r.id)).map((r) => r.id).sort((a, b) => sy.cof[a] - sy.cof[b]);
  const pref: CofactorId[] = want ? [SYNTH_UP[want].cof, ...order.filter((x) => x !== SYNTH_UP[want].cof)] : order;
  // Auto-Wiederholung: was als Nächstes läuft, nach dem aktuellen Bedarf umstellen (wie ein Spieler)
  for (let i = 0; i < slotCount(s); i++) sy.slots[i].last = pref[i % pref.length] ?? sy.slots[i].last;
  for (let i = 0; i < slotCount(s); i++) {
    if (sy.slots[i].order) continue;
    // nicht alle Plätze mit demselben Cofaktor belegen
    const busy = new Set(sy.slots.map((x) => x.order));
    const c = pref.find((id) => !busy.has(id) && startOrder(s, i, id)) ?? pref.find((id) => startOrder(s, i, id));
    if (!c) break;
  }
}
// Werte zum Ausprobieren überschreiben: SIM_SET="WAVE.bossHp=4;DNA_DAMP.exp=0.4;GENE.kernhuelle.baseCost=1e5"
for (const kv of (ENV0().SIM_SET ?? '').split(';').filter(Boolean)) {
  const [path, val] = kv.split('=');
  const keys = path.split('.');
  let o = DATA as unknown as Record<string, Record<string, unknown>>;
  for (const k of keys.slice(0, -1)) o = o[k] as Record<string, Record<string, unknown>>;
  (o as Record<string, unknown>)[keys[keys.length - 1]] = Number(val);
}
if (ENV0().SIM_FREMD_NUC !== undefined) FREMD.nucPer = Number(ENV0().SIM_FREMD_NUC);
/**
 * Profile mit Kalendertagen (v0.50.0, Punkt 213): Sitzungen über den Tag verteilt (erste Sitzung 7:00, die allererste
 * dauert 1 h), dazwischen und nachts offline mit der echten Offline-Grenze. In den Sitzungen kauft das Profil wie der
 * Bot, dazu „Alle +1“ bei Merkmalen; vor dem Wechsel alle Proteine in die DNA-Polymerase.
 * - „ziel“ (Standard für alle Tagesziele; „tobi“ = alter Name): 6 Besuche à 10 min (7:00, 9:45, 12:30, 15:15, 18:00, 20:45).
 * - „viel“ (Gegenprobe, Tobis Protokoll 13.–17.12.): 40 Besuche à 1,75 min alle 24 min von 7:00 bis 22:36, ~70 min/Tag.
 * Wechsel wie ein vernünftiger Spieler: zu Beginn einer Sitzung, frühestens nach TOBI_MIN_H (12 h), wenn die DNA-Ausbeute
 * in den letzten 12 h um weniger als 25 % gestiegen ist, sobald die DNA das 2,5-Fache
 * der vorigen Generation erreicht (bis v0.50.0: sobald „Über dem Rekord“ auf 0,85 dämpfte, das war derselbe Auslöser),
 * spätestens nach 5 Tagen.
 * Standard („bot“): durchgehend online, 2 h aktiv, danach alle 30 min ein Zug.
 */
const PROFILE0 = ENV0().SIM_PROFILE ?? 'bot';
const PROFILE = PROFILE0 === 'tobi' || PROFILE0 === 'dna' ? 'ziel' : PROFILE0;
/**
 * v0.64.0 (Punkt 268): Gen-Käufe „DNA zuerst“ wie Tobi: in Stufe 2 alle DNA-Gene voll, danach alles andere, solange DNA da ist.
 * SIM_PROFILE=dna = Ziel-Profil mit diesem Käufer; SIM_DNA_FIRST=1 schaltet ihn in jedem Profil ein (z. B. viel).
 */
const DNA_FIRST = PROFILE0 === 'dna' || ENV0().SIM_DNA_FIRST === '1';
/** ab diesem Anteil des Eukaryot-Preises spart der DNA-zuerst-Käufer auf den Eukaryoten */
const DNA_SAVE = 0.4;
const VIEL = PROFILE === 'viel';
/** Profil mit Kalendertagen (ziel oder viel) */
const TOBI = PROFILE === 'ziel' || VIEL;
const ACTIVE_H = 2;
const DAY = 86400;
/** Wechsel frühestens nach TOBI_MIN_H Stunden (v0.50.0 wieder 12 wie vor v0.49.0) */
const TOBI_MIN_H = Number(ENV0().SIM_TOBI_MIN_H ?? 12);
/** Schalter aus v0.49.0: Generation höchstens TOBI_MAX_H Stunden (0 = aus, Standard) */
const TOBI_MAX_H = Number(ENV0().SIM_TOBI_MAX_H ?? 0);
/**
 * Wechsel, sobald die DNA-Ausbeute das TOBI_TARGET-fache der vorigen Generation erreicht (0 = aus). v0.49.0: 2,2 (Tobi);
 * v0.50.0: aus; v0.51.0 (Punkt 214): 2,5 als Ersatz für den Wechsel bei „Über dem Rekord“ ≤ 0,85 (gleicher Auslöser:
 * ungedämpft etwa das 2,5-Fache des Rekords). Ein Spieler sieht: Die DNA hat sich mehr als verdoppelt.
 */
const TOBI_TARGET = Number(ENV0().SIM_TOBI_TARGET ?? 2.5);
/** DNA der vorigen Generation; vor dem ersten Wechsel 100 (wie der frühere Start-Rekord, Punkt 195): Generation 1 wechselt bei 250 */
let lastGenDna = 100;
/** Sitzungsbeginn in Sekunden ab 7:00 (ganze Sekunden, sonst bleibt die Uhr an Rundungsfehlern hängen) */
const SESS = VIEL ? Array.from({ length: 40 }, (_, i) => i * 1440) : [0, 2.75, 5.5, 8.25, 11, 13.75].map((h) => h * 3600);
/** Sitzungslänge in Minuten (SIM_SESS_MIN; v0.49.0 hatte 30 als Standard): ziel 10, viel 1,75 */
const SESS_LEN = Number(ENV0().SIM_SESS_MIN ?? (VIEL ? 1.75 : 10)) * 60;
/** Uhr seit Spielbeginn (Tag 1, 7:00) in Sekunden; Bot: Summe der Spielzeit */
let wall = 0;
/** Offline verlorene Zeit (über der Offline-Grenze) */
let lostOffline = 0;
function sessionAt(w: number): { in: boolean; end: number; next: number } {
  const d = Math.floor(w / DAY), o = w - d * DAY;
  for (const st of SESS) {
    const len = d === 0 && st === 0 ? 3600 : SESS_LEN;
    if (o >= st && o < st + len) return { in: true, end: d * DAY + st + len, next: 0 };
    if (o < st) return { in: false, end: 0, next: d * DAY + st };
  }
  return { in: false, end: 0, next: (d + 1) * DAY };
}
/** Tag (ab 1,0) und Generation beim Erreichen von Stufen und Bossen */
const reached = new Map<string, string>();
let curGen = 1;
/** v0.61.0 (Punkt 245): Phasen in Stufe 2 ohne bezahlbares Gen */
let noBuyRun = 0, noBuyMax = 0, noBuyTime = 0, st2Time = 0;
function reach(k: string, cond: boolean) { if (cond && !reached.has(k)) reached.set(k, `Tag ${(1 + wall / DAY).toFixed(1)} (Gen. ${curGen})`); }
/** Punkt 274: Gene des Stammbaums 3 mit der Eukaryot-Generation, vor der sie gekauft wurden */
const gene3 = new Map<string, number>();
function milestones(s: GameState) {
  reach('Asgard besiegt', !!s.prestige.asgard);
  reach('Proto-Eukaryot', stageOf(s) >= 2);
  reach('Alphaproteobakterium besiegt', !!s.prestige.alpha);
  reach('Mitochondrium', s.prestige.genes.mito > 0);
  reach('Eukaryot', stageOf(s) >= 3);
  reach('Wimpertierchen besiegt', !!s.prestige.wimper);
  reach('Mimivirus besiegt', !!s.prestige.mimi);
  reach('Zellverbund', stageOf(s) >= 4);
  if (stageOf(s) >= 4) for (const w of [5, 10, 15, 25, 30, 35]) reach(`Verbund-Welle ${w}`, s.run.highestWave >= w);
  reach('Myxococcus besiegt', !!s.prestige.myxo);
  reach('D. caveatum besiegt', !!s.prestige.caveatum);
  for (let i = 1; i <= s.prestige.habitat; i++) reach(`Lebensraum ${DATA.HABITATS[i].name}`, true);
}
/** v0.51.0 (Punkt 214): Langtest je Generation, DNA bei 1,5- und 3-facher Dauer (Spalte „Lang ×1,5/×3“) */
const LONG = ENV0().SIM_LONG === '1';
/** Auto-Schalter wie ein Spieler: alle Strukturen an, außer beim Sparen auf eine Spezialisierung (seit v0.53.0 nur Strukturen, Punkt 220) */
function setAutos(s: GameState, on: boolean) {
  // v0.59.0 (Punkt 241): mit Ras/MAPK zusätzlich die Ertrag-Pfade
  if (effAutoUnlocked(s)) for (const d of STRUCTURES) if (d.eff) s.settings.auto[autoKey.eff(d.id)] = on;
  if (!autoUnlocked(s)) return;
  for (const d of STRUCTURES) s.settings.auto[autoKey.struct(d.id)] = on;
}
const NO_SYNTH = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SIM_NO_SYNTH;

function bot(s: GameState, tr: Tracker): void {
  if (synthOpen(s) && !NO_SYNTH) synthBot(s);
  takeAllSymbionts(s); // Punkt 274e: „Aufnehmen“ tippen
  const r = s.run;
  const L = s.live;
  const t = r.time;
  const buy = (ok: boolean) => { if (ok) tr.buys.push(t); return ok; };
  const news = (what: string) => tr.news.push({ t, what });

  for (const e of ENZYMES) if (enzymeAvailable(s, e.id) && !r.enzymes[e.id] && buy(buyEnzyme(s, e.id))) news(e.name);

  // Freischalten, sobald es höchstens ein Drittel der Biomasse kostet
  for (const d of STRUCTURES) {
    if (structureVisible(s, d.id) && !structureUnlocked(s, d.id) && r.biomass.mul(0.34).gte(unlockCostOf(s, d.id)) && buy(unlockStructure(s, d.id))) news(d.name);
  }

  // Punkt 286 (v0.74.0): keine Ribosomen und keinen Ribosomen-Ertrag kaufen, solange Aminosäuren fehlen (wie der Auto-Kauf)
  // höchstens eine Ribosomen-Stufe je Zug, damit die Anzeige den Mangel zeigen kann
  const riboFull = stageOf(s) >= 3 && autoPointless(s, 'ribosom');
  let riboIdle = stageOf(s) >= 3 && autoPointless(s, 'eff:ribosom');
  // Biomasse: Engpass zuerst
  for (let k = 0; k < 20; k++) {
    const want: StructureId[] = [];
    const short = L.atpSupply < L.atpDemand * 0.95;
    if (short) want.push('membran');
    // v0.53.0 (Punkt 223): Geißeln bringen Beute (Beutereste, Fremdgene), keine Energie
    if (r.structures.geissel.count < r.structures.zytoplasma.count / 5) want.push('geissel');
    if (r.structures.ribosom.count < r.structures.zytoplasma.count / 3 && !riboFull) want.push('ribosom');
    if (r.enzymeEra && r.structures.chaperon.count < r.structures.zytoplasma.count / 6) want.push('chaperon');
    // Stufe 2: Lipide als Baumaterial (Transporter) und Golgi
    if (stageOf(s) >= 2) {
      if (r.structures.fettsaeure.count < r.structures.zytoplasma.count / 4) want.push('fettsaeure');
      if (r.structures.golgi.count < r.structures.zytoplasma.count / 8) want.push('golgi');
    }
    // Stufe 3: Globine (mehr ATP je Glukose); Lysosomen; glattes ER (Lipide, Entgiftung)
    if (stageOf(s) >= 3) {
      const z = r.structures.zytoplasma.count;
      if (r.structures.globin.count < z / 6) want.push('globin');
      if (r.structures.lysosom.count < z / 6) want.push('lysosom');
      if (r.structures.ser.count < z / 6 || L.toxCover < 1) want.push('ser');
    }
    want.push('zytoplasma');
    for (const id of ['plasmid', 'nukleoid'] as StructureId[]) {
      if (structureUnlocked(s, id) && quoteStructure(s, id).cost.lt(r.biomass.mul(0.25))) want.unshift(id);
    }
    // Stufe 4 (v0.70.0): bei jedem Besuch einen Fruchtkörper, sobald er bezahlbar ist
    if (buy(startFruit(s)) && r.fruits === 0) news('Fruchtkörper');
    // Stufe 4 (v0.69.0): Zellteilung, sobald eine Zelle höchstens ein Drittel der Biomasse kostet; Typ-Stufen mit cAMP
    for (const c of cellTypesOf(s)) {
      if (quoteCell(s, c, 1).cost.lt(r.biomass.mul(0.34)) && buy(buyCell(s, c, 1)) && r.cells[c].n === 1) news(`Zelltyp ${c}`);
      if (buy(buyCellLevel(s, c, 1)) && r.cells[c].lvl === 1) news(`Stufe ${c}`);
    }
    let bought = false;
    for (const id of want) {
      if (!structureUnlocked(s, id)) continue;
      if (buy(buyStructure(s, id))) { bought = true; break; }
      if (short) break; // auf den Engpass sparen
    }
    if (!bought) break;
  }
  // Boss-Pause (Feedback 107): starten, sobald der Schwarm etwa gleich stark ist
  if (r.battle.bossWait && squadStrength(s) >= 0.8 * waveStrengthFor(s, r.battle.bossWait)) startBoss(s);
  const qc = quoteCreature(s);
  if (combatUnlocked(s) && qc.cost.lt(r.biomass.mul(0.3))) {
    const first = fighters(s) === 0;
    if (buy(buyCreature(s)) && first) news('Jägerzelle');
  }

  // Proteine: billigstes Effizienz-Level, Merkmal oder Polymerase (Enzyme haben Vorrang)
  const pendingEnz = ENZYMES.find((e) => !r.enzymes[e.id] && enzymeAvailable(s, e.id));
  for (let k = 0; k < 10 && !pendingEnz; k++) {
    const opts: { cost: number; buy: () => boolean; what?: string; res?: 'protein' | 'enzym' }[] = [];
    for (const d of STRUCTURES) {
      if (d.id === 'ribosom' && riboIdle) continue;
      const q = quoteEff(s, d.id);
      if (q && r.structures[d.id].count > 0 && !pathGate(s, d.id, 'eff')) opts.push({ cost: q.cost.toNumber(), buy: () => { const ok = buyEff(s, d.id); if (ok && d.id === 'ribosom' && stageOf(s) >= 3) riboIdle = true; return ok; } });
    }
    // Aminosäure-Synthese, wenn die Ribosomen auf Aminosäuren warten
    // Sparsamkeit und Spezial (per Gen freigeschaltet)
    for (const d of STRUCTURES) {
      if (r.structures[d.id].count === 0) continue;
      for (const p of ['eco', 'special'] as const) {
        if (!pathUnlocked(s, d.id, p)) continue;
        const q = quotePath(s, d.id, p);
        if (q && q.n > 0) opts.push({ res: upRes(p), cost: q.cost.toNumber() * (p === 'special' && d.id === 'zytoplasma' && L.riboLimit === 'amino' ? 0.7 : 1.2), buy: () => buyPath(s, d.id, p) });
      }
    }
    // Kampf-Upgrades: ohne genug Fremdgene nicht kaufbar (Feedback 136); gezählt wird, welche Kostenart bremst
    const fgOk = (q: { genes?: { lte(x: unknown): boolean } }) => !q.genes || q.genes.lte(r.fremdgene);
    if (fighters(s) > 0) for (const tr2 of TRAITS) {
      const q = quoteTrait(s, tr2.id);
      if (!fgOk(q)) { if (r.proteins.gte(q.cost)) tr.fgBlock = (tr.fgBlock ?? 0) + 1; continue; }
      if (r.proteins.lt(q.cost)) tr.protBlock = (tr.protBlock ?? 0) + 1;
      opts.push({ cost: q.cost.toNumber() * 0.8, buy: () => buyTrait(s, tr2.id), what: r.traits[tr2.id] === 0 ? tr2.name : undefined });
    }
    if (dnaGain(s) > 0) opts.push({ cost: quoteDnaBoost(s, 'polymerase').cost.toNumber() * 1.5, buy: () => buyDnaBoost(s, 'polymerase') });
    if (dnaGain(s) > 0 && dnaBoosts(s).includes('reparatur')) opts.push({ res: 'enzym', cost: quoteDnaBoost(s, 'reparatur').cost.toNumber() * 1.5, buy: () => buyDnaBoost(s, 'reparatur') });
    // Enzym-Stufen und Stoffwechsel-Upgrades
    for (const e of ENZYMES) {
      const q = quoteEnzymeLevel(s, e.id);
      if (q && !enzymeLevelGate(s, e.id)) opts.push({ res: 'protein', cost: q.cost.toNumber() * 1.3, buy: () => buyEnzymeLevel(s, e.id), what: r.enzLvl[e.id] === 0 ? `${e.name} Stufe 2` : undefined });
    }
    if (r.enzymeEra && fighters(s) > 0) for (const ce of COMBAT_ENZ) {
      const q = quoteCombatEnz(s, ce.id);
      if (!fgOk(q)) continue;
      opts.push({ res: 'enzym', cost: q.cost.toNumber() * 1.2, buy: () => buyCombatEnz(s, ce.id) });
    }
    // Stufe 3: Phagozytose (Enzyme + Fremdgene) und Hydrolasen-Upgrades (eigene Kasse)
    if (phagoOpen(s)) {
      const q = quotePhago(s);
      if (fgOk(q) && q.n > 0) opts.push({ res: 'enzym', cost: q.cost.toNumber() * 1.0, buy: () => buyPhago(s), what: (r.phago ?? 0) === 0 ? 'Phagozytose' : undefined });
    }
    for (const m of METAS) {
      if (!metaVisible(s, m.id)) continue;
      // Feedback 191: Anabolismus nur, solange nach dem Kauf noch ATP übrig ist
      if (m.id === 'anabol') {
        const step = (L.sinkDemand.wachstum / (1 + META_VAL.anabAtp * DATA.metaEff('anabol', r.meta.anabol))) * META_VAL.anabAtp * (DATA.metaEff('anabol', r.meta.anabol + 1) - DATA.metaEff('anabol', r.meta.anabol));
        if (L.atpDemand + step > L.atpSupply * 0.95) continue;
      }
      const q = quoteMeta(s, m.id);
      if (q.n > 0) opts.push({ res: upRes(m.id), cost: q.cost.toNumber() * (m.id === 'aaTransport' && L.riboLimit === 'amino' ? 0.8 : 1.5), buy: () => buyMeta(s, m.id), what: r.meta[m.id] === 0 ? m.name : undefined });
    }
    opts.sort((a, b) => a.cost - b.cost);
    // Je Kasse (Proteine, Enzyme) wie bisher: die billigste Option kaufen, sonst darauf sparen
    let o: (typeof opts)[number] | undefined;
    for (const kasse of ['protein', 'enzym'] as const) {
      const c = opts.find((x) => (x.res ?? 'protein') === kasse);
      if (c && c.buy()) { o = c; break; }
    }
    if (!o) break;
    buy(true);
    (tr.big ??= []).push(t);
    if (o.what) news(o.what.includes('Stufe') || METAS.some((m) => m.name === o.what) ? o.what : `Merkmal ${o.what}`);
  }
  // Punkt 194: Nukleotide für die nächsten zwei Replikationszyklen zurückhalten
  { const keep = cycleNeed(s).nuc.add(cycleNeed(s, r.cycles + 1).nuc); while (r.nucleotides.sub(quoteDnaBoost(s, 'replikation').cost).gte(keep) && buy(buyDnaBoost(s, 'replikation'))); }
  // Punkt 265: Lipide in die Membran der Tochterzelle, höchstens ein Drittel des Vorrats (der Rest baut Organellen)
  while (quoteDnaBoost(s, 'membran').cost.lte(r.lipids.mul(0.34)) && buy(buyDnaBoost(s, 'membran')));
  // Hydrolasen: billigstes Upgrade kaufen
  if (hydroOpen(s)) for (let k = 0; k < 5; k++) {
    const h = HYDRO_UP.filter((x) => !hydroGate(s, x.id) && quoteHydro(s, x.id).n > 0).sort((a, b) => quoteHydro(s, a.id).cost.cmp(quoteHydro(s, b.id).cost))[0];
    if (!h) break;
    const first = (r.hydro[h.id] ?? 0) === 0;
    if (!buy(buyHydro(s, h.id))) { tr.hydroBlock = (tr.hydroBlock ?? 0) + 1; break; }
    (tr.big ??= []).push(t);
    if (first) news(h.name);
  }
  if (stageOf(s) >= 2 && t < 2 * 3600 && L.mitoCap > 0) tr.o2.push(L.respired / Math.max(1e-9, L.sugarUptake));
  // Gärungsweg: gemischte Säuregärung bei ATP-Mangel, sonst Milchsäure (schnellere Aufnahme)
  if (fermentAvailable(s)) {
    const want = L.atpSupply < L.atpDemand ? 'gemischt' : fighters(s) > 0 ? 'ethanol' : 'milch';
    if (r.ferment !== want) { if (r.ferment === 'keine') news('Gärungsweg'); chooseFerment(s, want); }
  }
  if (TOBI && fighters(s) > 0) while (bulkPlan(s, 'trait').ok && buyBulk(s, 'trait') > 0) buy(true);
  if (t < 2 * 3600 && L.atpDemand > 0) tr.cover.push(L.atpSupply / L.atpDemand);
  const fgr = fgRatio(s);
  if (fgr !== undefined) (tr.fg ??= []).push(fgr);
  if (t < 2 * 3600 && L.riboMax > 0) tr.amino.push((L.aminoProd + L.aminoImport) / L.riboMax);
  if (fighters(s) > 0 && tr.traitsAtFirst === undefined) tr.traitsAtFirst = Object.values(r.traits).reduce((a, b) => a + b, 0);
  // Spezialisierung, sobald möglich und höchstens die halbe Biomasse kostet
  for (const d of STRUCTURES) {
    if (d.spec && canSpecialize(s, d.id).ok && r.biomass.mul(0.5).gte(specBiomass(s, d.id))) { const pr = r.proteins.toNumber(); if (buy(specialize(s, d.id))) news(`${d.spec.name} (Proteine ${Math.round(pr)})`); }
  }
  // Zusätzliche Käufe zählen nur einmal pro Zug (ein „Kaufmoment“)
  const last = tr.buys.length;
  if (last > 1) {
    const now = tr.buys.filter((x) => x === t).length;
    if (now > 1) tr.buys.splice(last - now + 1, now - 1);
  }
}

/** Kampf-Buchführung: Fremdgene (Feedback 136), Herkunft der Nukleotide (Feedback 135), Kampfdauer */
interface BioAcc {
  /** Punkt 270 (v0.65.0): Sekunden der ersten 2 h eines Laufs: gesamt, mit ATP-Auslastung über 100 %; Laufzeit bei Welle 20 */
  early?: { all: number; over: number; act: number; actOver: number; w20?: number; w20all: number; w20over: number; /** aktive Sekunden in Stunde 4–12 (nachts kauft niemand) */ a412?: number };
  /** Punkt 269 (v0.65.0): Summe der Stoffwechsel-Stufen zu jeder vollen Stunde des Laufs */
  metaH?: number[];
  /** Punkt 274 (v0.66.0): Laufzeit (s) beim ersten Sieg über Welle 5, 10, …, 40 */
  waveT?: number[];
 genes: number; nucLoot: number; nucNovo: number; nucFremd: number; durN: number[]; durB: number[]; bossStop?: Map<number, number>; bossTime?: number[];
  /** Punkt 194: wann jede Bedingung des laufenden Zyklus erfüllt wurde, welche zuletzt (je Zyklus) und Zeitpunkte der Zyklen */
  cyc?: { met: Partial<Record<'bio' | 'time' | 'nuc', number>>; last: Record<'bio' | 'time' | 'nuc', number>; at: number[]; nucUsed: number } }
/** Ein Tick mit Buchführung */
function simTick(s: GameState, dt: number, acc?: BioAcc) {
  const ev = tick(s, dt);
  if (!acc) return;
  const cy = (acc.cyc ??= { met: {}, last: { bio: 0, time: 0, nuc: 0 }, at: [], nucUsed: 0 });
  for (const e of ev) if (e.type === 'cycle') {
    // die Bedingung, die zuletzt erfüllt wurde (noch nicht vermerkt = genau in diesem Schritt)
    const t = (k: 'bio' | 'time' | 'nuc') => cy.met[k] ?? s.run.time;
    const k = (['bio', 'time', 'nuc'] as const).reduce((a, b) => (t(b) > t(a) ? b : a));
    cy.last[k]++;
    cy.at.push(s.run.time);
    cy.nucUsed += cycleNeed(s, e.n - 1).nuc.toNumber();
    cy.met = {};
  }
  { const st = cycleStatus(s); for (const k of ['bio', 'time', 'nuc'] as const) if (st[k] >= 1 && cy.met[k] === undefined) cy.met[k] = s.run.time; }
  {
    const e = (acc.early ??= { all: 0, over: 0, act: 0, actOver: 0, w20all: 0, w20over: 0 });
    const over = s.live.atpSupply > 0 && s.live.atpDemand > s.live.atpSupply ? dt : 0;
    if (s.run.time <= 7200) { e.all += dt; e.over += over; if (dt === 0.5) { e.act += dt; e.actOver += over; } }
    if (dt === 0.5 && s.run.time > 4 * 3600 && s.run.time <= 12 * 3600) e.a412 = (e.a412 ?? 0) + dt;
    if (e.w20 === undefined) { e.w20all += dt; e.w20over += over; if (s.run.highestWave >= 20) e.w20 = s.run.time; }
    const mh = (acc.metaH ??= []);
    if (s.run.time >= mh.length * 3600 && mh.length <= 12) mh.push(Object.values(s.run.meta).reduce((a, v) => a + (v ?? 0), 0));
  }
  acc.nucNovo += s.live.nucDeNovo * dt;
  acc.nucFremd += s.live.fremdNuc * dt;
  acc.nucLoot += Math.max(0, s.live.nucleotideRate - s.live.nucDeNovo - s.live.fremdNuc) * dt;
  for (const e of ev) {
    // Boss-Stopp bis Sieg (v0.37.0, Feedback 173)
    if (e.type === 'bossWait') (acc.bossStop ??= new Map()).set(e.wave, s.run.time);
    if (e.type === 'win' && acc.bossStop?.has(e.wave)) { (acc.bossTime ??= []).push(s.run.time - acc.bossStop.get(e.wave)!); acc.bossStop.delete(e.wave); }
    if (e.type === 'win' && e.firstTime && e.wave % 5 === 0) (acc.waveT ??= [])[e.wave / 5] = s.run.time;
    if (e.type === 'win') acc.genes += waveGenes(s, e.wave) * (e.firstTime && e.wave === 1 ? FREMD.first : 1);
    if (e.type === 'win' || e.type === 'loss') (waveOf(s, e.wave).boss ? acc.durB : acc.durN).push(e.dur);
  }
}

/**
 * Fremdgen-Vorrat in „nächsten Upgrade-Preisen“ (Feedback 152): Vorrat ÷ Fremdgen-Preis des billigsten nächsten
 * Kampf-Upgrades (Merkmale, Kampf-Enzyme, Phagozytose). Ohne Jägerzellen: keine Angabe.
 */
function fgRatio(s: GameState): number | undefined {
  const r = s.run;
  if (fighters(s) <= 0) return undefined;
  const prices: number[] = TRAITS.map((x) => quoteTrait(s, x.id)).filter((q) => q.n > 0).map((q) => q.genes!.toNumber());
  if (phagoOpen(s)) { const q = quotePhago(s); if (q.n > 0) prices.push(q.genes!.toNumber()); }
  if (!prices.length) return undefined;
  return r.fremdgene.toNumber() / Math.max(1, Math.min(...prices));
}

/** Messpunkt einer Generation: DNA, Kampfkraft, höchste Welle und Fremdgen-Vorrat in Upgrade-Preisen */
interface Snap { dna: number; str: number; wave: number; fg?: number }
const snapOf = (s: GameState): Snap => ({ dna: dnaGain(s), str: fighters(s) > 0 ? squadStrength(s) : 0, wave: s.run.highestWave, fg: fgRatio(s) });

/**
 * Kampfkraft-Zuwachs je Sekunde Einkommen (Feedback 119): „eine Zelle mehr“ (Biomasse) gegen das billigste
 * Merkmal (Proteine). Prozent mehr Kampfkraft geteilt durch die Sekunden, die man für den Kauf produzieren muss.
 */
function cellVsUpgrade(s: GameState): string {
  const r = s.run;
  if (fighters(s) <= 0) return '–';
  const base = squadStrength(s);
  const cs = creatureStats(s);
  const qc = quoteCreature(s);
  const cellCost = qc.cost.toNumber() / Math.max(1, qc.n);
  const cellGain = squadStrength(s, cs, fighters(s) + 1) / base - 1;
  const cellSec = cellCost / Math.max(1e-9, s.live.biomassRate.toNumber());
  let best = { gain: 0, sec: Infinity, name: '' };
  for (const t of TRAITS) {
    const q = quoteTrait(s, t.id);
    const st = creatureStatsFor(s, { ...r.traits, [t.id]: r.traits[t.id] + 1 });
    const g = squadStrength(s, st) / base - 1;
    const sec = q.cost.toNumber() / Math.max(1e-9, s.live.proteinNet);
    if (g / sec > best.gain / best.sec) best = { gain: g, sec, name: t.name };
  }
  const per = (g: number, sec: number) => (sec > 0 && Number.isFinite(sec) ? (100 * g) / sec : 0);
  return `Zelle +${(100 * cellGain).toFixed(1)} % für ${fmtTime(cellSec)} Biomasse (${per(cellGain, cellSec).toExponential(1)} %/s) · Merkmal ${best.name} +${(100 * best.gain).toFixed(1)} % für ${fmtTime(best.sec)} Proteine (${per(best.gain, best.sec).toExponential(1)} %/s)`;
}

interface GenResult {
  seconds: number;
  dna: number;
  log: string[];
}

/**
 * Spielt eine Generation. Aktive Phase: in den ersten 2 Stunden handelt der Bot jede Sekunde
 * (in der ersten halben Stunde tippt er dazu 1× pro Sekunde). Danach schaut er nur alle 30 Minuten rein.
 * Er wechselt die Generation, wenn die DNA pro Stunde nicht mehr steigt.
 */
/** Mindestdauer einer Generation in Sekunden (SIM_G1_HOURS: lange erste Generation wie bei Tobi, Feedback 156) */
let minTime = 0;
/**
 * Feedback 185: Ausbaugrad am Ende der Generation. Stoffwechsel-Upgrades (begrenzt): gekaufte Stufen / Höchststufen
 * der in dieser Stufe sichtbaren; dazu alle mit Proteinen bzw. Enzymen bezahlten Upgrade-Stufen zusammen
 * (Stoffwechsel, Enzym-Stufen, Sparsamkeit, Spezial).
 */
function upgradeShare(s: GameState): { meta: string; up: number; atpLoad?: number } {
  const r = s.run;
  let lv = 0, mx = 0;
  for (const m of METAS) { if (!metaVisible(s, m.id)) continue; lv += r.meta[m.id]; mx += m.knick ?? m.max ?? 0; }
  let up = lv;
  for (const e of ENZYMES) up += r.enzLvl[e.id] ?? 0;
  for (const d of STRUCTURES) up += (r.structures[d.id].eco ?? 0) + (r.structures[d.id].specLvl ?? 0);
  return { meta: mx > 0 ? `${lv}/${mx}=${Math.round((100 * lv) / mx)}%` : '–', up };
}
/** Kennzahlen je Generation für die Übersicht am Ende */
const stats: { aaLack?: number[]; aaCov?: number[]; protR?: number[]; src?: number[][]; waveT?: number[]; early?: BioAcc['early']; metaH?: number[]; best?: Record<string, number>; mix?: string; peak?: { ld: number; t: number; txt: string }; lipBlk?: number; bioBlk?: number; load?: number[]; loadOff?: number[]; b15?: number; b30?: number; w10?: number; w60?: number; g: number; stage: number; day: number; hours: number; perH: number; medGap: number; p90Gap: number; bossN: number; bossFast: number; bossMed: number; wave: number; yieldF: number; dna?: number; meta: string; up: number; atpLoad?: number; anab: string; cyc?: string; long?: string }[] = [];
/** Punkt 193: Stufen je sichtbarem Stoffwechsel-Upgrade (Anteil an der Höchststufe) */
function metaLevels(s: GameState): Record<string, number> {
  return Object.fromEntries(METAS.filter((m) => metaVisible(s, m.id)).map((m) => [m.id, s.run.meta[m.id]]));
}
function playGeneration(s: GameState, label: string, g = 1): GenResult {
  const tr: Tracker = { buys: [], news: [], cover: [], amino: [], o2: [], ord0: s.prestige.orders ?? 0 };
  const marks = new Map<string, number>();
  const mark = (k: string, cond: boolean) => { if (cond && !marks.has(k)) marks.set(k, s.run.time); };
  const snaps = new Map<number, Snap>();
  const bio: BioAcc = { genes: 0, nucLoot: 0, nucNovo: 0, nucFremd: 0, durN: [], durB: [] };
  let checkT = 0;
  const gainHist: number[] = [];
  let lastWave = 0;
  const maxSec = 4 * DAY;
  const sessions: [number, number][] = [];
  let returnLog = '';
  let meta1h = null as Record<string, number> | null;
  const mark2 = () => {
    const r = s.run;
    if (r.highestWave > lastWave) { tr.news.push({ t: r.time, what: `Welle ${r.highestWave}` }); lastWave = r.highestWave; }
    mark('1. Zytoplasma', r.structures.zytoplasma.count > 0);
    mark('Ribosomen', r.structures.ribosom.count > 0);
    mark('Amylase', r.enzymes.amylase);
    mark('1. Jägerzelle', fighters(s) > 0);
    mark('Welle 1', r.highestWave >= 1);
    mark('Welle 10', r.highestWave >= 10);
    mark('1. Chaperon', r.structures.chaperon.count > 0);
    mark('Wechsel möglich', dnaGain(s) > 0);
    for (const h of [1, 2, 4, 11, 24]) if (r.time >= h * 3600 && !snaps.has(h)) snaps.set(h, snapOf(s));
    milestones(s);
  };
  const pre1h = () => {
    if (!meta1h && s.run.time >= 3600) meta1h = metaLevels(s);
    if (!returnLog && s.run.time >= 3600) {
      returnLog = '  Rückkehr nach Pause (ab 1 h): ' + [900, 3600, 14400].map((p) => {
        const x = returnTest(s, p);
        return `${fmtTime(p)}: ${x.buys} Stück in ${x.items} Kaufhandlungen (${x.specs} Spezialisierungen), dann ${fmtTime(x.wait)} bis zum nächsten`;
      }).join(' · ') + '\n  Rückkehr nur mit „Alle +1“: ' + [900, 3600, 14400].map((p) => {
        const x = returnBulk(s, p);
        return `${fmtTime(p)}: ${x.clicks} Tipps für ${x.buys} Stück`;
      }).join(' · ');
    }
  };
  /** v0.58.0 (Punkt 237): Zustand in der höchsten Auslastungsspitze (offline) */
  const peakTxt = (x: GameState) => { const L = x.live; const d = L.sinkDemand; const st = x.run.structures; return `Angebot ${fmtNum(L.atpSupply)} Bedarf ${fmtNum(L.atpDemand)} [W ${fmtNum(d.wachstum)} P ${fmtNum(d.protein)} B ${fmtNum(d.bewegung)} K ${fmtNum(d.kampf)} S ${fmtNum(d.synthese)} F ${fmtNum(d.faltung)}] Mem ${st.membran.count}/${st.membran.eff} Zyto ${st.zytoplasma.count}/${st.zytoplasma.eff}/eco${st.zytoplasma.eco} Ribo ${st.ribosom.count}/${st.ribosom.eff}/eco${st.ribosom.eco} Chap ${st.chaperon.count} Geißel ${st.geissel.count} Glc ${fmtNum(L.sugarUptake)} apg ${L.atpPerGlucose.toFixed(1)} Cristae ${x.run.meta.cristae} Amylase ${x.run.enzLvl.amylase} Kampf ${x.run.battle.active ? 'ja' : 'nein'}`; };
  /** Eine aktive Sekunde: Ticks, Auto-Kauf, Tippen, Bot-Zug */
  const activeSecond = () => {
    // v0.42.0: Auto-Kauf pausieren, solange auf eine Spezialisierung gespart wird (nur die Biomasse fehlt),
    // sonst hält der Auto-Kauf die Biomasse dauerhaft unter der Schwelle (wie ein Spieler, der kurz abschaltet)
    const saving = STRUCTURES.some((d) => d.spec && canSpecialize(s, d.id).reason === 'Zu wenig Biomasse oder Proteine' && s.run.proteins.gte(specProteins(s, d.id)));
    setAutos(s, !saving);
    const nb0 = tr.buys.length;
    let na = 0;
    for (let i = 0; i < 2; i++) { simTick(s, 0.5, bio); na += autoBuy(s, 0.5); }
    if (s.run.structures.zytoplasma.count === 0) { tap(s); if (Math.round(s.run.time) % 2 === 0) tap(s); }
    else if (s.run.time < 1800) tap(s);
    bot(s, tr);
    mark2();
    const act = (tr.act = (tr.act ?? 0) + 1);
    const nBuy = tr.buys.length - nb0 + na;
    if (act <= 900) tr.b15 = (tr.b15 ?? 0) + nBuy;
    if (act <= 1800) tr.b30 = (tr.b30 ?? 0) + nBuy;
    if (act === 600) tr.w10 = s.run.highestWave;
    if (act === 3600) tr.w60 = s.run.highestWave;
    if (act % 10 === 0 && s.live.atpSupply > 0) (tr.load ??= []).push(s.live.atpDemand / s.live.atpSupply);
    if (act % 10 === 0 && s.live.riboMax > 0) {
      (tr.aaLack ??= []).push(s.live.riboLimit === 'amino' ? 1 : 0);
      (tr.aaCov ??= []).push((s.live.aminoProd + s.live.aminoImport) / s.live.riboMax);
      (tr.protR ??= []).push(s.live.proteinRate);
      const aa = s.live.aminoProd || 1, bio0 = s.live.biomassRate.toNumber() || 1;
      (tr.src ??= []).push([s.live.aminoMito / aa, s.live.aminoLyso / aa, s.live.bioSer / bio0, s.live.cells.bio / bio0]);
    }
    if (act % 30 === 0 && s.prestige.genes.mito > 0) { const b = bestEnergyOpt(energyOptions(s)); if (b) { const m = (tr.best ??= {}); m[b.id] = (m[b.id] ?? 0) + 1; } }
    // Punkt 234: Woran scheitert das nächste Stück einer Membran-Organelle (ab dem Stück, das Lipide kostet)?
    if (act % 10 === 0 && stageOf(s) >= 2) {
      for (const d of STRUCTURES) {
        if (!d.lipid || !structureUnlocked(s, d.id) || s.run.structures[d.id].count + 1 < LIPID.from) continue;
        const q1 = quoteStructure(s, d.id, 1);
        if (q1.ok || q1.n === 0) continue;
        if (q1.lipids && s.run.lipids.lt(q1.lipids)) tr.lipBlk = (tr.lipBlk ?? 0) + 1;
        else tr.bioBlk = (tr.bioBlk ?? 0) + 1;
      }
    }
    // v0.54.0 (Punkt 225): Produktionsraten für die festen Labor-Preise
    if ([300, 600, 900, 1200, 1800, 3600, 4 * 3600].includes(act)) (tr.rates ??= []).push(labRates(act));
  };
  const labRates = (act: number) => {
    const L = s.live;
    return `${act / 60}min: ATP ${fmtNum(L.atpSupply)}/${((100 * L.atpDemand) / Math.max(1e-9, L.atpSupply)).toPrecision(2)} % (Zellen ${Math.round((100 * L.sinkDemand.zellen) / Math.max(1e-9, L.atpDemand))} %) M${s.run.structures.membran.count} E${s.run.cells.energie.n} Y${fmtNum(L.atpSupply / Math.max(1, s.run.structures.membran.count + cellWork(s, 'energie')))} W${s.run.highestWave} Bio ${fmtNum(L.biomassRate.toNumber())} Nuk ${fmtNum(L.nucleotideRate)} AS ${fmtNum(L.aminoProd + L.aminoImport)} Lip ${fmtNum(L.lipidRate)} (Vorrat Nuk ${fmtNum(s.run.nucleotides.toNumber())} Bio ${fmtNum(s.run.biomass.toNumber())} Lip ${fmtNum(s.run.lipids.toNumber())})`;
  };
  const genWall0 = wall;
  const hist0: { t: number; g: number }[] = [];
  if (TOBI) {
    // v0.43.0 (Punkt 195): Kalendertage. Sitzungen à 10 min (am ersten Tag die erste 1 h), dazwischen offline
    // wie im Spiel (grobe Schritte, Auto-Kauf, echte Offline-Grenze). Wechsel zu Beginn einer Sitzung, frühestens
    // nach 12 h, wenn die DNA-Ausbeute in den letzten 12 h um weniger als 25 % gestiegen ist (höchstens 5 Tage).
    const hist = hist0;
    for (;;) {
      pre1h();
      const ss = sessionAt(wall);
      if (!ss.in) {
        const gap = ss.next - wall;
        const capped = Math.min(gap, offlineCapHours(s) * 3600);
        const dt = Math.max(0.5, capped / Number(ENV0().SIM_OFF_STEPS ?? (VIEL ? 1000 : 6000))); // viel: 40 kurze Lücken am Tag, gröbere Schritte
        let nextL = 0;
        for (let t = 0; t < capped; ) { const st = Math.min(dt, capped - t); simTick(s, st, bio); autoBuy(s, st); t += st; if (t >= nextL && s.live.atpSupply > 0) { const ld = s.live.atpDemand / s.live.atpSupply; (tr.loadOff ??= []).push(ld); if (ld > (tr.peak?.ld ?? 0)) tr.peak = { ld, t: s.run.time, txt: peakTxt(s) }; nextL += 600; } }
        s.run.away = (s.run.away ?? 0) + gap;
        lostOffline += gap - capped;
        wall += gap;
        mark2();
        continue;
      }
      const gw = wall - genWall0;
      const gNow = dnaGain(s);
      if (gw >= TOBI_MIN_H * 3600 && gNow > 0) {
        const ref = [...hist].reverse().find((h) => h.t <= gw - 12 * 3600);
        // v0.51.0 (Punkt 214): Statt bei „Über dem Rekord“ ≤ 0,85 (das war ungedämpft etwa das 2,5-Fache des Rekords)
        // wechselt das Profil jetzt bei TOBI_TARGET × DNA der vorigen Generation (Standard 2,5)
        if ((ref && gNow < ref.g * 1.25) || gw >= 5 * DAY || (TOBI_MAX_H > 0 && gw >= TOBI_MAX_H * 3600) || (TOBI_TARGET > 0 && lastGenDna > 0 && gNow >= lastGenDna * TOBI_TARGET)) break;
      }
      hist.push({ t: gw, g: gNow });
      const t0 = s.run.time;
      while (wall < ss.end) { activeSecond(); wall += 1; }
      sessions.push([t0, s.run.time]);
    }
  } else while (s.run.time < maxSec) {
    pre1h();
    const active = s.run.time < ACTIVE_H * 3600;
    if (active) activeSecond();
    else {
      // Grobe Schritte außerhalb der aktiven Phase (wie Offline-Fortschritt), Bot schaut alle 30 min rein
      for (let i = 0; i < 900; i++) { simTick(s, 2, bio); autoBuy(s, 2); }
      bot(s, tr);
      mark2();
    }
    const r = s.run;
    // v0.43.0: Bot wechselt frühestens nach 12 h, wenn die DNA-Ausbeute in den letzten 4 h um weniger als 20 % gestiegen ist
    if (r.time - checkT >= 1800) {
      const g = dnaGain(s);
      gainHist.push(g);
      const ref = gainHist.length > 8 ? gainHist[gainHist.length - 9] : 0;
      if (g > 0 && ref > 0 && g < ref * 1.2 && r.time >= minTime) break;
      checkT = r.time;
    }
  }
  // v0.63.0 (Punkt 263): Verlauf der DNA im Lauf; Zuwachs je Stunde in Stunde 10–12 gegen den Schnitt des Laufs bis dahin
  let dnaCurve = '';
  if (TOBI) {
    const h = [...hist0, { t: wall - genWall0, g: dnaGain(s) }];
    const at = (x: number) => { const j = h.findIndex((p) => p.t >= x * 3600); if (j < 0) return NaN; if (j === 0) return h[0].g; const a = h[j - 1], b = h[j]; return a.g + ((b.g - a.g) * (x * 3600 - a.t)) / Math.max(1, b.t - a.t); };
    const hours = [2, 4, 6, 8, 10, 12, 16, 24, 36, 48].filter((x) => x * 3600 <= wall - genWall0);
    dnaCurve = `  DNA im Lauf: ${hours.map((x) => `${x} h ${fmtNum(at(x))}`).join(' · ')} · Zuwachs je Stunde 10–12 h ÷ Schnitt 0–12 h: ${((at(12) - at(10)) / 2 / (at(12) / 12)).toFixed(2)}`;
  }
  if (!TOBI) wall += s.run.time;
  // v0.51.0 (Punkt 214): Langtest (SIM_LONG=1). Dieselbe Generation auf einem Klon 1,5× und 3× so lange laufen lassen
  // (grobe Schritte mit Auto-Kauf, alle 30 min ein Bot-Zug, wie ein Spieler, der ab und zu reinschaut); DNA im Verhältnis.
  let longX = '';
  let longLog = '';
  if (LONG && dnaGain(s) > 0) {
    const dur = TOBI ? wall - genWall0 : s.run.time;
    const g0 = dnaGain(s);
    const c = fromJSON(serialize(s));
    const ctr: Tracker = { buys: [], news: [], cover: [], amino: [], o2: [] };
    let done = 0;
    const parts: string[] = [];
    for (const f of [1.5, 3]) {
      const target = (f - 1) * dur;
      while (done < target) { for (let i = 0; i < 900 && done < target; i++) { tick(c, 2); autoBuy(c, 2); done += 2; } bot(c, ctr); }
      parts.push((dnaGain(c) / g0).toFixed(2));
    }
    // Wachstum der einzelnen Faktoren bei 3-facher Dauer (ohne Gen-Faktoren, die ändern sich nicht)
    const f0 = new Map(dnaBreakdown(s).factors.map((f) => [f.id, f.value]));
    const grow = dnaBreakdown(c).factors.filter((f) => f0.has(f.id) && Math.abs(f.value / f0.get(f.id)! - 1) > 0.005).map((f) => `${f.id} ×${(f.value / f0.get(f.id)!).toFixed(2)}`);
    if (grow.length) longLog = (`  Langtest ×3: ${grow.join(' · ')} · Biomasse ×${fmtNum(c.run.maxBiomass.div(s.run.maxBiomass).toNumber())}`);
    longX = parts.join('/');
  }

  // Auswertung der Balancing-Ziele (nur die aktive Phase der ersten 2 h)
  const active = (x: number) => (TOBI ? sessions.some(([a, b]) => x >= a && x <= b) : x <= ACTIVE_H * 3600);
  // Tobi-Profil: nur Abstände innerhalb einer Sitzung (offline wird nicht gekauft)
  const sid = (x: number) => (TOBI ? sessions.findIndex(([a, b]) => x >= a && x <= b) : 0);
  const gaps = (ts: number[]) => ts.slice(1).map((x, i) => (sid(x) === sid(ts[i]) ? x - ts[i] : -1)).filter((x) => x >= 0);
  const startBuy = marks.get('1. Zytoplasma') ?? 0;
  const buyTimes = [...new Set(tr.buys)].filter((x) => active(x) && x >= startBuy).sort((a, b) => a - b);
  const buyGaps = gaps(buyTimes);
  const newsTimes = [...new Set(tr.news.map((n) => Math.round(n.t)))].filter(active).sort((a, b) => a - b);
  const newsGaps = gaps(newsTimes);
  const max = (a: number[]) => (a.length ? Math.max(...a) : 0);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const longBuyGaps = buyGaps.filter((x) => x > 300).length;

  const r = s.run;
  const log: string[] = [];
  if (longLog) log.push(longLog);
  if (dnaCurve) log.push(dnaCurve);
  const metaEnd = metaLevels(s);
  log.push(`--- ${label}${stageOf(s) === 2 ? ' [Proto-Eukaryot]' : stageOf(s) === 3 ? ' [Eukaryot]' : stageOf(s) === 4 ? ' [Zellverbund]' : ''} (Genom ${s.prestige.genome.toNumber()} kbp) ---`);
  log.push('  ' + [...marks].map(([k, t]) => `${k} ${fmtTime(t)}`).join(' · '));
  const sh = (h: number, f: (x: Snap) => string) => (snaps.has(h) ? f(snaps.get(h)!) : '–');
  log.push(`  DNA bei 1 / 2 / 4 / 11 / 24 h: ${[1, 2, 4, 11, 24].map((h) => sh(h, (x) => fmtNum(x.dna))).join(' / ')} · Kampfkraft: ${[1, 2, 4, 11, 24].map((h) => sh(h, (x) => fmtNum(x.str))).join(' / ')} · Welle: ${[1, 2, 4, 11, 24].map((h) => sh(h, (x) => String(x.wave))).join(' / ')}`);
  const med = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);
  log.push(`  Kampfdauer (Median): normale Wellen ${med(bio.durN).toFixed(1)} s, Bosse ${med(bio.durB).toFixed(1)} s · Kämpfe ${bio.durN.length + bio.durB.length}`);
  log.push(`  Zucker: Aufnahme ${fmtNum(s.live.sugarUptake)}/s (Membran × Nahrung ${s.live.foodMult.toFixed(2)}) · Gärung ${s.run.ferment}`);
  log.push(`  Fremdgene: erhalten ${fmtNum(bio.genes)}, Vorrat am Ende ${fmtNum(r.fremdgene)} · Kampf-Upgrade gebremst durch Fremdgene ${tr.fgBlock ?? 0}× / durch Proteine ${tr.protBlock ?? 0}× (Bot-Züge) · Nukleotide aus Beute ${((100 * bio.nucLoot) / Math.max(1e-9, bio.nucLoot + bio.nucNovo + bio.nucFremd)).toFixed(0)} % (${fmtNum(bio.nucLoot)} von ${fmtNum(bio.nucLoot + bio.nucNovo + bio.nucFremd)}) · aus Fremdgen-Abbau ${((100 * bio.nucFremd) / Math.max(1e-9, bio.nucLoot + bio.nucNovo + bio.nucFremd)).toFixed(1)} % (${fmtNum(bio.nucFremd)})`);
  {
    const fg = [...(tr.fg ?? [])].sort((a, b) => a - b);
    const f1 = (x?: number) => (x === undefined ? '–' : x < 10 ? x.toFixed(1) : fmtNum(x));
    log.push(`  Fremdgen-Vorrat in Upgrade-Preisen (Ziel Median ≤ 3): Median ${f1(fg[Math.floor(fg.length / 2)])}, Maximum ${f1(fg[fg.length - 1])} · bei 1 / 2 / 4 h: ${[1, 2, 4].map((h) => (snaps.has(h) ? f1(snaps.get(h)!.fg) : '–')).join(' / ')}`);
  }
  if (synthOpen(s)) log.push(`  Labor-Raten: ${[...(tr.rates ?? []), labRates(0).replace('0min', 'Ende')].join(' | ')} · Aufträge ${(s.prestige.orders ?? 0) - (tr.ord0 ?? 0)}`);
  log.push(`  Kampfkraft am Ende ${fmtNum(fighters(s) > 0 ? squadStrength(s) : 0)} · ${cellVsUpgrade(s)}`);
  log.push(`  Käufe (aktive Phase): ${buyTimes.length}, Abstand Ø ${fmtTime(avg(buyGaps))}, max ${fmtTime(max(buyGaps))}, Lücken > 5 min: ${longBuyGaps}`);
  {
    const activeH = Math.max(0.1, (TOBI ? sessions.reduce((a, [x, y]) => a + Math.max(0, y - Math.max(x, startBuy)), 0) : Math.min(r.time, ACTIVE_H * 3600) - startBuy) / 3600);
    // Wartezeit bis zum nächsten größeren Kauf (Feedback 170): nur Upgrades, ab 30 min nach dem ersten Kauf, bis Ende der aktiven Phase
    const bigTimes = [...new Set(tr.big ?? [])].filter((x) => active(x) && x >= startBuy).sort((a, b) => a - b);
    const late = gaps(bigTimes.filter((x) => x > startBuy + 1800));
    const bt = bio.bossTime ?? [];
    stats.push({ aaLack: tr.aaLack ?? [], aaCov: tr.aaCov ?? [], protR: tr.protR ?? [], src: tr.src ?? [], waveT: bio.waveT, early: bio.early, metaH: bio.metaH, best: tr.best, mix: `Cristae ${s.run.meta.cristae} · Membran-Ertrag ${s.run.structures.membran.eff} · ATP je Glukose ${fmtNum(s.live.atpPerGlucose)} · veratmet ${Math.round((100 * s.live.respired) / Math.max(1e-9, s.live.sugarUptake))} % · NAD⁺-Pool ${s.run.synth.up.nadpool}`, peak: tr.peak, lipBlk: tr.lipBlk ?? 0, bioBlk: tr.bioBlk ?? 0, load: tr.load ?? [], loadOff: tr.loadOff ?? [], b15: tr.b15, b30: tr.b30, w10: tr.w10, w60: tr.w60, g, stage: stageOf(s), day: 1 + wall / DAY, hours: (TOBI ? wall - genWall0 : r.time) / 3600, perH: buyTimes.length / activeH, medGap: med(late), p90Gap: [...late].sort((a, b) => a - b)[Math.floor(late.length * 0.9)] ?? 0, bossN: bt.length, bossFast: bt.filter((x) => x < 60).length, bossMed: med(bt), wave: r.highestWave, yieldF: proteinFactor(s), ...upgradeShare(s), anab: `${upgradeRes(s) === 'enzym' ? 'E' : 'P'} ${metaEnd.anabol === undefined ? '–' : `${meta1h?.anabol ?? '–'}→${metaEnd.anabol}`}`, cyc: `${r.cycles} (B${bio.cyc?.last.bio ?? 0}/Z${bio.cyc?.last.time ?? 0}/N${bio.cyc?.last.nuc ?? 0})`, atpLoad: (() => { const l = tr.cover.map((c) => 1 / c).sort((a, b) => a - b); return l[Math.floor(l.length / 2)] ?? 0; })(), long: longX });
    log.push(`  Käufe je aktiver Stunde ${(buyTimes.length / activeH).toFixed(0)} · Median-Wartezeit bis zum nächsten Upgrade (ab 30 min) ${fmtTime(med(late))} · 90-%-Wert ${fmtTime(stats[stats.length - 1].p90Gap)} · Bosse: ${bt.length}, davon < 1 min nach dem Stopp ${bt.filter((x) => x < 60).length}, Median ${fmtTime(med(bt))} · Proteinausbeute-Faktor ${proteinFactor(s).toFixed(1)}`);
  }
  log.push(`  Neues (aktive Phase): ${newsTimes.length}×, Abstand Ø ${fmtTime(avg(newsGaps))}, max ${fmtTime(max(newsGaps))}`);
  if (returnLog) log.push(returnLog);
  {
    const cy = bio.cyc;
    const at = cy?.at ?? [];
    const by = (h: number) => at.filter((x) => x <= h * 3600).length;
    const hs = [1, 2, 4, 11, 24, 48];
    const gapsC = at.map((x, i) => x - (i ? at[i - 1] : 0));
    log.push(`  Replikationszyklen: ${r.cycles} (bei ${hs.join(' / ')} h: ${hs.map(by).join(' / ')}) · zuletzt erfüllt: Biomasse ${cy?.last.bio ?? 0} · Zeit ${cy?.last.time ?? 0} · Nukleotide ${cy?.last.nuc ?? 0} · Abstände ${gapsC.length ? `${fmtTime(gapsC[0])} … ${fmtTime(gapsC[gapsC.length - 1])}` : '–'} · Nukleotide verbraucht ${fmtNum(cy?.nucUsed ?? 0)}, Vorrat ${fmtNum(r.nucleotides)} · nächster bei ${fmtMass(cycleNeed(s).bio)}, ${fmtNum(cycleNeed(s).nuc)} Nukl., ${fmtTime(cycleNeed(s).time)}`);
  }
  // Punkt 193: Anteil gekaufter Stufen je Stoffwechsel-Upgrade nach 1 h und am Ende (Währung der Generation)
  const metaRef = (id: string) => { const d = DATA.META[id as DATA.MetaId]; return d.knick ?? d.max ?? 1; }; // Knickstufe (v0.65.0)
  const pctOf = (id: string, v?: number) => (v === undefined ? '–' : `${Math.round((100 * v) / metaRef(id))} %`);
  log.push(`  Stoffwechsel-Stufen 1 h → Ende (${upgradeRes(s) === 'enzym' ? 'Enzym-Phase' : 'Protein-Phase'}): ` + Object.entries(metaEnd).map(([id, v]) => `${id} ${meta1h?.[id] ?? '–'}→${v}/${metaRef(id)} (${pctOf(id, meta1h?.[id])} → ${pctOf(id, v)})`).join(' · '));
  if (stageOf(s) >= 2 && s.live.mitoCap > 0) { const o2 = [...tr.o2].sort((a, b) => a - b); log.push(`  Atmung (alle 2 h): veratmeter Anteil Median ${Math.round(100 * (o2[Math.floor(o2.length / 2)] ?? 0))} % · am Ende veratmet ${fmtNum(s.live.respired)} von Aufnahme ${fmtNum(s.live.sugarUptake)}, Kapazität ${fmtNum(s.live.mitoCap)} Glc/s · Cristae ${s.run.meta.cristae ?? 0} · ATP je Glukose ${s.live.atpPerGlucose.toFixed(1)} · Globine ×${s.live.globinMult.toFixed(2)}`); }
  if (stageOf(s) === 1) log.push(`  Endboss: ${s.prestige.asgard ? 'besiegt' : 'offen'} · Stärke Schwarm/Asgard ${(squadStrength(s) / waveStrength(ASGARD.wave)).toExponential(2)} · höchste Welle ${s.run.highestWave}`);
  else if (stageOf(s) >= 3) {
    if (stageOf(s) === 4) { const sd = sporeSeed(s); log.push(`  Reichweite: ${fmtArea(s.run.reach)} (+${fmtArea(s.live.reachRate * 3600)}/h) · ${DATA.HABITATS[habitatNow(s)].name} · ${s.run.fruits} Fruchtkörper · nimmt mit: ${sd.total} Startzellen, ${fmtArea(sd.area)}`); }
    if (stageOf(s) === 4) log.push(`  Verbund: ${Object.entries(s.run.cells).map(([k, c]) => `${k} ${c.n} (Stufe ${c.lvl})`).join(' · ')} · cAMP ${fmtNum(s.run.camp.toNumber())} (+${fmtNum(s.live.campRate)}/s) · Anteil Zelltypen: Biomasse ${Math.round((100 * s.live.cells.bio) / Math.max(1e-9, s.live.biomassRate.toNumber()))} %, ATP ${Math.round((100 * s.live.cells.atp) / Math.max(1e-9, s.live.atpSupply))} %, Lipide ${Math.round((100 * s.live.cells.lipid) / Math.max(1e-9, s.live.lipidRate))} %`);
    const o2 = [...tr.o2].sort((a, b) => a - b);
    const L3 = s.live;
    const tox = toxinState(s);
    log.push(stageOf(s) === 4 ? `  Stufe 4 · Schutzzellen ${s.run.cells.schutz.n} (Stufe ${s.run.cells.schutz.lvl}, ${s.run.cells.schutz.seed} aus Sporen) · Stärke/Myxococcus ${(squadStrength(s) / waveStrengthFor(s, DATA.MYXO.wave)).toExponential(2)} · /D. caveatum ${(squadStrength(s) / waveStrengthFor(s, DATA.CAVEATUM.wave)).toExponential(2)} · höchste Welle ${s.run.highestWave}` : `  Stufe 3 · Wimpertierchen ${s.prestige.wimper ? 'besiegt' : 'offen'} (Stärke/Wimper ${(squadStrength(s) / waveStrengthFor(s, WIMPER.wave)).toExponential(2)}) · Mimivirus ${s.prestige.mimi ? 'besiegt' : 'offen'} (${(squadStrength(s) / waveStrengthFor(s, MIMI.wave)).toExponential(2)}) · höchste Welle ${r.highestWave} · O₂-Katastrophe ${s.prestige.o2Event ? 'ja' : 'nein'}`);
    log.push(`  Atmung: veratmeter Anteil Median ${Math.round(100 * (o2[Math.floor(o2.length / 2)] ?? 0))} %, schlechteste 10 % ${Math.round(100 * (o2[Math.floor(o2.length / 10)] ?? 0))} % · veratmet ${fmtNum(L3.respired)} von Kapazität ${fmtNum(L3.mitoCap)} Glc/s · Globine ×${L3.globinMult.toFixed(2)} · ATP-Angebot ${fmtNum(L3.atpSupply)}`);
    log.push(`  Lipide ${fmtNum(r.lipids)} (+${fmtNum(L3.lipidRate)}/s, ER ${fmtNum(L3.lipidSer)}) · Hydrolasen ${fmtNum(r.hydrolases)} (+${fmtNum(L3.hydroRate)}/s) · Upgrades ${JSON.stringify(r.hydro)} gebremst ${tr.hydroBlock ?? 0}× · Phagozytose ${r.phago} · Gift ${tox.load > 0 ? `Last ${fmtNum(tox.load)} / Entgiftung ${fmtNum(tox.detox)} = ${Math.round(100 * tox.cover)} % (Stufe ab Welle ${toxinStep(s).step.wave})` : 'aus'} · Globine ${r.structures.globin.count} · Lysosomen ${r.structures.lysosom.count} · glattes ER ${r.structures.ser.count} · Fettsäure-T. ${r.structures.fettsaeure.count} · Golgi ${r.structures.golgi.count}`);
  }
  else log.push(`  Stufe 2 · Alphaproteobakterium: ${s.prestige.alpha ? 'besiegt' : 'offen'} · Stärke Schwarm/Alpha ${(squadStrength(s) / waveStrength(ALPHA.wave, 2)).toExponential(2)} · höchste Welle ${s.run.highestWave} · Lipide ${fmtNum(s.run.lipids)} (+${s.live.lipidRate.toFixed(1)}/s) · Fettsäure-T. ${s.run.structures.fettsaeure.count} · Golgi ${s.run.structures.golgi.count}`);
  const cv = [...tr.cover].sort((a, b) => a - b);
  const pct = (f: (x: number) => boolean) => Math.round((100 * cv.filter(f).length) / Math.max(1, cv.length));
  const Lv = s.live;
  log.push(`  DNA-Faktoren: ${dnaBreakdown(s).factors.map((f) => `${f.label} ${f.value.toFixed(2)}`).join(' · ')} · Genom ×${genomeMult(s).toFixed(1)} · global ×${globalMult(s).toFixed(1)}`);
  log.push(`  ATP-Diagnose: Kapazität ${Math.round(Lv.transportCap)} · Aufnahme ${Math.round(Lv.sugarUptake)} Glukose/s · Bedarf ${JSON.stringify(Object.fromEntries(Object.entries(Lv.sinkDemand).map(([k, v]) => [k, Math.round(v)])))} · Membran-Ertrag ${r.structures.membran.eff} · Zyto-Ertrag ${r.structures.zytoplasma.eff} · Sparsamkeit ${r.structures.zytoplasma.eco}`);
  log.push(`  Membran-Faktoren: Anzahl ${r.structures.membran.count} (Zyto ${r.structures.zytoplasma.count}, Ribo ${r.structures.ribosom.count}) · Ertrag ×${effMult(s, 'membran').toFixed(1)} (Zyto ×${effMult(s, 'zytoplasma').toFixed(1)}) · ptsG ×${geneMult(s, 'ptsG').toFixed(2)} · Meilensteine ×${structMult(s, 'membran', 'uptake').toFixed(1)} · Nahrung ×${foodMult(s).toFixed(1)} (Amylase ×${s.run.enzymes.amylase ? enzymePower(s, 'amylase').toFixed(1) : '–'}) · global ×${fmtNum(globalMult(s))} · Bedarf/Kapazität ${(Lv.atpDemand / Math.max(1, Lv.transportCap * Lv.atpPerGlucose)).toFixed(2)}`);
  const am = [...tr.amino].sort((a, b) => a - b);
  log.push(`  Aminosäure-Deckung der Ribosomen: Median ${Math.round(100 * (am[Math.floor(am.length / 2)] ?? 0))} %, schlechteste 10 % ${Math.round(100 * (am[Math.floor(am.length / 10)] ?? 0))} %, am Ende ${Math.round((100 * (s.live.aminoProd + s.live.aminoImport)) / Math.max(1e-9, s.live.riboMax))} % (Bildung ${Math.round(s.live.aminoProd)} · Transport ${Math.round(s.live.aminoImport)} · Bedarf ${Math.round(s.live.riboMax)}/s · Zyto-Spezial ${s.run.structures.zytoplasma.eff2}) · Merkmal-Stufen bei 1. Jägerzelle: ${tr.traitsAtFirst ?? '–'}`);
  log.push(`  ATP-Deckung (aktive Phase): Median ${Math.round(100 * (cv[Math.floor(cv.length / 2)] ?? 0))} %, unter 80 %: ${pct((x) => x < 0.8)} %, 80–150 %: ${pct((x) => x >= 0.8 && x <= 1.5)} %, über 150 %: ${pct((x) => x > 1.5)} %; am Ende ${Math.round((100 * s.live.atpSupply) / Math.max(1e-9, s.live.atpDemand))} %`);
  log.push(`  Wechsel nach ${fmtTime(r.time)} Spielzeit${TOBI ? ` (${fmtTime(wall - genWall0)} Kalenderzeit, Tag ${(1 + wall / DAY).toFixed(1)}, ${sessions.length} Sitzungen)` : ''}: max ${fmtMass(r.maxBiomass)}, Welle ${r.highestWave}, ` +
    `Zyto ${r.structures.zytoplasma.count}, Mem ${r.structures.membran.count}, Ribo ${r.structures.ribosom.count}, ` +
    `Geißel ${r.structures.geissel.count}, Plasm ${r.structures.plasmid.count}, Nuk ${r.structures.nukleoid.count}, ` +
    `Jäger ${fighters(s)}, Spez ${STRUCTURES.filter((d) => r.structures[d.id].spec).map((d) => d.id).join('/') || '–'}, Merkmale ${JSON.stringify(r.traits)}, Polymerase ${r.dnaBoost.polymerase}, Replikation ${r.dnaBoost.replikation}, Tochtermembran ${r.dnaBoost.membran}, Reparatur ${r.dnaBoost.reparatur}, Enzymstufen ${JSON.stringify(r.enzLvl)}, Stoffwechsel ${JSON.stringify(r.meta)}, Gärung ${r.ferment}, Chaperone ${r.structures.chaperon.count}, Enzyme ${Math.round(r.enzStock.toNumber())} (+${Math.round(s.live.enzymeRate)}/s) → DNA ${dnaGain(s)}`);
  // Feedback 188: zählende Boni zum Zeitpunkt des Wechsels
  log.push(`  Zähl-Boni: ${GENES.filter((g) => g.count).map((g) => `${g.id} ${s.prestige.genes[g.id] ? '' : '('}${Math.round(countShare(s, g.id) * 1000) / 10} %${s.prestige.genes[g.id] ? '' : ')'}`).join(' · ')}`);
  if (label.endsWith(' 1')) log.push('  Neues: ' + tr.news.filter((n) => active(n.t)).map((n) => `${fmtTime(n.t)} ${n.what}`).join(', '));
  return { seconds: TOBI ? wall - genWall0 : r.time, dna: dnaGain(s), log };
}

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
/** Spielstand beim Übergang zum Eukaryoten speichern bzw. von dort starten (schnellere Läufe für Stufe 3) */
const SNAP_OUT = ENV.SIM_SNAP_OUT;
const SNAP_IN = ENV.SIM_SNAP_IN;
let fsMod: { writeFileSync(p: string, d: string): void; readFileSync(p: string, e: string): string } | null = null;
function saveSnap(s: GameState, g: number) { fsMod?.writeFileSync(SNAP_OUT!, JSON.stringify({ g, dna: lastGenDna, save: serialize(s) })); }

it('Balancing: fünf Generationen', async () => {
  fsMod = (await import('node:' + 'fs')) as unknown as typeof fsMod;
  let s = newGame(0);
  let g0 = 1;
  if (SNAP_IN) { const j = JSON.parse(fsMod!.readFileSync(SNAP_IN, 'utf8')); s = fromJSON(j.save); g0 = j.g + 1; if (j.dna) lastGenDna = j.dna; }
  // Der Zwischenstand liegt direkt nach dem Kauf des Eukaryoten: übrige DNA wie im durchgehenden Lauf noch ausgeben
  if (SNAP_IN && stageOf(s) === 3) for (let k = 0; k < 1000; k++) {
    const c = GENES.filter((x) => (x.stage ?? 1) === 3 && geneOpen(s, x.id) && geneCost(s, x.id).lte(s.prestige.dna)).sort((a, b) => (s.prestige.genes[a.id] > 0 ? 1 : 0) - (s.prestige.genes[b.id] > 0 ? 1 : 0) || geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
    if (!c || !buyGene(s, c.id)) break;
    if (!gene3.has(c.id)) gene3.set(c.id, 1);
  }
  // SIM_VERBUND=1 (mit SIM_SNAP_IN): direkt in den Zellverbund, ohne csaA zu kaufen
  if (ENV.SIM_VERBUND && stageOf(s) === 3) { s.prestige.genes.csaA = 1; evolve4(s); }
  const log: string[] = [];
  let total = 0;
  const GENS = Number((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SIM_GENS ?? 5);
  for (let g = g0; g < g0 + GENS; g++) {
    curGen = g;
    // v0.63.0: Spielstand am Beginn jeder Generation (Vergleich Weiterspielen gegen Wechseln, mit SIM_SNAP_IN)
    if (ENV.SIM_STARTS_OUT) fsMod?.writeFileSync(`${ENV.SIM_STARTS_OUT}-${g}.json`, JSON.stringify({ g: g - 1, dna: lastGenDna, save: serialize(s) }));
    // v0.43.0: Generationen dauern mindestens 12 h (neue Ziele Tobi 15.12.), außer SIM_MIN_HOURS sagt anderes
    minTime = (g === 1 && ENV.SIM_G1_HOURS ? Number(ENV.SIM_G1_HOURS) : Number(ENV.SIM_MIN_HOURS ?? 12)) * 3600;
    const res = playGeneration(s, `Generation ${g}`, g);
    total += res.seconds;
    lastGenDna = res.dna;
    // Spielstand am Ende jeder Generation (vor dem Wechsel) für Bildschirm-Prüfungen
    if (ENV.SIM_UI_OUT) fsMod?.writeFileSync(`${ENV.SIM_UI_OUT}-${g}.json`, serialize(s));
    log.push(...res.log);
    // Schwelle muss im Moment des Wechsels vorhanden sein: ggf. ohne Kaufen warten
    let wait = 0;
    while (!canPrestige(s) && wait < 3 * 3600) { tick(s, 2); wait += 2; }
    wall += wait;
    if (wait > 0) log.push(`  Gewartet auf Wechsel-Schwelle: ${fmtTime(wait)}`);
    if (synthOpen(s)) {
      const f = (x: number) => x.toFixed(2);
      log.push(`  Labor-Wirkung: ATP ×${f(synthMult(s, 'nadpool'))} · Biomasse ×${f(synthMult(s, 'glykolyse'))} · Proteine ×${f(synthMult(s, 'acetyl'))} · Lipide ×${f(synthMult(s, 'carboxylase'))} · Enzyme ×${f(synthMult(s, 'ero1'))} · AS ×${f(synthMult(s, 'transaminase'))} · Nukleotide ×${f(synthMult(s, 'purin'))} · LP ×${f(synthMult(s, 'cytochrom'))} · DNA ×${f(synthMult(s, 'methyl'))} · Ertrag ×${f(synthMult(s, 'ertrag'))} · Tempo ×${f(synthMult(s, 'tempo'))} · Gene ×${f(labGeneMult(s))} · Erfahrung ${JSON.stringify(Object.fromEntries(RECIPES.map((r) => [r.id, `${s.run.synth.exp[r.id] ?? 0}/+${Math.round((expMult(s, r.id) - 1) * 100)}%`])))}`);
    }
    if (synthOpen(s)) log.push(`  Synthese: Stufen ${JSON.stringify(Object.fromEntries(Object.entries(s.run.synth.up).filter(([, v]) => v > 0)))} · Vorrat ${JSON.stringify(s.run.synth.cof)} · Aufträge fertig ${s.run.synth.done}`);
    // Tobi-Profil: kurz vor dem Wechsel alle Proteine in die DNA-Polymerase (Auswertung v0.35.0)
    if (TOBI) { let n = 0; for (const id of dnaBoosts(s)) while (buyDnaBoost(s, id)) n++; if (n) log.push(`  Vor dem Wechsel: ${n} Stufen DNA-Ausbeute gekauft, Polymerase jetzt ${s.run.dnaBoost.polymerase}`); }
    const gain = prestige(s);
    if (stats.length) stats[stats.length - 1].dna = gain;
    if (gain <= 0) { log.push(`  !!! Kein Generationswechsel möglich (max ${fmtMass(s.run.maxBiomass)}, jetzt ${fmtMass(s.run.biomass)})`); break; }
    // v0.61.0 (Punkt 245): Gibt es im Stammbaum der Stufe 2 etwas, das die DNA dieses Wechsels bezahlen kann? (mehrstufige Gene)
    if (stageOf(s) === 2) {
      const can = GENES.some((x) => x.stage === 2 && x.max > 1 && geneOpen(s, x.id) && geneCost(s, x.id).lte(gain));
      // Phase = aufeinanderfolgende Generationen, nach denen nichts Neues bezahlbar war
      if (can) noBuyRun = 0; else { noBuyRun += res.seconds; noBuyTime += res.seconds; noBuyMax = Math.max(noBuyMax, noBuyRun); }
      st2Time += res.seconds;
    }
    // Gene kaufen: billigstes zuerst
    const before = Object.values(s.prestige.genes).reduce((a, b) => a + b, 0);
    const dnaHad = s.prestige.dna.toNumber();
    let evolved2 = false;
    // v0.61.0 (Punkt 245): Gegenprobe zu Tobis Spielstand: Mitochondrium nach der ersten Proto-Generation zum alten Preis (vor v0.53)
    if (ENV.SIM_TOBI_MITO && stageOf(s) === 2 && !s.prestige.genes.mito) { s.prestige.alpha = true; s.prestige.genes.mito = 1; reach('Mitochondrium (alter Preis)', true); log.push(`  >>> Mitochondrium zum alten Preis nach Generation ${g}`); }
    for (let k = 0; k < 1000; k++) { // v0.64.0: war 50, damit blieb bei vielen Genen DNA liegen
      // Erbgut zuerst: dnaE erhöht die DNA jeder weiteren Generation (so würde ein Spieler es auch machen)
      // Evolution zum Proto-Eukaryoten bzw. Endosymbiose, sobald möglich
      if (geneOpen(s, 'kernhuelle') && buyGene(s, 'kernhuelle')) { log.push(`  >>> Evolution zum Proto-Eukaryoten nach Generation ${g}`); evolved2 = true; continue; }
      if (geneOpen(s, 'mito') && buyGene(s, 'mito')) { log.push(`  >>> Endosymbiose: Mitochondrium nach Generation ${g}`); continue; }
      if (geneOpen(s, 'csaA') && buyGene(s, 'csaA')) { log.push(`  >>> Evolution zum Zellverbund nach Generation ${g}`); evolved2 = true; continue; }
      if (geneOpen(s, 'eukaryot') && buyGene(s, 'eukaryot')) { log.push(`  >>> Evolution zum Eukaryoten nach Generation ${g}`); if (SNAP_OUT) saveSnap(s, g); continue; }
      if (DNA_FIRST && stageOf(s) === 2) {
        if (s.prestige.genes.mito > 0 && s.prestige.dna.gte(geneCost(s, 'eukaryot').mul(DNA_SAVE))) break;
        const dnaG = GENES.filter((x) => (x.add || x.count?.to.includes('dna') || x.id === 'topo2') && (x.stage ?? 1) <= 2);
        const cheap = (l: typeof GENES) => l.filter((x) => geneOpen(s, x.id) && !['mito', 'eukaryot'].includes(x.id) && geneCost(s, x.id).lte(s.prestige.dna)).sort((a, b) => geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
        const c = cheap(dnaG) ?? cheap(GENES);
        if (!c || !buyGene(s, c.id)) break;
        continue;
      }
      if ((['dnaE', 'dnaQ', 'dnaN'] as const).some((id) => geneOpen(s, id) && geneCost(s, id).lte(s.prestige.dna.mul(0.5)) && buyGene(s, id))) continue;
      if (stageOf(s) === 2 && (['histon', 'h3h4'] as const).some((id) => geneOpen(s, id) && geneCost(s, id).lte(s.prestige.dna.mul(0.5)) && buyGene(s, id))) continue;
      // Punkt 268: späte DNA-Gene, solange eine Stufe höchstens ein Zehntel der DNA kostet (der Rest wird gespart)
      if (stageOf(s) === 2 && (['orc', 'porvor', 'mcm', 'kondensin'] as const).some((id) => geneOpen(s, id) && geneCost(s, id).lte(s.prestige.dna.mul(0.1)) && buyGene(s, id))) continue;
      // Neue Knoten zuerst (Spieler schalten gern Neues frei), sonst das billigste
      // Ab Stufe 2 mit Mitochondrium: auf das Aktomyosin sparen (der Bot kauft sonst Stammbaum-2-Gene endlos).
      // v0.61.0 (Punkt 245): wie Tobi auch billige Gene aus Stammbaum 1 (gyrA), höchstens 2 % der DNA
      if (stageOf(s) === 2 && s.prestige.genes.mito > 0 && !s.prestige.genes.eukaryot && GENES.find((x) => x.id === 'eukaryot') && s.prestige.alpha) {
        const c2 = GENES.filter((x) => geneOpen(s, x.id) && (x.stage ?? 1) <= 2 && x.id !== 'eukaryot' && geneCost(s, x.id).lte(s.prestige.dna.mul(Number(ENV.SIM_BUY2_SHARE ?? (VIEL ? 0.5 : 0.02))))).sort((a, b) => geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
        if (!c2 || !buyGene(s, c2.id)) break;
        continue;
      }
      // Stufe 3: nur Bezahlbares, neue Knoten zuerst, sonst die billigste Stufe (Spieler sparen nicht ewig auf einen Knoten)
      if (stageOf(s) >= 3) {
        // v0.66.0: Ohne Generations-Tore spart ein Spieler auf den nächsten neuen Knoten, wenn er in Reichweite ist
        // (höchstens 4-fache DNA der letzten Generation): bis dahin nur Stufen für höchstens 5 % der DNA
        const next = GENES.filter((x) => (x.stage ?? 1) >= 3 && geneOpen(s, x.id) && s.prestige.genes[x.id] === 0).sort((a, b) => geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
        const lim = next && geneCost(s, next.id).gt(s.prestige.dna) && geneCost(s, next.id).lte(gain * 4) ? s.prestige.dna.mul(0.05) : s.prestige.dna;
        const c3 = GENES.filter((x) => geneOpen(s, x.id) && geneCost(s, x.id).lte(lim)).sort((a, b) => (s.prestige.genes[a.id] > 0 ? 1 : 0) - (s.prestige.genes[b.id] > 0 ? 1 : 0) || geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
        if (!c3 || !buyGene(s, c3.id)) break;
        continue;
      }
      const c = GENES.filter((x) => geneOpen(s, x.id) && x.id !== 'kernhuelle' && x.id !== 'mito' && x.id !== 'eukaryot').sort((a, b) => (s.prestige.genes[a.id] > 0 ? 1 : 0) - (s.prestige.genes[b.id] > 0 ? 1 : 0) || geneCost(s, a.id).cmp(geneCost(s, b.id)))[0];
      if (!c || !buyGene(s, c.id)) break;
    }
    // Spielstand zu Beginn der Stufe 2 (nach allen Gen-Käufen) für Läufe ab dem Proto-Eukaryoten
    if (evolved2 && ENV.SIM_SNAP2_OUT) fsMod?.writeFileSync(ENV.SIM_SNAP2_OUT, JSON.stringify({ g, dna: gain, save: serialize(s) }));
    evolved2 = false;
    if (stageOf(s) === 3) for (const x of GENES) if (x.stage === 3 && s.prestige.genes[x.id] > 0 && !gene3.has(x.id)) gene3.set(x.id, s.prestige.generation - s.prestige.stageStart + 1);
    milestones(s);
    const bought = Object.values(s.prestige.genes).reduce((a, b) => a + b, 0) - before;
    log.push(`  Gene nach Wechsel ${g}: ${bought} Käufe mit ${Math.round(dnaHad)} DNA (neu ${gain}) · ${JSON.stringify(Object.fromEntries(Object.entries(s.prestige.genes).filter(([, v]) => v > 0)))} · Spielzeit gesamt ${fmtTime(total)} · Tag ${(1 + wall / DAY).toFixed(1)}`);
  }
  // Punkt 274 (v0.66.0): Wellen-Tempo je Generation (Zeit bis Welle 5, 10, …) und Freischaltungen der Stufe 3
  if (stageOf(s) === 3) log.push(`Endosymbionten: ${Object.entries(s.prestige.symb ?? {}).map(([k, n]) => `${k} ${n}`).join(' · ')}`);
  log.push(`Gene der Stufe 3 (gekauft vor der n-ten Eukaryot-Generation): ${[...gene3].map(([k, n]) => `${k} ${n}`).join(' · ') || '–'}`);
  stats.filter((x) => x.stage >= 2).forEach((x) => log.push(`Wellen Gen ${x.g} St ${x.stage}: ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((i) => x.waveT?.[i] !== undefined).map((i) => `${5 * i} ${fmtTime(x.waveT![i])}`).join(' · ')} · höchste ${x.wave}`));
  // Übersicht (v0.37.0): DNA-Zuwachs je Wechsel, Käufe je Stunde, Wartezeit, Bosse
  log.push(`=== Übersicht Profil ${PROFILE} ===`);
  log.push(`Erreicht: ${[...reached].map(([k, v]) => `${k} ${v}`).join(' · ') || '–'}${lostOffline > 0 ? ` · offline verloren ${fmtTime(lostOffline)}` : ''}`);
  log.push('Gen Stufe  Tag(Ende)   Dauer   DNA        ×vorher  Welle  Käufe/h  Median-Warten  90%     Bosse(<1min)  Boss-Median  Ausbeute  Stoffw.-Ausbau  Upgr.-Stufen  ATP-Ausl.  Anabol 1h→Ende  Zyklen (zuletzt B/Z/N)  Lang ×1,5/×3');
  stats.forEach((x, i) => {
    const prev = i > 0 ? stats[i - 1].dna ?? 0 : 0;
    const ratio = prev > 0 && x.dna ? (x.dna / prev).toFixed(1) : '–';
    log.push(`${String(x.g).padStart(3)} ${String(x.stage).padStart(5)} ${x.day.toFixed(1).padStart(10)} ${fmtTime(x.hours * 3600).padStart(9)} ${fmtNum(x.dna ?? 0).padStart(9)} ${ratio.padStart(8)} ${String(x.wave).padStart(6)} ${x.perH.toFixed(0).padStart(8)} ${fmtTime(x.medGap).padStart(14)} ${fmtTime(x.p90Gap).padStart(7)} ${`${x.bossN}(${x.bossFast})`.padStart(13)} ${fmtTime(x.bossMed).padStart(12)} ${x.yieldF.toFixed(1).padStart(9)} ${x.meta.padStart(15)} ${String(x.up).padStart(13)} ${`${Math.round(100 * (x.atpLoad ?? 0))} %`.padStart(10)} ${x.anab.padStart(15)}${x.cyc ? '  ' + x.cyc : ''}${x.long ? '  L ' + x.long : ''}`);
  });
  // v0.53.0 (Punkte 219, 222): Start jeder Generation (Käufe, Welle) und ATP-Auslastung je Stufe
  log.push('Start (aktiv): Gen Stufe Käufe15/30min Welle10/60min Auslastung aktiv (Median, >100 %) · offline (Median, >100 %, Max)');
  const over = (a: number[]) => Math.round((100 * a.filter((v) => v > 1).length) / Math.max(1, a.length));
  const q = (a: number[], f: number) => { const x = [...a].sort((p, r) => p - r); return x[Math.floor(x.length * f)] ?? 0; };
  stats.forEach((x) => log.push(`  ${String(x.g).padStart(3)} ${x.stage} ${String(x.b15 ?? '–').padStart(5)}/${String(x.b30 ?? '–').padEnd(5)} ${String(x.w10 ?? '–').padStart(3)}/${String(x.w60 ?? '–').padEnd(3)} ${Math.round(100 * q(x.load ?? [], 0.5))} %, ${over(x.load ?? [])} % · ${(x.loadOff ?? []).length ? `${Math.round(100 * q(x.loadOff ?? [], 0.5))} %, ${over(x.loadOff ?? [])} %, ${Math.round(100 * Math.max(...(x.loadOff ?? [])))} %` : '–'}`));
  stats.forEach((x) => { if (x.peak && x.peak.ld > 1.5) log.push(`  Spitze Gen ${x.g}: ${Math.round(100 * x.peak.ld)} % bei ${fmtTime(x.peak.t)}: ${x.peak.txt}`); });
  for (const st of [1, 2, 3, 4]) {
    const all = stats.filter((x) => x.stage === st).flatMap((x) => x.load ?? []);
    const off = stats.filter((x) => x.stage === st).flatMap((x) => x.loadOff ?? []);
    if (all.length) log.push(`ATP-Auslastung Stufe ${st}: Median ${Math.round(100 * q(all, 0.5))} % · 25–75 % ${Math.round(100 * q(all, 0.25))}–${Math.round(100 * q(all, 0.75))} % · Zeit > 95 %: ${Math.round((100 * all.filter((v) => v > 0.95).length) / all.length)} % · Zeit > 100 %: ${over(all)} %${off.length ? ` · offline Median ${Math.round(100 * q(off, 0.5))} %, Zeit > 100 %: ${over(off)} %, 90 %-Quantil ${Math.round(100 * q(off, 0.9))} %` : ''}`);
  }
  // Punkt 286 (v0.74.0): Aminosäure-Mangel, Anteil der aktiven Zeit im ganzen Lauf und in der zweiten Hälfte
  const mean = (a: number[]) => Math.round((100 * a.reduce((x, y) => x + y, 0)) / Math.max(1, a.length));
  const half = (a: number[]) => a.slice(Math.floor(a.length / 2));
  stats.forEach((x) => { const p = x.protR ?? []; log.push(`  Aminosäure-Mangel Gen ${x.g} Stufe ${x.stage}: ${mean(x.aaLack ?? [])} %, zweite Hälfte ${mean(half(x.aaLack ?? []))} % · Deckung 25/50/75 %: ${[0.25, 0.5, 0.75].map((f) => fmtNum(q(x.aaCov ?? [], f))).join('/')} · Proteine/s bei 25/50/75/100 % der Zeit ${[0.25, 0.5, 0.75, 0.999].map((f) => fmtNum(p[Math.floor(p.length * f)] ?? 0)).join(' / ')}`); });
  // Punkt 288 (v0.75.0): Woher Aminosäuren und Biomasse kommen (Anteile im Mittel, erste und zweite Hälfte)
  const srcTxt = (r: number[][]) => { const m = (i: number) => mean(r.map((x) => x[i])); return `Aminosäuren Mitochondrium ${m(0)} % / Lysosomen ${m(1)} % / Zytoplasma ${100 - m(0) - m(1)} % · Biomasse glattes ER ${m(2)} % / Fresszellen ${m(3)} % / Zytoplasma ${100 - m(2) - m(3)} %`; };
  stats.forEach((x) => { if (x.stage >= 3 && x.src?.length) log.push(`  Quellen Gen ${x.g} Stufe ${x.stage}: Ende: ${srcTxt(x.src.slice(-20))}`); });
  for (const st of [3, 4]) { const r = stats.filter((x) => x.stage === st).flatMap((x) => x.src ?? []); if (r.length) log.push(`Quellen Stufe ${st}: ${srcTxt(r)}`); }
  for (const st of [1, 2, 3, 4]) {
    const xs = stats.filter((x) => x.stage === st && x.aaLack?.length);
    if (xs.length) log.push(`Aminosäure-Mangel Stufe ${st}: ${mean(xs.flatMap((x) => x.aaLack!))} % der aktiven Zeit · zweite Hälfte der Läufe ${mean(xs.flatMap((x) => half(x.aaLack!)))} % · höchster Lauf (zweite Hälfte) ${Math.max(...xs.map((x) => mean(half(x.aaLack!))))} %`);
  }
  // v0.65.0 (Punkte 269, 270): früher Energiemangel und Kauftempo im Stoffwechsel
  const pc = (a: number, b: number) => (b > 0 ? `${Math.round((100 * a) / b)} %` : '–');
  const tempo = (x: (typeof stats)[number], a: number, b: number) => { const h = x.metaH ?? []; return h.length > b ? (h[b] - h[a]) / (b - a) : NaN; };
  /** Käufe je aktiver Stunde in Stunde 4–12; ohne mindestens 5 aktive Minuten keine Aussage */
  const tempoAct = (x: (typeof stats)[number]) => { const h = x.metaH ?? [], a = x.early?.a412 ?? 0; return h.length > 12 && a >= 300 ? (h[12] - h[4]) / (a / 3600) : NaN; };
  for (const st of [1, 2, 3]) {
    const xs = stats.filter((x) => x.stage === st && x.early);
    if (!xs.length) continue;
    const sum = (f: (e: NonNullable<BioAcc['early']>) => number) => xs.reduce((a, x) => a + f(x.early!), 0);
    const m412 = xs.map((x) => tempo(x, 4, 12)).filter((v) => !Number.isNaN(v));
    const act = xs.map(tempoAct).filter((v) => !Number.isNaN(v));
    log.push(`Früh Stufe ${st}: ATP > 100 % in den ersten 2 h: ${pc(sum((e) => e.over), sum((e) => e.all))} der Zeit (aktiv ${pc(sum((e) => e.actOver), sum((e) => e.act))}) · bis Welle 20: ${pc(sum((e) => e.w20over), sum((e) => e.w20all))} · Stoffwechsel-Käufe je Stunde in Stunde 4–12: Schnitt ${(m412.reduce((a, v) => a + v, 0) / Math.max(1, m412.length)).toFixed(2)}, kleinster Lauf ${Math.min(...m412).toFixed(2)} · je aktiver Stunde: Schnitt ${(act.reduce((a, v) => a + v, 0) / Math.max(1, act.length)).toFixed(1)}, kleinster Lauf ${act.length ? Math.min(...act).toFixed(1) : '–'} (${act.length} Läufe)`);
  }
  stats.forEach((x) => { if (x.early) log.push(`  Früh Gen ${x.g} (${x.stage}): 2 h ${pc(x.early.over, x.early.all)} (aktiv ${pc(x.early.actOver, x.early.act)}) · Welle 20 nach ${x.early.w20 === undefined ? '–' : fmtTime(x.early.w20)} · Stoffwechsel/h 0–4 h ${tempo(x, 0, 4).toFixed(1)}, 4–12 h ${tempo(x, 4, 12).toFixed(2)} (je aktiver Stunde ${tempoAct(x).toFixed(1)})`); });
  // Punkt 246 (v0.62.0): Lohnen Cristae und Membran beide?
  stats.forEach((x) => { if (x.best) { const n = Object.values(x.best).reduce((a, v) => a + v, 0); log.push(`  Energie-Kauf Gen ${x.g} (${x.stage}): am meisten lohnt ${Object.entries(x.best).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${id} ${Math.round((100 * v) / n)} %`).join(', ')} · Ende: ${x.mix}`); } });
  // v0.57.0 (Punkt 234): Anteil der Engpässe bei Membran-Organellen, an denen Lipide (statt Biomasse) fehlen
  stats.forEach((x) => { if ((x.lipBlk ?? 0) + (x.bioBlk ?? 0) > 0) log.push(`  Lipid-Engpass Gen ${x.g}: ${Math.round((100 * (x.lipBlk ?? 0)) / ((x.lipBlk ?? 0) + (x.bioBlk ?? 0)))} % (Lipide ${x.lipBlk} / Biomasse ${x.bioBlk})`); });
  for (const st of [2, 3]) {
    const lb = stats.filter((x) => x.stage === st).reduce((a, x) => a + (x.lipBlk ?? 0), 0);
    const bb = stats.filter((x) => x.stage === st).reduce((a, x) => a + (x.bioBlk ?? 0), 0);
    if (lb + bb > 0) log.push(`Lipid-Engpass Stufe ${st}: ${Math.round((100 * lb) / (lb + bb))} % der fehlgeschlagenen Organellen-Käufe scheitern an Lipiden`);
  }
  if (st2Time > 0) log.push(`Stufe 2 ohne Gen-Kauf aus der DNA eines Wechsels: ${Math.round((100 * noBuyTime) / st2Time)} % der Zeit, längste Phase ${(noBuyMax / DAY).toFixed(1)} Tage`);
  console.log(log.join('\n'));
  // v0.61.0 (Punkt 245): Tagesziele der Stufe 2 (nur bei vollen Läufen der Kalender-Profile ab Spielbeginn)
  const dayOf = (k: string) => { const v = reached.get(k); return v ? Number(/Tag ([0-9.]+)/.exec(v)![1]) : Infinity; };
  if (TOBI && !SNAP_IN && GENS >= 18 && !ENV.SIM_SET) {
    const proto = dayOf('Proto-Eukaryot'), euk = dayOf('Eukaryot');
    expect(proto).toBeGreaterThanOrEqual(10);
    expect(proto).toBeLessThanOrEqual(14.5);
    // v0.64.0 (Punkt 268): Ziel-Profil und „DNA zuerst“: 8–12 Tage vom Proto-Eukaryoten zum Eukaryoten
    if (!VIEL) { expect(euk - proto).toBeGreaterThanOrEqual(8); expect(euk - proto).toBeLessThanOrEqual(12); }
    if (VIEL) expect(euk - proto).toBeGreaterThanOrEqual(7); // Vielspieler (Tobi): etwa eine Woche als Proto-Eukaryot oder mehr
    else { expect(euk).toBeGreaterThanOrEqual(21); expect(euk).toBeLessThanOrEqual(28); }
    expect(noBuyMax).toBeLessThanOrEqual(DAY); // keine Phase über 1 Tag ohne Kaufmöglichkeit im Stammbaum
  }
  expect(log.some((l) => l.includes('!!!'))).toBe(false);
}, 1_800_000); // v0.71.0: 46 Generationen (Spielstart bis Ende Zellverbund) dauern etwa 12 min

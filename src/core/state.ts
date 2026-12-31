import type { StageStep } from './timeline';
import { D, type Num } from './num';
import { newSynth, type SynthState } from './synth';
import {
  STRUCTURES, ENZYMES, TRAITS, GENES, METAS, COMBAT_ENZ, HYDRO_UP, MATERNAL_PER, startMeta, type Stage, type HydroUpId,
  type SymbiontId, type CellTypeId, CELL_TYPES, type StructureId, type EnzymeId, type TraitId, type GeneId, type SinkId, type MetaId, type FermentId, type CombatEnzId, type DnaBoostId, type MilestoneId,
} from './data';
import { startStock } from './genome';

/** 2: Proteasen entfallen (v0.23.0) · 3: Spezial-Pfad erst als Eukaryot (v0.25.0) · 4: Stufe Eukaryot (v0.26.0) · 8: Replikationszyklen (v0.42.0) · 9: Fähigkeiten (v0.47.0) · 10: Fähigkeiten wieder entfernt (v0.48.0) */
export const SAVE_VERSION = 13;

export interface StructureState {
  count: number;
  eff: number;
  /** Pfad „Spezial“ (Stufen) */
  eff2: number;
  /** Pfad „Sparsamkeit“ (Stufen) */
  eco: number;
  /** Spezialisierung durchgeführt (nur in dieser Generation) */
  spec: boolean;
  /** Stufe der Spezialisierung (1 = umgebaut, Feedback 114) */
  specLvl: number;
}

export interface BattleState {
  active: boolean;
  wave: number; // aktuell bekämpfte Welle
  enemyHp: number;
  enemyMaxHp: number;
  squadHp: number;
  squadMaxHp: number;
  /** Pause in Sekunden (nach Sieg / Niederlage) */
  cooldown: number;
  /** Nach einer Niederlage: so viele Siege auf der leichteren Welle, bevor es erneut weitergeht */
  farm: number;
  /** Boss-Pause (Feedback 107): diese Boss-Welle wartet auf „Kampf beginnen“, bis dahin wird die Welle davor gespielt (0 = keine) */
  bossWait: number;
  /** Letzter verlorener Boss-Kampf: Welle und verbliebene Lebenspunkte des Bosses (Anteil) */
  lastBoss: { wave: number; hp: number };
  /** Dauer des laufenden Kampfes in s */
  t?: number;
  /** Punkt 283: letzte verschlungene Beute und was sie brachte; Zahl der verschlungenen Gegner in dieser Generation */
  meal?: { wave: number; biomass: number; amino: number; nuc: number };
  eaten?: number;
  /** Der letzte Sieg war Phagozytose */
  ate?: boolean;
}

/** Alles, was ein Generationswechsel zurücksetzt */
export interface RunState {
  biomass: Num;
  amino: Num;
  proteins: Num;
  loot: Num;
  nucleotides: Num;
  /** Fremdgene aus dem Kampf (Feedback 136), nur für Kampf-Upgrades */
  fremdgene: Num;
  /** Ressource Enzyme (gefaltete Proteine, Feedback 70) */
  enzStock: Num;
  /** Lipide (Stufe 2): Baumaterial für Membranen, begrenzter Speicher */
  lipids: Num;
  /** Hydrolasen (Stufe 3): von Lysosomen aus Proteinen gebildet, bezahlen Hydrolasen-Upgrades im Kampf */
  hydrolases: Num;
  /** Stufe 4: Zelltypen im Verbund (Anzahl und gemeinsame Stufe des Typs) und der Botenstoff cAMP */
  /** `seed`: davon Startzellen aus Sporen, sie zählen beim Preis der Zellteilung nicht mit */
  cells: Record<CellTypeId, { n: number; lvl: number; seed: number }>;
  camp: Num;
  /** v0.70.0: Reichweite (besiedelte Fläche in µm²), laufender Fruchtkörper (total 0 = keiner) und der beste dieser Generation */
  reach: number;
  fruit: { left: number; total: number; area: number; spores: number; mix: Record<CellTypeId, number> };
  /** fertige Fruchtkörper dieser Generation */
  fruits: number;
  /** meiste Sporen mit der Verteilung ihres Verbunds; größte Fläche nach einem Fruchtkörper */
  bestFruit: { spores: number; area: number; mix: Record<CellTypeId, number> };
  /** Punkt 248: fertige Labor-Aufträge dieser Generation (Ubiquitin) */
  labOrders: number;
  /** Phagozytose (Stufe 3, Kampf-Upgrade): Stufe (0 = nicht gelernt) */
  phago: number;
  /** Hydrolasen-Upgrades (Stufe 3, Kampf) */
  hydro: Record<HydroUpId, number>;
  /** Enzym-Ära: groEL war beim Start dieser Generation vorhanden (kein Währungswechsel mitten im Lauf) */
  enzymeEra: boolean;
  structures: Record<StructureId, StructureState>;
  /** Per Klick freigeschaltete Strukturen */
  unlocked: Record<StructureId, boolean>;
  enzymes: Record<EnzymeId, boolean>;
  /** Weitere Enzym-Stufen über die erste hinaus (Stufe = 1 + Wert) */
  enzLvl: Record<EnzymeId, number>;
  /** Stoffwechsel-Upgrades (Stufen) */
  meta: Record<MetaId, number>;
  /** Glykogen-Vorrat in Glukose-Einheiten */
  glycogen: number;
  /** Gewählter Gärungsweg */
  ferment: FermentId;
  creatures: number;
  traits: Record<TraitId, number>;
  /** Kampf-Enzyme (Stufen) */
  cEnz: Record<CombatEnzId, number>;
  /** Stufen der DNA-Investitionen in dieser Generation */
  dnaBoost: Record<DnaBoostId, number>;
  highestWave: number;
  /** Replikationszyklen (Punkt 194): abgeschlossene Zyklen dieser Generation und Laufzeit (s) beim letzten Abschluss */
  cycles: number;
  cycleAt: number;
  battle: BattleState;
  /** Zeit seit dem letzten Auto-Kauf (s) */
  autoT?: number;
  maxBiomass: Num;
  time: number; // s im Run
  /** Biosynthese (v0.32.0): Cofaktoren, Aufträge, Synthese-Baum; seit v0.55.0 dauerhaft (bleibt bei Generations- und Stufenwechsel) */
  synth: SynthState;
  /** Feedback 180 (Chronik): besondere Ereignisse dieser Generation (Boss-Siege, Evolutionsschritte) */
  events: string[];
  /** Vor einer Evolution in derselben Generation vergangene Zeit und höchste Welle (für die Chronik) */
  carry: { time: number; wave: number };
  /** Timer (Tobi, v0.39.0): Beginn der Generation (Uhrzeit, ms) und gesamte Offline-Zeit (s, ohne Obergrenze) */
  started: number;
  away: number;
}

/** Feedback 180: ein Eintrag der Chronik, geschrieben beim Generationswechsel */
export interface ChronEntry {
  gen: number;
  stage: Stage;
  /** Dauer in Sekunden */
  time: number;
  wave: number;
  dna: number;
  events: string[];
  /** Echte Dauer (Uhr, s) inklusive Offline-Zeit, und davon offline (ab v0.39.0) */
  real?: number;
  away?: number;
}
/** Höchstens so viele Einträge bleiben in der Chronik */
export const CHRONICLE_MAX = 50;

/** Ereignis der laufenden Generation für die Chronik merken (einmal je Text) */
export function noteEvent(s: { run: RunState }, text: string): void {
  const ev = (s.run.events ??= []);
  if (!ev.includes(text)) ev.push(text);
}

export interface PrestigeState {
  dna: Num;
  genome: Num; // kbp, steigt nur
  genes: Record<GeneId, number>;
  generation: number;
  /** Endboss Asgard-Archaeon besiegt (bleibt über alle Generationen) */
  asgard: boolean;
  /** Evolutionsstufe: 1 = Prokaryot, 2 = Proto-Eukaryot, 3 = Eukaryot, 4 = Zellverbund (dauerhaft) */
  stage: Stage;
  /** Finale der Stufe 2: Alphaproteobakterium besiegt (bleibt) */
  alpha: boolean;
  /** Stufe 3: Wimpertierchen (Mitte) und Mimivirus (Finale) besiegt, Sauerstoffkatastrophe eingetreten (bleibt) */
  wimper: boolean;
  mimi: boolean;
  /** Stufe 4: Zwischenboss Myxococcus-Fruchtkörper und Finale Dictyostelium caveatum besiegt */
  myxo: boolean;
  caveatum: boolean;
  o2Event: boolean;
  /** Punkt 274e: Endosymbionten (Stufe) und die Generation der letzten Aufnahme; bleiben über alle Generationen */
  symb: Record<SymbiontId, number>;
  symbGen: Record<SymbiontId, number>;
  /** Generation, mit der die aktuelle Stufe begann (Generations-Tore, Feedback 156); alte Spielstände: 1 */
  stageStart: number;
  /** Feedback 164: in der Stufe Eukaryot schon einmal freigeschaltete Eukaryot-Strukturen (danach jede Generation frei) */
  known: Record<StructureId, boolean>;
  /** Feedback 171: höchste DNA-Ausbeute eines Wechsels, geteilt durch den DNA-Faktor der Stufe (0 = noch keiner) */
  dnaRecord: number;
  /** Feedback 180: Chronik der bisherigen Generationen (älteste zuerst, höchstens CHRONICLE_MAX) */
  history: ChronEntry[];
  /** Feedback 188 (Zähler, gesamt): Namen der besiegten Gegnertypen, Boss-Siege, Siege über Virus-Wellen, fertige Labor-Aufträge */
  foes: string[];
  bossWins: number;
  virusWins: number;
  orders: number;
  /** Punkt 272: schon gemeldete Meilensteine des Genom-Strangs (erreicht sind sie über `genome`) */
  milesSeen: MilestoneId[];
  /** v0.70.0: bester je erreichter Lebensraum (Nummer in HABITATS) und bis wohin gemeldet */
  habitat: number;
  habSeen: number;
  /** Punkt 296 (v0.77.0): Spielbeginn und Stufenwechsel (Eintrag 0 = Stufe 1), siehe `timeline.ts` */
  steps: StageStep[];
}

/** Punkt 298 (v0.77.0): Listen mit eigener Sortierung (Standard oder nach Kosten) */
export type SortList = 'up' | 'trait' | 'lab';
export type SortBy = 'std' | 'cost';

export interface Settings {
  sort: Record<SortList, SortBy>;
  autoAdvance: boolean;
  fighting: boolean;
  /** Kaufmenge; ×5 seit v0.33.0 (Feedback 163) */
  buyAmount: 1 | 5 | 10 | 'max';
  /** Feedback 190: eigene Kaufmenge für Upgrades (Ertrag, Sparsamkeit, Spezial) und für den Kampf (Jägerzellen); `buyAmount` gilt für Strukturen */
  buyUp: 1 | 5 | 10 | 'max';
  buyFight: 1 | 5 | 10 | 'max';
  /** Mini-Tutorial */
  tips: boolean;
  tipsSeen: string[];
  /** Darstellung: dunkles Dunkelfeld-Design (Standard) oder helles Papier */
  theme: 'dark' | 'light';
  /** Zuletzt gesehene Version (für „Was ist neu“) */
  lastSeenVersion: string;
  /** Musik und Soundeffekte (Feedback 66) */
  music: boolean;
  sound: boolean;
  musicVol: number;
  soundVol: number;
  /** Energiesparmodus: seltener aktualisieren, keine Zier-Animationen (Feedback 83) */
  energySaver: boolean;
  /** Punkt 271: zuletzt angesehener Genom-Abschnitt (neue leuchten kurz auf) */
  seenSection: number;
  /** Intro des Endbosses gesehen */
  seenAsgard: boolean;
  /** Intro des Alphaproteobakteriums gesehen */
  seenAlpha: boolean;
  /** Intros der Bosse der Stufe 3 gesehen */
  seenWimper: boolean;
  seenMimi: boolean;
  /** Intros der Bosse der Stufe 4 gesehen */
  seenMyxo: boolean;
  seenCaveatum: boolean;
  /** Punkt 274c: Willkommens-Bildschirm „Eukaryot“ gesehen */
  seenEuk: boolean;
  /** Willkommens-Bildschirm „Zellverbund“ gesehen; Kolonie-Bild über den Zelltypen ausgeklappt */
  seenVerbund: boolean;
  colony: boolean;
  /** Auto-Kauf je Struktur (Gen lac-Operon, Feedback 117) */
  auto: Record<string, boolean>;
  /** Ausgabegrenze des Auto-Kaufs: ohne Limit oder höchstens die Hälfte des Vorrats */
  autoLimit: 'none' | 'half';
  /** v0.52.0 (Punkt 215): Ausgabegrenze je Ressource; fehlt eine, gilt `autoLimit` */
  autoLimits?: Partial<Record<'biomasse' | 'protein' | 'enzym' | 'fremdgen', 'none' | 'half'>>;
  /** Restriktionsenzyme bauen überzählige Fremdgene ab (Feedback 153, abschaltbar seit Feedback 154) */
  restriction: boolean;
  /** Kampf: Kampfbild eingeblendet (Punkt 291, Standard aus) */
  fightPic: boolean;
  /** Bewegung in der Zellansicht (Feedback 166): an, reduziert (wenige, langsame Partikel) oder aus (ruhiges Bild) */
  anim: 'an' | 'reduziert' | 'aus';
  /** v0.59.0 (Punkt 242): vom Spieler gewählt. Solange nicht, folgt der Standard dem Gerät („Bewegung reduzieren“ → reduziert) */
  animSet?: boolean;
}

/**
 * v0.59.0 (Punkt 242): wirksame Stufe der Animationen. „an“ heißt in den Optionen „voll“. Ohne eigene Wahl gilt
 * „reduziert“, wenn das Gerät weniger Bewegung wünscht; eine eigene Wahl gilt immer. Energiesparen schaltet ab.
 */
export function animModeOf(st: Settings, reduce: boolean): 'an' | 'reduziert' | 'aus' {
  if (st.energySaver || st.anim === 'aus') return 'aus';
  if (st.anim === 'reduziert') return 'reduziert';
  return !st.animSet && reduce ? 'reduziert' : 'an';
}

export interface GameState {
  version: number;
  lastSaved: number; // ms
  run: RunState;
  prestige: PrestigeState;
  settings: Settings;
  /** Live-Werte aus dem letzten Tick, werden nicht gespeichert */
  live: LiveStats;
}

export interface LiveStats {
  sugarUptake: number; // Glukose/s
  transportCap: number;
  /** Punkt 223: Faktor der Nahrung auf die Aufnahme (Stärke, Nährstoffpulse, P450) */
  foodMult: number;
  atpSupply: number;
  atpDemand: number;
  sinkDemand: Record<SinkId, number>;
  sinkEff: Record<SinkId, number>;
  biomassRate: Num;
  aminoRate: number; // netto
  aminoProd: number; // gebildet, alle Organellen
  /** Punkt 288: darin aus Mitochondrium (Citratzyklus) und Lysosomen (Autophagie) */
  aminoMito: number;
  aminoLyso: number;
  /** Punkt 288: Biomasse/s aus dem glatten ER (in `biomassRate` enthalten) */
  bioSer: number;
  aminoUse: number; // von Ribosomen verbraucht
  synthAaFrac: number; // Anteil des Aminosäure-Bedarfs der Labor-Aufträge, der gedeckt ist (1 = volles Tempo)
  riboMax: number; // mögliche Verarbeitung bei voller Energie und genug Aminosäuren
  riboLimit: 'amino' | 'atp' | 'none';
  proteinRate: number;
  lootDigest: number;
  nucleotideRate: number;
  globalMult: number;
  /** Nahrungsangebot gerade (Faktor der Schwankung, 1 = normal) */
  envFactor: number;
  /** Glykogen: Speicher-Grenze und Fluss (+ einlagern, − abbauen) in Glukose/s */
  glyCap: number;
  glyFlow: number;
  /** Aminosäuren/s über Transporter */
  aminoImport: number;
  /** Nukleotide/s de novo */
  nucDeNovo: number;
  /** Nukleotide/s, die daraus entstehen (mit Labor und Boni) */
  nucSynth: number;
  /** Aminosäuren, die Biosynthese-Aufträge gerade abzweigen (Feedback 184) */
  synthAa: number;
  /** ATP pro Glukose (je nach Gärungsweg) */
  atpPerGlucose: number;
  /** Verstärkung der Aminosäure-Synthese durch Attenuation (trpL), 1 = keine */
  aminoAtt: number;
  /** Chaperone: gefaltete Proteine/s, mögliche Faltung, gebildete Enzyme/s */
  foldUse: number;
  foldMax: number;
  enzymeRate: number;
  /** Proteine, die netto übrig bleiben (Bildung − Faltung) */
  proteinNet: number;
  /** Lipide (Stufe 2): Aufnahme/Bildung je Quelle */
  lipidRate: number;
  lipidZyto: number;
  lipidTrans: number;
  /** ATP-Bedarf je Struktur (für Kapazitäts-Anzeigen, Feedback 128) */
  structAtp: Record<string, number>;
  /** Stufe 3: Lipide aus dem glatten ER */
  lipidSer: number;
  /** Stufe 3: Sauerstoff je Quelle, Verbrauch und Bedarf für volle Atmung (O₂/s) */
  o2Used: number;
  /** ATP je veratmeter Glukose (mit Globinen) */
  respAtp: number;
  /** Faktor der Globine auf das ATP der Atmung */
  globinMult: number;
  /** Stufe 3: veratmete Glukose/s, Kapazität des Mitochondriums, O₂ je Glukose */
  respired: number;
  mitoCap: number;
  o2PerGlc: number;
  /** Stufe 3: Hydrolasen/s und dafür verbrauchte Proteine/s */
  hydroRate: number;
  lysoProtein: number;
  /** Stufe 3: Giftlast, Entgiftung, Deckung, Wirkung auf die Produktion */
  toxLoad: number;
  toxDetox: number;
  toxCover: number;
  toxEff: number;
  /** Stufe 4: cAMP/s und Leistung der Zelltypen (Biomasse/s, ATP/s mit Boni, Lipide/s, cAMP/s, gedecktes ATP) */
  campRate: number;
  /** Stufe 4: neue Fläche der Wanderzellen (µm²/s) */
  reachRate: number;
  cells: { bio: number; atp: number; lipid: number; camp: number; buffer: number };
  /** Fremdgene: Schwelle der Restriktionsenzyme und Abbau je Sekunde (Feedback 153) */
  fremdCap: number;
  fremdDecay: number;
  /** Nukleotide je Sekunde aus abgebauten Fremdgenen (Feedback 160) */
  fremdNuc: number;
}

export function emptyLive(): LiveStats {
  const z = { wachstum: 0, protein: 0, bewegung: 0, kampf: 0, synthese: 0, faltung: 0, erhalt: 0, zellen: 0 };
  return {
    sugarUptake: 0, transportCap: 0, foodMult: 1, atpSupply: 0, atpDemand: 0,
    sinkDemand: { ...z }, sinkEff: { wachstum: 1, protein: 1, bewegung: 1, kampf: 1, synthese: 1, faltung: 1, erhalt: 1, zellen: 1 },
    biomassRate: D(0), aminoRate: 0, aminoProd: 0, aminoMito: 0, aminoLyso: 0, bioSer: 0, aminoUse: 0, synthAaFrac: 1, riboMax: 0, riboLimit: 'none', proteinRate: 0, lootDigest: 0, nucleotideRate: 0, globalMult: 1,
    envFactor: 1, glyCap: 0, glyFlow: 0, aminoImport: 0, nucDeNovo: 0, nucSynth: 0, synthAa: 0, atpPerGlucose: 2, aminoAtt: 1, foldUse: 0, foldMax: 0, enzymeRate: 0, proteinNet: 0,
    lipidRate: 0, lipidZyto: 0, lipidTrans: 0, structAtp: {},
    lipidSer: 0, o2Used: 0, respAtp: 0, globinMult: 1, respired: 0, mitoCap: 0, o2PerGlc: 0,
    hydroRate: 0, lysoProtein: 0, toxLoad: 0, toxDetox: 0, toxCover: 1, toxEff: 1,
    campRate: 0, reachRate: 0, cells: { bio: 0, atp: 0, lipid: 0, camp: 0, buffer: 0 },
    fremdCap: 0, fremdDecay: 0, fremdNuc: 0,
  };
}

function rec<K extends string, V>(keys: readonly { id: K }[], v: () => V): Record<K, V> {
  return Object.fromEntries(keys.map((k) => [k.id, v()])) as Record<K, V>;
}


export function newRun(prestige?: PrestigeState): RunState {
  const structures = rec(STRUCTURES, () => ({ count: 0, eff: 0, eff2: 0, eco: 0, spec: false, specLvl: 0 }));
  structures.membran.count = 1;
  // Punkt 272: Grundstock aus dem Meilenstein Genduplikation
  if (prestige) for (const [id, n] of Object.entries(startStock(prestige))) structures[id as StructureId].count = n;
  const enzymes = rec(ENZYMES, () => false);
  const stage2 = (prestige?.stage ?? 1) >= 2;
  // Punkt 290b: fertige Enzyme aus dem Zytoplasma der Mutterzelle (Gen Maternale Enzyme, ab Stufe 3)
  const maternal = (prestige?.stage ?? 1) >= 3 ? prestige?.genes.maternal ?? 0 : 0;
  if (prestige && (prestige.genes.amyE > 0 || maternal > 0)) enzymes.amylase = true;
  const enzLvl = rec(ENZYMES, () => 0);
  enzLvl.amylase = MATERNAL_PER * maternal;
  const meta = rec(METAS, () => 0);
  for (const d of METAS) meta[d.id] = startMeta(d.id, maternal);
  return {
    biomass: D(0),
    amino: D(0),
    proteins: D(0),
    loot: D(0),
    nucleotides: D(0),
    fremdgene: D(0),
    enzStock: D(0),
    lipids: D(0),
    hydrolases: D(0),
    cells: rec(CELL_TYPES, () => ({ n: 0, lvl: 0, seed: 0 })),
    camp: D(0),
    reach: 0,
    fruit: { left: 0, total: 0, area: 0, spores: 0, mix: rec(CELL_TYPES, () => 0) },
    fruits: 0,
    bestFruit: { spores: 0, area: 0, mix: rec(CELL_TYPES, () => 0) },
    phago: 0,
    labOrders: 0,
    hydro: rec(HYDRO_UP, () => 0),
    // Stufe 2: Chaperone und Enzyme gehören von Anfang an dazu
    enzymeEra: stage2 || (prestige?.genes.groEL ?? 0) > 0,
    structures,
    unlocked: rec(STRUCTURES, () => false),
    enzymes,
    enzLvl,
    meta,
    glycogen: 0,
    ferment: 'keine',
    creatures: 0,
    traits: rec(TRAITS, () => 0),
    cEnz: rec(COMBAT_ENZ, () => 0),
    dnaBoost: { polymerase: 0, replikation: 0, membran: 0, reparatur: 0 },
    highestWave: 0,
    cycles: 0,
    cycleAt: 0,
    battle: { active: false, wave: 1, enemyHp: 0, enemyMaxHp: 0, squadHp: 0, squadMaxHp: 0, cooldown: 0, farm: 0, bossWait: 0, lastBoss: { wave: 0, hp: 0 } },
    maxBiomass: D(0),
    time: 0,
    synth: newSynth(),
    events: [],
    carry: { time: 0, wave: 0 },
    started: Date.now(),
    away: 0,
  };
}

export function newGame(now = Date.now()): GameState {
  const prestige: PrestigeState = { dna: D(0), genome: D(0), genes: rec(GENES, () => 0), generation: 1, asgard: false, stage: 1, alpha: false, wimper: false, mimi: false, myxo: false, caveatum: false, o2Event: false, symb: { chromatophor: 0, chlorella: 0, nitroplast: 0 }, symbGen: { chromatophor: 0, chlorella: 0, nitroplast: 0 }, stageStart: 1, known: rec(STRUCTURES, () => false), dnaRecord: 0, history: [], foes: [], bossWins: 0, virusWins: 0, orders: 0, milesSeen: [], habitat: 0, habSeen: 0, steps: [{ at: now, gen: 1 }] };
  return {
    version: SAVE_VERSION,
    lastSaved: now,
    run: newRun(prestige),
    prestige,
    settings: {
      sort: { up: 'std', trait: 'std', lab: 'std' },
      autoAdvance: true,
      fighting: true,
      buyAmount: 1,
      buyUp: 1,
      buyFight: 1,
      tips: true,
      tipsSeen: [],
      theme: 'dark',
      lastSeenVersion: '',
      music: true,
      sound: true,
      musicVol: 0.5,
      soundVol: 0.6,
      energySaver: false,
      seenAsgard: false,
      seenAlpha: false,
      seenWimper: false,
      seenMimi: false,
      seenMyxo: false,
      seenCaveatum: false,
      seenEuk: false,
      seenVerbund: false,
      colony: true,
      seenSection: 0,
      auto: {},
      autoLimit: 'half',
      restriction: true,
      fightPic: false,
      anim: 'an',
    },
    live: emptyLive(),
  };
}

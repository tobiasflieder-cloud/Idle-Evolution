import { D, type Num } from './num';
import {
  STRUCTURES, ENZYMES, TRAITS, GENES,
  type StructureId, type EnzymeId, type TraitId, type GeneId, type SinkId,
} from './data';

export const SAVE_VERSION = 1;

export interface StructureState {
  count: number;
  eff: number;
  /** Pfad „Spezial“ (Stufen) */
  eff2: number;
  /** Pfad „Sparsamkeit“ (Stufen) */
  eco: number;
  /** Spezialisierung durchgeführt (nur in dieser Generation) */
  spec: boolean;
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
}

/** Alles, was ein Generationswechsel zurücksetzt */
export interface RunState {
  biomass: Num;
  amino: Num;
  proteins: Num;
  loot: Num;
  nucleotides: Num;
  structures: Record<StructureId, StructureState>;
  /** Per Klick freigeschaltete Strukturen */
  unlocked: Record<StructureId, boolean>;
  enzymes: Record<EnzymeId, boolean>;
  creatures: number;
  traits: Record<TraitId, number>;
  /** Stufen der DNA-Investitionen in dieser Generation */
  dnaBoost: { polymerase: number; replikation: number };
  highestWave: number;
  battle: BattleState;
  maxBiomass: Num;
  time: number; // s im Run
}

export interface PrestigeState {
  dna: Num;
  genome: Num; // kbp, steigt nur
  genes: Record<GeneId, number>;
  generation: number;
}

export interface Settings {
  autoAdvance: boolean;
  fighting: boolean;
  buyAmount: 1 | 10 | 'max';
  /** Mini-Tutorial */
  tips: boolean;
  tipsSeen: string[];
  /** Darstellung: dunkles Dunkelfeld-Design (Standard) oder helles Papier */
  theme: 'dark' | 'light';
  /** Zuletzt gesehene Version (für „Was ist neu“) */
  lastSeenVersion: string;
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
  envSupply: number;
  atpSupply: number;
  atpDemand: number;
  sinkDemand: Record<SinkId, number>;
  sinkEff: Record<SinkId, number>;
  biomassRate: Num;
  aminoRate: number; // netto
  aminoProd: number; // gebildet (Zytoplasma)
  aminoFromLoot: number; // aus Beute (Proteasen)
  aminoUse: number; // von Ribosomen verbraucht
  riboMax: number; // mögliche Verarbeitung bei voller Energie und genug Aminosäuren
  riboLimit: 'amino' | 'atp' | 'none';
  proteinRate: number;
  lootDigest: number;
  nucleotideRate: number;
  globalMult: number;
}

export function emptyLive(): LiveStats {
  const z = { wachstum: 0, protein: 0, bewegung: 0, kampf: 0 };
  return {
    sugarUptake: 0, transportCap: 0, envSupply: 0, atpSupply: 0, atpDemand: 0,
    sinkDemand: { ...z }, sinkEff: { wachstum: 1, protein: 1, bewegung: 1, kampf: 1 },
    biomassRate: D(0), aminoRate: 0, aminoProd: 0, aminoFromLoot: 0, aminoUse: 0, riboMax: 0, riboLimit: 'none', proteinRate: 0, lootDigest: 0, nucleotideRate: 0, globalMult: 1,
  };
}

function rec<K extends string, V>(keys: readonly { id: K }[], v: () => V): Record<K, V> {
  return Object.fromEntries(keys.map((k) => [k.id, v()])) as Record<K, V>;
}

export function newRun(prestige?: PrestigeState): RunState {
  const structures = rec(STRUCTURES, () => ({ count: 0, eff: 0, eff2: 0, eco: 0, spec: false }));
  structures.membran.count = 1;
  const enzymes = rec(ENZYMES, () => false);
  if (prestige && prestige.genes.amyE > 0) enzymes.amylase = true;
  return {
    biomass: D(0),
    amino: D(0),
    proteins: D(0),
    loot: D(0),
    nucleotides: D(0),
    structures,
    unlocked: rec(STRUCTURES, () => false),
    enzymes,
    creatures: 0,
    traits: rec(TRAITS, () => 0),
    dnaBoost: { polymerase: 0, replikation: 0 },
    highestWave: 0,
    battle: { active: false, wave: 1, enemyHp: 0, enemyMaxHp: 0, squadHp: 0, squadMaxHp: 0, cooldown: 0, farm: 0 },
    maxBiomass: D(0),
    time: 0,
  };
}

export function newGame(now = Date.now()): GameState {
  const prestige: PrestigeState = { dna: D(0), genome: D(0), genes: rec(GENES, () => 0), generation: 1 };
  return {
    version: SAVE_VERSION,
    lastSaved: now,
    run: newRun(prestige),
    prestige,
    settings: {
      autoAdvance: true,
      fighting: true,
      buyAmount: 1,
      tips: true,
      tipsSeen: [],
      theme: 'dark',
      lastSeenVersion: '',
    },
    live: emptyLive(),
  };
}

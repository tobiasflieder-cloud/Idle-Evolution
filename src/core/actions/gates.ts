// Tore: Bedingungen aus anderen Bereichen und ihre Texte
import { ALPHA, ASGARD, CAVEATUM, ENZ, GENE, MIMI, STAGE3_WAVE, TRAIT, type Gate, type GateAt, type Stage, type StructureId } from '../data';
import type { GameState } from '../state';
import { enzymeLevel, stageOf } from '../tick';

// ---------- Tore (Feedback 54) ----------

/**
 * v0.72.0 (Punkt 282): Im Eukaryoten verlangen Wellen-Tore höchstens Welle STAGE3_WAVE.gateMax. Ab dort steigt die Kurve
 * steil: Welle 25 („Stoffwechsel-Enzyme“ ab Stufe 20) käme sonst erst nach über einer Woche statt am ersten Tag.
 */
export function gateWave(s: GameState, level: number): number {
  return stageOf(s) === 3 ? Math.min(level, STAGE3_WAVE.gateMax) : level;
}

/** Fehlende Bedingung eines Tors als Text („Nukleasen Stufe 2“), oder null, wenn erfüllt. */
export function gateMissing(s: GameState, g: Gate | undefined): string | null {
  if (!g) return null;
  const r = s.run;
  switch (g.type) {
    case 'wave': return r.highestWave >= gateWave(s, g.level) ? null : `Welle ${gateWave(s, g.level)} besiegen`;
    case 'enzyme': return enzymeLevel(s, g.id) >= g.level ? null : `${ENZ[g.id].name} Stufe ${g.level}`;
    case 'trait': return r.traits[g.id] >= g.level ? null : `Merkmal ${TRAIT[g.id].name} Stufe ${g.level}`;
    case 'structure': return r.structures[g.id].count >= g.level ? null : `${g.level} ${structWord(g.id, g.level, stageOf(s))}`;
    case 'gene': return (s.prestige.genes[g.id] ?? 0) > 0 ? null : `Gen ${GENE[g.id].name}`;
    case 'boss': return s.prestige.asgard ? null : `Sieg über das ${ASGARD.name}`;
    case 'alpha': return s.prestige.alpha ? null : `Sieg über das ${ALPHA.name}`;
    case 'mimi': return s.prestige.mimi ? null : `Sieg über das ${MIMI.name}`;
    case 'caveatum': return s.prestige.caveatum ? null : `Sieg über ${CAVEATUM.name}`;
    case 'generation': return genGateOk(s, g) ? null : genGateText(g);
  }
}

/** Generation innerhalb der aktuellen Stufe (Stufe 1: die Generationsnummer; danach ab dem Wechsel der Stufe gezählt) */
export function stageGeneration(s: GameState): number {
  return s.prestige.generation - (s.prestige.stageStart ?? 1) + 1;
}
const STAGE_WORD: Record<number, string> = { 2: 'Proto-Eukaryot', 3: 'Eukaryot', 4: 'Zellverbund' };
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
    case 'wave': return { need: `Braucht Sieg über Welle ${gateWave(s, g.level)}`, where: `Kampf-Tab, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'enzyme': return { need: `Braucht ${ENZ[g.id].name} Stufe ${g.level}`, where: `Stoffwechsel-Tab, ${enzymeLevel(s, g.id) > 0 ? `du hast Stufe ${enzymeLevel(s, g.id)}` : 'noch nicht gebildet'}`, tab: 'stoffwechsel', focus: `enz-${g.id}` };
    case 'trait': return { need: `Braucht Merkmal ${TRAIT[g.id].name} Stufe ${g.level}`, where: `Kampf-Tab, du hast Stufe ${r.traits[g.id]}`, tab: 'kampf', focus: `trait-${g.id}` };
    case 'structure': return { need: `Braucht ${g.level} ${structWord(g.id, g.level, stageOf(s))}`, where: `${stageOf(s) === 4 ? 'Verbund' : 'Zelle'}-Tab, du hast ${r.structures[g.id].count}`, tab: 'zelle', focus: `struct-${g.id}` };
    case 'alpha': return { need: `Braucht einen Sieg über das ${ALPHA.name}`, where: `Kampf-Tab, Welle ${ALPHA.wave}, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'boss': return { need: `Braucht einen Sieg über das ${ASGARD.name}`, where: `Kampf-Tab, Welle ${ASGARD.wave}, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'mimi': return { need: `Braucht einen Sieg über das ${MIMI.name}`, where: `Kampf-Tab, Welle ${MIMI.wave}, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
    case 'caveatum': return { need: `Braucht einen Sieg über ${CAVEATUM.name}`, where: `Kampf-Tab, Welle ${CAVEATUM.wave}, bisher Welle ${r.highestWave}`, tab: 'kampf', focus: 'wave' };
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

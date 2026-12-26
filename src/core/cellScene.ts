// v0.60.0 (Punkt 244): Was die Zellansicht zeigt, rein aus dem Spielstand berechnet (ohne Zeichnen).
// Anzahl, Größe und Farbstufe der Strukturen folgen dem Spielstand wie bisher (Feedback 48, 159, Punkt 242);
// gezeichnet wird in `src/ui/cellDraw.ts` nach der Vorlage `docs/prototyp-zelle.html`.
import { CELL_TYPES, type CellTypeId, type SymbiontId } from './data';
import type { GameState } from './state';
import { symbiontLevel } from './symbionts';
import { looks, type Look } from './visual';
import { milestonesReached } from './actions';
import { hasMito, stageOf } from './tick';

/** v0.69.0: Zellverbund (Stufe 4): sichtbare Zellen je Typ (höchstens 7), cAMP-Wellen (Gen pdsA) */
export interface ColonyScene { n: Record<CellTypeId, number>; waves: boolean; /** Fruchtkörper im Bau: Fortschritt 0–1 */ fruit?: number }

export interface CellScene {
  stage: 1 | 2 | 3;
  /** Wachstum gebremst (Energie- oder Baustoffmangel): Bild matter und langsamer */
  starved: boolean;
  /** ATP-Deckung 0..1 (Dichte der Strömung, Tempo der Transporter) */
  atpCov: number;
  /** Zucker wird aufgenommen (Teilchen wandern durch die Transporter) */
  sugar: boolean;
  /** Zytoplasma-Teilchen der Strömung (höchstens 240) */
  parts: number;
  /** dichtes Zytoplasma (Spezialisierung) */
  crowd: boolean;
  /** Stufe 1: Enzymkomplexe (Meilensteine Zytoplasma) und Glykogen-Körnchen */
  metabolon: number;
  glycogen: boolean;
  /** Transporter in der Membran: Zucker (gelb), Fettsäure (gelbgrün); Inseln = Meilensteine Membran */
  sugarT: Look[];
  fatT: Look[];
  islands: number;
  /** Geißeln: sichtbare Zahl (höchstens 2), Dicke, Schlagtempo, Farbstufe; peri = rundum begeißelt (Stufe 1) */
  flag: { n: number; w: number; speed: number; color: number; peri: boolean };
  /** Stufe 1: verstärkte Zellwand (0–5), äußere Membran (Spezialisierung) */
  wall: number;
  outerMem: boolean;
  /** Kapsel bzw. Glykokalyx (0–5) und Porenbildner/Bakteriozine (0–5) */
  capsule: number;
  toxin: number;
  /** Stufe 1: freie Ribosomen (höchstens 90), leuchtend nach Spezialisierung */
  ribos: number;
  riboGlow: boolean;
  /** Polysomen (Meilensteine Ribosomen) */
  polysomes: number;
  /** Stufe 1: Schleifen des Nukleoids (4–8) und Plasmide */
  nucleoid: number;
  plasmids: Look[];
  chaps: Look[];
  /** ab Stufe 2: Stapel des rauen ER (je mit Ribosomen), Kernporen, Golgi-Zisternen, Vesikel, Mitochondrien, Cristae, Lipidtröpfchen */
  er: Look[];
  pores: number;
  golgi: number;
  vesicles: number;
  mitos: number;
  cristae: number;
  drops: number;
  /** Zytoskelett: Mikrotubuli (höchstens 12), Fracht der Motorproteine, Aktinkortex (0 = keiner) */
  mts: number;
  cargo: number;
  cortex: number;
  /** Stufe 3: glattes ER, Lysosomen, Globine */
  ser: Look[];
  lyso: Look[];
  globins: number;
  /** Punkt 274b/e: Peroxisomen (Gen Peroxine) und Endosymbionten (sichtbare Bläschen je Art, höchstens 3) */
  perox: number;
  symb: Record<SymbiontId, number>;
  /** Stufe 4: statt einer Zelle der Verbund */
  colony?: ColonyScene;
}

const step = (n: number) => (n <= 0 ? 0 : Math.min(5, 1 + Math.floor(Math.log2(n))));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

const NO_SYMB: Record<SymbiontId, number> = { chromatophor: 0, chlorella: 0, nitroplast: 0 };
/** Sichtbare Bläschen: 1 ab Stufe 1, 2 ab Stufe 5, 3 ab Stufe 15 */
const symbN = (s: GameState, id: SymbiontId) => { const n = symbiontLevel(s, id); return n >= 15 ? 3 : n >= 5 ? 2 : n > 0 ? 1 : 0; };

/** Zellen im Bild: die ersten drei einzeln, danach bei jeder Verdopplung eine mehr */
export const colonyShown = (n: number) => (n <= 3 ? n : Math.min(7, 2 + Math.floor(Math.log2(n))));

export function cellScene(s: GameState): CellScene {
  const st = s.run.structures;
  const tr = s.run.traits;
  const g = s.prestige.genes;
  const L = s.live;
  const colony = stageOf(s) >= 4;
  const stage = Math.min(3, stageOf(s)) as 1 | 2 | 3;
  const stg = stage >= 3 ? 3 : stage;
  const atpCov = L.atpDemand > 0 ? clamp(L.atpSupply / L.atpDemand, 0, 1) : 1;
  const zyto = looks(st.zytoplasma.count, 30);
  const msZyto = milestonesReached('zytoplasma', st.zytoplasma.count, stg);
  const msRibo = milestonesReached('ribosom', st.ribosom.count, stg);
  const msMem = milestonesReached('membran', st.membran.count, stg);
  const msGolgi = milestonesReached('golgi', st.golgi?.count ?? 0, stg);
  const crowd = !!st.zytoplasma.spec;
  const parts = Math.round(Math.min(240, (60 + zyto.length * 6) * (crowd ? 1.25 : 1)) * (0.55 + 0.45 * atpCov));
  const flagL = stage === 1 ? looks(st.geissel.count, 10) : looks(st.geissel.count, 2, 10);
  const fl = flagL[0];
  const flag = {
    n: Math.min(2, flagL.length),
    w: fl ? fl.w : 1,
    speed: 1 + 0.12 * Math.log2(1 + st.geissel.count),
    color: fl ? fl.color : -1,
    peri: stage === 1 && !!st.geissel.spec,
  };
  const common = {
    stage, starved: (L.sinkEff?.wachstum ?? 1) < 0.6, atpCov, sugar: (L.sugarUptake ?? 0) > 0, parts, crowd,
    flag, capsule: step(tr.kapsel), toxin: step(tr.toxin),
    chaps: looks(st.chaperon?.count ?? 0, stage === 1 ? 8 : 6),
    islands: Math.min(6, msMem),
  };
  if (stage === 1) {
    return {
      ...common,
      metabolon: Math.min(6, msZyto), glycogen: st.zytoplasma.count >= 300,
      sugarT: looks(st.membran.count - 1, 12), fatT: [],
      wall: step(tr.zellwand), outerMem: !!st.membran.spec,
      ribos: Math.min(90, Math.round(looks(st.ribosom.count, 24).length * 3.5)), riboGlow: !!st.ribosom.spec,
      polysomes: Math.min(5, msRibo),
      nucleoid: 4 + looks(st.nukleoid.count, 4, 1).length, plasmids: looks(st.plasmid.count, 6, 1),
      er: [], pores: 0, golgi: 0, vesicles: 0, mitos: 0, cristae: 0, drops: 0, mts: 0, cargo: 0, cortex: 0,
      ser: [], lyso: [], globins: 0, perox: 0, symb: NO_SYMB,
    };
  }
  const golgiN = looks(st.golgi?.count ?? 0, 5).length;
  const mito = hasMito(s);
  const cristaeUp = s.run.meta.cristae ?? 0;
  const mts = Math.min(12, Math.round(((g.tubulin ?? 0) > 0 ? 5 : 0) + msZyto * 1.5));
  return {
    ...common,
    metabolon: 0, glycogen: false,
    sugarT: looks(st.membran.count - 1, 10), fatT: looks(st.fettsaeure?.count ?? 0, 8),
    wall: 0, outerMem: false, ribos: 0, riboGlow: !!st.ribosom.spec,
    polysomes: Math.min(4, msRibo), nucleoid: 0, plasmids: [],
    er: looks(st.ribosom.count, 5),
    pores: Math.min(12, 4 + looks(st.nukleoid.count, 8, 1).length),
    golgi: golgiN > 0 ? Math.min(5, golgiN + 1) : 0,
    vesicles: golgiN > 0 ? Math.min(5, 1 + msGolgi) : 0,
    // Punkt 274b: Als Eukaryot mehrere Mitochondrien, mehr mit dem Gen Mitochondriale Teilung
    mitos: !mito ? 0 : stage >= 3 ? Math.min(9, 3 + (g.mitoteil ?? 0)) : Math.min(6, 2 + Math.floor(cristaeUp / 5)),
    cristae: Math.min(9, 3 + Math.floor(cristaeUp / 5)),
    drops: Math.min(7, Math.max(0, Math.floor(Math.log10(s.run.lipids.toNumber() + 1)))),
    mts, cargo: mts > 0 ? ((g.dynein ?? 0) > 0 ? 8 : 3) : 0,
    cortex: Math.max(step(tr.zellwand), (g.aktin ?? 0) > 0 ? 1 : 0),
    ser: stage >= 3 ? looks(st.ser?.count ?? 0, 5) : [],
    lyso: stage >= 3 ? looks(st.lysosom?.count ?? 0, 8) : [],
    globins: stage >= 3 ? Math.min(18, Math.round(looks(st.globin?.count ?? 0, 12).length * 1.5)) : 0,
    perox: stage >= 3 ? Math.min(6, (g.peroxin ?? 0) > 0 ? 1 + g.peroxin : 0) : 0,
    symb: stage >= 3 ? { chromatophor: symbN(s, 'chromatophor'), chlorella: symbN(s, 'chlorella'), nitroplast: symbN(s, 'nitroplast') } : NO_SYMB,
    colony: colony ? { n: Object.fromEntries(CELL_TYPES.map((c) => [c.id, colonyShown(s.run.cells[c.id].n)])) as Record<CellTypeId, number>, waves: (g.pdsA ?? 0) > 0, fruit: s.run.fruit.total > 0 ? 1 - s.run.fruit.left / s.run.fruit.total : undefined } : undefined,
  };
}

/**
 * Farben „kräftig“ wie der Prototyp (`filter: saturate(1.4) brightness(1.12) contrast(1.05)`), aber direkt in den
 * Farbwerten statt als teurer Filter. Rechnung nach der CSS-Filter-Spezifikation.
 */
export function vivid(r: number, g: number, b: number): [number, number, number] {
  const s = 1.4;
  let R = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b;
  let G = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b;
  let B = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b;
  const f = (x: number) => Math.round(clamp(((clamp(x, 0, 255) * 1.12) / 255 - 0.5) * 1.05 * 255 + 127.5, 0, 255));
  R = f(R); G = f(G); B = f(B);
  return [R, G, B];
}

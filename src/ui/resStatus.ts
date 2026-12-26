import { D, fmt } from '../core/num';
// Feedback 189: Zustand aller Ressourcen für die Ressourcenleiste (oben 4 feste je Stufe, aufklappbar alle).
// Reine Funktionen, damit Warnpunkt und Spaltenwahl testbar sind.
import type { GameState } from '../core/state';
import { stageOf, fighters } from '../core/tick';
import { cycleStatus } from '../core/cycles';
import type { Num } from '../core/num';
import type { ResId } from './resources';

export interface ResStat {
  id: ResId;
  /** Freigeschaltet bzw. sinnvoll anzuzeigen */
  show: boolean;
  /** Vorrat (Sauerstoff hat keinen Vorrat: null) */
  stock: Num | null;
  /** Netto-Rate je Sekunde (negativ = Vorrat sinkt bzw. Bedarf größer als Bildung) */
  rate: number;
  /** Rate negativ oder Mangel */
  bad: boolean;
  /** Vorrat praktisch leer, obwohl Bedarf da ist */
  empty: boolean;
}

/** Die vier festen Ressourcen der Leiste je Stufe (Feedback 189). ATP steht immer als Balken darunter. */
export function barCols(stage: number, enzymeEra = false): ResId[] {
  // Zellverbund: cAMP (v0.69.0) und Reichweite (v0.70.0) in der Leiste, Enzyme und Lipide in der Übersicht
  if (stage >= 4) return ['biomasse', 'protein', 'camp', 'reichweite'];
  if (stage >= 2) return ['biomasse', 'protein', 'enzym', 'lipid'];
  // Feedback 198 (v0.44.0): mit freigeschalteten Enzymen (groEL) stehen sie auf Platz 4, die Nukleotide in der Übersicht
  if (enzymeEra) return ['biomasse', 'aminosaeure', 'protein', 'enzym'];
  return ['biomasse', 'aminosaeure', 'protein', 'nukleotid'];
}

export function resStatus(s: GameState): ResStat[] {
  const r = s.run;
  const L = s.live;
  const st = stageOf(s);
  const running = r.structures.zytoplasma.count > 0;
  const hasRibo = r.structures.ribosom.count > 0;
  const aminoIn = L.aminoProd + L.aminoImport;
  const aminoShort = hasRibo && aminoIn < L.riboMax * 0.995;
  const cyc = cycleStatus(s);
  const nucShort = cyc.nuc < 1 && cyc.bio >= 1 && cyc.time >= 1;
  return [
    { id: 'biomasse', show: true, stock: r.biomass, rate: L.biomassRate.toNumber(), bad: false, empty: false },
    {
      // Ab dem Proto-Eukaryoten warten die Ribosomen immer auf Aminosäuren (gewollt, Punkt 176): dort kein Warnpunkt,
      // der Mangel steht im Stoffwechsel am Glied Aufbau.
      id: 'aminosaeure', show: running, stock: r.amino, rate: aminoIn - (hasRibo ? L.riboMax : 0),
      bad: st === 1 && aminoShort, empty: st === 1 && aminoShort && r.amino.toNumber() < L.riboMax,
    },
    { id: 'protein', show: hasRibo || r.proteins.gt(0), stock: r.proteins, rate: L.proteinNet, bad: L.proteinNet < -1e-9, empty: false },
    { id: 'enzym', show: r.enzymeEra, stock: r.enzStock, rate: L.enzymeRate, bad: L.enzymeRate < -1e-9, empty: false },
    { id: 'lipid', show: st >= 2, stock: r.lipids, rate: L.lipidRate, bad: L.lipidRate < -1e-9, empty: false },
    {
      id: 'nukleotid', show: !!r.enzymes.nuklease || (r.meta.denovo ?? 0) > 0 || L.fremdNuc > 0 || fighters(s) > 0 || r.nucleotides.gt(0),
      // Feedback 198: Mangel = der nächste Replikationszyklus wartet nur noch auf Nukleotide
      stock: r.nucleotides, rate: L.nucleotideRate, bad: nucShort, empty: nucShort,
    },
    // Punkt 223 (v0.53.0): Sauerstoff ist kein eigener Engpass mehr und steht nicht in der Übersicht
    // Fremdgene und Beutereste nehmen gewollt ab (Abbau, Verdauung): kein Warnpunkt
    { id: 'fremdgen', show: fighters(s) > 0 || r.fremdgene.gt(0), stock: r.fremdgene, rate: -L.fremdDecay, bad: false, empty: false },
    { id: 'beutereste', show: fighters(s) > 0 || r.loot.gt(0), stock: r.loot, rate: -L.lootDigest, bad: false, empty: false },
    { id: 'hydrolase', show: st >= 3 && (r.structures.lysosom?.count ?? 0) > 0, stock: r.hydrolases, rate: L.hydroRate, bad: false, empty: false },
    { id: 'camp', show: st >= 4, stock: r.camp, rate: L.campRate, bad: false, empty: false },
    { id: 'reichweite', show: st >= 4, stock: D(r.reach), rate: L.reachRate, bad: false, empty: false },
  ];
}

/** Warnpunkt (Feedback 189): eine nicht in der Leiste stehende Ressource läuft ins Minus oder ist leer */
export function hiddenWarn(s: GameState): ResId[] {
  const cols = barCols(stageOf(s), s.run.enzymeEra);
  return resStatus(s).filter((x) => x.show && !cols.includes(x.id) && (x.bad || x.empty)).map((x) => x.id);
}

/** Punkt 233 (v0.57.0): Aminosäuren sind ein Fluss; angezeigt wird der Zufluss („⟳ 102 M/s“) statt einer Menge */
export function aminoFlowText(s: GameState): string {
  return `⟳ ${fmt(s.live.aminoProd + s.live.aminoImport)}/s`;
}

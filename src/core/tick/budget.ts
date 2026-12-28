// Energie verteilen: ATP-Angebot, Bedarf und Raten eines Ticks
import { CREATURE, FERMENT, GENE, META_VAL, metaEff, PROD, SINKS, STAGE2, STAGE3, STAGE4, STRUCTURES, UPKEEP, ecoFactor, type SinkId } from '../data';
import { cellAtp, cellDemand } from './colony';
import { countBonus } from '../counts';
import type { GameState } from '../state';
import { symbiontMult } from '../symbionts';
import { labMult, synthMult } from '../synth';
import { aminoShares, energyPath, hasMito, mitoCapacity, o2PerGlucose, respirationAtp, cristaeMult, globinMult } from './eukaryote';
import { atpPerUnit, effMult, foodMult, geneMult, genomeMult, globalMult, structMult, transportCap, transportPer } from './mults';
import { fighters, stageOf } from './stage';

// ---------- Energie verteilen ----------

/**
 * Automatische Verteilung: Reicht das ATP nicht, laufen alle Prozesse gleichmäßig langsamer.
 * Feedback 176: Bei Energiemangel drosselt die Zelle zuerst die Proteinsynthese (stringente Antwort bei Bakterien,
 * AMPK/mTOR bei Eukaryoten). Die Ribosomen bekommen nur, was die übrigen Prozesse übrig lassen, damit ein großer
 * Ribosomen-Bedarf nicht das ganze Wachstum lahmlegt.
 * v0.71.0: Im Verbund versorgt sich zuerst der Kern, die Zelltypen bekommen den Rest. So bremst eine neue Zelle nie den
 * Kern: Bei Mangel arbeiten nur die Zelltypen langsamer.
 */
export function allocate(supply: number, demand: Record<SinkId, number>): Record<SinkId, number> {
  if (demand.zellen > 0) {
    const core = allocate(supply, { ...demand, zellen: 0 });
    const used = SINKS.reduce((a, k) => a + (k.id === 'zellen' ? 0 : demand[k.id]), 0);
    return { ...core, zellen: Math.min(1, Math.max(0, supply - used) / demand.zellen) };
  }
  const total = SINKS.reduce((a, k) => a + demand[k.id], 0);
  if (!PROD.atpProteinLast) {
    const f = total > 0 ? Math.min(1, supply / total) : 1;
    return { wachstum: f, protein: f, bewegung: f, kampf: f, synthese: f, faltung: f, erhalt: f, zellen: f };
  }
  // Proteinsynthese und Faltung (Chaperone falten nur, was die Ribosomen liefern) bekommen den Rest.
  const last = demand.protein + demand.faltung;
  const rest = total - last;
  // Untergrenze: Auch bei starkem Mangel läuft die Translation gedrosselt weiter, nicht auf null
  // (`PROD.atpProteinFloor` × der Anteil, den sie bei gleichmäßiger Verteilung hätte).
  const fair = total > 0 ? Math.min(1, supply / total) : 1;
  const p = last > 0 ? Math.min(1, Math.max(fair * PROD.atpProteinFloor, (supply - rest) / last)) : 1;
  const f = rest > 0 ? Math.min(1, Math.max(0, supply - last * p) / rest) : 1;
  return { wachstum: f, protein: p, bewegung: f, kampf: f, synthese: f, faltung: p, erhalt: f, zellen: f };
}

/** Größe der Zelle für den Erhaltungsbedarf: alle Organellen, sparsame zählen weniger (Punkt 279) */
export function cellSize(s: GameState): number {
  return STRUCTURES.reduce((a, d) => a + (s.run.structures[d.id]?.count ?? 0) * ecoFactor(s.run.structures[d.id]?.eco ?? 0), 0);
}
/** Erhaltungsbedarf (ATP/s), siehe `UPKEEP`; `perGlc`: ATP je Glukose mit allen Boni */
export function upkeepAtp(s: GameState, food: number, perGlc: number): number {
  if (stageOf(s) !== 3) return 0;
  const size = cellSize(s);
  const U = UPKEEP;
  const relief = Math.pow(effMult(s, 'membran'), U.eff) * Math.pow(cristaeMult(s), U.cristae) * Math.pow(globinMult(s), U.globin);
  return U.need * size * (size / (size + U.half)) * transportPer(s) * food * perGlc * (U.ref / Math.max(U.min, relief));
}

/** Punkt 229: Anteil des Aminosäure-Zustroms, den De novo und Labor trotz Vorrang der Ribosomen bekommen dürfen */
export const AMINO_RESERVE = 0.25;

/**
 * Angebot und Bedarf an Zucker, ATP und Aminosäuren aus dem Spielstand, ohne ihn zu verändern (Feedback 140).
 * Gemeinsam genutzt von `tick` und der Kauf-Vorschau (`impactOf`), damit Vorschau und Spiel immer
 * übereinstimmen, auch über Meilensteine und Boni hinweg. `dt` nur für den Aminosäure-Vorrat (wie im Tick).
 */
export function energyBudget(s: GameState, dt: number) {
  const r = s.run;
  const st = r.structures;
  const gm = globalMult(s);
  // Zucker → ATP
  const cap = transportCap(s);
  const food = foodMult(s);
  const uptake = cap * food;
  let apg = energyPath(s).atp;
  // Zellatmung (ab dem Gen Mitochondrium): begrenzt nur durch die Kapazität der Mitochondrien (Punkt 223);
  // der Rest wird vergoren (2 ATP). Globine erhöhen das ATP je veratmeter Glukose.
  const s3 = stageOf(s) >= 3;
  let respired = 0, mitoCap = 0, o2Glc = 0, o2Used = 0, respAtp = 0;
  if (hasMito(s)) {
    mitoCap = mitoCapacity(s);
    o2Glc = o2PerGlucose(s);
    respAtp = respirationAtp(s);
    respired = Math.min(uptake, mitoCap);
    apg = uptake > 0 ? (respired * respAtp + (uptake - respired) * FERMENT.keine.atp) / uptake : FERMENT.keine.atp;
    o2Used = respired * o2Glc;
  }
  // Stufe 4: Energiezellen veratmen eigenen Zucker und geben das ATP an den Verbund ab
  const colonyAtp = cellAtp(s, food);
  // Biosynthese: NAD⁺ für die Glykolyse (v0.32.0)

  // Bedarf: wächst mit der Arbeit pro Stück (Feedback 51)
  const W = PROD.atpWorkExp;
  const zytoMult = effMult(s, 'zytoplasma');
  // Feedback 191: Das Nukleoid gibt keine Biomasse mehr (nur DNA). Anabolismus-Enzyme: mehr Biomasse, mehr ATP fürs Wachstum.
  const nukBio = 1;
  const anabLvl = metaEff('anabol', r.meta.anabol ?? 0); // wirksame Stufen, über dem Knick ein Drittel (Punkt 269)
  // Globale Boni (Genom, Plasmide) gelten für Angebot und Bedarf gleichermaßen
  const zytoWork = zytoMult * structMult(s, 'zytoplasma', 'biomass') * nukBio;
  const aminoBase = st.zytoplasma.count * PROD.zytoAmino * zytoMult * structMult(s, 'zytoplasma', 'amino') * geneMult(s, 'ilv') * geneMult(s, 'glnA') * countBonus(s, 'aminosaeure') * symbiontMult(s, 'nitroplast') * gm;
  const riboWork = effMult(s, 'ribosom') * geneMult(s, 'rrn') * geneMult(s, 'sec61') * geneMult(s, 's6k') * structMult(s, 'ribosom', 'ribo');
  // Der Genom-Bonus gilt für Bildung und Verarbeitung der Aminosäuren gleichermaßen (in Generation 1 = 1)
  const gen = genomeMult(s);
  const riboMax = st.ribosom.count * PROD.riboAmino * riboWork * gen;
  // Attenuation (Gen trpL): Warten die Ribosomen auf Aminosäuren, fährt die Zelle die Synthese hoch.
  // Schließt den Großteil der Lücke (Verhältnis hoch 0,85), höchstens ×(1 + 2·Stufe).
  const attLvl = Math.min(s.prestige.genes.trpL ?? 0, GENE.trpL.max);
  const att = attLvl > 0 && aminoBase > 0 ? Math.min(1 + 2 * attLvl, Math.max(1, Math.pow(riboMax / aminoBase, 0.85))) : 1;
  // Punkt 288: Mitochondrium und Lysosomen liefern einen eigenen Anteil dazu (ab Stufe 3)
  const aaSrc = aminoShares(s);
  const aminoZyto = aminoBase * att * synthMult(s, 'transaminase') * labMult(s, 'aminosaeure');
  const aminoPot = aminoZyto * (1 + aaSrc.mito + aaSrc.lyso);
  const meta = r.meta;
  const aaLvl = metaEff('aaTransport', meta.aaTransport ?? 0);
  // Transporter: +x % der Aminosäure-Bildung je Stufe (wächst mit, Feedback 67)
  const aaPot = aaLvl > 0 ? aminoPot * META_VAL.aaPerLevel * aaLvl : 0;
  const nucLvl = metaEff('denovo', meta.denovo ?? 0);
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
  // Punkt 248 (v0.62.0): Zählende Gene auf Biomasse und Proteine kosten ATP wie jede andere Mehrarbeit (rrn, Sec61 …),
  // sonst wäre Energie in späten Generationen bedeutungslos
  const zytoAtp = atpPerUnit(s, 'zytoplasma') * Math.pow(zytoWork * countBonus(s, 'biomasse') * labMult(s, 'biomasse'), W) * gm;
  const zytoGrowthAtp = st.zytoplasma.count * zytoAtp;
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
    protein: st.ribosom.count * atpPerUnit(s, 'ribosom') * riboLoad * Math.pow(riboWork * countBonus(s, 'protein') * geneMult(s, 'eif4e'), W) * gen,
    bewegung: st.geissel.count * atpPerUnit(s, 'geissel') * Math.pow(geisselWork, W),
    kampf: fightingNow ? fighters(s) * CREATURE.atp : 0,
    // Kosten als Anteil am ATP des Wachstums, damit sie mit der Zelle mitwachsen, aber nicht explodieren
    synthese: zytoGrowthAtp * (META_VAL.aaAtpShare * aaLvl + META_VAL.nucAtpShare * nucLvl) + s2Atp,
    faltung: r.enzymeEra ? st.chaperon.count * atpPerUnit(s, 'chaperon') * Math.pow(chapWork, W) * gm : 0,
    erhalt: 0, // unten
    zellen: cellDemand(s, food), // ohne den Stufen-Faktor unten: hängt schon am Angebot
  };
  // Mit der Atmung leistet sich die Zelle mehr Gene, Proteine und Membranen (Energie je Gen, Lane & Martin 2010).
  // Punkt 246 (v0.62.0): fester Faktor je Stufe, nicht mehr am veratmeten Anteil. Vorher fraß der Mehrbedarf den Gewinn
  // jedes Ausbaus der Atmung fast ganz auf.
  const stageAtp = stageOf(s) === 4 ? STAGE4.atp : s3 ? STAGE3.atp : stage2 ? STAGE2.atp * (hasMito(s) ? STAGE2.atpMito : 1) : 1;
  if (stageAtp !== 1) for (const k of Object.keys(demand) as SinkId[]) if (k !== 'kampf' && k !== 'zellen') demand[k] *= stageAtp;
  demand.erhalt = upkeepAtp(s, food, apg * countBonus(s, 'atp') * synthMult(s, 'nadpool') * labMult(s, 'atp'));
  const totalDemand = demand.wachstum + demand.protein + demand.bewegung + demand.kampf + demand.synthese + demand.faltung + demand.erhalt + demand.zellen;
  return { cap, food, uptake, apg, zytoMult, nukBio, aminoBase, riboWork, gen, riboMax, att, aminoPot, aminoZyto, aaSrc, aaPot, nucPot, riboLoad, foldMax, fatWork, fatAtp, golgiAtp, globinAtp, lysoAtp, serAtp, stage2, s3, demand, totalDemand, gm, respired, mitoCap, o2Glc, o2Used, respAtp, stageAtp, colonyAtp };
}

// Der Tick: Produktion, Verbrauch, Zyklen, Labor, Kampf in fester Reihenfolge
import { countBonus } from '../counts';
import { cycleStep } from '../cycles';
import { LYSO, META_VAL, metaEff, PROD, SER, UNLOCK } from '../data';
import { D } from '../num';
import type { GameState } from '../state';
import { freeSlots, labMult, synthAminoDraw, synthMult, synthTick } from '../synth';
import { combat } from './battle';
import { AMINO_RESERVE, allocate, energyBudget } from './budget';
import { campRate, cellBuffer, cellWork } from './colony';
import { habitatMult, reachRate, reachStep } from './reach';
import { energyPath, globinMult, serBioShare, toxinState } from './eukaryote';
import { restriction } from './fight';
import {
  aminoPerProtein, effMult, envFactor, enzymePower, geneExtra, geneMult, globalMult, golgiBonus, lipidBoost, structMult,
} from './mults';

export type GameEvent =
  | { type: 'fruit'; area: number }
  | { type: 'habitat'; n: number }
  | { type: 'bossWait'; wave: number }
  | { type: 'win'; wave: number; name: string; firstTime: boolean; dur: number; engulfed?: boolean }
  | { type: 'o2Event' }
  | { type: 'loss'; wave: number; name: string; dur: number }
  | { type: 'unlock'; text: string }
  | { type: 'synth' }
  /** Replikationszyklus n abgeschlossen (Punkt 194) */
  | { type: 'cycle'; n: number };

export function tick(s: GameState, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const r = s.run;
  const st = r.structures;
  const live = s.live;
  const gm = globalMult(s);
  const prevMax = r.maxBiomass;

  const { cap, food, uptake, apg, zytoMult, nukBio, riboMax, att, aminoPot, aminoZyto, aaSrc, aaPot, nucPot, riboLoad, foldMax, fatWork, fatAtp, golgiAtp, globinAtp, lysoAtp, serAtp, stage2, s3, demand, totalDemand, respired, mitoCap, o2Glc, o2Used, respAtp, stageAtp, colonyAtp } = energyBudget(s, dt);
  const tox = toxinState(s);
  const meta = r.meta;

  // Glykogen: Überschuss einlagern, bei Mangel abbauen
  const glyCap = metaEff('glykogen', meta.glykogen ?? 0) * META_VAL.glyStoreSeconds * cap;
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
  const supply = ((uptake + Math.max(0, -glyFlow)) * apg + colonyAtp) * countBonus(s, 'atp') * synthMult(s, 'nadpool') * labMult(s, 'atp');
  // Stufe 4: Speicherzellen decken einen Teil des fehlenden ATP aus ihren Reserven
  const buffered = Math.max(0, totalDemand - supply) * cellBuffer(s);
  const eff = allocate(supply + buffered, demand);

  // Produktion
  // Biomasse je Stück Zytoplasma bei voller Energie; Fresszellen (Stufe 4) arbeiten mit denselben Boni
  const bioPer = PROD.zytoBiomass * zytoMult * structMult(s, 'zytoplasma', 'biomass') * gm * nukBio * energyPath(s).growth * tox.eff * synthMult(s, 'glykolyse') * labMult(s, 'biomasse') * countBonus(s, 'biomasse') * (1 + META_VAL.anabBio * metaEff('anabol', meta.anabol ?? 0)) * geneMult(s, 'ftsZ') * geneMult(s, 'tor') * geneMult(s, 'cdk') * geneMult(s, 'cyclinD') * habitatMult(s, 'biomasse');
  const cellBio = cellWork(s, 'fress') * bioPer * eff.zellen;
  const zytoBio = st.zytoplasma.count * bioPer * eff.wachstum;
  // Punkt 288: Membranlipide des glatten ER zählen als Biomasse (braucht auch ATP für die Synthese)
  const serBio = zytoBio * serBioShare(s) * eff.synthese;
  const bioRate = D(zytoBio + serBio + cellBio);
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
  const proteinRate = (aminoUse / aminoPerProtein(s)) * tox.eff * countBonus(s, 'protein') * geneMult(s, 'eif4e') * synthMult(s, 'acetyl');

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
    const nn = PROD.nukleaseNuc * (r.enzymes.nuklease ? enzymePower(s, 'nuklease') : 1) * synthMult(s, 'purin') * labMult(s, 'nukleotid') * countBonus(s, 'nukleotid');
    r.nucleotides = r.nucleotides.add(d * nn);
    nucRate = lootDigest * nn;
  }
  let nucSynth = 0;
  if (nucDeNovo > 0) {
    nucSynth = nucDeNovo * synthMult(s, 'purin') * labMult(s, 'nukleotid') * countBonus(s, 'nukleotid');
    r.nucleotides = r.nucleotides.add(nucSynth * dt);
    nucRate += nucSynth;
  }

  r.biomass = r.biomass.add(bioRate.mul(dt));
  r.amino = D(Math.max(0, amino));
  // Faltung nur aus dem laufenden Zufluss, nie aus dem Vorrat: Proteine bleiben für Käufe verfügbar
  // Höchstens die Hälfte der neuen Proteine wird gefaltet, sonst blieben keine für Ertrag und Merkmale
  // (entspricht „ausgeglichen“ aus Feedback 77; ein Schalter folgt erst bei Bedarf)
  const foldUse = Math.min(foldMax * eff.faltung, proteinRate * PROD.foldShareMax);
  const enzymeRate = foldUse * PROD.enzymePerProtein * (1 + META_VAL.qualPerLevel * metaEff('qualitaet', meta.qualitaet ?? 0)) * golgiBonus(s).enz * geneMult(s, 'srp') * synthMult(s, 'ero1') * labMult(s, 'enzym') * countBonus(s, 'enzym');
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
  let lipZ = 0, lipT = 0, lipS = 0, lipC = 0;
  if (stage2) {
    const lb = lipidBoost(s) * habitatMult(s, 'lipid');
    lipZ = st.zytoplasma.count * PROD.zytoLipid * zytoMult * eff.wachstum * lb * tox.eff;
    lipT = (st.fettsaeure?.count ?? 0) * PROD.transLipid * fatWork * eff.synthese * lb * tox.eff;
    // Glattes ER (Stufe 3): eigene Synthese
    if (s3) lipS = (st.ser?.count ?? 0) * SER.lipid * effMult(s, 'ser') * structMult(s, 'ser', 'lipid') * geneExtra(s, 'fas') * eff.synthese * lb * tox.eff;
    lipC = cellWork(s, 'speicher') * PROD.transLipid * fatWork * lb * tox.eff * eff.zellen;
    r.lipids = (r.lipids ?? D(0)).add((lipZ + lipT + lipS + lipC) * dt);
  }

  // Stufe 4: cAMP der Kern- und Signalzellen
  const camp = campRate(s);
  if (camp.core + camp.signal > 0) r.camp = r.camp.add((camp.core + camp.signal) * dt);
  // Reichweite, Fruchtkörper, Lebensräume
  const rs = reachStep(s, dt);
  if (rs.fruit > 0) ev.push({ type: 'fruit', area: rs.fruit });
  if (rs.habitat > 0) ev.push({ type: 'habitat', n: rs.habitat });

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
  live.nucSynth = nucSynth;
  live.synthAa = synthAa;
  live.atpPerGlucose = apg;
  live.aminoAtt = att;
  live.foldUse = foldUse;
  live.foldMax = foldMax;
  live.enzymeRate = enzymeRate;
  live.proteinNet = proteinRate - foldUse - lysoProt;
  live.sinkDemand = demand;
  live.structAtp = { zytoplasma: demand.wachstum, ribosom: demand.protein, geissel: demand.bewegung, chaperon: demand.faltung, fettsaeure: fatAtp * stageAtp, golgi: golgiAtp * stageAtp, globin: globinAtp * stageAtp, lysosom: lysoAtp * stageAtp, ser: serAtp * stageAtp };
  live.sinkEff = eff;
  live.biomassRate = bioRate;
  live.aminoRate = aminoProd + aminoImport - nucDeNovo - synthAa - aminoUse;
  live.proteinRate = proteinRate;
  live.aminoProd = aminoProd;
  live.aminoMito = aminoZyto * aaSrc.mito * eff.wachstum;
  live.aminoLyso = aminoZyto * aaSrc.lyso * eff.wachstum;
  live.bioSer = serBio;
  live.aminoUse = aminoUse;
  live.synthAaFrac = synthAaFrac;
  live.riboMax = riboMax;
  live.riboLimit = riboMax <= 0 ? 'none' : riboLoad < 0.98 ? 'amino' : eff.protein < 0.98 ? 'atp' : 'none';
  live.lipidZyto = lipZ;
  live.lipidTrans = lipT;
  live.lipidRate = lipZ + lipT + lipS + lipC;
  live.cells = { bio: cellBio, atp: uptake * apg + colonyAtp > 0 ? (supply * colonyAtp) / ((uptake + Math.max(0, -glyFlow)) * apg + colonyAtp) : 0, lipid: lipC, camp: camp.signal, buffer: buffered };
  live.campRate = camp.core + camp.signal;
  live.reachRate = reachRate(s);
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

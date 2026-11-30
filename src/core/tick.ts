import { D } from './num';
import {
  PROD, STRUCTURES, SINKS, CREATURE, TACTICS, TRAIT, PRESTIGE, UNLOCK, wave,
  type SinkId, type TraitId,
} from './data';
import type { GameState } from './state';

export type GameEvent =
  | { type: 'win'; wave: number; name: string; firstTime: boolean }
  | { type: 'loss'; wave: number; name: string }
  | { type: 'unlock'; text: string };

// ---------- Multiplikatoren ----------

export function genomeMult(s: GameState): number {
  return 1 + s.prestige.genome.toNumber() * PRESTIGE.genomeMultPerKbp;
}

export function globalMult(s: GameState): number {
  return genomeMult(s) * (1 + PROD.plasmidBonus * s.run.structures.plasmid.count);
}

const effMult = (s: GameState, id: keyof GameState['run']['structures']) => {
  const def = STRUCTURES.find((x) => x.id === id)!;
  return def.eff ? Math.pow(def.eff.mult, s.run.structures[id].eff) : 1;
};

export function transportCap(s: GameState): number {
  return s.run.structures.membran.count * PROD.membranTransport * effMult(s, 'membran') * Math.pow(1.5, s.prestige.genes.ptsG);
}

export function envSupply(s: GameState, moveEff: number): number {
  const base = PROD.envGlucose + (s.run.enzymes.amylase ? PROD.envStarch : 0);
  const g = s.run.structures.geissel.count;
  return base * (1 + PROD.geisselEnv * g * effMult(s, 'geissel') * moveEff);
}

// ---------- Kampfwerte ----------

export function traitLevel(s: GameState, t: TraitId): number {
  return s.run.equipped.includes(t) ? s.run.traits[t] : 0;
}

export function creatureStats(s: GameState) {
  const hp = CREATURE.hp * (1 + TRAIT.zellwand.perLevel * traitLevel(s, 'zellwand')) * Math.pow(1.4, s.prestige.genes.mur);
  const dps =
    CREATURE.dps *
    (1 + TRAIT.geissel.perLevel * traitLevel(s, 'geissel')) *
    (1 + TRAIT.toxin.perLevel * traitLevel(s, 'toxin')) *
    Math.pow(1.4, s.prestige.genes.bacteriocin);
  const taken = 1 / (1 + TRAIT.kapsel.perLevel * traitLevel(s, 'kapsel'));
  return { hp, dps, taken };
}

export function slots(s: GameState): number {
  return CREATURE.slotsBase + (s.run.highestWave >= CREATURE.slot3Wave ? 1 : 0);
}

// ---------- Energie verteilen ----------

/** Wasserstand-Verteilung: Budget nach Priorität, Überschuss fließt weiter. */
export function allocate(supply: number, demand: Record<SinkId, number>, weight: Record<SinkId, number>): Record<SinkId, number> {
  const eff: Record<SinkId, number> = { wachstum: 0, protein: 0, bewegung: 0, kampf: 0 };
  let open = SINKS.map((x) => x.id).filter((id) => {
    if (demand[id] <= 0) { eff[id] = 1; return false; }
    if (weight[id] <= 0) { eff[id] = 0; return false; }
    return true;
  });
  let rest = supply;
  while (open.length > 0) {
    const W = open.reduce((a, id) => a + weight[id], 0);
    const satisfied = open.filter((id) => (rest * weight[id]) / W >= demand[id]);
    if (satisfied.length === 0) {
      for (const id of open) eff[id] = (rest * weight[id]) / W / demand[id];
      break;
    }
    for (const id of satisfied) { eff[id] = 1; rest -= demand[id]; }
    open = open.filter((id) => !satisfied.includes(id));
  }
  return eff;
}

// ---------- Tick ----------

export function tick(s: GameState, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const r = s.run;
  const st = r.structures;
  const live = s.live;
  const gm = globalMult(s);
  const prevMax = r.maxBiomass;

  // Zucker → ATP
  const cap = transportCap(s);
  const env = envSupply(s, live.sinkEff.bewegung);
  const uptake = Math.min(cap, env);
  const supply = uptake * PROD.glycolysisAtp;

  // Bedarf
  const zytoMult = effMult(s, 'zytoplasma');
  const aminoPot = st.zytoplasma.count * PROD.zytoAmino * zytoMult * gm;
  const riboMax = st.ribosom.count * PROD.riboAmino * effMult(s, 'ribosom') * Math.pow(1.5, s.prestige.genes.rrn);
  const aminoAvail = r.amino.toNumber() / dt + aminoPot;
  const riboLoad = riboMax > 0 ? Math.min(1, aminoAvail / riboMax) : 0;

  const fightingNow = r.battle.active && r.battle.cooldown <= 0;
  const demand: Record<SinkId, number> = {
    wachstum: st.zytoplasma.count * STRUCTURES[0].atp!,
    protein: st.ribosom.count * 2 * riboLoad,
    bewegung: st.geissel.count * 3,
    kampf: fightingNow ? r.creatures * CREATURE.atp : 0,
  };
  const eff = allocate(supply, demand, s.settings.priorities);

  // Produktion
  const nukBio = 1 + PROD.nukleoidBiomass * st.nukleoid.count;
  const bioRate = D(st.zytoplasma.count * PROD.zytoBiomass * zytoMult * gm * nukBio * eff.wachstum);
  const aminoProd = aminoPot * eff.wachstum;
  let amino = r.amino.toNumber() + aminoProd * dt;
  const aminoUse = Math.min(riboMax * riboLoad * eff.protein, amino / dt);
  amino -= aminoUse * dt;
  const proteinRate = (aminoUse / PROD.aminoPerProtein) * (1 + PROD.plasmidBonus * st.plasmid.count);

  // Beutereste verdauen
  let lootDigest = 0;
  if (r.enzymes.protease || r.enzymes.nuklease) {
    const l = r.loot.toNumber();
    const d = l * (1 - Math.exp(-PROD.lootDigestRate * dt));
    lootDigest = d / dt;
    r.loot = D(Math.max(0, l - d));
    if (r.enzymes.protease) amino += d * PROD.proteaseAmino;
    if (r.enzymes.nuklease) r.nucleotides = r.nucleotides.add(d * PROD.nukleaseNuc);
  }

  r.biomass = r.biomass.add(bioRate.mul(dt));
  r.amino = D(Math.max(0, amino));
  r.proteins = r.proteins.add(proteinRate * dt);

  // Kampf
  combat(s, dt, eff.kampf, ev);

  if (r.biomass.gt(r.maxBiomass)) r.maxBiomass = r.biomass;
  r.time += dt;

  // Freischaltungen melden
  for (const def of STRUCTURES) {
    if (def.unlockAt > 0 && prevMax.lt(def.unlockAt) && r.maxBiomass.gte(def.unlockAt)) ev.push({ type: 'unlock', text: `Neu: ${def.name}` });
  }
  if (prevMax.lt(UNLOCK.kampf) && r.maxBiomass.gte(UNLOCK.kampf)) ev.push({ type: 'unlock', text: 'Neu: Kampf – Jägerzellen' });
  if (prevMax.lt(UNLOCK.generation) && r.maxBiomass.gte(UNLOCK.generation) && s.prestige.generation === 1) ev.push({ type: 'unlock', text: 'Neu: Generationswechsel' });

  // Live-Werte
  live.sugarUptake = uptake;
  live.transportCap = cap;
  live.envSupply = env;
  live.atpSupply = supply;
  live.atpDemand = demand.wachstum + demand.protein + demand.bewegung + demand.kampf;
  live.sinkDemand = demand;
  live.sinkEff = eff;
  live.biomassRate = bioRate;
  live.aminoRate = aminoProd + (r.enzymes.protease ? lootDigest * PROD.proteaseAmino : 0) - aminoUse;
  live.proteinRate = proteinRate;
  live.lootDigest = lootDigest;
  live.globalMult = gm;
  return ev;
}

function startWave(s: GameState) {
  const b = s.run.battle;
  const w = wave(b.wave);
  const cs = creatureStats(s);
  b.active = true;
  b.enemyMaxHp = w.hp;
  b.enemyHp = w.hp;
  b.squadMaxHp = s.run.creatures * cs.hp;
  b.squadHp = b.squadMaxHp;
  b.cooldown = 0;
}

function combat(s: GameState, dt: number, energy: number, ev: GameEvent[]) {
  const r = s.run;
  const b = r.battle;
  if (!s.settings.fighting || r.creatures <= 0) {
    b.active = false;
    b.cooldown = 0;
    return;
  }
  if (!b.active) { startWave(s); return; }

  let t = dt;
  while (t > 1e-9) {
    if (b.cooldown > 0) {
      const c = Math.min(b.cooldown, t);
      b.cooldown -= c;
      t -= c;
      if (b.cooldown <= 1e-9) startWave(s);
      continue;
    }
    const h = Math.min(0.25, t);
    t -= h;
    const w = wave(b.wave);
    const cs = creatureStats(s);
    const tac = TACTICS[s.settings.tactic];
    // Neue Kreaturen oder Merkmale während des Kampfes übernehmen
    const max = r.creatures * cs.hp;
    if (max > b.squadMaxHp) { b.squadHp += max - b.squadMaxHp; }
    b.squadMaxHp = max;
    b.squadHp = Math.min(b.squadHp, max);

    const ourDps = r.creatures * cs.dps * tac.dmg * energy * (b.squadHp / b.squadMaxHp);
    const theirDps = w.dps * (b.enemyHp / b.enemyMaxHp) * tac.taken * cs.taken;
    b.enemyHp -= ourDps * h;
    b.squadHp -= theirDps * h;

    if (b.enemyHp <= 0) {
      const first = b.wave > r.highestWave;
      r.loot = r.loot.add(w.loot);
      r.biomass = r.biomass.add(D(w.biomass * genomeMult(s)));
      if (first) r.highestWave = b.wave;
      ev.push({ type: 'win', wave: b.wave, name: w.name, firstTime: first });
      if (first && b.wave === CREATURE.slot3Wave) ev.push({ type: 'unlock', text: 'Dritter Merkmal-Slot frei' });
      if (s.settings.autoAdvance) {
        if (b.farm > 0) b.farm -= 1;
        else b.wave += 1;
      }
      b.cooldown = CREATURE.pauseAfterWin;
      b.enemyHp = 0;
    } else if (b.squadHp <= 0) {
      ev.push({ type: 'loss', wave: b.wave, name: w.name });
      if (s.settings.autoAdvance && b.wave > 1) {
        b.wave -= 1;
        b.farm = CREATURE.farmAfterLoss;
      }
      b.squadHp = 0;
      b.cooldown = CREATURE.recoverAfterLoss;
    }
  }
}

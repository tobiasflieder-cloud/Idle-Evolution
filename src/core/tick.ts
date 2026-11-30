import { D } from './num';
import {
  PROD, STRUCTURES, STRUCT, SINKS, CREATURE, TRAIT, TRAIT_BLOCK, PRESTIGE, UNLOCK, GENE, wave,
  type SinkId, type TraitId, type StructureId, type BoostKind,
} from './data';
import type { GameState } from './state';

export type GameEvent =
  | { type: 'win'; wave: number; name: string; firstTime: boolean }
  | { type: 'loss'; wave: number; name: string }
  | { type: 'unlock'; text: string };

// ---------- Multiplikatoren ----------

/** Bonus aus der Genomgröße. Wächst bewusst langsamer als linear, damit Generationen nicht explodieren. */
export function genomeMultFor(genomeKbp: number): number {
  return 1 + PRESTIGE.genomeFactor * Math.pow(Math.max(0, genomeKbp), PRESTIGE.genomeExp);
}

export function genomeMult(s: GameState): number {
  return genomeMultFor(s.prestige.genome.toNumber());
}

export function plasmidBonus(s: GameState): number {
  return PROD.plasmidBonus * s.run.structures.plasmid.count * structMult(s, 'plasmid', 'plasmid');
}

export function globalMult(s: GameState): number {
  return genomeMult(s) * (1 + plasmidBonus(s));
}

/** Boost einer Struktur für eine Wirkung: Meilensteine, Spezialisierung und Spezial-Pfad. */
export function structMult(s: GameState, id: StructureId, kind: BoostKind, count = s.run.structures[id].count): number {
  const d = STRUCT[id];
  const st = s.run.structures[id];
  let m = 1;
  for (const ms of d.milestones ?? []) if (count >= ms.at && ms.boosts[kind]) m *= ms.boosts[kind]!;
  if (st.spec && d.spec?.boosts[kind]) m *= d.spec.boosts[kind]!;
  if (d.special?.kind === kind) m *= Math.pow(d.special.mult, st.eff2 ?? 0);
  return m;
}

/** ATP-Bedarf pro Stück nach dem Pfad „Sparsamkeit“ */
export function atpPerUnit(s: GameState, id: StructureId): number {
  const d = STRUCT[id];
  return (d.atp ?? 0) * (d.eco ? Math.pow(d.eco.mult, s.run.structures[id].eco ?? 0) : 1);
}

const effMult = (s: GameState, id: keyof GameState['run']['structures']) => {
  const def = STRUCTURES.find((x) => x.id === id)!;
  return def.eff ? Math.pow(def.eff.mult, s.run.structures[id].eff) : 1;
};

export function transportCap(s: GameState): number {
  return s.run.structures.membran.count * PROD.membranTransport * effMult(s, 'membran') * Math.pow(GENE.ptsG.mult, s.prestige.genes.ptsG) * structMult(s, 'membran', 'uptake');
}

export function envSupply(s: GameState, moveEff: number): number {
  const base = PROD.envGlucose + (s.run.enzymes.amylase ? PROD.envStarch : 0);
  const g = s.run.structures.geissel.count;
  return base * (1 + PROD.geisselEnv * g * effMult(s, 'geissel') * moveEff) * structMult(s, 'membran', 'env') * structMult(s, 'geissel', 'env');
}

// ---------- Kampfwerte ----------

export interface CreatureStats {
  hp: number;
  dps: number;
  /** Anteil des Schadens, der ankommt (Kapsel senkt ihn) */
  taken: number;
}

/** Werte einer Jägerzelle für beliebige Merkmal-Stufen und Ausrüstung (für Vorher/Nachher-Vergleiche). */
export function creatureStatsFor(s: GameState, traits: Record<TraitId, number>): CreatureStats {
  const m = (t: TraitId) => traitMult(t, traits[t]);
  const hp = CREATURE.hp * m('zellwand') * Math.pow(GENE.mur.mult, s.prestige.genes.mur);
  const dps = CREATURE.dps * m('geissel') * m('toxin') * Math.pow(GENE.bacteriocin.mult, s.prestige.genes.bacteriocin);
  const taken = 1 / m('kapsel');
  return { hp, dps, taken };
}

/** Merkmal-Wirkung: kleiner Bonus pro Stufe, alle 10 Stufen ein großer Meilenstein-Bonus. */
export function traitMult(t: TraitId, level: number): number {
  return Math.pow(TRAIT[t].mult, level) * Math.pow(TRAIT_BLOCK.mult, Math.floor(level / TRAIT_BLOCK.size));
}

export function creatureStats(s: GameState): CreatureStats {
  return creatureStatsFor(s, s.run.traits);
}

/**
 * Kampfstärke des Schwarms. Im Kampfmodell gewinnt, wer das größere Produkt aus
 * Gesamt-Lebenspunkten und Gesamt-Schaden hat (Lanchester). Angezeigt wird die Wurzel.
 */
export function squadStrength(s: GameState, cs: CreatureStats = creatureStats(s), creatures = s.run.creatures): number {
  return Math.sqrt(creatures * (cs.hp / cs.taken) * creatures * cs.dps);
}

/** Beutereste einer Welle (inkl. Spezial-Pfad der Geißel) */
export function waveLoot(s: GameState, n: number): number {
  return wave(n).loot * structMult(s, 'geissel', 'loot');
}

/**
 * Biomasse-Belohnung einer Welle: so viele Sekunden der eigenen Produktion, wie die Welle hoch ist (mind. 20 s),
 * aber mindestens der Grundwert. So bleibt der Kampf lohnend, ohne die Wirtschaft zu überholen.
 */
export function waveBiomass(s: GameState, n: number) {
  const w = wave(n);
  const secs = Math.max(20, 2 * n) * (w.boss ? 3 : 1);
  const fromRate = s.live.biomassRate.mul(secs);
  const base = D(15 * (w.boss ? 3 : 1) * genomeMult(s));
  return fromRate.gt(base) ? fromRate : base;
}

export function waveStrength(n: number): number {
  const w = wave(n);
  return Math.sqrt(w.hp * w.dps);
}


// ---------- Energie verteilen ----------

/** Automatische, anteilige Verteilung: Reicht das ATP nicht, laufen alle Prozesse gleichmäßig langsamer. */
export function allocate(supply: number, demand: Record<SinkId, number>): Record<SinkId, number> {
  const total = SINKS.reduce((a, k) => a + demand[k.id], 0);
  const f = total > 0 ? Math.min(1, supply / total) : 1;
  return { wachstum: f, protein: f, bewegung: f, kampf: f };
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
  const aminoPot = st.zytoplasma.count * PROD.zytoAmino * zytoMult * structMult(s, 'zytoplasma', 'amino') * gm;
  const riboMax = st.ribosom.count * PROD.riboAmino * effMult(s, 'ribosom') * Math.pow(GENE.rrn.mult, s.prestige.genes.rrn) * structMult(s, 'ribosom', 'ribo');
  const aminoAvail = r.amino.toNumber() / dt + aminoPot;
  const riboLoad = riboMax > 0 ? Math.min(1, aminoAvail / riboMax) : 0;

  const fightingNow = r.battle.active && r.battle.cooldown <= 0;
  const demand: Record<SinkId, number> = {
    wachstum: st.zytoplasma.count * atpPerUnit(s, 'zytoplasma'),
    protein: st.ribosom.count * atpPerUnit(s, 'ribosom') * riboLoad,
    bewegung: st.geissel.count * atpPerUnit(s, 'geissel'),
    kampf: fightingNow ? r.creatures * CREATURE.atp : 0,
  };
  const eff = allocate(supply, demand);

  // Produktion
  const nukBio = 1 + PROD.nukleoidBiomass * st.nukleoid.count;
  const bioRate = D(st.zytoplasma.count * PROD.zytoBiomass * zytoMult * structMult(s, 'zytoplasma', 'biomass') * gm * nukBio * eff.wachstum);
  const aminoProd = aminoPot * eff.wachstum;
  let amino = r.amino.toNumber() + aminoProd * dt;
  const aminoUse = Math.min(riboMax * riboLoad * eff.protein, amino / dt);
  amino -= aminoUse * dt;
  const proteinRate = (aminoUse / PROD.aminoPerProtein) * structMult(s, 'ribosom', 'protOut') * (1 + plasmidBonus(s));

  // Beutereste verdauen
  let lootDigest = 0;
  let nucRate = 0;
  let aminoLoot = 0;
  if (r.enzymes.protease || r.enzymes.nuklease) {
    const l = r.loot.toNumber();
    const d = l * (1 - Math.exp(-PROD.lootDigestRate * dt));
    lootDigest = d / dt;
    r.loot = D(Math.max(0, l - d));
    if (r.enzymes.protease) amino += d * PROD.proteaseAmino;
    if (r.enzymes.protease) aminoLoot = lootDigest * PROD.proteaseAmino;
    if (r.enzymes.nuklease) {
      r.nucleotides = r.nucleotides.add(d * PROD.nukleaseNuc);
      nucRate = lootDigest * PROD.nukleaseNuc;
    }
  }

  r.biomass = r.biomass.add(bioRate.mul(dt));
  r.amino = D(Math.max(0, amino));
  r.proteins = r.proteins.add(proteinRate * dt);

  // Kampf
  combat(s, dt, eff.kampf, ev);

  if (r.biomass.gt(r.maxBiomass)) r.maxBiomass = r.biomass;
  r.time += dt;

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
  live.aminoProd = aminoProd;
  live.aminoFromLoot = aminoLoot;
  live.aminoUse = aminoUse;
  live.riboMax = riboMax;
  live.riboLimit = riboMax <= 0 ? 'none' : riboLoad < 0.98 ? 'amino' : eff.protein < 0.98 ? 'atp' : 'none';
  live.lootDigest = lootDigest;
  live.nucleotideRate = nucRate;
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
    // Neue Kreaturen oder Merkmale während des Kampfes übernehmen
    const max = r.creatures * cs.hp;
    if (max > b.squadMaxHp) { b.squadHp += max - b.squadMaxHp; }
    b.squadMaxHp = max;
    b.squadHp = Math.min(b.squadHp, max);

    const ourDps = r.creatures * cs.dps * energy * (b.squadHp / b.squadMaxHp);
    const theirDps = w.dps * (b.enemyHp / b.enemyMaxHp) * cs.taken;
    b.enemyHp -= ourDps * h;
    b.squadHp -= theirDps * h;

    if (b.enemyHp <= 0) {
      const first = b.wave > r.highestWave;
      r.loot = r.loot.add(waveLoot(s, b.wave));
      r.biomass = r.biomass.add(waveBiomass(s, b.wave));
      if (first) r.highestWave = b.wave;
      ev.push({ type: 'win', wave: b.wave, name: w.name, firstTime: first });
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

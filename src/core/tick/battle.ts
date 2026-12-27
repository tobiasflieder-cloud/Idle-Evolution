// Kampfablauf: Wellen, Siege, Niederlagen, Boss-Pause
import { noteWin } from '../counts';
import { ALPHA, ASGARD, CAVEATUM, CENZ, CREATURE, FREMD, MIMI, MYXO, OXY, WIMPER } from '../data';
import { D } from '../num';
import { noteEvent, type GameState } from '../state';
import { creatureStats, digest, effectiveWave, engulfs, fightPace, squadStrength, waveGenes, waveLoot, waveOf, waveStrengthFor } from './fight';
import type { GameEvent } from './loop';
import { habitatNow } from './reach';
import { fighters, stageOf } from './stage';

/**
 * Boss-Pause (Feedback 107): Vor einer Boss-Welle, die in dieser Generation noch nicht besiegt ist, hält der
 * Kampf an (auch bei „Automatisch weiter“); der Schwarm spielt so lange die Welle davor und sammelt Beute.
 * Ausnahme: Ist der Schwarm deutlich stärker (mindestens BOSS_PAUSE.clear-fach), geht es ohne Pause weiter,
 * damit leichte Bosse späterer Generationen den Leerlauf nicht anhalten.
 */
export const BOSS_PAUSE = { clear: 3 };
export function bossPauseFor(s: GameState, n: number): boolean {
  const w = waveOf(s, n);
  if (!w.boss || n <= s.run.highestWave) return false;
  return squadStrength(s) < BOSS_PAUSE.clear * waveStrengthFor(s, n);
}

function startWave(s: GameState) {
  const b = s.run.battle;
  const w = effectiveWave(s, b.wave);
  const cs = creatureStats(s);
  b.active = true;
  b.enemyMaxHp = w.hp;
  b.enemyHp = w.hp;
  b.squadMaxHp = fighters(s) * cs.hp;
  b.squadHp = b.squadMaxHp;
  b.cooldown = 0;
  b.t = 0;
}

export function combat(s: GameState, dt: number, energy: number, ev: GameEvent[]) {
  const r = s.run;
  const b = r.battle;
  if (!s.settings.fighting || fighters(s) <= 0) {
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
    const w = effectiveWave(s, b.wave);
    const cs = creatureStats(s);
    // Phagozytose (Stufe 3): kleine Gegner werden sofort verschlungen
    const engulfed = b.enemyHp > 0 && engulfs(s, b.wave, squadStrength(s, cs));
    // Neue Kreaturen oder Merkmale während des Kampfes übernehmen
    const max = fighters(s) * cs.hp;
    if (max > b.squadMaxHp) { b.squadHp += max - b.squadMaxHp; }
    b.squadMaxHp = max;
    b.squadHp = Math.min(b.squadHp, max);

    // Lysozym wirkt gegen gepanzerte Bosse zusätzlich
    const bossBonus = w.boss ? Math.pow(CENZ.lysozym.boss ?? 1, r.cEnz?.lysozym ?? 0) : 1;
    const our0 = fighters(s) * cs.dps * bossBonus * energy, their0 = w.dps * cs.taken;
    const pace = fightPace(s, w.boss, our0 > 0 ? w.hp / our0 : Infinity, their0 > 0 ? max / their0 : Infinity);
    const ourDps = our0 * (b.squadHp / b.squadMaxHp) * pace;
    const theirDps = their0 * (b.enemyHp / b.enemyMaxHp) * pace;
    b.t = (b.t ?? 0) + h;
    if (engulfed) b.enemyHp = 0;
    else {
      b.enemyHp -= ourDps * h;
      b.squadHp -= theirDps * h;
    }

    if (b.enemyHp <= 0) {
      const first = b.wave > r.highestWave;
      r.loot = r.loot.add(waveLoot(s, b.wave));
      // Erstsieg-Bonus nur für Welle 1: bezahlt das erste Merkmal (Feedback 141, 152)
      r.fremdgene = (r.fremdgene ?? D(0)).add(waveGenes(s, b.wave) * (first && b.wave === 1 ? FREMD.first : 1));
      if (first) r.highestWave = b.wave;
      if (first) noteWin(s, stageOf(s), b.wave, habitatNow(s));
      if (stageOf(s) === 1 && b.wave === ASGARD.wave && !s.prestige.asgard) {
        s.prestige.asgard = true;
        noteEvent(s, `Sieg: ${ASGARD.name}`);
        ev.push({ type: 'unlock', text: 'Das Asgard-Archaeon ist besiegt! Die Kernhülle rückt in Reichweite.' });
      }
      if (stageOf(s) === 2 && b.wave === ALPHA.wave && !s.prestige.alpha) {
        s.prestige.alpha = true;
        noteEvent(s, `Sieg: ${ALPHA.name}`);
        ev.push({ type: 'unlock', text: 'Das Alphaproteobakterium ist besiegt! Mit dem Gen Mitochondrium bleibt es in der Zelle.' });
      }
      if (stageOf(s) === 3) {
        if (b.wave === WIMPER.wave && !s.prestige.wimper) {
          s.prestige.wimper = true;
          noteEvent(s, `Sieg: ${WIMPER.name}`);
          ev.push({ type: 'unlock', text: 'Das Wimpertierchen ist besiegt! Ein Räuber auf Augenhöhe weniger.' });
        }
        if (b.wave === MIMI.wave && !s.prestige.mimi) {
          s.prestige.mimi = true;
          noteEvent(s, `Sieg: ${MIMI.name}`);
          ev.push({ type: 'unlock', text: 'Das Mimivirus ist besiegt! Der Schritt zum Zellverbund steht offen.' });
        }
        if (b.wave >= OXY.eventWave && !s.prestige.o2Event) {
          s.prestige.o2Event = true;
          noteEvent(s, 'Sauerstoffkatastrophe');
          ev.push({ type: 'o2Event' });
        }
      }
      if (stageOf(s) === 4) {
        if (b.wave === MYXO.wave && !s.prestige.myxo) {
          s.prestige.myxo = true;
          noteEvent(s, `Sieg: ${MYXO.name}`);
          ev.push({ type: 'unlock', text: 'Der Myxococcus-Fruchtkörper ist zerfallen! Amöben gegen Bakterien: 1 zu 0.' });
        }
        if (b.wave === CAVEATUM.wave && !s.prestige.caveatum) {
          s.prestige.caveatum = true;
          noteEvent(s, `Sieg: ${CAVEATUM.name}`);
          ev.push({ type: 'unlock', text: 'Dictyostelium caveatum ist besiegt! Die nächste Stufe, der Schwarm, kommt bald.' });
        }
      }
      // Punkt 283: Verschlungene Beute wird im Phagolysosom verdaut und ernährt die Zelle
      b.ate = engulfed;
      const dig = engulfed ? digest(s) : undefined;
      if (dig) {
        r.biomass = r.biomass.add(dig.biomass);
        r.amino = r.amino.add(dig.amino);
        r.nucleotides = r.nucleotides.add(dig.nuc);
        b.meal = { wave: b.wave, biomass: dig.biomass.toNumber(), amino: dig.amino, nuc: dig.nuc };
        b.eaten = (b.eaten ?? 0) + 1;
      }
      ev.push({ type: 'win', wave: b.wave, name: w.name, firstTime: first, dur: b.t ?? 0, engulfed });
      if (b.lastBoss && b.lastBoss.wave === b.wave) b.lastBoss = { wave: 0, hp: 0 };
      if (s.settings.autoAdvance) {
        if (b.farm > 0) b.farm -= 1;
        else if (b.bossWait && b.wave + 1 >= b.bossWait) { /* wartet auf „Kampf beginnen“: Welle davor weiter spielen (Punkt 255: von weiter unten erst dorthin) */ }
        else if (bossPauseFor(s, b.wave + 1)) { b.bossWait = b.wave + 1; ev.push({ type: 'bossWait', wave: b.wave + 1 }); }
        else b.wave += 1;
      }
      b.cooldown = CREATURE.pauseAfterWin;
      b.enemyHp = 0;
    } else if (b.squadHp <= 0) {
      ev.push({ type: 'loss', wave: b.wave, name: w.name, dur: b.t ?? 0 });
      // Fortschritt beim Boss merken (Feedback 108): „Boss bei 62 % Lebenspunkten“
      if (w.boss) b.lastBoss = { wave: b.wave, hp: Math.max(0, b.enemyHp / b.enemyMaxHp) };
      if (s.settings.autoAdvance && b.wave > 1) {
        b.wave -= 1;
        b.farm = CREATURE.farmAfterLoss;
      }
      b.squadHp = 0;
      b.cooldown = CREATURE.recoverAfterLoss;
    }
  }
}

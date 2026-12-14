/**
 * Zählende Boni (Feedback 188): Gene, deren Wirkung mit dem eigenen Fortschritt wächst.
 * Einfach „+x %“ ohne Deckel; mehrere Boni auf dieselbe Größe addieren sich (1 + Summe).
 */
import { GENES, GENE, wave, ASGARD, ALPHA, MIMI, COUNTERS as COUNTERS_TEXT, COUNT_TARGET as COUNT_TARGET_TEXT, type CounterId, type CountTarget, type GeneId, type Stage } from './data';
import type { GameState } from './state';

/** Schlüssel eines Gegnertyps: gleiche Namen in verschiedenen Stufen zählen getrennt */
export const foeKey = (stage: Stage, name: string) => `${stage}:${name}`;

/** Aktueller Stand eines Zählers */
export function counterValue(s: GameState, id: CounterId): number {
  const p = s.prestige;
  switch (id) {
    case 'foes': return p.foes?.length ?? 0;
    case 'gens': return Math.max(0, p.generation - 1);
    case 'yield': {
      let n = 0;
      for (const st of Object.values(s.run.structures)) n += st.eff ?? 0;
      return n;
    }
    case 'geneLv': {
      let n = 0;
      for (const v of Object.values(p.genes)) n += v ?? 0;
      return n;
    }
    case 'cristae': return s.run.meta?.cristae ?? 0;
    case 'bosses': return p.bossWins ?? 0;
    case 'viruses': return p.virusWins ?? 0;
    case 'orders': return p.orders ?? 0;
  }
}

/** Anteil (0,045 = +4,5 %) eines zählenden Gens, ob gekauft oder nicht */
export function countShare(s: GameState, id: GeneId): number {
  const c = GENE[id].count;
  return c ? c.per * counterValue(s, c.on) : 0;
}

const COUNT_GENES = GENES.filter((g) => g.count);

/** Zählende Boni auf eine Größe: gekaufte Gene mit ihrem Anteil */
export function countParts(s: GameState, to: CountTarget): { id: GeneId; share: number }[] {
  return COUNT_GENES.filter((g) => g.count!.to === to && (s.prestige.genes[g.id] ?? 0) > 0).map((g) => ({ id: g.id, share: countShare(s, g.id) }));
}

/** Faktor aller zählenden Boni auf eine Größe (1 + Summe der Anteile) */
export function countBonus(s: GameState, to: CountTarget): number {
  let sum = 0;
  for (const g of COUNT_GENES) if (g.count!.to === to && (s.prestige.genes[g.id] ?? 0) > 0) sum += g.count!.per * counterValue(s, g.count!.on);
  return 1 + sum;
}

/**
 * Sieg über eine Welle zum ersten Mal in dieser Generation: Gesamtzähler fortschreiben.
 * Gegnertypen zählen einmal (gesamt), Bosse und Virus-Wellen je Generation.
 */
export function noteWin(s: GameState, stage: Stage, n: number): void {
  const p = s.prestige;
  const w = wave(n, stage);
  const key = foeKey(stage, w.name);
  const foes = (p.foes ??= []);
  if (!foes.includes(key)) foes.push(key);
  if (w.boss) p.bossWins = (p.bossWins ?? 0) + 1;
  if (w.kind === 'virus') p.virusWins = (p.virusWins ?? 0) + 1;
}

/**
 * Alte Spielstände (vor v0.40.0): Zähler aus der Chronik und den Boss-Siegen schätzen.
 * Jede Generation der Chronik hat alle Wellen bis zu ihrer höchsten Welle besiegt; dazu die laufende Generation.
 * Ein besiegter Endboss heißt: alle Wellen der Stufe bis dahin wurden mindestens einmal besiegt.
 */
export function estimateCounters(s: GameState): void {
  const p = s.prestige;
  p.foes = [];
  p.bossWins = 0;
  p.virusWins = 0;
  p.orders = 0;
  const types = new Set<string>();
  const add = (stage: Stage, upTo: number, count: boolean) => {
    for (let n = 1; n <= upTo; n++) {
      const w = wave(n, stage);
      types.add(foeKey(stage, w.name));
      if (!count) continue;
      if (w.boss) p.bossWins += 1;
      if (w.kind === 'virus') p.virusWins += 1;
    }
  };
  for (const h of p.history ?? []) add(h.stage, h.wave ?? 0, true);
  const cur = (p.stage ?? 1) as Stage;
  add(cur, s.run.highestWave ?? 0, true);
  if (p.asgard) add(1, ASGARD.wave, false);
  if (p.alpha) add(2, ALPHA.wave, false);
  if (p.mimi) add(3, MIMI.wave, false);
  p.foes = [...types];
}

/** „+4,5 %“ (Anteil 0,045); ab 100 % ohne Nachkommastelle */
export function fmtShare(share: number): string {
  const v = share * 100;
  const d = v >= 100 ? 0 : v >= 10 ? 1 : 2;
  return `+${v.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: 0 })} %`;
}

/** Erklärzeile eines zählenden Gens: „+2 % je besiegtem Gegnertyp (gesamt)“ */
export function countRule(id: GeneId): string {
  const c = GENE[id].count;
  if (!c) return '';
  return `${fmtShare(c.per)} ${COUNT_TARGET_TEXT[c.to]} je ${COUNTERS_TEXT[c.on].text} (${COUNTERS_TEXT[c.on].scope === 'gesamt' ? 'gesamt, bleibt' : 'diese Generation'})`;
}

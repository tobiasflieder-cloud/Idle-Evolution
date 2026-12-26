/**
 * Zählende Boni (Feedback 188): Gene, deren Wirkung mit dem eigenen Fortschritt wächst.
 * Einfach „+x %“ ohne Deckel; mehrere Boni auf dieselbe Größe addieren sich (1 + Summe).
 */
import { GENES, GENE, PARTS, wave, HABITATS, ASGARD, ALPHA, MIMI, COUNTERS as COUNTERS_TEXT, COUNT_TARGET as COUNT_TARGET_TEXT, type CounterId, type CountTarget, type GeneId, type Stage, metaEff } from './data';
import type { GameState } from './state';

/** Schlüssel eines Gegnertyps: gleiche Namen in verschiedenen Stufen zählen getrennt */
export const foeKey = (stage: Stage, name: string) => `${stage}:${name}`;

/** Gekaufte Upgrade-Stufen dieser Generation: Pfade, Enzym-Stufen, Stoffwechsel, Merkmale, Kampf und DNA (ohne Strukturen und Jägerzellen) */
export function upgradesBought(s: GameState): number {
  const r = s.run;
  let n = r.phago ?? 0;
  for (const st of Object.values(r.structures)) n += (st.eff ?? 0) + (st.eff2 ?? 0) + (st.eco ?? 0) + (st.spec ? Math.max(1, st.specLvl ?? 1) : 0);
  for (const rec of [r.enzLvl, r.meta, r.traits, r.cEnz, r.hydro, r.dnaBoost]) for (const v of Object.values(rec ?? {})) n += v ?? 0;
  return n;
}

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
      // Punkt 264: Ein geteiltes Gen zählt mit seinen Teil-Genen zusammen wie vorher ein Gen (sonst wüchse der Bonus allein durchs Teilen)
      for (const [id, v] of Object.entries(p.genes)) n += (v ?? 0) / (PARTS[GENE[id as GeneId]?.part ?? (id as GeneId)]?.length ?? 1);
      return Math.floor(n + 1e-6);
    }
    case 'cristae': return metaEff('cristae', s.run.meta?.cristae ?? 0); // über dem Knick zählt eine Stufe ein Drittel (Punkt 269)
    case 'bosses': return p.bossWins ?? 0;
    case 'viruses': return p.virusWins ?? 0;
    case 'orders': return p.orders ?? 0;
    // Punkt 248: Zähler der laufenden Generation
    case 'structs': {
      let n = 0;
      for (const st of Object.values(s.run.structures)) n += st.count ?? 0;
      return n;
    }
    case 'cycles': return s.run.cycles ?? 0;
    case 'ups': return upgradesBought(s);
    case 'labRun': return s.run.labOrders ?? 0;
    case 'waveMax': return s.run.highestWave ?? 0;
    case 'membran': return s.run.structures.membran.count;
    case 'chaperon': return s.run.structures.chaperon.count;
    // Stufe 4: Zellen, Fruchtkörper und Lebensräume des Verbunds (davor 0)
    case 'cells': return s.prestige.stage === 4 ? Object.values(s.run.cells).reduce((a, c) => a + c.n, 0) : 0;
    case 'fruits': return s.prestige.stage === 4 ? s.run.fruits : 0;
    case 'habitats': return s.prestige.stage === 4 ? HABITATS.filter((h) => h.at > 0 && s.run.reach >= h.at).length : 0;
  }
}

/** Anteil (0,045 = +4,5 %) eines zählenden Gens bei Stufe `lvl`; ohne Angabe die gekaufte, sonst Stufe 1 (Vorschau) */
export function countShare(s: GameState, id: GeneId, lvl = Math.max(1, s.prestige.genes[id] ?? 0)): number {
  const c = GENE[id].count;
  return c ? (Math.min(lvl, GENE[id].max) * c.per * counterValue(s, c.on)) / (c.every ?? 1) : 0;
}

const COUNT_GENES = GENES.filter((g) => g.count);

/** Zählende Boni auf eine Größe: gekaufte Gene mit ihrem Anteil */
export function countParts(s: GameState, to: CountTarget): { id: GeneId; share: number }[] {
  return COUNT_GENES.filter((g) => g.count!.to.includes(to) && (s.prestige.genes[g.id] ?? 0) > 0).map((g) => ({ id: g.id, share: countShare(s, g.id) }));
}

/** Faktor aller zählenden Boni auf eine Größe (1 + Summe der Anteile) */
export function countBonus(s: GameState, to: CountTarget): number {
  let sum = 0;
  for (const g of COUNT_GENES) if (g.count!.to.includes(to) && (s.prestige.genes[g.id] ?? 0) > 0) sum += countShare(s, g.id);
  return 1 + sum;
}

/**
 * Sieg über eine Welle zum ersten Mal in dieser Generation: Gesamtzähler fortschreiben.
 * Gegnertypen zählen einmal (gesamt), Bosse und Virus-Wellen je Generation.
 */
export function noteWin(s: GameState, stage: Stage, n: number, hab = 0): void {
  const p = s.prestige;
  const w = wave(n, stage, hab);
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

/** Worauf ein zählendes Gen wirkt: „Biomasse und Lipide“ */
export function countTargets(id: GeneId): string {
  const n = (GENE[id].count?.to ?? []).map((x) => COUNT_TARGET_TEXT[x]);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} und ${n[n.length - 1]}` : (n[0] ?? '');
}

/** Erklärzeile eines zählenden Gens: „+2 % Kampfkraft je besiegtem Gegnertyp (gesamt, bleibt)“, „Pro Stufe +1 % Biomasse je 10 Strukturen …“ */
export function countRule(id: GeneId): string {
  const c = GENE[id].count;
  if (!c) return '';
  const what = (c.every ?? 1) > 1 ? `${c.every} ${COUNTERS_TEXT[c.on].many}` : COUNTERS_TEXT[c.on].text;
  return `${GENE[id].max > 1 ? 'Pro Stufe ' : ''}${fmtShare(c.per)} ${countTargets(id)} je ${what} (${COUNTERS_TEXT[c.on].scope === 'gesamt' ? 'gesamt, bleibt' : 'diese Generation'})`;
}

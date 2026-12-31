// Punkt 296 (v0.77.0): Spieldauer je Stufe. Gemerkt werden Spielbeginn und Stufenwechsel (Uhrzeit und Generation);
// ältere Spielstände rechnen sie einmal aus der Chronik zurück. Was sich nicht belegen lässt, bleibt unbekannt (null).
import type { Stage } from './data';
import type { GameState } from './state';

/** Beginn einer Stufe: Uhrzeit (ms) und Generation; null = unbekannt. `est`: aus der Chronik zurückgerechnet */
export interface StageStep { at: number | null; gen: number | null; est?: boolean }

/** Stufenwechsel merken (Stufe `s.prestige.stage` beginnt jetzt) */
export function markStage(s: GameState, now = Date.now()): void {
  const p = s.prestige;
  const st = (p.steps ??= []);
  while (st.length < p.stage - 1) st.push({ at: null, gen: null });
  st.length = p.stage - 1;
  st.push({ at: now, gen: p.generation });
}

/**
 * Alte Spielstände: Beginn jeder Stufe aus der Chronik. Die Generationen schließen lückenlos aneinander an, darum
 * beginnt jede um ihre Dauer vor der nächsten. Eine Stufe beginnt mit der ersten Generation, die in ihr endet
 * (die Evolution kauft man kurz nach dem Wechsel). Fehlen ältere Einträge (Chronik ab v0.38.0, höchstens 50), bleibt
 * der Beginn unbekannt. Vor v0.39.0 gab es nur die gespielte Zeit: Dann ist die Angabe eher zu kurz.
 */
export function estimateSteps(s: GameState): StageStep[] {
  const p = s.prestige, stage = p.stage ?? 1;
  const steps: StageStep[] = Array.from({ length: stage }, () => ({ at: null, gen: null }));
  let at = s.run.started, next = p.generation;
  /** Generationen mit bekanntem Beginn, neueste zuerst */
  const known: { gen: number; stage: Stage; at: number }[] = [{ gen: next, stage, at }];
  for (const h of [...(p.history ?? [])].reverse()) {
    if (h.gen !== next - 1) break;
    at -= (h.real ?? h.time) * 1000;
    next = h.gen;
    known.push({ gen: h.gen, stage: h.stage, at });
  }
  known.reverse();
  for (let k = 1; k <= stage; k++) {
    const i = known.findIndex((x) => x.stage >= k);
    // Der erste bekannte Eintrag zählt nur, wenn davor nichts fehlt
    if (i > 0 || known[0].gen === 1) steps[k - 1] = { at: known[i].at, gen: known[i].gen, est: true };
  }
  const cur = steps[stage - 1];
  if (cur.gen === null && stage > 1 && p.stageStart > 1) cur.gen = p.stageStart;
  if (steps[0].gen === null) steps[0].gen = 1; // Generation 1 ist sicher, nur die Uhrzeit fehlt
  return steps;
}

export interface StageSpan {
  stage: Stage;
  reached: boolean;
  /** läuft gerade */
  now: boolean;
  /** Beginn (ms), Dauer (s), Zahl der Generationen; null = unbekannt */
  at: number | null;
  time: number | null;
  gens: number | null;
}

/** Zeile je Stufe für die Zeitleiste in der Chronik */
export function stageSpans(s: GameState, now = Date.now()): StageSpan[] {
  const p = s.prestige, st = p.steps ?? [];
  return ([1, 2, 3, 4] as Stage[]).map((k) => {
    const reached = k <= p.stage, cur = k === p.stage;
    const a = st[k - 1], b = st[k];
    const from = reached ? a?.at ?? null : null;
    const to = cur ? now : b?.at ?? null;
    const g0 = reached ? a?.gen ?? null : null;
    const g1 = cur ? p.generation + 1 : b?.gen ?? null;
    return {
      stage: k, reached, now: cur, at: from,
      time: from === null || to === null ? null : Math.max(0, (to - from) / 1000),
      gens: g0 === null || g1 === null ? null : Math.max(1, g1 - g0),
    };
  });
}

/** Gesamtspielzeit seit Spielbeginn in Sekunden, null = unbekannt */
export function totalPlayTime(s: GameState, now = Date.now()): number | null {
  const at = s.prestige.steps?.[0]?.at ?? null;
  return at === null ? null : Math.max(0, (now - at) / 1000);
}

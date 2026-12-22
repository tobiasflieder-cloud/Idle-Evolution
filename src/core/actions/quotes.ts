// Kaufmengen (×1/×5/×10/Max) und Preisberechnung
import { TEMPO } from '../data';
import { D, affordable, costSeries, type Num } from '../num';
import type { GameState } from '../state';
import { stageOf } from '../tick';

export interface Quote {
  n: number; // wie viele Käufe
  cost: Num;
  ok: boolean;
  /** Stufe 2: zusätzlich Lipide als Baumaterial */
  lipids?: Num;
  /** Kampf-Upgrades: zusätzlich Fremdgene (Feedback 136) */
  genes?: Num;
}

export type BuyAmount = 1 | 5 | 10 | 'max';
/** Bereich mit eigener Kaufmenge (Feedback 190): Strukturen, Upgrades (Ertrag/Sparsamkeit/Spezial), Kampf (Jägerzellen) */
export type BuyArea = 'struct' | 'up' | 'fight';
/** ×10 und Max erst ab Generation 3 (Feedback 112), in Stufe 2 immer */
export function buyAmountOf(s: GameState, area: BuyArea = 'struct'): BuyAmount {
  if (s.prestige.generation < 3 && stageOf(s) === 1) return 1;
  const st = s.settings;
  return area === 'up' ? st.buyUp ?? 1 : area === 'fight' ? st.buyFight ?? st.buyAmount : st.buyAmount;
}
export function setBuyAmount(s: GameState, area: BuyArea, v: BuyAmount): void {
  if (area === 'up') s.settings.buyUp = v;
  else if (area === 'fight') s.settings.buyFight = v;
  else s.settings.buyAmount = v;
}

export function quote(budget: Num, base: number, ratio: number, owned: number, want: 1 | 5 | 10 | 'max', max = Infinity): Quote {
  const room = Math.max(0, max - owned);
  let n: number;
  if (want === 'max') n = Math.min(room, Math.max(1, affordable(budget, base, ratio, owned)));
  else n = Math.min(room, want);
  if (n <= 0) return { n: 0, cost: D(0), ok: false };
  const cost = costSeries(base, ratio, owned, n);
  return { n, cost, ok: budget.gte(cost) };
}

// ---------- Tempo späterer Generationen (Feedback 80) ----------
/**
 * Ab Generation 2 wachsen alle Kosten steiler: Der Anstieg pro Stufe (ratio − 1) wird mit
 * 1 + RATIO_STEP · (Generation − 1) multipliziert, höchstens ×RATIO_MAX. Generation 1 bleibt unverändert.
 * So gibt es nach einer Pause weniger Käufe und keine Kaufkaskaden.
 */
export function steep(s: GameState, ratio: number): number {
  const k = Math.min(TEMPO.max, 1 + TEMPO.step * Math.max(0, s.prestige.generation - 1));
  return 1 + (ratio - 1) * k;
}

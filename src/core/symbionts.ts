// Endosymbionten (Punkt 274e, v0.66.0): Nach dem Sieg über bestimmte Bosse der Stufe 3 lässt sich der Gast aufnehmen.
// Das Angebot wird aus dem Spielstand abgeleitet (Boss in dieser Generation besiegt, noch nicht aufgenommen) und bleibt
// darum stehen, bis getippt wird. Beim Generationswechsel werden offene Angebote von selbst aufgenommen: nichts geht verloren.
import { SYMBIONT, SYMBIONTS, type SymbiontId } from './data';
import { noteEvent, type GameState } from './state';

/** Stufe eines Endosymbionten (0 = nicht aufgenommen) */
export function symbiontLevel(s: GameState, id: SymbiontId): number {
  return s.prestige.symb?.[id] ?? 0;
}
/** Wirkung bei einer Stufe: 1 + per × Stufe (additiv) */
export function symbiontFactor(id: SymbiontId, lvl: number): number {
  return 1 + SYMBIONT[id].per * lvl;
}
/** Wirkung im Spiel: ab der Stufe Eukaryot, auch im Zellverbund */
export function symbiontMult(s: GameState, id: SymbiontId): number {
  return (s.prestige.stage ?? 1) >= 3 ? symbiontFactor(id, symbiontLevel(s, id)) : 1;
}
/** Kann der Gast jetzt aufgenommen werden? Boss in dieser Generation besiegt, höchstens eine Stufe je Generation; im Zellverbund kommen keine neuen dazu */
export function symbiontOpen(s: GameState, id: SymbiontId): boolean {
  return (s.prestige.stage ?? 1) === 3 && s.run.highestWave >= SYMBIONT[id].wave && (s.prestige.symbGen?.[id] ?? 0) !== s.prestige.generation;
}
/** Alle offenen Angebote */
export function symbiontOffers(s: GameState): SymbiontId[] {
  return SYMBIONTS.filter((x) => symbiontOpen(s, x.id)).map((x) => x.id);
}
/** Aufnehmen: kostet nichts, eine Stufe mehr */
export function takeSymbiont(s: GameState, id: SymbiontId): boolean {
  if (!symbiontOpen(s, id)) return false;
  const p = s.prestige;
  p.symb = { ...p.symb, [id]: symbiontLevel(s, id) + 1 };
  p.symbGen = { ...p.symbGen, [id]: p.generation };
  noteEvent(s, `Endosymbiont: ${SYMBIONT[id].name}, Stufe ${p.symb[id]}`);
  return true;
}
/** Vor dem Generationswechsel: offene Angebote aufnehmen */
export function takeAllSymbionts(s: GameState): void {
  for (const id of symbiontOffers(s)) takeSymbiont(s, id);
}

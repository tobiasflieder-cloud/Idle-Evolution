// Zellverbund, Schritt 2 (v0.70.0): Reichweite, Lebensräume, Fruchtkörper und was die Sporen mitnehmen
import { CELL_TYPES, FRUIT, HABITATS, REACH, type CellTypeId, type HabitatBonus, type HabitatDef } from '../data';
import { noteEvent, type GameState } from '../state';
import { cellCount, cellWork, colonyOpen } from './colony';
import { geneMult } from './mults';

/** Nummer des erreichten Lebensraums (0 = Bodenkrümel) */
export function habitatAt(area: number): number {
  let i = 0;
  while (i + 1 < HABITATS.length && area >= HABITATS[i + 1].at) i++;
  return i;
}
export const habitatNow = (s: GameState): number => (colonyOpen(s) ? habitatAt(s.run.reach) : 0);
/** Bonus aller erreichten Lebensräume auf eine Größe */
export function habitatMult(s: GameState, kind: HabitatBonus): number {
  let m = 1;
  for (let i = habitatNow(s); i > 0; i--) m *= HABITATS[i].boosts[kind] ?? 1;
  return m;
}
/** Noch nicht gemeldete Lebensräume (Fenster „Neuer Lebensraum“) */
export const newHabitats = (s: GameState): HabitatDef[] => HABITATS.slice((s.prestige.habSeen ?? 0) + 1, (s.prestige.habitat ?? 0) + 1);
export function seeHabitats(s: GameState): void { s.prestige.habSeen = s.prestige.habitat; }

/** Mehr Fläche, mehr erreichbare Glukose: gedämpft, dazu der feste Schritt Tierkot */
export function reachFood(s: GameState): number {
  return colonyOpen(s) ? Math.pow(1 + s.run.reach / REACH.from, REACH.pow) * habitatMult(s, 'zucker') : 1;
}
/** Boni auf jede neue Fläche: Phototaxis und Baumstumpf */
export const reachMult = (s: GameState): number => geneMult(s, 'phototaxis') * habitatMult(s, 'reichweite');
/** Neue Fläche der Wanderzellen (µm²/s) */
export function reachRate(s: GameState): number {
  return cellWork(s, 'wander') * geneMult(s, 'chemotaxis') * geneMult(s, 'schleim') * reachMult(s);
}

/** Was ein Fruchtkörper aus dem Verbund von jetzt bringt */
export function fruitYield(s: GameState): { area: number; spores: number } {
  const n = cellCount(s), hull = geneMult(s, 'sporenhuelle');
  return { area: n * FRUIT.area * hull * reachMult(s), spores: Math.floor(n * FRUIT.spores * hull) };
}
export const fruitTime = (s: GameState): number => FRUIT.time * geneMult(s, 'stiel');
export const fruitActive = (s: GameState): boolean => s.run.fruit.total > 0;

export interface Seed { cells: Record<CellTypeId, number>; total: number; area: number }
/** „Sporen keimen“: Startzellen und Startfläche der nächsten Generation aus dem besten Fruchtkörper dieser Generation */
export function sporeSeed(s: GameState): Seed {
  const b = s.run.bestFruit;
  const cells = Object.fromEntries(CELL_TYPES.map((c) => [c.id, 0])) as Record<CellTypeId, number>;
  const sum = Object.values(b.mix).reduce((a, x) => a + x, 0);
  if (!colonyOpen(s) || b.spores <= 0 || sum <= 0) return { cells, total: 0, area: 0 };
  const total = Math.max(1, Math.round(Math.pow(b.spores, FRUIT.startPow)));
  // verteilt wie der Verbund beim Bilden; die Reste nach Größe, damit die Summe stimmt
  const parts = CELL_TYPES.map((c) => ({ id: c.id, x: (total * (b.mix[c.id] ?? 0)) / sum }));
  let left = total;
  for (const p of parts) { cells[p.id] = Math.floor(p.x); left -= cells[p.id]; }
  for (const p of [...parts].sort((a, c) => (c.x % 1) - (a.x % 1)).slice(0, left)) cells[p.id]++;
  return { cells, total, area: b.area * FRUIT.startArea };
}

/** Ein Schritt: Wanderzellen, Fruchtkörper, Lebensräume. Meldet fertige Fruchtkörper und neue Lebensräume. */
export function reachStep(s: GameState, dt: number): { fruit: number; habitat: number } {
  const r = s.run, out = { fruit: 0, habitat: 0 };
  if (!colonyOpen(s)) return out;
  const before = habitatAt(r.reach);
  r.reach += reachRate(s) * dt;
  if (fruitActive(s)) {
    r.fruit.left -= dt;
    if (r.fruit.left <= 0) {
      const f = r.fruit, b = r.bestFruit;
      r.reach += f.area;
      r.fruits += 1;
      out.fruit = f.area;
      // die meisten Sporen (mit der Verteilung ihres Verbunds) und die größte erreichte Fläche
      if (f.spores > b.spores) { b.spores = f.spores; b.mix = { ...f.mix }; }
      b.area = Math.max(b.area, r.reach);
      r.fruit = { ...f, left: 0, total: 0, area: 0, spores: 0 };
    }
  }
  const now = habitatAt(r.reach);
  if (now > before) {
    out.habitat = now;
    for (let i = before + 1; i <= now; i++) noteEvent(s, `Lebensraum: ${HABITATS[i].name}`);
  }
  // auch wenn die Fläche schon mit den Sporen kam
  if (now > (s.prestige.habitat ?? 0)) s.prestige.habitat = now;
  return out;
}

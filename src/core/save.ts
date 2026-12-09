import { D, isNum, costSeries } from './num';
import { newGame, emptyLive, SAVE_VERSION, type GameState } from './state';
import { PROD, STRUCT, STRUCTURES } from './data';
import { steep } from './actions';
import { scaleOf, stageOf } from './tick';

const KEY = 'idle-evolution-save';

// Decimals werden als { $d: "1e5" } gespeichert.
function toJSON(s: GameState): string {
  const { live: _live, ...rest } = s;
  // Decimal hat ein eigenes toJSON; darum auf den Originalwert im Elternobjekt schauen.
  return JSON.stringify(rest, function (this: Record<string, unknown>, k, v) {
    const orig = this[k];
    return isNum(orig) ? { $d: orig.toString() } : v;
  });
}

function revive(_k: string, v: unknown): unknown {
  if (v && typeof v === 'object' && '$d' in (v as Record<string, unknown>)) return D((v as { $d: string }).$d);
  return v;
}

/** Fehlende Felder aus einem frischen Spielstand ergänzen (rekursiv). */
function fillDefaults<T>(target: T, defaults: T): T {
  if (Array.isArray(defaults) || isNum(defaults) || typeof defaults !== 'object' || defaults === null) {
    return target === undefined ? defaults : target;
  }
  const out = (target && typeof target === 'object' ? target : {}) as Record<string, unknown>;
  for (const [k, dv] of Object.entries(defaults as Record<string, unknown>)) {
    out[k] = fillDefaults(out[k], dv);
  }
  return out as T;
}

/** Werte der entfallenen Proteasen (bis v0.22.0), nur für die Erstattung beim Laden alter Spielstände */
export const OLD_PROTEASE = { cost: 1200, lvlBase: 1500, lvlRatio: 2.3 };

/**
 * Version 1 → 2 (Feedback 135): Proteasen entfallen. Ausgegebene Kosten werden erstattet: das Bilden in Proteinen,
 * die weiteren Stufen in der Währung der laufenden Generation (Enzyme in der Enzym-Ära, sonst Proteine).
 * Läuft nach dem Auffüllen der Standardwerte, damit die Preisfunktionen einen vollständigen Spielstand sehen.
 */
function dropProtease(s: GameState) {
  const r = s.run as GameState['run'] & { enzymes: Record<string, boolean>; enzLvl: Record<string, number> };
  const had = !!r.enzymes?.protease;
  const lvl = Math.max(0, Number(r.enzLvl?.protease ?? 0) || 0);
  if (had) {
    r.proteins = r.proteins.add(OLD_PROTEASE.cost * scaleOf(s, 'prot'));
    if (lvl > 0) {
      const era = r.enzymeEra;
      const base = era ? OLD_PROTEASE.lvlBase * PROD.enzymeCostFactor * scaleOf(s, 'enz') : OLD_PROTEASE.lvlBase * scaleOf(s, 'prot');
      const back = costSeries(base, steep(s, OLD_PROTEASE.lvlRatio), 0, lvl);
      if (era) r.enzStock = r.enzStock.add(back);
      else r.proteins = r.proteins.add(back);
    }
  }
  if (r.enzymes) delete r.enzymes.protease;
  if (r.enzLvl) delete r.enzLvl.protease;
}

/**
 * Version 2 → 3 (Feedback 147): Der Spezialpfad gibt es erst als Eukaryot. Gekaufte Stufen (Feld eff2) werden
 * entfernt und erstattet, in der Währung, in der sie bezahlt wurden (Enzyme in der Enzym-Ära, sonst Proteine).
 * Paraloge Gene bleiben gekauft und wirken jetzt als Genom-Bonus (umgedeutet, nichts geht verloren).
 */
function dropSpecialPaths(s: GameState) {
  const r = s.run;
  if (stageOf(s) >= 3) return;
  for (const d of STRUCTURES) {
    const st = r.structures[d.id];
    const lvl = Math.max(0, Number(st?.eff2 ?? 0) || 0);
    const e = STRUCT[d.id].special;
    if (!st || lvl <= 0) continue;
    st.eff2 = 0;
    if (!e) continue;
    const era = r.enzymeEra;
    const base = era ? e.baseCost * PROD.enzymeCostFactor * scaleOf(s, 'enz') : e.baseCost * scaleOf(s, 'prot');
    const back = costSeries(base, steep(s, e.ratio), 0, lvl);
    if (era) r.enzStock = r.enzStock.add(back);
    else r.proteins = r.proteins.add(back);
  }
}

// Migrationen: MIGRATIONS[n] hebt einen Spielstand von Version n auf n+1 (roh, vor dem Auffüllen),
// LATE[n] läuft danach auf dem vollständigen Spielstand.
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => void> = {};
const LATE: Record<number, (s: GameState) => void> = { 1: dropProtease, 2: dropSpecialPaths };

export function fromJSON(json: string): GameState {
  const raw = JSON.parse(json, revive) as Record<string, unknown>;
  const from = typeof raw.version === 'number' ? raw.version : 1;
  let v = from;
  while (v < SAVE_VERSION) {
    MIGRATIONS[v]?.(raw);
    v++;
  }
  raw.version = SAVE_VERSION;
  const s = fillDefaults(raw as unknown as GameState, newGame());
  s.live = emptyLive();
  for (let k = from; k < SAVE_VERSION; k++) LATE[k]?.(s);
  return s;
}

export function save(s: GameState, now = Date.now()): void {
  s.lastSaved = now;
  try {
    localStorage.setItem(KEY, toJSON(s));
  } catch {
    /* Speicher voll oder gesperrt */
  }
}

export function load(): GameState | null {
  try {
    const j = localStorage.getItem(KEY);
    return j ? fromJSON(j) : null;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try { localStorage.removeItem(KEY); } catch { /* egal */ }
}

export function exportSave(s: GameState): string {
  const bytes = new TextEncoder().encode(toJSON(s));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

export function importSave(text: string): GameState {
  const bin = atob(text.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return fromJSON(new TextDecoder().decode(bytes));
}

export function serialize(s: GameState): string {
  return toJSON(s);
}

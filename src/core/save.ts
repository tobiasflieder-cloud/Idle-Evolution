import { D, isNum } from './num';
import { newGame, emptyLive, SAVE_VERSION, type GameState } from './state';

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

// Migrationen: MIGRATIONS[n] hebt einen Spielstand von Version n auf n+1.
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => void> = {};

export function fromJSON(json: string): GameState {
  const raw = JSON.parse(json, revive) as Record<string, unknown>;
  let v = typeof raw.version === 'number' ? raw.version : 1;
  while (v < SAVE_VERSION) {
    MIGRATIONS[v]?.(raw);
    v++;
  }
  raw.version = SAVE_VERSION;
  const s = fillDefaults(raw as unknown as GameState, newGame());
  s.live = emptyLive();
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

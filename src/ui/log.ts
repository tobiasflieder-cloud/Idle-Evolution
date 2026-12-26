// Spielprotokoll (Feedback 118, 144): Spieleraktionen mit Zeitstempel plus alle 5 Minuten ein Schnappschuss.
// Jeder `open`-Eintrag trägt die Spielversion (`v`), ein Versionswechsel wird als `update` (von → nach) vermerkt.
// Nur lokal auf dem Gerät, als Tagesblöcke im localStorage (Ringpuffer über 7 Tage), damit beim Speichern
// immer nur der Block des aktuellen Tages neu geschrieben wird. Export als JSON zum Auswerten
// (`npm run analyze -- datei.json`).
import type { GameState } from '../core/state';
import { squadStrength, fighters } from '../core/tick';
import { VERSION } from './version';

const PREFIX = 'ie-log-';
const KEEP_DAYS = 7;
/** Höchstzahl Einträge pro Tag (Schutz gegen vollen Speicher) */
const MAX_PER_DAY = 40000;
/** Zuletzt im Protokoll gesehene Spielversion (unabhängig vom Spielstand, Feedback 144) */
const VERSION_KEY = 'ie-log-version';
/** Abstand der Schnappschüsse, solange das Spiel offen ist */
export const SNAP_EVERY_MS = 5 * 60_000;

export type LogEntry = { t: number; k: string } & Record<string, unknown>;

let day = '';
let entries: LogEntry[] = [];
let dirty = false;
let taps = 0;

function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadDay(k: string): LogEntry[] {
  try {
    const j = localStorage.getItem(PREFIX + k);
    return j ? (JSON.parse(j) as LogEntry[]) : [];
  } catch {
    return [];
  }
}

function allKeys(): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
    }
  } catch { /* gesperrt */ }
  return out.sort();
}

/** Alte Tage (älter als 7 Tage) entfernen */
function prune(now: number) {
  const oldest = dayKey(now - KEEP_DAYS * 86400_000);
  for (const k of allKeys()) if (k < oldest) try { localStorage.removeItem(PREFIX + k); } catch { /* egal */ }
}

/** Ein Ereignis aufzeichnen. Tipps auf die Zelle werden nur gezählt und mit dem Schnappschuss geschrieben. */
export function log(k: string, data: Record<string, unknown> = {}) {
  if (k === 'act' && data.a === 'tap') { taps++; return; }
  const t = Date.now();
  const dk = dayKey(t);
  if (dk !== day) {
    flush();
    day = dk;
    entries = loadDay(dk);
  }
  if (entries.length >= MAX_PER_DAY) return;
  entries.push(k === 'open' ? { t, k, v: VERSION, ...data } : { t, k, ...data });
  dirty = true;
}

/** Geschriebene Einträge sichern; bei vollem Speicher den ältesten Tag opfern */
export function flush() {
  if (!dirty || !day) return;
  const json = JSON.stringify(entries);
  for (let i = 0; i < 3; i++) {
    try {
      localStorage.setItem(PREFIX + day, json);
      dirty = false;
      return;
    } catch {
      const keys = allKeys().filter((k) => k !== day);
      if (!keys.length) return;
      try { localStorage.removeItem(PREFIX + keys[0]); } catch { return; }
    }
  }
}

/** Platz für den Spielstand schaffen (Punkt 253): ältesten Tag löschen, zuletzt auch den heutigen. false = nichts mehr da. */
export function dropOldestDay(): boolean {
  const k = allKeys().filter((x) => /^\d{4}-/.test(x))[0];
  if (!k) return false;
  try { localStorage.removeItem(PREFIX + k); } catch { return false; }
  if (k === day) { entries = []; dirty = false; }
  return true;
}

/** Kurzer Schnappschuss des Spielstands (alle 5 Minuten, solange das Spiel offen ist, dazu beim Schließen) */
export function snapshot(s: GameState) {
  const r = s.run;
  const L = s.live;
  const n = (x: { toNumber(): number } | number | undefined) => (typeof x === 'number' ? x : x?.toNumber() ?? 0);
  log('snap', {
    gen: s.prestige.generation, stage: s.prestige.stage ?? 1, rt: Math.round(r.time),
    bio: n(r.biomass), bioR: n(L.biomassRate), amino: n(r.amino), aminoR: L.aminoRate,
    prot: n(r.proteins), protR: L.proteinNet, enz: n(r.enzStock), enzR: L.enzymeRate, lip: n(r.lipids), nuc: n(r.nucleotides), fg: n(r.fremdgene), loot: n(r.loot),
    dna: n(s.prestige.dna), atpS: L.atpSupply, atpD: L.atpDemand,
    wave: r.highestWave, cyc: r.cycles ?? 0, bw: r.battle.wave, str: fighters(s) > 0 ? squadStrength(s) : 0, cr: fighters(s), taps,
  });
  taps = 0;
}

export function startLog(now = Date.now()) {
  prune(now);
  day = dayKey(now);
  entries = loadDay(day);
  // Update erkennen: andere Version als beim letzten Start (beim allerersten Start ohne Eintrag)
  let prev: string | null = null;
  try { prev = localStorage.getItem(VERSION_KEY); localStorage.setItem(VERSION_KEY, VERSION); } catch { /* gesperrt */ }
  if (prev && prev !== VERSION) log('update', { from: prev, to: VERSION });
}

/** Alle Tage als eine JSON-Datei */
export function exportLog(): string {
  flush();
  const all: LogEntry[] = [];
  for (const k of allKeys()) all.push(...loadDay(k));
  all.sort((a, b) => a.t - b.t);
  return JSON.stringify({ app: 'idle-evolution', version: VERSION, exported: new Date().toISOString(), entries: all });
}

export function clearLog() {
  for (const k of allKeys()) try { localStorage.removeItem(PREFIX + k); } catch { /* egal */ }
  entries = [];
  dirty = false;
}

/** Anzahl Einträge und Tage (für die Optionen) */
export function logStats(): { days: number; entries: number } {
  flush();
  const keys = allKeys();
  let n = 0;
  for (const k of keys) n += loadDay(k).length;
  return { days: keys.length, entries: n };
}

/** Datei teilen (Handy) oder herunterladen */
export async function shareLog() {
  const json = exportLog();
  const name = `idle-evolution-protokoll-${dayKey(Date.now())}.json`;
  const file = new File([json], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: 'Idle Evolution: Protokoll' }); return; } catch { /* abgebrochen: herunterladen */ }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

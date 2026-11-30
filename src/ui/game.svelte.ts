// Verbindung zwischen Spielkern und Oberfläche: Spielschleife, Speichern, Meldungen.
import { newGame, type GameState } from '../core/state';
import { tick, type GameEvent } from '../core/tick';
import { simulateOffline, type OfflineReport } from '../core/offline';
import { load, save, serialize, fromJSON, clearSave } from '../core/save';

export type Tab = 'zelle' | 'stoffwechsel' | 'kampf' | 'generation' | 'optionen';

function boot(): { s: GameState; report: OfflineReport | null } {
  const s = load() ?? newGame();
  const away = (Date.now() - s.lastSaved) / 1000;
  const report = simulateOffline(s, away);
  if (!report) tick(s, 0.01); // Live-Werte füllen
  return { s, report };
}

const start = boot();

export const store = $state({
  s: start.s,
  tab: 'zelle' as Tab,
  offline: start.report as OfflineReport | null,
  toasts: [] as { id: number; text: string; kind: 'good' | 'bad' | 'info' }[],
});

let toastId = 0;
export function toast(text: string, kind: 'good' | 'bad' | 'info' = 'info') {
  const id = ++toastId;
  store.toasts.push({ id, text, kind });
  if (store.toasts.length > 3) store.toasts.shift();
  setTimeout(() => {
    const i = store.toasts.findIndex((t) => t.id === id);
    if (i >= 0) store.toasts.splice(i, 1);
  }, 3200);
}

function handle(events: GameEvent[]) {
  for (const e of events) {
    if (e.type === 'unlock') toast(e.text, 'info');
    else if (e.type === 'win' && (e.firstTime || e.wave % 5 === 0)) toast(`Welle ${e.wave} besiegt: ${e.name}`, 'good');
    else if (e.type === 'loss' && store.tab === 'kampf') toast(`Niederlage gegen Welle ${e.wave}`, 'bad');
  }
}

const STEP = 0.1;
let last = Date.now();
let acc = 0;
let running = false;

/** Längere Pause (Hintergrund): auf einer Kopie nachrechnen, dann übernehmen. */
function catchUp(sec: number) {
  const raw = fromJSON(serialize(store.s));
  raw.lastSaved = Date.now() - sec * 1000;
  const report = simulateOffline(raw, sec);
  store.s = raw;
  if (report && sec > 60) store.offline = report;
}

function frame() {
  if (!running) return;
  const now = Date.now();
  const dt = (now - last) / 1000;
  last = now;
  if (dt > 10) {
    catchUp(dt);
    acc = 0;
  } else {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 50) {
      handle(tick(store.s, STEP));
      acc -= STEP;
      n++;
    }
  }
  requestAnimationFrame(frame);
}

export function startLoop() {
  if (running) return;
  running = true;
  last = Date.now();
  requestAnimationFrame(frame);
  setInterval(() => save(store.s), 10_000);
  const persist = () => save(store.s);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') persist();
  });
  window.addEventListener('pagehide', persist);
  navigator.storage?.persist?.().catch(() => {});
}

export function saveNow() {
  save(store.s);
}

export function replaceState(s: GameState) {
  store.s = s;
  tick(store.s, 0.01);
  save(store.s);
}

export function hardReset() {
  clearSave();
  store.s = newGame();
  tick(store.s, 0.01);
  save(store.s);
  store.tab = 'zelle';
}

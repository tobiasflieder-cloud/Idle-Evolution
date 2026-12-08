// Verbindung zwischen Spielkern und Oberfläche: Spielschleife, Speichern, Meldungen.
import { newGame, type GameState } from '../core/state';
import { tick, type GameEvent } from '../core/tick';
import { simulateOffline, type OfflineReport } from '../core/offline';
import { load, save, serialize, fromJSON, clearSave } from '../core/save';
import { sfx, unlockAudio, pauseAudio } from './sound';
import { ASGARD, ALPHA } from '../core/data';
import { setActionHook, autoBuy } from '../core/actions';
import { log, flush as flushLog, snapshot, startLog } from './log';

export type Tab = 'zelle' | 'stoffwechsel' | 'kampf' | 'generation' | 'optionen';

function boot(): { s: GameState; report: OfflineReport | null } {
  startLog();
  const s = load() ?? newGame();
  const away = (Date.now() - s.lastSaved) / 1000;
  log('open', { away: Math.round(away), gen: s.prestige.generation, stage: s.prestige.stage ?? 1 });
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
  /** Ressourcen, die in der Leiste gerade aufleuchten */
  flash: [] as string[],
  /** Kurzer Effekt in der Zellansicht (Spezialisierung, großer Meilenstein) */
  cellFx: null as { id: string; kind: 'spec' | 'milestone'; n: number } | null,
  /** Element, zu dem nach einem Tab-Wechsel gesprungen wird (Tor-Hinweise, Feedback 65) */
  focus: null as string | null,
  /** Zellreiter: Strukturen oder alle Upgrades (Feedback 115) und Filter der Upgrades (Feedback 131) */
  cellView: 'struct' as 'struct' | 'up',
  upFilter: 'alle' as 'alle' | 'eff' | 'eco' | 'special',
  /** Unter-Reiter im Stoffwechsel */
  metaTab: 'energie' as 'energie' | 'verdauung' | 'aufbau',
  /** Nach dem Generationswechsel zum Stammbaum springen (Feedback 63) */
  showTree: false,
  /** Endboss-Welle erreicht (auch wenn der Schwarm sofort wieder zurückfällt) */
  asgardReached: false,
  /** Finale der Stufe 2 erreicht */
  alphaReached: false,
  /** Großes Ereignis: Evolution zum Proto-Eukaryoten läuft gerade */
  evolving: false,
  /** Ereignis: Endosymbiose (Gen Mitochondrium gekauft) */
  endosymbiosis: false,
});

/** Zu einem Reiter wechseln und dort ein Element hervorheben */
export function jumpTo(tab: Tab, focus: string) {
  if (tab === 'stoffwechsel') store.metaTab = focus.startsWith('enz-') ? 'verdauung' : focus.startsWith('meta-') ? 'aufbau' : store.metaTab;
  if (focus.startsWith('struct-')) store.cellView = 'struct';
  if (focus.startsWith('up-')) { store.cellView = 'up'; store.upFilter = 'alle'; }
  if (focus === 'energy') store.metaTab = 'energie';
  store.tab = tab;
  store.focus = focus;
}

let fxN = 0;
export function cellFx(id: string, kind: 'spec' | 'milestone') {
  store.cellFx = { id, kind, n: ++fxN };
}

/** Ressource in der Leiste kurz aufleuchten lassen (Feedback 45) */
export function flashRes(...ids: string[]) {
  store.flash = [...new Set([...store.flash, ...ids])];
  setTimeout(() => (store.flash = store.flash.filter((x) => !ids.includes(x))), 2500);
}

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
    if (e.type === 'bossWait') { log('bossWait', { wave: e.wave }); if (store.tab !== 'kampf') toast('Ein Boss wartet im Kampf-Tab: Du entscheidest, wann es losgeht.', 'info'); }
    if (e.type === 'loss' || (e.type === 'win' && e.firstTime)) log(e.type, { wave: e.wave });
    if ((e.type === 'loss' || e.type === 'win') && e.wave === ASGARD.wave && (store.s.prestige.stage ?? 1) === 1) store.asgardReached = true;
    if ((e.type === 'loss' || e.type === 'win') && e.wave === ALPHA.wave && store.s.prestige.stage === 2) store.alphaReached = true;
    if (e.type === 'unlock') toast(e.text, 'info');
    else if (e.type === 'loss' && store.tab === 'kampf') { toast(`Niederlage gegen Welle ${e.wave}`, 'bad'); sfx('loss'); }
    else if (e.type === 'win' && store.tab === 'kampf') sfx('win');
  }
}

const STEP = 0.1;
let last = Date.now();
let acc = 0;
let running = false;

/** Längere Pause (Hintergrund): auf einer Kopie nachrechnen, dann übernehmen. */
function catchUp(sec: number) {
  log('open', { away: Math.round(sec), gen: store.s.prestige.generation, stage: store.s.prestige.stage ?? 1 });
  const raw = fromJSON(serialize(store.s));
  raw.lastSaved = Date.now() - sec * 1000;
  const report = simulateOffline(raw, sec);
  store.s = raw;
  if (report && sec > 60) store.offline = report;
}

/**
 * Spielschleife (Feedback 83): statt jedes Bildschirmbild (60–120 Hz) nur 5-mal pro Sekunde
 * (im Energiesparmodus 2-mal). Die Logik rechnet weiter in festen 0,1-s-Schritten, die Anzeige
 * aktualisiert sich nur bei diesen Takten. Animationen laufen unabhängig davon per CSS.
 */
function frame() {
  if (!running) return;
  // Im Hintergrund nichts tun; beim Zurückkommen wird die Pause nachgerechnet
  if (document.visibilityState === 'hidden') return;
  const now = Date.now();
  const dt = (now - last) / 1000;
  last = now;
  if (dt > 10) {
    catchUp(dt);
    acc = 0;
  } else {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 100) {
      handle(tick(store.s, STEP));
      autoBuy(store.s, STEP);
      acc -= STEP;
      n++;
    }
  }
}

let loopTimer: ReturnType<typeof setInterval> | undefined;
/** Takt der Anzeige neu setzen (z. B. wenn der Energiesparmodus umgeschaltet wird) */
export function setLoopRate(saver: boolean) {
  if (!running) return;
  clearInterval(loopTimer);
  loopTimer = setInterval(frame, saver ? 500 : 200);
}

export function startLoop() {
  if (running) return;
  running = true;
  last = Date.now();
  loopTimer = setInterval(frame, store.s.settings.energySaver ? 500 : 200);
  setInterval(() => save(store.s), 10_000);
  // Protokoll: alle Spieleraktionen aus dem Kern, etwa minütlich ein Schnappschuss, alle 30 s sichern
  setActionHook((e) => log('act', { ...e }));
  snapshot(store.s);
  setInterval(() => { if (document.visibilityState !== 'hidden') snapshot(store.s); }, 60_000);
  setInterval(flushLog, 30_000);
  const persist = () => { save(store.s); flushLog(); };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { snapshot(store.s); log('close'); persist(); }
    pauseAudio(document.visibilityState === 'hidden');
  });
  // Ton erst nach der ersten Berührung (Vorgabe der Handy-Browser)
  const unlock = () => unlockAudio();
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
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

// Verbindung zwischen Spielkern und Oberfläche: Spielschleife, Speichern, Meldungen.
import { newGame, animModeOf, type GameState } from '../core/state';
import { newHabitats, tick, type GameEvent } from '../core/tick';
import { fmtArea } from '../core/num';
import { simulateOffline, type OfflineReport } from '../core/offline';
import { load, save, serialize, fromJSON, clearSave, brokenSaves, type BrokenSave } from '../core/save';
import { sfx, unlockAudio, pauseAudio } from './sound';
import { ASGARD, ALPHA, WIMPER, MIMI, MYXO, CAVEATUM, HABITATS, SYMBIONTS } from '../core/data';
import { symbiontOpen } from '../core/symbionts';
import { setActionHook, autoBuy, structDef, specialPathsActive } from '../core/actions';
import type { StructureId } from '../core/data';
import { log, flush as flushLog, snapshot, startLog, dropOldestDay, SNAP_EVERY_MS } from './log';
import { VERSION } from './version';

import { normTab, flowNodeFor, type Tab, type EvoTab, type FlowNode } from './nav';
import type { Pending } from '../core/confirm';
export type { Tab, EvoTab };

function boot(): { s: GameState; report: OfflineReport | null; first: GameEvent[]; failed: boolean } {
  startLog();
  const loaded = load(dropOldestDay);
  const s = loaded.s ?? newGame();
  const away = (Date.now() - s.lastSaved) / 1000;
  log('open', { away: Math.round(away), gen: s.prestige.generation, stage: s.prestige.stage ?? 1 });
  const report = simulateOffline(s, away);
  const first = report ? [] : tick(s, 0.01); // Live-Werte füllen
  logCycles(report, s);
  for (const e of first) if (e.type === 'cycle') log('cycle', { n: e.n, gen: s.prestige.generation });
  return { s, report, first, failed: loaded.failed };
}

/** Punkt 194: offline abgeschlossene Replikationszyklen ins Protokoll */
function logCycles(report: OfflineReport | null, s: GameState) {
  for (const n of report?.cycles ?? []) log('cycle', { n, gen: s.prestige.generation, offline: true });
}

const start = boot();

export const store = $state({
  s: start.s,
  tab: 'zelle' as Tab,
  /** Unterteilung im Reiter Evolution (Feedback 180) */
  evoTab: 'generation' as EvoTab,
  offline: start.report as OfflineReport | null,
  toasts: [] as { id: number; text: string; kind: 'good' | 'bad' | 'info' }[],
  /** Ressourcen, die in der Leiste gerade aufleuchten */
  flash: [] as string[],
  /** Kurzer Effekt in der Zellansicht (Spezialisierung, großer Meilenstein) */
  cellFx: null as { id: string; kind: 'spec' | 'milestone'; n: number } | null,
  /** Element, zu dem nach einem Tab-Wechsel gesprungen wird (Tor-Hinweise, Feedback 65) */
  focus: null as string | null,
  /** Zellreiter: Strukturen oder alle Upgrades (Feedback 115) und Filter der Upgrades (Feedback 131) */
  cellView: 'struct' as 'struct' | 'typen' | 'up',
  upFilter: 'eff' as 'alle' | 'eff' | 'eco' | 'special',
  /** Stoffwechsel: geöffnetes Glied des Flussbilds (null = Engpass bzw. Energie, Feedback 179) */
  metaOpen: null as FlowNode | null,
  /** Nach dem Generationswechsel zum Stammbaum springen (Feedback 63) */
  showTree: false,
  /** Endboss-Welle erreicht (auch wenn der Schwarm sofort wieder zurückfällt) */
  asgardReached: false,
  /** Finale der Stufe 2 erreicht */
  alphaReached: false,
  /** Stufe 3: Zwischenboss und Finale erreicht */
  wimperReached: false,
  mimiReached: false,
  myxoReached: false,
  caveatumReached: false,
  /** Punkt 194: Replikationszyklus abgeschlossen, Reiter Evolution noch nicht angesehen (Abzeichen) */
  cycleNew: (start.report?.cycles.length ?? 0) > 0 || start.first.some((e) => e.type === 'cycle'),
  /** Großes Ereignis: Evolution zum Proto-Eukaryoten läuft gerade */
  evolving: false,
  /** Ereignis: Endosymbiose (Gen Mitochondrium gekauft) */
  endosymbiosis: false,
  /** Punkt 274c: Willkommens-Bildschirm der Stufe (Eukaryot, Zellverbund) von Hand geöffnet */
  eukWelcome: false,
  /** Punkt 217: vorgemerkter DNA-Kauf (wartet auf „Bestätigen“) */
  dnaPend: { key: null } as Pending,
  /** Punkt 251: unlesbare Spielstände, die aufgehoben wurden, und die Meldung dazu beim Start */
  broken: brokenSaves() as BrokenSave[],
  brokenAlert: start.failed,
  /** Punkt 253: Speichern klappt gerade nicht, und die Meldung dazu */
  saveFail: false,
  saveAlert: false,
});

/** Zahnrad (Feedback 180): Optionen öffnen; nochmals antippen führt zurück zum vorigen Reiter */
let beforeOptions: Tab = 'zelle';
export function openOptions() { openSheet('optionen'); }
/** Punkt 215: Auto-Knopf unter dem Zahnrad öffnet das Menü „Automatisierung“, gleiches Verhalten */
export function openAuto() { openSheet('auto'); }
function openSheet(t: 'optionen' | 'auto') {
  if (store.tab === t) { store.tab = beforeOptions; return; }
  if (store.tab !== 'optionen' && store.tab !== 'auto') beforeOptions = store.tab;
  store.tab = t;
}
/** Menü schließen (Zurück) */
export function closeSheet() { if (store.tab === 'optionen' || store.tab === 'auto') store.tab = beforeOptions; }

/** Zu einem Reiter wechseln und dort ein Element hervorheben */
export function jumpTo(tabId: Tab | 'synthese' | 'generation', focus: string) {
  const { tab, evo } = normTab(tabId, focus);
  if (evo) store.evoTab = evo;
  if (tab === 'stoffwechsel') store.metaOpen = flowNodeFor(focus) ?? store.metaOpen;
  if (focus.startsWith('struct-')) store.cellView = 'struct';
  if (focus.startsWith('cell-')) store.cellView = 'typen';
  if (focus.startsWith('up-')) { store.cellView = 'up'; keepFilterFor(focus.slice(3) as StructureId); }
  store.tab = tab;
  store.focus = focus;
}

/**
 * Sprung zu einer Struktur im Upgrades-Reiter: der gewählte Filter bleibt (Feedback 139). Nur wenn die Struktur
 * darin gar nicht vorkommt (z. B. keine Sparsamkeit), wird auf „Alle“ gestellt, damit sie sichtbar ist.
 */
export function keepFilterFor(id: StructureId) {
  const f = store.upFilter;
  if (f === 'alle') return;
  const d = structDef(store.s, id);
  const has = f === 'special' ? !!d.spec || (!!d.special && specialPathsActive(store.s)) : !!d[f];
  if (!has) store.upFilter = 'alle';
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
    if ((e.type === 'loss' || e.type === 'win') && e.wave === WIMPER.wave && store.s.prestige.stage === 3) store.wimperReached = true;
    if ((e.type === 'loss' || e.type === 'win') && e.wave === MIMI.wave && store.s.prestige.stage === 3) store.mimiReached = true;
    if ((e.type === 'loss' || e.type === 'win') && e.wave === MYXO.wave && store.s.prestige.stage === 4) store.myxoReached = true;
    if ((e.type === 'loss' || e.type === 'win') && e.wave === CAVEATUM.wave && store.s.prestige.stage === 4) store.caveatumReached = true;
    if (e.type === 'o2Event') { toast('Sauerstoffkatastrophe: Cyanobakterien reichern die Umgebung mit O₂ an. Die Mitochondrien veratmen dauerhaft mehr Zucker!', 'good'); sfx('milestone'); }
    // Punkt 274e: Boss besiegt, der sich als Endosymbiont eignet
    if (e.type === 'win' && e.firstTime && store.s.prestige.stage === 3 && store.tab !== 'kampf' && SYMBIONTS.some((x) => x.wave === e.wave && symbiontOpen(store.s, x.id))) toast('Im Kampf wartet ein Endosymbiont: jetzt aufnehmen!', 'good');
    if (e.type === 'fruit') { toast(`Fruchtkörper fertig: +${fmtArea(e.area)} Reichweite`, 'good'); sfx('milestone'); }
    // Beim ersten Mal kommt das Fenster „Neuer Lebensraum“
    if (e.type === 'habitat' && newHabitats(store.s).length === 0) toast(`Lebensraum erreicht: ${HABITATS[e.n].name} (${HABITATS[e.n].text})`, 'good');
    if (e.type === 'synth' && store.tab !== 'labor') toast('Labor: Ein Auftrag ist fertig, ein Platz ist frei.', 'good');
    if (e.type === 'cycle') {
      log('cycle', { n: e.n, gen: store.s.prestige.generation });
      if (store.tab !== 'evolution') store.cycleNew = true;
    }
    if (e.type === 'unlock') toast(e.text, 'info');
    else if (e.type === 'loss' && store.tab === 'kampf') { toast(`Niederlage gegen Welle ${e.wave}`, 'bad'); sfx('loss'); }
    else if (e.type === 'win' && store.tab === 'kampf') sfx('win');
  }
}

const STEP = 0.1;
let last = Date.now();
let acc = 0;
let running = false;
let lastSnap = Date.now();

/** Längere Pause (Hintergrund): auf einer Kopie nachrechnen, dann übernehmen. */
function catchUp(sec: number) {
  log('open', { away: Math.round(sec), gen: store.s.prestige.generation, stage: store.s.prestige.stage ?? 1 });
  const raw = fromJSON(serialize(store.s));
  raw.lastSaved = Date.now() - sec * 1000;
  const report = simulateOffline(raw, sec);
  logCycles(report, raw);
  if (report?.cycles.length && store.tab !== 'evolution') store.cycleNew = true;
  store.s = raw;
  if (report && sec > 60) store.offline = report;
  snapshot(store.s);
  lastSnap = Date.now();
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
  // Schnappschuss alle 5 Minuten aus der Spielschleife (Feedback 144): läuft nur, solange das Spiel sichtbar ist
  if (now - lastSnap >= SNAP_EVERY_MS) { snapshot(store.s); lastSnap = now; }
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
  setInterval(saveNow, 10_000);
  // Protokoll: alle Spieleraktionen aus dem Kern, Schnappschüsse aus der Spielschleife (alle 5 min), alle 30 s sichern
  setActionHook((e) => log('act', { ...e }));
  snapshot(store.s);
  lastSnap = Date.now();
  setInterval(flushLog, 30_000);
  const persist = () => { saveNow(); flushLog(); };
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

/**
 * Speichern mit dem Zeitpunkt, bis zu dem gerechnet ist (`last`), nicht mit „jetzt“ (Punkt 252): Im Hintergrund ruht
 * das Spiel, diese Zeit muss beim nächsten Öffnen als Offline-Zeit zählen. Meldet einmal, wenn es nicht klappt.
 */
export function saveNow(): boolean {
  const ok = save(store.s, last, dropOldestDay);
  if (!ok && !store.saveFail) store.saveAlert = true;
  store.saveFail = !ok;
  // Kopie eines unlesbaren Stands kann erst jetzt gelungen sein
  if (ok && start.failed && !store.broken.length) store.broken = brokenSaves();
  return ok;
}

/** Merker der Oberfläche, die zum bisherigen Spielstand gehören, zurücksetzen (Punkt 258) */
function resetUi() {
  Object.assign(store, {
    offline: null, asgardReached: false, alphaReached: false, wimperReached: false, mimiReached: false, myxoReached: false, caveatumReached: false, cycleNew: false,
    evolving: false, endosymbiosis: false, showTree: false, focus: null, metaOpen: null, cellFx: null,
    evoTab: 'generation', cellView: 'struct', upFilter: 'eff',
  });
  store.dnaPend.key = null;
  last = Date.now();
  acc = 0;
}

export function replaceState(s: GameState) {
  store.s = s;
  resetUi();
  tick(store.s, 0.01);
  saveNow();
}

export function hardReset() {
  clearSave();
  store.s = newGame();
  // Ein neues Spiel ist kein Update: „Was ist neu“ nicht zeigen
  store.s.settings.lastSeenVersion = VERSION;
  resetUi();
  tick(store.s, 0.01);
  saveNow();
  store.tab = 'zelle';
}

/**
 * Bewegung in der Zellansicht (Feedback 166): Einstellung „Animationen“, dazu Energiesparmodus (= aus)
 * und „Bewegung reduzieren“ des Geräts (an → reduziert).
 */
export function animMode(): 'an' | 'reduziert' | 'aus' {
  return animModeOf(store.s.settings, prefersLessMotion());
}
/** Gerät wünscht weniger Bewegung (prefers-reduced-motion) */
export function prefersLessMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

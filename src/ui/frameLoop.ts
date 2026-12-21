// v0.59.0 (Punkt 242): gemeinsame Bildschleife der lebendigen Zelle. Höchstens rund 30 Bilder pro Sekunde,
// Pause, wenn das Element nicht sichtbar ist (anderer Reiter, weggescrollt) oder die App im Hintergrund läuft,
// und kein Lauf bei Animationen „aus“. t ist die Bewegungszeit in Sekunden (bei „reduziert“ halb so schnell).
import { animMode } from './game.svelte';

export type Mode = 'an' | 'reduziert';
export interface Frame { t: number; dt: number; mode: Mode }

const STEP = 1000 / 30;

/**
 * Startet die Schleife für `el`. `draw` wird je Bild aufgerufen, `onOff` beim Wechsel auf „aus“ (Bild leeren
 * bzw. Ausgangslage herstellen). Gibt eine Aufräumfunktion zurück.
 */
export function frameLoop(el: Element, draw: (f: Frame) => void, onOff?: () => void): () => void {
  let raf = 0;
  let visible = true;
  let last = 0;
  let drawn = 0;
  let t = Math.random() * 100;
  let mode: Mode | 'aus' = animMode();
  let check = 0;

  // Ruht auch, solange ein Fenster über der App liegt (wie die übrigen Zell-Animationen, app.css „modal-open“)
  const canRun = () => visible && document.visibilityState === 'visible' && mode !== 'aus' && !document.documentElement.classList.contains('modal-open');
  function frame(now: number) {
    raf = 0;
    if (!canRun()) return;
    raf = requestAnimationFrame(frame);
    if (now - drawn < STEP - 2) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    drawn = now;
    check += dt;
    if (check > 0.5) {
      check = 0;
      const m = animMode();
      if (m !== mode) { mode = m; if (m === 'aus') { stop(); onOff?.(); return; } }
    }
    t += dt * (mode === 'reduziert' ? 0.5 : 1);
    draw({ t, dt, mode: mode as Mode });
  }
  function start() {
    mode = animMode();
    if (raf || !canRun()) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) start(); else stop(); }) : null;
  io?.observe(el);
  const onVis = () => (document.visibilityState === 'visible' ? start() : stop());
  document.addEventListener('visibilitychange', onVis);
  // Einstellung kann sich ändern, während die Zelle offen ist
  const poll = setInterval(() => {
    if (raf) return;
    if (document.documentElement.classList.contains('modal-open')) return;
    const was = mode;
    mode = animMode();
    if (mode === 'aus' && was !== 'aus') onOff?.();
    start();
  }, 1000);
  if (mode === 'aus') onOff?.();
  start();
  return () => { stop(); io?.disconnect(); clearInterval(poll); document.removeEventListener('visibilitychange', onVis); };
}

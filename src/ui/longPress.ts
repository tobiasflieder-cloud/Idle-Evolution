// Tippen und langer Druck auf demselben Element (450 ms). Bewegen (Scrollen) bricht ab, nach langem Druck folgt kein Tipp.
import type { Action } from 'svelte/action';

export const LONG_MS = 450;
export function longPress(onlong: () => void, ontap: () => void): Action<HTMLElement> {
  return (el) => {
    let timer: ReturnType<typeof setTimeout> | undefined, held = false, x = 0, y = 0;
    const stop = () => clearTimeout(timer);
    const on: Record<string, (e: Event) => void> = {
      pointerdown: (e) => { const p = e as PointerEvent; held = false; x = p.clientX; y = p.clientY; stop(); timer = setTimeout(() => { held = true; onlong(); }, LONG_MS); },
      pointermove: (e) => { const p = e as PointerEvent; if (Math.abs(p.clientX - x) + Math.abs(p.clientY - y) > 12) stop(); },
      pointerup: stop, pointercancel: stop, pointerleave: stop,
      contextmenu: (e) => e.preventDefault(),
      click: () => { stop(); if (held) { held = false; return; } ontap(); },
    };
    for (const k in on) el.addEventListener(k, on[k]);
    return { destroy: () => { stop(); for (const k in on) el.removeEventListener(k, on[k]); } };
  };
}

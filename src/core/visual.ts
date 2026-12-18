// Aussehen der Zellbestandteile über die Darstellungsgrenze hinaus (Feedback 48).
// Bis zur Höchstzahl N kommt pro Kauf ein Element dazu. Danach werden die vorhandenen Elemente
// reihum verstärkt: normal → dicker → länger, dann je Farbstufe vier Schritte
// (kurz/dünn → dick → dick und lang → pulsierend). Ab den Farbstufen gibt es nur alle
// `every` Käufe eine Änderung (Plasmide/Nukleoid: bei jedem Kauf). Nach 1000 neue Form, Farben von vorn.

/** Rang-Farben wie Gürtel bzw. Seltenheitsstufen: weiß → gelb → blau → orange → lila → grün */
export const RANK_COLORS = 6;

export interface Look {
  /** Stufe: 0 normal, 1 dicker, 2 länger, ab 3 Farbstufen */
  stage: number;
  /** Dicke (Faktor) */
  w: number;
  /** Länge bzw. Größe (Faktor) */
  len: number;
  /** Farbstufe 0..5, -1 = Grundfarbe */
  color: number;
  pulse: boolean;
  /** Form (0 normal, ab 1000 Käufen 1, 2, …) */
  form: number;
}

export function lookFor(stage: number, form = 0): Look {
  if (stage <= 0) return { stage, w: 1, len: 1, color: -1, pulse: false, form };
  if (stage === 1) return { stage, w: 1.6, len: 1, color: -1, pulse: false, form };
  if (stage === 2) return { stage, w: 1.6, len: 1.35, color: -1, pulse: false, form };
  const c = Math.floor((stage - 3) / 4);
  const k = (stage - 3) % 4;
  const w = k === 0 ? 0.85 : 1.8;
  const len = k >= 2 ? 1.4 : k === 0 ? 0.9 : 1;
  return { stage, w, len, color: c % RANK_COLORS, pulse: k === 3, form };
}

/**
 * Aussehen aller sichtbaren Elemente bei `count` gekauften Stück.
 * @param slots Höchstzahl sichtbarer Elemente
 * @param every ab den Farbstufen nur alle `every` Käufe eine Änderung
 */
export function looks(count: number, slots: number, every = 5): Look[] {
  if (count <= 0) return [];
  const form = Math.floor(count / 1000);
  let n = count % 1000;
  if (form > 0) n += 3 * slots; // neue Form: direkt mit den Farbstufen weiter
  const shown = Math.min(slots, Math.max(n, form > 0 ? slots : 0));
  const extra = n - slots;
  const out: Look[] = [];
  let base = 0;
  let partial = 0;
  if (extra > 0 && extra < 2 * slots) {
    base = Math.floor(extra / slots);
    partial = extra % slots;
  } else if (extra >= 2 * slots) {
    const e = Math.floor((extra - 2 * slots) / every);
    base = 2 + Math.floor(e / slots);
    partial = e % slots;
  }
  for (let i = 0; i < shown; i++) out.push(lookFor(base + (i < partial ? 1 : 0), form));
  return out;
}

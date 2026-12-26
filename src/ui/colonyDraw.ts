// v0.69.0: Zellansicht der Stufe 4 (Zellverbund). Statt einer Zelle ein kleiner Verbund aus amöboiden Zellen, die sich
// berühren: in der Mitte die Kernzellen, darum die Zelltypen in ihrer Farbe. Gezeichnet in denselben Weltkoordinaten
// wie `cellDraw.ts` (370 × 190). Alle Lagen sind fest, damit nichts springt.
import type { CellTypeId } from '../core/data';
import type { ColonyScene } from '../core/cellScene';

const TAU = Math.PI * 2;
export type ColonyHit = (x: number, y: number, r: number, name: string) => void;
type Kind = 'kern' | CellTypeId;
/** Farbe und Name je Zelltyp (wie die Ressource, die er liefert) */
export const COLONY_COLOR: Record<Kind, string> = {
  kern: '245,150,105', fress: '94,240,143', energie: '255,196,60', speicher: '196,226,80', signal: '40,220,205', wander: '235,212,165', schutz: '255,107,139',
};
const NAME: Record<Kind, string> = {
  kern: 'Kernzelle (Zentralverbund)', fress: 'Fresszelle', energie: 'Energiezelle (viele Mitochondrien)', speicher: 'Speicherzelle (Lipidtröpfchen)', signal: 'Signalzelle (Taktgeber für cAMP)', wander: 'Wanderzelle (kriecht als Teil der Schnecke)', schutz: 'Schutzzelle',
};
const KERN = 3;
const h = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Reihenfolge von innen nach außen: Kernzellen, dann die Typen reihum */
export function colonyOrder(n: ColonyScene['n']): Kind[] {
  const out: Kind[] = Array.from({ length: KERN }, () => 'kern');
  const ids = Object.keys(n) as CellTypeId[];
  const max = Math.max(0, ...ids.map((id) => n[id]));
  for (let k = 0; k < max; k++) for (const id of ids) if (n[id] > k) out.push(id);
  return out;
}

export interface ColonyOpts { t: number; few: boolean; flash: number; ring: number; starved: boolean }

export function drawColony(g: CanvasRenderingContext2D, sc: ColonyScene, c: { x: number; y: number }, w: number, hgt: number, o: ColonyOpts, A: (rgb: string, a: number) => string, hit: ColonyHit): void {
  const order = colonyOrder(sc.n);
  const N = order.length;
  const t = o.t;
  // Sonnenblumen-Muster, breiter als hoch; Abstand so, dass der Verbund das Bild füllt und die Zellen sich berühren
  const R = Math.sqrt(N + 0.5);
  const gap = Math.min(24, (hgt * 0.43) / (R + 0.35));
  const wide = Math.min(1.6, (w * 0.42) / (gap * (R + 0.6)));
  const cells = order.map((kind, i) => {
    const r = N === KERN ? 0.72 : Math.sqrt(i + 0.35), a = N === KERN ? (i / KERN) * TAU + 0.5 : i * 2.39996;
    return {
      kind, i,
      x: c.x + Math.cos(a) * r * gap * wide + Math.sin(t * 0.21 + i * 2.1) * 1.2,
      y: c.y + Math.sin(a) * r * gap + Math.cos(t * 0.17 + i * 1.3) * 1.2,
      rad: gap * (kind === 'kern' ? 1.08 : 0.92 + 0.16 * h(i, 1)),
    };
  });
  /** amöboider Umriss einer Zelle */
  const blob = (q: (typeof cells)[number], k: number) => {
    g.beginPath();
    const M = 28;
    const pt = (j: number) => {
      const th = (j / M) * TAU, s = q.i * 1.7;
      const f = q.rad * k * (0.98 + 0.07 * Math.sin(2 * th + s + t * 0.23) + 0.06 * Math.sin(3 * th - s - t * 0.31) + 0.03 * Math.sin(5 * th + s * 2 + t * 0.5));
      return { x: q.x + Math.cos(th) * f * (1 + (wide - 1) * 0.55), y: q.y + Math.sin(th) * f };
    };
    for (let j = 0; j < M; j++) {
      const a = pt(j), b = pt((j + 1) % M), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (j === 0) g.moveTo(mx, my); else g.quadraticCurveTo(a.x, a.y, mx, my);
    }
    const a = pt(0), b = pt(1);
    g.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    g.closePath();
  };
  // außen nach innen zeichnen, damit die Kernzellen vorn liegen
  for (const q of [...cells].reverse()) {
    const col = COLONY_COLOR[q.kind];
    blob(q, 1);
    // deckender dunkler Grund, damit sich überlappende Zellen als einzelne Zellen lesen lassen
    g.fillStyle = A('22,16,24', 0.92); g.fill();
    const ig = g.createRadialGradient(q.x - q.rad * 0.2, q.y - q.rad * 0.25, q.rad * 0.1, q.x, q.y, q.rad * 1.2);
    ig.addColorStop(0, A(col, 0.34)); ig.addColorStop(1, A(col, 0.1));
    g.fillStyle = ig; g.fill();
    g.save(); g.clip();
    const u = q.rad;
    if (q.kind === 'energie') {
      for (let j = 0; j < 5; j++) {
        const a = j * 1.26 + q.i + t * 0.05, x = q.x + Math.cos(a) * u * 0.62, y = q.y + Math.sin(a) * u * 0.58;
        g.save(); g.translate(x, y); g.rotate(a + 1.2);
        g.fillStyle = A('255,140,50', 0.55); g.strokeStyle = A('255,205,120', 0.9); g.lineWidth = u * 0.045;
        g.beginPath(); g.ellipse(0, 0, u * 0.26, u * 0.12, 0, 0, TAU); g.fill(); g.stroke(); g.restore();
      }
    } else if (q.kind === 'speicher') {
      for (let j = 0; j < 5; j++) {
        const a = j * 1.3 + q.i * 0.7, rr = u * (0.13 + 0.09 * h(q.i, j));
        const x = q.x + Math.cos(a) * u * 0.55, y = q.y + Math.sin(a) * u * 0.55 + Math.sin(t * 0.3 + j) * 0.5;
        g.fillStyle = A('225,240,130', 0.75); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
        g.fillStyle = A('255,255,235', 0.8); g.beginPath(); g.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.28, 0, TAU); g.fill();
      }
    } else if (q.kind === 'fress') {
      // Nahrungsvakuolen mit verschlungenen Bakterien
      for (let j = 0; j < 3; j++) {
        const a = j * 2.1 + q.i + t * 0.07, x = q.x + Math.cos(a) * u * 0.55, y = q.y + Math.sin(a) * u * 0.52;
        g.strokeStyle = A(col, 0.7); g.lineWidth = u * 0.05; g.beginPath(); g.arc(x, y, u * 0.22, 0, TAU); g.stroke();
        g.strokeStyle = A('190,255,210', 0.95); g.lineWidth = u * 0.11; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - u * 0.08, y - u * 0.04); g.lineTo(x + u * 0.08, y + u * 0.04); g.stroke();
      }
    } else if (q.kind === 'signal') {
      for (let j = 0; j < 9; j++) {
        const f = (t * 0.35 + j / 9 + h(q.i, 3)) % 1, a = j * 0.7 + q.i;
        g.fillStyle = A('190,255,245', 0.9 * (1 - f)); g.beginPath(); g.arc(q.x + Math.cos(a) * u * f, q.y + Math.sin(a) * u * f, u * 0.05, 0, TAU); g.fill();
      }
    } else if (q.kind === 'wander') {
      // Aktin im Scheinfüßchen: alle Wanderzellen strecken sich in dieselbe Richtung (nach oben rechts, zum Licht)
      for (let j = 0; j < 7; j++) {
        const a = -0.75 + (j - 3) * 0.24, p = 0.72 + 0.14 * Math.sin(t * 0.9 + j + q.i);
        g.strokeStyle = A('255,215,160', 0.75); g.lineWidth = u * 0.05; g.lineCap = 'round';
        g.beginPath(); g.moveTo(q.x + Math.cos(a) * u * 0.42, q.y + Math.sin(a) * u * 0.42); g.lineTo(q.x + Math.cos(a) * u * (0.4 + p * 0.75), q.y + Math.sin(a) * u * (0.4 + p * 0.75)); g.stroke();
      }
    }
    // Zellkern mit Nukleolus
    const nr = u * (q.kind === 'kern' ? 0.36 : 0.27);
    g.fillStyle = A('200,90,190', 0.4); g.strokeStyle = A('255,150,225', 0.85); g.lineWidth = u * 0.045;
    g.beginPath(); g.arc(q.x, q.y, nr, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = A('255,190,235', 0.8); g.beginPath(); g.arc(q.x + nr * 0.25, q.y - nr * 0.2, nr * 0.28, 0, TAU); g.fill();
    if (q.kind === 'kern') {
      g.strokeStyle = A('255,180,130', 0.55); g.lineWidth = u * 0.05;
      for (const k of [1.35, 1.65]) { g.beginPath(); g.arc(q.x, q.y, nr * k, 1.9, 4.3); g.stroke(); }
      for (let j = 0; j < 2; j++) { const a = -0.5 + j * 1.2 + q.i; g.fillStyle = A('255,150,70', 0.6); g.beginPath(); g.ellipse(q.x + Math.cos(a) * u * 0.66, q.y + Math.sin(a) * u * 0.62, u * 0.2, u * 0.1, a + 1.3, 0, TAU); g.fill(); }
    }
    g.restore();
    // Membran: weicher Schein und scharfe Kante
    g.globalCompositeOperation = 'lighter';
    blob(q, 1); g.lineWidth = 3.4; g.strokeStyle = A(col, 0.16 + 0.3 * o.flash); g.stroke();
    g.lineWidth = 1.1; g.strokeStyle = A(col, o.starved ? 0.55 : 0.95); g.stroke();
    g.globalCompositeOperation = 'source-over';
  }
  for (const q of [...cells].reverse()) hit(q.x, q.y, q.rad * 0.85, NAME[q.kind]);
  // cAMP-Welle: läuft von einer Signalzelle durch den Verbund (mit dem Gen pdsA klarer und häufiger)
  const src = cells.find((q) => q.kind === 'signal');
  if (src && !o.few) {
    const T = sc.waves ? 5 : 8, f = (t % T) / T, r = 6 + f * w * 0.42;
    g.globalCompositeOperation = 'lighter';
    for (const [dr, a] of [[0, 0.5], [-7, 0.22]] as const) {
      if (r + dr <= 0) continue;
      g.strokeStyle = A(COLONY_COLOR.signal, a * (1 - f) * (sc.waves ? 1.3 : 0.8)); g.lineWidth = 2.2;
      g.beginPath(); g.ellipse(src.x, src.y, r + dr, (r + dr) * 0.75, 0, 0, TAU); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }
  // Fruchtkörper im Bau (v0.70.0): Der Stiel wächst aus der Mitte, oben schwillt der Sporenkopf an
  if (sc.fruit !== undefined) {
    const f = Math.max(0.04, Math.min(1, sc.fruit)), base = c.y + 14, top = base - 22 - hgt * 0.26 * f, sway = Math.sin(t * 0.4) * 3 * f;
    const head = 5 + 11 * f, tx = c.x + sway;
    const side = (d: number, wb: number, wt: number) => { g.moveTo(c.x + d * wb, base); g.quadraticCurveTo(c.x + d * wt + sway * 0.2, (base + top) / 2, tx + d * wt, top); };
    g.fillStyle = A('20,16,20', 0.6); g.beginPath(); g.ellipse(c.x, base + 1, 15, 5, 0, 0, TAU); g.fill();
    g.strokeStyle = A('30,24,20', 0.85); g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(c.x, base); g.quadraticCurveTo(c.x + sway * 0.2, (base + top) / 2, tx, top); g.stroke();
    g.strokeStyle = A('225,240,170', 0.95); g.lineWidth = 1.2; g.beginPath(); side(-1, 5.5, 2.6); side(1, 5.5, 2.6); g.stroke();
    // Stielzellen: leer und aufgebläht
    g.strokeStyle = A('225,240,170', 0.45); g.lineWidth = 0.8;
    for (let y = base - 5; y > top + head * 0.6; y -= 7) { const k = (base - y) / (base - top); g.beginPath(); g.ellipse(c.x + sway * k * k, y, 4.6 - 2 * k, 2.6, 0, 0, TAU); g.stroke(); }
    const hg = g.createRadialGradient(tx - head * 0.3, top - head * 0.4, head * 0.1, tx, top, head * 1.1);
    hg.addColorStop(0, A('250,250,190', 1)); hg.addColorStop(0.6, A('205,190,80', 0.98)); hg.addColorStop(1, A('130,105,40', 0.98));
    g.fillStyle = hg; g.beginPath(); g.ellipse(tx, top, head, head * 0.95, 0, 0, TAU); g.fill();
    g.strokeStyle = A('255,250,190', 0.9); g.lineWidth = 1.1; g.stroke();
    for (let j = 0; j < 16; j++) { const a = j * 2.4, r = head * 0.8 * Math.sqrt(j / 16); g.fillStyle = A('255,255,225', 0.55); g.beginPath(); g.ellipse(tx + Math.cos(a) * r, top + Math.sin(a) * r, 1.5, 0.9, a, 0, TAU); g.fill(); }
    hit(tx, top, head, 'Sporenkopf (etwa 80 % der Zellen)'); hit(c.x, (base + top) / 2, 7, 'Stiel (etwa 20 % der Zellen)');
  }
  if (o.ring > 0) {
    g.lineWidth = 3; g.strokeStyle = A('255,225,74', o.ring * 0.7);
    g.beginPath(); g.ellipse(c.x, c.y, gap * wide * (R + 0.7), gap * (R + 0.7), 0, 0, TAU); g.stroke();
  }
}

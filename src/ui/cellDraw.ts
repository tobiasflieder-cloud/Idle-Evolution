// v0.60.0 (Punkt 244): Zellansicht auf Canvas 2D nach der Vorlage `docs/prototyp-zelle.html` (Bakterium,
// Proto-Eukaryot, Eukaryot). Gezeichnet wird in Weltkoordinaten 370 × 190 (wie die frühere SVG-Grafik), damit
// Zoom und Bildausschnitt gleich bleiben. Kein Leucht-Effekt (Bloom); Farben „kräftig“ direkt in den Werten
// (`vivid`). Was zu sehen ist, kommt aus `cellScene` (Spielstand); Zufallslagen sind fest (gleicher Seed),
// damit Zoom und Zelle gleich aussehen und nichts springt.
import { vivid, type CellScene } from '../core/cellScene';
import type { Look } from '../core/visual';
import { drawColony } from './colonyDraw';

export const WORLD = { w: 370, h: 190 };
const TAU = Math.PI * 2;
type P = { x: number; y: number };

// ---------- Farben ----------
const tone = new Map<string, string>();
/** kräftige Farbe als „r,g,b“ (Wert gecacht) */
function V(rgb: string): string {
  let v = tone.get(rgb);
  if (!v) { const [r, g, b] = rgb.split(',').map(Number); v = vivid(r, g, b).join(','); tone.set(rgb, v); }
  return v;
}
const A = (rgb: string, a: number) => `rgba(${V(rgb)},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
/** Rang-Farben (weiß → gelb → blau → orange → lila → grün, wie `--rank-*`) */
const RANK = ['244,248,255', '255,225,74', '79,176,255', '255,154,61', '194,123,255', '94,240,143'];
/** Farbe einer Struktur: Grundfarbe der Vorlage; ab der zweiten Verstärkungs-Runde die Rang-Farbe */
const rankOr = (l: Look | undefined, base: string) => (l && l.color >= 1 ? RANK[l.color % RANK.length] : base);

// ---------- feste Zufallslagen ----------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rnd = rng(24442);
const R = (a: number, b: number) => a + rnd() * (b - a);
const PARTS = Array.from({ length: 240 }, () => ({ a: R(0, TAU), r: Math.sqrt(rnd()) * 0.9, s: R(0.02, 0.07), z: rnd(), h: rnd() }));
const DUST = Array.from({ length: 60 }, () => ({ x: R(0, WORLD.w), y: R(0, WORLD.h), z: rnd(), p: R(0, TAU) }));
const MITOS = [[0.42, 0.38], [0.55, -0.05], [0.2, 0.62], [-0.15, -0.62], [-0.5, 0.55], [0.62, 0.3]].map(([u, v], i) => ({ u, v, p: R(0, TAU), q: R(0, TAU), l: R(0.15, 0.2), k: i }));
const PLAS = Array.from({ length: 6 }, (_, i) => ({ u: [-0.55, 0.45, -0.35, 0.6, 0.15, -0.65][i], v: [-0.45, 0.4, 0.5, -0.35, -0.55, 0.15][i], p: R(0, TAU), r: R(5, 8) }));
const CHAP = Array.from({ length: 8 }, () => ({ u: R(-0.7, 0.7), v: R(-0.6, 0.6), p: R(0, TAU), q: R(0, TAU) }));
const LYSO = [[0.5, 0.55], [-0.62, -0.45], [0.05, -0.65], [0.68, -0.5], [0.3, 0.2], [-0.55, 0.3], [0.78, 0.1], [0.15, 0.72]].map(([u, v]) => ({ u, v, p: R(0, TAU) }));
const GLOB = Array.from({ length: 18 }, () => ({ a: R(0, TAU), k: R(0.8, 0.92), p: R(0, TAU) }));
const FR = Array.from({ length: 90 }, () => ({ a: R(0, TAU), r: Math.sqrt(rnd()) * 0.85, s: R(0.02, 0.05), p: R(0, TAU) }));
const DROPS = [[0.3, -0.6, 7], [0.28, 0.6, 9], [-0.2, 0.7, 6], [0.72, -0.2, 5], [0.75, 0.35, 6], [0.5, 0.15, 5], [-0.6, -0.15, 6]].map(([u, v, r]) => ({ u, v, r, p: R(0, TAU) }));
const MTS = Array.from({ length: 12 }, (_, i) => ({ a: -1.95 + (i / 11) * 3.9 + R(-0.1, 0.1), p: R(0, TAU), sp: R(0.05, 0.11), bend: R(-0.25, 0.25) }));
const CARGO = Array.from({ length: 8 }, () => ({ k: (R(0, 12) | 0), f: rnd(), d: rnd() < 0.6 ? 1 : -1, sp: R(0.06, 0.12) }));
const ERRIB = Array.from({ length: 70 }, () => ({ k: rnd(), a: R(-0.95, 0.95), p: R(0, TAU) }));
const META = Array.from({ length: 6 }, () => ({ a: R(0, TAU), r: R(0.35, 0.75), s: R(0.015, 0.03), p: R(0, TAU) }));
const GRAN = Array.from({ length: 9 }, () => ({ a: R(0, TAU), r: R(0.3, 0.8), s: R(0.02, 0.04), p: R(0, TAU) }));
const POLY = Array.from({ length: 5 }, () => ({ a: R(0, TAU), r: R(0.4, 0.75), s: R(0.015, 0.03), p: R(0, TAU) }));
const TOX = Array.from({ length: 10 }, () => ({ a: R(2.2, 4.1), d: R(1.1, 1.22), p: R(0, TAU) }));

// Punkt 274b: Lagen des Eukaryoten (Kern links der Mitte, Golgi rechts oben, Zentrosom daneben)
const MITOS3 = [[0.52, 0.36], [0.6, -0.12], [0.1, 0.62], [-0.72, 0.22], [-0.3, -0.66], [0.3, 0.12], [-0.42, 0.66], [0.8, 0.14], [0.02, -0.74]].map(([u, v], i) => ({ u, v, p: R(0, TAU), q: R(0, TAU), l: R(0.15, 0.2), k: i * 1.3 }));
const PEROX = [[0.36, 0.44], [-0.62, -0.28], [0.44, -0.3], [-0.12, 0.8], [0.74, 0.42], [-0.7, 0.5]].map(([u, v]) => ({ u, v, p: R(0, TAU) }));
const SYMB: Record<'chromatophor' | 'chlorella' | 'nitroplast', { u: number; v: number; p: number }[]> = {
  chromatophor: [[0.36, 0.58], [0.66, -0.42], [-0.68, -0.1]].map(([u, v]) => ({ u, v, p: R(0, TAU) })),
  chlorella: [[-0.52, 0.42], [0.72, 0.28], [-0.12, -0.52]].map(([u, v]) => ({ u, v, p: R(0, TAU) })),
  nitroplast: [[-0.56, -0.5], [0.38, 0.3], [0.22, -0.72]].map(([u, v]) => ({ u, v, p: R(0, TAU) })),
};
/** Scheinfüßchen: Winkel, Breite, Weite und Tempo; wandern langsam um die Zelle */
const PODS = [{ a: 0.55, h: 0.24, n: 16, sp: 0.021, p: 0 }, { a: 2.35, h: 0.2, n: 20, sp: -0.017, p: 1.9 }, { a: 3.75, h: 0.22, n: 14, sp: 0.015, p: 3.6 }, { a: 5.35, h: 0.2, n: 18, sp: -0.019, p: 5.1 }];

/** Farbstimmung je Stufe: Bakterium und Proto-Eukaryot türkis, Eukaryot warm (bernstein bis rosa) */
interface Mood { bg: [string, string, string]; in: [string, string, string]; haze: string; dust: string; sparks: [string, string, string]; mem: [string, string, string, string] }
const COOL: Mood = { bg: ['12,35,40', '6,20,24', '4,12,15'], in: ['30,90,88', '14,52,56', '70,200,190'], haze: '90,210,190', dust: '120,200,200', sparks: ['150,240,210', '255,200,120', '140,190,255'], mem: ['60,190,180', '90,220,205', '170,255,240', '120,230,215'] };
const WARM: Mood = { bg: ['46,26,30', '26,14,20', '12,8,12'], in: ['120,72,56', '66,34,42', '235,150,95'], haze: '240,170,110', dust: '220,170,150', sparks: ['255,205,140', '255,160,130', '170,220,235'], mem: ['225,120,80', '245,160,105', '255,226,180', '250,185,135'] };

export interface ViewBox { x: number; y: number; w: number; h: number }
export interface DrawOpts {
  /** Breite/Höhe des Canvas in CSS-Pixeln, Pixeldichte */
  cw: number; ch: number; dpr: number;
  /** Bildausschnitt in Weltkoordinaten (Vollbild-Zoom); ohne: ganze Zelle eingepasst mit Hintergrund und Vignette */
  vb?: ViewBox | null;
  /** Bewegungszeit in s */
  t: number;
  /** weniger Teilchen (Animationen „reduziert“) */
  few: boolean;
  /** Aufleuchten der Membran nach einem Kauf (1 → 0), Ring nach Spezialisierung/Meilenstein (1 → 0) */
  flash: number;
  ring: number;
}

/** Treffer-Bereiche (Namen beim Antippen in der Vollbild-Ansicht) */
interface Hit { x: number; y: number; r: number; name: string }

export class CellPainter {
  private S: 1 | 2 | 3 = 2;
  private C: P = { x: 0, y: 0 };
  private RX = 1;
  private RY = 1;
  private mood: Mood = COOL;
  private t = 0;
  private hits: Hit[] = [];
  private colony = false;
  private map = { k: 1, ox: 0, oy: 0 };

  private geom(stage: 1 | 2 | 3) {
    this.S = stage;
    const { w, h } = WORLD;
    this.C = { x: w * 0.47, y: h * 0.5 };
    this.mood = stage === 3 ? WARM : COOL;
    // Stufe 3 ist größer: Grundform etwa gleich hoch, dazu die Scheinfüßchen (bis +24 %)
    this.RX = w * (stage === 1 ? 0.36 : 0.4);
    this.RY = h * (stage === 1 ? 0.27 : stage === 2 ? 0.37 : 0.385);
  }
  /** Punkt auf der Membran (Winkel th, Zeit tt, Faktor k); Bakterium als Stäbchen (Superellipse), weniger Wabern */
  mem(th: number, tt: number, k = 1): P {
    if (this.S === 3) return this.amoeba(th, tt, k);
    const amp = this.S === 1 ? 0.45 : 1;
    const w = 1 + amp * (0.022 * Math.sin(3 * th + tt * 0.6) + 0.016 * Math.sin(5 * th - tt * 0.9) + 0.009 * Math.sin(8 * th + tt * 1.4));
    let c = Math.cos(th), s = Math.sin(th);
    if (this.S === 1) { c = Math.sign(c) * Math.abs(c) ** 0.55; s = Math.sign(s) * Math.abs(s) ** 0.8; }
    return { x: this.C.x + c * this.RX * w * k, y: this.C.y + s * this.RY * w * k };
  }
  /** Eukaryot: unregelmäßige, amöboide Form mit wandernden Scheinfüßchen (Punkt 274b) */
  private amoeba(th: number, tt: number, k: number): P {
    const c = Math.cos(th), s = Math.sin(th);
    let w = 0.93 + 0.035 * Math.sin(2 * th + 0.7 + tt * 0.05) + 0.03 * Math.sin(3 * th - tt * 0.11) + 0.012 * Math.sin(7 * th + tt * 0.5);
    for (const q of PODS) {
      const d = Math.cos(th - q.a - 0.45 * Math.sin(tt * q.sp * 2 + q.p));
      // cos^n: schmaler, runder Fortsatz; jedes Füßchen streckt sich und zieht sich wieder zurück
      if (d > 0.5) w += q.h * (0.55 + 0.45 * Math.sin(tt * 0.13 + q.p)) * Math.pow(d, q.n);
    }
    // oben und unten ist weniger Platz im Bild
    return { x: this.C.x + c * this.RX * Math.min(w, 1.15) * k, y: this.C.y + s * this.RY * w * k };
  }
  private memPath(g: CanvasRenderingContext2D, tt: number, k: number) {
    g.beginPath();
    const N = this.S === 3 ? 96 : 72;
    const pts: P[] = [];
    for (let i = 0; i < N; i++) pts.push(this.mem((i / N) * TAU, tt, k));
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[(i + 1) % N], m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (i === 0) g.moveTo(m.x, m.y); else g.quadraticCurveTo(a.x, a.y, m.x, m.y);
    }
    const a = pts[0], b = pts[1];
    g.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    g.closePath();
  }
  private nuc() { return { x: this.C.x - this.RX * 0.22, y: this.C.y + this.RY * 0.02, r: this.RY * 0.38 }; }
  private hit(x: number, y: number, r: number, name: string) { this.hits.push({ x, y, r, name }); }

  /** Name der Struktur unter einem Punkt (CSS-Pixel im Canvas) */
  nameAt(px: number, py: number): string | null {
    const { k, ox, oy } = this.map;
    const x = (px - ox) / k, y = (py - oy) / k;
    let best: Hit | null = null, bd = Infinity;
    const slack = 5 / k;
    for (const h of this.hits) {
      const d = Math.hypot(h.x - x, h.y - y) - h.r;
      if (d < slack && d < bd) { bd = d; best = h; }
    }
    if (best) return best.name;
    if (this.colony) return null;
    // Membranband und Inneres
    const dx = (x - this.C.x) / this.RX, dy = (y - this.C.y) / this.RY;
    let e = Math.hypot(dx, dy);
    if (this.S === 3) { const m = this.mem(Math.atan2(dy, dx), this.t, 1); e /= Math.hypot((m.x - this.C.x) / this.RX, (m.y - this.C.y) / this.RY); }
    if (e > 0.94 && e < 1.08) return this.S === 1 ? 'Zellmembran und Zellwand' : 'Plasmamembran';
    if (e <= 0.94) return 'Zytoplasma';
    return null;
  }

  draw(g: CanvasRenderingContext2D, sc: CellScene, o: DrawOpts): void {
    this.geom(sc.stage);
    this.hits = [];
    const { w: W, h: H } = WORLD;
    const t = (this.t = o.t);
    const M = this.mood;
    const S = this.S, C = this.C, RX = this.RX, RY = this.RY;
    // Abbildung Welt → CSS-Pixel
    let k: number, ox: number, oy: number;
    if (o.vb) { k = o.cw / o.vb.w; ox = -o.vb.x * k; oy = -o.vb.y * k; }
    else { k = Math.min(o.cw / W, o.ch / H); ox = (o.cw - W * k) / 2; oy = (o.ch - H * k) / 2; }
    this.map = { k, ox, oy };
    g.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, o.cw, o.ch);
    // Hintergrund (nur in der Zelle im Reiter; die Vollbild-Ansicht hat ihren eigenen)
    if (!o.vb) {
      const cx = ox + C.x * k, cy = oy + C.y * k;
      const bg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(o.cw, o.ch) * 0.62);
      bg.addColorStop(0, A(M.bg[0], 1)); bg.addColorStop(0.55, A(M.bg[1], 0.85)); bg.addColorStop(1, A(M.bg[2], 0));
      g.fillStyle = bg; g.fillRect(0, 0, o.cw, o.ch);
    }
    g.setTransform(o.dpr * k, 0, 0, o.dpr * k, o.dpr * ox, o.dpr * oy);
    const lw = (x: number) => x; // Linienbreiten in Welt-Einheiten (≈ CSS-Pixel bei voller Zelle)

    // ferner Schwebstaub (unscharf, dunkel)
    const nDust = o.few ? 24 : DUST.length;
    for (let i = 0; i < nDust; i++) {
      const d = DUST[i];
      const x = (d.x + Math.sin(t * 0.05 + d.p) * 12 + W) % W;
      let y = (d.y - t * (2 + d.z * 4)) % H; if (y < 0) y += H;
      g.fillStyle = A(M.dust, 0.05 + d.z * 0.08);
      g.beginPath(); g.arc(x, y, 0.6 + d.z * 1.4, 0, TAU); g.fill();
    }
    // v0.69.0: Zellverbund statt einer einzelnen Zelle
    this.colony = !!sc.colony;
    if (sc.colony) {
      drawColony(g, sc.colony, { x: W / 2, y: H / 2 }, W, H, { t, few: o.few, flash: o.flash, ring: o.ring, starved: sc.starved }, A, (x, y, r, name) => this.hit(x, y, r, name));
      if (!o.vb) this.vignette(g, o, 0.53 * W * k, k, ox, oy, 0.86);
      return;
    }
    // Kapsel-Schein (Bakterium)
    if (S === 1 && sc.capsule > 0) {
      g.save(); this.memPath(g, t, 1.1 + sc.capsule * 0.02);
      g.fillStyle = A('140,215,255', 0.05 + sc.capsule * 0.02); g.fill();
      g.lineWidth = lw(2 + sc.capsule); g.strokeStyle = A('140,215,255', 0.12 + sc.capsule * 0.03); g.stroke(); g.restore();
      this.hit(C.x, C.y - RY * 1.15, 8, 'Kapsel (Schleimhülle aus Zuckerketten)');
    }

    // ---------- Zellinneres ----------
    this.memPath(g, t, 1); g.save(); g.clip();
    const ig = g.createRadialGradient(C.x - RX * 0.2, C.y - RY * 0.2, RY * 0.1, C.x, C.y, RX * 1.05);
    ig.addColorStop(0, A(M.in[0], sc.crowd ? 0.5 : 0.38)); ig.addColorStop(0.7, A(M.in[1], 0.32)); ig.addColorStop(1, A(M.in[2], 0.22));
    g.fillStyle = ig; g.fillRect(C.x - RX * 1.2, C.y - RY * 1.3, RX * 2.4, RY * 2.6);
    // Strömung: bei Bakterien nur Brownsche Bewegung (keine Zytoplasma-Strömung), bei Eukaryoten im Kreis
    const flow = S === 1 ? 0.15 : 1;
    const np = o.few ? Math.round(sc.parts * 0.45) : sc.parts;
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < np; i++) {
      const p = PARTS[i];
      if (p.z > 0.5) continue;
      const a = p.a + t * p.s * flow + (S === 1 ? 0.05 * Math.sin(t * 0.9 + p.h * 20) : 0), rr = p.r + 0.03 * Math.sin(t * 0.4 + p.h * 9);
      g.fillStyle = A(M.haze, 0.08 + p.z * 0.14);
      g.beginPath(); g.arc(C.x + Math.cos(a) * RX * rr, C.y + Math.sin(a) * RY * rr, 2.4 + p.z * 2.2, 0, TAU); g.fill();
    }
    // wie in der Vorlage: das ganze Zellinnere addiert sich (leuchtende Organellen auf dunklem Grund)
    const n = this.nuc();

    if (S === 1) this.drawBacterium(g, sc, t, flow);
    else this.drawEukaryote(g, sc, t, n);

    // Chaperone: fassartige Faltungskammern (zwei gestapelte Ringe), treiben langsam
    sc.chaps.forEach((l, i) => {
      const c = CHAP[i];
      const x = C.x + RX * (c.u + 0.04 * Math.sin(t * 0.14 + c.p)), y = C.y + RY * (c.v + 0.05 * Math.cos(t * 0.12 + c.q));
      if (S > 1 && Math.hypot(x - n.x, y - n.y) < n.r * 1.15) return;
      const col = rankOr(l, '150,185,255'), sz = 0.85 + 0.25 * l.len;
      g.save(); g.translate(x, y); g.rotate(t * 0.1 + c.p); g.scale(sz, sz);
      g.fillStyle = A('120,160,255', 0.25); g.strokeStyle = A(col, l.pulse ? 0.6 + 0.4 * Math.sin(t * 3) : 0.9); g.lineWidth = 1.1 * l.w;
      for (const dy of [-2.8, 2.8]) { g.beginPath(); g.ellipse(0, dy, 4.6, 2.6, 0, 0, TAU); g.fill(); g.stroke(); }
      g.restore();
      this.hit(x, y, 6, S === 1 ? 'Chaperon (GroEL/GroES)' : 'Chaperon (TRiC)');
    });
    if (S === 3) this.drawEuk3(g, sc, t, n);

    // Strömung, vorne (scharf); etwa ein Drittel kräftiger
    for (let i = 0; i < np; i++) {
      const p = PARTS[i];
      if (p.z <= 0.5) continue;
      const a = p.a + t * p.s * flow + (S === 1 ? 0.05 * Math.sin(t * 1.1 + p.h * 20) : 0), rr = p.r + 0.03 * Math.sin(t * 0.4 + p.h * 9);
      const x = C.x + Math.cos(a) * RX * rr, y = C.y + Math.sin(a) * RY * rr;
      if (S > 1 && Math.hypot(x - n.x, y - n.y) < n.r) continue;
      const col = p.h < 0.6 ? M.sparks[0] : p.h < 0.85 ? M.sparks[1] : M.sparks[2];
      const strong = (p.h * 7) % 1 < 0.33;
      g.fillStyle = A(col, strong ? 0.9 : 0.35 + 0.4 * (p.z - 0.5));
      g.beginPath(); g.arc(x, y, strong ? 1.8 + p.z * 1.2 : 0.9 + p.z * 1.1, 0, TAU); g.fill();
    }
    // Aktinkortex: zartes Netz direkt unter der Membran
    if (S > 1 && sc.cortex > 0) {
      g.strokeStyle = A('255,140,170', 0.16 + sc.cortex * 0.05); g.lineWidth = lw(0.6 + sc.cortex * 0.15);
      for (const off of [0, 0.5]) {
        g.beginPath();
        for (let i = 0; i <= 96; i++) { const p = this.mem(((i + off) / 96) * TAU, t, (i % 2 ? 1 : 0) !== (off ? 1 : 0) ? 0.955 : 0.925); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }
        g.stroke();
      }
      this.hit(C.x, C.y - RY * 0.9, 5, 'Zellkortex (Aktinnetz unter der Membran)');
    }
    if (S === 3) {
      g.lineWidth = lw(0.7);
      for (const q of PODS) {
        const a0 = q.a + 0.45 * Math.sin(t * q.sp * 2 + q.p), ext = 0.55 + 0.45 * Math.sin(t * 0.13 + q.p);
        g.strokeStyle = A('255,150,170', 0.12 + 0.3 * ext);
        g.beginPath();
        for (let i = -4; i <= 4; i++) { const e = this.mem(a0 + i * 0.05, t, 0.97), b = this.mem(a0 + i * 0.075, t, 0.74); g.moveTo(b.x, b.y); g.lineTo(e.x, e.y); }
        g.stroke();
        const m = this.mem(a0, t, 0.88);
        this.hit(m.x, m.y, 7, 'Scheinfüßchen (Aktinfasern schieben die Membran vor)');
      }
    }
    // Mangel: matter
    if (sc.starved) { g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(4,12,15,0.2)'; g.fillRect(C.x - RX * 1.2, C.y - RY * 1.3, RX * 2.4, RY * 2.6); }
    g.restore();

    // ---------- Hülle ----------
    if (S === 1) {
      g.save(); this.memPath(g, t, 1.05);
      g.lineWidth = lw(5 + sc.wall * 1.4); g.strokeStyle = A('120,190,170', 0.35 + sc.wall * 0.06); g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]); g.restore();
      if (sc.outerMem) { g.save(); this.memPath(g, t + 0.4, 1.11); g.lineWidth = lw(1.4); g.strokeStyle = A('150,235,220', 0.55); g.setLineDash([5, 2]); g.stroke(); g.setLineDash([]); g.restore(); }
    } else if (sc.capsule > 0) {
      // Glykokalyx: Saum kurzer Härchen außen
      g.strokeStyle = A('150,230,210', 0.16 + sc.capsule * 0.03); g.lineWidth = lw(1);
      g.beginPath();
      for (let i = 0; i < 90; i++) {
        const th = (i / 90) * TAU, p = this.mem(th, t, 1.02), q = this.mem(th + 0.01 * Math.sin(t * 0.5 + i), t, 1.04 + sc.capsule * 0.012 + 0.02 * Math.sin(i * 1.3 + t * 0.4));
        g.moveTo(p.x, p.y); g.lineTo(q.x, q.y);
      }
      g.stroke();
      this.hit(C.x, C.y - RY * 1.08, 6, 'Glykokalyx (Zuckerketten auf der Membran)');
    }
    // Membran: weicher Innenschein + scharfe Kante, zweite feine Innenlinie
    g.globalCompositeOperation = 'lighter';
    g.save(); this.memPath(g, t, 1);
    g.lineWidth = lw(14); g.strokeStyle = A(M.mem[0], 0.1 + 0.1 * o.flash); g.stroke();
    g.lineWidth = lw(6); g.strokeStyle = A(M.mem[1], 0.18 + 0.25 * o.flash); g.stroke();
    g.lineWidth = lw(2); g.strokeStyle = A(M.mem[2], 0.85); g.stroke(); g.restore();
    g.save(); this.memPath(g, t + 0.8, 0.975); g.lineWidth = lw(1); g.strokeStyle = A(M.mem[3], 0.35); g.stroke(); g.restore();
    this.drawTransporters(g, sc, t);
    this.drawFlagella(g, sc, t, W);
    g.globalCompositeOperation = 'source-over';
    // Porenbildner / Bakteriozine: ausgeschleuste Peptide vor der Zelle
    for (let i = 0; i < sc.toxin * 2; i++) {
      const q = TOX[i], p = this.mem(q.a + 0.05 * Math.sin(t * 0.2 + q.p), t, q.d + 0.02 * Math.sin(t * 0.3 + q.p));
      g.fillStyle = A('255,92,138', 0.85);
      g.beginPath(); g.moveTo(p.x, p.y - 3); g.lineTo(p.x + 3, p.y); g.lineTo(p.x, p.y + 3); g.lineTo(p.x - 3, p.y); g.closePath(); g.fill();
      this.hit(p.x, p.y, 4, S === 1 ? 'Bakteriozine (Gift-Peptide)' : 'Porenbildner (Gift-Peptide)');
    }
    // Ring nach Spezialisierung oder Meilenstein
    if (o.ring > 0) {
      g.save(); this.memPath(g, t, 1.06 + 0.1 * (1 - o.ring));
      g.lineWidth = lw(4); g.strokeStyle = A('255,225,74', o.ring * 0.8); g.stroke(); g.restore();
    }
    if (!o.vb) this.vignette(g, o, 1.6 * RX * k, k, ox, oy, S === 3 ? 0.82 : 0.7);
  }
  /** Ränder weich ausblenden, damit das Bild ohne Kante in die Seite übergeht; elliptisch, `ax` = halbe Breite in Pixeln */
  private vignette(g: CanvasRenderingContext2D, o: DrawOpts, ax: number, k: number, ox: number, oy: number, inner: number) {
    g.globalCompositeOperation = 'destination-in';
    // außen genau am oberen/unteren Rand, waagerecht mit Platz für die Geißeln
    const ay = (WORLD.h / 2) * k;
    g.setTransform(o.dpr, 0, 0, o.dpr * (ay / ax), o.dpr * (ox + this.C.x * k), o.dpr * (oy + this.C.y * k));
    const vg = g.createRadialGradient(0, 0, ax * inner, 0, 0, ax);
    vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = vg; g.fillRect(-o.cw, -o.ch * (ax / ay), o.cw * 2, o.ch * 2 * (ax / ay));
    g.globalCompositeOperation = 'source-over';
  }

  // ---------- Bakterium ----------
  private drawBacterium(g: CanvasRenderingContext2D, sc: CellScene, t: number, flow: number) {
    const { C, RX, RY } = this;
    // Nukleoid: frei liegendes, verknäultes DNA-Knäuel ohne Hülle, mit leichtem Schein
    const nc = { x: C.x - RX * 0.05, y: C.y };
    const ncg = g.createRadialGradient(nc.x, nc.y, 0, nc.x, nc.y, RX * 0.45);
    ncg.addColorStop(0, A('170,120,240', 0.18)); ncg.addColorStop(1, A('170,120,240', 0));
    g.fillStyle = ncg; g.beginPath(); g.ellipse(nc.x, nc.y, RX * 0.45, RY * 0.5, 0, 0, TAU); g.fill();
    g.lineCap = 'round';
    for (let c = 0; c < sc.nucleoid; c++) {
      g.strokeStyle = A('210,160,255', 0.55); g.lineWidth = 1.4;
      this.coil(g, nc, c, 34, RY * 0.05, RY * 0.045, RX * 0.45, RY * 0.5, t, RY * 0.2, RY * 0.15);
    }
    this.hit(nc.x, nc.y, RY * 0.35, 'Nukleoid (Erbgut)');
    // Plasmide: kleine Doppelringe
    sc.plasmids.forEach((l, i) => {
      const q = PLAS[i];
      const x = C.x + RX * (q.u + 0.05 * Math.sin(t * 0.15 + q.p)), y = C.y + RY * (q.v + 0.06 * Math.cos(t * 0.13 + q.p)), r = q.r * (0.85 + 0.2 * l.len);
      const col = rankOr(l, '230,180,255');
      g.strokeStyle = A(col, l.pulse ? 0.55 + 0.4 * Math.sin(t * 3) : 0.85); g.lineWidth = 1.6 * l.w;
      g.beginPath(); g.ellipse(x, y, r, r * 0.8, t * 0.2 + q.p, 0, TAU); g.stroke();
      g.strokeStyle = A(col, 0.35); g.lineWidth = 0.8;
      g.beginPath(); g.ellipse(x, y, r * 0.6, r * 0.45, t * 0.2 + q.p + 1, 0, TAU); g.stroke();
      this.hit(x, y, r, 'Plasmid');
    });
    // Enzymkomplexe (Metabolon) und Glykogen-Körnchen treiben mit
    for (let i = 0; i < sc.metabolon; i++) {
      const m = META[i], a = m.a + t * m.s * flow + 0.05 * Math.sin(t * 0.7 + m.p);
      const x = C.x + Math.cos(a) * RX * m.r, y = C.y + Math.sin(a) * RY * m.r;
      g.fillStyle = A('109,255,168', 0.8);
      for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(x + Math.cos((q * TAU) / 6 + t * 0.2) * 4, y + Math.sin((q * TAU) / 6 + t * 0.2) * 4, 1.6, 0, TAU); g.fill(); }
      g.fillStyle = A('255,225,74', 0.9); g.beginPath(); g.arc(x, y, 1.3, 0, TAU); g.fill();
      this.hit(x, y, 6, 'Enzymkomplex (Metabolon)');
    }
    if (sc.glycogen) for (const q of GRAN) {
      const a = q.a + t * q.s * flow + 0.05 * Math.sin(t + q.p);
      const x = C.x + Math.cos(a) * RX * q.r, y = C.y + Math.sin(a) * RY * q.r;
      g.fillStyle = A('255,242,179', 0.75); g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill();
      this.hit(x, y, 3, 'Glykogen-Körnchen (Zuckerspeicher)');
    }
    // freie Ribosomen funkeln im Zytoplasma
    for (let i = 0; i < sc.ribos; i++) {
      const r = FR[i], a = r.a + t * r.s * flow + 0.04 * Math.sin(t * 1.3 + r.p);
      const x = C.x + Math.cos(a) * RX * r.r, y = C.y + Math.sin(a) * RY * r.r, tw = 0.5 + 0.5 * Math.sin(t * 2 + r.p);
      g.fillStyle = A('255,215,140', 0.45 + tw * 0.45); g.beginPath(); g.arc(x, y, (sc.riboGlow ? 1.6 : 1.3) + tw * 0.6, 0, TAU); g.fill();
      if (i % 6 === 0) this.hit(x, y, 3, 'Ribosom');
    }
    this.polysomes(g, sc, t, flow);
  }
  /** Polysomen: eine mRNA mit mehreren Ribosomen, treiben mit */
  private polysomes(g: CanvasRenderingContext2D, sc: CellScene, t: number, flow: number) {
    const { C, RX, RY } = this;
    for (let i = 0; i < sc.polysomes; i++) {
      const q = POLY[i], a = q.a + t * q.s * flow;
      const x = C.x + Math.cos(a) * RX * q.r, y = C.y + Math.sin(a) * RY * q.r, rot = a + 1.4;
      g.save(); g.translate(x, y); g.rotate(rot);
      g.strokeStyle = A('198,168,255', 0.6); g.lineWidth = 0.8; g.beginPath();
      for (let s = 0; s <= 20; s++) { const xx = -14 + s * 1.4, yy = Math.sin(s * 0.9 + t) * 1.5; if (s) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
      g.stroke();
      for (let k = 0; k < 4; k++) { const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + k + i); g.fillStyle = A('255,215,140', 0.6 + 0.35 * tw); g.beginPath(); g.arc(-10 + k * 7, Math.sin(k * 6.3 + t) * 1.5, 2, 0, TAU); g.fill(); }
      g.restore();
      this.hit(x, y, 10, 'Polysom (mehrere Ribosomen an einer mRNA)');
    }
  }
  /** Weiches DNA-Knäuel (Chromatin bzw. Nukleoid): geglättete Kurve, sehr langsame Verformung */
  private coil(g: CanvasRenderingContext2D, nc: P, c: number, steps: number, sx: number, sy: number, bx: number, by: number, t: number, ox: number, oy: number) {
    let x = nc.x + Math.cos(c * 2.1) * ox, y = nc.y + Math.sin(c * 1.7) * oy, a = c * 1.9;
    const P: [number, number][] = [];
    for (let s = 0; s <= steps; s++) {
      a += Math.sin(s * 0.7 + c * 3) * 0.6 + 0.035 * Math.sin(t * 0.12 + c * 1.3 + s * 0.15);
      x += Math.cos(a) * sx; y += Math.sin(a) * sy;
      const dx = (x - nc.x) / bx, dy = (y - nc.y) / by, d = Math.hypot(dx, dy);
      if (d > 1) { x = nc.x + (dx / d) * bx; y = nc.y + (dy / d) * by; a += 2; }
      P.push([x, y]);
    }
    g.beginPath(); g.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
    g.stroke();
  }

  // ---------- Proto-Eukaryot und Eukaryot ----------
  private drawEukaryote(g: CanvasRenderingContext2D, sc: CellScene, t: number, n: { x: number; y: number; r: number }) {
    const { C, RX, RY } = this;
    g.lineCap = 'round';
    // Zytoskelett: Mikrotubuli vom Zentrosom (wachsen und schrumpfen), Motorproteine tragen Fracht daran entlang
    const cs = { x: n.x + n.r * 1.45, y: n.y + n.r * 0.3 };
    if (sc.mts > 0) {
      const mtEnd = (m: (typeof MTS)[number]) => { const e = this.mem(m.a, t, 0.93), Lf = 0.55 + 0.42 * (0.5 + 0.5 * Math.sin(t * m.sp + m.p)); return { x: cs.x + (e.x - cs.x) * Lf, y: cs.y + (e.y - cs.y) * Lf }; };
      const ctrl = (m: (typeof MTS)[number], e: P) => ({ x: (cs.x + e.x) / 2 - (e.y - cs.y) * m.bend * 0.3, y: (cs.y + e.y) / 2 + (e.x - cs.x) * m.bend * 0.3 });
      for (let i = 0; i < sc.mts; i++) {
        const m = MTS[i], e = mtEnd(m), c = ctrl(m, e);
        g.strokeStyle = A('160,215,255', 0.2); g.lineWidth = 0.9;
        g.beginPath(); g.moveTo(cs.x, cs.y); g.quadraticCurveTo(c.x, c.y, e.x, e.y); g.stroke();
        g.fillStyle = A('200,235,255', 0.5); g.beginPath(); g.arc(e.x, e.y, 1.1, 0, TAU); g.fill();
      }
      for (let i = 0; i < sc.cargo; i++) {
        const c = CARGO[i], m = MTS[c.k % sc.mts];
        // Lage auf dem Faden aus der Zeit: nach außen (warm) oder nach innen (türkis), dann ein neuer Faden
        const cyc = (t * c.sp + c.f) % 2, f = cyc < 1 ? cyc : 0;
        if (cyc >= 1) continue;
        const u = (c.d > 0 ? f : 1 - f) * 0.95;
        const e = mtEnd(m), q = ctrl(m, e), a = (1 - u) * (1 - u), b = 2 * u * (1 - u), cc = u * u;
        const x = a * cs.x + b * q.x + cc * e.x, y = a * cs.y + b * q.y + cc * e.y;
        g.fillStyle = c.d > 0 ? A('255,205,140', 0.95) : A('150,240,210', 0.95);
        g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill();
        this.hit(x, y, 3, 'Motorprotein mit Fracht');
      }
      const cg = g.createRadialGradient(cs.x, cs.y, 0, cs.x, cs.y, 7);
      cg.addColorStop(0, A('210,240,255', 0.6)); cg.addColorStop(1, A('160,215,255', 0));
      g.fillStyle = cg; g.beginPath(); g.arc(cs.x, cs.y, 7, 0, TAU); g.fill();
      if (this.S === 3) this.centrioles(g, cs, t);
      this.hit(cs.x, cs.y, 5, this.S === 3 ? 'Zentrosom mit zwei Zentriolen' : 'Zentrosom (Ursprung der Mikrotubuli)');
      this.hit((cs.x + this.mem(MTS[0].a, t, 0.9).x) / 2, (cs.y + this.mem(MTS[0].a, t, 0.9).y) / 2, 4, 'Mikrotubuli (Zytoskelett)');
    }
    // Raues ER: Membranstapel um den Kern, Ribosomen funkeln daran
    sc.er.forEach((l, i) => {
      const rr = n.r * (1.28 + i * 0.16);
      const col = rankOr(l, i % 2 ? '245,150,85' : '110,225,205');
      g.strokeStyle = A(col, (l.pulse ? 0.55 + 0.3 * Math.sin(t * 3) : 0.75) - i * 0.06); g.lineWidth = 2.6 * Math.min(1.4, l.w);
      g.beginPath();
      for (let s = 0; s <= 40; s++) { const th = 1.75 + (s / 40) * 2.9, w = 1 + 0.03 * Math.sin(th * 6 + t * 0.5 + i); const x = n.x + Math.cos(th) * rr * w, y = n.y + Math.sin(th) * rr * w * 0.95; if (s) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      this.hit(n.x + Math.cos(3.2) * rr, n.y + Math.sin(3.2) * rr, 4, 'Raues ER (mit Ribosomen)');
    });
    const ner = sc.er.length;
    for (const r of ERRIB) {
      const i = (r.k * 5) | 0;
      if (i >= ner) continue;
      const rr = n.r * (1.28 + i * 0.16), th = 1.75 + (r.a * 0.5 + 0.5) * 2.9, tw = 0.5 + 0.5 * Math.sin(t * 2.2 + r.p);
      g.fillStyle = A('255,230,160', 0.25 + tw * 0.55); g.beginPath(); g.arc(n.x + Math.cos(th) * rr, n.y + Math.sin(th) * rr * 0.95, (sc.riboGlow ? 1.2 : 1) + tw * 0.9, 0, TAU); g.fill();
    }
    this.polysomes(g, sc, t, 1);
    // Golgi: dicke, warme Bögen
    const go = { x: C.x + RX * 0.2, y: C.y - RY * 0.3 };
    if (this.S === 3) this.golgiStack(g, sc.golgi, go, t);
    else for (let i = 0; i < sc.golgi; i++) {
      g.strokeStyle = A('250,175,105', 0.95 - i * 0.1); g.lineWidth = 4.6 - i * 0.5;
      g.beginPath(); g.ellipse(go.x, go.y + i * 7 - 4, RY * 0.3 - i * 4, RY * 0.1, -0.35, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    }
    if (sc.golgi > 0) this.hit(go.x, go.y + 4, 14, 'Golgi-Apparat');
    // Vesikel: Golgi → Membran, verschmelzen dort
    for (let i = 0; i < sc.vesicles; i++) {
      const cyc = t * (0.05 + i * 0.008) + i * 0.37, f = cyc % 1, round = Math.floor(cyc);
      const a = -1.2 + Math.sin(round * 2.7 + i * 1.9) * 0.55;
      const e = this.mem(a, t, 0.97), ease = f * f * (3 - 2 * f);
      const x = go.x + (e.x - go.x) * ease + Math.sin(f * 6 + a) * 6, y = go.y + (e.y - go.y) * ease;
      const al = f < 0.85 ? 0.8 : ((1 - f) / 0.15) * 0.8, r = 4 + (f > 0.85 ? (f - 0.85) * 25 : 0);
      const vg = g.createRadialGradient(x, y, 0, x, y, r * 1.6);
      vg.addColorStop(0, A('255,200,140', al)); vg.addColorStop(1, A('255,160,90', 0));
      g.fillStyle = vg; g.beginPath(); g.arc(x, y, r * 1.6, 0, TAU); g.fill();
      g.strokeStyle = A('255,210,160', al); g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
      this.hit(x, y, r, 'Sekretorisches Vesikel');
    }
    // Mitochondrien mit Cristae, gleitend
    for (let i = 0; i < sc.mitos; i++) {
      const m = (this.S === 3 ? MITOS3 : MITOS)[i];
      const x = C.x + RX * (m.u * 0.95 + 0.12 * Math.sin(t * 0.11 + m.p)), y = C.y + RY * (m.v * 0.9 + 0.14 * Math.cos(t * 0.09 + m.q));
      const ang = Math.sin(t * 0.07 + m.p) * 1.2 + m.k, Lm = RY * m.l * 1.6, Wd = Lm * 0.42;
      g.save(); g.translate(x, y); g.rotate(ang);
      const mg = g.createLinearGradient(0, -Wd, 0, Wd);
      mg.addColorStop(0, A('255,170,90', 0.18)); mg.addColorStop(0.5, A('240,120,60', 0.34)); mg.addColorStop(1, A('255,170,90', 0.18));
      g.fillStyle = mg; g.beginPath(); g.ellipse(0, 0, Lm / 2, Wd / 2, 0, 0, TAU); g.fill();
      g.strokeStyle = A('255,190,120', 0.85); g.lineWidth = 1.4; g.stroke();
      g.strokeStyle = A('255,210,150', 0.55); g.lineWidth = 1; g.beginPath();
      const steps = 8 * sc.cristae;
      for (let s = 0; s <= steps; s++) { const xx = -Lm * 0.4 + (s / steps) * Lm * 0.8, yy = Math.sin((s / steps) * sc.cristae * 3.3 + t * 0.8) * Wd * 0.32; if (s) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
      g.stroke(); g.restore();
      this.hit(x, y, Lm / 2, 'Mitochondrium (Cristae)');
    }
    // Lipidtröpfchen: gelbgrün, einschichtige Hülle, Glanzpunkt
    for (let i = 0; i < sc.drops; i++) {
      const d = DROPS[i];
      const x = C.x + RX * (d.u + 0.04 * Math.sin(t * 0.13 + d.p)), y = C.y + RY * (d.v + 0.05 * Math.cos(t * 0.11 + d.p)), r = (RY * d.r) / 100;
      const lg = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      lg.addColorStop(0, A('240,250,170', 0.85)); lg.addColorStop(0.6, A('200,225,90', 0.55)); lg.addColorStop(1, A('170,205,60', 0.35));
      g.fillStyle = lg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.strokeStyle = A('225,245,140', 0.9); g.lineWidth = 1.3; g.stroke();
      g.fillStyle = A('255,255,230', 0.7); g.beginPath(); g.arc(x - r * 0.35, y - r * 0.38, r * 0.22, 0, TAU); g.fill();
      this.hit(x, y, r, 'Lipidtröpfchen');
    }
    // Zellkern: Doppelmembran, Kernporen, Chromatin (langsam, weich), Nukleolus
    const ng = g.createRadialGradient(n.x - n.r * 0.25, n.y - n.r * 0.25, n.r * 0.1, n.x, n.y, n.r);
    ng.addColorStop(0, A('170,120,240', 0.35)); ng.addColorStop(1, A('90,50,160', 0.22));
    g.fillStyle = ng; g.beginPath(); g.arc(n.x, n.y, n.r, 0, TAU); g.fill();
    g.strokeStyle = A('200,150,255', 0.65); g.lineWidth = 1.5; g.beginPath(); g.arc(n.x, n.y, n.r, 0, TAU); g.stroke();
    g.strokeStyle = A('200,150,255', 0.35); g.lineWidth = 1.2; g.beginPath(); g.arc(n.x, n.y, n.r * 1.07, 0, TAU); g.stroke();
    if (this.S === 3) this.nuclearPores(g, sc.pores, n, t);
    else for (let q = 0; q < sc.pores; q++) {
      const pa = q * 2.39;
      g.fillStyle = A('230,200,255', 0.35 + 0.25 * Math.sin(t + q));
      g.beginPath(); g.arc(n.x + Math.cos(pa) * n.r * 1.035, n.y + Math.sin(pa) * n.r * 1.035, 1.4, 0, TAU); g.fill();
      this.hit(n.x + Math.cos(pa) * n.r * 1.035, n.y + Math.sin(pa) * n.r * 1.035, 2, 'Kernpore');
    }
    for (let c = 0; c < 7; c++) {
      g.strokeStyle = A('220,170,255', 0.3); g.lineWidth = 1.2;
      this.coilRound(g, n, c, t);
    }
    const no = { x: n.x + n.r * 0.22, y: n.y - n.r * 0.18 };
    const nug = g.createRadialGradient(no.x, no.y, 0, no.x, no.y, n.r * 0.32);
    nug.addColorStop(0, A('255,220,255', 0.75)); nug.addColorStop(0.4, A('210,150,255', 0.35)); nug.addColorStop(1, A('160,100,240', 0));
    g.fillStyle = nug; g.beginPath(); g.arc(no.x, no.y, n.r * 0.32, 0, TAU); g.fill();
    if (this.S === 3) {
      // deutlicher Nukleolus: dichter, körniger Körper
      g.fillStyle = A('255,170,215', 0.55); g.strokeStyle = A('255,215,240', 0.9); g.lineWidth = 1;
      g.beginPath(); g.ellipse(no.x, no.y, n.r * 0.25, n.r * 0.21, 0.4, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = A('255,240,250', 0.8);
      g.beginPath();
      for (let i = 0; i < 7; i++) { const a = i * 2.4 + t * 0.05, r = n.r * 0.045 * (1 + (i % 4)); g.moveTo(no.x + Math.cos(a) * r + 0.8, no.y + Math.sin(a) * r); g.arc(no.x + Math.cos(a) * r, no.y + Math.sin(a) * r, 0.8, 0, TAU); }
      g.fill();
    }
    this.hit(no.x, no.y, n.r * 0.2, 'Nukleolus (Ribosomen-Fabrik)');
    this.hit(n.x, n.y, n.r, 'Zellkern');
  }
  /** Zwei Zentriolen im rechten Winkel: kurze Zylinder aus neun Mikrotubuli-Bündeln */
  private centrioles(g: CanvasRenderingContext2D, cs: P, t: number) {
    const rot = 0.5 + 0.15 * Math.sin(t * 0.1);
    for (const [dx, dy, a] of [[-2.2, 0.5, 0], [2.6, -1.6, Math.PI / 2]] as const) {
      g.save(); g.translate(cs.x + dx, cs.y + dy); g.rotate(rot + a);
      g.fillStyle = A('150,215,255', 0.55); g.strokeStyle = A('225,245,255', 0.95); g.lineWidth = 0.8;
      g.beginPath(); g.rect(-3.4, -1.7, 6.8, 3.4); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-3.4, -0.55); g.lineTo(3.4, -0.55); g.moveTo(-3.4, 0.55); g.lineTo(3.4, 0.55); g.stroke();
      g.restore();
    }
  }
  /** Golgi als Stapel flacher, leicht gebogener Zisternen mit verdickten Rändern */
  private golgiStack(g: CanvasRenderingContext2D, cisternae: number, go: P, t: number) {
    g.save(); g.translate(go.x + 4, go.y); g.rotate(-0.5);
    for (let i = 0; i < cisternae; i++) {
      const L = this.RY * (0.3 - Math.abs(i - (cisternae - 1) / 2) * 0.025), y = (i - (cisternae - 1) / 2) * 5.2, bend = 5 + 0.6 * Math.sin(t * 0.2 + i);
      const col = i < cisternae / 2 ? '255,190,110' : '255,150,120';
      g.strokeStyle = A(col, 0.35); g.lineWidth = 4.2;
      g.beginPath(); g.moveTo(-L, y + bend); g.quadraticCurveTo(0, y - bend, L, y + bend); g.stroke();
      g.strokeStyle = A(col, 0.95); g.lineWidth = 1.7; g.stroke();
      g.fillStyle = A(col, 0.95);
      g.beginPath(); g.arc(-L, y + bend, 2.1, 0, TAU); g.arc(L, y + bend, 2.1, 0, TAU); g.fill();
    }
    g.restore();
  }
  /** Kernporen sichtbar: Durchlässe in der Doppelhülle, gleichmäßig verteilt */
  private nuclearPores(g: CanvasRenderingContext2D, pores: number, n: { x: number; y: number; r: number }, t: number) {
    for (let q = 0; q < pores; q++) {
      const a = (q / pores) * TAU + 0.2, x = n.x + Math.cos(a) * n.r * 1.035, y = n.y + Math.sin(a) * n.r * 1.035;
      g.save(); g.translate(x, y); g.rotate(a);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = A('60,28,60', 1); g.fillRect(-2.6, -1.9, 5.2, 3.8);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = A('240,205,255', 0.95);
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(0, s * 2.5, 2.7, 1.1, 0, 0, TAU); g.fill(); }
      // Fracht wandert hindurch (mRNA hinaus, Proteine hinein)
      const f = (t * 0.25 + q * 0.31) % 1, dir = q % 2 ? 1 : -1;
      g.fillStyle = q % 2 ? A('255,170,215', Math.sin(f * Math.PI)) : A('255,230,150', Math.sin(f * Math.PI));
      g.beginPath(); g.arc(dir * (f - 0.5) * 13, 0, 1, 0, TAU); g.fill();
      g.restore();
      this.hit(x, y, 3, 'Kernpore');
    }
  }
  /** Chromatin im runden Kern */
  private coilRound(g: CanvasRenderingContext2D, n: { x: number; y: number; r: number }, c: number, t: number) {
    let x = n.x + Math.cos(c * 2.1) * n.r * 0.45, y = n.y + Math.sin(c * 1.7) * n.r * 0.4, a = c * 1.9;
    const P: [number, number][] = [];
    for (let s = 0; s <= 26; s++) {
      a += Math.sin(s * 0.7 + c * 3) * 0.55 + 0.035 * Math.sin(t * 0.12 + c * 1.3 + s * 0.15);
      x += Math.cos(a) * n.r * 0.06; y += Math.sin(a) * n.r * 0.06;
      const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy);
      if (d > n.r * 0.85) { x = n.x + (dx / d) * n.r * 0.85; y = n.y + (dy / d) * n.r * 0.85; a += 2; }
      P.push([x, y]);
    }
    g.beginPath(); g.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
    g.stroke();
  }
  // ---------- nur Eukaryot ----------
  private drawEuk3(g: CanvasRenderingContext2D, sc: CellScene, t: number, n: { x: number; y: number; r: number }) {
    const { C, RX, RY } = this;
    // Glattes ER: geschwungene Röhren ohne Ribosomen, unter dem Kern
    const se = { x: n.x + n.r * 0.1, y: n.y + n.r * 1.6 };
    g.lineCap = 'round';
    sc.ser.forEach((l, b) => {
      const x0 = se.x - n.r * 0.8 + b * n.r * 0.45, y0 = se.y + (b % 2) * n.r * 0.12, w = 0.08 * Math.sin(t * 0.15 + b);
      g.strokeStyle = A(rankOr(l, '120,235,200'), l.pulse ? 0.45 + 0.3 * Math.sin(t * 3) : 0.7); g.lineWidth = 2.6 * Math.min(1.4, l.w);
      g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + n.r * 0.2, y0 - n.r * (0.35 + w), x0 + n.r * 0.45, y0 + n.r * (0.3 - w), x0 + n.r * 0.6 * l.len, y0 - n.r * 0.05); g.stroke();
      g.beginPath(); g.moveTo(x0 + n.r * 0.28, y0 - n.r * 0.05); g.quadraticCurveTo(x0 + n.r * 0.3, y0 + n.r * (0.35 + w), x0 + n.r * 0.12, y0 + n.r * 0.45); g.stroke();
      this.hit(x0 + n.r * 0.3, y0, 8, 'Glattes ER');
    });
    // Lysosomen: dunkle magentafarbene Bläschen mit Enzym-Punkten
    sc.lyso.forEach((l, i) => {
      const q = LYSO[i];
      const x = C.x + RX * (q.u + 0.04 * Math.sin(t * 0.12 + q.p)), y = C.y + RY * (q.v + 0.05 * Math.cos(t * 0.1 + q.p)), r = RY * 0.075 * (0.8 + 0.25 * l.len);
      const lg = g.createRadialGradient(x, y, 0, x, y, r);
      lg.addColorStop(0, A('120,40,110', 0.7)); lg.addColorStop(1, A('200,80,170', 0.35));
      g.fillStyle = lg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.strokeStyle = A(rankOr(l, '240,120,210'), l.pulse ? 0.6 + 0.3 * Math.sin(t * 3) : 0.9); g.lineWidth = 1.3 * Math.min(1.4, l.w); g.stroke();
      for (let k = 0; k < 4; k++) { g.fillStyle = A('255,180,235', 0.8); g.beginPath(); g.arc(x + Math.cos(k * 1.7 + t * 0.4) * r * 0.45, y + Math.sin(k * 1.7 + t * 0.4) * r * 0.45, 1, 0, TAU); g.fill(); }
      this.hit(x, y, r, 'Lysosom');
    });
    // Peroxisomen: kleine goldgrüne Bläschen mit Kristallkern
    for (let i = 0; i < sc.perox; i++) {
      const q = PEROX[i], x = C.x + RX * (q.u + 0.03 * Math.sin(t * 0.14 + q.p)), y = C.y + RY * (q.v + 0.04 * Math.cos(t * 0.12 + q.p)), r = RY * 0.055;
      g.fillStyle = A('170,190,60', 0.35); g.strokeStyle = A('220,235,120', 0.9); g.lineWidth = 1.1;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
      g.save(); g.translate(x, y); g.rotate(q.p); g.fillStyle = A('245,250,190', 0.9); g.fillRect(-1.3, -1.3, 2.6, 2.6); g.restore();
      this.hit(x, y, r, 'Peroxisom');
    }
    this.symbionts(g, sc, t);
    // Globine: kleine rote Punkte nahe der Membran
    for (let i = 0; i < sc.globins; i++) {
      const q = GLOB[i], p = this.mem(q.a + 0.02 * Math.sin(t * 0.2 + q.p), t, q.k), tw = 0.6 + 0.4 * Math.sin(t * 1.3 + q.p);
      g.fillStyle = A('235,70,80', tw); g.beginPath(); g.arc(p.x, p.y, 2.4, 0, TAU); g.fill();
      this.hit(p.x, p.y, 3, 'Globine (binden Sauerstoff)');
    }
  }

  /** Endosymbionten (Punkt 274e): jeder in einer eigenen Hülle der Wirtszelle */
  private symbionts(g: CanvasRenderingContext2D, sc: CellScene, t: number) {
    const { C, RX, RY } = this;
    const each = (id: 'chromatophor' | 'chlorella' | 'nitroplast', name: string, r: number, draw: () => void) => {
      for (let i = 0; i < sc.symb[id]; i++) {
        const q = SYMB[id][i], x = C.x + RX * (q.u + 0.03 * Math.sin(t * 0.09 + q.p)), y = C.y + RY * (q.v + 0.04 * Math.cos(t * 0.08 + q.p));
        g.save(); g.translate(x, y); g.rotate(q.p + 0.2 * Math.sin(t * 0.07 + q.p));
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = A('20,24,26', 0.75); g.beginPath(); g.arc(0, 0, r + 2.5, 0, TAU); g.fill();
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = A(this.mood.mem[2], 0.45); g.lineWidth = 0.8; g.setLineDash([2.5, 1.5]); g.beginPath(); g.arc(0, 0, r + 2.5, 0, TAU); g.stroke(); g.setLineDash([]);
        draw(); g.restore();
        this.hit(x, y, r + 2, name);
      }
    };
    // Chromatophor: blaugrüne, gebogene Wurst mit Thylakoiden
    each('chromatophor', 'Chromatophor (aufgenommenes Cyanobakterium)', 8, () => {
      g.lineCap = 'round';
      g.strokeStyle = A('40,170,165', 0.75); g.lineWidth = 6.5; g.beginPath(); g.arc(0, 1.5, 5, Math.PI * 0.95, Math.PI * 2.05); g.stroke();
      g.strokeStyle = A('130,255,240', 0.95); g.lineWidth = 0.8;
      for (const rr of [3.2, 5, 6.8]) { g.beginPath(); g.arc(0, 1.5, rr, Math.PI, Math.PI * 2); g.stroke(); }
    });
    // Chlorella: grüne Kugel mit becherförmigem Chloroplasten
    each('chlorella', 'Chlorella (Grünalge als Gast)', 7.5, () => {
      g.fillStyle = A('70,170,40', 0.45); g.strokeStyle = A('170,250,110', 0.95); g.lineWidth = 1.1;
      g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); g.fill(); g.stroke();
      g.strokeStyle = A('110,225,60', 0.95); g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 4.8, 0.1, Math.PI - 0.1); g.stroke();
      g.fillStyle = A('230,255,190', 0.95); g.beginPath(); g.arc(0, 4.6, 1.3, 0, TAU); g.fill();
    });
    // Nitroplast: runder, goldener Körper mit Doppelhülle
    each('nitroplast', 'Nitroplast (bindet Stickstoff)', 7, () => {
      g.fillStyle = A('220,150,60', 0.5); g.strokeStyle = A('255,215,140', 0.95); g.lineWidth = 1.2;
      g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); g.stroke();
      g.lineWidth = 0.7; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.stroke();
      g.fillStyle = A('255,240,200', 0.95);
      for (const s of [-1.7, 1.7]) { g.beginPath(); g.arc(s, 0, 1.5, 0, TAU); g.fill(); }
    });
  }

  // ---------- Membran-Anbauten ----------
  private drawTransporters(g: CanvasRenderingContext2D, sc: CellScene, t: number) {
    type T = { fat: boolean; isle: boolean; l?: Look };
    const list: T[] = [];
    const nS = Math.min(24, sc.sugarT.length * 2);
    for (let i = 0; i < nS; i++) list.push({ fat: false, isle: false, l: sc.sugarT[i >> 1] });
    // Fettsäure-Transporter und Inseln gleichmäßig dazwischen
    const extra: T[] = [...sc.fatT.map((l) => ({ fat: true, isle: false, l })), ...Array.from({ length: sc.islands }, () => ({ fat: false, isle: true }))];
    extra.forEach((e, j) => list.splice(Math.min(list.length, Math.round(((j + 0.5) * (list.length + extra.length)) / Math.max(1, extra.length))), 0, e));
    const N = list.length;
    const speed = sc.sugar ? 0.2 + 0.25 * sc.atpCov : 0;
    list.forEach((tr, i) => {
      const th = (i / Math.max(1, N)) * TAU + 0.15, p = this.mem(th, t, 1), q = this.mem(th + 0.01, t, 1);
      const tx = q.x - p.x, ty = q.y - p.y, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
      const tw = 0.5 + 0.5 * Math.sin(t * 1.2 + i * 1.7);
      const base = tr.isle ? '255,225,74' : tr.fat ? '205,240,110' : '255,215,120';
      const cc = rankOr(tr.l, tr.fat ? '200,235,100' : '255,215,110');
      const sz = tr.l ? Math.min(1.5, 0.8 + 0.25 * tr.l.w) : 1;
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(ny, nx)); g.scale(sz, sz);
      const glow = tr.l?.pulse ? 0.3 + 0.5 * Math.abs(Math.sin(t * 2.5 + i)) : 0.35 + tw * 0.3;
      const tg = g.createRadialGradient(0, 0, 0, 0, 0, 11);
      tg.addColorStop(0, A(cc, glow)); tg.addColorStop(1, A('255,190,80', 0));
      g.fillStyle = tg; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
      g.fillStyle = A(tr.l && tr.l.color >= 1 ? cc : base, 0.95);
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(0, s * 2.6, 5.5, 1.9, 0, 0, TAU); g.fill(); }
      if (tr.isle) { g.beginPath(); g.arc(0, 6.5, 1.8, 0, TAU); g.arc(0, -6.5, 1.8, 0, TAU); g.fill(); }
      if (speed > 0) {
        const f = (t * speed + i * 0.37) % 1;
        if (f < 0.6) { const u = f / 0.6; g.fillStyle = tr.fat ? A('235,255,170', Math.sin(u * Math.PI)) : A('255,250,210', Math.sin(u * Math.PI)); g.beginPath(); g.arc(9 - u * 18, 0, 1.8, 0, TAU); g.fill(); }
      }
      g.restore();
      this.hit(p.x, p.y, 5, tr.isle ? 'Transporter-Insel (Meilenstein Membran)' : tr.fat ? 'Fettsäure-Transporter' : 'Zucker-Transporter');
    });
  }
  private drawFlagella(g: CanvasRenderingContext2D, sc: CellScene, t: number, W: number) {
    const { RX, RY, S } = this;
    g.lineCap = 'round';
    const col = sc.flag.color >= 1 ? RANK[sc.flag.color % RANK.length] : '170,255,240';
    // rundum begeißelt (Spezialisierung, Bakterium): viele kurze, dünne Geißeln
    if (sc.flag.peri) {
      for (let i = 0; i < 8; i++) {
        const th = 1.1 + (i / 8) * TAU, base = this.mem(th, t, 1), out = this.mem(th, t, 1.6);
        const dx = out.x - base.x, dy = out.y - base.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        g.strokeStyle = A(col, 0.55); g.lineWidth = 0.9; g.beginPath();
        for (let s = 0; s <= 20; s++) { const u = s / 20, wv = Math.sin(u * 12 - t * 5 * sc.flag.speed + i) * 2.5 * u; const x = base.x + dx * u + nx * wv, y = base.y + dy * u + ny * wv; if (s) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
      }
    }
    const offs = S === 1 ? [-0.25, 0.25].slice(0, sc.flag.n) : sc.flag.n === 2 ? [-0.12, 0.12] : sc.flag.n ? [0] : [];
    const layers: [number, number][] = S === 1 ? [[3, 0.18], [1, 0.85]] : [[7, 0.1], [3, 0.25], [1.3, 0.8]];
    for (const off of offs) {
      const base = this.mem(off, t, 1);
      for (const [w, a] of layers) {
        g.strokeStyle = A(col, a); g.lineWidth = w * Math.min(1.8, sc.flag.w);
        g.beginPath();
        for (let s = 0; s <= 50; s++) {
          const u = s / 50;
          const x = base.x + u * Math.min(RX * (S === 1 ? 0.75 : 0.55), W - base.x - 8);
          const y = base.y + off * RY * 0.6 * u + Math.sin(u * (S === 1 ? 14 : 8) - t * (S === 1 ? 5 : 3.2) * sc.flag.speed) * RY * (S === 1 ? 0.06 : 0.09) * u;
          if (s) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.stroke();
      }
      this.hit(base.x + 25, base.y + off * RY * 0.3, 10, S === 1 ? 'Geißel' : 'Geißel (9+2)');
    }
  }
}

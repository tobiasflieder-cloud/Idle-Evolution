<svelte:options namespace="svg" />

<script lang="ts">
  // v0.59.0 (Punkt 242): Die Zelle lebt. Liegt im SVG der Zelle (zoomt in der Vollbild-Ansicht mit) und bewegt:
  // - die Membran: Pfade mit data-memb (Grundform) wabern leicht und atmen, alle Schichten im selben Takt;
  // - Organellen: Elemente mit data-move gleiten (Mitochondrien), treiben (Lysosomen, Tröpfchen, Plasmide),
  //   schwanken (Golgi, ER), zittern (Brownsche Bewegung, Prokaryot), kreisen mit der Zytoplasma-Strömung
  //   (nur Eukaryoten) oder funkeln (Ribosomen am ER);
  // - Exozytose: Vesikel wandern vom Golgi zur Membran und verschmelzen dort.
  // Alles mit überlagerten Sinus-Bewegungen, ohne gerade Wege und ruckartige Starts. 30 Bilder/s, Pause außerhalb
  // des Bildes; bei „aus“ steht das Lehrbuch-Bild in Ausgangslage.
  import { onMount } from 'svelte';
  import { frameLoop, type Frame } from '../frameLoop';

  type P = { x: number; y: number };
  let { exo = null, calm = false }: {
    /** Vesikel vom Golgi (from) zur Membran (to); null = keine */
    exo?: { from: P[]; to: P[]; n: number } | null;
    /** Mangel: alles langsamer */
    calm?: boolean;
  } = $props();

  let root = $state<SVGGElement>();
  const NS = 'http://www.w3.org/2000/svg';
  const N = 72;
  const s = Math.sin;

  onMount(() => {
    const g = root!;
    const svg = g.ownerSVGElement!;
    const helper = document.createElementNS(NS, 'path');
    helper.setAttribute('visibility', 'hidden');
    g.appendChild(helper);

    // ---------- Membran ----------
    interface Shape { pts: P[]; nrm: P[]; ang: number[] }
    const shapes = new Map<string, Shape>();
    function shape(d: string): Shape | null {
      const hit = shapes.get(d);
      if (hit) return hit;
      helper.setAttribute('d', d);
      let len = 0;
      try { len = helper.getTotalLength(); } catch { return null; }
      if (!(len > 0)) return null;
      const pts: P[] = [];
      for (let i = 0; i < N; i++) { const q = helper.getPointAtLength((i / N) * len); pts.push({ x: q.x, y: q.y }); }
      const cx = pts.reduce((a, p) => a + p.x, 0) / N, cy = pts.reduce((a, p) => a + p.y, 0) / N;
      const rx = Math.max(...pts.map((p) => Math.abs(p.x - cx))) || 1, ry = Math.max(...pts.map((p) => Math.abs(p.y - cy))) || 1;
      const nrm = pts.map((p, i) => {
        const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
        let nx = b.y - a.y, ny = -(b.x - a.x);
        const l = Math.hypot(nx, ny) || 1;
        nx /= l; ny /= l;
        if (nx * (p.x - cx) + ny * (p.y - cy) < 0) { nx = -nx; ny = -ny; }
        return { x: nx, y: ny };
      });
      // Winkel auf die gestauchte Ellipse bezogen: innere und äußere Schichten wabern gleich
      const ang = pts.map((p) => Math.atan2((p.y - cy) / ry, (p.x - cx) / rx));
      const sh = { pts, nrm, ang };
      if (shapes.size > 40) shapes.clear();
      shapes.set(d, sh);
      return sh;
    }
    /** Auslenkung der Membran nach außen bei Winkel a: überlagerte Wellen und langsames Atmen */
    const wob = (a: number, t: number) => 0.55 * s(3 * a + 0.9 * t) + 0.35 * s(5 * a - 1.3 * t + 1.7) + 0.25 * s(2 * a + 0.5 * t + 0.6) + 0.12 * s(7 * a + 1.9 * t);
    const f1 = (x: number) => x.toFixed(1);
    function closed(p: P[]): string {
      const n = p.length;
      let d = `M${f1(p[0].x)} ${f1(p[0].y)}`;
      for (let i = 0; i < n; i++) {
        const p0 = p[(i + n - 1) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
        d += `C${f1(p1.x + (p2.x - p0.x) / 6)} ${f1(p1.y + (p2.y - p0.y) / 6)} ${f1(p2.x - (p3.x - p1.x) / 6)} ${f1(p2.y - (p3.y - p1.y) / 6)} ${f1(p2.x)} ${f1(p2.y)}`;
      }
      return d + 'Z';
    }

    // ---------- Organellen ----------
    let membs: SVGPathElement[] = [];
    let movers: SVGElement[] = [];
    let dirty = true;
    const mo = new MutationObserver(() => (dirty = true));
    mo.observe(svg, { childList: true, subtree: true });
    function collect() {
      dirty = false;
      membs = [...svg.querySelectorAll<SVGPathElement>('path[data-memb]')];
      movers = [...svg.querySelectorAll<SVGElement>('[data-move]')];
    }
    const num = (el: Element, k: string, d = 0) => { const v = el.getAttribute(k); return v === null ? d : Number(v); };
    function move(el: SVGElement, t: number, amp: number) {
      const kind = el.getAttribute('data-move');
      const i = num(el, 'data-i');
      const ph = i * 1.93 + 0.7;
      const [cx, cy] = (el.getAttribute('data-c') ?? '0 0').split(' ').map(Number);
      let dx = 0, dy = 0, rot = 0;
      switch (kind) {
        case 'glide': // Mitochondrien: weite, langsame Bahnen, leichtes Drehen
          dx = 3.4 * s(0.19 * t + ph) + 1.1 * s(0.47 * t + 2 * ph); dy = 2.2 * s(0.15 * t + 1.3 * ph) + 0.7 * s(0.53 * t + ph); rot = 6 * s(0.11 * t + ph); break;
        case 'drift': // Bläschen und Tröpfchen
          dx = 1.6 * s(0.23 * t + ph) + 0.6 * s(0.61 * t + 2 * ph); dy = 1.3 * s(0.2 * t + 1.7 * ph) + 0.5 * s(0.7 * t + ph); break;
        case 'sway': // Membranstapel (Golgi, ER) schwanken nur
          dx = 0.7 * s(0.3 * t + ph); dy = 0.5 * s(0.26 * t + 2 * ph); rot = 2.2 * s(0.21 * t + ph); break;
        case 'jitter': // Brownsche Bewegung kleiner Teilchen (Prokaryot: kein Strömen)
          dx = 0.9 * s(0.9 * t + ph) + 0.5 * s(2.1 * t + 3 * ph); dy = 0.8 * s(1.1 * t + 2 * ph) + 0.4 * s(2.3 * t + ph); break;
        case 'orbit': { // Zytoplasma-Strömung: langsam im Kreis um die Zellmitte (Aktin/Myosin, nur Eukaryoten)
          const [ox, oy, rx, ry] = (el.getAttribute('data-orbit') ?? '0 0 1 1').split(' ').map(Number);
          const u = (cx - ox) / rx, v = (cy - oy) / ry;
          const a = 0.045 * t, ca = Math.cos(a), sa = Math.sin(a);
          dx = (u * ca - v * sa) * rx + ox - cx + 0.6 * s(0.8 * t + ph);
          dy = (u * sa + v * ca) * ry + oy - cy + 0.5 * s(0.9 * t + 2 * ph);
          amp = 1;
          break;
        }
        case 'twinkle': { // Ribosomen am ER funkeln kurz auf
          const k = Math.max(0, s(1.3 * t + ph * 2.1));
          el.setAttribute('opacity', (0.55 + 0.45 * k * k * k).toFixed(2));
          return;
        }
      }
      dx *= amp; dy *= amp; rot *= amp;
      el.setAttribute('transform', rot ? `translate(${f1(dx)} ${f1(dy)}) rotate(${rot.toFixed(1)} ${f1(cx)} ${f1(cy)})` : `translate(${f1(dx)} ${f1(dy)})`);
    }

    // ---------- Exozytose ----------
    interface Ves { el: SVGCircleElement; ring: SVGCircleElement; ph: 'go' | 'fuse' | 'wait'; u: number; a: P; b: P; c: P; w: number }
    const ves: Ves[] = [];
    for (let i = 0; i < 3; i++) {
      const el = g.appendChild(document.createElementNS(NS, 'circle')) as SVGCircleElement;
      el.setAttribute('fill', 'var(--r-enzym)'); el.setAttribute('fill-opacity', '0.45'); el.setAttribute('stroke', 'var(--r-enzym)'); el.setAttribute('stroke-width', '0.7'); el.setAttribute('opacity', '0');
      const ring = g.appendChild(document.createElementNS(NS, 'circle')) as SVGCircleElement;
      ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', 'var(--r-enzym)'); ring.setAttribute('stroke-width', '0.8'); ring.setAttribute('opacity', '0');
      ves.push({ el, ring, ph: 'wait', u: 0, a: { x: 0, y: 0 }, b: { x: 0, y: 0 }, c: { x: 0, y: 0 }, w: 0.5 + i * 1.3 });
    }
    /** Ziel auf die Membran legen (nächster Punkt der Zytoplasma-Grenze, knapp innen) */
    function onMembrane(q: P): P {
      const el = membs.find((m) => m.getAttribute('data-name') === 'Zytoplasma');
      const sh = el && shape(el.getAttribute('data-memb') ?? '');
      if (!sh) return q;
      let best = 0, bd = Infinity;
      sh.pts.forEach((p, i) => { const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (d < bd) { bd = d; best = i; } });
      const p = sh.pts[best], n = sh.nrm[best];
      return { x: p.x - n.x * 2, y: p.y - n.y * 2 };
    }
    function route(v: Ves) {
      const e = exo!;
      v.a = e.from[Math.floor(Math.random() * e.from.length)];
      v.b = onMembrane(e.to[Math.floor(Math.random() * e.to.length)]);
      const mx = (v.a.x + v.b.x) / 2, my = (v.a.y + v.b.y) / 2, k = (Math.random() - 0.5) * 24;
      const l = Math.hypot(v.b.x - v.a.x, v.b.y - v.a.y) || 1;
      v.c = { x: mx - ((v.b.y - v.a.y) / l) * k, y: my + ((v.b.x - v.a.x) / l) * k };
      v.u = 0; v.ph = 'go';
    }
    function vesicles(dt: number, t: number) {
      const n = exo ? Math.min(3, exo.n) : 0;
      ves.forEach((v, i) => {
        if (i >= n) { v.el.setAttribute('opacity', '0'); v.ring.setAttribute('opacity', '0'); return; }
        if (v.ph === 'wait') { v.w -= dt; if (v.w <= 0) route(v); else return; }
        if (v.ph === 'go') {
          v.u += dt / 5;
          if (v.u >= 1) { v.ph = 'fuse'; v.u = 0; }
          const e = v.u * v.u * (3 - 2 * v.u); // sanft anfahren und abbremsen
          const x = (1 - e) * (1 - e) * v.a.x + 2 * (1 - e) * e * v.c.x + e * e * v.b.x + 0.8 * s(7 * e + i);
          const y = (1 - e) * (1 - e) * v.a.y + 2 * (1 - e) * e * v.c.y + e * e * v.b.y + 0.6 * s(9 * e + 2 * i);
          v.el.setAttribute('cx', f1(x)); v.el.setAttribute('cy', f1(y)); v.el.setAttribute('r', '2.2');
          v.el.setAttribute('opacity', Math.min(1, v.u * 5).toFixed(2));
          return;
        }
        // Verschmelzen mit der Membran: Bläschen flacht ab, Inhalt geht nach außen (kleiner Ring)
        v.u += dt / 0.9;
        const k = Math.min(1, v.u);
        v.el.setAttribute('r', (2.2 + 1.6 * k).toFixed(2));
        v.el.setAttribute('opacity', (1 - k).toFixed(2));
        v.ring.setAttribute('cx', f1(v.b.x)); v.ring.setAttribute('cy', f1(v.b.y));
        v.ring.setAttribute('r', (2 + 6 * k).toFixed(2));
        v.ring.setAttribute('opacity', (0.7 * (1 - k)).toFixed(2));
        if (k >= 1) { v.ph = 'wait'; v.w = 0.8 + Math.random() * 2.4 + 0 * t; v.ring.setAttribute('opacity', '0'); }
      });
    }

    function draw(f: Frame) {
      if (dirty) collect();
      const t = f.t * (calm ? 0.5 : 1);
      const amp = f.mode === 'reduziert' ? 0.6 : 1;
      const breath = 0.7 * s(0.75 * t);
      for (const el of membs) {
        const sh = shape(el.getAttribute('data-memb') ?? '');
        if (!sh) continue;
        const p = sh.pts.map((q, i) => { const o = amp * (1.1 * wob(sh.ang[i], t) + breath); return { x: q.x + sh.nrm[i].x * o, y: q.y + sh.nrm[i].y * o }; });
        el.setAttribute('d', closed(p));
      }
      for (const el of movers) move(el, t, amp);
      vesicles(f.dt * (f.mode === 'reduziert' ? 0.5 : 1) * (calm ? 0.5 : 1), t);
    }
    function reset() {
      collect();
      for (const el of membs) el.setAttribute('d', el.getAttribute('data-memb') ?? '');
      for (const el of movers) { if (el.getAttribute('data-move') === 'twinkle') el.removeAttribute('opacity'); else el.removeAttribute('transform'); }
      for (const v of ves) { v.el.setAttribute('opacity', '0'); v.ring.setAttribute('opacity', '0'); }
    }
    const stop = frameLoop(svg, draw, reset);
    return () => { stop(); mo.disconnect(); };
  });
</script>

<g bind:this={root} class="motion" pointer-events="none" aria-hidden="true"></g>

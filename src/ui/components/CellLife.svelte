<svelte:options namespace="svg" />

<script lang="ts">
  // Bewegung in der Zelle (Feedback 166): Bausteine in Brownscher Bewegung, Glukose-Aufnahme an den
  // Transportern, wachsende Aminosäure-Ketten an Ribosomen, ATP-Funken, ab Eukaryot Zytoplasmaströmung
  // und Vesikel vom ER zum Golgi. Liegt im SVG der Zelle, daher zoomt die Vollbild-Ansicht mit.
  // Leistung: höchstens rund 70 Teilchen, Elemente werden einmal angelegt und nur verschoben (kein
  // Svelte-Zustand je Bild), Pause, wenn die Zelle nicht sichtbar ist oder die App im Hintergrund läuft.
  // Dichte nach Spielzustand: mehr Teilchen bei hoher Rate, sichtbar weniger bei Mangel.
  import { onMount } from 'svelte';
  import { store, animMode } from '../game.svelte';

  type P = { x: number; y: number };
  let {
    inner,
    avoid = null,
    ports = [],
    ribos = [],
    atp,
    stream = false,
    vesicle = null,
    lipids = false,
    oxygen = false,
  }: {
    /** Zellinneres als Ellipse */
    inner: { cx: number; cy: number; rx: number; ry: number };
    /** Bereich, den die Teilchen meiden (Zellkern) */
    avoid?: { x: number; y: number; r: number } | null;
    /** Zucker-Transporter auf der Membran; top: oben (Glukose kommt von oben) */
    ports?: (P & { top: boolean })[];
    /** Ribosomen, an denen Ketten wachsen (höchstens 6) */
    ribos?: P[];
    /** Wo ATP entsteht (Zytoplasma bzw. Mitochondrium) */
    atp: { cx: number; cy: number; rx: number; ry: number };
    /** Zytoplasmaströmung (nur Eukaryot) */
    stream?: boolean;
    /** Vesikel vom ER zum Golgi (nur Eukaryot) */
    vesicle?: { from: P; to: P } | null;
    lipids?: boolean;
    oxygen?: boolean;
  } = $props();

  let root = $state<SVGGElement>();
  const NS = 'http://www.w3.org/2000/svg';
  type Kind = 'glc' | 'aa' | 'nuc' | 'lip' | 'o2';
  const COLOR: Record<Kind, string> = {
    glc: 'var(--r-glukose)', aa: 'var(--r-aminosaeure)', nuc: 'var(--r-nukleotid)', lip: 'var(--r-lipid)', o2: 'var(--r-sauerstoff)',
  };
  interface Particle { kind: Kind; x: number; y: number; vx: number; vy: number; life: number; age: number; out: boolean; tx: number; ty: number; el: SVGCircleElement; on: boolean }

  const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
  function insideEll(x: number, y: number, k = 1) {
    const dx = (x - inner.cx) / (inner.rx * k), dy = (y - inner.cy) / (inner.ry * k);
    return dx * dx + dy * dy <= 1;
  }
  function randInside(): P {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.92;
      const p = { x: inner.cx + Math.cos(a) * r * inner.rx, y: inner.cy + Math.sin(a) * r * inner.ry };
      if (!avoid || Math.hypot(p.x - avoid.x, p.y - avoid.y) > avoid.r + 3) return p;
    }
    return { x: inner.cx + inner.rx * 0.6, y: inner.cy };
  }

  /** Ziel-Anzahl je Sorte aus dem Spielzustand (alle 0,5 s neu) */
  function targets(mode: 'an' | 'reduziert'): Record<Kind, number> {
    const L = store.s.live;
    const k = mode === 'an' ? 1 : 0.3;
    const atpCov = L.atpDemand > 0 ? clamp(L.atpSupply / L.atpDemand, 0, 1) : 1;
    const glc = L.sugarUptake > 0 ? 3 + 15 * atpCov : 1;
    const aaHave = (L.aminoProd ?? 0) + (L.aminoImport ?? 0);
    const aaCov = L.riboMax > 0 ? clamp(aaHave / L.riboMax, 0, 1) : aaHave > 0 ? 1 : 0;
    const aa = aaHave > 0 ? 3 + 13 * aaCov : 0;
    const lg = (x: number) => clamp(Math.log10(x + 1) / 6, 0, 1);
    const nuc = L.nucleotideRate > 0 ? 3 + 7 * lg(L.nucleotideRate) : 0;
    const lip = lipids && L.lipidRate > 0 ? 3 + 6 * lg(L.lipidRate) : 0;
    const o2 = oxygen && L.o2Used > 0 ? 4 + 6 * lg(L.o2Used) : 0;
    const r = (x: number) => Math.round(x * k);
    return { glc: r(glc), aa: r(aa), nuc: r(nuc), lip: r(lip), o2: r(o2) };
  }
  /** Tempo, mit dem Ketten an den Ribosomen wachsen (Aminosäure-Deckung) und ATP-Funken entstehen (ATP-Deckung) */
  function rates() {
    const L = store.s.live;
    const aaHave = (L.aminoProd ?? 0) + (L.aminoImport ?? 0);
    const aaCov = L.riboMax > 0 ? clamp(aaHave / L.riboMax, 0.05, 1) : 0.3;
    const atpCov = L.atpDemand > 0 ? clamp(L.atpSupply / L.atpDemand, 0.05, 1) : 1;
    return { chain: aaCov, spark: L.atpSupply > 0 ? atpCov : 0 };
  }

  onMount(() => {
    const g = root!;
    const svg = g.ownerSVGElement;
    const pool: Particle[] = [];
    const chains: { el: SVGPathElement; p: P; dir: number; n: number; t: number }[] = [];
    const sparks: { el: SVGPathElement; t: number; on: boolean }[] = [];
    const vesicles: { el: SVGCircleElement; t: number; on: boolean }[] = [];

    function mk<T extends SVGElement>(tag: string, attrs: Record<string, string>): T {
      const e = document.createElementNS(NS, tag) as T;
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      g.appendChild(e);
      return e;
    }
    function spawn(p: Particle) {
      p.age = 0;
      p.life = 4 + Math.random() * 6;
      p.vx = gauss() * 4; p.vy = gauss() * 4;
      if (p.kind === 'glc' && ports.length > 0 && Math.random() < 0.7) {
        // Glukose kommt von außen an einen Transporter und wandert hinein
        const t = ports[Math.floor(Math.random() * ports.length)];
        p.out = true;
        p.tx = t.x; p.ty = t.y;
        p.x = t.x + gauss() * 6; p.y = t.y + (t.top ? -1 : 1) * (12 + Math.random() * 8);
      } else {
        p.out = false;
        const q = randInside();
        p.x = q.x; p.y = q.y;
      }
      p.el.setAttribute('cx', p.x.toFixed(1)); p.el.setAttribute('cy', p.y.toFixed(1));
    }
    function particle(kind: Kind): Particle {
      const el = mk<SVGCircleElement>('circle', { r: ({ glc: '1.8', aa: '1.6', nuc: '1.6', lip: '2', o2: '1.2' } as Record<Kind, string>)[kind], fill: COLOR[kind], opacity: '0' });
      const p: Particle = { kind, x: 0, y: 0, vx: 0, vy: 0, life: 0, age: 0, out: false, tx: 0, ty: 0, el, on: false };
      pool.push(p);
      return p;
    }
    // Ketten an Ribosomen: Perlen als gestrichelter Pfad (runde Enden, Lücke = eine Aminosäure)
    for (const r of ribos.slice(0, 6)) {
      const el = mk<SVGPathElement>('path', { fill: 'none', stroke: 'var(--r-aminosaeure)', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-dasharray': '0.01 2.6', opacity: '0.9' });
      chains.push({ el, p: r, dir: Math.random() * Math.PI * 2, n: Math.floor(Math.random() * 6), t: Math.random() });
    }
    for (let i = 0; i < 5; i++) sparks.push({ el: mk<SVGPathElement>('path', { fill: 'var(--r-atp)', opacity: '0' }), t: 0, on: false });
    if (vesicle) for (let i = 0; i < 3; i++) vesicles.push({ el: mk<SVGCircleElement>('circle', { r: '1.8', fill: 'var(--r-enzym)', 'fill-opacity': '0.5', stroke: 'var(--r-enzym)', 'stroke-width': '0.6', opacity: '0' }), t: i / 3, on: true });

    let want = targets('an');
    let mode = animMode();
    let since = 1;
    let visible = true;
    let raf = 0;
    let last = performance.now();

    function setActive(kind: Kind, n: number) {
      const list = pool.filter((p) => p.kind === kind);
      while (list.length < n) list.push(particle(kind));
      list.forEach((p, i) => {
        const on = i < n;
        if (on && !p.on) { spawn(p); p.on = true; }
        if (!on && p.on) { p.on = false; p.el.setAttribute('opacity', '0'); }
      });
    }

    let drawnAt = 0;
    function frame(now: number) {
      raf = 0;
      // v0.59.0 (Punkt 242): höchstens rund 30 Bilder pro Sekunde (Akku)
      if (now - drawnAt < 31) { if (visible && document.visibilityState === 'visible') raf = requestAnimationFrame(frame); return; }
      drawnAt = now;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      since += dt;
      if (since > 0.5) {
        since = 0;
        mode = animMode();
        if (mode === 'aus') { stop(); return; }
        want = targets(mode);
        (Object.keys(want) as Kind[]).forEach((k) => setActive(k, want[k]));
      }
      const slow = mode === 'reduziert' ? 0.4 : 1;
      const T = dt * slow;
      const omega = stream ? 0.12 : 0; // v0.59.0: langsamer, im selben Drehsinn wie die Strömung der Organellen (CellMotion)
      for (const p of pool) {
        if (!p.on) continue;
        p.age += T;
        if (p.out) {
          // gerichtet zum Transporter, dann durch die Membran hinein
          const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
          if (d < 1.5) { p.out = false; p.vx = (inner.cx - p.x) * 0.08; p.vy = (inner.cy - p.y) * 0.3; }
          else { p.x += (dx / d) * 14 * T; p.y += (dy / d) * 14 * T; }
        } else {
          // Brownsche Bewegung: zufällige Stöße, gedämpft
          p.vx = p.vx * Math.exp(-2 * T) + gauss() * 22 * Math.sqrt(T);
          p.vy = p.vy * Math.exp(-2 * T) + gauss() * 22 * Math.sqrt(T);
          let vx = p.vx, vy = p.vy;
          if (omega) { vx += -(p.y - inner.cy) * omega * (inner.rx / inner.ry); vy += (p.x - inner.cx) * omega * (inner.ry / inner.rx); }
          let nx = p.x + vx * T, ny = p.y + vy * T;
          if (!insideEll(nx, ny, 0.94)) { p.vx = (inner.cx - p.x) * 0.3; p.vy = (inner.cy - p.y) * 0.3; nx = p.x; ny = p.y; }
          if (avoid && Math.hypot(nx - avoid.x, ny - avoid.y) < avoid.r + 2) { p.vx = (p.x - avoid.x) * 0.4; p.vy = (p.y - avoid.y) * 0.4; nx = p.x; ny = p.y; }
          p.x = nx; p.y = ny;
        }
        // ein- und ausblenden; am Lebensende verbraucht, ein neues Teilchen kommt
        const fade = Math.min(1, p.age / 0.6, (p.life - p.age) / 0.6);
        if (p.age >= p.life) spawn(p);
        p.el.setAttribute('cx', p.x.toFixed(1));
        p.el.setAttribute('cy', p.y.toFixed(1));
        p.el.setAttribute('opacity', (0.85 * Math.max(0, fade)).toFixed(2));
      }
      const rt = rates();
      // Ketten wachsen Aminosäure um Aminosäure; bei Mangel langsamer
      for (const c of chains) {
        c.t += T * 2.2 * rt.chain;
        if (c.t >= 1) { c.t = 0; c.n++; if (c.n > 7) { c.n = 0; c.dir = Math.random() * Math.PI * 2; } }
        const len = c.n * 2.6;
        const ex = c.p.x + Math.cos(c.dir) * len, ey = c.p.y + Math.sin(c.dir) * len;
        const mx = (c.p.x + ex) / 2 + Math.sin(c.dir) * 2, my = (c.p.y + ey) / 2 - Math.cos(c.dir) * 2;
        c.el.setAttribute('d', c.n > 0 ? `M${c.p.x.toFixed(1)} ${c.p.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}` : '');
      }
      // ATP-Funken: kurzes Aufblitzen, häufiger bei guter Versorgung
      for (const s of sparks) {
        if (s.on) {
          s.t += dt / 0.45;
          if (s.t >= 1) { s.on = false; s.el.setAttribute('opacity', '0'); }
          else s.el.setAttribute('opacity', (Math.sin(Math.PI * s.t) * 0.95).toFixed(2));
        } else if (Math.random() < dt * 0.9 * rt.spark * slow) {
          const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
          const x = atp.cx + Math.cos(a) * r * atp.rx, y = atp.cy + Math.sin(a) * r * atp.ry;
          s.el.setAttribute('d', `M${x.toFixed(1)} ${(y - 2.6).toFixed(1)}l0.7 1.9l1.9 0.7l-1.9 0.7l-0.7 1.9l-0.7 -1.9l-1.9 -0.7l1.9 -0.7z`);
          s.on = true; s.t = 0;
        }
      }
      // Vesikel: vom ER zum Golgi (Bogen), dort verschmelzen sie
      if (vesicle) for (const v of vesicles) {
        v.t += T / 3.2;
        if (v.t >= 1) v.t = 0;
        const u = v.t, a = vesicle.from, b = vesicle.to;
        const cx = (a.x + b.x) / 2, cy = Math.min(a.y, b.y) - 10;
        const x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * cx + u * u * b.x;
        const y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * cy + u * u * b.y;
        v.el.setAttribute('cx', x.toFixed(1)); v.el.setAttribute('cy', y.toFixed(1));
        v.el.setAttribute('opacity', Math.min(1, u * 6, (1 - u) * 6).toFixed(2));
      }
      if (visible && document.visibilityState === 'visible') raf = requestAnimationFrame(frame);
    }
    function start() {
      if (raf || !visible || document.visibilityState !== 'visible') return;
      if (animMode() === 'aus') { stop(); return; }
      g.style.display = '';
      last = performance.now();
      since = 1;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (animMode() === 'aus') g.style.display = 'none';
    }
    const io = svg && 'IntersectionObserver' in window ? new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) start(); else stop(); }) : null;
    if (io && svg) io.observe(svg);
    const onVis = () => (document.visibilityState === 'visible' ? start() : stop());
    document.addEventListener('visibilitychange', onVis);
    // Einstellung kann sich ändern, während die Zelle offen ist
    const poll = setInterval(() => { if (!raf && animMode() !== 'aus') start(); }, 1000);
    start();
    return () => { stop(); io?.disconnect(); clearInterval(poll); document.removeEventListener('visibilitychange', onVis); };
  });
</script>

<g bind:this={root} class="life" pointer-events="none" aria-hidden="true"></g>

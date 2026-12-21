<script lang="ts">
  // v0.59.0 (Punkt 242): Tiefe und Licht um die Zelle (Canvas 2D). Hinten kleine, unscharfe, dunklere Teilchen,
  // die langsam treiben (wie außerhalb der Schärfeebene), vorne feiner Schwebstaub, scharf und leise funkelnd,
  // beide mit weicher Vignette zum Rand hin. Wenige Teilchen (höchstens 24 + 18), 30 Bilder/s, Pause außerhalb des Bildes.
  // Liegt unter bzw. über dem SVG der Zelle; die Lehrbuch-Grafik bleibt das SVG.
  import { onMount } from 'svelte';
  import { frameLoop, type Frame } from '../frameLoop';

  let back = $state<HTMLCanvasElement>();
  let front = $state<HTMLCanvasElement>();

  interface Mote { x: number; y: number; z: number; ph: number; sp: number }
  const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  // feste Startlagen, damit das Bild beim Öffnen nicht springt
  const deep: Mote[] = Array.from({ length: 24 }, (_, i) => ({ x: rnd(i + 1), y: rnd(i + 51), z: 0.35 + 0.65 * rnd(i + 101), ph: rnd(i + 151) * 6.28, sp: 0.6 + rnd(i + 201) * 0.8 }));
  const dust: Mote[] = Array.from({ length: 18 }, (_, i) => ({ x: rnd(i + 301), y: rnd(i + 351), z: rnd(i + 401), ph: rnd(i + 451) * 6.28, sp: 0.7 + rnd(i + 501) * 0.9 }));

  onMount(() => {
    const bc = back!, fc = front!;
    const bx0 = bc.getContext('2d'), fx0 = fc.getContext('2d');
    if (!bx0 || !fx0) return;
    const bx: CanvasRenderingContext2D = bx0, fx: CanvasRenderingContext2D = fx0;
    let w = 1, h = 1, dpr = 1;
    let line = '#7ffcf0', ink = '#7ffcf0', light = false;
    function colors() {
      light = document.documentElement.dataset.theme === 'light';
      const cs = getComputedStyle(bc);
      line = cs.getPropertyValue('--cell-line').trim() || line;
      ink = cs.getPropertyValue('--cell-crowd').trim() || ink;
    }
    // Weicher Punkt als Vorlage: einmal zeichnen, dann nur skaliert kopieren (billiger als Filter)
    let sprite: HTMLCanvasElement | null = null;
    function mkSprite() {
      sprite = document.createElement('canvas');
      sprite.width = sprite.height = 32;
      const c = sprite.getContext('2d')!;
      const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, line); gr.addColorStop(0.35, line); gr.addColorStop(1, 'transparent');
      c.globalAlpha = 1;
      c.fillStyle = gr;
      c.beginPath(); c.arc(16, 16, 16, 0, Math.PI * 2); c.fill();
    }
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = bc.clientWidth || 1; h = bc.clientHeight || 1;
      for (const c of [bc, fc]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      colors();
      mkSprite();
    }
    const ro = new ResizeObserver(size);
    ro.observe(bc);
    size();
    let since = 0;

    function draw(f: Frame) {
      since += f.dt;
      if (since > 2) { since = 0; const l = line; colors(); if (l !== line) mkSprite(); }
      const t = f.t;
      const few = f.mode === 'reduziert';
      bx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bx.clearRect(0, 0, w, h);
      // hinten: unscharf, dunkel, langsam; je tiefer (z klein), desto kleiner, blasser und träger
      const nb = few ? 10 : deep.length;
      for (let i = 0; i < nb; i++) {
        const m = deep[i];
        const x = ((m.x + 0.004 * t * m.z * m.sp) % 1) * w + 10 * Math.sin(0.13 * t * m.sp + m.ph);
        const y = m.y * h + 7 * Math.sin(0.11 * t * m.sp + 2 * m.ph) + 4 * Math.sin(0.29 * t + m.ph);
        const r = 3 + 9 * m.z;
        bx.globalAlpha = 0.07 + 0.13 * m.z;
        if (sprite) bx.drawImage(sprite, x - r, y - r, 2 * r, 2 * r);
      }
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, w, h);
      // vorne: feiner Schwebstaub, scharf, leise funkelnd (additiv im Dunkelfeld)
      fx.globalCompositeOperation = light ? 'source-over' : 'lighter';
      fx.fillStyle = ink;
      const nd = few ? 7 : dust.length;
      for (let i = 0; i < nd; i++) {
        const m = dust[i];
        const x = ((m.x - 0.006 * t * m.sp + 10) % 1) * w + 6 * Math.sin(0.21 * t * m.sp + m.ph);
        const y = ((m.y + 0.003 * t * m.sp) % 1) * h + 5 * Math.sin(0.17 * t + 2 * m.ph);
        const k = 0.5 + 0.5 * Math.sin(0.9 * t * m.sp + m.ph);
        fx.globalAlpha = 0.12 + 0.3 * k * (0.4 + 0.6 * m.z);
        fx.beginPath(); fx.arc(x, y, 0.45 + 0.6 * m.z, 0, Math.PI * 2); fx.fill();
      }
      fx.globalCompositeOperation = 'source-over';
      fx.globalAlpha = 1;
    }
    function clear() {
      bx.clearRect(0, 0, bc.width, bc.height);
      fx.clearRect(0, 0, fc.width, fc.height);
    }
    const stop = frameLoop(bc, draw, clear);
    return () => { stop(); ro.disconnect(); };
  });
</script>

<canvas class="amb back" bind:this={back} aria-hidden="true"></canvas>
<canvas class="amb front" bind:this={front} aria-hidden="true"></canvas>

<style>
  /* weiche Vignette: Tiefe und Staub laufen zum Rand hin aus und gehen in den Hintergrund über */
  .amb { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none;
    -webkit-mask-image: radial-gradient(closest-side, #000 55%, transparent 100%); mask-image: radial-gradient(closest-side, #000 55%, transparent 100%); }
  .back { z-index: 0; }
  .front { z-index: 2; }
</style>

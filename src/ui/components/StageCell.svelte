<script lang="ts" module>
  // Kleines Standbild einer Zelle je Stufe (Zeitleiste der Chronik, Punkt 296): dieselbe Zeichnung wie im Reiter Zelle,
  // mit einem festen Beispiel-Bestand, damit das Bild in jedem Spielstand gleich aussieht.
  import { newGame } from '../../core/state';
  import { cellScene, type CellScene } from '../../core/cellScene';
  import type { Stage } from '../../core/data';

  const cache = new Map<Stage, CellScene>();
  function sample(stage: Stage): CellScene {
    let sc = cache.get(stage);
    if (sc) return sc;
    const s = newGame();
    s.prestige.stage = stage;
    if (stage >= 2) s.prestige.genes.tubulin = 1;
    if (stage >= 3) { s.prestige.genes.mito = 1; s.prestige.genes.peroxin = 1; }
    const st = s.run.structures;
    const n: Partial<Record<keyof typeof st, number>> = stage === 1 ? { zytoplasma: 25, membran: 8, ribosom: 12, geissel: 2, nukleoid: 2, plasmid: 3 }
      : { zytoplasma: 25, membran: 6, ribosom: 4, nukleoid: 3, golgi: 3, fettsaeure: 2, ...(stage >= 3 ? { lysosom: 4, ser: 3 } : { geissel: 2 }) };
    for (const [id, c] of Object.entries(n)) if (st[id as keyof typeof st]) st[id as keyof typeof st].count = c!;
    if (stage >= 4) for (const id of ['fress', 'energie', 'speicher', 'signal', 'wander', 'schutz'] as const) if (s.run.cells[id]) s.run.cells[id].n = 4;
    sc = cellScene(s);
    cache.set(stage, sc);
    return sc;
  }
</script>

<script lang="ts">
  import { CellPainter, WORLD } from '../cellDraw';
  let { stage, off = false }: { stage: Stage; /** noch nicht erreicht: grau */ off?: boolean } = $props();
  let cv = $state<HTMLCanvasElement>();
  let w = $state(0);
  // Ausschnitt um die Zelle (Seitenverhältnis 1,6 : 1); die Kolonie sitzt in der Bildmitte
  const VB = { 1: { x: 4, w: 320 }, 2: { x: 14, w: 320 }, 3: { x: 14, w: 320 }, 4: { x: 45, w: 280 } } as const;
  $effect(() => {
    const g = cv?.getContext('2d');
    if (!cv || !g || w <= 0) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), h = w / 1.6;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const v = VB[stage], vh = v.w / 1.6;
    new CellPainter().draw(g, sample(stage), { cw: w, ch: h, dpr, vb: { x: v.x, y: (WORLD.h - vh) / 2, w: v.w, h: vh }, t: 12, few: true, flash: 0, ring: 0 });
  });
</script>

<span class="box" class:off bind:clientWidth={w}><canvas bind:this={cv} aria-hidden="true"></canvas></span>

<style>
  /* dunkles Feld wie unter dem Mikroskop, auch im hellen Design */
  .box { display: block; width: 100%; aspect-ratio: 1.6; border-radius: 10px; overflow: hidden; background: radial-gradient(ellipse at 50% 50%, #0c2328, #061418); }
  canvas { display: block; width: 100%; height: 100%; }
  .off { filter: grayscale(1); opacity: 0.32; }
</style>

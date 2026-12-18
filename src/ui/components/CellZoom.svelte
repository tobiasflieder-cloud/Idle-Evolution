<script lang="ts">
  // Vollbild-Ansicht der Zelle (Feedback 159): Pinch-Zoom und Verschieben über den Bildausschnitt (viewBox),
  // damit die Grafik bei jeder Vergrößerung scharf bleibt. Antippen einer Struktur zeigt ihren Namen.
  import CellView from './CellView.svelte';
  import CellView2 from './CellView2.svelte';

  let { stage, onclose }: { stage: number; onclose: () => void } = $props();

  // Bildausschnitt in Grafik-Einheiten (die Zelle liegt in 0..370 × 0..190)
  const CX = 185, CY = 95, W0 = 370;
  let box: HTMLDivElement;
  let bw = $state(390), bh = $state(700);
  let scale = $state(1);
  let cx = $state(CX), cy = $state(CY);
  /** Sichtbare Breite/Höhe in Grafik-Einheiten: bei scale 1 passt die Zelle in die Breite */
  const vw = $derived(W0 / scale);
  const vh = $derived((W0 / scale) * (bh / Math.max(1, bw)));
  const vb = $derived(`${(cx - vw / 2).toFixed(2)} ${(cy - vh / 2).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`);
  /** Pixel pro Grafik-Einheit */
  const k = $derived(bw / vw);

  const MIN = 1, MAX = 8;
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  function limit() {
    // Mitte nicht weiter weg als die Zelle selbst
    cx = clamp(cx, 0, 370);
    cy = clamp(cy, 0, 190);
  }
  /** Vergrößern um f, der Bildpunkt unter (px, py) (Pixel im Kasten) bleibt stehen */
  function zoomAt(f: number, px: number, py: number) {
    const ns = clamp(scale * f, MIN, MAX);
    const gx = cx - vw / 2 + px / k;
    const gy = cy - vh / 2 + py / k;
    const nvw = W0 / ns, nk = bw / nvw;
    const nvh = nvw * (bh / Math.max(1, bw));
    cx = gx - px / nk + nvw / 2;
    cy = gy - py / nk + nvh / 2;
    scale = ns;
    limit();
  }

  // ---------- Zeiger: ein Finger verschiebt, zwei zoomen, Tippen zeigt den Namen ----------
  const pts = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let pinch: { d: number } | null = null;
  let label = $state<{ text: string; x: number; y: number } | null>(null);
  let labelTimer: ReturnType<typeof setTimeout> | undefined;

  function rel(e: PointerEvent) {
    const r = box.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function down(e: PointerEvent) {
    box.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, rel(e));
    if (pts.size === 1) moved = 0;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      moved = 99;
    }
  }
  function move(e: PointerEvent) {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const n = rel(e);
    if (pts.size >= 2 && pinch) {
      pts.set(e.pointerId, n);
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.d > 0) zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.d = d;
      return;
    }
    const dx = n.x - p.x, dy = n.y - p.y;
    moved += Math.abs(dx) + Math.abs(dy);
    cx -= dx / k;
    cy -= dy / k;
    limit();
    pts.set(e.pointerId, n);
  }
  function up(e: PointerEvent) {
    const p = pts.get(e.pointerId);
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!p || pts.size > 0 || moved > 8) return;
    // Tippen: Struktur unter dem Finger benennen
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-name]') as SVGElement | null;
    clearTimeout(labelTimer);
    label = el ? { text: el.dataset.name ?? '', x: p.x, y: p.y } : null;
    if (label) labelTimer = setTimeout(() => (label = null), 2600);
  }
  function wheel(e: WheelEvent) {
    e.preventDefault();
    const r = box.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  }
  function reset() { scale = 1; cx = CX; cy = CY; }
  $effect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onclose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
</script>

<div class="zoom" role="dialog" aria-modal="true" aria-label="Zelle vergrößert">
  <div class="bar">
    <span class="small muted">Struktur antippen: Name · zwei Finger: zoomen</span>
    <button class="btn ghost close" onclick={onclose} aria-label="Schließen">✕</button>
  </div>
  <div class="box" bind:this={box} bind:clientWidth={bw} bind:clientHeight={bh}
    onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onwheel={wheel} role="presentation">
    {#if stage >= 2}<CellView2 zoom {vb} />{:else}<CellView zoom {vb} />{/if}
    {#if label}<span class="label small" style:left="{clamp(label.x, 100, bw - 100)}px" style:top="{label.y}px">{label.text}</span>{/if}
  </div>
  <div class="tools">
    <button class="btn ghost" onclick={() => zoomAt(1 / 1.5, bw / 2, bh / 2)} disabled={scale <= MIN} aria-label="Verkleinern">−</button>
    <span class="num small">{scale.toFixed(1)}×</span>
    <button class="btn ghost" onclick={() => zoomAt(1.5, bw / 2, bh / 2)} disabled={scale >= MAX} aria-label="Vergrößern">+</button>
    <button class="btn ghost" onclick={reset}>Ganze Zelle</button>
  </div>
</div>

<style>
  .zoom {
    position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column;
    background: radial-gradient(ellipse at 50% 45%, #0b2228 0%, #040b0e 80%);
    padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
  }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 12px; }
  .close { min-width: 44px; min-height: 44px; font-size: 1.2rem; }
  .box { position: relative; flex: 1; overflow: hidden; touch-action: none; cursor: grab; }
  .box :global(svg) { width: 100%; height: 100%; display: block; }
  .label {
    position: absolute; transform: translate(-50%, calc(-100% - 14px)); pointer-events: none; white-space: nowrap;
    padding: 4px 10px; border-radius: 999px; background: color-mix(in srgb, var(--paper) 88%, transparent);
    border: 1px solid var(--cell-line); color: var(--ink); font-weight: 600; box-shadow: 0 0 12px color-mix(in srgb, var(--cell-line) 40%, transparent);
  }
  .tools { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 8px 12px 12px; }
  .tools .btn { min-width: 48px; min-height: 44px; font-size: 1.1rem; }
</style>

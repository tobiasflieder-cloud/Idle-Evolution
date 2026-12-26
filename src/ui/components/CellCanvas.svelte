<script lang="ts">
  // v0.60.0 (Punkt 244): Zellansicht auf Canvas 2D nach der Vorlage `docs/prototyp-zelle.html`, alle Stufen.
  // Im Reiter: Tippen nimmt Nahrung auf (+Masse, Glukose-Bläschen). Im Vollbild (zoom): Bildausschnitt `vb`,
  // Antippen benennt die Struktur über `nameAt` (Treffer-Test auf dem Canvas statt data-name).
  // Akku: höchstens 30 Bilder/s, Pause außer Sicht und im Hintergrund (frameLoop), „reduziert“ = halbes Tempo
  // und weniger Teilchen, „aus“ = Standbild (neu gezeichnet nur bei Änderungen im Spielstand).
  import { untrack } from 'svelte';
  import { store, animMode } from '../game.svelte';
  import { tap } from '../../core/actions';
  import { fmtMass } from '../../core/num';
  import { cellScene } from '../../core/cellScene';
  import { CellPainter, type ViewBox } from '../cellDraw';
  import { cellCount } from '../../core/tick';
  import { frameLoop } from '../frameLoop';

  let { zoom = false, vb = null, painter = $bindable() }: { zoom?: boolean; vb?: ViewBox | null; painter?: CellPainter } = $props();

  const P = new CellPainter();
  painter = P;
  const scene = $derived(cellScene(store.s));
  const stage = $derived(scene.stage);

  let wrap = $state<HTMLDivElement>() as HTMLDivElement;
  let cv = $state<HTMLCanvasElement>() as HTMLCanvasElement;
  let cw = $state(0), ch = $state(0);
  let t = 0;
  let mode = $state<'an' | 'reduziert' | 'aus'>(animMode());

  // Aufleuchten nach einem Kauf, Ring nach Spezialisierung/Meilenstein (Zeitpunkte in ms)
  let flashAt = -1e9, ringAt = -1e9;
  let total = 0;
  $effect(() => {
    const n = Object.values(store.s.run.structures).reduce((a, x) => a + x.count, 0) + cellCount(store.s);
    if (n > total && total > 0) flashAt = performance.now();
    total = n;
  });
  $effect(() => { if (store.cellFx) ringAt = performance.now(); });

  function paint() {
    if (!cv || cw <= 0 || ch <= 0) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const now = performance.now();
    const still = mode === 'aus';
    P.draw(g, scene, {
      cw, ch, dpr, vb: zoom ? vb : null, t: still ? 12 : t,
      few: mode === 'reduziert',
      flash: Math.max(0, 1 - (now - flashAt) / 700),
      ring: Math.max(0, 1 - (now - ringAt) / 1800),
    });
  }

  $effect(() => {
    // ohne Abhängigkeiten: die Schleife wird nur beim Einhängen gestartet (onOff zeichnet sofort, das darf nichts verfolgen)
    const el = cv;
    const stop = untrack(() => frameLoop(el, (f) => {
      mode = f.mode;
      // Mangel: langsamer
      t += f.dt * (f.mode === 'reduziert' ? 0.5 : 1) * (scene.starved ? 0.5 : 1);
      paint();
    }, () => { mode = 'aus'; paint(); }));
    return stop;
  });
  // Standbild und Zoom: bei Änderungen am Spielstand, an Größe oder Ausschnitt neu zeichnen
  // (nur wenn sich am Bild etwas ändert: der Spielstand ändert sich bei jedem Tick)
  let lastKey = '';
  $effect(() => {
    if (mode !== 'aus') { lastKey = ''; return; }
    const key = JSON.stringify(scene, (k, v) => (k === 'atpCov' || k === 'parts' ? undefined : v)) + `|${cw}|${ch}|${vb ? `${vb.x},${vb.y},${vb.w}` : ''}`;
    if (key === lastKey) return;
    lastKey = key;
    paint();
  });
  // erstes Bild sofort (vor dem ersten Schritt der Schleife)
  $effect(() => { void cw; void ch; queueMicrotask(paint); });

  // ---------- Tippen: Nahrung aufnehmen ----------
  let floats = $state<{ id: number; x: number; y: number; text: string }[]>([]);
  let bubbles = $state<{ id: number; x: number; y: number; dx: number; dy: number }[]>([]);
  let popping = $state(false);
  let uid = 0;
  let popTimer: ReturnType<typeof setTimeout> | undefined;

  function onTap(e: PointerEvent) {
    e.preventDefault();
    const rect = wrap.getBoundingClientRect();
    doTap(e.clientX - rect.left, e.clientY - rect.top);
  }
  function doTap(x: number, y: number) {
    const gain = tap(store.s);
    const id = ++uid;
    floats.push({ id, x, y, text: `+${fmtMass(gain)}` });
    // Glukose-Bläschen schweben von außen in die Zelle (Stufe 1)
    if (stage === 1) for (let k = 0; k < 2; k++) {
      const a = Math.random() * Math.PI * 2;
      const cx = cw * 0.47, cy = ch * 0.5;
      const bx = cx + Math.cos(a) * cw * 0.45, by = cy + Math.sin(a) * ch * 0.6;
      bubbles.push({ id: ++uid, x: bx, y: by, dx: (cx - bx) * 0.6, dy: (cy - by) * 0.6 });
    }
    if (floats.length > 12) floats.shift();
    if (bubbles.length > 20) bubbles.splice(0, 2);
    setTimeout(() => {
      floats = floats.filter((f) => f.id !== id);
      bubbles = bubbles.filter((b) => b.id !== id + 1 && b.id !== id + 2);
    }, 900);
    popping = true;
    clearTimeout(popTimer);
    popTimer = setTimeout(() => (popping = false), 120);
  }
  const label = $derived(scene.colony ? 'Zellverbund: Kernzellen und Zelltypen' : stage === 1 ? 'Querschnitt durch die Bakterienzelle' : stage === 2 ? 'Querschnitt durch die Zelle mit Zellkern' : 'Querschnitt durch die Eukaryotenzelle');
</script>

{#if zoom}
  <div class="zwrap" bind:clientWidth={cw} bind:clientHeight={ch} role="img" aria-label="{label}, vergrößert">
    <canvas class="cell" bind:this={cv} aria-hidden="true"></canvas>
  </div>
{:else}
  <div
    class="wrap cellbox"
    class:popping
    bind:this={wrap}
    bind:clientWidth={cw}
    bind:clientHeight={ch}
    onpointerdown={onTap}
    role="button"
    tabindex="0"
    aria-label="Auf die Zelle tippen: Nahrung aufnehmen"
    onkeydown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        doTap(cw / 2, ch / 2);
      }
    }}
  >
    <canvas class="cell" bind:this={cv} aria-hidden="true" title={label}></canvas>
    {#each bubbles as b (b.id)}
      <span class="bubble" style:left="{b.x}px" style:top="{b.y}px" style:--dx="{b.dx}px" style:--dy="{b.dy}px"></span>
    {/each}
    {#each floats as f (f.id)}
      <span class="float num" style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
    {/each}
  </div>
{/if}

<style>
  .wrap {
    position: relative;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    transition: transform 0.12s ease-out;
  }
  .wrap.popping { transform: scale(0.97); }
  .wrap:focus-visible { outline: 2px dashed var(--ochre); outline-offset: 4px; border-radius: 40px; }
  .zwrap { position: absolute; inset: 0; }
  canvas.cell { display: block; width: 100%; height: 100%; pointer-events: none; }
  .float {
    position: absolute;
    z-index: 3;
    transform: translate(-50%, -50%);
    font-weight: 700;
    font-family: var(--serif);
    font-size: 1.05rem;
    color: var(--good);
    pointer-events: none;
    animation: rise 0.9s ease-out forwards;
    text-shadow: 0 0 4px var(--paper), 0 0 2px var(--paper);
  }
  @keyframes rise {
    from { opacity: 1; transform: translate(-50%, -50%); }
    to { opacity: 0; transform: translate(-50%, -190%); }
  }
  .bubble {
    position: absolute;
    z-index: 3;
    width: 9px;
    height: 9px;
    margin: -4.5px 0 0 -4.5px;
    border-radius: 50%;
    background: var(--r-glukose-soft);
    border: 1px solid var(--ink);
    pointer-events: none;
    animation: suck 0.6s ease-in forwards;
  }
  @keyframes suck {
    from { opacity: 0.9; transform: translate(0, 0) scale(1); }
    to { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.4); }
  }
</style>

<script lang="ts">
  import { store } from '../game.svelte';
  import { tap } from '../../core/actions';
  import { fmtMass } from '../../core/num';

  const st = $derived(store.s.run.structures);
  // Deterministische Pseudo-Zufallspositionen innerhalb der Zelle
  function rand(i: number) {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  const ribos = $derived(
    Array.from({ length: Math.min(70, st.ribosom.count * 3) }, (_, i) => {
      const a = rand(i) * Math.PI * 2;
      const r = Math.sqrt(rand(i + 100));
      return { x: 170 + Math.cos(a) * r * 118, y: 95 + Math.sin(a) * r * 44 };
    }),
  );
  const plasmids = $derived(
    Array.from({ length: Math.min(6, st.plasmid.count) }, (_, i) => ({ x: 95 + i * 32 + rand(i + 7) * 10, y: i % 2 ? 66 : 124 })),
  );
  const crowd = Array.from({ length: 90 }, (_, i) => {
    const a = rand(i + 300) * Math.PI * 2;
    const r = Math.sqrt(rand(i + 500));
    return { x: 165 + Math.cos(a) * r * 122, y: 95 + Math.sin(a) * r * 48 };
  });
  const flagella = $derived(Math.min(6, st.geissel.count));
  const nukLoops = $derived(Math.min(4, 1 + st.nukleoid.count));
  const eff = $derived(store.s.live.sinkEff.wachstum);

  // Kurzer Puls, wenn eine Struktur dazukommt
  let total = 0;
  $effect(() => {
    const t = Object.values(st).reduce((a, x) => a + x.count, 0);
    if (t > total && total > 0) {
      popping = true;
      setTimeout(() => (popping = false), 160);
    }
    total = t;
  });

  // ---------- Tippen: Nahrung aufnehmen ----------
  let wrap: HTMLDivElement;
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
    const rect = wrap.getBoundingClientRect();
    const id = ++uid;
    floats.push({ id, x, y, text: `+${fmtMass(gain)}` });
    // Glukose-Bläschen schweben von außen in die Zelle
    for (let k = 0; k < 2; k++) {
      const a = Math.random() * Math.PI * 2;
      const cx = rect.width * 0.46;
      const cy = rect.height * 0.5;
      const bx = cx + Math.cos(a) * rect.width * 0.55;
      const by = cy + Math.sin(a) * rect.height * 0.75;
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
</script>

<div
  class="wrap"
  class:popping
  bind:this={wrap}
  onpointerdown={onTap}
  role="button"
  tabindex="0"
  aria-label="Auf die Zelle tippen: Nahrung aufnehmen"
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      doTap(wrap.clientWidth / 2, wrap.clientHeight / 2);
    }
  }}
>

<svg viewBox="0 0 370 190" class="cell" class:starved={eff < 0.6} role="img" aria-label="Querschnitt durch die Bakterienzelle">
  <defs>
    <filter id="aquarell" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
      <feDisplacementMap in="SourceGraphic" scale="6" />
    </filter>
    <radialGradient id="plasma-dicht" cx="45%" cy="40%" r="65%">
      <stop offset="0" style="stop-color: var(--cell-dense-1)" />
      <stop offset="0.7" style="stop-color: var(--cell-dense-2)" />
      <stop offset="1" style="stop-color: var(--cell-dense-3)" />
    </radialGradient>
    <radialGradient id="plasma" cx="45%" cy="40%" r="65%">
      <stop offset="0" style="stop-color: var(--cell-plasma-1)" />
      <stop offset="0.7" style="stop-color: var(--cell-plasma-2)" />
      <stop offset="1" style="stop-color: var(--cell-plasma-3)" />
    </radialGradient>
  </defs>

  <!-- Peritriche Begeißelung: Geißeln rundum -->
  {#if st.geissel.spec}
    <g stroke="var(--cell-line)" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.85">
      {#each Array(8) as _, i}
        {@const x = 70 + i * 28}
        <g transform="rotate({i % 2 ? 180 : 0} {x} 95)"><path class="flag" style:animation-delay="{i * -0.2}s" d="M{x} 30 c -5 -6 5 -10 0 -14 s 5 -10 0 -14" /></g>
      {/each}
    </g>
  {/if}

  <!-- Geißeln -->
  <g class="flagella" stroke="var(--cell-line)" stroke-width="1.6" fill="none" stroke-linecap="round">
    {#each Array(flagella) as _, i}
      <g transform="rotate({-18 + i * 7} 300 {78 + i * 7})">
        <path class="flag" style:animation-delay="{i * -0.3}s" d="M300 {78 + i * 7} c 12 -10 18 10 30 0 s 18 10 30 0" />
      </g>
    {/each}
  </g>

  <g class="body">
    <!-- Zellwand + Membran (doppelte Kontur) -->
    {#if st.membran.spec}
      <!-- Doppelmembran: äußere Membran mit Periplasma-Raum -->
      <rect x="14" y="22" width="302" height="146" rx="73" fill="var(--cell-outer)" stroke="var(--cell-line)" stroke-width="1.4" stroke-dasharray="5 2" opacity="0.9" />
    {/if}
    <rect x="22" y="30" width="286" height="130" rx="65" fill="var(--cell-wall)" filter="url(#aquarell)" opacity="0.8" />
    <rect x="22" y="30" width="286" height="130" rx="65" fill="none" stroke="var(--cell-line)" stroke-width="1.8" />
    <rect x="30" y="38" width="270" height="114" rx="57" fill={st.zytoplasma.spec ? 'url(#plasma-dicht)' : 'url(#plasma)'} stroke="var(--cell-line)" stroke-width="1.2" opacity="0.95" />
    {#if st.zytoplasma.spec}
      <!-- Dichtes Zytoplasma: viele Makromoleküle -->
      {#each crowd as c}<circle cx={c.x} cy={c.y} r="1.3" fill="var(--cell-crowd)" opacity="0.45" />{/each}
    {/if}
    {#if st.membran.count > 1}
      {#each Array(Math.min(12, st.membran.count)) as _, i}
        <circle class="pop" cx={60 + i * 20} cy={i % 2 ? 38.5 : 151.5} r="2.6" fill="var(--cell-transporter)" stroke="var(--cell-line)" stroke-width="0.8" />
      {/each}
    {/if}

    <!-- Nukleoid -->
    <g fill="none" stroke="var(--cell-dna)" stroke-width="1.4" opacity="0.8">
      {#each Array(nukLoops) as _, i}
        <path d="M{150 + i * 6} 95 c -10 -24 30 -30 34 -8 s -30 26 -40 4 s 26 -30 40 -12 s -10 28 -34 16" transform="rotate({i * 40} 168 95)" />
      {/each}
    </g>

    <!-- Plasmide -->
    {#each plasmids as p}
      <circle class="pop" cx={p.x} cy={p.y} r="6" fill="none" stroke="var(--cell-dna)" stroke-width="1.3" />
    {/each}

    <!-- Ribosomen -->
    {#each ribos as r}
      {#if st.ribosom.spec}
        <circle cx={r.x} cy={r.y} r="4.2" fill="var(--cell-ribo-glow)" opacity="0.45" class="glow" />
      {/if}
      <circle class="pop" cx={r.x} cy={r.y} r="2.2" fill="var(--cell-ribo)" opacity="0.75" />
    {/each}
  </g>
</svg>
  {#each bubbles as b (b.id)}
    <span class="bubble" style:left="{b.x}px" style:top="{b.y}px" style:--dx="{b.dx}px" style:--dy="{b.dy}px"></span>
  {/each}
  {#each floats as f (f.id)}
    <span class="float num" style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</div>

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
  .float {
    position: absolute;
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
  .cell { width: 100%; height: auto; display: block; pointer-events: none; }
  .body { transform-origin: 165px 95px; animation: pulse 4.5s ease-in-out infinite; }
  .starved .body { animation-duration: 9s; filter: saturate(0.5); }
  .flag { animation: wiggle 0.9s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: left center; }
  @keyframes pulse {
    0%, 100% { transform: scale(1, 1); }
    50% { transform: scale(1.012, 0.985); }
  }
  /* Dunkelfeld: Organellen leuchten leicht (Fluoreszenz) */
  :global(:root:not([data-theme='light'])) .cell { filter: drop-shadow(0 0 6px rgba(120, 240, 210, 0.25)); }
  /* Neue Organellen tauchen mit kleiner Animation auf */
  .pop { transform-box: fill-box; transform-origin: center; animation: pop 0.6s ease-out; }
  @keyframes pop { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.8); opacity: 1; } 100% { transform: scale(1); } }
  .glow { animation: glow 1.6s ease-in-out infinite; }
  @keyframes glow { 50% { opacity: 0.15; } }
  @keyframes wiggle {
    from { transform: skewY(-6deg); }
    to { transform: skewY(6deg); }
  }
</style>

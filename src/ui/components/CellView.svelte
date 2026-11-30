<script lang="ts">
  import { store } from '../game.svelte';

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
  const flagella = $derived(Math.min(6, st.geissel.count));
  const nukLoops = $derived(Math.min(4, 1 + st.nukleoid.count));
  const eff = $derived(store.s.live.sinkEff.wachstum);
</script>

<svg viewBox="0 0 370 190" class="cell" class:starved={eff < 0.6} role="img" aria-label="Querschnitt durch die Bakterienzelle">
  <defs>
    <filter id="aquarell" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
      <feDisplacementMap in="SourceGraphic" scale="6" />
    </filter>
    <radialGradient id="plasma" cx="45%" cy="40%" r="65%">
      <stop offset="0" stop-color="#dfe6cf" />
      <stop offset="0.7" stop-color="#c3d1b1" />
      <stop offset="1" stop-color="#a9bc95" />
    </radialGradient>
  </defs>

  <!-- Geißeln -->
  <g class="flagella" stroke="var(--ink)" stroke-width="1.6" fill="none" stroke-linecap="round">
    {#each Array(flagella) as _, i}
      <g transform="rotate({-18 + i * 7} 300 {78 + i * 7})">
        <path class="flag" style:animation-delay="{i * -0.3}s" d="M300 {78 + i * 7} c 12 -10 18 10 30 0 s 18 10 30 0" />
      </g>
    {/each}
  </g>

  <g class="body">
    <!-- Zellwand + Membran (doppelte Kontur) -->
    <rect x="22" y="30" width="286" height="130" rx="65" fill="#e8dcc0" filter="url(#aquarell)" opacity="0.8" />
    <rect x="22" y="30" width="286" height="130" rx="65" fill="none" stroke="var(--ink)" stroke-width="1.8" />
    <rect x="30" y="38" width="270" height="114" rx="57" fill="url(#plasma)" stroke="var(--ink)" stroke-width="1.2" opacity="0.95" />
    {#if st.membran.count > 1}
      {#each Array(Math.min(12, st.membran.count)) as _, i}
        <circle cx={60 + i * 20} cy={i % 2 ? 38.5 : 151.5} r="2.6" fill="var(--ochre)" stroke="var(--ink)" stroke-width="0.8" />
      {/each}
    {/if}

    <!-- Nukleoid -->
    <g fill="none" stroke="#6f5d8a" stroke-width="1.4" opacity="0.8">
      {#each Array(nukLoops) as _, i}
        <path d="M{150 + i * 6} 95 c -10 -24 30 -30 34 -8 s -30 26 -40 4 s 26 -30 40 -12 s -10 28 -34 16" transform="rotate({i * 40} 168 95)" />
      {/each}
    </g>

    <!-- Plasmide -->
    {#each plasmids as p}
      <circle cx={p.x} cy={p.y} r="6" fill="none" stroke="#6f5d8a" stroke-width="1.3" />
    {/each}

    <!-- Ribosomen -->
    {#each ribos as r}
      <circle cx={r.x} cy={r.y} r="2.2" fill="#a5604f" opacity="0.75" />
    {/each}
  </g>
</svg>

<style>
  .cell { width: 100%; height: auto; display: block; }
  .body { transform-origin: 165px 95px; animation: pulse 4.5s ease-in-out infinite; }
  .starved .body { animation-duration: 9s; filter: saturate(0.5); }
  .flag { animation: wiggle 0.9s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: left center; }
  @keyframes pulse {
    0%, 100% { transform: scale(1, 1); }
    50% { transform: scale(1.012, 0.985); }
  }
  @keyframes wiggle {
    from { transform: skewY(-6deg); }
    to { transform: skewY(6deg); }
  }
</style>

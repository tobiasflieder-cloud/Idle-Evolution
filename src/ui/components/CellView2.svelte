<script lang="ts">
  // Zellansicht der Stufe 2 (Proto-Eukaryot): größere Zelle ohne Zellwand, Zellkern mit Doppelmembran
  // und Poren, raues ER um den Kern, Golgi-Stapel, Lipidtröpfchen, Fettsäure-Transporter und eine
  // eukaryotische Geißel. Jeder Kauf bleibt sichtbar (wie in Stufe 1, Feedback 48).
  // Ab dem Mitochondrium: eine Bohne mit Cristae (mehr Falten mit dem Upgrade). Stufe 3 (Eukaryot, Punkt 150):
  // amöboider Umriss mit Scheinfüßchen, glattes ER (Röhren ohne Ribosomen), Lysosomen, Globine unter der Membran.
  import { store } from '../game.svelte';
  import { tap } from '../../core/actions';
  import { fmtMass } from '../../core/num';
  import { looks, type Look } from '../../core/visual';
  import { hasMito, stageOf } from '../../core/tick';

  const st = $derived(store.s.run.structures);
  const L = $derived(store.s.live);
  function rand(i: number) {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  const col = (l: Look, base: string) => (l.color < 0 ? base : `var(--rank-${l.color})`);

  const flagLooks = $derived(looks(st.geissel.count, 2, 10));
  const erLooks = $derived(looks(st.ribosom.count, 5));
  const poreLooks = $derived(looks(st.nukleoid.count, 8, 1));
  const golgiLooks = $derived(looks(st.golgi?.count ?? 0, 5));
  const transLooks = $derived(looks(st.membran.count - 1, 10));
  const fatLooks = $derived(looks(st.fettsaeure?.count ?? 0, 8));
  const zytoLooks = $derived(looks(st.zytoplasma.count, 30));
  const chapLooks = $derived(looks(st.chaperon?.count ?? 0, 6));
  const s3 = $derived(stageOf(store.s) >= 3);
  const mito = $derived(hasMito(store.s));
  /** Cristae-Falten: 3 am Anfang, mit dem Upgrade bis 9 */
  const cristae = $derived(Math.min(9, 3 + Math.floor((store.s.run.meta.cristae ?? 0) / 5)));
  const serLooks = $derived(looks(st.ser?.count ?? 0, 5));
  const lysoLooks = $derived(looks(st.lysosom?.count ?? 0, 8));
  const globLooks = $derived(looks(st.globin?.count ?? 0, 12));
  /** Lipidtröpfchen: mehr Tröpfchen bei größerem Vorrat (logarithmisch) */
  const drops = $derived(Math.min(7, Math.max(0, Math.floor(Math.log10(store.s.run.lipids.toNumber() + 1)))));

  // Zellumriss: unregelmäßig rund, keine starre Wand
  const OUTLINE = 'M40 95 C 34 48 92 16 168 18 C 244 20 316 34 326 86 C 336 140 280 174 190 174 C 104 176 46 150 40 95 Z';
  /** Stufe 3: amöboid, unten links ein Scheinfüßchen (sonst wie Stufe 2, damit die Transporter auf der Membran bleiben) */
  const OUTLINE3 = 'M40 95 C 34 48 92 16 168 18 C 244 20 316 34 326 86 C 336 140 280 174 190 174 C 134 176 100 170 74 160 C 46 170 12 156 20 134 C 26 118 42 116 40 95 Z';
  const N = { x: 150, y: 96, r: 30 };
  const outline = $derived(s3 ? OUTLINE3 : OUTLINE);
  const lysoPos = [[312, 96], [300, 150], [226, 92], [180, 62], [318, 124], [282, 164], [244, 166], [206, 110]];
  const zytoPos = Array.from({ length: 30 }, (_, i) => {
    const a = rand(i + 900) * Math.PI * 2;
    const r = 0.55 + 0.4 * Math.sqrt(rand(i + 700));
    return { x: 180 + Math.cos(a) * r * 140, y: 96 + Math.sin(a) * r * 68 };
  });
  // Transporter auf der Membran (oben und unten verteilt)
  const memPos = (i: number, n: number, off: number) => {
    const t = (i + 0.5 + off) / n;
    const top = i % 2 === 0;
    const x = 70 + t * 230;
    return { x, y: top ? 22 + Math.abs(x - 180) * 0.06 : 171 - Math.abs(x - 185) * 0.05, top };
  };
  const dropPos = [[232, 132], [252, 146], [212, 148], [276, 128], [196, 132], [262, 112], [222, 118]];
  const chapPos = [[96, 60], [108, 132], [86, 112], [124, 52], [70, 84], [118, 150]];

  // Kurzer Effekt nach Spezialisierung oder großem Meilenstein
  let fx = $state<{ id: string; n: number } | null>(null);
  let fxTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const f = store.cellFx;
    if (!f) return;
    fx = { ...f };
    clearTimeout(fxTimer);
    fxTimer = setTimeout(() => (fx = null), 1800);
  });
  const eff = $derived(L.sinkEff.wachstum);

  // ---------- Tippen: Nahrung aufnehmen ----------
  let wrap: HTMLDivElement;
  let floats = $state<{ id: number; x: number; y: number; text: string }[]>([]);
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
    if (floats.length > 12) floats.shift();
    setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 900);
    popping = true;
    clearTimeout(popTimer);
    popTimer = setTimeout(() => (popping = false), 120);
  }
</script>

<div class="wrap" class:popping bind:this={wrap} onpointerdown={onTap} role="button" tabindex="0" aria-label="Auf die Zelle tippen: Nahrung aufnehmen"
  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doTap(wrap.clientWidth / 2, wrap.clientHeight / 2); } }}>
<svg viewBox="0 0 370 190" class="cell" class:starved={eff < 0.6} role="img" aria-label={s3 ? 'Querschnitt durch den Eukaryoten' : 'Querschnitt durch den Proto-Eukaryoten'}>
  <defs>
    <radialGradient id="plasma2" cx="50%" cy="45%" r="65%">
      <stop offset="0" style="stop-color: var(--cell-plasma-1)" />
      <stop offset="0.75" style="stop-color: var(--cell-plasma-2)" />
      <stop offset="1" style="stop-color: var(--cell-plasma-3)" />
    </radialGradient>
  </defs>

  <!-- Eukaryotische Geißel(n): lang, glatte Welle, aus einem Basalkörper -->
  <g fill="none" stroke-linecap="round">
    {#each flagLooks as l, i (i + ':' + l.stage)}
      {@const y = 70 + i * 34}
      <path class="flag" style:animation-delay="{i * -0.6}s" stroke={col(l, 'var(--cell-line)')} stroke-width={2.2 * l.w}
        d="M322 {y} c 10 -14 18 14 28 0 s 18 14 {16 * l.len} 0" />
      <circle cx="318" cy={y} r="2.6" fill="var(--cell-line)" opacity="0.8" />
    {/each}
  </g>

  <g class="body">
    <!-- Plasmamembran ohne Zellwand; Leuchten ohne Filter -->
    <path d={outline} fill="url(#plasma2)" />
    <path d={outline} fill="none" stroke="var(--cell-line)" stroke-width="7" style="opacity: var(--icon-glow, 0.22)" />
    <path d={outline} fill="none" stroke="var(--cell-line)" stroke-width="1.6" />

    <!-- Zytoplasma-Partikel -->
    {#each zytoLooks as l, i (i + ':' + l.stage)}
      <circle class="pop" class:pulse={l.pulse} cx={zytoPos[i].x} cy={zytoPos[i].y} r={1.1 * l.w * l.len} fill={col(l, 'var(--cell-crowd)')} opacity="0.55" />
    {/each}

    <!-- Membran-Transporter (Zucker) -->
    {#each transLooks as l, i (i + ':' + l.stage)}
      {@const p = memPos(i, 10, 0)}
      <circle class="pop" class:pulse={l.pulse} cx={p.x} cy={p.y} r={2.4 * l.w} fill={col(l, 'var(--cell-transporter)')} stroke="var(--cell-line)" stroke-width="0.7" />
    {/each}
    <!-- Fettsäure-Transporter -->
    {#each fatLooks as l, i (i + ':' + l.stage)}
      {@const p = memPos(i, 8, 0.5)}
      <rect class="pop" class:pulse={l.pulse} x={p.x - 2} y={p.y - 4 * l.len} width="4" height={8 * l.len} rx="1.5" fill={col(l, 'var(--r-lipid)')} fill-opacity="0.6" stroke="var(--r-lipid)" stroke-width={0.8 * l.w} />
    {/each}

    <!-- Raues ER: Membranschichten um den Kern, mit Ribosomen besetzt -->
    {#each erLooks as l, i (i + ':' + l.stage)}
      {@const r = N.r + 10 + i * 7}
      <g class="pop" class:pulse={l.pulse}>
        <path d="M{N.x - r * 0.2} {N.y - r} A {r} {r} 0 0 0 {N.x - r * 0.2} {N.y + r}" fill="none" stroke={col(l, 'var(--cell-ribo)')} stroke-width={1.3 * l.w} opacity="0.85" />
        {#each Array(6) as _, k}
          {@const a = Math.PI * (0.62 + k * 0.15)}
          <circle cx={N.x + Math.cos(a) * (r + 1.8)} cy={N.y + Math.sin(a) * (r + 1.8)} r={1.1 * l.w} fill="var(--cell-ribo)" />
        {/each}
      </g>
    {/each}

    <!-- Zellkern: Doppelmembran mit Kernporen, Chromatin, Nukleolus -->
    <circle cx={N.x} cy={N.y} r={N.r + 3} fill="none" stroke="var(--cell-dna)" stroke-width="1.2" opacity="0.8" />
    <circle cx={N.x} cy={N.y} r={N.r} fill="var(--cell-dna)" fill-opacity="0.12" stroke="var(--cell-dna)" stroke-width="1.4" />
    {#each poreLooks as l, i (i + ':' + l.stage)}
      {@const a = (i / 8) * Math.PI * 2 + 0.3}
      <rect class="pop" class:pulse={l.pulse} x={N.x + Math.cos(a) * (N.r + 1.5) - 1.6 * l.w} y={N.y + Math.sin(a) * (N.r + 1.5) - 1.6 * l.w} width={3.2 * l.w} height={3.2 * l.w} rx="1" fill={col(l, 'var(--paper)')} stroke="var(--cell-dna)" stroke-width="0.8" />
    {/each}
    <path d="M{N.x - 16} {N.y + 4} c 6 -18 14 4 20 -10 s 12 8 8 18 M{N.x - 12} {N.y + 14} c 8 -6 12 4 20 -2" fill="none" stroke="var(--cell-dna)" stroke-width="1.3" opacity="0.8" />
    <circle cx={N.x + 9} cy={N.y - 9} r="5" fill="var(--cell-dna)" opacity="0.45" />

    <!-- Golgi-Apparat: gebogene Stapel mit Vesikeln -->
    {#each golgiLooks as l, i (i + ':' + l.stage)}
      {@const gx = 250 + (i % 3) * 22}
      {@const gy = 62 + Math.floor(i / 3) * 34}
      <g class="pop" class:pulse={l.pulse} fill="none" stroke={col(l, 'var(--r-enzym)')} stroke-width={1.3 * l.w} stroke-linecap="round">
        <path d="M{gx - 9} {gy} q 9 -6 18 0" /><path d="M{gx - 10} {gy + 4} q 10 -6 20 0" /><path d="M{gx - 9} {gy + 8} q 9 -6 18 0" />
        <circle cx={gx + 12} cy={gy + 11} r="1.8" fill="var(--r-enzym)" fill-opacity="0.4" />
      </g>
    {/each}

    <!-- Lipidtröpfchen: Füllstand des Lipid-Speichers -->
    {#each Array(drops) as _, i}
      <circle cx={dropPos[i][0]} cy={dropPos[i][1]} r={4 + (i % 3)} fill="var(--r-lipid)" fill-opacity="0.35" stroke="var(--r-lipid)" stroke-width="0.9" />
    {/each}

    <!-- Mitochondrium: Doppelmembran, innere Membran zu Cristae gefaltet (orange wie eine MitoTracker-Färbung) -->
    {#if mito}
      <g transform="translate(206 44) rotate(-8)">
        <rect x="-19" y="-9" width="38" height="18" rx="9" fill="var(--r-glukose)" fill-opacity="0.18" stroke="var(--r-glukose)" stroke-width="1.4" />
        <rect x="-16" y="-6" width="32" height="12" rx="6" fill="none" stroke="var(--r-glukose)" stroke-width="0.8" opacity="0.8" />
        {#each Array(cristae) as _, k}
          {@const x = -13 + (k * 26) / Math.max(1, cristae - 1)}
          <path d={k % 2 ? `M${x.toFixed(1)} 6v-7` : `M${x.toFixed(1)} -6v7`} stroke="var(--r-glukose)" stroke-width="0.9" stroke-linecap="round" />
        {/each}
      </g>
    {/if}

    <!-- Glattes ER: verzweigte Röhren ohne Ribosomen, unter dem Kern (Lipid-Synthese) -->
    {#each serLooks as l, i (i + ':' + l.stage)}
      {@const y = 140 + i * 6}
      <path class="pop" class:pulse={l.pulse} d="M{158 + (i % 2) * 4} {y} c 6 -5 10 5 16 0 s 10 5 {14 * l.len} 0 m -14 0 l 4 6" fill="none" stroke={col(l, 'var(--r-lipid)')} stroke-width={1.6 * l.w} stroke-linecap="round" opacity="0.85" />
    {/each}

    <!-- Lysosomen: runde Bläschen mit körnigem Inhalt (Hydrolasen) -->
    {#each lysoLooks as l, i (i + ':' + l.stage)}
      {@const p = lysoPos[i]}
      <g class="pop" class:pulse={l.pulse}>
        <circle cx={p[0]} cy={p[1]} r={4.2 * l.len} fill="var(--r-hydrolase)" fill-opacity="0.22" stroke={col(l, 'var(--r-hydrolase)')} stroke-width={1 * l.w} />
        <circle cx={p[0] - 1.3} cy={p[1] - 0.8} r="0.9" fill="var(--r-hydrolase)" /><circle cx={p[0] + 1.4} cy={p[1] + 1} r="0.8" fill="var(--r-hydrolase)" />
      </g>
    {/each}

    <!-- Globine: lösliche Proteine (keine Organellen), feine rote Punkte dicht unter der Membran -->
    {#each globLooks as l, i (i + ':' + l.stage)}
      {@const p = memPos(i, 12, 0.25)}
      {@const y = p.top ? p.y + 8 : p.y - 8}
      <g class="pop" class:pulse={l.pulse} fill={col(l, 'var(--rose)')}>
        <circle cx={p.x - 1.4} cy={y} r={1 * l.w} /><circle cx={p.x + 1.4} cy={y} r={1 * l.w} /><circle cx={p.x} cy={y - 1.8} r={1 * l.w} />
      </g>
    {/each}

    <!-- Chaperone (TRiC) -->
    {#each chapLooks as l, i (i + ':' + l.stage)}
      {@const p = chapPos[i]}
      <g class="pop" class:pulse={l.pulse} stroke={col(l, 'var(--r-enzym)')} stroke-width={0.9 * l.w} fill="var(--r-enzym)" fill-opacity="0.25">
        <rect x={p[0] - 3} y={p[1] - 4 * l.len} width="6" height={8 * l.len} rx="1.6" />
      </g>
    {/each}
  </g>
  {#if fx}
    {#key fx.n}
      <path class="fxring" d={outline} fill="none" stroke="var(--rank-1)" stroke-width="5" />
    {/key}
  {/if}
</svg>
  {#each floats as f (f.id)}
    <span class="float num" style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</div>

<style>
  .wrap { position: relative; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; transition: transform 0.12s ease-out; }
  .wrap.popping { transform: scale(0.97); }
  .wrap:focus-visible { outline: 2px dashed var(--ochre); outline-offset: 4px; border-radius: 40px; }
  .float {
    position: absolute; transform: translate(-50%, -50%); font-weight: 700; font-family: var(--serif); font-size: 1.05rem;
    color: var(--good); pointer-events: none; animation: rise 0.9s ease-out forwards; text-shadow: 0 0 4px var(--paper), 0 0 2px var(--paper);
  }
  @keyframes rise { from { opacity: 1; transform: translate(-50%, -50%); } to { opacity: 0; transform: translate(-50%, -190%); } }
  .cell { width: 100%; height: auto; display: block; pointer-events: none; animation: pulse 5s ease-in-out infinite; transform-origin: 50% 50%; will-change: transform; }
  .cell.starved { animation-duration: 10s; }
  .starved .body { filter: saturate(0.5); }
  @keyframes pulse { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.01, 0.988); } }
  .flag { animation: wave 1.6s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: left center; }
  @keyframes wave { from { transform: skewY(-5deg) scaleY(0.9); } to { transform: skewY(5deg) scaleY(1.1); } }
  .pop { transform-box: fill-box; transform-origin: center; animation: pop 0.6s ease-out; }
  @keyframes pop { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.8); opacity: 1; } 100% { transform: scale(1); } }
  .pulse { animation: rankpulse 1.6s ease-in-out infinite; }
  @keyframes rankpulse { 50% { opacity: 0.4; } }
  .fxring { transform-box: fill-box; transform-origin: center; animation: fxring 1.6s ease-out forwards; pointer-events: none; }
  @keyframes fxring { 0% { opacity: 0; transform: scale(0.9); } 20% { opacity: 1; } 100% { opacity: 0; transform: scale(1.08); } }
</style>

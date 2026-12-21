<script lang="ts">
  // Zellansicht der Stufe 2 (Proto-Eukaryot): größere Zelle ohne Zellwand, Zellkern mit Doppelmembran
  // und Poren, raues ER um den Kern, Golgi-Stapel, Lipidtröpfchen, Fettsäure-Transporter und eine
  // eukaryotische Geißel. Jeder Kauf bleibt sichtbar (wie in Stufe 1, Feedback 48).
  // Ab dem Mitochondrium: eine Bohne mit Cristae (mehr Falten mit dem Upgrade). Stufe 3 (Eukaryot, Punkt 150):
  // amöboider Umriss mit Scheinfüßchen, glattes ER (Röhren ohne Ribosomen), Lysosomen, Globine unter der Membran.
  import { store, animMode } from '../game.svelte';
  import CellLife from './CellLife.svelte';
  import CellMotion from './CellMotion.svelte';
  import CellAmbient from './CellAmbient.svelte';
  import { tap, milestonesReached } from '../../core/actions';
  import { fmtMass } from '../../core/num';
  import { looks, type Look } from '../../core/visual';
  import { hasMito, stageOf } from '../../core/tick';

  /** zoom: Vollbild-Ansicht (Feedback 159), ohne Tippen auf Nahrung, mit Namen der Strukturen; vb = Bildausschnitt */
  let { zoom = false, vb = '0 0 370 190' }: { zoom?: boolean; vb?: string } = $props();
  const st = $derived(store.s.run.structures);
  const tr = $derived(store.s.run.traits);
  const step = (n: number) => (n <= 0 ? 0 : Math.min(5, 1 + Math.floor(Math.log2(n))));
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
  const stg = $derived(s3 ? 3 : 2);
  // Meilensteine bringen eigene Elemente ins Bild (Feedback 159)
  const msZyto = $derived(Math.min(8, milestonesReached('zytoplasma', st.zytoplasma.count, stg)));
  const msRibo = $derived(Math.min(4, milestonesReached('ribosom', st.ribosom.count, stg)));
  const msMem = $derived(Math.min(6, milestonesReached('membran', st.membran.count, stg)));
  const msGolgi = $derived(Math.min(6, milestonesReached('golgi', st.golgi?.count ?? 0, stg)));
  const kapsel = $derived(step(tr.kapsel));
  const cortex = $derived(step(tr.zellwand));
  const toxin = $derived(step(tr.toxin));
  /** Zentrosom neben dem Kern: Ausgangspunkt der Mikrotubuli */
  const CENTRO = { x: 188, y: 62 };
  // Endpunkte so, dass kein Mikrotubulus durch den Zellkern läuft
  const mtEnd = [[176, 24], [292, 46], [300, 150], [236, 168], [120, 30], [318, 100], [262, 26], [204, 170]];
  const polyPos = [[204, 128], [262, 84], [96, 150], [238, 150]];
  const vesPos = [[286, 50], [300, 74], [310, 60], [296, 96], [318, 80], [280, 40]];
  const islandI = [1, 6, 3, 8, 0, 5];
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
  // Bewegung (Feedback 166): Geißel-Tempo nach Anzahl; Teilchen meiden den Zellkern; ATP-Funken am Mitochondrium,
  // sonst im Zytoplasma (Glykolyse); ab Eukaryot Zytoplasmaströmung und Vesikel vom ER zum Golgi
  const mode = $derived(animMode());
  const flagDur = $derived(Math.max(0.6, 1.8 - 0.18 * Math.log2(1 + st.geissel.count)) * (mode === 'reduziert' ? 2.5 : 1));
  const lifePorts = $derived(transLooks.map((_, i) => memPos(i, 10, 0)));
  const lifeRibos = $derived([
    ...erLooks.slice(0, 1).flatMap(() => [0, 2, 4].map((k) => { const a = Math.PI * (0.62 + k * 0.15); const r = N.r + 11.8; return { x: N.x + Math.cos(a) * r, y: N.y + Math.sin(a) * r }; })),
    ...polyPos.slice(0, msRibo).map((p) => ({ x: p[0] + 22, y: p[1] })),
  ].slice(0, 6));
  const lifeAtp = $derived(mito ? { cx: 206, cy: 43, rx: 15, ry: 6 } : { cx: 230, cy: 100, rx: 70, ry: 50 });
  const lifeVes = $derived((st.golgi?.count ?? 0) > 0 ? { from: { x: N.x - 6, y: N.y - N.r - 12 }, to: { x: 250, y: 60 } } : null);
  // Punkt 242: Exozytose: Vesikel vom Golgi zur Membran (rechte Zellhälfte), mehr mit den Golgi-Meilensteinen
  const golgiAt = (i: number) => ({ x: 250 + (i % 3) * 22 + 12, y: 62 + Math.floor(i / 3) * 34 + 11 });
  const exo = $derived(golgiLooks.length > 0 ? { from: golgiLooks.map((_, i) => golgiAt(i)), to: [{ x: 300, y: 32 }, { x: 324, y: 78 }, { x: 326, y: 110 }, { x: 296, y: 160 }, { x: 250, y: 172 }], n: 1 + Math.min(2, msGolgi) } : null);
  /** Strömung: Zellmitte und Halbachsen der Kreisbahn der Zytoplasma-Partikel */
  const ORBIT = '180 96 140 68';
  // Hülle leuchtet bei jedem Kauf kurz auf (Feedback 159)
  let litN = $state(0);
  let total = 0;
  $effect(() => {
    const n = Object.values(st).reduce((a, x) => a + (x?.count ?? 0), 0);
    if (n > total && total > 0) litN++;
    total = n;
  });

  // ---------- Tippen: Nahrung aufnehmen ----------
  let wrap = $state<HTMLDivElement>() as HTMLDivElement;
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

{#if zoom}
  <svg viewBox={vb} class="cell zoomed" class:still={mode === 'aus'} class:slow={mode === 'reduziert'} style:--flag-dur="{flagDur}s" role="img" aria-label={s3 ? 'Querschnitt durch den Eukaryoten, vergrößert' : 'Querschnitt durch den Proto-Eukaryoten, vergrößert'}>{@render picture()}</svg>
{:else}
<div class="wrap" class:popping bind:this={wrap} onpointerdown={onTap} role="button" tabindex="0" aria-label="Auf die Zelle tippen: Nahrung aufnehmen"
  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doTap(wrap.clientWidth / 2, wrap.clientHeight / 2); } }}>
<CellAmbient />
<svg viewBox="0 0 370 190" class="cell" class:starved={eff < 0.6} class:still={mode === 'aus'} class:slow={mode === 'reduziert'} style:--flag-dur="{flagDur}s" role="img" aria-label={s3 ? 'Querschnitt durch den Eukaryoten' : 'Querschnitt durch den Proto-Eukaryoten'}>{@render picture()}</svg>
  {#each floats as f (f.id)}
    <span class="float num" style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</div>
{/if}

{#snippet picture()}
  <defs>
    <radialGradient id="plasma2" cx="50%" cy="45%" r="65%">
      <stop offset="0" style="stop-color: var(--cell-plasma-1)" />
      <stop offset="0.75" style="stop-color: var(--cell-plasma-2)" />
      <stop offset="1" style="stop-color: var(--cell-plasma-3)" />
    </radialGradient>
    <!-- Punkt 242: sparsames Leuchten um Kern und Mitochondrium -->
    <radialGradient id="kern-glow2">
      <stop offset="0.45" style="stop-color: var(--cell-dna); stop-opacity: 0.2" />
      <stop offset="1" style="stop-color: var(--cell-dna); stop-opacity: 0" />
    </radialGradient>
    <radialGradient id="mito-glow">
      <stop offset="0.3" style="stop-color: var(--r-glukose); stop-opacity: 0.22" />
      <stop offset="1" style="stop-color: var(--r-glukose); stop-opacity: 0" />
    </radialGradient>
  </defs>

  <!-- Glykokalyx (Merkmal): Zuckerketten außen auf der Membran, dicker mit der Stufe -->
  {#if kapsel > 0}
    <path class="pop caps" data-name="Glykokalyx (Zuckerketten auf der Membran)" data-memb={outline} d={outline} fill="var(--cell-capsule)" fill-opacity="0.12" stroke="var(--cell-capsule)" stroke-width={6 + kapsel * 4} stroke-opacity={0.18 + kapsel * 0.04} stroke-linejoin="round" />
  {/if}
  <!-- Porenbildner (Merkmal Toxin): ausgeschleuste Peptide -->
  {#each Array(toxin * 2) as _, i (i)}
    {@const x = 28 + (i % 2) * 10 + rand(i + 11) * 6}
    {@const y = 52 + i * 9}
    <path class="pop" data-name="Porenbildner (Gift-Peptide)" d="M{x} {y - 3}l3 3l-3 3l-3 -3z" fill="var(--cell-toxin)" />
  {/each}

  <!-- Eukaryotische Geißel(n): lang, glatte Welle, aus einem Basalkörper -->
  <g fill="none" stroke-linecap="round">
    {#each flagLooks as l, i (i + ':' + l.stage)}
      {@const y = 70 + i * 34}
      <path data-name="Geißel (9+2)" class="flag" style:animation-delay="{i * -0.6}s" stroke={col(l, 'var(--cell-line)')} stroke-width={2.2 * l.w}
        d="M322 {y} c 10 -14 18 14 28 0 s 18 14 {16 * l.len} 0" />
      <circle cx="318" cy={y} r="2.6" fill="var(--cell-line)" opacity="0.8" />
    {/each}
  </g>

  <g class="body">
    <!-- Plasmamembran ohne Zellwand; Leuchten ohne Filter -->
    <!-- Punkt 242: durchscheinende Schichten, Membran wabert (data-memb), Leuchten additiv an der Kante -->
    <path data-name="Zytoplasma" data-memb={outline} d={outline} fill="url(#plasma2)" fill-opacity="0.86" />
    <path data-memb={outline} d={outline} transform="translate(183 96) scale(0.88 0.84) translate(-183 -96)" fill="var(--cell-plasma-1)" opacity="0.2" />
    <path class="add" data-memb={outline} d={outline} fill="none" stroke="var(--cell-line)" stroke-width="7" style="opacity: var(--cell-glow, 0.35)" />
    <path data-memb={outline} d={outline} fill="none" stroke="var(--cell-line)" stroke-width="1.6" />

    <!-- Zellkortex (Merkmal): Aktinnetz direkt unter der Membran -->
    {#if cortex > 0}
      <path class="pop" data-name="Zellkortex (Aktinnetz unter der Membran)" data-memb={outline} d={outline} transform="translate(183 96) scale(0.955) translate(-183 -96)" fill="none" stroke="var(--cell-line)" stroke-width={0.8 + cortex * 0.7} stroke-dasharray="2 2.5" opacity="0.7" />
    {/if}
    <!-- Meilensteine Zytoplasma: Mikrotubuli vom Zentrosom aus (Zytoskelett) -->
    {#if msZyto > 0}
      <g data-name="Mikrotubuli (Zytoskelett)" stroke="var(--cell-mrna)" stroke-width="0.9" fill="none" opacity="0.8">
        {#each mtEnd.slice(0, msZyto) as e, i (i)}<path class="pop" d="M{CENTRO.x} {CENTRO.y} Q {(CENTRO.x + e[0]) / 2 + (i % 2 ? 6 : -6)} {(CENTRO.y + e[1]) / 2} {e[0]} {e[1]}" />{/each}
        <circle cx={CENTRO.x} cy={CENTRO.y} r="2.6" fill="var(--cell-mrna)" />
      </g>
    {/if}
    <!-- Zytoplasma-Partikel -->
    {#each zytoLooks as l, i (i + ':' + l.stage)}
      <g data-move="orbit" data-i={i} data-c="{zytoPos[i].x} {zytoPos[i].y}" data-orbit={ORBIT}><circle data-name="Enzyme im Zytoplasma" class="pop" class:pulse={l.pulse} cx={zytoPos[i].x} cy={zytoPos[i].y} r={1.2 * l.w * l.len} fill={col(l, 'var(--cell-crowd)')} opacity="0.8" /></g>
    {/each}

    <!-- Membran-Transporter (Zucker) -->
    {#each transLooks as l, i (i + ':' + l.stage)}
      {@const p = memPos(i, 10, 0)}
      <circle data-name="Zucker-Transporter" class="pop" class:pulse={l.pulse} cx={p.x} cy={p.y} r={2.4 * l.w} fill={col(l, 'var(--cell-transporter)')} stroke="var(--cell-line)" stroke-width="0.7" />
    {/each}
    <!-- Fettsäure-Transporter -->
    {#each fatLooks as l, i (i + ':' + l.stage)}
      {@const p = memPos(i, 8, 0.5)}
      <rect data-name="Fettsäure-Transporter" class="pop" class:pulse={l.pulse} x={p.x - 2} y={p.y - 4 * l.len} width="4" height={8 * l.len} rx="1.5" fill={col(l, 'var(--r-lipid)')} fill-opacity="0.6" stroke="var(--r-lipid)" stroke-width={0.8 * l.w} />
    {/each}

    <!-- Meilensteine Membran: Transporter-Inseln -->
    {#each islandI.slice(0, msMem) as k, i (i)}
      {@const p = memPos(k, 10, 0.5)}
      <g class="pop" data-name="Transporter-Insel (Meilenstein Membran)" fill="var(--rank-1)" stroke="var(--cell-line)" stroke-width="0.6">
        <circle cx={p.x - 4} cy={p.y} r="2.1" /><circle cx={p.x} cy={p.y + (p.top ? 2 : -2)} r="2.1" /><circle cx={p.x + 4} cy={p.y} r="2.1" />
      </g>
    {/each}
    <!-- Raues ER: Membranschichten um den Kern, mit Ribosomen besetzt -->
    {#each erLooks as l, i (i + ':' + l.stage)}
      {@const r = N.r + 10 + i * 7}
      <g data-move="sway" data-i={i + 5} data-c="{N.x} {N.y}"><g class="pop" class:pulse={l.pulse} data-name="Raues ER (mit Ribosomen)">
        <path d="M{N.x - r * 0.2} {N.y - r} A {r} {r} 0 0 0 {N.x - r * 0.2} {N.y + r}" fill="none" stroke={col(l, 'var(--cell-ribo)')} stroke-width={1.3 * l.w} opacity="0.85" />
        {#each Array(6) as _, k}
          {@const a = Math.PI * (0.62 + k * 0.15)}
          <circle data-move="twinkle" data-i={i * 6 + k} cx={N.x + Math.cos(a) * (r + 1.8)} cy={N.y + Math.sin(a) * (r + 1.8)} r={1.1 * l.w} fill="var(--cell-ribo)" />
        {/each}
      </g></g>
    {/each}

    <!-- Zellkern: Doppelmembran mit Kernporen, Chromatin, Nukleolus -->
    <circle class="add" cx={N.x} cy={N.y} r={N.r + 12} fill="url(#kern-glow2)" />
    <circle cx={N.x} cy={N.y} r={N.r + 3} fill="none" stroke="var(--cell-dna)" stroke-width="1.2" opacity="0.8" />
    <circle data-name="Zellkern" cx={N.x} cy={N.y} r={N.r} fill="var(--cell-dna)" fill-opacity="0.16" stroke="var(--cell-dna)" stroke-width="1.4" />
    {#each poreLooks as l, i (i + ':' + l.stage)}
      {@const a = (i / 8) * Math.PI * 2 + 0.3}
      <rect data-name="Kernpore" class="pop" class:pulse={l.pulse} x={N.x + Math.cos(a) * (N.r + 1.5) - 1.6 * l.w} y={N.y + Math.sin(a) * (N.r + 1.5) - 1.6 * l.w} width={3.2 * l.w} height={3.2 * l.w} rx="1" fill={col(l, 'var(--paper)')} stroke="var(--cell-dna)" stroke-width="0.8" />
    {/each}
    <g data-move="sway" data-i="2" data-c="{N.x} {N.y}"><path d="M{N.x - 16} {N.y + 4} c 6 -18 14 4 20 -10 s 12 8 8 18 M{N.x - 12} {N.y + 14} c 8 -6 12 4 20 -2" fill="none" stroke="var(--cell-dna)" stroke-width="1.3" opacity="0.8" />
    <circle cx={N.x + 9} cy={N.y - 9} r="5" fill="var(--cell-dna)" opacity="0.45" /></g>

    <!-- Golgi-Apparat: gebogene Stapel mit Vesikeln -->
    {#each golgiLooks as l, i (i + ':' + l.stage)}
      {@const gx = 250 + (i % 3) * 22}
      {@const gy = 62 + Math.floor(i / 3) * 34}
      <g data-move="sway" data-i={i + 12} data-c="{gx} {gy + 4}"><g class="pop" class:pulse={l.pulse} data-name="Golgi-Apparat" fill="none" stroke={col(l, 'var(--r-enzym)')} stroke-width={1.3 * l.w} stroke-linecap="round">
        <path d="M{gx - 9} {gy} q 9 -6 18 0" /><path d="M{gx - 10} {gy + 4} q 10 -6 20 0" /><path d="M{gx - 9} {gy + 8} q 9 -6 18 0" />
        <circle cx={gx + 12} cy={gy + 11} r="1.8" fill="var(--r-enzym)" fill-opacity="0.4" />
      </g></g>
    {/each}

    <!-- Meilensteine Golgi: sekretorische Vesikel auf dem Weg zur Membran -->
    {#each vesPos.slice(0, msGolgi) as v, i (i)}
      <g data-move="drift" data-i={i + 20}><circle class="pop" data-name="Sekretorisches Vesikel" cx={v[0]} cy={v[1]} r="2.6" fill="var(--r-enzym)" fill-opacity="0.35" stroke="var(--r-enzym)" stroke-width="0.8" /></g>
    {/each}
    <!-- Meilensteine Ribosomen: freie Polysomen im Zytoplasma -->
    {#each polyPos.slice(0, msRibo) as p, i (i)}
      <g data-move="drift" data-i={i + 30}><g class="pop" data-name="Polysom (mehrere Ribosomen an einer mRNA)">
        <path d="M{p[0]} {p[1]} c 5 -5 10 5 15 0 s 10 5 15 0 s 10 5 15 0" fill="none" stroke="var(--cell-mrna)" stroke-width="0.9" />
        {#each Array(4) as _, k}<circle cx={p[0] + 5 + k * 12} cy={p[1] + (k % 2 ? 2 : -2)} r="2.2" fill="var(--cell-ribo)" />{/each}
      </g></g>
    {/each}
    <!-- Lipidtröpfchen: Füllstand des Lipid-Speichers -->
    {#each Array(drops) as _, i}
      <g data-move="drift" data-i={i + 40}><circle data-name="Lipidtröpfchen" cx={dropPos[i][0]} cy={dropPos[i][1]} r={4 + (i % 3)} fill="var(--r-lipid)" fill-opacity="0.35" stroke="var(--r-lipid)" stroke-width="0.9" /></g>
    {/each}

    <!-- Mitochondrium: Doppelmembran, innere Membran zu Cristae gefaltet (orange wie eine MitoTracker-Färbung) -->
    {#if mito}
      <g data-move="glide" data-i="1" data-c="206 44">
      <circle class="add" cx="206" cy="44" r="26" fill="url(#mito-glow)" />
      <g transform="translate(206 44) rotate(-8)" data-name="Mitochondrium (Cristae)">
        <rect x="-19" y="-9" width="38" height="18" rx="9" fill="var(--r-glukose)" fill-opacity="0.18" stroke="var(--r-glukose)" stroke-width="1.4" />
        <rect x="-16" y="-6" width="32" height="12" rx="6" fill="none" stroke="var(--r-glukose)" stroke-width="0.8" opacity="0.8" />
        {#each Array(cristae) as _, k}
          {@const x = -13 + (k * 26) / Math.max(1, cristae - 1)}
          <path d={k % 2 ? `M${x.toFixed(1)} 6v-7` : `M${x.toFixed(1)} -6v7`} stroke="var(--r-glukose)" stroke-width="0.9" stroke-linecap="round" />
        {/each}
      </g>
      </g>
    {/if}

    <!-- Glattes ER: verzweigte Röhren ohne Ribosomen, unter dem Kern (Lipid-Synthese) -->
    {#each serLooks as l, i (i + ':' + l.stage)}
      {@const y = 140 + i * 6}
      <g data-move="sway" data-i={i + 50} data-c="{170 + (i % 2) * 4} {y}"><path data-name="Glattes ER" class="pop" class:pulse={l.pulse} d="M{158 + (i % 2) * 4} {y} c 6 -5 10 5 16 0 s 10 5 {14 * l.len} 0 m -14 0 l 4 6" fill="none" stroke={col(l, 'var(--r-lipid)')} stroke-width={1.6 * l.w} stroke-linecap="round" opacity="0.85" /></g>
    {/each}

    <!-- Lysosomen: runde Bläschen mit körnigem Inhalt (Hydrolasen) -->
    {#each lysoLooks as l, i (i + ':' + l.stage)}
      {@const p = lysoPos[i]}
      <g data-move="drift" data-i={i + 60}><g class="pop" class:pulse={l.pulse} data-name="Lysosom">
        <circle cx={p[0]} cy={p[1]} r={4.2 * l.len} fill="var(--r-hydrolase)" fill-opacity="0.22" stroke={col(l, 'var(--r-hydrolase)')} stroke-width={1 * l.w} />
        <circle cx={p[0] - 1.3} cy={p[1] - 0.8} r="0.9" fill="var(--r-hydrolase)" /><circle cx={p[0] + 1.4} cy={p[1] + 1} r="0.8" fill="var(--r-hydrolase)" />
      </g></g>
    {/each}

    <!-- Globine: lösliche Proteine (keine Organellen), feine rote Punkte dicht unter der Membran -->
    {#each globLooks as l, i (i + ':' + l.stage)}
      {@const p = memPos(i, 12, 0.25)}
      {@const y = p.top ? p.y + 8 : p.y - 8}
      <g class="pop" class:pulse={l.pulse} data-name="Globine (binden Sauerstoff)" fill={col(l, 'var(--rose)')}>
        <circle cx={p.x - 1.4} cy={y} r={1 * l.w} /><circle cx={p.x + 1.4} cy={y} r={1 * l.w} /><circle cx={p.x} cy={y - 1.8} r={1 * l.w} />
      </g>
    {/each}

    <!-- Chaperone (TRiC) -->
    {#each chapLooks as l, i (i + ':' + l.stage)}
      {@const p = chapPos[i]}
      <g data-move="orbit" data-i={i + 70} data-c="{p[0]} {p[1]}" data-orbit={ORBIT}><g class="pop" class:pulse={l.pulse} data-name="Chaperon (TRiC)" stroke={col(l, 'var(--r-enzym)')} stroke-width={0.9 * l.w} fill="var(--r-enzym)" fill-opacity="0.25">
        <rect x={p[0] - 3} y={p[1] - 4 * l.len} width="6" height={8 * l.len} rx="1.6" />
      </g></g>
    {/each}
    <!-- Bewegung (Feedback 166) -->
    {#if mode !== 'aus'}
      <CellLife inner={{ cx: 183, cy: 96, rx: 136, ry: 70 }} avoid={{ x: N.x, y: N.y, r: N.r + 4 }} ports={lifePorts} ribos={lifeRibos} atp={lifeAtp} stream vesicle={lifeVes} lipids oxygen={s3} />
    {/if}
    <!-- Punkt 242: Membran wabert, Organellen gleiten und kreisen mit der Strömung, Exozytose am Golgi -->
    <CellMotion {exo} calm={eff < 0.6} />
  </g>
  {#if litN > 0}{#key litN}<path class="lit" d={outline} fill="none" stroke="var(--cell-line)" stroke-width="9" />{/key}{/if}
  {#if fx}
    {#key fx.n}
      <path class="fxring" d={outline} fill="none" stroke="var(--rank-1)" stroke-width="5" />
    {/key}
  {/if}
{/snippet}

<style>
  .wrap { position: relative; isolation: isolate; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; transition: transform 0.12s ease-out; }
  .wrap.popping { transform: scale(0.97); }
  .wrap:focus-visible { outline: 2px dashed var(--ochre); outline-offset: 4px; border-radius: 40px; }
  .float {
    position: absolute; z-index: 3; transform: translate(-50%, -50%); font-weight: 700; font-family: var(--serif); font-size: 1.05rem;
    color: var(--good); pointer-events: none; animation: rise 0.9s ease-out forwards; text-shadow: 0 0 4px var(--paper), 0 0 2px var(--paper);
  }
  @keyframes rise { from { opacity: 1; transform: translate(-50%, -50%); } to { opacity: 0; transform: translate(-50%, -190%); } }
  /* Punkt 242: das Atmen übernimmt die Membran selbst (CellMotion); das SVG liegt zwischen den Canvas-Ebenen */
  .cell { position: relative; z-index: 1; width: 100%; height: auto; display: block; pointer-events: none; }
  .add { mix-blend-mode: var(--cell-blend, normal); }
  .cell.zoomed { height: 100%; pointer-events: auto; animation: none; will-change: auto; }
  .starved .body { filter: saturate(0.5); }
  .flag { animation: wave var(--flag-dur, 1.6s) ease-in-out infinite alternate; transform-box: fill-box; transform-origin: left center; }
  /* Animationen reduziert / aus (Optionen, Feedback 166); Kauf- und Meilenstein-Effekte bleiben */
  .slow .pulse { animation-duration: 3.5s; }
  .still, .still .flag, .still .pulse { animation: none; }
  @keyframes wave { from { transform: skewY(-5deg) scaleY(0.9); } to { transform: skewY(5deg) scaleY(1.1); } }
  .pop { transform-box: fill-box; transform-origin: center; animation: pop 0.6s ease-out; }
  @keyframes pop { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.8); opacity: 1; } 100% { transform: scale(1); } }
  .pulse { animation: rankpulse 1.6s ease-in-out infinite; }
  @keyframes rankpulse { 50% { opacity: 0.4; } }
  .lit { animation: lit 0.5s ease-out forwards; pointer-events: none; }
  @keyframes lit { 0% { opacity: 0.75; } 100% { opacity: 0; } }
  .fxring { transform-box: fill-box; transform-origin: center; animation: fxring 1.6s ease-out forwards; pointer-events: none; }
  @keyframes fxring { 0% { opacity: 0; transform: scale(0.9); } 20% { opacity: 1; } 100% { opacity: 0; transform: scale(1.08); } }
</style>

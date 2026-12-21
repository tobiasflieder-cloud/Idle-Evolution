<script lang="ts">
  import { store, animMode } from '../game.svelte';
  import CellLife from './CellLife.svelte';
  import CellMotion from './CellMotion.svelte';
  import CellAmbient from './CellAmbient.svelte';
  import { tap, milestonesReached } from '../../core/actions';
  import { fmtMass } from '../../core/num';
  import { looks, type Look } from '../../core/visual';

  /** zoom: Vollbild-Ansicht (Feedback 159), ohne Tippen auf Nahrung, mit Namen der Strukturen; vb = Bildausschnitt */
  let { zoom = false, vb = '0 0 370 190' }: { zoom?: boolean; vb?: string } = $props();
  const st = $derived(store.s.run.structures);
  const tr = $derived(store.s.run.traits);
  /** Stufen eines Merkmals grob in 0–5 Schritte (1, 2–3, 4–7, 8–15, …) */
  const step = (n: number) => (n <= 0 ? 0 : Math.min(5, 1 + Math.floor(Math.log2(n))));
  // Meilensteine bringen eigene Elemente ins Bild (Feedback 159)
  const msRibo = $derived(Math.min(5, milestonesReached('ribosom', st.ribosom.count)));
  const msZyto = $derived(Math.min(6, milestonesReached('zytoplasma', st.zytoplasma.count)));
  const msMem = $derived(Math.min(6, milestonesReached('membran', st.membran.count)));
  const msFlag = $derived(milestonesReached('geissel', st.geissel.count));
  const glycogen = $derived(st.zytoplasma.count >= 300);
  const kapsel = $derived(step(tr.kapsel));
  const wallUp = $derived(step(tr.zellwand));
  const toxin = $derived(step(tr.toxin));
  // Polysomen: eine mRNA, an der mehrere Ribosomen gleichzeitig ablesen
  const polyPos = [[78, 70], [214, 124], [98, 128], [226, 62], [150, 142]];
  // Enzymkomplexe (Metabolon): Ring aus sechs Enzymen
  const metaPos = [[120, 58], [250, 100], [70, 104], [196, 70], [262, 132], [124, 116]];
  const granPos = Array.from({ length: 9 }, (_, i) => ({ x: 92 + rand(i + 40) * 170, y: 58 + rand(i + 60) * 76 }));
  const islandX = [72, 248, 120, 200, 96, 272];
  const toxPos = Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (0.55 + (i / 10) * 0.9); return { x: 150 + Math.cos(a) * (170 + rand(i + 3) * 14), y: 95 + Math.sin(a) * (90 + rand(i + 5) * 8) }; });
  // Deterministische Pseudo-Zufallspositionen innerhalb der Zelle
  function rand(i: number) {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  // Jeder Kauf ist sichtbar: bis zur Höchstzahl neue Elemente, danach Verstärkungs-Runden (Feedback 48)
  const flagLooks = $derived(looks(st.geissel.count, 10));
  const riboLooks = $derived(looks(st.ribosom.count, 24));
  const transLooks = $derived(looks(st.membran.count - 1, 12)); // die erste Membran ist die Zellhülle selbst
  const zytoLooks = $derived(looks(st.zytoplasma.count, 30));
  const plasLooks = $derived(looks(st.plasmid.count, 6, 1));
  const nukLooks = $derived(looks(st.nukleoid.count, 4, 1));
  const chapLooks = $derived(looks(st.chaperon?.count ?? 0, 8));
  const chapPos = Array.from({ length: 8 }, (_, i) => ({ x: 62 + (i % 4) * 12 + (i > 3 ? 6 : 0), y: i > 3 ? 108 : 76 }));
  const col = (l: Look, base: string) => (l.color < 0 ? base : `var(--rank-${l.color})`);
  const riboPos = Array.from({ length: 24 }, (_, i) => {
    const a = rand(i) * Math.PI * 2;
    const r = Math.sqrt(rand(i + 100));
    return { x: 170 + Math.cos(a) * r * 112, y: 95 + Math.sin(a) * r * 42 };
  });
  const zytoPos = Array.from({ length: 30 }, (_, i) => {
    const a = rand(i + 900) * Math.PI * 2;
    const r = Math.sqrt(rand(i + 700));
    return { x: 165 + Math.cos(a) * r * 118, y: 95 + Math.sin(a) * r * 46 };
  });
  const plasPos = Array.from({ length: 6 }, (_, i) => ({ x: 95 + i * 32 + rand(i + 7) * 10, y: i % 2 ? 66 : 124 }));
  const crowd = Array.from({ length: 90 }, (_, i) => {
    const a = rand(i + 300) * Math.PI * 2;
    const r = Math.sqrt(rand(i + 500));
    return { x: 165 + Math.cos(a) * r * 122, y: 95 + Math.sin(a) * r * 48 };
  });
  /** Punkt 242: Stadion-Form (Rechteck mit halbrunden Enden) als Pfad, damit die Membran wabern kann */
  const stadium = (x: number, y: number, w: number, h: number) => { const r = h / 2; return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`; };
  const WALL = stadium(22, 30, 286, 130);
  const PLASMA = stadium(30, 38, 270, 114);
  /** Geißel-Form: Welle, ab 1000 Stück zackig, dann eng gewunden */
  function flagPath(y: number, form: number): string {
    if (form % 3 === 1) return `M300 ${y} l 8 -7 l 8 14 l 8 -14 l 8 14 l 8 -14 l 8 14 l 8 -7`;
    if (form % 3 === 2) return `M300 ${y} c 6 -10 10 10 15 0 s 10 10 15 0 s 10 10 15 0 s 10 10 15 0`;
    return `M300 ${y} c 12 -10 18 10 30 0 s 18 10 30 0`;
  }

  // Kurzer Effekt nach Spezialisierung oder großem Meilenstein (Feedback 47)
  let fx = $state<{ id: string; kind: string; n: number } | null>(null);
  let fxTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const f = store.cellFx;
    if (!f) return;
    fx = { ...f };
    clearTimeout(fxTimer);
    fxTimer = setTimeout(() => (fx = null), 1800);
  });
  const eff = $derived(store.s.live.sinkEff.wachstum);
  // Bewegung (Feedback 166): Einstellung, Geißel-Tempo nach Anzahl, Orte für Teilchen
  const mode = $derived(animMode());
  const flagDur = $derived(Math.max(0.35, 1.1 - 0.12 * Math.log2(1 + st.geissel.count)) * (mode === 'reduziert' ? 2.5 : 1));
  const lifePorts = $derived(transLooks.map((_, i) => ({ x: 60 + i * 20, y: i % 2 === 1 ? 38.5 : 151.5, top: i % 2 === 1 })));
  const lifeRibos = $derived([...riboLooks.slice(0, 4).map((_, i) => riboPos[i]), ...polyPos.slice(0, msRibo).map((p) => ({ x: p[0] + 27, y: p[1] }))].slice(0, 6));

  // Kurzer Puls, wenn eine Struktur dazukommt
  let total = 0;
  $effect(() => {
    const t = Object.values(st).reduce((a, x) => a + x.count, 0);
    if (t > total && total > 0) {
      popping = true;
      setTimeout(() => (popping = false), 160);
      litN++; // Hülle leuchtet kurz auf (Feedback 159)
    }
    total = t;
  });

  // ---------- Tippen: Nahrung aufnehmen ----------
  let wrap = $state<HTMLDivElement>() as HTMLDivElement;
  let floats = $state<{ id: number; x: number; y: number; text: string }[]>([]);
  let bubbles = $state<{ id: number; x: number; y: number; dx: number; dy: number }[]>([]);
  let popping = $state(false);
  let litN = $state(0);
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

{#if zoom}
  <svg viewBox={vb} class="cell zoomed" class:still={mode === 'aus'} class:slow={mode === 'reduziert'} style:--flag-dur="{flagDur}s" role="img" aria-label="Querschnitt durch die Bakterienzelle, vergrößert">{@render picture()}</svg>
{:else}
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
<CellAmbient />
<svg viewBox="0 0 370 190" class="cell" class:starved={eff < 0.6} class:still={mode === 'aus'} class:slow={mode === 'reduziert'} style:--flag-dur="{flagDur}s" role="img" aria-label="Querschnitt durch die Bakterienzelle">{@render picture()}</svg>
  {#each bubbles as b (b.id)}
    <span class="bubble" style:left="{b.x}px" style:top="{b.y}px" style:--dx="{b.dx}px" style:--dy="{b.dy}px"></span>
  {/each}
  {#each floats as f (f.id)}
    <span class="float num" style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</div>
{/if}

{#snippet picture()}
  <defs>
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
    <!-- Punkt 242: sparsames Leuchten um das Erbgut -->
    <radialGradient id="kern-glow">
      <stop offset="0" style="stop-color: var(--cell-dna); stop-opacity: 0.22" />
      <stop offset="1" style="stop-color: var(--cell-dna); stop-opacity: 0" />
    </radialGradient>
  </defs>

  <!-- Kapsel (Merkmal): Schleimhülle aus Zuckerketten außen um die Zellwand, dicker mit der Stufe -->
  {#if kapsel > 0}
    {@const cd = stadium(14 - kapsel * 2, 22 - kapsel * 2, 302 + kapsel * 4, 146 + kapsel * 4)}
    <path class="pop caps" data-name="Kapsel (Schleimhülle aus Zuckerketten)" data-memb={cd} d={cd}
      fill="var(--cell-capsule)" fill-opacity={0.1 + kapsel * 0.03} stroke="var(--cell-capsule)" stroke-width={2 + kapsel * 1.6} stroke-opacity="0.55" />
  {/if}
  <!-- Bakteriozine (Merkmal Toxin): ausgeschleuste Gift-Peptide vor der Zelle -->
  {#each toxPos.slice(0, toxin * 2) as p, i (i)}
    <path class="pop tox" data-name="Bakteriozine (Gift-Peptide)" d="M{p.x} {p.y - 3}l3 3l-3 3l-3 -3z" fill="var(--cell-toxin)" />
  {/each}

  <!-- Peritriche Begeißelung: Geißeln rundum -->
  {#if st.geissel.spec}
    <g stroke="var(--cell-line)" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.85">
      {#each Array(8) as _, i}
        {@const x = 70 + i * 28}
        <g transform="rotate({i % 2 ? 180 : 0} {x} 95)"><path class="flag" style:animation-delay="{i * -0.2}s" d="M{x} 30 c -5 -6 5 -10 0 -14 s 5 -10 0 -14" /></g>
      {/each}
    </g>
  {/if}

  <!-- Geißeln (bis 10, danach dicker, länger, Farbstufen) -->
  <g class="flagella" fill="none" stroke-linecap="round" stroke-linejoin="round">
    {#each flagLooks as l, i (i + ':' + l.stage + ':' + l.form)}
      {@const y = 70 + i * 6}
      <g transform="rotate({-27 + i * 6} 300 {y})">
        <g transform="translate(300 {y}) scale({l.len} 1) translate(-300 {-y})">
          <path data-name="Geißel" class="flag grow" class:pulse={l.pulse} style:animation-delay="{i * -0.3}s" stroke={col(l, 'var(--cell-line)')} stroke-width={1.6 * l.w} vector-effect="non-scaling-stroke" d={flagPath(y, l.form)} />
        </g>
      </g>
    {/each}
  </g>

  <g class="body">
    <!-- Zellwand + Membran (doppelte Kontur) -->
    {#if st.membran.spec}
      <!-- Doppelmembran: äußere Membran mit Periplasma-Raum -->
      {@const od = stadium(14, 22, 302, 146)}
      <path data-memb={od} d={od} fill="var(--cell-outer)" fill-opacity="0.75" stroke="var(--cell-line)" stroke-width="1.4" stroke-dasharray="5 2" opacity="0.9" />
    {/if}
    <!-- Punkt 242: durchscheinende Schichten (Zellwand, Zytoplasma, hellere Innenzone), Membran wabert (data-memb) -->
    <path data-name="Zellwand" data-memb={WALL} d={WALL} fill="var(--cell-wall)" opacity="0.7" />
    <!-- Leuchten ohne Filter: breite, durchsichtige Linie (Feedback 83), additiv an der Kante -->
    <path class="add" data-memb={WALL} d={WALL} fill="none" stroke="var(--cell-line)" stroke-width="7" style="opacity: var(--cell-glow, 0.35)" />
    <path data-memb={WALL} d={WALL} fill="none" stroke="var(--cell-line)" stroke-width="1.8" />
    <path data-name="Zytoplasma" data-memb={PLASMA} d={PLASMA} fill={st.zytoplasma.spec ? 'url(#plasma-dicht)' : 'url(#plasma)'} fill-opacity="0.84" stroke="var(--cell-line)" stroke-width="1.2" stroke-opacity="0.8" />
    <path data-memb={PLASMA} d={PLASMA} transform="translate(165 95) scale(0.86 0.8) translate(-165 -95)" fill="var(--cell-plasma-1)" opacity="0.22" />
    {#if st.zytoplasma.spec}
      <!-- Dichtes Zytoplasma: viele Makromoleküle -->
      {#each crowd as c}<circle cx={c.x} cy={c.y} r="1.3" fill="var(--cell-crowd)" opacity="0.45" />{/each}
    {/if}
    <!-- Verstärkte Zellwand (Merkmal): Peptidoglykan-Netz, mehr Lagen mit der Stufe -->
    {#if wallUp > 0}
      {@const pd = stadium(26, 34, 278, 122)}
      <path class="pop" data-name="Peptidoglykan (verstärkte Zellwand)" data-memb={pd} d={pd} fill="none" stroke="var(--cell-line)" stroke-width={1 + wallUp * 0.9} stroke-dasharray="3 2" opacity="0.7" />
    {/if}
    <!-- Zytoplasma: jedes Stück ein kleines Enzym-Partikel -->
    {#each zytoLooks as l, i (i + ':' + l.stage)}
      <g data-move="jitter" data-i={i}><circle data-name="Enzyme im Zytoplasma" class="pop" class:pulse={l.pulse} cx={zytoPos[i].x} cy={zytoPos[i].y} r={1.2 * l.w * l.len} fill={col(l, 'var(--cell-crowd)')} opacity="0.85" /></g>
    {/each}
    <!-- Meilensteine Zytoplasma: Enzymkomplexe (Metabolon), ab 300 Glykogen-Körnchen -->
    {#each metaPos.slice(0, msZyto) as p, i (i)}
      <g data-move="drift" data-i={i + 40}><g class="pop" data-name="Enzymkomplex (Metabolon)" fill="var(--cell-crowd)" stroke="var(--cell-line)" stroke-width="0.5">
        {#each Array(6) as _, k}<circle cx={p[0] + Math.cos((k * Math.PI) / 3) * 4} cy={p[1] + Math.sin((k * Math.PI) / 3) * 4} r="1.9" />{/each}
        <circle cx={p[0]} cy={p[1]} r="1.4" fill="var(--rank-1)" stroke="none" />
      </g></g>
    {/each}
    {#if glycogen}
      {#each granPos as g, i (i)}<g data-move="jitter" data-i={i + 60}><circle class="pop" data-name="Glykogen-Körnchen (Zuckerspeicher)" cx={g.x} cy={g.y} r="2.6" fill="var(--cell-glycogen)" opacity="0.8" /></g>{/each}
    {/if}

    <!-- Membran-Transporter -->
    {#each transLooks as l, i (i + ':' + l.stage)}
      {@const x = 60 + i * 20}
      {@const top = i % 2 === 1}
      {@const y = top ? 38.5 : 151.5}
      <g class="pop" class:pulse={l.pulse} data-name="Zucker-Transporter">
        {#if l.len > 1}<line x1={x} y1={y} x2={x} y2={y + (top ? -1 : 1) * 7 * l.len} stroke={col(l, 'var(--cell-transporter)')} stroke-width={1.2 * l.w} stroke-linecap="round" />{/if}
        <circle cx={x} cy={y} r={2.6 * l.w} fill={col(l, 'var(--cell-transporter)')} stroke="var(--cell-line)" stroke-width="0.8" />
      </g>
    {/each}

    <!-- Meilensteine Membran: Transporter-Inseln (dichte Gruppen in der Membran) -->
    {#each islandX.slice(0, msMem) as x, i (i)}
      {@const y = i % 2 ? 38.5 : 151.5}
      <g class="pop" data-name="Transporter-Insel (Meilenstein Membran)" fill="var(--rank-1)" stroke="var(--cell-line)" stroke-width="0.6">
        <circle cx={x - 4} cy={y} r="2.2" /><circle cx={x} cy={y + (i % 2 ? 2 : -2)} r="2.2" /><circle cx={x + 4} cy={y} r="2.2" />
      </g>
    {/each}
    <!-- Nukleoid: Grundschleife + eine je Nukleoid, danach dichter und farbig -->
    <circle class="add" cx="168" cy="93" r="30" fill="url(#kern-glow)" />
    <g data-move="sway" data-i="3" data-c="168 93"><g fill="none" opacity="0.95" data-name="Nukleoid (Erbgut)">
      <circle cx="168" cy="92" r="26" fill="transparent" stroke="none" />
      <path d="M150 95 c -10 -24 30 -30 34 -8 s -30 26 -40 4 s 26 -30 40 -12 s -10 28 -34 16" stroke="var(--cell-dna)" stroke-width="1.4" />
      {#each nukLooks as l, i (i + ':' + l.stage)}
        <path class:pulse={l.pulse} d="M{156 + i * 6} 95 c -10 -24 30 -30 34 -8 s -30 26 -40 4 s 26 -30 40 -12 s -10 28 -34 16" transform="rotate({(i + 1) * 40} 168 95) translate(168 95) scale({l.len}) translate(-168 -95)" stroke={col(l, 'var(--cell-dna)')} stroke-width={1.4 * l.w} />
      {/each}
    </g></g>

    <!-- Plasmide -->
    {#each plasLooks as l, i (i + ':' + l.stage)}
      <g data-move="drift" data-i={i + 10} data-c="{plasPos[i].x} {plasPos[i].y}"><circle data-name="Plasmid" class="pop" class:pulse={l.pulse} cx={plasPos[i].x} cy={plasPos[i].y} r={6 * l.len} fill="none" stroke={col(l, 'var(--cell-dna)')} stroke-width={1.3 * l.w} /></g>
    {/each}

    <!-- Chaperone (GroEL/GroES): kleine Fässer -->
    {#each chapLooks as l, i (i + ':' + l.stage)}
      {@const p = chapPos[i]}
      <g data-move="jitter" data-i={i + 80}><g class="pop" class:pulse={l.pulse} data-name="Chaperon (GroEL/GroES)" stroke={col(l, 'var(--r-enzym)')} stroke-width={0.9 * l.w} fill="var(--r-enzym)" fill-opacity="0.25">
        <rect x={p.x - 3} y={p.y - 4 * l.len} width="6" height={8 * l.len} rx="1.6" />
        <path d="M{p.x - 3} {p.y}h6" fill="none" />
      </g></g>
    {/each}

    <!-- Ribosomen: ab „länger“ als Polysomen-Kette -->
    {#each riboLooks as l, i (i + ':' + l.stage)}
      {@const p = riboPos[i]}
      <g data-move="jitter" data-i={i + 20}>
      {#if st.ribosom.spec}
        <circle cx={p.x} cy={p.y} r="4.2" fill="var(--cell-ribo-glow)" opacity="0.45" class="glow" />
      {/if}
      <g class="pop" class:pulse={l.pulse} data-name="Ribosom" fill={col(l, 'var(--cell-ribo)')} opacity="0.95">
        <circle cx={p.x} cy={p.y} r={2.2 * l.w} />
        {#if l.len > 1}
          <circle cx={p.x + 4.5 * l.w} cy={p.y + 1.5} r={1.6 * l.w} />
          <circle cx={p.x - 4.5 * l.w} cy={p.y - 1.5} r={1.6 * l.w} />
        {/if}
      </g>
      </g>
    {/each}
    <!-- Meilensteine Ribosomen: Polysomen (mRNA mit mehreren Ribosomen) -->
    {#each polyPos.slice(0, msRibo) as p, i (i)}
      <g data-move="drift" data-i={i + 30}><g class="pop" data-name="Polysom (mehrere Ribosomen an einer mRNA)">
        <path d="M{p[0]} {p[1]} c 6 -6 12 6 18 0 s 12 6 18 0 s 12 6 18 0" fill="none" stroke="var(--cell-mrna)" stroke-width="0.9" />
        {#each Array(5) as _, k}<circle cx={p[0] + 4 + k * 11.5} cy={p[1] + (k % 2 ? 2.4 : -2.4)} r="2.5" fill="var(--cell-ribo)" stroke="var(--cell-ribo-glow)" stroke-width="0.5" />{/each}
      </g></g>
    {/each}
    <!-- Bewegung: Bausteine, Glukose-Aufnahme, Aminosäure-Ketten, ATP-Funken (Feedback 166) -->
    {#if mode !== 'aus'}
      <CellLife inner={{ cx: 165, cy: 95, rx: 128, ry: 51 }} ports={lifePorts} ribos={lifeRibos} atp={{ cx: 165, cy: 95, rx: 110, ry: 42 }} />
    {/if}
    <!-- Punkt 242: Membran wabert, Teilchen zittern (Brownsche Bewegung; Bakterien haben keine Zytoplasma-Strömung) -->
    <CellMotion calm={eff < 0.6} />
    <!-- Meilensteine Geißel: Geißelmotor (Basalkörper mit Ringen) in der Membran -->
    {#if msFlag > 0}
      {#each flagLooks as _, i (i)}
        <g class="pop" data-name="Geißelmotor (Basalkörper)"><circle cx="300" cy={70 + i * 6} r="2.4" fill="var(--paper)" stroke="var(--cell-line)" stroke-width="0.9" /><circle cx="300" cy={70 + i * 6} r="0.9" fill="var(--rank-1)" /></g>
      {/each}
    {/if}
  </g>
  {#if litN > 0}{#key litN}<rect class="lit" x="22" y="30" width="286" height="130" rx="65" fill="none" stroke="var(--cell-line)" stroke-width="9" />{/key}{/if}
  {#if fx}
    {#key fx.n}
      {#if fx.id === 'membran'}
        <rect class="fxring" x="14" y="22" width="302" height="146" rx="73" fill="none" stroke="var(--rank-1)" stroke-width="5" />
      {:else if fx.id === 'zytoplasma'}
        <rect class="fxfill" x="30" y="38" width="270" height="114" rx="57" fill="var(--cell-crowd)" />
      {:else if fx.id === 'geissel'}
        <ellipse class="fxring" cx="190" cy="95" rx="175" ry="88" fill="none" stroke="var(--rank-2)" stroke-width="4" />
      {:else}
        <ellipse class="fxring" cx="165" cy="95" rx="140" ry="64" fill="none" stroke="var(--rank-5)" stroke-width="5" />
      {/if}
    {/key}
  {/if}
{/snippet}

<style>
  .wrap {
    position: relative;
    isolation: isolate;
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
  .cell { width: 100%; height: auto; display: block; pointer-events: none; }
  .cell.zoomed { height: 100%; pointer-events: auto; animation: none; will-change: auto; }
  /* Pulsieren auf der ganzen Grafik statt auf der SVG-Gruppe: läuft als eigene Ebene ohne Neuzeichnen (Feedback 83) */
  /* Punkt 242: das Atmen übernimmt die Membran selbst (CellMotion); das SVG liegt zwischen den Canvas-Ebenen */
  .cell { position: relative; z-index: 1; }
  .add { mix-blend-mode: var(--cell-blend, normal); }
  .starved .body { filter: saturate(0.5); }
  .flag { animation: wiggle var(--flag-dur, 0.9s) ease-in-out infinite alternate; transform-box: fill-box; transform-origin: left center; }
  /* Animationen reduziert / aus (Optionen, Feedback 166); Kauf- und Meilenstein-Effekte bleiben */
  .slow .glow, .slow .pulse { animation-duration: 3.5s; }
  .still, .still .flag, .still .glow, .still .pulse { animation: none; }
  /* Dunkelfeld: Organellen leuchten leicht (Fluoreszenz) */
  /* Neue Organellen tauchen mit kleiner Animation auf */
  .pop { transform-box: fill-box; transform-origin: center; animation: pop 0.6s ease-out; }
  @keyframes pop { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.8); opacity: 1; } 100% { transform: scale(1); } }
  .pulse { animation: rankpulse 1.6s ease-in-out infinite; }
  @keyframes rankpulse { 50% { opacity: 0.4; } }
  .fxring { transform-box: fill-box; transform-origin: center; animation: fxring 1.6s ease-out forwards; pointer-events: none; }
  @keyframes fxring { 0% { opacity: 0; transform: scale(0.9); } 20% { opacity: 1; } 100% { opacity: 0; transform: scale(1.12); } }
  .fxfill { animation: fxfill 1.6s ease-in-out forwards; pointer-events: none; }
  @keyframes fxfill { 0%, 100% { opacity: 0; } 35% { opacity: 0.55; } }
  .lit { animation: lit 0.5s ease-out forwards; pointer-events: none; }
  @keyframes lit { 0% { opacity: 0.75; } 100% { opacity: 0; } }
  .glow { animation: glow 1.6s ease-in-out infinite; }
  @keyframes glow { 50% { opacity: 0.15; } }
  @keyframes wiggle {
    from { transform: skewY(-6deg); }
    to { transform: skewY(6deg); }
  }
</style>

<script lang="ts">
  // Punkte 271, 272 (v0.67.0): Genom-Strang im Reiter Evolution. Waagerecht wischbarer DNA-Doppelstrang, je Abschnitt eine
  // Windung. Erreichte Abschnitte sind farbig, der nächste füllt sich von links (Punkt 284, v0.73.0), alles danach ist grau.
  // Meilensteine tragen eine Fahne.
  import { wechselWort } from '../wechsel';
  import { GENOME, GENOME_MILES, type GenomeMilestone } from '../../core/data';
  import { genomePreview, strandPos, nextGenomeMilestone, sectionOf, sectionProgress, sectionStart } from '../../core/genome';
  import { genomeMult, genomeMultAt } from '../../core/tick';
  import { fmt, fmtFactor } from '../../core/num';
  import { store } from '../game.svelte';
  import Bar from './Bar.svelte';
  import Membrane from './Membrane.svelte';
  import Vesicle from './Vesicle.svelte';

  /** Punkt 281 (v0.72.0): DNA, die der nächste Wechsel bringen würde */
  let { gain = 0 }: { gain?: number } = $props();
  const s = $derived(store.s);
  const kbp = $derived(s.prestige.genome.toNumber());
  const n = $derived(sectionOf(kbp));
  const prog = $derived(sectionProgress(kbp));
  const goal = $derived(nextGenomeMilestone(n));
  const last = GENOME_MILES[GENOME_MILES.length - 1].at;
  const pre = $derived(genomePreview(kbp, gain));
  const total = $derived(Math.max(last, n + 6, (pre?.section ?? 0) + 2) + 1);
  const mileAt = (k: number): GenomeMilestone | undefined => GENOME_MILES.find((m) => m.at === k);

  // Zeichnung: ein Abschnitt = eine halbe Drehung, die Stränge kreuzen sich an den Grenzen
  const W = 74, H = 122,  CY = 52, A = 17;
  const BASES = ['var(--r-dna)', 'var(--sage)', 'var(--ochre)', 'var(--r-nukleotid)'];
  /** Halbe Sinuswelle als Bézier-Kurve; up: Bogen nach oben */
  const arc = (k: number, up: boolean) => {
    const x = (k - 1) * W, y = CY + (up ? -1 : 1) * A * 1.36;
    return `M${x},${CY} C${x + W * 0.36},${y} ${x + W * 0.64},${y} ${x + W},${CY}`;
  };
  const RUNGS = [0.16, 0.33, 0.5, 0.67, 0.84];
  // Vorschau: eigene Ebene über dem Strang. Nur ihre Deckkraft ist animiert, der Strang wird dabei nicht neu gezeichnet.
  // Auf ganze Pixel gerundet, damit sie nicht bei jedem Tick neu gezeichnet wird.
  const x0 = $derived(Math.round(strandPos(kbp) * W));
  const x1 = $derived(pre ? Math.max(x0 + 3, Math.ceil(pre.to * W)) : 0);

  /** Neue Abschnitte seit dem letzten Ansehen leuchten kurz auf */
  let from = $state(store.s.settings.seenSection ?? 0);
  let flash = $state(false);
  $effect(() => {
    if (n === store.s.settings.seenSection) return;
    from = store.s.settings.seenSection ?? 0;
    store.s.settings.seenSection = n;
    flash = true;
  });
  $effect(() => {
    if (!flash) return;
    const t = setTimeout(() => (flash = false), 5000);
    return () => clearTimeout(t);
  });

  /** Beim Öffnen und bei neuen Abschnitten zum aktuellen springen */
  let box = $state<HTMLElement | null>(null);
  $effect(() => { if (box) box.scrollLeft = (n + 0.5) * W - box.clientWidth / 2; });

  const nextWord = $derived(wechselWort(s.prestige.stage).replace('beim ', 'Beim nächsten '));

  /** Punkt 299: was ein Abschnitt allein bringt (Faktor auf alles); auf Hundertstel gerundet ändert er sich kaum */
  const stepOf = (k: number) => genomeMultAt(s, sectionStart(k)) / genomeMultAt(s, k > 1 ? sectionStart(k - 1) : 0);
  const DNA_STEP = `+${GENOME.dna * 100} %`;
  /** angetippter Abschnitt; ohne: keiner */
  let sel = $state<number | null>(null);
  const selMile = $derived(sel === null ? undefined : mileAt(sel));
  let info = $state(false);
  let list = $state(false);
</script>

{#if sel !== null}
  <Vesicle onclose={() => (sel = null)}>
    <h2>Abschnitt {sel}{sel <= n ? ' ✓' : ''}</h2>
    <div class="rows small">
      <span>Ab Genomgröße</span><b class="num">{fmt(sectionStart(sel))} kbp</b>
      <span>Dieser Abschnitt</span><b class="num">{fmtFactor(stepOf(sel))} auf alles</b>
      <span></span><b class="num">{DNA_STEP} DNA</b>
      <span>Zusammen bis hier</span><b class="num">{fmtFactor(genomeMultAt(s, sectionStart(sel)))} auf alles</b>
      <span></span><b class="num">+{sel} % DNA</b>
    </div>
    {#if sel > n}<p class="small muted">Noch {fmt(sectionStart(sel) - kbp)} kbp.</p>{/if}
    {#if selMile}<div class="mbox small">{@render mile(selMile)}</div>{/if}
    <button class="btn" onclick={() => (sel = null)}>Schließen</button>
  </Vesicle>
{/if}

<Membrane tint="violet">
  <div class="head" data-focus="genome">
    <h2>Genom-Strang</h2>
    <button class="qm" aria-label="Erklärung Genom-Strang" aria-expanded={info} onclick={() => (info = !info)}>?</button>
  </div>
  <!-- Punkt 299: was jeder neue Abschnitt bringt -->
  <div class="small nw per">Je Abschnitt: <b class="gain num">{fmtFactor(stepOf(n + 1))}</b> auf alles · <b class="dna num">{DNA_STEP}</b> DNA</div>
  <div class="small nw"><b class="num">{fmt(s.prestige.genome)} kbp</b> · {n > 0 ? `Abschnitt ${n}` : 'noch kein Abschnitt'}</div>
  <div class="small nw">Jetzt <b class="gain num">{fmtFactor(genomeMult(s))}</b> auf alles · <b class="dna num">+{n} %</b> DNA</div>
  {#if info}
    <p class="small muted">Das Genom wächst mit jeder gewonnenen DNA und schrumpft nie, auch wenn du DNA ausgibst. Bei jeder Verdopplung erreichst du einen neuen Abschnitt.</p>
    <p class="small muted">In der Natur wachsen Genome durch Genverdopplung, Transposons, horizontalen Gentransfer, Introns und Polyploidie. Ein größeres Genom heißt auch: Bei jeder Teilung wird mehr DNA kopiert.</p>
  {/if}

  <div class="strand" bind:this={box} role="group" aria-label="Abschnitte des Genoms, waagerecht wischbar">
   <div class="inner" style:width="{total * W}px">
    <svg width={total * W} height={H} viewBox="0 0 {total * W} {H}">
      {#each { length: total } as _, i (i)}
        {@const k = i + 1}
        {@const on = k <= n}
        {@const m = mileAt(k)}
        <g class="sec" class:on class:next={k === n + 1} class:new={flash && on && k > from} class:sel={sel === k} role="button" tabindex="0"
          aria-label="Abschnitt {k}{on ? ', erreicht' : ''}{m ? `, ${m.name}` : ''}" onclick={() => (sel = sel === k ? null : k)}
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = sel === k ? null : k; } }}>
          <rect class="hit" x={i * W} y="0" width={W} height={H} rx="8" />
          {#each RUNGS as r, j (j)}
            {@const h = Math.sin(r * Math.PI) * (A - 1)}
            <line x1={(i + r) * W} x2={(i + r) * W} y1={CY - h} y2={CY} stroke={on ? BASES[(i + j) % 4] : 'var(--ink-3)'} />
            <line x1={(i + r) * W} x2={(i + r) * W} y1={CY} y2={CY + h} stroke={on ? BASES[(i + j + 2) % 4] : 'var(--ink-3)'} />
          {/each}
          <path d={arc(k, i % 2 === 0)} class="a" />
          <path d={arc(k, i % 2 === 1)} class="b" />
          {#if m}
            <line class="pole" x1={(i + 0.5) * W} x2={(i + 0.5) * W} y1="17" y2={CY - A} />
            {#if m.unlock}<path class="flag" d="M{(i + 0.5) * W},4 l7,7 l-7,7 l-7,-7 z" />{:else}<circle class="flag small" cx={(i + 0.5) * W} cy="13" r="4" />{/if}
          {/if}
          <text class="k" x={(i + 0.5) * W} y="87" text-anchor="middle">{k}</text>
          <text class="bon" x={(i + 0.5) * W} y="101" text-anchor="middle">{fmtFactor(stepOf(k))} · {DNA_STEP}</text>
          {#if m}<text class="mn" class:un={!!m.unlock} x={(i + 0.5) * W} y="115" text-anchor="middle">{m.short}</text>{/if}
        </g>
      {/each}
    </svg>
    <!-- Der Abschnitt, auf den man hinarbeitet, füllt sich mit Farbe -->
    {#if x0 > n * W}{@render colored(n * W, x0, 'fill')}{/if}
    {#if pre}
      {@render colored(x0, x1, 'pre')}
      {#each pre.miles as m (m.id)}
        <span class="premile" style:left="{(m.at - 0.5) * W}px"></span>
      {/each}
    {/if}
   </div>
  </div>
  {#if pre && pre.added > 0}
    <div class="small prenote">
      <div class="nw">{nextWord}: <b class="dna">Abschnitt {pre.section}</b>{pre.added > 1 ? ` (+${pre.added})` : ''}</div>
      {#each pre.miles as m (m.id)}
        <div><b class="un">{m.name}</b>{m.unlock ? `: ${m.unlock}` : ' (Wegmarke)'}</div>
      {/each}
    </div>
  {/if}

  <!-- Balken: Fortschritt, gestreift dahinter der Zuwachs des nächsten Wechsels -->
  <Bar value={prog.frac} extra={pre ? pre.to - pre.from : 0} color="var(--r-dna)" height={7} />
  <div class="small todo">Noch <b class="num">{fmt(prog.left)} kbp</b> bis Abschnitt {n + 1}: <b class="gain num">{fmtFactor(genomeMultAt(s, sectionStart(n + 1)))}</b> auf alles, <b class="dna">+1 %</b> DNA</div>
  {#if goal && pre?.miles.includes(goal)}
    <!-- steht schon in der Vorschau -->
  {:else if goal}
    <div class="goalbox small">
      <div class="muted">Nächste Freischaltung bei Abschnitt {goal.at}{goal.at - n === 1 ? '' : ` (noch ${goal.at - n})`}</div>
      <div><b>{goal.name}:</b> {goal.unlock}</div>
    </div>
  {:else}
    <div class="small muted goalbox">Alle Freischaltungen erreicht. Der Strang wächst weiter.</div>
  {/if}
  <button class="btn ghost small all" aria-expanded={list} onclick={() => (list = !list)}>{list ? 'Meilensteine schließen' : 'Alle Meilensteine'}</button>
  {#if list}
    <ul>
      {#each GENOME_MILES as m (m.id)}
        <li class="small" class:off={m.at > n}><span class="no num">{m.at <= n ? '✓' : ''} {m.at}</span><div>{@render mile(m)}</div></li>
      {/each}
    </ul>
  {/if}
</Membrane>

{#snippet colored(a: number, b: number, cls: string)}
  <svg class="lay {cls}" style:left="{a}px" width={b - a} height={H} viewBox="{a} 0 {b - a} {H}" aria-hidden="true">
    {#if cls === 'pre'}<rect class="band" x={a} y="22" width={b - a} height="54" rx="6" />{/if}
    {#each { length: Math.ceil(b / W) - Math.floor(a / W) } as _, j (Math.floor(a / W) + j)}
      {@const i = Math.floor(a / W) + j}
      {#each RUNGS as r, q (q)}
        {@const h = Math.sin(r * Math.PI) * (A - 1)}
        <line x1={(i + r) * W} x2={(i + r) * W} y1={CY - h} y2={CY} stroke={BASES[(i + q) % 4]} />
        <line x1={(i + r) * W} x2={(i + r) * W} y1={CY} y2={CY + h} stroke={BASES[(i + q + 2) % 4]} />
      {/each}
      <path d={arc(i + 1, i % 2 === 0)} class="a" />
      <path d={arc(i + 1, i % 2 === 1)} class="b" />
    {/each}
  </svg>
{/snippet}

{#snippet mile(m: GenomeMilestone)}
  <div><b>{m.name}</b></div>
  {#if m.unlock}<div class="un">{m.unlock}</div>{/if}
  <div class="muted">{m.info}</div>
{/snippet}

<style>
  .head { display: flex; justify-content: space-between; align-items: center; }
  h2 { margin: 0; }
  p { margin: 6px 0; line-height: 1.45; }
  .nw { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gain { color: var(--sage); }
  .dna { color: var(--ink); }
  .qm { flex: none; width: 32px; height: 32px; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font-weight: 700; }
  .strand { overflow-x: auto; overscroll-behavior-x: contain; margin: 8px -6px; scrollbar-width: none; touch-action: pan-x pan-y; }
  .strand::-webkit-scrollbar { display: none; }
  svg { display: block; }
  .inner { position: relative; }
  .lay { position: absolute; top: 0; pointer-events: none; }
  .pre { will-change: opacity; animation: pulse 2.6s ease-in-out infinite; }
  .pre .band { fill: color-mix(in srgb, var(--r-dna) 26%, transparent); }
  .lay path { fill: none; stroke-width: 3.4; stroke-linecap: round; }
  .lay path.a { stroke: var(--r-dna); }
  .lay path.b { stroke: color-mix(in srgb, var(--r-dna) 55%, var(--ink)); }
  .lay line { stroke-width: 2.4; }
  .premile { position: absolute; top: 0; width: 22px; height: 22px; margin-left: -11px; border-radius: 50%; border: 2px solid var(--ochre); background: color-mix(in srgb, var(--ochre) 35%, transparent); pointer-events: none; will-change: opacity; animation: pulse 2.6s ease-in-out infinite; }
  @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
  .prenote { margin: 0 0 8px; line-height: 1.4; }
  .sec { cursor: pointer; opacity: 0.5; outline: none; }
  .sec.on { opacity: 1; }
  .sec.next { opacity: 0.8; }
  .hit { fill: transparent; }
  .sec.sel .hit, .sec:focus-visible .hit { fill: color-mix(in srgb, var(--r-dna) 14%, transparent); }
  .sec path.a, .sec path.b { fill: none; stroke: var(--ink-3); stroke-width: 3; stroke-linecap: round; }
  .sec.on path.a { stroke: var(--r-dna); }
  .sec.on path.b { stroke: color-mix(in srgb, var(--r-dna) 55%, var(--ink)); }
  .sec line { stroke-width: 2.4; }
  .sec text { font-size: 11px; fill: var(--ink-2); font-family: var(--sans); }
  .sec text.k { font-weight: 700; fill: var(--ink); }
  .sec text.bon { font-size: 10px; letter-spacing: -0.02em; }
  .sec text.mn { font-size: 10px; letter-spacing: -0.02em; }
  .sec text.mn.un { fill: var(--ochre); font-weight: 600; }
  .per { margin-bottom: 2px; }
  .rows { display: grid; grid-template-columns: auto auto; gap: 4px 14px; margin: 10px 0; }
  .rows b { text-align: right; white-space: nowrap; }
  .mbox { display: grid; gap: 3px; margin: 8px 0 12px; padding-top: 8px; border-top: 1px solid var(--line-soft); line-height: 1.4; }
  .sec line.pole { stroke: var(--ink-3); stroke-width: 1.2; }
  .flag { fill: var(--ink-3); }
  .on .flag { fill: var(--ochre); }
  .new { animation: glow 1s ease-in-out 4; }
  @keyframes glow { 50% { filter: drop-shadow(0 0 7px var(--r-dna)) brightness(1.5); } }
  @media (prefers-reduced-motion: reduce) { .new { animation: none; } .pre, .premile { animation: none; opacity: 0.8; } }
  .todo { margin-top: 6px; line-height: 1.4; }
  .goalbox { margin: 8px 0; padding-top: 7px; border-top: 1px solid var(--line-soft); line-height: 1.4; }
  .all { margin-top: 8px; }
  .un { color: var(--ochre); }
  ul { list-style: none; padding: 0; margin: 8px 0 0; }
  li { display: grid; grid-template-columns: 42px minmax(0, 1fr); gap: 6px; padding: 7px 0; border-top: 1px solid var(--line-soft); line-height: 1.4; }
  li.off .no { color: var(--ink-3); }
  .no { white-space: nowrap; text-align: right; color: var(--sage); font-weight: 700; }
</style>

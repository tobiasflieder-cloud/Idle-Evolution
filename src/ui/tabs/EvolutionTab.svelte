<script lang="ts">
  // Reiter Evolution (Feedback 180): Generation · Stammbaum · Chronik. Fasst den früheren Generation-Reiter
  // und den Stammbaum zusammen; die Chronik zeigt die bisherigen Generationen aus dem Spielstand.
  import { store } from '../game.svelte';
  import { GENES, type Stage } from '../../core/data';
  import { geneOpen, geneCost, dnaBreakdown, chronicleNow } from '../../core/actions';
  import { stageOf } from '../../core/tick';
  import { fmt, fmtTime } from '../../core/num';
  import type { EvoTab } from '../nav';
  import Icon from '../components/Icon.svelte';
  import Membrane from '../components/Membrane.svelte';
  import StageTimeline from '../components/StageTimeline.svelte';
  import GeneTree from '../components/GeneTree.svelte';
  import GenerationTab from './GenerationTab.svelte';

  const s = $derived(store.s);
  const p = $derived(s.prestige);
  const stage = $derived(stageOf(s));
  /** Bezahlbare Gene: Punkt an der Unterteilung Stammbaum */
  const affordable = $derived(GENES.filter((g) => (g.stage ?? 1) <= stage && geneOpen(s, g.id) && p.dna.gte(geneCost(s, g.id))).length);
  const SUBS: { id: EvoTab; label: string }[] = [
    { id: 'generation', label: 'Generation' },
    { id: 'stammbaum', label: 'Stammbaum' },
    { id: 'chronik', label: 'Chronik' },
  ];
  const STAGE_NAME: Record<Stage, string> = { 1: 'Prokaryot', 2: 'Proto-Eukaryot', 3: 'Eukaryot', 4: 'Zellverbund' };
  const showNuc = $derived(s.run.enzymes.nuklease || s.run.meta.denovo > 0 || s.run.nucleotides.gt(0));

  /** Chronik: laufende Generation oben, darunter die bisherigen (neueste zuerst) */
  const current = $derived.by(() => {
    const b = dnaBreakdown(s);
    return chronicleNow(s, b.below ? 0 : b.total);
  });
  const past = $derived([...(p.history ?? [])].reverse());
  const best = $derived(Math.max(0, ...(p.history ?? []).map((h) => h.dna)));

  function pick(t: EvoTab) {
    store.evoTab = t;
    document.querySelector('main')?.scrollTo({ top: 0 });
  }
  import { wechselWort } from '../wechsel';
</script>

<!-- Unterteilung und DNA-Vorrat fest oben (Feedback 98) -->
<div class="evohead">
  <div class="seg" role="tablist" aria-label="Bereiche der Evolution">
    {#each SUBS as t (t.id)}
      <button role="tab" aria-selected={store.evoTab === t.id} class:on={store.evoTab === t.id} onclick={() => pick(t.id)}>
        {t.label}{#if t.id === 'stammbaum' && affordable > 0 && store.evoTab !== 'stammbaum'}<span class="dot" aria-label="Gen bezahlbar"></span>{/if}
      </button>
    {/each}
  </div>
  <div class="pins small">
    <span class="pin" style:--c="var(--r-dna)"><Icon id="dna" size={18} /><b class="num">{fmt(p.dna)}</b> DNA</span>
    {#if showNuc}
      <span class="pin" style:--c="var(--r-nukleotid)"><Icon id="nukleotid" size={18} /><b class="num">{fmt(s.run.nucleotides)}</b> Nukleotide{#if s.live.nucleotideRate > 0}<span class="num muted"> +{fmt(s.live.nucleotideRate, 2)}/s</span>{/if}</span>
    {/if}
  </div>
</div>

{#if store.evoTab === 'generation'}
  <GenerationTab />
{:else if store.evoTab === 'stammbaum'}
  <p class="small muted intro">Gene kaufst du mit DNA; sie bleiben für immer. Ein Gen wird erst erwerbbar, wenn die Gene darunter erworben sind. Manche Gene brauchen zwei Äste (Kreuzung). {stage === 1 ? 'Ganz oben wartet die Kernhülle.' : stage === 2 ? 'Der Proto-Eukaryot hat einen eigenen Baum; ganz oben warten das Mitochondrium und der Schritt zum Eukaryoten. Der alte Baum wirkt weiter.' : stage === 4 ? 'Der Zellverbund hat einen vierten Baum, Wurzel csaA. Signale, Wanderung, Fruchtkörper, Abwehr und Erbgut wachsen dort. Die alten Bäume wirken weiter.' : 'Der Eukaryot hat einen dritten Baum, Wurzel Aktomyosin; ganz oben wartet der Zellverbund. Die alten Bäume wirken weiter.'}</p>
  <div data-focus="tree"><GeneTree /></div>
{:else}
  <StageTimeline />
  <p class="small muted intro">Deine bisherigen Generationen: Dauer, höchste Welle, DNA {wechselWort(stage)} und besondere Ereignisse. Die Chronik behält die letzten 50.</p>
  <Membrane tint="violet">
    {@render entry(current, true)}
  </Membrane>
  {#if past.length === 0}
    <p class="small faint">Noch keine abgeschlossene Generation in der Chronik. {p.generation > 1 ? 'Sie beginnt mit dem nächsten Wechsel (ältere Generationen wurden vor v0.38.0 nicht aufgezeichnet).' : ''}</p>
  {:else}
    <div class="list">
      {#each past as h (h.gen)}
        <Membrane>{@render entry(h, false)}</Membrane>
      {/each}
    </div>
  {/if}
{/if}

{#snippet entry(h: { gen: number; stage: Stage; time: number; wave: number; dna: number; events: string[]; real?: number; away?: number }, now: boolean)}
  <div class="ehead">
    <b>Generation {h.gen}</b>
    <span class="small muted">{STAGE_NAME[h.stage]}{now ? ' · läuft' : ''}</span>
  </div>
  <div class="stats small">
    <span><span class="faint">Dauer</span> <b class="num">{fmtTime(h.real ?? h.time)}</b>{#if (h.away ?? 0) >= 60}<span class="faint"> (offline {fmtTime(h.away ?? 0)})</span>{/if}</span>
    <span><span class="faint">Welle</span> <b class="num">{h.wave}</b></span>
    <span><span class="faint">DNA</span> <b class="num dna">{now ? (h.dna > 0 ? `≈ ${fmt(h.dna)}` : '–') : `+${fmt(h.dna)}`}</b>{#if !now && h.dna >= best && best > 0}<span class="rec"> Rekord</span>{/if}</span>
  </div>
  {#if h.events.length > 0}
    <ul class="ev small">{#each h.events as e (e)}<li>{e}</li>{/each}</ul>
  {/if}
{/snippet}

<style>
  .evohead { position: sticky; top: -12px; z-index: 8; margin: -12px -16px 12px; padding: 8px 16px 6px; background: var(--paper); border-bottom: 1px solid var(--line-soft); display: grid; gap: 6px; }
  .seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border: 1.3px solid var(--line-soft); border-radius: 12px; overflow: hidden; }
  .seg button { position: relative; min-height: 40px; border: none; background: none; color: var(--ink-2); font-weight: 600; font-size: 0.88rem; border-radius: 0; }
  .seg button + button { border-left: 1px solid var(--line-soft); }
  .seg button.on { background: var(--ochre-soft); color: var(--ochre); }
  .dot { display: inline-block; width: 8px; height: 8px; margin-left: 5px; border-radius: 50%; background: var(--r-dna); vertical-align: middle; box-shadow: 0 0 6px var(--r-dna); }
  /* eine feste Zeile (Feedback 167) */
  .pins { display: flex; gap: 14px; flex-wrap: nowrap; white-space: nowrap; overflow: hidden; }
  .pin { display: inline-flex; align-items: center; gap: 4px; color: var(--c); flex: none; }
  .pin b { font-size: 1.05rem; }
  @media (max-width: 390px) { .pins { gap: 9px; font-size: 0.74rem; letter-spacing: -0.02em; } .pin b { font-size: 0.92rem; } }
  .intro { margin: 0 2px 10px; }
  .list { display: grid; gap: 0; }
  .ehead { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  /* Dauer (mit Offline-Anteil, Timer v0.39.0) in eigener Zeile, darunter Welle und DNA */
  .stats { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); gap: 2px 6px; margin-top: 4px; }
  .stats > span:first-child { grid-column: 1 / -1; }
  .stats > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dna { color: var(--r-dna); }
  .rec { color: var(--ochre); font-weight: 700; font-size: 0.75rem; }
  .ev { margin: 6px 0 0; padding-left: 18px; color: var(--ink-2); line-height: 1.5; }
</style>

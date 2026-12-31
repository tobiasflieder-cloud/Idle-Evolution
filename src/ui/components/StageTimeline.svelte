<script lang="ts">
  // Punkt 296 (v0.77.0): Zeitleiste der vier Stufen oben in der Chronik: Bild, Dauer, Zahl der Generationen.
  import { store } from '../game.svelte';
  import type { Stage } from '../../core/data';
  import { stageSpans, totalPlayTime } from '../../core/timeline';
  import { fmtDays } from '../../core/num';
  import Membrane from './Membrane.svelte';
  import StageCell from './StageCell.svelte';

  const s = $derived(store.s);
  // `run.time` läuft mit jedem Tick; für die Anzeige reicht die Uhr minutenweise
  const now = $derived(Math.floor((s.run.time * 0 + Date.now()) / 60000) * 60000 + 59999);
  const spans = $derived(stageSpans(s, now));
  const total = $derived(totalPlayTime(s, now));
  const NAME: Record<Stage, string> = { 1: 'Bakterium', 2: 'Proto-Eukaryot', 3: 'Eukaryot', 4: 'Zellverbund' };
  const day = (t: number) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
</script>

<Membrane tint="sage">
  <div class="top"><span class="small muted">Gesamtspielzeit</span><b class="num">{total === null ? 'unbekannt' : fmtDays(total).replace(/^(\d+) d/, (_, n) => `${n} ${n === '1' ? 'Tag' : 'Tage'}`)}</b></div>
  <ol class="line">
    {#each spans as x (x.stage)}
      <li class:off={!x.reached} class:now={x.now} aria-current={x.now ? 'step' : undefined}>
        <StageCell stage={x.stage} off={!x.reached} />
        <span class="rail" aria-hidden="true"><i></i></span>
        <span class="nm">{NAME[x.stage]}</span>
        {#if x.reached}
          <b class="num t">{x.time === null ? 'unbekannt' : fmtDays(x.time)}</b>
          <span class="tiny num">{x.gens === null ? 'Gen. unbekannt' : `${x.gens} Gen.`}</span>
          <span class="tiny num since">{#if x.now}{x.at === null ? 'läuft' : `seit ${day(x.at)}`}{/if}</span>
        {:else}<span class="tiny">noch offen</span>{/if}
      </li>
    {/each}
  </ol>
</Membrane>

<style>
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 8px; }
  .top b { font-size: 1.15rem; }
  .line { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  li { position: relative; display: grid; justify-items: center; align-content: start; gap: 1px; padding: 4px 3px 5px; text-align: center; min-width: 0; border-radius: 12px; line-height: 1.3; }
  li.now { background: var(--ochre-soft); }
  /* waagerechte Linie durch alle Punkte, ab der offenen Stufe blass */
  .rail { position: relative; width: calc(100% + 6px); height: 11px; margin: 6px -3px 4px; display: grid; place-items: center; }
  .rail::before { content: ''; position: absolute; left: 0; right: 0; top: 4.5px; height: 2px; background: var(--sage); }
  li:first-child .rail::before { left: 50%; }
  li:last-child .rail::before { right: 50%; }
  li.off .rail::before { background: var(--line-soft); }
  .rail i { position: relative; width: 11px; height: 11px; border-radius: 50%; background: var(--sage); }
  li.off .rail i { background: var(--ink-3); }
  li.now .rail i { background: var(--ochre); box-shadow: 0 0 7px var(--ochre); }
  .nm { font-size: 0.68rem; font-weight: 600; color: var(--ink-2); white-space: nowrap; letter-spacing: -0.02em; }
  @media (max-width: 390px) { .nm { font-size: 0.62rem; letter-spacing: -0.035em; } }
  .t { font-size: 0.8rem; white-space: nowrap; }
  .tiny { color: var(--ink-2); white-space: nowrap; font-size: 0.7rem; }
  .since { color: var(--ochre); font-weight: 600; }
  li.off .nm, li.off .tiny { color: var(--ink-3); }
</style>

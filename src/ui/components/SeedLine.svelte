<script lang="ts">
  // „Sporen keimen“ (v0.70.0): was der beste Fruchtkörper der nächsten Generation mitgibt
  import { store } from '../game.svelte';
  import { sporeSeed } from '../../core/tick';
  import { fmt, fmtArea } from '../../core/num';
  import Icon from './Icon.svelte';

  const s = $derived(store.s);
  const seed = $derived(sporeSeed(s));
</script>

<div class="seed small" data-focus="seed">
  <Icon id="frucht" size={26} />
  {#if seed.total > 0}
    <div><div>Nächste Generation: <b class="num">{fmt(seed.total, 0)}</b> {seed.total === 1 ? 'Startzelle' : 'Startzellen'}, <b class="num">{fmtArea(seed.area)}</b> Startfläche</div>
    <div class="muted">Bester Fruchtkörper: {fmt(s.run.bestFruit.spores)} Sporen</div></div>
  {:else}
    <div><div>Nächste Generation: noch keine Startzellen</div><div class="muted">Ein Fruchtkörper gibt Zellen und Fläche mit.</div></div>
  {/if}
</div>

<style>
  .seed { display: flex; gap: 8px; align-items: center; margin: 8px 0; padding: 6px 8px; border: 1px solid var(--line-soft); border-radius: 12px; line-height: 1.35; }
  b { color: var(--r-reichweite); }
</style>

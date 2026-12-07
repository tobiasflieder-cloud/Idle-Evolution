<script lang="ts">
  // Was ein Kauf für Energie und Aminosäuren bedeutet (Feedback 128): zusätzlicher ATP-Bedarf und
  // Auslastung danach; bei Ribosomen, ob danach ein Aminosäure-Mangel entsteht.
  import { store } from '../game.svelte';
  import { impactOf, type PathId } from '../../core/actions';
  import type { StructureId } from '../../core/data';
  import { fmt } from '../../core/num';

  let { id, what, n = 1 }: { id: StructureId; what: 'struct' | PathId; n?: number } = $props();
  const im = $derived(impactOf(store.s, id, what, n));
</script>

{#if im}
  <div class="imp small num">
    {#if Math.abs(im.atp) > 0}
      <span class:bad={im.load > 1}>ATP {im.atp >= 0 ? '+' : '−'}{fmt(Math.abs(im.atp))}/s · Auslastung danach {fmt(im.load * 100, 0)} %</span>
    {/if}
    {#if im.aminoNeed !== undefined && im.aminoHave !== undefined}
      <span class:bad={im.aminoNeed > im.aminoHave}>Aminosäuren: Bedarf danach {fmt(im.aminoNeed)}/s, Bildung {fmt(im.aminoHave)}/s{im.aminoNeed > im.aminoHave ? ' → Mangel' : ''}</span>
    {/if}
  </div>
{/if}

<style>
  .imp { display: grid; gap: 1px; color: var(--ink-2); margin-top: 2px; }
  .bad { color: var(--r-atp-low); }
</style>

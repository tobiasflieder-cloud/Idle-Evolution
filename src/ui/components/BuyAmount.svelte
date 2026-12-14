<script lang="ts">
  import { store } from '../game.svelte';
  import { log } from '../log';
  import { buyAmountOf, setBuyAmount, type BuyArea } from '../../core/actions';
  const all = [1, 5, 10, 'max'] as const;
  // ×5, ×10 und Max erst ab Generation 3 (Feedback 112, ×5: Feedback 163)
  const opts = $derived(store.s.prestige.generation < 3 && (store.s.prestige.stage ?? 1) === 1 ? ([1] as const) : all);
  /** Schmale Variante für enge Kopfzeilen (Kampf, Feedback 151); `area`: eigene Auswahl je Bereich (Feedback 190) */
  let { compact = false, area = 'struct' }: { compact?: boolean; area?: BuyArea } = $props();
  const cur = $derived(buyAmountOf(store.s, area));
</script>

<div class="seg" class:compact role="group" aria-label="Kaufmenge">
  {#each opts as o}
    <button class:on={cur === o} onclick={() => { if (cur !== o) log('mode', { mode: String(o), area }); setBuyAmount(store.s, area, o); }}>
      {o === 'max' ? 'Max' : `×${o}`}
    </button>
  {/each}
</div>

<style>
  .seg { display: inline-flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; }
  button {
    border: none;
    background: transparent;
    padding: 6px 12px;
    min-height: 36px;
    font-size: 0.85rem;
    font-weight: 600;
  }
  button + button { border-left: 1px solid var(--ink-3); }
  .on { background: var(--ochre-soft); }
  .compact { flex: none; }
  .compact button { padding: 4px 7px; min-height: 32px; font-size: 0.8rem; white-space: nowrap; }
</style>

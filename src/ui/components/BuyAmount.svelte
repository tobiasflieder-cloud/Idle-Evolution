<script lang="ts">
  import { store } from '../game.svelte';
  import { log } from '../log';
  const opts = [1, 10, 'max'] as const;
</script>

<div class="seg" role="group" aria-label="Kaufmenge">
  {#each opts as o}
    <button class:on={store.s.settings.buyAmount === o} onclick={() => { if (store.s.settings.buyAmount !== o) log('mode', { mode: String(o) }); store.s.settings.buyAmount = o; }}>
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
</style>

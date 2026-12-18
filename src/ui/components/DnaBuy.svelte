<script lang="ts">
  // Punkt 217 (v0.52.0): DNA-Kauf in zwei Schritten. Erster Tipp merkt vor: Der Knopf wird zu „Bestätigen · X DNA“,
  // daneben „Rückgängig“. Erst der zweite Tipp kauft. Ein Tipp woanders oder ein Reiterwechsel bricht ab; kein Zeitlimit.
  import type { Snippet } from 'svelte';
  import { store } from '../game.svelte';
  import { confirmTap, confirmCancel } from '../../core/confirm';
  import { fmt, type Num } from '../../core/num';
  import { log } from '../log';
  import Amt from './Amt.svelte';

  let { id, cost, disabled = false, cls = 'btn violet', onbuy, children }: {
    /** eindeutiger Schlüssel des Kaufs (z. B. `gene:rrn`) */
    id: string;
    /** DNA, die der Kauf kostet (bei mehreren Stufen die Summe) */
    cost: Num;
    disabled?: boolean;
    cls?: string;
    /** führt den Kauf aus; true = gekauft */
    onbuy: () => boolean;
    children: Snippet;
  } = $props();
  const pend = $derived(store.dnaPend.key === id);
  let root: HTMLElement;
  function tap() {
    const was = pend;
    confirmTap(store.dnaPend, id, onbuy);
    log('dnaBuy', { id, step: was ? 'kauf' : 'vormerken' });
  }
</script>

<!-- Tipp woanders bricht den vorgemerkten Kauf ab -->
<svelte:window onpointerdown={(e) => { if (pend && root && !root.contains(e.target as Node)) confirmCancel(store.dnaPend); }} />

<span class="dnabuy" class:pend bind:this={root}>
  {#if pend}
    <button class="{cls} confirm" {disabled} onclick={tap}>Bestätigen · <Amt res="dna" value={fmt(cost)} /></button>
    <button class="btn ghost undo" onclick={() => confirmCancel(store.dnaPend)}>Rückgängig</button>
  {:else}
    <button class={cls} {disabled} onclick={tap}>{@render children()}</button>
  {/if}
</span>

<style>
  .dnabuy { display: flex; flex-direction: column; gap: 6px; width: 100%; }
  .dnabuy > :global(button) { width: 100%; }
  .dnabuy.pend { flex-direction: row; }
  .dnabuy.pend .confirm { flex: 1 1 auto; min-width: 0; box-shadow: 0 0 0 2px var(--r-dna); }
  .dnabuy.pend .undo { flex: none; width: auto; }
</style>

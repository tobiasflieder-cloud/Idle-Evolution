<script lang="ts">
  // Sortierung einer langen Liste (Punkt 298.6): Tippen wechselt zwischen Standard und Kosten; wird gespeichert.
  import { store } from '../game.svelte';
  import type { SortList } from '../../core/state';
  let { list, onchange }: { list: SortList; onchange?: () => void } = $props();
  const by = $derived(store.s.settings.sort[list]);
  function flip() { store.s.settings.sort[list] = by === 'cost' ? 'std' : 'cost'; onchange?.(); }
</script>

<button class="so" onclick={flip} aria-label="Sortierung: {by === 'cost' ? 'nach Kosten, billigste oben' : 'Standard'}. Antippen wechselt."><small>Sortieren</small><b>{by === 'cost' ? 'Kosten' : 'Standard'} <span aria-hidden="true">⇅</span></b></button>

<style>
  .so { flex: none; min-width: 82px; min-height: 44px; padding: 3px 9px; display: grid; align-content: center; justify-items: center; border: 1.3px solid var(--line-soft); border-radius: 13px; background: none; color: var(--ink); line-height: 1.2; }
  small { font-size: 0.66rem; color: var(--ink-2); }
  b { font-size: 0.8rem; white-space: nowrap; }
</style>

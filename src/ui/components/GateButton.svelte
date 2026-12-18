<script lang="ts">
  // Knopf für eine fehlende Bedingung (Tor, Feedback 54/65): ganzer Satz mit Ort,
  // danach die Kosten. Antippen springt zum Ort der Bedingung.
  import type { Snippet } from 'svelte';
  import type { Gate } from '../../core/data';
  import { gateInfo } from '../../core/actions';
  import { store, jumpTo } from '../game.svelte';

  let { gate, extra = '', children, onjump }: { gate: Gate; extra?: string; children?: Snippet; onjump?: () => void } = $props();
  const info = $derived(gateInfo(store.s, gate));
</script>

<button class="btn blocked gate" onclick={() => { onjump?.(); jumpTo(info.tab, info.focus); }} aria-label="{info.need}, {info.where}. Antippen springt dorthin.">
  <span class="need">{info.need}{extra}</span>
  <span class="where">({info.where}) ›</span>
  {#if children}<span class="then pc">danach {@render children()}</span>{/if}
</button>

<style>
  .gate { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; text-align: left; cursor: pointer; }
  .where { font-size: 0.8rem; font-weight: 500; color: var(--ink-2); }
  /* Preise immer in eigener Zeile (Feedback 167): Bedingung oben, „danach …“ darunter, nie wertabhängig */
  .then { font-weight: 500; }
</style>

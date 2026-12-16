<script lang="ts">
  // Auto-Schalter einer Zeile (Feedback 117, Punkt 206): Struktur, Upgrade-Pfad, Enzym-Stufe oder
  // Stoffwechsel-Upgrade. Bringt der Kauf gerade nichts, steht klein „pausiert“ daneben (Punkt 208).
  import { store } from '../game.svelte';
  import { autoUnlocked, autoOn, setAuto, autoPointless } from '../../core/actions';
  import { log } from '../log';

  let { k }: { k: string } = $props();
  const s = $derived(store.s);
  const on = $derived(autoOn(s, k));
  const paused = $derived(on && autoPointless(s, k));
</script>

{#if autoUnlocked(s)}
  <span class="aw">
    <label class="autot small"><input type="checkbox" checked={on} onchange={(e) => { setAuto(store.s, k, e.currentTarget.checked); log('auto', { id: k, on: e.currentTarget.checked }); }} /> Auto</label>
    {#if paused}<span class="tiny faint pause">pausiert: bringt gerade nichts</span>{/if}
  </span>
{/if}

<style>
  .aw { display: inline-flex; flex-direction: column; align-items: flex-end; gap: 0; flex: none; max-width: 8.5em; }
  .autot { display: inline-flex; align-items: center; gap: 4px; color: var(--ink-2); min-height: 30px; }
  .autot input { width: 18px; height: 18px; accent-color: var(--sage); }
  .pause { text-align: right; line-height: 1.15; }
</style>

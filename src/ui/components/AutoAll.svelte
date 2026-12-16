<script lang="ts">
  // Kopf des Auto-Kaufs (Feedback 117, Punkt 206): Ausgabegrenze für alle Einträge und „Alle Auto an/aus“
  // für die Einträge dieses Reiters.
  import { store } from '../game.svelte';
  import { autoUnlocked, autoOn, setAuto, AUTO } from '../../core/actions';
  import { log } from '../log';

  let { keys, label = 'Auto-Kauf' }: { keys: string[]; label?: string } = $props();
  const s = $derived(store.s);
  const allOn = $derived(keys.length > 0 && keys.every((k) => autoOn(s, k)));
  function setAll(on: boolean) {
    for (const k of keys) setAuto(store.s, k, on);
    log('auto', { id: 'alle', n: keys.length, on });
  }
</script>

{#if autoUnlocked(s)}
  <div class="auto small">
    <span>{label} (etwa alle {AUTO.every} s eine Stufe):</span>
    <div class="ctl">
      {#if keys.length}<button class="all" onclick={() => setAll(!allOn)}>Alle Auto {allOn ? 'aus' : 'an'}</button>{/if}
      <div class="seg2 mini" role="group" aria-label="Ausgabegrenze">
        <button class:on={s.settings.autoLimit === 'none'} onclick={() => (store.s.settings.autoLimit = 'none')}>Ohne Limit</button>
        <button class:on={s.settings.autoLimit !== 'none'} onclick={() => (store.s.settings.autoLimit = 'half')}>Limit 50 %</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .auto { display: flex; align-items: center; justify-content: space-between; gap: 6px 8px; flex-wrap: wrap; margin: 0 2px 8px; color: var(--ink-2); }
  .ctl { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .seg2 { display: inline-flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; }
  .seg2 button { border: none; background: transparent; font-family: var(--sans); font-size: 0.78rem; font-weight: 600; min-height: 30px; padding: 3px 10px; }
  .seg2 button + button { border-left: 1px solid var(--ink-3); }
  .seg2 .on { background: var(--ochre-soft); }
  .all { border: 1.3px solid var(--line); background: var(--paper-2); color: var(--ink); border-radius: 999px; padding: 2px 10px; min-height: 30px; font-weight: 600; }
</style>

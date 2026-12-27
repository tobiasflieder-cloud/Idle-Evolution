<script lang="ts">
  // Abzeichen „Auto“ an einer Zeile (Punkt 215, v0.52.0): nur Anzeige, wenn der Eintrag automatisch läuft. Ein- und
  // ausgeschaltet wird nur im Menü „Automatisierung“ (Auto-Knopf unter dem Zahnrad), damit kein Tipp beim Kaufen
  // versehentlich etwas einschaltet. Bringt der Kauf gerade nichts, steht klein „pausiert“ daneben (Punkt 208).
  import { store } from '../game.svelte';
  import { autoBadgeOf } from '../../core/actions';

  let { k, mini = false }: { k: string; /** nur „A“ (Kacheln) */ mini?: boolean } = $props();
  const s = $derived(store.s);
  const st = $derived(autoBadgeOf(s, k));
  const on = $derived(st.on);
  const paused = $derived(st.paused);
</script>

{#if on}
  <span class="aw">
    <span class="badge tiny" class:paused title={paused ? 'Auto pausiert: bringt gerade nichts' : 'Läuft automatisch'}>{mini ? 'A' : 'Auto'}</span>
    {#if paused && !mini}<span class="tiny faint pause">pausiert</span>{/if}
  </span>
{/if}

<style>
  .aw { display: inline-flex; flex-direction: column; align-items: flex-end; gap: 1px; flex: none; }
  .badge { display: inline-block; padding: 0 6px; border-radius: 999px; border: 1.1px solid var(--sage); color: var(--sage); font-weight: 700; line-height: 1.5; pointer-events: none; }
  .badge.paused { border-color: var(--ink-3); color: var(--ink-3); }
  .pause { line-height: 1.1; }
  .tiny { font-size: 0.68rem; }
</style>

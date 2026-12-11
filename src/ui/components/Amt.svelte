<script lang="ts">
  // Farbcodierte Ressourcen-Angabe: farbiges Kästchen mit Icon und Wert.
  // Wird überall für Kosten, Effekte und Raten verwendet.
  import { RES, type ResId } from '../resources';
  import Icon from './Icon.svelte';

  let {
    res,
    value,
    size = 'sm',
    icon = true,
    strong = false,
  }: { res: ResId; value: string; size?: 'sm' | 'md'; icon?: boolean; strong?: boolean } = $props();
  const d = $derived(RES[res]);
</script>

<span class="amt num {size}" class:strong style:--c={d.color} style:--cs={d.soft} title={d.name}
  >{#if icon}<Icon id={d.icon} size={size === 'md' ? 20 : 16} />{/if}<span class="v vcap">{value}</span><span class="sr">{' '}{d.name}</span></span
>

<style>
  .amt {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: var(--cs);
    border: 1.3px solid var(--c);
    border-radius: 8px 10px 8px 11px / 10px 8px 11px 8px;
    padding: 0 6px 0 4px;
    line-height: 1.45;
    white-space: nowrap;
    color: var(--ink);
    vertical-align: middle;
  }
  .amt.md { padding: 2px 8px 2px 5px; font-size: 0.95rem; }
  /* Mindestbreite und gleichbreite Ziffern (Feedback 167): 999 → 1,00 k verschiebt nichts daneben */
  .v { text-align: center; }
  .amt.strong .v { font-weight: 700; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  /* in deaktivierten Knöpfen etwas zurücknehmen */
  :global(.btn:disabled) .amt { opacity: 0.55; }
</style>

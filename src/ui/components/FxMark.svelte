<script lang="ts">
  // Wirkung als kleine Marke (Punkt 301): Piktogramm, Name, Wert, im Stil von `Amt`
  import { FX, type FxId } from '../structInfo';
  import Icon from './Icon.svelte';
  let { fx, value }: { fx: FxId; value: string } = $props();
  const d = $derived(FX[fx]);
</script>

<span class="fxm num" style:--c="var(--{d.c})"><Icon id={d.icon} size={14} />{d.label}{' '}<b>{value}</b></span>

<style>
  .fxm { flex: none; display: inline-flex; align-items: center; gap: 3px; padding: 0 5px 0 3px; border: 1.3px solid var(--c); border-radius: 8px 10px 8px 11px / 10px 8px 11px 8px; background: color-mix(in srgb, var(--c) 16%, transparent); color: var(--ink); line-height: 1.45; white-space: nowrap; font-size: 0.64rem; }
  .fxm :global(.icon) { color: var(--c); }
</style>

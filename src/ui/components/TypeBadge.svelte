<script lang="ts">
  // Symbol eines Gegnertyps (Punkt 210), einheitlich in Liste, Gegneranzeige und Arena: wie Elemente in Fantasy.
  import { FOE_TYPE, type FoeType } from '../../core/data';

  let { t, label = false }: { t: FoeType | null | undefined; label?: boolean } = $props();
  const COLOR: Record<FoeType, string> = { gramneg: 'var(--rose)', grampos: 'var(--violet)', biofilm: 'var(--sage)', archaeon: 'var(--ochre)' };
</script>

{#if t}
  <span class="tb" style:--c={COLOR[t]} title={FOE_TYPE[t].name}><b>{FOE_TYPE[t].sym}</b>{#if label}<span class="nm">{FOE_TYPE[t].name}</span>{/if}</span>
{/if}

<style>
  .tb { display: inline-flex; align-items: center; gap: 4px; vertical-align: middle; font-family: var(--sans); font-size: 0.74rem; line-height: 1; white-space: nowrap; }
  .tb b { display: inline-grid; place-items: center; min-width: 1.9em; height: 1.9em; padding: 0 3px; border-radius: 999px; border: 1.5px solid var(--c); color: var(--c); background: color-mix(in srgb, var(--c) 16%, transparent); font-weight: 800; letter-spacing: -0.02em; }
  .nm { color: var(--c); font-weight: 600; }
</style>

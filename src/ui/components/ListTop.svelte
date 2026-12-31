<script lang="ts">
  // Kopf einer langen Liste (Punkt 298.6): „Alle +1“ mit einem Satz Erklärung, daneben die Sortierung.
  import type { Snippet } from 'svelte';
  import type { SortList } from '../../core/state';
  import SortBtn from './SortBtn.svelte';
  let { title = 'Alle bezahlbaren +1', text, n, onbuy, list, onsort, more }: { title?: string; text: string; /** so viele Käufe gehen gerade */ n: number; onbuy: () => void; list: SortList; onsort?: () => void; /** weiterer Knopf darunter */ more?: Snippet } = $props();
</script>

<div class="lt">
  <button class="all" disabled={n === 0} onclick={onbuy} aria-label="{title}: {n} Käufe möglich. {text}"><span class="tx"><b>{title}</b><small>{text}</small></span><span class="n num">{n}</span></button>
  <SortBtn {list} onchange={onsort} />
</div>
{@render more?.()}

<style>
  .lt { display: flex; gap: 7px; margin: 0 0 7px; }
  .all { flex: 1; min-width: 0; min-height: 44px; display: flex; align-items: center; gap: 8px; padding: 4px 10px; border: 1.5px solid var(--good); border-radius: 13px; background: color-mix(in srgb, var(--good) 13%, transparent); color: var(--ink); text-align: left; }
  .all:active:not(:disabled) { transform: scale(0.98); }
  .all:disabled { border-color: var(--line-soft); background: none; color: var(--ink-3); }
  .tx { flex: 1; min-width: 0; display: grid; line-height: 1.22; }
  .tx b { font-size: 0.86rem; }
  small { font-size: 0.7rem; color: var(--ink-2); }
  .n { flex: none; min-width: 1.6em; text-align: right; font-size: 1.3rem; font-weight: 700; color: var(--good); }
  .all:disabled .n { color: var(--ink-3); }
</style>

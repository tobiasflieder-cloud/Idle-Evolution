<script lang="ts">
  // „Alle Merkmale +1“ als letzte ruhige Zeile (Punkt 291). Rechnung und Kauf wie in BulkBar.
  import { store, toast } from '../game.svelte';
  import { bulkPlan, buyBulk, BULK_LABEL, type BulkId } from '../../core/actions';
  import { fmt } from '../../core/num';
  import { sfx } from '../sound';
  import QuietRow from './QuietRow.svelte';
  import BuyBtn from './BuyBtn.svelte';
  import Price from './Price.svelte';

  let { kind, name = BULK_LABEL[kind] }: { kind: BulkId; name?: string } = $props();
  const s = $derived(store.s);
  const p = $derived(bulkPlan(s, kind));
  function go() {
    const n = buyBulk(s, kind);
    if (n > 0) { sfx('buy'); toast(`${BULK_LABEL[kind]}: ${n} × +1`, 'good'); }
  }
</script>

{#if p.n > 1}
  <QuietRow title="Alle {name} +1" lvl="({p.n})">
    {#snippet icon()}<span class="pl1">+1</span>{/snippet}
    {#snippet sub()}{#if p.ok}alles auf einmal{:else if p.missing.gt(0)}fehlen {fmt(p.missing)}{:else}Fremdgene fehlen{/if}{/snippet}
    {#snippet buy()}<BuyBtn ok={p.ok} label="Alle {BULK_LABEL[kind]} +1, {p.n} Stück" onbuy={go}><Price res={p.res} value={fmt(p.cost)} short={p.missing.gt(0)} />{#if p.genes.gt(0)}<Price res="fremdgen" value={fmt(p.genes)} short={s.run.fremdgene.lt(p.genes)} />{/if}</BuyBtn>{/snippet}
  </QuietRow>
{/if}

<style>
  .pl1 { width: 28px; text-align: center; font-weight: 700; color: var(--ink-2); }
</style>

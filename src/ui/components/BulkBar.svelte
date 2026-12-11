<script lang="ts">
  // „Alle +1“ (Feedback 88): ein Knopf je Art von Upgrade. Am Knopf stehen die Gesamtkosten;
  // er geht nur, wenn das ganze +1 bezahlbar ist, sonst steht darunter, was fehlt.
  import { store, toast } from '../game.svelte';
  import { bulkPlan, buyBulk, BULK_LABEL, type BulkId } from '../../core/actions';
  import { fmt, fmtMass, type Num } from '../../core/num';
  import { sfx } from '../sound';
  import Amt from './Amt.svelte';

  let { kinds }: { kinds: BulkId[] } = $props();
  const s = $derived(store.s);
  const plans = $derived(kinds.map((k) => ({ k, p: bulkPlan(s, k) })).filter((x) => x.p.n > 0));
  const amount = (res: string, x: Num) => (res === 'biomasse' ? fmtMass(x) : fmt(x));

  function go(k: BulkId) {
    const n = buyBulk(s, k);
    if (n > 0) {
      sfx('buy');
      toast(`${BULK_LABEL[k]}: ${n} × +1`, 'good');
    }
  }
</script>

{#if plans.length}
  <div class="bulk" role="group" aria-label="Alle +1">
    <span class="head small">Alle +1</span>
    <div class="btns">
      {#each plans as { k, p } (k)}
        <div class="one">
          <button class="btn ghost pbtn" disabled={!p.ok} onclick={() => go(k)} aria-label="{BULK_LABEL[k]}: alle +1">
            <span class="pl lbl">{BULK_LABEL[k]}</span>
            <span class="pc"><Amt res={p.res} value={amount(p.res, p.cost)} />{#if p.genes.gt(0)}<Amt res="fremdgen" value={fmt(p.genes)} />{/if}</span>
          </button>
          <!-- Zeile immer reserviert, damit nichts springt, wenn es bezahlbar wird (Feedback 167) -->
          <span class="miss small num">{#if !p.ok}fehlen {amount(p.res, p.missing)}{:else}&nbsp;{/if}</span>
        </div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .bulk { margin: 0 2px 10px; }
  .head { color: var(--ink-2); font-weight: 600; display: block; margin-bottom: 3px; }
  /* festes Raster statt flex-wrap (Feedback 167): Spalten hängen nur von der Breite ab, nicht von den Preisen */
  .btns { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.6em, 1fr)); gap: 6px; }
  .one { display: flex; flex-direction: column; align-items: stretch; gap: 1px; min-width: 0; }
  .btn { min-height: 34px; padding: 3px 9px; font-size: 0.82rem; white-space: nowrap; overflow: hidden; }
  .lbl { font-weight: 600; }
  .miss { color: var(--ink-3); padding-left: 6px; font-size: 0.72rem; }
</style>

<script lang="ts">
  // „Alle +1“ (Feedback 88): ein Knopf je Art von Upgrade. Am Knopf stehen die Gesamtkosten;
  // er geht nur, wenn das ganze +1 bezahlbar ist, sonst steht darunter, was fehlt.
  // Feedback 183: Die Beschriftung nennt, was gekauft wird, und wie viele („Alle Merkmale +1 (4)“).
  // Betrifft ein Knopf nur ein einziges Upgrade, entfällt er (der Knopf des Upgrades reicht).
  import { store, toast } from '../game.svelte';
  import { bulkPlan, buyBulk, BULK_LABEL, type BulkId } from '../../core/actions';
  import { fmt, fmtMass, type Num } from '../../core/num';
  import { sfx } from '../sound';
  import Amt from './Amt.svelte';

  /** `only`: nur diese Stoffwechsel-Upgrades; `label`: eigene Bezeichnung statt der Art (z. B. „Aufbau-Upgrades“) */
  let { kinds, only, label }: { kinds: BulkId[]; only?: readonly string[]; label?: string } = $props();
  const s = $derived(store.s);
  const plans = $derived(kinds.map((k) => ({ k, p: bulkPlan(s, k, only) })).filter((x) => x.p.n > 1));
  const amount = (res: string, x: Num) => (res === 'biomasse' ? fmtMass(x) : fmt(x));
  const name = (k: BulkId) => label ?? BULK_LABEL[k];

  function go(k: BulkId) {
    const n = buyBulk(s, k, only);
    if (n > 0) {
      sfx('buy');
      toast(`${name(k)}: ${n} × +1`, 'good');
    }
  }
</script>

{#if plans.length}
  <div class="bulk" role="group" aria-label="Alle +1">
    <div class="btns">
      {#each plans as { k, p } (k)}
        <div class="one">
          <button class="btn ghost pbtn" disabled={!p.ok} onclick={() => go(k)} aria-label="Alle {name(k)} +1, {p.n} Stück">
            <span class="pl lbl">Alle {name(k)} +1 <span class="n">({p.n})</span></span>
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
  .bulk { margin: 0 2px 8px; }
  /* festes Raster statt flex-wrap (Feedback 167): Spalten hängen nur von der Breite ab, nicht von den Preisen */
  .btns { display: grid; grid-template-columns: repeat(auto-fit, minmax(10.5em, 1fr)); gap: 6px; }
  .one { display: flex; flex-direction: column; align-items: stretch; gap: 1px; min-width: 0; }
  .btn { min-height: 38px; padding: 3px 9px; font-size: 0.8rem; overflow: hidden; max-width: 100%; }
  /* Beschriftung darf umbrechen (Feedback 182: nie breiter als der Bildschirm) */
  .lbl { font-weight: 600; white-space: normal; line-height: 1.2; }
  .n { font-weight: 500; opacity: 0.75; }
  .miss { color: var(--ink-3); padding-left: 6px; font-size: 0.72rem; }
</style>

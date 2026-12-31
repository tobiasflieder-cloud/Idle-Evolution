<script lang="ts">
  // Gruppe mit einem großen Kauf-Feld (Punkt 298.2): Rahmen mit Überschrift, links die Zeilen (`GroupRow`), rechts
  // „Alle +1“ mit dem Gesamtpreis. Rechnung und Kauf wie bei „Alle +1“ überall (`bulkPlan`, `buyBulk`).
  import type { Snippet } from 'svelte';
  import { store, toast } from '../game.svelte';
  import { bulkPlan, buyBulk, BULK_LABEL, type BulkId } from '../../core/actions';
  import type { SortList } from '../../core/state';
  import { fmt } from '../../core/num';
  import { sfx } from '../sound';
  import Price from './Price.svelte';
  import SortBtn from './SortBtn.svelte';
  let { kind, title, text, list, onsort, children }: { kind: BulkId; title: string; text: string; /** Sortierung anbieten */ list?: SortList; onsort?: () => void; children: Snippet } = $props();
  const s = $derived(store.s);
  const p = $derived(bulkPlan(s, kind));
  function go() {
    const n = buyBulk(s, kind);
    if (n > 0) { sfx('buy'); toast(`${BULK_LABEL[kind]}: ${n} × +1`, 'good'); onsort?.(); }
  }
</script>

<section class="bg" aria-label={title}>
  <div class="hd"><span class="ht"><b>{title}</b><small>{text}</small></span>{#if list}<SortBtn {list} onchange={onsort} />{/if}</div>
  <div class="bd">
    <div class="rows">{@render children()}</div>
    {#if p.n > 1}
      <button class="buy num" disabled={!p.ok} onclick={go} aria-label="Alle {BULK_LABEL[kind]} +1, {p.n} Stück: {fmt(p.cost)}{p.genes.gt(0) ? ` und ${fmt(p.genes)} Fremdgene` : ''}">
        <small>Alle +1</small>
        <span class="big"><Price res={p.res} value={fmt(p.cost)} short={p.missing.gt(0)} stack /></span>
        {#if p.genes.gt(0)}<Price res="fremdgen" value={fmt(p.genes)} short={s.run.fremdgene.lt(p.genes)} />{/if}
        <!-- Zeile immer da, damit nichts springt -->
        <small class="ms">{#if p.ok}{p.n} Stufen{:else if p.missing.gt(0)}fehlen {fmt(p.missing)}{:else}Fremdgene fehlen{/if}</small>
      </button>
    {/if}
  </div>
</section>

<style>
  .bg { border: 1.4px solid var(--line-soft); border-radius: 16px; background: var(--paper-2); overflow: hidden; }
  .hd { display: flex; align-items: center; gap: 8px; padding: 5px 6px 5px 11px; background: color-mix(in srgb, var(--sage) 13%, transparent); }
  .ht { flex: 1; min-width: 0; display: grid; line-height: 1.25; }
  .ht b { font-family: var(--serif); font-size: 0.98rem; }
  small { font-size: 0.7rem; color: var(--ink-2); }
  .hd :global(.so) { min-height: 38px; }
  .bd { display: flex; align-items: stretch; }
  .rows { flex: 1; min-width: 0; display: grid; }
  .buy { flex: none; width: 88px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 4px 3px; border: 0; border-left: 1.4px solid var(--good); background: color-mix(in srgb, var(--good) 15%, transparent); color: var(--good); font-size: 0.8rem; font-weight: 700; }
  .buy:active:not(:disabled) { background: color-mix(in srgb, var(--good) 30%, transparent); }
  .buy:disabled { background: none; border-color: var(--line-soft); color: var(--ink-3); }
  .big { font-size: 1.12rem; }
  .ms { font-weight: 500; text-align: center; line-height: 1.2; min-height: 2.4em; }
  @media (max-width: 390px) { .buy { width: 76px; } .big { font-size: 1.04rem; } }
</style>

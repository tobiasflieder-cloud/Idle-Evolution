<script lang="ts">
  // Was ein Kauf für Energie und Aminosäuren bedeutet (Feedback 128, knapp mit Icons: Feedback 133):
  //   [ATP] +12G/s → 87 %        zusätzlicher ATP-Bedarf und Auslastung danach
  //   [AS] 4,1G / 5,0G/s         Bedarf der Ribosomen danach / Bildung
  // Vor/Nach-Rechnung im Kern (Feedback 140), daher stimmen auch Meilenstein-Sprünge (★).
  // Farben (Feedback 132, 134): rot = schon jetzt Mangel, gelb = dieser Kauf würde einen Mangel auslösen.
  import { store } from '../game.svelte';
  import { impactOf, type PathId } from '../../core/actions';
  import type { StructureId } from '../../core/data';
  import { fmt } from '../../core/num';
  import Icon from './Icon.svelte';

  let { id, what, n = 1 }: { id: StructureId; what: 'struct' | PathId; n?: number } = $props();
  const im = $derived(impactOf(store.s, id, what, n));
  /** Zustand: 'bad' (Mangel jetzt), 'warn' (Mangel nach dem Kauf), '' (alles gut) */
  const lvl = (now: number, after: number) => (now > 1.0005 ? 'bad' : after > 1.0005 ? 'warn' : '');
  const atpLvl = $derived(im ? lvl(im.loadNow, im.load) : '');
  const amLvl = $derived(im && im.aminoNeed !== undefined && im.aminoHave ? lvl((im.aminoNow ?? 0) / im.aminoHave, im.aminoNeed / im.aminoHave) : '');
  const tight = (x: string) => x.replace(/\s+(?=[^\d\s+−-])/g, '');
</script>

{#if im}
  <div class="imp small num">
    {#if im.milestone}<span class="it ms" title="Dieser Kauf erreicht einen Meilenstein: Arbeit und Bedarf springen">★ Meilenstein</span>{/if}
    {#if Math.abs(im.atp) > 0}
      <span class="it {atpLvl}" title="ATP-Bedarf und Auslastung danach"><Icon id="atp" size={15} />{im.atp >= 0 ? '+' : '−'}{tight(fmt(Math.abs(im.atp)))}/s → {fmt(im.load * 100, 0)} %</span>
    {/if}
    {#if im.aminoNeed !== undefined && im.aminoHave !== undefined}
      <span class="it {amLvl}" title="Aminosäuren: Bedarf der Ribosomen danach / Bildung"><Icon id="aminosaeure" size={15} />{tight(fmt(im.aminoNeed))} / {tight(fmt(im.aminoHave))}/s{#if im.aminoNeed > im.aminoHave}&nbsp;Mangel{/if}</span>
    {/if}
  </div>
{/if}

<style>
  .imp { display: flex; flex-wrap: wrap; gap: 2px 12px; color: var(--ink-2); margin-top: 2px; }
  .it { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
  .ms { color: var(--accent); font-weight: 600; }
  .warn { color: var(--warn); font-weight: 600; }
  .bad { color: var(--bad); font-weight: 600; }
</style>

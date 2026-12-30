<script lang="ts">
  // Punkt 290a (v0.76.0): „nächste Stufe: −1,8 % ATP-Bedarf gesamt (249 % → 245 %)“, echte Vorschau mit Arbeit und Erhaltung
  import { store } from '../game.svelte';
  import { ecoGain } from '../../core/actions';
  import type { StructureId } from '../../core/data';
  import { fmt } from '../../core/num';
  let { id, label = 'nächste Stufe' }: { id: StructureId; label?: string } = $props();
  const g = $derived(ecoGain(store.s, id));
  const cut = $derived(g ? -g.share * 100 : 0);
  /** kleine Wirkung nicht als „0 %“ zeigen */
  const pct = $derived(cut < 0.05 ? 'unter 0,1' : fmt(cut, 1));
  /** Auslastung ohne Nachkommastelle, außer beide Zahlen wären dann gleich */
  const digits = $derived(g && Math.round(g.loadNow * 100) === Math.round(g.load * 100) ? 1 : 0);
  const fix = (x: number) => (x >= 10 ? fmt(x * 100, 0) : (x * 100).toFixed(digits).replace('.', ','));
</script>

{#if g}
  <div class="small num eco">{label}: {#if cut > 1e-6}<b>−{pct} %</b> ATP-Bedarf gesamt <span class="muted nw">({fix(g.loadNow)} % → {fix(g.load)} %)</span>{:else}<span class="muted">ändert am ATP-Bedarf gerade fast nichts</span>{/if}</div>
{/if}

<style>
  .eco { line-height: 1.4; }
  .nw { white-space: nowrap; }
  b { color: var(--good); }
</style>

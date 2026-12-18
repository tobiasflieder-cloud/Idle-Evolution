<script lang="ts">
  // Was ein Kauf für Energie und Aminosäuren bedeutet (Feedback 128, knapp mit Icons: Feedback 133):
  //   [ATP] +12G/s → 87 %        zusätzlicher ATP-Bedarf und Auslastung danach
  //   [AS] reicht (+20/s)        Bildung minus Bedarf der Ribosomen danach (Feedback 161, Probelauf;
//                              vorher „4,1G / 5,0G/s“ ohne Beschriftung), dazu trpL-Hinweis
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
      {@const diff = im.aminoHave - im.aminoNeed}
      <!-- Feedback 161 (Probelauf): beschrifteter Puffer statt „Bedarf / Bildung“; zum Zurückbauen diesen Block ersetzen -->
      <span class="it {amLvl}" title="Aminosäuren: Bedarf der Ribosomen danach {fmt(im.aminoNeed)}/s · Bildung {fmt(im.aminoHave)}/s"><Icon id="aminosaeure" size={15} />{diff >= 0 ? 'reicht' : 'Mangel'} ({diff >= 0 ? '+' : '−'}{tight(fmt(Math.abs(diff)))}/s)</span>
      {#if im.att !== undefined && im.attMax !== undefined}
        {@const full = im.att >= im.attMax - 1e-6}
        <span class="it trp" class:warn={full} title="Gen trpL (Attenuation): Die Bildung zieht mit. Fehlen den Ribosomen Aminosäuren, fährt die Zelle die Bildung hoch, höchstens ×{fmt(im.attMax, 0)} der Grundbildung">{full ? 'trpL am Limit' : `trpL zieht mit, bis ×${fmt(im.attMax, 0)}`}</span>
      {/if}
    {/if}
  </div>
{/if}

<style>
  /* einzeilig (Feedback 158/167); die Stellen mit zwei Zeilen (Ribosomen + trpL) setzen .two */
  .imp { display: flex; flex-wrap: nowrap; gap: 2px 12px; color: var(--ink-2); margin-top: 2px; overflow: hidden; }
  .it { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
  .ms { color: var(--accent); font-weight: 600; }
  .trp { color: var(--ink-3, var(--ink-2)); font-size: 0.92em; }
  .warn { color: var(--warn); font-weight: 600; }
  .bad { color: var(--bad); font-weight: 600; }
</style>

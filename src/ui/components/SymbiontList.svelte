<script lang="ts">
  // Punkt 274e: Bereich „Endosymbionten“ im Reiter Evolution: Stufe, Wirkung und das echte Vorbild
  import { SYMB_DNA, SYMBIONTS, wave } from '../../core/data';
  import { symbiontDnaMult, symbiontFactor, symbiontLevel, symbiontOpen } from '../../core/symbionts';
  import { fmtFactor } from '../../core/num';
  import { wechselWort } from '../wechsel';
  import { store, jumpTo } from '../game.svelte';
  import QuietRow from './QuietRow.svelte';
  import SymbiontIcon from './SymbiontIcon.svelte';

  const s = $derived(store.s);
</script>

<!-- Punkt 291: ruhige Zeilen; das echte Vorbild öffnet sich beim Tippen auf den Namen -->
<div class="qcards sy">
  <QuietRow title="Endosymbionten">
    {#snippet icon()}<span class="n num">{SYMBIONTS.filter((d) => symbiontLevel(s, d.id) > 0).length}/{SYMBIONTS.length}</span>{/snippet}
    {#snippet sub()}je Stufe +{Math.round(SYMB_DNA.per * 100)} % DNA {wechselWort(s.prestige.stage)}{/snippet}
    {#snippet buy()}<b class="dna num">DNA {fmtFactor(symbiontDnaMult(s))}</b>{/snippet}
    {#snippet info()}<div>Besiegte Gäste, die in deiner Zelle weiterleben, wie einst das Mitochondrium. Je Generation kann jeder um eine Stufe wachsen. Mit jeder Stufe wandern Gene der Gäste in deinen Zellkern.</div>{/snippet}
  </QuietRow>
  {#each SYMBIONTS as d (d.id)}
    {@const lvl = symbiontLevel(s, d.id)}
    {@const stage4 = (s.prestige.stage ?? 1) >= 4}
    {@const now = s.prestige.symbGen[d.id] === s.prestige.generation && lvl > 0}
    <QuietRow title={d.name} lvl={lvl || ''} dim={lvl === 0}>
      {#snippet icon()}<SymbiontIcon id={d.id} size={32} />{/snippet}
      {#snippet sub()}{d.effect} {#if lvl > 0}<b class="gain">{fmtFactor(symbiontFactor(d.id, lvl))}</b>{' · '}{/if}je +{Math.round(d.per * 100)} %{/snippet}
      {#snippet buy()}
        {#if symbiontOpen(s, d.id)}<button class="btn green take" onclick={() => jumpTo('kampf', 'symbiont')}>aufnehmen ›</button>
        {:else}<span class="tiny muted st">{stage4 ? 'wirkt weiter' : now ? '✓ für jetzt' : `ab Welle ${d.wave}`}</span>{/if}
      {/snippet}
      {#snippet info()}
        <div>{d.real}</div>
        <div>{stage4 ? 'Wirkt im Zellverbund weiter; neue kommen hier nicht dazu.' : now ? 'In dieser Generation schon aufgenommen.' : `Nach dem Sieg über Welle ${d.wave}: ${wave(d.wave, 3).name}.`}</div>
      {/snippet}
    </QuietRow>
  {/each}
</div>

<style>
  .sy { margin-bottom: 12px; }
  .n { width: 32px; text-align: center; font-weight: 700; color: var(--ink-2); }
  .dna { color: var(--ink); font-weight: 600; font-size: 0.88rem; white-space: nowrap; padding-right: 6px; }
  .gain { color: var(--good); }
  .st { flex: none; padding-right: 6px; white-space: nowrap; }
  .take { flex: none; min-height: 40px; padding: 2px 10px; font-size: 0.82rem; }
</style>

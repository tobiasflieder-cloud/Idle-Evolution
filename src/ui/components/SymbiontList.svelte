<script lang="ts">
  // Punkt 274e: Bereich „Endosymbionten“ im Reiter Evolution: Stufe, Wirkung und das echte Vorbild
  import { SYMB_DNA, SYMBIONTS, wave } from '../../core/data';
  import { symbiontDnaMult, symbiontFactor, symbiontLevel, symbiontOpen } from '../../core/symbionts';
  import { fmtFactor } from '../../core/num';
  import { wechselWort } from '../wechsel';
  import { store, jumpTo } from '../game.svelte';
  import Membrane from './Membrane.svelte';
  import SymbiontIcon from './SymbiontIcon.svelte';

  const s = $derived(store.s);
  let open = $state<string | null>(null);
</script>

<Membrane tint="sage">
  <h2>Endosymbionten</h2>
  <p class="small muted">Besiegte Gäste, die in deiner Zelle weiterleben, wie einst das Mitochondrium. Je Generation kann jeder um eine Stufe wachsen.</p>
  <p class="small">Mit jeder Stufe wandern Gene der Gäste in deinen Zellkern: <b class="dna">+{Math.round(SYMB_DNA.per * 100)} % DNA</b> {wechselWort(s.prestige.stage)}. Jetzt <b class="dna num">{fmtFactor(symbiontDnaMult(s))}</b></p>
  {#each SYMBIONTS as d (d.id)}
    {@const lvl = symbiontLevel(s, d.id)}
    <div class="row" class:off={lvl === 0}>
      <SymbiontIcon id={d.id} size={40} />
      <div class="grow">
        <div class="head"><b>{d.name}</b> <span class="small muted">{lvl > 0 ? `Stufe ${lvl}` : 'noch nicht aufgenommen'}</span></div>
        <div class="small num">{#if lvl > 0}{d.effect} <b class="gain">{fmtFactor(symbiontFactor(d.id, lvl))}</b> · {/if}<span class="muted">je Stufe +{Math.round(d.per * 100)} %{lvl > 0 ? '' : ` ${d.effect}`}</span></div>
        {#if symbiontOpen(s, d.id)}
          <button class="btn green small" onclick={() => jumpTo('kampf', 'symbiont')}>Wartet im Kampf: aufnehmen ›</button>
        {:else}
          <div class="tiny faint">{(s.prestige.stage ?? 1) >= 4 ? 'Wirkt im Zellverbund weiter; neue kommen hier nicht dazu' : s.prestige.symbGen[d.id] === s.prestige.generation && lvl > 0 ? 'In dieser Generation schon aufgenommen' : `Nach dem Sieg über Welle ${d.wave}: ${wave(d.wave, 3).name}`}</div>
        {/if}
        {#if open === d.id}<p class="small">{d.real}</p>{/if}
      </div>
      <button class="qm" aria-label="Echtes Vorbild von {d.name}" aria-expanded={open === d.id} onclick={() => (open = open === d.id ? null : d.id)}>?</button>
    </div>
  {/each}
</Membrane>

<style>
  h2 { margin: 0 0 2px; }
  p { margin: 2px 0 6px; line-height: 1.45; }
  .row { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px solid var(--line-soft); }
  .row.off > :global(svg) { opacity: 0.45; }
  .grow { flex: 1; min-width: 0; }
  .dna { color: var(--r-dna); }
  .gain { color: var(--sage); }
  .qm { flex: none; width: 32px; height: 32px; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font-weight: 700; }
</style>

<script lang="ts">
  import { store, toast, saveNow } from '../game.svelte';
  import { GENES, PRESTIGE, DNA_BOOST, type DnaBoostId } from '../../core/data';
  import { dnaGain, dnaBreakdown, prestige, geneCost, buyGene, quoteDnaBoost, buyDnaBoost } from '../../core/actions';
  import { genomeMult, genomeMultFor } from '../../core/tick';
  import { fmt, fmtMass, fmtTime } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Vesicle from '../components/Vesicle.svelte';
  import Amt from '../components/Amt.svelte';

  const s = $derived(store.s);
  const p = $derived(s.prestige);
  const breakdown = $derived(dnaBreakdown(s));
  const gain = $derived(breakdown.total);
  const boosts = Object.keys(DNA_BOOST) as DnaBoostId[];
  /** DNA nach dem Kauf einer weiteren Stufe */
  function gainAfter(id: DnaBoostId): number {
    return breakdown.raw * DNA_BOOST[id].mult;
  }
  const nextMult = $derived(genomeMultFor(p.genome.toNumber() + gain));
  let confirm = $state(false);

  function doPrestige() {
    const g = prestige(s);
    confirm = false;
    saveNow();
    store.tab = 'zelle';
    toast(`Generation ${s.prestige.generation}: +${fmt(g)} kbp DNA`, 'good');
  }
</script>

<Membrane tint="violet" pulse>
  <div class="head">
    <Icon id="dna" size={46} />
    <div>
      <div class="small muted">Generation {p.generation}</div>
      <h2><span class="num">{fmt(p.dna)}</span> DNA</h2>
    </div>
  </div>
  <p class="small">
    <b>Genomgröße:</b> <span class="num">{fmt(p.genome)} kbp</span> → ×{fmt(genomeMult(s))} auf alles.
    Die Genomgröße wächst mit jeder gewonnenen DNA und sinkt nie, auch nicht, wenn du DNA für Gene ausgibst.
  </p>
</Membrane>

<h3 class="h">Generationswechsel</h3>
<Membrane>
  <p class="small muted">
    Die Zelle teilt sich, eine neue Generation beginnt. <b>Alles wird zurückgesetzt außer der DNA.</b>
    Ab <Amt res="biomasse" value={fmtMass(PRESTIGE.minBiomass)} /> maximaler Biomasse möglich. Dauer dieser Generation: <b>{fmtTime(s.run.time)}</b>.
  </p>
  <div class="small factors">
    {#each breakdown.factors as f, i}
      <div class="frow" class:dim={i > 0 && f.value <= 1.0001}>
        <span>{i === 0 ? '' : '× '}{f.label}<span class="faint">&nbsp;· {f.detail}</span></span>
        <b class="num">{i === 0 ? fmt(f.value) : `×${fmt(f.value)}`}</b>
      </div>
    {/each}
    <div class="frow total"><span>DNA beim Wechsel</span><Amt res="dna" value={fmt(gain)} strong /></div>
  </div>
  <button class="btn violet big" disabled={gain <= 0} onclick={() => (confirm = true)}>
    {#if gain > 0}Neue Generation · <Amt res="dna" value="+{fmt(gain)}" />{:else}Noch nicht möglich{/if}
  </button>
  {#if gain > 0}<div class="small muted">Danach: ×{fmt(nextMult)} statt ×{fmt(genomeMult(s))}</div>{/if}
</Membrane>

<h3 class="h">DNA-Ausbeute steigern</h3>
<p class="small muted intro">Investitionen in diese Generation: Sie gehen beim Wechsel verloren, erhöhen aber die DNA, die du mitnimmst.</p>
{#each boosts as id (id)}
  {@const d = DNA_BOOST[id]}
  {@const lvl = s.run.dnaBoost[id]}
  {@const q = quoteDnaBoost(s, id)}
  {@const locked = id === 'replikation' && !s.run.enzymes.nuklease && s.run.nucleotides.lte(0)}
  <Membrane tint={lvl > 0 ? 'violet' : 'paper'} dim={locked}>
    <div class="gene">
      <Icon id={id === 'polymerase' ? 'enzym' : 'nukleotid'} size={34} />
      <div class="grow">
        <h3>{d.name} <span class="small muted">· Stufe {lvl}</span></h3>
        <div class="small muted">{d.info}</div>
        <div class="small">Jede Stufe: ×{fmt(d.mult)} DNA{#if gain > 0}&nbsp;· <span class="num">{fmt(breakdown.raw, 1)} → <b class="gain">{fmt(gainAfter(id), 1)}</b></span>{/if}</div>
        {#if locked}<div class="small faint">Braucht Nukleotide: Nukleasen bilden (ab Welle 3).</div>{/if}
      </div>
    </div>
    {#if !locked}
      <button class="btn violet" disabled={!q.ok} onclick={() => buyDnaBoost(s, id)}>
        {id === 'polymerase' ? 'Bilden' : 'Vorrat anlegen'} · <Amt res={d.res} value={fmt(q.cost)} />
      </button>
    {/if}
  </Membrane>
{/each}

<h3 class="h">Gene</h3>
{#each GENES as g (g.id)}
  {@const lvl = p.genes[g.id]}
  {@const c = geneCost(s, g.id)}
  {@const maxed = lvl >= g.max}
  <Membrane tint={lvl > 0 ? 'violet' : 'paper'}>
    <div class="gene">
      <Icon id="gen" size={34} />
      <div class="grow">
        <h3><i>{g.name}</i> <span class="small muted">· {g.title}</span></h3>
        <div class="small muted">{g.info}</div>
        <div class="small">Stufe {lvl}{g.max < 50 ? ` / ${g.max}` : ''}</div>
      </div>
    </div>
    {#if !maxed}
      <button class="btn violet" disabled={p.dna.lt(c)} onclick={() => buyGene(s, g.id)}>
        {lvl === 0 ? 'Erwerben' : 'Verstärken'} · <Amt res="dna" value={fmt(c)} />
      </button>
    {/if}
  </Membrane>
{/each}

{#if confirm}
  <Vesicle onclose={() => (confirm = false)}>
    <h2>Neue Generation?</h2>
    <p>Du erhältst <Amt res="dna" value={fmt(gain)} strong />. Biomasse, Strukturen, Enzyme, Proteine und Jägerzellen gehen verloren.</p>
    <div class="row">
      <button class="btn violet" onclick={doPrestige}>Ja, teilen</button>
      <button class="btn ghost" onclick={() => (confirm = false)}>Abbrechen</button>
    </div>
  </Vesicle>
{/if}

<style>
  .head { display: flex; gap: 12px; align-items: center; }
  .h { margin: 16px 2px 10px; }
  .big { width: 100%; }
  .factors { display: grid; gap: 4px; margin: 8px 0 12px; }
  .frow { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
  .frow.dim { opacity: 0.55; }
  .frow.total { border-top: 1px dashed var(--ink-3); padding-top: 6px; font-weight: 600; }
  .intro { margin: -4px 2px 10px; }
  .gain { color: #4d6a3f; }
  .gene { display: flex; gap: 10px; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .row { display: flex; gap: 10px; }
  p { line-height: 1.45; }
</style>

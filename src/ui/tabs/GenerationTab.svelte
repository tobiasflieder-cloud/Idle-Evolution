<script lang="ts">
  import { store, toast, saveNow } from '../game.svelte';
  import { GENES, PRESTIGE } from '../../core/data';
  import { dnaGain, prestige, geneCost, buyGene } from '../../core/actions';
  import { genomeMult } from '../../core/tick';
  import { fmt, fmtMass, fmtTime } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Vesicle from '../components/Vesicle.svelte';
  import Amt from '../components/Amt.svelte';

  const s = $derived(store.s);
  const p = $derived(s.prestige);
  const gain = $derived(dnaGain(s));
  const nextMult = $derived(1 + (p.genome.toNumber() + gain) * PRESTIGE.genomeMultPerKbp);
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
    Die Ausbeute hängt ab von maximaler Biomasse, besiegten Wellen, Nukleotiden und Nukleoiden.
  </p>
  <ul class="small stats">
    <li>Max. Biomasse: <Amt res="biomasse" value={fmtMass(s.run.maxBiomass)} strong /> <span class="faint">(ab {fmtMass(PRESTIGE.minBiomass)})</span></li>
    <li>Höchste Welle: <b class="num">{s.run.highestWave}</b></li>
    <li>Nukleotide: <Amt res="nukleotid" value={fmt(s.run.nucleotides)} strong /></li>
    <li>Dauer dieser Generation: <b>{fmtTime(s.run.time)}</b></li>
  </ul>
  <button class="btn violet big" disabled={gain <= 0} onclick={() => (confirm = true)}>
    {#if gain > 0}Neue Generation · <Amt res="dna" value="+{fmt(gain)}" />{:else}Noch nicht möglich{/if}
  </button>
  {#if gain > 0}<div class="small muted">Danach: ×{fmt(nextMult)} statt ×{fmt(genomeMult(s))}</div>{/if}
</Membrane>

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
  .stats { padding-left: 18px; margin: 8px 0 12px; line-height: 1.9; }
  .big { width: 100%; }
  .gene { display: flex; gap: 10px; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .row { display: flex; gap: 10px; }
  p { line-height: 1.45; }
</style>

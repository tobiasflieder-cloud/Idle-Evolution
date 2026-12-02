<script lang="ts">
  import { store, toast, saveNow } from '../game.svelte';
  import { PRESTIGE, DNA_BOOST, type DnaBoostId } from '../../core/data';
  import { dnaBreakdown, prestige, canPrestige, quoteDnaBoost, buyDnaBoost } from '../../core/actions';
  import { genomeMult, genomeMultFor, geneMult } from '../../core/tick';
  import { D, fmt, fmtMass, fmtTime, fmtFactor } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Vesicle from '../components/Vesicle.svelte';
  import Amt from '../components/Amt.svelte';
  import GeneTree from '../components/GeneTree.svelte';
  import { sfx } from '../sound';

  const s = $derived(store.s);
  const p = $derived(s.prestige);
  const breakdown = $derived(dnaBreakdown(s));
  const gain = $derived(breakdown.total);
  const boosts = Object.keys(DNA_BOOST) as DnaBoostId[];
  function gainAfter(id: DnaBoostId): number {
    return breakdown.raw * DNA_BOOST[id].mult;
  }
  const nextMult = $derived(genomeMultFor(p.genome.toNumber() + gain) * geneMult(s, 'isel'));
  let confirm = $state(false);

  function doPrestige() {
    const g = prestige(s);
    confirm = false;
    if (g <= 0) return;
    sfx('prestige');
    saveNow();
    // Direkt zum Stammbaum, damit die neue DNA gleich ausgegeben werden kann (Feedback 63)
    store.showTree = true;
    store.focus = 'tree';
    toast(`Generation ${s.prestige.generation}: +${fmt(g)} kbp DNA`, 'good');
  }
</script>

<Membrane tint="violet" pulse>
  <div class="head">
    <Icon id="dna" size={46} />
    <div>
      <h2>Generation {p.generation}</h2>
    </div>
  </div>
  <p class="small">
    <b>Genomgröße:</b> <span class="num">{fmt(p.genome)} kbp</span> → {fmtFactor(genomeMult(s))} auf alles.
    Die Genomgröße wächst mit jeder gewonnenen DNA und sinkt nie, auch nicht, wenn du DNA für Gene ausgibst.
  </p>
</Membrane>

<!-- Kennzahl-Karten (Feedback 62) -->
<div class="kpis">
  <div class="kpi" style:--c="var(--r-dna)">
    <div class="klabel small"><Icon id="dna" size={18} />DNA</div>
    <div class="kval num">{fmt(p.dna)}</div>
    <div class="krate small num">{gain > 0 ? `+${fmt(gain)} beim Wechsel` : 'noch kein Wechsel möglich'}</div>
  </div>
  {#if s.run.enzymes.nuklease || s.run.meta.denovo > 0 || s.run.nucleotides.gt(0)}
    <div class="kpi" style:--c="var(--r-nukleotid)">
      <div class="klabel small"><Icon id="nukleotid" size={18} />Nukleotide</div>
      <div class="kval num">{fmt(s.run.nucleotides)}</div>
      <div class="krate small num" class:pos={s.live.nucleotideRate > 0}>{s.live.nucleotideRate > 0 ? `+${fmt(s.live.nucleotideRate, 2)}/s` : '±0/s · Nukleasen oder De novo nötig'}</div>
    </div>
  {/if}
</div>

<h3 class="h">Generationswechsel</h3>
<Membrane>
  <p class="small muted">
    Die Zelle teilt sich, eine neue Generation beginnt. <b>Alles wird zurückgesetzt außer der DNA.</b>
    Möglich, sobald du <Amt res="biomasse" value={fmtMass(PRESTIGE.minBiomass)} /> Biomasse <b>besitzt</b>. Die DNA richtet sich nach dem Höchststand dieser Generation. Dauer: <b>{fmtTime(s.run.time)}</b>.
  </p>
  <div class="small factors">
    {#each breakdown.factors as f, i}
      <div class="frow" class:dim={i > 0 && f.value <= 1.0001}>
        <span>{i === 0 ? '' : '× '}{f.label}<span class="faint">&nbsp;· {f.detail}</span></span>
        <Amt res="dna" value={i === 0 ? fmt(f.value) : `${fmtFactor(f.value)}`} icon={i === 0} />
      </div>
    {/each}
    <div class="frow total"><span>DNA beim Wechsel</span><Amt res="dna" value={fmt(gain)} strong /></div>
  </div>
  {#if canPrestige(s)}
    <button class="btn violet big" onclick={() => (confirm = true)}>Neue Generation · <Amt res="dna" value="+{fmt(gain)}" /></button>
  {:else}
    <button class="btn blocked big" disabled>
      <span class="need">Noch <Amt res="biomasse" value={fmtMass(D(PRESTIGE.minBiomass).sub(s.run.biomass))} /> bis {fmtMass(PRESTIGE.minBiomass)} Biomasse</span>{#if gain > 0}&nbsp;· dann <Amt res="dna" value="+{fmt(gain)}" />{/if}
    </button>
  {/if}
  {#if canPrestige(s)}<div class="small muted">Danach: {fmtFactor(nextMult)} statt {fmtFactor(genomeMult(s))}</div>{/if}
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
        <div class="small eff">Jede Stufe: DNA <Amt res="dna" value={fmtFactor(d.mult)} icon={false} strong />{#if gain > 0}&nbsp;· <Amt res="dna" value={fmt(breakdown.raw, 1)} /> → <Amt res="dna" value={fmt(gainAfter(id), 1)} strong />{/if}</div>

      </div>
    </div>
    {#if !locked}
      <button class="btn violet" disabled={!q.ok} onclick={() => buyDnaBoost(s, id) && sfx('buy')}>
        {id === 'polymerase' ? 'Bilden' : 'Vorrat anlegen'} · <Amt res={d.res} value={fmt(q.cost)} />
      </button>
    {:else}
      <button class="btn blocked" disabled>
        <span class="need">Nukleasen nötig (ab Welle 3)</span>&nbsp;· dann <Amt res={d.res} value={fmt(q.cost)} />
      </button>
    {/if}
  </Membrane>
{/each}

<h3 class="h">Gene: Stammbaum</h3>
<p class="small muted intro">Gene kaufst du mit DNA; sie bleiben für immer. Ein Gen wird erst erwerbbar, wenn die Gene darunter erworben sind. Manche Gene brauchen zwei Äste (Kreuzung). Ganz oben wartet die Kernhülle.</p>
<div data-focus="tree"><GeneTree /></div>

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
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin: 10px 0 0; }
  .kpi {
    background: color-mix(in srgb, var(--c) 10%, var(--paper-2));
    border: 1.5px solid var(--c);
    border-radius: 18px 22px 19px 23px / 21px 18px 22px 19px;
    padding: 8px 12px;
    box-shadow: 0 0 12px color-mix(in srgb, var(--c) 25%, transparent);
  }
  .klabel { display: flex; align-items: center; gap: 4px; color: var(--c); font-weight: 600; }
  .kval { font-family: var(--serif); font-size: 1.7rem; font-weight: 700; color: var(--c); line-height: 1.15; }
  .krate { color: var(--ink-2); }
  .krate.pos { color: var(--good); font-weight: 600; }
  .h { margin: 16px 2px 10px; }
  .big { width: 100%; }
  .factors { display: grid; gap: 4px; margin: 8px 0 12px; }
  .frow { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
  .frow.dim { opacity: 0.55; }
  .eff { line-height: 1.9; }
  .frow.total { border-top: 1px dashed var(--ink-3); padding-top: 6px; font-weight: 600; }
  .intro { margin: -4px 2px 10px; }
  .btn { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .gene { display: flex; gap: 10px; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .row { display: flex; gap: 10px; }
  p { line-height: 1.45; }
</style>

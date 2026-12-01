<script lang="ts">
  import { store, toast, saveNow } from '../game.svelte';
  import { GENES, GENE, PRESTIGE, DNA_BOOST, type DnaBoostId, type GeneId } from '../../core/data';
  import type { ResId } from '../resources';
  import { dnaGain, dnaBreakdown, prestige, canPrestige, geneCost, buyGene, quoteDnaBoost, buyDnaBoost } from '../../core/actions';
  import { genomeMult, genomeMultFor } from '../../core/tick';
  import { D, fmt, fmtMass, fmtTime } from '../../core/num';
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
  /** Wirkung eines Gens jetzt und nach der nächsten Stufe */
  function geneEffect(id: GeneId, lvl: number): { label: string; res?: ResId; now: string; next?: string } | null {
    const g = GENE[id];
    const x = (n: number) => `×${fmt(Math.pow(g.mult, n))}`;
    switch (id) {
      case 'ptsG': return { label: 'Zuckeraufnahme', res: 'glukose', now: x(lvl), next: x(lvl + 1) };
      case 'rrn': return { label: 'Proteinsynthese', res: 'protein', now: x(lvl), next: x(lvl + 1) };
      case 'bacteriocin': return { label: 'Schaden der Jägerzellen', now: x(lvl), next: x(lvl + 1) };
      case 'mur': return { label: 'Lebenspunkte der Jägerzellen', now: x(lvl), next: x(lvl + 1) };
      case 'spo0A': return { label: 'Offline-Fortschritt', now: `${PRESTIGE.offlineBaseHours + PRESTIGE.offlinePerSpo0A * lvl} h`, next: `${PRESTIGE.offlineBaseHours + PRESTIGE.offlinePerSpo0A * (lvl + 1)} h` };
      case 'amyE': return { label: 'Amylase ab Start', now: lvl > 0 ? 'ja' : 'nein', next: 'ja' };
      case 'relA': return { label: 'Pfad „Sparsamkeit“', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'paralog': return { label: 'Pfad „Spezial“', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
    }
  }

  function gainAfter(id: DnaBoostId): number {
    return breakdown.raw * DNA_BOOST[id].mult;
  }
  const nextMult = $derived(genomeMultFor(p.genome.toNumber() + gain));
  let confirm = $state(false);

  function doPrestige() {
    const g = prestige(s);
    confirm = false;
    if (g <= 0) return;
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
    Möglich, sobald du <Amt res="biomasse" value={fmtMass(PRESTIGE.minBiomass)} /> Biomasse <b>besitzt</b>. Die DNA richtet sich nach dem Höchststand dieser Generation. Dauer: <b>{fmtTime(s.run.time)}</b>.
  </p>
  <div class="small factors">
    {#each breakdown.factors as f, i}
      <div class="frow" class:dim={i > 0 && f.value <= 1.0001}>
        <span>{i === 0 ? '' : '× '}{f.label}<span class="faint">&nbsp;· {f.detail}</span></span>
        <Amt res="dna" value={i === 0 ? fmt(f.value) : `×${fmt(f.value)}`} icon={i === 0} />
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
  {#if canPrestige(s)}<div class="small muted">Danach: ×{fmt(nextMult)} statt ×{fmt(genomeMult(s))}</div>{/if}
</Membrane>

<h3 class="h">DNA-Ausbeute steigern</h3>
<p class="small muted intro">Investitionen in diese Generation: Sie gehen beim Wechsel verloren, erhöhen aber die DNA, die du mitnimmst.</p>
{#if s.run.enzymes.nuklease || s.run.nucleotides.gt(0)}
  <p class="small intro">Vorrat: <Amt res="nukleotid" value={fmt(s.run.nucleotides)} strong /> Nukleotide <span class="muted num">+{fmt(s.live.nucleotideRate)}/s</span></p>
{/if}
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
        <div class="small eff">Jede Stufe: DNA <Amt res="dna" value="×{fmt(d.mult)}" icon={false} strong />{#if gain > 0}&nbsp;· <Amt res="dna" value={fmt(breakdown.raw, 1)} /> → <Amt res="dna" value={fmt(gainAfter(id), 1)} strong />{/if}</div>

      </div>
    </div>
    {#if !locked}
      <button class="btn violet" disabled={!q.ok} onclick={() => buyDnaBoost(s, id)}>
        {id === 'polymerase' ? 'Bilden' : 'Vorrat anlegen'} · <Amt res={d.res} value={fmt(q.cost)} />
      </button>
    {:else}
      <button class="btn blocked" disabled>
        <span class="need">Nukleasen nötig (ab Welle 3)</span>&nbsp;· dann <Amt res={d.res} value={fmt(q.cost)} />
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
        {#each [geneEffect(g.id, lvl)].filter((x) => x !== null) as ge}
          <div class="small eff">
            {ge.label}:
            {#if ge.res}<Amt res={ge.res} value={ge.now} icon={false} />{:else}<b>{ge.now}</b>{/if}
            {#if !maxed && ge.next}→ {#if ge.res}<Amt res={ge.res} value={ge.next} icon={false} strong />{:else}<b class="gain">{ge.next}</b>{/if}{/if}
          </div>
        {/each}
      </div>
    </div>
    {#if !maxed}
      {@const ge = geneEffect(g.id, lvl)}
      <button class="btn violet" disabled={p.dna.lt(c)} onclick={() => buyGene(s, g.id)}>
        {#if g.max === 1}{ge?.label ?? g.title} <b class="fx">freischalten</b>{:else}<b class="fx">{g.mult !== 1 ? `×${fmt(g.mult)}` : ge?.next ?? ''}</b> {ge?.label ?? g.title}{/if} · <Amt res="dna" value={fmt(c)} />
        {#if g.max > 1}<span class="lvl">Stufe {lvl} → {lvl + 1}</span>{/if}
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
  .eff { line-height: 1.9; }
  .frow.total { border-top: 1px dashed var(--ink-3); padding-top: 6px; font-weight: 600; }
  .intro { margin: -4px 2px 10px; }
  .gain { color: var(--good); }
  .btn { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .fx { color: var(--good); }
  .lvl { font-size: 0.72rem; font-weight: 500; opacity: 0.75; flex-basis: 100%; text-align: left; }
  .gene { display: flex; gap: 10px; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .row { display: flex; gap: 10px; }
  p { line-height: 1.45; }
</style>

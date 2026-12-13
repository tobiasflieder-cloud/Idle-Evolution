<script lang="ts">
  import { store, toast, saveNow } from '../game.svelte';
  import { DNA_BOOST, GENE, ASGARD, ALPHA, WIMPER, MIMI, type DnaBoostId } from '../../core/data';
  import { dnaBoostMult, dnaDamping, geneGenWait, genGateText, dnaBreakdown, prestige, canPrestige, quoteDnaBoost, buyDnaBoost, minBiomassOf, geneCost, buyGene, geneOpen } from '../../core/actions';
  import { genomeMult, genomeMultFor, geneMult, stageOf } from '../../core/tick';
  import Bar from '../components/Bar.svelte';
  import GateButton from '../components/GateButton.svelte';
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
    const lvl = s.run.dnaBoost[id];
    const raw = (breakdown.raw * dnaBoostMult(id, lvl + 1)) / dnaBoostMult(id, lvl);
    return raw * dnaDamping(s, raw);
  }
  // Unter der Schwelle (Feedback 177): Vorschau mit der DNA, die es an der Schwelle gäbe
  const below = $derived(breakdown.below);
  const preview = $derived(breakdown.preview);
  const nextMult = $derived(genomeMultFor(p.genome.toNumber() + (below ? preview : gain)) * geneMult(s, 'isel') * geneMult(s, 'spliceo') * geneMult(s, 'kohesin'));
  const minBio = $derived(minBiomassOf(s));
  const stage = $derived(stageOf(s));
  /** Nächster großer Schritt (prominent): Stufe 1 → Kernhülle, Stufe 2 → Mitochondrium, dann Eukaryot; Stufe 3 → Mimivirus, Zellverbund bald */
  type Goal = { id: 'kernhuelle' | 'mito' | 'eukaryot' | 'zellverbund'; title: string; won: boolean; boss: string | null; gate: { type: 'boss' | 'alpha' | 'mimi' } | null; btn: string; preview: string; soon?: boolean };
  const goal = $derived<Goal | null>(stage >= 3
    ? { id: 'zellverbund', title: 'Zellverbund', soon: true, won: p.mimi, boss: `${MIMI.name} (Welle ${MIMI.wave})`, gate: { type: 'mimi' }, btn: '',
        preview: p.mimi
          ? 'Als Nächstes tun sich Zellen zusammen und teilen sich die Arbeit. Diese Stufe kommt bald. Das Finale des Eukaryoten hast du geschafft; bis dahin kannst du weiter DNA sammeln und den Stammbaum ausbauen.'
          : `Als Nächstes tun sich Zellen zusammen und teilen sich die Arbeit. Diese Stufe kommt bald. Bis dahin: Das ${WIMPER.name} (Welle ${WIMPER.wave}) und das ${MIMI.name} (Welle ${MIMI.wave}) besiegen${p.wimper ? ' (Wimpertierchen ✓)' : ''}.` }
    : stage === 1
    ? { id: 'kernhuelle' as const, title: 'Schritt zum Eukaryoten', won: p.asgard, boss: `${ASGARD.name} (Welle ${ASGARD.wave})`, gate: { type: 'boss' as const }, btn: 'Evolution: Proto-Eukaryot',
        preview: 'Zellkern und raues ER, eine viel größere Zelle ohne Wand, Lipide als neues Baumaterial, der Golgi-Apparat, ein neuer Stammbaum und neue Gegner. DNA und alle Gene bleiben.' }
    : p.genes.mito > 0
    ? { id: 'eukaryot', title: 'Schritt zum Eukaryoten', won: true, boss: null, gate: null, btn: 'Evolution: Eukaryot',
        preview: 'Aktin und Myosin machen die Zelle formbar. Neu: Sauerstoff für die Zellatmung, Globine, Lysosomen, glattes ER, ein dritter Stammbaum und neue Gegner bis zum Mimivirus. DNA, Genomgröße, die Gene und das Mitochondrium bleiben.' }
    : { id: 'mito' as const, title: 'Endosymbiose: Mitochondrium', won: p.alpha, boss: `${ALPHA.name} (Welle ${ALPHA.wave})`, gate: { type: 'alpha' as const }, btn: 'Endosymbiose: Mitochondrium',
        preview: 'Das besiegte Alphaproteobakterium wandert in die Zelle und wird zum Mitochondrium. Wirkt sofort und dauerhaft: Zellatmung mit rund 30 statt 2 ATP pro Glukose, Biomasse ×1,5. Danach ist der Schritt zum Eukaryoten möglich.' });
  const goalCost = $derived(goal && !goal.soon ? geneCost(s, goal.id) : null);
  function goEvolve() {
    // Ziel vorher merken: Nach dem Kauf zeigt `goal` schon auf den nächsten Schritt
    const id = goal?.id;
    if (!id || !buyGene(s, id)) return;
    sfx('milestone');
    saveNow();
    if (id === 'kernhuelle' || id === 'eukaryot') store.evolving = true;
    else store.endosymbiosis = true;
  }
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
    if (s.prestige.generation === 3) setTimeout(() => toast('Neu: Kaufmenge ×5, ×10 und Max (oben rechts in den Listen)', 'info'), 1500);
  }
</script>

<!-- DNA und Nukleotide fest oben, solange man im Tab scrollt (Feedback 98) -->
<div class="pinbar small">
  <span class="pin" style:--c="var(--r-dna)"><Icon id="dna" size={18} /><b class="num">{fmt(p.dna)}</b> DNA</span>
  {#if s.run.enzymes.nuklease || s.run.meta.denovo > 0 || s.run.nucleotides.gt(0)}
    <span class="pin" style:--c="var(--r-nukleotid)"><Icon id="nukleotid" size={18} /><b class="num">{fmt(s.run.nucleotides)}</b> Nukleotide{#if s.live.nucleotideRate > 0}<span class="num muted"> +{fmt(s.live.nucleotideRate, 2)}/s</span>{/if}</span>
  {/if}
</div>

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

{#if goal && goal.soon}
  <div class="goal">
    <Membrane tint="violet">
      <div class="head"><Icon id="eukaryot" size={42} /><div><div class="small muted">Nächste Stufe</div><h2>{goal.title}: bald</h2></div></div>
      <p class="small">{goal.preview}</p>
      <div class="conds small">
        <div class="cond" class:met={goal.won}>{goal.won ? '✓' : '✗'} Sieg über das {goal.boss}</div>
      </div>
      {#if !goal.won && goal.gate}<GateButton gate={goal.gate} />{/if}
    </Membrane>
  </div>
{:else if goal && goalCost}
  <!-- Der große Schritt der Stufe, prominent (Stufe 2, Entscheidung „Kernhülle“) -->
  <div class="goal">
    <Membrane tint="rose" pulse>
      <div class="head"><Icon id={goal.id === 'mito' ? 'mito' : 'eukaryot'} size={42} /><div><div class="small muted">Nächste Evolution</div><h2>{goal.title}</h2></div></div>
      <p class="small">{goal.preview}</p>
      <div class="conds small">
        {#if goal.boss}<div class="cond" class:met={goal.won}>{goal.won ? '✓' : '✗'} Sieg über das {goal.boss}</div>{/if}
        {#if GENE[goal.id].minGen}{@const wait = geneGenWait(s, goal.id)}<div class="cond" class:met={!wait}>{wait ? '✗' : '✓'} {genGateText({ level: GENE[goal.id].minGen ?? 0, stage: 1 })} <span class="muted">(jetzt {p.generation})</span></div>{/if}
        <div class="cond" class:met={p.dna.gte(goalCost)}>{p.dna.gte(goalCost) ? '✓' : '✗'} DNA <span class="num">{fmt(p.dna)} / {fmt(goalCost)}</span></div>
      </div>
      <Bar value={Math.min(1, p.dna.div(goalCost).toNumber())} color="var(--r-dna)" height={6} />
      {#if !goal.won && goal.gate}<GateButton gate={goal.gate} />{/if}
      {#if goal.won && geneOpen(s, goal.id)}
        <button class="btn violet big" disabled={p.dna.lt(goalCost)} onclick={goEvolve}>{goal.btn} · <Amt res="dna" value={fmt(goalCost)} /></button>
      {:else if goal.won && geneGenWait(s, goal.id)}
        <p class="small faint">Erst {geneGenWait(s, goal.id)} möglich.</p>
      {:else if goal.won}
        <p class="small faint">Dafür fehlen noch Gene darunter im Stammbaum.</p>
      {/if}
    </Membrane>
  </div>
{/if}

<!-- Kennzahl-Karten (Feedback 62) -->
<div class="kpis">
  <div class="kpi" style:--c="var(--r-dna)">
    <div class="klabel small"><Icon id="dna" size={18} />DNA</div>
    <div class="kval num">{fmt(p.dna)}</div>
    <div class="krate small num">{gain > 0 ? `+${fmt(gain)} beim Wechsel` : preview > 0 ? `ab der Schwelle ca. +${fmt(preview)}` : 'noch kein Wechsel möglich'}</div>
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
    Möglich, sobald du <Amt res="biomasse" value={fmtMass(minBio)} /> Biomasse <b>besitzt</b>. Die DNA richtet sich nach dem Höchststand dieser Generation. Dauer: <b>{fmtTime(s.run.time)}</b>.
  </p>
  <div class="small factors">
    {#each breakdown.factors as f, i}
      <div class="frow" class:dim={i > 0 && Math.abs(f.value - 1) < 0.0001}>
        <span class="fl">{i === 0 ? '' : '× '}{f.label}<span class="faint">&nbsp;· {f.detail}</span></span>
        <Amt res="dna" value={i === 0 ? fmt(f.value) : `${fmtFactor(f.value)}`} icon={i === 0} />
      </div>
    {/each}
    {#if below}
      <div class="frow total"><span class="fl">Bei {fmtMass(minBio)} wären es ca.</span><Amt res="dna" value={fmt(preview)} strong /></div>
    {:else}
      <div class="frow total"><span>DNA beim Wechsel</span><Amt res="dna" value={fmt(gain)} strong /></div>
    {/if}
  </div>
  {#if canPrestige(s)}
    <button class="btn violet big pbtn gen" onclick={() => (confirm = true)}><span class="pl">Neue Generation</span><span class="pc"><Amt res="dna" value="+{fmt(gain)}" /></span></button>
  {:else}
    <button class="btn blocked big gen" disabled>
      <span class="need nw">Noch <Amt res="biomasse" value={fmtMass(D(minBio).sub(s.run.biomass))} /> bis {fmtMass(minBio)} Biomasse</span>{#if gain > 0 || preview > 0}<span class="pc">dann {below ? 'ca. ' : ''}<Amt res="dna" value="+{fmt(below ? preview : gain)}" /></span>{/if}
    </button>
  {/if}
  <!-- immer da, damit die Karte nicht wächst, sobald der Wechsel möglich ist (Feedback 167) -->
  <div class="small muted nw">{below ? 'Danach (ab Schwelle) etwa' : 'Danach:'} {fmtFactor(nextMult)} statt {fmtFactor(genomeMult(s))}</div>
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
        <!-- feste Zeilen statt Umbruch je nach Zahlenlänge (Feedback 167) -->
        <div class="small eff nw">Jede Stufe <Amt res="dna" value="+{Math.round(d.add * 100)} %" icon={false} strong />, jetzt {fmtFactor(dnaBoostMult(id, lvl))}</div>
        <div class="small eff">Beim Wechsel: {#if gain > 0}<Amt res="dna" value={fmt(gain, 1)} /> → <Amt res="dna" value={fmt(Math.floor(gainAfter(id)), 1)} strong />{:else}<span class="faint">noch keine DNA</span>{/if}</div>
        <!-- Vorrat direkt auf der Karte (Feedback 98) -->
        {#if d.res === 'nukleotid'}
          <div class="small eff">Vorrat: <Amt res="nukleotid" value={fmt(s.run.nucleotides)} /> <span class="num muted">{s.live.nucleotideRate > 0 ? `(+${fmt(s.live.nucleotideRate, 2)}/s)` : ''}</span></div>
          {#if !locked}<div class="small eff">{#if !q.ok}noch <Amt res="nukleotid" value={fmt(q.cost.sub(s.run.nucleotides).max(0))} />{:else}<span class="ok">✓ reicht</span>{/if}</div>{/if}
        {:else}
          <div class="small eff">Vorrat: <Amt res="protein" value={fmt(s.run.proteins)} /></div>
          <div class="small eff">{#if !q.ok}noch <Amt res="protein" value={fmt(q.cost.sub(s.run.proteins).max(0))} />{:else}<span class="ok">✓ reicht</span>{/if}</div>
        {/if}

      </div>
    </div>
    {#if !locked}
      <button class="btn violet" disabled={!q.ok} onclick={() => buyDnaBoost(s, id) && sfx('buy')}>
        {id === 'polymerase' ? 'Bilden' : 'Vorrat anlegen'} · <Amt res={d.res} value={fmt(q.cost)} />
      </button>
    {:else}
      <button class="btn blocked" disabled>
        <span class="need">Nukleasen nötig (ab Welle 3)</span><span class="pc">dann <Amt res={d.res} value={fmt(q.cost)} /></span>
      </button>
    {/if}
  </Membrane>
{/each}

<h3 class="h">Gene: Stammbaum</h3>
<p class="small muted intro">Gene kaufst du mit DNA; sie bleiben für immer. Ein Gen wird erst erwerbbar, wenn die Gene darunter erworben sind. Manche Gene brauchen zwei Äste (Kreuzung). {stage === 1 ? 'Ganz oben wartet die Kernhülle.' : stage === 2 ? 'Der Proto-Eukaryot hat einen eigenen Baum; ganz oben warten das Mitochondrium und der Schritt zum Eukaryoten. Der alte Baum wirkt weiter.' : 'Der Eukaryot hat einen dritten Baum, Wurzel Aktomyosin; ganz oben wartet der Zellverbund (bald). Die alten Bäume wirken weiter.'}</p>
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
  /* eine feste Zeile (Feedback 167) */
  /* Abstand zur festen Leiste wie in den anderen Reitern (Feedback 177) */
  .pinbar { position: sticky; top: -12px; z-index: 8; display: flex; gap: 14px; flex-wrap: nowrap; white-space: nowrap; overflow: hidden; margin: -12px -16px 14px; padding: 7px 16px; background: var(--paper); border-bottom: 1px solid var(--line-soft); }
  .pin { display: inline-flex; align-items: center; gap: 4px; color: var(--c); flex: none; }
  .pin b { font-size: 1.05rem; }
  .goal { margin-top: 10px; }
  .goal h2 { margin: 0; }
  .conds { display: grid; gap: 3px; margin: 6px 0; }
  .cond { color: var(--bad); }
  .cond.met { color: var(--good); }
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
  .krate { color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .krate.pos { color: var(--good); font-weight: 600; }
  .h { margin: 16px 2px 10px; }
  .big { width: 100%; }
  /* gleiche Höhe vor und nach der Schwelle (Feedback 167/177) */
  .gen { min-height: 70px; }
  .factors { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; margin: 8px 0 12px; }
  .frow { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
  .frow.dim { opacity: 0.55; }
  /* eine feste Zeile je Faktor (Feedback 167): Erläuterung wird notfalls gekürzt statt umzubrechen */
  .fl { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .frow > :global(.amt) { flex: none; }
  .eff { line-height: 1.9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ok { color: var(--good); font-weight: 600; }
  .frow.total { border-top: 1px dashed var(--ink-3); padding-top: 6px; font-weight: 600; }
  .intro { margin: -4px 2px 10px; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
  .btn.blocked { flex-wrap: wrap; }
  .nw { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gene { display: flex; gap: 10px; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .row { display: flex; gap: 10px; }
  p { line-height: 1.45; }
</style>

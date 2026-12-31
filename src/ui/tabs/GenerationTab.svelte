<script lang="ts">
  import { store, toast, saveNow, jumpTo } from '../game.svelte';
  import { DNA_BOOST, GENE, GENES, ASGARD, ALPHA, MIMI, MYXO, CAVEATUM, type DnaBoostId } from '../../core/data';
  import { dnaBoostMult, dnaBoostStep, dnaBoosts, dnaBoostStock, geneGenWait, genGateText, dnaBreakdown, prestige, canPrestige, quoteDnaBoost, buyDnaBoost, minBiomassOf, geneCost, buyGene, geneOpen, dnaGainIn, geneMissingParents, gateMissing, combatUnlocked, runRealTime, dnaNextCycle, dnaGoalBar } from '../../core/actions';
  import { cycleStatus, cycleDnaMult, cycleDnaStep } from '../../core/cycles';
  import { genomeMult, genomeMultAt, stageOf, waveOf } from '../../core/tick';
  import Bar from '../components/Bar.svelte';
  import GateButton from '../components/GateButton.svelte';
  import { D, fmt, fmtMass, fmtTime, fmtClock, fmtFactor } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Vesicle from '../components/Vesicle.svelte';
  import Amt from '../components/Amt.svelte';
  import GenomeStrand from '../components/GenomeStrand.svelte';
  import { genomeSection, sectionOf } from '../../core/genome';
  import SymbiontList from '../components/SymbiontList.svelte';
  import DnaBuy from '../components/DnaBuy.svelte';
  import SeedLine from '../components/SeedLine.svelte';
  import { wechselText, wechselWort } from '../wechsel';
  import { sfx } from '../sound';

  const s = $derived(store.s);
  /** „beim Wechsel“, im Zellverbund „beim Keimen“ */
  const bw = $derived(wechselWort(stageOf(s)));
  const p = $derived(s.prestige);
  const breakdown = $derived(dnaBreakdown(s));
  const gain = $derived(breakdown.total);
  const boosts = $derived(dnaBoosts(s));
  /** Symbol und Knopftext je DNA-Investition (Punkt 265) */
  const BOOST_UI: Record<DnaBoostId, { icon: string; verb: string; rate: () => number }> = {
    polymerase: { icon: 'enzym', verb: 'Bilden', rate: () => 0 },
    replikation: { icon: 'nukleotid', verb: 'Vorrat anlegen', rate: () => s.live.nucleotideRate },
    membran: { icon: 'lipid', verb: 'Membran bauen', rate: () => s.live.lipidRate },
    reparatur: { icon: 'dna', verb: 'Reparieren', rate: () => s.live.enzymeRate },
  };
  function gainAfter(id: DnaBoostId): number {
    const lvl = s.run.dnaBoost[id];
    return (breakdown.raw * dnaBoostMult(id, lvl + 1)) / dnaBoostMult(id, lvl);
  }
  // Unter der Schwelle (Feedback 177): Vorschau mit der DNA, die es an der Schwelle gäbe
  const below = $derived(breakdown.below);
  const preview = $derived(breakdown.preview);
  const nextMult = $derived(genomeMultAt(s, p.genome.toNumber() + (below ? preview : gain)));
  const newSections = $derived(sectionOf(p.genome.toNumber() + (below ? preview : gain)) - genomeSection(s));
  const minBio = $derived(minBiomassOf(s));
  const stage = $derived(stageOf(s));
  /** Nächster großer Schritt (prominent): Stufe 1 → Kernhülle, Stufe 2 → Mitochondrium, dann Eukaryot; Stufe 3 → Zellverbund, Stufe 4 → D. caveatum, danach der Schwarm (bald) */
  type Goal = { id: 'kernhuelle' | 'mito' | 'eukaryot' | 'csaA'; title: string; won: boolean; boss: string | null; gate: { type: 'boss' | 'alpha' | 'mimi' | 'caveatum' } | null; btn: string; preview: string; soon?: boolean };
  const goal = $derived<Goal | null>(stage >= 4
    ? { id: 'csaA', title: 'Schwarm', soon: true, won: p.caveatum, boss: `${CAVEATUM.name} (Welle ${CAVEATUM.wave})`, gate: { type: 'caveatum' }, btn: '',
        preview: p.caveatum
          ? 'Dein Verbund hat seinen gefährlichsten Verwandten besiegt. Als Nächstes ziehen viele Verbünde gemeinsam los. Diese Stufe kommt bald; bis dahin kannst du neue Lebensräume erreichen und den Stammbaum ausbauen.'
          : `Wer ${CAVEATUM.name} besiegt, ist reif für den Schwarm: viele Verbünde, die gemeinsam ziehen. Diese Stufe kommt später. Auf dem Weg dorthin wartet in Welle ${MYXO.wave} der ${MYXO.name}${p.myxo ? ' (✓ besiegt)' : ''}.` }
    : stage === 3
    ? { id: 'csaA', title: 'Schritt zum Zellverbund', won: p.mimi, boss: `das ${MIMI.name} (Welle ${MIMI.wave})`, gate: { type: 'mimi' }, btn: 'Evolution: Zellverbund',
        preview: 'Mit dem Gen csaA haften Amöben aneinander und teilen sich die Arbeit. Neu: sechs Zelltypen, der Botenstoff cAMP, Reichweite mit Lebensräumen, Fruchtkörper, ein vierter Stammbaum und neue Gegner. DNA, Genomgröße, alle Gene, das Mitochondrium und die Endosymbionten bleiben.' }
    : stage === 1
    ? { id: 'kernhuelle' as const, title: 'Schritt zum Proto-Eukaryoten', won: p.asgard, boss: `das ${ASGARD.name} (Welle ${ASGARD.wave})`, gate: { type: 'boss' as const }, btn: 'Evolution: Proto-Eukaryot',
        preview: 'Zellkern und raues ER, eine viel größere Zelle ohne Wand, Lipide als neues Baumaterial, der Golgi-Apparat, ein neuer Stammbaum und neue Gegner. DNA und alle Gene bleiben.' }
    : p.genes.mito > 0
    ? { id: 'eukaryot', title: 'Schritt zum Eukaryoten', won: true, boss: null, gate: null, btn: 'Evolution: Eukaryot',
        preview: 'Aktin und Myosin machen die Zelle formbar. Neu: Globine für mehr ATP aus der Zellatmung, die Sauerstoffkatastrophe, Lysosomen, glattes ER, ein dritter Stammbaum und neue Gegner bis zum Mimivirus. DNA, Genomgröße, die Gene und das Mitochondrium bleiben.' }
    : { id: 'mito' as const, title: 'Endosymbiose: Mitochondrium', won: p.alpha, boss: `das ${ALPHA.name} (Welle ${ALPHA.wave})`, gate: { type: 'alpha' as const }, btn: 'Endosymbiose: Mitochondrium',
        preview: 'Das besiegte Alphaproteobakterium wandert in die Zelle und wird zum Mitochondrium. Wirkt sofort und dauerhaft: Zellatmung mit rund 30 statt 2 ATP pro Glukose, Biomasse ×1,5. Danach ist der Schritt zum Eukaryoten möglich.' });
  const goalCost = $derived(goal && !goal.soon ? geneCost(s, goal.id) : null);
  /** Punkt 216: zweiteiliger DNA-Balken (Vorrat + DNA aus dem Wechsel jetzt, gedeckelt) */
  const goalBar = $derived(goalCost ? dnaGoalBar(s, goalCost) : null);
  function goEvolve(): boolean {
    // Ziel vorher merken: Nach dem Kauf zeigt `goal` schon auf den nächsten Schritt
    const id = goal?.id;
    if (!id || !buyGene(s, id)) return false;
    sfx('milestone');
    saveNow();
    if (id === 'kernhuelle' || id === 'eukaryot' || id === 'csaA') store.evolving = true;
    else store.endosymbiosis = true;
    return true;
  }
  let showFactors = $state(false);
  let confirm = $state(false);

  // ---------- Feedback 180: Zeitleiste, Hochrechnung, nächste Ziele ----------
  const STAGES = [{ name: 'Prokaryot' }, { name: 'Proto-Euk.' }, { name: 'Eukaryot' }, { name: 'Verbund' }, { name: 'Schwarm' }];
  /** Fortschritt in der Stufe: halb Endboss (Welle), halb DNA für den nächsten Schritt */
  const stageProgress = $derived.by(() => {
    // Stufe 4: wie Stufe 3 nur der Weg zum Finale (Dictyostelium caveatum)
    if (stage >= 4) return p.caveatum ? 1 : Math.min(1, s.run.highestWave / CAVEATUM.wave);
    const bossWave = stage === 1 ? ASGARD.wave : stage === 2 ? ALPHA.wave : MIMI.wave;
    const bossPart = (stage === 1 ? p.asgard : stage === 2 ? p.alpha : p.mimi) ? 1 : Math.min(1, s.run.highestWave / bossWave);
    if (!goalCost) return bossPart;
    return 0.5 * bossPart + 0.5 * Math.min(1, p.dna.div(goalCost).toNumber());
  });
  /** Timer (v0.39.0): echte Laufzeit der Generation inklusive Offline-Zeit, jede Sekunde neu */
  let now = $state(Date.now());
  $effect(() => {
    const id = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(id);
  });
  const genTime = $derived(runRealTime(s, now));
  const awayTime = $derived(s.run.away ?? 0);
  const inHour = $derived(dnaGainIn(s, 3600));
  // Punkt 194: Replikationszyklen (Zeit läuft im Spiel, `now` sorgt für die sekündliche Anzeige)
  const cyc = $derived.by(() => { void now; return cycleStatus(s); });
  const cycDna = $derived(dnaNextCycle(s));
  type GoalItem = { key: string; name: string; value: string; ok: boolean; wait: boolean; go: () => void; below?: boolean };
  const goals = $derived.by((): GoalItem[] => {
    const toTree = () => { store.evoTab = 'stammbaum'; };
    const out: GoalItem[] = [];
    const cand = GENES.filter((g) => (g.stage ?? 1) <= stage && !g.soon && (p.genes[g.id] ?? 0) < g.max && geneMissingParents(s, g.id).length === 0 && g.id !== goal?.id);
    const open = cand.filter((g) => geneOpen(s, g.id)).sort((a, b) => geneCost(s, a.id).cmp(geneCost(s, b.id)));
    for (const g of open.slice(0, 3)) {
      const c = geneCost(s, g.id);
      out.push({ key: g.id, name: g.name, value: `${fmt(c)} DNA`, ok: p.dna.gte(c), wait: false, go: toTree });
    }
    for (const g of cand.filter((g) => !geneOpen(s, g.id)).slice(0, 4 - out.length)) {
      const wait = geneGenWait(s, g.id) ?? gateMissing(s, g.gate);
      if (wait) out.push({ key: g.id, name: g.name, value: wait.replace(/^Erst /, ''), ok: false, wait: true, go: toTree, below: true });
    }
    if (combatUnlocked(s)) {
      const n = (Math.floor(s.run.highestWave / 5) + 1) * 5;
      out.push({ key: 'boss', name: `Boss: ${waveOf(s, n).name}`, value: `Welle ${n}`, ok: false, wait: true, go: () => jumpTo('kampf', 'wave') });
    }
    return out;
  });

  function doPrestige() {
    const g = prestige(s);
    confirm = false;
    if (g <= 0) return;
    sfx('prestige');
    saveNow();
    // Direkt zum Stammbaum, damit die neue DNA gleich ausgegeben werden kann (Feedback 63)
    store.showTree = true;
    store.evoTab = 'stammbaum';
    toast(stage >= 4 ? `Sporen gekeimt, Generation ${s.prestige.generation}: +${fmt(g)} kbp DNA` : `Generation ${s.prestige.generation}: +${fmt(g)} kbp DNA`, 'good');
    if (s.prestige.generation === 3) setTimeout(() => toast('Neu: Kaufmenge ×5, ×10 und Max (oben rechts in den Listen)', 'info'), 1500);
  }
</script>

<!-- Feedback 180: Zeitleiste der Stufen, aktuelle Stufe mit Fortschritt -->
<ol class="timeline" aria-label="Stufen der Evolution">
  {#each STAGES as st, i (st.name)}
    {@const done = i + 1 < stage}
    {@const cur = i + 1 === stage}
    <li class:done class:cur>
      <span class="tbar"><span style:width="{done ? 100 : cur ? Math.round(stageProgress * 100) : 0}%"></span></span>
      <span class="tl">{st.name}</span>
    </li>
  {/each}
</ol>

<!-- Laufende Generation: DNA beim Wechsel als Vorschau, Hochrechnung, Knopf (Feedback 177, 180) -->
<Membrane tint="violet" pulse>
  <!-- Timer (v0.39.0): ganze Laufzeit der Generation, auch offline (ohne die Offline-Obergrenze) -->
  <div class="timer">
    <span class="small muted">Generation {p.generation} · läuft seit</span>
    <b class="clock num" aria-label="Laufzeit der Generation">⏱ {fmtClock(genTime)}</b>
  </div>
  <div class="tiny muted nw">{awayTime >= 60 ? `davon offline ${fmtTime(awayTime)}` : 'davon offline: noch nichts'}</div>
  <div class="dnarow">
    <span>DNA {bw}</span>
    <b class="bigdna num">{below ? (preview > 0 ? `≈ ${fmt(preview)}` : '–') : fmt(gain)}</b>
  </div>
  <Bar value={below ? Math.min(1, s.run.maxBiomass.div(minBio).toNumber()) : 1} color="var(--r-dna)" height={7} />
  <div class="small muted nw">{below ? `Ab ${fmtMass(minBio)} Biomasse; Höchststand ${fmtMass(s.run.maxBiomass)}` : 'Schwelle erreicht'}</div>
  <div class="small nw hour">{inHour > 0 ? `In 1 Stunde wären es etwa ${fmt(inHour)} DNA.` : 'In 1 Stunde: noch unter der Schwelle.'}</div>
  <!-- Punkt 194: Replikationszyklen. Feste Zeilen, damit die Karte nicht springt (Feedback 167) -->
  <div class="cyc" data-focus="cycles">
    <div class="cyhead nw"><b>{cyc.done > 0 ? `Replikationszyklus ${cyc.done} abgeschlossen` : 'Noch kein Replikationszyklus'}</b></div>
    <p class="small muted cytxt">Zyklus {cyc.done + 1} bei {fmtMass(cyc.need.bio)}{cyc.need.nuc.gt(0) ? `, ${fmt(cyc.need.nuc)} Nukleotiden` : ''} und {cyc.wait > 0 ? `frühestens in ${fmtTime(cyc.wait)}` : 'sobald der Rest erfüllt ist'}.</p>
    <div class="cyrows small">
      <span class="cyl">Biomasse</span><Bar value={cyc.bio} color="var(--r-biomasse)" height={7} /><span class="cyv num" class:ok={cyc.bio >= 1}>{cyc.bio >= 1 ? '✓' : `${Math.floor(cyc.bio * 100)} %`}</span>
      <span class="cyl">Zeit</span><Bar value={cyc.time} color="var(--ochre)" height={7} /><span class="cyv num" class:ok={cyc.time >= 1}>{cyc.time >= 1 ? '✓' : fmtTime(cyc.wait)}</span>
      <span class="cyl">Nukleotide</span><Bar value={cyc.nuc} color="var(--r-nukleotid)" height={7} /><span class="cyv num" class:ok={cyc.nuc >= 1}>{cyc.need.nuc.lte(0) ? 'keine nötig' : cyc.nuc >= 1 ? '✓' : `${Math.floor(cyc.nuc * 100)} %`}</span>
    </div>
    <div class="small nw cynext">DNA {fmtFactor(cycleDnaMult(cyc.done))} · nächster Zyklus +{Math.round(cycleDnaStep(cyc.done) * 100)} %{cycDna.now > 0 ? `: ${cycDna.now >= 1e15 ? '' : `${fmt(cycDna.now)} → `}${fmt(cycDna.next)}` : ''}</div>
  </div>
  {#if stage >= 4}<SeedLine />{/if}
  {#if canPrestige(s)}
    <button class="btn violet big pbtn gen" onclick={() => (confirm = true)}><span class="pl">{stage >= 4 ? 'Sporen keimen lassen' : 'Neue Generation beginnen'}</span><span class="pc"><Amt res="dna" value="+{fmt(gain)}" /></span></button>
  {:else}
    <button class="btn blocked big gen" disabled>
      <span class="need nw">Noch <Amt res="biomasse" value={fmtMass(D(minBio).sub(s.run.biomass))} /> bis {fmtMass(minBio)} Biomasse</span>{#if gain > 0 || preview > 0}<span class="pc">dann {below ? 'ca. ' : ''}<Amt res="dna" value="+{fmt(below ? preview : gain)}" /></span>{/if}
    </button>
  {/if}
</Membrane>

<GenomeStrand gain={below ? preview : gain} />

{#if stage >= 3}
  <SymbiontList />
  <button class="btn ghost small welcome" onclick={() => (store.eukWelcome = true)}>{stage >= 4 ? 'Was ist neu im Zellverbund?' : 'Was ist neu als Eukaryot?'} ›</button>
{/if}
{#if goal && goal.soon}
  <div class="goal">
    <Membrane tint="violet">
      <div class="head"><Icon id="verbund" size={42} /><div><div class="small muted">Nächste Stufe</div><h2>{goal.title}: bald</h2></div></div>
      <p class="small">{goal.preview}</p>
      {#if goal.boss}
      <div class="conds small">
        <div class="cond" class:met={goal.won}>{goal.won ? '✓' : '✗'} Sieg über {goal.boss}</div>
      </div>
      {/if}
      {#if !goal.won && goal.gate}<GateButton gate={goal.gate} />{/if}
    </Membrane>
  </div>
{:else if goal && goalCost}
  <!-- Der große Schritt der Stufe, prominent (Stufe 2, Entscheidung „Kernhülle“) -->
  <div class="goal">
    <Membrane tint="rose" pulse>
      <div class="head"><Icon id={goal.id === 'mito' ? 'mito' : goal.id === 'csaA' ? 'verbund' : 'eukaryot'} size={42} /><div><div class="small muted">Nächste Evolution</div><h2>{goal.title}</h2></div></div>
      <p class="small">{goal.preview}</p>
      <div class="conds small">
        {#if goal.boss}<div class="cond" class:met={goal.won}>{goal.won ? '✓' : '✗'} Sieg über {goal.boss}</div>{/if}
        {#if GENE[goal.id].minGen}{@const wait = geneGenWait(s, goal.id)}<div class="cond" class:met={!wait}>{wait ? '✗' : '✓'} {genGateText({ level: GENE[goal.id].minGen ?? 0, stage: 1 })} <span class="muted">(jetzt {p.generation})</span></div>{/if}
        <!-- Punkt 212: nur die fehlende Menge; Punkt 216: dazu, was der Wechsel jetzt brächte -->
        <div class="cond num" class:met={goalBar?.met}>{goalBar?.text}</div>
      </div>
      <Bar value={goalBar?.have ?? 0} extra={goalBar?.extra ?? 0} color="var(--r-dna)" height={7} />
      {#if !goal.won && goal.gate}<GateButton gate={goal.gate} />{/if}
      {#if goal.won && geneOpen(s, goal.id)}
        <DnaBuy id="evo:{goal.id}" cost={goalCost} cls="btn violet big" disabled={p.dna.lt(goalCost)} onbuy={goEvolve}>{goal.btn} · <Amt res="dna" value={fmt(goalCost)} /></DnaBuy>
      {:else if goal.won && geneGenWait(s, goal.id)}
        <p class="small faint">Erst {geneGenWait(s, goal.id)} möglich.</p>
      {:else if goal.won}
        <p class="small faint">Dafür fehlen noch Gene darunter im Stammbaum.</p>
      {/if}
    </Membrane>
  </div>
{/if}

<!-- Nächste Ziele (Feedback 180) -->
{#if goals.length > 0}
  <h3 class="h">Nächste Ziele</h3>
  <div class="goals">
    {#each goals as g (g.key)}
      <!-- Feedback 182: passt immer in die Breite. Name gekürzt, Preis in fester Spalte, lange Bedingungen als zweite Zeile -->
      <button class="gitem" class:below={g.below} onclick={g.go}>
        <span class="gname">{g.name}</span>
        {#if g.below}<span class="gwhy small">{g.value}</span>
        {:else}<span class="gval num" class:ok={g.ok} class:faint={g.wait}>{g.value}</span>{/if}
      </button>
    {/each}
  </div>
{/if}

<!-- Kennzahl-Karten (Feedback 62) -->
<div class="kpis">
  <div class="kpi" style:--c="var(--r-dna)">
    <div class="klabel small"><Icon id="dna" size={18} />DNA</div>
    <div class="kval num">{fmt(p.dna)}</div>
    <div class="krate small num">{gain > 0 ? `+${fmt(gain)} ${bw}` : preview > 0 ? `ab der Schwelle ca. +${fmt(preview)}` : 'noch kein Wechsel möglich'}</div>
  </div>
  {#if s.run.enzymes.nuklease || s.run.meta.denovo > 0 || s.run.nucleotides.gt(0)}
    <div class="kpi" style:--c="var(--r-nukleotid)">
      <div class="klabel small"><Icon id="nukleotid" size={18} />Nukleotide</div>
      <div class="kval num">{fmt(s.run.nucleotides)}</div>
      <div class="krate small num" class:pos={s.live.nucleotideRate > 0}>{s.live.nucleotideRate > 0 ? `+${fmt(s.live.nucleotideRate, 2)}/s` : '±0/s · Nukleasen oder De novo nötig'}</div>
    </div>
  {/if}
</div>

<h3 class="h">Woraus sich die DNA ergibt</h3>
<Membrane>
  <p class="small muted">
    {#if stage >= 4}Die Sporen keimen, eine neue Generation beginnt. <b>Alles wird zurückgesetzt außer der DNA</b> und dem, was der beste Fruchtkörper mitgibt.{:else}Die Zelle teilt sich, eine neue Generation beginnt. <b>Alles wird zurückgesetzt außer der DNA.</b>{/if}
    Möglich, sobald du <Amt res="biomasse" value={fmtMass(minBio)} /> Biomasse <b>besitzt</b>. Die DNA richtet sich nach dem Höchststand dieser Generation und den abgeschlossenen Replikationszyklen. Dauer: <b>{fmtTime(s.run.time)}</b>.
  </p>
  <div class="small factors">
    <!-- Punkt 304: nur Biomasse und gesamter Multiplikator, die einzelnen Faktoren klappen auf -->
    {#snippet row(f: (typeof breakdown.factors)[number], first: boolean)}
      <div class="frow" class:dim={!first && Math.abs(f.value - 1) < 0.0001}>
        <span class="fl">{first ? '' : '× '}{f.label}<span class="faint">&nbsp;· {f.detail}</span></span>
        <Amt res="dna" value={first ? fmt(f.value) : `${fmtFactor(f.value)}`} icon={first} />
      </div>
    {/snippet}
    {@render row(breakdown.factors[0], true)}
    <button class="frow all" aria-expanded={showFactors} onclick={() => (showFactors = !showFactors)}>
      <span class="fl">× <b>Alle Boni</b><span class="faint">&nbsp;· {breakdown.factors.length - 1} Faktoren {showFactors ? '▴' : '▾'}</span></span>
      <Amt res="dna" value={fmtFactor(breakdown.mult)} icon={false} strong />
    </button>
    {#if showFactors}
      <div class="sub">{#each breakdown.factors.slice(1) as f (f.id)}{@render row(f, false)}{/each}</div>
    {/if}
    {#if below}
      <div class="frow total"><span class="fl">Bei {fmtMass(minBio)} wären es ca.</span><Amt res="dna" value={fmt(preview)} strong /></div>
    {:else}
      <div class="frow total"><span>DNA {bw}</span><Amt res="dna" value={fmt(gain)} strong /></div>
    {/if}
  </div>
  <!-- immer da, damit die Karte nicht wächst, sobald der Wechsel möglich ist (Feedback 167) -->
  <div class="small muted nw">{below ? 'Danach (ab Schwelle) etwa' : 'Danach:'} {fmtFactor(nextMult)} statt {fmtFactor(genomeMult(s))} auf alles</div>
  <div class="small muted nw">Genom-Strang: {newSections > 0 ? `+${newSections} ${newSections === 1 ? 'Abschnitt' : 'Abschnitte'}` : 'noch kein neuer Abschnitt'}</div>
</Membrane>

<h3 class="h">DNA-Ausbeute steigern</h3>
<p class="small muted intro">Investitionen in diese Generation: Sie gehen {bw} verloren, erhöhen aber die DNA, die du mitnimmst.</p>
{#each boosts as id (id)}
  {@const d = DNA_BOOST[id]}
  {@const lvl = s.run.dnaBoost[id]}
  {@const q = quoteDnaBoost(s, id)}
  {@const locked = id === 'replikation' && !s.run.enzymes.nuklease && s.run.nucleotides.lte(0)}
  <Membrane tint={lvl > 0 ? 'violet' : 'paper'} dim={locked}>
    <div class="gene">
      <Icon id={BOOST_UI[id].icon} size={34} />
      <div class="grow">
        <h3>{d.name} <span class="small muted">· Stufe {lvl}</span></h3>
        <div class="small muted">{wechselText(stage, d.info)}</div>
        <!-- feste Zeilen statt Umbruch je nach Zahlenlänge (Feedback 167) -->
        <div class="small eff nw">Nächste Stufe <Amt res="dna" value="+{fmt(dnaBoostStep(id, lvl) * 100, 1)} %" icon={false} strong />, jetzt {fmtFactor(dnaBoostMult(id, lvl))}</div>
        <div class="small eff">{stage >= 4 ? 'Beim Keimen' : 'Beim Wechsel'}: {#if gain > 0}<Amt res="dna" value={fmt(gain, 1)} /> → <Amt res="dna" value={fmt(Math.floor(gainAfter(id)), 1)} strong />{:else}<span class="faint">noch keine DNA</span>{/if}</div>
        <!-- Vorrat direkt auf der Karte (Feedback 98) -->
        <div class="small eff">Vorrat: <Amt res={d.res} value={fmt(dnaBoostStock(s, id))} /> <span class="num muted">{BOOST_UI[id].rate() > 0 ? `(+${fmt(BOOST_UI[id].rate(), 2)}/s)` : ''}</span></div>
        {#if !locked}<div class="small eff">{#if !q.ok}noch <Amt res={d.res} value={fmt(q.cost.sub(dnaBoostStock(s, id)).max(0))} />{:else}<span class="ok">✓ reicht</span>{/if}</div>{/if}
      </div>
    </div>
    {#if !locked}
      <button class="btn violet" disabled={!q.ok} onclick={() => buyDnaBoost(s, id) && sfx('buy')}>
        {BOOST_UI[id].verb} · <Amt res={d.res} value={fmt(q.cost)} />
      </button>
    {:else}
      <button class="btn blocked" disabled>
        <span class="need">Nukleasen nötig (ab Welle 3)</span><span class="pc">dann <Amt res={d.res} value={fmt(q.cost)} /></span>
      </button>
    {/if}
  </Membrane>
{/each}

{#if confirm}
  <Vesicle onclose={() => (confirm = false)}>
    <h2>{stage >= 4 ? 'Sporen keimen lassen?' : 'Neue Generation?'}</h2>
    <p>Du erhältst <Amt res="dna" value={fmt(gain)} strong />. Biomasse, Strukturen, Enzyme{stage >= 4 ? ' und Proteine' : ', Proteine und Jägerzellen'} gehen verloren{stage >= 4 ? ', ebenso die Zellen des Verbunds, cAMP und Reichweite' : ''}.</p>
    {#if stage >= 4}<SeedLine />{/if}
    <div class="row">
      <button class="btn violet" onclick={doPrestige}>{stage >= 4 ? 'Ja, keimen' : 'Ja, teilen'}</button>
      <button class="btn ghost" onclick={() => (confirm = false)}>Abbrechen</button>
    </div>
  </Vesicle>
{/if}

<style>
  .welcome { width: 100%; margin: 0 0 12px; }
  .head { display: flex; gap: 12px; align-items: center; }
  /* eine feste Zeile (Feedback 167) */
  /* Abstand zur festen Leiste wie in den anderen Reitern (Feedback 177) */
  .timeline { list-style: none; padding: 0; margin: 2px 0 10px; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; }
  .timeline li { display: flex; flex-direction: column; gap: 4px; align-items: center; min-width: 0; font-size: 0.72rem; color: var(--ink-3); }
  .tbar { display: block; width: 100%; height: 6px; border-radius: 99px; background: var(--line-soft); overflow: hidden; }
  .tbar span { display: block; height: 100%; background: var(--ochre); border-radius: 99px; }
  .timeline li.done .tbar span { background: var(--good); }
  .timeline li.done { color: var(--good); }
  .timeline li.cur { color: var(--ochre); font-weight: 700; }
  .tl { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .dnarow { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 4px 0 6px; }
  .bigdna { font-family: var(--serif); font-size: 1.9rem; color: var(--ink); white-space: nowrap; }
  .hour { margin: 6px 0 10px; color: var(--ink-2); }
  .cyc { margin: 0 0 12px; padding: 8px 0 0; border-top: 1px dashed var(--line-soft); }
  .cyhead { min-width: 0; }
  /* zwei feste Zeilen, auch wenn der Satz kürzer ist */
  .cytxt { margin: 2px 0 6px; min-height: 2.9em; line-height: 1.45; }
  .cyrows { display: grid; grid-template-columns: 5.6em minmax(0, 1fr) 6.2em; align-items: center; gap: 5px 8px; }
  .cyl { color: var(--ink-2); white-space: nowrap; }
  .cyv { text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ink-2); }
  .cyv.ok { color: var(--good); font-weight: 600; }
  .cynext { margin-top: 6px; color: var(--ink-2); }
  .timer { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; min-width: 0; }
  .clock { font-size: 1.05rem; color: var(--ink); white-space: nowrap; }
  .tiny { font-size: 0.75rem; }
  .goals { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .gitem { display: grid; grid-template-columns: minmax(0, 1fr) 7.2em; align-items: center; gap: 2px 10px; min-height: 44px; min-width: 0; width: 100%; padding: 6px 12px; text-align: left;
    border: 1.3px solid var(--line-soft); border-radius: 12px; background: var(--paper-2); color: var(--ink); }
  .gitem.below { grid-template-columns: minmax(0, 1fr); }
  .gname { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .gwhy { color: var(--ink-3); min-width: 0; overflow-wrap: anywhere; line-height: 1.25; }
  .gval { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; color: var(--ink); font-weight: 600; }
  .gval.faint { color: var(--ink-3); font-weight: 500; }
  .gval.ok::after { content: ' ✓'; color: var(--good); }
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
  .klabel { display: flex; align-items: center; gap: 4px; color: var(--ink-2); font-weight: 600; }
  .kval { font-family: var(--serif); font-size: 1.7rem; font-weight: 700; color: var(--ink); line-height: 1.15; }
  .krate { color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .krate.pos { color: var(--good); font-weight: 600; }
  .h { margin: 16px 2px 10px; }
  .big { width: 100%; }
  /* gleiche Höhe vor und nach der Schwelle (Feedback 167/177) */
  .gen { min-height: 70px; }
  .factors { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; margin: 8px 0 12px; }
  .frow { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
  .frow.all { width: 100%; min-height: 40px; padding: 0; background: none; border: none; color: var(--ink); font: inherit; text-align: left; }
  .sub { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; padding-left: 9px; border-left: 2px solid var(--line-soft); }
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

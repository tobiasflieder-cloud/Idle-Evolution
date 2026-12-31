<script lang="ts">
  // Gene als Stammbaum (Feedback 56): unten die Wurzel „Erste Zelle“, die Äste verzweigen nach oben.
  // Ein Gen ist erst erwerbbar, wenn seine Eltern erworben sind; Kreuzungen brauchen zwei Äste.
  // Stufe 2 hat einen eigenen Baum (Wurzel „Kernhülle“), Stufe 3 (Wurzel „Aktomyosin“) und Stufe 4 (Wurzel csaA) ebenso; die alten bleiben über den Umschalter einsehbar.
  import { wechselText } from '../wechsel';
  import { store } from '../game.svelte';
  import { GENE, MATERNAL_PER, PARTS, branchesOf, PRESTIGE, ALPHA, MIMI, genesOf, type GeneId, type BranchId, type Stage } from '../../core/data';
  import { geneCost, buyGene, geneMissingParents, groelNow, geneOpen, gateMissing, stageGeneration, geneGenWait, genGateText, dnaNeedText, dnaGoalBar, branchPlan, buyBranch } from '../../core/actions';
  import { stageOf, fightGene, fightGeneHalf, geneFactor, groupFactor } from '../../core/tick';
  import { treeEdges, farParents } from '../../core/treeLayout';
  import { fmt, fmtFactor } from '../../core/num';
  import Vesicle from './Vesicle.svelte';
  import Amt from './Amt.svelte';
  import DnaBuy from './DnaBuy.svelte';
  import Icon from './Icon.svelte';
  import GateButton from './GateButton.svelte';
  import { ASGARD } from '../../core/data';
  import { sfx } from '../sound';
  import { hasMilestone } from '../../core/genome';
  import { countShare, countTargets, counterValue, countRule, fmtShare } from '../../core/counts';
  import { COUNTERS } from '../../core/data';

  const FIGHT_GENES: GeneId[] = ['bacteriocin', 'mur', 'rpoH', 'aktin', 'tubulin', 'myosin', 'spektrin'];
  const s = $derived(store.s);
  const p = $derived(s.prestige);
  /** Angezeigter Baum: Standard ist die aktuelle Stufe */
  let view = $state<Stage>(stageOf(store.s));
  const GENES = $derived(genesOf(view));
  const MAX_TIER = $derived(Math.max(...GENES.map((g) => g.tier)));
  const ROW = 100; // px je Ebene (Platz für Zwischen-Ebenen wie rpoS)
  const H = $derived((MAX_TIER + 1) * ROW);
  const COLOR: Record<BranchId, string> = {
    wachstum: 'var(--r-biomasse)',
    stoffwechsel: 'var(--r-atp)',
    kampf: 'var(--r-beutereste)',
    erbgut: 'var(--r-dna)',
    signale: 'var(--r-camp)',
    wanderung: 'var(--r-reichweite)',
    frucht: 'var(--r-lipid)',
    abwehr: 'var(--r-beutereste)',
  };
  const xOf = (col: number) => (col + 0.5) * 25; // Prozent
  const yOf = (tier: number) => (MAX_TIER - tier) * ROW + ROW / 2;
  const ROOT = $derived({ x: 50, y: yOf(0) });

  /** Gen-Symbole der Bakterien kursiv (ptsG, rpoS …), Namen von Systemen nicht */
  const italic = (id: GeneId) => ((GENE[id].stage ?? 1) === 1 || ['acaA', 'carA', 'pdsA', 'tirA', 'tgrB'].includes(id) || id === 'csaA') && id !== 'kernhuelle' && !GENE[id].count;
  const owned = (id: GeneId) => (p.genes[id] ?? 0) > 0;
  type State = 'owned' | 'avail' | 'locked' | 'soon';
  function stateOf(id: GeneId): State {
    const g = GENE[id];
    if (g.soon) return 'soon';
    if (owned(id)) return 'owned';
    if ((g.stage ?? 1) > stageOf(s)) return 'locked';
    if (genWait(id)) return 'locked';
    return geneMissingParents(s, id).length === 0 ? 'avail' : 'locked';
  }
  /** Offenes Generations-Tor (Feedback 156): „ab Gen. 3“ statt Preis */
  function genWait(id: GeneId): number {
    const g = GENE[id].gate;
    return g?.type === 'generation' && gateMissing(s, g) ? g.level : 0;
  }

  /**
   * Linien (Punkt 209): rechtwinklig, nur zwischen nahen Genen; weiter entfernte Eltern stehen als Schild
   * „braucht auch: …“ am Gen (treeLayout.ts).
   */
  const edges = $derived(
    treeEdges(view)
      .filter((e) => e.pts)
      .map((e) => {
        const g = GENE[e.child];
        const lit = e.parent ? owned(e.parent) : true;
        return {
          d: (e.pts ?? []).map((q) => `${xOf(q.col)},${yOf(q.tier)}`).join(' '),
          color: COLOR[g.branch],
          on: lit && owned(g.id),
          ready: lit && !owned(g.id) && !g.soon && stateOf(g.id) !== 'locked',
        };
      }),
  );
  /** Legende in der Reihenfolge der Äste im angezeigten Baum (Wurzel-Gene von links nach rechts) */
  const legend = $derived(
    view === 4 ? branchesOf(4) : [...branchesOf(view)].sort((a, b) => {
      const col = (id: BranchId) => Math.min(...GENES.filter((g) => g.branch === id && !g.parents.length).map((g) => g.col), 9);
      return col(a.id) - col(b.id);
    }),
  );
  const ownedCount = $derived(GENES.filter((g) => owned(g.id)).length);

  /** Wirkung jetzt und nach der nächsten Stufe */
  function geneFx(id: GeneId, lvl: number): { label: string; now: string; next?: string } {
    const g = GENE[id];
    // Punkt 264: Teil-Gene mit addierten Anteilen (DNA) zeigen den gemeinsamen Faktor ihrer Gruppe
    const root = g.part ?? id;
    const x = (n: number) => fmtFactor(g.add && PARTS[root] ? groupFactor(root, { ...p.genes, [id]: n }) : geneFactor(id, n));
    /** Schaden- und LP-Gene: in alten Stammbäumen ab Stufe 3 halbe Wirkung (OLD_COMBAT) */
    const xf = (n: number) => fmtFactor(fightGene(s, id, geneFactor(id, n)));
    /** Gene, die mit Stufe 1 etwas freischalten: jede weitere Stufe verstärkt */
    const xe = (n: number) => (n <= 0 ? 'gesperrt' : `frei, ${fmtFactor(geneFactor(id, n - 1))}`);
    // Zählende Boni (Feedback 188): derzeitiger Wert, ohne Deckel
    if (g.count) return { label: countTargets(id), now: lvl > 0 ? fmtShare(countShare(s, id, lvl)) : '–', next: fmtShare(countShare(s, id, lvl + 1)) };
    switch (id) {
      case 'ftsZ': case 'tor': case 'raptor': case 'cdk': case 'cyclinD': return { label: 'Biomasse-Zuwachs', now: x(lvl), next: x(lvl + 1) };
      case 'ptsG': case 'ptsHI': return { label: 'Zuckeraufnahme', now: x(lvl), next: x(lvl + 1) };
      case 'rrn': case 'rpl': return { label: 'Proteinsynthese', now: x(lvl), next: x(lvl + 1) };
      case 'bacteriocin': return { label: 'Schaden der Jägerzellen', now: xf(lvl), next: xf(lvl + 1) };
      case 'mur': return { label: 'Lebenspunkte der Jägerzellen', now: xf(lvl), next: xf(lvl + 1) };
      case 'spo0A': return { label: 'Offline-Fortschritt', now: `${PRESTIGE.offlineBaseHours + PRESTIGE.offlinePerSpo0A * lvl} h`, next: `${PRESTIGE.offlineBaseHours + PRESTIGE.offlinePerSpo0A * (lvl + 1)} h` };
      case 'amyE': return { label: 'Amylase ab Start', now: lvl > 0 ? 'ja' : 'nein', next: 'ja' };
      case 'relA': return { label: 'Pfad „Sparsamkeit“', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'paralog': return { label: 'Proteine pro Aminosäure', now: x(lvl), next: x(lvl + 1) };
      case 'isel': return { label: 'Genom-Bonus', now: x(lvl), next: x(lvl + 1) };
      case 'crp': return { label: 'Wirkung von Amylase und Nuklease', now: x(lvl), next: x(lvl + 1) };
      case 'rdna': return { label: 'Kosten der Ribosomen', now: x(lvl), next: x(lvl + 1) };
      case 's6k': return { label: 'Leistung der Ribosomen', now: x(lvl), next: x(lvl + 1) };
      case 'atg': return { label: 'Aminosäuren aus den Lysosomen', now: x(lvl), next: x(lvl + 1) };
      case 'ilv': case 'glnA': return { label: 'Aminosäure-Bildung', now: x(lvl), next: x(lvl + 1) };
      case 'exo': return { label: 'Beutereste', now: x(lvl), next: x(lvl + 1) };
      case 'quorum': return { label: 'Kosten der Jägerzellen', now: x(lvl), next: x(lvl + 1) };
      case 'dnaE': case 'dnaQ': case 'dnaN': return { label: 'DNA beim Wechsel (dnaE, dnaQ, dnaN zusammen)', now: x(lvl), next: x(lvl + 1) };
      case 'tra': return { label: 'Plasmid-Bonus', now: x(lvl), next: x(lvl + 1) };
      case 'gyrA': case 'gyrB': return { label: 'DNA beim Wechsel (gyrA und gyrB zusammen)', now: x(lvl), next: x(lvl + 1) };
      case 'dnaK': return { label: 'Enzyme pro Sekunde (U/s)', now: x(lvl), next: x(lvl + 1) };
      case 'rpoH': return { label: 'Enzyme (U/s) und Lebenspunkte der Jägerzellen', now: x(lvl), next: x(lvl + 1) };
      case 'groEL': return { label: 'Chaperone und Enzyme', now: lvl > 0 ? 'frei' : 'gesperrt', next: groelNow(s) ? 'frei (ab sofort)' : 'frei (ab der nächsten Generation)' };
      case 'kernhuelle': return { label: 'Evolution', now: lvl > 0 ? 'Proto-Eukaryot' : 'Bakterium', next: 'Proto-Eukaryot' };
      case 'sec61': case 'spase': case 'eif4e': return { label: 'Proteinsynthese', now: x(lvl), next: x(lvl + 1) };
      case 'fatp': return { label: 'Lipid-Aufnahme', now: x(lvl), next: x(lvl + 1) };
      case 'aktin': return { label: 'Schaden der Jägerzellen', now: xf(lvl), next: xf(lvl + 1) };
      case 'tubulin': return { label: 'Lebenspunkte der Jägerzellen', now: xf(lvl), next: xf(lvl + 1) };
      case 'orc': case 'mcm': case 'kondensin': case 'porvor': return { label: 'DNA beim Wechsel', now: x(lvl), next: x(lvl + 1) };
      case 'histon': case 'h3h4': return { label: 'DNA beim Wechsel (alle Histone zusammen)', now: x(lvl), next: x(lvl + 1) };
      case 'copii': return { label: 'Golgi-Wirkung', now: x(lvl), next: x(lvl + 1) };
      case 'seipin': return { label: 'Lipid-Bildung', now: x(lvl), next: x(lvl + 1) };
      case 'topo2': return { label: 'DNA-Bonus des Zellkerns', now: x(lvl), next: x(lvl + 1) };
      case 'srp': return { label: 'Enzyme', now: x(lvl), next: x(lvl + 1) };
      case 'dynein': return { label: 'Beute der Geißeln', now: x(lvl), next: x(lvl + 1) };
      case 'spliceo': case 'u456': return { label: 'Genom-Bonus', now: x(lvl), next: x(lvl + 1) };
      case 'mito': return { label: 'Zellatmung (ATP je Glukose)', now: lvl > 0 ? '×30' : '×2', next: '×30, wirkt sofort' };
      case 'eukaryot': return { label: 'Evolution', now: lvl > 0 ? 'Eukaryot' : 'Proto-Eukaryot', next: 'Eukaryot' };
      case 'cofaktor': return { label: 'Reiter Labor', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'recycling': return { label: 'Ertrag aller Labor-Aufträge', now: x(lvl), next: x(lvl + 1) };
      case 'vittrans': return { label: 'Ertrag aller Labor-Aufträge', now: x(lvl), next: x(lvl + 1) };
      case 'globine': return { label: 'Globine (ATP der Atmung)', now: xe(lvl), next: xe(lvl + 1) };
      case 'cox': case 'coxn': return { label: 'Kapazität der Zellatmung', now: x(lvl), next: x(lvl + 1) };
      case 'myosin': return { label: 'Schaden der Jägerzellen', now: xf(lvl), next: xf(lvl + 1) };
      case 'telomer': case 'terc': return { label: 'DNA beim Wechsel (Telomerase und TERC zusammen)', now: x(lvl), next: x(lvl + 1) };
      case 'vatpase': return { label: 'Lysosomen', now: xe(lvl), next: xe(lvl + 1) };
      case 'spektrin': return { label: 'Lebenspunkte der Jägerzellen', now: xf(lvl), next: xf(lvl + 1) };
      case 'nup': return { label: 'DNA-Bonus des Zellkerns', now: x(lvl), next: x(lvl + 1) };
      case 'm6p': return { label: 'Hydrolasen', now: x(lvl), next: x(lvl + 1) };
      case 'tomtim': return { label: 'Kapazität der Zellatmung', now: x(lvl), next: x(lvl + 1) };
      case 'arp23': return { label: 'Phagozytose', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'kohesin': case 'separase': return { label: 'Genom-Bonus', now: x(lvl), next: x(lvl + 1) };
      case 'rnai': return { label: 'Schaden durch Viren', now: x(lvl), next: x(lvl + 1) };
      case 'maternal': return { label: 'Start-Stufen im Stoffwechsel (ab dem nächsten Lauf)', now: lvl > 0 ? `+${MATERNAL_PER * lvl}` : '–', next: `+${MATERNAL_PER * (lvl + 1)}` };
      case 'kondensat': return { label: 'Labor-Ausbauten bis Stufe', now: lvl > 0 ? '200' : '100', next: '200' };
      case 'genomdup': return { label: 'Pfad „Spezial“', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'fas': return { label: 'Glattes ER (Lipide)', now: xe(lvl), next: xe(lvl + 1) };
      case 'mitoteil': return { label: 'Kapazität der Zellatmung', now: x(lvl), next: x(lvl + 1) };
      case 'p450': return { label: 'Entgiftung', now: xe(lvl), next: xe(lvl + 1) };
      case 'csaA': return { label: 'Nächste Stufe', now: lvl > 0 ? 'Zellverbund' : 'noch nicht', next: 'Zellverbund' };
      case 'acaA': return { label: 'cAMP-Bildung', now: x(lvl), next: x(lvl + 1) };
      case 'carA': return { label: 'Kosten der Typ-Stufen (cAMP)', now: x(lvl), next: x(lvl + 1) };
      case 'chemotaxis': case 'schleim': return { label: 'Neue Fläche der Wanderzellen', now: x(lvl), next: x(lvl + 1) };
      case 'phototaxis': return { label: 'Jede neue Fläche', now: x(lvl), next: x(lvl + 1) };
      case 'dif1': return { label: 'Kosten der Fruchtkörper', now: x(lvl), next: x(lvl + 1) };
      case 'stiel': return { label: 'Dauer eines Fruchtkörpers', now: x(lvl), next: x(lvl + 1) };
      case 'sporenhuelle': return { label: 'Fläche und Sporen je Fruchtkörper', now: x(lvl), next: x(lvl + 1) };
      case 'countin': return { label: 'Preisanstieg der Zellteilung', now: x(lvl), next: x(lvl + 1) };
      case 'makrozyste': case 'parasex': return { label: 'DNA beim Wechsel', now: x(lvl), next: x(lvl + 1) };
      case 'tirA': return { label: 'Kampfkraft der Jägerzellen', now: x(lvl), next: x(lvl + 1) };
      case 'dnaFalle': return { label: 'Schaden der Jägerzellen', now: x(lvl), next: x(lvl + 1) };
      case 'tgrB': return { label: 'Lebenspunkte der Jägerzellen', now: x(lvl), next: x(lvl + 1) };
      case 'pdsA': return { label: 'Leistung aller Zelltypen', now: x(lvl), next: x(lvl + 1) };
      case 'operon': return { label: 'Auto-Kauf für Strukturen', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'rpoS': return { label: 'Spezialisierungen', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'trpL': return { label: 'Aminosäure-Synthese bei Mangel', now: lvl > 0 ? `bis ×${1 + 2 * lvl}` : '–', next: `bis ×${1 + 2 * (lvl + 1)}` };
      default: return { label: g.title, now: lvl > 0 ? 'frei' : 'gesperrt' };
    }
  }

  let sel = $state<GeneId | null>(null);
  const affordable = $derived(([1, 2, 3, 4] as Stage[]).filter((k) => k <= stageOf(s)).flatMap((k) => genesOf(k)).filter((g) => geneOpen(s, g.id) && p.dna.gte(geneCost(s, g.id))).length);
  /** Kernhülle kaufen = Evolution zum Proto-Eukaryoten (großes Ereignis) */
  function buy(id: GeneId): boolean {
    if (!buyGene(s, id)) return false;
    sfx('milestone');
    if (id === 'kernhuelle') { sel = null; view = 2; store.evolving = true; }
    if (id === 'mito') { sel = null; store.endosymbiosis = true; }
    if (id === 'eukaryot') { sel = null; view = 3; store.evolving = true; }
    if (id === 'csaA') { sel = null; view = 4; store.evolving = true; }
    return true;
  }
  /** Punkt 272: Gene im Paket (Meilenstein Operons), je Ast des angezeigten Baums */
  const bundles = $derived(hasMilestone(s, 'operons') ? legend.filter((b) => GENES.some((g) => g.branch === b.id && !g.soon)).map((b) => ({ b, plan: branchPlan(s, b.id, view) })) : []);
  /** Nach dem Generationswechsel leuchten bezahlbare Knoten kurz auf */
  let flash = $state(store.showTree);
  $effect(() => {
    if (!store.showTree) return;
    store.showTree = false;
    flash = true;
    const t = setTimeout(() => (flash = false), 6000);
    return () => clearTimeout(t);
  });
</script>

<!-- Verfügbare DNA fest oben über dem Baum (Feedback 63) -->
<div class="dnabar">
  <Icon id="dna" size={26} />
  <span class="num big">{fmt(p.dna)}</span>
  <span class="small">DNA verfügbar</span>
  {#if affordable > 0}<span class="small hint">· {affordable} {affordable === 1 ? 'Gen' : 'Gene'} bezahlbar</span>{/if}
</div>

{#if stageOf(s) >= 2}
  <div class="seg small" role="group" aria-label="Stammbaum wählen">
    {#if stageOf(s) >= 4}
      {#each [[1, 'Bakterium'], [2, 'Proto-Euk.'], [3, 'Eukaryot'], [4, 'Verbund']] as const as [k, n] (k)}<button class="four" class:on={view === k} onclick={() => (view = k)}>{n}</button>{/each}
    {:else if stageOf(s) >= 3}
      <!-- drei Bäume: kurze Namen, damit die Knöpfe auf dem Handy einzeilig bleiben -->
      <button class:on={view === 1} onclick={() => (view = 1)}>1 · Bakterium</button>
      <button class:on={view === 2} onclick={() => (view = 2)}>2 · Proto-Euk.</button>
      <button class:on={view === 3} onclick={() => (view = 3)}>3 · Eukaryot</button>
    {:else}
      <button class:on={view === 1} onclick={() => (view = 1)}>Stufe 1 · Bakterium</button>
      <button class:on={view === 2} onclick={() => (view = 2)}>Stufe 2 · Proto-Eukaryot</button>
    {/if}
  </div>
{/if}

<div class="legend small">
  {#each legend as b (b.id)}<span style:--c={COLOR[b.id]}><i></i>{b.name}</span>{/each}
  <span class="muted">· {ownedCount} von {GENES.filter((g) => !g.soon).length} Genen</span>
</div>

{#if bundles.length}
  <div class="bundles" role="group" aria-label="Gene im Paket kaufen">
    <span class="small muted bt">Operon: alle bezahlbaren Stufen eines Asts</span>
    {#each bundles as { b, plan } (b.id)}
      <DnaBuy id="ast:{view}:{b.id}" cost={plan.cost} cls="btn violet small bb" disabled={plan.ids.length === 0} onbuy={() => { const k = buyBranch(s, b.id, view); if (k) sfx('milestone'); return k > 0; }}>
        <span class="bn" style:--c={COLOR[b.id]}><i></i>{b.name}</span>
        <span class="num">{#if plan.ids.length}+{plan.ids.length} · <Amt res="dna" value={fmt(plan.cost)} />{:else}–{/if}</span>
      </DnaBuy>
    {/each}
  </div>
{/if}

<div class="tree" style:height="{H}px" role="group" aria-label="Stammbaum der Gene">
  <svg class="lines" viewBox="0 0 100 {H}" preserveAspectRatio="none" aria-hidden="true">
    {#each edges as e, i (i)}
      {#if e.on}<polyline points={e.d} fill="none" stroke={e.color} stroke-width="8" stroke-linejoin="round" opacity="0.18" vector-effect="non-scaling-stroke" />{/if}
      <polyline points={e.d} fill="none" stroke-linejoin="round" stroke={e.on || e.ready ? e.color : 'var(--ink-3)'}
        stroke-width={e.on ? 3 : 1.6} stroke-dasharray={e.on ? '' : e.ready ? '6 4' : '2 5'} opacity={e.on ? 1 : e.ready ? 0.8 : 0.45}
        vector-effect="non-scaling-stroke" />
    {/each}
  </svg>

  <div class="root" class:nuc={view >= 2} style:left="{ROOT.x}%" style:top="{ROOT.y}px">
    <Icon id={view === 4 ? 'verbund' : view === 3 ? 'eukaryot' : view === 2 ? 'zellkern' : 'zytoplasma'} size={26} />
    <span class="small">{view === 4 ? 'csaA' : view === 3 ? 'Aktomyosin' : view === 2 ? 'Kernhülle' : 'Erste Zelle'}</span>
  </div>

  {#each GENES as g (g.id)}
    {@const st = stateOf(g.id)}
    {@const lvl = p.genes[g.id] ?? 0}
    {@const afford = st === 'avail' || (st === 'owned' && lvl < g.max) ? p.dna.gte(geneCost(s, g.id)) : false}
    <button class="node {st}" class:top={g.id === 'kernhuelle' || g.id === 'mito' || g.id === 'eukaryot' || g.id === 'csaA'} class:afford class:flash={flash && afford} style:--c={COLOR[g.branch]} style:left="{xOf(g.col)}%" style:top="{yOf(g.tier)}px" onclick={() => (sel = g.id)}>
      <span class="nm">{#if !italic(g.id)}{g.name}{:else}<i>{g.name}</i>{/if}</span>
      <span class="lv num">{st === 'soon' ? 'bald' : g.max > 1 ? `${lvl}/${g.max}` : lvl > 0 ? (g.count ? fmtShare(countShare(s, g.id)) : '✓') : ''}</span>
      {#if genWait(g.id) && lvl === 0}<span class="cost num wait">ab Gen. {genWait(g.id)}</span>
      {:else if st !== 'soon' && lvl < g.max}<span class="cost num" class:ok={p.dna.gte(geneCost(s, g.id))}><Icon id="dna" size={11} />{fmt(geneCost(s, g.id))}</span>{/if}
      {#each farParents(g.id) as fp (fp)}<span class="far" class:met={owned(fp)}>{owned(fp) ? '✓ ' : ''}braucht auch: {#if italic(fp)}<i>{GENE[fp].name}</i>{:else}{GENE[fp].name}{/if}</span>{/each}
      {#if afford}<span class="dot" aria-label="erwerbbar"></span>{/if}
    </button>
  {/each}
</div>

{#if sel}
  {@const g = GENE[sel]}
  {@const lvl = p.genes[sel] ?? 0}
  {@const c = geneCost(s, sel)}
  {@const miss = geneMissingParents(s, sel)}
  {@const ef = geneFx(sel, lvl)}
  <Vesicle onclose={() => (sel = null)}>
    <div class="vh" style:--c={COLOR[g.branch]}>
      <Icon id="gen" size={40} />
      <div>
        <h2>{#if !italic(g.id)}{g.name}{:else}<i>{g.name}</i>{/if}</h2>
        <div class="small muted">{g.title} · Ast {branchesOf(view).find((b) => b.id === g.branch)?.name}{g.max > 1 ? ` · Stufe ${lvl}/${g.max}` : ''}</div>
      </div>
    </div>
    <p class="small">{wechselText(stageOf(s), g.info)}</p>
    {#if g.count}
      {@const cv = counterValue(s, g.count.on)}
      <div class="small eff">{wechselText(stageOf(s), ef.label)}: {#if g.max > 1 && lvl < g.max}<b>{ef.now}</b> → <b class="gain">{ef.next}</b>{:else}<b class:gain={lvl > 0}>{fmtShare(countShare(s, g.id))}</b>{lvl > 0 ? '' : ' nach dem Kauf'}{/if}</div>
      <div class="small muted">{countRule(g.id)} · ohne Obergrenze</div>
      <div class="small muted">Stand: <b class="num">{cv.toLocaleString('de-DE')}</b> {COUNTERS[g.count.on].many}</div>
    {:else}
      <div class="small eff">{wechselText(stageOf(s), ef.label)}: <b>{ef.now}</b>{#if ef.next && lvl < g.max} → <b class="gain">{ef.next}</b>{/if}</div>
      {#if FIGHT_GENES.includes(g.id) && fightGeneHalf(s, g.id)}<div class="tiny muted">Älterer Stammbaum: {g.id === 'rpoH' ? 'Die Lebenspunkte zählen' : 'zählt'} im Kampf nur noch halb. Zwei Stufen wirken wie eine.</div>{/if}
    {/if}
    {#if g.parents.length}<div class="small faint">Braucht: {g.parents.map((x) => GENE[x].name).join(' + ')}{g.parents.length > 1 ? ' (Kreuzung)' : ''}</div>{/if}
    <div class="acts">
      {#if g.soon}
        <button class="btn blocked" disabled><span class="need">Kommt später</span></button>
      {:else if (g.stage ?? 1) > stageOf(s)}
        <button class="btn blocked" disabled><span class="need">{g.stage === 4 ? 'Erst nach dem Schritt zum Zellverbund (Gen csaA)' : g.stage === 3 ? 'Erst nach der Evolution zum Eukaryoten (Gen Eukaryot)' : 'Erst nach der Evolution zum Proto-Eukaryoten (Kernhülle)'}</span></button>
      {:else if g.id === 'eukaryot' && lvl < g.max}
        <div class="conds small">
          <div class="cond" class:met={!miss.length}><span>{miss.length ? '✗' : '✓'} Mitochondrium</span></div>
          <div class="cond num" class:met={dnaNeedText(p.dna, c).met}><span>{dnaGoalBar(s, c).text}</span></div>
        </div>
        <DnaBuy id="gene:{g.id}" cost={c} disabled={!geneOpen(s, g.id) || p.dna.lt(c)} onbuy={() => buy(g.id)}>Evolution: Eukaryot · <Amt res="dna" value={fmt(c)} /></DnaBuy>
        <div class="small faint">Dauerhaft: DNA, Genomgröße, die Gene der Stammbäume 1 und 2 und das Mitochondrium bleiben; alle Anzahlen und Vorräte fallen auf 0. Danach startet jede Generation als Eukaryot.</div>
      {:else if (g.id === 'kernhuelle' || g.id === 'mito' || g.id === 'csaA') && lvl < g.max}
        <!-- Beide Bedingungen sichtbar (Feedback 84): Sieg über den Endboss und DNA -->
        {@const won = g.id === 'kernhuelle' ? p.asgard : g.id === 'csaA' ? p.mimi : p.alpha}
        {@const bossName = g.id === 'kernhuelle' ? `das ${ASGARD.name} (Welle ${ASGARD.wave})` : g.id === 'csaA' ? `das ${MIMI.name} (Welle ${MIMI.wave} der Stufe 3)` : `das ${ALPHA.name} (Welle ${ALPHA.wave} der Stufe 2)`}
        <div class="conds small">
          <div class="cond" class:met={won}><span>{won ? '✓' : '✗'} Sieg über {bossName}</span></div>
          {#if g.minGen}{@const wait = geneGenWait(s, g.id)}<div class="cond" class:met={!wait}><span>{wait ? '✗' : '✓'} {genGateText({ level: g.minGen, stage: g.stage ?? 1 })} (jetzt Generation {stageGeneration(s)})</span></div>{/if}
          {#if miss.length}<div class="cond"><span>✗ Noch {miss.map((x) => GENE[x].name).join(', ')}</span></div>{/if}
          <div class="cond num" class:met={dnaNeedText(p.dna, c).met}><span>{dnaGoalBar(s, c).text}</span></div>
        </div>
        {#if !won}<GateButton gate={{ type: g.id === 'kernhuelle' ? 'boss' : g.id === 'csaA' ? 'mimi' : 'alpha' }} onjump={() => (sel = null)} />{/if}
        <DnaBuy id="gene:{g.id}" cost={c} disabled={!geneOpen(s, g.id) || p.dna.lt(c)} onbuy={() => buy(g.id)}>
          {g.id === 'kernhuelle' ? 'Evolution: Proto-Eukaryot' : g.id === 'csaA' ? 'Evolution: Zellverbund' : 'Endosymbiose: Mitochondrium'} · <Amt res="dna" value={fmt(c)} />
        </DnaBuy>
        {#if g.id === 'kernhuelle'}<div class="small faint">Dauerhaft: DNA, Genomgröße und alle Gene bleiben; alle Anzahlen und Vorräte fallen auf 0. Danach startet jede Generation als Proto-Eukaryot.</div>{/if}
        {#if g.id === 'csaA'}<div class="small faint">Dauerhaft: DNA, Genomgröße, alle Gene, das Mitochondrium und die Endosymbionten bleiben; alle Anzahlen und Vorräte fallen auf 0. Danach startet jede Generation als Zellverbund.</div>{/if}
      {:else if lvl >= g.max}
        <span class="small ok">✓ Voll ausgebaut</span>
      {:else if g.gate?.type === 'generation' && gateMissing(s, g.gate)}
        <!-- Generations-Tor (Feedback 156) -->
        <button class="btn blocked" disabled><span class="need">Erst {gateMissing(s, g.gate)} (jetzt {g.gate.stage === 1 ? 'Generation ' : 'die '}{stageGeneration(s)}{g.gate.stage === 1 ? '' : '.'})</span><span class="pc">dann <Amt res="dna" value={fmt(c)} /></span></button>
        {#if miss.length}<div class="small faint">Außerdem noch {miss.map((x) => GENE[x].name).join(' und ')} erwerben.</div>{/if}
      {:else if miss.length}
        <button class="btn blocked" disabled><span class="need">Noch {miss.map((x) => GENE[x].name).join(' und ')} erwerben</span><span class="pc">dann <Amt res="dna" value={fmt(c)} /></span></button>
      {:else}
        <DnaBuy id="gene:{g.id}" cost={c} cls="btn violet pbtn" disabled={p.dna.lt(c)} onbuy={() => buy(g.id)}>
          <span class="pl">{#if g.max === 1}<b class="gain">freischalten</b>{:else}<b class="gain">{ef.next}</b> {wechselText(stageOf(s), ef.label)}{/if}</span>
          <span class="pc"><Amt res="dna" value={fmt(c)} />{#if g.max > 1}<span class="lvl">Stufe {lvl} → {lvl + 1}</span>{/if}</span>
        </DnaBuy>
      {/if}
      <button class="btn ghost" onclick={() => (sel = null)}>Schließen</button>
    </div>
  </Vesicle>
{/if}

<style>
  .dnabar {
    /* nicht mehr klebend: DNA steht fest oben im Generations-Tab (Feedback 98) */
    display: flex; align-items: baseline; gap: 6px; flex-wrap: nowrap; white-space: nowrap; overflow: hidden;
    margin: 0 -16px 8px;
    padding: 8px 16px;
    background: var(--paper);
    border-bottom: 1px solid var(--line-soft);
    color: var(--ink);
  }
  .dnabar .big { font-size: 1.5rem; font-weight: 700; font-family: var(--serif); }
  .dnabar .small { color: var(--ink-2); }
  .dnabar .hint { color: var(--good); font-weight: 600; }
  .cost { font-size: 0.68rem; color: var(--ink); opacity: 0.7; display: inline-flex; align-items: center; gap: 2px; }
  .cost.ok { opacity: 1; font-weight: 700; }
  .cost.wait { color: var(--ink-2); opacity: 0.9; }
  .node.flash { animation: nodeflash 1s ease-in-out 5; }
  @keyframes nodeflash { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--r-dna) 60%, transparent), 0 0 18px var(--r-dna); } }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 0 2px 8px; align-items: center; }
  .legend span { display: inline-flex; align-items: center; gap: 4px; }
  .legend i { width: 10px; height: 10px; border-radius: 50%; background: var(--c); box-shadow: 0 0 6px var(--c); }
  .bundles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin: 0 2px 10px; }
  .bt { grid-column: 1 / -1; }
  .bundles :global(.dnabuy) { min-width: 0; }
  .bundles :global(.dnabuy.pend) { grid-column: 1 / -1; }
  .bundles :global(.bb) { display: flex; flex-direction: column; align-items: center; gap: 1px; width: 100%; min-height: 46px; padding: 4px 6px; margin: 0; }
  .bn { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
  .bn i { width: 9px; height: 9px; border-radius: 50%; background: var(--c); }
  .tree { position: relative; margin: 0 -4px 12px; }
  .lines { position: absolute; inset: 0; width: 100%; height: 100%; }
  .root {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex; flex-direction: column; align-items: center; gap: 2px;
    color: var(--r-biomasse);
  }
  .root span { color: var(--ink-2); }
  .root.nuc { color: var(--cell-dna); }
  .seg { display: flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; margin: 0 2px 8px; }
  .seg button { flex: 1; border: none; background: transparent; padding: 6px 8px; min-height: 36px; font-weight: 600; }
  .seg button + button { border-left: 1px solid var(--ink-3); }
  .seg .on { background: var(--violet-soft, var(--ochre-soft)); }
  .node {
    position: absolute;
    transform: translate(-50%, -50%);
    width: 22%;
    min-height: 46px;
    padding: 4px 4px;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0;
    background: var(--paper-2);
    border: 1.5px solid var(--ink-3);
    border-radius: 18px 22px 19px 23px / 21px 18px 22px 19px;
    color: var(--ink-2);
    font-size: 0.78rem;
    line-height: 1.2;
    text-align: center;
  }
  .nm { overflow-wrap: anywhere; }
  .lv { font-size: 0.7rem; opacity: 0.8; }
  .node.avail { border: 1.5px dashed var(--c); color: var(--ink); }
  .node.owned {
    border: 2px solid var(--c);
    color: var(--ink);
    background: color-mix(in srgb, var(--c) 18%, var(--paper-2));
    box-shadow: 0 0 12px color-mix(in srgb, var(--c) 55%, transparent);
  }
  .node.locked { opacity: 0.55; }
  .seg button.four { padding: 6px 2px; font-size: 0.78rem; }
  .node.hid { border-color: color-mix(in srgb, var(--c) 55%, transparent); opacity: 0.5; }
  .node.soon { opacity: 0.8; border-style: dotted; }
  .node.top { width: 34%; font-family: var(--serif); font-size: 0.95rem; }
  /* Schild für entfernte Eltern (Punkt 209): erfüllt = abgehakt und gedimmt */
  .far { font-size: 0.62rem; line-height: 1.1; color: var(--ink-2); border-top: 1px dashed var(--ink-3); margin-top: 2px; padding-top: 1px; }
  .far.met { opacity: 0.55; }
  .dot { position: absolute; top: -4px; right: -4px; width: 11px; height: 11px; border-radius: 50%; background: var(--r-dna); box-shadow: 0 0 8px var(--r-dna); }
  .vh { display: flex; gap: 12px; align-items: center; color: var(--c); }
  .vh h2 { color: var(--ink); }
  .eff { margin: 6px 0; }
  .gain { color: var(--good); }
  .ok { color: var(--good); font-weight: 600; }
  .conds { display: grid; gap: 4px; flex-basis: 100%; }
  .cond { display: flex; justify-content: space-between; align-items: center; gap: 8px; color: var(--bad); }
  .cond.met { color: var(--good); }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
  .btn.blocked { flex-wrap: wrap; }
  p { line-height: 1.45; }
</style>

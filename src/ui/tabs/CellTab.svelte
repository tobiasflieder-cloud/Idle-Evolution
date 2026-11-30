<script lang="ts">
  import { store } from '../game.svelte';
  import { STRUCTURES, PROD, BOOST_LABEL, type StructureDef, type StructureId, type BoostKind } from '../../core/data';
  import { quoteStructure, buyStructure, structureVisible, structureUnlocked, unlockStructure, nextMilestone, milestonesBetween, canSpecialize, quotePath, buyPath, pathLevel, pathUnlocked, type PathId } from '../../core/actions';
  import { structMult, plasmidBonus } from '../../core/tick';
  import StructureDetail from '../components/StructureDetail.svelte';
  import { toast } from '../game.svelte';
  import Bar from '../components/Bar.svelte';
  import { fmt, fmtMass } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import CellView from '../components/CellView.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Vesicle from '../components/Vesicle.svelte';
  import Amt from '../components/Amt.svelte';
  import type { ResId } from '../resources';
  import { GENE } from '../../core/data';

  const PATHS: { id: PathId; name: string; gene?: 'relA' | 'paralog' }[] = [
    { id: 'eff', name: 'Ertrag' },
    { id: 'eco', name: 'Sparsamkeit', gene: 'relA' },
    { id: 'special', name: 'Spezial', gene: 'paralog' },
  ];

  const s = $derived(store.s);
  const visible = $derived(STRUCTURES.filter((d) => structureVisible(s, d.id)));
  const starting = $derived(s.run.structures.zytoplasma.count === 0);
  const firstCost = STRUCTURES[0].firstCost ?? 0;

  function buy(id: StructureId) {
    const first = id === 'zytoplasma' && starting;
    const before = s.run.structures[id].count;
    if (!buyStructure(s, id)) return;
    if (first) toast('Der Stoffwechsel läuft! Biomasse wächst jetzt von selbst.', 'good');
    for (const m of milestonesBetween(id, before, s.run.structures[id].count)) {
      toast(`Meilenstein: ${m.name} (${Object.entries(m.boosts).map(([k, v]) => `${BOOST_LABEL[k as BoostKind]} ×${fmt(v!)}`).join(', ')})`, 'good');
    }
  }

  function unlock(d: StructureDef) {
    if (unlockStructure(s, d.id)) toast(`Neu: ${d.name}`, 'good');
  }
  let detail = $state<StructureId | null>(null);

  type Seg = string | { res: ResId; value: string };
  /**
   * Was die Struktur gerade tut, als Satz aus Text und farbigen Kästchen.
   * Regel: ein Kästchen enthält immer nur eine Menge; Kapazitäten stehen als Text daneben.
   */
  function effect(d: StructureDef): { segs: Seg[]; hint?: string } {
    const st = s.run.structures[d.id];
    const L = s.live;
    const em = d.eff ? Math.pow(d.eff.mult, st.eff) : 1;
    switch (d.id) {
      case 'zytoplasma': {
        const full = st.count * PROD.zytoBiomass * em * structMult(s, 'zytoplasma', 'biomass') * L.globalMult * (1 + PROD.nukleoidBiomass * s.run.structures.nukleoid.count);
        const short = L.sinkEff.wachstum < 0.99;
        return {
          segs: ['Bildet ', { res: 'biomasse', value: `${fmtMass(L.biomassRate)}/s` }, ' und ', { res: 'aminosaeure', value: `${fmt(L.aminoProd)}/s` }],
          hint: short ? `Es fehlt ATP: Bei voller Energie wären es ${fmtMass(full)}/s Biomasse. Details im Stoffwechsel.` : undefined,
        };
      }
      case 'membran': {
        const foodShort = L.envSupply < L.transportCap;
        return {
          segs: ['Aufgenommen: ', { res: 'glukose', value: `${fmt(L.sugarUptake)}/s` }, ` · Kapazität: ${fmt(L.transportCap)}/s`],
          hint: foodShort
            ? `Mehr Membran bringt gerade nichts, es fehlt Nahrung: ${s.run.enzymes.amylase ? 'Geißeln bauen' : 'Amylase bilden oder Geißeln bauen'}.`
            : undefined,
        };
      }
      case 'ribosom': {
        const cap = { res: 'aminosaeure' as ResId, value: `${fmt(L.riboMax)}/s` };
        const got = { res: 'aminosaeure' as ResId, value: `${fmt(L.aminoUse)}/s` };
        if (L.riboLimit === 'amino') return {
          segs: ['Könnten ', cap, ' verarbeiten, bekommen aber nur ', got, ' Aminosäuren.'],
          hint: 'Mehr Ribosomen bringen gerade nichts. Hilft: mehr Zytoplasma, Aminosäure-Synthese oder Proteasen.',
        };
        if (L.riboLimit === 'atp') return {
          segs: ['Könnten ', cap, ' verarbeiten, schaffen wegen ATP-Mangel nur ', got, '.'],
          hint: 'Hilft: mehr ATP erzeugen (Details im Stoffwechsel).',
        };
        return { segs: ['Arbeiten voll: ', got, ' Aminosäuren → ', { res: 'protein', value: `${fmt(L.proteinRate)}/s` }, ' Proteine'] };
      }
      case 'geissel': {
        const full = st.count * PROD.geisselEnv * em * 100;
        const ms = structMult(s, 'geissel', 'env');
        const now = full * L.sinkEff.bewegung;
        return {
          segs: [`Nahrungsangebot ×${fmt((1 + now / 100) * ms)}${ms > 1 ? ` (davon ×${fmt(ms)} aus Meilensteinen)` : ''}`],
          hint: L.sinkEff.bewegung < 0.99 ? `Es fehlt ATP: Bei voller Energie wäre es ×${fmt((1 + full / 100) * ms)}.` : undefined,
        };
      }
      case 'plasmid': return { segs: [`+${fmt(plasmidBonus(s) * 100)} % Produktion`] };
      case 'nukleoid': return { segs: [`+${fmt(st.count * PROD.nukleoidBiomass * 100)} % Biomasse, +${fmt(st.count * PROD.nukleoidDna * structMult(s, 'nukleoid', 'nukDna') * 100)} % DNA beim Generationswechsel`] };
    }
  }
</script>

<CellView />

{#if starting}
  <Membrane tint="ochre" pulse>
    <h3>Tippe auf die Zelle</h3>
    <p class="small muted">
      Jeder Tipp nimmt Nahrung auf, die sofort zu Biomasse wird. Mit dem ersten <b>Zytoplasma</b>
      läuft der Stoffwechsel von selbst.
    </p>
    <Bar value={s.run.biomass.toNumber() / firstCost} color="var(--ochre)" height={10} />
    <div class="small muted num prog"><Amt res="biomasse" value={fmtMass(s.run.biomass)} /> von {fmtMass(firstCost)} für das erste Zytoplasma</div>
  </Membrane>
{/if}

<div class="row-head">
  <h2>Strukturen</h2>
  <BuyAmount />
</div>

{#each visible as d (d.id)}
  {@const st = s.run.structures[d.id]}
  {@const q = quoteStructure(s, d.id)}
  {#if !structureUnlocked(s, d.id)}
    <Membrane dim={s.run.biomass.lt(d.unlockCost)}>
      <div class="locked">
        <span class="lockicon"><Icon id={d.id} size={34} /></span>
        <div class="grow">
          <h3>{d.name}</h3>
          <span class="small muted">{d.short}</span>
        </div>
      </div>
      <button class="btn" data-tip="unlock-{d.id}" disabled={s.run.biomass.lt(d.unlockCost)} onclick={() => unlock(d)}>
        Freischalten · <Amt res="biomasse" value={fmtMass(d.unlockCost)} />
      </button>
    </Membrane>
  {:else}
  <Membrane>
    <div class="top">
      <button class="name" onclick={() => (detail = d.id)}>
        <Icon id={d.id} size={38} />
        <span>
          <h3>{d.name} <span class="count num">{st.count}</span>{#if st.spec && d.spec}<span class="specbadge small">{d.spec.name}</span>{/if}</h3>
          <span class="small muted">{d.short}</span>
        </span>
      </button>
    </div>
    {@const ef = effect(d)}
    <div class="small effect">
      {#each ef.segs as g}{#if typeof g === 'string'}<span>{g}</span>{:else}<Amt res={g.res} value={g.value} />{/if}{/each}
      {#if d.atp && st.count > 0}<div class="faint">Bedarf: <Amt res="atp" value="{fmt(s.live.sinkDemand[d.sink ?? 'wachstum'])}/s" /></div>{/if}
      {#if ef.hint}<div class="hint">{ef.hint}</div>{/if}
      {#each [nextMilestone(d.id, st.count)].filter((x) => x !== null) as nm}
        <div class="ms">Nächster Meilenstein: <b>{nm.name}</b> bei {nm.at} ({st.count}/{nm.at})</div>
        <Bar value={st.count / nm.at} color="var(--sage)" height={5} />
      {/each}
      {#if d.spec && !st.spec && canSpecialize(s, d.id).ok}<div class="ms spec">Spezialisierung möglich: {d.spec.name} (Details)</div>{/if}
    </div>
    <div class="actions">
      <button class="btn green" disabled={!q.ok} onclick={() => buy(d.id)}>
        +{q.n || 1} · <Amt res="biomasse" value={fmtMass(q.cost)} />
      </button>
      <button class="btn ghost" onclick={() => (detail = d.id)}>Details ›</button>
    </div>
    {#if st.count > 0 && (s.run.structures.ribosom.count > 0 || s.run.proteins.gt(0)) && PATHS.some((p) => d[p.id])}
      <div class="paths">
        {#each PATHS.filter((p) => d[p.id]) as p (p.id)}
          {#if pathUnlocked(s, d.id, p.id)}
            {@const qp = quotePath(s, d.id, p.id)}
            {#if qp}
              <button class="btn pbtn" disabled={!qp.ok} onclick={() => buyPath(s, d.id, p.id)} title={d[p.id]?.label}>
                <span class="pname">{p.name} <span class="plvl num">{pathLevel(s, d.id, p.id)}</span></span>
                <Amt res="protein" value={fmt(qp.cost)} />
              </button>
            {/if}
          {:else}
            <span class="plock small">{p.name}: Gen <i>{GENE[p.gene!].name}</i> nötig</span>
          {/if}
        {/each}
      </div>
    {/if}
  </Membrane>
  {/if}
{/each}

{#if detail}
  <StructureDetail id={detail} onclose={() => (detail = null)} />
{/if}

<style>
  .prog { margin-top: 4px; text-align: right; }
  .hint { margin-top: 4px; color: var(--bad); }
  .locked { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .lockicon { filter: grayscale(1); opacity: 0.6; }
  .grow { flex: 1; min-width: 0; }
  .row-head { display: flex; justify-content: space-between; align-items: center; margin: 8px 2px 12px; }
  .top { display: flex; align-items: center; }
  .name {
    display: flex;
    gap: 10px;
    align-items: center;
    background: none;
    border: none;
    padding: 0;
    text-align: left;
  }
  .count {
    font-family: var(--sans);
    font-size: 0.85rem;
    background: var(--paper);
    border: 1px solid var(--ink-3);
    border-radius: 999px;
    padding: 1px 8px;
    margin-left: 4px;
    vertical-align: 2px;
  }
  .effect { margin: 8px 0 10px 48px; line-height: 1.9; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .actions .btn { display: inline-flex; align-items: center; gap: 4px; }
  .paths { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; align-items: center; }
  .pbtn { min-height: 38px; padding: 4px 10px; font-size: 0.85rem; background: var(--rose-soft); display: inline-flex; align-items: center; gap: 6px; }
  .pname { display: inline-flex; gap: 4px; align-items: center; }
  .plvl { font-size: 0.75rem; border: 1px solid var(--ink-3); border-radius: 999px; padding: 0 6px; }
  .plock { color: var(--ink-3); border: 1px dashed var(--ink-3); border-radius: 999px; padding: 2px 8px; }
  .ms { margin-top: 4px; }
  .ms.spec { color: var(--accent); font-weight: 600; }
  .specbadge { margin-left: 6px; font-family: var(--sans); color: var(--accent); border: 1px solid var(--violet); border-radius: 999px; padding: 0 8px; vertical-align: 3px; }
  p { line-height: 1.45; }
</style>

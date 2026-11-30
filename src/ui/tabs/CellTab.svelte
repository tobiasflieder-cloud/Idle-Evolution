<script lang="ts">
  import { store } from '../game.svelte';
  import { STRUCTURES, PROD, type StructureDef } from '../../core/data';
  import { quoteStructure, buyStructure, quoteEff, buyEff, structureVisible, structureUnlocked, unlockStructure } from '../../core/actions';
  import { toast } from '../game.svelte';
  import Bar from '../components/Bar.svelte';
  import { fmt, fmtMass } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import CellView from '../components/CellView.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Vesicle from '../components/Vesicle.svelte';

  const s = $derived(store.s);
  const visible = $derived(STRUCTURES.filter((d) => structureVisible(s, d.id)));
  const starting = $derived(s.run.structures.zytoplasma.count === 0);
  const firstCost = STRUCTURES[0].firstCost ?? 0;

  function buy(id: StructureDef['id']) {
    const first = id === 'zytoplasma' && starting;
    if (buyStructure(s, id) && first) toast('Der Stoffwechsel läuft! Biomasse wächst jetzt von selbst.', 'good');
  }

  function unlock(d: StructureDef) {
    if (unlockStructure(s, d.id)) toast(`Neu: ${d.name}`, 'good');
  }
  let info = $state<StructureDef | null>(null);

  function effect(d: StructureDef): string {
    const st = s.run.structures[d.id];
    const em = d.eff ? Math.pow(d.eff.mult, st.eff) : 1;
    switch (d.id) {
      case 'zytoplasma': return `${fmtMass(st.count * PROD.zytoBiomass * em * s.live.globalMult)}/s bei voller Energie`;
      case 'membran': return `${fmt(s.live.transportCap)} Glukose/s Aufnahme`;
      case 'ribosom': return `${fmt(st.count * PROD.riboAmino * em)} Aminosäuren/s max.`;
      case 'geissel': return `+${fmt(st.count * PROD.geisselEnv * em * 100, 0)} % Nahrungsangebot`;
      case 'plasmid': return `+${st.count * PROD.plasmidBonus * 100} % Produktion`;
      case 'nukleoid': return `+${st.count * PROD.nukleoidBiomass * 100} % Biomasse, +${st.count * PROD.nukleoidDna * 100} % DNA`;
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
    <div class="small muted num prog">{fmtMass(s.run.biomass)} / {fmtMass(firstCost)}</div>
  </Membrane>
{/if}

<div class="row-head">
  <h2>Strukturen</h2>
  <BuyAmount />
</div>

{#each visible as d (d.id)}
  {@const st = s.run.structures[d.id]}
  {@const q = quoteStructure(s, d.id)}
  {@const qe = quoteEff(s, d.id)}
  {#if !structureUnlocked(s, d.id)}
    <Membrane dim={s.run.biomass.lt(d.unlockCost)}>
      <div class="locked">
        <span class="lockicon"><Icon id={d.id} size={34} /></span>
        <div class="grow">
          <h3>{d.name}</h3>
          <span class="small muted">{d.short}</span>
        </div>
      </div>
      <button class="btn" disabled={s.run.biomass.lt(d.unlockCost)} onclick={() => unlock(d)}>
        Freischalten · <span class="num">{fmtMass(d.unlockCost)}</span>
      </button>
    </Membrane>
  {:else}
  <Membrane>
    <div class="top">
      <button class="name" onclick={() => (info = d)}>
        <Icon id={d.id} size={38} />
        <span>
          <h3>{d.name} <span class="count num">{st.count}</span></h3>
          <span class="small muted">{d.short}</span>
        </span>
      </button>
    </div>
    <div class="small effect">
      {effect(d)}
      {#if d.atp}<span class="faint"> · {fmt(d.atp * st.count)} ATP/s</span>{/if}
    </div>
    <div class="actions">
      <button class="btn green" disabled={!q.ok} onclick={() => buy(d.id)}>
        +{q.n || 1} · <span class="num">{fmtMass(q.cost)}</span>
      </button>
      {#if d.eff && qe && st.count > 0 && (s.run.structures.ribosom.count > 0 || s.run.proteins.gt(0))}
        <button class="btn rose" disabled={!qe.ok} onclick={() => buyEff(s, d.id)} title={d.eff.label}>
          Effizienz {st.eff} → {st.eff + 1} · <span class="num">{fmt(qe.cost)}</span> <Icon id="protein" size={18} />
        </button>
      {/if}
    </div>
  </Membrane>
  {/if}
{/each}

{#if info}
  <Vesicle onclose={() => (info = null)}>
    <div class="vhead"><Icon id={info.id} size={48} /><h2>{info.name}</h2></div>
    <p>{info.info}</p>
    {#if info.eff}
      <p class="small muted">Effizienz-Level ({info.eff.label}): ×{info.eff.mult} pro Stufe, kostet Proteine.</p>
    {/if}
    {#if info.atp}<p class="small muted">Verbraucht {info.atp} ATP/s pro Stück.</p>{/if}
    <button class="btn" onclick={() => (info = null)}>Schließen</button>
  </Vesicle>
{/if}

<style>
  .prog { margin-top: 4px; text-align: right; }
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
  .effect { margin: 8px 0 10px 48px; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .actions .btn { display: inline-flex; align-items: center; gap: 4px; }
  .vhead { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
  p { line-height: 1.45; }
</style>

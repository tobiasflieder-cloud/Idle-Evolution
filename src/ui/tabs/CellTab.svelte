<script lang="ts">
  import { store } from '../game.svelte';
  import { STRUCTURES, PROD, type StructureDef } from '../../core/data';
  import { quoteStructure, buyStructure, quoteEff, buyEff, quoteEff2, buyEff2, structureVisible, structureUnlocked, unlockStructure } from '../../core/actions';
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
        const full = st.count * PROD.zytoBiomass * em * L.globalMult * (1 + PROD.nukleoidBiomass * s.run.structures.nukleoid.count);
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
        const now = full * L.sinkEff.bewegung;
        return {
          segs: [`+${fmt(now, 0)} % Nahrungsangebot`],
          hint: L.sinkEff.bewegung < 0.99 ? `Es fehlt ATP: Bei voller Energie wären es +${fmt(full, 0)} %.` : undefined,
        };
      }
      case 'plasmid': return { segs: [`+${st.count * PROD.plasmidBonus * 100} % Produktion`] };
      case 'nukleoid': return { segs: [`+${st.count * PROD.nukleoidBiomass * 100} % Biomasse, +${st.count * PROD.nukleoidDna * 100} % DNA beim Generationswechsel`] };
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
  {@const qe = quoteEff(s, d.id)}
  {@const qe2 = quoteEff2(s, d.id)}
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
      <button class="name" onclick={() => (info = d)}>
        <Icon id={d.id} size={38} />
        <span>
          <h3>{d.name} <span class="count num">{st.count}</span></h3>
          <span class="small muted">{d.short}</span>
        </span>
      </button>
    </div>
    {@const ef = effect(d)}
    <div class="small effect">
      {#each ef.segs as g}{#if typeof g === 'string'}<span>{g}</span>{:else}<Amt res={g.res} value={g.value} />{/if}{/each}
      {#if d.atp && st.count > 0}<div class="faint">Bedarf: <Amt res="atp" value="{fmt(s.live.sinkDemand[d.sink ?? 'wachstum'])}/s" /></div>{/if}
      {#if ef.hint}<div class="hint">{ef.hint}</div>{/if}
    </div>
    <div class="actions">
      <button class="btn green" disabled={!q.ok} onclick={() => buy(d.id)}>
        +{q.n || 1} · <Amt res="biomasse" value={fmtMass(q.cost)} />
      </button>
      {#if d.eff && qe && st.count > 0 && (s.run.structures.ribosom.count > 0 || s.run.proteins.gt(0))}
        <button class="btn rose" disabled={!qe.ok} onclick={() => buyEff(s, d.id)} title={d.eff.label}>
          {d.eff.label} {st.eff} → {st.eff + 1} · <Amt res="protein" value={fmt(qe.cost)} />
        </button>
      {/if}
      {#if d.eff2 && qe2 && st.count > 0 && s.run.structures.ribosom.count > 0}
        <button class="btn blue" disabled={!qe2.ok} onclick={() => buyEff2(s, d.id)} title={d.eff2.info}>
          {d.eff2.label} {st.eff2} → {st.eff2 + 1} · <Amt res="protein" value={fmt(qe2.cost)} />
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
    {#if info.eff2}
      <p class="small muted">{info.eff2.label}: {info.eff2.info} ×{info.eff2.mult} pro Stufe, kostet Proteine.</p>
    {/if}
    {#if info.atp}<p class="small muted">Verbraucht {info.atp} ATP/s pro Stück.</p>{/if}
    <button class="btn" onclick={() => (info = null)}>Schließen</button>
  </Vesicle>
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
  .vhead { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
  p { line-height: 1.45; }
</style>

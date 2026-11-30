<script lang="ts">
  // Detailansicht einer Struktur: Upgrade-Pfade, Spezialisierung und Meilensteine.
  import { store, toast } from '../game.svelte';
  import { STRUCT, type StructureId } from '../../core/data';
  import { canSpecialize, specialize } from '../../core/actions';
  import { fmt, fmtMass } from '../../core/num';
  import Icon from './Icon.svelte';
  import Amt from './Amt.svelte';
  import Bar from './Bar.svelte';
  import Vesicle from './Vesicle.svelte';
  import Boosts from './Boosts.svelte';

  let { id, onclose }: { id: StructureId; onclose: () => void } = $props();
  const s = $derived(store.s);
  const d = $derived(STRUCT[id]);
  const st = $derived(s.run.structures[id]);
  let showAll = $state(false);




  function doSpecialize() {
    if (specialize(s, id)) toast(`${d.name} → ${d.spec!.name}`, 'good');
  }
</script>

<Vesicle {onclose}>
  <div class="vhead">
    <Icon id={id} size={46} />
    <div>
      <h2>{d.name} <span class="count num">{st.count}</span></h2>
      {#if st.spec && d.spec}<div class="small spec-on">Spezialisiert: {d.spec.name}</div>{/if}
    </div>
  </div>
  <p class="small">{d.info}</p>

  {#if d.spec}
    {@const sp = d.spec}
    {@const cs = canSpecialize(s, id)}
    <h3 class="h">Spezialisierung</h3>
    <div class="path spec" class:done={st.spec}>
      <div class="pline"><b>{sp.name}</b><span class="small"><Boosts boosts={sp.boosts} /></span></div>
      <div class="small faint">{sp.info}</div>
      <div class="small faint">Gilt bis zum nächsten Generationswechsel.</div>
      {#if st.spec}
        <div class="small spec-on">✓ Umgebaut</div>
      {:else}
        {#if st.count < sp.at}
          <div class="small">Ab {sp.at} Stück ({st.count}/{sp.at})</div>
          <Bar value={st.count / sp.at} color="var(--violet)" height={7} />
        {/if}
        <button class="btn violet" disabled={!cs.ok} onclick={doSpecialize}>
          Umbauen · <Amt res="biomasse" value={fmtMass(sp.biomass)} /> <Amt res="protein" value={fmt(sp.proteins)} />
        </button>
      {/if}
    </div>
  {/if}

  {#if d.milestones?.length}
    {@const all = d.milestones}
    {@const reachedN = all.filter((m) => st.count >= m.at).length}
    {@const shown = showAll ? all : all.filter((m) => st.count < m.at).slice(0, 3)}
    <h3 class="h">Meilensteine <span class="small muted">({reachedN} von {all.length} erreicht)</span></h3>
    <ul class="ms">
      {#each shown as m (m.at)}
        {@const reached = st.count >= m.at}
        <li class:reached>
          <div class="pline">
            <b>{reached ? '✓ ' : ''}{m.name}</b>
            <span class="small num">{reached ? `ab ${m.at}` : `${st.count}/${m.at}`}</span>
          </div>
          <div class="small"><Boosts boosts={m.boosts} /></div>
          <div class="small faint">{m.info}</div>
        </li>
      {/each}
    </ul>
    {#if all.length > shown.length || showAll}
      <button class="btn ghost small" onclick={() => (showAll = !showAll)}>{showAll ? 'Weniger anzeigen' : `Alle ${all.length} anzeigen`}</button>
    {/if}
  {/if}

  <button class="btn" onclick={onclose}>Schließen</button>
</Vesicle>

<style>
  .vhead { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
  .count {
    font-family: var(--sans);
    font-size: 0.85rem;
    background: var(--paper-2);
    border: 1px solid var(--ink-3);
    border-radius: 999px;
    padding: 1px 8px;
    vertical-align: 3px;
  }
  .h { margin: 14px 0 8px; }
  .path { border: 1px dashed var(--ink-3); border-radius: 16px; padding: 8px 10px; margin-bottom: 8px; display: grid; gap: 4px; }
  .path.spec { border-color: var(--violet); }
  .path.done { background: color-mix(in srgb, var(--violet-soft) 50%, transparent); }
  .pline { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; flex-wrap: wrap; }
  .spec-on { color: var(--accent); font-weight: 600; }
  .btn { display: inline-flex; align-items: center; gap: 4px; justify-self: start; flex-wrap: wrap; }
  .ms { list-style: none; padding: 0; margin: 0 0 12px; display: grid; gap: 6px; }
  .ms li { border-left: 3px solid var(--ink-3); padding-left: 8px; }
  .ms li.reached { border-color: var(--sage); }
  p { line-height: 1.45; }
</style>

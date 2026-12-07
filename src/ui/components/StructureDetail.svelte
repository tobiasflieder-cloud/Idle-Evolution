<script lang="ts">
  // Upgrades-Ansicht einer Struktur: Upgrade-Pfade zum Kaufen, Spezialisierung, Meilensteine, kurze Erklärung.
  import { store } from '../game.svelte';
  import type { StructureId } from '../../core/data';
  import { structDef, type PathId } from '../../core/actions';
  import { stageOf } from '../../core/tick';
  import { structIcon } from '../resources';
  import { fmt } from '../../core/num';
  import Icon from './Icon.svelte';
  import Amt from './Amt.svelte';
  import Vesicle from './Vesicle.svelte';
  import Boosts from './Boosts.svelte';
  import PathRow from './PathRow.svelte';
  import SpecBlock from './SpecBlock.svelte';

  let { id, onclose, onspecialized }: { id: StructureId; onclose: () => void; onspecialized?: (id: StructureId) => void } = $props();
  const s = $derived(store.s);
  const d = $derived(structDef(s, id));
  const stage = $derived(stageOf(s));
  const st = $derived(s.run.structures[id]);
  let showAll = $state(false);
  let showInfo = $state(false);

  const PATHS: { id: PathId; name: string; gene?: 'relA' | 'paralog' }[] = [
    { id: 'eff', name: 'Ertrag' },
    { id: 'eco', name: 'Sparsamkeit', gene: 'relA' },
    { id: 'special', name: 'Spezial', gene: 'paralog' },
  ];

</script>

<Vesicle {onclose}>
  <div class="vhead">
    <Icon id={structIcon(id, stage)} size={46} />
    <div>
      <h2>{d.name} <span class="count num">{st.count}</span></h2>
      {#if st.spec && d.spec}<div class="small spec-on">Spezialisiert: {d.spec.name} · Stufe {st.specLvl || 1}</div>{/if}
    </div>
  </div>
  {#if id === 'geissel'}<p class="small">Geißeln {stage === 2 ? '' : '(Chemotaxis) '}machen mehr Zucker erreichbar. Aufgenommen wird immer der kleinere Wert aus <b>erreichbarem Zucker</b> und <b>Transport der Membran</b>: jetzt <Amt res="glukose" value="{fmt(s.live.envSupply)}/s" /> erreichbar, <Amt res="glukose" value="{fmt(s.live.transportCap)}/s" /> Transport.</p>{/if}
  <p class="small muted">{d.short} <button class="link" onclick={() => (showInfo = !showInfo)}>{showInfo ? 'weniger' : 'mehr zur Biologie'}</button></p>
  {#if showInfo}<p class="small">{d.info}</p>{/if}

  {#if PATHS.some((p) => d[p.id])}
    <h3 class="h">Upgrades</h3>
    {#each PATHS.filter((p) => d[p.id]) as p (p.id)}<PathRow {id} p={p.id} onjump={onclose} />{/each}
  {/if}

  {#if d.spec}
    <h3 class="h">Spezialisierung</h3>
    <SpecBlock {id} onjump={onclose} {onspecialized} />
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
  .spec-on { color: var(--accent); font-weight: 600; }
  .link { background: none; border: none; padding: 0; color: var(--accent); text-decoration: underline; font-size: inherit; }
  .ms { list-style: none; padding: 0; margin: 0 0 12px; display: grid; gap: 6px; }
  .ms li { border-left: 3px solid var(--ink-3); padding-left: 8px; }
  .ms li.reached { border-color: var(--sage); }
  p { line-height: 1.45; }
</style>

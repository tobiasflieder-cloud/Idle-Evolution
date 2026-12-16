<script lang="ts">
  // Reiter „Upgrades“ der Zellübersicht (Feedback 115, 131): alle Upgrades aller Strukturen auf einer Seite.
  // Oben (fest in der Kopfzeile des Zellreiters) der Filter Alle · Ertrag · Sparsamkeit · Spezial. „Alle“ zeigt
  // je Struktur alle Pfade, die Spezialisierung, Meilensteine und die Biologie; ein Filter zeigt nur diese Art
  // für alle Strukturen untereinander. Antippen einer Strukturkarte springt hierher zur Struktur (data-focus).
  import { store, cellFx } from '../game.svelte';
  import { structuresOf, structureVisible, structureUnlocked, pathUnlocked, quotePath, pathGate, canSpecialize, specialPathsActive, autoKey, type PathId } from '../../core/actions';
  import AutoAll from './AutoAll.svelte';
  import { stageOf } from '../../core/tick';
  import { structIcon } from '../resources';
  import { sfx } from '../sound';
  import Icon from './Icon.svelte';
  import PathRow from './PathRow.svelte';
  import SpecBlock from './SpecBlock.svelte';
  import BulkBar from './BulkBar.svelte';
  import Boosts from './Boosts.svelte';
  import type { StructureId } from '../../core/data';

  let { onjump }: { onjump?: () => void } = $props();
  const s = $derived(store.s);
  const stage = $derived(stageOf(s));
  const PATHS: PathId[] = $derived(specialPathsActive(s) ? ['eff', 'eco', 'special'] : ['eff', 'eco']);
  const f = $derived(store.upFilter);
  const all = $derived(structuresOf(s).filter((d) => structureVisible(s, d.id) && structureUnlocked(s, d.id) && (PATHS.some((p) => d[p]) || d.spec)));
  /** Strukturen, die im gewählten Filter etwas zeigen */
  const list = $derived(f === 'alle' ? all : all.filter((d) => (f === 'special' ? (PATHS.includes('special') && d.special) || d.spec : d[f])));
  function afford(id: StructureId): boolean {
    const d = all.find((x) => x.id === id)!;
    const paths = f === 'alle' ? PATHS : [f];
    if (paths.some((p) => d[p] && pathUnlocked(s, id, p) && !pathGate(s, id, p) && quotePath(s, id, p, 1)?.ok)) return true;
    return (f === 'alle' || f === 'special') && !!d.spec && canSpecialize(s, id).ok;
  }
  /** Spezialisierung: Effekt in der Zelle (oben sichtbar) sofort zeigen (Feedback 47) */
  function specialized(id: StructureId) { cellFx(id, 'spec'); sfx('spec'); }
  let open = $state<Record<string, boolean>>({});
</script>

<BulkBar kinds={f === 'alle' ? PATHS : f === 'special' && !PATHS.includes('special') ? [] : [f]} />
<!-- Punkt 206: Auto-Kauf auch für Upgrades; „Alle Auto“ gilt für die gezeigten, freigeschalteten Pfade -->
<AutoAll keys={list.flatMap((d) => PATHS.filter((p) => d[p] && (f === 'alle' || f === p) && s.run.structures[d.id].count > 0 && pathUnlocked(s, d.id, p)).map((p) => autoKey.path(p, d.id)))} />
{#each list as d (d.id)}
  {@const st = s.run.structures[d.id]}
  <section class="grp" class:afford={afford(d.id)} data-focus="up-{d.id}">
    <h3 class="gh"><Icon id={structIcon(d.id, stage)} size={24} /> {d.name} <span class="count num">{st.count}</span>
      {#if st.spec && d.spec}<span class="specbadge small">★ {d.spec.name} · {st.specLvl || 1}</span>{/if}</h3>
    {#each PATHS.filter((p) => d[p] && (f === 'alle' || f === p)) as p (p)}<PathRow id={d.id} {p} {onjump} />{/each}
    {#if d.spec && (f === 'alle' || f === 'special')}<div class="sp"><SpecBlock id={d.id} {onjump} onspecialized={specialized} /></div>{/if}
    {#if f === 'alle'}
      {@const ms = d.milestones ?? []}
      {@const reached = ms.filter((m) => st.count >= m.at).length}
      <button class="more small" onclick={() => (open[d.id] = !open[d.id])} aria-expanded={!!open[d.id]}>
        {open[d.id] ? '▾' : '▸'} Meilensteine {reached}/{ms.length} · Biologie
      </button>
      {#if open[d.id]}
        <p class="small muted info">{d.short}. {d.info}</p>
        <ul class="ms">
          {#each ms as m (m.at)}
            {@const ok = st.count >= m.at}
            <li class:ok>
              <div class="pline"><b>{ok ? '✓ ' : ''}{m.name}</b><span class="small num">{ok ? `ab ${m.at}` : `${st.count}/${m.at}`}</span></div>
              <div class="small"><Boosts boosts={m.boosts} /></div>
              <div class="small faint">{m.info}</div>
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
  </section>
{:else}
  <p class="small muted">Hier gibt es noch nichts.</p>
{/each}

<style>
  .grp { border: 1.3px solid var(--line); border-radius: 18px 22px 19px 23px / 21px 18px 22px 19px; background: var(--paper-2); padding: 8px 12px; margin-bottom: 10px; scroll-margin-top: 40vh; }
  .grp.afford { border-color: color-mix(in srgb, var(--good) 60%, var(--line)); }
  .gh { display: flex; align-items: center; gap: 6px; margin: 0 0 4px; font-size: 1rem; flex-wrap: wrap; }
  .count { flex: none; font-family: var(--sans); font-size: 0.78rem; border: 1px solid var(--ink-3); border-radius: 999px; padding: 0 7px; }
  /* Spezialisierung immer in eigener Zeile (Feedback 167) */
  .specbadge { flex-basis: 100%; justify-self: start; width: max-content; font-family: var(--sans); color: var(--accent); border: 1px solid var(--violet); border-radius: 999px; padding: 0 6px; font-size: 0.72rem; }
  .sp { margin-top: 6px; }
  .more { background: none; border: none; padding: 6px 0 0; color: var(--ink-2); font-weight: 600; min-height: 30px; text-align: left; }
  .info { margin: 4px 0 6px; line-height: 1.45; }
  .ms { list-style: none; padding: 0; margin: 0 0 4px; display: grid; gap: 6px; }
  .ms li { border-left: 3px solid var(--ink-3); padding-left: 8px; }
  .ms li.ok { border-color: var(--sage); }
  .pline { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
</style>

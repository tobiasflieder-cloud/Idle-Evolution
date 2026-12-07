<script lang="ts">
  // Reiter „Upgrades“ der Zellübersicht (Feedback 115): alle Upgrades aller Strukturen auf einer Seite,
  // nach Struktur gruppiert, mit Wirkung, Kosten und Kaufknopf. Bezahlbares ist neutral hervorgehoben,
  // die Kaufmenge ×1/×10/Max gilt auch hier. Die Upgrade-Fenster der Strukturen bleiben zusätzlich.
  import { store } from '../game.svelte';
  import { structuresOf, structureVisible, structureUnlocked, pathUnlocked, quotePath, pathGate, canSpecialize, type PathId } from '../../core/actions';
  import { stageOf } from '../../core/tick';
  import { structIcon } from '../resources';
  import Icon from './Icon.svelte';
  import PathRow from './PathRow.svelte';
  import SpecBlock from './SpecBlock.svelte';
  import BulkBar from './BulkBar.svelte';

  let { onjump }: { onjump?: () => void } = $props();
  const s = $derived(store.s);
  const stage = $derived(stageOf(s));
  const PATHS: PathId[] = ['eff', 'eco', 'special'];
  const list = $derived(structuresOf(s).filter((d) => structureVisible(s, d.id) && structureUnlocked(s, d.id) && (PATHS.some((p) => d[p]) || d.spec)));
  function afford(id: (typeof list)[number]['id']): boolean {
    const d = list.find((x) => x.id === id)!;
    if (PATHS.some((p) => d[p] && pathUnlocked(s, id, p) && !pathGate(s, id, p) && quotePath(s, id, p)?.ok)) return true;
    return !!d.spec && canSpecialize(s, id).ok;
  }
</script>

<BulkBar kinds={['eff', 'eco', 'special']} />
{#each list as d (d.id)}
  {@const st = s.run.structures[d.id]}
  <section class="grp" class:afford={afford(d.id)}>
    <h3 class="gh"><Icon id={structIcon(d.id, stage)} size={24} /> {d.name} <span class="count num">{st.count}</span></h3>
    {#each PATHS.filter((p) => d[p]) as p (p)}<PathRow id={d.id} {p} {onjump} />{/each}
    {#if d.spec}<div class="sp"><SpecBlock id={d.id} {onjump} /></div>{/if}
  </section>
{/each}

<style>
  .grp { border: 1.3px solid var(--line); border-radius: 18px 22px 19px 23px / 21px 18px 22px 19px; background: var(--paper-2); padding: 8px 12px; margin-bottom: 10px; }
  .grp.afford { border-color: color-mix(in srgb, var(--good) 60%, var(--line)); }
  .gh { display: flex; align-items: center; gap: 6px; margin: 0 0 4px; font-size: 1rem; }
  .count { font-family: var(--sans); font-size: 0.78rem; border: 1px solid var(--ink-3); border-radius: 999px; padding: 0 7px; }
  .sp { margin-top: 6px; }
</style>

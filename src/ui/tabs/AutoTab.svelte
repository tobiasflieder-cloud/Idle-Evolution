<script lang="ts">
  // Punkt 215 (v0.52.0): Menü „Automatisierung“. Öffnet über den Auto-Knopf unter dem Zahnrad. Alle Auto-Einträge
  // nach Reiter gruppiert, Schalter je Eintrag, „alle an/aus“ je Gruppe, Ausgabegrenze je Ressource. Gesperrte
  // Einträge ausgegraut mit Grund; „pausiert“ (Punkt 208), wenn ein Kauf gerade nichts bringt. Nur hier wird
  // ein- und ausgeschaltet; in den Reitern steht nur ein Abzeichen „Auto“.
  import { store, closeSheet } from '../game.svelte';
  import { autoEntries, setAuto, setAutoGroup, autoLimitOf, setAutoLimit, AUTO_GROUPS, AUTO_LIM_RES, AUTO, autoActiveCount } from '../../core/actions';
  import { RES } from '../resources';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import { log } from '../log';

  const s = $derived(store.s);
  const entries = $derived(autoEntries(s));
  const groups = $derived(AUTO_GROUPS.map((g) => ({ ...g, list: entries.filter((e) => e.group === g.id) })).filter((g) => g.list.length > 0));
  /** Ressourcen, die es schon gibt (Enzyme erst ab groEL, Fremdgene erst mit dem Kampf) */
  const limRes = $derived(AUTO_LIM_RES.filter((r) => r === 'biomasse' || r === 'protein' || (r === 'enzym' && s.run.enzymeEra) || (r === 'fremdgen' && (s.run.creatures > 0 || s.run.fremdgene.gt(0) || s.prestige.generation > 1))));
  function toggle(key: string, on: boolean) { setAuto(store.s, key, on); log('auto', { id: key, on }); }
  function all(g: (typeof AUTO_GROUPS)[number]['id'], on: boolean) { setAutoGroup(store.s, g, on); log('auto', { id: `alle:${g}`, on }); }
</script>

<div class="ohead"><h2 class="h">Automatisierung</h2><button class="btn ghost small" onclick={closeSheet}>‹ Zurück</button></div>
<p class="small muted intro">Etwa alle {AUTO.every} s kauft der Auto-Kauf je eingeschaltetem Eintrag eine Stufe, die günstigste zuerst. Aktiv: <b class="num">{autoActiveCount(s)}</b>. Neu freigeschaltete Einträge starten aus.</p>

<Membrane>
  <h3>Ausgabegrenze</h3>
  <p class="small muted">Mit „50 %“ gibt der Auto-Kauf höchstens die Hälfte des Vorrats aus. Lipide folgen der Biomasse.</p>
  <div class="lims">
    {#each limRes as r (r)}
      {@const d = RES[r]}
      <span class="lres small" style:--c={d.color}><Icon id={d.icon} size={18} />{d.name}</span>
      <div class="seg2 mini" role="group" aria-label="Ausgabegrenze {d.name}">
        <button class:on={autoLimitOf(s, r) === 'none'} onclick={() => setAutoLimit(store.s, r, 'none')}>Ohne Limit</button>
        <button class:on={autoLimitOf(s, r) !== 'none'} onclick={() => setAutoLimit(store.s, r, 'half')}>50 %</button>
      </div>
    {/each}
  </div>
</Membrane>

{#each groups as g (g.id)}
  {@const free = g.list.filter((e) => !e.lock)}
  {@const allOn = free.length > 0 && free.every((e) => e.on)}
  <Membrane>
    <div class="ghead">
      <h3>{g.name} <span class="small muted num">{free.filter((e) => e.on).length}/{free.length}</span></h3>
      <button class="all small" disabled={free.length === 0} onclick={() => all(g.id, !allOn)}>Alle {allOn ? 'aus' : 'an'}</button>
    </div>
    <ul class="list">
      {#each g.list as e (e.key)}
        <li class:locked={!!e.lock}>
          <label class="row">
            <span class="name">{e.name}
              {#if e.lock}<span class="why tiny">gesperrt: {e.lock}</span>
              {:else if e.paused}<span class="why tiny">pausiert: bringt gerade nichts</span>{/if}
            </span>
            <input type="checkbox" role="switch" checked={e.on} disabled={!!e.lock} onchange={(ev) => toggle(e.key, ev.currentTarget.checked)} />
          </label>
        </li>
      {/each}
    </ul>
  </Membrane>
{/each}

<style>
  .ohead { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .h { margin: 8px 2px 8px; }
  .intro { margin: 0 2px 12px; }
  .lims { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px 10px; align-items: center; margin-top: 6px; }
  .lres { display: inline-flex; align-items: center; gap: 5px; color: var(--ink); font-weight: 600; min-width: 0; }
  .lres :global(svg) { color: var(--c); flex: none; }
  .seg2 { display: inline-flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; }
  .seg2 button { border: none; background: transparent; font-family: var(--sans); font-size: 0.78rem; font-weight: 600; min-height: 32px; padding: 3px 10px; color: var(--ink); }
  .seg2 button + button { border-left: 1px solid var(--ink-3); }
  .seg2 .on { background: var(--ochre-soft); }
  .ghead { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .ghead h3 { margin: 0; }
  .all { border: 1.3px solid var(--line); background: var(--paper-2); color: var(--ink); border-radius: 999px; padding: 2px 12px; min-height: 34px; font-weight: 600; flex: none; }
  .all:disabled { opacity: 0.45; }
  .list { list-style: none; padding: 0; margin: 6px 0 0; }
  .list li + li { border-top: 1px solid var(--line-soft); }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 44px; padding: 4px 2px; }
  .name { min-width: 0; display: flex; flex-direction: column; font-weight: 600; font-size: 0.9rem; }
  .why { font-weight: 400; color: var(--ink-3); }
  .locked .name { color: var(--ink-3); }
  .locked { opacity: 0.7; }
  .row input { flex: none; width: 22px; height: 22px; accent-color: var(--sage); }
  .tiny { font-size: 0.72rem; }
</style>

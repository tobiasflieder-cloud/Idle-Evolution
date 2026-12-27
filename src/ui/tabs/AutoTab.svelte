<script lang="ts">
  // Punkt 215 (v0.52.0): Menü „Automatisierung“. Öffnet über den Auto-Knopf unter dem Zahnrad. Seit v0.53.0
  // (Punkt 220) für die Strukturen bzw. Organellen: Schalter je Struktur, „Alle an/aus“, Ausgabegrenze für
  // Biomasse. Seit v0.59.0 (Punkt 241) mit dem Gen Ras/MAPK zusätzlich die Gruppe „Ertrag“ mit Proteingrenze. Gesperrte Einträge ausgegraut mit Grund; „pausiert“ (Punkt 208), wenn ein Kauf gerade nichts bringt.
  // Nur hier wird ein- und ausgeschaltet; im Reiter Zelle steht nur ein Abzeichen „Auto“.
  import { store, closeSheet } from '../game.svelte';
  import { wechselText } from '../wechsel';
  import { stageOf } from '../../core/tick';
  import { autoEntries, autoEffEntries, autoTraitEntries, autoCellEntries, autoUnlocked, setAuto, setAutoAll, autoLimitOf, setAutoLimit, AUTO, autoActiveCount, riboEffIdle, type AutoEntry, type AutoGroup } from '../../core/actions';
  import { RES } from '../resources';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import { log } from '../log';

  const s = $derived(store.s);
  // Punkt 241 (v0.59.0): zweite Gruppe „Ertrag“ (Gen Ras/MAPK) mit eigener Proteingrenze
  const structOpen = $derived(autoUnlocked(s));
  const entries = $derived(structOpen ? autoEntries(s) : []);
  const effEntries = $derived(autoEffEntries(s));
  /** Punkt 272: dritte Gruppe „Merkmale“ (Meilenstein Transposons), teilt sich die Proteingrenze */
  const traitEntries = $derived(autoTraitEntries(s));
  /** v0.69.0: Zelltypen (Stufe 4), teilen sich die Biomasse-Grenze mit den Strukturen */
  const cellEntries = $derived(autoCellEntries(s));
  const what = $derived.by(() => {
    const l = [structOpen ? 'je eingeschalteter Struktur ein Stück' : '', cellEntries.length ? 'je eingeschaltetem Zelltyp eine Zelle' : '', effEntries.length ? 'je eingeschaltetem Ertrag-Pfad eine Stufe' : '', traitEntries.length ? 'je eingeschaltetem Merkmal eine Stufe' : ''].filter(Boolean);
    return l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}` : l[0] ?? '';
  });
  const freeOf = (l: AutoEntry[]) => l.filter((e) => !e.lock);
  const allOnOf = (l: AutoEntry[]) => freeOf(l).length > 0 && freeOf(l).every((e) => e.on);
  const lipids = $derived((s.prestige.stage ?? 1) >= 2);
  function toggle(key: string, on: boolean) { setAuto(store.s, key, on); log('auto', { id: key, on }); }
  function all(on: boolean, group: AutoGroup) { setAutoAll(store.s, on, group); log('auto', { id: group === 'eff' ? 'alle-ertrag' : group === 'trait' ? 'alle-merkmale' : group === 'cell' ? 'alle-zelltypen' : 'alle', on }); }
</script>

<div class="ohead"><h2 class="h">Automatisierung</h2><button class="btn ghost small" onclick={closeSheet}>‹ Zurück</button></div>
<p class="small muted intro">Etwa alle {AUTO.every} s kauft der Auto-Kauf {what}, das Günstigste zuerst. Aktiv: <b class="num">{autoActiveCount(s)}</b>. Neu freigeschaltete Einträge starten aus. Alles andere kaufst du selbst.</p>

{#if structOpen}
  {@render group('Strukturen', 'struct', entries)}
{/if}
{#if cellEntries.length}
  {@render group('Zelltypen', 'cell', cellEntries)}
{/if}
{#if effEntries.length}
  {@render group('Ertrag', 'eff', effEntries)}
{/if}
{#if traitEntries.length}
  {@render group('Merkmale', 'trait', traitEntries)}
{/if}

{#snippet group(title: string, g: AutoGroup, list: AutoEntry[])}
  {@const res = g === 'struct' || g === 'cell' ? 'biomasse' : 'protein'}
  <Membrane>
    <div class="ghead">
      <h3>{title} <span class="small muted num">{freeOf(list).filter((e) => e.on).length}/{freeOf(list).length}</span></h3>
      <button class="all small" disabled={freeOf(list).length === 0} onclick={() => all(!allOnOf(list), g)}>Alle {allOnOf(list) ? 'aus' : 'an'}</button>
    </div>
    {#if g === 'cell'}<p class="small muted">Es gilt die Grenze für Biomasse von oben.</p>{:else}
    <div class="lims">
      <span class="lres small" style:--c={RES[res].color}><Icon id={RES[res].icon} size={18} />Grenze {RES[res].name}{g === 'struct' && lipids ? ' und Lipide' : g === 'trait' ? ' und Fremdgene' : ''}</span>
      <div class="seg2 mini" role="group" aria-label="Ausgabegrenze {RES[res].name}">
        <button class:on={autoLimitOf(s, res) === 'none'} onclick={() => setAutoLimit(store.s, 'none', res)}>Ohne Limit</button>
        <button class:on={autoLimitOf(s, res) !== 'none'} onclick={() => setAutoLimit(store.s, 'half', res)}>50 %</button>
      </div>
    </div>
    {/if}
    <ul class="list">
      {#each list as e (e.key)}
        <li class:locked={!!e.lock}>
          <label class="row">
            <span class="name">{e.name}
              {#if e.lock}<span class="why tiny">gesperrt: {e.lock}</span>
              {:else if e.paused}<span class="why tiny">{g === 'trait' ? wechselText(stageOf(s), 'pausiert: erst eine Jägerzelle') : e.key === 'eff:ribosom' && riboEffIdle(s) ? 'pausiert: wartet auf Aminosäuren' : g === 'eff' && e.key !== 'eff:ribosom' ? 'pausiert: nächste Stufe noch gesperrt' : 'pausiert: bringt gerade nichts'}</span>{/if}
            </span>
            <input type="checkbox" role="switch" checked={e.on} disabled={!!e.lock} onchange={(ev) => toggle(e.key, ev.currentTarget.checked)} />
          </label>
        </li>
      {/each}
    </ul>
  </Membrane>
{/snippet}
<p class="small muted lim">Mit „50 %“ gibt der Auto-Kauf höchstens die Hälfte des Vorrats aus.</p>

<style>
  .ohead { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .h { margin: 8px 2px 8px; }
  .intro { margin: 0 2px 12px; }
  .lims { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px 10px; align-items: center; margin: 6px 0; }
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
  .lim { margin: 0 2px 12px; }
</style>

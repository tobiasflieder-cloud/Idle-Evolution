<script lang="ts">
  import { store, startLoop, type Tab } from './game.svelte';
  import { UNLOCK } from '../core/data';
  import { combatUnlocked } from '../core/actions';
  import { fmt, fmtMass, fmtTime } from '../core/num';
  import Icon from './components/Icon.svelte';
  import Toasts from './components/Toasts.svelte';
  import Vesicle from './components/Vesicle.svelte';
  import CellTab from './tabs/CellTab.svelte';
  import MetabolismTab from './tabs/MetabolismTab.svelte';
  import CombatTab from './tabs/CombatTab.svelte';
  import GenerationTab from './tabs/GenerationTab.svelte';
  import OptionsTab from './tabs/OptionsTab.svelte';

  startLoop();

  const s = $derived(store.s);
  const veteran = $derived(s.prestige.generation > 1);
  const tabs = $derived(
    (
      [
        { id: 'zelle', label: 'Zelle', icon: 'zelle', show: true },
        { id: 'stoffwechsel', label: 'Stoffwechsel', icon: 'stoffwechsel', show: true },
        { id: 'kampf', label: 'Kampf', icon: 'kampf', show: combatUnlocked(s) },
        { id: 'generation', label: 'Generation', icon: 'generation', show: veteran || s.run.maxBiomass.gte(UNLOCK.generation) },
        { id: 'optionen', label: 'Optionen', icon: 'optionen', show: true },
      ] as { id: Tab; label: string; icon: string; show: boolean }[]
    ).filter((t) => t.show),
  );
  const atpRatio = $derived(s.live.atpDemand > 0 ? Math.min(1, s.live.atpSupply / s.live.atpDemand) : 1);
  let main: HTMLElement;

  function go(t: Tab) {
    store.tab = t;
    main?.scrollTo({ top: 0 });
  }
</script>

<div class="app">
  <header>
    <div class="bio">
      <Icon id="biomasse" size={34} />
      <div>
        <div class="mass num">{fmtMass(s.run.biomass)}</div>
        <div class="small muted num">+{fmtMass(s.live.biomassRate)}/s · ≈ {fmt(s.run.biomass.floor())} Zellen</div>
      </div>
    </div>
    <div class="chips">
      <span class="chip" class:low={atpRatio < 1} title="Energie"><Icon id="atp" size={18} /><span class="num">{fmt(atpRatio * 100, 0)} %</span></span>
      <span class="chip" title="Proteine"><Icon id="protein" size={18} /><span class="num">{fmt(s.run.proteins)}</span></span>
      {#if veteran || s.prestige.dna.gt(0)}
        <span class="chip" title="DNA"><Icon id="dna" size={18} /><span class="num">{fmt(s.prestige.dna)}</span></span>
      {/if}
    </div>
  </header>

  <main bind:this={main}>
    {#if store.tab === 'zelle'}<CellTab />
    {:else if store.tab === 'stoffwechsel'}<MetabolismTab />
    {:else if store.tab === 'kampf'}<CombatTab />
    {:else if store.tab === 'generation'}<GenerationTab />
    {:else}<OptionsTab />{/if}
  </main>

  <nav>
    {#each tabs as t (t.id)}
      <button class:on={store.tab === t.id} onclick={() => go(t.id)}>
        <Icon id={t.icon} size={26} />
        <span>{t.label}</span>
      </button>
    {/each}
  </nav>
</div>

<Toasts />

{#if store.offline}
  {@const o = store.offline}
  <Vesicle onclose={() => (store.offline = null)}>
    <h2>Willkommen zurück</h2>
    <p class="muted">Du warst {fmtTime(o.away)} weg{o.away > o.seconds ? ` (angerechnet: ${fmtTime(o.seconds)})` : ''}. In der Zeit:</p>
    <ul>
      <li>+<b class="num">{fmtMass(o.biomass)}</b> Biomasse</li>
      <li>+<b class="num">{fmt(o.proteins)}</b> Proteine</li>
      {#if o.wins + o.losses > 0}<li>{o.wins} Siege, {o.losses} Niederlagen</li>{/if}
      {#if o.newHighest}<li>Neue Bestmarke: Welle {o.newHighest}</li>{/if}
    </ul>
    <button class="btn green" onclick={() => (store.offline = null)}>Weiter</button>
  </Vesicle>
{/if}

<style>
  .app {
    height: 100dvh;
    display: flex;
    flex-direction: column;
    max-width: 560px;
    margin: 0 auto;
  }
  header {
    padding: calc(env(safe-area-inset-top) + 10px) 16px 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    border-bottom: 1.5px solid var(--ink);
    box-shadow: 0 3px 0 -1.5px var(--paper), 0 4px 0 -1.5px rgba(58, 49, 39, 0.35);
    background: var(--paper);
    flex-wrap: wrap;
  }
  .bio { display: flex; gap: 8px; align-items: center; min-width: 0; }
  .mass { font-family: var(--serif); font-size: 1.55rem; font-weight: 700; line-height: 1.1; }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    border: 1.2px solid var(--ink);
    border-radius: 14px 16px 14px 17px / 16px 14px 17px 14px;
    padding: 2px 8px 2px 4px;
    font-size: 0.85rem;
    font-weight: 600;
    background: var(--paper-2);
  }
  .chip.low { background: var(--ochre-soft); }
  main {
    flex: 1;
    overflow-y: auto;
    padding: 12px 16px 24px;
    -webkit-overflow-scrolling: touch;
  }
  nav {
    display: flex;
    border-top: 1.5px solid var(--ink);
    background: var(--paper-2);
    padding-bottom: env(safe-area-inset-bottom);
  }
  nav button {
    flex: 1;
    background: none;
    border: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 8px 2px;
    min-height: var(--nav-h);
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--ink-2);
    min-width: 0;
  }
  nav button.on {
    color: var(--ink);
    background: var(--paper);
    border-radius: 0 0 24px 24px / 0 0 18px 18px;
    box-shadow: inset 0 2px 0 var(--ochre);
  }
  ul { line-height: 1.6; padding-left: 20px; }
</style>

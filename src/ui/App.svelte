<script lang="ts">
  import { store, startLoop, setLoopRate, type Tab } from './game.svelte';
  import { log } from './log';
  import { UNLOCK } from '../core/data';
  import { combatUnlocked } from '../core/actions';
  import { fmt, fmtArea, fmtMass, fmtTime } from '../core/num';
  import Icon from './components/Icon.svelte';
  import Toasts from './components/Toasts.svelte';
  import Tips from './components/Tips.svelte';
  import BossIntro from './components/BossIntro.svelte';
  import SaveAlert from './components/SaveAlert.svelte';
  import EukWelcome from './components/EukWelcome.svelte';
  import MilestoneNews from './components/MilestoneNews.svelte';
  import HabitatNews from './components/HabitatNews.svelte';
  import EvolutionEvent from './components/EvolutionEvent.svelte';
  import { VERSION, WHATS_NEW } from './version';
  import { setSoundSettings } from './sound';
  import ResourceBar from './components/ResourceBar.svelte';
  import Vesicle from './components/Vesicle.svelte';
  import CellTab from './tabs/CellTab.svelte';
  import MetabolismTab from './tabs/MetabolismTab.svelte';
  import CombatTab from './tabs/CombatTab.svelte';
  import EvolutionTab from './tabs/EvolutionTab.svelte';
  import OptionsTab from './tabs/OptionsTab.svelte';
  import AutoTab from './tabs/AutoTab.svelte';
  import { confirmCancel } from '../core/confirm';
  import SynthTab from './tabs/SynthTab.svelte';
  import { symbiontOffers } from '../core/symbionts';
  import { synthOpen, freeSlots, RECIPE } from '../core/synth';
  import CofIcon from './components/CofIcon.svelte';

  startLoop();

  // „Was ist neu“: einmal nach einem Update. Ein frischer Spielstand bekommt die Übersicht nicht.
  let whatsNew = $state<string[] | null>(null);
  {
    const st = store.s;
    const fresh = st.prestige.generation === 1 && st.run.structures.zytoplasma.count === 0 && st.run.time < 60;
    if (st.settings.lastSeenVersion !== VERSION) {
      if (!fresh && WHATS_NEW[VERSION]) whatsNew = WHATS_NEW[VERSION];
      st.settings.lastSeenVersion = VERSION;
    }
  }

  // Musik/Sound-Einstellungen an die Audio-Engine geben
  $effect(() => {
    const st = store.s.settings;
    setSoundSettings({ music: st.music ?? true, sound: st.sound ?? true, musicVol: st.musicVol ?? 0.5, soundVol: st.soundVol ?? 0.6 });
  });

  // Energiesparmodus: Takt und Animationen
  $effect(() => {
    const on = !!store.s.settings.energySaver;
    document.documentElement.classList.toggle('calm', on);
    setLoopRate(on);
  });

  // Hell/Dunkel anwenden
  $effect(() => {
    const t = store.s.settings.theme ?? 'dark';
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#f3ecdc' : '#0a1c24');
  });

  const s = $derived(store.s);
  const veteran = $derived(s.prestige.generation > 1);
  const tabs = $derived(
    (
      [
        (s.prestige.stage ?? 1) >= 4 ? { id: 'zelle', label: 'Verbund', icon: 'verbund', show: true } : { id: 'zelle', label: 'Zelle', icon: 'zelle', show: true },
        { id: 'stoffwechsel', label: 'Stoff\u00ADwechsel', icon: 'stoffwechsel', show: true },
        { id: 'kampf', label: 'Kampf', icon: 'kampf', show: combatUnlocked(s) },
        { id: 'labor', label: 'Labor', icon: 'labor', show: synthOpen(s) },
        { id: 'evolution', label: 'Evolution', icon: 'evolution', show: veteran || s.run.maxBiomass.gte(UNLOCK.generation) },
      ] as { id: Tab; label: string; icon: string; show: boolean }[]
    ).filter((t) => t.show),
  );
  let main: HTMLElement;

  // Sprung zu einem Element (Tor-Hinweise): nach dem Rendern hinscrollen und kurz aufleuchten
  $effect(() => {
    const f = store.focus;
    if (!f) return;
    const t = setTimeout(() => {
      const el = document.querySelector(`[data-focus="${f}"]`) as HTMLElement | null;
      if (el && main) {
        // Nur den Inhaltsbereich scrollen, nicht die ganze Seite
        const r = el.getBoundingClientRect();
        const m = main.getBoundingClientRect();
        // Hohe Elemente (z. B. eine Struktur im Upgrades-Reiter) mit dem Kopf unter der festen Kopfzeile, sonst mittig
        const top = r.height > m.height * 0.4 ? r.top - m.top - m.height * 0.36 : r.top - m.top - m.height / 2 + r.height / 2;
        main.scrollBy({ top, behavior: 'smooth' });
        el.classList.add('tip-pulse');
        setTimeout(() => el.classList.remove('tip-pulse'), 4300);
      }
      store.focus = null;
    }, 120);
    return () => clearTimeout(t);
  });

  // Punkt 217: Reiterwechsel bricht einen vorgemerkten DNA-Kauf ab
  $effect(() => {
    void store.tab; void store.evoTab;
    confirmCancel(store.dnaPend);
  });

  function go(t: Tab) {
    if (store.tab !== t) log('tab', { id: t });
    store.tab = t;
    if (t === 'evolution') store.cycleNew = false;
    main?.scrollTo({ top: 0 });
  }
</script>

<div class="app">
  <header>
    <ResourceBar />
  </header>

  <main bind:this={main}>
    {#if store.tab === 'zelle'}<CellTab />
    {:else if store.tab === 'stoffwechsel'}<MetabolismTab />
    {:else if store.tab === 'kampf'}<CombatTab />
    {:else if store.tab === 'labor'}<SynthTab />
    {:else if store.tab === 'evolution'}<EvolutionTab />
    {:else if store.tab === 'auto'}<AutoTab />
    {:else}<OptionsTab />{/if}
  </main>

  <!-- Feedback 180: fünf Reiter in festem Raster; Optionen über das Zahnrad in der Ressourcenleiste -->
  <nav aria-label="Hauptmenü" style:--n={tabs.length}>
    {#each tabs as t (t.id)}
      <button class:on={store.tab === t.id} data-tab={t.id} aria-current={store.tab === t.id ? 'page' : undefined} onclick={() => go(t.id)}>
        <span class="ic"><Icon id={t.icon} size={26} />{#if t.id === 'labor' && store.tab !== 'labor' && freeSlots(s) > 0}<span class="badge" aria-label="Laborplatz frei"></span>{/if}{#if t.id === 'kampf' && store.tab !== 'kampf' && symbiontOffers(s).length > 0}<span class="badge symb" aria-label="Endosymbiont wartet"></span>{/if}{#if t.id === 'evolution' && store.tab !== 'evolution' && store.cycleNew}<span class="badge dna" aria-label="Replikationszyklus abgeschlossen"></span>{/if}</span>
        <span>{t.label}</span>
      </button>
    {/each}
  </nav>
</div>

<Toasts />
<div class="version num" aria-hidden="true">v{VERSION}</div>
{#if whatsNew}
  <Vesicle onclose={() => (whatsNew = null)}>
    <h2>Was ist neu in v{VERSION}</h2>
    <ul>{#each whatsNew as w}<li>{w}</li>{/each}</ul>
    <button class="btn green" onclick={() => (whatsNew = null)}>Weiter</button>
  </Vesicle>
{/if}
<Tips />
<BossIntro />
<EvolutionEvent />
<EukWelcome ready={!whatsNew} />
<MilestoneNews ready={!whatsNew} />
<HabitatNews ready={!whatsNew} />
<SaveAlert />

{#if store.offline}
  {@const o = store.offline}
  <Vesicle onclose={() => (store.offline = null)}>
    <h2>Willkommen zurück</h2>
    <p class="muted">Du warst {fmtTime(o.away)} weg{o.away > o.seconds ? ` (angerechnet: ${fmtTime(o.seconds)})` : ''}. In der Zeit:</p>
    <ul>
      <!-- Punkt 207: gebildet, davon automatisch ausgegeben -->
      <li>+<b class="num">{fmtMass(o.biomass)}</b> Biomasse gebildet{#if o.spent?.biomass.gt(0)}, davon {fmtMass(o.spent.biomass)} automatisch ausgegeben{/if}</li>
      <li>+<b class="num">{fmt(o.proteins)}</b> Proteine gebildet{#if o.spent?.proteins.gt(0)}, davon {fmt(o.spent.proteins)} automatisch ausgegeben{/if}</li>
      {#if o.enzymes?.gt(0)}<li>+<b class="num">{fmt(o.enzymes)} U</b> Enzyme gebildet{#if o.spent.enzymes.gt(0)}, davon {fmt(o.spent.enzymes)} U automatisch ausgegeben{/if}</li>{/if}
      {#if o.bought?.length}<li>Gekauft: {o.bought.slice(0, 4).map((b) => `${b.name} +${b.n}`).join(', ')}{#if o.bought.length > 4} + {o.bought.length - 4} weitere{/if}</li>{/if}
      {#if o.wins + o.losses > 0}<li>{o.wins} Siege, {o.losses} Niederlagen</li>{/if}
      {#if o.fruits}<li>{o.fruits === 1 ? 'Ein Fruchtkörper' : `${o.fruits} Fruchtkörper`} fertig</li>{/if}
      {#if o.reach > 0}<li>+<b class="num">{fmtArea(o.reach)}</b> Reichweite</li>{/if}
      {#if o.newHighest}<li>Neue Bestmarke: Welle {o.newHighest}</li>{/if}
      <!-- Punkt 226: Labor -->
      {#if o.lab && (o.lab.made.length || o.lab.free.length)}
        <li class="lab">Labor:
          {#if o.lab.made.length}{#each o.lab.made as m, k (m.id)}{k ? ', ' : ' '}<span class="labi"><CofIcon id={m.id} size={18} /> {RECIPE[m.id].name} +<b class="num">{fmt(m.n)}</b> <span class="muted">({m.orders} {m.orders === 1 ? 'Auftrag' : 'Aufträge'})</span></span>{/each}{:else} nichts fertig geworden{/if}
          {#if o.lab.exp.length}<div class="small muted">Erfahrung: {o.lab.exp.map((e) => `${RECIPE[e.id].name} +${Math.round(e.from * 100)} % → +${Math.round(e.to * 100)} %`).join(', ')}</div>{/if}
          {#if o.lab.free.length}<div class="small labfree">{o.lab.free.map((f) => `Platz ${f.slot} frei (${f.why})`).join(' · ')}</div>{/if}
        </li>
      {/if}
    </ul>
    <button class="btn green" onclick={() => (store.offline = null)}>Weiter</button>
  </Vesicle>
{/if}

<style>
  .labi { white-space: nowrap; }
  .labi :global(.cofi) { vertical-align: -3px; }
  .labfree { color: var(--ochre); margin-top: 2px; }
  .app {
    /* fest auf den sichtbaren Bereich (Feedback 96) */
    position: fixed;
    inset: 0;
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
    border-bottom: 1.5px solid var(--line);
    box-shadow: 0 3px 0 -1.5px var(--paper), 0 4px 0 -1.5px rgb(var(--shadow-rgb) / 0.35);
    background: var(--paper);
    flex-wrap: wrap;
  }
  /* schmale Handys (360 px): etwas weniger Rand, damit die Kacheln oben ihre Zahlen ganz zeigen */
  @media (max-width: 400px) { header { padding-left: 10px; padding-right: 10px; } }
  main {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    /* Feedback 182: nie seitlich scrollen (zu breite Zeilen werden in den Reitern selbst gekürzt; dies ist nur das Netz) */
    overflow-x: hidden;
    overscroll-behavior: contain;
    padding: 12px 16px 24px;
    -webkit-overflow-scrolling: touch;
  }
  nav {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    border-top: 1.5px solid var(--line);
    background: var(--paper-2);
    padding-bottom: env(safe-area-inset-bottom);
  }
  nav button {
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
  nav button span:last-child { text-align: center; line-height: 1.1; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .ic { position: relative; display: inline-flex; }
  .badge { position: absolute; top: -2px; right: -5px; width: 10px; height: 10px; border-radius: 50%; background: var(--r-cofaktor); box-shadow: 0 0 6px var(--r-cofaktor); }
  .badge.symb { background: var(--sage); box-shadow: 0 0 6px var(--sage); }
  .badge.dna { background: var(--r-dna); box-shadow: 0 0 6px var(--r-dna); }
  nav button.on {
    color: var(--ink);
    background: var(--paper);
    border-radius: 0 0 24px 24px / 0 0 18px 18px;
    box-shadow: inset 0 2px 0 var(--ochre);
  }
  ul { line-height: 1.6; padding-left: 20px; }
  .version {
    position: fixed;
    right: 8px;
    bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 4px);
    font-size: 0.65rem;
    color: var(--ink-3);
    opacity: 0.7;
    pointer-events: none;
    z-index: 5;
  }
</style>

<script lang="ts">
  // Punkt 272 (v0.67.0): Fenster „Neu freigeschaltet“, wenn der Genom-Strang einen Meilenstein erreicht (nach dem Wechsel
  // oder beim Laden eines älteren Spielstands)
  import { store } from '../game.svelte';
  import { newMilestones, seeMilestones } from '../../core/genome';
  import Icon from './Icon.svelte';
  import Vesicle from './Vesicle.svelte';

  let { ready = true }: { ready?: boolean } = $props();
  const s = $derived(store.s);
  const news = $derived(newMilestones(s));
  /** andere große Fenster zuerst */
  const show = $derived(ready && news.length > 0 && !store.evolving && !store.endosymbiosis && !store.offline && !store.eukWelcome && ((s.prestige.stage ?? 1) < 3 || s.settings.seenEuk));
  const close = () => seeMilestones(store.s);
</script>

{#if show}
  <Vesicle onclose={close}>
    <h2>Neu freigeschaltet</h2>
    <p class="small muted">Dein Genom ist gewachsen und hat {news.length === 1 ? 'einen Meilenstein' : `${news.length} Meilensteine`} erreicht.</p>
    {#each news as m (m.id)}
      <div class="it">
        <Icon id="dna" size={34} />
        <div class="grow">
          <div><b>{m.name}</b> <span class="small muted">· Abschnitt {m.at}</span></div>
          <div class="small un">{m.unlock}</div>
          <div class="small muted">{m.info}</div>
        </div>
      </div>
    {/each}
    <button class="btn green" onclick={close}>Weiter</button>
  </Vesicle>
{/if}

<style>
  h2 { margin: 0; }
  p { margin: 2px 0 8px; }
  .it { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 12px; }
  .it > :global(svg) { flex: none; color: var(--r-dna); }
  .grow { flex: 1; min-width: 0; line-height: 1.4; }
  .un { color: var(--ochre); font-weight: 600; margin: 2px 0; }
</style>

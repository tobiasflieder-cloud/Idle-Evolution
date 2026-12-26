<script lang="ts">
  // v0.70.0: Fenster „Neuer Lebensraum“, nur beim allerersten Erreichen
  import { store } from '../game.svelte';
  import { newHabitats, seeHabitats } from '../../core/tick';
  import { fmtArea } from '../../core/num';
  import Icon from './Icon.svelte';
  import Vesicle from './Vesicle.svelte';

  let { ready = true }: { ready?: boolean } = $props();
  const s = $derived(store.s);
  const news = $derived(newHabitats(s));
  /** andere große Fenster zuerst */
  const show = $derived(ready && news.length > 0 && !store.evolving && !store.offline && !store.eukWelcome && s.settings.seenVerbund);
  const close = () => seeHabitats(store.s);
</script>

{#if show}
  <Vesicle onclose={close}>
    <h2>{news.length === 1 ? 'Neuer Lebensraum' : 'Neue Lebensräume'}</h2>
    {#each news as h (h.id)}
      <div class="it">
        <Icon id="reichweite" size={34} />
        <div class="grow">
          <div><b>{h.name}</b> <span class="small muted">· ab {fmtArea(h.at)}</span></div>
          <div class="small un">{h.text}</div>
          <div class="small muted">{h.info}</div>
        </div>
      </div>
    {/each}
    <button class="btn green" onclick={close}>Weiter</button>
  </Vesicle>
{/if}

<style>
  h2 { margin: 0 0 8px; }
  .it { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 12px; }
  .grow { flex: 1; min-width: 0; line-height: 1.4; }
  .un { color: var(--r-reichweite); font-weight: 600; margin: 2px 0; }
</style>

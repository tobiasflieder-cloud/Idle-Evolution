<script lang="ts">
  // Kurzes Intro, wenn die Welle des Endbosses zum ersten Mal erreicht wird (Feedback 84).
  import { store } from '../game.svelte';
  import { ASGARD } from '../../core/data';
  import Vesicle from './Vesicle.svelte';

  const b = $derived(store.s.run.battle);
  // Erreicht: gerade auf Welle 40, oder dort verloren und jetzt auf Welle 39 zum Beute sammeln (auch nach Offline-Zeit)
  const reached = $derived(store.asgardReached || b.wave === ASGARD.wave || (b.wave === ASGARD.wave - 1 && b.farm > 0));
  const show = $derived(reached && !store.s.settings.seenAsgard && !store.s.prestige.asgard);
  function close() {
    store.s.settings.seenAsgard = true;
  }
</script>

{#if show}
  <Vesicle onclose={close}>
    <div class="intro">
      <div class="portrait"><img src="bosses/asgard.webp" alt="Asgard-Archaeon mit verzweigten Ausstülpungen" /></div>
      <div class="small muted">Welle {ASGARD.wave} · Endboss der Bakterienzeit</div>
      <h2>{ASGARD.name}</h2>
      <p class="small">{ASGARD.info}</p>
      <p class="small faint">Ein Sieg reicht und bleibt für alle Generationen. Erst danach ist die Kernhülle möglich.</p>
      <button class="btn rose" onclick={close}>Zum Kampf</button>
    </div>
  </Vesicle>
{/if}

<style>
  .intro { display: grid; gap: 6px; justify-items: center; text-align: center; }
  .portrait { width: min(70vw, 260px); aspect-ratio: 1; }
  /* Kanten weich auslaufen lassen: runde Maske statt Quadrat */
  .portrait img {
    width: 100%; height: 100%; object-fit: cover; display: block;
    -webkit-mask-image: radial-gradient(circle at 50% 50%, #000 52%, transparent 71%);
    mask-image: radial-gradient(circle at 50% 50%, #000 52%, transparent 71%);
  }
  p { margin: 0; line-height: 1.45; }
</style>

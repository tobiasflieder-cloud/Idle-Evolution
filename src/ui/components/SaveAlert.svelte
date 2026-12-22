<script lang="ts">
  // Meldungen zum Speichern: Stand nicht lesbar (Punkt 251), Speichern klappt nicht (Punkt 253)
  import { store, openOptions } from '../game.svelte';
  import Vesicle from './Vesicle.svelte';

  function toOptions() {
    store.brokenAlert = false;
    store.saveAlert = false;
    if (store.tab !== 'optionen') openOptions();
  }
</script>

{#if store.brokenAlert}
  <Vesicle onclose={() => (store.brokenAlert = false)}>
    <h2>Spielstand nicht lesbar</h2>
    <p>Dein letzter Spielstand ließ sich nicht laden, darum läuft gerade ein neues Spiel. Der alte Stand ist nicht gelöscht, du findest ihn in den Optionen unter „Aufgehobener Spielstand“.</p>
    <div class="row">
      <button class="btn green" onclick={toOptions}>Zu den Optionen</button>
      <button class="btn ghost" onclick={() => (store.brokenAlert = false)}>Später</button>
    </div>
  </Vesicle>
{:else if store.saveAlert}
  <Vesicle onclose={() => (store.saveAlert = false)}>
    <h2>Speichern klappt nicht</h2>
    <p>Der Speicher dieses Browsers ist voll oder gesperrt. Wenn du jetzt schließt, geht dein Fortschritt seit dem letzten Speichern verloren. Exportiere den Spielstand in den Optionen als Text und schaffe Platz auf dem Gerät.</p>
    <div class="row">
      <button class="btn green" onclick={toOptions}>Zu den Optionen</button>
      <button class="btn ghost" onclick={() => (store.saveAlert = false)}>Später</button>
    </div>
  </Vesicle>
{/if}

<style>
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
</style>

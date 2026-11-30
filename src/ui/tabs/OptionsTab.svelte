<script lang="ts">
  import { store, saveNow, replaceState, hardReset, toast } from '../game.svelte';
  import { exportSave, importSave } from '../../core/save';
  import { offlineCapHours } from '../../core/actions';
  import Membrane from '../components/Membrane.svelte';
  import Vesicle from '../components/Vesicle.svelte';

  let text = $state('');
  let resetAsk = $state(false);

  function doExport() {
    text = exportSave(store.s);
    navigator.clipboard?.writeText(text).then(() => toast('In die Zwischenablage kopiert', 'good'), () => {});
  }
  function doImport() {
    try {
      replaceState(importSave(text));
      toast('Spielstand geladen', 'good');
      text = '';
    } catch {
      toast('Das ist kein gültiger Spielstand', 'bad');
    }
  }
</script>

<h2 class="h">Optionen</h2>
<Membrane>
  <h3>Speichern</h3>
  <p class="small muted">
    Das Spiel speichert automatisch alle 10 Sekunden und beim Verlassen, direkt auf diesem Gerät.
    Offline-Fortschritt: bis zu {offlineCapHours(store.s)} Stunden.
  </p>
  <button class="btn green" onclick={() => { saveNow(); toast('Gespeichert', 'good'); }}>Jetzt speichern</button>
</Membrane>

<Membrane>
  <h3>Sicherung</h3>
  <p class="small muted">Exportiere den Spielstand als Text, um ihn aufzubewahren oder auf ein anderes Gerät zu übertragen.</p>
  <textarea bind:value={text} rows="4" placeholder="Spielstand-Text hier einfügen …"></textarea>
  <div class="row">
    <button class="btn" onclick={doExport}>Exportieren</button>
    <button class="btn" disabled={!text.trim()} onclick={doImport}>Importieren</button>
  </div>
</Membrane>

<Membrane tint="rose">
  <h3>Neu beginnen</h3>
  <p class="small muted">Löscht alles, auch DNA und Gene.</p>
  <button class="btn rose" onclick={() => (resetAsk = true)}>Spielstand löschen</button>
</Membrane>

<p class="small faint about">Idle Evolution · Prototyp, Meilenstein 1 (Prokaryot)</p>

{#if resetAsk}
  <Vesicle onclose={() => (resetAsk = false)}>
    <h2>Wirklich alles löschen?</h2>
    <p>Das kann nicht rückgängig gemacht werden.</p>
    <div class="row">
      <button class="btn rose" onclick={() => { hardReset(); resetAsk = false; }}>Ja, löschen</button>
      <button class="btn ghost" onclick={() => (resetAsk = false)}>Abbrechen</button>
    </div>
  </Vesicle>
{/if}

<style>
  .h { margin: 8px 2px 12px; }
  h3 { margin-bottom: 4px; }
  textarea {
    width: 100%;
    font: 0.8rem ui-monospace, monospace;
    background: var(--paper);
    border: 1.2px solid var(--ink-3);
    border-radius: 14px;
    padding: 8px;
    margin-bottom: 8px;
    color: var(--ink);
  }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  .about { text-align: center; margin-top: 20px; }
  p { line-height: 1.45; }
</style>

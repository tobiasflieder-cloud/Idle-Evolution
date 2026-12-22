<script lang="ts">
  // Punkt 251: unlesbare Spielstände, die beim Start aufgehoben wurden. Erneut laden, als Text kopieren, löschen.
  import { store, replaceState, toast } from '../game.svelte';
  import { brokenSaves, dropBroken, exportBroken, readBroken, type BrokenSave } from '../../core/save';
  import Membrane from './Membrane.svelte';

  let ask = $state('');
  let text = $state('');
  const when = (t: number) => new Date(t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

  function remove(b: BrokenSave) {
    dropBroken(b.key);
    store.broken = brokenSaves();
    ask = '';
  }
  function retry(b: BrokenSave) {
    try {
      replaceState(readBroken(b));
    } catch {
      toast('Der Spielstand ist weiter nicht lesbar', 'bad');
      return;
    }
    // Die Kopie erst löschen, wenn der Stand wieder normal gespeichert ist
    if (!store.saveFail) remove(b);
    toast('Spielstand geladen', 'good');
  }
  function copy(b: BrokenSave) {
    text = exportBroken(b);
    navigator.clipboard?.writeText(text).then(() => toast('In die Zwischenablage kopiert', 'good'), () => {});
  }
</script>

{#if store.broken.length}
  <Membrane tint="rose">
    <h3>Aufgehobener Spielstand</h3>
    <p class="small muted">Dieser Stand ließ sich nicht lesen und wurde aufgehoben. „Erneut laden“ ersetzt das laufende Spiel.</p>
    {#each store.broken as b (b.key)}
      <p class="small num">vom {when(b.at)}</p>
      <div class="row">
        <button class="btn green" onclick={() => retry(b)}>Erneut laden</button>
        <button class="btn" onclick={() => copy(b)}>Kopieren</button>
        {#if ask === b.key}<button class="btn rose" onclick={() => remove(b)}>Wirklich löschen</button>
        {:else}<button class="btn" onclick={() => (ask = b.key)}>Löschen</button>{/if}
      </div>
    {/each}
    {#if text}<textarea readonly rows="3" value={text} aria-label="Aufgehobener Spielstand als Text"></textarea>{/if}
  </Membrane>
{/if}

<style>
  h3 { margin-bottom: 4px; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  textarea { width: 100%; margin-top: 8px; font: 0.8rem ui-monospace, monospace; background: var(--paper); color: var(--ink); border: 1.2px solid var(--ink-3); border-radius: 14px; padding: 8px; }
</style>

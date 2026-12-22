<script lang="ts">
  import { store, saveNow, replaceState, hardReset, toast, openOptions, prefersLessMotion } from '../game.svelte';
  import { exportSave, importSave } from '../../core/save';
  import { offlineCapHours } from '../../core/actions';
  import Membrane from '../components/Membrane.svelte';
  import BrokenSaves from '../components/BrokenSaves.svelte';
  import Vesicle from '../components/Vesicle.svelte';
  import { VERSION, COMMIT, BUILD_DATE } from '../version';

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
  import { sfx } from '../sound';
  import { shareLog, clearLog, logStats } from '../log';
  // Punkt 242: ohne eigene Wahl zeigt die Auswahl den Standard des Geräts
  const animShown = $derived(store.s.settings.animSet || store.s.settings.anim !== 'an' ? store.s.settings.anim : prefersLessMotion() ? 'reduziert' : 'an');
  let stats = $state(logStats());
  let clearAsk = $state(false);
</script>

<div class="ohead"><h2 class="h">Optionen</h2><button class="btn ghost small" onclick={openOptions}>‹ Zurück</button></div>
<BrokenSaves />
<Membrane tint="rose">
  <h3>Neues Spiel starten</h3>
  <p class="small muted">Beginnt ganz von vorn: Generation 1, ohne DNA, Gene und Fortschritt. Tipp: Vorher unten den Spielstand exportieren, falls du zurück willst.</p>
  <button class="btn rose" onclick={() => (resetAsk = true)}>Neues Spiel starten …</button>
</Membrane>

<Membrane>
  <h3>Speichern</h3>
  <p class="small muted">
    Das Spiel speichert automatisch alle 10 Sekunden und beim Verlassen, direkt auf diesem Gerät.
    Offline-Fortschritt: bis zu {offlineCapHours(store.s)} Stunden.
  </p>
  <button class="btn green" onclick={() => { if (saveNow()) toast('Gespeichert', 'good'); else store.saveAlert = true; }}>Jetzt speichern</button>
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

<Membrane>
  <h3>Spielprotokoll</h3>
  <p class="small muted">
    Das Spiel zeichnet auf diesem Gerät auf, was du tust (Käufe, Reiter, Kämpfe, Generationswechsel) und alle 5 Minuten einen kurzen Stand
    der Ressourcen. Nichts wird verschickt. Exportiere die Datei, um sie zur Auswertung weiterzugeben. Gespeichert werden die letzten 7 Tage.
  </p>
  <p class="small num">{stats.entries.toLocaleString('de-DE')} Einträge aus {stats.days} {stats.days === 1 ? 'Tag' : 'Tagen'}</p>
  <div class="row">
    <button class="btn green" onclick={() => { shareLog(); stats = logStats(); }}>Protokoll exportieren</button>
    {#if clearAsk}
      <button class="btn rose" onclick={() => { clearLog(); clearAsk = false; stats = logStats(); toast('Protokoll gelöscht', 'info'); }}>Wirklich löschen</button>
    {:else}
      <button class="btn" onclick={() => (clearAsk = true)}>Protokoll löschen</button>
    {/if}
  </div>
</Membrane>

<Membrane>
  <h3>Darstellung</h3>
  <p class="small muted">Dunkel: Dunkelfeld-Mikroskop, Farben leuchten wie Fluoreszenz. Hell: Lehrbuch-Papier.</p>
  <div class="seg" role="group" aria-label="Darstellung">
    <button class:on={store.s.settings.theme !== 'light'} onclick={() => (store.s.settings.theme = 'dark')}>Dunkel</button>
    <button class:on={store.s.settings.theme === 'light'} onclick={() => (store.s.settings.theme = 'light')}>Hell</button>
  </div>
</Membrane>

<Membrane>
  <h3>Energiesparmodus</h3>
  <p class="small muted">Aktualisiert die Anzeige seltener und schaltet Zier-Animationen ab. Spart Akku, der Fortschritt bleibt gleich.</p>
  <label class="toggle"><input type="checkbox" bind:checked={store.s.settings.energySaver} /> Energie sparen</label>
</Membrane>

<Membrane>
  <h3>Animationen</h3>
  <p class="small muted">Die Zelle lebt: Die Membran wabert, das Zytoplasma strömt, Organellen gleiten, Vesikel wandern, Bausteine schwirren herum. „Reduziert“ zeigt weniger und langsamere Bewegung, „aus“ ein ruhiges Bild. Wünscht dein Handy weniger Bewegung, ist „reduziert“ voreingestellt.</p>
  <div class="seg3" role="radiogroup" aria-label="Animationen">
    {#each [['an', 'Voll'], ['reduziert', 'Reduziert'], ['aus', 'Aus']] as [v, l] (v)}
      <button role="radio" aria-checked={animShown === v} class:on={animShown === v} onclick={() => { store.s.settings.anim = v as 'an' | 'reduziert' | 'aus'; store.s.settings.animSet = true; }}>{l}</button>
    {/each}
  </div>
</Membrane>

<Membrane>
  <h3>Restriktionsenzyme</h3>
  <p class="small muted">Bauen Fremdgene ab, die über dem Vorrat für je eine weitere Stufe aller Kampf-Upgrades liegen (Halbwertszeit 1 Minute, auch während du weg bist). Ausgeschaltet wächst der Vorrat unbegrenzt.</p>
  <label class="toggle"><input type="checkbox" bind:checked={store.s.settings.restriction} /> Restriktionsenzyme an</label>
</Membrane>

<Membrane>
  <h3>Musik und Sound</h3>
  <p class="small muted">Ruhige Hintergrundmusik und leise Effekte, im Spiel erzeugt. Der Ton startet nach der ersten Berührung.</p>
  <div class="snd">
    <label class="toggle"><input type="checkbox" bind:checked={store.s.settings.music} /> Musik</label>
    <input type="range" min="0" max="1" step="0.05" bind:value={store.s.settings.musicVol} disabled={!store.s.settings.music} aria-label="Lautstärke Musik" />
    <label class="toggle"><input type="checkbox" bind:checked={store.s.settings.sound} /> Soundeffekte</label>
    <input type="range" min="0" max="1" step="0.05" bind:value={store.s.settings.soundVol} disabled={!store.s.settings.sound} aria-label="Lautstärke Soundeffekte" onchange={() => sfx('buy')} />
  </div>
</Membrane>

<Membrane>
  <h3>Tipps</h3>
  <p class="small muted">Kurze Hinweise, die beim ersten Mal erklären, was neu ist.</p>
  <div class="row">
    <label class="toggle"><input type="checkbox" bind:checked={store.s.settings.tips} /> Tipps anzeigen</label>
    <button class="btn" onclick={() => { store.s.settings.tipsSeen = []; store.s.settings.tips = true; toast('Tipps werden wieder gezeigt', 'good'); }}>Tipps zurücksetzen</button>
  </div>
</Membrane>



<p class="small faint about">Idle Evolution<br />Version <b>v{VERSION}</b> · Build {COMMIT || "–"} · {BUILD_DATE}</p>

{#if resetAsk}
  <Vesicle onclose={() => (resetAsk = false)}>
    <h2>Wirklich neu anfangen?</h2>
    <p>Alles wird gelöscht, auch DNA und Gene. Das kann nicht rückgängig gemacht werden.</p>
    <div class="row">
      <button class="btn rose" onclick={() => { hardReset(); resetAsk = false; }}>Ja, neues Spiel</button>
      <button class="btn ghost" onclick={() => (resetAsk = false)}>Abbrechen</button>
    </div>
  </Vesicle>
{/if}

<style>
  .ohead { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .snd { display: grid; grid-template-columns: auto 1fr; gap: 10px 14px; align-items: center; }
  .snd input[type='range'] { width: 100%; accent-color: var(--r-atp); min-height: 32px; }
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
  .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  .toggle { display: flex; align-items: center; gap: 6px; min-height: 44px; }
  .toggle input { width: 20px; height: 20px; accent-color: var(--sage); }
  .about { text-align: center; margin-top: 20px; }
  .seg { display: inline-flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; }
  .seg button { border: none; background: transparent; padding: 8px 18px; min-height: 40px; font-weight: 600; }
  .seg button + button { border-left: 1px solid var(--ink-3); }
  .seg .on { background: var(--ochre-soft); }
  p { line-height: 1.45; }
  .seg3 { display: inline-flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; }
  .seg3 button { border: none; background: transparent; padding: 6px 14px; min-height: 36px; font-weight: 600; font-size: 0.9rem; }
  .seg3 button + button { border-left: 1px solid var(--ink-3); }
  .seg3 .on { background: var(--ochre-soft); }
</style>

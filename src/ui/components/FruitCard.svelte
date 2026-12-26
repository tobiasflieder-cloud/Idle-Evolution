<script lang="ts">
  // v0.70.0: Fruchtkörper bilden. Kostet Biomasse und cAMP, dauert einige Minuten (auch offline), immer nur einer.
  import { store } from '../game.svelte';
  import { FRUIT } from '../../core/data';
  import { quoteFruit, startFruit } from '../../core/actions';
  import { fmt, fmtArea, fmtMass, fmtTime } from '../../core/num';
  import { sfx } from '../sound';
  import Amt from './Amt.svelte';
  import Bar from './Bar.svelte';
  import Icon from './Icon.svelte';

  const s = $derived(store.s);
  const f = $derived(s.run.fruit);
  const q = $derived(quoteFruit(s));
  let info = $state(false);
</script>

<section class="fruit" data-focus="fruit">
  <div class="head">
    <Icon id="frucht" size={26} />
    <div class="grow">
      <b>Fruchtkörper</b>
      <div class="small muted num nw">{#if q.why === 'busy'}bringt {fmtArea(f.area)} und {fmt(f.spores)} Sporen{:else if q.why === 'cells'}braucht {FRUIT.minCells} Zellen, du hast {q.cells}{:else}+{fmtArea(q.area)} · {fmt(q.spores)} Sporen · {`${Math.ceil(q.time / 60)} min`}{/if}</div>
    </div>
    <button class="qm" aria-label="Was ist ein Fruchtkörper?" aria-expanded={info} onclick={() => (info = !info)}>?</button>
  </div>
  {#if info}<p class="small">Hungernde Amöben türmen sich auf: Etwa 20 % der Zellen bilden den Stiel und sterben ab, die übrigen werden zu Sporen, die sich von oben verbreiten. Das bringt auf einen Schlag viel Fläche. Aus dem besten Fruchtkörper keimt die nächste Generation, mit Startzellen und einem Teil der Fläche. Bilde ihn also, wenn dein Verbund groß ist. Deine Zellen behältst du.</p>{/if}
  {#if q.why === 'busy'}
    <div class="run"><Bar value={1 - f.left / f.total} color="var(--r-lipid)" height={10} /><span class="small num">{fmtTime(Math.max(1, f.left))}</span></div>
  {:else}
    <button class="btn green pbtn" disabled={!q.ok} onclick={() => startFruit(s) && sfx('buy')}><span class="pl">Fruchtkörper bilden</span><span class="pc"><Amt res="biomasse" value={fmtMass(q.bio)} /><Amt res="camp" value={fmt(q.camp)} /></span></button>
  {/if}
</section>

<style>
  .fruit { border: 1.3px solid var(--line-soft); border-left: 3px solid var(--r-lipid); border-radius: 16px; padding: 8px 10px; margin: 0 0 8px; background: var(--paper-2); }
  .head { display: flex; align-items: center; gap: 8px; }
  .grow { flex: 1; min-width: 0; line-height: 1.3; }
  .nw { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .qm { flex: none; width: 32px; height: 32px; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font-weight: 700; }
  .btn { width: 100%; margin: 7px 0 0; padding: 4px 8px; }
  .run { display: flex; align-items: center; gap: 10px; min-height: 44px; margin-top: 7px; }
  .run span { flex: none; min-width: 5.5em; text-align: right; }
  p { margin: 6px 2px 0; line-height: 1.45; }
</style>

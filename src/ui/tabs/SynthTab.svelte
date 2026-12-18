<script lang="ts">
  // Reiter Synthese (v0.32.0): Aufträge in Syntheseplätzen stellen Cofaktoren her, der Synthese-Baum
  // nutzt sie. Alles gilt nur für die laufende Generation.
  import { store } from '../game.svelte';
  import { fmt, fmtMass, fmtTime } from '../../core/num';
  import {
    RECIPES, RECIPE, SYNTH_UPS, SLOT_MAX, slotCount, recipeOpen, recipeCost, recipeDur, recipeYield, startOrder, cancelOrder,
    upCost, upLock, canBuyUp, buySynthUp, synthMult, type CofactorId, type SynthRes, type SynthUp,
  } from '../../core/synth';
  import Membrane from '../components/Membrane.svelte';
  import Amt from '../components/Amt.svelte';
  import Bar from '../components/Bar.svelte';
  import Icon from '../components/Icon.svelte';
  import { sfx } from '../sound';
  import { log } from '../log';

  const s = $derived(store.s);
  const sy = $derived(s.run.synth);
  const n = $derived(slotCount(s));
  /** Welcher Platz zeigt gerade die Rezeptauswahl */
  let pick = $state<number | null>(null);
  const RES_OF: Record<SynthRes, 'biomasse' | 'nukleotid' | 'aminosaeure' | 'lipid'> = { biomasse: 'biomasse', nukleotide: 'nukleotid', aminosaeure: 'aminosaeure', lipid: 'lipid' };
  const val = (res: SynthRes, x: import('../../core/num').Num) => (res === 'biomasse' ? fmtMass(x) : fmt(x));
  const cofName = (id: CofactorId) => RECIPE[id].name;
  const shown = $derived(RECIPES.filter((r) => r.need !== 'stage3' || (s.prestige.stage ?? 1) >= 3));
  const ups = (g: SynthUp['group']) => SYNTH_UPS.filter((u) => u.group === g && (!u.stage3 || (s.prestige.stage ?? 1) >= 3));

  // Beim Öffnen des Reiters gelten fertige Aufträge als gesehen
  $effect(() => { if (sy.done > 0) sy.done = 0; });

  function start(slot: number, id: CofactorId) {
    if (startOrder(s, slot, id)) { sfx('buy'); log('synth', { id, slot }); pick = null; }
  }
  function buy(u: SynthUp) {
    if (buySynthUp(s, u.id)) { sfx('buy'); log('synthUp', { id: u.id, lvl: sy.up[u.id] }); }
  }
  function effectText(u: SynthUp, lvl: number): string {
    if (u.id === 'plaetze') return `${1 + lvl} Plätze`;
    if (u.id === 'tempo') return `Dauer ×${Math.pow(1 - (u.per ?? 0), lvl).toFixed(2).replace('.', ',')}`;
    if (u.max === 1) return lvl > 0 ? 'frei' : 'gesperrt';
    return `+${Math.round((u.per ?? 0) * lvl * 100)} %`;
  }
</script>

<p class="small muted intro">Aufträge stellen in einigen Minuten Cofaktoren her, auch während du weg bist. Mit ihnen kaufst du Upgrades im Synthese-Baum. Alles hier gilt nur für diese Generation.</p>

<!-- Vorrat an Cofaktoren -->
<div class="cofs">
  {#each shown as r (r.id)}
    <span class="cof" class:off={!recipeOpen(s, r.id)} title={r.info}><b class="num vcap">{fmt(sy.cof[r.id])}</b> {r.name}</span>
  {/each}
</div>

<h3 class="h">Syntheseplätze <span class="small muted">({n} von {SLOT_MAX})</span></h3>
{#each Array(SLOT_MAX) as _, i (i)}
  {@const sl = sy.slots[i]}
  {#if i < n}
    <Membrane tint={sl.order ? 'blue' : 'paper'}>
      {#if sl.order}
        <div class="row">
          <Icon id="synthese" size={28} />
          <div class="grow">
            <b>{cofName(sl.order)}</b> <span class="small muted">+{fmt(recipeYield(s, sl.order))}</span>
            <Bar value={1 - sl.left / Math.max(1, sl.total)} color="var(--r-cofaktor)" height={6} />
            <div class="small faint num">noch {fmtTime(Math.ceil(sl.left))}</div>
          </div>
          <button class="btn ghost small" onclick={() => cancelOrder(s, i)}>Abbrechen</button>
        </div>
      {:else}
        <div class="row">
          <Icon id="synthese" size={28} />
          <div class="grow"><b>Platz {i + 1} frei</b>{#if sl.last}<div class="small muted">zuletzt {cofName(sl.last)}</div>{/if}</div>
          {#if sl.last && recipeOpen(s, sl.last)}
            {@const ok = recipeCost(s, sl.last).every((c) => c.ok)}
            <button class="btn green small" disabled={!ok} onclick={() => start(i, sl.last!)}>Nochmal</button>
          {/if}
          <button class="btn ghost small" aria-expanded={pick === i} onclick={() => (pick = pick === i ? null : i)}>{pick === i ? 'Zu' : 'Auftrag'}</button>
        </div>
      {/if}
      {#if sy.up.auto > 0}
        <label class="rep small"><input type="checkbox" bind:checked={sl.repeat} /> Automatisch wiederholen</label>
      {/if}
      {#if !sl.order && pick === i}
        <div class="recipes">
          {#each shown as r (r.id)}
            {@const open = recipeOpen(s, r.id)}
            {@const cost = recipeCost(s, r.id)}
            {@const ok = open && cost.every((c) => c.ok)}
            <button class="recipe" class:locked={!open} disabled={!ok} onclick={() => start(i, r.id)}>
              <span class="rt"><b>{r.name}</b> <span class="small muted">+{fmt(recipeYield(s, r.id))} · {fmtTime(recipeDur(s, r.id))}</span></span>
              {#if open}
                <span class="rc">{#each cost as c (c.res)}<span class:short={!c.ok}><Amt res={RES_OF[c.res]} value={val(c.res, c.amount)} />{#if c.flow}<span class="tiny faint"> nach und nach</span>{/if}</span>{/each}</span>
              {:else}
                <span class="small faint">{r.need === 'stage3' ? 'Erst als Eukaryot' : 'Syntheseweg im Synthese-Baum freischalten'}</span>
              {/if}
              <span class="tiny faint ri">{r.info}</span>
            </button>
          {/each}
          <p class="tiny faint">Der Einsatz entspricht der Produktion von 10 bis 40 Sekunden und wächst mit deiner Zelle mit. Aminosäuren zahlst du nicht vorab: Der Auftrag zweigt sie nach und nach aus dem Zustrom ab, die Ribosomen bekommen so lange etwas weniger.</p>
        </div>
      {/if}
    </Membrane>
  {:else}
    <Membrane dim><p class="small faint">Platz {i + 1}: im Synthese-Baum freischalten (Weiterer Syntheseplatz).</p></Membrane>
  {/if}
{/each}

{#each [['ausbau', 'Synthese-Baum: Ausbau'], ['wirkung', 'Synthese-Baum: Wirkung auf die Zelle']] as [g, title] (g)}
  <h3 class="h">{title}</h3>
  {#each ups(g as SynthUp['group']) as u (u.id)}
    {@const lvl = sy.up[u.id] ?? 0}
    {@const lock = upLock(s, u.id)}
    {@const full = lvl >= u.max}
    <Membrane tint={lvl > 0 ? 'violet' : 'paper'} dim={!!lock}>
      <div class="up">
        <div class="grow">
          <b>{u.name}</b>{#if u.max > 1}<div class="small muted">Stufe {lvl}/{u.max}</div>{/if}
          <div class="small muted">{u.info}</div>
          {#if u.max > 1}<div class="small num">Jetzt {effectText(u, lvl)}{#if !full} → <b class="gain">{effectText(u, lvl + 1)}</b>{/if}</div>{/if}
        </div>
        {#if full}
          <span class="small ok">✓ ausgebaut</span>
        {:else if lock}
          <span class="small faint lock">{lock}</span>
        {:else}
          <button class="btn violet buy" disabled={!canBuyUp(s, u.id)} onclick={() => buy(u)}>
            <b class="num">{upCost(s, u.id)}</b> {cofName(u.cof)}
          </button>
        {/if}
      </div>
    </Membrane>
  {/each}
{/each}
<p class="tiny faint">Aktuelle Wirkung: Biomasse ×{synthMult(s, 'glykolyse').toFixed(2).replace('.', ',')} · Enzyme ×{synthMult(s, 'ero1').toFixed(2).replace('.', ',')} · Lipide ×{(synthMult(s, 'acetyl') * synthMult(s, 'carboxylase')).toFixed(2).replace('.', ',')}</p>

<style>
  .lock { max-width: 9em; text-align: right; flex: none; }
  .intro { margin: 0 2px 8px; line-height: 1.45; }
  /* festes Raster statt flex-wrap (Feedback 167): Spalten hängen nur von der Breite ab */
  .cofs { display: grid; grid-template-columns: repeat(auto-fill, minmax(10.5em, 1fr)); gap: 6px; margin: 0 0 6px; }
  .cof { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border: 1.3px solid var(--r-cofaktor); background: var(--r-cofaktor-soft); border-radius: 999px; padding: 2px 10px; font-size: 0.82rem; }
  .cof.off { opacity: 0.45; border-style: dashed; }
  .h { margin: 14px 2px 6px; }
  .row { display: flex; align-items: center; gap: 10px; }
  .grow { flex: 1; min-width: 0; }
  .rep { display: flex; align-items: center; gap: 6px; min-height: 36px; margin-top: 4px; color: var(--ink-2); }
  .rep input { width: 18px; height: 18px; accent-color: var(--sage); }
  .recipes { display: grid; gap: 6px; margin-top: 8px; }
  .recipe { display: grid; gap: 3px; text-align: left; padding: 8px 10px; border: 1.3px solid var(--line); border-radius: 14px; background: var(--paper-2); color: var(--ink); font: inherit; }
  .recipe:disabled { opacity: 0.6; }
  .recipe.locked { border-style: dashed; }
  .rc { display: flex; flex-wrap: nowrap; gap: 4px; white-space: nowrap; overflow: hidden; }
  .short { opacity: 0.55; }
  .ri { line-height: 1.35; }
  .up { display: flex; align-items: center; gap: 10px; }
  .buy { flex: none; min-width: 7.5em; min-height: 40px; font-variant-numeric: tabular-nums; }
  .gain { color: var(--good); }
  .ok { color: var(--good); font-weight: 600; }
</style>

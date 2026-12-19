<script lang="ts">
  // Reiter Synthese (v0.32.0): Aufträge in Syntheseplätzen stellen Cofaktoren her, der Synthese-Baum
  // nutzt sie. Alles gilt nur für die laufende Generation.
  import { store } from '../game.svelte';
  import { fmt, fmtMass, fmtTime, type Num } from '../../core/num';
  import { creatureStats } from '../../core/tick';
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
  const f2 = (x: number) => x.toFixed(2).replace('.', ',');
  /** Faktor eines Upgrades bei Stufe lvl (1 + per × lvl) */
  const multAt = (u: SynthUp, lvl: number) => 1 + (u.per ?? 0) * lvl;
  /**
   * Punkt 221 (v0.53.0): Wirkung klar in der Zeile, wo möglich als Rate jetzt → danach
   * (z. B. „Aminosäure-Bildung +10 %: 1,2 k/s → 1,32 k/s“). Die Erklärung steht grau darunter.
   */
  interface Fx { label: string; now: string; next: string; res?: 'biomasse' | 'enzym' | 'lipid' | 'aminosaeure' | 'nukleotid' | 'dna' | 'cofaktor' }
  function upEffect(u: SynthUp, lvl: number): Fx {
    const L = s.live;
    const pct = `+${Math.round((u.per ?? 0) * 100)} %`;
    /** Rate, die heute schon den Faktor der jetzigen Stufe enthält, auf die nächste Stufe hochrechnen */
    const rate = (label: string, cur: number, fmtR: (x: number) => string, res: Fx['res']): Fx => {
      const nx = (cur / multAt(u, lvl)) * multAt(u, lvl + 1);
      return { label: `${label} ${pct}`, now: fmtR(cur), next: fmtR(nx), res };
    };
    const per = (x: number) => `${fmt(x)}/s`;
    switch (u.id) {
      case 'plaetze': return { label: 'Syntheseplätze', now: `${1 + lvl}`, next: `${2 + lvl}` };
      case 'tempo': return { label: 'Dauer der Aufträge', now: `×${f2(Math.pow(1 - (u.per ?? 0), lvl))}`, next: `×${f2(Math.pow(1 - (u.per ?? 0), lvl + 1))}` };
      case 'ertrag': return { label: `Ertrag je Auftrag ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'cofaktor' };
      case 'auto': return { label: 'Aufträge starten von selbst neu', now: lvl > 0 ? 'an' : 'aus', next: 'an' };
      case 'wegBiotin': return { label: 'Auftrag Biotin', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'wegB6': return { label: 'Auftrag Pyridoxalphosphat', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'wegFolat': return { label: 'Auftrag Folat', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'glykolyse': return rate('Biomasse', (L.biomassRate as Num).toNumber(), (x) => `${fmtMass(x)}/s`, 'biomasse');
      case 'ero1': return rate('Enzyme', L.enzymeRate, per, 'enzym');
      case 'acetyl': case 'carboxylase': return rate('Lipide', L.lipidRate, per, 'lipid');
      case 'transaminase': return rate('Aminosäure-Bildung', L.aminoProd, per, 'aminosaeure');
      case 'cytochrom': return s.run.creatures > 0
        ? rate('Lebenspunkte je Jägerzelle', creatureStats(s).hp, (x) => fmt(x), undefined)
        : { label: `Lebenspunkte der Jägerzellen ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}` };
      case 'purin': return { label: `Nukleotid-Bildung ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'nukleotid' };
      case 'methyl': return { label: `DNA beim Generationswechsel ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'dna' };
    }
  }
  /** Punkt 221: Vorräte der Einsatz-Ressourcen oben im Labor */
  const stocks = $derived([
    { res: 'biomasse' as const, v: fmtMass(s.run.biomass) },
    { res: 'nukleotid' as const, v: fmt(s.run.nucleotides) },
    { res: 'aminosaeure' as const, v: fmt(s.run.amino) },
    ...((s.prestige.stage ?? 1) >= 2 ? [{ res: 'lipid' as const, v: fmt(s.run.lipids) }] : []),
  ]);
</script>

<p class="small muted intro">Aufträge stellen in einigen Minuten Cofaktoren her, auch während du weg bist. Mit ihnen kaufst du Upgrades im Synthese-Baum. Alles hier gilt nur für diese Generation.</p>

<!-- Punkt 221: Vorräte der Einsatz-Ressourcen und der Cofaktoren, Farbcode wie in der Ressourcenleiste -->
<div class="stocks" aria-label="Vorräte für Aufträge">
  <span class="tiny muted lbl">Vorrat</span>
  {#each stocks as st (st.res)}<Amt res={st.res} value={st.v} />{/each}
</div>
<div class="cofs">
  {#each shown as r (r.id)}
    <span class="cof" class:off={!recipeOpen(s, r.id)} title={r.info}><Icon id="synthese" size={15} /><b class="num vcap">{fmt(sy.cof[r.id])}</b> <span class="cn">{r.name}</span></span>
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
            <b>{cofName(sl.order)}</b> <Amt res="cofaktor" value={`+${fmt(recipeYield(s, sl.order))}`} />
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
      {#if !sl.order && sl.last && !(sy.up.auto > 0)}
        <p class="hint small">↻ Mit <b>Rückkopplung</b> starten Aufträge von selbst neu. Du findest sie unten im Synthese-Baum (Ausbau).</p>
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
              <span class="rt"><b>{r.name}</b> <Amt res="cofaktor" value={`+${fmt(recipeYield(s, r.id))}`} /> <span class="small muted">{fmtTime(recipeDur(s, r.id))}</span></span>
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
    {@const fx = upEffect(u, lvl)}
    {@const want = u.id === 'auto' && !lvl && sy.slots.some((x) => x.last)}
    <Membrane tint={lvl > 0 ? 'violet' : want ? 'ochre' : 'paper'} dim={!!lock}>
      <div class="up">
        <div class="grow">
          <b>{u.name}</b>{#if u.max > 1} <span class="small muted lv">Stufe {lvl}/{u.max}</span>{/if}
          <div class="fx num" style:--c={fx.res ? `var(--r-${fx.res})` : 'var(--line)'}>
            {#if fx.res}<Icon id={fx.res === 'cofaktor' ? 'synthese' : fx.res} size={16} />{/if}
            <span class="fl">{fx.label}:</span>
            {#if full}<b>{fx.now}</b>{:else}<span>{fx.now}</span> → <b class="gain">{fx.next}</b>{/if}
          </div>
          <div class="small muted info">{u.info}</div>
        </div>
        {#if full}
          <span class="small ok">✓ ausgebaut</span>
        {:else if lock}
          <span class="small faint lock">{lock}</span>
        {:else}
          <button class="btn violet buy" disabled={!canBuyUp(s, u.id)} onclick={() => buy(u)}>
            <span class="bc"><Icon id="synthese" size={16} /><b class="num">{upCost(s, u.id)}</b></span> <span class="bn">{cofName(u.cof)}</span>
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
  .stocks { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin: 0 0 6px; }
  .stocks .lbl { margin-right: 2px; }
  .hint { margin: 6px 0 0; padding: 6px 10px; border: 1.3px dashed var(--r-cofaktor); border-radius: 12px; background: var(--r-cofaktor-soft); line-height: 1.4; }
  .fx { margin: 4px 0 3px; padding: 1px 8px 1px 6px; border-left: 3px solid var(--c); font-size: 0.92rem; line-height: 1.4; }
  .fx :global(svg) { vertical-align: -3px; margin-right: 2px; }
  .fl { font-weight: 600; }
  .lv { white-space: nowrap; margin-left: 4px; }
  .info { font-size: 0.8rem; line-height: 1.35; }
  .cn { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .bc { display: inline-flex; align-items: center; gap: 3px; }
  .bn { font-size: 0.85em; }
  .cof { display: inline-flex; align-items: center; gap: 4px; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border: 1.3px solid var(--r-cofaktor); background: var(--r-cofaktor-soft); border-radius: 999px; padding: 2px 10px; font-size: 0.82rem; }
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

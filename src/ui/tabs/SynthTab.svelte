<script lang="ts">
  // Reiter Synthese (v0.32.0): Aufträge in Syntheseplätzen stellen Cofaktoren her, der Synthese-Baum
  // nutzt sie. Seit v0.55.0 bleibt das Labor dauerhaft.
  import { store } from '../game.svelte';
  import { fmt, fmtMass, fmtTime, type Num } from '../../core/num';
  import { creatureStats } from '../../core/tick';
  import {
    RECIPES, RECIPE, SYNTH_UPS, SLOT_MAX, slotCount, recipeOpen, recipeCost, recipeDur, recipeYield, startOrder, cancelOrder,
    upCost, upLock, labStocks, canBuyUp, buySynthUp, synthMult, upMultAt, nextMilestone, expProgress, expPer, labGeneMult, SYNTH_UP,
    recipeRank, upRank, upDone, sortByRank, recipeMissing,
    type CofactorId, type SynthRes, type SynthUp, type SynthUpId,
  } from '../../core/synth';
  import { onMount } from 'svelte';
  import { aminoFlowText } from '../resStatus';
  import Membrane from '../components/Membrane.svelte';
  import Amt from '../components/Amt.svelte';
  import Bar from '../components/Bar.svelte';
  import Icon from '../components/Icon.svelte';
  import CofIcon from '../components/CofIcon.svelte';
  import { COF_STYLE } from '../cofactors';
  import { sfx } from '../sound';
  import { log } from '../log';

  const s = $derived(store.s);
  const sy = $derived(s.run.synth);
  const n = $derived(slotCount(s));
  /** Welcher Platz zeigt gerade die Rezeptauswahl */
  let pick = $state<number | null>(null);
  /** Punkt 225: aufgeklappte Erklärtexte (i-Symbol), Schlüssel z. B. „r:nad“, „u:tempo“, „preis“ */
  let open = $state<Record<string, boolean>>({});
  const toggle = (k: string) => (open[k] = !open[k]);
  const RES_OF: Record<SynthRes, 'biomasse' | 'nukleotid' | 'aminosaeure' | 'lipid'> = { biomasse: 'biomasse', nukleotide: 'nukleotid', aminosaeure: 'aminosaeure', lipid: 'lipid' };
  const val = (res: SynthRes, x: import('../../core/num').Num) => (res === 'biomasse' ? fmtMass(x) : fmt(x));
  const cofName = (id: CofactorId) => RECIPE[id].name;
  /** Punkt 233: Aminosäuren als Rate aus dem Zufluss (Menge ÷ Dauer), alles andere als feste Menge */
  const costVal = (c: { res: SynthRes; amount: Num; flow?: boolean }, id: CofactorId) =>
    c.flow ? `${fmt(c.amount.toNumber() / recipeDur(s, id))}/s` : val(c.res, c.amount);
  const shown = $derived(RECIPES.filter((r) => r.need !== 'stage3' || (s.prestige.stage ?? 1) >= 3));
  /**
   * Punkt 230 (v0.56.0): Bezahlbares oben, dann zu teure, zuletzt gesperrte; innerhalb der Gruppen feste Reihenfolge.
   * Neu sortiert wird nur beim Öffnen des Reiters, der Auftragsauswahl und nach einem Kauf, damit nichts springt.
   */
  let recOrder = $state<CofactorId[]>([]);
  let upOrder = $state<SynthUpId[]>([]);
  let showDone = $state(false);
  function resort() {
    recOrder = sortByRank(RECIPES.map((r) => r.id), (id) => recipeRank(s, id));
    upOrder = sortByRank(SYNTH_UPS.map((u) => u.id), (id) => upRank(s, id));
  }
  onMount(resort);
  const byOrder = <T extends { id: string }>(list: T[], order: string[]) =>
    [...list].sort((a, b) => (order.indexOf(a.id) + 1 || 999) - (order.indexOf(b.id) + 1 || 999));
  const sortedRecipes = $derived(byOrder(shown, recOrder));
  const ups = (g: SynthUp['group']) => byOrder(SYNTH_UPS.filter((u) => u.group === g && (!u.stage3 || (s.prestige.stage ?? 1) >= 3) && (showDone || !upDone(s, u.id))), upOrder);
  const doneCount = $derived(SYNTH_UPS.filter((u) => (!u.stage3 || (s.prestige.stage ?? 1) >= 3) && upDone(s, u.id)).length);
  /** Punkt 229: Anteil des Aminosäure-Bedarfs, den die Aufträge gerade bekommen (1 = volles Tempo) */
  const aaFrac = $derived(Math.max(0, Math.min(1, s.live.synthAaFrac ?? 1)));
  function pickOpen(i: number) {
    if (pick === i) pick = null;
    else { resort(); pick = i; }
  }

  // Beim Öffnen des Reiters gelten fertige Aufträge als gesehen
  $effect(() => { if (sy.done > 0) sy.done = 0; });

  function start(slot: number, id: CofactorId) {
    if (startOrder(s, slot, id)) { sfx('buy'); log('synth', { id, slot }); pick = null; resort(); }
  }
  function buy(u: SynthUp) {
    if (buySynthUp(s, u.id)) { sfx('buy'); log('synthUp', { id: u.id, lvl: sy.up[u.id] }); resort(); }
  }
  const f2 = (x: number) => x.toFixed(2).replace('.', ',');
  /** Faktor eines Upgrades bei Stufe lvl (v0.55.0: mit Meilensteinen alle 25 Stufen) */
  const multAt = (u: SynthUp, lvl: number) => upMultAt(u.id, lvl);
  const pctOf = (x: number) => `${Math.round(x * 100)} %`;
  /**
   * Punkt 221 (v0.53.0): Wirkung klar in der Zeile, wo möglich als Rate jetzt → danach
   * (z. B. „Aminosäure-Bildung +10 %: 1,2 k/s → 1,32 k/s“). Die Erklärung steht grau darunter.
   */
  interface Fx { label: string; now: string; next: string; res?: 'biomasse' | 'atp' | 'protein' | 'enzym' | 'lipid' | 'aminosaeure' | 'nukleotid' | 'dna' | 'cofaktor' }
  function upEffect(u: SynthUp, lvl: number): Fx {
    const L = s.live;
    // Schritt dieser Stufe (an Meilensteinen größer)
    const pct = `+${pctOf(multAt(u, lvl + 1) / multAt(u, lvl) - 1)}`;
    /** Rate, die heute schon den Faktor der jetzigen Stufe enthält, auf die nächste Stufe hochrechnen */
    const rate = (label: string, cur: number, fmtR: (x: number) => string, res: Fx['res']): Fx => {
      const nx = (cur / multAt(u, lvl)) * multAt(u, lvl + 1);
      return { label: `${label} ${pct}`, now: fmtR(cur), next: fmtR(nx), res };
    };
    const per = (x: number) => `${fmt(x)}/s`;
    switch (u.id) {
      case 'plaetze': return { label: 'Syntheseplätze', now: `${1 + lvl}`, next: `${2 + lvl}` };
      case 'tempo': return { label: `Tempo der Aufträge ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}` };
      case 'ertrag': return { label: `Ertrag je Auftrag ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'cofaktor' };
      case 'auto': return { label: 'Aufträge starten von selbst neu', now: lvl > 0 ? 'an' : 'aus', next: 'an' };
      case 'wegBiotin': return { label: 'Auftrag Biotin', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'wegB6': return { label: 'Auftrag Pyridoxalphosphat', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'wegFolat': return { label: 'Auftrag Folat', now: lvl > 0 ? 'frei' : 'gesperrt', next: 'frei' };
      case 'nadpool': return rate('ATP', L.atpSupply, per, 'atp');
      case 'glykolyse': return rate('Biomasse', (L.biomassRate as Num).toNumber(), (x) => `${fmtMass(x)}/s`, 'biomasse');
      case 'ero1': return rate('Enzyme', L.enzymeRate, (x) => `${fmt(x)} U/s`, 'enzym');
      case 'acetyl': return rate('Proteine', L.proteinRate, per, 'protein');
      case 'carboxylase': return rate('Lipide', L.lipidRate, per, 'lipid');
      case 'transaminase': return rate('Aminosäure-Bildung', L.aminoProd, per, 'aminosaeure');
      case 'cytochrom': return s.run.creatures > 0
        ? rate('Lebenspunkte je Jägerzelle', creatureStats(s).hp, (x) => fmt(x), undefined)
        : { label: `Lebenspunkte der Jägerzellen ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}` };
      case 'purin': return { label: `Nukleotid-Bildung ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'nukleotid' };
      case 'methyl': return { label: `DNA beim Generationswechsel ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'dna' };
    }
  }
  /** Punkt 221: Vorräte der Einsatz-Ressourcen oben im Labor */
  const AMT = { biomasse: 'biomasse', nukleotide: 'nukleotid', aminosaeure: 'aminosaeure', lipid: 'lipid' } as const;
  // Punkt 233: Aminosäuren als Zufluss („⟳ 102 M/s“), die übrigen als Vorrat
  const stocks = $derived(labStocks(s).map((x) => ({ res: AMT[x.res], v: x.res === 'biomasse' ? fmtMass(x.v) : x.res === 'aminosaeure' ? aminoFlowText(s) : fmt(x.v) })));
</script>

<!-- Punkt 225: feste Vorratszeile direkt unter der Ressourcenleiste (scrollt nicht mit) -->
<div class="labhead" aria-label="Vorräte für Aufträge">
  <div class="stocks">{#each stocks as st (st.res)}<Amt res={st.res} value={st.v} />{/each}</div>
  <div class="cofs">
    {#each shown as r (r.id)}
      <span class="cof" class:off={!recipeOpen(s, r.id)} title={r.name}><CofIcon id={r.id} size={22} /><b class="num">{fmt(sy.cof[r.id])}</b><span class="sr">{r.name}</span></span>
    {/each}
  </div>
</div>

<p class="small muted intro">Aufträge stellen Cofaktoren her, auch während du weg bist. Mit ihnen kaufst du Upgrades im Synthese-Baum. Das Labor bleibt dauerhaft, auch über Generations- und Stufenwechsel.</p>

<h3 class="h">Syntheseplätze <span class="small muted">({n} von {SLOT_MAX})</span></h3>
{#each Array(SLOT_MAX) as _, i (i)}
  {@const sl = sy.slots[i]}
  {#if i < n}
    <Membrane tint={sl.order ? 'blue' : 'paper'}>
      {#if sl.order}
        {@const slow = (sl.aa ?? 0) > 0 && aaFrac < 0.98}
        <div class="row">
          <CofIcon id={sl.order} size={30} />
          <div class="grow">
            <b>{cofName(sl.order)}</b> <span class="yl num">+{fmt(recipeYield(s, sl.order))}</span>
            <Bar value={1 - sl.left / Math.max(1, sl.total)} color={COF_STYLE[sl.order].color} height={6} />
            <div class="small faint num">{#if slow && aaFrac < 0.01}wartet auf Aminosäuren{:else}noch {fmtTime(Math.ceil(sl.left / (slow ? aaFrac : 1)))}{/if}</div>
          </div>
          <button class="btn ghost small" onclick={() => cancelOrder(s, i)}>Abbrechen</button>
        </div>
        <!-- Punkt 231: Einsatz klein anzeigen, Aminosäuren mit Rate -->
        <div class="rc tiny run">
          {#each recipeCost(s, sl.order) as c (c.res)}
            {#if c.flow}<span><Amt res={RES_OF[c.res]} value={`${fmt((sl.aa ?? 0) * (slow ? aaFrac : 1))}/s`} /><span class="faint"> aus dem Zufluss</span></span>
            {:else}<Amt res={RES_OF[c.res]} value={val(c.res, c.amount)} />{/if}
          {/each}
        </div>
        {#if slow}<div class="tiny slow">Gebremst: Die Ribosomen haben Vorrang bei den Aminosäuren (Tempo {aaFrac < 0.01 ? 'unter 1' : Math.round(aaFrac * 100)} %).</div>{/if}
      {:else}
        <div class="row">
          {#if sl.last}<CofIcon id={sl.last} size={30} dim />{:else}<Icon id="synthese" size={28} />{/if}
          <div class="grow"><b>Platz {i + 1} frei</b>{#if sl.last}<div class="small muted">zuletzt {cofName(sl.last)}</div>{/if}</div>
          {#if sl.last && recipeOpen(s, sl.last)}
            {@const ok = recipeCost(s, sl.last).every((c) => c.ok)}
            <button class="btn green small" disabled={!ok} onclick={() => start(i, sl.last!)}>Nochmal</button>
          {/if}
          <button class="btn ghost small" aria-expanded={pick === i} onclick={() => pickOpen(i)}>{pick === i ? 'Zu' : 'Auftrag'}</button>
        </div>
        {#if sl.last && recipeOpen(s, sl.last)}
          <!-- Punkt 231: Einsatz, Dauer und Ertrag des letzten Auftrags; fehlende Menge rot -->
          {@const miss = recipeMissing(s, sl.last)}
          <div class="lastcost">
            <span class="rc">{#each recipeCost(s, sl.last) as c (c.res)}<span class:short={!c.ok}><Amt res={RES_OF[c.res]} value={costVal(c, sl.last)} />{#if c.flow}<span class="tiny faint"> aus dem Zufluss</span>{/if}</span>{/each}</span>
            <span class="small muted num">{fmtTime(recipeDur(s, sl.last))} · <CofIcon id={sl.last} size={16} /> +{fmt(recipeYield(s, sl.last))}</span>
            {#if miss.length > 0}<span class="tiny miss">fehlen {#each miss as m (m.res)}<Amt res={RES_OF[m.res]} value={val(m.res, m.amount)} /> {/each}</span>{/if}
          </div>
        {/if}
      {/if}
      {#if !sl.order && sl.last && !(sy.up.auto > 0)}
        <p class="hint small">↻ Mit <b>Rückkopplung</b> starten Aufträge von selbst neu. Du findest sie unten im Synthese-Baum (Ausbau).</p>
      {/if}
      {#if sy.up.auto > 0}
        <label class="rep small"><input type="checkbox" bind:checked={sl.repeat} /> Automatisch wiederholen</label>
      {/if}
      {#if !sl.order && pick === i}
        <div class="recipes">
          {#each sortedRecipes as r (r.id)}
            {@const isOpen = recipeOpen(s, r.id)}
            {@const cost = recipeCost(s, r.id)}
            {@const ok = isOpen && cost.every((c) => c.ok)}
            <div class="recipe" class:locked={!isOpen} class:dis={!ok}>
              <button class="rmain" disabled={!ok} onclick={() => start(i, r.id)}>
                <span class="rt"><CofIcon id={r.id} size={22} dim={!isOpen} /><b>{r.name}</b> <span class="yl num">+{fmt(recipeYield(s, r.id))}</span> <span class="small muted">{fmtTime(recipeDur(s, r.id))}</span></span>
                {#if isOpen}
                  <span class="rc">{#each cost as c (c.res)}<span class:short={!c.ok}><Amt res={RES_OF[c.res]} value={costVal(c, r.id)} />{#if c.flow}<span class="tiny faint"> aus dem Zufluss</span>{/if}</span>{/each}</span>
                {:else}
                  <span class="small faint">{r.need === 'stage3' ? 'Erst als Eukaryot' : 'Syntheseweg im Synthese-Baum freischalten'}</span>
                {/if}
              </button>
              <button class="ib" class:on={open[`r:${r.id}`]} aria-expanded={!!open[`r:${r.id}`]} aria-label="Erklärung {r.name}" onclick={() => toggle(`r:${r.id}`)}>i</button>
              {#if open[`r:${r.id}`]}<p class="tiny muted ri">{r.info}</p>{/if}
            </div>
          {/each}
          <div class="pnote">
            <span class="tiny faint">Feste Preise je Stufe</span>
            <button class="ib" class:on={open.preis} aria-expanded={!!open.preis} aria-label="Erklärung Preise" onclick={() => toggle('preis')}>i</button>
          </div>
          {#if open.preis}<p class="tiny muted ri">Jeder Auftrag kostet in deiner Stufe immer gleich viel. Zu Beginn einer Generation ist das spürbar, mit wachsender Zelle wird er immer günstiger. Aminosäuren zahlst du nicht vorab: Der Auftrag zweigt sie nach und nach aus dem Zustrom ab. Die Ribosomen haben Vorrang: Bleibt wenig übrig, läuft der Auftrag langsamer.</p>{/if}
        </div>
      {/if}
    </Membrane>
  {:else}
    <Membrane dim><p class="small faint">Platz {i + 1}: im Synthese-Baum freischalten (Weiterer Syntheseplatz).</p></Membrane>
  {/if}
{/each}

<!-- Punkt 227: gerichtete Evolution der Synthesewege -->
<h3 class="h">Erfahrung der Synthesewege <button class="ib" class:on={open.exp} aria-expanded={!!open.exp} aria-label="Erklärung Erfahrung" onclick={() => toggle('exp')}>i</button></h3>
{#if open.exp}<p class="tiny muted ri">Gerichtete Evolution: Jede fertige Synthese verbessert ihren Weg ein kleines Stück, dauerhaft. Pro Auftrag +{(expPer('nad') * 100).toFixed(1).replace('.', ',')} % Ertrag bei NAD⁺ (30 min); längere Aufträge zählen entsprechend mehr.{#if labGeneMult(s) > 1} Gene im Stammbaum: Ertrag aller Aufträge ×{f2(labGeneMult(s))}.{/if}</p>{/if}
<Membrane tint="paper">
  <div class="exps">
    {#each shown.filter((r) => recipeOpen(s, r.id)) as r (r.id)}
      {@const e = expProgress(s, r.id)}
      <div class="exp">
        <CofIcon id={r.id} size={22} />
        <div class="grow">
          <div class="small"><b>{r.name}</b> <span class="num gain">+{pctOf(e.bonus)}</span> <span class="tiny faint num">· {sy.exp[r.id] ?? 0} Synthesen</span></div>
          <Bar value={e.frac} color={COF_STYLE[r.id].color} height={5} />
          <div class="tiny faint num">noch {e.left} bis +{pctOf(e.bonus - (e.bonus % 0.1) + 0.1)}</div>
        </div>
      </div>
    {/each}
  </div>
</Membrane>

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
          <button class="ib" class:on={open[`u:${u.id}`]} aria-expanded={!!open[`u:${u.id}`]} aria-label="Erklärung {u.name}" onclick={() => toggle(`u:${u.id}`)}>i</button>
          <div class="fx num" style:--c={fx.res ? `var(--r-${fx.res})` : 'var(--line)'}>
            {#if fx.res}<Icon id={fx.res === 'cofaktor' ? 'synthese' : fx.res} size={16} />{/if}
            <span class="fl">{fx.label}:</span>
            {#if full}<b>{fx.now}</b>{:else}<span>{fx.now}</span> → <b class="gain">{fx.next}</b>{/if}
          </div>
          {#if nextMilestone(u.id, lvl) !== null}
            {@const ms = nextMilestone(u.id, lvl)!}
            <div class="tiny muted msn">Meilenstein Stufe {ms}: ×{f2(SYNTH_UP[u.id].ms ?? 1).replace(/,?0+$/, '')} obendrauf{#if ms === lvl + 1} <b class="gain">· nächste Stufe!</b>{/if}</div>
          {/if}
          {#if open[`u:${u.id}`]}<div class="small muted info">{u.info}</div>{/if}
        </div>
        {#if full}
          <span class="small ok">✓ ausgebaut</span>
        {:else if lock}
          <span class="small faint lock">{lock}</span>
        {:else}
          <button class="btn violet buy" disabled={!canBuyUp(s, u.id)} onclick={() => buy(u)}>
            <span class="bc"><CofIcon id={u.cof} size={20} /><b class="num">{upCost(s, u.id)}</b></span> <span class="bn">{cofName(u.cof)}</span>
          </button>
        {/if}
      </div>
    </Membrane>
  {/each}
{/each}
{#if doneCount > 0}
  <button class="btn ghost small donebtn" aria-pressed={showDone} onclick={() => (showDone = !showDone)}>{showDone ? 'Erledigte ausblenden' : `Erledigte anzeigen (${doneCount})`}</button>
{/if}
<p class="tiny faint">Aktuelle Wirkung: ATP ×{synthMult(s, 'nadpool').toFixed(2).replace('.', ',')} · DNA ×{synthMult(s, 'methyl').toFixed(2).replace('.', ',')} · Aminosäuren ×{synthMult(s, 'transaminase').toFixed(2).replace('.', ',')} · Nukleotide ×{synthMult(s, 'purin').toFixed(2).replace('.', ',')} · Biomasse ×{synthMult(s, 'glykolyse').toFixed(2).replace('.', ',')} · Enzyme ×{synthMult(s, 'ero1').toFixed(2).replace('.', ',')} · Proteine ×{synthMult(s, 'acetyl').toFixed(2).replace('.', ',')} · Lipide ×{synthMult(s, 'carboxylase').toFixed(2).replace('.', ',')}</p>

<style>
  .lock { max-width: 9em; text-align: right; flex: none; }
  .intro { margin: 0 2px 8px; line-height: 1.45; }
  /* Punkt 225: feste Kopfzeile wie im Reiter Evolution */
  .labhead { position: sticky; top: -12px; z-index: 8; margin: -12px -16px 10px; padding: 7px 12px 6px; background: var(--paper); border-bottom: 1px solid var(--line-soft); display: grid; gap: 5px; }
  .stocks { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 0.85rem; }
  .cofs { display: flex; flex-wrap: nowrap; gap: 6px; overflow: hidden; }
  .cof { display: inline-flex; align-items: center; gap: 3px; flex: none; font-size: 0.82rem; }
  .cof.off { opacity: 0.4; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .yl { font-weight: 700; color: var(--ink); margin-left: 2px; }
  .ib { flex: none; width: 26px; height: 26px; min-height: 0; padding: 0; margin-left: 4px; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font: italic 700 0.8rem/1 var(--serif); vertical-align: middle; }
  .ib.on { background: var(--ink-2); color: var(--paper); border-color: var(--ink-2); }
  .exps { display: grid; gap: 8px; }
  .exp { display: flex; align-items: center; gap: 8px; }
  .msn { margin: 0 0 2px 9px; }
  .pnote { display: flex; align-items: center; justify-content: flex-end; gap: 2px; }
  .hint { margin: 6px 0 0; padding: 6px 10px; border: 1.3px dashed var(--r-cofaktor); border-radius: 12px; background: var(--r-cofaktor-soft); line-height: 1.4; }
  .fx { margin: 4px 0 3px; padding: 1px 8px 1px 6px; border-left: 3px solid var(--c); font-size: 0.92rem; line-height: 1.4; }
  .fx :global(svg) { vertical-align: -3px; margin-right: 2px; }
  .fl { font-weight: 600; }
  .lv { white-space: nowrap; margin-left: 4px; }
  .info { font-size: 0.8rem; line-height: 1.35; }
  .bc { display: inline-flex; align-items: center; gap: 3px; }
  .bn { font-size: 0.85em; }
  .h { margin: 14px 2px 6px; }
  .row { display: flex; align-items: center; gap: 10px; }
  .grow { flex: 1; min-width: 0; }
  .rep { display: flex; align-items: center; gap: 6px; min-height: 36px; margin-top: 4px; color: var(--ink-2); }
  .rep input { width: 18px; height: 18px; accent-color: var(--sage); }
  .recipes { display: grid; gap: 6px; margin-top: 8px; }
  .recipe { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 0 4px; padding: 6px 8px 6px 10px; border: 1.3px solid var(--line); border-radius: 14px; background: var(--paper-2); }
  .recipe.dis .rmain { opacity: 0.6; }
  .recipe.locked { border-style: dashed; }
  .rmain { display: grid; gap: 3px; text-align: left; padding: 2px 0; border: none; background: none; color: var(--ink); font: inherit; min-height: 0; }
  .rt { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .recipe .ri { grid-column: 1 / -1; margin: 4px 0 0; }
  .rc { display: flex; flex-wrap: wrap; gap: 4px; white-space: nowrap; }
  /* Punkt 231: fehlende Menge rot */
  .short :global(.amt) { border-color: var(--bad); color: var(--bad); }
  .lastcost { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 6px; }
  .lastcost :global(svg) { vertical-align: -3px; }
  .miss { color: var(--bad); display: inline-flex; flex-wrap: wrap; align-items: center; gap: 3px; }
  .run { margin-top: 3px; }
  .slow { color: var(--ochre); margin-top: 2px; }
  .donebtn { display: block; margin: 8px auto 4px; }
  .ri { line-height: 1.35; margin: 0 2px; }
  .up { display: flex; align-items: center; gap: 10px; }
  .buy { flex: none; min-width: 7.5em; min-height: 40px; font-variant-numeric: tabular-nums; }
  .gain { color: var(--good); }
  .ok { color: var(--good); font-weight: 600; }
</style>

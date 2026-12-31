<script lang="ts">
  // Reiter Synthese (v0.32.0): Aufträge in Syntheseplätzen stellen Cofaktoren her, der Synthese-Baum
  // nutzt sie. Seit v0.55.0 bleibt das Labor dauerhaft.
  import { wechselText } from '../wechsel';
  import { store, toast } from '../game.svelte';
  import { fmt, fmtMass, fmtTime, type Num } from '../../core/num';
  import { fighterName, stageOf } from '../../core/tick';
  import {
    RECIPES, RECIPE, SYNTH_UPS, slotMax, slotCount, recipeOpen, recipeCost, recipeDur, recipeYield, startOrder, cancelOrder,
    upCost, upLock, labStocks, canBuyUp, buySynthUp, expProgress, expPer, labGeneMult, upCofs, upKnown,
    recipeRank, affordUps, buyAllUps, upRank, upDone, upMax, isLong, labCapOpen, sortByRank, recipeMissing,
    type CofactorId, type SynthRes, type SynthUp, type SynthUpId,
  } from '../../core/synth';
  import { onMount } from 'svelte';
  import { aminoFlowText } from '../resStatus';
  import Membrane from '../components/Membrane.svelte';
  import Amt from '../components/Amt.svelte';
  import Bar from '../components/Bar.svelte';
  import Icon from '../components/Icon.svelte';
  import QuietRow from '../components/QuietRow.svelte';
  import ListTop from '../components/ListTop.svelte';
  import { labGoal } from '../goals';
  import BuyBtn from '../components/BuyBtn.svelte';
  import { labCap, labFx, labMilestone, labName } from '../labInfo';
  import CofIcon from '../components/CofIcon.svelte';
  import { COF_STYLE } from '../cofactors';
  import { sfx } from '../sound';
  import { log } from '../log';

  const s = $derived(store.s);
  const sy = $derived(s.run.synth);
  const n = $derived(slotCount(s));
  const max = $derived(slotMax(s));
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
    // Punkt 298.6: nach Kosten = billigste oben, Gesperrtes und Erledigtes bleibt unten
    const ids = SYNTH_UPS.map((u) => u.id);
    if (s.settings.sort.lab === 'cost') ids.sort((a, b) => upCost(s, a) - upCost(s, b));
    upOrder = sortByRank(ids, (id) => { const k = upRank(s, id); return s.settings.sort.lab === 'cost' ? Math.max(1, k) : k; });
  }
  onMount(resort);
  const byOrder = <T extends { id: string }>(list: T[], order: string[]) =>
    [...list].sort((a, b) => (order.indexOf(a.id) + 1 || 999) - (order.indexOf(b.id) + 1 || 999));
  const sortedRecipes = $derived(byOrder(shown, recOrder));
  const ups = (g: SynthUp['group']) => byOrder(SYNTH_UPS.filter((u) => u.group === g && upKnown(s, u.id) && (showDone || !upDone(s, u.id))), upOrder);
  const cappedCount = $derived(labCapOpen(s) ? 0 : SYNTH_UPS.filter((u) => isLong(u.id) && upKnown(s, u.id) && upDone(s, u.id)).length);
  const doneCount = $derived(SYNTH_UPS.filter((u) => upKnown(s, u.id) && upDone(s, u.id)).length);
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
  function buyUp(u: SynthUp) {
    if (buySynthUp(s, u.id)) { sfx('buy'); log('synthUp', { id: u.id, lvl: sy.up[u.id] }); resort(); }
  }
  const nAll = $derived(affordUps(s).length);
  function buyAll() {
    const got = buyAllUps(s);
    if (got.length === 0) return;
    for (const id of got) log('synthUp', { id, lvl: sy.up[id] });
    sfx('buy'); toast(`Labor: ${got.length} × +1`, 'good'); resort();
  }
  const f2 = (x: number) => x.toFixed(2).replace('.', ',');
  const pctOf = (x: number) => `${Math.round(x * 100)} %`;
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

<!-- Punkt 240 (v0.59.0): alle Plätze in einer Karte, je Platz eine Zeile; Auftragsauswahl als dichte Liste -->
<h3 class="h">Syntheseplätze <span class="small muted">({n} von {max})</span></h3>
<Membrane tint="paper">
  <div class="slots">
  {#each sy.slots.slice(0, n) as sl, i (i)}
    <div class="slot" class:busy={!!sl.order}>
      {#if sl.order}
        {@const slow = (sl.aa ?? 0) > 0 && aaFrac < 0.98}
        <div class="srow">
          <CofIcon id={sl.order} size={26} />
          <div class="grow">
            <div class="st"><b>{cofName(sl.order)}</b> <span class="yl num">+{fmt(recipeYield(s, sl.order))}</span>
              <span class="tiny faint num tl">{#if slow && aaFrac < 0.01}wartet auf Aminosäuren{:else}noch {fmtTime(Math.ceil(sl.left / (slow ? aaFrac : 1)))}{/if}</span></div>
            <Bar value={1 - sl.left / Math.max(1, sl.total)} color={COF_STYLE[sl.order].color} height={5} />
          </div>
          {#if sy.up.auto > 0}<button class="tg" class:on={sl.repeat} aria-pressed={!!sl.repeat} aria-label="Automatisch wiederholen" title="Automatisch wiederholen" onclick={() => (sl.repeat = !sl.repeat)}>↻</button>{/if}
          <button class="tg x" aria-label="Auftrag abbrechen" title="Abbrechen" onclick={() => cancelOrder(s, i)}>✕</button>
        </div>
        <!-- Punkt 231: Einsatz klein anzeigen, Aminosäuren mit Rate -->
        <div class="rc tiny sub">
          {#each recipeCost(s, sl.order) as c (c.res)}
            {#if c.flow}<span><Amt res={RES_OF[c.res]} value={`${fmt((sl.aa ?? 0) * (slow ? aaFrac : 1))}/s`} /><span class="faint"> aus dem Zufluss</span></span>
            {:else}<Amt res={RES_OF[c.res]} value={val(c.res, c.amount)} />{/if}
          {/each}
        </div>
        {#if slow}<div class="tiny slow sub">Gebremst: Die Ribosomen haben Vorrang bei den Aminosäuren (Tempo {aaFrac < 0.01 ? 'unter 1' : Math.round(aaFrac * 100)} %).</div>{/if}
      {:else}
        {@const again = !!sl.last && recipeOpen(s, sl.last)}
        <div class="srow">
          {#if sl.last}<CofIcon id={sl.last} size={26} dim />{:else}<Icon id="synthese" size={24} />{/if}
          <div class="grow">
            <b>Platz {i + 1} frei</b>
            {#if sl.last}<div class="tiny muted">zuletzt {cofName(sl.last)}</div>{/if}
          </div>
          {#if again}
            {@const ok = recipeCost(s, sl.last!).every((c) => c.ok)}
            <button class="btn green small sb" disabled={!ok} onclick={() => start(i, sl.last!)}>Nochmal</button>
          {/if}
          {#if sy.up.auto > 0}<button class="tg" class:on={sl.repeat} aria-pressed={!!sl.repeat} aria-label="Automatisch wiederholen" title="Automatisch wiederholen" onclick={() => (sl.repeat = !sl.repeat)}>↻</button>{/if}
          <button class="btn ghost small sb" aria-expanded={pick === i} onclick={() => pickOpen(i)}>{pick === i ? 'Zu' : 'Auftrag'}</button>
        </div>
        {#if again}
          <!-- Punkt 231: Einsatz, Dauer und Ertrag des letzten Auftrags; fehlende Menge rot -->
          {@const miss = recipeMissing(s, sl.last!)}
          <div class="lastcost tiny sub">
            <span class="rc">{#each recipeCost(s, sl.last!) as c (c.res)}<span class:short={!c.ok}><Amt res={RES_OF[c.res]} value={costVal(c, sl.last!)} /></span>{/each}</span>
            <span class="muted num">{fmtTime(recipeDur(s, sl.last!))} · +{fmt(recipeYield(s, sl.last!))}</span>
            {#if miss.length > 0}<span class="miss">fehlen {#each miss as m (m.res)}<Amt res={RES_OF[m.res]} value={val(m.res, m.amount)} /> {/each}</span>{/if}
          </div>
        {/if}
        {#if pick === i}
          <div class="recipes">
            {#each sortedRecipes as r (r.id)}
              {@const isOpen = recipeOpen(s, r.id)}
              {@const cost = recipeCost(s, r.id)}
              {@const ok = isOpen && cost.every((c) => c.ok)}
              <div class="recipe" class:locked={!isOpen} class:dis={!ok}>
                <button class="rmain" disabled={!ok} onclick={() => start(i, r.id)}>
                  <CofIcon id={r.id} size={20} dim={!isOpen} />
                  <span class="rbody">
                    <span class="rt"><b>{r.name}</b> <span class="yl num">+{fmt(recipeYield(s, r.id))}</span> <span class="tiny muted num">{fmtTime(recipeDur(s, r.id))}</span></span>
                    {#if isOpen}
                      <span class="rc tiny">{#each cost as c (c.res)}<span class:short={!c.ok}><Amt res={RES_OF[c.res]} value={costVal(c, r.id)} /></span>{/each}</span>
                    {:else}
                      <span class="tiny faint">{r.need === 'stage3' ? 'Erst als Eukaryot' : 'Syntheseweg im Synthese-Baum freischalten'}</span>
                    {/if}
                  </span>
                </button>
                <button class="ib" class:on={open[`r:${r.id}`]} aria-expanded={!!open[`r:${r.id}`]} aria-label="Erklärung {r.name}" onclick={() => toggle(`r:${r.id}`)}>i</button>
                {#if open[`r:${r.id}`]}<p class="tiny muted ri">{r.info}</p>{/if}
              </div>
            {/each}
            <div class="pnote">
              <span class="tiny faint">Feste Preise je Stufe · Aminosäuren laufend aus dem Zufluss</span>
              <button class="ib" class:on={open.preis} aria-expanded={!!open.preis} aria-label="Erklärung Preise" onclick={() => toggle('preis')}>i</button>
            </div>
            {#if open.preis}<p class="tiny muted ri">Jeder Auftrag kostet in deiner Stufe immer gleich viel. Zu Beginn einer Generation ist das spürbar, mit wachsender Zelle wird er immer günstiger. Aminosäuren zahlst du nicht vorab: Der Auftrag zweigt sie nach und nach aus dem Zustrom ab. Die Ribosomen haben Vorrang: Bleibt wenig übrig, läuft der Auftrag langsamer.</p>{/if}
          </div>
        {/if}
      {/if}
    </div>
  {/each}
  </div>
  {#if sy.slots.slice(0, n).some((x) => !x.order && x.last) && !(sy.up.auto > 0)}
    <p class="hint small">↻ Mit <b>Rückkopplung</b> starten Aufträge von selbst neu. Du findest sie gleich darunter im Synthese-Baum (Ausbau).</p>
  {/if}
  {#if n < max}<p class="tiny faint more">Noch {max - n} {max - n === 1 ? 'Platz' : 'Plätze'}: im Synthese-Baum freischalten (Weiterer Syntheseplatz).</p>{/if}
</Membrane>

<!-- Punkt 293 (v0.76.0): ruhige Zeilen: Cofaktor, Name mit Stufe, Gesamtwirkung und Zuwachs, rechts der Preis; Erklärung per Tipp auf den Namen -->
<h3 class="h">Synthese-Baum</h3>
<ListTop text="Kauft je eine Stufe, billigste zuerst." n={nAll} onbuy={buyAll} list="lab" onsort={resort} />
{#each [['ausbau', 'Ausbau'], ['wirkung', 'Wirkung']] as [g, title] (g)}
  {@const list = ups(g as SynthUp['group'])}
  {#if list.length}
  <h4 class="gh">{title}</h4>
  <Membrane tint="paper">
    <div class="qlist lab">
    {#each list as u (u.id)}
      {@const lvl = sy.up[u.id] ?? 0}
      {@const lock = upLock(s, u.id)}
      {@const max = upMax(s, u.id)}
      {@const fx = labFx(u.id, lvl, `${fighterName(stageOf(s))}n`, max)}
      {@const cost = upCost(s, u.id)}
      <QuietRow title={labName(u.id)} goal={max > 1 && lvl > 0 ? labGoal(u.id, lvl, max) : undefined} dim={!!lock} focus="lab-{u.id}">
        {#snippet icon()}<CofIcon id={u.cof} size={26} dim={!!lock} />{/snippet}
        {#snippet sub()}{fx.label}{#if fx.total}{' '}<b class="gain">{fx.total}</b>{/if}{#if fx.step}{' · '}{fx.step}{/if}{/snippet}
        {#snippet buy()}
          {#if lvl >= max}<span class="done">✓</span>
          {:else if lock}<span class="tiny faint lock">{lock}</span>
          {:else}<BuyBtn ok={canBuyUp(s, u.id)} label="{u.name} kaufen: {upCofs(u.id).map((k) => `${cost} ${cofName(k)}`).join(' und ')}" onbuy={() => buyUp(u)}>
            <span class="cost">{fmt(cost)}{#each upCofs(u.id) as k (k)}<CofIcon id={k} size={17} dim={sy.cof[k] < cost} />{/each}</span></BuyBtn>{/if}
        {/snippet}
        {#snippet info()}
          {#if labName(u.id) !== u.name}<div><b>{u.name}</b></div>{/if}
          <div>{wechselText(s.prestige.stage, u.info)}</div>
          {#if labMilestone(u.id, lvl, max)}<div>{labMilestone(u.id, lvl, max)}</div>{/if}
          {#if lvl > 0 && labCap(u.id, max)}<div>{labCap(u.id, max)}</div>{/if}
        {/snippet}
      </QuietRow>
    {/each}
    </div>
  </Membrane>
  {/if}
{/each}
<!-- Punkt 302: an der Grenze sagen, wie es weitergeht -->
{#if cappedCount > 0}<p class="hint small">{cappedCount} {cappedCount === 1 ? 'Ausbau ist' : 'Ausbauten sind'} auf Stufe 100. Das Gen <b>Enzym-Kondensate</b> (Stammbaum 3) schaltet 100 weitere Stufen frei.</p>{/if}
{#if doneCount > 0}
  <button class="btn ghost small donebtn" aria-pressed={showDone} onclick={() => (showDone = !showDone)}>{showDone ? 'Erledigte ausblenden' : `Erledigte anzeigen (${doneCount})`}</button>
{/if}

<!-- Punkt 227: gerichtete Evolution der Synthesewege; seit v0.77.0 ganz unten (Punkt 297) -->
<h3 class="h">Erfahrung der Synthesewege <button class="ib" class:on={open.exp} aria-expanded={!!open.exp} aria-label="Erklärung Erfahrung" onclick={() => toggle('exp')}>i</button></h3>
{#if open.exp}<p class="tiny muted ri">Gerichtete Evolution: Jede fertige Synthese verbessert ihren Weg ein kleines Stück, dauerhaft. Pro Auftrag +{(expPer('nad') * 100).toFixed(1).replace('.', ',')} % Ertrag bei NAD⁺ (45 min); längere Aufträge zählen entsprechend mehr.{#if labGeneMult(s) > 1} Gene im Stammbaum: Ertrag aller Aufträge ×{f2(labGeneMult(s))}.{/if}</p>{/if}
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

<style>
  .lab { --qbw: 86px; }
  @media (max-width: 390px) { .lab { --qbw: 72px; } }
  .lock { width: 98px; text-align: right; flex: none; line-height: 1.25; }
  .done { flex: none; width: var(--qbw); text-align: center; color: var(--good); font-weight: 700; }
  .cost { display: inline-flex; align-items: center; gap: 4px; }
  .intro { margin: 0 2px 8px; line-height: 1.45; }
  /* Punkt 225: feste Kopfzeile wie im Reiter Evolution */
  .labhead { position: sticky; top: -12px; z-index: 8; margin: -12px -16px 10px; padding: 7px 12px 6px; background: var(--paper); border-bottom: 1px solid var(--line-soft); display: grid; gap: 5px; }
  .stocks { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 0.85rem; }
  /* Punkt 275: festes Raster, höchstens 4 Kacheln je Zeile, Zahl rechtsbündig, kein Scrollen */
  .cofs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px 6px; }
  .cof { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 3px; min-width: 0; padding: 1px 6px 1px 4px; border: 1px solid var(--line-soft); border-radius: 9px; font-size: 0.82rem; }
  .cof :global(svg) { flex: none; }
  .cof .num { white-space: nowrap; text-align: right; }
  @media (max-width: 380px) { .cof { font-size: 0.74rem; padding: 1px 4px 1px 3px; } }
  @media (max-width: 390px) { .stocks { font-size: 0.74rem; flex-wrap: nowrap; justify-content: space-between; gap: 3px; } }
  .cof.off { opacity: 0.4; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .yl { font-weight: 700; color: var(--ink); margin-left: 2px; }
  .ib { flex: none; width: 26px; height: 26px; min-height: 0; padding: 0; margin-left: 4px; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font: italic 700 0.8rem/1 var(--serif); vertical-align: middle; }
  .ib.on { background: var(--ink-2); color: var(--paper); border-color: var(--ink-2); }
  .exps { display: grid; gap: 8px; }
  .exp { display: flex; align-items: center; gap: 8px; }
  .pnote { display: flex; align-items: center; justify-content: flex-end; gap: 2px; padding: 3px 6px; border-top: 1px solid var(--line-soft); }
  .hint { margin: 8px 0 0; padding: 6px 10px; border: 1.3px dashed var(--r-cofaktor); border-radius: 12px; background: var(--r-cofaktor-soft); line-height: 1.4; }
  .h { margin: 14px 2px 6px; }
  .grow { flex: 1; min-width: 0; }
  .recipes { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; margin: 6px 0 0; border: 1.3px solid var(--line-soft); border-radius: 12px; background: var(--paper); }
  .recipe { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 4px; padding: 4px 6px 4px 8px; }
  .recipe + .recipe { border-top: 1px solid var(--line-soft); }
  .recipe.dis .rmain { opacity: 0.6; }
  .recipe.locked { opacity: 0.6; }
  .rmain { display: flex; align-items: center; gap: 7px; text-align: left; padding: 2px 0; border: none; background: none; color: var(--ink); font: inherit; min-height: 40px; }
  .rbody { display: grid; gap: 2px; min-width: 0; }
  .rt { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .recipe .ri { grid-column: 1 / -1; margin: 4px 0 0; }
  .rc { display: flex; flex-wrap: wrap; gap: 4px; white-space: nowrap; }
  /* Punkt 231: fehlende Menge rot */
  .short :global(.amt) { border-color: var(--bad); color: var(--bad); }
  .lastcost { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; }
  .lastcost :global(svg) { vertical-align: -3px; }
  .miss { color: var(--bad); display: inline-flex; flex-wrap: wrap; align-items: center; gap: 3px; }
  .slow { color: var(--ochre); margin-top: 2px; }
  .donebtn { display: block; margin: 8px auto 4px; }
  .ri { line-height: 1.35; margin: 0 2px; }
  .gain { color: var(--good); }

  /* Punkt 240 (v0.59.0): dichte Zeilen */
  .slots { display: grid; grid-template-columns: minmax(0, 1fr); }
  .slot { padding: 6px 0; }
  .slot + .slot { border-top: 1px solid var(--line-soft); }
  .srow { display: flex; align-items: center; gap: 8px; }
  .st { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 4px; font-size: 0.86rem; }
  .tl { margin-left: auto; white-space: nowrap; }
  .sub { margin: 3px 0 0 34px; }
  .sb { min-height: 34px; padding: 4px 10px; flex: none; }
  .tg { flex: none; width: 32px; height: 32px; min-height: 0; padding: 0; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font-size: 0.95rem; line-height: 1; }
  .tg.on { background: var(--sage-soft); border-color: var(--sage); color: var(--ink); }
  .tg.x { font-size: 0.8rem; }
  .more { margin: 6px 0 0; }
  .gh { margin: 8px 4px 4px; font: 600 0.78rem/1.2 var(--sans); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-2); }
</style>

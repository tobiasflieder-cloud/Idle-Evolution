<script lang="ts">
  // Reiter Synthese (v0.32.0): Aufträge in Syntheseplätzen stellen Cofaktoren her, der Synthese-Baum
  // nutzt sie. Seit v0.55.0 bleibt das Labor dauerhaft.
  import { wechselText } from '../wechsel';
  import { store } from '../game.svelte';
  import { fmt, fmtMass, fmtTime, type Num } from '../../core/num';
  import { creatureStats } from '../../core/tick';
  import {
    RECIPES, RECIPE, SYNTH_UPS, slotMax, slotCount, recipeOpen, recipeCost, recipeDur, recipeYield, startOrder, cancelOrder,
    upCost, upLock, labStocks, canBuyUp, buySynthUp, synthMult, labMult, upMultAt, nextMilestone, expProgress, expPer, labGeneMult, SYNTH_UP, upCofs, upKnown,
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
    upOrder = sortByRank(SYNTH_UPS.map((u) => u.id), (id) => upRank(s, id));
  }
  onMount(resort);
  const byOrder = <T extends { id: string }>(list: T[], order: string[]) =>
    [...list].sort((a, b) => (order.indexOf(a.id) + 1 || 999) - (order.indexOf(b.id) + 1 || 999));
  const sortedRecipes = $derived(byOrder(shown, recOrder));
  const ups = (g: SynthUp['group']) => byOrder(SYNTH_UPS.filter((u) => u.group === g && upKnown(s, u.id) && (showDone || !upDone(s, u.id))), upOrder);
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
  const COMBI: Partial<Record<SynthUpId, string>> = { pdh: 'ATP und Lipide', acp: 'Lipide und Biomasse', shmt: 'Aminosäuren und Nukleotide', sdh: 'ATP und Enzyme', myoglobin: 'Kampf und ATP' };
  interface Fx { label: string; now: string; next: string; res?: 'biomasse' | 'atp' | 'protein' | 'enzym' | 'lipid' | 'aminosaeure' | 'nukleotid' | 'dna' | 'cofaktor' }
  function upEffect(u: SynthUp, lvl: number): Fx {
    const L = s.live;
    // Schritt dieser Stufe (an Meilensteinen größer)
    const step = multAt(u, lvl + 1) / multAt(u, lvl) - 1;
    const pct = `+${step < 0.015 ? `${(step * 100).toFixed(1).replace('.', ',')} %` : pctOf(step)}`;
    /** Rate, die heute schon den Faktor der jetzigen Stufe enthält, auf die nächste Stufe hochrechnen */
    const rate = (label: string, cur: number, fmtR: (x: number) => string, res: Fx['res']): Fx => {
      const nx = (cur / multAt(u, lvl)) * multAt(u, lvl + 1);
      return { label: `${label} ${pct}`, now: fmtR(cur), next: fmtR(nx), res };
    };
    const per = (x: number) => `${fmt(x)}/s`;
    // Punkt 272: Ausbauten aus dem Genom-Strang, +1 % je Stufe auf zwei Größen
    if (u.to) return { label: `${COMBI[u.id]} +1 %`, now: `+${lvl} %`, next: `+${lvl + 1} %`, res: u.to[0] === 'kampf' ? undefined : u.to[0] === 'nukleotid' ? 'nukleotid' : u.to[0] };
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
        ? rate(wechselText(s.prestige.stage, 'Lebenspunkte je Jägerzelle'), creatureStats(s).hp, (x) => fmt(x), undefined)
        : { label: wechselText(s.prestige.stage, `Lebenspunkte der Jägerzellen ${pct}`), now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}` };
      case 'purin': return { label: `Nukleotid-Bildung ${pct}`, now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'nukleotid' };
      case 'methyl': return { label: wechselText(s.prestige.stage, `DNA beim Generationswechsel ${pct}`), now: `×${f2(multAt(u, lvl))}`, next: `×${f2(multAt(u, lvl + 1))}`, res: 'dna' };
      default: return { label: u.name, now: `${lvl}`, next: `${lvl + 1}` };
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
    <p class="hint small">↻ Mit <b>Rückkopplung</b> starten Aufträge von selbst neu. Du findest sie unten im Synthese-Baum (Ausbau).</p>
  {/if}
  {#if n < max}<p class="tiny faint more">Noch {max - n} {max - n === 1 ? 'Platz' : 'Plätze'}: im Synthese-Baum freischalten (Weiterer Syntheseplatz).</p>{/if}
</Membrane>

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

<!-- Punkt 240 (v0.59.0): je Ausbau eine Zeile: Cofaktor-Kästchen, Name und Stufe, Wirkung vorher → nachher, rechts der Preis -->
<h3 class="h">Synthese-Baum</h3>
{#each [['ausbau', 'Ausbau'], ['wirkung', 'Wirkung']] as [g, title] (g)}
  {@const list = ups(g as SynthUp['group'])}
  {#if list.length}
  <h4 class="gh">{title}</h4>
  <Membrane tint="paper">
    <div class="ups">
    {#each list as u (u.id)}
      {@const lvl = sy.up[u.id] ?? 0}
      {@const lock = upLock(s, u.id)}
      {@const full = lvl >= u.max}
      {@const fx = upEffect(u, lvl)}
      {@const want = u.id === 'auto' && !lvl && sy.slots.some((x) => x.last)}
      {@const ms = nextMilestone(u.id, lvl)}
      <div class="urow" class:locked={!!lock} class:want>
        <span class="ubox" class:own={lvl > 0} style:--c={COF_STYLE[u.cof].color}><CofIcon id={u.cof} size={18} dim={!!lock} /></span>
        <div class="grow">
          <div class="ut"><b>{u.name}</b>{#if u.max > 1} <span class="tiny muted lv num">Stufe {lvl}</span>{/if}
            <button class="ib sm" class:on={open[`u:${u.id}`]} aria-expanded={!!open[`u:${u.id}`]} aria-label="Erklärung {u.name}" onclick={() => toggle(`u:${u.id}`)}>i</button></div>
          <div class="fx num" style:--c={fx.res ? `var(--r-${fx.res})` : 'var(--line)'}>
            {#if fx.res}<Icon id={fx.res === 'cofaktor' ? 'synthese' : fx.res} size={12} />{/if}<span class="fl">{fx.label}:</span>
            {#if full}<b>{fx.now}</b>{:else}<span>{fx.now}</span> → <b class="gain">{fx.next}</b>{/if}
            {#if ms !== null && ms - lvl <= 5}<span class="msn" class:gain={ms === lvl + 1}> · Stufe {ms}: ×{f2(SYNTH_UP[u.id].ms ?? 1).replace(/,?0+$/, '')}</span>{/if}
          </div>
          {#if open[`u:${u.id}`]}<div class="tiny muted info">{wechselText(s.prestige.stage, u.info)}{#if ms !== null} Nächster Meilenstein: Stufe {ms}.{/if}</div>{/if}
        </div>
        {#if full}
          <span class="small ok">✓</span>
        {:else if lock}
          <span class="tiny faint lock">{lock}</span>
        {:else}
          <button class="buy" disabled={!canBuyUp(s, u.id)} aria-label="{u.name} kaufen: {upCofs(u.id).map((k) => `${upCost(s, u.id)} ${cofName(k)}`).join(' und ')}" onclick={() => buy(u)}>
            {#each upCofs(u.id) as k (k)}<span class="bc" class:short={u.cof2 && sy.cof[k] < upCost(s, u.id)}><b class="num">{upCost(s, u.id)}</b><CofIcon id={k} size={16} /></span>{/each}
          </button>
        {/if}
      </div>
    {/each}
    </div>
  </Membrane>
  {/if}
{/each}
{#if doneCount > 0}
  <button class="btn ghost small donebtn" aria-pressed={showDone} onclick={() => (showDone = !showDone)}>{showDone ? 'Erledigte ausblenden' : `Erledigte anzeigen (${doneCount})`}</button>
{/if}
<p class="tiny faint">Aktuelle Wirkung: ATP ×{(synthMult(s, 'nadpool') * labMult(s, 'atp')).toFixed(2).replace('.', ',')} · DNA ×{synthMult(s, 'methyl').toFixed(2).replace('.', ',')} · Aminosäuren ×{(synthMult(s, 'transaminase') * labMult(s, 'aminosaeure')).toFixed(2).replace('.', ',')} · Nukleotide ×{(synthMult(s, 'purin') * labMult(s, 'nukleotid')).toFixed(2).replace('.', ',')} · Biomasse ×{(synthMult(s, 'glykolyse') * labMult(s, 'biomasse')).toFixed(2).replace('.', ',')} · Enzyme ×{(synthMult(s, 'ero1') * labMult(s, 'enzym')).toFixed(2).replace('.', ',')} · Proteine ×{synthMult(s, 'acetyl').toFixed(2).replace('.', ',')} · Lipide ×{(synthMult(s, 'carboxylase') * labMult(s, 'lipid')).toFixed(2).replace('.', ',')}</p>

<style>
  .lock { max-width: 8em; text-align: right; flex: none; }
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
  .cof.off { opacity: 0.4; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .yl { font-weight: 700; color: var(--ink); margin-left: 2px; }
  .ib { flex: none; width: 26px; height: 26px; min-height: 0; padding: 0; margin-left: 4px; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font: italic 700 0.8rem/1 var(--serif); vertical-align: middle; }
  .ib.on { background: var(--ink-2); color: var(--paper); border-color: var(--ink-2); }
  .exps { display: grid; gap: 8px; }
  .exp { display: flex; align-items: center; gap: 8px; }
  .msn { font-size: 0.92em; color: var(--ink-3); }
  .msn.gain { color: var(--good); }
  .pnote { display: flex; align-items: center; justify-content: flex-end; gap: 2px; padding: 3px 6px; border-top: 1px solid var(--line-soft); }
  .hint { margin: 8px 0 0; padding: 6px 10px; border: 1.3px dashed var(--r-cofaktor); border-radius: 12px; background: var(--r-cofaktor-soft); line-height: 1.4; }
  .fx { margin: 2px 0 0; padding: 0 4px 0 5px; border-left: 2.5px solid var(--c); font-size: 0.72rem; line-height: 1.3; color: var(--ink-2); }
  .fx :global(svg) { vertical-align: -3px; margin-right: 2px; }
  .fl { font-weight: 600; }
  .lv { white-space: nowrap; margin-left: 4px; }
  .info { font-size: 0.8rem; line-height: 1.35; }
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
  .buy { flex: none; min-width: 7.5em; min-height: 40px; font-variant-numeric: tabular-nums; }
  .gain { color: var(--good); }
  .ok { color: var(--good); font-weight: 600; }

  /* Punkt 240 (v0.59.0): dichte Zeilen */
  .slots, .ups { display: grid; grid-template-columns: minmax(0, 1fr); }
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
  .urow { display: flex; align-items: center; gap: 8px; padding: 5px 0; }
  .urow + .urow { border-top: 1px solid var(--line-soft); }
  .urow.locked { opacity: 0.55; }
  .urow.want { background: color-mix(in srgb, var(--ochre-soft) 60%, transparent); border-radius: 10px; padding: 6px; }
  .ubox { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; border: 1.4px solid var(--c); background: color-mix(in srgb, var(--c) 10%, var(--paper)); }
  .ubox.own { background: color-mix(in srgb, var(--c) 26%, var(--paper)); }
  .ut { display: flex; align-items: center; flex-wrap: wrap; gap: 0 4px; line-height: 1.2; font-size: 0.84rem; }
  .ib.sm { width: 20px; height: 20px; margin-left: 0; font-size: 0.66rem; }
  .buy { flex: none; display: inline-flex; align-items: center; justify-content: flex-end; gap: 3px; min-width: 4em; min-height: 34px; padding: 2px 9px; font-size: 0.85rem; border-radius: 999px; border: 1.4px solid var(--line); background: var(--violet-soft); color: var(--ink); font-family: var(--sans); font-variant-numeric: tabular-nums; }
  .bc { display: inline-flex; align-items: center; gap: 2px; }
  .bc + .bc { margin-left: 4px; }
  .bc.short { color: var(--bad); }
  .buy:disabled { opacity: 0.4; background: var(--paper-2); }
</style>

<script lang="ts">
  import { store } from '../game.svelte';
  import { BOOST_LABEL, type StructureDef, type StructureId, type BoostKind } from '../../core/data';
  import { quoteStructure, buyStructure, structureVisible, structureUnlocked, unlockStructure, nextMilestone, milestonesBetween, canSpecialize, quotePath, pathLevel, pathUnlocked, pathGate, structuresOf, unlockCostOf, type PathId } from '../../core/actions';
  import { stageOf } from '../../core/tick';
  import { structIcon } from '../resources';
  import { toast, flashRes, cellFx } from '../game.svelte';
  import { sfx } from '../sound';
  import Bar from '../components/Bar.svelte';
  import { fmt, fmtMass, fmtFactor } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import CellCanvas from '../components/CellCanvas.svelte';
  import CellZoom from '../components/CellZoom.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Amt from '../components/Amt.svelte';
  import FxMark from '../components/FxMark.svelte';
  import CellTypes from '../components/CellTypes.svelte';
  import { cellTypesOf, quoteCell, quoteCellLevel, quoteFruit } from '../../core/actions';
  import UpgradesView from '../components/UpgradesView.svelte';
  import { specialPathsActive } from '../../core/actions';
  import AutoBadge from '../components/AutoBadge.svelte';
  import { effectOf, hintText, mainEffect, tileWarn } from '../structInfo';
  import { log } from '../log';
  import { wechselText } from '../wechsel';

  const ALL_PATHS: { id: PathId; name: string }[] = [
    { id: 'eff', name: 'Ertrag' },
    { id: 'eco', name: 'Sparsamkeit' },
    { id: 'special', name: 'Spezial' },
  ];

  /** Strukturen mit einer Zeile Wirkung und möglichem Hinweis: zweite Zeile bleibt frei, damit nichts springt */
  const HINTED: StructureId[] = ['ribosom', 'chaperon', 'fettsaeure'];
  const SHORT: Record<PathId, string> = { eff: '↑', eco: '↓', special: '✦' };
  const LABEL: Record<PathId, string> = { eff: 'Ertrag', eco: 'Sparsamkeit', special: 'Spezial' };

  const s = $derived(store.s);
  const stage = $derived(stageOf(s));
  /** Feedback 147: Spezialpfad erst als Eukaryot */
  const PATHS = $derived(ALL_PATHS.filter((p) => p.id !== 'special' || specialPathsActive(s)));
  const visible = $derived(structuresOf(s).filter((d) => structureVisible(s, d.id)));
  const starting = $derived(s.run.structures.zytoplasma.count === 0);
  const firstCost = $derived(quoteStructure(s, 'zytoplasma').cost.toNumber());

  /** Zeitpunkt des letzten Kaufs: kurz danach öffnet ein Tipp auf den Namen keine Upgrades (Feedback 158) */
  let lastBuy = 0;
  let zoomOpen = $state(false);
  function buy(id: StructureId) {
    lastBuy = performance.now();
    const first = id === 'zytoplasma' && starting;
    const before = s.run.structures[id].count;
    if (!buyStructure(s, id)) return;
    sfx('buy');
    if (first) toast('Der Stoffwechsel läuft! Biomasse wächst jetzt von selbst.', 'good');
    for (const m of milestonesBetween(id, before, s.run.structures[id].count, stage)) {
      toast(`★ ${m.name}: ${Object.entries(m.boosts).map(([k, v]) => `${BOOST_LABEL[k as BoostKind]} ${k === 'o2' ? `+${v}` : fmtFactor(v!)}`).join(', ')}`, 'good');
      flashRes(...Object.keys(m.boosts).map((k) => BOOST_RES[k as BoostKind]));
      cellFx(id, 'milestone'); // jedes Erreichen leuchtet kurz auf (Feedback 159)
      sfx('milestone');
    }
  }

  /** Welche Ressource in der Leiste aufleuchtet, wenn ein Meilenstein diesen Wert verstärkt */
  const BOOST_RES: Record<BoostKind, string> = {
    biomass: 'biomasse', amino: 'aminosaeure', uptake: 'atp', ribo: 'protein', protOut: 'protein', plasmid: 'biomasse', nukDna: 'dna', loot: 'beutereste', fold: 'enzym', lipid: 'lipid', golgi: 'enzym', o2: 'atp', hydro: 'hydrolase', detox: 'lipid',
  };

  function unlock(d: StructureDef) {
    if (unlockStructure(s, d.id)) { toast(`Neu: ${d.name}`, 'good'); sfx('milestone'); }
  }

  // Zellansicht beim Scrollen (Punkt 285, v0.73.0): Die Zelle scrollt bis auf einen schmalen Streifen weg (negatives
  // `top` am festen Kasten). Die Höhe im Layout bleibt gleich, darum springt beim Umschalten nichts.
  // Antippen des Streifens klappt sie wieder auf, bis weiter gescrollt wird.
  const STRIP = 44;
  let peek = $state(false);
  let compact = $state(false);
  /** Unterreiter: Strukturen oder alle Upgrades (Feedback 115) */
  const verbund = $derived(stage >= 4);
  /** v0.69.0: im Verbund kommt „Zelltypen“ dazu */
  const view = $derived(store.cellView === 'typen' && !verbund ? 'struct' : store.cellView);
  const anyCell = $derived(quoteFruit(s).ok || cellTypesOf(s).some((id) => quoteCell(s, id, 1).ok || quoteCellLevel(s, id, 1).ok));
  function setView(v: 'struct' | 'typen' | 'up') { if (store.cellView !== v) log('tab', { id: 'zelle-' + v }); store.cellView = v; }
  /** Antippen einer Strukturkarte: in den Reiter „Upgrades“ zu dieser Struktur springen (Feedback 131) */
  function openUp(id: StructureId) {
    log('win', { name: 'up-' + id });
    store.upOpen = { id, col: 'info' };
    setView('up');
    store.focus = 'up-' + id;
  }
  /** Sprung in die Upgrades nur über den Namen mit „›“, nicht direkt nach einem Kauf (Fehltipp, Feedback 158) */
  function nameClick(id: StructureId) {
    if (performance.now() - lastBuy < 500) return;
    openUp(id);
  }
  const anyUpgrade = $derived(visible.some((d) => structureUnlocked(s, d.id) && hasUpgrade(d)));
  const pinned = $derived(view === 'struct' || starting);
  /** Zelle zum Streifen eingeklappt */
  const folded = $derived(compact && !peek);
  /** Höhe der festen Zellansicht: darunter klebt die ×1/×10/Max-Auswahl (Feedback 112) */
  let pinH = $state(0);
  $effect(() => {
    const main = document.querySelector('main');
    if (!main) return;
    let queued = false, last = main.scrollTop;
    const check = () => {
      queued = false;
      const y = main.scrollTop;
      const next = pinH > 0 && y > pinH - STRIP - 24;
      if (next !== compact) compact = next;
      if (peek && (!next || Math.abs(y - last) > 60)) peek = false;
      if (!peek) last = y;
    };
    const on = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    check();
    main.addEventListener('scroll', on, { passive: true });
    return () => main.removeEventListener('scroll', on);
  });

  /** Ist hinter „Upgrades“ etwas bezahlbar und freigeschaltet? */
  function hasUpgrade(d: StructureDef): boolean {
    for (const p of PATHS) {
      if (!d[p.id] || !pathUnlocked(s, d.id, p.id) || pathGate(s, d.id, p.id)) continue;
      if (quotePath(s, d.id, p.id, 1)?.ok) return true;
    }
    return !!d.spec && canSpecialize(s, d.id).ok;
  }

</script>

<!-- Im Unterreiter Zelltypen steht stattdessen das kleine Kolonie-Bild, unter Upgrades nur die Tabelle -->
{#if pinned}
<div class="cellpin" bind:clientHeight={pinH} style:top="{folded ? STRIP - pinH - 12 : -12}px">
  <CellCanvas />
  <!-- Lupe: Zelle im Vollbild betrachten (Feedback 159); Antippen der Zelle selbst nimmt weiter Nahrung auf -->
  <button class="zoombtn" onclick={() => { zoomOpen = true; log('win', { name: 'zellzoom' }); }} aria-label="Zelle vergrößert ansehen">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2" /><path d="M15 15l6 6M10 7v6M7 10h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
  </button>
  {#if folded}<button class="strip small" onclick={() => (peek = true)}><Icon id="zytoplasma" size={24} /> <span>{verbund ? 'Verbund' : 'Zelle'} · tippen zum Aufklappen</span> <span aria-hidden="true">▾</span></button>{/if}
</div>
{/if}
{#if zoomOpen}<CellZoom {stage} onclose={() => (zoomOpen = false)} />{/if}

{#if starting}
  <Membrane tint="ochre" pulse>
    <h3>Tippe auf {verbund ? 'den Verbund' : 'die Zelle'}</h3>
    <p class="small muted">
      Jeder Tipp nimmt Nahrung auf, die sofort zu Biomasse wird. Mit dem ersten <b>Zytoplasma</b>
      läuft der Stoffwechsel von selbst.{#if stage === 2}{' '}Die Zelle ist jetzt viel größer: Alles kostet mehr, aber alle Gene wirken weiter.{:else if verbund}{' '}Der Verbund aus vielen Zellen braucht mehr von allem, aber alle Gene wirken weiter.{:else if stage >= 3}{' '}Als Eukaryot ist die Zelle noch einmal viel größer: Alles kostet mehr, aber alle Gene wirken weiter.{/if}
    </p>
    <Bar value={s.run.biomass.toNumber() / firstCost} color="var(--ochre)" height={10} />
    <div class="small muted num prog"><Amt res="biomasse" value={fmtMass(s.run.biomass)} /> von {fmtMass(firstCost)} für das erste Zytoplasma</div>
  </Membrane>
{/if}

<div class="row-head sticky" style:top="{(!pinned ? 0 : folded ? STRIP : compact || peek ? pinH : STRIP) - 12}px">
  <!-- Unterreiter (Feedback 115) und Kaufmenge in einer Zeile, ohne Umbruch (Feedback 165) -->
  <div class="hl">
  <div class="seg2 head" class:three={verbund} role="tablist" aria-label="Ansicht">
    <button class:on={view === 'struct'} role="tab" aria-selected={view === 'struct'} onclick={() => setView('struct')}>{verbund ? 'Kern' : 'Strukturen'}</button>
    {#if verbund}<button class:on={view === 'typen'} role="tab" aria-selected={view === 'typen'} onclick={() => setView('typen')}>Zelltypen{#if anyCell}<span class="dot2" aria-label="etwas bezahlbar"></span>{/if}</button>{/if}
    <button class:on={view === 'up'} role="tab" aria-selected={view === 'up'} onclick={() => setView('up')}>Upgrades{#if anyUpgrade}<span class="dot2" aria-label="etwas bezahlbar"></span>{/if}</button>
  </div>
  {#if view !== 'up'}<BuyAmount compact area="struct" />{/if}
  </div>
</div>
{#if view === 'up'}
  <UpgradesView onjump={() => setView('struct')} />
{:else if view === 'typen'}
  <CellTypes />
{:else}
{#if verbund}<p class="small muted kern">Jeder Ausbau gilt für alle Kernzellen.</p>{/if}
<!-- Auto-Kauf (Feedback 117, Punkt 215/220): nur Abzeichen; ein- und ausschalten im Menü „Automatisierung“ -->

<!-- Punkt 285 A: Kacheln in zwei Spalten; Name antippen öffnet die Upgrades -->
<div class="tiles">
{#each visible as d (d.id)}
  {@const st = s.run.structures[d.id]}
  {#if !structureUnlocked(s, d.id)}
    {@const uc = unlockCostOf(s, d.id)}
    <div class="tile locked" data-focus="struct-{d.id}" class:dim={s.run.biomass.lt(uc)}>
      <div class="name"><span class="lockicon"><Icon id={structIcon(d.id, stage)} size={26} /></span><b class="nm" class:lg={d.name.length > 14}>{d.name}</b></div>
      <div class="tiny muted short">{wechselText(stage, d.short)}</div>
      <button class="btn buy" data-tip="unlock-{d.id}" disabled={s.run.biomass.lt(uc)} onclick={() => unlock(d)}><span class="costs"><span>Freischalten</span><Amt res="biomasse" value={fmtMass(uc)} /></span></button>
    </div>
  {:else}
    {@const q = quoteStructure(s, d.id)}
    {@const h = effectOf(s, d).hint}
    {@const nm = nextMilestone(d.id, st.count, stage)}
    {@const prev = [...(d.milestones ?? [])].reverse().find((m) => m.at <= st.count)?.at ?? 0}
    {@const two = !!q.lipids && q.lipids.gt(0)}
    {@const lines = mainEffect(s, d)}
    {@const warn = tileWarn(s, d, h)}
    <div class="tile" data-focus="struct-{d.id}">
      <button class="name" onclick={() => nameClick(d.id)} aria-label="{d.name}, {st.count} Stück: Upgrades öffnen">
        <Icon id={structIcon(d.id, stage)} size={26} />
        <b class="nm" class:lg={d.name.length > 10}>{d.name}</b><span class="count num">{st.count}</span>
        {#if hasUpgrade(d)}<span class="dot" aria-label="Upgrade bezahlbar"></span>{/if}
      </button>
      <!-- alle Wirkungen in ein bis zwei festen Zeilen (Punkt 301). Fehlt etwas, steht es rot darunter: in der zweiten Zeile,
           bei zwei Zeilen Wirkung statt des Meilensteins -->
      <div class="tiny main" class:hold={HINTED.includes(d.id)} title={hintText(h)}>{#each lines as line}<span class="ml">{#each line as g}{#if 'fx' in g}<FxMark fx={g.fx} value={g.value} />{:else}<Amt res={g.res} value={g.value} />{/if}{/each}</span>{/each}{#if warn && lines.length < 2}<span class="warn">{warn}</span>{/if}</div>
      <div class="marks tiny">
        {#each PATHS.filter((p) => d[p.id]) as p (p.id)}
          {@const open = pathUnlocked(s, d.id, p.id)}
          <span class="mark" class:ok={open && !pathGate(s, d.id, p.id) && quotePath(s, d.id, p.id, 1)?.ok} class:off={!open} title="{LABEL[p.id]}{open ? ` Stufe ${pathLevel(s, d.id, p.id)}` : ': gesperrt'}">{SHORT[p.id]}{open ? pathLevel(s, d.id, p.id) : '–'}</span>
        {/each}
        {#if d.spec && st.spec}<span class="mark star" title={d.spec.name}>★{st.specLvl || 1}</span>{/if}
        <AutoBadge k={d.id} mini />
      </div>
      <button class="btn green buy" disabled={!q.ok} onclick={() => buy(d.id)}>
        +{q.n || 1} <span class="costs" class:two class:long={fmtMass(q.cost).length > 7}><span class:short={s.run.biomass.lt(q.cost)}><Amt res="biomasse" value={fmtMass(q.cost)} /></span>{#if two}<span class:short={q.lipids!.gt(s.run.lipids)}><Amt res="lipid" value={fmt(q.lipids!)} /></span>{/if}</span>
      </button>
      {#if warn && lines.length > 1}<div class="msrow warn" title={hintText(h)}>{warn}</div>{:else}<div class="msrow num" class:none={!nm} title={nm ? `Nächster Meilenstein: ${nm.name} bei ${nm.at}` : ''}>{#if nm}<span class="msbar"><span style:width="{((st.count - prev) / (nm.at - prev)) * 100}%"></span></span><span class="mst">★ {st.count} / {nm.at}</span>{/if}</div>{/if}
    </div>
  {/if}
{/each}
</div>

{/if}


<style>
  /* Zelle fest oben im Reiter */
  .cellpin {
    position: sticky;
    top: -12px;
    z-index: 3;
    margin: -12px -16px 4px;
    padding: 6px 16px 4px;
    background: var(--paper);
    background-image: var(--bg-image);
    border-bottom: 1px solid var(--line-soft);
  }
  .cellpin :global(.cellbox) { height: 24dvh; width: 100%; max-height: 220px; }
  .strip { position: absolute; left: 0; right: 0; bottom: 0; height: 44px; display: flex; align-items: center; gap: 8px; padding: 0 16px; border: 0; border-bottom: 1px solid var(--line-soft); background: radial-gradient(ellipse at 30% 50%, color-mix(in srgb, var(--sage) 22%, var(--paper)), var(--paper) 75%); color: var(--ink-2); font-weight: 600; text-align: left; }
  .strip span:nth-of-type(1) { flex: 1; }
  .kern { margin: 0 2px 8px; }
  .prog { margin-top: 4px; text-align: right; }
  .zoombtn {
    position: absolute; right: 10px; top: 10px; z-index: 1; width: 44px; height: 44px; display: grid; place-items: center;
    border-radius: 50%; border: 1.3px solid var(--line); background: color-mix(in srgb, var(--paper) 70%, transparent); color: var(--cell-line);
  }
  .row-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; margin: 8px 2px 8px; }
  .seg2 { display: inline-flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; }
  .seg2 button { border: none; background: transparent; padding: 6px 12px; min-height: 36px; font-weight: 700; font-family: var(--serif); font-size: 1rem; position: relative; }
  .seg2 button + button { border-left: 1px solid var(--ink-3); }
  .seg2 .on { background: var(--ochre-soft); }
  .hl { display: flex; flex-wrap: nowrap; justify-content: space-between; align-items: center; gap: 6px; width: 100%; min-width: 0; }
  .seg2.head { flex: none; }
  .seg2.head button { font-size: 0.9rem; padding: 4px 8px; min-height: 32px; }
  .seg2.head.three button { font-size: 0.82rem; padding: 4px 6px; }
  .dot2 { position: absolute; top: 3px; right: 3px; width: 9px; height: 9px; border-radius: 50%; background: var(--r-atp); }
  .row-head.sticky { position: sticky; z-index: 2; margin: 0 -16px 8px; padding: 6px 18px; background: var(--paper); border-bottom: 1px solid var(--line-soft); }
  /* Kacheln (Punkt 285): zwei gleich breite Spalten, alle Zeilen mit fester Höhe */
  .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .tile { position: relative; min-width: 0; display: grid; grid-template-rows: 32px minmax(20px, 1fr) 20px 42px 12px; gap: 4px; border: 1.2px solid color-mix(in srgb, var(--line) 60%, transparent); border-radius: 14px; background: var(--paper-2); padding: 6px 8px 7px; }
  .tile.locked { border-style: dashed; grid-template-rows: 32px minmax(0, 1fr) 42px; }
  .tile.dim { opacity: 0.6; }
  .name { display: flex; gap: 5px; align-items: center; background: none; border: none; padding: 0; min-height: 32px; text-align: left; min-width: 0; color: var(--ink); }
  /* die ganze Kachel öffnet die Upgrades, nur der Kauf-Knopf liegt darüber */
  button.name::after { content: ''; position: absolute; inset: 0; border-radius: 14px; }
  .name :global(svg) { flex: none; }
  .nm { flex: 1; min-width: 0; overflow: hidden; max-height: 32px; font-family: var(--serif); font-size: 0.94rem; line-height: 1.05; font-weight: 600; hyphens: auto; }
  .nm.lg { font-size: 0.8rem; }
  .count { flex: none; font-variant-numeric: tabular-nums; font-weight: 700; font-size: 0.9rem; }
  .short { line-height: 1.3; }
  .main { display: grid; align-content: center; gap: 3px; white-space: nowrap; overflow: hidden; color: var(--ink-2); }
  .ml { display: flex; gap: 3px; align-items: center; height: 20px; overflow: hidden; }
  .main.hold { min-height: 43px; }
  .warn { display: block; min-width: 0; color: var(--bad); font-size: 0.68rem; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .msrow.warn { display: block; line-height: 13px; }
  .main { font-size: 0.68rem; letter-spacing: -0.01em; }
  .main :global(.amt) { flex: none; font-size: 0.64rem; padding: 0 4px 0 2px; }
  .marks { display: flex; gap: 3px; align-items: center; overflow: hidden; white-space: nowrap; }
  .mark { flex: none; font-size: 0.68rem; padding: 0 4px; border-radius: 6px; background: color-mix(in srgb, var(--ink) 13%, transparent); color: var(--ink-2); font-weight: 600; line-height: 18px; font-variant-numeric: tabular-nums; }
  @media (max-width: 380px) { .marks { gap: 2px; } .mark { padding: 0 3px; font-size: 0.65rem; } }
  .mark.ok { background: color-mix(in srgb, var(--good) 26%, transparent); color: var(--good); }
  .mark.off { opacity: 0.55; }
  .mark.star { color: var(--accent); }
  .buy { position: relative; z-index: 1; width: 100%; min-width: 0; overflow: hidden; min-height: 42px; padding: 2px 6px; font-size: 0.82rem; display: inline-flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  /* Punkt 298.1: der Preis ist die eine große Zahl der Kachel */
  .costs:not(.two):not(.long) :global(.amt) { font-size: 1rem; }
  .buy :global(.amt) { padding-left: 4px; padding-right: 6px; }
  .costs { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; line-height: 1.15; }
  .costs.two :global(.amt) { font-size: 0.74rem; line-height: 1.15; }
  .costs.long :global(.amt) { font-size: 0.7rem; }
  .tile.locked .costs { align-items: center; }
  .lockicon { filter: grayscale(1); opacity: 0.6; display: grid; }
  .dot {
    display: inline-block;
    flex: none;
    position: absolute; top: 4px; right: 4px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--r-atp);
    box-shadow: 0 0 8px var(--r-atp);
    animation: blink 1.4s ease-in-out infinite;
  }
  @keyframes blink { 50% { opacity: 0.45; } }
  .msrow { display: flex; align-items: center; gap: 6px; height: 12px; }
  .mst { flex: none; font-size: 0.64rem; line-height: 1; color: var(--accent); white-space: nowrap; }
  .msbar { flex: 1; min-width: 16px; height: 4px; border-radius: 99px; background: color-mix(in srgb, var(--sage) 20%, transparent); overflow: hidden; }
  .msbar span { display: block; height: 100%; background: var(--sage); border-radius: 99px; }
  p { line-height: 1.45; }
  /* Punkt 238 (v0.58.0): fehlende Ressource im Kauf-Knopf rot markiert, kein Text in der Karte */
  .costs .short :global(.amt) { border-color: var(--bad); color: var(--bad); }
</style>

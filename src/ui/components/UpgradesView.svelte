<script lang="ts">
  // Reiter „Upgrades“ der Zellübersicht als Tabelle (Punkt 285 C, v0.73.0): eine Zeile je Struktur, eine Spalte je Pfad.
  // Tippen auf eine Stufe kauft +1, langer Druck (oder ein Tipp auf etwas, das noch nicht geht) klappt darunter Wirkung und
  // Preis auf. Ein Tipp auf den Namen zeigt, was die Struktur leistet, ihre Meilensteine und die Biologie.
  import { onMount } from 'svelte';
  import { wechselText } from '../wechsel';
  import ListTop from './ListTop.svelte';
  import { store, cellFx, toast } from '../game.svelte';
  import { structuresOf, structureVisible, structureUnlocked, pathUnlocked, pathLevel, pathLock, quotePath, buyPath, pathRes, specBiomass, specProteins, pathGate, canSpecialize, specialPathsActive, affordCount, buyAffordable, type PathId } from '../../core/actions';
  import { stageOf } from '../../core/tick';
  import { ECO, type StructureDef, type StructureId } from '../../core/data';
  import { effectOf, hintBad, hintText } from '../structInfo';
  import { RES, structIcon, type ResId } from '../resources';
  import { fmt, fmtMass } from '../../core/num';
  import { sfx } from '../sound';
  import Icon from './Icon.svelte';
  import Amt from './Amt.svelte';
  import PathRow from './PathRow.svelte';
  import SpecBlock from './SpecBlock.svelte';
  import ImpactLine from './ImpactLine.svelte';
  import EcoGain from './EcoGain.svelte';
  import Boosts from './Boosts.svelte';

  type Col = PathId | 'spec';
  let { onjump }: { onjump?: () => void } = $props();
  const s = $derived(store.s);
  const stage = $derived(stageOf(s));
  const PATHS: PathId[] = $derived(specialPathsActive(s) ? ['eff', 'eco', 'special'] : ['eff', 'eco']);
  const all = $derived(structuresOf(s).filter((d) => structureVisible(s, d.id) && structureUnlocked(s, d.id) && (PATHS.some((p) => d[p]) || d.spec)));
  /** Punkt 298.6: nach Kosten = Struktur mit dem billigsten Upgrade zuerst. Neu sortiert wird nur beim Öffnen, beim Umschalten und nach „Alle +1“ */
  let order = $state<StructureId[]>([]);
  function resort() {
    if (s.settings.sort.up !== 'cost') { order = []; return; }
    const low = (d: StructureDef) => Math.min(...PATHS.map((p) => { const q = d[p] && pathUnlocked(s, d.id, p) && !pathGate(s, d.id, p) ? quotePath(s, d.id, p, 1) : null; return q && q.n > 0 ? q.cost.toNumber() : Infinity; }));
    order = all.map((d, i) => ({ id: d.id, i, c: low(d) })).sort((a, b) => (a.c === b.c ? a.i - b.i : a.c - b.c)).map((x) => x.id);
  }
  onMount(resort);
  const rows = $derived(order.length ? [...all].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99)) : all);
  const COL: Record<Col, string> = { eff: '↑ Ertrag', eco: '↓ Spar', special: '✦ Spezial', spec: '★ Umbau' };
  const cols = $derived<Col[]>([...PATHS, ...(rows.some((d) => d.spec) ? (['spec'] as const) : [])]);

  type Look = 'none' | 'lock' | 'ok' | 'dear' | 'full';
  /** Preis der nächsten Stufe unter der Zahl (Punkt 287) */
  type Price = { res: ResId; text: string };
  function price(d: StructureDef, c: Col, look: Look): Price | null {
    if (look === 'none' || look === 'full') return null;
    if (c === 'spec') {
      // zwei Währungen, aber nur Platz für eine: die, die gerade fehlt, sonst die Proteine
      const bio = specBiomass(s, d.id), prot = specProteins(s, d.id);
      return s.run.proteins.gte(prot) && s.run.biomass.lt(bio) ? { res: 'biomasse', text: fmtMass(bio) } : { res: 'protein', text: fmt(prot) };
    }
    if (!pathUnlocked(s, d.id, c)) return null;
    const q = quotePath(s, d.id, c, 1);
    return q && q.n > 0 ? { res: pathRes(s, c), text: fmt(q.cost) } : null;
  }
  /** Zustand einer Zelle: gibt es nicht, gesperrt, bezahlbar, zu teuer, ausgebaut; `knick`: über der Knickstufe */
  function cell(d: StructureDef, c: Col): { look: Look; text: string; knick: boolean } {
    if (c === 'spec') {
      if (!d.spec) return { look: 'none', text: '–', knick: false };
      const st = s.run.structures[d.id];
      const cs = canSpecialize(s, d.id);
      const text = st.spec ? `★${st.specLvl || 1}` : '★';
      return { look: cs.ok ? 'ok' : cs.reason?.startsWith('Zu wenig') ? 'dear' : 'lock', text, knick: false };
    }
    if (!d[c]) return { look: 'none', text: '–', knick: false };
    const text = String(pathLevel(s, d.id, c));
    if (!pathUnlocked(s, d.id, c) || pathGate(s, d.id, c)) return { look: 'lock', text, knick: false };
    const q = quotePath(s, d.id, c, 1);
    const knick = c === 'eco' && pathLevel(s, d.id, c) >= ECO.knick;
    return { look: !q || q.n === 0 ? 'full' : q.ok ? 'ok' : 'dear', text, knick };
  }
  const SAY: Record<Look, string> = { none: 'gibt es nicht', lock: 'gesperrt', ok: 'bezahlbar, tippen kauft eine Stufe', dear: 'zu teuer', full: 'voll ausgebaut' };

  const open = $derived(store.upOpen);
  function toggle(id: StructureId, col: Col | 'info') { store.upOpen = open?.id === id && open.col === col ? null : { id, col }; }
  // ---------- Langer Druck ----------
  let timer: ReturnType<typeof setTimeout> | undefined;
  let held = false, px = 0, py = 0;
  function down(e: PointerEvent, id: StructureId, c: Col) {
    held = false; px = e.clientX; py = e.clientY;
    clearTimeout(timer);
    timer = setTimeout(() => { held = true; store.upOpen = { id, col: c }; }, 450);
  }
  function move(e: PointerEvent) { if (Math.abs(e.clientX - px) + Math.abs(e.clientY - py) > 12) clearTimeout(timer); }
  const stop = () => clearTimeout(timer);
  $effect(() => stop);
  function tap(d: StructureDef, c: Col) {
    stop();
    if (held) { held = false; return; }
    if (c !== 'spec' && cell(d, c).look === 'ok') { if (buyPath(s, d.id, c, 1)) sfx('buy'); return; }
    toggle(d.id, c); // auch der Umbau: erst Wirkung und Preis zeigen
  }
  function bulk(kinds: PathId[]) {
    const n = buyAffordable(s, kinds);
    if (n > 0) { sfx('buy'); toast(`${n} ${n === 1 ? 'Upgrade' : 'Upgrades'} +1`, 'good'); resort(); }
  }
  const nAll = $derived(affordCount(s, PATHS));
  const nEff = $derived(affordCount(s, ['eff']));
  /** Spezialisierung: Effekt in der Zelle (Feedback 47) */
  function specialized(id: StructureId) { cellFx(id, 'spec'); sfx('spec'); }
  let more = $state(false);
</script>

<ListTop text="Kauft je eine Stufe, billigste zuerst." n={nAll} onbuy={() => bulk(PATHS)} list="up" onsort={resort}>
  {#snippet more()}<button class="btn violet only" disabled={nEff === 0} onclick={() => bulk(['eff'])}><span>Nur Ertrag +1</span><b class="num">{nEff}</b></button>{/snippet}
</ListTop>
<div class="wrap" style:--n={cols.length}>
  <div class="tr head tiny"><span class="nm"></span>{#each cols as c (c)}<span class="th">{COL[c]}</span>{/each}</div>
  {#each rows as d (d.id)}
    {@const st = s.run.structures[d.id]}
    <section class="grp" class:sel={open?.id === d.id} data-focus="up-{d.id}">
      <div class="tr">
        <button class="nm" aria-expanded={open?.id === d.id && open.col === 'info'} onclick={() => toggle(d.id, 'info')}><Icon id={structIcon(d.id, stage)} size={20} /><b>{d.name}</b></button>
        {#each cols as c (c)}
          {@const x = cell(d, c)}
          {@const pr = price(d, c, x.look)}
          {#if x.look === 'none'}<span class="cell none">–</span>
          {:else}
            <button class="cell num {x.look}" class:knick={x.knick} class:on={open?.id === d.id && open.col === c} aria-label="{d.name}, {COL[c]}: Stufe {x.text}, {SAY[x.look]}{pr ? `, nächste Stufe ${pr.text} ${RES[pr.res].name}` : ''}"
              onpointerdown={(e) => down(e, d.id, c)} onpointermove={move} onpointerup={stop} onpointercancel={stop} onpointerleave={stop} oncontextmenu={(e) => e.preventDefault()} onclick={() => tap(d, c)}>
              <span class="lv">{#if x.look === 'lock'}<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2M3 7h10v7H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg>{/if}{#if x.look !== 'lock' || x.text !== '0'}{x.text}{/if}{#if x.look === 'full' || x.knick}<span class="ck" aria-hidden="true">✓</span>{/if}</span>
              {#if pr}<span class="pr"><Icon id={RES[pr.res].icon} size={10} />{pr.text}</span>{/if}
            </button>
          {/if}
        {/each}
      </div>
      {#if open?.id === d.id}
        <div class="ex">
          {#if open.col === 'info'}
            {@const ef = effectOf(s, d)}
            {@const ms = d.milestones ?? []}
            <div class="small eff"><b class="num">{st.count} ×</b> {#each ef.segs as g}{#if typeof g === 'string'}<span>{g}</span>{:else}<Amt res={g.res} value={g.value} />{/if}{/each}</div>
            {#if ef.hint}<div class="small" class:bad={hintBad(ef.hint)} class:muted={!hintBad(ef.hint)}>{hintText(ef.hint)}</div>{/if}
            {#if st.count > 0}<div class="small imp1"><ImpactLine id={d.id} what="struct" n={1} /></div>{/if}
            {#if d.eco && pathUnlocked(s, d.id, 'eco')}<EcoGain id={d.id} label="nächste Spar-Stufe" />{/if}
            <button class="more small" onclick={() => (more = !more)} aria-expanded={more}>{more ? '▾' : '▸'} Meilensteine {ms.filter((m) => st.count >= m.at).length}/{ms.length} · Biologie</button>
            {#if more}
              <p class="small muted info">{wechselText(stage, `${d.short}. ${d.info}`)}</p>
              <ul class="ms">
                {#each ms as m (m.at)}
                  {@const ok = st.count >= m.at}
                  <li class:ok>
                    <div class="pline"><b>{ok ? '✓ ' : ''}{m.name}</b><span class="small num">{ok ? `ab ${m.at}` : `${st.count}/${m.at}`}</span></div>
                    <div class="small"><Boosts boosts={m.boosts} /></div>
                    <div class="small faint">{m.info}</div>
                  </li>
                {/each}
              </ul>
            {/if}
          {:else if open.col === 'spec'}
            {#if d.spec}<SpecBlock id={d.id} {onjump} onspecialized={specialized} />{/if}
          {:else if d[open.col] && (open.col !== 'special' || PATHS.includes('special'))}
            <PathRow id={d.id} p={open.col} {onjump} />
          {:else}
            <p class="small muted">{pathLock(s, d.id, open.col)}</p>
          {/if}
        </div>
      {/if}
    </section>
  {/each}
</div>
<p class="tiny muted leg"><span class="g">Grün</span> bezahlbar · grau zu teuer · <span class="v">lila ✓</span> Knick erreicht oder voll. Klein darunter der Preis der nächsten Stufe. Tippen kauft +1, gedrückt halten zeigt die Wirkung.</p>

<style>
  /* Bis vier Spalten passt alles; darüber waagerecht wischbar mit fester Namensspalte */
  .wrap { overflow-x: auto; overscroll-behavior-x: contain; margin: 0 -8px; padding: 0 8px; scrollbar-width: none; --cw: clamp(48px, 14.5vw, 68px); }
  .wrap::-webkit-scrollbar { display: none; }
  .tr { display: grid; grid-template-columns: minmax(92px, 1fr) repeat(var(--n), var(--cw)); gap: 5px; align-items: center; min-width: calc(92px + var(--n) * (var(--cw) + 5px)); }
  .head { padding: 0 6px 4px; color: var(--ink-2); font-weight: 600; }
  .th { text-align: center; }
  .grp { border: 1.2px solid color-mix(in srgb, var(--line) 60%, transparent); border-radius: 13px; background: var(--paper-2); padding: 0 6px; margin-bottom: 5px; min-width: max-content; }
  .grp { min-width: calc(104px + var(--n) * (var(--cw) + 5px)); box-sizing: border-box; }
  .grp.sel { border-color: var(--ochre); }
  .tr > .nm { position: sticky; left: 0; z-index: 1; min-width: 0; }
  button.nm { display: flex; align-items: center; gap: 5px; min-height: 44px; padding: 0; border: 0; background: var(--paper-2); color: var(--ink); text-align: left; }
  .nm :global(svg) { flex: none; }
  .nm b { min-width: 0; font-size: 0.8rem; line-height: 1.12; overflow-wrap: anywhere; hyphens: auto; }
  .cell { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-height: 42px; min-width: 0; padding: 0 2px; border-radius: 10px; border: 1.4px solid var(--line-soft); background: none; color: var(--ink-3); font-weight: 700; font-size: 0.9rem; touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .lv { display: inline-flex; align-items: center; gap: 2px; line-height: 1.15; }
  /* Preis der nächsten Stufe: nie umbrechen, drei gültige Stellen */
  .pr { display: inline-flex; align-items: center; gap: 1px; font-size: 0.66rem; font-weight: 600; line-height: 1.1; white-space: nowrap; letter-spacing: -0.02em; }
  @media (max-width: 390px) { .pr { font-size: 0.6rem; letter-spacing: -0.035em; } }
  .cell.none { border: 0; opacity: 0.6; }
  .cell.lock { border-style: dashed; opacity: 0.75; }
  .cell.ok { border-color: var(--good); color: var(--good); background: color-mix(in srgb, var(--good) 11%, transparent); }
  .cell.full, .cell.knick { border-color: var(--violet); color: color-mix(in srgb, var(--accent) 60%, var(--ink-3)); }
  .cell.knick.ok { color: var(--accent); background: color-mix(in srgb, var(--violet) 26%, transparent); }
  .cell.on { outline: 2px solid var(--ochre); outline-offset: 1px; }
  .ck { font-size: 0.72rem; }
  .ex { padding: 4px 4px 9px; border-top: 1px dashed var(--line-soft); display: grid; gap: 4px; max-width: calc(100vw - 48px); position: sticky; left: 0; line-height: 1.45; }
  .eff { display: flex; flex-wrap: wrap; gap: 2px 4px; align-items: center; }
  .imp1 { min-height: 1.45em; overflow: hidden; }
  .bad { color: var(--bad); }
  .only { width: 100%; min-height: 36px; margin: 0 0 8px; padding: 2px 12px; display: flex; justify-content: space-between; align-items: center; font-size: 0.82rem; }
  .leg { line-height: 1.45; }
  .leg .g { color: var(--good); font-weight: 700; }
  .leg .v { color: var(--accent); font-weight: 700; }
  .more { background: none; border: none; padding: 4px 0 0; color: var(--ink-2); font-weight: 600; min-height: 34px; text-align: left; }
  .info { margin: 2px 0 6px; line-height: 1.45; }
  .ms { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
  .ms li { border-left: 3px solid var(--ink-3); padding-left: 8px; }
  .ms li.ok { border-color: var(--sage); }
  .pline { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
</style>

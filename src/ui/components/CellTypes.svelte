<script lang="ts">
  // v0.69.0: Unterreiter „Zelltypen“ im Reiter Verbund (Stufe 4): kleines, einklappbares Kolonie-Bild und eine kompakte
  // Kaufliste. Links die Zellteilung (Biomasse), rechts die Stufe des Typs (cAMP), Kaufmenge aus der Kopfzeile.
  import { store, toast } from '../game.svelte';
  import { CELL_LEVEL, CELL_TYPES, type CellTypeId } from '../../core/data';
  import { autoKey, autoUnlocked, buyAmountOf, buyCell, buyCellLevel, quoteCell, quoteCellLevel } from '../../core/actions';
  import { cellCount, cellFactor } from '../../core/tick';
  import { fmt, fmtArea, fmtMass, fmtFactor } from '../../core/num';
  import type { ResId } from '../resources';
  import { sfx } from '../sound';
  import Amt from './Amt.svelte';
  import AutoBadge from './AutoBadge.svelte';
  import BulkBar from './BulkBar.svelte';
  import CellCanvas from './CellCanvas.svelte';
  import FruitCard from './FruitCard.svelte';
  import HabitatRow from './HabitatRow.svelte';
  import Icon from './Icon.svelte';

  const s = $derived(store.s);
  const L = $derived(s.live);
  const want = $derived(buyAmountOf(s, 'struct'));
  let info = $state<string | null>(null);
  const COLOR: Record<CellTypeId, string> = { fress: 'var(--r-biomasse)', energie: 'var(--r-atp)', speicher: 'var(--r-lipid)', signal: 'var(--r-camp)', wander: 'var(--r-reichweite)', schutz: 'var(--r-beutereste)' };
  function rate(id: CellTypeId): { res: ResId; value: string } | null {
    switch (id) {
      case 'fress': return { res: 'biomasse', value: `${fmtMass(L.cells.bio)}/s` };
      case 'energie': return { res: 'atp', value: `${fmt(L.cells.atp)}/s` };
      case 'speicher': return { res: 'lipid', value: `${fmt(L.cells.lipid)}/s` };
      case 'signal': return { res: 'camp', value: `${fmt(L.cells.camp, 2)}/s` };
      case 'wander': return { res: 'reichweite', value: `${fmtArea(L.reachRate * 3600)}/h` };
      default: return null;
    }
  }
  function divide(id: CellTypeId) { if (buyCell(s, id, want)) sfx('buy'); }
  function level(id: CellTypeId, name: string) {
    if (!buyCellLevel(s, id, want)) return;
    sfx('buy');
    toast(`${name}: Stufe ${s.run.cells[id].lvl}`, 'good');
  }
</script>

<section class="colony">
  <button class="chead" aria-expanded={s.settings.colony} onclick={() => (store.s.settings.colony = !store.s.settings.colony)}>
    <b>Kolonie</b><span class="small muted num">{cellCount(s).toLocaleString('de-DE')} Zellen und der Kern</span><span class="arr" aria-hidden="true">{s.settings.colony ? '▾' : '▸'}</span>
  </button>
  {#if s.settings.colony}<div class="mini"><CellCanvas zoom /></div>{/if}
</section>

<FruitCard />
<HabitatRow />

<BulkBar kinds={['cell', 'cellLvl']} />

{#each CELL_TYPES as d (d.id)}
  {#if d.soon}
    <div class="row soon" style:--c={COLOR[d.id]}>
      <Icon id={d.id} size={30} />
      <div class="grow"><b>{d.name}</b><div class="small muted">{d.short}</div></div>
      <span class="chip small">kommt bald</span>
    </div>
  {:else}
    {@const c = s.run.cells[d.id]}
    {@const q = quoteCell(s, d.id, want)}
    {@const ql = quoteCellLevel(s, d.id, want)}
    {@const r = rate(d.id)}
    <div class="row on" style:--c={COLOR[d.id]} data-focus="cell-{d.id}">
      <div class="head">
        <Icon id={d.id} size={26} />
        <div class="grow">
          <div class="nm"><b>{d.name}</b> <span class="count num">{c.n}</span><span class="rt">{#if r}<Amt res={r.res} value={r.value.replace(/(,\d)\d(?=e\d)/, '$1')} />{/if}</span></div>
          <div class="nm small muted"><span class="sh">{d.short}</span>{#if autoUnlocked(s)}<span class="rt"><AutoBadge k={autoKey.cell(d.id)} /></span>{/if}</div>
        </div>
        <button class="qm" aria-label="Was sind {d.name}?" aria-expanded={info === d.id} onclick={() => (info = info === d.id ? null : d.id)}>?</button>
      </div>
      {#if info === d.id}<p class="small">{d.info}{#if d.id === 'speicher' && L.cells.buffer > 0}{' '}<b>Gerade decken sie {fmt(L.cells.buffer)} ATP/s aus ihren Reserven.</b>{/if}</p>{/if}
      <div class="btns">
        <button class="btn green pbtn" disabled={!q.ok} onclick={() => divide(d.id)}><span class="pl">Teilen +{q.n || 1}</span><span class="pc"><Amt res="biomasse" value={fmtMass(q.cost)} /></span></button>
        <button class="btn pbtn camp" disabled={!ql.ok} onclick={() => level(d.id, d.name)}><span class="pl">{fmtFactor(cellFactor(s, d.id) * Math.pow(CELL_LEVEL.mult, ql.n || 1))} statt {fmtFactor(cellFactor(s, d.id))}</span><span class="pc"><Amt res="camp" value={fmt(ql.cost)} /><span class="lvl">Stufe {c.lvl} → {c.lvl + (ql.n || 1)}</span></span></button>
      </div>
    </div>
  {/if}
{/each}
<p class="small muted foot">Eine Stufe gilt für alle Zellen des Typs, auch für spätere. Alle Typen arbeiten von selbst.</p>

<style>
  .colony { margin: 0 0 8px; border: 1.3px solid var(--line-soft); border-radius: 18px; overflow: hidden; }
  .chead { display: flex; align-items: baseline; gap: 8px; width: 100%; min-height: 40px; padding: 6px 12px; background: none; border: none; color: var(--ink); text-align: left; }
  .chead .arr { margin-left: auto; color: var(--ink-2); }
  .mini { position: relative; height: 132px; }
  .row { border: 1.3px solid var(--line-soft); border-left: 3px solid var(--c); border-radius: 16px; padding: 8px 10px; margin: 0 0 8px; background: var(--paper-2); }
  .row.soon { display: flex; align-items: center; gap: 10px; opacity: 0.6; border-style: dashed; border-left-width: 3px; }
  .chip { flex: none; border: 1px solid var(--ink-3); border-radius: 999px; padding: 1px 8px; color: var(--ink-2); }
  .head { display: flex; align-items: center; gap: 8px; }
  .grow { flex: 1; min-width: 0; line-height: 1.3; }
  .nm { display: flex; align-items: center; gap: 6px; }
  .rt { margin-left: auto; flex: none; }
  .sh { min-width: 0; }
  @media (max-width: 380px) { .head { gap: 6px; } .nm b { font-size: 0.94rem; } }
  .count { color: var(--c); font-weight: 700; }
  .qm { flex: none; width: 32px; height: 32px; border-radius: 50%; border: 1.3px solid var(--line-soft); background: none; color: var(--ink-2); font-weight: 700; }
  .btns { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); gap: 6px; margin-top: 7px; }
  .btns .btn { min-width: 0; margin: 0; padding: 4px 6px; }
  .btn.camp:not(:disabled) { border-color: var(--r-camp); background: var(--r-camp-soft); }
  p { margin: 6px 2px 0; line-height: 1.45; }
  .foot { margin: 4px 2px 12px; }
</style>

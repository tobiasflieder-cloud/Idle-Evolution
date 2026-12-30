<script lang="ts">
  // Ein Upgrade-Pfad (Ertrag, Sparsamkeit, Spezial) einer Struktur: Stufe, Wirkung, Kosten, Kaufknopf.
  // Aufgeklappt unter einer Zeile der Upgrade-Tabelle (Punkt 285).
  import { store } from '../game.svelte';
  import { BOOST_LABEL, ECO, ecoFactor, OXY, type StructureId } from '../../core/data';
  import { quotePath, buyPath, pathLevel, pathLock, pathGateObj, pathRes, structDef, GROEL_LOCK, riboEffIdle, type PathId } from '../../core/actions';
  import Icon from './Icon.svelte';
  import { atpPerUnit } from '../../core/tick';
  import { fmt, fmtFactor } from '../../core/num';
  import GateButton from './GateButton.svelte';
  import Amt from './Amt.svelte';
  import ImpactLine from './ImpactLine.svelte';
  import EcoGain from './EcoGain.svelte';
  import { sfx } from '../sound';
  import AutoBadge from './AutoBadge.svelte';

  let { id, p, onjump }: { id: StructureId; p: PathId; onjump?: () => void } = $props();
  const s = $derived(store.s);
  const d = $derived(structDef(s, id));
  const NAME: Record<PathId, string> = { eff: 'Ertrag', eco: 'Sparsamkeit', special: 'Spezial' };
  const MAIN_LABEL: Record<StructureId, string> = {
    zytoplasma: 'Biomasse + Aminosäuren', membran: 'Zuckeraufnahme', ribosom: 'Proteinsynthese', geissel: 'Beute je Sieg', chaperon: 'Faltung', plasmid: 'Bonus', nukleoid: 'Bonus', fettsaeure: 'Lipid-Aufnahme', golgi: 'Golgi-Wirkung', globin: 'ATP der Atmung', lysosom: 'Hydrolasen', ser: 'Lipid-Synthese',
  };
  const e = $derived(d[p]!);
  const lvl = $derived(pathLevel(s, id, p));
  const lock = $derived(pathLock(s, id, p));
  const q = $derived(quotePath(s, id, p, 1));
  const gate = $derived(pathGateObj(s, id, p));
  /** Wirkung des Kaufs */
  function fx(n: number): string {
    if (p === 'eco') return `ATP-Bedarf ${fmtFactor(ecoFactor(lvl + n) / ecoFactor(lvl))}`;
    if (p === 'special') return `${fmtFactor(Math.pow(e.mult, n))} ${BOOST_LABEL[d.special!.kind]}`;
    if (id === 'globin') return `ATP-Schritt je Meilenstein ${fmtFactor((1 + OXY.globinAff * (lvl + n)) / (1 + OXY.globinAff * lvl))}`; // Punkt 283
    return `${fmtFactor(Math.pow(e.mult, n))} ${MAIN_LABEL[id]}`;
  }
</script>

<div class="prow">
  <div class="ptop">
    <div class="pinfo">
      <b>{NAME[p]}</b> <span class="small muted">· {e.label} · Stufe {lvl}</span>
      {#if p === 'eco'}<div class="small faint">jetzt {fmt(atpPerUnit(s, id))} ATP/s pro Stück{lvl >= ECO.knick && q && q.n > 0 ? ` · ab Stufe ${ECO.knick} schwächer` : ''}</div>{/if}
    </div>
    <!-- Punkt 241: Ertrag-Pfade laufen mit Ras/MAPK automatisch; hier nur das Abzeichen -->
    {#if p === 'eff'}<AutoBadge k={'eff:' + id} />{/if}
  </div>
  {#if p === 'eff' && id === 'ribosom' && !lock && riboEffIdle(s)}
    <!-- Punkt 286: ehrlich sagen, dass die Stufe gerade kaum etwas bringt -->
    <div class="small wait">Bringt gerade kaum etwas: Den Ribosomen fehlen Aminosäuren. Auto und „Alle bezahlbaren +1“ warten damit.</div>
  {/if}
  {#if lock === GROEL_LOCK}
    <!-- Punkt 200: vor groEL Enzym-Symbol und Hinweis statt eines Preises -->
    <button class="btn blocked" disabled><Icon id="enzym" size={16} /> <span class="need">{lock}</span></button>
  {:else if lock}
    <button class="btn blocked" disabled><span class="need">{lock}</span>{#if q}<span class="pc">dann <Amt res={pathRes(s, p)} value={fmt(q.cost)} /></span>{/if}</button>
  {:else if !q || q.n === 0}
    <span class="small ok">✓ voll ausgebaut</span>
  {:else if gate}
    <GateButton {gate} {onjump}><Amt res={pathRes(s, p)} value={fmt(q.cost)} /></GateButton>
  {:else}
    <button class="btn rose pbtn" class:afford={q.ok} disabled={!q.ok} onclick={() => buyPath(s, id, p, 1) && sfx('buy')}>
      <span class="pl"><b class="fx">{fx(q.n)}</b></span>
      <span class="pc"><Amt res={pathRes(s, p)} value={fmt(q.cost)} /><span class="lvl">Stufe {lvl} → {lvl + q.n}</span></span>
    </button>
    {#if p !== 'eco'}<div class="imp1"><ImpactLine {id} what={p} n={q.n} /></div>{/if}
  {/if}
  {#if p === 'eco' && q && q.n > 0}<EcoGain {id} />{/if}
</div>

<style>
  .prow { display: grid; gap: 4px; padding: 6px 0; border-top: 1px dashed var(--line-soft); }
  .prow:first-of-type { border-top: none; }
  .ptop { display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; }
  .btn { justify-self: start; min-width: 12em; }
  /* Vorschau einzeilig, damit Knöpfe darunter beim schnellen Kaufen nicht wandern (Feedback 158) */
  .imp1 { min-height: 1.45em; overflow: hidden; }
  .imp1 :global(.imp) { flex-wrap: nowrap; overflow: hidden; }
  .btn.afford { box-shadow: 0 0 0 2px color-mix(in srgb, var(--good) 45%, transparent); }
  .wait { color: var(--warn); }
  .fx { color: var(--good); }
  .ok { color: var(--good); font-weight: 600; }
</style>

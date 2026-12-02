<script lang="ts">
  // Upgrades-Ansicht einer Struktur: Upgrade-Pfade zum Kaufen, Spezialisierung, Meilensteine, kurze Erklärung.
  import { store, toast } from '../game.svelte';
  import { GENE, BOOST_LABEL, type StructureId } from '../../core/data';
  import { canSpecialize, specialize, quotePath, buyPath, pathLevel, pathUnlocked, pathGateObj, gateMissing, pathRes, specProteins, specGate, structDef, specBiomass, type PathId } from '../../core/actions';
  import { stageOf } from '../../core/tick';
  import { structIcon } from '../resources';
  import GateButton from './GateButton.svelte';
  import { sfx } from '../sound';
  import { atpPerUnit, ecoFactor } from '../../core/tick';
  import { fmt, fmtMass, fmtFactor } from '../../core/num';
  import Icon from './Icon.svelte';
  import Amt from './Amt.svelte';
  import Bar from './Bar.svelte';
  import Vesicle from './Vesicle.svelte';
  import Boosts from './Boosts.svelte';

  let { id, onclose, onspecialized }: { id: StructureId; onclose: () => void; onspecialized?: (id: StructureId) => void } = $props();
  const s = $derived(store.s);
  const d = $derived(structDef(s, id));
  const stage = $derived(stageOf(s));
  const st = $derived(s.run.structures[id]);
  let showAll = $state(false);
  let showInfo = $state(false);

  const PATHS: { id: PathId; name: string; gene?: 'relA' | 'paralog' }[] = [
    { id: 'eff', name: 'Ertrag' },
    { id: 'eco', name: 'Sparsamkeit', gene: 'relA' },
    { id: 'special', name: 'Spezial', gene: 'paralog' },
  ];

  /** Wirkung eines Pfad-Kaufs, direkt auf dem Knopf (Feedback 46) */
  function pathFx(p: PathId): string {
    const e = d[p]!;
    if (p === 'eco') { const l = pathLevel(s, id, 'eco'); return `ATP-Bedarf ${fmtFactor(ecoFactor(l + 1) / ecoFactor(l))}`; }
    if (p === 'special') return `${fmtFactor(e.mult)} ${BOOST_LABEL[d.special!.kind]}`;
    return `${fmtFactor(e.mult)} ${MAIN_LABEL[id]}`;
  }
  const MAIN_LABEL: Record<StructureId, string> = {
    zytoplasma: 'Biomasse + Aminosäuren', membran: 'Zuckeraufnahme', ribosom: 'Proteinsynthese', geissel: 'Erreichbarer Zucker', chaperon: 'Faltung', plasmid: 'Bonus', nukleoid: 'Bonus', fettsaeure: 'Lipid-Aufnahme', golgi: 'Golgi-Wirkung',
  };

  function doSpecialize() {
    if (specialize(s, id)) {
      toast(`${d.name} → ${d.spec!.name}`, 'good');
      onspecialized?.(id);
    }
  }
</script>

<Vesicle {onclose}>
  <div class="vhead">
    <Icon id={structIcon(id, stage)} size={46} />
    <div>
      <h2>{d.name} <span class="count num">{st.count}</span></h2>
      {#if st.spec && d.spec}<div class="small spec-on">Spezialisiert: {d.spec.name}</div>{/if}
    </div>
  </div>
  {#if id === 'geissel'}<p class="small">Geißeln {stage === 2 ? '' : '(Chemotaxis) '}machen mehr Zucker erreichbar. Aufgenommen wird immer der kleinere Wert aus <b>erreichbarem Zucker</b> und <b>Transport der Membran</b>: jetzt <Amt res="glukose" value="{fmt(s.live.envSupply)}/s" /> erreichbar, <Amt res="glukose" value="{fmt(s.live.transportCap)}/s" /> Transport.</p>{/if}
  <p class="small muted">{d.short} <button class="link" onclick={() => (showInfo = !showInfo)}>{showInfo ? 'weniger' : 'mehr zur Biologie'}</button></p>
  {#if showInfo}<p class="small">{d.info}</p>{/if}

  {#if PATHS.some((p) => d[p.id])}
    <h3 class="h">Upgrades</h3>
    {#each PATHS.filter((p) => d[p.id]) as p (p.id)}
      {@const e = d[p.id]!}
      {@const lvl = pathLevel(s, id, p.id)}
      {@const open = pathUnlocked(s, id, p.id)}
      {@const q = quotePath(s, id, p.id)}
      <div class="prow">
        <div class="pinfo">
          <b>{p.name}</b> <span class="small muted">· {e.label} · Stufe {lvl}</span>
          {#if p.id === 'eco'}<div class="small faint">jetzt {fmt(atpPerUnit(s, id))} ATP/s pro Stück</div>{/if}
        </div>
        {#if !open}
          <button class="btn blocked" disabled><span class="need">Gen <i>{GENE[p.gene!].name}</i> nötig</span>{#if q}&nbsp;· dann <Amt res="protein" value={fmt(q.cost)} />{/if}</button>
        {:else if !q || q.n === 0}
          <span class="small ok">✓ voll ausgebaut</span>
        {:else if q && pathGateObj(s, id, p.id)}
          <GateButton gate={pathGateObj(s, id, p.id)!} onjump={onclose}><Amt res={pathRes(s, p.id)} value={fmt(q.cost)} /></GateButton>
        {:else if q}
          <button class="btn rose" disabled={!q.ok} onclick={() => buyPath(s, id, p.id) && sfx('buy')}>
            <b class="fx">{pathFx(p.id)}</b> · <Amt res={pathRes(s, p.id)} value={fmt(q.cost)} />
            <span class="lvl">Stufe {lvl} → {lvl + 1}</span>
          </button>
        {/if}
      </div>
    {/each}
  {/if}

  {#if d.spec}
    {@const sp = d.spec}
    {@const cs = canSpecialize(s, id)}
    <h3 class="h">Spezialisierung</h3>
    <div class="path spec" class:done={st.spec}>
      <div class="pline"><b>{sp.name}</b><span class="small"><Boosts boosts={sp.boosts} /></span></div>
      <div class="small faint">{sp.info} Gilt bis zum nächsten Generationswechsel.</div>
      {#if st.spec}
        <div class="small spec-on">✓ Umgebaut</div>
      {:else}
        {#if specGate(s, id)}
          <GateButton gate={specGate(s, id)!} extra={st.count < sp.at ? ` und ${sp.at} ${d.name} (du hast ${st.count})` : ''} onjump={onclose}><Amt res="biomasse" value={fmtMass(specBiomass(s, id))} /> <Amt res="protein" value={fmt(specProteins(s, id))} /></GateButton>
        {:else if st.count < sp.at}
          <Bar value={st.count / sp.at} color="var(--violet)" height={5} />
          <button class="btn blocked" disabled>
            <span class="need">Noch {sp.at - st.count} {d.name}</span>&nbsp;· dann <Amt res="biomasse" value={fmtMass(specBiomass(s, id))} /> <Amt res="protein" value={fmt(specProteins(s, id))} />
          </button>
        {:else}
          <button class="btn violet" disabled={!cs.ok} onclick={doSpecialize}>
            Umbauen · <Amt res="biomasse" value={fmtMass(specBiomass(s, id))} /> <Amt res="protein" value={fmt(specProteins(s, id))} />
          </button>
        {/if}
      {/if}
    </div>
  {/if}

  {#if d.milestones?.length}
    {@const all = d.milestones}
    {@const reachedN = all.filter((m) => st.count >= m.at).length}
    {@const shown = showAll ? all : all.filter((m) => st.count < m.at).slice(0, 3)}
    <h3 class="h">Meilensteine <span class="small muted">({reachedN} von {all.length} erreicht)</span></h3>
    <ul class="ms">
      {#each shown as m (m.at)}
        {@const reached = st.count >= m.at}
        <li class:reached>
          <div class="pline">
            <b>{reached ? '✓ ' : ''}{m.name}</b>
            <span class="small num">{reached ? `ab ${m.at}` : `${st.count}/${m.at}`}</span>
          </div>
          <div class="small"><Boosts boosts={m.boosts} /></div>
          <div class="small faint">{m.info}</div>
        </li>
      {/each}
    </ul>
    {#if all.length > shown.length || showAll}
      <button class="btn ghost small" onclick={() => (showAll = !showAll)}>{showAll ? 'Weniger anzeigen' : `Alle ${all.length} anzeigen`}</button>
    {/if}
  {/if}

  <button class="btn" onclick={onclose}>Schließen</button>
</Vesicle>

<style>
  .vhead { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
  .count {
    font-family: var(--sans);
    font-size: 0.85rem;
    background: var(--paper-2);
    border: 1px solid var(--ink-3);
    border-radius: 999px;
    padding: 1px 8px;
    vertical-align: 3px;
  }
  .h { margin: 14px 0 8px; }
  .path { border: 1px dashed var(--ink-3); border-radius: 16px; padding: 8px 10px; margin-bottom: 8px; display: grid; gap: 4px; }
  .path.spec { border-color: var(--violet); }
  .path.done { background: color-mix(in srgb, var(--violet-soft) 50%, transparent); }
  .pline { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; flex-wrap: wrap; }
  .spec-on { color: var(--accent); font-weight: 600; }
  .btn { display: inline-flex; align-items: center; gap: 4px; justify-self: start; flex-wrap: wrap; }
  .prow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed var(--line-soft); }
  .pinfo { min-width: 160px; flex: 1; }
  .prow .blocked { flex: 1 1 100%; justify-content: flex-start; }
  .fx { color: var(--good); }
  .ok { color: var(--good); font-weight: 600; }
  .lvl { font-size: 0.72rem; font-weight: 500; opacity: 0.75; flex-basis: 100%; text-align: left; }
  .link { background: none; border: none; padding: 0; color: var(--accent); text-decoration: underline; font-size: inherit; }
  .ms { list-style: none; padding: 0; margin: 0 0 12px; display: grid; gap: 6px; }
  .ms li { border-left: 3px solid var(--ink-3); padding-left: 8px; }
  .ms li.reached { border-color: var(--sage); }
  p { line-height: 1.45; }
</style>

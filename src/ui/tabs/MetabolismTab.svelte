<script lang="ts">
  import { store, toast } from '../game.svelte';
  import { SINKS, ENZYMES, PROD, type SinkId } from '../../core/data';
  import { buyEnzyme, enzymeAvailable } from '../../core/actions';
  import { fmt } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';

  const s = $derived(store.s);
  const L = $derived(s.live);
  const ratio = $derived(L.atpDemand > 0 ? L.atpSupply / L.atpDemand : 1);
  const bottleneck = $derived(L.envSupply < L.transportCap ? 'Nahrungsangebot (mehr Geißeln oder Amylase)' : 'Transportkapazität (mehr Membran)');

  const sinkVisible = (id: SinkId) =>
    id === 'wachstum' ||
    (id === 'protein' && s.run.structures.ribosom.count > 0) ||
    (id === 'bewegung' && s.run.structures.geissel.count > 0) ||
    (id === 'kampf' && s.run.creatures > 0);

  const prioLabel = ['aus', 'sehr niedrig', 'niedrig', 'mittel', 'hoch', 'sehr hoch'];
  function enzyme(id: (typeof ENZYMES)[number]['id']) {
    const firstCombat = id === 'amylase' && s.prestige.generation === 1;
    if (buyEnzyme(s, id) && firstCombat) toast('Die Stärkequelle lockt Konkurrenten an! Neu: Kampf', 'info');
  }

  function setPrio(id: SinkId, d: number) {
    const p = s.settings.priorities;
    p[id] = Math.max(0, Math.min(5, p[id] + d));
  }
</script>

<h2 class="h">Energie</h2>
<Membrane tint="ochre" pulse>
  <div class="atp">
    <Icon id="atp" size={40} />
    <div class="grow">
      <div class="big num">{fmt(L.atpSupply)} <span class="small muted">von {fmt(L.atpDemand)} ATP/s benötigt</span></div>
      <Bar value={ratio} color={ratio >= 1 ? 'var(--sage)' : 'var(--ochre)'} height={12} />
    </div>
  </div>
  <p class="small muted">
    ATP wird nicht gelagert: Es ist eine Leistung pro Sekunde. Die Glykolyse liefert netto 2 ATP pro Glukose.
    {#if ratio < 1}<br /><b class="warn">Zu wenig Energie, Prozesse laufen langsamer.</b> Engpass: {bottleneck}.{/if}
  </p>
  <div class="small flow">
    <span>Zuckeraufnahme <b class="num">{fmt(L.sugarUptake)}/s</b></span>
    <span class="faint">Transport {fmt(L.transportCap)}/s · Angebot {fmt(L.envSupply)}/s</span>
  </div>
</Membrane>

<h3 class="h">Verteilung nach Priorität</h3>
<Membrane>
  {#each SINKS.filter((x) => sinkVisible(x.id)) as k (k.id)}
    <div class="sink">
      <div class="sname">
        <b>{k.name}</b>
        <span class="small faint">{k.info}</span>
        <Bar value={L.sinkEff[k.id]} color={L.sinkEff[k.id] >= 1 ? 'var(--sage)' : 'var(--ochre)'} height={7} />
        <span class="small muted num">{fmt(L.sinkDemand[k.id] * L.sinkEff[k.id])} / {fmt(L.sinkDemand[k.id])} ATP/s</span>
      </div>
      <div class="stepper">
        <button class="btn ghost" aria-label="weniger" onclick={() => setPrio(k.id, -1)}>−</button>
        <span class="prio small">{prioLabel[s.settings.priorities[k.id]]}</span>
        <button class="btn ghost" aria-label="mehr" onclick={() => setPrio(k.id, 1)}>+</button>
      </div>
    </div>
  {/each}
</Membrane>

<h3 class="h">Baustoffe</h3>
<Membrane tint="rose">
  <div class="res">
    <div><Icon id="aminosaeure" size={26} /> Aminosäuren <b class="num">{fmt(s.run.amino)}</b> <span class="small muted num">{L.aminoRate >= 0 ? '+' : ''}{fmt(L.aminoRate)}/s</span></div>
    <div><Icon id="protein" size={26} /> Proteine <b class="num">{fmt(s.run.proteins)}</b> <span class="small muted num">+{fmt(L.proteinRate)}/s</span></div>
    {#if s.run.highestWave > 0}
      <div><Icon id="beutereste" size={26} /> Beutereste <b class="num">{fmt(s.run.loot)}</b> {#if L.lootDigest > 0}<span class="small muted num">−{fmt(L.lootDigest)}/s verdaut</span>{/if}</div>
    {/if}
    {#if s.run.enzymes.nuklease}
      <div><Icon id="nukleotid" size={26} /> Nukleotide <b class="num">{fmt(s.run.nucleotides)}</b></div>
    {/if}
  </div>
  <p class="small muted">{PROD.aminoPerProtein} Aminosäuren ergeben eine Einheit Protein.</p>
</Membrane>

<h3 class="h">Enzyme</h3>
{#each ENZYMES as e (e.id)}
  {@const has = s.run.enzymes[e.id]}
  {@const avail = enzymeAvailable(s, e.id)}
  <Membrane tint={has ? 'sage' : 'paper'} dim={!avail}>
    <div class="enz">
      <Icon id="enzym" size={34} />
      <div class="grow">
        <h3>{e.name} {#if has}<span class="small ok">✓ aktiv</span>{/if}</h3>
        <p class="small muted">{avail ? e.info : `Braucht Beutereste: erst Welle ${e.requiresWave} besiegen.`}</p>
      </div>
    </div>
    {#if !has && avail}
      <button class="btn rose" disabled={s.run.proteins.lt(e.cost)} onclick={() => enzyme(e.id)}>
        Bilden · <span class="num">{fmt(e.cost)}</span> <Icon id="protein" size={18} />
      </button>
    {/if}
  </Membrane>
{/each}

<h3 class="h">Nährstoffquellen</h3>
<Membrane>
  <ul class="sources small">
    <li><Icon id="glukose" size={22} /> Glukose <span class="ok">nutzbar</span></li>
    <li><Icon id="staerke" size={22} /> Stärke {#if s.run.enzymes.amylase}<span class="ok">nutzbar</span>{:else}<span class="faint">braucht Amylase</span>{/if}</li>
    <li><Icon id="beutereste" size={22} /> Beutereste {#if s.run.enzymes.protease || s.run.enzymes.nuklease}<span class="ok">werden verdaut</span>{:else}<span class="faint">braucht Proteasen/Nukleasen</span>{/if}</li>
    <li class="faint"><Icon id="sauerstoff" size={22} /> Lipide, Sauerstoff, Licht … später</li>
  </ul>
</Membrane>

<style>
  .h { margin: 14px 2px 10px; }
  .atp { display: flex; gap: 12px; align-items: center; }
  .grow { flex: 1; min-width: 0; }
  .big { font-size: 1.3rem; font-weight: 700; margin-bottom: 6px; }
  .warn { color: var(--bad); }
  .flow { display: flex; flex-direction: column; gap: 2px; }
  .sink { display: flex; gap: 10px; align-items: center; padding: 8px 0; }
  .sink + .sink { border-top: 1px dashed var(--ink-3); }
  .sname { flex: 1; display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .stepper { display: flex; align-items: center; }
  .stepper .btn { min-width: 40px; padding: 4px 8px; font-size: 1.2rem; }
  .prio { width: 72px; text-align: center; }
  .res { display: flex; flex-direction: column; gap: 8px; }
  .res > div { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .enz { display: flex; gap: 10px; }
  .enz p { margin: 4px 0 8px; }
  .ok { color: #5d7a4c; font-weight: 600; }
  .sources { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .sources li { display: flex; align-items: center; gap: 8px; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
</style>

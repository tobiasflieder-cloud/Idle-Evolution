<script lang="ts">
  import { store, toast } from '../game.svelte';
  import { SINKS, ENZYMES, PROD, METAS, META_VAL, FERMENTS, type SinkId, type EnzymeId, type MetaId } from '../../core/data';
  import { buyEnzyme, enzymeAvailable, enzymePreview, quoteEnzymeLevel, buyEnzymeLevel, enzymeLevelGate, quoteMeta, buyMeta, gateMissing, fermentAvailable, chooseFerment } from '../../core/actions';
  import { enzymeLevel, enzymePower, genomeMult } from '../../core/tick';
  import { fmt } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import Amt from '../components/Amt.svelte';
  import type { ResId } from '../resources';

  const unitRes: Record<string, ResId> = { 'Glukose/s': 'glukose', 'ATP/s': 'atp', 'Aminosäuren/s': 'aminosaeure', 'Nukleotide/s': 'nukleotid' };

  const s = $derived(store.s);
  const L = $derived(s.live);
  const ratio = $derived(L.atpDemand > 0 ? L.atpSupply / L.atpDemand : 1);
  const membraneLimited = $derived(L.transportCap < L.envSupply);

  const sinkVisible = (id: SinkId) =>
    id === 'wachstum' ||
    (id === 'protein' && s.run.structures.ribosom.count > 0) ||
    (id === 'bewegung' && s.run.structures.geissel.count > 0) ||
    (id === 'kampf' && s.run.creatures > 0) ||
    (id === 'synthese' && (s.run.meta.aaTransport > 0 || s.run.meta.denovo > 0));

  /** Wirkung der nächsten Stufe eines Stoffwechsel-Upgrades */
  function metaFx(id: MetaId): string {
    const l = s.run.meta[id];
    switch (id) {
      case 'aaTransport': return `+${fmt(META_VAL.aaPerLevel * genomeMult(s))} Aminosäuren/s`;
      case 'glykogen': return `+${fmt(META_VAL.glyStoreSeconds)} s Vorrat`;
      case 'denovo': return `${fmt(META_VAL.nucPerLevel * l * Math.pow(1.15, l), 2)} → ${fmt(META_VAL.nucPerLevel * (l + 1) * Math.pow(1.15, l + 1), 2)} Nukleotide/s`;
    }
  }
  /** Jetziger Zustand eines Stoffwechsel-Upgrades */
  function metaNow(id: MetaId): string {
    switch (id) {
      case 'aaTransport': return `Nimmt ${fmt(L.aminoImport)} Aminosäuren/s auf · ${fmt(L.aminoImport * META_VAL.aaAtp)} ATP/s`;
      case 'glykogen': return `Vorrat ${fmt(s.run.glycogen)} von ${fmt(L.glyCap)} Glukose · ${L.glyFlow > 0.001 ? `lagert ${fmt(L.glyFlow)}/s ein` : L.glyFlow < -0.001 ? `baut ${fmt(-L.glyFlow)}/s ab` : 'ruht'}`;
      case 'denovo': return `Bildet ${fmt(L.nucDeNovo, 2)} Nukleotide/s · ${fmt(L.nucDeNovo * META_VAL.nucAtp)} ATP/s`;
    }
  }

  function enzyme(id: EnzymeId) {
    const firstCombat = id === 'amylase' && s.prestige.generation === 1;
    if (buyEnzyme(s, id) && firstCombat) toast('Die Stärkequelle lockt Konkurrenten an! Neu: Kampf', 'info');
  }
</script>

<h2 class="h">Energie</h2>
<Membrane tint="ochre" pulse>
  <div class="atp">
    <Icon id="atp" size={40} />
    <div class="grow">
      <div class="erow"><span>Erzeugt</span><Amt res="atp" value="{fmt(L.atpSupply)}/s" size="md" strong /></div>
      <div class="erow"><span>Benötigt</span><Amt res="atp" value="{fmt(L.atpDemand)}/s" size="md" /></div>
      <Bar value={L.atpDemand > 0 ? Math.min(1, ratio) : 1} color={ratio >= 1 ? 'var(--sage)' : 'var(--ochre)'} height={12} />
      <div class="status small">
        {#if L.atpDemand <= 0}
          Noch kein Verbrauch.
        {:else if ratio < 0.995}
          <b class="warn">Deckung {fmt(ratio * 100, 0)} %:</b> alle Prozesse laufen langsamer. Es fehlen {fmt(L.atpDemand - L.atpSupply)} ATP/s.
        {:else if L.atpSupply - L.atpDemand > 0.05}
          <b class="ok">Überschuss +{fmt(L.atpSupply - L.atpDemand)} ATP/s:</b> ungenutzt, du kannst mehr Prozesse betreiben.
        {:else}
          <b class="ok">Genau gedeckt:</b> alle Prozesse laufen voll.
        {/if}
      </div>
    </div>
  </div>
  <p class="small muted">
    ATP wird nicht gelagert: Es ist eine Leistung pro Sekunde und wird automatisch auf alle laufenden Prozesse verteilt.
    Gärung liefert netto {fmt(L.atpPerGlucose)} ATP pro Glukose.
  </p>
  <div class="small flow">
    <span>Zucker aufgenommen: <Amt res="glukose" value="{fmt(L.sugarUptake)}/s" strong /></span>
    <span class:limit={ratio < 0.995 && membraneLimited} class="faint">Kapazität der Membran: {fmt(L.transportCap)}/s</span>
    <span class:limit={ratio < 0.995 && !membraneLimited} class="faint">Nahrungsangebot: {fmt(L.envSupply)}/s · {L.envFactor > 1.08 ? 'gerade reichlich' : L.envFactor < 0.92 ? 'gerade knapp' : 'normal'} (×{fmt(L.envFactor)})</span>
    {#if L.glyCap > 0}<span class="faint">Glykogen: {fmt(s.run.glycogen)} von {fmt(L.glyCap)} Glukose{#if L.glyFlow < -0.001}, liefert gerade {fmt(-L.glyFlow * L.atpPerGlucose)} ATP/s{/if}</span>{/if}
  </div>
</Membrane>

{#if ratio < 1}
  <Membrane tint="rose">
    <h3 class="warn">Engpass: zu wenig ATP</h3>
    <p class="small">
      Deckung <b class="num">{fmt(ratio * 100, 0)} %</b>: Alle Prozesse laufen langsamer.
      {#if membraneLimited}
        Die <b>Zellmembran</b> kann nicht genug Zucker aufnehmen: Kapazität {fmt(L.transportCap)} Glukose/s, Angebot wäre {fmt(L.envSupply)}/s.
        → Mehr <b>Zellmembran</b> kaufen oder ihre Effizienz steigern.
      {:else}
        Es gibt nicht genug <b>Nahrung</b> in der Umgebung ({fmt(L.envSupply)} Glukose/s).
        → {s.run.enzymes.amylase ? 'Mehr Geißeln, um neue Nahrungsquellen zu erreichen.' : 'Amylase bilden (erschließt Stärke) oder Geißeln bauen.'}
      {/if}
    </p>
  </Membrane>
{/if}

<h3 class="h">Verbrauch</h3>
<Membrane>
  {#each SINKS.filter((x) => sinkVisible(x.id)) as k (k.id)}
    {@const share = L.atpDemand > 0 ? L.sinkDemand[k.id] / L.atpDemand : 0}
    <div class="sink">
      <div class="sname">
        <div class="line"><b>{k.name}</b><span class="small muted num"><Amt res="atp" value="{fmt(L.sinkDemand[k.id])}/s" /> · {fmt(share * 100, 0)} %</span></div>
        <span class="small faint">{k.info}</span>
        <Bar value={share} color="var(--ochre)" height={7} />
      </div>
    </div>
  {/each}
</Membrane>

<h3 class="h">Baustoffe</h3>
<Membrane tint="rose">
  <div class="res">
    <div><Amt res="aminosaeure" value={fmt(s.run.amino)} size="md" strong /> Aminosäuren <span class="small muted num">{L.aminoRate >= 0 ? '+' : ''}{fmt(L.aminoRate)}/s</span></div>
    <div><Amt res="protein" value={fmt(s.run.proteins)} size="md" strong /> Proteine <span class="small muted num">+{fmt(L.proteinRate)}/s</span></div>
    {#if s.run.highestWave > 0}
      <div><Amt res="beutereste" value={fmt(s.run.loot)} size="md" strong /> Beutereste {#if L.lootDigest > 0}<span class="small muted num">−{fmt(L.lootDigest)}/s verdaut</span>{/if}</div>
    {/if}
    {#if s.run.enzymes.nuklease}
      <div><Amt res="nukleotid" value={fmt(s.run.nucleotides)} size="md" strong /> Nukleotide</div>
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
        <h3>{e.name} {#if has}<span class="small ok">✓ Stufe {enzymeLevel(s, e.id)}</span>{/if}</h3>
        <p class="small muted">{e.info}</p>
      </div>
    </div>
    {#if avail}
      {@const pv = enzymePreview(s, e.id)}
      <div class="effect small">
        {#each pv.lines as l}
          <div class="eline">
            <span>{l.label}</span>
            {#if unitRes[l.unit]}
              {#if has}
                <Amt res={unitRes[l.unit]} value="{fmt(l.after)}/s" strong />
              {:else}
                <span class="num"><span class="faint">{fmt(l.before)}/s</span> → <Amt res={unitRes[l.unit]} value="{fmt(l.after)}/s" strong /></span>
              {/if}
            {:else if has}
              <b class="num">{fmt(l.after)} {l.unit}</b>
            {:else}
              <span class="num"><span class="faint">{fmt(l.before)}</span> → <b class:gain={l.after > l.before}>{fmt(l.after)}</b> {l.unit}</span>
            {/if}
          </div>
        {/each}
        {#if pv.note}<div class="faint">{pv.note}</div>{/if}
      </div>
    {/if}
    {#if has}
      {@const lv = enzymeLevel(s, e.id)}
      {@const q = quoteEnzymeLevel(s, e.id)}
      {@const gate = enzymeLevelGate(s, e.id)}
      {#if q && gate}
        <button class="btn blocked" disabled><span class="need">Noch {gate}</span>&nbsp;· dann <Amt res="protein" value={fmt(q.cost)} /></button>
      {:else if q}
        <button class="btn rose" disabled={!q.ok} onclick={() => buyEnzymeLevel(s, e.id)}>
          <b class="gain">×{fmt(e.lvl.mult)}</b> {e.lvl.label} · <Amt res="protein" value={fmt(q.cost)} />
          <span class="lvl">Stufe {lv} → {lv + 1}{#if enzymePower(s, e.id) > 1} · jetzt ×{fmt(enzymePower(s, e.id))}{/if}</span>
        </button>
      {/if}
    {:else if avail}
      <button class="btn rose" disabled={s.run.proteins.lt(e.cost)} onclick={() => enzyme(e.id)}>
        Bilden · <Amt res="protein" value={fmt(e.cost)} />
      </button>
    {:else if !has}
      <button class="btn blocked" disabled>
        <span class="need">Noch Welle {e.requiresWave} besiegen</span>&nbsp;· dann <Amt res="protein" value={fmt(e.cost)} />
      </button>
    {/if}
  </Membrane>
{/each}

<h3 class="h">Stoffwechsel-Upgrades</h3>
{#each METAS as m (m.id)}
  {@const lvl = s.run.meta[m.id]}
  {@const q = quoteMeta(s, m.id)}
  {@const gate = gateMissing(s, m.gate)}
  <Membrane tint={lvl > 0 ? 'sage' : 'paper'} dim={!!gate}>
    <div class="enz">
      <Icon id={m.id === 'glykogen' ? 'glukose' : m.id === 'denovo' ? 'nukleotid' : 'aminosaeure'} size={34} />
      <div class="grow">
        <h3>{m.name} {#if lvl > 0}<span class="small ok">Stufe {lvl}</span>{/if}</h3>
        <p class="small muted">{m.short}. {m.info}</p>
        {#if lvl > 0}<div class="small">{metaNow(m.id)}</div>{/if}
      </div>
    </div>
    {#if gate}
      <button class="btn blocked" disabled><span class="need">Noch {gate}</span>&nbsp;· dann <Amt res="protein" value={fmt(q.cost)} /></button>
    {:else}
      <button class="btn rose" disabled={!q.ok} onclick={() => buyMeta(s, m.id)}>
        <b class="gain">{metaFx(m.id)}</b> · <Amt res="protein" value={fmt(q.cost)} />
        <span class="lvl">Stufe {lvl} → {lvl + 1}</span>
      </button>
    {/if}
  </Membrane>
{/each}

<h3 class="h">Gärungsweg</h3>
<Membrane tint="ochre">
  {#if !fermentAvailable(s)}
    <p class="small"><span class="need-text">Noch Amylase bilden</span> · dann wählst du, wie die Zelle das Pyruvat aus der Glykolyse weiterverarbeitet.</p>
  {:else}
    <p class="small muted">Ohne Sauerstoff muss die Zelle NAD⁺ zurückgewinnen. Wie sie das tut, ist eine Wahl mit Vor- und Nachteilen. Wechsel jederzeit möglich.</p>
    <div class="ferm">
      {#each FERMENTS as f (f.id)}
        <button class="fopt" class:on={s.run.ferment === f.id} aria-pressed={s.run.ferment === f.id} onclick={() => chooseFerment(s, f.id)}>
          <b>{f.name}</b>
          <span class="small muted">{f.info}</span>
        </button>
      {/each}
    </div>
  {/if}
</Membrane>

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
  .erow { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; font-weight: 600; }
  .status { margin-top: 6px; }
  .warn { color: var(--bad); }
  .flow { display: flex; flex-direction: column; gap: 2px; }
  .limit { color: var(--bad); font-weight: 600; }
  .line { display: flex; justify-content: space-between; gap: 8px; }
  .effect { background: var(--paper); border: 1px dashed var(--ink-3); border-radius: 14px; padding: 8px 10px; margin: 0 0 10px; display: grid; gap: 4px; }
  .eline { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .gain { color: var(--good); }
  .sink { display: flex; gap: 10px; align-items: center; padding: 8px 0; }
  .sink + .sink { border-top: 1px dashed var(--ink-3); }
  .sname { flex: 1; display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .res { display: flex; flex-direction: column; gap: 8px; }
  .res > div { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .enz { display: flex; gap: 10px; }
  .enz p { margin: 4px 0 8px; }
  .ok { color: var(--good); font-weight: 600; }
  .sources { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .sources li { display: flex; align-items: center; gap: 8px; }
  .btn { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .lvl { font-size: 0.72rem; font-weight: 500; opacity: 0.75; flex-basis: 100%; text-align: left; }
  .ferm { display: grid; gap: 8px; }
  .fopt { text-align: left; display: grid; gap: 2px; background: var(--paper-2); border: 1.5px solid var(--line-soft); border-radius: 16px; padding: 8px 12px; }
  .fopt.on { border-color: var(--r-atp); background: var(--ochre-soft); box-shadow: 0 0 10px color-mix(in srgb, var(--r-atp) 40%, transparent); }
  .need-text { color: var(--r-atp-low); font-weight: 700; }
</style>

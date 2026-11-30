<script lang="ts">
  import { scale } from 'svelte/transition';
  import { backOut } from 'svelte/easing';
  import { store } from '../game.svelte';
  import { fmt, fmtMass } from '../../core/num';
  import Icon from './Icon.svelte';

  let open = $state(false);
  const s = $derived(store.s);
  const L = $derived(s.live);
  const atpRatio = $derived(L.atpDemand > 0 ? Math.min(1, L.atpSupply / L.atpDemand) : 1);

  const sign = (x: number) => (x > 0.0005 ? '+' : x < -0.0005 ? '−' : '±');
  const rate = (x: number, unit = '/s') => `${sign(x)}${fmt(Math.abs(x))}${unit}`;

  interface Row { id: string; icon: string; name: string; amount: string; rate?: string; hint?: string; show: boolean }
  const rows = $derived<Row[]>([
    { id: 'bio', icon: 'biomasse', name: 'Biomasse', amount: fmtMass(s.run.biomass), rate: `+${fmtMass(L.biomassRate)}/s`, show: true },
    {
      id: 'atp', icon: 'atp', name: 'ATP (Leistung)', amount: `${fmt(L.atpSupply)} / ${fmt(L.atpDemand)}/s`,
      hint: atpRatio < 1 ? `nur ${fmt(atpRatio * 100, 0)} % gedeckt` : 'voll gedeckt',
      show: s.run.structures.zytoplasma.count > 0,
    },
    { id: 'amino', icon: 'aminosaeure', name: 'Aminosäuren', amount: fmt(s.run.amino), rate: rate(L.aminoRate), show: s.run.structures.zytoplasma.count > 0 },
    { id: 'prot', icon: 'protein', name: 'Proteine', amount: fmt(s.run.proteins), rate: rate(L.proteinRate), show: s.run.structures.ribosom.count > 0 || s.run.proteins.gt(0) },
    { id: 'loot', icon: 'beutereste', name: 'Beutereste', amount: fmt(s.run.loot), rate: L.lootDigest > 0 ? rate(-L.lootDigest) : undefined, show: s.run.highestWave > 0 || s.run.loot.gt(0) },
    { id: 'nuc', icon: 'nukleotid', name: 'Nukleotide', amount: fmt(s.run.nucleotides), rate: rate(L.nucleotideRate), show: s.run.enzymes.nuklease || s.run.nucleotides.gt(0) },
    { id: 'dna', icon: 'dna', name: 'DNA', amount: fmt(s.prestige.dna), show: s.prestige.generation > 1 || s.prestige.dna.gt(0) },
  ]);
</script>

<svelte:window onpointerdown={(e) => { if (open && !(e.target as Element).closest('.resmenu')) open = false; }} />

<div class="resmenu">
  <button class="toggle" class:low={atpRatio < 1} aria-expanded={open} aria-label="Ressourcen anzeigen" onclick={() => (open = !open)}>
    <Icon id="atp" size={18} />
    <span class="num">{fmt(atpRatio * 100, 0)} %</span>
    <span class="sep"></span>
    <Icon id="aminosaeure" size={18} />
    <Icon id="protein" size={18} />
    <span class="caret" class:up={open}>▾</span>
  </button>

  {#if open}
    <div class="panel" transition:scale={{ duration: 260, start: 0.6, easing: backOut }}>
      <h3>Ressourcen</h3>
      {#each rows.filter((r) => r.show) as r (r.id)}
        <div class="row">
          <Icon id={r.icon} size={26} />
          <div class="name">
            <span>{r.name}</span>
            {#if r.hint}<span class="small faint">{r.hint}</span>{/if}
          </div>
          <div class="val">
            <b class="num">{r.amount}</b>
            {#if r.rate}<span class="small muted num">{r.rate}</span>{/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .resmenu { position: relative; }
  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    border: 1.3px solid var(--ink);
    border-radius: 16px 18px 16px 19px / 18px 16px 19px 16px;
    padding: 4px 8px 4px 5px;
    min-height: 40px;
    font-size: 0.88rem;
    font-weight: 600;
    background: var(--paper-2);
  }
  .toggle.low { background: var(--ochre-soft); }
  .sep { width: 1px; height: 18px; background: var(--ink-3); margin: 0 3px; }
  .caret { margin-left: 2px; transition: transform 0.2s; display: inline-block; }
  .caret.up { transform: rotate(180deg); }
  .panel {
    position: absolute;
    right: 0;
    top: calc(100% + 8px);
    width: min(320px, calc(100vw - 32px));
    background: var(--paper);
    border: 1.6px solid var(--ink);
    border-radius: 30px 34px 30px 36px / 34px 30px 36px 30px;
    box-shadow:
      inset 0 0 0 3px var(--paper),
      inset 0 0 0 4.2px rgba(58, 49, 39, 0.35),
      0 16px 30px -14px rgba(58, 49, 39, 0.55);
    padding: 14px 16px 10px;
    z-index: 40;
    transform-origin: top right;
  }
  h3 { margin-bottom: 6px; }
  .row { display: flex; align-items: center; gap: 10px; padding: 7px 0; }
  .row + .row { border-top: 1px dashed var(--ink-3); }
  .name { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .val { display: flex; flex-direction: column; align-items: flex-end; text-align: right; }
</style>

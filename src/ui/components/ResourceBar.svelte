<script lang="ts">
  // Obere Leiste: alle freigeschalteten Ressourcen nebeneinander, immer sichtbar.
  // Antippen zeigt Details (Name, Stand, Rate) darunter.
  import { slide } from 'svelte/transition';
  import { store } from '../game.svelte';
  import { fmt, fmtMass } from '../../core/num';
  import { RES, type ResId } from '../resources';
  import Icon from './Icon.svelte';

  const s = $derived(store.s);
  const L = $derived(s.live);
  const atpRatio = $derived(L.atpDemand > 0 ? Math.min(1, L.atpSupply / L.atpDemand) : 1);
  const running = $derived(s.run.structures.zytoplasma.count > 0);

  const sign = (x: number) => (x > 0.0005 ? '+' : x < -0.0005 ? '−' : '±');
  const rate = (x: number) => `${sign(x)}${fmt(Math.abs(x))}/s`;

  interface Chip { id: ResId; short: string; amount: string; rate?: string; hint?: string; low?: boolean; show: boolean }
  const chips = $derived<Chip[]>([
    { id: 'biomasse', short: fmtMass(s.run.biomass), amount: fmtMass(s.run.biomass), rate: `+${fmtMass(L.biomassRate)}/s`, show: true },
    {
      id: 'atp', short: `${fmt(L.atpSupply)}/s`, amount: `${fmt(L.atpSupply)} von ${fmt(L.atpDemand)} ATP/s`,
      hint: atpRatio < 1
        ? `Nur ${fmt(atpRatio * 100, 0)} % des Bedarfs gedeckt: Alle Prozesse laufen langsamer. Details im Stoffwechsel.`
        : 'Bedarf voll gedeckt. ATP ist eine Leistung pro Sekunde und wird nicht gelagert.',
      low: atpRatio < 1,
      show: running,
    },
    { id: 'aminosaeure', short: fmt(s.run.amino), amount: fmt(s.run.amino), rate: rate(L.aminoRate), hint: 'Baustoff: Ribosomen verknüpfen sie zu Proteinen.', show: running },
    { id: 'protein', short: fmt(s.run.proteins), amount: fmt(s.run.proteins), rate: rate(L.proteinRate), hint: 'Für Effizienz-Level, Enzyme und Merkmale.', show: s.run.structures.ribosom.count > 0 || s.run.proteins.gt(0) },
    { id: 'beutereste', short: fmt(s.run.loot), amount: fmt(s.run.loot), rate: L.lootDigest > 0 ? rate(-L.lootDigest) : undefined, hint: 'Aus besiegten Wellen, werden von Proteasen und Nukleasen verdaut.', show: s.run.highestWave > 0 || s.run.loot.gt(0) },
    { id: 'nukleotid', short: fmt(s.run.nucleotides), amount: fmt(s.run.nucleotides), rate: rate(L.nucleotideRate), hint: 'Erhöhen die DNA-Ausbeute beim Generationswechsel.', show: s.run.enzymes.nuklease || s.run.nucleotides.gt(0) },
    { id: 'dna', short: fmt(s.prestige.dna), amount: `${fmt(s.prestige.dna)} DNA`, hint: 'Bleibt beim Generationswechsel erhalten. Damit kaufst du Gene.', show: s.prestige.generation > 1 || s.prestige.dna.gt(0) },
  ]);
  const visible = $derived(chips.filter((c) => c.show));

  let open = $state<ResId | null>(null);
  const detail = $derived(visible.find((c) => c.id === open));
</script>

<svelte:window onpointerdown={(e) => { if (open && !(e.target as Element).closest('.resbar')) open = null; }} />

<div class="resbar">
  <div class="chips">
    {#each visible as c (c.id)}
      {@const d = RES[c.id]}
      <button
        class="chip num"
        class:main={c.id === 'biomasse'}
        class:low={c.low}
        class:on={open === c.id}
        style:--c={d.color}
        style:--cs={d.soft}
        aria-label="{d.name}: {c.amount}"
        aria-expanded={open === c.id}
        onclick={() => (open = open === c.id ? null : c.id)}
      >
        <Icon id={d.icon} size={c.id === 'biomasse' ? 24 : 18} />
        <span>{c.short}</span>{#if c.low}<span class="warn">!</span>{/if}
      </button>
    {/each}
  </div>

  {#if detail}
    {@const d = RES[detail.id]}
    <div class="detail" style:--c={d.color} style:--cs={d.soft} transition:slide={{ duration: 180 }}>
      <Icon id={d.icon} size={30} />
      <div class="grow">
        <div class="line"><b>{d.name}</b><b class="num">{detail.amount}</b></div>
        {#if detail.rate}<div class="small muted num">{detail.rate}</div>{/if}
        {#if detail.hint}<div class="small muted">{detail.hint}</div>{/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .resbar { width: 100%; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: var(--cs);
    border: 1.5px solid var(--c);
    border-radius: 12px 14px 12px 15px / 14px 12px 15px 12px;
    padding: 3px 8px 3px 4px;
    min-height: 34px;
    font-size: 0.88rem;
    font-weight: 600;
    white-space: nowrap;
  }
  .chip.main { font-family: var(--serif); font-size: 1.15rem; font-weight: 700; min-height: 40px; }
  .chip.on { box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px var(--c); }
  .chip.low { border-style: dashed; border-color: var(--bad); }
  .warn { color: var(--bad); font-weight: 800; margin-left: 1px; }
  .detail {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin-top: 8px;
    padding: 8px 12px;
    background: var(--cs);
    border: 1.5px solid var(--c);
    border-radius: 18px 22px 19px 23px / 21px 18px 22px 19px;
  }
  .grow { flex: 1; min-width: 0; }
  .line { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
</style>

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


  interface Row { label: string; value: string }
  interface Chip {
    id: ResId;
    short: string;
    amount: string;
    /** Gebildet / Bedarf / Verbraucht … */
    rows?: Row[];
    /** Bilanz in Worten: was fehlt oder übrig ist */
    balance?: { text: string; bad: boolean };
    hint?: string;
    low?: boolean;
    show: boolean;
  }
  const per = (x: number) => `${fmt(x)}/s`;
  const aminoIn = $derived(L.aminoProd + L.aminoFromLoot);
  const hasRibo = $derived(s.run.structures.ribosom.count > 0);
  const chips = $derived<Chip[]>([
    {
      id: 'biomasse', short: fmtMass(s.run.biomass), amount: fmtMass(s.run.biomass),
      rows: [{ label: 'Gebildet', value: `${fmtMass(L.biomassRate)}/s` }],
      hint: 'Hauptwährung: Damit kaufst du Strukturen und Jägerzellen.',
      show: true,
    },
    {
      id: 'atp', short: `${fmt(atpRatio * 100, 0)} %`, amount: `Deckung ${fmt(atpRatio * 100, 0)} %`,
      rows: [{ label: 'Erzeugt', value: per(L.atpSupply) }, { label: 'Bedarf aller Prozesse', value: per(L.atpDemand) }],
      balance: L.atpSupply < L.atpDemand * 0.995
        ? { text: `Es fehlen ${per(L.atpDemand - L.atpSupply)}: Alle Prozesse laufen langsamer. Mehr Zucker aufnehmen hilft (Details im Stoffwechsel).`, bad: true }
        : { text: `Überschuss +${per(L.atpSupply - L.atpDemand)}: ungenutzt, denn ATP wird nicht gelagert. Du kannst mehr Prozesse betreiben.`, bad: false },
      low: atpRatio < 1,
      show: running,
    },
    {
      id: 'aminosaeure', short: fmt(s.run.amino), amount: `Vorrat ${fmt(s.run.amino)}`,
      rows: [
        { label: 'Gebildet im Zytoplasma', value: per(L.aminoProd) },
        ...(L.aminoFromLoot > 0 ? [{ label: 'Aus Beute (Proteasen)', value: per(L.aminoFromLoot) }] : []),
        ...(hasRibo ? [{ label: 'Bedarf der Ribosomen', value: per(L.riboMax) }, { label: 'Verbraucht', value: per(L.aminoUse) }] : []),
      ],
      balance: !hasRibo
        ? { text: `Überschuss +${per(aminoIn)}, wird gelagert (noch keine Ribosomen).`, bad: false }
        : aminoIn < L.riboMax * 0.995
          ? { text: `Es fehlen ${per(L.riboMax - aminoIn)}: Die Ribosomen warten auf Nachschub. Hilft: mehr Zytoplasma, Aminosäure-Synthese oder Proteasen.`, bad: true }
          : { text: `Überschuss +${per(aminoIn - L.riboMax)}, wird gelagert.`, bad: false },
      hint: 'Baustoff: Ribosomen verknüpfen Aminosäuren zu Proteinen (5 : 1).',
      show: running,
    },
    {
      id: 'protein', short: fmt(s.run.proteins), amount: fmt(s.run.proteins),
      rows: [{ label: 'Gebildet', value: per(L.proteinRate) }],
      hint: 'Für Effizienz-Level, Enzyme und Merkmale.',
      show: hasRibo || s.run.proteins.gt(0),
    },
    {
      id: 'beutereste', short: fmt(s.run.loot), amount: fmt(s.run.loot),
      rows: L.lootDigest > 0 ? [{ label: 'Verdaut', value: per(L.lootDigest) }] : [],
      hint: 'Kommen von besiegten Wellen. Proteasen und Nukleasen verdauen sie zu Aminosäuren und Nukleotiden.',
      show: s.run.highestWave > 0 || s.run.loot.gt(0),
    },
    {
      id: 'nukleotid', short: fmt(s.run.nucleotides), amount: fmt(s.run.nucleotides),
      rows: [{ label: 'Gebildet', value: per(L.nucleotideRate) }],
      hint: 'Investiere sie im Generations-Reiter („Replikation vorbereiten“) für mehr DNA.',
      show: s.run.enzymes.nuklease || s.run.nucleotides.gt(0),
    },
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
        data-res={c.id}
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
        {#each detail.rows ?? [] as r}<div class="line small"><span>{r.label}</span><span class="num">{r.value}</span></div>{/each}
        {#if detail.balance}<div class="small bal" class:bad={detail.balance.bad}>{detail.balance.text}</div>{/if}
        {#if detail.hint}<div class="small muted">{detail.hint}</div>{/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .resbar { width: 100%; }
  /* Festes Raster: gleich breite Spalten, damit nichts springt, wenn sich Zahlen ändern */
  .chips { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; align-items: stretch; }
  .chip.main { grid-column: span 2; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: var(--cs);
    border: 1.5px solid var(--c);
    border-radius: 12px 14px 12px 15px / 14px 12px 15px 12px;
    padding: 3px 6px 3px 4px;
    min-height: 34px;
    min-width: 0;
    overflow: hidden;
    font-size: 0.88rem;
    font-weight: 600;
    white-space: nowrap;
  }
  .chip.main { font-family: var(--serif); font-size: 1.15rem; font-weight: 700; min-height: 40px; }
  .chip.on { box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px var(--c); }
  .chip.low { border-style: dashed; border-color: var(--bad); }
  .chip > span:not(.warn) { overflow: hidden; text-overflow: ellipsis; }
  .warn { color: var(--bad); font-weight: 800; margin-left: auto; }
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
  .bal { margin-top: 4px; font-weight: 600; color: var(--good); }
  .bal.bad { color: var(--bad); }
  .line { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
</style>

<script lang="ts">
  // Obere Leiste als „Membran“: links Biomasse, in der Mitte die Baustoffe (wischbar), rechts ATP.
  // Antippen zeigt Details (Gebildet, Bedarf, Bilanz) darunter. DNA steht nur im Generations-Reiter.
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
    /** Rate klein unter der Zahl, z. B. „+12/s“ */
    rate?: string;
    /** Gebildet / Bedarf / Verbraucht … */
    rows?: Row[];
    /** Bilanz in Worten: was fehlt oder übrig ist */
    balance?: { text: string; bad: boolean };
    hint?: string;
    low?: boolean;
    /** Bilanz negativ: Rate rot */
    bad?: boolean;
    show: boolean;
  }
  /** Kurz aufleuchten, wenn sich eine Ressource sprunghaft ändert (z. B. Meilenstein) */
  const flash = $derived(store.flash);
  const per = (x: number) => `${fmt(x)}/s`;
  const signed = (x: number) => (x < -0.0005 ? `−${fmt(-x)}/s` : `+${fmt(Math.max(0, x))}/s`);
  const aminoIn = $derived(L.aminoProd + L.aminoFromLoot + L.aminoImport);
  const hasRibo = $derived(s.run.structures.ribosom.count > 0);
  const chips = $derived<Chip[]>([
    {
      id: 'biomasse', short: fmtMass(s.run.biomass), amount: fmtMass(s.run.biomass), rate: `+${fmtMass(L.biomassRate)}/s`,
      rows: [{ label: 'Gebildet', value: `${fmtMass(L.biomassRate)}/s` }],
      hint: 'Hauptwährung: Damit kaufst du Strukturen und Jägerzellen.',
      show: true,
    },
    {
      id: 'atp', short: per(L.atpSupply), amount: `${per(L.atpSupply)} · Deckung ${fmt(atpRatio * 100, 0)} %`,
      rows: [{ label: 'Erzeugt', value: per(L.atpSupply) }, { label: 'Bedarf aller Prozesse', value: per(L.atpDemand) }],
      balance: L.atpSupply < L.atpDemand * 0.995
        ? { text: `Es fehlen ${per(L.atpDemand - L.atpSupply)}: Alle Prozesse laufen langsamer. Mehr Zucker aufnehmen hilft (Details im Stoffwechsel).`, bad: true }
        : { text: `Überschuss +${per(L.atpSupply - L.atpDemand)}: ungenutzt, denn ATP wird nicht gelagert. Du kannst mehr Prozesse betreiben.`, bad: false },
      low: atpRatio < 1,
      show: running,
    },
    {
      // Bilanz aus Bildung und Bedarf (Feedback 57): rot, wenn die Ribosomen mehr wollen als da ist
      id: 'aminosaeure', short: fmt(s.run.amino), amount: `Vorrat ${fmt(s.run.amino)}`, rate: signed(aminoIn - (hasRibo ? L.riboMax : 0)), bad: hasRibo && aminoIn < L.riboMax * 0.995,
      rows: [
        { label: 'Gebildet im Zytoplasma', value: per(L.aminoProd) },
        ...(L.aminoFromLoot > 0 ? [{ label: 'Aus Beute (Proteasen)', value: per(L.aminoFromLoot) }] : []),
        ...(L.aminoImport > 0 ? [{ label: 'Aufgenommen (Transporter)', value: per(L.aminoImport) }] : []),
        ...(L.aminoAtt > 1.001 ? [{ label: 'davon durch Attenuation (trpL)', value: `×${fmt(L.aminoAtt)}` }] : []),
        ...(hasRibo ? [{ label: 'Bedarf der Ribosomen', value: per(L.riboMax) }, { label: 'Verbraucht', value: per(L.aminoUse) }] : []),
      ],
      balance: !hasRibo
        ? { text: `Überschuss +${per(aminoIn)}, wird gelagert (noch keine Ribosomen).`, bad: false }
        : aminoIn < L.riboMax * 0.995
          ? { text: `Es fehlen ${per(L.riboMax - aminoIn)}: Die Ribosomen warten auf Nachschub. Hilft: mehr Zytoplasma, Aminosäure-Transporter, Proteasen oder das Gen trpL (Attenuation).`, bad: true }
          : { text: `Überschuss +${per(aminoIn - L.riboMax)}, wird gelagert.`, bad: false },
      hint: 'Baustoff: Ribosomen verknüpfen Aminosäuren zu Proteinen (5 : 1).',
      show: running,
    },
    {
      id: 'protein', short: fmt(s.run.proteins), amount: fmt(s.run.proteins), rate: signed(L.proteinNet),
      rows: [
        { label: 'Gebildet', value: per(L.proteinRate) },
        ...(L.foldUse > 0 ? [{ label: 'Gefaltet zu Enzymen (Chaperone)', value: per(L.foldUse) }, { label: 'Bleibt übrig', value: per(L.proteinNet) }] : []),
      ],
      hint: s.run.enzymeEra ? 'Für Ertrag-Pfade, Merkmale und das Bilden der Verdauungsenzyme. Chaperone falten einen Teil zu Enzymen.' : 'Für Effizienz-Level, Enzyme und Merkmale.',
      show: hasRibo || s.run.proteins.gt(0),
    },
    {
      id: 'enzym', short: fmt(s.run.enzStock), amount: fmt(s.run.enzStock), rate: signed(L.enzymeRate),
      rows: [{ label: 'Gefaltet von Chaperonen', value: per(L.enzymeRate) }],
      hint: 'Gefaltete, aktive Proteine. Damit bezahlst du die höheren Upgrades: Sparsamkeit, Spezial, Enzym-Stufen und Stoffwechsel-Upgrades.',
      show: s.run.enzymeEra,
    },
  ]);
  const visible = $derived(chips.filter((c) => c.show));
  const bio = $derived(visible.find((c) => c.id === 'biomasse')!);
  const atp = $derived(visible.find((c) => c.id === 'atp'));
  const middle = $derived(visible.filter((c) => c.id !== 'biomasse' && c.id !== 'atp'));
  const toggle = (id: ResId) => (open = open === id ? null : id);

  let open = $state<ResId | null>(null);
  const detail = $derived(visible.find((c) => c.id === open));
</script>

<svelte:window onpointerdown={(e) => { if (open && !(e.target as Element).closest('.resbar')) open = null; }} />

<div class="resbar">
  <div class="bar" class:many={middle.length >= 3}>
    <button class="item bio" class:flash={flash.includes('biomasse')} style:--c={RES.biomasse.color} data-res="biomasse" class:on={open === 'biomasse'} aria-label="Biomasse: {bio.amount}" onclick={() => toggle('biomasse')}>
      <span class="val serif num"><Icon id="biomasse" size={22} />{bio.short}</span>
      <span class="rate num">{bio.rate}</span>
    </button>
    <div class="mid">
      {#each middle as c (c.id)}
        {@const d = RES[c.id]}
        <button class="item" class:flash={flash.includes(c.id)} style:--c={d.color} data-res={c.id} class:on={open === c.id} aria-label="{d.name}: {c.amount}" onclick={() => toggle(c.id)}>
          <span class="val num"><Icon id={d.icon} size={17} />{c.short}</span>
          {#if c.rate}<span class="rate num" class:neg={c.bad} class:pos={!c.bad && c.id === 'aminosaeure'}>{c.rate}</span>{/if}
        </button>
      {/each}
    </div>
    {#if atp}
      <button class="item atp" class:flash={flash.includes('atp')} class:low={atp.low} style:--c={atp.low ? 'var(--r-atp-low)' : RES.atp.color} data-res="atp" class:on={open === 'atp'} aria-label="ATP: {atp.amount}" onclick={() => toggle('atp')}>
        <span class="val num"><Icon id="atp" size={17} />{atp.short}{#if atp.low}<b class="warn">!</b>{/if}</span>
        <span class="cover"><span style:width="{atpRatio * 100}%"></span></span>
      </button>
    {/if}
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
  /* Die „Membran“: eine Zeile, abgerundet, mit grünlichem Rand */
  .bar {
    display: flex;
    align-items: stretch;
    gap: 2px;
    background: var(--bar-bg);
    border: 1.5px solid var(--bar-line);
    border-radius: 22px 26px 22px 27px / 26px 22px 27px 22px;
    padding: 4px 6px;
    box-shadow: inset 0 0 0 3px var(--bar-bg), inset 0 0 0 4px var(--line-soft);
  }
  .mid {
    flex: 1;
    min-width: 0;
    display: flex;
    gap: 2px;
    justify-content: space-evenly;
  }
  .flash { animation: flash 1.2s ease-out 2; }
  @keyframes flash {
    0% { background: color-mix(in srgb, var(--c) 45%, transparent); box-shadow: 0 0 14px var(--c); }
    100% { background: transparent; box-shadow: none; }
  }
  .item {
    flex: none;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 0;
    background: none;
    border: none;
    border-radius: 14px;
    padding: 3px 5px;
    min-height: 44px;
    color: var(--c);
  }
  .item.on { background: color-mix(in srgb, var(--c) 16%, transparent); }
  .val { display: inline-flex; align-items: center; gap: 3px; font-weight: 700; font-size: 0.9rem; color: var(--ink); white-space: nowrap; }
  .val :global(.icon) { color: var(--c); }
  .rate { font-size: 0.7rem; color: var(--c); white-space: nowrap; font-weight: 600; }
  .bio .val { font-size: 1.2rem; }
  /* Fünf Werte (mit Enzymen): alles etwas kompakter, damit es auf 360 px passt */
  .many .item { padding: 3px 3px; }
  .many .val { font-size: 0.8rem; gap: 2px; }
  .many .val :global(.icon) { width: 14px !important; height: 14px !important; }
  .many .rate { font-size: 0.62rem; }
  .many .bio .val { font-size: 1.02rem; }
  .many .cover { min-width: 38px; }
  .mid { overflow: hidden; }
  .rate.neg { color: var(--bad); }
  .rate.pos { color: var(--good); }
  .serif { font-family: var(--serif); }
  .atp { align-items: flex-end; }
  .atp.low .val { color: var(--c); }
  .warn { color: var(--c); margin-left: 2px; }
  .cover { display: block; width: 100%; min-width: 46px; height: 4px; border-radius: 99px; background: color-mix(in srgb, var(--c) 22%, transparent); overflow: hidden; margin-top: 3px; }
  .cover span { display: block; height: 100%; background: var(--c); border-radius: 99px; box-shadow: 0 0 6px var(--c); }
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

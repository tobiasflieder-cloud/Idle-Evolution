<script lang="ts">
  // Obere Leiste als „Membran“ (Feedback 92): oben vier feste Spalten (Biomasse · Aminosäuren · Proteine · Enzyme), darunter ATP als Energiebalken.
  // Antippen zeigt Details (Gebildet, Bedarf, Bilanz) darunter. DNA steht nur im Reiter Evolution.
  import { slide } from 'svelte/transition';
  import { store, openOptions } from '../game.svelte';
  import { fmt, fmtMass, fmtFactor, fmtRatio } from '../../core/num';
  import { RES, type ResId } from '../resources';
  import Icon from './Icon.svelte';
  import { stageOf, aminoPerProtein } from '../../core/tick';
  import { PROD } from '../../core/data';

  const s = $derived(store.s);
  const L = $derived(s.live);
  const atpRatio = $derived(L.atpDemand > 0 ? Math.min(1, L.atpSupply / L.atpDemand) : 1);
  /** Auslastung der ATP-Bildung (Feedback 128): Bedarf geteilt durch Bildung, über 100 % = Mangel */
  const atpLoad = $derived(L.atpSupply > 0 ? L.atpDemand / L.atpSupply : 0);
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
    /** Bilanz: Zahl an fester Stelle (label + value), erklärender Satz darunter (Feedback 81) */
    balance?: { label: string; value: string; text: string; bad: boolean };
    /** Engpass: Vorrat praktisch leer, Bedarf größer als Bildung (Feedback 86) */
    empty?: { missing: number };
    hint?: string;
    /** Stufe 2: Engpass eines Zwischenprodukts (Aminosäuren) als Warnung unter diesem Stoff */
    warn?: string;
    low?: boolean;
    /** Bilanz negativ: Rate rot */
    bad?: boolean;
    show: boolean;
  }
  /** Kurz aufleuchten, wenn sich eine Ressource sprunghaft ändert (z. B. Meilenstein) */
  const flash = $derived(store.flash);
  const per = (x: number) => `${fmt(x)}/s`;
  const signed = (x: number) => (x < -0.0005 ? `−${fmt(-x)}/s` : `+${fmt(Math.max(0, x))}/s`);
  const aminoIn = $derived(L.aminoProd + L.aminoImport);
  const hasRibo = $derived(s.run.structures.ribosom.count > 0);
  /** ab Stufe 2 (Proto-Eukaryot und Eukaryot): Lipide statt Aminosäuren in der Leiste */
  const stage2 = $derived(stageOf(s) >= 2);
  /** Stufe 3: Sauerstoff begrenzt die Zellatmung */
  const s3 = $derived(stageOf(s) >= 3);
  const o2Cover = $derived(L.o2Want > 0 ? Math.min(1, L.o2Supply / L.o2Want) : 1);
  const o2Short = $derived(s3 && L.o2Want > L.o2Supply * 1.02);
  const aminoShort = $derived(hasRibo && aminoIn < L.riboMax * 0.995);
  const chips = $derived<Chip[]>([
    {
      id: 'biomasse', short: fmtMass(s.run.biomass), amount: fmtMass(s.run.biomass), rate: `+${fmtMass(L.biomassRate)}/s`,
      rows: [{ label: 'Gebildet', value: `${fmtMass(L.biomassRate)}/s` }],
      hint: 'Hauptwährung: Damit kaufst du Strukturen und Jägerzellen.',
      show: true,
    },
    {
      id: 'atp', short: per(L.atpSupply), amount: `Bildung ${per(L.atpSupply)} · Auslastung ${fmt(atpLoad * 100, 0)} %`,
      rows: [
        { label: 'Bildung (Kapazität)', value: per(L.atpSupply) }, { label: 'Bedarf aller Prozesse', value: per(L.atpDemand) }, { label: 'Auslastung', value: `${fmt(atpLoad * 100, 0)} %` },
        ...(s3 ? [{ label: 'Sauerstoff für die Zellatmung', value: `${fmt(o2Cover * 100, 0)} %` }] : []),
      ],
      balance: L.atpSupply < L.atpDemand * 0.995
        ? { label: 'Es fehlen', value: per(L.atpDemand - L.atpSupply), text: o2Short ? 'Alle Prozesse laufen langsamer. Engpass ist Sauerstoff: Ein Teil des Zuckers wird nur vergoren. Mehr Globine helfen (Details im Stoffwechsel).' : 'Alle Prozesse laufen langsamer. Mehr Zucker aufnehmen hilft (Details im Stoffwechsel).', bad: true }
        : { label: 'Überschuss', value: `+${per(L.atpSupply - L.atpDemand)}`, text: 'Ungenutzt, denn ATP wird nicht gelagert. Du kannst mehr Prozesse betreiben.', bad: false },
      // Feedback 132: Mangel (Auslastung über 100 %) rot
      low: atpRatio < 0.995,
      show: running,
    },
    {
      // Bilanz aus Bildung und Bedarf (Feedback 57): rot, wenn die Ribosomen mehr wollen als da ist
      id: 'aminosaeure', short: fmt(s.run.amino), amount: `Vorrat ${fmt(s.run.amino)}`, rate: signed(aminoIn - (hasRibo ? L.riboMax : 0)), bad: hasRibo && aminoIn < L.riboMax * 0.995,
      // Engpass: Vorrat unter 1 s Bedarf zählt als leer, damit nichts flackert
      empty: hasRibo && aminoIn < L.riboMax * 0.995 && s.run.amino.toNumber() < L.riboMax ? { missing: L.riboMax - aminoIn } : undefined,
      rows: [
        { label: 'Gebildet im Zytoplasma', value: per(L.aminoProd) },
        ...(L.aminoImport > 0 ? [{ label: 'Aufgenommen (Transporter)', value: per(L.aminoImport) }] : []),
        ...(L.aminoAtt > 1.001 ? [{ label: 'davon durch Attenuation (trpL)', value: `${fmtFactor(L.aminoAtt)}` }] : []),
        ...(hasRibo ? [{ label: 'Bedarf der Ribosomen', value: per(L.riboMax) }, { label: 'Verbraucht', value: per(L.aminoUse) }] : []),
      ],
      balance: !hasRibo
        ? { label: 'Überschuss', value: `+${per(aminoIn)}`, text: 'Wird gelagert (noch keine Ribosomen).', bad: false }
        : aminoIn < L.riboMax * 0.995
          ? { label: 'Es fehlen', value: per(L.riboMax - aminoIn), text: 'Die Ribosomen warten auf Nachschub. Hilft: mehr Zytoplasma, Aminosäure-Transporter oder das Gen trpL (Attenuation).', bad: true }
          : { label: 'Überschuss', value: `+${per(aminoIn - L.riboMax)}`, text: 'Wird gelagert.', bad: false },
      hint: `Baustoff: Ribosomen verknüpfen Aminosäuren zu Proteinen (aktuell ${fmtRatio(aminoPerProtein(s))}, bestenfalls ${fmtRatio(PROD.aminoPerProtein)}).`,
      show: running,
    },
    {
      id: 'protein', short: fmt(s.run.proteins), amount: fmt(s.run.proteins), rate: signed(L.proteinNet),
      // Stufe 2: Aminosäuren stehen nicht fest in der Leiste, nur als Warnung unter den Proteinen
      warn: stage2 && aminoShort ? `AS −${fmt(L.riboMax - aminoIn)}/s` : undefined,
      rows: [
        { label: 'Gebildet', value: per(L.proteinRate) },
        // Feedback 169: Ausbeute als Verhältnis Aminosäuren : Protein
        { label: 'Aminosäuren je Protein', value: `aktuell ${fmtRatio(aminoPerProtein(s))} (bestenfalls ${fmtRatio(PROD.aminoPerProtein)})` },
        ...(L.foldUse > 0 ? [{ label: 'Gefaltet zu Enzymen (Chaperone)', value: per(L.foldUse) }, { label: 'Bleibt übrig', value: per(L.proteinNet) }] : []),
        ...(stage2 ? [{ label: 'Aminosäuren gebildet', value: per(aminoIn) }, { label: 'Bedarf der Ribosomen', value: per(L.riboMax) }] : []),
      ],
      balance: stage2 && aminoShort ? { label: 'Aminosäuren fehlen', value: per(L.riboMax - aminoIn), text: 'Die Ribosomen warten auf Aminosäuren. Hilft: mehr Zytoplasma, Aminosäure-Transporter oder das Gen trpL.', bad: true } : undefined,
      hint: s.run.enzymeEra ? 'Für Ertrag-Pfade, Merkmale und das Bilden der Verdauungsenzyme. Chaperone falten einen Teil zu Enzymen.' : 'Für Effizienz-Level, Enzyme und Merkmale.',
      show: hasRibo || s.run.proteins.gt(0),
    },
    {
      id: 'enzym', short: fmt(s.run.enzStock), amount: fmt(s.run.enzStock), rate: signed(L.enzymeRate),
      rows: [{ label: 'Gefaltet von Chaperonen', value: per(L.enzymeRate) }],
      hint: 'Gefaltete, aktive Proteine. Damit bezahlst du die höheren Upgrades: Sparsamkeit, Spezial, Enzym-Stufen und Stoffwechsel-Upgrades.',
      show: s.run.enzymeEra,
    },
    {
      id: 'lipid', short: fmt(s.run.lipids), amount: fmt(s.run.lipids), rate: `+${fmt(L.lipidRate)}/s`,
      rows: [
        { label: 'Fettsäure-Transporter', value: per(L.lipidTrans) },
        { label: 'Aus dem Zytoplasma', value: per(L.lipidZyto) },
        ...(L.lipidSer > 0 ? [{ label: 'Glattes ER', value: per(L.lipidSer) }] : []),
      ],
      hint: 'Baumaterial für Membranen: Membran-Strukturen brauchen ab dem 10. Stück zusätzlich Lipide. Lipidtröpfchen (Stoffwechsel) und das Gen Seipin steigern die Bildung.',
      show: stage2,
    },
  ]);
  const visible = $derived(chips.filter((c) => c.show));
  const atp = $derived(visible.find((c) => c.id === 'atp'));
  /** Vier feste Spalten (Feedback 92): Biomasse · Aminosäuren · Proteine · Enzyme. Noch nicht freie Stoffe lassen ihre Spalte leer. */
  const COLS = $derived<ResId[]>(stage2 ? ['biomasse', 'protein', 'enzym', 'lipid'] : ['biomasse', 'aminosaeure', 'protein', 'enzym']);
  const cols = $derived(COLS.map((id) => chips.find((c) => c.id === id && c.show) ?? null));
  /** Kompakte Zahlen für die Leiste: kein Leerzeichen vor der Einheit („5,51k“, „4,22µg“) */
  const tight = (x: string) => x.replace(/\s+(?=[^\d\s+−-])/g, '');
  const toggle = (id: ResId) => (open = open === id ? null : id);

  let open = $state<ResId | null>(null);
  const detail = $derived(visible.find((c) => c.id === open));
</script>

<svelte:window onpointerdown={(e) => { if (open && !(e.target as Element).closest('.resbar')) open = null; }} />

<div class="resbar">
  <div class="bar">
    <!-- Oben vier feste Spalten, Zahlen kompakt, Schrift in voller Größe; nichts springt (Feedback 74, 81, 92) -->
    <div class="toprow">
    <div class="cols">
      {#each cols as c, i (COLS[i])}
        {#if c}
          {@const d = RES[c.id]}
          <button class="item" class:bio={c.id === 'biomasse'} class:flash={flash.includes(c.id)} style:--c={d.color} data-res={c.id} class:on={open === c.id} aria-label="{d.name}: {c.amount}" onclick={() => toggle(c.id)}>
            {#if c.empty}
              <span class="line1"><span class="ic"><Icon id={d.icon} size={17} /></span><span class="val neg">leer</span></span>
              <span class="rate num neg">−{tight(fmt(c.empty.missing))}/s</span>
            {:else}
              <span class="line1"><span class="ic"><Icon id={d.icon} size={17} /></span><span class="val num" class:serif={c.id === 'biomasse'}>{tight(c.short)}</span></span>
              {#if c.warn}<span class="rate num neg">{tight(c.warn)}</span>
              {:else if c.rate}<span class="rate num" class:neg={c.bad} class:pos={!c.bad && c.id === 'aminosaeure'}>{tight(c.rate)}</span>{/if}
            {/if}
          </button>
        {:else}
          <span class="item empty" aria-hidden="true"></span>
        {/if}
      {/each}
    </div>
    <!-- Feedback 180: Optionen als Zahnrad oben rechts -->
    <button class="gear" class:on={store.tab === 'optionen'} aria-label="Optionen" aria-pressed={store.tab === 'optionen'} onclick={openOptions}><Icon id="optionen" size={22} /></button>
    </div>
    <!-- Darunter ATP als Energiebalken über die volle Breite, mit Zahl (Feedback 90, 92) -->
    {#if atp}
      <button class="atprow" class:flash={flash.includes('atp')} class:low={atp.low} style:--c={atp.low ? 'var(--bad)' : RES.atp.color} data-res="atp" class:on={open === 'atp'} aria-label="ATP: {atp.amount}" onclick={() => toggle('atp')}>
        <span class="ic"><Icon id="atp" size={17} /></span>
        <!-- Balken = Auslastung der Bildung; man sieht, wie viel Luft noch ist (Feedback 128) -->
        <span class="cover"><span style:width="{Math.min(1, atpLoad) * 100}%"></span></span>
        <span class="atpval num">{tight(per(L.atpSupply))}&nbsp;· {fmt(atpLoad * 100, 0)}&nbsp;%</span>
        {#if o2Short}<span class="o2warn num" title="Sauerstoff begrenzt die Zellatmung"><Icon id="sauerstoff" size={14} />{fmt(o2Cover * 100, 0)}&nbsp;%</span>{/if}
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
        {#if detail.balance}
          <div class="line small bal" class:bad={detail.balance.bad}><span>{detail.balance.label}</span><b class="num">{detail.balance.value}</b></div>
          <div class="small baltext">{detail.balance.text}</div>
        {/if}
        {#if detail.hint}<div class="small muted">{detail.hint}</div>{/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .resbar { width: 100%; }
  /* Die „Membran“: oben vier feste Spalten, darunter der Energiebalken */
  .bar {
    background: var(--bar-bg);
    border: 1.5px solid var(--bar-line);
    border-radius: 22px 26px 22px 27px / 26px 22px 27px 22px;
    /* genug Abstand, damit nichts über die Rundung ragt (Feedback 82) */
    padding: 2px 10px 5px 10px;
    box-shadow: inset 0 0 0 3px var(--bar-bg), inset 0 0 0 4px var(--line-soft);
  }
  /* Stil A (Feedback 178): vier gleich breite Kacheln in Ressourcenfarbe, rechts das Zahnrad */
  .toprow { display: flex; align-items: center; gap: 6px; padding: 4px 0 3px; }
  .cols { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; align-items: stretch; }
  .gear {
    flex: none; width: 44px; height: 44px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
    background: none; border: 1.3px solid var(--line-soft); color: var(--ink-2); padding: 0;
  }
  .gear.on { color: var(--ochre); border-color: var(--ochre); }
  .flash { animation: flash 1.2s ease-out 2; }
  @keyframes flash {
    0% { background: color-mix(in srgb, var(--c) 45%, transparent); box-shadow: 0 0 14px var(--c); }
    100% { background: transparent; box-shadow: none; }
  }
  .item {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: stretch;
    gap: 1px;
    min-width: 0;
    overflow: hidden;
    background: color-mix(in srgb, var(--c) 9%, transparent);
    border: 1.2px solid color-mix(in srgb, var(--c) 55%, transparent);
    border-radius: 10px;
    padding: 2px 4px;
    min-height: 44px;
    text-align: left;
    color: var(--c);
  }
  .item.empty { pointer-events: none; background: none; border: 1.2px dashed var(--line-soft); opacity: 0.5; }
  .item.on, .atprow.on { background: color-mix(in srgb, var(--c) 16%, transparent); }
  .ic { flex: none; display: inline-flex; color: var(--c); }
  .line1 { display: flex; align-items: center; gap: 2px; min-width: 0; line-height: 1.15; }
  .val { font-weight: 700; font-size: 0.9rem; color: var(--ink); white-space: nowrap; letter-spacing: -0.01em; }
  .rate { font-size: 0.7rem; color: var(--c); white-space: nowrap; font-weight: 600; }
  .bio .val { font-size: 0.95rem; }
  .rate.neg, .val.neg { color: var(--bad); }
  .baltext { color: var(--ink-2); margin-top: 1px; }
  .rate.pos { color: var(--good); }
  .serif { font-family: var(--serif); }
  .atprow {
    display: flex; align-items: center; gap: 6px; width: 100%;
    background: none; border: none; border-radius: 10px; padding: 2px 2px 1px; min-height: 26px;
    color: var(--c); border-top: 1px solid var(--line-soft);
  }
  .o2warn { flex: none; display: inline-flex; align-items: center; gap: 1px; font-size: 0.72rem; font-weight: 700; color: var(--warn); white-space: nowrap; }
  .atpval { flex: none; font-size: 0.78rem; font-weight: 700; color: var(--c); white-space: nowrap; min-width: 4.5em; text-align: right; }
  .cover { flex: 1; display: block; height: 5px; border-radius: 99px; background: color-mix(in srgb, var(--c) 22%, transparent); overflow: hidden; }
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
  /* Wert rechts in fester Spalte, nie in die nächste Zeile (Feedback 167) */
  .line { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .line > :first-child { min-width: 0; }
  .line > :last-child { flex: none; white-space: nowrap; text-align: right; }
</style>

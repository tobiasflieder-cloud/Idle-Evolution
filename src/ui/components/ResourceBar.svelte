<script lang="ts">
  // Obere Leiste als „Membran“ (Feedback 92): oben vier feste Spalten je Stufe (Feedback 189), darunter ATP als Energiebalken.
  // Antippen klappt die Übersicht aller Ressourcen auf (Vorrat und Rate); eine Zeile antippen zeigt ihre Details.
  // Roter Punkt: eine nicht angezeigte Ressource läuft ins Minus oder ist leer. DNA steht nur im Reiter Evolution.
  import { slide } from 'svelte/transition';
  import { store, openOptions, openAuto } from '../game.svelte';
  import { autoMenuOpen, autoActiveCount } from '../../core/actions';
  import { fmt, fmtArea, fmtMass, fmtFactor, fmtRatio } from '../../core/num';
  import { RES, RES_UNIT, splitRate, type ResId } from '../resources';
  import Icon from './Icon.svelte';
  import { stageOf, aminoPerProtein, habitatNow, reachFood } from '../../core/tick';
  import { HABITATS, PROD } from '../../core/data';
  import { barCols, hiddenWarn, resStatus, aminoFlowText } from '../resStatus';
  import { countParts, fmtShare } from '../../core/counts';
  import { aminoHelp, zytoAmino } from '../structInfo';
  import { GENE, type CountTarget } from '../../core/data';

  const s = $derived(store.s);
  const L = $derived(s.live);
  const atpRatio = $derived(L.atpDemand > 0 ? Math.min(1, L.atpSupply / L.atpDemand) : 1);
  /** Auslastung der ATP-Bildung (Feedback 128): Bedarf geteilt durch Bildung, über 100 % = Mangel */
  const atpLoad = $derived(L.atpSupply > 0 ? L.atpDemand / L.atpSupply : 0);
  const running = $derived(s.run.structures.zytoplasma.count > 0);
  /** Punkt 215: Auto-Knopf unter dem Zahnrad, ab lac-Operon (Punkt 241: oder Ras/MAPK) */
  const autoOpen = $derived(autoMenuOpen(s));
  const autoN = $derived(autoOpen ? autoActiveCount(s) : 0);


  interface Row { label: string; value: string }
  interface Chip {
    id: ResId;
    short: string;
    amount: string;
    /** Rate klein unter der Zahl, z. B. „+12/s“ */
    rate?: string;
    /** Gebildet / Bedarf / Verbraucht … */
    rows?: Row[];
    /** Bilanz: Zahl an fester Stelle (label + value), erklärender Satz darunter (Feedback 81) */
    balance?: { label: string; value: string; text: string; bad: boolean };
    /** Engpass: Vorrat praktisch leer, Bedarf größer als Bildung (Feedback 86) */
    empty?: { missing: number };
    hint?: string;
    /** Stufe 2: Engpass eines Zwischenprodukts (Aminosäuren) als Kürzel neben der Rate (Punkt 250); die Menge steht im Detail */
    warn?: string;
    low?: boolean;
    /** Bilanz negativ: Rate rot */
    bad?: boolean;
    show: boolean;
  }
  /** Kurz aufleuchten, wenn sich eine Ressource sprunghaft ändert (z. B. Meilenstein) */
  const flash = $derived(store.flash);
  const per = (x: number) => `${fmt(x)}/s`;
  /** Feedback 188: zählende Boni als eigene Zeilen (bereits in der Rate enthalten) */
  const cnt = (to: CountTarget): Row[] => countParts(s, to).map((c) => ({ label: `darin ${GENE[c.id].name}`, value: fmtShare(c.share) }));
  const signed = (x: number) => (x < -0.0005 ? `−${fmt(-x)}/s` : `+${fmt(Math.max(0, x))}/s`);
  const aminoIn = $derived(L.aminoProd + L.aminoImport);
  const hasRibo = $derived(s.run.structures.ribosom.count > 0);
  /** ab Stufe 2 (Proto-Eukaryot und Eukaryot): Lipide statt Aminosäuren in der Leiste */
  const stage2 = $derived(stageOf(s) >= 2);
  const s3 = $derived(stageOf(s) >= 3);
  /** Name des ersten Reiters */
  const home = $derived(stageOf(s) >= 4 ? 'Verbund' : 'Zelle');
  const aminoShort = $derived(hasRibo && aminoIn < L.riboMax * 0.995);
  const chips = $derived<Chip[]>([
    {
      id: 'biomasse', short: fmtMass(s.run.biomass), amount: fmtMass(s.run.biomass), rate: `+${fmtMass(L.biomassRate)}/s`,
      rows: [{ label: 'Gebildet', value: `${fmtMass(L.biomassRate)}/s` }, ...(L.cells.bio > 0 ? [{ label: 'darin Fresszellen', value: `${fmtMass(L.cells.bio)}/s` }] : []), ...(L.bioSer > 0 ? [{ label: 'darin glattes ER (Membranlipide)', value: `${fmtMass(L.bioSer)}/s` }] : []), ...cnt('biomasse')],
      hint: 'Hauptwährung: Damit kaufst du Strukturen und Zellen für den Kampf.',
      show: true,
    },
    {
      id: 'atp', short: per(L.atpSupply), amount: `Bildung ${per(L.atpSupply)} · Auslastung ${fmt(atpLoad * 100, 0)} %`,
      rows: [
        { label: 'Bildung (Kapazität)', value: per(L.atpSupply) }, { label: 'Bedarf aller Prozesse', value: per(L.atpDemand) }, { label: 'Auslastung', value: `${fmt(atpLoad * 100, 0)} %` },
        ...(L.mitoCap > 0 ? [{ label: 'Veratmet / Kapazität Mitochondrien', value: `${fmt(L.respired)} / ${fmt(L.mitoCap)} Glukose/s` }] : []),
        ...(L.cells.atp > 0 ? [{ label: 'darin Energiezellen', value: per(L.cells.atp) }] : []),
        ...(L.cells.buffer > 0 ? [{ label: 'Aus Reserven der Speicherzellen', value: per(L.cells.buffer) }] : []),
        ...cnt('atp'),
      ],
      balance: L.atpSupply < L.atpDemand * 0.995
        ? { label: 'Es fehlen', value: per(L.atpDemand - L.atpSupply), text: L.mitoCap > 0 ? 'Alle Prozesse laufen langsamer. Mehr Membran bringt mehr Zucker, mehr Cristae holen mehr ATP aus jeder Glukose (Details im Stoffwechsel).' : 'Alle Prozesse laufen langsamer. Mehr Membran hilft (Details im Stoffwechsel).', bad: true }
        : { label: 'Überschuss', value: `+${per(L.atpSupply - L.atpDemand)}`, text: 'Ungenutzt, denn ATP wird nicht gelagert. Du kannst mehr Prozesse betreiben.', bad: false },
      // Feedback 132: Mangel (Auslastung über 100 %) rot
      low: atpRatio < 0.995,
      show: running,
    },
    {
      // Bilanz aus Bildung und Bedarf (Feedback 57): rot, wenn die Ribosomen mehr wollen als da ist
      // Punkt 233 (v0.57.0): Aminosäuren sind ein Fluss, angezeigt wird der Zufluss statt einer Menge
      id: 'aminosaeure', short: aminoFlowText(s), amount: `Zufluss ${per(aminoIn)}`, rate: signed(aminoIn - (hasRibo ? L.riboMax : 0)), bad: hasRibo && aminoIn < L.riboMax * 0.995,
      rows: [
        ...(s.run.amino.toNumber() >= 1 ? [{ label: 'Kleiner Vorrat', value: fmt(s.run.amino) }] : []),
        { label: 'Gebildet im Zytoplasma', value: per(zytoAmino(s)) },
        // Punkt 288: weitere Quellen ab Stufe 3
        ...(L.aminoMito > 0 ? [{ label: 'Mitochondrium (Citratzyklus)', value: per(L.aminoMito) }] : []),
        ...(L.aminoLyso > 0 ? [{ label: 'Lysosomen (Autophagie)', value: per(L.aminoLyso) }] : []),
        ...cnt('aminosaeure'),
        ...(L.aminoImport > 0 ? [{ label: 'Aufgenommen (Transporter)', value: per(L.aminoImport) }] : []),
        ...(L.aminoAtt > 1.001 ? [{ label: 'davon durch Attenuation (trpL)', value: `${fmtFactor(L.aminoAtt)}` }] : []),
        ...(hasRibo ? [{ label: 'Bedarf der Ribosomen', value: per(L.riboMax) }, { label: 'Verbraucht', value: per(L.aminoUse) }] : []),
        // Punkt 232: wohin die übrigen Aminosäuren gehen
        ...(L.synthAa > 0 ? [{ label: 'Labor (Aufträge)', value: per(L.synthAa) }] : []),
        ...(L.nucDeNovo > 0 ? [{ label: 'De-novo-Nukleotide', value: per(L.nucDeNovo) }] : []),
      ],
      balance: !hasRibo
        ? { label: 'Überschuss', value: `+${per(aminoIn)}`, text: 'Wird gelagert (noch keine Ribosomen).', bad: false }
        : aminoIn < L.riboMax * 0.995
          ? { label: 'Es fehlen', value: per(L.riboMax - aminoIn), text: `Die Ribosomen warten auf Nachschub. Hilft: ${aminoHelp(s)}, Aminosäure-Transporter oder das Gen trpL (Attenuation).`, bad: true }
          : { label: 'Überschuss', value: `+${per(aminoIn - L.riboMax)}`, text: 'Wird gelagert.', bad: false },
      hint: `Fluss: Aminosäuren werden sofort verbraucht (Ribosomen, dann Labor und De-novo-Nukleotide), ein Vorrat bildet sich kaum. Baustoff: Ribosomen verknüpfen Aminosäuren zu Proteinen (aktuell ${fmtRatio(aminoPerProtein(s))}, bestenfalls ${fmtRatio(PROD.aminoPerProtein)}).`,
      show: running,
    },
    {
      id: 'protein', short: fmt(s.run.proteins), amount: fmt(s.run.proteins), rate: signed(L.proteinNet),
      // Stufe 2: Aminosäuren stehen nicht fest in der Leiste, nur als Warnung unter den Proteinen
      warn: stage2 && aminoShort ? 'AS' : undefined,
      rows: [
        { label: 'Gebildet', value: per(L.proteinRate) },
        ...cnt('protein'),
        // Feedback 169: Ausbeute als Verhältnis Aminosäuren : Protein
        { label: 'Aminosäuren je Protein', value: `aktuell ${fmtRatio(aminoPerProtein(s))} (bestenfalls ${fmtRatio(PROD.aminoPerProtein)})` },
        ...(L.foldUse > 0 ? [{ label: 'Gefaltet zu Enzymen (Chaperone)', value: per(L.foldUse) }] : []),
        ...(L.lysoProtein > 0 ? [{ label: 'Zu Hydrolasen (Lysosomen)', value: per(L.lysoProtein) }] : []),
        ...(L.foldUse > 0 || L.lysoProtein > 0 ? [{ label: 'Bleibt übrig', value: per(L.proteinNet) }] : []),
        ...(stage2 ? [{ label: 'Aminosäuren gebildet', value: per(aminoIn) }, { label: 'Bedarf der Ribosomen', value: per(L.riboMax) }, { label: 'Davon an die Ribosomen', value: per(L.aminoUse) }] : []),
        ...(stage2 && L.synthAa > 0 ? [{ label: 'Aminosäuren ans Labor', value: per(L.synthAa) }] : []),
        ...(stage2 && L.nucDeNovo > 0 ? [{ label: 'Aminosäuren an De-novo-Nukleotide', value: per(L.nucDeNovo) }] : []),
      ],
      balance: stage2 && aminoShort ? { label: 'Aminosäuren fehlen', value: per(L.riboMax - aminoIn), text: `Die Ribosomen warten auf Aminosäuren. Hilft: ${aminoHelp(s)}, Aminosäure-Transporter oder das Gen trpL.`, bad: true } : undefined,
      hint: s.run.enzymeEra ? 'Für Ertrag-Pfade, Enzym-Stufen, die meisten Stoffwechsel-Upgrades und Merkmale. Chaperone falten einen Teil zu Enzymen.' : 'Für Ertrag-Pfade, Enzyme, Enzym-Stufen, Stoffwechsel-Upgrades und Merkmale.',
      show: hasRibo || s.run.proteins.gt(0),
    },
    {
      // Punkt 228 (v0.56.0): Enzyme in Units (U); die Einheit setzt die Anzeige klein hinter die Zahl
      id: 'enzym', short: fmt(s.run.enzStock), amount: `${fmt(s.run.enzStock)} U`, rate: signed(L.enzymeRate),
      rows: [
        { label: 'Gefaltet von Chaperonen', value: `${fmt(L.enzymeRate)} U/s` },
        ...(L.foldUse > 0 ? [{ label: 'Je gefaltetem Protein', value: `${fmt(L.enzymeRate / L.foldUse, 1)} U` }] : []),
        ...cnt('enzym'),
      ],
      hint: 'Enzyme zählen in Units (U), also nach ihrer Aktivität: 1 U setzt 1 µmol Substrat pro Minute um. Ein gefaltetes Enzym arbeitet sehr schnell und bringt viele U, deshalb darf die Zahl größer sein als die der Proteine. Damit bezahlst du Sparsamkeit, Spezial-Pfade, die Proteinqualitätskontrolle, Cristae und die Kampf-Enzyme.',
      show: s.run.enzymeEra,
    },
    {
      id: 'lipid', short: fmt(s.run.lipids), amount: fmt(s.run.lipids), rate: `+${fmt(L.lipidRate)}/s`,
      rows: [
        { label: 'Fettsäure-Transporter', value: per(L.lipidTrans) },
        { label: 'Aus dem Zytoplasma', value: per(L.lipidZyto) },
        ...(L.lipidSer > 0 ? [{ label: 'Glattes ER', value: per(L.lipidSer) }] : []),
        ...(L.cells.lipid > 0 ? [{ label: 'Speicherzellen', value: per(L.cells.lipid) }] : []),
        ...cnt('lipid'),
      ],
      // Punkt 238 (v0.58.0): Tipps, woher Lipide kommen, stehen hier statt in jeder Struktur-Karte
      hint: `Baumaterial für Membranen: Membran-Organellen brauchen ab dem 10. Stück zusätzlich Lipide. Mehr Lipide: Fettsäure-Transporter (${home})${stageOf(s) >= 3 ? `, glattes ER (${home})` : ''}${stageOf(s) >= 4 ? ', Speicherzellen' : ''}, Lipidtröpfchen (Stoffwechsel), das Gen Seipin und die Acetyl-CoA-Carboxylase im Labor.`,
      show: stage2,
    },
    {
      id: 'nukleotid', short: fmt(s.run.nucleotides), amount: fmt(s.run.nucleotides), rate: `+${fmt(L.nucleotideRate, 2)}/s`,
      rows: [
        ...(L.lootDigest > 0 ? [{ label: 'Aus verdauter Beute', value: per(Math.max(0, L.nucleotideRate - L.nucSynth - L.fremdNuc)) }] : []),
        ...(L.fremdNuc > 0 ? [{ label: 'Aus abgebauten Fremdgenen', value: per(L.fremdNuc) }] : []),
        ...(L.nucDeNovo > 0 ? [{ label: 'Nukleotidsynthese (kostet Aminosäuren)', value: per(L.nucSynth) }] : []),
        ...cnt('nukleotid'),
      ],
      hint: 'Bausteine der DNA: Jeder Replikationszyklus verbraucht sie, der Rest kann in „Replikation vorbereiten“ fließen. Quellen sind Beute, abgebaute Fremdgene und die Nukleotidsynthese.',
      show: !!s.run.enzymes.nuklease || (s.run.meta.denovo ?? 0) > 0 || L.fremdNuc > 0 || s.run.creatures > 0 || s.run.nucleotides.gt(0),
    },
    {
      id: 'fremdgen', short: fmt(s.run.fremdgene), amount: fmt(s.run.fremdgene), rate: L.fremdDecay > 0 ? `−${fmt(L.fremdDecay)}/s` : undefined,
      rows: [...cnt('fremdgen').map((r) => ({ ...r, label: `Je Welle ${r.label}` })), ...(L.fremdDecay > 0 ? [{ label: 'Abbau (Restriktionsenzyme)', value: `−${per(L.fremdDecay)}` }] : [])],
      hint: 'Aus besiegten Gegnern; für Kampf-Upgrades. Überzählige werden zu Nukleotiden abgebaut.',
      show: s.run.creatures > 0 || s.run.fremdgene.gt(0),
    },
    {
      id: 'beutereste', short: fmt(s.run.loot), amount: fmt(s.run.loot), rate: L.lootDigest > 0 ? `−${fmt(L.lootDigest)}/s` : undefined,
      rows: L.lootDigest > 0 ? [{ label: 'Verdaut', value: `−${per(L.lootDigest)}` }] : [],
      hint: 'Reste besiegter Gegner; Nukleasen bzw. Lysosomen verdauen sie zu Nukleotiden.',
      show: s.run.creatures > 0 || s.run.loot.gt(0),
    },
    {
      id: 'hydrolase', short: fmt(s.run.hydrolases), amount: fmt(s.run.hydrolases), rate: `+${fmt(L.hydroRate)}/s`,
      rows: [{ label: 'Gebildet in den Lysosomen', value: per(L.hydroRate) }],
      hint: 'Verdauungsenzyme der Lysosomen; für die Hydrolasen-Upgrades im Kampf.',
      show: s3 && (s.run.structures.lysosom?.count ?? 0) > 0,
    },
    {
      id: 'camp', short: fmt(s.run.camp), amount: fmt(s.run.camp), rate: `+${fmt(L.campRate, 2)}/s`,
      rows: [{ label: 'Kernzellen', value: `${fmt(L.campRate - L.cells.camp, 2)}/s` }, { label: 'Signalzellen', value: `${fmt(L.cells.camp, 2)}/s` }],
      hint: 'Botenstoff des Verbunds, bezahlt die Stufen der Zelltypen. Hungernde Dictyostelium-Amöben senden cAMP in Pulsen aus. Die Nachbarn antworten, leiten das Signal weiter und wandern zur Quelle. So sammeln sich bis zu 100.000 Zellen.',
      show: stageOf(s) >= 4,
    },
    {
      id: 'reichweite', short: fmtArea(s.run.reach), amount: fmtArea(s.run.reach), rate: `+${fmtArea(L.reachRate * 3600)}/h`,
      rows: [
        { label: 'Wanderzellen', value: `${fmtArea(L.reachRate * 3600)}/h` },
        { label: 'Lebensraum', value: HABITATS[habitatNow(s)].name },
        { label: 'Erreichbare Glukose', value: fmtFactor(reachFood(s)) },
      ],
      hint: 'Besiedelte Fläche. Je größer sie ist, desto mehr Zucker erreicht der Verbund; an festen Schwellen öffnen sich neue Lebensräume. Die „Schnecke“ (Pseudoplasmodium) von Dictyostelium kriecht mehrere Zentimeter weit zum Licht. Einen großen Sprung bringt ein Fruchtkörper (Verbund, Zelltypen).',
      show: stageOf(s) >= 4,
    },
  ]);
  const visible = $derived(chips.filter((c) => c.show));
  const atp = $derived(visible.find((c) => c.id === 'atp'));
  /** Vier feste Spalten je Stufe (Feedback 189). Noch nicht freie Stoffe lassen ihre Spalte leer. */
  const COLS = $derived<ResId[]>(barCols(stageOf(s), s.run.enzymeEra));
  /** Warnpunkt: nicht angezeigte Ressource im Minus oder leer */
  const warnIds = $derived(hiddenWarn(s));
  const stat = $derived(Object.fromEntries(resStatus(s).map((x) => [x.id, x])));
  /** Reihenfolge der Übersicht: erst die Leiste, dann ATP, dann der Rest */
  const all = $derived([...COLS, 'atp' as ResId, ...visible.map((c) => c.id).filter((id) => !COLS.includes(id) && id !== 'atp')]
    .map((id) => visible.find((c) => c.id === id)).filter((c): c is Chip => !!c));
  const cols = $derived(COLS.map((id) => chips.find((c) => c.id === id && c.show) ?? null));
  /** Punkt 298.7: überall dieselbe Schreibweise, mit Einheit und Leerzeichen („5,10e19 U“, „+113 g/s“) */
  const withU = (id: ResId, x: string) => { const [a, b] = splitRate(x); return RES_UNIT[id] ? `${a} ${RES_UNIT[id]}${b}` : x; };
  /** Punkt 300: Zahl und Einheit („2,48e20“ + „U“, „93,2“ + „kg“): so groß wie die Zahl, nur mit schmalerem Abstand (Punkt 303) */
  const split = (id: ResId, x: string): [string, string] => {
    const m = (id === 'biomasse' || RES_UNIT[id] ? /^(.*\d(?: [kMGT](?= U))?) ?((?:[pnµmkMG]?g|G?t|U)?(?:\/s)?)$/ : /^(.*?)(\/s)?$/).exec(x);
    return m ? [m[1], m[2] ?? ''] : [x, ''];
  };
  /** Antippen der Leiste: Übersicht auf bzw. zu; die angetippte Ressource ist darin ausgeklappt */
  function toggle(id: ResId) {
    if (panel) { panel = false; sel = null; }
    else { panel = true; sel = id; }
  }
  let panel = $state(false);
  let sel = $state<ResId | null>(null);
  /** in der Leiste markiert, solange die Übersicht offen ist */
  const open = $derived(panel ? sel : null);
</script>

<svelte:window onpointerdown={(e) => { if (panel && !(e.target as Element).closest('.resbar')) { panel = false; sel = null; } }} />

<div class="resbar">
  <div class="bar">
    <!-- Oben vier feste Spalten, Zahlen kompakt, Schrift in voller Größe; nichts springt (Feedback 74, 81, 92) -->
    <div class="toprow">
    <div class="cols">
      {#if warnIds.length > 0}<span class="wdot" title="Im Minus oder leer: {warnIds.map((id) => RES[id].name).join(', ')}" aria-label="Warnung: {warnIds.map((id) => RES[id].name).join(', ')} im Minus oder leer"></span>{/if}
      {#each cols as c, i (COLS[i])}
        {#if c}
          {@const d = RES[c.id]}
          <button class="item" class:bio={c.id === 'biomasse'} class:flash={flash.includes(c.id)} style:--c={d.color} data-res={c.id} class:on={open === c.id} aria-label="{d.name}: {c.amount}{c.warn ? ', Aminosäuren fehlen' : ''}" onclick={() => toggle(c.id)}>
            {#if c.empty}
              <span class="line1"><span class="ic"><Icon id={d.icon} size={14} /></span><span class="val neg">leer</span></span>
              <span class="rate num neg">−{fmt(c.empty.missing)}/s</span>
            {:else}
              {@const v = split(c.id, withU(c.id, c.short))}
              <span class="line1"><span class="ic"><Icon id={d.icon} size={14} /></span><span class="val num">{v[0]}{#if v[1]}<span class="un" class:gap={!v[1].startsWith('/')}>{v[1]}</span>{/if}</span></span>
              {#if c.rate}{@const rt = split(c.id, withU(c.id, c.rate))}<span class="rate num" class:neg={c.bad}>{rt[0]}{#if rt[1]}<span class="un" class:gap={!rt[1].startsWith('/')} class:hide={!!c.warn}>{rt[1]}</span>{/if}{#if c.warn}<b class="wtag" title="Aminosäuren fehlen">{c.warn}</b>{/if}</span>{/if}
            {/if}
          </button>
        {:else}
          <!-- noch nicht freie Spalte: bleibt leer, öffnet aber wie die anderen die Übersicht -->
          <button class="item empty" aria-label="Alle Ressourcen" onclick={() => toggle(COLS[0])}></button>
        {/if}
      {/each}
    </div>
    <!-- Feedback 180: Optionen als Zahnrad oben rechts -->
    <button class="gear" class:on={store.tab === 'optionen'} aria-label="Optionen" aria-pressed={store.tab === 'optionen'} onclick={openOptions}><Icon id="optionen" size={22} /></button>
    </div>
    <!-- Darunter ATP als Energiebalken über die volle Breite, mit Zahl (Feedback 90, 92). Ab lac-Operon endet er vor
         der Zahnrad-Spalte; darunter sitzt der Auto-Knopf (Punkt 215). -->
    {#if atp || autoOpen}
    <div class="botrow">
    {#if atp}
      <button class="atprow" class:flash={flash.includes('atp')} class:low={atp.low} style:--c={atp.low ? 'var(--bad)' : RES.atp.color} data-res="atp" class:on={open === 'atp'} aria-label="ATP: {atp.amount}" onclick={() => toggle('atp')}>
        <span class="ic"><Icon id="atp" size={17} /></span>
        <!-- Balken = Auslastung der Bildung; man sieht, wie viel Luft noch ist (Feedback 128) -->
        <span class="cover"><span style:width="{Math.min(1, atpLoad) * 100}%"></span></span>
        <span class="atpval num">{per(L.atpSupply)}&nbsp;· {fmt(atpLoad * 100, 0)}&nbsp;%</span>
      </button>
    {:else}<span class="atprow spacer"></span>{/if}
    {#if autoOpen}
      <button class="autobtn num" class:on={store.tab === 'auto'} class:active={autoN > 0} aria-label="Automatisierung: {autoN} aktiv" aria-pressed={store.tab === 'auto'} onclick={openAuto}>Auto {autoN}</button>
    {/if}
    </div>
    {/if}
  </div>

  {#if panel}
    <!-- Feedback 189: Übersicht aller Ressourcen (Vorrat und Rate, negative Raten rot); Zeile antippen zeigt Details -->
    <div class="panel" transition:slide={{ duration: 180 }}>
      {#each all as c (c.id)}
        {@const d = RES[c.id]}
        {@const bad = !!stat[c.id]?.bad || !!stat[c.id]?.empty || !!c.bad || !!c.low}
        <button class="prow" class:on={sel === c.id} class:warn={warnIds.includes(c.id)} style:--c={d.color} aria-expanded={sel === c.id} onclick={() => (sel = sel === c.id ? null : c.id)}>
          <span class="ic"><Icon id={d.icon} size={20} /></span>
          <span class="pname">{d.name}</span>
          <span class="pval num">{c.id === 'atp' ? per(L.atpSupply) : c.empty ? 'leer' : c.short}{#if RES_UNIT[c.id] && !c.empty}<small class="u">{RES_UNIT[c.id]}</small>{/if}</span>
          <span class="prate num" class:neg={bad && c.id !== 'biomasse'}>{c.id === 'atp' ? `${fmt(atpLoad * 100, 0)} %` : c.empty ? `−${fmt(c.empty.missing)}/s` : c.rate && RES_UNIT[c.id] ? `${splitRate(c.rate)[0]} ${RES_UNIT[c.id]}${splitRate(c.rate)[1]}` : c.rate ?? ''}{#if c.warn}<b class="wtag" title="Aminosäuren fehlen">{c.warn}</b>{/if}</span>
        </button>
        {#if sel === c.id}
          <div class="detail" style:--c={d.color} style:--cs={d.soft}>
            <div class="grow">
              <div class="line"><b>{d.name}</b><b class="num">{c.amount}</b></div>
              {#each c.rows ?? [] as r}<div class="line small"><span>{r.label}</span><span class="num">{r.value}</span></div>{/each}
              {#if c.balance}
                <div class="line small bal" class:bad={c.balance.bad}><span>{c.balance.label}</span><b class="num">{c.balance.value}</b></div>
                <div class="small baltext">{c.balance.text}</div>
              {/if}
              {#if c.hint}<div class="small muted">{c.hint}</div>{/if}
            </div>
          </div>
        {/if}
      {/each}
      <p class="tiny muted pfoot">Antippen der Leiste schließt die Übersicht.</p>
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
    padding: 2px 8px 5px 8px;
    box-shadow: inset 0 0 0 3px var(--bar-bg), inset 0 0 0 4px var(--line-soft);
  }
  /* Stil A (Feedback 178): vier gleich breite Kacheln in Ressourcenfarbe, rechts das Zahnrad */
  .toprow { display: flex; align-items: center; gap: 4px; padding: 4px 0 3px; }
  .cols { position: relative; flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; align-items: stretch; }
  .gear {
    position: relative; flex: none; width: 38px; height: 38px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
    background: none; border: 1.3px solid var(--line-soft); color: var(--ink-2); padding: 0;
  }
  .gear::before { content: ''; position: absolute; inset: -4px -3px; } /* größere Tippfläche */
  .gear.on { color: var(--ochre); border-color: var(--ochre); }
  .flash { animation: flash 1.2s ease-out 2; }
  @keyframes flash {
    0% { background: color-mix(in srgb, var(--c) 45%, transparent); box-shadow: 0 0 14px var(--c); }
    100% { background: transparent; box-shadow: none; }
  }
  .item {
    position: relative;
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: stretch;
    gap: 1px;
    min-width: 0;
    overflow: hidden;
    background: color-mix(in srgb, var(--c) 15%, transparent);
    border: 1.2px solid color-mix(in srgb, var(--c) 65%, transparent);
    border-radius: 10px;
    padding: 2px;
    min-height: 44px;
    text-align: left;
    color: var(--ink);
  }
  .item.empty { background: none; border: 1.2px dashed var(--line-soft); opacity: 0.5; }
  .item.on, .atprow.on { background: color-mix(in srgb, var(--c) 28%, transparent); }
  .ic { flex: none; display: inline-flex; color: var(--c); }
  .line1 { display: flex; align-items: center; gap: 2px; min-width: 0; line-height: 1.15; }
  /* Punkte 300 und 303: Piktogramm vorn in Ressourcenfarbe, weiße Zahlen in einer festen Größe je Kästchenbreite, die auch
     für „2,36e22 U“ reicht; die Einheit ist so groß wie die Zahl */
  .val, .rate { white-space: nowrap; }
  .val { font-weight: 700; font-size: 0.95rem; color: var(--ink); letter-spacing: -0.03em; }
  .un.gap { margin-left: 0.16em; }
  .rate { font-size: 0.7rem; color: var(--ink-2); font-weight: 600; }
  @container (max-width: 88px) { .val { font-size: 0.78rem; } .rate { font-size: 0.7rem; letter-spacing: -0.02em; } }
  @container (max-width: 74px) { .val { font-size: 0.74rem; } .rate { font-size: 0.66rem; } .hide { display: none; } }
  @container (max-width: 67px) { .val { font-size: 0.67rem; } .rate { font-size: 0.62rem; } }
  @media (max-width: 380px) { .gear { width: 34px; height: 34px; } .gear::before { inset: -6px -3px; } .toprow { gap: 3px; } .cols { gap: 3px; } .bar { padding-left: 6px; padding-right: 6px; } }
  .rate.neg, .val.neg { color: var(--bad); }
  .wtag { color: var(--bad); font-size: 0.85em; margin-left: 2px; }
  .u { font-size: 0.88em; font-weight: 600; margin-left: 0.25em; opacity: 0.8; }
  .baltext { color: var(--ink-2); margin-top: 1px; }
  .botrow { display: flex; align-items: center; gap: 6px; border-top: 1px solid var(--line-soft); }
  .autobtn {
    flex: none; min-width: 44px; height: 24px; margin-top: 2px; padding: 0 5px; border-radius: 999px; white-space: nowrap;
    background: none; border: 1.2px solid var(--line-soft); color: var(--ink-2); font-size: 0.68rem; font-weight: 700; letter-spacing: -0.01em;
  }
  .autobtn.active { color: var(--sage); border-color: color-mix(in srgb, var(--sage) 60%, transparent); }
  .autobtn.on { color: var(--ochre); border-color: var(--ochre); }
  .atprow.spacer { flex: 1; }
  .atprow {
    display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0;
    background: none; border: none; border-radius: 10px; padding: 2px 2px 1px; min-height: 26px;
    color: var(--c);
  }
  .atpval { flex: none; font-size: 0.78rem; font-weight: 700; color: var(--ink); white-space: nowrap; min-width: 4.5em; text-align: right; }
  .low .atpval { color: var(--bad); }
  .cover { flex: 1; display: block; height: 5px; border-radius: 99px; background: color-mix(in srgb, var(--c) 22%, transparent); overflow: hidden; }
  .cover span { display: block; height: 100%; background: var(--c); border-radius: 99px; box-shadow: 0 0 6px var(--c); }
  /* Warnpunkt (Feedback 189): Überlagerung, ändert keine Breite */
  .wdot { position: absolute; top: -3px; right: -3px; z-index: 2; width: 10px; height: 10px; border-radius: 50%; background: var(--bad);
    box-shadow: 0 0 0 2px var(--bar-bg), 0 0 8px var(--bad); pointer-events: none; }
  .panel { margin-top: 6px; padding: 6px 8px; background: var(--bar-bg); border: 1.3px solid var(--bar-line); border-radius: 18px; display: flex; flex-direction: column; gap: 2px;
    max-height: 60vh; overflow-y: auto; overflow-x: hidden; }
  .prow { display: grid; grid-template-columns: 22px minmax(0, 1fr) minmax(4.6em, auto) minmax(5.4em, auto); align-items: center; gap: 6px;
    background: none; border: none; border-radius: 10px; padding: 5px 4px; min-height: 40px; color: var(--ink); text-align: left; width: 100%; }
  .prow.on { background: color-mix(in srgb, var(--c) 12%, transparent); }
  .prow.warn .pname { color: var(--bad); }
  .pname { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; font-size: 0.88rem; }
  .pval { color: var(--ink); text-align: right; white-space: nowrap; font-weight: 700; font-size: 0.88rem; }
  .prate { text-align: right; white-space: nowrap; font-size: 0.76rem; font-weight: 600; color: var(--ink-2); }
  .prate.neg { color: var(--bad); }
  .pfoot { margin: 4px 4px 0; }
  .tiny { font-size: 0.72rem; }
  .detail {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin: 2px 0 6px;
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

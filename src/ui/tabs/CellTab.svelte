<script lang="ts">
  import { store } from '../game.svelte';
  import { PROD, BOOST_LABEL, type StructureDef, type StructureId, type BoostKind } from '../../core/data';
  import { quoteStructure, buyStructure, structureVisible, structureUnlocked, unlockStructure, nextMilestone, milestonesBetween, canSpecialize, quotePath, pathLevel, pathUnlocked, pathGate, structuresOf, unlockCostOf, nukDnaPer, type PathId } from '../../core/actions';
  import { structMult, plasmidBonus, stageOf, golgiBonus, golgiWork, preyMult, geneMult, fighterName } from '../../core/tick';
  import { GOLGI } from '../../core/data';
  import { structIcon } from '../resources';
  import { toast, flashRes, cellFx, keepFilterFor } from '../game.svelte';
  import { sfx } from '../sound';
  import Bar from '../components/Bar.svelte';
  import { fmt, fmtMass, fmtFactor } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import CellCanvas from '../components/CellCanvas.svelte';
  import CellZoom from '../components/CellZoom.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Amt from '../components/Amt.svelte';
  import type { ResId } from '../resources';
  import CellTypes from '../components/CellTypes.svelte';
  import { cellTypesOf, quoteCell, quoteCellLevel, quoteFruit } from '../../core/actions';
  import UpgradesView from '../components/UpgradesView.svelte';
  import ImpactLine from '../components/ImpactLine.svelte';
  import { autoUnlocked, specialPathsActive, trpLRiboGain } from '../../core/actions';
  import AutoBadge from '../components/AutoBadge.svelte';
  import { log } from '../log';
  import { wechselText, wechselWort } from '../wechsel';

  const ALL_PATHS: { id: PathId; name: string }[] = [
    { id: 'eff', name: 'Ertrag' },
    { id: 'eco', name: 'Sparsamkeit' },
    { id: 'special', name: 'Spezial' },
  ];

  const s = $derived(store.s);
  const stage = $derived(stageOf(s));
  /** Feedback 147: Spezialpfad erst als Eukaryot */
  const PATHS = $derived(ALL_PATHS.filter((p) => p.id !== 'special' || specialPathsActive(s)));
  const visible = $derived(structuresOf(s).filter((d) => structureVisible(s, d.id)));
  const starting = $derived(s.run.structures.zytoplasma.count === 0);
  const firstCost = $derived(quoteStructure(s, 'zytoplasma').cost.toNumber());

  /** Zeitpunkt des letzten Kaufs: kurz danach öffnet ein Tipp auf den Namen keine Upgrades (Feedback 158) */
  let lastBuy = 0;
  let zoomOpen = $state(false);
  function buy(id: StructureId) {
    lastBuy = performance.now();
    const first = id === 'zytoplasma' && starting;
    const before = s.run.structures[id].count;
    if (!buyStructure(s, id)) return;
    sfx('buy');
    if (first) toast('Der Stoffwechsel läuft! Biomasse wächst jetzt von selbst.', 'good');
    for (const m of milestonesBetween(id, before, s.run.structures[id].count, stage)) {
      toast(`★ ${m.name}: ${Object.entries(m.boosts).map(([k, v]) => `${BOOST_LABEL[k as BoostKind]} ${fmtFactor(v!)}`).join(', ')}`, 'good');
      flashRes(...Object.keys(m.boosts).map((k) => BOOST_RES[k as BoostKind]));
      cellFx(id, 'milestone'); // jedes Erreichen leuchtet kurz auf (Feedback 159)
      sfx('milestone');
    }
  }

  /** Welche Ressource in der Leiste aufleuchtet, wenn ein Meilenstein diesen Wert verstärkt */
  const BOOST_RES: Record<BoostKind, string> = {
    biomass: 'biomasse', amino: 'aminosaeure', uptake: 'atp', ribo: 'protein', protOut: 'protein', plasmid: 'biomasse', nukDna: 'dna', loot: 'beutereste', fold: 'enzym', lipid: 'lipid', golgi: 'enzym', o2: 'atp', hydro: 'hydrolase', detox: 'lipid',
  };

  function unlock(d: StructureDef) {
    if (unlockStructure(s, d.id)) { toast(`Neu: ${d.name}`, 'good'); sfx('milestone'); }
  }

  // Zellansicht beim Scrollen (Feedback 95): nur zwei Zustände (groß/klein) per Schwellwert statt bei jedem
  // Scrollschritt die Höhe zu ändern. Scroll-Ereignisse höchstens einmal pro Bild, Layout ändert sich nur beim Umschalten.
  let compact = $state(false);
  /** Unterreiter: Strukturen oder alle Upgrades (Feedback 115) */
  const verbund = $derived(stage >= 4);
  /** v0.69.0: im Verbund kommt „Zelltypen“ dazu */
  const view = $derived(store.cellView === 'typen' && !verbund ? 'struct' : store.cellView);
  const anyCell = $derived(quoteFruit(s).ok || cellTypesOf(s).some((id) => quoteCell(s, id, 1).ok || quoteCellLevel(s, id, 1).ok));
  function setView(v: 'struct' | 'typen' | 'up') { if (store.cellView !== v) log('tab', { id: 'zelle-' + v }); store.cellView = v; }
  /** Antippen einer Strukturkarte: in den Reiter „Upgrades“ zu dieser Struktur springen (Feedback 131) */
  function openUp(id: StructureId) {
    log('win', { name: 'up-' + id });
    keepFilterFor(id);
    setView('up');
    store.focus = 'up-' + id;
  }
  /** Sprung in die Upgrades nur über den Namen mit „›“, nicht direkt nach einem Kauf (Fehltipp, Feedback 158) */
  function nameClick(id: StructureId) {
    if (performance.now() - lastBuy < 500) return;
    openUp(id);
  }
  /** Aufgeklappte Hinweise (einzeilig gekürzt, Antippen zeigt alles) */
  let openHint = $state<Record<string, boolean>>({});
  /** Filter der Upgrades (Feedback 131, 139: Ertrag zuerst und Standard, „Alle“ rechts): noch nicht freigeschaltete Arten ausgegraut */
  const FILTERS = $derived([
    { id: 'eff', label: 'Ertrag', lock: null },
    { id: 'eco', label: 'Sparsamkeit', lock: (s.prestige.genes.relA ?? 0) > 0 ? null : 'Gen relA nötig' },
    { id: 'special', label: 'Spezial', lock: (s.prestige.genes.rpoS ?? 0) > 0 || specialPathsActive(s) ? null : 'Gen rpoS nötig' },
    { id: 'alle', label: 'Alle', lock: null },
  ] as const);
  function setFilter(id: (typeof FILTERS)[number]['id']) { if (store.upFilter !== id) log('tab', { id: 'up-' + id }); store.upFilter = id; }
  $effect(() => { const fl = FILTERS.find((x) => x.id === store.upFilter); if (fl?.lock) store.upFilter = 'eff'; });
  const anyUpgrade = $derived(visible.some((d) => structureUnlocked(s, d.id) && hasUpgrade(d)));
  /** Feedback 162: Ist in dieser Upgrade-Art etwas bezahlbar? („Alle“: irgendetwas) */
  function filterAfford(fid: (typeof FILTERS)[number]['id']): boolean {
    if (fid === 'alle') return anyUpgrade;
    return visible.some((d) => structureUnlocked(s, d.id) && (
      (fid !== 'special' || specialPathsActive(s)) && !!d[fid] && pathUnlocked(s, d.id, fid) && !pathGate(s, d.id, fid) && !!quotePath(s, d.id, fid, 1)?.ok
      || (fid === 'special' && !!d.spec && canSpecialize(s, d.id).ok)));
  }
  /** Höhe der festen Zellansicht: darunter klebt die ×1/×10/Max-Auswahl (Feedback 112) */
  let pinH = $state(0);
  $effect(() => {
    const main = document.querySelector('main');
    if (!main) return;
    let queued = false;
    const check = () => {
      queued = false;
      const t = main.scrollTop;
      // Hysterese: erst ab 160 px klein, erst unter 60 px wieder groß (kein Flackern an der Grenze)
      const next = compact ? t > 60 : t > 160;
      if (next !== compact) compact = next;
    };
    const on = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    check();
    main.addEventListener('scroll', on, { passive: true });
    return () => main.removeEventListener('scroll', on);
  });

  /** Ist hinter „Upgrades“ etwas bezahlbar und freigeschaltet? */
  function hasUpgrade(d: StructureDef): boolean {
    for (const p of PATHS) {
      if (!d[p.id] || !pathUnlocked(s, d.id, p.id) || pathGate(s, d.id, p.id)) continue;
      if (quotePath(s, d.id, p.id, 1)?.ok) return true;
    }
    return !!d.spec && canSpecialize(s, d.id).ok;
  }

  /** Hauptwirkung in einer Zeile (farbcodiert) */
  function mainEffect(d: StructureDef): Seg[] {
    const L = s.live;
    const st = s.run.structures[d.id];
    switch (d.id) {
      case 'zytoplasma': return [{ res: 'biomasse', value: `${fmtMass(L.biomassRate.sub(L.cells.bio))}/s` }, { res: 'aminosaeure', value: `${fmt(L.aminoProd)}/s` }];
      case 'membran': return [{ res: 'glukose', value: `${fmt(L.sugarUptake)}/s` }];
      case 'ribosom': return [{ res: 'protein', value: `${fmt(L.proteinRate)}/s` }];
      case 'geissel': return [`Beute ${fmtFactor(preyMult(s))}`];
      case 'plasmid': return [`Produktion ${fmtFactor(1 + plasmidBonus(s))}`];
      case 'nukleoid': return [`DNA ${fmtFactor(1 + st.count * nukDnaPer(s))}`];
      case 'chaperon': return ['faltet ', { res: 'protein', value: `${fmt(L.foldUse)}/s` }, ' → ', { res: 'enzym', value: `${fmt(L.enzymeRate)}/s` }, ` · Kapazität ${fmt(L.foldMax)}/s`, ...(L.foldUse > 0 ? [` · ${fmt(L.enzymeRate / L.foldUse, 1)} U je gefaltetem Protein`] : [])];
      case 'fettsaeure': return [{ res: 'lipid', value: `${fmt(L.lipidTrans)}/s` }];
      case 'golgi': { const g = golgiBonus(s); return [`Enzyme ${fmtFactor(g.enz)} · Schaden ${fmtFactor(g.dmg)}`]; }
      case 'globin': return [`ATP der Atmung ${fmtFactor(L.globinMult)}`];
      case 'lysosom': return [{ res: 'hydrolase', value: `${fmt(L.hydroRate)}/s` }];
      case 'ser': return [{ res: 'lipid', value: `${fmt(L.lipidSer)}/s` }];
    }
  }

  type Seg = string | { res: ResId; value: string };
  /** Hinweis: fester Satz, Live-Zahl getrennt an fester Stelle (Feedback 81); rot nur bei echten Problemen; `tip` = Ausbau-Möglichkeit, `neutral` = Info (Feedback 101) */
  type Hint = string | { text: string; label?: string; value?: string; neutral?: boolean; tip?: boolean };
  /**
   * Was die Struktur gerade tut, als Satz aus Text und farbigen Kästchen.
   * Regel: ein Kästchen enthält immer nur eine Menge; Kapazitäten stehen als Text daneben.
   */
  function effectOf(d: StructureDef): { segs: Seg[]; hint?: Hint } {
    const st = s.run.structures[d.id];
    const L = s.live;
    const em = d.eff ? Math.pow(d.eff.mult, st.eff) : 1;
    switch (d.id) {
      case 'zytoplasma': {
        // Bei voller Energie: die Bildung geteilt durch den Anteil, den das Wachstum an ATP bekommt
        const own = L.biomassRate.sub(L.cells.bio); // ohne Fresszellen (Stufe 4)
        const full = own.toNumber() / Math.max(0.01, L.sinkEff.wachstum);
        const short = L.sinkEff.wachstum < 0.99;
        return {
          segs: ['Bildet ', { res: 'biomasse', value: `${fmtMass(own)}/s` }, ' und ', { res: 'aminosaeure', value: `${fmt(L.aminoProd)}/s` }],
          hint: short ? { text: 'Es fehlt ATP. Details im Stoffwechsel.', label: 'Bei voller Energie', value: `${fmtMass(full)}/s` } : undefined,
        };
      }
      case 'membran': {
        // Punkt 223: Nur die Membran treibt die Energie; die Nahrung (Stärke, Pulse) wirkt als Faktor
        return {
          segs: ['Aufgenommen: ', { res: 'glukose', value: `${fmt(L.sugarUptake)}/s` }, ` · Transport ${fmt(L.transportCap)}/s × Nahrung ${fmt(L.foodMult, 2)}`],
        };
      }
      case 'ribosom': {
        const cap = { res: 'aminosaeure' as ResId, value: `${fmt(L.riboMax)}/s` };
        const got = { res: 'aminosaeure' as ResId, value: `${fmt(L.aminoUse)}/s` };
        if (L.riboLimit === 'amino') {
          // Feedback 197: Mit trpL unter der Obergrenze zieht die Bildung mit, ein Ribosom mehr bringt noch etwas
          const tg = trpLRiboGain(s);
          return {
            segs: ['Könnten ', cap, ' verarbeiten, bekommen aber nur ', got, ' Aminosäuren.'],
            hint: tg
              ? { text: `trpL gleicht den Mangel teilweise aus (Attenuation jetzt ${fmtFactor(tg.att)}, bis ×${fmt(tg.max, 0)}).`, label: 'Ein Ribosom mehr', value: `+${fmt(tg.gain * 100, 1)} % Proteine`, neutral: true }
              : (s.prestige.genes.trpL ?? 0) > 0
                ? 'Mehr Ribosomen bringen gerade nichts, trpL ist am Limit. Hilft: mehr Zytoplasma oder Aminosäure-Transporter.'
                : 'Mehr Ribosomen bringen gerade nichts. Hilft: mehr Zytoplasma, Aminosäure-Transporter oder das Gen trpL.',
          };
        }
        if (L.riboLimit === 'atp') return {
          segs: ['Könnten ', cap, ' verarbeiten, schaffen wegen ATP-Mangel nur ', got, '.'],
          hint: 'Hilft: mehr ATP erzeugen (Details im Stoffwechsel).',
        };
        return { segs: ['Arbeiten voll: ', got, ' Aminosäuren → ', { res: 'protein', value: `${fmt(L.proteinRate)}/s` }, ' Proteine'] };
      }
      case 'geissel': {
        // Punkt 223: Chemotaxis zur Beute: mehr Beutereste und Fremdgene je Sieg
        const ms = structMult(s, 'geissel', 'loot');
        const full = (1 + PROD.geisselPrey * st.count * em * geneMult(s, 'dynein')) * ms;
        return {
          segs: [`Beute je Sieg ${fmtFactor(preyMult(s))}: mehr `, { res: 'beutereste', value: 'Beutereste' }, ' und ', { res: 'fremdgen', value: 'Fremdgene' }, ms > 1 ? ` · davon ${fmtFactor(ms)} aus Meilensteinen und Spezial` : ''],
          hint: L.sinkEff.bewegung < 0.99 ? { text: 'Es fehlt ATP: Die Geißeln schlagen schwächer.', label: 'Bei voller Energie', value: fmtFactor(full) } : undefined,
        };
      }
      case 'plasmid': return { segs: [`Produktion ${fmtFactor(1 + plasmidBonus(s))}`] };
      case 'chaperon': {
        // Höchstens die Hälfte der neuen Proteine wird gefaltet (Feedback 93)
        const half = L.proteinRate * PROD.foldShareMax;
        const can = L.foldMax * L.sinkEff.faltung;
        return {
          segs: ['Falten ', { res: 'protein', value: `${fmt(L.foldUse)}/s` }, ' zu ', { res: 'enzym', value: `${fmt(L.enzymeRate)}/s` }, ` · Kapazität ${fmt(L.foldMax)}/s`, ...(L.foldUse > 0 ? [` · ${fmt(L.enzymeRate / L.foldUse, 1)} U je gefaltetem Protein`] : [])],
          hint: L.sinkEff.faltung < 0.99 && can < half * 0.98
            ? 'Es fehlt ATP: Die Chaperone arbeiten langsamer.'
            : L.foldMax < half * 0.98
              ? { text: 'So viele Proteine könnten Chaperone falten (höchstens die Hälfte der neuen). Mehr Chaperone bringen mehr Enzyme.', label: 'Ausbau möglich', value: `bis ${fmt(half)}/s (jetzt ${fmt(L.foldUse)}/s)`, tip: true }
              : half > 0 ? { text: 'Mehr Enzyme gibt es nur mit mehr Ribosomen.', label: 'Falten die Hälfte aller neuen Proteine', value: 'Höchstwert', neutral: true } : undefined,
        };
      }
      case 'nukleoid': return { segs: [`DNA ${wechselWort(stage)} ${fmtFactor(1 + st.count * nukDnaPer(s))}`] };
      case 'fettsaeure': {
        return {
          segs: ['Nehmen auf: ', { res: 'lipid', value: `${fmt(L.lipidTrans)}/s` }, ` · aus dem Zytoplasma ${fmt(L.lipidZyto)}/s`],
          hint: L.sinkEff.synthese < 0.99 ? 'Es fehlt ATP: Die Transporter arbeiten langsamer.' : undefined,
        };
      }
      case 'golgi': {
        const g = golgiBonus(s);
        return { segs: [`Enzyme ${fmtFactor(g.enz)} · Schaden der ${fighterName(stageOf(s))}n ${fmtFactor(g.dmg)}`, ` · je Stapel +${fmt(GOLGI.enzPer * golgiWork(s) * 100, 1)} % / +${fmt(GOLGI.dmgPer * golgiWork(s) * 100, 1)} %`] };
      }
      case 'globin': {
        // Punkt 223: Globine wirken immer: mehr ATP je veratmeter Glukose
        return {
          segs: ['ATP je veratmeter Glukose ', { res: 'atp', value: fmt(L.respAtp, 1) }, ` (${fmtFactor(L.globinMult)})`],
          hint: L.respired < L.sugarUptake * 0.98 ? { text: 'Ein Teil des Zuckers wird nur vergoren: Die Globine wirken auf den veratmeten Teil. Mehr Kapazität bringen die Gene Cytochrom-c-Oxidase, TOM/TIM und Mitochondriale Teilung.', neutral: true } : undefined,
        };
      }
      case 'lysosom':
        return {
          segs: ['Bilden ', { res: 'hydrolase', value: `${fmt(L.hydroRate)}/s` }, ' aus ', { res: 'protein', value: `${fmt(L.lysoProtein)}/s` }, ' Proteinen'],
          hint: L.sinkEff.synthese < 0.99 ? 'Es fehlt ATP: Die Protonenpumpen arbeiten langsamer.' : undefined,
        };
      case 'ser': {
        const cov = L.toxCover;
        return {
          segs: ['Bildet ', { res: 'lipid', value: `${fmt(L.lipidSer)}/s` }, (s.prestige.genes.p450 ?? 0) > 0 ? ` · Entgiftung ${fmt(Math.min(cov, 9.99) * 100, 0)} %` : ''],
          hint: L.toxLoad > 0 && cov < 0.99 ? `Giftstoffe bremsen die Zelle auf ${fmt(L.toxEff * 100, 0)} %. Mehr glattes ER entgiftet mehr.` : undefined,
        };
      }
    }
  }
</script>

<!-- Im Unterreiter Zelltypen steht stattdessen das kleine Kolonie-Bild -->
{#if view !== 'typen' || starting}
<div class="cellpin" class:compact bind:clientHeight={pinH}>
  <CellCanvas />
  <!-- Lupe: Zelle im Vollbild betrachten (Feedback 159); Antippen der Zelle selbst nimmt weiter Nahrung auf -->
  <button class="zoombtn" onclick={() => { zoomOpen = true; log('win', { name: 'zellzoom' }); }} aria-label="Zelle vergrößert ansehen">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2" /><path d="M15 15l6 6M10 7v6M7 10h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
  </button>
</div>
{/if}
{#if zoomOpen}<CellZoom {stage} onclose={() => (zoomOpen = false)} />{/if}

{#if starting}
  <Membrane tint="ochre" pulse>
    <h3>Tippe auf {verbund ? 'den Verbund' : 'die Zelle'}</h3>
    <p class="small muted">
      Jeder Tipp nimmt Nahrung auf, die sofort zu Biomasse wird. Mit dem ersten <b>Zytoplasma</b>
      läuft der Stoffwechsel von selbst.{#if stage === 2}{' '}Die Zelle ist jetzt viel größer: Alles kostet mehr, aber alle Gene wirken weiter.{:else if verbund}{' '}Der Verbund aus vielen Zellen braucht mehr von allem, aber alle Gene wirken weiter.{:else if stage >= 3}{' '}Als Eukaryot ist die Zelle noch einmal viel größer: Alles kostet mehr, aber alle Gene wirken weiter.{/if}
    </p>
    <Bar value={s.run.biomass.toNumber() / firstCost} color="var(--ochre)" height={10} />
    <div class="small muted num prog"><Amt res="biomasse" value={fmtMass(s.run.biomass)} /> von {fmtMass(firstCost)} für das erste Zytoplasma</div>
  </Membrane>
{/if}

<div class="row-head sticky" style:top="{(view !== 'typen' || starting ? pinH : 0) - 12}px">
  <!-- Unterreiter (Feedback 115) und Kaufmenge in einer Zeile, ohne Umbruch (Feedback 165) -->
  <div class="hl">
  <div class="seg2 head" class:three={verbund} role="tablist" aria-label="Ansicht">
    <button class:on={view === 'struct'} role="tab" aria-selected={view === 'struct'} onclick={() => setView('struct')}>{verbund ? 'Kern' : 'Strukturen'}</button>
    {#if verbund}<button class:on={view === 'typen'} role="tab" aria-selected={view === 'typen'} onclick={() => setView('typen')}>Zelltypen{#if anyCell}<span class="dot2" aria-label="etwas bezahlbar"></span>{/if}</button>{/if}
    <button class:on={view === 'up'} role="tab" aria-selected={view === 'up'} onclick={() => setView('up')}>Upgrades{#if anyUpgrade}<span class="dot2" aria-label="etwas bezahlbar"></span>{/if}</button>
  </div>
  <BuyAmount compact area={view === 'up' ? 'up' : 'struct'} />
  </div>
  {#if view === 'up'}
    <!-- Filter (Feedback 131): eine Zeile, bleibt mit ×1/×10/Max beim Scrollen sichtbar -->
    <div class="filt" role="tablist" aria-label="Upgrade-Art">
      {#each FILTERS as fl (fl.id)}
        <button class:on={store.upFilter === fl.id} role="tab" aria-selected={store.upFilter === fl.id} disabled={!!fl.lock} title={fl.lock ?? ''} onclick={() => setFilter(fl.id)}>{fl.label}{#if !fl.lock && filterAfford(fl.id)}<span class="dot2" aria-label="etwas bezahlbar"></span>{/if}</button>
      {/each}
    </div>
  {/if}
</div>
{#if view === 'up'}
  <UpgradesView onjump={() => setView('struct')} />
{:else if view === 'typen'}
  <CellTypes />
{:else}
{#if verbund}<p class="small muted kern">Jeder Ausbau gilt für alle Kernzellen.</p>{/if}
<!-- Auto-Kauf (Feedback 117, Punkt 215/220): nur Abzeichen; ein- und ausschalten im Menü „Automatisierung“ -->

{#each visible as d (d.id)}
  {@const st = s.run.structures[d.id]}
  {@const q = quoteStructure(s, d.id)}
  {#if !structureUnlocked(s, d.id)}
    {@const uc = unlockCostOf(s, d.id)}
    <div class="row locked" data-focus="struct-{d.id}" class:dim={s.run.biomass.lt(uc)}>
      <div class="r1">
        <span class="lockicon"><Icon id={structIcon(d.id, stage)} size={28} /></span>
        <div class="grow"><b>{d.name}</b><div class="small muted">{wechselText(stage, d.short)}</div></div>
        <button class="btn buy" data-tip="unlock-{d.id}" disabled={s.run.biomass.lt(uc)} onclick={() => unlock(d)}>
          Freischalten <Amt res="biomasse" value={fmtMass(uc)} />
        </button>
      </div>
    </div>
  {:else}
    {@const ef = effectOf(d)}
    {@const nm = nextMilestone(d.id, st.count, stage)}
    {@const h = ef.hint}
    {@const htext = !h ? '' : typeof h === 'string' ? h : `${h.label ? `${h.label}: ${h.value}. ` : ''}${h.text}`}
    {@const lipShort = !!q.lipids && q.lipids.gt(s.run.lipids)}
    {@const bioShort = s.run.biomass.lt(q.cost)}
    <!-- Der Name mit „›“ springt in den Reiter „Upgrades“ (Feedback 131, 158: nicht mehr die ganze Karte) -->
    <div class="row" data-focus="struct-{d.id}">
      <div class="r1">
        <button class="name" onclick={() => nameClick(d.id)} aria-label="{d.name}: Upgrades">
          <Icon id={structIcon(d.id, stage)} size={28} />
          <span class="nm"><b>{d.name}</b> <span class="count num">{st.count}</span>{#if hasUpgrade(d)}<span class="dot" aria-label="Upgrade bezahlbar"></span>{/if}<span class="go faint">›</span></span>
        </button>
        <!-- zwei Preise (Biomasse und Lipide) übereinander: gleiche Breite und Höhe wie mit einem Preis (Feedback 178) -->
        <button class="btn green buy" disabled={!q.ok} onclick={() => buy(d.id)}>
          +{q.n || 1} <span class="costs" class:two={q.lipids && q.lipids.gt(0)}><span class:short={bioShort}><Amt res="biomasse" value={fmtMass(q.cost)} /></span>{#if q.lipids && q.lipids.gt(0)}<span class:short={lipShort}><Amt res="lipid" value={fmt(q.lipids)} /></span>{/if}</span>
        </button>
      </div>
      <div class="r2 small">
        <div class="grow">
          <div class="main">
            {#each mainEffect(d) as g}{#if typeof g === 'string'}<span>{g}</span>{:else}<Amt res={g.res} value={g.value} />{/if}{/each}
          </div>
        <span class="pl faint">
          {#if st.spec && d.spec}<span class="specbadge small">★ {d.spec.name}</span> {/if}{#each PATHS.filter((p) => d[p.id]) as p, i (p.id)}{#if i > 0} · {/if}<span class:off={!pathUnlocked(s, d.id, p.id)}>{p.name} {pathUnlocked(s, d.id, p.id) ? pathLevel(s, d.id, p.id) : '–'}</span>{/each}
        </span>
        </div>
        {#if autoUnlocked(s)}
          <div class="acts"><AutoBadge k={d.id} /></div>
        {/if}
      </div>
      <!-- Feste Höhe (Feedback 158): Vorschau-, Meilenstein- und Hinweiszeile sind immer da, einzeilig -->
      <!-- Feedback 161 (Probelauf): Ribosomen mit trpL bekommen eine zweite Zeile für den trpL-Hinweis (feste Höhe, Karte springt nicht) -->
      <div class="imp" class:two={d.id === 'ribosom' && (s.prestige.genes.trpL ?? 0) > 0}>{#if st.count > 0}<ImpactLine id={d.id} what="struct" n={q.n || 1} />{/if}</div>
      {#if nm}
        {@const prev = [...(d.milestones ?? [])].reverse().find((m) => m.at <= st.count)?.at ?? 0}
        <div class="msbar" title="Nächster Meilenstein: {nm.name} bei {nm.at}"><span style:width="{((st.count - prev) / (nm.at - prev)) * 100}%"></span></div>
      {:else}<div class="msbar none"></div>{/if}
      <button class="hint small" class:empty={!h} class:open={openHint[d.id]} class:neutral={h && typeof h !== 'string' && h.neutral} class:tip={h && typeof h !== 'string' && h.tip} disabled={!h} title={htext} onclick={() => (openHint[d.id] = !openHint[d.id])}>{htext}</button>
    </div>
  {/if}
{/each}

{/if}


<style>
  @media (max-width: 400px) { .r2 { padding-left: 0 !important; } }
  /* Zelle fest oben im Reiter */
  .cellpin {
    position: sticky;
    top: -12px;
    z-index: 3;
    margin: -12px -16px 4px;
    padding: 6px 16px 4px;
    background: var(--paper);
    background-image: var(--bg-image);
    border-bottom: 1px solid var(--line-soft);
  }
  .cellpin :global(.cellbox) { height: 24dvh; width: 100%; max-height: 220px; }
  .cellpin.compact :global(.cellbox) { height: 15.6dvh; max-height: 143px; }
  .kern { margin: 0 2px 8px; }
  .prog { margin-top: 4px; text-align: right; }
  .zoombtn {
    position: absolute; right: 10px; top: 10px; z-index: 1; width: 44px; height: 44px; display: grid; place-items: center;
    border-radius: 50%; border: 1.3px solid var(--line); background: color-mix(in srgb, var(--paper) 70%, transparent); color: var(--cell-line);
  }
  .cellpin.compact .zoombtn { width: 36px; height: 36px; top: 6px; }
  .row-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; margin: 8px 2px 8px; }
  .seg2 { display: inline-flex; border: 1.4px solid var(--line); border-radius: 999px; overflow: hidden; }
  .seg2 button { border: none; background: transparent; padding: 6px 12px; min-height: 36px; font-weight: 700; font-family: var(--serif); font-size: 1rem; position: relative; }
  .seg2 button + button { border-left: 1px solid var(--ink-3); }
  .seg2 .on { background: var(--ochre-soft); }
  .hl { display: flex; flex-wrap: nowrap; justify-content: space-between; align-items: center; gap: 6px; width: 100%; min-width: 0; }
  .seg2.head { flex: none; }
  .seg2.head button { font-size: 0.9rem; padding: 4px 8px; min-height: 32px; }
  .seg2.head.three button { font-size: 0.82rem; padding: 4px 6px; }
  .dot2 { position: absolute; top: 3px; right: 3px; width: 9px; height: 9px; border-radius: 50%; background: var(--r-atp); }
  .acts { display: flex; align-items: center; gap: 8px; }
  .imp { padding-left: 34px; min-height: 1.45em; overflow: hidden; }
  .imp :global(.imp) { flex-wrap: nowrap; overflow: hidden; }
  .imp.two { min-height: 2.9em; max-height: 2.9em; }
  .imp.two :global(.imp) { flex-wrap: wrap; }
  .row-head.sticky { position: sticky; z-index: 2; margin: 0 -16px 8px; padding: 6px 18px; background: var(--paper); border-bottom: 1px solid var(--line-soft); }
  /* Schlanke Zwei-Zeilen-Einträge */
  /* Stil A (Feedback 178): ruhige Karten mit gleichmäßiger Rundung */
  .row {
    border: 1.2px solid color-mix(in srgb, var(--line) 60%, transparent);
    border-radius: 14px;
    background: var(--paper-2);
    padding: 8px 11px 6px;
    margin-bottom: 8px;
  }
  .row.locked { border-style: dashed; }
  .row.dim { opacity: 0.6; }
  .r1 { display: flex; align-items: center; gap: 8px; }
  .r2 { padding-left: 34px; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px; }
  .grow { flex: 1; min-width: 0; }
  .name { display: flex; gap: 6px; align-items: center; background: none; border: none; padding: 0; text-align: left; min-width: 0; flex: 1 1 auto; overflow: hidden; }
  .nm { display: flex; align-items: center; gap: 4px; flex-wrap: nowrap; min-width: 0; }
  .main { display: flex; flex-wrap: nowrap; overflow: hidden; gap: 4px; align-items: center; white-space: nowrap; margin-bottom: 1px; }
  .pl { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .r1 .buy { margin-bottom: -2px; }
  /* feste Breite, nur von der Bildschirmbreite abhängig, nie vom Preis (Feedback 178) */
  .buy { flex: none; width: clamp(8.4em, 36%, 11em); overflow: hidden; min-height: 40px; padding: 4px 8px; font-size: 0.82rem; display: inline-flex; align-items: center; justify-content: center; gap: 3px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .costs { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; }
  .costs.two :global(.amt) { font-size: 0.74rem; line-height: 1.15; }
  /* Kaufknopf immer einzeilig und gleich hoch (Feedback 100); lieber bricht der Name um */
  .nm b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; font-family: var(--serif); font-size: 1rem; font-weight: 600; }
  .nm .count { font-variant-numeric: tabular-nums; flex: none; }
  .buy :global(.amt) { padding-left: 4px; padding-right: 6px; }
  .lockicon { filter: grayscale(1); opacity: 0.6; }
  .count {
    font-size: 0.78rem;
    border: 1px solid var(--ink-3);
    border-radius: 999px;
    padding: 0 7px;
  }
  .pl .off { opacity: 0.55; }
  .go { font-size: 1.1rem; line-height: 1; margin-left: 2px; }
  .filt { flex-basis: 100%; display: flex; gap: 4px; margin-top: 6px; }
  .filt button { flex: 1; min-height: 32px; padding: 2px 4px; border: 1.3px solid var(--line-soft); background: var(--paper-2); border-radius: 999px; font-size: 0.8rem; font-weight: 600; color: var(--ink-2); white-space: nowrap; position: relative; }
  .filt button.on { border-color: var(--r-atp); color: var(--ink); background: var(--ochre-soft); }
  .filt button:disabled { opacity: 0.4; border-style: dashed; }
  .dot {
    display: inline-block;
    flex: none;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: var(--r-atp);
    box-shadow: 0 0 8px var(--r-atp);
    animation: blink 1.4s ease-in-out infinite;
  }
  @keyframes blink { 50% { opacity: 0.45; } }
  .msbar { height: 5px; border-radius: 99px; background: color-mix(in srgb, var(--sage) 20%, transparent); margin-top: 4px; overflow: hidden; }
  .msbar.none { background: transparent; }
  .msbar span { display: block; height: 100%; background: var(--sage); border-radius: 99px; }
  .hint { display: block; width: 100%; color: var(--bad); margin-top: 3px; padding: 0; min-height: 1.4em; background: none; border: 0; text-align: left; font-family: inherit; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hint.open { white-space: normal; }
  .hint.empty { visibility: hidden; }
  .hint.neutral { color: var(--ink-2); }
  .hint.tip { color: color-mix(in srgb, var(--good) 75%, var(--ink-2)); }
  .specbadge { font-family: var(--sans); color: var(--accent); border: 1px solid var(--violet); border-radius: 999px; padding: 0 6px; font-size: 0.72rem; }
  p { line-height: 1.45; }
  /* Punkt 238 (v0.58.0): fehlende Ressource im Kauf-Knopf rot markiert, kein Text in der Karte */
  .costs .short :global(.amt) { border-color: var(--bad); color: var(--bad); }
</style>

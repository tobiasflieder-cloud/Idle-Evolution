<script lang="ts">
  import { wechselText, wechselWort } from '../wechsel';
  import { onMount } from 'svelte';
  import { countParts, fmtShare } from '../../core/counts';
  import { GENE } from '../../core/data';
  import { store, jumpTo } from '../game.svelte';
  import { sfx } from '../sound';
  import { TRAITS, TRAIT, TRAIT_BLOCK, CREATURE, COMBAT_ENZ, FREMD, PHAGO, HYDRO_UP, knickEff, WAVE_DNA, type TraitId, type EnemyKind } from '../../core/data';
  import { quoteCreature, buyCreature, quoteTrait, buyTrait, traitGate, quoteCombatEnz, buyCombatEnz, traitText, startBoss, logCombat, phagoOpen, quotePhago, buyPhago, hydroOpen, quoteHydro, hydroGate, buyHydro, hydroText, waveDnaMult, quoteCellLevel, buyCellLevel } from '../../core/actions';
  import { creatureStats, creatureStatsFor, squadStrength, waveLoot, waveGenes, waveOf, stageOf, battleForecast, engulfs, phagoNeed, phagoSize, digest, globinDetox, hydroLevel, type CreatureStats, fighters, fighterName, cellFactor } from '../../core/tick';
  import { RES } from '../resources';
  import { barCols } from '../resStatus';
  import { fightHead } from '../fightInfo';
  import { D, fmt, fmtMass, fmtFactor, fmtTime, type Num } from '../../core/num';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import QuietRow from '../components/QuietRow.svelte';
  import BuyBtn from '../components/BuyBtn.svelte';
  import BuyGroup from '../components/BuyGroup.svelte';
  import GroupRow from '../components/GroupRow.svelte';
  import { blockGoal, knickGoal } from '../goals';
  import Price from '../components/Price.svelte';
  import Vesicle from '../components/Vesicle.svelte';
  import Amt from '../components/Amt.svelte';
  import BattleArena from '../components/BattleArena.svelte';
  import { symbiontOffers, symbiontLevel } from '../../core/symbionts';
  import { SYMBIONTS } from '../../core/data';
  import SymbiontOffer from '../components/SymbiontOffer.svelte';
  import SymbiontList from '../components/SymbiontList.svelte';
  import AutoBadge from '../components/AutoBadge.svelte';

  const s = $derived(store.s);
  /** Zellverbund (v0.71.0): Schutzzellen kämpfen statt Jägerzellen; ihre Stufe kostet cAMP */
  const s4 = $derived(stageOf(s) >= 4);
  const FN = $derived(fighterName(stageOf(s)));
  const troop = $derived(s4 ? 'Verbund' : 'Schwarm');
  const ql = $derived(quoteCellLevel(s, 'schutz'));
  const r = $derived(s.run);
  const b = $derived(r.battle);
  const w = $derived(waveOf(s, b.wave));
  const cs = $derived(creatureStats(s));
  const q = $derived(quoteCreature(s));
  const status = $derived(
    !s.settings.fighting ? 'Pausiert' :
    fighters(s) === 0 ? `Keine ${FN}n` :
    b.cooldown > 0 && b.squadHp <= 0 ? `Welle ${b.wave + (b.farm > 0 ? 1 : 0)} verloren. Erholung … ${Math.ceil(b.cooldown)} s` :
    b.cooldown > 0 ? 'Nächste Welle naht …' :
    b.farm > 0 ? `Sammelt Beute auf Welle ${b.wave}` :
    'Kampf läuft',
  );
  // Feste Zeilen unter dem Kampf (Feedback 167): Farm-Hinweis, Boss-Rest und ATP-Warnung bleiben stehen,
  // solange der Zustand gilt, statt bei jeder Erholungspause zu verschwinden und wiederzukommen.
  const farmText = $derived(b.farm > 0 ? `Welle ${b.wave + 1} verloren (${waveOf(s, b.wave + 1).name}). Neuer Versuch in ${b.farm} ${b.farm === 1 ? 'Sieg' : 'Siegen'}, › oben sofort.` : '');
  let kampfEff = $state(1);
  $effect(() => { if (b.active && b.cooldown <= 0) kampfEff = s.live.sinkEff.kampf; else if (!s.settings.fighting || fighters(s) === 0) kampfEff = 1; });
  // ---------- Stärke und Vorher/Nachher ----------
  const energy = $derived(Math.max(0.05, kampfEff));
  const strength = (c: CreatureStats, n = fighters(s)) => squadStrength(s, { ...c, dps: c.dps * energy }, n);
  /** Punkt 291: „Du gegen Welle n“ mit der aktuellen Welle, der wartende Boss als eigene Zeile */
  const head = $derived(fightHead(s, energy));
  const ours = $derived(head.ours);

  /** Der Wert, den ein Merkmal verändert, formatiert. */
  function statOf(t: TraitId, c: CreatureStats): string {
    if (t === 'zellwand') return `${fmt(c.hp)} LP`;
    if (t === 'kapsel') return `erlittener Schaden ${fmtFactor(c.taken)}`;
    return `${fmt(c.dps)} Schaden/s`;
  }
  function afterUpgrade(t: TraitId): CreatureStats {
    return creatureStatsFor(s, { ...r.traits, [t]: r.traits[t] + 1 });
  }
  /** Auto-Kauf im Kampf (Punkt 211): Jägerzellen, Merkmale, Kampf-Enzyme */
  const traitIcon: Record<string, string> = { geissel: 'geissel', zellwand: 'zellwand', toxin: 'toxin', kapsel: 'kapsel' };

  function setWave(d: number) {
    const n = Math.max(1, Math.min(r.highestWave + 1, b.wave + d));
    if (n !== b.wave) {
      b.wave = n;
      b.farm = 0;
      b.active = false;
      if (n === b.bossWait) b.bossWait = 0;
      logCombat('wave', n);
    }
  }

  // ---------- Kampfkraft immer sichtbar, Zuwachs nach jedem Kauf (Feedback 120) ----------
  /** Kampfkraft ohne ATP-Schwankung: ändert sich nur durch Käufe */
  const power = $derived(fighters(s) > 0 ? squadStrength(s) : 0);
  const buyKey = $derived(fighters(s) + (s4 ? r.cells.schutz.lvl : 0) + Object.values(r.traits).reduce((a, b) => a + b, 0) + Object.values(r.cEnz ?? {}).reduce((a, b) => a + b, 0));
  let lastKey = -1;
  let lastPower = 0;
  let gain = $state<{ id: number; text: string } | null>(null);
  let gid = 0;
  $effect(() => {
    const k = buyKey, pw = power;
    if (lastKey >= 0 && k > lastKey && lastPower > 0 && pw > lastPower) {
      const id = ++gid;
      gain = { id, text: `+${fmt(((pw / lastPower) - 1) * 100, 1)} %` };
      setTimeout(() => { if (gain?.id === id) gain = null; }, 2200);
    }
    lastKey = k;
    lastPower = pw;
  });
  function begin() { if (startBoss(s)) { store.fightWin = null; sfx('buy'); } }
  const fg = $derived(r.fremdgene);

  // ---------- Angriff oder Verteidigung? (Feedback 145) ----------
  // Gleiche Rechnung wie der Kampf (battleForecast): Sieg genau dann, wenn die Zellen länger halten,
  // als sie zum Auflösen des Gegners brauchen. Für jedes Merkmal: Vorhersage nach der nächsten Stufe.
  type Side = 'atk' | 'def';
  const SIDE: Record<string, Side> = { geissel: 'atk', toxin: 'atk', lysozym: 'atk', zellwand: 'def', kapsel: 'def', katalase: 'def' };
  const target = $derived(b.bossWait || b.wave);
  const fc = $derived(fighters(s) > 0 ? battleForecast(s, target, energy) : null);
  function fcAfter(id: string) {
    const traits = id in r.traits ? { ...r.traits, [id]: r.traits[id as TraitId] + 1 } : r.traits;
    const cEnz = id in r.traits ? r.cEnz : { ...(r.cEnz ?? { lysozym: 0, katalase: 0 }), [id]: (r.cEnz?.[id as 'lysozym' | 'katalase'] ?? 0) + 1 };
    const s2 = { ...s, run: { ...r, traits, cEnz } };
    return battleForecast(s2, target, energy, creatureStatsFor(s2, traits));
  }
  const ids = $derived([...TRAITS.map((x) => x.id as string), ...(r.enzymeEra ? COMBAT_ENZ.map((x) => x.id as string) : [])]);
  const after = $derived(fc ? Object.fromEntries(ids.map((id) => [id, fcAfter(id)])) : {});
  /** Empfehlung (Text im Info-Fenster, Marke am Merkmal), für den wartenden Boss, sonst die aktuelle Welle: bei sicherem Sieg Angriff (schnellere Siege, mehr Beute und Fremdgene pro Minute), sonst das Merkmal, das die Lage am meisten verbessert */
  const advice = $derived.by((): { side: Side | 'both'; text: string } | null => {
    if (!fc) return null;
    if (fc.hold > fc.kill * 1.25) return { side: 'atk', text: 'Angriff bringt mehr: Der Sieg ist sicher, schnellere Siege bringen mehr Beute und Fremdgene pro Minute.' };
    const best = (side: Side) => Math.max(1, ...ids.filter((id) => SIDE[id] === side).map((id) => after[id].hold / after[id].kill));
    const a = best('atk'), d = best('def');
    const lead = fc.win ? 'Knapp.' : `Zu schwach für Welle ${target}.`;
    if (Math.abs(a / d - 1) < 0.02) return { side: 'both', text: `${lead} Angriff und Verteidigung helfen gerade gleich viel: ausgeglichen.` };
    return a > d
      ? { side: 'atk', text: `${lead} Angriff bringt mehr: Die nächste Stufe Angriff verbessert das Verhältnis am stärksten.` }
      : { side: 'def', text: `${lead} Verteidigung bringt mehr: Die nächste Stufe Verteidigung verbessert das Verhältnis am stärksten.` };
  });
  /** Punkt 291: genau eine Marke je Liste, am nützlichsten der empfohlenen Seite (bei Gleichstand am günstigsten) */
  function best(list: { id: string; cost: number }[]): string | null {
    if (!advice || !fc) return null;
    const side = advice.side;
    let top: { id: string; v: number; cost: number } | null = null;
    for (const x of list) {
      if (side !== 'both' && SIDE[x.id] !== side) continue;
      const v = Math.log((after[x.id].hold / after[x.id].kill) / (fc.hold / fc.kill));
      if (!Number.isFinite(v)) continue;
      if (!top || v > top.v + 1e-6 || (Math.abs(v - top.v) <= 1e-6 && x.cost < top.cost)) top = { id: x.id, v, cost: x.cost };
    }
    return top?.id ?? null;
  }
  const recTrait = $derived(best(TRAITS.map((x) => ({ id: x.id, cost: quoteTrait(s, x.id).cost.toNumber() }))));
  const recEnz = $derived(r.enzymeEra ? best(COMBAT_ENZ.map((x) => ({ id: x.id, cost: quoteCombatEnz(s, x.id).cost.toNumber() }))) : null);
  const recMark = (id: string) => (id === recTrait || id === recEnz ? (SIDE[id] === 'atk' ? 'Angriff' : 'Schutz') : '');
  /** „−1,2 s“ bzw. „+3 s halten“ für die nächste Stufe */
  function gainText(id: string): string {
    const f = after[id];
    if (!fc || !f) return '';
    if (SIDE[id] === 'atk') return fc.kill - f.kill > 0.05 ? `Welle ${target} ${fmt(fc.kill - f.kill, 1)} s schneller` : '';
    return f.hold - fc.hold > 0.05 ? `hält ${fmt(f.hold - fc.hold, 1)} s länger` : '';
  }
  // ---------- Beute als Marken im Kopf (Feedback 146, Punkt 291) ----------
  // Nur, was nicht schon in der Leiste ganz oben steht. Fremdgene und Beutereste öffnen ein kleines Fenster.
  /** Kleinster Bedarf einer Ressource über alle nächsten Kampf-Upgrades; fehlt er, ist die Zahl rot */
  const marks = $derived.by(() => {
    const tq = TRAITS.map((x) => quoteTrait(s, x.id));
    const cq = r.enzymeEra ? COMBAT_ENZ.map((x) => quoteCombatEnz(s, x.id)) : [];
    const minOf = (a: { toNumber(): number }[]) => (a.length ? Math.min(...a.map((x) => x.toNumber())) : 0);
    const needFg = minOf(tq.map((q) => q.genes ?? D(0)));
    const needProt = minOf(tq.map((q) => q.cost));
    const needEnz = minOf(cq.map((q) => q.cost));
    const out: { res: 'fremdgen' | 'protein' | 'enzym' | 'beutereste' | 'hydrolase'; v: Num; short: boolean }[] = [
      { res: 'fremdgen', v: fg, short: fighters(s) > 0 && fg.toNumber() < needFg },
      { res: 'protein', v: r.proteins, short: fighters(s) > 0 && r.proteins.toNumber() < needProt },
    ];
    if (r.enzymeEra) out.push({ res: 'enzym', v: r.enzStock ?? D(0), short: fighters(s) > 0 && (r.enzStock ?? D(0)).toNumber() < needEnz });
    if (stageOf(s) >= 3 && (r.structures.lysosom?.count ?? 0) > 0) out.push({ res: 'hydrolase', v: r.hydrolases ?? D(0), short: false });
    out.push({ res: 'beutereste', v: r.loot, short: false });
    const bar = barCols(stageOf(s), r.enzymeEra);
    return out.filter((x) => !bar.includes(x.res));
  });
  // ---------- Stufe 3: Gegnerprofile, Phagozytose, Hydrolasen ----------
  const s3 = $derived(stageOf(s) >= 3);
  /** Was gegen diesen Gegnertyp hilft (Feedback: Viren brauchen Verteidigung, Mykobakterien Angriff) */
  const KIND: Record<EnemyKind, { label: string; tip: string }> = {
    virus: { label: 'Virus', tip: 'Viele, schnell, kaum Lebenspunkte: Hier zählt Verteidigung. Hilft: RNA-Interferenz, Nukleasen im Endosom.' },
    bakterium: { label: 'Bakterium', tip: 'Ausgeglichen: Angriff und Verteidigung helfen gleich.' },
    myko: { label: 'Mykobakterium', tip: 'Dicke Wachshülle, wenig Schaden: Hier zählt Angriff. Hilft: Lipasen gegen Wachs.' },
    cyano: { label: 'Cyanobakterium', tip: 'Zäh durch Schleim, aber wenig Schaden: Hier zählt Angriff. Lässt sich nach dem Sieg aufnehmen.' },
    protist: { label: 'Einzeller', tip: 'Ein Eukaryot wie du: groß, stark und ausgeglichen.' },
    // Stufe 4 (Zellverbund)
    schwarm: { label: 'Räuber-Schwarm', tip: 'Viele und schnell, kaum Lebenspunkte: Hier zählt Verteidigung.' },
    pilz: { label: 'Pilz', tip: 'Zähe Wand aus Chitin, wenig Schaden: Hier zählt Angriff. Hilft: Chitinasen.' },
    wurm: { label: 'Fadenwurm', tip: 'Frisst schnell, hält wenig aus: Hier zählt Verteidigung. Hilft: Proteasen.' },
    gift: { label: 'Biofilm mit Gift', tip: 'Schleim schützt ihn, Pyocyanin erzeugt Radikale. Hilft: Katalase und SOD, sie entgiften hier zusätzlich.' },
    amoebe: { label: 'Amöbe', tip: 'Ein Rivale von deiner Größe: stark und ausgeglichen.' },
  };
  const SIZE = ['', 'klein', 'mittel', 'groß'];
  const eat = $derived(s3 && fighters(s) > 0 && engulfs(s, b.wave));
  const qp = $derived(quotePhago(s));
  const short = (x: number) => fmt(x);
  /** Punkt 298.6: Reihenfolge der Merkmale; nach Kosten sortiert wird nur beim Öffnen, beim Umschalten und nach „Alle +1“, damit beim Tippen nichts springt */
  let traitOrder = $state<TraitId[]>([]);
  function sortTraits() { traitOrder = s.settings.sort.trait === 'cost' ? TRAITS.map((t) => ({ id: t.id, c: quoteTrait(s, t.id).cost.toNumber() })).sort((a, b) => a.c - b.c).map((x) => x.id) : []; }
  onMount(sortTraits);
  const traitRows = $derived(traitOrder.length ? traitOrder.map((id) => TRAIT[id]) : TRAITS);
  const secs = (x: number) => (!Number.isFinite(x) ? '–' : x > 86400 ? 'über 1 Tag' : x >= 600 ? fmtTime(x) : `${fmt(x, x < 10 ? 1 : 0)} s`);

  // ---------- Kampf kompakt (Punkt 285, v0.73.0): Anzeige oben fest, darunter Unterreiter ----------
  type FightTab = 'merkmale' | 'enzyme' | 'fressen' | 'symb';
  const offers = $derived(s3 && !s4 ? symbiontOffers(s) : []);
  const canHydro = $derived(hydroOpen(s) && HYDRO_UP.some((h) => !hydroGate(s, h.id) && quoteHydro(s, h.id).ok));
  const FTABS = $derived([
    { id: 'merkmale' as FightTab, label: 'Merkmale', show: true, dot: !traitGate(s) && TRAITS.some((x) => quoteTrait(s, x.id).ok) },
    { id: 'enzyme' as FightTab, label: 'Enzyme', show: r.enzymeEra, dot: fighters(s) > 0 && COMBAT_ENZ.some((x) => quoteCombatEnz(s, x.id).ok) },
    { id: 'fressen' as FightTab, label: 'Fressen', show: s3, dot: (phagoOpen(s) && qp.ok) || canHydro },
    { id: 'symb' as FightTab, label: 'Symbionten', show: s3 && (!s4 || SYMBIONTS.some((x) => symbiontLevel(s, x.id) > 0)), dot: offers.length > 0 },
  ].filter((x) => x.show));
  const ftab = $derived(FTABS.some((x) => x.id === store.fightTab) ? store.fightTab : 'merkmale');
  /** Kampfbild nur auf Wunsch (Tippen auf den Kopf), bleibt gemerkt */
  const showPic = $derived(!!s.settings.fightPic);
  const nextBoss = $derived(Math.ceil(b.wave / 5) * 5);
  const bossText = $derived(w.boss ? 'Boss-Kampf' : `Boss in ${nextBoss - b.wave} ${nextBoss - b.wave === 1 ? 'Welle' : 'Wellen'}`);
  const dnaNow = $derived((waveDnaMult(s) - 1) * 100);
  /** Zeile unter der Prognose: DNA je Welle klein, solange nichts Wichtigeres ansteht */
  const calm = $derived(status === 'Kampf läuft' || status === 'Nächste Welle naht …');
  const bossTry = $derived(b.lastBoss && b.lastBoss.wave > 0 && b.lastBoss.wave === (b.bossWait || b.wave) ? `${fmt(b.lastBoss.hp * 100, 0)} %` : '');
  const nucLoot = $derived(Math.max(0, s.live.nucleotideRate - s.live.nucSynth - s.live.fremdNuc));
  const canDigest = $derived(r.enzymes.nuklease || (r.structures.lysosom?.count ?? 0) > 0);
  const mealNow = $derived(!!b.meal && !!b.ate && b.cooldown > 0 && b.squadHp > 0);
  /** Wirkung der nächsten Stufe, über dem Knick schwächer */
  const hStep = (h: (typeof HYDRO_UP)[number], lvl: number) => Math.pow(h.mult, knickEff(h.knick, lvl + 1) - knickEff(h.knick, lvl));
  const nextMeal = $derived(digest(s));
</script>

<!-- Eine Bedingung fehlt: kurzer Knopf, der zum Ort springt -->
{#snippet go(tab: 'kampf' | 'zelle' | 'generation', focus: string, need: string)}
  <button class="btn blocked gobtn" onclick={() => jumpTo(tab, focus)} aria-label="{need}. Antippen springt dorthin.">zeigen ›</button>
{/snippet}

<!-- Punkt 291: fester Kopf, alles nur einmal -->
<div class="fightpin" data-focus="wave">
  <div class="fp1">
    <button class="btn ghost arrow" aria-label="Welle zurück" disabled={b.wave <= 1} onclick={() => setWave(-1)}>‹</button>
    <button class="fpname" aria-expanded={showPic} aria-label="Welle {b.wave}, {w.name}: Kampfbild {showPic ? 'ausblenden' : 'einblenden'}" onclick={() => (store.s.settings.fightPic = !showPic)}>
      <span class="tiny muted">Welle {b.wave}{w.boss ? ' · Boss' : ''}{#if w.kind}{' · '}{KIND[w.kind].label}{/if} <span class="chev">{showPic ? '▴' : '▾'}</span></span>
      <b>{w.name}</b>
    </button>
    <button class="btn ghost arrow" aria-label="Welle vor" disabled={b.wave > r.highestWave} onclick={() => setWave(1)}>›</button>
    <button class="auto small" class:on={s.settings.autoAdvance} role="switch" aria-checked={s.settings.autoAdvance} aria-label="Automatisch weiter" onclick={() => { store.s.settings.autoAdvance = !s.settings.autoAdvance; logCombat('auto', s.settings.autoAdvance ? 1 : 0); }}>Auto {s.settings.autoAdvance ? '✓' : '–'}</button>
  </div>
  <div class="duel num" aria-label="Kampfkraft: du gegen Welle {b.wave}">
    <span class="v1"><small>Du</small> <b>{short(head.ours)}</b>{#if gain}{#key gain.id}<span class="kgain">{gain.text}</span>{/key}{/if}</span>
    <span class="vx" class:down={!head.win} class:up={head.win}>{head.verdict ? `${head.verdict} · ${head.times}` : 'gegen'}</span>
    <span class="v2"><small>Welle {b.wave}</small> <b class:down={!head.win} class:up={head.win}>{short(head.theirs)}</b></span>
  </div>
  <!-- Lebenspunkte: links deine Zellen, rechts der Gegner -->
  <div class="bars">
    <div role="img" aria-label="Lebenspunkte deiner Zellen: {short(Math.max(0, b.squadHp))}"><Bar value={b.squadMaxHp > 0 ? b.squadHp / b.squadMaxHp : 0} color="var(--sage)" height={7} /></div>
    <div role="img" aria-label="Lebenspunkte des Gegners: {short(Math.max(0, b.enemyHp))}"><Bar value={b.enemyMaxHp > 0 ? b.enemyHp / b.enemyMaxHp : 1} color="var(--rose)" height={7} /></div>
  </div>
  <div class="fp3 tiny num">
    <span class="cut">{#if head.fc}aufgelöst in {secs(head.fc.kill)} · halten {secs(head.fc.hold)}{:else}Noch keine {FN}n{/if}</span>
    <span class="dmg">Schaden {short(fighters(s) * cs.dps * energy)}/s</span>
    <button class="qm" aria-label="Mehr über diesen Kampf" onclick={() => (store.fightWin = 'welle')}>?</button>
  </div>
  <!-- eine Zeile, immer gleich hoch: Warnung, Verdauung, Stand des Kampfes oder die DNA der Wellen -->
  <div class="fp4 tiny" class:warn={kampfEff < 1 && !mealNow}>
    {#if mealNow && b.meal}<span class="ok">verschlungen:</span> <Amt res="biomasse" value="+{fmtMass(b.meal.biomass)}" /> <Amt res="aminosaeure" value="+{fmt(b.meal.amino)}" /> <Amt res="nukleotid" value="+{fmt(b.meal.nuc)}" />
    {:else if kampfEff < 1}Zu wenig ATP für den Kampf: {fmt(kampfEff * 100, 0)} % Schlagkraft
    {:else if farmText}{farmText}
    {:else if !s.settings.fighting}Pausiert. Weiter geht es unter „?“.
    {:else if !calm}{status}
    {:else}{#if !b.bossWait}{bossText} · {/if}{#if eat}wird sofort verschlungen{:else}DNA der Wellen <b class="ok">+{fmt(dnaNow, 1)} %</b>{/if}{/if}
  </div>
  {#if head.boss}
    <div class="boss">
      <button class="bn" aria-label="Über den Boss {head.boss.name}" onclick={() => (store.fightWin = 'boss')}>
        <b>Boss {head.boss.wave} · {head.boss.name}</b>
        <span class="tiny num">{short(head.boss.strength)} · <span class:down={head.boss.stronger} class:up={!head.boss.stronger}>{#if head.boss.times}{head.boss.times} {head.boss.stronger ? 'stärker' : 'schwächer'}{:else}ohne {FN}n kein Kampf{/if}</span></span>
      </button>
      <button class="btn rose bgo" onclick={begin}>Kampf</button>
    </div>
  {/if}
  <div class="marks num" role="group" aria-label="Beute">
    {#each marks as m (m.res)}
      {#if m.res === 'fremdgen' || m.res === 'beutereste'}
        <button class="mk" class:short={m.short} style:--c={RES[m.res].color} style:--cs={RES[m.res].soft} aria-label="{RES[m.res].name}: {short(m.v.toNumber())}{m.short ? ', reicht für kein nächstes Upgrade' : ''}. Antippen für mehr" onclick={() => (store.fightWin = m.res === 'fremdgen' ? 'fremdgen' : 'beutereste')}><Icon id={RES[m.res].icon} size={14} /><b>{short(m.v.toNumber())}</b>{#if marks.length < 4}<span class="mn">{m.res === 'fremdgen' ? 'Fremdg.' : 'Reste'}</span>{/if}</button>
      {:else}
        <span class="mk" class:short={m.short} style:--c={RES[m.res].color} style:--cs={RES[m.res].soft} title={RES[m.res].name}><Icon id={RES[m.res].icon} size={14} /><b>{short(m.v.toNumber())}</b></span>
      {/if}
    {/each}
  </div>
  {#if FTABS.length > 1}
    <div class="ftabs" role="tablist" aria-label="Kampf-Ausbau">
      {#each FTABS as ft (ft.id)}
        <button class:on={ftab === ft.id} role="tab" aria-selected={ftab === ft.id} data-ftab={ft.id} onclick={() => (store.fightTab = ft.id)}>{ft.label}{#if ft.dot}<span class="dot2" aria-label="etwas bezahlbar"></span>{/if}</button>
      {/each}
    </div>
  {/if}
</div>

{#if showPic}<div class="pic"><BattleArena /></div>{/if}
{#if s3 && !s4}<SymbiontOffer />{/if}

{#if ftab === 'merkmale'}
<div class="qcards">
  <QuietRow title="{fighters(s)} × {FN}" focus="creature">
    {#snippet icon()}<Icon id={s4 ? 'schutz' : 'jaeger'} size={28} />{/snippet}
    {#snippet sub()}je {short(cs.hp)} LP · Schaden {short(cs.dps)}{/snippet}
    {#snippet buy()}<BuyBtn ok={q.ok} lead="+{q.n || 1}" label="{q.n || 1} {FN}n für {fmtMass(q.cost)} Biomasse" onbuy={() => buyCreature(s) && sfx('buy')}><Price res="biomasse" value={fmtMass(q.cost)} /></BuyBtn>{/snippet}
    {#snippet below()}{#if s.prestige.generation >= 3 || stageOf(s) > 1}<div class="amount"><span class="tiny muted">Menge</span><BuyAmount compact area="fight" /></div>{/if}{/snippet}
    {#snippet info()}
      {#if q.n > 0}<div>Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(cs, fighters(s) + q.n))}</b></span></div>{/if}
      {#if cs.taken < 1}<div>Erlittener Schaden {fmtFactor(cs.taken)}</div>{/if}
      <div>Im Kampf je <Amt res="atp" value="{fmt(CREATURE.atp)}/s" /></div>
      <!-- Feedback 188: zählende Boni auf die Kampfkraft als eigene Zeile (in LP und Schaden enthalten) -->
      {#each countParts(s, 'kampf') as c (c.id)}<div class="num">darin {GENE[c.id].name}: Kampfkraft {fmtShare(c.share)}</div>{/each}
      {#if s4}<div>Dieselben Zellen wie im Reiter Verbund.</div>{/if}
    {/snippet}
  </QuietRow>
  {#if s4}
    <QuietRow title="Stufe der {FN}n" lvl={r.cells.schutz.lvl}>
      {#snippet icon()}<Icon id="camp" size={26} />{/snippet}
      {#snippet sub()}LP und Schaden {fmtFactor(cellFactor(s, 'schutz'))}{/snippet}
      {#snippet buy()}<BuyBtn ok={ql.ok && fighters(s) > 0} lead="+{ql.n || 1}" label="{FN}n auf Stufe {r.cells.schutz.lvl + (ql.n || 1)} für {fmt(ql.cost)} cAMP" onbuy={() => buyCellLevel(s, 'schutz') && sfx('buy')}><Price res="camp" value={fmt(ql.cost)} /></BuyBtn>{/snippet}
      {#snippet info()}Die Stufe wirkt auf Lebenspunkte und Schaden aller {FN}n. Merkmale und Enzyme kommen obendrauf.{/snippet}
    </QuietRow>
  {/if}
  {#if traitGate(s)}
    <QuietRow title="Merkmale" dim>
      {#snippet icon()}<Icon id="geissel" size={28} />{/snippet}
      {#snippet sub()}<span class="need">Braucht die erste {FN}</span>{/snippet}
      {#snippet buy()}{@render go('kampf', 'creature', `Braucht die erste ${FN}`)}{/snippet}
    </QuietRow>
  {:else}
  <BuyGroup kind="trait" title="Merkmale" text="„Alle +1“ hebt jedes um eine Stufe." list="trait" onsort={sortTraits}>
    {#each traitRows as t (t.id)}
      {@const lvl = r.traits[t.id]}
      {@const qt = quoteTrait(s, t.id)}
      {@const star = (lvl + 1) % TRAIT_BLOCK.size === 0}
      <GroupRow title={traitText(s, t.id).name} goal={blockGoal(lvl)} ok={qt.ok} rec={recTrait === t.id} focus="trait-{t.id}" label="{traitText(s, t.id).name}, Stufe {lvl}, nächste Stufe {fmt(qt.cost)} Proteine und {fmt(qt.genes ?? 0)} Fremdgene{recTrait === t.id ? ', empfohlen' : ''}. Tippen kauft, gedrückt halten erklärt."
        onbuy={() => { if (buyTrait(s, t.id)) sfx(star ? 'milestone' : 'buy'); }}>
        {#snippet icon()}<Icon id={traitIcon[t.id]} size={26} />{/snippet}
        {#snippet extra()}<AutoBadge k={'trait:' + t.id} mini />{/snippet}
        {#snippet sub()}{star ? '★ ' : ''}{t.id === 'zellwand' ? 'LP' : t.role} <b class="gain">{fmtFactor(star ? t.mult * TRAIT_BLOCK.mult : t.mult)}</b>{/snippet}
        {#snippet price()}<Price res="protein" value={fmt(qt.cost)} short={r.proteins.lt(qt.cost)} /><Price res="fremdgen" value={fmt(qt.genes ?? 0)} short={!!qt.genes && fg.lt(qt.genes)} />{/snippet}
        {#snippet info()}
          {#if recTrait === t.id}<div class="ok">Empfohlen: {recMark(t.id)} hilft gerade am meisten.</div>{/if}
          <div>{traitText(s, t.id).info} {t.id === 'kapsel' ? `Jede Stufe: erlittener Schaden ${fmtFactor(1 / TRAIT[t.id].mult)}.` : `Jede Stufe: ${fmtFactor(TRAIT[t.id].mult)}.`} Alle {TRAIT_BLOCK.size} Stufen zusätzlich {fmtFactor(TRAIT_BLOCK.mult)} {t.role}.</div>
          <div>{lvl === 0 ? 'Entwickeln' : 'Nächste Stufe'}: <span class="num">{statOf(t.id, cs)} → <b class="gain">{statOf(t.id, afterUpgrade(t.id))}</b></span></div>
          {#if gainText(t.id)}<div>{gainText(t.id)}</div>{/if}
        {/snippet}
      </GroupRow>
    {/each}
  </BuyGroup>
  <p class="tiny muted tipp">Zeile antippen kauft eine Stufe, gedrückt halten zeigt die Erklärung.</p>
  {/if}
</div>

{:else if ftab === 'enzyme'}
<div class="qcards">
  {#if fighters(s) <= 0}
    <QuietRow title="Kampf-Enzyme" dim>
      {#snippet icon()}<Icon id="enzym" size={28} />{/snippet}
      {#snippet sub()}<span class="need">Braucht die erste {FN}</span>{/snippet}
      {#snippet buy()}{@render go('kampf', 'creature', `Braucht die erste ${FN}`)}{/snippet}
    </QuietRow>
  {:else}
  <BuyGroup kind="cenz" title="Kampf-Enzyme" text="„Alle +1“ hebt jedes um eine Stufe.">
    {#each COMBAT_ENZ as ce (ce.id)}
      {@const lvl = r.cEnz?.[ce.id] ?? 0}
      {@const qe = quoteCombatEnz(s, ce.id)}
      {@const star = (lvl + 1) % TRAIT_BLOCK.size === 0}
      <GroupRow title={ce.name} goal={blockGoal(lvl)} ok={qe.ok} rec={recEnz === ce.id} label="{ce.name}, Stufe {lvl}, nächste Stufe {fmt(qe.cost)} Enzyme{recEnz === ce.id ? ', empfohlen' : ''}. Tippen kauft, gedrückt halten erklärt."
        onbuy={() => { if (buyCombatEnz(s, ce.id)) sfx(star ? 'milestone' : 'buy'); }}>
        {#snippet icon()}<Icon id="enzym" size={26} />{/snippet}
        {#snippet sub()}{star ? '★ ' : ''}{ce.id === 'katalase' ? 'erlitten' : 'Schaden'} <b class="gain">{fmtFactor(star ? (ce.id === 'katalase' ? ce.mult / TRAIT_BLOCK.mult : ce.mult * TRAIT_BLOCK.mult) : ce.mult)}</b>{/snippet}
        {#snippet price()}<Price res="enzym" value="{fmt(qe.cost)} U" short={(r.enzStock ?? D(0)).lt(qe.cost)} />{/snippet}
        {#snippet info()}
          {#if recEnz === ce.id}<div class="ok">Empfohlen: {recMark(ce.id)} hilft gerade am meisten.</div>{/if}
          <div>{ce.info} Alle {TRAIT_BLOCK.size} Stufen zusätzlich {fmtFactor(TRAIT_BLOCK.mult)}.</div>
          {#if gainText(ce.id)}<div>{gainText(ce.id)}</div>{/if}
        {/snippet}
      </GroupRow>
    {/each}
  </BuyGroup>
  <p class="tiny muted tipp">Zeile antippen kauft eine Stufe, gedrückt halten zeigt die Erklärung.</p>
  {/if}
</div>

{:else if ftab === 'fressen'}
<div class="qcards">
  <QuietRow title="Phagozytose" goal={(r.phago ?? 0) > 0 ? knickGoal(r.phago ?? 0, PHAGO.knick) : undefined} focus="phago" dim={!phagoOpen(s)}>
    {#snippet icon()}<Icon id="eukaryot" size={28} />{/snippet}
    {#snippet sub()}{#if (s.prestige.genes.arp23 ?? 0) <= 0}<span class="need">Braucht das Gen Arp2/3</span>{:else if fighters(s) <= 0}<span class="need">Braucht die erste {FN}</span>{:else if (r.phago ?? 0) > 0}Größe {SIZE[phagoSize(s)]} · ab {fmt(phagoNeed(s) * 100, phagoNeed(s) < 0.1 ? 1 : 0)} % Stärke{:else}verschlingt kleine Gegner sofort{/if}{/snippet}
    {#snippet buy()}
      {#if (s.prestige.genes.arp23 ?? 0) <= 0}{@render go('generation', 'tree', 'Braucht das Gen Arp2/3')}
      {:else if fighters(s) <= 0}{@render go('kampf', 'creature', `Braucht die erste ${FN}`)}
      {:else}<BuyBtn ok={qp.ok} lead="+1" label="Phagozytose auf Stufe {(r.phago ?? 0) + 1}: {fmt(qp.cost)} Enzyme und {fmt(qp.genes ?? 0)} Fremdgene" onbuy={() => buyPhago(s) && sfx('buy')}><Price res="enzym" value={fmt(qp.cost)} short={(r.enzStock ?? D(0)).lt(qp.cost)} /><Price res="fremdgen" value={fmt(qp.genes ?? 0)} short={!!qp.genes && fg.lt(qp.genes)} /></BuyBtn>{/if}
    {/snippet}
    {#snippet info()}
      {#if (r.phago ?? 0) > 0}<div>Nächste Stufe: Schwelle <b class="gain">{fmtFactor(phagoNeed(s, (r.phago ?? 0) + 1) / phagoNeed(s))}</b>, dazu mehr Beute.</div>{/if}
      <div>Die {FN}n umfließen kleine Gegner mit Scheinfüßchen und schließen sie in eine Nahrungsvakuole ein: Der Kampf ist sofort vorbei, und die Zelle verdaut die Beute. Wirkt, wenn dein {troop} mindestens {fmt(phagoNeed(s, Math.max(1, r.phago ?? 0)) * 100, 1)} % so stark ist wie der Gegner; jede Stufe senkt das um 10 %, ab Stufe {PHAGO.knick} schwächer und zu steileren Preisen. Nie gegen Bosse.{phagoSize(s) < 2 ? ' Mittelgroße Gegner erst mit „Große Nahrungsvakuole“.' : ''}</div>
    {/snippet}
  </QuietRow>
  {#each HYDRO_UP as h (h.id)}
    {@const lvl = hydroLevel(s, h.id)}
    {@const qh = quoteHydro(s, h.id)}
    {@const gate = hydroGate(s, h.id)}
    {@const noLyso = (r.structures.lysosom?.count ?? 0) <= 0}
    <QuietRow title={hydroText(s, h.id).name} goal={h.max === 1 || lvl === 0 ? undefined : knickGoal(lvl, h.knick)} dim={!hydroOpen(s) || !!gate}>
      {#snippet icon()}<Icon id="hydrolase" size={28} />{/snippet}
      {#snippet sub()}{#if noLyso}<span class="need">Braucht Lysosomen (Gen V-ATPase)</span>{:else if fighters(s) <= 0}<span class="need">Braucht die erste {FN}</span>{:else if gate}<span class="need">Braucht {gate}</span>{:else if h.max === 1}{lvl > 0 ? 'entwickelt' : 'einmalig'}{:else}{h.id === 'wachs' ? `LP der ${s4 ? 'Pilze' : 'Mykobakterien'}` : `Schaden durch ${s4 ? 'Würmer' : 'Viren'}`} <b class="gain">{fmtFactor(hStep(h, lvl))}</b>{/if}{/snippet}
      {#snippet buy()}
        {#if noLyso}{@render go('zelle', 'struct-lysosom', 'Braucht Lysosomen')}
        {:else if fighters(s) <= 0}{@render go('kampf', 'creature', `Braucht die erste ${FN}`)}
        {:else if h.max && lvl >= h.max}<span class="full small">✓</span>
        {:else}<BuyBtn ok={qh.ok && !gate} lead="+1" label="{hydroText(s, h.id).name}: {fmt(qh.cost)} Hydrolasen" onbuy={() => buyHydro(s, h.id) && sfx('buy')}><Price res="hydrolase" value={fmt(qh.cost)} /></BuyBtn>{/if}
      {/snippet}
      {#snippet info()}<div>{hydroText(s, h.id).info}{h.knick ? ` Ab Stufe ${h.knick} wirkt jede Stufe schwächer und kostet steiler.` : ''} Jede Stufe lässt die Zelle verschlungene Beute besser verdauen.</div>{/snippet}
    </QuietRow>
  {/each}
  <QuietRow title="Verdauung">
    {#snippet icon()}<Icon id="lysosom" size={28} />{/snippet}
    {#snippet sub()}{(r.phago ?? 0) > 0 ? `${fmt(b.eaten ?? 0)} Gegner verschlungen` : 'ab der ersten Stufe Phagozytose'}{/snippet}
    {#snippet below()}<div class="meal tiny"><span class="muted">je Gegner</span> <Amt res="biomasse" value="+{fmtMass(nextMeal.biomass)}" /> <Amt res="aminosaeure" value="+{fmt(nextMeal.amino)}" /> <Amt res="nukleotid" value="+{fmt(nextMeal.nuc)}" /></div>{/snippet}
    {#snippet info()}<div>Amöben ernähren sich so: Sie umfließen Bakterien, schließen sie in ein Bläschen ein (Phagosom) und lassen es mit Lysosomen verschmelzen. Die Hydrolasen darin zerlegen die Beute in Zucker, Aminosäuren und Nukleotide. Mehr Lysosomen, ein saurerer pH-Wert, jede Hydrolase-Stufe und jede Stufe Phagozytose bringen mehr je Gegner. Fremdgene und Beutereste gibt es wie bisher obendrauf.</div>{/snippet}
  </QuietRow>
</div>

{:else}
  <SymbiontList />
{/if}

{#if store.fightWin}
  <Vesicle onclose={() => (store.fightWin = null)}>
    <div class="win">
    {#if store.fightWin === 'fremdgen'}
      <h2><Icon id="fremdgen" size={26} /> Fremdgene</h2>
      <p class="big num">{fmt(fg)}</p>
      <!-- Restriktionsenzyme (Feedback 153/157) -->
      <button class="sw" class:on={s.settings.restriction} role="switch" aria-checked={s.settings.restriction} aria-label="Restriktionsenzyme: Abbau überzähliger Fremdgene" onclick={() => (store.s.settings.restriction = !store.s.settings.restriction)}>
        <span class="track" aria-hidden="true"><span class="knob"></span></span><b>Restriktionsenzyme {s.settings.restriction ? 'an' : 'aus'}</b>
      </button>
      <p class="small num flow">{#if s.settings.restriction && s.live.fremdDecay > 0}<Amt res="fremdgen" value="−{fmt(s.live.fremdDecay)}/s" /> → <Amt res="nukleotid" value="+{fmt(s.live.fremdNuc)}/s" />{:else}<span class="muted">gerade kein Abbau</span>{/if}</p>
      <p class="small muted">An: Was über {fmt(s.live.fremdCap)} liegt (eine weitere Stufe aller Kampf-Upgrades), wird abgebaut (Halbwertszeit 1 Minute, auch während du weg bist) und zu Nukleotiden. Aus: Der Vorrat wächst unbegrenzt.</p>
      <details class="small muted"><summary>Biologie</summary><p>{wechselText(stageOf(s), FREMD.info)}</p></details>
    {:else if store.fightWin === 'beutereste'}
      <h2><Icon id="beutereste" size={26} /> Beutereste</h2>
      <p class="big num">{fmt(r.loot)}</p>
      <p class="small num flow">{#if s.live.lootDigest > 0}<Amt res="beutereste" value="−{fmt(s.live.lootDigest)}/s" /> → <Amt res="nukleotid" value="+{fmt(nucLoot)}/s" />{:else}<span class="muted">{canDigest ? 'gerade nichts zu verdauen' : 'noch keine Umwandlung'}</span>{/if}</p>
      <p class="small muted">Reste besiegter Gegner. {canDigest ? 'Deine Zelle zerlegt die Nukleinsäuren darin von selbst zu Nukleotiden.' : 'Mit Nukleasen (Reiter Stoffwechsel) zerlegt deine Zelle die Nukleinsäuren darin zu Nukleotiden.'} Nukleotide bringen mehr DNA {wechselWort(stageOf(s))}.</p>
      <p class="small num">Je Sieg über Welle {b.wave}: <Amt res="beutereste" value="+{fmt(waveLoot(s, b.wave))}" /></p>
    {:else if store.fightWin === 'boss' && head.boss}
      {@const bd = waveOf(s, head.boss.wave)}
      <h2>{head.boss.name}</h2>
      <p class="small muted">Boss, Welle {head.boss.wave}</p>
      <p class="num">Boss <b>{fmt(head.boss.strength)}</b> · du <b>{fmt(ours)}</b></p>
      {#if bossTry}<p class="small">Letzter Versuch: Boss noch bei <b class="num">{bossTry}</b> Lebenspunkten.</p>{/if}
      {#if advice}<p class="small">{advice.text}</p>{/if}
      {#if bd.info}<p class="small muted">{bd.info}</p>{/if}
      {#if bd.kind}<p class="small muted">{KIND[bd.kind].tip}</p>{/if}
      <p class="small muted">Bis du startest, kämpft dein {troop} weiter auf Welle {b.wave} und sammelt Beute.</p>
      <button class="btn rose wide" onclick={begin}>Kampf beginnen</button>
    {:else}
      <h2>Welle {b.wave}: {w.name}</h2>
      <p class="small"><b>{status}</b></p>
      {#if advice}<p class="small">{advice.text}{#if target !== b.wave}{' '}<span class="muted">(für den wartenden Boss, Welle {target})</span>{/if}</p>{/if}
      {#if bossTry && !b.bossWait}<p class="small">Letzter Versuch: Boss noch bei <b class="num">{bossTry}</b> Lebenspunkten.</p>{/if}
      <div class="small pcs">Beute je Sieg: <Amt res="beutereste" value={fmt(waveLoot(s, b.wave))} /> <Amt res="fremdgen" value={fmt(waveGenes(s, b.wave))} /></div>
      {#if s4 && w.info}<p class="small muted">{w.info}</p>{/if}
      {#if w.kind}<p class="small muted">{KIND[w.kind].tip} Größe: {SIZE[w.size ?? 3]}.</p>{/if}
      {#if s3 && (w.toxic || w.kind === 'gift') && globinDetox(s) < 1}<p class="small">Globine entgiften: Schaden dieses Gegners {fmtFactor(globinDetox(s))}.</p>{/if}
      {#if eat}<p class="small">Phagozytose: Dein {troop} verschlingt diesen Gegner sofort.</p>{/if}
      <!-- Punkt 266: jede erreichte Welle bringt DNA -->
      <p class="small">Jede Welle: +{fmt(WAVE_DNA.per * 100, 1)} % DNA {wechselWort(stageOf(s))}{#if r.highestWave > 0}, <b class="ok">jetzt +{fmt(dnaNow, 1)} %</b>{/if}.</p>
      <p class="small muted">Stärke = Wurzel aus (Lebenspunkte × Schaden) aller Zellen. Gewonnen ist, wenn deine Zellen länger halten, als sie zum Auflösen brauchen.</p>
      <label class="fight"><input type="checkbox" bind:checked={s.settings.fighting} onchange={() => logCombat('fighting', s.settings.fighting ? 1 : 0)} /> Kämpfen</label>
    {/if}
    <button class="btn ghost wide" onclick={() => (store.fightWin = null)}>Schließen</button>
    </div>
  </Vesicle>
{/if}

<style>
  /* Kampfanzeige oben fest (Punkt 291): alle Zeilen mit fester Höhe */
  .fightpin { position: sticky; top: -12px; z-index: 4; margin: -12px -16px 8px; padding: 6px 12px 6px; display: grid; gap: 4px; background: color-mix(in srgb, var(--rose) 13%, var(--paper)); border-bottom: 1.5px solid var(--rose); }
  .fp1 { display: flex; align-items: center; gap: 6px; }
  .fpname { flex: 1; min-width: 0; display: grid; justify-items: center; background: none; border: 0; padding: 0 2px; min-height: 40px; line-height: 1.2; color: var(--ink); }
  .fpname > * { max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fpname b { font-family: var(--serif); font-size: 1.05rem; }
  .chev { color: var(--ink-2); }
  .auto { flex: none; min-height: 40px; min-width: 62px; padding: 0 8px; border-radius: 12px; border: 1.3px solid var(--line); background: none; color: var(--ink-2); font-weight: 700; white-space: nowrap; }
  .auto.on { border-color: var(--sage); color: var(--good); background: var(--sage-soft); }
  .arrow { flex: none; width: 40px; height: 40px; min-height: 40px; font-size: 1.5rem; padding: 0; display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
  .pic { max-width: 330px; margin: 0 auto 6px; }
  .duel { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: baseline; gap: 6px; white-space: nowrap; line-height: 1.15; min-height: 1.5rem; }
  .duel b { font-family: var(--serif); font-size: 1.25rem; }
  .duel small { font-size: 0.7rem; color: var(--ink-2); font-weight: 600; }
  .v1 { position: relative; }
  .v2 { text-align: right; }
  .vx { font-weight: 700; font-size: 0.8rem; text-align: center; overflow: hidden; text-overflow: ellipsis; }
  .up { color: var(--good); }
  .down { color: var(--bad); }
  .bars { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .fp3 { display: flex; justify-content: space-between; align-items: center; gap: 6px; white-space: nowrap; height: 24px; }
  .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .dmg { margin-left: auto; }
  .fp3 .qm { position: relative; flex: none; width: 24px; height: 24px; min-height: 0; padding: 0; border-radius: 50%; border: 1.2px solid var(--ink-3); background: none; color: var(--ink-2); font-weight: 700; font-size: 0.78rem; line-height: 1; }
  .fp3 .qm::after { content: ''; position: absolute; inset: -9px; }
  .fp4 { height: 1.7em; line-height: 1.7em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ink-2); }
  .fp4.warn { color: var(--bad); }
  .boss { display: flex; align-items: center; gap: 8px; padding: 3px 4px 3px 10px; border: 1.5px solid var(--violet); border-radius: 14px; background: color-mix(in srgb, var(--violet) 16%, var(--paper)); }
  .bn { flex: 1; min-width: 0; display: grid; padding: 0; border: 0; background: none; color: var(--ink); text-align: left; line-height: 1.25; min-height: 38px; align-content: center; }
  .bn > * { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bn b { font-size: 0.88rem; }
  .bn .up, .bn .down { font-weight: 700; }
  .bgo { flex: none; min-height: 38px; padding: 4px 14px; font-size: 0.86rem; }
  .marks { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 6px; }
  .mk { display: flex; min-width: 0; min-height: 30px; align-items: center; justify-content: center; gap: 4px; padding: 0 6px; white-space: nowrap; overflow: hidden; color: var(--ink); background: var(--cs); border: 1.3px solid var(--c); border-radius: 11px; font-size: 0.78rem; }
  .mk .mn { font-size: 0.7rem; color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; }
  .mk.short { border-color: var(--bad); border-style: dashed; }
  .mk.short b { color: var(--bad); }
  .ftabs { display: flex; border: 1.3px solid var(--line); border-radius: 12px; overflow: hidden; margin-top: 2px; }
  .ftabs button { flex: 1 1 auto; position: relative; min-height: 36px; padding: 2px 6px; border: 0; background: transparent; color: var(--ink-2); font-weight: 700; font-size: 0.86rem; }
  .ftabs button + button { border-left: 1px solid var(--line-soft); }
  .ftabs .on { background: var(--ochre-soft); color: var(--ink); }
  .dot2 { position: absolute; top: 4px; right: 4px; width: 9px; height: 9px; border-radius: 50%; background: var(--r-atp); }
  .kgain { position: absolute; top: 0; left: 0; padding: 0 4px; font-size: 0.7rem; background: var(--sage-soft); line-height: 1.1; white-space: nowrap; color: var(--good); font-weight: 700; animation: kgain 2.2s ease-out forwards; }
  @keyframes kgain { 0% { opacity: 0; } 10% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; } }
  .ok { color: var(--good); font-weight: 600; }
  .gain { color: var(--good); }
  .need { color: var(--r-atp-low); font-weight: 600; }
  @media (max-width: 390px) { .mk .mn { display: none; } }
  .tipp { margin: 0 4px; }
  .gobtn { flex: none; width: var(--qbw, 104px); min-height: 42px; padding: 2px 6px; font-size: 0.8rem; }
  .full { padding: 0 10px; color: var(--good); font-weight: 700; }
  .amount { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin: 1px 0 2px; }
  .amount :global(.seg button) { min-height: 29px; }
  .meal { display: flex; flex-wrap: nowrap; align-items: center; gap: 5px; margin-top: 4px; overflow: hidden; white-space: nowrap; }
  .win { display: grid; gap: 8px; }
  .win h2 { margin: 0; display: flex; align-items: center; gap: 8px; }
  .win p { margin: 0; line-height: 1.45; }
  .win .big { font-family: var(--serif); font-size: 1.5rem; font-weight: 700; }
  .win .flow { min-height: 1.6em; }
  .win summary { min-height: 36px; line-height: 36px; font-weight: 600; cursor: pointer; }
  .pcs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
  .wide { width: 100%; }
  .fight { display: flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600; }
  .fight input { width: 20px; height: 20px; accent-color: var(--sage); }
  .sw { display: flex; align-items: center; gap: 9px; min-height: 44px; padding: 4px 0; background: none; border: 0; color: var(--ink); font: inherit; text-align: left; }
  .sw b { font-size: 0.88rem; }
  .sw .track { position: relative; width: 40px; height: 24px; border-radius: 12px; background: var(--paper-3); box-shadow: inset 0 0 0 1px var(--ink-3); transition: background 0.15s; flex: none; }
  .sw .knob { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: var(--ink); transition: transform 0.15s; }
  .sw.on .track { background: var(--sage); box-shadow: none; }
  .sw.on .knob { background: var(--paper); transform: translateX(16px); }
</style>

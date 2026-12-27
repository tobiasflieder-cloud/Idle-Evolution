<script lang="ts">
  import { wechselText, wechselWort } from '../wechsel';
  import { countParts, fmtShare } from '../../core/counts';
  import { GENE } from '../../core/data';
  import { store, jumpTo } from '../game.svelte';
  import { sfx } from '../sound';
  import { TRAITS, TRAIT, TRAIT_BLOCK, CREATURE, COMBAT_ENZ, FREMD, PHAGO, HYDRO_UP, knickEff, WAVE_DNA, type TraitId, type EnemyKind } from '../../core/data';
  import { quoteCreature, buyCreature, quoteTrait, buyTrait, traitGate, quoteCombatEnz, buyCombatEnz, traitText, startBoss, logCombat, phagoOpen, quotePhago, buyPhago, hydroOpen, quoteHydro, hydroGate, buyHydro, hydroText, waveDnaMult, quoteCellLevel, buyCellLevel } from '../../core/actions';
  import { creatureStats, creatureStatsFor, squadStrength, waveStrengthFor, waveLoot, waveGenes, waveOf, stageOf, battleForecast, engulfs, phagoNeed, phagoSize, digest, globinDetox, hydroLevel, type CreatureStats, fighters, fighterName, cellFactor } from '../../core/tick';
  import { RES } from '../resources';
  import { D, fmt, fmtMass, fmtFactor, fmtTimes, type Num } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Amt from '../components/Amt.svelte';
  import BattleArena from '../components/BattleArena.svelte';
  import { symbiontOffers, symbiontLevel } from '../../core/symbionts';
  import { SYMBIONTS } from '../../core/data';
  import SymbiontOffer from '../components/SymbiontOffer.svelte';
  import SymbiontList from '../components/SymbiontList.svelte';
  import BulkBar from '../components/BulkBar.svelte';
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
  const energy = $derived(Math.max(0.05, s.live.sinkEff.kampf));
  const strength = (c: CreatureStats, n = fighters(s)) => squadStrength(s, { ...c, dps: c.dps * energy }, n);
  const ours = $derived(strength(cs));
  const theirs = $derived(waveStrengthFor(s, b.wave));
  const verdict = $derived(
    fighters(s) === 0 ? '' :
    ours >= theirs * 1.15 ? 'Sieg sicher' :
    ours >= theirs ? 'Knapp: Sieg wahrscheinlich' :
    ours >= theirs * 0.85 ? 'Knapp: eher Niederlage' : 'Zu schwach für diese Welle',
  );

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

  // ---------- Boss-Pause (Feedback 107, 108) ----------
  const bw = $derived(b.bossWait ? waveOf(s, b.bossWait) : null);
  const bossStr = $derived(b.bossWait ? waveStrengthFor(s, b.bossWait) : 0);
  /** Einschätzung in Worten, z. B. „Boss etwa 30× stärker als dein Schwarm“ */
  function compare(ourS: number, bossS: number): string {
    if (ourS <= 0) return `Ohne ${FN}n kein Kampf.`;
    const f = bossS / ourS;
    if (f >= 1.15) return `Der Boss ist etwa ${fmtTimes(f).slice(1)}-mal so stark wie dein ${troop}.`;
    if (f > 1 / 1.15) return 'Ungefähr gleich stark: Es wird knapp.';
    return `Dein ${troop} ist etwa ${fmtTimes(1 / f).slice(1)}-mal so stark wie der Boss.`;
  }
  let later = $state(0);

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
  function begin() { if (startBoss(s)) { later = 0; sfx('buy'); } }
  /** Fremdgene (Feedback 136): Info-Text aufklappbar */
  let fgInfo = $state(false);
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
  /** Empfehlung: bei sicherem Sieg Angriff (schnellere Siege, mehr Beute und Fremdgene pro Minute), sonst das Merkmal, das die Lage am meisten verbessert */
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
  const rec = (id: string) => !!advice && (advice.side === 'both' || advice.side === SIDE[id]);
  /** „−1,2 s“ bzw. „+3 s halten“ für die nächste Stufe */
  function gainText(id: string): string {
    const f = after[id];
    if (!fc || !f) return '';
    if (SIDE[id] === 'atk') return fc.kill - f.kill > 0.05 ? `Welle ${target} ${fmt(fc.kill - f.kill, 1)} s schneller` : '';
    return f.hold - fc.hold > 0.05 ? `hält ${fmt(f.hold - fc.hold, 1)} s länger` : '';
  }
  // ---------- Vorräte in der Kopfzeile (Feedback 146) ----------
  /** Kleinster Bedarf einer Ressource über alle nächsten Kampf-Upgrades; fehlt er, ist die Zahl rot */
  const stocks = $derived.by(() => {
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
    return out;
  });
  /** Vergleich der Kampfkraft (Feedback 151, Punkt 287): Stärke der aktuellen bzw. wartenden Boss-Welle */
  const foe = $derived(waveStrengthFor(s, target));
  const foeUp = $derived(foe > power);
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
  /** große Zahlen an der Plakette mit einer Nachkommastelle, damit sie in die feste Breite passen */
  const short = (x: number) => fmt(x).replace(/(,\d)\d(?=e\d)/, '$1');
  const secs = (x: number) => (Number.isFinite(x) ? `${fmt(x, x < 10 ? 1 : 0)} s` : '–');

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
  /** Kampfbild und Einzelheiten unter der Anzeige, bleibt gemerkt */
  const showMore = $derived(!!s.settings.fightMore);
  const nextBoss = $derived(Math.ceil(b.wave / 5) * 5);
  const bossText = $derived(b.bossWait ? 'Boss wartet' : w.boss ? 'Boss-Kampf' : `Boss in ${nextBoss - b.wave} ${nextBoss - b.wave === 1 ? 'Welle' : 'Wellen'}`);
  /** Aufgeklappte Erklärungen der Karten */
  let info = $state<Record<string, boolean>>({});
  const flip = (id: string) => (info[id] = !info[id]);
  const mealNow = $derived(!!b.meal && !!b.ate && b.cooldown > 0 && b.squadHp > 0);
  /** Wirkung der nächsten Stufe, über dem Knick schwächer */
  const hStep = (h: (typeof HYDRO_UP)[number], lvl: number) => Math.pow(h.mult, knickEff(h.knick, lvl + 1) - knickEff(h.knick, lvl));
  const nextMeal = $derived(digest(s));
</script>

<!-- Punkt 285 D: Kampfanzeige, bleibt beim Scrollen oben -->
<div class="fightpin" data-focus="wave">
  <div class="fp1">
    <button class="btn ghost arrow" aria-label="Welle zurück" disabled={b.wave <= 1} onclick={() => setWave(-1)}>‹</button>
    <button class="fpname" aria-expanded={showMore} onclick={() => (store.s.settings.fightMore = !showMore)}>
      <span class="tiny muted">Welle {b.wave}{w.boss ? ' · Boss' : ''}{#if w.kind}{' · '}{KIND[w.kind].label}{/if} <span class="chev">{showMore ? '▴' : '▾'}</span></span>
      <b>{w.name}</b>
    </button>
    <button class="btn ghost arrow" aria-label="Welle vor" disabled={b.wave > r.highestWave} onclick={() => setWave(1)}>›</button>
    <button class="auto small" class:on={s.settings.autoAdvance} role="switch" aria-checked={s.settings.autoAdvance} aria-label="Automatisch weiter" onclick={() => { store.s.settings.autoAdvance = !s.settings.autoAdvance; logCombat('auto', s.settings.autoAdvance ? 1 : 0); }}>Auto {s.settings.autoAdvance ? '✓' : '–'}</button>
  </div>
  <div class="lp tiny"><span>Gegner</span><Bar value={b.enemyMaxHp > 0 ? b.enemyHp / b.enemyMaxHp : 1} color="var(--rose)" height={8} /><span class="num">{short(Math.max(0, b.enemyHp))} LP</span></div>
  <div class="lp tiny"><span>{troop}</span><Bar value={b.squadMaxHp > 0 ? b.squadHp / b.squadMaxHp : 0} color="var(--sage)" height={8} /><span class="num">{short(Math.max(0, b.squadHp))} LP</span></div>
  <!-- Punkt 287: der wichtigste Vergleich groß in eigener Zeile -->
  <div class="duel num" aria-label="Kampfkraft">
    <span class="v1"><small>Du</small> <b>{short(power)}</b>{#if gain}{#key gain.id}<span class="kgain">{gain.text}</span>{/key}{/if}</span>
    <span class="vx small" class:down={foeUp} class:up={!foeUp}>{power > 0 && foe > 0 ? fmtTimes(foeUp ? foe / power : power / foe) : 'gegen'}</span>
    <span class="v2"><small>{b.bossWait ? 'Boss' : 'Gegner'}</small> <b class:down={foeUp} class:up={!foeUp}>{short(foe)}</b></span>
  </div>
  <div class="fp3 tiny num">
    <span class="kraft">Schaden {short(fighters(s) * cs.dps)}/s</span>
    <button class="bossin" class:wait={!!b.bossWait} disabled={!b.bossWait} onclick={() => (later = 0)}>{bossText}</button>
  </div>
  <!-- eine Zeile, immer gleich hoch: Warnung, Verdauung oder Stand des Kampfes -->
  <div class="fp4 tiny" class:warn={kampfEff < 1 && !mealNow}>
    {#if mealNow && b.meal}<span class="ok">verschlungen:</span> <Amt res="biomasse" value="+{fmtMass(b.meal.biomass)}" /> <Amt res="aminosaeure" value="+{fmt(b.meal.amino)}" /> <Amt res="nukleotid" value="+{fmt(b.meal.nuc)}" />
    {:else if kampfEff < 1}Zu wenig ATP für den Kampf: {fmt(kampfEff * 100, 0)} % Schlagkraft
    {:else if farmText}{farmText}
    {:else}{status}{#if eat} · wird sofort verschlungen{:else if verdict && b.farm <= 0} · {verdict}{/if}{/if}
  </div>
  <div class="stocks tiny num">
    {#each stocks as st (st.res)}<span class="sk" class:short={st.short} style:--c={RES[st.res].color} style:--cs={RES[st.res].soft} title={RES[st.res].name + (st.short ? ': reicht für kein nächstes Upgrade' : '')}><Icon id={RES[st.res].icon} size={13} />{short(st.v.toNumber())}</span>{/each}
  </div>
  {#if FTABS.length > 1}
    <div class="ftabs" role="tablist" aria-label="Kampf-Ausbau">
      {#each FTABS as ft (ft.id)}
        <button class:on={ftab === ft.id} role="tab" aria-selected={ftab === ft.id} data-ftab={ft.id} onclick={() => (store.fightTab = ft.id)}>{ft.label}{#if ft.dot}<span class="dot2" aria-label="etwas bezahlbar"></span>{/if}</button>
      {/each}
    </div>
  {/if}
</div>

{#if s3 && !s4}<SymbiontOffer />{/if}
{#if bw && later !== b.bossWait}
  <!-- Boss-Pause: erst ansehen, dann selbst starten -->
  <Membrane tint="violet" pulse>
    <!-- kompakt (Punkt 285): Beschreibung hinter „?“ -->
    <div class="cr"><div class="grow"><div class="tiny muted">Welle {b.bossWait} · Boss wartet</div><h3>{bw.name}</h3></div>
      <button class="qm" aria-expanded={!!info.boss} aria-label="Über diesen Boss" onclick={() => flip('boss')}>?</button></div>
    <div class="vsl tiny num"><span>Dein {troop} <b>{fmt(ours)}</b></span><span>Boss <b>{fmt(bossStr)}</b></span></div>
    <Bar value={ours / (ours + bossStr)} color={ours >= bossStr ? 'var(--sage)' : 'var(--rose)'} height={8} />
    <p class="small cmp"><b>{compare(ours, bossStr)}</b></p>
    {#if b.lastBoss?.wave === b.bossWait}<p class="small muted">Letzter Versuch: Boss noch bei <b class="num">{fmt(b.lastBoss.hp * 100, 0)} %</b> Lebenspunkten.</p>{/if}
    {#if info.boss}<div class="small ex muted">{#if bw.info}<span>{bw.info}</span>{/if}<span class="faint">Bis du startest, kämpft dein {troop} weiter auf Welle {b.wave} und sammelt Beute.</span></div>{/if}
    <div class="actions">
      <button class="btn rose" onclick={begin}>Kampf beginnen</button>
      <button class="btn ghost" onclick={() => { later = b.bossWait; logCombat('bossLater', b.bossWait); }}>Später</button>
    </div>
  </Membrane>
{/if}
{#if showMore}
  <Membrane tint="rose">
    <BattleArena />
    <!-- Punkt 266: jede erreichte Welle bringt DNA -->
    <div class="tiny muted rec">Jede Welle: +{fmt(WAVE_DNA.per * 100, 1)} % DNA {wechselWort(stageOf(s))}{#if r.highestWave > 0}{' · '}<b class="ok">jetzt +{fmt((waveDnaMult(s) - 1) * 100, 1)} %</b>{/if}</div>
    {#if b.lastBoss?.wave === b.wave && !b.bossWait}<div class="small muted">Letzter Versuch: Boss noch bei <b class="num">{fmt(b.lastBoss.hp * 100, 0)} %</b> Lebenspunkten.</div>{/if}
    <div class="status small"><div class="st1"><b>{status}</b></div>{#if farmText}<div class="faint">{farmText}</div>{/if}<div class="pc">Beute: <Amt res="beutereste" value={fmt(waveLoot(s, b.wave))} /> <Amt res="fremdgen" value={fmt(waveGenes(s, b.wave))} /></div>
      {#if s3 && (r.phago ?? 0) > 0}<div class="pc">Verschlungen zusätzlich: <Amt res="biomasse" value={fmtMass(nextMeal.biomass)} /> <Amt res="aminosaeure" value={fmt(nextMeal.amino)} /> <Amt res="nukleotid" value={fmt(nextMeal.nuc)} /></div>{/if}
    </div>
    {#if s4 && w.info}<div class="small faint">{w.info}</div>{/if}
    {#if w.kind}<div class="small faint">{KIND[w.kind].tip} Größe: {SIZE[w.size ?? 3]}.</div>{/if}
    {#if s3 && (w.toxic || w.kind === 'gift') && globinDetox(s) < 1}<div class="small ok">Globine entgiften: Schaden dieses Gegners {fmtFactor(globinDetox(s))}.</div>{/if}
    {#if eat}<div class="small ok">Phagozytose: Dein {troop} verschlingt diesen Gegner sofort.</div>{/if}
    <div class="toggles">
      <label><input type="checkbox" bind:checked={s.settings.fighting} onchange={() => logCombat('fighting', s.settings.fighting ? 1 : 0)} /> Kämpfen</label>
    </div>
  </Membrane>
{#if fighters(s) > 0}
    <Membrane tint={ours >= theirs ? 'sage' : 'rose'}>
      <div class="vs">
        <div><div class="small muted">Dein {troop}</div><b class="big num">{fmt(ours)}</b></div>
        <div class="mid small"><b>{verdict}</b></div>
        <div class="right"><div class="small muted">Welle {b.wave}</div><b class="big num">{fmt(theirs)}</b></div>
      </div>
      <Bar value={ours / (ours + theirs)} color={ours >= theirs ? 'var(--sage)' : 'var(--rose)'} height={10} />
      {#if fc}
        <div class="fc small num">
          <!-- feste zwei Zeilen, Wert rechts (Feedback 167) -->
          <div class="vrow"><span>Gegner aufgelöst nach</span><b>{secs(fc.kill)}</b></div>
          <div class="vrow"><span>Deine Zellen halten</span><b>{secs(fc.hold)}</b></div>
        </div>
        {#if advice}<p class="small adv"><b>{advice.text}</b>{#if target !== b.wave}{' '}<span class="muted">(für den wartenden Boss, Welle {target})</span>{/if}</p>{/if}
      {/if}
      <p class="small faint">Stärke = Wurzel aus (Lebenspunkte × Schaden) aller Zellen. Gewonnen ist, wenn deine Zellen länger halten, als sie zum Auflösen brauchen.</p>
    </Membrane>
  {/if}
  <!-- Beutereste und Fremdgene groß oben (Feedback 142) -->
  <div class="tiles">
    <div class="tile" style:--c={RES.beutereste.color} style:--cs={RES.beutereste.soft}>
      <Icon id="beutereste" size={30} />
      <div><b class="tv num">{fmt(r.loot)}</b><div class="tiny tl">Beutereste</div>
        <div class="tiny faint sub">{#if s.live.lootDigest > 0}−{fmt(s.live.lootDigest)}/s → Nukleotide{:else}für Nukleotide (DNA){/if}</div></div>
    </div>
    <div class="tile" style:--c={RES.fremdgen.color} style:--cs={RES.fremdgen.soft} data-focus="fremdgene">
      <Icon id="fremdgen" size={30} />
      <div><b class="tv num">{fmt(fg)}</b><div class="tiny tl">Fremdgene <button class="qm" aria-label="Was sind Fremdgene?" aria-expanded={fgInfo} onclick={() => (fgInfo = !fgInfo)}>?</button></div>
        <div class="tiny faint sub">für Merkmale{#if s3}, Phagozytose{/if}</div>
        <!-- Restriktionsenzyme (Feedback 153/157): Schalter immer sichtbar, daneben der Abbau -->
        <div class="abbau">
          <button class="sw" class:on={s.settings.restriction} role="switch" aria-checked={s.settings.restriction} aria-label="Restriktionsenzyme: Abbau überzähliger Fremdgene" onclick={() => (store.s.settings.restriction = !store.s.settings.restriction)}>
            <span class="track" aria-hidden="true"><span class="knob"></span></span><span class="tiny">Abbau {s.settings.restriction ? 'an' : 'aus'}</span>
          </button>
        </div>
        <!-- Feedback 160: Abbau und was daraus wird (darf umbrechen) -->
        <!-- Zeile immer reserviert (Feedback 167): die Kachel wird nicht höher, sobald der Abbau einsetzt -->
        <div class="tiny num flow" title="Restriktionsenzyme bauen ab, was über {fmt(s.live.fremdCap)} liegt (je eine weitere Stufe aller Kampf-Upgrades); Exonukleasen machen daraus Nukleotide">{#if s.settings.restriction && s.live.fremdDecay > 0}<span class="decay">−{fmt(s.live.fremdDecay)}/s</span> → <span class="nucgain"><Icon id="nukleotid" size={12} />+{fmt(s.live.fremdNuc)}/s</span>{:else}<span class="faint">kein Abbau</span>{/if}</div></div>
    </div>
    {#if fgInfo}
      <div class="fgtext">
        <p class="small muted">{wechselText(stageOf(s), FREMD.info)}</p>
        <p class="tiny faint">Schalter „Abbau“ auf der Kachel (auch in den Optionen): An bauen Restriktionsenzyme überzählige Fremdgene ab (Halbwertszeit 1 Minute, auch während du weg bist); daraus werden Nukleotide. Aus wächst der Vorrat unbegrenzt.</p>
      </div>
    {/if}
  </div>
{/if}

{#if ftab === 'merkmale'}
<div data-focus="creature">
<Membrane tint="sage">
  <div class="cr">
    <Icon id={s4 ? 'schutz' : 'jaeger'} size={34} />
    <div class="grow">
      <h3 class="num one">{fighters(s)} × {FN}</h3>
    </div>
    <button class="qm" aria-label="Erklärung" aria-expanded={!!info['creature']} onclick={() => flip('creature')}>?</button>
  </div>
  <div class="cr"><div class="grow tiny muted num">je {short(cs.hp)} LP<br />{short(cs.dps)} Schaden/s{cs.taken < 1 ? ` · erlitten ${fmtFactor(cs.taken)}` : ''}</div><BuyAmount compact area="fight" /></div>
  <div class="brow">
    <button class="btn green" disabled={!q.ok} onclick={() => buyCreature(s) && sfx('buy')}>+{q.n || 1} · <Amt res="biomasse" value={fmtMass(q.cost)} /></button>
    {#if s4}<button class="btn pbtn camp" disabled={!ql.ok || fighters(s) <= 0} onclick={() => buyCellLevel(s, 'schutz') && sfx('buy')}><span class="pl">Stufe {r.cells.schutz.lvl} → {r.cells.schutz.lvl + (ql.n || 1)}</span><span class="pc"><Amt res="camp" value={fmt(ql.cost)} /></span></button>{/if}
  </div>
  {#if info.creature}
    <div class="ex">
      {#if q.n > 0}<div class="small muted">Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(cs, fighters(s) + q.n))}</b></span></div>{/if}
      <div class="small muted">im Kampf je <Amt res="atp" value="{fmt(CREATURE.atp)}/s" /></div>
      <!-- Feedback 188: zählende Boni auf die Kampfkraft als eigene Zeile (in LP und Schaden enthalten) -->
      {#each countParts(s, 'kampf') as c (c.id)}<div class="small muted num">darin {GENE[c.id].name}: Kampfkraft {fmtShare(c.share)}</div>{/each}
      {#if s4}<p class="small muted">Dieselben Zellen wie im Reiter Verbund. Ihre Stufe wirkt auf Lebenspunkte und Schaden (jetzt {fmtFactor(cellFactor(s, 'schutz'))}), Merkmale und Enzyme kommen obendrauf.</p>{/if}
    </div>
  {/if}
</Membrane>
</div>

<BulkBar kinds={['trait']} />
{#each TRAITS as t (t.id)}
  {@const lvl = r.traits[t.id]}
  {@const qt = quoteTrait(s, t.id)}
  {@const up = afterUpgrade(t.id)}
  {@const inBlock = lvl % TRAIT_BLOCK.size}
  {@const nextIsMilestone = (lvl + 1) % TRAIT_BLOCK.size === 0}
  <div data-focus="trait-{t.id}" class="recwrap" class:rec={rec(t.id)}>
  <Membrane tint={lvl > 0 ? 'violet' : 'paper'}>
    {#if rec(t.id)}<span class="recchip tiny">{SIDE[t.id] === 'atk' ? 'Angriff' : 'Verteidigung'} · empfohlen</span>{/if}
    <div class="cr">
      <Icon id={traitIcon[t.id]} size={30} />
      <div class="grow">
        <h3 class="one">{traitText(s, t.id).name} <AutoBadge k={'trait:' + t.id} /></h3>
        <div class="tiny muted one">Stufe {lvl} · {t.role} · Meilenstein {inBlock}/{TRAIT_BLOCK.size}</div>
      </div>
      <button class="qm" aria-label="Erklärung" aria-expanded={!!info[t.id]} onclick={() => flip(t.id)}>?</button>
    </div>
    <div class="block"><Bar value={inBlock / TRAIT_BLOCK.size} color="var(--violet)" height={4} /></div>
    <div class="actions">
      {#if traitGate(s)}
        <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste {FN}</span> ›<span class="pc">danach <Amt res="protein" value={fmt(qt.cost)} /> <Amt res="fremdgen" value={fmt(qt.genes ?? 0)} /></span></button>
      {:else}
      <button class="btn violet pbtn" class:milestone={nextIsMilestone} disabled={!qt.ok} onclick={() => {
        // Meilenstein vor dem Kauf merken: danach bezieht sich nextIsMilestone schon auf die übernächste Stufe (Feedback 71)
        const ms = nextIsMilestone;
        if (buyTrait(s, t.id)) sfx(ms ? 'milestone' : 'buy');
      }}>
        <span class="pl">{#if nextIsMilestone}★ <b class="fx">{fmtFactor(t.mult * TRAIT_BLOCK.mult)}</b> {t.role} (Meilenstein){:else}<b class="fx">{fmtFactor(t.mult)}</b> {t.role}{/if}</span>
        <span class="pc"><Amt res="protein" value={fmt(qt.cost)} /><span class:short={qt.genes && fg.lt(qt.genes)}><Amt res="fremdgen" value={fmt(qt.genes ?? 0)} /></span><span class="lvl">Stufe {lvl} → {lvl + 1}</span></span>
      </button>
      {/if}
    </div>
    {#if info[t.id]}
      <div class="ex small">
        <div class="muted">{traitText(s, t.id).info} {t.id === 'kapsel' ? `Jede Stufe: erlittener Schaden ${fmtFactor(1 / TRAIT[t.id].mult)}.` : `Jede Stufe: ${fmtFactor(TRAIT[t.id].mult)}.`} Alle {TRAIT_BLOCK.size} Stufen {fmtFactor(TRAIT_BLOCK.mult)} {t.role}. Alle Merkmale wirken immer.</div>
        <div>{lvl === 0 ? 'Entwickeln' : 'Nächste Stufe'}: <span class="num">{statOf(t.id, cs)} → <b class="gain">{statOf(t.id, up)}</b></span></div>
        {#if fighters(s) > 0}<div>Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(up))}</b></span></div>{/if}
        {#if gainText(t.id)}<div class="faint">{gainText(t.id)}</div>{/if}
      </div>
    {/if}
  </Membrane>
  </div>
{/each}

{:else if ftab === 'enzyme'}
  <BulkBar kinds={['cenz']} />
  {#each COMBAT_ENZ as ce (ce.id)}
    {@const lvl = r.cEnz?.[ce.id] ?? 0}
    {@const q = quoteCombatEnz(s, ce.id)}
    {@const ms = (lvl + 1) % TRAIT_BLOCK.size === 0}
    {@const inBlock = lvl % TRAIT_BLOCK.size}
    <div class="recwrap" class:rec={rec(ce.id)}>
    <Membrane tint={lvl > 0 ? 'blue' : 'paper'}>
      {#if rec(ce.id)}<span class="recchip tiny">{SIDE[ce.id] === 'atk' ? 'Angriff' : 'Verteidigung'} · empfohlen</span>{/if}
      <div class="cr">
        <Icon id="enzym" size={30} />
        <div class="grow">
          <h3 class="one">{ce.name}</h3>
          <div class="tiny muted one">Stufe {lvl} · {ce.role} · Meilenstein {inBlock}/{TRAIT_BLOCK.size}</div>
        </div>
        <button class="qm" aria-label="Erklärung" aria-expanded={!!info[ce.id]} onclick={() => flip(ce.id)}>?</button>
      </div>
      <div class="block"><Bar value={inBlock / TRAIT_BLOCK.size} color="var(--r-enzym)" height={4} /></div>
      <div class="actions">
        {#if fighters(s) <= 0}
          <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste {FN}</span> ›<span class="pc">danach <Amt res="enzym" value={fmt(q.cost)} /></span></button>
        {:else}
          <button class="btn blue pbtn" class:milestone={ms} disabled={!q.ok} onclick={() => { const m = ms; if (buyCombatEnz(s, ce.id)) sfx(m ? 'milestone' : 'buy'); }}>
            <span class="pl">{#if ms}★ {/if}<b class="fx">{ce.id === 'katalase' ? `erlittener Schaden ${fmtFactor(ce.mult)}` : `Schaden ${fmtFactor(ce.mult)}`}</b>{#if ms} (Meilenstein){/if}</span>
            <span class="pc"><Amt res="enzym" value={fmt(q.cost)} /><span class="lvl">Stufe {lvl} → {lvl + 1}</span></span>
          </button>
        {/if}
      </div>
      {#if info[ce.id]}<div class="ex small muted">{ce.info} Alle 10 Stufen {fmtFactor(TRAIT_BLOCK.mult)}.{#if gainText(ce.id)}<div class="faint">{gainText(ce.id)}</div>{/if}</div>{/if}
    </Membrane>
    </div>
  {/each}

{:else if ftab === 'fressen'}
  <Membrane tint="paper">
    <div class="cr">
      <Icon id="hydrolase" size={30} />
      <div class="grow">
        <h3>Verdauung</h3>
        <div class="tiny muted one">{(r.phago ?? 0) > 0 ? `${fmt(b.eaten ?? 0)} Gegner verschlungen` : 'ab der ersten Stufe Phagozytose'}</div>
      </div>
      <button class="qm" aria-label="Erklärung" aria-expanded={!!info['digest']} onclick={() => flip('digest')}>?</button>
    </div>
    <div class="vrow small"><span>Je verschlungenem Gegner</span></div>
    <div class="meal"><Amt res="biomasse" value="+{fmtMass(nextMeal.biomass)}" /> <Amt res="aminosaeure" value="+{fmt(nextMeal.amino)}" /> <Amt res="nukleotid" value="+{fmt(nextMeal.nuc)}" /></div>
    {#if info.digest}
      <div class="ex small muted">Amöben ernähren sich so: Sie umfließen Bakterien, schließen sie in ein Bläschen ein (Phagosom) und lassen es mit Lysosomen verschmelzen. Die Hydrolasen darin zerlegen die Beute in Zucker, Aminosäuren und Nukleotide. Mehr Lysosomen, ein saurerer pH-Wert, jede Hydrolase-Stufe und jede Stufe Phagozytose bringen mehr je Gegner. Fremdgene und Beutereste gibt es wie bisher obendrauf.</div>
    {/if}
  </Membrane>
  <div data-focus="phago">
  <Membrane tint={(r.phago ?? 0) > 0 ? 'sage' : 'paper'} dim={!phagoOpen(s)}>
    <div class="cr">
      <Icon id="eukaryot" size={30} />
      <div class="grow">
        <h3>Phagozytose</h3>
        <div class="tiny muted one">Stufe {r.phago ?? 0}{(r.phago ?? 0) >= PHAGO.knick ? ' · über dem Knick' : ''}{(r.phago ?? 0) > 0 ? ` · bis Größe ${SIZE[phagoSize(s)]} · ab ${fmt(phagoNeed(s) * 100, phagoNeed(s) < 0.1 ? 1 : 0)} % Stärke` : ''}</div>
      </div>
      <button class="qm" aria-label="Erklärung" aria-expanded={!!info['phago']} onclick={() => flip('phago')}>?</button>
    </div>
    <div class="actions">
      {#if (s.prestige.genes.arp23 ?? 0) <= 0}
        <button class="btn blocked gate" onclick={() => jumpTo('generation', 'tree')}><span class="need">Braucht das Gen Arp2/3</span> ›</button>
      {:else if fighters(s) <= 0}
        <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste {FN}</span> ›</button>
      {:else}
        <button class="btn blue pbtn" disabled={!qp.ok} onclick={() => buyPhago(s) && sfx('buy')}>
          <span class="pl"><b class="fx">{(r.phago ?? 0) === 0 ? 'freischalten' : `Schwelle ${fmtFactor(phagoNeed(s, (r.phago ?? 0) + 1) / phagoNeed(s))} · mehr Beute`}</b></span>
          <span class="pc"><Amt res="enzym" value={fmt(qp.cost)} /><span class:short={qp.genes && fg.lt(qp.genes)}><Amt res="fremdgen" value={fmt(qp.genes ?? 0)} /></span><span class="lvl">Stufe {r.phago ?? 0} → {(r.phago ?? 0) + 1}</span></span>
        </button>
      {/if}
    </div>
    {#if info.phago}
      <div class="ex small muted">Die {FN}n umfließen kleine Gegner mit Scheinfüßchen und schließen sie in eine Nahrungsvakuole ein: Der Kampf ist sofort vorbei, und die Zelle verdaut die Beute. Wirkt, wenn dein {troop} mindestens {fmt(phagoNeed(s, Math.max(1, r.phago ?? 0)) * 100, 1)} % so stark ist wie der Gegner; jede Stufe senkt das um 10 %, ab Stufe {PHAGO.knick} schwächer und zu steileren Preisen. Nie gegen Bosse.{phagoSize(s) < 2 ? ' Mittelgroße Gegner erst mit „Große Nahrungsvakuole“.' : ''}</div>
    {/if}
  </Membrane>
  </div>
  {#each HYDRO_UP as h (h.id)}
    {@const lvl = hydroLevel(s, h.id)}
    {@const qh = quoteHydro(s, h.id)}
    {@const gate = hydroGate(s, h.id)}
    <Membrane tint={lvl > 0 ? 'violet' : 'paper'} dim={!hydroOpen(s) || !!gate}>
      <div class="cr">
        <Icon id="hydrolase" size={30} />
        <div class="grow">
          <h3 class="one">{hydroText(s, h.id).name}</h3>
          <div class="tiny muted one">{h.max === 1 ? (lvl > 0 ? 'entwickelt' : 'einmalig') : `Stufe ${lvl}${lvl >= (h.knick ?? Infinity) ? ' · über dem Knick' : ''}`}</div>
        </div>
        <button class="qm" aria-label="Erklärung" aria-expanded={!!info[h.id]} onclick={() => flip(h.id)}>?</button>
      </div>
      <div class="actions">
        {#if (r.structures.lysosom?.count ?? 0) <= 0}
          <button class="btn blocked gate" onclick={() => jumpTo('zelle', 'struct-lysosom')}><span class="need">Braucht Lysosomen</span> (Gen V-ATPase) ›<span class="pc">danach <Amt res="hydrolase" value={fmt(qh.cost)} /></span></button>
        {:else if fighters(s) <= 0}
          <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste {FN}</span> ›</button>
        {:else if gate}
          <button class="btn blocked" disabled><span class="need">Braucht {gate}</span><span class="pc">danach <Amt res="hydrolase" value={fmt(qh.cost)} /></span></button>
        {:else if h.max && lvl >= h.max}
          <span class="small ok">✓ voll ausgebaut</span>
        {:else}
          <button class="btn violet pbtn" disabled={!qh.ok} onclick={() => buyHydro(s, h.id) && sfx('buy')}>
            <span class="pl"><b class="fx">{h.max === 1 ? 'entwickeln' : h.id === 'wachs' ? `Lebenspunkte der ${s4 ? 'Pilze' : 'Mykobakterien'} ${fmtFactor(hStep(h, lvl))}` : `Schaden durch ${s4 ? 'Fadenwürmer' : 'Viren'} ${fmtFactor(hStep(h, lvl))}`}</b></span>
            <span class="pc"><Amt res="hydrolase" value={fmt(qh.cost)} />{#if h.max !== 1}<span class="lvl">Stufe {lvl} → {lvl + 1}</span>{/if}</span>
          </button>
        {/if}
      </div>
      {#if info[h.id]}<div class="ex small muted">{hydroText(s, h.id).info}{h.knick ? ` Ab Stufe ${h.knick} wirkt jede Stufe schwächer und kostet steiler.` : ''} Jede Stufe lässt die Zelle verschlungene Beute besser verdauen.</div>{/if}
    </Membrane>
  {/each}

{:else}
  <SymbiontList />
{/if}

<style>
  /* Kampfanzeige oben fest (Punkt 285): alle Zeilen mit fester Höhe */
  .fightpin { position: sticky; top: -12px; z-index: 4; margin: -12px -16px 10px; padding: 8px 12px 6px; display: grid; gap: 4px; background: color-mix(in srgb, var(--rose) 13%, var(--paper)); border-bottom: 1.5px solid var(--rose); }
  .fp1 { display: flex; align-items: center; gap: 6px; }
  .fpname { flex: 1; min-width: 0; display: grid; justify-items: center; background: none; border: 0; padding: 0 2px; min-height: 40px; line-height: 1.2; color: var(--ink); }
  .fpname > * { max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fpname b { font-family: var(--serif); font-size: 1.05rem; }
  .chev { color: var(--ink-2); }
  .auto { flex: none; min-height: 40px; min-width: 62px; padding: 0 8px; border-radius: 12px; border: 1.3px solid var(--line); background: none; color: var(--ink-2); font-weight: 700; white-space: nowrap; }
  .auto.on { border-color: var(--sage); color: var(--good); background: var(--sage-soft); }
  .lp { display: grid; grid-template-columns: 3.9em minmax(0, 1fr) 6em; align-items: center; gap: 6px; line-height: 1.2; }
  .lp .num { text-align: right; white-space: nowrap; }
  .duel { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: baseline; gap: 6px; white-space: nowrap; line-height: 1.15; min-height: 1.6rem; }
  .duel b { font-family: var(--serif); font-size: 1.32rem; }
  .duel small { font-size: 0.72rem; color: var(--ink-2); font-weight: 600; }
  .v1 { position: relative; }
  .v2 { text-align: right; }
  .vx { font-weight: 700; }
  .duel .up { color: var(--good); }
  .duel .down { color: var(--bad); }
  .fp3 { display: flex; justify-content: space-between; align-items: center; gap: 8px; white-space: nowrap; line-height: 1.3; }
  .kraft { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .bossin { flex: none; background: none; border: 0; padding: 0; color: var(--warn); font: inherit; font-weight: 700; }
  .bossin.wait { text-decoration: underline; padding: 4px 0; margin: -4px 0; }
  .fp4 { height: 1.7em; line-height: 1.7em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ink-2); margin: 0; }
  .ftabs { display: flex; border: 1.3px solid var(--line); border-radius: 12px; overflow: hidden; margin-top: 2px; }
  .ftabs button { flex: 1 1 auto; position: relative; min-height: 40px; padding: 2px 6px; border: 0; background: transparent; color: var(--ink-2); font-weight: 700; font-size: 0.86rem; }
  .ftabs button + button { border-left: 1px solid var(--line-soft); }
  .ftabs .on { background: var(--ochre-soft); color: var(--ink); }
  .dot2 { position: absolute; top: 4px; right: 4px; width: 9px; height: 9px; border-radius: 50%; background: var(--r-atp); }
  .one { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cr .qm { flex: none; width: 34px; height: 34px; min-height: 34px; border-color: var(--line-soft); color: var(--ink-2); font-size: 0.9rem; }
  .ex { margin-top: 8px; padding-top: 7px; border-top: 1px solid var(--line-soft); display: grid; gap: 3px; line-height: 1.4; }
  .meal { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .ok { color: var(--good); font-weight: 600; }
  .btn.camp:not(:disabled) { border-color: var(--r-camp); background: var(--r-camp-soft); }
  .abbau { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
  .sw { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; min-width: 44px; margin: -4px 0 -6px -4px; padding: 4px; background: none; border: 0; color: var(--ink); font: inherit; cursor: pointer; }
  .sw .track { position: relative; width: 34px; height: 20px; border-radius: 10px; background: var(--paper-3); box-shadow: inset 0 0 0 1px var(--ink-3); transition: background 0.15s; flex: none; }
  .sw .knob { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: var(--ink); transition: transform 0.15s; }
  .sw.on .track { background: var(--sage); box-shadow: none; }
  .sw.on .knob { background: var(--paper); }
  .sw.on .knob { transform: translateX(14px); }
  .rec { text-align: center; margin: 2px 0 4px; }
  .rec .ok { color: var(--good); }
  .sw .tiny { font-weight: 600; white-space: nowrap; }
  .decay { color: var(--warn); font-weight: 600; white-space: nowrap; }
  .flow { margin-top: 2px; line-height: 1.3; }
  .nucgain { color: var(--r-nukleotid); font-weight: 600; white-space: nowrap; display: inline-flex; align-items: center; gap: 2px; vertical-align: middle; }
  /* festes Raster, eine Zeile (Feedback 167, Punkt 285): unabhängig von der Zahlenlänge */
  .stocks { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; }
  .sk { display: flex; min-width: 0; overflow: hidden; align-items: center; gap: 2px; white-space: nowrap; color: var(--ink); background: var(--cs); border: 1.3px solid var(--c); border-radius: 8px 10px 8px 11px / 10px 8px 11px 8px; padding: 0 5px 0 3px; line-height: 1.4; }
  .sk.short { border-color: var(--bad); border-style: dashed; color: var(--bad); font-weight: 700; }
  .kgain { position: absolute; top: 0; right: 0; padding: 0 4px; font-size: 0.7rem; background: var(--sage-soft); line-height: 1.1; white-space: nowrap; color: var(--good); font-weight: 700; animation: kgain 2.2s ease-out forwards; }
  @keyframes kgain { 0% { opacity: 0; } 10% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; } }
  .tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 0 0 10px; }
  .tile { display: flex; align-items: center; gap: 8px; padding: 6px 10px; min-width: 0; border: 1.5px solid var(--c); background: var(--cs); border-radius: 16px 19px 15px 18px / 18px 15px 19px 16px; }
  .tv { font-size: 1.35rem; color: var(--c); font-family: var(--serif); line-height: 1.1; }
  .tl { font-weight: 600; color: var(--ink); display: flex; align-items: center; gap: 4px; }
  .sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile > div { min-width: 0; }
  .qm { width: 20px; height: 20px; min-height: 20px; padding: 0; border-radius: 50%; border: 1px solid var(--c); background: none; color: var(--c); font-weight: 700; font-size: 0.75rem; line-height: 1; }
  .fgtext { grid-column: 1 / -1; margin: 0; line-height: 1.45; }
  .fc { display: grid; gap: 1px; margin: 8px 0 2px; }
  .adv { margin: 4px 0 6px; }
  .recwrap { position: relative; }
  .recwrap.rec { text-align: left; margin: 0; }
  .recwrap.rec :global(.membrane) { outline: 2px solid color-mix(in srgb, var(--good) 55%, transparent); outline-offset: 2px; border-radius: 20px; }
  .recchip { position: absolute; top: -9px; right: 16px; z-index: 1; color: var(--good); border: 1px solid var(--good); border-radius: 999px; padding: 0 7px; background: var(--paper); font-weight: 600; }
  /* fehlende Fremdgene am Knopf hervorheben */
  .short :global(.amt) { border-style: dashed; }
  .actions .btn { flex: 1 1 auto; min-width: 0; }
  .fx { color: var(--good); }
  .block { margin: 0 0 7px; }
  .btn.milestone:not(:disabled) { background: var(--ochre-soft); border-width: 2px; box-shadow: 0 0 0 3px rgba(201, 154, 75, 0.35), 0 2px 0 rgb(var(--shadow-rgb) / 0.25); }
  .arrow { flex: none; width: 40px; height: 40px; min-height: 40px; font-size: 1.5rem; padding: 0; justify-content: center; line-height: 1; }
  .status { margin-top: 8px; line-height: 1.6; display: grid; gap: 2px; }
  .st1 { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .status > div { min-width: 0; }
  .status .pc { display: flex; flex-wrap: wrap; gap: 3px 4px; align-items: center; }
  .flow { white-space: nowrap; overflow: hidden; height: 1.3em; }
  .warn { color: var(--bad); margin-top: 4px; }
  .toggles { display: flex; gap: 16px; margin: 10px 0 8px; flex-wrap: wrap; }
  .toggles label { display: flex; align-items: center; gap: 6px; min-height: 36px; }
  .toggles input { width: 20px; height: 20px; accent-color: var(--sage); }
  .vsl { display: flex; justify-content: space-between; margin-bottom: 3px; }
  .vs { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .vs > div { flex: 1; }
  .vs .mid { text-align: center; }
  .vs .right { text-align: right; }
  .cmp { margin: 5px 0 7px; }
  .big { font-family: var(--serif); font-size: 1.4rem; }
  .gain { color: var(--good); }
  .cr { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
  .cr h3 { margin: 0; }
  .grow { flex: 1; min-width: 0; }
  .actions { display: flex; gap: 8px; align-items: center; }
  .brow { display: flex; align-items: center; gap: 8px; }
  .brow > .btn { flex: 1 1 auto; min-width: 0; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
</style>

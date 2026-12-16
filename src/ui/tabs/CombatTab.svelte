<script lang="ts">
  import { countParts, fmtShare } from '../../core/counts';
  import { GENE } from '../../core/data';
  import { store, jumpTo } from '../game.svelte';
  import { sfx } from '../sound';
  import { TRAITS, TRAIT, TRAIT_BLOCK, CREATURE, COMBAT_ENZ, FREMD, PHAGO, HYDRO_UP, type TraitId, type EnemyKind, ABILITIES, ABILITY, FOE_TYPE, BOSS_BIO, foeSectionOf, matchOf, matchLabel, type AbilityId } from '../../core/data';
  import { quoteCreature, buyCreature, quoteTrait, buyTrait, traitGate, quoteCombatEnz, buyCombatEnz, traitText, startBoss, logCombat, phagoOpen, quotePhago, buyPhago, hydroOpen, quoteHydro, hydroGate, buyHydro, quoteAbility, buyAbility, abilityLock } from '../../core/actions';
  import { creatureStats, creatureStatsFor, squadStrength, waveStrengthFor, waveLoot, waveGenes, waveOf, stageOf, battleForecast, engulfs, phagoNeed, phagoSize, hydroLevel, abilitySlots, abilityBonus, type CreatureStats } from '../../core/tick';
  import { RES } from '../resources';
  import { D, fmt, fmtMass, fmtFactor, type Num } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Amt from '../components/Amt.svelte';
  import BattleArena from '../components/BattleArena.svelte';
  import BulkBar from '../components/BulkBar.svelte';
  import TypeBadge from '../components/TypeBadge.svelte';
  import AbilitySlots from '../components/AbilitySlots.svelte';

  const s = $derived(store.s);
  const r = $derived(s.run);
  const b = $derived(r.battle);
  const w = $derived(waveOf(s, b.wave));
  const cs = $derived(creatureStats(s));
  const q = $derived(quoteCreature(s));
  const status = $derived(
    !s.settings.fighting ? 'Pausiert' :
    r.creatures === 0 ? 'Keine Jägerzellen' :
    b.cooldown > 0 && b.squadHp <= 0 ? `Welle ${b.wave + (b.farm > 0 ? 1 : 0)} verloren. Erholung … ${Math.ceil(b.cooldown)} s` :
    b.cooldown > 0 ? 'Nächste Welle naht …' :
    b.farm > 0 ? `Sammelt Beute auf Welle ${b.wave}` :
    'Kampf läuft',
  );
  // Feste Zeilen unter dem Kampf (Feedback 167): Farm-Hinweis, Boss-Rest und ATP-Warnung bleiben stehen,
  // solange der Zustand gilt, statt bei jeder Erholungspause zu verschwinden und wiederzukommen.
  const farmText = $derived(b.farm > 0 ? `Welle ${b.wave + 1} verloren (${waveOf(s, b.wave + 1).name}). Neuer Versuch in ${b.farm} ${b.farm === 1 ? 'Sieg' : 'Siegen'}, › oben sofort.` : '');
  let kampfEff = $state(1);
  $effect(() => { if (b.active && b.cooldown <= 0) kampfEff = s.live.sinkEff.kampf; else if (!s.settings.fighting || r.creatures === 0) kampfEff = 1; });
  // ---------- Stärke und Vorher/Nachher ----------
  const energy = $derived(Math.max(0.05, s.live.sinkEff.kampf));
  const strength = (c: CreatureStats, n = r.creatures) => squadStrength(s, { ...c, dps: c.dps * energy }, n);
  const ours = $derived(strength(cs));
  const theirs = $derived(waveStrengthFor(s, b.wave));
  const verdict = $derived(
    r.creatures === 0 ? '' :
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
    if (ourS <= 0) return 'Ohne Jägerzellen kein Kampf.';
    const f = bossS / ourS;
    if (f >= 1.15) return `Der Boss ist etwa ${fmtFactor(f).slice(1)}-mal so stark wie dein Schwarm.`;
    if (f > 1 / 1.15) return 'Ungefähr gleich stark: Es wird knapp.';
    return `Dein Schwarm ist etwa ${fmtFactor(1 / f).slice(1)}-mal so stark wie der Boss.`;
  }
  let later = $state(0);

  // ---------- Kampfkraft immer sichtbar, Zuwachs nach jedem Kauf (Feedback 120) ----------
  /** Kampfkraft ohne ATP-Schwankung: ändert sich nur durch Käufe */
  const power = $derived(r.creatures > 0 ? squadStrength(s) : 0);
  const buyKey = $derived(r.creatures + Object.values(r.traits).reduce((a, b) => a + b, 0) + Object.values(r.cEnz ?? {}).reduce((a, b) => a + b, 0) + Object.values(r.abil ?? {}).reduce((a, b) => a + b, 0));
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
  const SIDE: Record<string, Side> = { geissel: 'atk', toxin: 'atk', zellwand: 'def', kapsel: 'def', katalase: 'def', colicin: 'atk', lysozym: 'atk', dispersin: 'atk', amp: 'atk' };
  const target = $derived(b.bossWait || b.wave);
  const fc = $derived(r.creatures > 0 ? battleForecast(s, target, energy) : null);
  function fcAfter(id: string) {
    const traits = id in r.traits ? { ...r.traits, [id]: r.traits[id as TraitId] + 1 } : r.traits;
    const cEnz = id === 'katalase' ? { ...(r.cEnz ?? { katalase: 0 }), katalase: (r.cEnz?.katalase ?? 0) + 1 } : r.cEnz;
    const abil = id in ABILITY ? { ...r.abil, [id]: (r.abil?.[id as AbilityId] ?? 0) + 1 } : r.abil;
    const s2 = { ...s, run: { ...r, traits, cEnz, abil } };
    return battleForecast(s2, target, energy, creatureStatsFor(s2, traits, target));
  }
  const ids = $derived([...TRAITS.map((x) => x.id as string), ...abilitySlots(s).filter((a) => !abilityLock(s, a)), ...(r.enzymeEra ? COMBAT_ENZ.map((x) => x.id as string) : [])]);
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
    const aq = ABILITIES.filter((a) => !abilityLock(s, a.id));
    const cq = [...(r.enzymeEra ? COMBAT_ENZ.map((x) => quoteCombatEnz(s, x.id)) : []), ...aq.filter((a) => a.res === 'enzym').map((a) => quoteAbility(s, a.id))];
    const minOf = (a: { toNumber(): number }[]) => (a.length ? Math.min(...a.map((x) => x.toNumber())) : 0);
    const needFg = minOf(tq.map((q) => q.genes ?? D(0)));
    const needProt = minOf([...tq.map((q) => q.cost), ...aq.filter((a) => a.res === 'protein').map((a) => quoteAbility(s, a.id).cost)]);
    const needEnz = minOf(cq.map((q) => q.cost));
    const out: { res: 'fremdgen' | 'protein' | 'enzym' | 'beutereste' | 'hydrolase'; v: Num; short: boolean }[] = [
      { res: 'fremdgen', v: fg, short: r.creatures > 0 && fg.toNumber() < needFg },
      { res: 'protein', v: r.proteins, short: r.creatures > 0 && r.proteins.toNumber() < needProt },
    ];
    if (r.enzymeEra) out.push({ res: 'enzym', v: r.enzStock ?? D(0), short: r.creatures > 0 && (r.enzStock ?? D(0)).toNumber() < needEnz });
    if (stageOf(s) >= 3 && (r.structures.lysosom?.count ?? 0) > 0) out.push({ res: 'hydrolase', v: r.hydrolases ?? D(0), short: false });
    out.push({ res: 'beutereste', v: r.loot, short: false });
    return out;
  });
  /**
   * Wellenvergleich an der Plakette (Feedback 151): Stärke der aktuellen bzw. wartenden Boss-Welle. Die Farbe kommt
   * aus derselben Rechnung wie der Kampf-Hinweis (battleForecast, Punkt 145), damit sie zum tatsächlichen Ausgang passt.
   */
  const cmp = $derived.by((): { str: number; tone: 'up' | 'close' | 'down' } | null => {
    if (!fc) return null;
    const str = waveStrengthFor(s, target);
    if (stageOf(s) >= 3 && engulfs(s, target)) return { str, tone: 'up' };
    const f = Math.sqrt(fc.hold / Math.max(1e-12, fc.kill));
    return { str, tone: f >= 1.15 ? 'up' : f >= 0.85 ? 'close' : 'down' };
  });
  // ---------- Gegnertypen und Fähigkeiten (Punkt 210) ----------
  const st1 = $derived(stageOf(s) === 1);
  const sect = $derived(foeSectionOf(b.wave));
  /** Nächster Boss ab der aktuellen Welle (Stufe 1, Wellen 5–40) */
  const nextBoss = $derived.by(() => {
    if (!st1) return null;
    const from = b.bossWait || b.wave;
    const n = Object.keys(BOSS_BIO).map(Number).sort((x, y) => x - y).find((k) => k >= from && k <= 40);
    return n ? { n, w: waveOf(s, n), bio: BOSS_BIO[n] ?? '' } : null;
  });
  let typeInfo = $state(false);
  const slotted = $derived(abilitySlots(s));
  /** Schaden-Faktor einer Fähigkeit gegen den aktuellen Gegner bei Stufe lvl */
  const abEff = (id: AbilityId, lvl: number) => 1 + matchOf(id, waveOf(s, target).type) * (abilityBonus(id, lvl) - 1);
  // ---------- Stufe 3: Gegnerprofile, Phagozytose, Hydrolasen ----------
  const s3 = $derived(stageOf(s) >= 3);
  /** Was gegen diesen Gegnertyp hilft (Feedback: Viren brauchen Verteidigung, Mykobakterien Angriff) */
  const KIND: Record<EnemyKind, { label: string; tip: string }> = {
    virus: { label: 'Virus', tip: 'Viele, schnell, kaum Lebenspunkte: Hier zählt Verteidigung. Hilft: RNA-Interferenz, Nukleasen im Endosom.' },
    bakterium: { label: 'Bakterium', tip: 'Ausgeglichen: Angriff und Verteidigung helfen gleich.' },
    myko: { label: 'Mykobakterium', tip: 'Dicke Wachshülle, wenig Schaden: Hier zählt Angriff. Hilft: Lipasen gegen Wachs.' },
    protist: { label: 'Einzeller', tip: 'Ein Eukaryot wie du: groß, stark und ausgeglichen.' },
  };
  const SIZE = ['', 'klein', 'mittel', 'groß'];
  const eat = $derived(s3 && r.creatures > 0 && engulfs(s, b.wave));
  const qp = $derived(quotePhago(s));
  const secs = (x: number) => (Number.isFinite(x) ? `${fmt(x, x < 10 ? 1 : 0)} s` : '–');
</script>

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
      <p class="small muted">{FREMD.info}</p>
      <p class="tiny faint">Schalter „Abbau“ auf der Kachel (auch in den Optionen): An bauen Restriktionsenzyme überzählige Fremdgene ab (Halbwertszeit 1 Minute, auch während du weg bist); daraus werden Nukleotide. Aus wächst der Vorrat unbegrenzt.</p>
    </div>
  {/if}
</div>

<div data-focus="wave"></div>
{#if bw && later !== b.bossWait}
  <!-- Boss-Pause: erst ansehen, dann selbst starten -->
  <Membrane tint="violet" pulse>
    <div class="small muted">Welle {b.bossWait} · Boss wartet</div>
    <h2>{bw.name} <TypeBadge t={bw.type} /></h2>
    {#if BOSS_BIO[b.bossWait] && st1}<p class="small muted">{BOSS_BIO[b.bossWait]}</p>{/if}
    <div class="vs">
      <div><div class="small muted">Dein Schwarm</div><b class="big num">{fmt(ours)}</b></div>
      <div class="right"><div class="small muted">Boss</div><b class="big num">{fmt(bossStr)}</b></div>
    </div>
    <Bar value={ours / (ours + bossStr)} color={ours >= bossStr ? 'var(--sage)' : 'var(--rose)'} height={10} />
    <p class="small"><b>{compare(ours, bossStr)}</b></p>
    {#if b.lastBoss?.wave === b.bossWait}<p class="small muted">Letzter Versuch: Boss noch bei <b class="num">{fmt(b.lastBoss.hp * 100, 0)} %</b> Lebenspunkten.</p>{/if}
    <p class="small faint">Bis du startest, kämpft dein Schwarm weiter auf Welle {b.wave} und sammelt Beute.</p>
    <div class="actions">
      <button class="btn rose" onclick={begin}>Kampf beginnen</button>
      <button class="btn ghost" onclick={() => { later = b.bossWait; logCombat('bossLater', b.bossWait); }}>Später</button>
    </div>
  </Membrane>
{:else if bw}
  <button class="btn ghost bosslater small" onclick={() => (later = 0)}>Boss {bw.name} wartet (Welle {b.bossWait}) ›</button>
{/if}
<Membrane tint="rose" pulse>
  <div class="wavehead">
    <button class="btn ghost arrow" aria-label="Welle zurück" disabled={b.wave <= 1} onclick={() => setWave(-1)}>‹</button>
    <div class="wt">
      <div class="small muted">Welle {b.wave}{w.boss ? ' · Boss' : ''}</div>
      <h2>{w.name} {#if w.type}<button class="tbtn" aria-label="Gegnertyp {FOE_TYPE[w.type].name}: was bedeutet das?" aria-expanded={typeInfo} onclick={() => (typeInfo = !typeInfo)}><TypeBadge t={w.type} /></button>{/if}</h2>
      {#if st1}<div class="tiny muted">Abschnitt {sect.to === Infinity ? `ab ${sect.from}` : sect.from === sect.to ? sect.from : `${sect.from}–${sect.to}`}: {sect.type ? FOE_TYPE[sect.type].name : 'gemischt'}</div>{/if}
      {#if w.kind}<div class="tiny muted">{KIND[w.kind].label} · {SIZE[w.size ?? 3]}</div>{/if}
    </div>
    <button class="btn ghost arrow" aria-label="Welle vor" disabled={b.wave > r.highestWave} onclick={() => setWave(1)}>›</button>
  </div>

  {#if typeInfo && w.type}<p class="small muted typeinfo"><TypeBadge t={w.type} label /> {FOE_TYPE[w.type].info}</p>{/if}
  {#if nextBoss}
    <div class="nboss small"><span class="muted">Nächster Boss, Welle {nextBoss.n}:</span> <b>{nextBoss.w.name}</b> <TypeBadge t={nextBoss.w.type} /><div class="tiny muted">{nextBoss.bio}</div></div>
  {/if}
  <BattleArena />

  <div class="bars">
    <div class="small">Deine Zellen <span class="num faint">{fmt(Math.max(0, b.squadHp))}/{fmt(b.squadMaxHp)}</span></div>
    <Bar value={b.squadMaxHp > 0 ? b.squadHp / b.squadMaxHp : 0} color="var(--sage)" />
    <div class="small">Gegner <span class="num faint">{fmt(Math.max(0, b.enemyHp))}/{fmt(w.hp)}</span></div>
    <Bar value={b.enemyMaxHp > 0 ? b.enemyHp / b.enemyMaxHp : 1} color="var(--rose)" />
  </div>
  {#if b.lastBoss?.wave === b.wave && !b.bossWait}<div class="small muted">Letzter Versuch: Boss noch bei <b class="num">{fmt(b.lastBoss.hp * 100, 0)} %</b> Lebenspunkten.</div>{/if}
  <!-- Status und Beute in getrennten Zeilen (Feedback 167) -->
  <div class="status small"><div class="st1"><b>{status}</b></div>{#if farmText}<div class="faint">{farmText}</div>{/if}<div class="pc">Beute: <Amt res="beutereste" value={fmt(waveLoot(s, b.wave))} /> <Amt res="fremdgen" value={fmt(waveGenes(s, b.wave))} /></div></div>
  {#if w.kind}<div class="small faint">{KIND[w.kind].tip}</div>{/if}
  {#if eat}<div class="small ok">Phagozytose: Dein Schwarm verschlingt diesen Gegner sofort.</div>{/if}
  {#if kampfEff < 1}
    <div class="small warn">Zu wenig ATP für den Kampf: {fmt(kampfEff * 100, 0)} % Schlagkraft</div>
  {/if}

  <div class="toggles">
    <label><input type="checkbox" bind:checked={s.settings.fighting} onchange={() => logCombat('fighting', s.settings.fighting ? 1 : 0)} /> Kämpfen</label>
    <label><input type="checkbox" bind:checked={s.settings.autoAdvance} onchange={() => logCombat('auto', s.settings.autoAdvance ? 1 : 0)} /> Automatisch weiter</label>
  </div>
</Membrane>

{#if r.creatures > 0}
  <Membrane tint={ours >= theirs ? 'sage' : 'rose'}>
    <div class="vs">
      <div><div class="small muted">Dein Schwarm</div><b class="big num">{fmt(ours)}</b></div>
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
      {#if advice}<p class="small adv"><b>{advice.text}</b>{#if target !== b.wave} <span class="muted">(für den wartenden Boss, Welle {target})</span>{/if}</p>{/if}
    {/if}
    <p class="small faint">Stärke = Wurzel aus (Lebenspunkte × Schaden) aller Zellen. Gewonnen ist, wenn deine Zellen länger halten, als sie zum Auflösen brauchen.</p>
  </Membrane>
{/if}

<div class="row-head sticky">
  {#if power > 0}
    <!-- Kampfkraft als Plakette (Feedback 151), darunter der Vergleich mit der aktuellen bzw. wartenden Welle -->
    <div class="plaque num">
      <span class="pl-label tiny">Kampfkraft</span>
      <!-- Zuwachs als Überlagerung über der Beschriftung: ändert weder Breite noch Höhe (Feedback 168) -->
      {#if gain}{#key gain.id}<span class="kgain">{gain.text}</span>{/key}{/if}
      <span class="pl-val">{fmt(power)}</span>
      {#if cmp}<span class="pl-cmp tiny {cmp.tone}">Welle {target}: ~{fmt(cmp.str)}</span>{/if}
    </div>
  {/if}
  <div class="kk">
    <div class="ktop"><h2>{CREATURE.name}n</h2><BuyAmount compact area="fight" /></div>
    <!-- Vorräte als Kapseln in den Ressourcenfarben (Feedback 146, 151): roter Rand, wenn für kein nächstes Upgrade genug da ist -->
    <div class="stocks tiny num">
      {#each stocks as st (st.res)}<span class="sk" class:short={st.short} style:--c={RES[st.res].color} style:--cs={RES[st.res].soft} title={RES[st.res].name + (st.short ? ': reicht für kein nächstes Upgrade' : '') + (st.res === 'fremdgen' && s.live.fremdDecay > 0 ? `: Restriktionsenzyme bauen ab, was über ${fmt(s.live.fremdCap)} liegt` : '')}><Icon id={RES[st.res].icon} size={13} />{fmt(st.v)}</span>{/each}
    </div>
  </div>
</div>
<div data-focus="creature">
<Membrane tint="sage">
  <div class="cr">
    <Icon id="jaeger" size={44} />
    <div class="grow">
      <h3>{r.creatures} × {CREATURE.name}</h3>
      <div class="small muted num">je {fmt(cs.hp)} LP · {fmt(cs.dps)} Schaden/s{cs.taken < 1 ? ` · erlittener Schaden ${fmtFactor(cs.taken)}` : ''} </div>
      <div class="small muted">im Kampf je <Amt res="atp" value="{fmt(CREATURE.atp)}/s" /></div>
      <!-- Feedback 188: zählende Boni auf die Kampfkraft als eigene Zeile (in LP und Schaden enthalten) -->
      {#each countParts(s, 'kampf') as c (c.id)}<div class="small muted num">darin {GENE[c.id].name}: Kampfkraft {fmtShare(c.share)}</div>{/each}
    </div>
  </div>
  <button class="btn green" disabled={!q.ok} onclick={() => buyCreature(s) && sfx('buy')}>+{q.n || 1} · <Amt res="biomasse" value={fmtMass(q.cost)} /></button>
  {#if q.n > 0}
    <div class="small muted delta">Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(cs, r.creatures + q.n))}</b></span></div>
  {/if}
</Membrane>
</div>

<h3 class="h">Merkmale <span class="small muted">(alle entwickelten Merkmale wirken immer)</span></h3>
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
      <Icon id={traitIcon[t.id]} size={36} />
      <div class="grow">
        <h3>{traitText(s, t.id).name} <span class="small muted">· {t.role} · Stufe {lvl}</span></h3>
        <div class="small muted">{traitText(s, t.id).info} {t.id === 'kapsel' ? `Jede Stufe: erlittener Schaden ${fmtFactor(1 / TRAIT[t.id].mult)}.` : `Jede Stufe: ${fmtFactor(TRAIT[t.id].mult)}.`}</div>
      </div>
    </div>
    <div class="small block">
      <div>Meilenstein <span class="num">{inBlock}/{TRAIT_BLOCK.size}</span> · bei Stufe {Math.floor(lvl / TRAIT_BLOCK.size) * TRAIT_BLOCK.size + TRAIT_BLOCK.size}: <b>{fmtFactor(TRAIT_BLOCK.mult)} {t.role}</b></div>
      <Bar value={inBlock / TRAIT_BLOCK.size} color="var(--violet)" height={5} />
    </div>
    <div class="small delta">
      <div>{lvl === 0 ? 'Entwickeln' : 'Nächste Stufe'}: <span class="num">{statOf(t.id, cs)} → <b class="gain">{statOf(t.id, up)}</b></span>
        {#if r.creatures > 0} · Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(up))}</b></span>{/if}
        {#if gainText(t.id)}<span class="faint"> · {gainText(t.id)}</span>{/if}</div>
    </div>
    <div class="actions">
      {#if traitGate(s)}
        <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> <span class="small muted">(oben in diesem Tab) ›</span><span class="pc">danach <Amt res="protein" value={fmt(qt.cost)} /> <Amt res="fremdgen" value={fmt(qt.genes ?? 0)} /></span></button>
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
  </Membrane>
  </div>
{/each}


<h3 class="h" data-focus="abilities">Fähigkeiten <span class="small muted">(nur die {slotted.length === 1 ? 'belegte wirkt' : 'belegten wirken'}, 2 Plätze)</span></h3>
<p class="small muted">Jede Fähigkeit wirkt je nach Gegnertyp: stark ×3, neutral, schwach ×0,5 oder wirkungslos. Der Faktor gilt nur für ihren Bonus, nie für den Grundschaden: Eine schwache Fähigkeit macht dich nie schwächer als ein leerer Platz.</p>
<AbilitySlots />
{#each ABILITIES as a (a.id)}
  {@const lvl = r.abil?.[a.id] ?? 0}
  {@const qa = quoteAbility(s, a.id)}
  {@const lock = abilityLock(s, a.id)}
  {@const ms = (lvl + 1) % TRAIT_BLOCK.size === 0}
  {@const on = slotted.includes(a.id)}
  {@const f = matchOf(a.id, waveOf(s, target).type)}
  <div class="recwrap" class:rec={on && f > 1 && rec(a.id)} data-focus="ability-{a.id}">
  <Membrane tint={on ? 'ochre' : lvl > 0 ? 'violet' : 'paper'} dim={!!lock}>
    {#if on && f > 1 && rec(a.id)}<span class="recchip tiny">Angriff · empfohlen</span>{/if}
    <div class="cr">
      <Icon id={a.res === 'enzym' ? 'enzym' : 'toxin'} size={34} />
      <div class="grow">
        <h3>{a.name} <span class="small muted">· {a.short} · Stufe {lvl}</span></h3>
        <div class="small muted">{a.info}</div>
        <div class="tiny mt">{#if a.strong.length}stark <span class="badges">{#each a.strong as t (t)}<TypeBadge t={t} />{/each}</span>{/if}{#if a.weak.length}&nbsp;· schwach <span class="badges">{#each a.weak as t (t)}<TypeBadge t={t} />{/each}</span>{/if}{#if a.none.length}&nbsp;· wirkungslos <span class="badges">{#each a.none as t (t)}<TypeBadge t={t} />{/each}</span>{/if}</div>
        <div class="tiny muted">{on ? `auf Platz ${slotted.indexOf(a.id) + 1}` : 'nicht belegt: wirkt nicht'} · gegen {waveOf(s, target).name}: <b>{matchLabel(f)}</b>{#if lvl > 0 && f > 0}&nbsp;· Schaden {fmtFactor(abEff(a.id, lvl))}{/if}</div>
      </div>
    </div>
    <div class="actions">
      {#if lock}
        <span class="small"><span class="needtxt">{lock}</span></span>
      {:else if r.creatures <= 0}
        <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> ›<span class="pc">danach <Amt res={a.res} value={fmt(qa.cost)} /></span></button>
      {:else}
        <button class="btn {a.res === 'enzym' ? 'blue' : 'violet'} pbtn" class:milestone={ms} disabled={!qa.ok} onclick={() => { const m = ms; if (buyAbility(s, a.id)) sfx(m ? 'milestone' : 'buy'); }}>
          <span class="pl">{#if ms}★ <b class="fx">Bonus {fmtFactor(a.mult * TRAIT_BLOCK.mult)}</b> (Meilenstein){:else}<b class="fx">Bonus {fmtFactor(a.mult)}</b>{/if}</span>
          <span class="pc"><Amt res={a.res} value={fmt(qa.cost)} /><span class="lvl">Stufe {lvl} → {lvl + 1}</span></span>
        </button>
      {/if}
      {#if on && gainText(a.id)}<div class="tiny faint">{gainText(a.id)}</div>{/if}
    </div>
  </Membrane>
  </div>
{/each}

<h3 class="h">Enzyme im Kampf <span class="small muted">(bezahlt mit Enzymen)</span></h3>
{#if !r.enzymeEra}
  <Membrane dim>
    <p class="small"><span class="needtxt">Braucht die Enzym-Ebene</span> (Gen <i>groEL</i> im Stammbaum) · danach Katalase (Schutz) sowie die Fähigkeiten Lysozym und Dispersin.</p>
  </Membrane>
{:else}
  <BulkBar kinds={['cenz']} />
  {#each COMBAT_ENZ as ce (ce.id)}
    {@const lvl = r.cEnz?.[ce.id] ?? 0}
    {@const q = quoteCombatEnz(s, ce.id)}
    {@const ms = (lvl + 1) % TRAIT_BLOCK.size === 0}
    <div class="recwrap" class:rec={rec(ce.id)}>
    <Membrane tint={lvl > 0 ? 'blue' : 'paper'}>
      {#if rec(ce.id)}<span class="recchip tiny">{SIDE[ce.id] === 'atk' ? 'Angriff' : 'Verteidigung'} · empfohlen</span>{/if}
      <div class="cr">
        <Icon id="enzym" size={34} />
        <div class="grow">
          <h3>{ce.name} <span class="small muted">· {ce.role} · Stufe {lvl}</span></h3>
          <div class="small muted">{ce.info} Alle 10 Stufen {fmtFactor(TRAIT_BLOCK.mult)}.</div>
        </div>
      </div>
      {@const inBlock = lvl % TRAIT_BLOCK.size}
      <!-- Meilenstein-Fortschritt wie bei den Merkmalen (Feedback 103) -->
      <div class="small block">
        <div>Meilenstein <span class="num">{inBlock}/{TRAIT_BLOCK.size}</span> · bei Stufe {Math.floor(lvl / TRAIT_BLOCK.size) * TRAIT_BLOCK.size + TRAIT_BLOCK.size}: <b>{ce.id === 'katalase' ? `erlittener Schaden ${fmtFactor(1 / TRAIT_BLOCK.mult)}` : `${fmtFactor(TRAIT_BLOCK.mult)} Schaden`}</b></div>
        <Bar value={inBlock / TRAIT_BLOCK.size} color="var(--r-enzym)" height={5} />
      </div>
      <div class="actions">
        {#if r.creatures <= 0}
          <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> ›<span class="pc">danach <Amt res="enzym" value={fmt(q.cost)} /></span></button>
        {:else}
          <button class="btn blue pbtn" class:milestone={ms} disabled={!q.ok} onclick={() => { const m = ms; if (buyCombatEnz(s, ce.id)) sfx(m ? 'milestone' : 'buy'); }}>
            <span class="pl">{#if ms}★ {/if}<b class="fx">{ce.id === 'katalase' ? `erlittener Schaden ${fmtFactor(ce.mult)}` : `Schaden ${fmtFactor(ce.mult)}`}</b>{#if ms} (Meilenstein){/if}</span>
            <span class="pc"><Amt res="enzym" value={fmt(q.cost)} /><span class="lvl">Stufe {lvl} → {lvl + 1}</span></span>
          </button>
        {/if}
      </div>
    </Membrane>
    </div>
  {/each}
{/if}

{#if s3}
  <h3 class="h">Phagozytose und Lysosomen</h3>
  <div data-focus="phago">
  <Membrane tint={(r.phago ?? 0) > 0 ? 'sage' : 'paper'} dim={!phagoOpen(s)}>
    <div class="cr">
      <Icon id="eukaryot" size={36} />
      <div class="grow">
        <h3>Phagozytose <span class="small muted">· Stufe {r.phago ?? 0}</span></h3>
        <div class="small muted">Die Jägerzellen umfließen kleine Gegner mit Scheinfüßchen und schließen sie in eine Nahrungsvakuole ein: Der Kampf ist sofort vorbei. Wirkt, wenn dein Schwarm mindestens {fmt(phagoNeed(s, Math.max(1, r.phago ?? 0)) * 100, 0)} % so stark ist wie der Gegner; jede Stufe senkt das um 10 %. Nie gegen Bosse.</div>
        {#if (r.phago ?? 0) > 0}<div class="small">Verschlingt Gegner bis Größe <b>{SIZE[phagoSize(s)]}</b>{phagoSize(s) < 2 ? ' (mittelgroße mit „Große Nahrungsvakuole“)' : ''}.</div>{/if}
      </div>
    </div>
    <div class="actions">
      {#if (s.prestige.genes.arp23 ?? 0) <= 0}
        <button class="btn blocked gate" onclick={() => jumpTo('generation', 'tree')}><span class="need">Braucht das Gen Arp2/3</span> ›</button>
      {:else if r.creatures <= 0}
        <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> ›</button>
      {:else if qp.n === 0 && (r.phago ?? 0) >= PHAGO.max}
        <span class="small ok">✓ voll ausgebaut</span>
      {:else}
        <button class="btn blue pbtn" disabled={!qp.ok} onclick={() => buyPhago(s) && sfx('buy')}>
          <span class="pl"><b class="fx">{(r.phago ?? 0) === 0 ? 'freischalten' : `Schwelle ${fmtFactor(PHAGO.step)}`}</b></span>
          <span class="pc"><Amt res="enzym" value={fmt(qp.cost)} /><span class:short={qp.genes && fg.lt(qp.genes)}><Amt res="fremdgen" value={fmt(qp.genes ?? 0)} /></span><span class="lvl">Stufe {r.phago ?? 0} → {(r.phago ?? 0) + 1}</span></span>
        </button>
      {/if}
    </div>
  </Membrane>
  </div>
  {#each HYDRO_UP as h (h.id)}
    {@const lvl = hydroLevel(s, h.id)}
    {@const qh = quoteHydro(s, h.id)}
    {@const gate = hydroGate(s, h.id)}
    <Membrane tint={lvl > 0 ? 'violet' : 'paper'} dim={!hydroOpen(s) || !!gate}>
      <div class="cr">
        <Icon id="hydrolase" size={34} />
        <div class="grow">
          <h3>{h.name} <span class="small muted">· Stufe {lvl}{h.max > 1 ? `/${h.max}` : ''}</span></h3>
          <div class="small muted">{h.info}</div>
        </div>
      </div>
      <div class="actions">
        {#if (r.structures.lysosom?.count ?? 0) <= 0}
          <button class="btn blocked gate" onclick={() => jumpTo('zelle', 'struct-lysosom')}><span class="need">Braucht Lysosomen</span> (Gen V-ATPase) ›<span class="pc">danach <Amt res="hydrolase" value={fmt(qh.cost)} /></span></button>
        {:else if r.creatures <= 0}
          <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> ›</button>
        {:else if gate}
          <button class="btn blocked" disabled><span class="need">Braucht {gate}</span><span class="pc">danach <Amt res="hydrolase" value={fmt(qh.cost)} /></span></button>
        {:else if lvl >= h.max}
          <span class="small ok">✓ voll ausgebaut</span>
        {:else}
          <button class="btn violet pbtn" disabled={!qh.ok} onclick={() => buyHydro(s, h.id) && sfx('buy')}>
            <span class="pl"><b class="fx">{h.max === 1 ? 'entwickeln' : h.id === 'wachs' ? `LP der Mykobakterien ${fmtFactor(h.mult)}` : `Schaden durch Viren ${fmtFactor(h.mult)}`}</b></span>
            <span class="pc"><Amt res="hydrolase" value={fmt(qh.cost)} />{#if h.max > 1}<span class="lvl">Stufe {lvl} → {lvl + 1}</span>{/if}</span>
          </button>
        {/if}
      </div>
    </Membrane>
  {/each}
{/if}

<style>
  .ok { color: var(--good); font-weight: 600; }
  .needtxt { color: var(--r-atp-low); font-weight: 700; }
  .bosslater { width: 100%; margin: 0 0 8px; }
  .kk { display: grid; gap: 3px; min-width: 0; flex: 1; }
  .kk h2 { margin: 0; line-height: 1.1; font-size: 1.15rem; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ktop { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-width: 0; }
  .ktop :global(.compact) { flex: none; }
  /* feste Breite (Feedback 168): die Kapseln daneben behalten ihr Raster */
  .plaque { position: relative; width: 5.9em; min-width: 5.9em; box-sizing: border-box; overflow: hidden; display: grid; justify-items: start; align-content: center; padding: 3px 7px 4px; border: 1.5px solid var(--sage); background: var(--sage-soft); border-radius: 12px 15px 11px 14px / 14px 11px 15px 12px; line-height: 1.1; flex: none; }
  .pl-label { color: var(--ink-2); text-transform: uppercase; letter-spacing: 0.06em; font-size: 0.62rem; font-weight: 600; }
  .pl-val { font-family: var(--serif); font-size: 1.3rem; color: var(--ink); white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .abbau { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
  .sw { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; min-width: 44px; margin: -4px 0 -6px -4px; padding: 4px; background: none; border: 0; color: var(--ink); font: inherit; cursor: pointer; }
  .sw .track { position: relative; width: 34px; height: 20px; border-radius: 10px; background: var(--paper-3); box-shadow: inset 0 0 0 1px var(--ink-3); transition: background 0.15s; flex: none; }
  .sw .knob { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: var(--ink); transition: transform 0.15s; }
  .sw.on .track { background: var(--sage); box-shadow: none; }
  .sw.on .knob { background: var(--paper); }
  .sw.on .knob { transform: translateX(14px); }
  .sw .tiny { font-weight: 600; white-space: nowrap; }
  .decay { color: var(--warn); font-weight: 600; white-space: nowrap; }
  .flow { margin-top: 2px; line-height: 1.3; }
  .nucgain { color: var(--r-nukleotid); font-weight: 600; white-space: nowrap; display: inline-flex; align-items: center; gap: 2px; vertical-align: middle; }
  .pl-cmp { font-weight: 600; white-space: nowrap; font-size: 0.64rem; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .pl-cmp.up { color: var(--good); }
  .pl-cmp.close { color: var(--warn); }
  .pl-cmp.down { color: var(--bad); }
  /* immer dasselbe 2er-Raster (Feedback 167, 168): unabhängig von Plakette, Breite und Zahlenlänge */
  .stocks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 4px; }
  .sk { display: flex; min-width: 0; overflow: hidden; align-items: center; gap: 2px; white-space: nowrap; color: var(--ink); background: var(--cs); border: 1.3px solid var(--c); border-radius: 8px 10px 8px 11px / 10px 8px 11px 8px; padding: 0 5px 0 3px; line-height: 1.4; }
  .sk.short { border-color: var(--bad); border-style: dashed; color: var(--bad); font-weight: 700; }
  .kgain { position: absolute; top: 3px; left: 7px; right: 4px; font-size: 0.7rem; background: var(--sage-soft); line-height: 1.1; white-space: nowrap; color: var(--good); font-weight: 700; animation: kgain 2.2s ease-out forwards; }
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
  .recwrap.rec :global(.membrane) { outline: 2px solid color-mix(in srgb, var(--good) 55%, transparent); outline-offset: 2px; border-radius: 20px; }
  .recchip { position: absolute; top: -9px; right: 16px; z-index: 1; color: var(--good); border: 1px solid var(--good); border-radius: 999px; padding: 0 7px; background: var(--paper); font-weight: 600; }
  /* fehlende Fremdgene am Knopf hervorheben */
  .short :global(.amt) { border-style: dashed; }
  .actions .btn { min-width: 15em; }
  .fx { color: var(--good); }
  .wavehead { display: flex; align-items: center; gap: 8px; }
  .block { margin: 0 0 8px; display: grid; gap: 3px; }
  .btn.milestone:not(:disabled) { background: var(--ochre-soft); border-width: 2px; box-shadow: 0 0 0 3px rgba(201, 154, 75, 0.35), 0 2px 0 rgb(var(--shadow-rgb) / 0.25); }
  .wt { flex: 1; text-align: center; }
  .arrow { width: 44px; height: 44px; min-height: 44px; font-size: 1.5rem; padding: 0; display: grid; place-items: center; line-height: 1; }
  .bars { display: grid; gap: 4px; }
  .status { margin-top: 8px; line-height: 1.6; display: grid; gap: 2px; }
  .st1 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .flow { white-space: nowrap; overflow: hidden; height: 1.3em; }
  .warn { color: var(--bad); margin-top: 4px; }
  .toggles { display: flex; gap: 16px; margin: 10px 0 8px; flex-wrap: wrap; }
  .toggles label { display: flex; align-items: center; gap: 6px; min-height: 36px; }
  .toggles input { width: 20px; height: 20px; accent-color: var(--sage); }
  .vs { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .vs > div { flex: 1; }
  .vs .mid { text-align: center; }
  .vs .right { text-align: right; }
  .big { font-family: var(--serif); font-size: 1.4rem; }
  .delta { margin: 0 0 10px; display: grid; gap: 2px; }
  /* Feste Höhe beim schnellen Kaufen (Feedback 158): Vorschau einzeilig, Knopf mit fester Mindestbreite */
  .delta > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gain { color: var(--good); }
  .row-head { display: flex; justify-content: space-between; align-items: center; margin: 16px 2px 10px; }
  /* ×1/×10/Max bleibt beim Scrollen sichtbar (Feedback 112) */
  .row-head.sticky { position: sticky; top: -12px; z-index: 3; margin: 16px -16px 10px; padding: 6px 14px; gap: 10px; align-items: stretch; background: var(--paper); border-bottom: 1px solid var(--line-soft); }
  .h { margin: 16px 2px 10px; }
  .cr { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
  .nboss { margin: 4px 0 6px; padding: 6px 10px; border-radius: 14px; background: color-mix(in srgb, var(--violet) 8%, transparent); }
  .typeinfo { margin: 4px 0; }
  .tbtn { background: none; border: 0; padding: 0; min-height: 0; cursor: pointer; vertical-align: middle; }
  .badges { display: inline-flex; gap: 3px; }
  .mt { margin-top: 3px; }
</style>

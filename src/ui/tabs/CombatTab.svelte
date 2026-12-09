<script lang="ts">
  import { store, jumpTo } from '../game.svelte';
  import { sfx } from '../sound';
  import { TRAITS, TRAIT, TRAIT_BLOCK, CREATURE, COMBAT_ENZ, FREMD, type TraitId } from '../../core/data';
  import { quoteCreature, buyCreature, quoteTrait, buyTrait, traitGate, quoteCombatEnz, buyCombatEnz, traitText, startBoss, logCombat } from '../../core/actions';
  import { creatureStats, creatureStatsFor, squadStrength, waveStrength, waveLoot, waveGenes, waveOf, stageOf, battleForecast, type CreatureStats } from '../../core/tick';
  import { RES } from '../resources';
  import { D, fmt, fmtMass, fmtFactor, type Num } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Amt from '../components/Amt.svelte';
  import BattleArena from '../components/BattleArena.svelte';
  import BulkBar from '../components/BulkBar.svelte';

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
    b.farm > 0 ? `Welle ${b.wave + 1} verloren (${waveOf(s, b.wave + 1).name}). Sammelt auf Welle ${b.wave} Beute, neuer Versuch in ${b.farm} ${b.farm === 1 ? 'Sieg' : 'Siegen'}.` :
    'Kampf läuft',
  );
  // ---------- Stärke und Vorher/Nachher ----------
  const energy = $derived(Math.max(0.05, s.live.sinkEff.kampf));
  const strength = (c: CreatureStats, n = r.creatures) => squadStrength(s, { ...c, dps: c.dps * energy }, n);
  const ours = $derived(strength(cs));
  const theirs = $derived(waveStrength(b.wave, stageOf(s)));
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
  const bossStr = $derived(b.bossWait ? waveStrength(b.bossWait, stageOf(s)) : 0);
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
  const buyKey = $derived(r.creatures + Object.values(r.traits).reduce((a, b) => a + b, 0) + Object.values(r.cEnz ?? {}).reduce((a, b) => a + b, 0));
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
  const fc = $derived(r.creatures > 0 ? battleForecast(s, target, energy) : null);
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
    const needFg = minOf([...tq, ...cq].map((q) => q.genes ?? D(0)));
    const needProt = minOf(tq.map((q) => q.cost));
    const needEnz = minOf(cq.map((q) => q.cost));
    const out: { res: 'fremdgen' | 'protein' | 'enzym' | 'beutereste'; v: Num; short: boolean }[] = [
      { res: 'fremdgen', v: fg, short: r.creatures > 0 && fg.toNumber() < needFg },
      { res: 'protein', v: r.proteins, short: r.creatures > 0 && r.proteins.toNumber() < needProt },
    ];
    if (r.enzymeEra) out.push({ res: 'enzym', v: r.enzStock ?? D(0), short: r.creatures > 0 && (r.enzStock ?? D(0)).toNumber() < needEnz });
    out.push({ res: 'beutereste', v: r.loot, short: false });
    return out;
  });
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
      <div class="tiny faint sub">für Merkmale, Kampf-Enzyme</div></div>
  </div>
  {#if fgInfo}<p class="small muted fgtext">{FREMD.info}</p>{/if}
</div>

<div data-focus="wave"></div>
{#if bw && later !== b.bossWait}
  <!-- Boss-Pause: erst ansehen, dann selbst starten -->
  <Membrane tint="violet" pulse>
    <div class="small muted">Welle {b.bossWait} · Boss wartet</div>
    <h2>{bw.name}</h2>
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
      <h2>{w.name}</h2>
    </div>
    <button class="btn ghost arrow" aria-label="Welle vor" disabled={b.wave > r.highestWave} onclick={() => setWave(1)}>›</button>
  </div>

  <BattleArena />

  <div class="bars">
    <div class="small">Deine Zellen <span class="num faint">{fmt(Math.max(0, b.squadHp))}/{fmt(b.squadMaxHp)}</span></div>
    <Bar value={b.squadMaxHp > 0 ? b.squadHp / b.squadMaxHp : 0} color="var(--sage)" />
    <div class="small">Gegner <span class="num faint">{fmt(Math.max(0, b.enemyHp))}/{fmt(w.hp)}</span></div>
    <Bar value={b.enemyMaxHp > 0 ? b.enemyHp / b.enemyMaxHp : 1} color="var(--rose)" />
  </div>
  {#if b.lastBoss?.wave === b.wave && !b.bossWait && b.cooldown > 0 && b.squadHp <= 0}<div class="small muted">Boss noch bei <b class="num">{fmt(b.lastBoss.hp * 100, 0)} %</b> Lebenspunkten.</div>{/if}
  <div class="status small"><b>{status}</b>{#if b.farm > 0}<div class="faint">› oben für einen sofortigen Versuch</div>{/if} Beute: <Amt res="beutereste" value={fmt(waveLoot(s, b.wave))} /> <Amt res="fremdgen" value={fmt(waveGenes(s, b.wave))} /></div>
  {#if s.live.sinkEff.kampf < 1 && b.active && b.cooldown <= 0}
    <div class="small warn">Zu wenig ATP für den Kampf: {fmt(s.live.sinkEff.kampf * 100, 0)} % Schlagkraft</div>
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
        <span>Gegner aufgelöst nach <b>{secs(fc.kill)}</b></span>
        <span>Deine Zellen halten <b>{secs(fc.hold)}</b></span>
      </div>
      {#if advice}<p class="small adv"><b>{advice.text}</b>{#if target !== b.wave} <span class="muted">(für den wartenden Boss, Welle {target})</span>{/if}</p>{/if}
    {/if}
    <p class="small faint">Stärke = Wurzel aus (Lebenspunkte × Schaden) aller Zellen. Gewonnen ist, wenn deine Zellen länger halten, als sie zum Auflösen brauchen.</p>
  </Membrane>
{/if}

<div class="row-head sticky">
  <div class="kk">
    <div class="kline"><h2>{CREATURE.name}n</h2>
    {#if power > 0}<span class="small num kpow">Kampfkraft <b>{fmt(power)}</b>{#if gain}{#key gain.id}<span class="kgain">{gain.text}</span>{/key}{/if}</span>{/if}</div>
    <!-- Vorräte fest sichtbar (Feedback 146): rot, wenn für kein nächstes Upgrade genug da ist -->
    <div class="stocks tiny num">
      {#each stocks as st (st.res)}<span class="sk" class:short={st.short} title={RES[st.res].name}><Icon id={RES[st.res].icon} size={14} />{fmt(st.v)}</span>{/each}
    </div>
  </div>
  <BuyAmount />
</div>
<div data-focus="creature">
<Membrane tint="sage">
  <div class="cr">
    <Icon id="jaeger" size={44} />
    <div class="grow">
      <h3>{r.creatures} × {CREATURE.name}</h3>
      <div class="small muted num">je {fmt(cs.hp)} LP · {fmt(cs.dps)} Schaden/s{cs.taken < 1 ? ` · erlittener Schaden ${fmtFactor(cs.taken)}` : ''} </div>
      <div class="small muted">im Kampf je <Amt res="atp" value="{fmt(CREATURE.atp)}/s" /></div>
    </div>
  </div>
  <button class="btn green" disabled={!q.ok} onclick={() => buyCreature(s) && sfx('buy')}>+{q.n || 1} · <Amt res="biomasse" value={fmtMass(q.cost)} /></button>
  {#if q.n > 0}
    <div class="small muted delta">Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(cs, r.creatures + q.n))}</b></span></div>
  {/if}
</Membrane>
</div>

<h3 class="h">Merkmale <span class="small muted">(alle entwickelten Merkmale wirken immer)</span></h3>
<BulkBar kinds={['trait', 'cenz']} />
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
        <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> <span class="small muted">(oben in diesem Tab) ›</span> · danach <Amt res="protein" value={fmt(qt.cost)} /> <Amt res="fremdgen" value={fmt(qt.genes ?? 0)} /></button>
      {:else}
      <button class="btn violet" class:milestone={nextIsMilestone} disabled={!qt.ok} onclick={() => {
        // Meilenstein vor dem Kauf merken: danach bezieht sich nextIsMilestone schon auf die übernächste Stufe (Feedback 71)
        const ms = nextIsMilestone;
        if (buyTrait(s, t.id)) sfx(ms ? 'milestone' : 'buy');
      }}>
        {#if nextIsMilestone}★ <b class="fx">{fmtFactor(t.mult * TRAIT_BLOCK.mult)}</b> {t.role} (Meilenstein){:else}<b class="fx">{fmtFactor(t.mult)}</b> {t.role}{/if} · <Amt res="protein" value={fmt(qt.cost)} /> <span class:short={qt.genes && fg.lt(qt.genes)}><Amt res="fremdgen" value={fmt(qt.genes ?? 0)} /></span>
        <span class="lvl">Stufe {lvl} → {lvl + 1}</span>
      </button>
      {/if}
    </div>
  </Membrane>
  </div>
{/each}


<h3 class="h">Enzyme im Kampf <span class="small muted">(bezahlt mit Enzymen)</span></h3>
{#if !r.enzymeEra}
  <Membrane dim>
    <p class="small"><span class="needtxt">Braucht die Enzym-Ebene</span> (Gen <i>groEL</i> im Stammbaum) · danach Lysozym und Katalase.</p>
  </Membrane>
{:else}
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
          <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> › · danach <Amt res="enzym" value={fmt(q.cost)} /> <Amt res="fremdgen" value={fmt(q.genes ?? 0)} /></button>
        {:else}
          <button class="btn blue" class:milestone={ms} disabled={!q.ok} onclick={() => { const m = ms; if (buyCombatEnz(s, ce.id)) sfx(m ? 'milestone' : 'buy'); }}>
            {#if ms}★ {/if}<b class="fx">{ce.id === 'katalase' ? `erlittener Schaden ${fmtFactor(ce.mult)}` : `Schaden ${fmtFactor(ce.mult)}`}</b>{#if ms} (Meilenstein){/if} · <Amt res="enzym" value={fmt(q.cost)} /> <span class:short={q.genes && fg.lt(q.genes)}><Amt res="fremdgen" value={fmt(q.genes ?? 0)} /></span>
            <span class="lvl">Stufe {lvl} → {lvl + 1}</span>
          </button>
        {/if}
      </div>
    </Membrane>
    </div>
  {/each}
{/if}

<style>
  .needtxt { color: var(--r-atp-low); font-weight: 700; }
  .bosslater { width: 100%; margin: 0 0 8px; }
  .kk { display: grid; gap: 1px; min-width: 0; }
  .kline { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .kline h2 { margin: 0; }
  .stocks { display: flex; gap: 10px; flex-wrap: wrap; color: var(--ink-2); }
  .sk { display: inline-flex; align-items: center; gap: 2px; white-space: nowrap; }
  .sk.short { color: var(--bad); font-weight: 700; }
  .kpow { color: var(--ink-2); }
  .kpow b { color: var(--ink); }
  .kgain { margin-left: 6px; color: var(--good); font-weight: 700; animation: kgain 2.2s ease-out forwards; }
  @keyframes kgain { 0% { opacity: 0; } 10% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; } }
  .tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 0 0 10px; }
  .tile { display: flex; align-items: center; gap: 8px; padding: 6px 10px; min-width: 0; border: 1.5px solid var(--c); background: var(--cs); border-radius: 16px 19px 15px 18px / 18px 15px 19px 16px; }
  .tv { font-size: 1.35rem; color: var(--c); font-family: var(--serif); line-height: 1.1; }
  .tl { font-weight: 600; color: var(--ink); display: flex; align-items: center; gap: 4px; }
  .sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile > div { min-width: 0; }
  .qm { width: 20px; height: 20px; min-height: 20px; padding: 0; border-radius: 50%; border: 1px solid var(--c); background: none; color: var(--c); font-weight: 700; font-size: 0.75rem; line-height: 1; }
  .fgtext { grid-column: 1 / -1; margin: 0; line-height: 1.45; }
  .fc { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin: 8px 0 2px; }
  .adv { margin: 4px 0 6px; }
  .recwrap { position: relative; }
  .recwrap.rec :global(.membrane) { outline: 2px solid color-mix(in srgb, var(--good) 55%, transparent); outline-offset: 2px; border-radius: 20px; }
  .recchip { position: absolute; top: -9px; right: 16px; z-index: 1; color: var(--good); border: 1px solid var(--good); border-radius: 999px; padding: 0 7px; background: var(--paper); font-weight: 600; }
  /* fehlende Fremdgene am Knopf hervorheben */
  .short :global(.amt) { border-style: dashed; }
  .actions .btn { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .fx { color: var(--good); }
  .lvl { font-size: 0.72rem; font-weight: 500; opacity: 0.75; flex-basis: 100%; text-align: left; }
  .wavehead { display: flex; align-items: center; gap: 8px; }
  .block { margin: 0 0 8px; display: grid; gap: 3px; }
  .btn.milestone:not(:disabled) { background: var(--ochre-soft); border-width: 2px; box-shadow: 0 0 0 3px rgba(201, 154, 75, 0.35), 0 2px 0 rgb(var(--shadow-rgb) / 0.25); }
  .wt { flex: 1; text-align: center; }
  .arrow { width: 44px; height: 44px; min-height: 44px; font-size: 1.5rem; padding: 0; display: grid; place-items: center; line-height: 1; }
  .bars { display: grid; gap: 4px; }
  .status { margin-top: 8px; line-height: 1.9; }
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
  .gain { color: var(--good); }
  .row-head { display: flex; justify-content: space-between; align-items: center; margin: 16px 2px 10px; }
  /* ×1/×10/Max bleibt beim Scrollen sichtbar (Feedback 112) */
  .row-head.sticky { position: sticky; top: -12px; z-index: 3; margin: 16px -16px 10px; padding: 8px 18px; background: var(--paper); border-bottom: 1px solid var(--line-soft); }
  .h { margin: 16px 2px 10px; }
  .cr { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
</style>

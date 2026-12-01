<script lang="ts">
  import { store, jumpTo } from '../game.svelte';
  import { sfx } from '../sound';
  import { TRAITS, TRAIT, TRAIT_BLOCK, CREATURE, COMBAT_ENZ, wave, type TraitId } from '../../core/data';
  import { quoteCreature, buyCreature, quoteTrait, buyTrait, traitGate, quoteCombatEnz, buyCombatEnz } from '../../core/actions';
  import { creatureStats, creatureStatsFor, squadStrength, waveStrength, waveLoot, waveBiomass, type CreatureStats } from '../../core/tick';
  import { fmt, fmtMass } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';
  import Amt from '../components/Amt.svelte';

  const s = $derived(store.s);
  const r = $derived(s.run);
  const b = $derived(r.battle);
  const w = $derived(wave(b.wave));
  const cs = $derived(creatureStats(s));
  const q = $derived(quoteCreature(s));
  const status = $derived(
    !s.settings.fighting ? 'Pausiert' :
    r.creatures === 0 ? 'Keine Jägerzellen' :
    b.cooldown > 0 && b.squadHp <= 0 ? `Welle ${b.wave + (b.farm > 0 ? 1 : 0)} verloren. Erholung … ${Math.ceil(b.cooldown)} s` :
    b.cooldown > 0 ? 'Nächste Welle naht …' :
    b.farm > 0 ? `Welle ${b.wave + 1} verloren (${wave(b.wave + 1).name}). Sammelt auf Welle ${b.wave} Beute, neuer Versuch in ${b.farm} ${b.farm === 1 ? 'Sieg' : 'Siegen'}.` :
    'Kampf läuft',
  );
  // ---------- Stärke und Vorher/Nachher ----------
  const energy = $derived(Math.max(0.05, s.live.sinkEff.kampf));
  const strength = (c: CreatureStats, n = r.creatures) => squadStrength(s, { ...c, dps: c.dps * energy }, n);
  const ours = $derived(strength(cs));
  const theirs = $derived(waveStrength(b.wave));
  const verdict = $derived(
    r.creatures === 0 ? '' :
    ours >= theirs * 1.15 ? 'Sieg sicher' :
    ours >= theirs ? 'Knapp: Sieg wahrscheinlich' :
    ours >= theirs * 0.85 ? 'Knapp: eher Niederlage' : 'Zu schwach für diese Welle',
  );

  /** Der Wert, den ein Merkmal verändert, formatiert. */
  function statOf(t: TraitId, c: CreatureStats): string {
    if (t === 'zellwand') return `${fmt(c.hp)} LP`;
    if (t === 'kapsel') return `${fmt((1 - c.taken) * 100, 0)} % Schutz`;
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
    }
  }
</script>

<div data-focus="wave"></div>
<Membrane tint="rose" pulse>
  <div class="wavehead">
    <button class="btn ghost arrow" aria-label="Welle zurück" disabled={b.wave <= 1} onclick={() => setWave(-1)}>‹</button>
    <div class="wt">
      <div class="small muted">Welle {b.wave}{w.boss ? ' · Boss' : ''}</div>
      <h2>{w.name}</h2>
    </div>
    <button class="btn ghost arrow" aria-label="Welle vor" disabled={b.wave > r.highestWave} onclick={() => setWave(1)}>›</button>
  </div>

  <svg viewBox="0 0 300 90" class="arena" aria-hidden="true">
    {#each Array(Math.min(8, r.creatures)) as _, i}
      <g class="me" style:animation-delay="{i * -0.4}s" opacity={b.squadMaxHp > 0 && i / Math.min(8, r.creatures) < b.squadHp / b.squadMaxHp ? 1 : 0.2}>
        <ellipse cx={22 + (i % 4) * 30} cy={25 + Math.floor(i / 4) * 36} rx="12" ry="7" fill="var(--sage-soft)" stroke="var(--ink)" stroke-width="1.2" />
        <path d="M{34 + (i % 4) * 30} {25 + Math.floor(i / 4) * 36} q4 -4 8 0 t8 0" stroke="var(--ink)" fill="none" stroke-width="1" />
      </g>
    {/each}
    {#if b.enemyMaxHp > 0 && b.enemyHp > 0}
      {#each Array(w.boss ? 1 : 5) as _, i}
        <circle
          class="foe"
          style:animation-delay="{i * -0.5}s"
          cx={w.boss ? 245 : 200 + (i % 3) * 30}
          cy={w.boss ? 45 : 25 + Math.floor(i / 3) * 40 + (i % 2) * 6}
          r={w.boss ? 30 : 11}
          fill="var(--rose-soft)"
          stroke="var(--ink)"
          stroke-width="1.2"
          opacity={i / 5 < b.enemyHp / b.enemyMaxHp || w.boss ? 1 : 0.2}
        />
      {/each}
    {/if}
  </svg>

  <div class="bars">
    <div class="small">Deine Zellen <span class="num faint">{fmt(Math.max(0, b.squadHp))}/{fmt(b.squadMaxHp)}</span></div>
    <Bar value={b.squadMaxHp > 0 ? b.squadHp / b.squadMaxHp : 0} color="var(--sage)" />
    <div class="small">Gegner <span class="num faint">{fmt(Math.max(0, b.enemyHp))}/{fmt(w.hp)}</span></div>
    <Bar value={b.enemyMaxHp > 0 ? b.enemyHp / b.enemyMaxHp : 1} color="var(--rose)" />
  </div>
  <div class="status small"><b>{status}</b>{#if b.farm > 0}<div class="faint">› oben für einen sofortigen Versuch</div>{/if} Beute: <Amt res="beutereste" value={fmt(waveLoot(s, b.wave))} /> <Amt res="biomasse" value={fmtMass(waveBiomass(s, b.wave))} /></div>
  {#if s.live.sinkEff.kampf < 1 && b.active && b.cooldown <= 0}
    <div class="small warn">Zu wenig ATP für den Kampf: {fmt(s.live.sinkEff.kampf * 100, 0)} % Schlagkraft</div>
  {/if}

  <div class="toggles">
    <label><input type="checkbox" bind:checked={s.settings.fighting} /> Kämpfen</label>
    <label><input type="checkbox" bind:checked={s.settings.autoAdvance} /> Automatisch weiter</label>
  </div>
</Membrane>
<div class="stock small"><Amt res="beutereste" value={fmt(r.loot)} strong /> Beutereste{#if s.live.lootDigest > 0}<span class="muted num">&nbsp;· −{fmt(s.live.lootDigest)}/s verdaut</span>{:else}<span class="muted">&nbsp;· werden mit Proteasen/Nukleasen verdaut</span>{/if}</div>

{#if r.creatures > 0}
  <Membrane tint={ours >= theirs ? 'sage' : 'rose'}>
    <div class="vs">
      <div><div class="small muted">Dein Schwarm</div><b class="big num">{fmt(ours)}</b></div>
      <div class="mid small"><b>{verdict}</b></div>
      <div class="right"><div class="small muted">Welle {b.wave}</div><b class="big num">{fmt(theirs)}</b></div>
    </div>
    <Bar value={ours / (ours + theirs)} color={ours >= theirs ? 'var(--sage)' : 'var(--rose)'} height={10} />
    <p class="small faint">Stärke = Wurzel aus (Lebenspunkte × Schaden) aller Zellen. Wer die höhere Stärke hat, gewinnt meistens.</p>
  </Membrane>
{/if}

<div class="row-head">
  <h2>{CREATURE.name}n</h2>
  <BuyAmount />
</div>
<div data-focus="creature">
<Membrane tint="sage">
  <div class="cr">
    <Icon id="jaeger" size={44} />
    <div class="grow">
      <h3>{r.creatures} × {CREATURE.name}</h3>
      <div class="small muted num">je {fmt(cs.hp)} LP · {fmt(cs.dps)} Schaden/s{cs.taken < 1 ? ` · ${fmt((1 - cs.taken) * 100, 0)} % Schutz` : ''} </div>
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
{#each TRAITS as t (t.id)}
  {@const lvl = r.traits[t.id]}
  {@const qt = quoteTrait(s, t.id)}
  {@const up = afterUpgrade(t.id)}
  {@const inBlock = lvl % TRAIT_BLOCK.size}
  {@const nextIsMilestone = (lvl + 1) % TRAIT_BLOCK.size === 0}
  <div data-focus="trait-{t.id}">
  <Membrane tint={lvl > 0 ? 'violet' : 'paper'}>
    <div class="cr">
      <Icon id={traitIcon[t.id]} size={36} />
      <div class="grow">
        <h3>{t.name} <span class="small muted">· {t.role} · Stufe {lvl}</span></h3>
        <div class="small muted">{t.info} {t.id === 'kapsel' ? `Jede Stufe: Schaden ÷ ${fmt(TRAIT[t.id].mult)}.` : `Jede Stufe: ×${fmt(TRAIT[t.id].mult)}.`}</div>
      </div>
    </div>
    <div class="small block">
      <div>Meilenstein <span class="num">{inBlock}/{TRAIT_BLOCK.size}</span> · bei Stufe {Math.floor(lvl / TRAIT_BLOCK.size) * TRAIT_BLOCK.size + TRAIT_BLOCK.size}: <b>×{fmt(TRAIT_BLOCK.mult)} {t.role}</b></div>
      <Bar value={inBlock / TRAIT_BLOCK.size} color="var(--violet)" height={5} />
    </div>
    <div class="small delta">
      <div>{lvl === 0 ? 'Entwickeln' : 'Nächste Stufe'}: <span class="num">{statOf(t.id, cs)} → <b class="gain">{statOf(t.id, up)}</b></span>
        {#if r.creatures > 0} · Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(up))}</b></span>{/if}</div>
    </div>
    <div class="actions">
      {#if traitGate(s)}
        <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> <span class="small muted">(oben in diesem Tab) ›</span> · danach <Amt res="protein" value={fmt(qt.cost)} /></button>
      {:else}
      <button class="btn violet" class:milestone={nextIsMilestone} disabled={!qt.ok} onclick={() => {
        // Meilenstein vor dem Kauf merken: danach bezieht sich nextIsMilestone schon auf die übernächste Stufe (Feedback 71)
        const ms = nextIsMilestone;
        if (buyTrait(s, t.id)) sfx(ms ? 'milestone' : 'buy');
      }}>
        {#if nextIsMilestone}★ <b class="fx">×{fmt(t.mult * TRAIT_BLOCK.mult)}</b> {t.role} (Meilenstein){:else}<b class="fx">×{fmt(t.mult)}</b> {t.role}{/if} · <Amt res="protein" value={fmt(qt.cost)} />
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
    <Membrane tint={lvl > 0 ? 'blue' : 'paper'}>
      <div class="cr">
        <Icon id="enzym" size={34} />
        <div class="grow">
          <h3>{ce.name} <span class="small muted">· {ce.role} · Stufe {lvl}</span></h3>
          <div class="small muted">{ce.info} Alle 10 Stufen ×{fmt(TRAIT_BLOCK.mult)}.</div>
        </div>
      </div>
      <div class="actions">
        {#if r.creatures <= 0}
          <button class="btn blocked gate" onclick={() => jumpTo('kampf', 'creature')}><span class="need">Braucht die erste Jägerzelle</span> › · danach <Amt res="enzym" value={fmt(q.cost)} /></button>
        {:else}
          <button class="btn blue" disabled={!q.ok} onclick={() => { const m = ms; if (buyCombatEnz(s, ce.id)) sfx(m ? 'milestone' : 'buy'); }}>
            {#if ms}★ {/if}<b class="fx">{ce.id === 'katalase' ? `−${fmt((1 - ce.mult) * 100, 0)} % erlittener Schaden` : `×${fmt(ce.mult)} Schaden`}</b>{#if ms} (Meilenstein){/if} · <Amt res="enzym" value={fmt(q.cost)} />
            <span class="lvl">Stufe {lvl} → {lvl + 1}</span>
          </button>
        {/if}
      </div>
    </Membrane>
  {/each}
{/if}

<style>
  .needtxt { color: var(--r-atp-low); font-weight: 700; }
  .stock { margin: 8px 4px 0; }
  .actions .btn { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .fx { color: var(--good); }
  .lvl { font-size: 0.72rem; font-weight: 500; opacity: 0.75; flex-basis: 100%; text-align: left; }
  .wavehead { display: flex; align-items: center; gap: 8px; }
  .block { margin: 0 0 8px; display: grid; gap: 3px; }
  .btn.milestone:not(:disabled) { background: var(--ochre-soft); border-width: 2px; box-shadow: 0 0 0 3px rgba(201, 154, 75, 0.35), 0 2px 0 rgb(var(--shadow-rgb) / 0.25); }
  .wt { flex: 1; text-align: center; }
  .arrow { width: 44px; height: 44px; min-height: 44px; font-size: 1.5rem; padding: 0; display: grid; place-items: center; line-height: 1; }
  .arena { width: 100%; height: auto; margin: 6px 0; }
  .me { animation: bob 2.4s ease-in-out infinite; }
  .foe { animation: bob 3s ease-in-out infinite; }
  @keyframes bob { 50% { transform: translateY(3px); } }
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
  .h { margin: 16px 2px 10px; }
  .cr { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
</style>

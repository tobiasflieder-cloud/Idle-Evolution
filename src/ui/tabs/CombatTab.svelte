<script lang="ts">
  import { store } from '../game.svelte';
  import { TRAITS, CREATURE, wave, type TraitId } from '../../core/data';
  import { quoteCreature, buyCreature, quoteTrait, buyTrait, toggleEquip } from '../../core/actions';
  import { creatureStats, creatureStatsFor, squadStrength, waveStrength, slots, type CreatureStats } from '../../core/tick';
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
    b.cooldown > 0 ? (b.squadHp <= 0 ? `Erholung … ${Math.ceil(b.cooldown)} s` : 'Nächste Welle naht …') :
    b.farm > 0 ? `Sammelt Kraft (noch ${b.farm} Siege bis zum nächsten Versuch)` :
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
    const traits = { ...r.traits, [t]: r.traits[t] + 1 };
    const eq = r.equipped.includes(t) || r.equipped.length >= slots(s) ? r.equipped : [...r.equipped, t];
    return creatureStatsFor(s, traits, eq);
  }
  /** Werte, als wäre das Merkmal mit Stufe `level` ausgerüstet (ohne Slot-Grenze, nur zur Anzeige). */
  function forced(t: TraitId, level: number): CreatureStats {
    const eq = r.equipped.includes(t) ? r.equipped : [...r.equipped, t];
    return creatureStatsFor(s, { ...r.traits, [t]: level }, eq);
  }
  function afterToggle(t: TraitId): CreatureStats {
    const eq = r.equipped.includes(t) ? r.equipped.filter((x) => x !== t) : [...r.equipped, t];
    return creatureStatsFor(s, r.traits, eq);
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
  <div class="status small"><b>{status}</b> · Beute: <Amt res="beutereste" value={fmt(w.loot)} /> <Amt res="biomasse" value={fmtMass(w.biomass * s.live.globalMult)} /></div>
  {#if s.live.sinkEff.kampf < 1 && b.active && b.cooldown <= 0}
    <div class="small warn">Zu wenig ATP für den Kampf: {fmt(s.live.sinkEff.kampf * 100, 0)} % Schlagkraft</div>
  {/if}

  <div class="toggles">
    <label><input type="checkbox" bind:checked={s.settings.fighting} /> Kämpfen</label>
    <label><input type="checkbox" bind:checked={s.settings.autoAdvance} /> Automatisch weiter</label>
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
    <p class="small faint">Stärke = Wurzel aus (Lebenspunkte × Schaden) aller Zellen. Wer die höhere Stärke hat, gewinnt meistens.</p>
  </Membrane>
{/if}

<div class="row-head">
  <h2>{CREATURE.name}n</h2>
  <BuyAmount />
</div>
<Membrane tint="sage">
  <div class="cr">
    <Icon id="jaeger" size={44} />
    <div class="grow">
      <h3>{r.creatures} × {CREATURE.name}</h3>
      <div class="small muted num">je {fmt(cs.hp)} LP · {fmt(cs.dps)} Schaden/s{cs.taken < 1 ? ` · ${fmt((1 - cs.taken) * 100, 0)} % Schutz` : ''} </div>
      <div class="small muted">im Kampf je <Amt res="atp" value="{fmt(CREATURE.atp)}/s" /></div>
    </div>
  </div>
  <button class="btn green" disabled={!q.ok} onclick={() => buyCreature(s)}>+{q.n || 1} · <Amt res="biomasse" value={fmtMass(q.cost)} /></button>
  {#if q.n > 0}
    <div class="small muted delta">Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(cs, r.creatures + q.n))}</b></span></div>
  {/if}
</Membrane>

<h3 class="h">Merkmale <span class="small muted">({r.equipped.length}/{slots(s)} Slots belegt{slots(s) < 3 ? `, 3. Slot ab Welle ${CREATURE.slot3Wave}` : ''})</span></h3>
{#each TRAITS as t (t.id)}
  {@const lvl = r.traits[t.id]}
  {@const qt = quoteTrait(s, t.id)}
  {@const eq = r.equipped.includes(t.id)}
  <Membrane tint={eq ? 'violet' : 'paper'}>
    <div class="cr">
      <Icon id={traitIcon[t.id]} size={36} />
      <div class="grow">
        <h3>{t.name} <span class="small muted">· {t.role} · Stufe {lvl}</span></h3>
        <div class="small muted">{t.info}</div>
      </div>
    </div>
    {@const up = afterUpgrade(t.id)}
    {@const slotFree = r.equipped.length < slots(s)}
    <div class="small delta">
      {#if eq}
        <div>Nächste Stufe: <span class="num">{statOf(t.id, cs)} → <b class="gain">{statOf(t.id, up)}</b></span>
          {#if r.creatures > 0} · Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(up))}</b></span>{/if}</div>
      {:else if lvl === 0}
        <div>Entwickeln: <span class="num">{statOf(t.id, forced(t.id, 0))} → <b class="gain">{statOf(t.id, forced(t.id, 1))}</b></span>
          {#if r.creatures > 0 && slotFree} · Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(up))}</b></span>{/if}</div>
        {#if !slotFree}<div class="faint">Alle Slots belegt: zum Ausrüsten erst ein anderes Merkmal ablegen.</div>{/if}
      {:else}
        {@const tog = afterToggle(t.id)}
        <div>Ausrüsten: <span class="num">{statOf(t.id, cs)} → <b class="gain">{statOf(t.id, forced(t.id, lvl))}</b></span>
          {#if r.creatures > 0 && slotFree} · Stärke <span class="num">{fmt(ours)} → <b class="gain">{fmt(strength(tog))}</b></span>{/if}</div>
        {#if !slotFree}<div class="faint">Alle Slots belegt: zum Ausrüsten erst ein anderes Merkmal ablegen.</div>{/if}
      {/if}
      {#if eq}
        {@const off = afterToggle(t.id)}
        <div class="faint">Ablegen: {statOf(t.id, off)}{r.creatures > 0 ? `, Stärke ${fmt(strength(off))}` : ''}</div>
      {/if}
    </div>
    <div class="actions">
      <button class="btn violet" disabled={!qt.ok} onclick={() => buyTrait(s, t.id)}>
        {lvl === 0 ? 'Entwickeln' : 'Verbessern'} · <Amt res="protein" value={fmt(qt.cost)} />
      </button>
      {#if lvl > 0}
        <button class="btn ghost" disabled={!eq && r.equipped.length >= slots(s)} onclick={() => toggleEquip(s, t.id)}>
          {eq ? 'Ablegen' : 'Ausrüsten'}
        </button>
      {/if}
    </div>
  </Membrane>
{/each}

<style>
  .wavehead { display: flex; align-items: center; gap: 8px; }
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
  .gain { color: #4d6a3f; }
  .row-head { display: flex; justify-content: space-between; align-items: center; margin: 16px 2px 10px; }
  .h { margin: 16px 2px 10px; }
  .cr { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
</style>

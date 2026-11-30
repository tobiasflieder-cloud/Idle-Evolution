<script lang="ts">
  import { store } from '../game.svelte';
  import { TRAITS, TACTICS, CREATURE, wave, type Tactic } from '../../core/data';
  import { quoteCreature, buyCreature, quoteTrait, buyTrait, toggleEquip } from '../../core/actions';
  import { creatureStats, slots } from '../../core/tick';
  import { fmt, fmtMass } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import BuyAmount from '../components/BuyAmount.svelte';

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
  <div class="status small"><b>{status}</b> · Beute: <span class="num">{fmt(w.loot)}</span> Beutereste, <span class="num">{fmtMass(w.biomass * s.live.globalMult)}</span></div>
  {#if s.live.sinkEff.kampf < 1 && b.active && b.cooldown <= 0}
    <div class="small warn">Zu wenig ATP für den Kampf: {fmt(s.live.sinkEff.kampf * 100, 0)} % Schlagkraft</div>
  {/if}

  <div class="toggles">
    <label><input type="checkbox" bind:checked={s.settings.fighting} /> Kämpfen</label>
    <label><input type="checkbox" bind:checked={s.settings.autoAdvance} /> Automatisch weiter</label>
  </div>
  <div class="tactics" role="group" aria-label="Taktik">
    {#each Object.entries(TACTICS) as [id, t]}
      <button class:on={s.settings.tactic === id} onclick={() => (s.settings.tactic = id as Tactic)}>{t.name}</button>
    {/each}
  </div>
</Membrane>

<div class="row-head">
  <h2>{CREATURE.name}n</h2>
  <BuyAmount />
</div>
<Membrane tint="sage">
  <div class="cr">
    <Icon id="jaeger" size={44} />
    <div class="grow">
      <h3>{r.creatures} × {CREATURE.name}</h3>
      <div class="small muted num">je {fmt(cs.hp)} LP · {fmt(cs.dps)} Schaden/s{cs.taken < 1 ? ` · ${fmt((1 - cs.taken) * 100, 0)} % Schutz` : ''} · {fmt(CREATURE.atp)} ATP/s im Kampf</div>
    </div>
  </div>
  <button class="btn green" disabled={!q.ok} onclick={() => buyCreature(s)}>+{q.n || 1} · <span class="num">{fmtMass(q.cost)}</span></button>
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
    <div class="actions">
      <button class="btn violet" disabled={!qt.ok} onclick={() => buyTrait(s, t.id)}>
        {lvl === 0 ? 'Entwickeln' : 'Verbessern'} · <span class="num">{fmt(qt.cost)}</span> <Icon id="protein" size={18} />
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
  .status { margin-top: 8px; }
  .warn { color: var(--bad); margin-top: 4px; }
  .toggles { display: flex; gap: 16px; margin: 10px 0 8px; flex-wrap: wrap; }
  .toggles label { display: flex; align-items: center; gap: 6px; min-height: 36px; }
  .toggles input { width: 20px; height: 20px; accent-color: var(--sage); }
  .tactics { display: flex; border: 1.4px solid var(--ink); border-radius: 999px; overflow: hidden; }
  .tactics button { flex: 1; border: none; background: transparent; padding: 8px 4px; min-height: 40px; font-weight: 600; font-size: 0.9rem; }
  .tactics button + button { border-left: 1px solid var(--ink-3); }
  .tactics .on { background: var(--rose-soft); }
  .row-head { display: flex; justify-content: space-between; align-items: center; margin: 16px 2px 10px; }
  .h { margin: 16px 2px 10px; }
  .cr { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .grow { flex: 1; min-width: 0; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
</style>

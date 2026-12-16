<script lang="ts">
  // Zwei Plätze für Fähigkeiten (Punkt 210): Antippen öffnet die Auswahl mit Stufe und Wirkung gegen den
  // aktuellen Gegner. Belegen jederzeit außer während eines laufenden Bosskampfs.
  import { store } from '../game.svelte';
  import { sfx } from '../sound';
  import { ABILITIES, ABILITY, ABILITY_SLOTS, matchOf, matchLabel, type AbilityId } from '../../core/data';
  import { abilityLock, setAbilitySlot, bossFightActive } from '../../core/actions';
  import { waveOf, abilityBonus, targetWave } from '../../core/tick';
  import { fmtFactor } from '../../core/num';
  import TypeBadge from './TypeBadge.svelte';

  const s = $derived(store.s);
  const foe = $derived(waveOf(s, targetWave(s)));
  const slots = $derived(Array.from({ length: ABILITY_SLOTS }, (_, i) => (s.settings.abSlots ?? [])[i] ?? null));
  const locked = $derived(bossFightActive(s));
  let open = $state<number | null>(null);
  function eff(id: AbilityId): number { return 1 + matchOf(id, foe.type) * (abilityBonus(id, s.run.abil?.[id] ?? 0) - 1); }
  function pick(id: AbilityId | null) {
    if (open === null) return;
    if (setAbilitySlot(store.s, open, id)) sfx('buy');
    open = null;
  }
</script>

<div class="slots">
  {#each slots as id, i (i)}
    <button class="slot" class:on={open === i} class:empty={!id} disabled={locked} onclick={() => (open = open === i ? null : i)} aria-expanded={open === i}>
      <span class="tiny muted">Platz {i + 1}</span>
      {#if id}
        <b>{ABILITY[id].name}</b>
        <span class="tiny">Stufe {s.run.abil?.[id] ?? 0} · <span class="m" class:good={matchOf(id, foe.type) > 1} class:bad={matchOf(id, foe.type) < 1}>{matchLabel(matchOf(id, foe.type))}</span></span>
      {:else}
        <b class="muted">leer</b><span class="tiny faint">antippen zum Belegen</span>
      {/if}
    </button>
  {/each}
</div>
{#if locked}<p class="tiny faint">Im laufenden Bosskampf bleiben die Plätze fest.</p>{/if}
{#if open !== null && !locked}
  <div class="pick" role="listbox" aria-label="Fähigkeit für Platz {open + 1}">
    <div class="tiny muted">Gegen {foe.name} <TypeBadge t={foe.type} /></div>
    {#each ABILITIES as a (a.id)}
      {@const lock = abilityLock(s, a.id)}
      {@const f = matchOf(a.id, foe.type)}
      <button class="opt" role="option" aria-selected={slots[open] === a.id} disabled={!!lock} onclick={() => pick(a.id)}>
        <span><b>{a.name}</b> <span class="tiny muted">· Stufe {s.run.abil?.[a.id] ?? 0}</span>{#if slots.includes(a.id)}&nbsp;<span class="tiny faint">(Platz {slots.indexOf(a.id) + 1})</span>{/if}</span>
        {#if lock}<span class="tiny faint">{lock}</span>{:else}<span class="tiny"><span class="m" class:good={f > 1} class:bad={f < 1}>{matchLabel(f)}</span> · Schaden {fmtFactor(eff(a.id))}</span>{/if}
      </button>
    {/each}
    {#if slots[open]}<button class="opt clear" onclick={() => pick(null)}><span class="tiny">Platz leeren</span></button>{/if}
  </div>
{/if}

<style>
  .slots { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 6px 0; }
  .slot { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; text-align: left; padding: 7px 10px; min-height: 64px; border-radius: 16px 18px 15px 19px; border: 1.4px solid var(--line); background: var(--paper-2); color: var(--ink); }
  .slot.on { border-color: var(--ochre); }
  .slot.empty { border-style: dashed; }
  .slot:disabled { opacity: 0.7; }
  .m.good { color: var(--good); font-weight: 700; }
  .m.bad { color: var(--rose); font-weight: 700; }
  .pick { display: grid; gap: 4px; margin: 0 0 8px; padding: 8px; border: 1.3px solid var(--line); border-radius: 16px; background: var(--paper-2); }
  .opt { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; text-align: left; padding: 6px 8px; min-height: 44px; border-radius: 12px; border: 1px solid var(--line-soft); background: transparent; color: var(--ink); }
  .opt[aria-selected='true'] { border-color: var(--ochre); }
  .opt:disabled { opacity: 0.55; }
  .opt.clear { min-height: 34px; }
</style>

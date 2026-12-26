<script lang="ts">
  // Punkt 274e: Karte „Aufnehmen“ nach dem Sieg über einen Boss, der sich als Endosymbiont eignet.
  // Bleibt stehen, bis getippt wird; beim Generationswechsel wird von selbst aufgenommen.
  import { SYMBIONT } from '../../core/data';
  import { symbiontFactor, symbiontLevel, symbiontOffers, takeSymbiont } from '../../core/symbionts';
  import { logCombat } from '../../core/actions';
  import type { SymbiontId } from '../../core/data';
  import { fmtFactor } from '../../core/num';
  import { store, saveNow, toast } from '../game.svelte';
  import { sfx } from '../sound';
  import Membrane from './Membrane.svelte';
  import SymbiontIcon from './SymbiontIcon.svelte';

  const s = $derived(store.s);
  const offers = $derived(symbiontOffers(s));
  function take(id: SymbiontId) {
    if (!takeSymbiont(store.s, id)) return;
    const lvl = symbiontLevel(store.s, id);
    logCombat('symb-' + id, lvl);
    sfx('milestone');
    toast(`${SYMBIONT[id].name} aufgenommen: Stufe ${lvl}, ${SYMBIONT[id].effect} ${fmtFactor(symbiontFactor(id, lvl))}`, 'good');
    saveNow();
  }
</script>

<div data-focus="symbiont"></div>
{#each offers as id (id)}
  {@const d = SYMBIONT[id]}
  {@const lvl = symbiontLevel(s, id)}
  <Membrane tint="sage" pulse>
    <div class="cr">
      <SymbiontIcon {id} size={54} />
      <div class="grow">
        <div class="small muted">Boss besiegt · Welle {d.wave}</div>
        <h2>{d.guest}</h2>
        <p class="small">{d.info}</p>
        <div class="small"><b>{d.name}</b>{#if lvl > 0}{' · '}Stufe {lvl} → {lvl + 1}{/if}: {d.effect}{#if lvl > 0}{' '}<span class="num">{fmtFactor(symbiontFactor(id, lvl))} → </span>{/if}&nbsp;<b class="gain num">{fmtFactor(symbiontFactor(id, lvl + 1))}</b></div>
      </div>
    </div>
    <button class="btn green big" onclick={() => take(id)}>Aufnehmen</button>
    <p class="tiny faint">Kostet nichts und bleibt für immer. Die Beute hast du trotzdem bekommen.</p>
  </Membrane>
{/each}

<style>
  .cr { display: flex; gap: 12px; align-items: flex-start; }
  .grow { flex: 1; min-width: 0; }
  h2 { margin: 2px 0; }
  p { margin: 2px 0 4px; line-height: 1.4; }
  .gain { color: var(--sage); }
  .big { width: 100%; margin-top: 8px; min-height: 48px; font-size: 1.05rem; }
  .tiny { text-align: center; margin: 6px 0 0; }
</style>

<script lang="ts">
  // v0.70.0: aktueller Lebensraum mit Weg zum nächsten; aufgeklappt alle Lebensräume
  import { store } from '../game.svelte';
  import { HABITATS } from '../../core/data';
  import { habitatNow } from '../../core/tick';
  import { fmtArea } from '../../core/num';
  import Bar from './Bar.svelte';
  import Icon from './Icon.svelte';

  const s = $derived(store.s);
  const now = $derived(habitatNow(s));
  const next = $derived(HABITATS[now + 1]);
  let open = $state(false);
</script>

<section class="hab" data-focus="habitat">
  <button class="hh" aria-expanded={open} onclick={() => (open = !open)}>
    <Icon id="reichweite" size={26} />
    <span class="grow"><b>{HABITATS[now].name}</b><span class="small muted num nw">{next ? `${next.name} ab ${fmtArea(next.at)}, jetzt ${fmtArea(s.run.reach)}` : `${fmtArea(s.run.reach)}, alle Lebensräume erreicht`}</span></span>
    <span class="arr" aria-hidden="true">{open ? '▾' : '▸'}</span>
  </button>
  {#if next}<Bar value={s.run.reach / next.at} color="var(--r-reichweite)" height={7} />{/if}
  {#if open}
    <ol>
      {#each HABITATS as h, i (h.id)}
        <li class:cur={i === now} class:off={i > now}>
          <div class="l"><b>{h.name}</b><span class="small num">{i === 0 ? 'Start' : `ab ${fmtArea(h.at)}`}</span></div>
          <div class="small bonus">{i > 0 && i <= now ? '✓ ' : ''}{h.text}</div>
          {#if i <= now + 1}<div class="small muted">{h.info}</div>{/if}
        </li>
      {/each}
    </ol>
    <p class="small muted">Alle erreichten Lebensräume wirken zusammen. Sie gelten für diese Generation; die Startfläche aus den Sporen zählt mit.</p>
  {/if}
</section>

<style>
  .hab { border: 1.3px solid var(--line-soft); border-left: 3px solid var(--r-reichweite); border-radius: 16px; padding: 4px 10px 9px; margin: 0 0 10px; background: var(--paper-2); }
  .hh { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 46px; padding: 0; background: none; border: none; color: var(--ink); text-align: left; }
  .grow { flex: 1; min-width: 0; line-height: 1.3; display: grid; }
  .nw { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .arr { color: var(--ink-2); }
  ol { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 8px; }
  li { border-left: 2px solid var(--r-reichweite); padding-left: 9px; line-height: 1.35; }
  li.off { border-color: var(--line-soft); opacity: 0.6; }
  li.cur .l b { text-decoration: underline; text-decoration-color: var(--r-reichweite); text-underline-offset: 3px; }
  .l { display: flex; justify-content: space-between; gap: 8px; }
  li:not(.off) .bonus { color: var(--sage); font-weight: 600; }
  p { margin: 8px 0 0; line-height: 1.4; }
</style>

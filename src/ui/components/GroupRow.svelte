<script lang="ts">
  // Zeile einer Gruppe (Punkt 298.2): Tippen kauft eine Stufe, langer Druck (oder ein Tipp, wenn es nicht reicht) zeigt
  // die Erklärung. Links Name, Wirkung und Weg zum nächsten Ziel, rechts Stufen-Marke und Preis in fester Spalte.
  import type { Snippet } from 'svelte';
  import { longPress } from '../longPress';
  import type { Goal } from '../goals';
  import LevelMark from './LevelMark.svelte';
  import GoalBar from './GoalBar.svelte';
  let { title, goal, ok, label, onbuy, icon, sub, price, info, extra, rec = false, focus, color }: {
    title: string; goal: Goal; ok: boolean; /** Vorlesetext */ label: string; onbuy: () => void; icon: Snippet; sub: Snippet; price: Snippet; info: Snippet;
    extra?: Snippet; /** empfohlen */ rec?: boolean; focus?: string; color?: string;
  } = $props();
  let open = $state(false);
  const act = longPress(() => (open = true), () => { if (ok) onbuy(); else open = !open; });
</script>

<div class="gr" class:rec data-focus={focus}>
  <button class="gm" class:no={!ok} aria-label={label} use:act>
    <span class="gi">{@render icon()}</span>
    <span class="gt">
      <span class="g1"><b>{title}</b>{@render extra?.()}<LevelMark {goal} /></span>
      <span class="g2 num"><span class="fx">{@render sub()}</span><span class="pr">{@render price()}</span></span>
      <GoalBar {goal} {color} />
    </span>
  </button>
  {#if open}<div class="gx small">{@render info()}<button class="btn ghost small" onclick={() => (open = false)}>Zu</button></div>{/if}
</div>

<style>
  .gr + :global(.gr) { border-top: 1px solid var(--line-soft); }
  .gr.rec { box-shadow: inset 3px 0 0 var(--good); }
  .gm { width: 100%; display: flex; align-items: center; gap: 7px; padding: 5px 8px 4px 9px; border: 0; background: none; color: var(--ink); text-align: left; touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .gm:active { background: color-mix(in srgb, var(--good) 14%, transparent); }
  .gi { flex: none; display: grid; }
  .gt { flex: 1; min-width: 0; display: grid; gap: 1px; }
  .g1, .g2 { display: flex; align-items: center; justify-content: space-between; gap: 6px; white-space: nowrap; min-width: 0; }
  .g1 b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 0.88rem; line-height: 1.25; }
  .g2 { font-size: 0.74rem; color: var(--ink-2); line-height: 1.35; }
  .fx { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .pr { flex: none; display: inline-flex; gap: 6px; font-size: 0.8rem; font-weight: 700; }
  .no .pr { opacity: 0.65; }
  .gx { padding: 2px 9px 8px; display: grid; gap: 4px; line-height: 1.42; color: var(--ink-2); }
  .gx .btn { justify-self: end; min-height: 30px; padding: 2px 12px; }
  @media (max-width: 390px) { .gm { padding-left: 6px; padding-right: 6px; gap: 5px; } .g1 b { font-size: 0.82rem; } .g2 { font-size: 0.7rem; gap: 4px; } .pr { gap: 4px; font-size: 0.72rem; } }
</style>

<script lang="ts">
  // Stufe als Marke „82 / 100“ (Punkt 298.4)
  import { goalMark, type Goal } from '../goals';
  let { goal }: { goal: Goal } = $props();
</script>

<span class="lm num" aria-label="Stufe {goal.lvl}{goal.to === null ? '' : `, nächstes Ziel ${goal.to}`}">{goalMark(goal)}</span>

<style>
  .lm { flex: none; display: inline-block; padding: 0 6px; border: 1.2px solid var(--line-soft); border-radius: 8px; background: color-mix(in srgb, var(--ink) 7%, transparent); color: var(--ink-2); font-size: 0.7rem; font-weight: 700; line-height: 1.45; white-space: nowrap; }
</style>

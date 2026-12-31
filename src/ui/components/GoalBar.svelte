<script lang="ts">
  // Balken bis zum nächsten Ziel, daneben klein das Ziel (Punkt 298.4)
  import { goalFrac, type Goal } from '../goals';
  let { goal, color = 'var(--sage)' }: { goal: Goal; color?: string } = $props();
</script>

{#if goal.to !== null}
  <span class="gb num"><span class="tr"><span style:width="{goalFrac(goal) * 100}%" style:background={color}></span></span><span class="tx">{goal.text}</span></span>
{/if}

<style>
  .gb { display: flex; align-items: center; gap: 7px; min-width: 0; height: 13px; }
  .tr { flex: 1; min-width: 20px; height: 4px; border-radius: 99px; overflow: hidden; background: color-mix(in srgb, var(--ink) 14%, transparent); }
  .tr span { display: block; height: 100%; border-radius: 99px; }
  .tx { flex: none; font-size: 0.66rem; line-height: 1; color: var(--accent); white-space: nowrap; }
</style>

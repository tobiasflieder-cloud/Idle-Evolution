<script lang="ts">
  let { value, color = 'var(--sage)', height = 10 }: { value: number; color?: string; height?: number } = $props();
  const pct = $derived(Math.max(0, Math.min(1, value)) * 100);
</script>

<div class="bar" style:height="{height}px">
  <div class="fill" style:width="{pct}%" style:background={color}></div>
</div>

<style>
  .bar {
    width: 100%;
    border: 1.2px solid var(--line);
    border-radius: 999px;
    background: var(--paper);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.15s linear;
    opacity: 0.85;
  }
</style>

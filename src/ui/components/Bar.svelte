<script lang="ts">
  // Balken; optional zweiteilig (Punkt 216): `extra` schließt heller und gestreift an den vollen Teil an.
  let { value, extra = 0, color = 'var(--sage)', height = 10 }: { value: number; extra?: number; color?: string; height?: number } = $props();
  const pct = $derived(Math.max(0, Math.min(1, value)) * 100);
  const ext = $derived(Math.max(0, Math.min(1 - pct / 100, extra)) * 100);
</script>

<div class="bar" style:height="{height}px">
  <div class="fill" style:width="{pct}%" style:background={color}></div>
  {#if ext > 0}<div class="extra" style:width="{ext}%" style:--c={color}></div>{/if}
</div>

<style>
  .bar {
    width: 100%;
    border: 1.2px solid var(--line);
    border-radius: 999px;
    background: var(--paper);
    overflow: hidden;
    display: flex;
  }
  .fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.15s linear;
    opacity: 0.85;
    flex: none;
  }
  .extra {
    height: 100%;
    flex: none;
    transition: width 0.15s linear;
    background: repeating-linear-gradient(-45deg, color-mix(in srgb, var(--c) 45%, transparent) 0 4px, color-mix(in srgb, var(--c) 18%, transparent) 4px 8px);
  }
</style>

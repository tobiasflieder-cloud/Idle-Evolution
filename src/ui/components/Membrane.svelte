<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children, tint = 'paper', dim = false, pulse = false }: { children: Snippet; tint?: string; dim?: boolean; pulse?: boolean } = $props();
</script>

<!-- Karte mit doppelter Kontur wie eine Lipiddoppelschicht -->
<section class="membrane tint-{tint}" class:dim class:pulse>
  {@render children()}
</section>

<style>
  .membrane {
    position: relative;
    border: 1.6px solid var(--line);
    border-radius: var(--blob);
    padding: 14px 16px;
    background: var(--paper-2);
    box-shadow:
      inset 0 0 0 3px var(--paper),
      inset 0 0 0 4.2px var(--line-soft),
      0 3px 10px -6px rgb(var(--shadow-rgb) / 0.4);
    margin-bottom: 12px;
  }
  .pulse { animation: breathe 7s ease-in-out infinite; }
  .dim { opacity: 0.55; }
  .tint-sage { background: color-mix(in srgb, var(--sage-soft) 55%, var(--paper-2)); }
  .tint-ochre { background: color-mix(in srgb, var(--ochre-soft) 55%, var(--paper-2)); }
  .tint-rose { background: color-mix(in srgb, var(--rose-soft) 55%, var(--paper-2)); }
  .tint-blue { background: color-mix(in srgb, var(--blue-soft) 55%, var(--paper-2)); }
  .tint-violet { background: color-mix(in srgb, var(--violet-soft) 55%, var(--paper-2)); }
</style>

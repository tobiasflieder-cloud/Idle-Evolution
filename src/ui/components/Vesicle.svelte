<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scale, fade } from 'svelte/transition';
  import { elasticOut } from 'svelte/easing';
  let { children, onclose }: { children: Snippet; onclose: () => void } = $props();
</script>

<!-- Dialog, der wie ein Vesikel aufpoppt -->
<div class="backdrop" transition:fade={{ duration: 150 }} onclick={onclose} role="presentation">
  <div
    class="vesicle"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.key === 'Escape' && onclose()}
    in:scale={{ duration: 600, start: 0.3, easing: elasticOut }}
    out:scale={{ duration: 150, start: 0.6 }}
  >
    {@render children()}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgb(var(--shadow-rgb) / 0.3);
    display: grid;
    place-items: center;
    z-index: 50;
    padding: 16px;
  }
  .vesicle {
    width: min(420px, 100%);
    max-height: 85dvh;
    overflow: auto;
    background: var(--paper);
    border: 1.8px solid var(--line);
    border-radius: 42px 48px 44px 50px / 46px 42px 50px 44px;
    box-shadow:
      inset 0 0 0 4px var(--paper),
      inset 0 0 0 5.5px var(--line-soft),
      0 20px 40px -20px rgb(var(--shadow-rgb) / 0.6);
    padding: 24px 22px;
    animation: breathe 6s ease-in-out infinite;
  }
</style>

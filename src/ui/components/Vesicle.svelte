<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scale, fade } from 'svelte/transition';
  import { elasticOut } from 'svelte/easing';
  import { onMount } from 'svelte';
  import { log } from '../log';
  let { children, onclose }: { children: Snippet; onclose: () => void } = $props();
  // Protokoll (Feedback 118): Fenster öffnen/schließen mit der Überschrift als Name
  let box: HTMLDivElement;
  onMount(() => {
    const name = box?.querySelector('h2, h3')?.textContent?.trim().slice(0, 60) ?? '';
    log('win', { name });
    // Solange ein Fenster offen ist, ruhen die Animationen dahinter (Feedback 99: kein Durchblinken)
    const root = document.documentElement;
    root.dataset.modals = String(Number(root.dataset.modals ?? 0) + 1);
    root.classList.add('modal-open');
    return () => {
      log('winClose', { name });
      const n = Math.max(0, Number(root.dataset.modals ?? 1) - 1);
      root.dataset.modals = String(n);
      if (n === 0) root.classList.remove('modal-open');
    };
  });
</script>

<!-- Dialog, der wie ein Vesikel aufpoppt -->
<div class="backdrop" transition:fade={{ duration: 150 }} onclick={onclose} role="presentation">
  <div
    bind:this={box}
    class="vesicle"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.key === 'Escape' && onclose()}
    in:scale={{ duration: 600, start: 0.3, easing: elasticOut }}
    out:scale={{ duration: 150, start: 0.6 }}
  >
    <div class="inner">{@render children()}</div>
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
  }
  /* Eigene Ebene mit deckendem Hintergrund; die Einblend-Animation des Fensters und das „Atmen“ laufen
     auf getrennten Elementen, damit beim Übergang nichts neu gezeichnet wird und durchblinkt (Feedback 99) */
  .backdrop { isolation: isolate; will-change: opacity; }
  .vesicle { backface-visibility: hidden; }
  .inner { display: contents; }
</style>

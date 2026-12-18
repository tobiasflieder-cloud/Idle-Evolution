<script lang="ts">
  import { fly } from 'svelte/transition';
  import { store } from '../game.svelte';
</script>

<div class="toasts" aria-live="polite">
  {#each store.toasts as t (t.id)}
    <div class="toast {t.kind}" in:fly={{ y: 20, duration: 250 }} out:fly={{ y: 20, duration: 200 }}>{t.text}</div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 10px);
    left: 16px;
    right: 16px;
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    gap: 6px;
    z-index: 60;
    pointer-events: none;
  }
  .toast {
    background: var(--paper);
    border: 1.5px solid var(--line);
    border-radius: 20px 24px 21px 25px / 23px 20px 24px 21px;
    padding: 6px 14px;
    font-size: 0.82rem;
    max-width: 100%;
    text-align: center;
    font-weight: 600;
    box-shadow: 0 6px 16px -8px rgb(var(--shadow-rgb) / 0.5);
  }
  .good { background: var(--sage-soft); }
  .bad { background: var(--rose-soft); }
  .info { background: var(--ochre-soft); }
</style>

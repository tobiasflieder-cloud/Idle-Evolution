<script lang="ts">
  import { scale } from 'svelte/transition';
  import { elasticOut } from 'svelte/easing';
  import { store } from '../game.svelte';
  import { TIPS, type TipDef } from '../tips';

  let current = $state<TipDef | null>(null);

  // Nächsten fälligen Hinweis suchen (nur einer gleichzeitig)
  $effect(() => {
    const s = store.s;
    if (current || !s.settings.tips) return;
    s.live.biomassRate; // bei jedem Tick neu prüfen
    const seen = s.settings.tipsSeen;
    const next = TIPS.find((t) => !seen.includes(t.id) && t.when(s));
    if (next) show(next);
  });

  function show(t: TipDef) {
    current = t;
    // Zielelement kurz pulsieren lassen (es kann erst nach dem Rendern da sein)
    setTimeout(() => {
      for (const el of document.querySelectorAll(t.target)) {
        el.classList.add('tip-pulse');
        setTimeout(() => el.classList.remove('tip-pulse'), 4200);
      }
    }, 50);
  }

  function dismiss() {
    if (!current) return;
    store.s.settings.tipsSeen.push(current.id);
    current = null;
  }
</script>

{#if current}
  <div class="tip" role="status" in:scale={{ duration: 500, start: 0.4, easing: elasticOut }} out:scale={{ duration: 150, start: 0.8 }}>
    <p>{current.text}</p>
    <button class="btn green" onclick={dismiss}>Verstanden</button>
  </div>
{/if}

<style>
  .tip {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 12px);
    max-width: 480px;
    margin: 0 auto;
    background: var(--paper);
    border: 1.6px solid var(--line);
    border-radius: 30px 36px 32px 38px / 34px 30px 38px 32px;
    box-shadow:
      inset 0 0 0 3px var(--paper),
      inset 0 0 0 4.2px var(--line-soft),
      0 14px 30px -12px rgb(var(--shadow-rgb) / 0.55);
    padding: 12px 16px;
    z-index: 45;
    display: flex;
    gap: 12px;
    align-items: center;
    animation: breathe 6s ease-in-out infinite;
  }
  p { margin: 0; flex: 1; font-size: 0.92rem; line-height: 1.4; }
  .btn { flex: none; }
</style>

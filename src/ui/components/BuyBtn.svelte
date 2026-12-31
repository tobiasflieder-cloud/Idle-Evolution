<script lang="ts">
  // Kauf-Knopf der ruhigen Zeilen (Punkte 291 und 293): feste Breite, grün wenn bezahlbar, grau wenn nicht.
  import type { Snippet } from 'svelte';
  let { ok, label, onbuy, lead = '', star = false, children }: { ok: boolean; /** Vorlesetext */ label: string; onbuy: () => void; /** z. B. „+1“ */ lead?: string; /** Meilenstein */ star?: boolean; children: Snippet } = $props();
</script>

<button class="qb num" class:star disabled={!ok} aria-label={label} onclick={onbuy}>
  {#if lead}<span class="ld">{star ? '★' : lead}</span>{/if}<span class="ps">{@render children()}</span>
</button>

<style>
  .qb { flex: none; width: var(--qbw, 104px); min-height: 40px; display: flex; align-items: center; justify-content: center; gap: 4px; padding: 2px 6px; border-radius: 13px; border: 1.5px solid var(--good); background: color-mix(in srgb, var(--good) 13%, transparent); color: var(--good); font-weight: 700; font-size: 0.8rem; transition: transform 0.12s ease; }
  .qb:active:not(:disabled) { transform: scale(0.96); }
  .qb:disabled .ps { opacity: 0.6; }
  .qb:disabled { border-color: var(--line-soft); background: none; color: var(--ink-3); cursor: default; }
  .qb.star:not(:disabled) { border-color: var(--ochre); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ochre) 35%, transparent); }
  .ld { flex: none; }
  /* Punkt 298.1: der Preis ist die eine große Zahl; zwei Preise stehen etwas kleiner untereinander */
  .ps:not(:has(> :nth-child(2))) { font-size: 0.93rem; }
  .ld { font-size: 0.72rem; opacity: 0.8; }
  .ps { display: grid; gap: 1px; justify-items: start; line-height: 1.2; min-width: 0; }
  @media (max-width: 390px) { .qb { gap: 3px; padding: 2px 3px; font-size: 0.75rem; } .ps:not(:has(> :nth-child(2))) { font-size: 0.86rem; } .ld { font-size: 0.66rem; } }
</style>

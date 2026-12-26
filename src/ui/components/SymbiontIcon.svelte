<script lang="ts">
  // Kleine Figuren der Endosymbionten (Punkt 274e), gleiche Formen wie in der Zellansicht
  import { SYMBIONT, type SymbiontId } from '../../core/data';
  let { id, size = 40 }: { id: SymbiontId; size?: number } = $props();
  const c = $derived(`rgb(${SYMBIONT[id].color})`);
</script>

<svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" fill="none" stroke={c} stroke-width="1.6" stroke-linecap="round">
  <!-- Membran der Wirtszelle um den Gast -->
  <circle cx="20" cy="20" r="17.5" stroke="var(--cell-line)" stroke-width="1" stroke-dasharray="3 2" opacity="0.8" />
  {#if id === 'chromatophor'}
    <!-- gebogene Wurst mit Thylakoiden, wie bei Paulinella -->
    <path d="M10 25c-3-9 4-17 13-16 6 1 9 6 7 9s-6 0-9 2-1 8-5 9-5-1-6-4z" fill={c} fill-opacity="0.25" />
    <path d="M13.5 24c-1-6 3-11.5 9-11.500M17 24c0-4.5 2.5-8 8-8" stroke-width="1" />
  {:else if id === 'chlorella'}
    <!-- runde Grünalge mit becherförmigem Chloroplasten -->
    <circle cx="20" cy="20" r="11" fill={c} fill-opacity="0.2" />
    <path d="M12.5 15c-2 9 3 14 8 14s9.5-5 7-14c-1 6-3 8-7.3 8s-7-2-7.7-8z" fill={c} fill-opacity="0.45" stroke-width="1" />
    <circle cx="20" cy="25.5" r="1.8" fill={c} />
  {:else}
    <!-- runder Nitroplast mit Stickstoff -->
    <circle cx="20" cy="20" r="11" fill={c} fill-opacity="0.22" />
    <circle cx="20" cy="20" r="8" stroke-width="0.9" opacity="0.7" />
    <path d="M15.5 23.500v-7l4 7v-7M22 16.500v7M24.5 16.500v7" stroke-width="1.4" />
  {/if}
</svg>

<style>
  svg { flex: none; }
</style>

<script lang="ts">
  // Preis ohne Kästchen: Piktogramm in Ressourcenfarbe und Zahl in Schriftfarbe (Punkt 300), für die Knöpfe der ruhigen Zeilen
  import { RES, type ResId } from '../resources';
  import Icon from './Icon.svelte';
  let { res, value, short = false, stack = false }: { res: ResId; value: string; /** davon fehlt etwas */ short?: boolean; /** Piktogramm über der Zahl */ stack?: boolean } = $props();
</script>

<span class="p" class:short class:stack style:--c={RES[res].color} title={RES[res].name}><Icon id={RES[res].icon} size={stack ? 18 : 14} />{value}</span>

<style>
  .p { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; color: var(--ink); }
  .p :global(.icon) { color: var(--c); }
  .p.stack { flex-direction: column; gap: 1px; }
  .p.short { color: var(--bad); }
</style>

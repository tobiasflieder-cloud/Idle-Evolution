<script lang="ts">
  // Preis ohne Kästchen: Piktogramm und Zahl, für die Knöpfe der ruhigen Zeilen
  import { RES, type ResId } from '../resources';
  import Icon from './Icon.svelte';
  let { res, value, short = false }: { res: ResId; value: string; /** davon fehlt etwas */ short?: boolean } = $props();
</script>

<span class="p" class:short title={RES[res].name}><Icon id={RES[res].icon} size={14} />{value}</span>

<style>
  .p { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
  .p.short { color: var(--bad); }
</style>

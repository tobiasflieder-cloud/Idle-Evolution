<script lang="ts">
  import { ICONS } from '../../assets/registry';
  let { id, size = 28 }: { id: string; size?: number } = $props();
</script>

<span class="icon" style:width="{size}px" style:height="{size}px" aria-hidden="true">{@html ICONS[id] ?? ''}</span>

<style>
  .icon { display: inline-flex; flex: none; }
  .icon :global(svg) { width: 100%; height: 100%; }
</style>

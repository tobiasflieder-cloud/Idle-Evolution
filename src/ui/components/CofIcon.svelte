<script lang="ts">
  // Punkt 225: Cofaktor-Symbol, weißes Piktogramm auf kräftig farbigem Kästchen (überall gleich)
  import { COF_STYLE } from '../cofactors';
  import { RECIPE, type CofactorId } from '../../core/synth';

  let { id, size = 22, dim = false }: { id: CofactorId; size?: number; dim?: boolean } = $props();
  const st = $derived(COF_STYLE[id]);
</script>

<span class="cofi" class:dim style:--bg={st.color} style:width="{size}px" style:height="{size}px" title={RECIPE[id].name} aria-hidden="true">
  <svg viewBox="0 0 24 24" width={Math.round(size * 0.68)} height={Math.round(size * 0.68)}>{@html st.svg}</svg>
</span>

<style>
  .cofi { display: inline-flex; flex: none; align-items: center; justify-content: center; background: var(--bg); border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18); vertical-align: middle; }
  .cofi.dim { opacity: 0.4; }
  svg { display: block; }
</style>

<script lang="ts">
  // Boosts farbcodiert: „Biomasse [×1,5]“
  import { BOOST_LABEL, type BoostKind } from '../../core/data';
  import { fmt, fmtFactor } from '../../core/num';
  import type { ResId } from '../resources';
  import Amt from './Amt.svelte';

  let { boosts }: { boosts: Partial<Record<BoostKind, number>> } = $props();
  const RES_OF: Partial<Record<BoostKind, ResId>> = {
    biomass: 'biomasse', amino: 'aminosaeure', uptake: 'glukose', env: 'glukose',
    ribo: 'protein', protOut: 'protein', nukDna: 'dna', loot: 'beutereste', fold: 'enzym',
  };
</script>

{#each Object.entries(boosts) as [k, v], i}
  {@const r = RES_OF[k as BoostKind]}
  {#if i > 0}<span>, </span>{/if}<span>{BOOST_LABEL[k as BoostKind]}&nbsp;</span>{#if r}<Amt {...{ res: r }} value={fmtFactor(v!)} icon={false} strong />{:else}<b>{fmtFactor(v!)}</b>{/if}
{/each}

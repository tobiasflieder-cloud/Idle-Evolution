<script lang="ts">
  // Boosts farbcodiert: „Biomasse [×1,5]“
  import { BOOST_LABEL, type BoostKind } from '../../core/data';
  import { fmtFactor } from '../../core/num';
  import type { ResId } from '../resources';
  import Amt from './Amt.svelte';

  let { boosts }: { boosts: Partial<Record<BoostKind, number>> } = $props();
  /** Globine (Punkt 283): feste Schritte statt Faktor */
  const val = (k: string, v: number) => (k === 'o2' ? `+${v}` : fmtFactor(v));
  const RES_OF: Partial<Record<BoostKind, ResId>> = {
    biomass: 'biomasse', amino: 'aminosaeure', uptake: 'glukose',
    ribo: 'protein', protOut: 'protein', nukDna: 'dna', loot: 'beutereste', fold: 'enzym',
  };
</script>

{#each Object.entries(boosts) as [k, v], i}
  {@const r = RES_OF[k as BoostKind]}
  {#if i > 0}<span>, </span>{/if}<span>{BOOST_LABEL[k as BoostKind]}&nbsp;</span>{#if r}<Amt {...{ res: r }} value={val(k, v!)} icon={false} strong />{:else}<b>{val(k, v!)}</b>{/if}
{/each}

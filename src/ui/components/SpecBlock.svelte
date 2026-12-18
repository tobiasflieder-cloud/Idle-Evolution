<script lang="ts">
  // Spezialisierung einer Struktur mit Stufen (Feedback 114): erster Umbau, danach Aufwertungen in großen Schritten.
  // Der Proteinpreis steht beim Start der Generation fest; jede weitere Stufe kostet das 30-Fache.
  import { store, toast } from '../game.svelte';
  import type { StructureId } from '../../core/data';
  import { canSpecialize, specialize, specProteins, specBiomass, specGate, specNext, structDef } from '../../core/actions';
  import { fmt, fmtMass, fmtFactor } from '../../core/num';
  import GateButton from './GateButton.svelte';
  import Amt from './Amt.svelte';
  import Bar from './Bar.svelte';
  import { BOOST_LABEL, type BoostKind } from '../../core/data';

  let { id, onjump, onspecialized }: { id: StructureId; onjump?: () => void; onspecialized?: (id: StructureId) => void } = $props();
  const s = $derived(store.s);
  const d = $derived(structDef(s, id));
  const st = $derived(s.run.structures[id]);
  const sp = $derived(d.spec!);
  const next = $derived(specNext(s, id));
  const cs = $derived(canSpecialize(s, id));
  /** Wirkung bei Stufe L: 1 + (Bonus − 1) × L */
  const at = (b: number, L: number) => 1 + (b - 1) * L;
  const effects = $derived(Object.entries(sp.boosts).map(([k, b]) => `${BOOST_LABEL[k as BoostKind]} ${st.spec ? `${fmtFactor(at(b!, next - 1))} → ` : ''}${fmtFactor(at(b!, next))}`).join(', '));
  function go() {
    if (specialize(s, id)) {
      toast(next === 1 ? `${d.name} → ${sp.name}` : `${sp.name}: Stufe ${next}`, 'good');
      onspecialized?.(id);
    }
  }
</script>

<div class="path spec" class:done={st.spec}>
  <div class="pline"><b>{sp.name}</b>{#if st.spec}<span class="small spec-on">Stufe {next - 1}</span>{/if}</div>
  <div class="small"><b class="fx">{effects}</b></div>
  <div class="small faint">{sp.info} Gilt bis zum nächsten Generationswechsel.{#if st.spec} Jede weitere Stufe kostet das 30-Fache.{/if}</div>
  {#if specGate(s, id)}
    <GateButton gate={specGate(s, id)!} extra={st.count < sp.at ? ` und ${sp.at} ${d.name} (du hast ${st.count})` : ''} {onjump}><Amt res="biomasse" value={fmtMass(specBiomass(s, id))} /><Amt res="protein" value={fmt(specProteins(s, id))} /></GateButton>
  {:else if st.count < sp.at}
    <Bar value={st.count / sp.at} color="var(--violet)" height={5} />
    <button class="btn blocked" disabled>
      <span class="need">Noch {sp.at - st.count} {d.name}</span><span class="pc">dann <Amt res="biomasse" value={fmtMass(specBiomass(s, id))} /><Amt res="protein" value={fmt(specProteins(s, id))} /></span>
    </button>
  {:else}
    <button class="btn violet pbtn" disabled={!cs.ok} onclick={go}>
      <span class="pl">{st.spec ? `Aufwerten auf Stufe ${next}` : 'Umbauen'}</span>
      <span class="pc"><Amt res="biomasse" value={fmtMass(specBiomass(s, id))} /><Amt res="protein" value={fmt(specProteins(s, id))} /></span>
    </button>
  {/if}
</div>

<style>
  .path { border: 1.3px dashed var(--line); border-radius: 16px; padding: 8px 10px; display: grid; gap: 4px; }
  .path.spec { border-color: var(--violet); }
  .path.done { border-style: solid; }
  .pline { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
  .spec-on { color: var(--accent); font-weight: 600; }
  .fx { color: var(--good); }
  .btn { justify-self: start; }
</style>

<script lang="ts">
  // Ruhige Zeile (Punkte 291 und 293, v0.76.0): Piktogramm, Name mit kleiner Stufe, eine Zeile Wirkung, rechts der Knopf.
  // Tippen auf den Namen klappt die Erklärung auf. Name und Wirkung brechen nie um.
  // In `.qcards` steht jede Zeile in einem eigenen Kasten, in `.qlist` trennt sie nur eine Linie (Stile in app.css).
  import type { Snippet } from 'svelte';
  let { icon, title, lvl = '', mark = '', extra, sub, buy, info, rec = false, dim = false, focus, below }: {
    icon: Snippet; title: string; lvl?: string | number; /** empfohlen wofür, z. B. „Angriff“: Marke hinter dem Namen */ mark?: string;
    /** Abzeichen hinter dem Namen (Auto) */ extra?: Snippet; sub?: Snippet; buy?: Snippet; info?: Snippet; rec?: boolean; dim?: boolean; focus?: string;
    /** immer sichtbare Zusatzzeile, z. B. die Mengenwahl */ below?: Snippet;
  } = $props();
  let open = $state(false);
</script>

<div class="qr" class:rec class:dim data-focus={focus}>
  <div class="ql">
    <button class="qn" disabled={!info} aria-expanded={info ? open : undefined} onclick={() => (open = !open)}>
      <span class="qi">{@render icon()}</span>
      <span class="qt">
        <span class="q1"><b>{title}</b>{#if lvl !== ''}<small class="num">{lvl}</small>{/if}{#if mark}<span class="qm1"><span class="wide">{mark} ·{' '}</span>empfohlen</span>{/if}{@render extra?.()}</span>
        {#if sub}<span class="q2 num">{@render sub()}</span>{/if}
      </span>
    </button>
    {@render buy?.()}
  </div>
  {@render below?.()}
  {#if open && info}<div class="qx small">{@render info()}</div>{/if}
</div>

<style>
  .ql { display: flex; align-items: center; gap: 8px; }
  .qn { flex: 1; min-width: 0; display: flex; align-items: center; gap: 9px; padding: 0; min-height: 38px; border: 0; background: none; color: var(--ink); text-align: left; }
  .qn:disabled { cursor: default; }
  .qi { flex: none; display: grid; place-items: center; }
  .qt { min-width: 0; flex: 1; display: grid; gap: 1px; }
  .q1 { display: flex; align-items: baseline; gap: 5px; min-width: 0; white-space: nowrap; line-height: 1.25; }
  .q1 b { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 0.92rem; }
  .q1 small { flex: none; font-size: 0.78rem; font-weight: 600; color: var(--ink-2); }
  .qm1 { flex: none; font-size: 0.72rem; font-weight: 600; color: var(--good); }
  .q2 { display: block; font-size: 0.76rem; line-height: 1.3; color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .qx { margin-top: 5px; padding-top: 6px; border-top: 1px dashed var(--line-soft); display: grid; gap: 4px; line-height: 1.42; color: var(--ink-2); }
  @media (max-width: 390px) { .wide { display: none; } .q1 b { font-size: 0.87rem; } .q2 { font-size: 0.74rem; } .qn { gap: 7px; } }
  .dim > .ql .qn { opacity: 0.6; }
</style>

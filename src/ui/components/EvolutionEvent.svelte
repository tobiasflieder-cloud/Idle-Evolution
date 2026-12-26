<script lang="ts">
  // Großes Ereignis beim Stufenwechsel: Die Kernhülle schließt sich um das Nukleoid (Evolution zum
  // Proto-Eukaryoten). Gleiches Muster für die Endosymbiose: Das Alphaproteobakterium wandert in die
  // Zelle und wird von einer Membran umschlossen. Bei „Animationen reduzieren“ steht das Endbild sofort da.
  import { store } from '../game.svelte';
  import { sfx } from '../sound';

  // Stufe 3 (Eukaryot): Aktomyosin macht die Zelle formbar, sie streckt Scheinfüßchen aus
  const kind = $derived(store.evolving ? (store.s.prestige.stage >= 4 ? 'evo4' : store.s.prestige.stage >= 3 ? 'evo3' : 'evo') : store.endosymbiosis ? 'endo' : null);
  $effect(() => { if (kind) sfx('prestige'); });
  function close() {
    store.evolving = false;
    store.endosymbiosis = false;
    store.tab = 'zelle';
  }
</script>

{#if kind}
  <div class="ev" role="dialog" aria-modal="true" aria-label={kind === 'evo4' ? 'Evolution zum Zellverbund' : kind === 'evo3' ? 'Evolution zum Eukaryoten' : kind === 'evo' ? 'Evolution zum Proto-Eukaryoten' : 'Endosymbiose'}>
    <div class="box">
      <svg viewBox="0 0 240 170" class="anim" aria-hidden="true">
        {#if kind === 'evo4'}
          <!-- Einzelne Amöben kriechen zusammen und haften aneinander -->
          {#each [[120, 82, 34, 'var(--cell-line)', 0, 0], [70, 60, 26, 'var(--r-biomasse)', -46, -34], [172, 62, 26, 'var(--r-atp)', 46, -34], [78, 116, 25, 'var(--r-lipid)', -46, 34], [166, 116, 25, 'var(--r-camp)', 46, 34]] as const as [x, y, r, c, dx, dy] (x)}
            <g class="join" style:--dx="{dx}px" style:--dy="{dy}px">
              <ellipse cx={x} cy={y} rx={r * 1.12} ry={r} fill="var(--cell-plasma-2)" stroke={c} stroke-width="1.8" />
              <circle cx={x} cy={y} r={r * 0.32} fill="var(--cell-dna)" fill-opacity="0.25" stroke="var(--cell-dna)" stroke-width="1.4" />
            </g>
          {/each}
        {:else if kind === 'evo3'}
          <!-- Die Zelle wird formbar: Scheinfüßchen wachsen, innen ein Netz aus Aktinfäden -->
          <path class="cellgrow" d="M40 88 C 30 50 70 26 112 30 C 150 22 196 40 200 80 C 222 92 232 112 214 124 C 196 140 160 150 118 148 C 70 152 46 126 40 88 Z" fill="var(--cell-plasma-2)" stroke="var(--cell-line)" stroke-width="1.6" />
          <path class="er" d="M200 82 C 220 80 236 92 234 104" fill="none" stroke="var(--cell-line)" stroke-width="1.6" pathLength="100" />
          <circle cx="104" cy="86" r="24" fill="var(--cell-dna)" fill-opacity="0.12" stroke="var(--cell-dna)" stroke-width="1.8" />
          <rect x="138" y="100" width="34" height="15" rx="7.5" fill="var(--r-glukose)" fill-opacity="0.22" stroke="var(--r-glukose)" stroke-width="1.4" />
          <path d="M144 104 q 4 6 8 0 t 8 0 t 8 0" fill="none" stroke="var(--r-glukose)" stroke-width="1" />
          <g class="actin" stroke="var(--r-beutereste)" stroke-width="1.1" fill="none">
            <path class="er" d="M150 60 L 200 84 M 165 52 L 210 96 M 176 70 L 222 108 M 186 60 L 192 76 M 200 72 L 212 88" pathLength="100" />
          </g>
        {:else if kind === 'evo'}
          <!-- Zelle wird größer und runder, keine Wand -->
          <path class="cellgrow" d="M30 85 C 26 40 80 14 125 16 C 180 18 214 40 214 86 C 216 134 176 156 120 156 C 64 158 34 130 30 85 Z" fill="var(--cell-plasma-2)" stroke="var(--cell-line)" stroke-width="1.6" />
          <!-- Nukleoid -->
          <path d="M104 86 c -8 -20 24 -26 28 -8 s -24 22 -32 4 s 22 -26 32 -10 s -8 24 -28 14" fill="none" stroke="var(--cell-dna)" stroke-width="1.6" />
          <!-- Kernhülle: zwei Membranen schließen sich -->
          <circle class="env e1" cx="116" cy="84" r="30" fill="none" stroke="var(--cell-dna)" stroke-width="2" pathLength="100" />
          <circle class="env e2" cx="116" cy="84" r="35" fill="none" stroke="var(--cell-dna)" stroke-width="1.4" pathLength="100" />
          <!-- Raues ER wächst aus der Kernhülle -->
          <path class="er" d="M80 60 A 45 45 0 0 0 80 108" fill="none" stroke="var(--cell-ribo)" stroke-width="1.6" pathLength="100" />
          <path class="er er2" d="M74 52 A 54 54 0 0 0 74 116" fill="none" stroke="var(--cell-ribo)" stroke-width="1.6" pathLength="100" />
        {:else}
          <path d="M20 85 C 16 40 70 14 115 16 C 170 18 204 40 204 86 C 206 134 166 156 110 156 C 54 158 24 130 20 85 Z" fill="var(--cell-plasma-2)" stroke="var(--cell-line)" stroke-width="1.6" />
          <circle cx="90" cy="84" r="26" fill="var(--cell-dna)" fill-opacity="0.12" stroke="var(--cell-dna)" stroke-width="1.6" />
          <!-- Alphaproteobakterium wandert hinein und wird umschlossen -->
          <g class="alpha">
            <rect x="-17" y="-8" width="34" height="16" rx="8" fill="var(--r-glukose)" fill-opacity="0.25" stroke="var(--r-glukose)" stroke-width="1.6" />
            <path d="M-10 -3v6M-4 3v-6M2 -3v6M8 3v-6" stroke="var(--r-glukose)" stroke-width="1.1" />
            <path class="vac" d="M-22 0 a 22 13 0 1 0 44 0 a 22 13 0 1 0 -44 0" fill="none" stroke="var(--cell-line)" stroke-width="1.2" pathLength="100" />
          </g>
        {/if}
      </svg>
      {#if kind === 'evo4'}
        <h2>Evolution: Zellverbund</h2>
        <p class="small">Das Haftprotein <b>csA</b> hält Nachbarzellen zusammen: Aus einer Zelle werden viele, die sich die Arbeit teilen, wie bei der Amöbe <i>Dictyostelium</i>.</p>
        <p class="small muted">DNA, Genomgröße, alle Gene, das Mitochondrium, Endosymbionten und das Labor bleiben, alles andere wird neu aufgebaut. Neu: <b>Zelltypen</b>, der Botenstoff <b>cAMP</b>, die <b>Reichweite</b> mit Lebensräumen und Fruchtkörpern, ein vierter Stammbaum und neue Gegner bis zu Dictyostelium caveatum.</p>
      {:else if kind === 'evo3'}
        <h2>Evolution: Eukaryot</h2>
        <p class="small">Aktinfäden und Myosin-Motoren machen die Zelle <b>formbar</b>: Sie kriecht mit Scheinfüßchen und kann Beute umfließen. Zusammen mit dem Mitochondrium ist sie ein echter <b>Eukaryot</b>.</p>
        <p class="small muted">DNA, Genomgröße, die Gene der Stammbäume 1 und 2 und das Mitochondrium bleiben, alles andere wird neu aufgebaut. Neu: <b>Globine</b> für mehr ATP aus der Zellatmung, die <b>Sauerstoffkatastrophe</b>, <b>Endosymbionten</b>, <b>Lysosomen</b> mit Hydrolasen, das <b>glatte ER</b>, ein dritter Stammbaum und neue Gegner bis zum Mimivirus.</p>
      {:else if kind === 'evo'}
        <h2>Evolution: Proto-Eukaryot</h2>
        <p class="small">Eine Doppelmembran schließt sich um das Erbgut: der <b>Zellkern</b>. Aus ihr wächst das <b>raue ER</b>, die Zelle wird viel größer und verliert ihre starre Wand.</p>
        <p class="small muted">Alle Gene und die DNA bleiben. Die Strukturen werden umgebaut und neu gekauft. Neu: <b>Lipide</b> als Baumaterial, der <b>Golgi-Apparat</b>, ein eigener Stammbaum und neue Gegner. Ab jetzt beginnt jede Generation als Proto-Eukaryot.</p>
      {:else}
        <h2>Endosymbiose</h2>
        <p class="small">Das Alphaproteobakterium wird aufgenommen, aber nicht verdaut. Es lebt in der Zelle weiter und wird zum <b>Mitochondrium</b>.</p>
        <p class="small muted">Ab sofort und in jeder weiteren Generation: <b>Zellatmung</b> statt Gärung, rund 30 statt 2 ATP pro Glukose, Biomasse ×1,5.</p>
      {/if}
      <button class="btn violet" onclick={close}>Weiter</button>
    </div>
  </div>
{/if}

<style>
  .ev { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: 16px; background: color-mix(in srgb, var(--paper) 88%, transparent); }
  .box {
    width: min(100%, 420px); display: grid; gap: 8px; justify-items: center; text-align: center;
    background: var(--paper-2); border: 1.5px solid var(--violet); border-radius: 26px 30px 26px 31px / 30px 26px 31px 26px;
    padding: 16px; box-shadow: 0 0 24px color-mix(in srgb, var(--violet) 40%, transparent);
  }
  .anim { width: 100%; max-width: 320px; }
  h2 { margin: 0; }
  p { margin: 0; line-height: 1.45; }
  .cellgrow { transform-box: fill-box; transform-origin: center; animation: grow 2.4s ease-out both; }
  @keyframes grow { from { transform: scale(0.7, 0.55); } to { transform: scale(1, 1); } }
  .join { animation: join 2.4s ease-out both; }
  @keyframes join { from { transform: translate(var(--dx), var(--dy)); opacity: 0.4; } to { transform: none; opacity: 1; } }
  .env { stroke-dasharray: 100; stroke-dashoffset: 100; animation: draw 2s ease-in-out forwards; }
  .e1 { animation-delay: 0.6s; }
  .e2 { animation-delay: 1s; stroke-dasharray: 6 1.5; }
  .er { stroke-dasharray: 100; stroke-dashoffset: 100; animation: draw 1.4s ease-out forwards 2.2s; }
  .er2 { animation-delay: 2.6s; }
  @keyframes draw { to { stroke-dashoffset: 0; } }
  .e2 { stroke-dashoffset: 0; opacity: 0; animation: fade 1s ease-out forwards 1.6s; }
  @keyframes fade { to { opacity: 1; } }
  .alpha { animation: enter 2.6s ease-in-out forwards; }
  @keyframes enter { from { transform: translate(260px, 80px); } to { transform: translate(152px, 92px); } }
  .vac { stroke-dasharray: 100; stroke-dashoffset: 100; animation: draw 1.2s ease-out forwards 2.4s; }
  /* Ohne Animationen (Systemeinstellung oder Energiesparmodus) steht das Endbild sofort da */
  @media (prefers-reduced-motion: reduce) {
    .alpha { transform: translate(152px, 92px); }
    .env, .er, .vac { stroke-dashoffset: 0; }
    .e2 { opacity: 1; }
  }
  :global(:root.calm) .alpha { transform: translate(152px, 92px); }
  :global(:root.calm) .env, :global(:root.calm) .er, :global(:root.calm) .vac { stroke-dashoffset: 0; }
  :global(:root.calm) .e2 { opacity: 1; }
</style>

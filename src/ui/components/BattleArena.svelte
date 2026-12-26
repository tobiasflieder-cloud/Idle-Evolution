<script lang="ts">
  // Kampfbildschirm (Feedback 73, 79): eigene Jägerzellen mit sichtbaren Merkmalen, biologisch geformte Gegner
  // und Bosse, dezente Animationen (Schwimmen, Vorstoß, Treffer, Toxin, Schadenszahlen, Lyse, Siegesleuchten).
  // Bei „Animationen reduzieren“ (Systemeinstellung) laufen keine Animationen und keine Schadenszahlen.
  import { store } from '../game.svelte';
  import { creatureStats, waveOf, stageOf, fighters } from '../../core/tick';
  import { fmt } from '../../core/num';
  import { hunter, hunter2, hunter3, hunter4, foe, boss, foeColor, asgard, alpha, wimper, mimi, myxo, caveatum } from '../combatArt';
  import { ASGARD, ALPHA, WIMPER, MIMI, MYXO, CAVEATUM } from '../../core/data';

  const s = $derived(store.s);
  const r = $derived(s.run);
  const b = $derived(r.battle);
  const w = $derived(waveOf(s, b.wave));
  const stage = $derived(stageOf(s));
  const color = $derived(foeColor(b.wave, w.boss));
  const look = $derived({ ...r.traits, lysozym: r.cEnz?.lysozym ?? 0, katalase: r.cEnz?.katalase ?? 0 });
  const hunterSvg = $derived(stage >= 4 ? hunter4(look) : stage === 3 ? hunter3(look) : stage === 2 ? hunter2(look) : hunter(look));
  const foeSvg = $derived(w.boss ? boss(w.name, color) : foe(w.name, color));
  /** Bosse mit Porträt: Asgard-Archaeon (Stufe 1), Alphaproteobakterium (Stufe 2), Wimpertierchen und Mimivirus (Stufe 3), Myxococcus und D. caveatum (Stufe 4) */
  const portrait = $derived(stage === 1 && b.wave === ASGARD.wave ? { img: 'bosses/asgard.webp', svg: asgard() }
    : stage === 2 && b.wave === ALPHA.wave ? { img: 'bosses/alphaproteobakterium.webp', svg: alpha() }
    : stage === 3 && b.wave === WIMPER.wave ? { img: 'bosses/wimpertierchen.webp', svg: wimper() }
    : stage === 3 && b.wave === MIMI.wave ? { img: 'bosses/mimivirus.webp', svg: mimi() }
    : stage === 4 && b.wave === MYXO.wave ? { img: 'bosses/myxococcus.webp', svg: myxo() }
    : stage === 4 && b.wave === CAVEATUM.wave ? { img: 'bosses/dictyostelium-caveatum.webp', svg: caveatum() } : null);
  const scale = $derived(1 + Math.min(0.35, (b.wave - 1) * 0.01));

  const fighting = $derived(s.settings.fighting && fighters(s) > 0 && b.active && b.cooldown <= 0 && b.enemyHp > 0);
  const won = $derived(b.cooldown > 0 && b.enemyHp <= 0);
  const lost = $derived(b.cooldown > 0 && b.squadHp <= 0);

  const nHunters = $derived(Math.min(6, fighters(s)));
  const hunterAlive = (i: number) => b.squadMaxHp <= 0 || i / Math.max(1, nHunters) < b.squadHp / b.squadMaxHp;
  const foeSlots = [[205, 30], [245, 22], [282, 38], [222, 76], [265, 82]];
  const foeAlive = (i: number) => b.enemyMaxHp <= 0 || i / 5 < b.enemyHp / b.enemyMaxHp;

  // Aufsteigende Schadenszahlen
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let floats = $state<{ id: number; x: number; y: number; text: string }[]>([]);
  let uid = 0;
  $effect(() => {
    if (reduce) return;
    const t = setInterval(() => {
      if (!fighting) return;
      const cs = creatureStats(s);
      const dmg = fighters(s) * cs.dps * Math.max(0.05, s.live.sinkEff.kampf) * 0.8;
      const [x, y] = w.boss ? [235 + Math.random() * 30, 40 + Math.random() * 25] : foeSlots[Math.floor(Math.random() * 5)];
      const id = ++uid;
      floats = [...floats.slice(-5), { id, x, y: y - 8, text: `−${fmt(dmg)}` }];
      setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 1000);
    }, 800);
    return () => clearInterval(t);
  });
</script>

<svg viewBox="0 0 300 110" class="arena" class:fighting class:won class:lost aria-hidden="true">
  <defs>
    <radialGradient id="softfade" cx="50%" cy="50%" r="50%">
      <stop offset="0.55" stop-color="#fff" stop-opacity="1" />
      <stop offset="1" stop-color="#fff" stop-opacity="0" />
    </radialGradient>
    <mask id="softedge" maskContentUnits="userSpaceOnUse"><rect x="186" y="-6" width="122" height="122" fill="url(#softfade)" /></mask>
    <radialGradient id="winglow" cx="70%" cy="50%" r="60%">
      <stop offset="0" stop-color="var(--r-biomasse)" stop-opacity=".35" />
      <stop offset="1" stop-color="var(--r-biomasse)" stop-opacity="0" />
    </radialGradient>
  </defs>
  {#if won}<rect class="glowbg" x="0" y="0" width="300" height="110" fill="url(#winglow)" />{/if}

  <!-- Eigene Jägerzellen -->
  {#each Array(nHunters) as _, i}
    {@const x = 24 + (i % 2) * 52 + (Math.floor(i / 2) % 2) * 12}
    {@const y = 20 + Math.floor(i / 2) * 34}
    <g transform="translate({x} {y}) scale(0.85)" opacity={hunterAlive(i) ? 1 : 0.18}>
      <g class="swim" style:animation-delay="{i * -0.7}s">
        <g class="lunge" style:animation-delay="{i * -0.25}s">{@html hunterSvg}</g>
      </g>
    </g>
  {/each}

  <!-- Toxin-Partikel fliegen zum Gegner -->
  {#if fighting && r.traits.toxin > 0}
    {#each Array(Math.min(6, 2 + Math.floor(r.traits.toxin / 5))) as _, i}
      <circle class="tox" style:animation-delay="{i * -0.35}s" cx="120" cy={30 + (i % 3) * 22} r="1.6" fill="var(--rose)" />
    {/each}
  {/if}

  <!-- Gegner -->
  {#if b.enemyMaxHp > 0 && (b.enemyHp > 0 || won)}
    {#if portrait}
      <!-- Endboss: Porträt mit weichem Rand (radiale Maske) und die leuchtende Figur darüber -->
      <g class="swim slow" class:lyse={won}>
        <image href={portrait.img} x="186" y="-6" width="122" height="122" mask="url(#softedge)" preserveAspectRatio="xMidYMid slice" />
        <g transform="translate(247 55) scale(1.25)" class="hitfx" opacity="0.55">{@html portrait.svg}</g>
      </g>
    {:else if w.boss}
      <g transform="translate(245 55) scale({scale})">
        <g class="swim slow" class:lyse={won}><g class="hitfx">{@html foeSvg}</g></g>
      </g>
    {:else}
      {#each foeSlots as [x, y], i}
        {#if foeAlive(i) || won}
          <g transform="translate({x} {y}) scale({scale})">
            <g class="swim" class:lyse={won} style:animation-delay="{i * -0.6}s"><g class="hitfx" style:animation-delay="{i * -0.2}s">{@html foeSvg}</g></g>
          </g>
        {/if}
      {/each}
    {/if}
    {#if won}
      {#each Array(10) as _, i}
        <circle class="frag" style:--dx="{Math.cos(i * 0.63) * 26}px" style:--dy="{Math.sin(i * 0.63) * 18}px" cx={w.boss ? 245 : 240} cy="55" r="1.4" fill={color} />
      {/each}
    {/if}
  {/if}

  {#each floats as f (f.id)}
    <text class="dmg" x={f.x} y={f.y} text-anchor="middle">{f.text}</text>
  {/each}
</svg>

<style>
  .arena { width: 100%; height: auto; display: block; margin: 4px 0; overflow: visible; }
  /* Weiche Daueranimationen (Feedback 94): nur transform/opacity, laufen auf dem Grafikchip; im Energiesparmodus ganz aus */
  .swim { animation: swim 3.2s ease-in-out infinite; }
  .swim.slow { animation-duration: 5s; }
  @keyframes swim { 0%, 100% { transform: translate(0, 0) rotate(0deg); } 50% { transform: translate(1.5px, -2px) rotate(-2deg); } }
  .fighting .lunge { animation: lunge 1.2s ease-in-out infinite; }
  @keyframes lunge { 0%, 60%, 100% { transform: translateX(0); } 75% { transform: translateX(7px); } }
  .fighting .hitfx { animation: hit 0.8s ease-in-out infinite; }
  @keyframes hit { 0%, 70%, 100% { opacity: 1; } 80% { opacity: 0.45; } }
  .tox { animation: tox 1.4s linear infinite; }
  @keyframes tox { from { transform: translateX(0); opacity: 0.9; } to { transform: translateX(80px); opacity: 0; } }
  .dmg { font: 700 9px var(--sans); fill: var(--ink); paint-order: stroke; stroke: var(--paper); stroke-width: 2px; animation: rise 1s ease-out forwards; }
  @keyframes rise { from { transform: translateY(0); opacity: 1; } to { transform: translateY(-14px); opacity: 0; } }
  .lyse { animation: lyse 1.1s ease-out forwards; transform-box: fill-box; transform-origin: center; }
  @keyframes lyse { from { transform: scale(1); opacity: 1; } to { transform: scale(1.6); opacity: 0; } }
  .frag { animation: frag 1.1s ease-out forwards; }
  @keyframes frag { from { transform: translate(0, 0); opacity: 1; } to { transform: translate(var(--dx), var(--dy)); opacity: 0; } }
  .glowbg { animation: winglow 1.4s ease-out forwards; }
  @keyframes winglow { from { opacity: 0; } 30% { opacity: 1; } to { opacity: 0.4; } }
  .lost .swim { animation-duration: 6s; }
  :global(.flag) { transform-box: fill-box; transform-origin: left center; }
  .fighting :global(.flag) { animation: wig 0.5s ease-in-out infinite alternate; }
  @keyframes wig { from { transform: skewY(-8deg); } to { transform: skewY(8deg); } }
  :global(.prot) { transform-box: fill-box; transform-origin: center; animation: prot 4s ease-in-out infinite alternate; }
  @keyframes prot { from { transform: rotate(-4deg) scale(0.97); } to { transform: rotate(4deg) scale(1.04); } }
  :global(.cloud) { animation: cloud 2.4s ease-in-out infinite; }
  @keyframes cloud { 50% { opacity: 0.3; transform: translate(2px, -2px); } }
  @media (prefers-reduced-motion: reduce) {
    .swim, .lunge, .hitfx, .tox, .lyse, .frag, .glowbg, :global(.flag), :global(.cloud), :global(.prot) { animation: none !important; }
  }
</style>

<script lang="ts">
  // Kurzes Intro, wenn die Welle eines Endbosses zum ersten Mal erreicht wird (Feedback 84):
  // Stufe 1 das Asgard-Archaeon, Stufe 2 das Alphaproteobakterium, Stufe 3 das Wimpertierchen (Mitte) und das Mimivirus (Finale),
  // Stufe 4 der Myxococcus-Fruchtkörper (Mitte) und Dictyostelium caveatum (Finale).
  import { store, jumpTo } from '../game.svelte';
  import { ASGARD, ALPHA, WIMPER, MIMI, MYXO, CAVEATUM } from '../../core/data';
  import Vesicle from './Vesicle.svelte';

  const s = $derived(store.s);
  const b = $derived(s.run.battle);
  const stage = $derived(s.prestige.stage ?? 1);
  const boss = $derived(stage >= 4
    ? (!s.prestige.myxo
      ? { ...MYXO, img: 'bosses/myxococcus.webp', alt: 'Fruchtkörper von Myxococcus xanthus, voller runder Sporen', sub: 'Zwischenboss des Zellverbunds', note: 'Ein Sieg reicht und bleibt für alle Generationen. Danach geht es weiter Richtung Welle ' + CAVEATUM.wave + '.', reachedFlag: store.myxoReached, seen: s.settings.seenMyxo, won: s.prestige.myxo }
      : { ...CAVEATUM, img: 'bosses/dictyostelium-caveatum.webp', alt: 'Dictyostelium caveatum umschließt eine kleinere Amöbe', sub: 'Finale des Zellverbunds', note: 'Ein Sieg reicht und bleibt für alle Generationen.', reachedFlag: store.caveatumReached, seen: s.settings.seenCaveatum, won: s.prestige.caveatum })
    : stage === 3
    ? (!s.prestige.wimper
      ? { ...WIMPER, img: 'bosses/wimpertierchen.webp', alt: 'Wimpertierchen mit dichtem Wimpernkleid und Zellmund', sub: 'Zwischenboss des Eukaryoten', note: 'Ein Sieg reicht und bleibt für alle Generationen. Danach geht es weiter Richtung Welle ' + MIMI.wave + '.', reachedFlag: store.wimperReached, seen: s.settings.seenWimper, won: s.prestige.wimper }
      : { ...MIMI, img: 'bosses/mimivirus.webp', alt: 'Mimivirus: großes Kapsid mit dichtem Fasermantel', sub: 'Finale des Eukaryoten', note: 'Ein Sieg reicht und bleibt für alle Generationen. Danach ist der Schritt zum Zellverbund möglich (Gen csaA).', reachedFlag: store.mimiReached, seen: s.settings.seenMimi, won: s.prestige.mimi })
    : stage === 2
    ? { ...ALPHA, img: 'bosses/alphaproteobakterium.webp', alt: 'Alphaproteobakterium mit Doppelmembran und Geißel', sub: 'Finale des Proto-Eukaryoten', note: 'Ein Sieg reicht und bleibt für alle Generationen. Mit dem Gen Mitochondrium wird es aufgenommen statt verdaut.', reachedFlag: store.alphaReached, seen: s.settings.seenAlpha, won: s.prestige.alpha }
    : { ...ASGARD, img: 'bosses/asgard.webp', alt: 'Asgard-Archaeon mit verzweigten Ausstülpungen', sub: 'Endboss der Bakterienzeit', note: 'Ein Sieg reicht und bleibt für alle Generationen. Erst danach ist die Kernhülle möglich.', reachedFlag: store.asgardReached, seen: s.settings.seenAsgard, won: s.prestige.asgard });
  // Erreicht: gerade auf der Boss-Welle, oder dort verloren und jetzt eine Welle davor beim Beute sammeln (auch nach Offline-Zeit)
  const reached = $derived(boss.reachedFlag || b.wave === boss.wave || b.bossWait === boss.wave || (b.wave === boss.wave - 1 && b.farm > 0));
  const show = $derived(reached && !boss.seen && !boss.won);
  function close() {
    if (stage >= 4) { if (!s.prestige.myxo) s.settings.seenMyxo = true; else s.settings.seenCaveatum = true; }
    else if (stage === 3) { if (!s.prestige.wimper) s.settings.seenWimper = true; else s.settings.seenMimi = true; }
    else if (stage === 2) s.settings.seenAlpha = true;
    else s.settings.seenAsgard = true;
  }
</script>

{#if show}
  <Vesicle onclose={close}>
    <div class="intro">
      <div class="portrait"><img src={boss.img} alt={boss.alt} /></div>
      <div class="small muted">Welle {boss.wave} · {boss.sub}</div>
      <h2>{boss.name}</h2>
      <p class="small">{boss.info}</p>
      <p class="small faint">{boss.note}</p>
      <!-- Feedback 107: springt in den Kampf-Tab zur pausierten Boss-Welle -->
      <button class="btn rose" onclick={() => { close(); jumpTo('kampf', 'wave'); }}>Zum Kampf</button>
    </div>
  </Vesicle>
{/if}

<style>
  .intro { display: grid; gap: 6px; justify-items: center; text-align: center; }
  .portrait { width: min(70vw, 260px); aspect-ratio: 1; }
  /* Kanten weich auslaufen lassen: runde Maske statt Quadrat */
  .portrait img {
    width: 100%; height: 100%; object-fit: cover; display: block;
    -webkit-mask-image: radial-gradient(circle at 50% 50%, #000 52%, transparent 71%);
    mask-image: radial-gradient(circle at 50% 50%, #000 52%, transparent 71%);
  }
  p { margin: 0; line-height: 1.45; }
</style>

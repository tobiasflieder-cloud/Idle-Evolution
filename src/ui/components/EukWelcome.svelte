<script lang="ts">
  // Punkt 274c: Willkommens-Bildschirm der Stufen Eukaryot und Zellverbund (v0.69.0). Einmal beim Eintritt, später im Reiter Evolution wieder zu öffnen.
  import { store } from '../game.svelte';
  import Vesicle from './Vesicle.svelte';
  import Icon from './Icon.svelte';
  import SymbiontIcon from './SymbiontIcon.svelte';

  let { ready = true }: { ready?: boolean } = $props();
  const s = $derived(store.s);
  const verbund = $derived((s.prestige.stage ?? 1) >= 4);
  const first = $derived(ready && (verbund ? !s.settings.seenVerbund : (s.prestige.stage ?? 1) >= 3 && !s.settings.seenEuk) && !store.evolving && !store.offline);
  const show = $derived(first || store.eukWelcome);
  function close() { if (verbund) store.s.settings.seenVerbund = true; else store.s.settings.seenEuk = true; store.eukWelcome = false; }

  type Item = { icon: string; name: string; text: string; gene?: string };
  /** gene: kommt erst über den Stammbaum */
  const EUK: Item[] = [
    { icon: 'sauerstoff', name: 'Sauerstoff', text: 'Bald reichern Cyanobakterien die Umwelt mit O₂ an: Die Mitochondrien veratmen mehr Zucker.' },
    { icon: 'kampf', name: 'Neue Gegner', text: 'Viren, Mykobakterien, Amöben, ein Wimpertierchen und am Ende das Mimivirus.' },
    { icon: 'symb', name: 'Endosymbionten', text: 'Manche besiegten Bosse kannst du aufnehmen. Sie leben für immer in deiner Zelle und helfen ihr.' },
    { icon: 'zellkern', name: 'Zellkern', text: 'Dein Erbgut liegt geschützt im Kern mit Kernporen und Nukleolus.' },
    { icon: 'gen', name: 'Stammbaum 3', text: 'Neue Gene ohne Wartezeit: Nur die DNA zählt.' },
    { icon: 'globin', name: 'Globine', text: 'Halten Sauerstoff bereit: mehr ATP aus der Zellatmung.', gene: 'globine' },
    { icon: 'lysosom', name: 'Lysosomen und Hydrolasen', text: 'Verdauen Beute und bezahlen neue Kampf-Upgrades.', gene: 'vatpase' },
    { icon: 'eukaryot', name: 'Phagozytose', text: 'Kleine Gegner werden einfach verschlungen.', gene: 'arp23' },
  ];
  const VERBUND: Item[] = [
    { icon: 'verbund', name: 'Verbund', text: 'Der Reiter Zelle heißt jetzt Verbund. Der Kern ist das, was du kennst: Jeder Ausbau gilt für alle Kernzellen.' },
    { icon: 'fress', name: 'Zelltypen', text: 'Fress-, Energie-, Speicher-, Signal-, Wander- und Schutzzellen teilen sich die Arbeit. Zellteilung kostet Biomasse.' },
    { icon: 'camp', name: 'cAMP', text: 'Der Botenstoff hungernder Amöben. Signalzellen bilden ihn, er bezahlt die Stufen der Zelltypen.' },
    { icon: 'gen', name: 'Stammbaum 4', text: 'Vier Zweige: Signale, Wanderung, Fruchtkörper und Abwehr, dazu neues Erbgut.' },
    { icon: 'reichweite', name: 'Reichweite', text: 'Wanderzellen besiedeln neue Flächen. Mit der Fläche öffnen sich Lebensräume mit festen Boni.' },
    { icon: 'frucht', name: 'Fruchtkörper', text: 'Bringt viel Fläche auf einmal. Aus seinen Sporen keimt die nächste Generation, mit Startzellen und Startfläche.' },
    { icon: 'mito', name: 'Alles Alte bleibt', text: 'DNA, Gene, Mitochondrium, Endosymbionten und Labor wirken weiter.' },
    { icon: 'schutz', name: 'Kampf im Verbund', text: 'Schutzzellen verteidigen alle gemeinsam, gegen Myxobakterien, Pilzhyphen, Fadenwürmer und Biofilme.' },
  ];
  const NEW = $derived(verbund ? VERBUND : EUK);
  const has = (g?: string) => !g || ((s.prestige.genes as Record<string, number>)[g] ?? 0) > 0;
</script>

{#if show}
  <Vesicle onclose={close}>
    <h2>{verbund ? 'Willkommen im Zellverbund' : 'Willkommen, Eukaryot'}</h2>
    <p class="small muted">Das ist neu in dieser Stufe:</p>
    <div class="list">
      {#each NEW as n (n.name)}
        <div class="it">
          <span class="pic">{#if n.icon === 'symb'}<SymbiontIcon id="chromatophor" size={34} />{:else}<Icon id={n.icon} size={34} />{/if}</span>
          <div class="grow">
            <div><b>{n.name}</b>{#if n.gene}{' '}<span class="chip tiny" class:ok={has(n.gene)}>{has(n.gene) ? '✓ freigeschaltet' : 'im Stammbaum'}</span>{/if}</div>
            <div class="small muted">{n.text}</div>
          </div>
        </div>
      {/each}
    </div>
    <button class="btn green" onclick={close}>Los geht’s</button>
  </Vesicle>
{/if}

<style>
  h2 { margin: 0; }
  p { margin: 2px 0 8px; }
  .list { display: grid; gap: 9px; margin-bottom: 12px; }
  .it { display: flex; gap: 10px; align-items: flex-start; }
  .pic { flex: none; width: 34px; }
  .grow { flex: 1; min-width: 0; line-height: 1.35; }
  .chip { display: inline-block; padding: 1px 7px; border-radius: 9px; border: 1px solid var(--violet); color: var(--violet); white-space: nowrap; }
  .chip.ok { border-color: var(--sage); color: var(--sage); }
</style>

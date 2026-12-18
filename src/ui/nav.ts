// Reiter (Feedback 180, v0.38.0): fünf Reiter Zelle · Stoffwechsel · Kampf · Labor · Evolution, Optionen über das Zahnrad.
// Alte Reiter-Namen (bis v0.37.0: synthese, generation) werden auf die neuen abgebildet, z. B. bei Sprüngen
// aus Tor-Hinweisen, Tipps oder älteren Protokollen.

export type Tab = 'zelle' | 'stoffwechsel' | 'kampf' | 'labor' | 'evolution' | 'optionen' | 'auto';
/** Unterteilung im Reiter Evolution */
export type EvoTab = 'generation' | 'stammbaum' | 'chronik';

const TABS: readonly Tab[] = ['zelle', 'stoffwechsel', 'kampf', 'labor', 'evolution', 'optionen', 'auto'];

/**
 * Reiter-Name (auch alte) → neuer Reiter und ggf. Unterteilung im Reiter Evolution.
 * `focus` 'tree' (Stammbaum) führt in die Unterteilung Stammbaum. Unbekanntes → Zelle.
 */
export function normTab(id: string, focus?: string | null): { tab: Tab; evo?: EvoTab } {
  const t = id === 'synthese' ? 'labor' : id === 'generation' ? 'evolution' : id;
  if (!(TABS as readonly string[]).includes(t)) return { tab: 'zelle' };
  if (t === 'evolution') return { tab: 'evolution', evo: focus === 'tree' ? 'stammbaum' : 'generation' };
  return { tab: t as Tab };
}

/** Glieder des Stoffwechsel-Flussbilds (Feedback 179) */
export type FlowNode = 'umgebung' | 'verdauung' | 'aufnahme' | 'sauerstoff' | 'energie' | 'aufbau' | 'lipide' | 'entgiftung' | 'ribosomen' | 'nukleotide' | 'wachstum' | 'vorrat';

/** Sprungziel (data-focus) im Stoffwechsel → Glied, dessen Ausbau es enthält; null = unverändert */
export function flowNodeFor(focus: string): FlowNode | null {
  if (focus.startsWith('enz-')) return 'verdauung';
  if (focus === 'meta-aaTransport') return 'aufnahme';
  if (focus === 'meta-glykogen' || focus === 'meta-cristae' || focus === 'energy' || focus === 'ferment') return 'energie';
  if (focus === 'meta-lipidtropfen') return 'lipide';
  if (focus === 'meta-qualitaet') return 'vorrat';
  // Feedback 187: Nukleotidsynthese im eigenen Glied
  if (focus === 'meta-denovo' || focus === 'nukleotide') return 'nukleotide';
  if (focus.startsWith('meta-')) return 'aufbau';
  if (focus === 'o2') return 'sauerstoff';
  if (focus === 'tox') return 'entgiftung';
  return null;
}

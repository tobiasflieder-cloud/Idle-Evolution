// Feste Farbe je Ressource. Gilt überall im Spiel: obere Leiste, Kosten, Effekte, Raten.
// Gedämpfte Töne passend zum Lehrbuch-Stil; das Icon steht immer mit dabei,
// damit man die Ressource nicht nur an der Farbe erkennen muss.

export type ResId = 'biomasse' | 'atp' | 'glukose' | 'aminosaeure' | 'protein' | 'beutereste' | 'nukleotid' | 'dna';

export interface ResDef {
  name: string;
  icon: string;
  /** Kräftige Farbe für Rand und Akzente */
  color: string;
  /** Helle Fläche hinter dem Wert */
  soft: string;
}

export const RES: Record<ResId, ResDef> = {
  biomasse: { name: 'Biomasse', icon: 'biomasse', color: '#5f8a4c', soft: '#d6e5c8' },
  atp: { name: 'ATP', icon: 'atp', color: '#c4962c', soft: '#f3e1ad' },
  glukose: { name: 'Glukose', icon: 'glukose', color: '#c0703a', soft: '#f2d6c0' },
  aminosaeure: { name: 'Aminosäuren', icon: 'aminosaeure', color: '#4f7fa8', soft: '#cfe0ee' },
  protein: { name: 'Proteine', icon: 'protein', color: '#7d63a6', soft: '#e1d7ef' },
  beutereste: { name: 'Beutereste', icon: 'beutereste', color: '#a8574c', soft: '#efcfc8' },
  nukleotid: { name: 'Nukleotide', icon: 'nukleotid', color: '#3f8f88', soft: '#c9e6e2' },
  dna: { name: 'DNA', icon: 'dna', color: '#9a4f82', soft: '#efd2e5' },
};

// Feste Farbe je Ressource. Gilt überall im Spiel: obere Leiste, Kosten, Effekte, Raten.
// Farben als CSS-Variablen (app.css), damit sie im hellen und im dunklen Design passen; das Icon steht immer mit dabei,
// damit man die Ressource nicht nur an der Farbe erkennen muss.

export type ResId = 'biomasse' | 'atp' | 'glukose' | 'aminosaeure' | 'protein' | 'enzym' | 'beutereste' | 'nukleotid' | 'dna' | 'lipid' | 'fremdgen' | 'sauerstoff' | 'hydrolase' | 'cofaktor' | 'camp' | 'reichweite';

export interface ResDef {
  name: string;
  icon: string;
  /** Kräftige Farbe für Rand und Akzente */
  color: string;
  /** Helle Fläche hinter dem Wert */
  soft: string;
}

export const RES: Record<ResId, ResDef> = {
  biomasse: { name: 'Biomasse', icon: 'biomasse', color: 'var(--r-biomasse)', soft: 'var(--r-biomasse-soft)' },
  atp: { name: 'ATP', icon: 'atp', color: 'var(--r-atp)', soft: 'var(--r-atp-soft)' },
  glukose: { name: 'Glukose', icon: 'glukose', color: 'var(--r-glukose)', soft: 'var(--r-glukose-soft)' },
  aminosaeure: { name: 'Aminosäuren', icon: 'aminosaeure', color: 'var(--r-aminosaeure)', soft: 'var(--r-aminosaeure-soft)' },
  protein: { name: 'Proteine', icon: 'protein', color: 'var(--r-protein)', soft: 'var(--r-protein-soft)' },
  enzym: { name: 'Enzyme', icon: 'enzym', color: 'var(--r-enzym)', soft: 'var(--r-enzym-soft)' },
  beutereste: { name: 'Beutereste', icon: 'beutereste', color: 'var(--r-beutereste)', soft: 'var(--r-beutereste-soft)' },
  nukleotid: { name: 'Nukleotide', icon: 'nukleotid', color: 'var(--r-nukleotid)', soft: 'var(--r-nukleotid-soft)' },
  dna: { name: 'DNA', icon: 'dna', color: 'var(--r-dna)', soft: 'var(--r-dna-soft)' },
  lipid: { name: 'Lipide', icon: 'lipid', color: 'var(--r-lipid)', soft: 'var(--r-lipid-soft)' },
  // Feedback 136: nur im Kampf-Bildschirm, nicht in der Ressourcenleiste
  fremdgen: { name: 'Fremdgene', icon: 'fremdgen', color: 'var(--r-fremdgen)', soft: 'var(--r-fremdgen-soft)' },
  // Stufe 3 (Eukaryot)
  sauerstoff: { name: 'Sauerstoff', icon: 'sauerstoff', color: 'var(--r-sauerstoff)', soft: 'var(--r-sauerstoff-soft)' },
  hydrolase: { name: 'Hydrolasen', icon: 'hydrolase', color: 'var(--r-hydrolase)', soft: 'var(--r-hydrolase-soft)' },
  // Biosynthese (v0.32.0)
  cofaktor: { name: 'Cofaktoren', icon: 'synthese', color: 'var(--r-cofaktor)', soft: 'var(--r-cofaktor-soft)' },
  // Stufe 4 (Zellverbund, v0.69.0)
  camp: { name: 'cAMP', icon: 'camp', color: 'var(--r-camp)', soft: 'var(--r-camp-soft)' },
  reichweite: { name: 'Reichweite', icon: 'reichweite', color: 'var(--r-reichweite)', soft: 'var(--r-reichweite-soft)' },
};

/**
 * Punkt 228 (v0.56.0): Enzyme zählen in Units (U), gemessen an der katalytischen Aktivität. 1 U setzt 1 µmol Substrat
 * pro Minute um; ein gefaltetes Enzymmolekül bringt viele U, deshalb darf die Zahl größer sein als die der Proteine.
 */
export const RES_UNIT: Partial<Record<ResId, string>> = { enzym: 'U' };
/** Wert in Zahl und Rest zerlegen, damit die Einheit dazwischen steht: „12,8 G/s“ → [„12,8 G“, „/s“] */
export function splitRate(v: string): [string, string] {
  return v.endsWith('/s') ? [v.slice(0, -2), '/s'] : [v, ''];
}
/** Text mit Einheit, z. B. „12,8 G U/s“ */
export function withUnit(res: ResId, v: string): string {
  const u = RES_UNIT[res];
  if (!u) return v;
  const [a, b] = splitRate(v);
  return `${a} ${u}${b}`;
}

/** Icons der Strukturen je Stufe (ab Stufe 2: eukaryotische Gegenstücke) */
const ICON2: Record<string, string> = { nukleoid: 'zellkern', ribosom: 'er', geissel: 'geissel2' };
export function structIcon(id: string, stage: number): string {
  return stage >= 2 ? ICON2[id] ?? id : id;
}

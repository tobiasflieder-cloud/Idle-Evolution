// Endosymbionten der Stufe 3 (Punkt 274e): besiegte Bosse, die aufgenommen statt verdaut werden

export type SymbiontId = 'chromatophor' | 'chlorella' | 'nitroplast';
export interface SymbiontDef {
  id: SymbiontId;
  name: string;
  /** Was aufgenommen wird (Text auf der Karte nach dem Boss-Sieg) */
  guest: string;
  /** Boss-Welle der Stufe 3, nach deren Sieg das Aufnehmen möglich ist */
  wave: number;
  /** Wirkung je Stufe, additiv: 1 + per × Stufe */
  per: number;
  /** Worauf die Wirkung zielt */
  effect: string;
  /** Kurze Erklärung (Karte) und das echte Vorbild (Bereich „Endosymbionten“) */
  info: string;
  real: string;
  /** Farbe in Karte und Zellansicht (r,g,b) */
  color: string;
}
/**
 * v0.72.0 (Punkte 280, 282): Gentransfer. Gene der Endosymbionten wandern in den Zellkern: DNA beim Wechsel +per je
 * Aufwertung (alle Symbionten zusammen, addiert). So bringt jeder Sieg über einen Symbiont-Boss in jeder Generation DNA.
 */
export const SYMB_DNA = { per: 0.06 };
/**
 * Alle drei Vorbilder gibt es wirklich. Viren, Mykobakterien, Legionellen (Parasiten von Amöben) und Räuber-Amöben eignen
 * sich nicht als Symbionten. Dauerhaft wie das Mitochondrium; je Generation höchstens eine Stufe, ohne Höchststufe.
 */
export const SYMBIONTS: SymbiontDef[] = [
  {
    id: 'chromatophor', name: 'Chromatophor', guest: 'Ein Cyanobakterium aus der Matte', wave: 15, per: 0.15, effect: 'Zuckeraufnahme', color: '60,205,195',
    info: 'Das Cyanobakterium betreibt in deiner Zelle weiter Fotosynthese und gibt Zucker ab.',
    real: 'Die Amöbe Paulinella hat vor etwa 100 Millionen Jahren ein Cyanobakterium aufgenommen, unabhängig von den Chloroplasten der Pflanzen. Daraus wurde ihr Chromatophor: Er macht aus Licht und CO₂ Zucker für die Zelle.',
  },
  {
    id: 'chlorella', name: 'Chlorella', guest: 'Die Grünalgen des Wimpertierchens', wave: 20, per: 0.1, effect: 'ATP der Atmung', color: '120,220,70',
    info: 'Die Grünalgen geben Sauerstoff direkt neben den Mitochondrien ab: Die Atmungskette läuft besser.',
    real: 'Das Wimpertierchen Paramecium bursaria trägt Hunderte Grünalgen der Gattung Chlorella in sich. Sie liefern ihm Zucker und Sauerstoff und bekommen dafür Schutz, CO₂ und Stickstoff.',
  },
  {
    id: 'nitroplast', name: 'Nitroplast', guest: 'Ein Stickstoff-Fixierer (UCYN-A)', wave: 35, per: 0.15, effect: 'Aminosäure-Bildung', color: '250,190,110',
    info: 'UCYN-A macht aus Luftstickstoff Ammonium, den Baustoff für Aminosäuren.',
    real: 'Das Cyanobakterium UCYN-A lebt in der Alge Braarudosphaera bigelowii und teilt sich im Takt mit ihr. 2024 wurde es als Organell anerkannt: der Nitroplast, das erste bekannte Organell, das Stickstoff aus der Luft bindet.',
  },
];
export const SYMBIONT: Record<SymbiontId, SymbiontDef> = Object.fromEntries(SYMBIONTS.map((x) => [x.id, x])) as Record<SymbiontId, SymbiontDef>;

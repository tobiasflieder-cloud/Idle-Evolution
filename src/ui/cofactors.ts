// Punkt 225 (v0.54.0): eigenes Piktogramm je Cofaktor, weißes Symbol auf kräftig farbigem Kästchen.
// Symbol nach Funktion. Farben (hier die einzige Quelle, gilt in beiden Designs) gegen die Ressourcenfarben der
// Leiste abgesetzt: gefüllte, dunklere Kästchen statt der hellen Umrandung der Ressourcen, Farbton verschoben, wo er
// nahe lag: NAD⁺ tiefer als Enzyme, FAD ocker statt ATP-Gelb, CoA dunkles Petrol statt Aminosäure-Cyan/Nukleotid-Mint,
// Häm Blutrot statt Beute-Rosa, Biotin violett statt Protein-Lila, B6 Waldgrün statt Biomasse-Grün, Folat Rostorange
// statt Glukose-Orange, B12 Rosé statt DNA-Magenta.
import type { CofactorId } from '../core/synth';

export interface CofStyle {
  /** Farbe des Kästchens (kräftig, weißes Symbol darauf) */
  color: string;
  /** Symbol: Inhalt eines SVG mit viewBox 0 0 24 24, weiß */
  svg: string;
  /** Bedeutung des Symbols (für title/Screenreader) */
  sym: string;
}

const S = 'fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';

export const COF_STYLE: Record<CofactorId, CofStyle> = {
  // Elektronenträger der Glykolyse
  nad: { color: '#2458d6', sym: 'Blitz', svg: '<path d="M13.5 2 5 13.5h6L10 22l9-12h-6.2z" fill="#fff"/>' },
  // Flavin ist gelb; Oxidasen
  fad: { color: '#a87406', sym: 'Flamme', svg: '<path d="M12 2.5c.6 3.6 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.9 1.6-4.3 2.4-6.6 1.1 1.2 1.6 2.4 1.6 3.9 1.6-1.8 2-4.9 1.5-8.3z" fill="#fff"/>' },
  // Acetyl-Träger: Kettenglied
  coa: { color: '#0f8a86', sym: 'Kettenglied', svg: `<g ${S}><path d="M10 14.2a4 4 0 0 1 0-5.7l2.8-2.8a4 4 0 0 1 5.7 5.7l-1.4 1.4"/><path d="M14 9.8a4 4 0 0 1 0 5.7l-2.8 2.8a4 4 0 0 1-5.7-5.7l1.4-1.4"/></g>` },
  // Porphyrinring mit Eisen in der Mitte
  haem: { color: '#c42b2b', sym: 'Ring', svg: `<path ${S} d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="2.6" fill="#fff"/>` },
  // hält CO₂ wie eine Klammer
  biotin: { color: '#8e3fc4', sym: 'Klammer', svg: `<path ${S} d="M8.5 4H5.5v16h3M15.5 4h3v16h-3"/><circle cx="12" cy="12" r="2.2" fill="#fff"/>` },
  // Transaminasen: Schlüssel
  b6: { color: '#2e7d3a', sym: 'Schlüssel', svg: `<g ${S}><circle cx="7.5" cy="12" r="4"/><path d="M11.5 12H21M17.5 12v3.5M20.5 12v2.5"/></g>` },
  // C1-Einheit: Punkt im Kreis
  folat: { color: '#d4561c', sym: 'Punkt im Kreis', svg: `<circle ${S} cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2" fill="#fff"/>` },
  // Cobalt im Corrinring: Stern
  b12: { color: '#d0477e', sym: 'Stern', svg: '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" fill="#fff"/>' },
};

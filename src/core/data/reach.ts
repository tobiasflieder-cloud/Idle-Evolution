// Zellverbund, Schritt 2 (v0.70.0): Reichweite (besiedelte Fläche in µm²), Fruchtkörper, Sporen und Lebensräume.
// Alle Zahlen sind Startwerte; das Balancing der Stufe folgt mit Schritt 3 (docs/design/zellverbund.md).

/** Flächen in µm² */
export const AREA = { mm2: 1e6, cm2: 1e8, dm2: 1e10, m2: 1e12 };

/** Erreichbare Glukose: (1 + Fläche / `from`) ^ `pow` */
export const REACH = { from: 1e5, pow: 0.2 };

export const FRUIT = {
  /** So viele Zellen braucht ein Fruchtkörper mindestens (ohne Kern) */
  minCells: 5,
  /** Kosten: so viele Zellteilungen je Typ (Biomasse) und so viele Typ-Stufen (cAMP) zum aktuellen Preis */
  divisions: 1,
  levels: 0.5,
  /** Dauer in s ohne Gen Zellulose-Stiel */
  time: 1800,
  /** Fläche je Zelle des Verbunds (µm²) */
  area: 2e4,
  /** Anteil der Zellen, die zu Sporen werden; der Rest bildet den Stiel */
  spores: 0.8,
  /** Startzellen der nächsten Generation = Sporen ^ `startPow` */
  startPow: 0.5,
  /** Startfläche: Anteil der größten Fläche, von der ein Fruchtkörper Sporen verbreitet hat */
  startArea: 0.25,
};

export type FoeHint = 'myxo' | 'hyphen' | 'nematode' | 'pseudomonas';
/** Gegner je Lebensraum: gebraucht erst mit dem Kampf im Verbund (Schritt 3), hier nur festgehalten */
export const FOE_NAME: Record<FoeHint, string> = { myxo: 'Myxobakterien', hyphen: 'Pilzhyphen', nematode: 'Fadenwürmer', pseudomonas: 'Pseudomonas-Biofilm' };

export type HabitatBonus = 'biomasse' | 'lipid' | 'speicher' | 'zucker' | 'reichweite' | 'alles';
export interface HabitatDef {
  id: string;
  name: string;
  /** Ab dieser Fläche (µm²) */
  at: number;
  /** Bonus als kurzer Text */
  text: string;
  info: string;
  boosts: Partial<Record<HabitatBonus, number>>;
  /** Gegnertyp, den der Lebensraum mitbringt (Schritt 3) */
  foe?: FoeHint;
}
/** Feste Schritte nach Fläche; alle erreichten Lebensräume wirken zusammen */
export const HABITATS: HabitatDef[] = [
  { id: 'kruemel', name: 'Bodenkrümel', at: 0, text: 'kein Bonus', info: 'Ein paar Amöben zwischen Sandkörnern, in einem dünnen Wasserfilm.', boosts: {}, foe: 'myxo' },
  { id: 'laub', name: 'Laubstreu', at: AREA.mm2, text: 'Biomasse ×1,5', info: 'Zerfallende Blätter voller Bakterien. In solchem Laub wurde 1933 Dictyostelium discoideum entdeckt.', boosts: { biomasse: 1.5 }, foe: 'hyphen' },
  { id: 'wald', name: 'Waldboden', at: AREA.cm2, text: 'Lipide ×2, Speicherzellen ×1,5', info: 'Feucht und von Pilzen durchzogen. Die oberste Schicht des Waldbodens ist die Heimat der sozialen Amöben.', boosts: { lipid: 2, speicher: 1.5 }, foe: 'nematode' },
  { id: 'kot', name: 'Tierkot', at: 10 * AREA.cm2, text: 'Zucker ×2', info: 'Sehr nährstoffreich und dicht mit Bakterien besiedelt. Hier findet man Dictyostelium wirklich oft.', boosts: { zucker: 2 }, foe: 'pseudomonas' },
  { id: 'stumpf', name: 'Baumstumpf', at: AREA.dm2, text: 'Reichweite ×2', info: 'Licht von oben. Die Schnecke kriecht ihm entgegen, und von dort oben fliegen die Sporen weiter.', boosts: { reichweite: 2 } },
  { id: 'lichtung', name: 'Waldlichtung', at: AREA.m2, text: 'alles ×2', info: 'Ein ganzer Quadratmeter voller Amöben. Aus vielen Verbünden wird bald ein Schwarm.', boosts: { alles: 2 } },
];

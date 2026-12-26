// Zellverbund (Stufe 4, v0.69.0): Zelltypen und der Botenstoff cAMP.
// Zahlen per Simulation eingestellt (v0.71.0, docs/design/balancing.md).

export type CellTypeId = 'fress' | 'energie' | 'speicher' | 'signal' | 'wander' | 'schutz';
export interface CellTypeDef {
  id: CellTypeId;
  name: string;
  /** Eine Zeile: was der Typ liefert */
  short: string;
  /** Biologie */
  info: string;
  /** Zellteilung: Biomasse der ersten Zelle (× Maßstab der Stufe) und Anstieg je Zelle */
  baseCost: number;
  ratio: number;
  /**
   * Leistung je Zelle. Fress-, Energie- und Speicherzellen: so viel wie `per` Stück der passenden Struktur des Kerns
   * (Zytoplasma, Plasmamembran, Fettsäure-Transporter), damit alle Gene und Boni mitwirken. Signalzellen: cAMP/s, Wanderzellen: µm²/s.
   */
  per: number;
  /** ATP-Bedarf je Zelle (relativ); Energiezellen versorgen sich selbst */
  atp: number;
}

export const CELL_TYPES: CellTypeDef[] = [
  {
    id: 'fress', name: 'Fresszellen', short: 'Fressen Bakterien: Biomasse', baseCost: 400, ratio: 1.18, per: 0.4, atp: 1,
    info: 'Amöben jagen Bakterien, indem sie sie umfließen und verdauen: Phagozytose. Dictyostelium riecht dafür Folsäure, die Bakterien abgeben, und kriecht ihr entgegen. Im Verbund übernehmen Fresszellen das für alle.',
  },
  {
    id: 'energie', name: 'Energiezellen', short: 'Voller Mitochondrien: ATP', baseCost: 600, ratio: 1.18, per: 0.4, atp: 0,
    info: 'Zellen mit besonders vielen Mitochondrien veratmen Zucker für die anderen mit. Im Tierreich sind Herzmuskelzellen das beste Beispiel: Bis zu einem Drittel ihres Volumens sind Mitochondrien.',
  },
  {
    id: 'speicher', name: 'Speicherzellen', short: 'Lipide; mildern ATP-Mangel', baseCost: 800, ratio: 1.2, per: 0.4, atp: 0.5,
    info: 'Speicherzellen legen Fett in Lipidtröpfchen an. Fehlt Energie, geben sie einen Teil ihrer Reserven ab, und der Verbund arbeitet weiter. Auch Amöben leben beim Hungern von dem, was sie vorher gespeichert haben.',
  },
  {
    id: 'signal', name: 'Signalzellen', short: 'Taktgeber: bilden cAMP', baseCost: 500, ratio: 1.2, per: 0.05, atp: 1.5,
    info: 'Einzelne Zellen beginnen als Taktgeber und geben etwa alle sechs Minuten einen Puls cAMP ab. Die Nachbarn antworten mit eigenem cAMP, und das Signal läuft als Welle durch den ganzen Verbund.',
  },
  {
    id: 'wander', name: 'Wanderzellen', short: 'Bilden die Schnecke: Fläche', baseCost: 700, ratio: 1.2, per: 0.2, atp: 1.5,
    info: 'Bis zu 100.000 Amöben kriechen gemeinsam als „Schnecke“ (Pseudoplasmodium). Die Zellen an der Spitze geben mit cAMP-Pulsen die Richtung vor, hin zu Licht und Wärme. So erreicht der Verbund neue Flächen.',
  },
  {
    id: 'schutz', name: 'Schutzzellen', short: 'Verteidigen den Verbund', baseCost: 500, ratio: 1.2, per: 1, atp: 1,
    info: 'Sentinel-Zellen wandern durch die Schnecke, sammeln Bakterien und Gifte ein und bleiben beladen zurück. So opfern sie sich für die anderen, ähnlich wie Fresszellen unseres Immunsystems. Sie kämpfen im Reiter „Kampf“.',
  },
];
export const CELL = Object.fromEntries(CELL_TYPES.map((c) => [c.id, c])) as Record<CellTypeId, CellTypeDef>;

/** Stufe eines Typs: gilt für alle seine Zellen; Wirkung mult^Stufe, bezahlt mit cAMP */
export const CELL_LEVEL = { baseCost: 12, ratio: 2.2, mult: 1.1 };
/** cAMP: Grundmenge der Kernzellen (je s); der Bonus auf alles wirkt nur mit `globalPow` (Wurzel), sonst liefern die Zelltypen bald alles und der Kern nichts */
export const CAMP = { core: 0.05, globalPow: 0.5 };
/**
 * ATP-Bedarf der Zelltypen (v0.71.0): Kriechen, Fressen und Signale kosten umso mehr, je lebhafter der Stoffwechsel ist.
 * Gemessen wird in Membranen: Eine Zelle verbraucht `need` × `atp` ihres Typs so viel ATP, wie ein Stück Membran liefert,
 * wenn der Energie-Ausbau dieser Generation (Upgrades, Cristae, Amylase, Reichweite) gerade ×`ref` bringt. Darunter ist es
 * mehr, darüber weniger: Der Bedarf wächst nur mit `pow` des Ausbaus, jeder Ausbau entlastet also. Am meisten helfen
 * weitere Energiezellen und Membranen. `min`: Ausbau, ab dem gerechnet wird (sonst stünden die Startzellen anfangs still).
 */
export const CELL_ATP = { need: 20, ref: 1e12, pow: 0.75, min: 1e6 };
/** Speicherzellen: so viel vom fehlenden ATP decken sie höchstens; `half` = Zellen × Wirkung für die Hälfte davon */
export const CELL_BUFFER = { max: 0.5, half: 40 };

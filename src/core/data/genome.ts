// Genom-Strang (Punkte 271, 272; v0.67.0): Abschnitte der Genomgröße und Meilensteine mit Freischaltungen
import type { Stage, StructureId } from './structures';

/**
 * Abschnitt 1 beginnt bei `start` kbp (etwa so groß sind die kleinsten Genome von Bakterien), jeder weitere bei der
 * doppelten Genomgröße. Der Bonus auf alles ist in einem Abschnitt fest: der frühere stetige Wert in seiner Mitte
 * (Schwelle × √2), im Schnitt also so viel wie vorher. Dazu +`dna` DNA beim Wechsel je Abschnitt, addiert.
 */
export const GENOME = { start: 100, dna: 0.01 };

export type MilestoneId = 'genduplikation' | 'operons' | 'introns' | 'satelliten' | 'transposons' | 'gentransfer' | 'exonmischung' | 'genfamilien' | 'endotransfer' | 'polyploidie';
export interface GenomeMilestone {
  id: MilestoneId;
  /** erreicht mit diesem Abschnitt */
  at: number;
  name: string;
  /** kurzer Name unter dem Strang (Punkt 299) */
  short: string;
  /** Biologie: wie Genome wachsen */
  info: string;
  /** Freischaltung (Text); ohne: Wegmarke, nur Biologie */
  unlock?: string;
}

/**
 * Erste Freischaltungen in Stufe 1, dann (nach zwei Wegmarken) ab dem frühen Eukaryoten etwa alle 2–3 Wechsel
 * (docs/design/balancing.md). Die Abstände werden kleiner, weil die Genomgröße später langsamer wächst.
 */
export const GENOME_MILES: GenomeMilestone[] = [
  { id: 'genduplikation', at: 8, name: 'Genduplikation', short: 'Genduplikation', info: 'Beim Kopieren wird ein Stück DNA manchmal doppelt eingebaut. Die zweite Kopie eines Gens darf sich frei verändern und kann eine neue Aufgabe übernehmen. So entstehen die meisten neuen Gene.', unlock: 'Jede Generation startet mit einem Grundstock an Strukturen.' },
  { id: 'operons', at: 15, name: 'Operons', short: 'Operons', info: 'Gene, die zusammenarbeiten, liegen bei Bakterien oft hintereinander und werden gemeinsam abgelesen. Ein einziger Schalter steuert den ganzen Block.', unlock: 'Gene im Paket: alle bezahlbaren Stufen eines Asts im Stammbaum mit einem Kauf.' },
  { id: 'introns', at: 21, name: 'Introns', short: 'Introns', info: 'Eukaryotische Gene sind von langen Abschnitten unterbrochen, die nach dem Ablesen herausgeschnitten werden. Das Genom wächst dadurch stark, ohne dass mehr Gene dazukommen.' },
  { id: 'satelliten', at: 27, name: 'Satelliten-DNA', short: 'Satelliten', info: 'Kurze Folgen, tausendfach wiederholt, sitzen vor allem an den Zentromeren der Chromosomen. Ein großer Teil vieler Genome besteht aus solchen Wiederholungen.' },
  { id: 'transposons', at: 34, name: 'Transposons', short: 'Transposons', info: 'Springende Gene kopieren sich an neue Stellen im Genom. Beim Menschen stammt fast die Hälfte der DNA von ihnen. Manche tragen nützliche Gene mit, bei Bakterien zum Beispiel Resistenzen.', unlock: 'Auto-Kauf für die Merkmale der Jägerzellen (Menü Automatisierung).' },
  { id: 'gentransfer', at: 37, name: 'Horizontaler Gentransfer', short: 'Gentransfer', info: 'Zellen übernehmen Gene von fremden Arten. Bei Bakterien ist das alltäglich, bei Eukaryoten selten, aber auch einzellige Eukaryoten haben so ganze Stoffwechsel-Enzyme von Bakterien erhalten.', unlock: 'Ein zusätzlicher Syntheseplatz im Labor.' },
  { id: 'exonmischung', at: 40, name: 'Exon-Mischung', short: 'Exon-Mischung', info: 'Weil Exons durch Introns getrennt sind, können sie zwischen Genen wandern. Aus bewährten Bausteinen entstehen neue Proteine mit mehreren Aufgaben.', unlock: 'Zwei neue Labor-Ausbauten: Pyruvat-Dehydrogenase-Komplex und Acyl-Carrier-Protein.' },
  { id: 'genfamilien', at: 42, name: 'Genfamilien', short: 'Genfamilien', info: 'Aus mehrfach verdoppelten Genen werden Familien mit verwandten Aufgaben. Myoglobin und Hämoglobin gehen auf ein gemeinsames Ur-Globin zurück.', unlock: 'Neuer Labor-Ausbau: Myoglobin.' },
  { id: 'endotransfer', at: 43, name: 'Gene aus dem Mitochondrium', short: 'Mito-Gene', info: 'Die meisten Gene des früheren Bakteriums sind mit der Zeit in den Zellkern gewandert. Auch die Bauteile der Succinat-Dehydrogenase stehen bei Tieren heute im Kern-Genom.', unlock: 'Neuer Labor-Ausbau: Succinat-Dehydrogenase.' },
  { id: 'polyploidie', at: 44, name: 'Polyploidie', short: 'Polyploidie', info: 'Manchmal verdoppelt sich das ganze Genom auf einmal, etwa wenn eine Teilung ausbleibt. Viele Pflanzen tragen mehr als zwei Chromosomensätze, auch die Vorfahren der Wirbeltiere durchliefen solche Verdopplungen.', unlock: 'Neuer Labor-Ausbau: Serin-Hydroxymethyltransferase.' },
];

/** Meilenstein Genduplikation: Strukturen zu Beginn jeder Generation (Anzahl, je Stufe) */
export const START_STOCK: Record<Stage, Partial<Record<StructureId, number>>> = {
  1: { membran: 10, zytoplasma: 5, ribosom: 5 },
  2: { membran: 20, zytoplasma: 8, ribosom: 5, fettsaeure: 3 },
  3: { membran: 30, zytoplasma: 10, ribosom: 5, fettsaeure: 5 },
  4: { membran: 30, zytoplasma: 10, ribosom: 5, fettsaeure: 5 },
};

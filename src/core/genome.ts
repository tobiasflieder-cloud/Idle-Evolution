// Genom-Strang (Punkte 271, 272; v0.67.0): Abschnitt aus der Genomgröße, Meilensteine und ihre Meldung.
// Alles folgt aus `prestige.genome` (sinkt nie): Erreichtes bleibt, auch bei alten Spielständen. Gespeichert wird nur,
// welche Meilensteine schon gemeldet sind (`prestige.milesSeen`).
import { GENOME, GENOME_MILES, START_STOCK, type GenomeMilestone, type MilestoneId, type StructureId } from './data';
import type { GameState, PrestigeState } from './state';

/** Erreichter Abschnitt zu einer Genomgröße (0 = noch vor dem ersten) */
export function sectionOf(kbp: number): number {
  return kbp >= GENOME.start ? Math.floor(Math.log2(kbp / GENOME.start) + 1e-9) + 1 : 0;
}
/** Genomgröße (kbp), bei der Abschnitt n beginnt */
export function sectionStart(n: number): number {
  return GENOME.start * Math.pow(2, n - 1);
}
export function genomeSection(s: GameState): number {
  return sectionOf(s.prestige.genome.toNumber());
}
/** Fortschritt zum nächsten Abschnitt: Anteil (0–1) und fehlende kbp */
export function sectionProgress(kbp: number): { frac: number; left: number } {
  const n = sectionOf(kbp);
  const from = n > 0 ? sectionStart(n) : 0;
  const to = sectionStart(n + 1);
  return { frac: Math.max(0, Math.min(1, (kbp - from) / (to - from))), left: Math.max(0, to - kbp) };
}
/**
 * Füllstand des Strangs in Abschnitten (Punkt 284, v0.73.0): Alle erreichten Abschnitte sind voll (0 bis n), der nächste
 * füllt sich mit dem Fortschritt. 35,4 heißt: 35 Abschnitte farbig, der 36. zu 40 % gefüllt.
 */
export function strandPos(kbp: number): number {
  return sectionOf(kbp) + sectionProgress(kbp).frac;
}
export interface GenomePreview {
  /** Bereich auf dem Strang (siehe strandPos): jetzt und nach dem nächsten Wechsel */
  from: number;
  to: number;
  /** Abschnitt nach dem Wechsel und wie viele davon neu sind */
  section: number;
  added: number;
  /** Meilensteine, die der Wechsel erreichen würde (auch Wegmarken ohne Freischaltung) */
  miles: GenomeMilestone[];
}
/** Punkt 281 (v0.72.0): Was der nächste Wechsel mit `gain` DNA am Strang bringt; ohne DNA nichts */
export function genomePreview(kbp: number, gain: number): GenomePreview | null {
  if (!(gain > 0)) return null;
  const n = sectionOf(kbp), section = sectionOf(kbp + gain);
  return { from: strandPos(kbp), to: strandPos(kbp + gain), section, added: section - n, miles: GENOME_MILES.filter((m) => m.at > n && m.at <= section) };
}
/** DNA beim Wechsel: +1 % je Abschnitt, addiert */
export function genomeDnaMult(n: number): number {
  return 1 + GENOME.dna * n;
}

export function milestoneOf(id: MilestoneId): GenomeMilestone {
  return GENOME_MILES.find((m) => m.id === id)!;
}
export function hasMilestone(s: { prestige: PrestigeState }, id: MilestoneId): boolean {
  return sectionOf(s.prestige.genome.toNumber()) >= milestoneOf(id).at;
}
/** Nächster Meilenstein mit Freischaltung nach Abschnitt n */
export function nextGenomeMilestone(n: number): GenomeMilestone | undefined {
  return GENOME_MILES.find((m) => m.unlock && m.at > n);
}
/** Erreichte Freischaltungen, die noch nicht gemeldet wurden */
export function newMilestones(s: GameState): GenomeMilestone[] {
  const n = genomeSection(s);
  const seen = s.prestige.milesSeen ?? [];
  return GENOME_MILES.filter((m) => m.unlock && m.at <= n && !seen.includes(m.id));
}
export function seeMilestones(s: GameState): void {
  const ids = newMilestones(s).map((m) => m.id);
  if (ids.length) s.prestige.milesSeen = [...(s.prestige.milesSeen ?? []), ...ids];
}

/** Meilenstein Genduplikation: Grundstock an Strukturen für eine neue Generation */
export function startStock(p: PrestigeState): Partial<Record<StructureId, number>> {
  return hasMilestone({ prestige: p }, 'genduplikation') ? START_STOCK[p.stage ?? 1] : {};
}

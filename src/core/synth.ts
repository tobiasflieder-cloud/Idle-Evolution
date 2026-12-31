// Biosynthese (v0.32.0, Planung in docs/design/biosynthese.md): zeitbasierte Aufträge in
// Syntheseplätzen stellen Cofaktoren her; mit ihnen kauft man Upgrades im Synthese-Baum. Ab dem
// Proto-Eukaryoten über das Gen „Cofaktor-Synthese“ (Stammbaum 2).
// v0.55.0 (Punkt 227): Das Labor bleibt dauerhaft (über Generations- und Stufenwechsel): Ausbauten mit ~100 Stufen
// und Meilensteinen alle 25 Stufen, gerichtete Evolution der Synthesewege (Erfahrung je fertiger Synthese), Gene für
// den Ertrag aller Aufträge, Aufträge etwa zehnmal so lang.
import { D, type Num } from './num';
import type { GameState } from './state';
import { countBonus } from './counts';
import { geneMult } from './tick';
import { type GeneId, type MilestoneId } from './data';
import { hasMilestone, milestoneOf } from './genome';

export type CofactorId = 'nad' | 'fad' | 'coa' | 'haem' | 'biotin' | 'b6' | 'folat' | 'b12';
/** Einsatz eines Auftrags: Ressourcen des Laufs */
export type SynthRes = 'biomasse' | 'nukleotide' | 'aminosaeure' | 'lipid';
export type SynthUpId =
  | 'plaetze' | 'tempo' | 'ertrag' | 'auto' | 'wegBiotin' | 'wegB6' | 'wegFolat'
  | 'glykolyse' | 'nadpool' | 'ero1' | 'acetyl' | 'cytochrom' | 'carboxylase' | 'transaminase' | 'purin' | 'methyl'
  | 'pdh' | 'acp' | 'shmt' | 'sdh' | 'myoglobin'
  // v0.78.0 (Punkt 302): Kampf
  | 'nox' | 'mpo';
/** Ausbauten mit addierter Wirkung (Punkt 272: Genom-Strang; Punkt 302: `schaden` der Jägerzellen, `zaeh` = Schaden gegen zähe Gegner) */
export type LabTarget = 'atp' | 'lipid' | 'biomasse' | 'aminosaeure' | 'nukleotid' | 'enzym' | 'kampf' | 'schaden' | 'zaeh';

export interface SynthSlot {
  /** laufender Auftrag (null = Platz frei) */
  order: CofactorId | null;
  /** Aminosäuren, die der Auftrag während der Laufzeit pro Sekunde aus dem Zustrom abzweigt */
  aa?: number;
  /** verbleibende und gesamte Dauer (s) */
  left: number;
  total: number;
  /** zuletzt gestartetes Rezept (für die Auto-Wiederholung) */
  last: CofactorId | null;
  /** Auto-Wiederholung für diesen Platz (wirkt erst mit dem Upgrade) */
  repeat: boolean;
}

export interface SynthState {
  cof: Record<CofactorId, number>;
  slots: SynthSlot[];
  up: Record<SynthUpId, number>;
  /** fertige Aufträge seit dem letzten Blick in den Reiter (Abzeichen) */
  done: number;
  /** Punkt 227: fertige Synthesen je Weg (gerichtete Evolution, bleibt dauerhaft) */
  exp: Record<CofactorId, number>;
}

export interface Recipe {
  id: CofactorId;
  name: string;
  /** kurze Biologie */
  info: string;
  /**
   * Einsatz je Stufe (Punkt 225, v0.54.0): feste Mengen, nicht mehr an die laufende Produktion gekoppelt.
   * Zu Beginn einer Generation kosten Aufträge spürbar, mit der wachsenden Zelle werden sie günstiger.
   * Aminosäuren: Gesamtmenge, die der Auftrag während der Laufzeit nach und nach aus dem Zustrom abzweigt.
   */
  price: Record<2 | 3, Partial<Record<SynthRes, number>>>;
  /** Dauer in s (v0.55.0: etwa zehnmal so lang wie bis v0.54.0; v0.78.0, Punkt 302: ×1,5) */
  dur: number;
  /** Ertrag je Auftrag (v0.78.0: NAD⁺, FAD und Coenzym A 2 → 3, damit der Anfang trotz längerer Aufträge gleich schnell bleibt) */
  yield: number;
  /** nötiges Upgrade (Syntheseweg) bzw. Stufe Eukaryot */
  need?: SynthUpId | 'stage3';
}

export const RECIPES: Recipe[] = [
  { id: 'nad', name: 'NAD⁺', info: 'Nicotinamid-Adenin-Dinukleotid: nimmt in der Glykolyse Elektronen auf. Aus einem Nukleotid (Adenin) und Ribose aus Zucker.', price: { 2: { nukleotide: 2.4e7, biomasse: 6e6 }, 3: { nukleotide: 4.8e7, biomasse: 1.2e7 } }, dur: 2700, yield: 3 },
  { id: 'fad', name: 'FAD', info: 'Flavin-Adenin-Dinukleotid: Riboflavin (Vitamin B2) entsteht aus GTP und einem Zucker-Phosphat, dazu kommt ATP. Cofaktor vieler Oxidasen.', price: { 2: { nukleotide: 2.4e7, biomasse: 6e6 }, 3: { nukleotide: 4.8e7, biomasse: 1.2e7 } }, dur: 4500, yield: 3 },
  { id: 'coa', name: 'Coenzym A', info: 'Trägt Acetylgruppen, etwa für die Fettsäure-Synthese. Aus Pantothensäure (Vitamin B5), Cystein und ATP.', price: { 2: { nukleotide: 1.5e7, aminosaeure: 1.5e8 }, 3: { nukleotide: 3e7, aminosaeure: 3e8 } }, dur: 4500, yield: 3 },
  { id: 'haem', name: 'Häm', info: 'Eisen im Porphyrinring aus Glycin und Succinyl-CoA. Steckt in Cytochromen und in der Katalase.', price: { 2: { aminosaeure: 3e8, biomasse: 6e6 }, 3: { aminosaeure: 6e8, biomasse: 1.2e7 } }, dur: 7200, yield: 1 },
  { id: 'biotin', name: 'Biotin', info: 'Vitamin B7, aus Pimelinsäure (Fettsäure-Stoffwechsel) und Alanin. Cofaktor der Carboxylasen.', price: { 2: { lipid: 9e5, aminosaeure: 1.5e8 }, 3: { lipid: 1.8e6, aminosaeure: 3e8 } }, dur: 9000, yield: 1, need: 'wegBiotin' },
  { id: 'b6', name: 'Pyridoxalphosphat', info: 'Aktive Form von Vitamin B6, aus Zucker-Bausteinen und Glutamin. Cofaktor der Transaminasen.', price: { 2: { biomasse: 1.5e7, aminosaeure: 7.5e7 }, 3: { biomasse: 3e7, aminosaeure: 1.5e8 } }, dur: 9000, yield: 1, need: 'wegB6' },
  { id: 'folat', name: 'Folat', info: 'Vitamin B9 aus GTP, p-Aminobenzoesäure und Glutamat. Überträgt C1-Gruppen für den Bau von Nukleotiden.', price: { 2: { nukleotide: 3.6e7, aminosaeure: 1.5e8 }, 3: { nukleotide: 7.5e7, aminosaeure: 3e8 } }, dur: 13500, yield: 1, need: 'wegFolat' },
  { id: 'b12', name: 'Cobalamin', info: 'Vitamin B12, einer der längsten Synthesewege der Natur (rund 30 Enzyme, Cobalt im Corrinring). Für die Methionin-Synthase.', price: { 2: { aminosaeure: 1.2e9, nukleotide: 9e7 }, 3: { aminosaeure: 1.2e9, nukleotide: 9e7 } }, dur: 27000, yield: 1, need: 'stage3' },
];
export const RECIPE = Object.fromEntries(RECIPES.map((r) => [r.id, r])) as Record<CofactorId, Recipe>;

export interface SynthUp {
  id: SynthUpId;
  name: string;
  info: string;
  /** bezahlt mit diesem Cofaktor */
  cof: CofactorId;
  /** Punkt 272: zweiter Cofaktor, kostet noch einmal gleich viel */
  cof2?: CofactorId;
  /** Punkt 272: wirkt auf diese Größen (+per je Stufe, alle solchen Ausbauten addiert) */
  to?: LabTarget[];
  /** Punkt 272: erst mit diesem Meilenstein des Genom-Strangs */
  mile?: MilestoneId;
  /** Punkt 302: erst mit diesem Gen */
  gene?: { id: GeneId; name: string };
  base: number;
  ratio: number;
  /** letzte Stufe; bei Ausbauten mit vielen Stufen erst mit dem Gen aus `LAB_CAP` erreichbar, siehe `upMax` */
  max: number;
  /** Wirkung je Stufe: Faktor (1 + per × Stufe) × ms^⌊Stufe / 25⌋ (tempo: Tempo, Dauer ÷ Faktor) */
  per?: number;
  /** Punkt 249: ab Stufe knee + 1 nur noch +perLate je Stufe */
  knee?: number;
  perLate?: number;
  /** v0.55.0: Sprung je Meilenstein (alle 25 Stufen) */
  ms?: number;
  /** braucht dieses Upgrade (mindestens Stufe 1) */
  parent?: SynthUpId;
  /** nur als Eukaryot */
  stage3?: boolean;
  group: 'ausbau' | 'wirkung';
}

/** v0.55.0 (Punkt 227): Meilenstein alle 25 Stufen; Anstieg der Preise je Stufe */
export const SYNTH_MS = 25;
export const SYNTH_RATIO = 1.07;
/**
 * v0.78.0 (Punkt 302, Entscheidung Tobi 31.12.): Ausbauten mit vielen Stufen enden bei Stufe `base`. Das Gen Enzym-Kondensate
 * schaltet weitere Stufen bis `top` frei, mit voller Wirkung, denselben Sprüngen und demselben Preisanstieg.
 */
export const LAB_CAP = { base: 100, top: 200, gene: 'kondensat' as GeneId };

export const SYNTH_UPS: SynthUp[] = [
  // Ausbau der Synthese
  { id: 'plaetze', name: 'Weiterer Syntheseplatz', info: 'Mehr Enzymsätze arbeiten nebeneinander: ein Auftrag mehr gleichzeitig.', cof: 'nad', base: 4, ratio: 3, max: 3, group: 'ausbau' },
  { id: 'tempo', name: 'Mehr Synthese-Enzyme', info: 'Die Zelle bildet mehr Enzyme der Synthesewege: Aufträge laufen schneller. Tempo +1 % pro Stufe, alle 25 Stufen ×1,1.', cof: 'fad', base: 3, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, ms: 1.1, group: 'ausbau' },
  { id: 'ertrag', name: 'Weniger Nebenprodukte', info: 'Zwischenprodukte gehen seltener verloren. Ertrag aller Aufträge +1 % pro Stufe, alle 25 Stufen ×1,1.', cof: 'coa', base: 3, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, ms: 1.1, group: 'ausbau' },
  { id: 'auto', name: 'Rückkopplung', info: 'Fehlt ein Cofaktor, schaltet die Zelle den Syntheseweg selbst wieder an: Fertige Aufträge starten von allein neu, wenn der Einsatz da ist.', cof: 'nad', base: 8, ratio: 1, max: 1, parent: 'plaetze', group: 'ausbau' },
  { id: 'wegBiotin', name: 'Biotin-Weg', info: 'Schaltet den Auftrag Biotin frei.', cof: 'coa', base: 4, ratio: 1, max: 1, group: 'ausbau' },
  { id: 'wegB6', name: 'Vitamin-B6-Weg', info: 'Schaltet den Auftrag Pyridoxalphosphat frei.', cof: 'nad', base: 6, ratio: 1, max: 1, group: 'ausbau' },
  { id: 'wegFolat', name: 'Folat-Weg', info: 'Schaltet den Auftrag Folat frei.', cof: 'fad', base: 6, ratio: 1, max: 1, parent: 'wegB6', group: 'ausbau' },
  // Wirkung auf die Zelle (dauerhaft, v0.55.0)
  { id: 'glykolyse', name: 'Glykolyse-Zwischenprodukte', info: 'NAD⁺ hält die Glykolyse am Laufen; ihre Zwischenprodukte (z. B. Glycerinaldehyd-3-phosphat, Pyruvat) sind Bausteine für neue Zellmasse. Wirkt auf die Biomasse, nicht auf ATP. Biomasse +2 % pro Stufe, alle 25 Stufen ×1,2.', cof: 'nad', base: 2, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, ms: 1.2, group: 'wirkung' },
  // Punkt 239 (v0.58.0): einziger Labor-Ausbau, der auf Energie wirkt
  { id: 'nadpool', name: 'NAD⁺-Pool', info: 'Glykolyse und Atmungskette brauchen ständig NAD⁺ als Elektronenträger: Es nimmt in der Glykolyse Elektronen auf (NADH) und gibt sie an die Atmungskette ab, bei der Gärung an Pyruvat. Ein größerer Pool hält den Fluss am Laufen. ATP +2 % pro Stufe, ab Stufe 26 +1 % (vor und nach dem Mitochondrium), alle 25 Stufen ×1,2.', cof: 'nad', base: 3, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, knee: 25, perLate: 0.01, ms: 1.2, group: 'wirkung' }, // v0.58.0 (Punkt 237): bis 25 Stufen (×1,8), sonst wird Energie bedeutungslos
  { id: 'ero1', name: 'Ero1 (FAD)', info: 'Die FAD-abhängige Oxidase Ero1 knüpft im ER Disulfidbrücken in neue Proteine. Enzyme aus der Faltung +2 % pro Stufe, alle 25 Stufen ×1,2.', cof: 'fad', base: 2, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, ms: 1.2, group: 'wirkung' },
  { id: 'acetyl', name: 'N-terminale Acetylierung', info: 'N-Acetyltransferasen hängen mit Acetyl-CoA eine Acetylgruppe an den Anfang neuer Proteine. Das schützt viele vor vorzeitigem Abbau; die meisten Proteine der Eukaryoten tragen sie. Proteine +2 % pro Stufe, alle 25 Stufen ×1,2.', cof: 'coa', base: 2, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, ms: 1.2, group: 'wirkung' },
  { id: 'cytochrom', name: 'Häm-Enzyme', info: 'Häm in Cytochromen und Katalase schützt vor Sauerstoffradikalen: Lebenspunkte der Jägerzellen +2 % pro Stufe, alle 25 Stufen ×1,2.', cof: 'haem', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, ms: 1.2, group: 'wirkung' },
  { id: 'carboxylase', name: 'Acetyl-CoA-Carboxylase', info: 'Das Biotin-Enzym für den ersten Schritt der Fettsäure-Synthese. Lipide +2 % pro Stufe, alle 25 Stufen ×1,2.', cof: 'biotin', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, ms: 1.2, parent: 'wegBiotin', group: 'wirkung' },
  { id: 'transaminase', name: 'Transaminasen', info: 'Pyridoxalphosphat-Enzyme verteilen Aminogruppen: Aminosäure-Bildung +2 % pro Stufe, alle 25 Stufen ×1,2.', cof: 'b6', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, ms: 1.2, parent: 'wegB6', group: 'wirkung' },
  { id: 'purin', name: 'Purin-Synthese', info: 'Folat liefert C1-Gruppen für den Bau neuer Nukleotide: Nukleotide +2 % pro Stufe, alle 25 Stufen ×1,2.', cof: 'folat', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.02, ms: 1.2, parent: 'wegFolat', group: 'wirkung' },
  { id: 'methyl', name: 'Methionin-Synthase', info: 'Cobalamin und Folat halten den Methyl-Kreislauf in Gang, den die Zelle für DNA und Chromatin braucht: DNA beim Generationswechsel +0,5 % pro Stufe, alle 25 Stufen ×1,05.', cof: 'b12', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.005, ms: 1.05, stage3: true, group: 'wirkung' },
  // Punkt 272 (v0.67.0): Belohnungen des Genom-Strangs, +1 % je Stufe auf zwei Größen, ohne Meilensteine
  { id: 'pdh', name: 'Pyruvat-Dehydrogenase-Komplex', info: 'Ein riesiger Enzymkomplex macht aus Pyruvat Acetyl-CoA, mit NAD⁺ und Coenzym A als Cofaktoren. Er verbindet die Glykolyse mit Citratzyklus und Fettsäure-Synthese. ATP und Lipide +1 % pro Stufe.', cof: 'nad', cof2: 'coa', base: 2, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, to: ['atp', 'lipid'], mile: 'exonmischung', group: 'wirkung' },
  { id: 'acp', name: 'Acyl-Carrier-Protein', info: 'Trägt die wachsende Fettsäure von Enzym zu Enzym. Sein langer, beweglicher Arm (Phosphopantethein) stammt aus Coenzym A. Lipide und Biomasse +1 % pro Stufe.', cof: 'coa', base: 2, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, to: ['lipid', 'biomasse'], mile: 'exonmischung', group: 'wirkung' },
  { id: 'myoglobin', name: 'Myoglobin', info: 'Bindet Sauerstoff mit einer Häm-Gruppe und hält ihn als Vorrat bereit, etwa für Muskelzellen bei Belastung. Kampf (Schaden und Lebenspunkte) und ATP +1 % pro Stufe.', cof: 'haem', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, to: ['kampf', 'atp'], mile: 'genfamilien', group: 'wirkung' },
  { id: 'sdh', name: 'Succinat-Dehydrogenase', info: 'Komplex II gehört zum Citratzyklus und zur Atmungskette zugleich. FAD nimmt die Elektronen des Succinats auf, im Komplex sitzt außerdem ein Häm. ATP und Enzyme +1 % pro Stufe.', cof: 'fad', cof2: 'haem', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, to: ['atp', 'enzym'], mile: 'endotransfer', group: 'wirkung' },
  { id: 'shmt', name: 'Serin-Hydroxymethyltransferase', info: 'Macht aus Serin Glycin. Die übrige C1-Einheit übernimmt Folat und liefert sie für den Bau von Nukleotiden; das Enzym arbeitet mit Pyridoxalphosphat. Aminosäuren und Nukleotide +1 % pro Stufe.', cof: 'b6', cof2: 'folat', base: 1, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, to: ['aminosaeure', 'nukleotid'], mile: 'polyploidie', parent: 'wegFolat', group: 'wirkung' },
  // Punkt 302 (v0.78.0): Kampf-Ausbauten, ab dem Eukaryoten mit den Lysosomen
  { id: 'nox', name: 'NADPH-Oxidase', info: 'Oxidativer Burst: Die NADPH-Oxidase sitzt in der Membran der Nahrungsvakuole und macht aus Sauerstoff Superoxid, das die Beute angreift. Amöben wie Dictyostelium haben sie ebenso wie die Fresszellen in unserem Blut. Das Enzym trägt FAD und zwei Häm-Gruppen. Schaden im Kampf +1 % pro Stufe.', cof: 'fad', cof2: 'haem', base: 2, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.01, to: ['schaden'], stage3: true, gene: { id: 'vatpase', name: 'V-ATPase' }, group: 'wirkung' },
  { id: 'mpo', name: 'Myeloperoxidase', info: 'Ein Häm-Enzym der Neutrophilen, der häufigsten weißen Blutzellen des Menschen. Aus Wasserstoffperoxid und Chlorid macht es Hypochlorit, den Wirkstoff von Bleiche. Das zerstört auch Wachshüllen und Schleim. Mehr Schaden gegen zähe Gegner (viele Lebenspunkte, wenig Schaden: Mykobakterien, Biofilme, Pilze und viele Bosse), +1,5 % pro Stufe.', cof: 'haem', base: 2, ratio: SYNTH_RATIO, max: LAB_CAP.top, per: 0.015, to: ['zaeh'], stage3: true, gene: { id: 'vatpase', name: 'V-ATPase' }, group: 'wirkung' },
];
export const SYNTH_UP = Object.fromEntries(SYNTH_UPS.map((u) => [u.id, u])) as Record<SynthUpId, SynthUp>;

/** Höchstzahl der Plätze (1 + Upgrades), dazu einer aus dem Meilenstein Horizontaler Gentransfer (Punkt 272) */
export const SLOT_MAX = 4;
export const SLOT_ALL = SLOT_MAX + 1;
export function newSlot(): SynthSlot {
  return { order: null, left: 0, total: 0, last: null, repeat: true };
}

export function newSynth(): SynthState {
  return {
    cof: Object.fromEntries(RECIPES.map((r) => [r.id, 0])) as Record<CofactorId, number>,
    slots: Array.from({ length: SLOT_ALL }, newSlot),
    up: Object.fromEntries(SYNTH_UPS.map((u) => [u.id, 0])) as Record<SynthUpId, number>,
    done: 0,
    exp: Object.fromEntries(RECIPES.map((r) => [r.id, 0])) as Record<CofactorId, number>,
  };
}

// ---------- Abfragen ----------

/** Ist die Biosynthese freigeschaltet (Gen Cofaktor-Synthese, ab Proto-Eukaryot)? */
export function synthOpen(s: GameState): boolean {
  return (s.prestige.stage ?? 1) >= 2 && (s.prestige.genes.cofaktor ?? 0) > 0;
}

export function synthOf(s: GameState): SynthState {
  return s.run.synth;
}

/** Ausbau mit vielen Stufen (Grenze 100, mit dem Gen 200)? */
export const isLong = (id: SynthUpId): boolean => SYNTH_UP[id].max === LAB_CAP.top;
/** Ist die Grenze auf 200 angehoben? */
export const labCapOpen = (s: GameState): boolean => (s.prestige.genes[LAB_CAP.gene] ?? 0) > 0;
/** Letzte Stufe, die gerade erreichbar ist */
export const upMax = (s: GameState, id: SynthUpId): number => (isLong(id) && !labCapOpen(s) ? LAB_CAP.base : SYNTH_UP[id].max);
/** Faktor eines Synthese-Upgrades bei Stufe lvl: (1 + per × Stufe) × ms^⌊Stufe / 25⌋ */
export function upMultAt(id: SynthUpId, lvl: number): number {
  const u = SYNTH_UP[id];
  if (lvl <= 0 || !u.per) return 1;
  const early = Math.min(lvl, u.knee ?? lvl);
  return (1 + u.per * early + (u.perLate ?? 0) * (lvl - early)) * Math.pow(u.ms ?? 1, Math.floor(lvl / SYNTH_MS));
}
/** Wirkungsfaktor eines Synthese-Upgrades (1 ohne Biosynthese) */
export function synthMult(s: GameState, id: SynthUpId): number {
  return upMultAt(id, s.run.synth?.up?.[id] ?? 0);
}
/** Ausbauten mit addierter Wirkung auf eine Größe oder mehrere (1 + Summe) */
export function labMult(s: GameState, ...to: LabTarget[]): number {
  const up = s.run.synth?.up;
  let sum = 0;
  if (up) for (const u of LAB_COMBI) if (u.to!.some((x) => to.includes(x))) sum += (u.per ?? 0) * (up[u.id] ?? 0);
  return 1 + sum;
}
const LAB_COMBI = SYNTH_UPS.filter((u) => u.to);
/** Nächster Meilenstein (Stufe) eines Upgrades mit vielen Stufen bis zur Grenze `max`, sonst null */
export function nextMilestone(id: SynthUpId, lvl: number, max = SYNTH_UP[id].max): number | null {
  if (!SYNTH_UP[id].ms) return null;
  const n = (Math.floor(lvl / SYNTH_MS) + 1) * SYNTH_MS;
  return n <= max ? n : null;
}

// ---------- Gerichtete Evolution (Punkt 227) ----------

/**
 * Ertrag +x je fertiger Synthese eines Wegs, beim kürzesten Auftrag (NAD⁺); längere zählen entsprechend mehr. `refDur` folgt der
 * Grunddauer von NAD⁺, damit gesammelte Erfahrung in alten Spielständen gleich viel wert bleibt (v0.78.0).
 */
export const SYNTH_EXP = { per: 0.001, refDur: 2700, step: 0.1 };
/** Ertrags-Bonus je fertiger Synthese dieses Wegs */
export function expPer(id: CofactorId): number {
  return SYNTH_EXP.per * (RECIPE[id].dur / SYNTH_EXP.refDur);
}
/** Faktor aus der Erfahrung eines Wegs (1 + Bonus × fertige Synthesen) */
export function expMult(s: GameState, id: CofactorId): number {
  return 1 + expPer(id) * (s.run.synth?.exp?.[id] ?? 0);
}
/** Anzeige: Fortschritt zum nächsten +10 % (0–1) und Synthesen bis dahin */
export function expProgress(s: GameState, id: CofactorId): { bonus: number; frac: number; left: number } {
  const bonus = expMult(s, id) - 1;
  const step = SYNTH_EXP.step;
  const frac = (bonus % step) / step;
  const left = Math.ceil((step - (bonus % step)) / expPer(id) - 1e-9);
  return { bonus, frac, left };
}

export function slotCount(s: GameState): number {
  return Math.min(SLOT_MAX, 1 + (s.run.synth.up.plaetze ?? 0)) + extraSlots(s);
}
function extraSlots(s: GameState): number { return hasMilestone(s, 'gentransfer') ? 1 : 0; }
/** Plätze, die mit allen Ausbauten möglich sind */
export function slotMax(s: GameState): number {
  return SLOT_MAX + extraSlots(s);
}

export function recipeOpen(s: GameState, id: CofactorId): boolean {
  const need = RECIPE[id].need;
  if (!need) return true;
  if (need === 'stage3') return (s.prestige.stage ?? 1) >= 3;
  return (s.run.synth.up[need] ?? 0) > 0;
}

function stockOf(s: GameState, res: SynthRes): Num {
  const r = s.run;
  switch (res) {
    case 'biomasse': return r.biomass;
    case 'nukleotide': return r.nucleotides;
    case 'aminosaeure': return r.amino;
    case 'lipid': return r.lipids;
  }
}
/** Punkt 221: Vorräte der Einsatz-Ressourcen oben im Labor (Lipide erst ab Stufe 2) */
export function labStocks(s: GameState): { res: SynthRes; v: Num }[] {
  const ids: SynthRes[] = (s.prestige.stage ?? 1) >= 2 ? ['biomasse', 'nukleotide', 'aminosaeure', 'lipid'] : ['biomasse', 'nukleotide', 'aminosaeure'];
  return ids.map((res) => ({ res, v: stockOf(s, res) }));
}
function take(s: GameState, res: SynthRes, x: Num) {
  const r = s.run;
  switch (res) {
    case 'biomasse': r.biomass = r.biomass.sub(x); break;
    case 'nukleotide': r.nucleotides = r.nucleotides.sub(x); break;
    case 'aminosaeure': r.amino = r.amino.sub(x); break;
    case 'lipid': r.lipids = r.lipids.sub(x); break;
  }
}

/** flow: wird nicht vorab bezahlt, sondern während der Laufzeit aus dem Zustrom abgezweigt (Aminosäuren) */
export interface SynthCost { res: SynthRes; amount: Num; ok: boolean; flow?: boolean }

/** Preis-Tabelle der Stufe (Stufe 1 hat kein Labor; vorsichtshalber wie Stufe 2) */
export function recipePrice(s: GameState, id: CofactorId): Partial<Record<SynthRes, number>> {
  return RECIPE[id].price[(s.prestige.stage ?? 1) >= 3 ? 3 : 2];
}

/** Einsatz eines Auftrags: feste Menge je Stufe (Punkt 225), unabhängig von der laufenden Produktion */
export function recipeCost(s: GameState, id: CofactorId): SynthCost[] {
  return (Object.entries(recipePrice(s, id)) as [SynthRes, number][]).map(([res, n]) => {
    const amount = D(n);
    // Aminosäuren werden von den Ribosomen laufend verbraucht, ein Vorrat bildet sich kaum:
    // der Auftrag zweigt sie deshalb während der Laufzeit aus dem Zustrom ab
    if (res === 'aminosaeure') return { res, amount, ok: true, flow: true };
    return { res, amount, ok: stockOf(s, res).gte(amount) };
  });
}

/** Dauer eines Auftrags mit den Tempo-Upgrades */
export function recipeDur(s: GameState, id: CofactorId): number {
  return RECIPE[id].dur / synthMult(s, 'tempo');
}

/** Ertrag aller Aufträge aus dem Stammbaum (Punkt 227: Cofaktor-Recycling, Vitamin-Transporter) */
export function labGeneMult(s: GameState): number {
  return geneMult(s, 'recycling') * geneMult(s, 'vittrans') * countBonus(s, 'labor');
}
export function recipeYield(s: GameState, id: CofactorId): number {
  return Math.round(RECIPE[id].yield * synthMult(s, 'ertrag') * labGeneMult(s) * expMult(s, id) * 100) / 100;
}

export function canStart(s: GameState, slot: number, id: CofactorId): boolean {
  if (!synthOpen(s) || slot < 0 || slot >= slotCount(s)) return false;
  if (s.run.synth.slots[slot].order) return false;
  if (!recipeOpen(s, id)) return false;
  return recipeCost(s, id).every((c) => c.ok);
}

/** Auftrag in einem freien Platz starten; Einsatz wird sofort abgezogen */
export function startOrder(s: GameState, slot: number, id: CofactorId): boolean {
  if (!canStart(s, slot, id)) return false;
  const sl = s.run.synth.slots[slot];
  const d = recipeDur(s, id);
  sl.aa = 0;
  for (const c of recipeCost(s, id)) {
    if (c.flow) sl.aa = c.amount.toNumber() / d;
    else take(s, c.res, c.amount);
  }
  sl.order = id;
  sl.left = d;
  sl.total = d;
  sl.last = id;
  return true;
}

/** Laufenden Auftrag abbrechen (Einsatz verfällt); schaltet für den Platz auch das Wiederholen aus (Punkt 225) */
export function cancelOrder(s: GameState, slot: number): boolean {
  const sl = s.run.synth.slots[slot];
  if (!sl?.order) return false;
  sl.repeat = false;
  sl.order = null;
  sl.left = 0;
  sl.total = 0;
  sl.aa = 0;
  return true;
}

/** Aminosäure-Bedarf aller laufenden Aufträge pro Sekunde (bekommen im Tick nur, was Ribosomen und De novo übrig lassen) */
export function synthAminoDraw(s: GameState): number {
  const sy = s.run.synth;
  if (!sy || !synthOpen(s)) return 0;
  let a = 0;
  for (const sl of sy.slots) if (sl.order) a += sl.aa ?? 0;
  return a;
}

/** Cofaktoren, mit denen ein Ausbau bezahlt wird (jeder kostet `upCost`) */
export function upCofs(id: SynthUpId): CofactorId[] {
  const u = SYNTH_UP[id];
  return u.cof2 ? [u.cof, u.cof2] : [u.cof];
}
/** Ausbau in dieser Stufe und mit diesem Genom überhaupt schon bekannt? */
export function upKnown(s: GameState, id: SynthUpId): boolean {
  const u = SYNTH_UP[id];
  return (!u.stage3 || (s.prestige.stage ?? 1) >= 3) && (!u.mile || hasMilestone(s, u.mile));
}
export function upCost(s: GameState, id: SynthUpId): number {
  const u = SYNTH_UP[id];
  const lvl = s.run.synth.up[id] ?? 0;
  return Math.ceil(u.base * Math.pow(u.ratio, lvl));
}

/** Fehlende Bedingung eines Synthese-Upgrades als Text, sonst null */
export function upLock(s: GameState, id: SynthUpId): string | null {
  const u = SYNTH_UP[id];
  if (u.stage3 && (s.prestige.stage ?? 1) < 3) return 'Erst als Eukaryot';
  if (u.mile && !hasMilestone(s, u.mile)) return `Genom-Abschnitt ${milestoneOf(u.mile).at}`;
  if (u.gene && (s.prestige.genes[u.gene.id] ?? 0) <= 0) return `Braucht ${u.gene.name}`;
  if (u.parent && (s.run.synth.up[u.parent] ?? 0) <= 0) return `Braucht ${SYNTH_UP[u.parent].name}`;
  return null;
}

export function canBuyUp(s: GameState, id: SynthUpId): boolean {
  if (!synthOpen(s) || upLock(s, id)) return false;
  if ((s.run.synth.up[id] ?? 0) >= upMax(s, id)) return false;
  const c = upCost(s, id);
  return upCofs(id).every((k) => s.run.synth.cof[k] >= c);
}

export function buySynthUp(s: GameState, id: SynthUpId): boolean {
  if (!canBuyUp(s, id)) return false;
  const c = upCost(s, id);
  for (const k of upCofs(id)) s.run.synth.cof[k] -= c;
  s.run.synth.up[id] = (s.run.synth.up[id] ?? 0) + 1;
  return true;
}

// ---------- „Alle bezahlbaren +1“ (Punkt 298, v0.77.0) ----------
/** Ausbauten, die gerade zusammen bezahlbar sind: billigste zuerst, jeder höchstens eine Stufe */
export function affordUps(s: GameState): SynthUpId[] {
  const left = { ...s.run.synth.cof };
  return SYNTH_UPS.map((u) => u.id).filter((id) => upKnown(s, id) && canBuyUp(s, id))
    .map((id) => ({ id, c: upCost(s, id) })).sort((a, b) => a.c - b.c)
    .filter(({ id, c }) => { const k = upCofs(id); if (k.some((x) => left[x] < c)) return false; for (const x of k) left[x] -= c; return true; })
    .map((x) => x.id);
}
/** Kauft sie; gibt die gekauften Ausbauten zurück */
export function buyAllUps(s: GameState): SynthUpId[] {
  return affordUps(s).filter((id) => buySynthUp(s, id));
}

/** Anzahl freier, nutzbarer Plätze (Abzeichen am Reiter) */
export function freeSlots(s: GameState): number {
  if (!synthOpen(s)) return 0;
  let n = 0;
  for (let i = 0; i < slotCount(s); i++) if (!s.run.synth.slots[i].order) n++;
  return n;
}

// ---------- Punkt 230 (v0.56.0): Listen sortieren, Erledigtes ausblenden ----------

/** Rang eines Auftrags in der Auswahl: 0 bezahlbar, 1 offen aber zu teuer, 2 gesperrt */
export function recipeRank(s: GameState, id: CofactorId): number {
  if (!recipeOpen(s, id)) return 2;
  return recipeCost(s, id).every((c) => c.ok) ? 0 : 1;
}
/** Ausbau auf Maximalstufe (wird in der Liste ausgeblendet) */
export function upDone(s: GameState, id: SynthUpId): boolean {
  return (s.run.synth.up[id] ?? 0) >= upMax(s, id);
}
/** Rang eines Ausbaus: 0 bezahlbar, 1 offen aber zu teuer, 2 gesperrt, 3 erledigt */
export function upRank(s: GameState, id: SynthUpId): number {
  if (upDone(s, id)) return 3;
  if (upLock(s, id)) return 2;
  return canBuyUp(s, id) ? 0 : 1;
}
/** Stabil nach Rang sortieren: innerhalb einer Gruppe bleibt die feste Reihenfolge */
export function sortByRank<T>(ids: T[], rank: (id: T) => number): T[] {
  return ids.map((id, i) => ({ id, i, r: rank(id) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.id);
}

/** Punkt 231: fehlende Mengen für einen Auftrag (nur vorab bezahlte Ressourcen) */
export function recipeMissing(s: GameState, id: CofactorId): { res: SynthRes; amount: Num }[] {
  return recipeCost(s, id).filter((c) => !c.ok).map((c) => ({ res: c.res, amount: c.amount.sub(stockOf(s, c.res)) }));
}

// ---------- Ablauf ----------

/**
 * Aufträge laufen in Echtzeit weiter, auch offline (der Offline-Fortschritt ruft den Tick auf).
 * Fertige Aufträge werden gutgeschrieben; mit dem Upgrade „Rückkopplung“ startet der Platz das
 * Rezept neu, sobald der Einsatz da ist.
 */
export function synthTick(s: GameState, dt: number, aaFrac = 1): number {
  if (!synthOpen(s)) return 0;
  const sy = s.run.synth;
  let finished = 0;
  const n = slotCount(s);
  for (let i = 0; i < n; i++) {
    const sl = sy.slots[i];
    let t = dt;
    // Mehrere Runden in einem großen Schritt (offline) nacheinander abarbeiten
    for (let guard = 0; guard < 50 && t > 0; guard++) {
      if (!sl.order) {
        if (sy.up.auto > 0 && sl.repeat && sl.last && startOrder(s, i, sl.last)) continue;
        break;
      }
      // Punkt 229: Aufträge mit Aminosäuren laufen nur so schnell, wie die Ribosomen Aminosäuren übrig lassen
      const f = (sl.aa ?? 0) > 0 ? Math.max(0, Math.min(1, aaFrac)) : 1;
      if (f <= 0) break;
      const step = Math.min(t, sl.left / f);
      sl.left -= step * f;
      t -= step;
      if (sl.left > 1e-9) break;
      sy.cof[sl.order] = Math.round((sy.cof[sl.order] + recipeYield(s, sl.order)) * 100) / 100;
      // Punkt 227: gerichtete Evolution, jede fertige Synthese zählt für ihren Weg
      sy.exp[sl.order] = (sy.exp[sl.order] ?? 0) + 1;
      sl.order = null;
      sl.left = 0;
      sl.total = 0;
      sl.aa = 0;
      finished++;
    }
  }
  sy.done += finished;
  // Feedback 188: Gesamtzähler der fertigen Aufträge (Metabolon)
  if (finished > 0) {
    s.prestige.orders = (s.prestige.orders ?? 0) + finished;
    s.run.labOrders = (s.run.labOrders ?? 0) + finished;
  }
  return finished;
}

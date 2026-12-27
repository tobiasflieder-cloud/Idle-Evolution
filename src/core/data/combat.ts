// Kampf: Jägerzelle, Merkmale, Kampf-Enzyme, Fremdgene, Phagozytose, Hydrolasen
import type { Gate } from './structures';
import { META_KNICK } from './metabolism';

// ---------- Kampf ----------
export type TraitId = 'geissel' | 'zellwand' | 'toxin' | 'kapsel';
export interface TraitDef {
  id: TraitId;
  name: string;
  role: string;
  info: string;
  baseCost: number; // Proteine
  ratio: number;
  /** Multiplikator pro Stufe (Zellwand: LP, Geißel: Tempo, Bakteriozin: Schaden, Kapsel: weniger Schaden) */
  mult: number;
}
export const TRAITS: TraitDef[] = [
  { id: 'geissel', name: 'Geißel', role: 'Tempo', info: 'Schneller beim Gegner: mehr Angriffe pro Sekunde.', baseCost: 100, ratio: 1.6, mult: 1.1 },
  { id: 'zellwand', name: 'Zellwand', role: 'Lebenspunkte', info: 'Dickeres Peptidoglykan hält mehr aus.', baseCost: 100, ratio: 1.6, mult: 1.15 },
  { id: 'toxin', name: 'Bakteriozin', role: 'Schaden', info: 'Abgegebene Toxine, die konkurrierende Bakterien abtöten.', baseCost: 125, ratio: 1.6, mult: 1.15 },
  { id: 'kapsel', name: 'Kapsel', role: 'Schutz', info: 'Eine Schleimhülle aus Polysacchariden. Gegner können schlechter angreifen.', baseCost: 125, ratio: 1.6, mult: 1.1 },
];
// ---------- Kampf-Enzyme (Feedback 78), bezahlt mit Enzymen ab der Enzym-Ära ----------
export type CombatEnzId = 'lysozym' | 'katalase';
export const COMBAT_ENZ: { id: CombatEnzId; name: string; role: string; info: string; baseCost: number; ratio: number; mult: number; boss?: number; /** Zusatz je Stufe gegen den Schaden giftiger Gegner (Stufe 4) */ detox?: number }[] = [
  {
    id: 'lysozym', name: 'Lysozym', role: 'Schaden',
    info: 'Spaltet das Peptidoglykan der Zellwand gegnerischer Bakterien. Schaden ×1,12 pro Stufe, gegen gepanzerte Bosse zusätzlich ×1,05.',
    baseCost: 400, ratio: 2, mult: 1.12, boss: 1.05,
  },
  {
    id: 'katalase', name: 'Katalase & SOD', role: 'Schutz',
    info: 'Katalase und Superoxid-Dismutase entgiften reaktive Sauerstoffverbindungen und Gegnergifte. Erlittener Schaden ×0,92 pro Stufe.',
    baseCost: 400, ratio: 2, mult: 0.92, detox: 0.97,
  },
];
export const CENZ = Object.fromEntries(COMBAT_ENZ.map((e) => [e.id, e])) as Record<CombatEnzId, (typeof COMBAT_ENZ)[number]>;

/** Meilensteine der Merkmale: alle 10 Stufen ein großer Bonus */
export const TRAIT_BLOCK = { size: 10, mult: 2 };
export const TRAIT = Object.fromEntries(TRAITS.map((t) => [t.id, t])) as Record<TraitId, TraitDef>;
/** Merkmale in Stufe 2: Eukaryoten haben keine Zellwand und keine Bakteriozine; gleiche Wirkung, andere Biologie */
export const TRAIT2: Record<TraitId, { name: string; info: string }> = {
  geissel: { name: 'Geißel (9+2)', info: 'Ein kräftiger Geißelschlag bringt die Zelle schneller an den Gegner: mehr Angriffe pro Sekunde.' },
  zellwand: { name: 'Zellkortex', info: 'Ein dichtes Netz aus Aktin direkt unter der Membran macht die Zelle widerstandsfähig, ganz ohne starre Wand.' },
  toxin: { name: 'Porenbildner', info: 'Peptide wie die Amoebaporen der Amöben stanzen Löcher in die Membran von Bakterien.' },
  kapsel: { name: 'Glykokalyx', info: 'Eine Hülle aus Zuckerketten auf der Membran fängt Angriffe ab.' },
};

/** Merkmale in Stufe 4: Dictyostelium-Amöben haben keine Geißel, sie kriechen */
export const TRAIT4: Partial<Record<TraitId, { name: string; info: string }>> = {
  geissel: { name: 'Scheinfüßchen', info: 'Aktin schiebt die Membran nach vorn, Myosin zieht den Rest nach. Schnelle Schutzzellen sind öfter am Gegner.' },
};

export const CREATURE = {
  name: 'Jägerzelle',
  baseCost: 120000,
  costRatio: 1.32,
  hp: 20,
  dps: 2,
  atp: 0.5, // pro Kreatur im Kampf
  pauseAfterWin: 1.5, // s
  /**
   * Kampftempo (Feedback 108): Faktor auf den Schaden beider Seiten. Ändert nicht, wer gewinnt, nur wie lange
   * es dauert. Normale Wellen ein paar Sekunden, Bosse bei ausgeglichener Stärke etwa 20–30 s.
   */
  pace: 2,
  bossPace: 0.8,
  recoverAfterLoss: 6, // s
  farmAfterLoss: 10, // Siege auf der Welle davor, dann neuer Versuch
};

/** Kampfdauer ab Stufe 3 (Punkt 283, v0.73.0): `base` × (bisherige Dauer)^`pow` Sekunden, Bosse `boss`; siehe `fightPace` */
export const FIGHT_TIME = { base: 10, boss: 18, pow: 0.35 };

/**
 * Fremdgene (Feedback 136): Besiegte Gegner setzen DNA frei, die Zelle nimmt Bruchstücke auf (natürliche
 * Transformation, horizontaler Gentransfer). Nur für Kampf-Upgrades, zusätzlich zu Proteinen bzw. Enzymen.
 * Menge je Welle: base × growth^(Welle − 1), Bosse ×boss, Endbosse ×final, erster Sieg über Welle 1 in dieser
 * Generation ×first (Feedback 152: nicht mehr für jede neue Höchstwelle). Verfallen beim Generationswechsel.
 * Kosten: Merkmale trait.base × g × trait.ratio^Stufe (Kampf-Enzyme seit v0.46.0 ohne Fremdgene, Punkt 202), mit dem
 * Generationsfaktor g = min(genMax, 1 + genStep × (Generation − 1)). Wachstum je Welle und Kostenanstieg je Stufe
 * sind gleich: Die besiegte Welle liegt etwa bei der Merkmal-Stufe, darum kostet eine Stufe in jeder Phase etwa
 * gleich viele Siege. Ein steilerer Anstieg kippt schlagartig (Fremdgene einziger Engpass, Kampf bleibt stehen);
 * darum wird der Preis über g je Generation angehoben (v0.24.0, Feedback 142).
 */
export const FREMD = {
  /** v0.28.0 (Feedback 152): 4 statt 3, weil der Erstsieg-Bonus nur noch für Welle 1 gilt */
  base: 4,
  growth: 1.3,
  boss: 5,
  final: 10,
  /** Erster Sieg über Welle 1 in dieser Generation: ×first, bezahlt das erste Merkmal (Feedback 141, 142; ab v0.28.0 nur Welle 1, Feedback 152) */
  first: 20,
  /** Grundpreis je Generation ×(1 + genStep × (Generation − 1)), höchstens ×genMax (Feedback 142) */
  genStep: 1,
  genMax: 4,
  trait: { base: 14, ratio: 1.3 },
  /**
   * Restriktionsenzyme (Feedback 153): Was über der Schwelle liegt, zerfällt mit dieser Halbwertszeit (Sekunden).
   * Schwelle: je eine weitere Stufe aller Kampf-Upgrades (so bleibt „Alle +1“ bezahlbar), mindestens capMin × billigster Preis.
   */
  halfLife: 60,
  capMin: 3,
  /** Feedback 160: Nukleotide je abgebautem Fremdgen (Exonukleasen zerlegen die Schnipsel, die Zelle verwertet sie) */
  nucPer: 1,
  info: 'Wer einen Gegner auflöst, setzt dessen DNA frei. Viele Bakterien nehmen solche Bruchstücke auf und bauen nützliche Gene ins eigene Erbgut ein (natürliche Transformation, horizontaler Gentransfer). Vibrio cholerae tötet Nachbarzellen sogar gezielt mit seinem Typ-VI-Sekretionssystem, einer molekularen Speerschleuder, und nimmt danach deren DNA auf. Im Spiel: Fremdgene gibt es nur im Kampf, sie bezahlen zusammen mit Proteinen die Merkmale (Kampf-Enzyme kosten nur Enzyme) und verfallen beim Generationswechsel. Fremde DNA, die die Zelle nicht braucht, bauen Restriktionsenzyme ab: Bakterien schützen ihr eigenes Erbgut durch Methylierung und zerschneiden unmethylierte fremde DNA. Im Spiel: Was über dem Vorrat für je eine weitere Stufe aller Kampf-Upgrades liegt, zerfällt (Halbwertszeit 1 Minute). Exonukleasen zerlegen die Stücke zu Nukleotiden, die die Zelle wiederverwertet. Der Abbau lässt sich hier und in den Optionen abschalten.',
};
/**
 * Phagozytose (Gen Arp2/3, Kampf-Upgrade): Kleine Gegner (Größe ≤ erlaubte Größe) werden sofort verschlungen, wenn
 * der Schwarm mindestens `need` × 0,9^(Stufe − 1) so stark ist wie sie. Gegen große Gegner (Bosse) wirkt sie nicht.
 * Kosten: Enzyme bzw. Proteine plus Fremdgene (`fremd`). Punkt 283: Stufe `knick` ist kein Ende, danach wirkt jede Stufe
 * schwächer (`knickEff`) und die Preise steigen je Stufe zusätzlich um ×`late` (Fremdgene also ×2 statt ×1,6).
 * `base3`/`base4`: Grundpreis in Fremdgenen für Stufe 3 und 4; dort liefern die Wellen viel mehr Fremdgene. Der
 * Knick kommt trotzdem früh, danach geht es langsam weiter (Stand siehe docs/design/balancing.md).
 */
export const PHAGO = { baseCost: 600, ratio: 2, knick: 25, late: 1.25, need: 0.6, step: 0.9, fremd: { ratio: 1.6 }, base3: 1e12, base4: 3e7 };
/** Verdauung verschlungener Beute (Punkt 283): Sekunden der laufenden Bildung und Zuwachs je Ausbau, siehe `digestSecs` */
export const DIGEST = { base: 0.04, perLyso: 0.02, perPh: 0.1, perHydro: 0.1, perPhago: 0.05 };
/** Wirksame Stufen mit Knick (Punkt 283): bis dahin voll, darüber ein Drittel */
export function knickEff(knick: number | undefined, lvl: number): number {
  return knick === undefined || lvl <= knick ? lvl : knick + (lvl - knick) * META_KNICK.eff;
}
/** Zusätzlicher Preisfaktor der Stufe `owned` + 1 über dem Knick */
export function knickCost(knick: number | undefined, late: number, owned: number): number {
  return Math.pow(late, Math.max(0, owned + 1 - (knick ?? Infinity)));
}
/** Hydrolasen-Upgrades (Kampf, Stufe 3), bezahlt mit Hydrolasen */
export type HydroUpId = 'gross' | 'wachs' | 'virus';
export const HYDRO_UP: { id: HydroUpId; name: string; info: string; baseCost: number; ratio: number; /** nur für Schalter */ max?: number; /** Knickstufe */ knick?: number; mult: number; gate?: Gate }[] = [
  {
    id: 'gross', name: 'Große Nahrungsvakuole',
    info: 'Mehr Hydrolasen in den Lysosomen: Auch mittelgroße Gegner (Legionellen, Mykobakterien) lassen sich verschlingen und verdauen. Braucht Phagozytose.',
    baseCost: 2e6, ratio: 1, max: 1, mult: 1, gate: { type: 'gene', id: 'arp23' },
  },
  {
    id: 'wachs', name: 'Lipasen gegen Wachs',
    info: 'Lipasen und Esterasen spalten die Mykolsäure-Wachshülle der Mykobakterien. Deren Lebenspunkte ×0,8 pro Stufe.',
    baseCost: 1e7, ratio: 1.8, knick: 15, mult: 0.8,
  },
  {
    id: 'virus', name: 'Nukleasen im Endosom',
    info: 'Lysosomale Nukleasen zerlegen das Erbgut eingedrungener Viren, bevor es sich vermehrt. Schaden durch Viren ×0,85 pro Stufe.',
    baseCost: 1.5e7, ratio: 1.9, knick: 15, mult: 0.85,
  },
];
export const HYDRO = Object.fromEntries(HYDRO_UP.map((h) => [h.id, h])) as Record<HydroUpId, (typeof HYDRO_UP)[number]>;
/** Dieselben Upgrades im Zellverbund: andere Gegner, andere Enzyme */
export const HYDRO4: Record<HydroUpId, { name: string; info: string }> = {
  gross: { name: 'Große Nahrungsvakuole', info: 'Mehr Hydrolasen in den Lysosomen: Auch Stücke eines Pseudomonas-Biofilms lassen sich verschlingen und verdauen. Braucht Phagozytose.' },
  wachs: { name: 'Chitinasen gegen Pilze', info: 'Chitinasen spalten das Chitin in der Zellwand der Pilzfäden. Lebenspunkte der Pilze ×0,8 pro Stufe.' },
  virus: { name: 'Proteasen gegen Würmer', info: 'Fadenwürmer schützt eine Hülle aus Kollagen. Lysosomale Proteasen greifen sie an, und angegriffene Würmer fressen weniger. Schaden der Fadenwürmer ×0,85 pro Stufe.' },
};

// Stammbaum: Gene, Äste, zählende Boni
import type { Gate, Stage } from './structures';

// ---------- Prestige: Gene ----------
export type GeneId =
  | 'ptsG' | 'rrn' | 'amyE' | 'bacteriocin' | 'mur' | 'spo0A' | 'relA' | 'paralog'
  | 'trpL' | 'rpoS' | 'groEL' | 'dnaK' | 'rpoH' | 'isel' | 'crp' | 'ilv' | 'exo' | 'quorum' | 'dnaE' | 'tra' | 'gyrA' | 'kernhuelle' | 'operon'
  // Stufe 2 (Proto-Eukaryot), Wurzel Kernhülle
  | 'sec61' | 'fatp' | 'aktin' | 'histon' | 'copii' | 'seipin' | 'tubulin' | 'topo2' | 'srp' | 'dynein' | 'spliceo' | 'mito' | 'eukaryot' | 'cofaktor' | 'recycling' | 'mapk'
  // Stufe 3 (Eukaryot), Wurzel Aktomyosin
  | 'globine' | 'cox' | 'myosin' | 'telomer' | 'vatpase' | 'spektrin' | 'nup' | 'm6p' | 'tomtim' | 'arp23' | 'kohesin'
  | 'rnai' | 'genomdup' | 'fas' | 'mitoteil' | 'p450' | 'csaA' | 'vittrans'
  // Zählende Boni (Feedback 188)
  | 'crispr' | 'zweikomp' | 'netzwerk' | 'altspleiss' | 'bossmem' | 'endogen' | 'eve' | 'metabolon'
  // Biomasse-Gene (Feedback 191)
  | 'ftsZ' | 'tor' | 'cdk'
  // Kleine zählende Gene (Punkt 248)
  | 'sigma70' | 'ppgpp' | 'hfq' | 'sidero' | 'toxanti' | 'porin'
  | 'kinesin' | 'ubiquitin' | 'hsp90' | 'clathrin' | 'nadkinase' | 'lamin'
  | 'peroxin' | 'integrin' | 'kinetochor' | 'calmodulin' | 'ampk'
  // Teil-Gene (Punkt 264): eigene Gene hinter dem Original, Wirkung aufgeteilt
  | 'ptsHI' | 'rpl' | 'dnaQ' | 'dnaN' | 'gyrB'
  // DNA-Gene der späten Stufe 2 (Punkt 268)
  | 'orc' | 'mcm' | 'kondensin' | 'porvor'
  | 'spase' | 'h3h4' | 'raptor' | 'u456'
  | 'coxn' | 'terc' | 'separase'
  // Stufe 4 (Zellverbund), Wurzel csaA
  | 'acaA' | 'carA' | 'pdsA';
/** Äste des Stammbaums (Feedback 56) */
export type BranchId = 'wachstum' | 'stoffwechsel' | 'kampf' | 'erbgut' | 'signale' | 'wanderung' | 'frucht' | 'abwehr';
export const BRANCHES: { id: BranchId; name: string; res: string }[] = [
  { id: 'wachstum', name: 'Wachstum', res: 'biomasse' },
  { id: 'stoffwechsel', name: 'Stoffwechsel', res: 'atp' },
  { id: 'kampf', name: 'Kampf', res: 'beutereste' },
  { id: 'erbgut', name: 'Erbgut', res: 'dna' },
];
/** Äste des Stammbaums 4 (Zellverbund); gebaut ist bisher nur „Signale“ */
export const BRANCHES4: { id: BranchId; name: string; res: string }[] = [
  { id: 'wanderung', name: 'Wanderung', res: 'biomasse' },
  { id: 'signale', name: 'Signale', res: 'camp' },
  { id: 'frucht', name: 'Fruchtkörper', res: 'lipid' },
  { id: 'erbgut', name: 'Erbgut', res: 'dna' },
  { id: 'abwehr', name: 'Abwehr', res: 'beutereste' },
];
export const branchesOf = (stage: Stage) => (stage === 4 ? BRANCHES4 : BRANCHES);
/** Verdeckte Plätze im Stammbaum 4 („kommt bald“): nur Anzeige, noch keine Gene */
export const TREE4_SOON: { branch: BranchId; tier: number; col: number }[] = [
  { branch: 'wanderung', tier: 1, col: 0 }, { branch: 'wanderung', tier: 2, col: 0 }, { branch: 'wanderung', tier: 3, col: 0 },
  { branch: 'frucht', tier: 3, col: 1 }, { branch: 'frucht', tier: 4, col: 1 }, { branch: 'frucht', tier: 5, col: 1 },
  { branch: 'erbgut', tier: 3, col: 2 }, { branch: 'erbgut', tier: 4, col: 2 },
  { branch: 'abwehr', tier: 1, col: 3 }, { branch: 'abwehr', tier: 2, col: 3 }, { branch: 'abwehr', tier: 3, col: 3 },
];
/** Preiseinheit des Stammbaums 4 (DNA), geschätzt; Balancing mit Schritt 3 des Zellverbunds */
export const G4 = 1e13;
/** Preiseinheit des Stammbaums 3 (DNA), per Simulation eingestellt */
export const G3 = 2e10;
/**
 * v0.37.0 (Feedback 171): Die DNA wächst je Generation nur noch etwa ×2–4. Darum sind die Gene der Stammbäume 2 und 3
 * um feste Faktoren billiger als bis v0.36 (gleiche Verhältnisse innerhalb des Stammbaums).
 * v0.63.0 (Punkt 263): Stufe 3 von 1e-4 auf 5e-3, weil der Eukaryot durch die neuen DNA-Quellen mit rund 100 Mrd. DNA beginnt.
 */
export const GENE_SCALE: Record<number, number> = { 1: 1, 2: 1e-4, 3: 5e-3, 4: 1 };
export interface GeneDef {
  id: GeneId;
  name: string;
  title: string;
  info: string;
  baseCost: number; // DNA
  ratio: number;
  max: number;
  /** Wirkung pro Stufe (Multiplikator), wo es eine gibt */
  mult: number;
  branch: BranchId;
  /** Höhe im Baum (1 = direkt über der Wurzel) */
  tier: number;
  /** Spalte 0–3 (Wachstum, Stoffwechsel, Kampf, Erbgut); Kreuzungen dürfen dazwischen liegen */
  col: number;
  /** Diese Gene müssen vorher erworben sein (zwei Eltern = Kreuzung). Leer = direkt an der Wurzel. */
  parents: GeneId[];
  /** Noch nicht erwerbbar (Ausblick) */
  soon?: boolean;
  /** Stammbaum der Stufe (Standard 1) */
  stage?: Stage;
  /** Zusätzliche Bedingung (Sieg über einen Endboss) */
  gate?: Gate;
  /** Zusätzlich: frühestens ab dieser Generation der eigenen Stufe (Feedback 172, Kernhülle) */
  minGen?: number;
  /**
   * v0.61.0 (Punkt 245): Stufen addieren sich: Wirkung 1 + add × Stufe statt mult^Stufe. Für die DNA-Gene, damit kein
   * einzelnes Gen die DNA beim Wechsel beherrscht.
   */
  add?: number;
  /**
   * Teil-Gen (Punkt 264): Original, dessen Wirkung es mitträgt. Der frühere Faktor ist auf die Gene der Gruppe verteilt:
   * `mult` als Wurzel (multipliziert sich), `add` als Teilbetrag (addiert sich). `geneMult(Original)` rechnet die Gruppe.
   */
  part?: GeneId;
  /**
   * Zählender Bonus (Feedback 188): +per (Anteil, 0,02 = 2 %) auf alle Größen in `to` je `every` (Standard 1) von `on`,
   * ohne Deckel. Punkt 248: Gene mit mehreren Stufen zählen je Stufe einmal (Stufe × per × Zählerstand ÷ every).
   */
  count?: { per: number; on: CounterId; to: CountTarget[]; every?: number };
}
/** Zähler der zählenden Boni (Feedback 188) */
export type CounterId = 'foes' | 'gens' | 'yield' | 'geneLv' | 'cristae' | 'bosses' | 'viruses' | 'orders'
  // Punkt 248
  | 'structs' | 'cycles' | 'ups' | 'labRun' | 'waveMax' | 'membran' | 'chaperon';
/** Worauf ein zählender Bonus wirkt */
export type CountTarget = 'kampf' | 'biomasse' | 'protein' | 'atp' | 'fremdgen' | 'enzym' | 'lipid' | 'nukleotid' | 'labor' | 'dna';
export const COUNTERS: Record<CounterId, { text: string; many: string; scope: 'gesamt' | 'laufend' }> = {
  foes: { text: 'besiegtem Gegnertyp', many: 'besiegte Gegnertypen', scope: 'gesamt' },
  gens: { text: 'abgeschlossener Generation', many: 'abgeschlossene Generationen', scope: 'gesamt' },
  yield: { text: 'gekaufter Ertrag-Stufe aller Strukturen', many: 'Ertrag-Stufen', scope: 'laufend' },
  geneLv: { text: 'gekaufter Gen-Stufe in den Stammbäumen', many: 'Gen-Stufen', scope: 'gesamt' },
  cristae: { text: 'Stufe Cristae (Mitochondrium)', many: 'Stufen Cristae', scope: 'laufend' },
  bosses: { text: 'besiegtem Boss', many: 'Boss-Siege', scope: 'gesamt' },
  viruses: { text: 'besiegter Virus-Welle', many: 'Siege über Virus-Wellen', scope: 'gesamt' },
  orders: { text: 'fertigem Labor-Auftrag', many: 'fertige Labor-Aufträge', scope: 'gesamt' },
  structs: { text: 'Struktur', many: 'Strukturen', scope: 'laufend' },
  cycles: { text: 'Replikationszyklus', many: 'Replikationszyklen', scope: 'laufend' },
  ups: { text: 'gekauftem Upgrade', many: 'gekaufte Upgrades', scope: 'laufend' },
  labRun: { text: 'fertigem Labor-Auftrag', many: 'fertige Labor-Aufträge', scope: 'laufend' },
  waveMax: { text: 'besiegter Welle', many: 'besiegte Wellen', scope: 'laufend' },
  membran: { text: 'Membran', many: 'Membranen', scope: 'laufend' },
  chaperon: { text: 'Chaperon', many: 'Chaperone', scope: 'laufend' },
};
export const COUNT_TARGET: Record<CountTarget, string> = {
  kampf: 'Kampfkraft', biomasse: 'Biomasse', protein: 'Proteine', atp: 'ATP', fremdgen: 'Fremdgene', enzym: 'Enzyme',
  lipid: 'Lipide', nukleotid: 'Nukleotide', labor: 'Labor-Ertrag', dna: 'DNA beim Wechsel',
};
/** Anteil eines Gens, dessen Faktor auf n Gene verteilt ist (Punkt 264): alle zusammen ergeben wieder `mult` je Stufe */
const share = (mult: number, n: number) => Math.pow(mult, 1 / n);
export const GENES: GeneDef[] = [
  // Ebene 1: direkt an der Wurzel
  { id: 'rrn', name: 'rrn-Operons', title: 'Ribosomale RNA', info: 'Die rRNA ist das Gerüst der Ribosomen und knüpft selbst die Peptidbindung. E. coli hat 7 rrn-Operons. Proteinsynthese ×1,18 pro Stufe.', baseCost: 7.5, ratio: 2.5, max: 7, mult: share(1.4, 2), branch: 'wachstum', tier: 1, col: 1, parents: [] },
  { id: 'rpl', name: 'rpl/rps', title: 'Ribosomale Proteine', info: 'Über 50 kleine Proteine stützen die rRNA der großen (rpl) und kleinen Untereinheit (rps). Nur wenn rRNA und Proteine im Gleichschritt entstehen, gibt es fertige Ribosomen. Proteinsynthese ×1,18 pro Stufe.', baseCost: 7.5, ratio: 2.5, max: 7, mult: share(1.4, 2), part: 'rrn', branch: 'wachstum', tier: 2, col: 1, parents: ['rrn'] },
  { id: 'ptsG', name: 'ptsG', title: 'Glukose-Transporter', info: 'EIICB, das Membranstück des Phosphotransferase-Systems: Es holt Glukose herein und hängt ihr dabei eine Phosphatgruppe an. Zuckeraufnahme der Membran ×1,12 pro Stufe.', baseCost: 6, ratio: 2.5, max: 6, mult: share(1.25, 2), branch: 'stoffwechsel', tier: 1, col: 0, parents: [] },
  { id: 'ptsHI', name: 'ptsHI', title: 'HPr und Enzym I', info: 'Die beiden gemeinsamen Proteine des Phosphotransferase-Systems reichen die Phosphatgruppe von PEP an ptsG weiter. Ohne sie käme keine Glukose herein. Zuckeraufnahme der Membran ×1,12 pro Stufe.', baseCost: 6, ratio: 2.5, max: 6, mult: share(1.25, 2), part: 'ptsG', branch: 'stoffwechsel', tier: 2, col: 0, parents: ['ptsG'] },
  // Zwischen Ebene 1 und 2: Kreuzung aus Wachstum und Stoffwechsel, frühestens für Generation 2 erreichbar (Feedback 87)
  { id: 'bacteriocin', name: 'Bakteriozin-Cluster', title: 'Toxin-Gene', info: '×1,25 Schaden der Jägerzellen pro Stufe.', baseCost: 15, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 1, col: 3, parents: [] },
  { id: 'dnaE', name: 'dnaE', title: 'DNA-Polymerase III, Untereinheit α', info: 'Die Untereinheit α knüpft bei der Replikation die neuen DNA-Bausteine aneinander. Zählt zusammen mit dnaQ und dnaN: je Stufe +1/6 DNA-Faktor beim Generationswechsel (alle drei voll: ×4).', baseCost: 4, ratio: 3, max: 6, mult: 1, add: 0.5 / 3, branch: 'erbgut', tier: 1, col: 2, parents: [] },
  { id: 'dnaQ', name: 'dnaQ', title: 'Korrekturlesen, Untereinheit ε', info: 'Die Untereinheit ε schneidet falsch eingebaute Bausteine sofort wieder heraus. Das macht die Kopie rund hundertmal genauer. Je Stufe +1/6 DNA-Faktor beim Generationswechsel, zusammen mit dnaE und dnaN.', baseCost: 4, ratio: 3, max: 6, mult: 1, add: 0.5 / 3, part: 'dnaE', branch: 'erbgut', tier: 2, col: 2, parents: ['dnaE'] },
  { id: 'dnaN', name: 'dnaN', title: 'β-Gleitklammer', info: 'Ein Ring um die DNA hält die Polymerase fest. So kopiert sie viele tausend Basen am Stück, statt nach wenigen abzufallen. Je Stufe +1/6 DNA-Faktor beim Generationswechsel, zusammen mit dnaE und dnaQ.', baseCost: 4, ratio: 3, max: 6, mult: 1, add: 0.5 / 3, part: 'dnaE', branch: 'erbgut', tier: 11, col: 0, parents: ['dnaQ'] },
  // Ebene 2
  { id: 'mur', name: 'mur-Gene', title: 'Peptidoglykan-Synthese', info: '×1,25 Lebenspunkte der Jägerzellen pro Stufe.', baseCost: 15, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 2.5, col: 3, parents: ['bacteriocin'] },
  { id: 'paralog', name: 'Paraloge Gene', title: 'Genduplikation', info: 'Verdoppelte Gene sind Rohstoff der Evolution: Eine Kopie behält ihre Aufgabe, die andere darf sich verändern. E. coli hat zum Beispiel zwei Gene für den Elongationsfaktor EF-Tu (tufA und tufB). Mehr und genauere Translationsfaktoren: Proteinausbeute der Ribosomen ×3 pro Stufe, bis zur Grenze von 5 Aminosäuren je Protein. Kreuzung aus Wachstum und Erbgut.', baseCost: 150, ratio: 2.5, max: 5, mult: 3, branch: 'erbgut', tier: 3, col: 2, parents: ['dnaQ', 'rpl'], gate: { type: 'generation', level: 5, stage: 1 } },
  { id: 'rpoS', name: 'rpoS', title: 'Sigmafaktor σS', info: 'Der Stationärphase-Sigmafaktor schaltet ganze Genprogramme um, mit denen Zellen sich dauerhaft umbauen. Schaltet die Spezialisierungen aller Strukturen frei (Dichtes Zytoplasma, Doppelmembran, Bindungsbooster, Peritriche Begeißelung). Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 120, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 4, col: 1, parents: ['relA', 'trpL'], gate: { type: 'generation', level: 4, stage: 1 } },
  // Ebene 3
  { id: 'spo0A', name: 'spo0A', title: 'Sporulation', info: 'Als Endospore übersteht die Zelle lange Pausen: +4 h Offline-Fortschritt pro Stufe.', baseCost: 12, ratio: 3, max: 4, mult: 1, branch: 'wachstum', tier: 6, col: 0, parents: ['trpL'] },
  { id: 'relA', name: 'relA', title: 'Stringente Antwort', info: 'Schaltet den Pfad „Sparsamkeit“ frei: Strukturen brauchen weniger ATP. RelA steuert, wie die Zelle bei Mangel Ressourcen spart.', baseCost: 50, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 3, col: 0, parents: ['ptsHI'], gate: { type: 'generation', level: 3, stage: 1 } },
  { id: 'groEL', name: 'groEL/groES', title: 'Chaperonin', info: 'Das Fass-Chaperon GroEL mit Deckel GroES faltet Proteine; weniger Proteine gehen fehlgefaltet verloren (Proteine ×1,6). Schaltet die Struktur Chaperone und die Ressource Enzyme frei (in den ersten 10 Minuten einer Generation sofort, sonst ab der nächsten). Mit Enzymen bezahlst du Sparsamkeit, Spezial-Pfade und die Proteinqualitätskontrolle; sie sind erst mit groEL kaufbar.', baseCost: 80, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 4, col: 0, parents: ['relA'], gate: { type: 'generation', level: 5, stage: 1 } },
  { id: 'dnaK', name: 'dnaK/dnaJ', title: 'Hsp70-Chaperone', info: 'Die zweite große Chaperon-Familie: DnaK und DnaJ halten frisch gebildete Ketten in Form und reichen sie an GroEL weiter. Faltung der Chaperone ×1,2 pro Stufe.', baseCost: 200, ratio: 3, max: 5, mult: 1.2, branch: 'stoffwechsel', tier: 5, col: 1, parents: ['groEL'] },
  { id: 'rpoH', name: 'rpoH', title: 'Hitzeschock-Sigmafaktor σ32', info: 'Schaltet bei Stress (Hitze, Kampf) alle Chaperone gleichzeitig an: Faltung ×1,1 und Lebenspunkte der Jägerzellen ×1,1 pro Stufe. Kreuzung aus Stoffwechsel und Kampf.', baseCost: 800, ratio: 3, max: 5, mult: 1.1, branch: 'kampf', tier: 6.5, col: 2, parents: ['dnaK', 'quorum'] },
  { id: 'trpL', name: 'trpL', title: 'Attenuation', info: 'Leader-Peptide wie beim trp-Operon messen, ob die Ribosomen auf Aminosäuren warten. Stocken sie, wird die Aminosäure-Synthese hochgefahren: Die Lücke zum Bedarf der Ribosomen schließt sich größtenteils, höchstens ×(1 + 2 je Stufe).', baseCost: 25, ratio: 2.5, max: 6, mult: 1, branch: 'wachstum', tier: 3, col: 1, parents: ['rpl'] },
  { id: 'amyE', name: 'amyE', title: 'Amylase-Gen', info: 'Amylase ist ab Beginn jeder Generation vorhanden. Spart die ganze erste Phase einer Generation, darum teuer.', baseCost: 300, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 5, col: 0, parents: ['groEL'] },
  { id: 'exo', name: 'Exoenzyme', title: 'Lytische Exoenzyme', info: 'Ausgeschiedene Enzyme lösen besiegte Zellen auf: ×1,25 Beutereste pro Stufe.', baseCost: 30, ratio: 2.8, max: 10, mult: 1.25, branch: 'kampf', tier: 4, col: 3, parents: ['mur'] },
  { id: 'tra', name: 'tra-Gene', title: 'Konjugation', info: 'Horizontaler Gentransfer: Plasmide werden zwischen Zellen weitergegeben. ×1,1 Plasmid-Bonus pro Stufe. Kreuzung aus Kampf und Erbgut.', baseCost: 60, ratio: 3, max: 5, mult: 1.1, branch: 'erbgut', tier: 4, col: 2, parents: ['paralog', 'mur'] },
  // Ebene 4
  { id: 'isel', name: 'IS-Elemente', title: 'Transposons', info: 'Springende Gene vergrößern und verändern das Genom: Genom-Bonus ×1,1 pro Stufe. Kreuzung aus Wachstum und Erbgut.', baseCost: 400, ratio: 3, max: 5, mult: 1.1, branch: 'wachstum', tier: 7, col: 0, parents: ['spo0A', 'paralog'] },
  { id: 'crp', name: 'crp', title: 'cAMP-Rezeptorprotein', info: 'Globaler Regulator der Katabolitrepression: Amylase und Nukleasen wirken ×1,2 stärker pro Stufe.', baseCost: 300, ratio: 3, max: 5, mult: 1.2, branch: 'stoffwechsel', tier: 6.5, col: 1, parents: ['amyE'] },
  { id: 'quorum', name: 'luxI/luxR', title: 'Quorum Sensing', info: 'Zellen messen ihre Dichte über Signalstoffe und greifen gemeinsam an: Jägerzellen kosten ×0,85 pro Stufe.', baseCost: 350, ratio: 3, max: 5, mult: 0.85, branch: 'kampf', tier: 5, col: 3, parents: ['exo'] },
  { id: 'gyrA', name: 'gyrA', title: 'DNA-Gyrase, Untereinheit A', info: 'Die Gyrase verdrillt die DNA (Supercoiling): Das Chromosom wird kompakter und lässt sich schneller kopieren. Untereinheit A schneidet die DNA und verschließt sie wieder. Je Stufe +0,5 DNA-Faktor beim Generationswechsel, zusammen mit gyrB (beide voll: ×11).', baseCost: 100, ratio: 3.5, max: 10, mult: 1, add: 0.5, branch: 'erbgut', tier: 5, col: 2, parents: ['tra'] },
  { id: 'gyrB', name: 'gyrB', title: 'DNA-Gyrase, Untereinheit B', info: 'Untereinheit B spaltet ATP und liefert damit die Energie für das Verdrillen. Erst zwei A und zwei B ergeben eine Gyrase. Je Stufe +0,5 DNA-Faktor beim Generationswechsel, zusammen mit gyrA.', baseCost: 100, ratio: 3.5, max: 10, mult: 1, add: 0.5, part: 'gyrA', branch: 'erbgut', tier: 6, col: 3, parents: ['gyrA'] },
  // Ebene 5
  { id: 'ilv', name: 'ilv-Operon', title: 'Aminosäure-Synthese', info: 'Gene für den Aufbau verzweigter Aminosäuren (Isoleucin, Leucin, Valin): Aminosäure-Bildung ×1,25 pro Stufe. Kreuzung aus Stoffwechsel und Wachstum.', baseCost: 1500, ratio: 3, max: 5, mult: 1.25, branch: 'stoffwechsel', tier: 8, col: 0.5, parents: ['crp', 'isel'] },
  // Direkt vor der Kernhülle: Auto-Kauf der Strukturen (Feedback 117)
  { id: 'operon', name: 'lac-Operon', title: 'Genregulation', info: 'Operons wie das lac-Operon schalten ganze Gengruppen an, sobald ihr Substrat da ist: Die Zelle stellt ihre Ausstattung selbst ein. Schaltet den Auto-Kauf für die Strukturen der Zelle frei. Ein- und ausschalten im Menü „Automatisierung“ (Knopf „Auto“ unter dem Zahnrad); etwa alle 5 Sekunden je Struktur ein Stück, die günstigste zuerst; Käufe, die gerade nichts bringen, werden übersprungen.', baseCost: 1500, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 7.5, col: 1.5, parents: ['crp', 'quorum'] },
  // Spitze
  { id: 'kernhuelle', name: 'Kernhülle', title: 'Schritt zum Proto-Eukaryoten', info: 'Eine Doppelmembran umschließt das Erbgut: der Zellkern. Das große Ziel der Bakterienzeit: braucht einen Sieg über das Asgard-Archaeon (Welle 40) und viel DNA. Danach beginnt die Stufe Proto-Eukaryot.', baseCost: 2.5e7, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 11.5, col: 1.5, parents: ['ilv', 'quorum', 'gyrA'], gate: { type: 'boss' } }, // v0.46.0: ohne Generations-Hürde (Punkt 201); v0.48.0: 8e5 statt 3e5; v0.49.0: 2e7, damit Kernhülle und Asgard-Sieg ungefähr zusammenfallen (Punkt 212); v0.50.0: 2e6 fürs Ziel-Profil 6 × 10 min (Punkt 213); v0.51.0: 1e6 ohne Rekord-Dämpfung (Punkt 214); v0.61.0: 5e5, weil gyrA und dnaE flacher wirken (Punkt 245); v0.67.0: 1,2e7 → 2e7 (Punkte 271, 273: mehr DNA); v0.68.0: → 2,5e7 (Punkt 276: mehr Energie in Stufe 1)
  // Zählende Boni (Feedback 188): wachsen mit dem Fortschritt, ohne Deckel
  { id: 'crispr', name: 'CRISPR-Spacer', title: 'Gedächtnis gegen Feinde', info: 'Bakterien bauen kurze Stücke der DNA besiegter Phagen als Spacer in ihren CRISPR-Locus ein. Beim nächsten Angriff erkennt die Zelle den Feind daran wieder. Bei uns: Jeder besiegte Gegnertyp macht die Jägerzellen stärker.', baseCost: 400, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 7, col: 3, parents: ['gyrB'], gate: { type: 'generation', level: 4, stage: 1 }, count: { per: 0.01, on: 'foes', to: ['kampf'] } },
  { id: 'zweikomp', name: 'Zwei\u00ADkompo\u00ADnenten', title: 'Zweikomponenten-Systeme: Genregulation', info: 'Ein Sensor in der Membran meldet Veränderungen der Umgebung an einen Regulator, der passende Gene anschaltet. Mit jeder Generation ist die Regulation besser auf die Umgebung abgestimmt: Biomasse wächst mit jeder abgeschlossenen Generation.', baseCost: 1200, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 10, col: 0, parents: ['ftsZ'], gate: { type: 'generation', level: 6, stage: 1 }, count: { per: 0.005, on: 'gens', to: ['biomasse'] } },
  { id: 'ftsZ', name: 'ftsZ', title: 'Teilungsring', info: 'FtsZ ist ein Verwandter des Tubulins. Es bildet in der Zellmitte einen Ring, der sich zusammenzieht und die Zelle teilt. Mehr FtsZ heißt schnellere Teilung und schnelleres Wachstum: Biomasse ×1,3 pro Stufe.', baseCost: 2000, ratio: 3, max: 5, mult: 1.3, branch: 'wachstum', tier: 9, col: 0, parents: ['ilv'], gate: { type: 'generation', level: 5, stage: 1 } },
  { id: 'netzwerk', name: 'Stoff\u00ADwechsel-Netz\u00ADwerk', title: 'Verknüpfte Stoffwechselwege', info: 'Stoffwechselwege hängen über gemeinsame Zwischenprodukte zusammen. Je stärker die Zelle ihre Strukturen ausbaut, desto besser greifen die Wege ineinander: Biomasse wächst mit jeder gekauften Ertrag-Stufe dieser Generation.', baseCost: 1500, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 8.5, col: 1.5, parents: ['operon'], count: { per: 0.0005, on: 'yield', to: ['biomasse'] } },
  // Kleine zählende Gene (Punkt 248): günstig, mehrere Stufen, alle Boni addieren sich
  { id: 'toxanti', name: 'Toxin-Antitoxin', title: 'Schutz vor Genverlust', info: 'Ein stabiles Gift und ein kurzlebiges Gegengift: Verliert eine Tochterzelle das Plasmid, geht ihr das Gegengift aus. So bleibt das Erbgut über viele Generationen vollständig. Pro Stufe mehr DNA beim Wechsel für jede abgeschlossene Generation.', baseCost: 500, ratio: 2.5, max: 5, mult: 1, branch: 'erbgut', tier: 8, col: 3, parents: ['crispr'], count: { per: 0.005, on: 'gens', to: ['dna'] } },
  { id: 'hfq', name: 'Hfq', title: 'RNA-Chaperon', info: 'Hfq bringt kleine RNAs mit ihrer passenden mRNA zusammen und steuert so, welche Proteine gebildet werden; auch die Antitoxin-RNAs mancher Toxin-Systeme nutzen es. Mit jeder Generation ist das Netz besser abgestimmt: mehr Proteine und Enzyme.', baseCost: 800, ratio: 2.5, max: 5, mult: 1, branch: 'erbgut', tier: 9, col: 3, parents: ['toxanti'], count: { per: 0.01, on: 'gens', to: ['protein', 'enzym'] } },
  { id: 'porin', name: 'Porine', title: 'Tore der äußeren Membran', info: 'OmpF und OmpC sind wassergefüllte Kanäle in der äußeren Membran, durch die Zucker schnell nach innen gelangt. Je mehr Membran, desto mehr Platz für Porine: mehr ATP.', baseCost: 25, ratio: 2.2, max: 5, mult: 1, branch: 'wachstum', tier: 10, col: 2.5, parents: ['ptsG'], count: { per: 0.01, on: 'membran', to: ['atp'], every: 10 } },
  { id: 'ppgpp', name: 'ppGpp', title: 'Feinschaltung der Ribosomen', info: 'Das Signalmolekül ppGpp (gebildet von RelA) stimmt die Zahl der Ribosomen auf das Nährstoffangebot und auf die Replikation ab. Jeder Replikationszyklus dieser Generation bringt mehr Proteine.', baseCost: 60, ratio: 2.4, max: 5, mult: 1, branch: 'stoffwechsel', tier: 9.5, col: 1, parents: ['relA'], count: { per: 0.02, on: 'cycles', to: ['protein'] } },
  { id: 'sigma70', name: 'Sigma-70', title: 'Haupt-Sigmafaktor', info: 'σ⁷⁰ führt die RNA-Polymerase zu den Genen für den Alltag und das Wachstum; ppGpp hilft beim Umschalten. Je mehr Strukturen die Zelle hat, desto mehr zahlt sich das aus: mehr Biomasse.', baseCost: 100, ratio: 2.4, max: 5, mult: 1, branch: 'wachstum', tier: 10.5, col: 1.5, parents: ['ppgpp'], count: { per: 0.01, on: 'structs', to: ['biomasse'], every: 10 } },
  { id: 'sidero', name: 'Siderophore', title: 'Eisenfänger', info: 'Kleine Moleküle wie Enterobactin binden Eisen so fest, dass den Konkurrenten kaum etwas bleibt. Je weiter die Zelle sich vorwagt, desto größer der Vorteil: mehr Kampfkraft.', baseCost: 30, ratio: 2.4, max: 5, mult: 1, branch: 'kampf', tier: 11, col: 3, parents: ['mur'], count: { per: 0.005, on: 'waveMax', to: ['kampf'] } },

  // ---------- Stammbaum Stufe 2 (Proto-Eukaryot), Wurzel „Kernhülle“ ----------
  { id: 'sec61', stage: 2, name: 'Sec61', title: 'Translokon', info: 'Der Kanal in der ER-Membran, durch den neue Proteine schon während der Synthese ins ER gleiten. Proteinsynthese ×1,099 pro Stufe.', baseCost: 7.5e6, ratio: 2.0, max: 20, mult: share(1.207, 2), branch: 'wachstum', tier: 1, col: 0, parents: [] }, // v0.61.0 (Punkt 245): 7 → 20 Stufen, Anstieg 2.5 → 2.0
  { id: 'spase', stage: 2, name: 'Signal\u00ADpeptidase', title: 'Schneidet das Signal ab', info: 'Neue Proteine tragen am Anfang ein Signal, das sie zum ER führt. Die Signalpeptidase schneidet es ab, sobald die Kette durch Sec61 gleitet; erst dann faltet sich das Protein richtig. Proteinsynthese ×1,099 pro Stufe.', baseCost: 7.5e6, ratio: 2.0, max: 20, mult: share(1.207, 2), part: 'sec61', branch: 'wachstum', tier: 2, col: 0, parents: ['sec61'] },
  { id: 'fatp', stage: 2, name: 'FATP', title: 'Fettsäure-Transportprotein', info: 'Bringt mehr Fettsäure-Transporter in die Membran. Lipid-Aufnahme ×1,154 pro Stufe.', baseCost: 1e7, ratio: 1.8, max: 25, mult: 1.154, branch: 'stoffwechsel', tier: 1, col: 1, parents: [] }, // v0.61.0 (Punkt 245): 10 → 25 Stufen, Anstieg 2.5 → 1.8
  { id: 'aktin', stage: 2, name: 'Aktin', title: 'Zytoskelett', info: 'Aktinfäden lassen die Zelle Ausstülpungen bilden und Gegner packen. Schaden der Jägerzellen ×1,25 pro Stufe.', baseCost: 1.5e7, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 1, col: 3, parents: [] },
  { id: 'histon', stage: 2, name: 'H2A/H2B', title: 'Histone: Chromatin', info: 'Histone wickeln die DNA zu Nukleosomen auf: Viel mehr Erbgut passt geordnet in den Kern. Zwei Paare H2A/H2B schließen das Nukleosom. Je Stufe +0,0225 DNA-Faktor beim Generationswechsel, zusammen mit H3/H4 (beide voll: ×1,9).', baseCost: 1e7, ratio: 2.0, max: 20, mult: 1, add: 0.0225, branch: 'erbgut', tier: 1, col: 2, parents: [] }, // v0.61.0 (Punkt 245): 20 → 20 Stufen, Anstieg 2.5 → 2.0
  { id: 'h3h4', stage: 2, name: 'H3/H4', title: 'Histone: Kern des Nukleosoms', info: 'H3 und H4 bilden den Kern, um den sich die DNA zuerst legt. Sie sind der älteste Teil: Schon Archaeen haben ähnliche Histone. Je Stufe +0,0225 DNA-Faktor beim Generationswechsel, zusammen mit H2A/H2B.', baseCost: 1e7, ratio: 2.0, max: 20, mult: 1, add: 0.0225, part: 'histon', branch: 'erbgut', tier: 2, col: 2, parents: ['histon'] },
  { id: 'copii', stage: 2, name: 'COPII', title: 'Vesikeltransport ER → Golgi', info: 'Hüllproteine schnüren Vesikel vom ER ab und schicken Proteine zum Golgi-Apparat. Golgi-Wirkung ×1,154 pro Stufe.', baseCost: 8e7, ratio: 1.65, max: 25, mult: 1.154, branch: 'wachstum', tier: 3, col: 0, parents: ['spase'] }, // v0.61.0 (Punkt 245): 10 → 25 Stufen, Anstieg 2.8 → 1.65
  { id: 'seipin', stage: 2, name: 'Seipin', title: 'Lipidtröpfchen', info: 'Seipin sitzt in der ER-Membran und lässt dort Lipidtröpfchen entstehen. Die Zelle kann Fettsäuren schneller einlagern: Lipide ×1,241 pro Stufe.', baseCost: 6e7, ratio: 3, max: 12, mult: 1.241, branch: 'stoffwechsel', tier: 2.5, col: 1, parents: ['fatp'] }, // v0.61.0 (Punkt 245): 4 → 12 Stufen, Anstieg 3 → 3
  { id: 'cofaktor', stage: 2, name: 'Cofaktor-Synthese', title: 'Synthesewege für Vitamine und Cofaktoren', info: 'Gene für die langen Synthesewege von Riboflavin, Niacin und Pantothensäure: Daraus baut die Zelle NAD⁺, FAD und Coenzym A, dazu Häm. Schaltet den Reiter Labor frei: Aufträge stellen in einigen Minuten Cofaktoren her, mit denen du im Synthese-Baum Upgrades für diese Generation kaufst.', baseCost: 5e7, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 4, col: 1, parents: ['seipin'], gate: { type: 'generation', level: 2, stage: 2 } },
  { id: 'tubulin', stage: 2, name: 'Tubulin', title: 'Mikrotubuli', info: 'Mikrotubuli geben der Zelle innen Halt und verteilen Organellen. Lebenspunkte der Jägerzellen ×1,25 pro Stufe.', baseCost: 8e7, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 2.5, col: 3, parents: ['aktin'] },
  { id: 'topo2', stage: 2, name: 'Topo II', title: 'Topoisomerase II: Chromosomen entwirren', info: 'Schneidet beide DNA-Stränge und führt einen anderen hindurch: Lange, lineare Chromosomen lassen sich so trennen. DNA-Bonus des Zellkerns ×1,052 pro Stufe.', baseCost: 1e8, ratio: 2.25, max: 15, mult: 1.052, branch: 'erbgut', tier: 3, col: 2, parents: ['h3h4'] }, // v0.61.0 (Punkt 245): 5 → 15 Stufen, Anstieg 3 → 2.25
  { id: 'srp', stage: 2, name: 'SRP', title: 'Signalerkennungspartikel', info: 'Erkennt die Signalsequenz neuer Proteine und lenkt das Ribosom zum ER. Mehr Proteine kommen richtig gefaltet an: Enzyme ×1,077 pro Stufe. Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 5e8, ratio: 2.0, max: 15, mult: 1.077, branch: 'wachstum', tier: 4, col: 0, parents: ['copii', 'seipin'] }, // v0.61.0 (Punkt 245): 5 → 15 Stufen, Anstieg 3 → 2.0
  { id: 'dynein', stage: 2, name: 'Dynein', title: 'Geißelmotor', info: 'Dynein-Motoren lassen die Mikrotubuli der Geißel aneinander vorbeigleiten. Die Geißeln bringen ×1,102 Beute pro Stufe.', baseCost: 4e8, ratio: 2.05, max: 15, mult: 1.102, branch: 'kampf', tier: 4, col: 3, parents: ['tubulin'] }, // v0.61.0 (Punkt 245): 5 → 15 Stufen, Anstieg 3 → 2.05
  { id: 'spliceo', stage: 2, name: 'U1/U2', title: 'Spleißosom: Intron erkennen', info: 'Das Spleißosom schneidet Introns aus der mRNA; aus einem Gen können so mehrere Proteinvarianten entstehen. U1 findet den Anfang des Introns, U2 den Verzweigungspunkt. Genom-Bonus ×1,026 pro Stufe.', baseCost: 3e8, ratio: 2.0, max: 15, mult: share(1.052, 2), branch: 'erbgut', tier: 4, col: 2, parents: ['topo2'] }, // v0.61.0 (Punkt 245): 5 → 15 Stufen, Anstieg 3 → 2.0
  { id: 'u456', stage: 2, name: 'U4/U5/U6', title: 'Spleißosom: schneiden und verbinden', info: 'Diese drei kleinen RNA-Protein-Teilchen kommen als Paket dazu. U6 bildet mit U2 das katalytische Zentrum, U5 hält die beiden Exons fest, bis sie verbunden sind. Genom-Bonus ×1,026 pro Stufe.', baseCost: 3e8, ratio: 2.0, max: 15, mult: share(1.052, 2), part: 'spliceo', branch: 'erbgut', tier: 9, col: 0, parents: ['spliceo'] },
  { id: 'mito', stage: 2, name: 'Mitochondrium', title: 'Endosymbiose', info: 'Das besiegte Alphaproteobakterium wird aufgenommen, aber nicht verdaut: Es lebt in der Zelle weiter und wird zum Mitochondrium. Braucht einen Sieg über das Alphaproteobakterium und viel DNA. Wirkt sofort und dauerhaft: Was die Mitochondrien veratmen können, liefert rund 30 statt 2 ATP pro Glukose (der Rest wird weiter vergoren); Cristae im Stoffwechsel holen noch mehr ATP aus jeder Glukose. Biomasse ×1,5.', baseCost: 2e12, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 5, col: 1.5, parents: ['srp', 'dynein', 'spliceo'], gate: { type: 'alpha' } }, // v0.67.0: 1e12 → 2e12 (Punkte 271, 273: mehr DNA)
  // v0.45.0 (Punkt 200): 3e12 statt 1,5e12. Mit den billigeren Stoffwechsel-Upgrades kam der Eukaryot sonst schon an Tag 16 statt 22.
  // v0.46.0 (Punkt 201): 1e13. Ohne Generations-Hürde der Kernhülle bringt die längere Bakterienzeit mehr DNA mit (sonst Tag 18,6).
  // v0.49.0 (Punkt 212): 2,5e14. Das neue Tobi-Profil (längere Sitzungen) ist schneller; 1e14 ergab Tag 19,6, 1,8e14 Tag 20,6.
  { id: 'eukaryot', stage: 2, name: 'Eukaryot', title: 'Aktomyosin: Schritt zum Eukaryoten', info: 'Aktinfäden und Myosin-Motoren machen die Zelle formbar: Sie kann kriechen, Ausstülpungen bilden und Beute umfließen. Zusammen mit dem Mitochondrium ist das der Schritt zum Eukaryoten (biologisch etwa LECA, dem letzten gemeinsamen Vorfahren aller heutigen Eukaryoten). Danach beginnt jede Generation als Eukaryot, mit eigenem Stammbaum, Sauerstoff und neuen Gegnern.', baseCost: 5e15, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 6, col: 1.5, parents: ['mito'] }, // v0.67.0: 1,2e15 → 5e15 (Punkte 271, 273: mehr DNA); v0.61.0 (Punkt 245): 1,5e12 bei flacheren DNA-Genen; v0.49.0: 2,5e14; v0.50.0: 3e13; v0.51.0: 4e12 (Punkt 214) fürs Ziel-Profil (Punkt 213)
  { id: 'altspleiss', stage: 2, name: 'Spleiß\u00ADvarianten', title: 'Alternatives Spleißen: mehr Proteine aus einem Gen', info: 'Werden die Exons eines Gens unterschiedlich zusammengesetzt, entstehen aus einem Gen mehrere Proteinvarianten. Je mehr Gene die Zelle besitzt, desto mehr Kombinationen gibt es: Proteine wachsen mit jeder gekauften Gen-Stufe der Stammbäume (ein Gen und seine Teil-Gene zählen zusammen als eins).', baseCost: 3e8, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 5, col: 0, parents: ['srp'], gate: { type: 'generation', level: 3, stage: 2 }, count: { per: 0.001, on: 'geneLv', to: ['protein'] } },
  { id: 'bossmem', stage: 2, name: 'Epi\u00ADgenetik', title: 'Epigenetisches Gedächtnis (Boss-Erinnerung)', info: 'Chemische Markierungen an DNA und Histonen merken sich, welche Gene in einer harten Lage gebraucht wurden, und geben das an die Tochterzellen weiter. Jeder besiegte Boss hinterlässt so eine Spur: mehr Fremdgene aus allen Wellen.', baseCost: 5e8, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 5, col: 3, parents: ['dynein', 'spliceo'], gate: { type: 'generation', level: 4, stage: 2 }, count: { per: 0.002, on: 'bosses', to: ['fremdgen'] } },
  { id: 'endogen', stage: 2, name: 'Gen\u00ADtransfer', title: 'Endosymbionten-Integration: Gene wandern in den Kern', info: 'Im Lauf der Evolution sind die meisten Gene des Mitochondriums in den Zellkern gewandert; die Zelle steuert ihr Organell so selbst. Jede Stufe Cristae liefert damit mehr ATP.', baseCost: 1.5e11, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 6, col: 3, parents: ['mito'], count: { per: 0.02, on: 'cristae', to: ['atp'] } },
  // v0.55.0 (Punkt 227): Labor-Ertrag über den Stammbaum. Mitochondrien bauen Häm und Fe-S-Cluster und tragen den C1-Stoffwechsel; nach dem Gentransfer steuert der Kern auch die Salvage-Wege, die verbrauchte Cofaktoren wiederverwerten.
  { id: 'recycling', stage: 2, name: 'Cofaktor-Recycling', title: 'Salvage-Wege für Cofaktoren', info: 'Verbrauchte Cofaktoren werden nicht abgebaut, sondern wiederverwertet: NAD⁺ etwa über Nicotinamid (NAMPT), Häm-Eisen über die Hämoxygenase. Bauteile aus dem Mitochondrium sparen der Zelle ganze Synthesewege. Ertrag aller Labor-Aufträge ×1,094 pro Stufe.', baseCost: 2e11, ratio: 1.4, max: 20, mult: 1.094, branch: 'stoffwechsel', tier: 7, col: 3, parents: ['endogen'] }, // v0.61.0 (Punkt 245): 8 → 20 Stufen, Anstieg 3 → 1.4
  { id: 'tor', stage: 2, name: 'TOR-Kinase', title: 'Wachstumsschalter', info: 'Die Kinase TOR (target of rapamycin) misst Nährstoffe und Energie. Ist genug da, schaltet sie die Zelle auf Aufbau: mehr Ribosomen, mehr Proteine und Lipide, weniger Abbau. Biomasse ×1,05 pro Stufe.', baseCost: 1e9, ratio: 1.85, max: 15, mult: share(1.102, 2), branch: 'wachstum', tier: 6, col: 0, parents: ['altspleiss'], gate: { type: 'generation', level: 4, stage: 2 } }, // v0.61.0 (Punkt 245): 5 → 15 Stufen, Anstieg 3 → 1.85
  { id: 'raptor', stage: 2, name: 'Raptor', title: 'Adapter von TORC1', info: 'Raptor bildet mit der TOR-Kinase den Komplex TORC1 und legt ihr die richtigen Zielproteine vor, etwa für den Bau von Ribosomen. Biomasse ×1,05 pro Stufe.', baseCost: 1e9, ratio: 1.85, max: 15, mult: share(1.102, 2), part: 'tor', branch: 'wachstum', tier: 7, col: 1, parents: ['tor'] },
  // v0.59.0 (Punkt 241): Auto-Kauf für die Ertrag-Pfade ab Proto-Eukaryot (nicht cAMP: für den Zellverbund vorgesehen; kein zweites TOR)
  { id: 'mapk', stage: 2, name: 'Ras/MAPK', title: 'Signalkaskade: Aufbau koordinieren', info: 'Das kleine G-Protein Ras gibt Wachstumssignale von der Membran über eine Kette von Kinasen (Raf → MEK → ERK) in den Zellkern weiter. Dort schalten sie Gene an, die den Aufbau der Zelle aufeinander abstimmen. Schaltet den Auto-Kauf für die Ertrag-Upgrades frei (Reiter Zelle → Upgrades → Ertrag). Ein- und ausschalten im Menü „Automatisierung“ (Knopf „Auto“ unter dem Zahnrad); neue Einträge starten aus.', baseCost: 4e9, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 7, col: 0, parents: ['tor'] },
  // Kleine zählende Gene (Punkt 248)
  { id: 'lamin', stage: 2, name: 'Lamin', title: 'Gerüst des Zellkerns', info: 'Ein Netz aus Laminen stützt die Kernhülle von innen und hält das Chromatin geordnet (Pflanzen und Einzeller nutzen dafür verwandte oder andere Proteine). Jeder Replikationszyklus dieser Generation bringt mehr DNA beim Wechsel.', baseCost: 5e7, ratio: 2.4, max: 10, mult: 1, branch: 'erbgut', tier: 7, col: 2, parents: ['histon'], count: { per: 0.005, on: 'cycles', to: ['dna'] } },
  // Punkt 268 (v0.64.0): DNA-Gene für die späte Stufe 2, versetzt in Preis und Freischaltung
  { id: 'porvor', stage: 2, name: 'Kernporen-Vorläufer', title: 'Erste Öffnungen im Zellkern', info: 'Einfache Öffnungen in der jungen Kernhülle lassen Proteine und Nukleotide für die Replikation hinein und mRNA heraus. Die fertigen Kernporen mit vielen Bausteinen kommen erst beim Eukaryoten. Je Stufe +0,015 DNA-Faktor beim Generationswechsel.', baseCost: 5e11, ratio: 1.35, max: 15, mult: 1, add: 0.015, branch: 'erbgut', tier: 8, col: 2, parents: ['lamin'] },
  { id: 'orc', stage: 2, name: 'ORC', title: 'Origin-Erkennung', info: 'Der Origin Recognition Complex markiert die Startpunkte der Replikation. Eukaryoten kopieren ihre langen Chromosomen von vielen Startpunkten gleichzeitig, sonst dauerte eine Kopie Wochen. Je Stufe +0,015 DNA-Faktor beim Generationswechsel.', baseCost: 2e11, ratio: 1.35, max: 15, mult: 1, add: 0.015, branch: 'erbgut', tier: 9, col: 2, parents: ['h3h4'] },
  { id: 'mcm', stage: 2, name: 'MCM-Helikase', title: 'Öffnet die Doppelhelix', info: 'Der Ring aus MCM2 bis MCM7 wird an den von ORC markierten Startpunkten geladen. Er öffnet die Doppelhelix, damit die Polymerase kopieren kann. Je Stufe +0,015 DNA-Faktor beim Generationswechsel.', baseCost: 1.5e12, ratio: 1.35, max: 15, mult: 1, add: 0.015, branch: 'erbgut', tier: 10, col: 2, parents: ['orc'] },
  { id: 'kondensin', stage: 2, name: 'Kondensin', title: 'Verdichtet die Chromosomen', info: 'Kondensin legt die DNA vor der Teilung in Schleifen. Aus langen Fäden werden kompakte Chromosomen, die sich sauber trennen lassen. Je Stufe +0,015 DNA-Faktor beim Generationswechsel.', baseCost: 4e12, ratio: 1.35, max: 15, mult: 1, add: 0.015, branch: 'erbgut', tier: 11, col: 2, parents: ['mcm', 'topo2'] },
  { id: 'clathrin', stage: 2, name: 'Clathrin', title: 'Endozytose', info: 'Clathrin legt sich als Korb um eine Einstülpung der Membran und schnürt ein Bläschen ab: Die Zelle nimmt gezielt Stoffe von außen auf. Jeder besiegte Gegnertyp liefert neue Vorlagen: mehr Fremdgene.', baseCost: 5e7, ratio: 2.6, max: 5, mult: 1, branch: 'kampf', tier: 9, col: 3, parents: ['aktin'], count: { per: 0.01, on: 'foes', to: ['fremdgen'] } },
  { id: 'hsp90', stage: 2, name: 'Hsp90', title: 'Chaperon für Signalproteine', info: 'Hsp90 bringt fast fertige Proteine in ihre aktive Form, darunter viele Kinasen wie TOR. Je mehr Chaperone zusammenarbeiten, desto mehr Proteine und Enzyme.', baseCost: 4e9, ratio: 2, max: 10, mult: 1, branch: 'stoffwechsel', tier: 8, col: 1, parents: ['raptor'], count: { per: 0.01, on: 'chaperon', to: ['protein', 'enzym'], every: 10 } },
  { id: 'ubiquitin', stage: 2, name: 'Ubiquitin', title: 'Marke für den Abbau', info: 'Ubiquitin markiert fehlerhafte Proteine, das Proteasom zerlegt sie; auch Hsp90 gibt hoffnungslose Fälle dorthin weiter. Mit jedem Labor-Auftrag dieser Generation arbeitet die Kontrolle besser: mehr Enzyme.', baseCost: 8e9, ratio: 2.2, max: 5, mult: 1, branch: 'stoffwechsel', tier: 9, col: 1, parents: ['hsp90'], count: { per: 0.02, on: 'labRun', to: ['enzym'], every: 25 } },
  { id: 'kinesin', stage: 2, name: 'Kinesin', title: 'Motor auf Mikrotubuli', info: 'Kinesin läuft auf den Mikrotubuli und trägt Vesikel und Organellen nach außen. Je weiter die Zelle ausgebaut ist, desto mehr lohnt der Transport: Biomasse und Lipide wachsen mit den gekauften Upgrades dieser Generation.', baseCost: 1e10, ratio: 2.2, max: 5, mult: 1, branch: 'wachstum', tier: 8, col: 0, parents: ['mapk'], count: { per: 0.01, on: 'ups', to: ['biomasse', 'lipid'], every: 10 } },
  { id: 'nadkinase', stage: 2, name: 'NAD⁺-Kinase', title: 'Vom NAD⁺ zum NADP⁺', info: 'Hängt an NAD⁺ eine Phosphatgruppe. Das entstehende NADP⁺ liefert als NADPH die Elektronen für Synthesewege. Jede abgeschlossene Generation bringt mehr Ertrag aus allen Labor-Aufträgen.', baseCost: 3e11, ratio: 1.9, max: 5, mult: 1, branch: 'stoffwechsel', tier: 8, col: 3, parents: ['recycling'], count: { per: 0.01, on: 'gens', to: ['labor'] } },

  // ---------- Stammbaum Stufe 3 (Eukaryot), Wurzel „Aktomyosin“ (Planung Tobi, 9.12.) ----------
  // Ebene 1
  { id: 'globine', stage: 3, name: 'Globine', title: 'Sauerstoffbindende Proteine', info: 'Schaltet die Struktur Globine frei: Sie halten Sauerstoff an den Mitochondrien bereit, mehr ATP je veratmeter Glukose. Jede weitere Stufe: Wirkung der Globine ×1,3.', baseCost: 4 * G3, ratio: 3, max: 8, mult: 1.3, branch: 'wachstum', tier: 1, col: 2, parents: [] },
  { id: 'cox', stage: 3, name: 'Cytochrom-c-Oxidase', title: 'Komplex IV: mitochondrialer Kern', info: 'Das letzte Enzym der Atmungskette überträgt die Elektronen auf Sauerstoff. Die drei Kern-Untereinheiten stehen bis heute im Erbgut des Mitochondriums. Kapazität der Zellatmung ×1,07 pro Stufe.', baseCost: 2.5 * G3, ratio: 3, max: 4, mult: share(1.15, 2), branch: 'stoffwechsel', tier: 1, col: 1, parents: [] },
  { id: 'coxn', stage: 3, name: 'Cox-Hüll\u00ADproteine', title: 'Komplex IV: Untereinheiten aus dem Zellkern', info: 'Die übrigen Untereinheiten von Komplex IV stammen aus dem Zellkern und werden ins Mitochondrium importiert. Sie stabilisieren den Komplex und passen ihn an den Energiebedarf an. Kapazität der Zellatmung ×1,07 pro Stufe.', baseCost: 2.5 * G3, ratio: 3, max: 4, mult: share(1.15, 2), part: 'cox', branch: 'stoffwechsel', tier: 2, col: 2, parents: ['cox'] },
  { id: 'myosin', stage: 3, name: 'Myosin II', title: 'Kontraktion', info: 'Myosin zieht an Aktinfäden: Die Jägerzellen packen kräftiger zu. Schaden ×1,25 pro Stufe.', baseCost: 3 * G3, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 1, col: 0, parents: [] },
  { id: 'telomer', stage: 3, name: 'Telomerase', title: 'TERT: das Enzym', info: 'Lineare Chromosomen werden bei jeder Kopie an den Enden kürzer; die Telomerase verlängert sie wieder. TERT ist das Enzym, das die DNA anbaut. Je Stufe +0,015 DNA-Faktor beim Generationswechsel, zusammen mit TERC.', baseCost: 2 * G3, ratio: 2.5, max: 6, mult: 1, add: 0.015, branch: 'erbgut', tier: 1, col: 3, parents: [] },
  { id: 'terc', stage: 3, name: 'TERC', title: 'Telomerase: die RNA-Vorlage', info: 'Die Telomerase bringt ihre eigene Vorlage mit: eine RNA, von der sie die kurze Wiederholung der Chromosomen-Enden immer wieder abschreibt. Je Stufe +0,015 DNA-Faktor beim Generationswechsel, zusammen mit der Telomerase (beide voll: ×1,18).', baseCost: 2 * G3, ratio: 2.5, max: 6, mult: 1, add: 0.015, part: 'telomer', branch: 'erbgut', tier: 2, col: 3, parents: ['telomer'] },
  // Ebene 2
  { id: 'vatpase', stage: 3, name: 'V-ATPase', title: 'Protonenpumpe der Lysosomen', info: 'Pumpt Protonen in Bläschen und säuert sie an: Daraus werden Lysosomen. Schaltet die Struktur Lysosomen und die Ressource Hydrolasen frei. Jede weitere Stufe: Lysosomen ×1,2. Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 600 * G3, ratio: 1.5, max: 6, mult: 1.2, branch: 'stoffwechsel', tier: 2, col: 1, parents: ['globine', 'cox'] },
  { id: 'spektrin', stage: 3, name: 'Spektrin', title: 'Membranskelett', info: 'Ein Netz aus Spektrin stützt die Membran von innen. Lebenspunkte der Jägerzellen ×1,25 pro Stufe.', baseCost: 8 * G3, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 2, col: 0, parents: ['myosin'] },
  { id: 'nup', stage: 3, name: 'Kernporen', title: 'Nukleoporine', info: 'Große Proteinkomplexe in der Kernhülle regeln den Verkehr zwischen Kern und Zytoplasma. DNA-Bonus des Zellkerns ×1,15 pro Stufe.', baseCost: 10 * G3, ratio: 3, max: 5, mult: 1.15, branch: 'erbgut', tier: 3, col: 3, parents: ['terc'] },
  // Ebene 3
  { id: 'm6p', stage: 3, name: 'M6P-Rezeptor', title: 'Adresse Lysosom', info: 'Im Golgi bekommen Hydrolasen eine Mannose-6-phosphat-Markierung; der Rezeptor schickt sie gezielt in die Lysosomen. Hydrolasen ×1,3 pro Stufe.', baseCost: 3000 * G3, ratio: 1.8, max: 8, mult: 1.3, branch: 'wachstum', tier: 3.5, col: 1, parents: ['vatpase'] },
  { id: 'tomtim', stage: 3, name: 'TOM/TIM-Komplex', title: 'Proteinimport ins Mitochondrium', info: 'Fast alle Proteine des Mitochondriums sind im Zellkern codiert. Sie werden im Zytoplasma gebildet und durch die Komplexe TOM (äußere Membran) und TIM (innere Membran) importiert. Mehr Import heißt mehr Atmungsketten: Kapazität der Zellatmung ×1,2 pro Stufe.', baseCost: 5000 * G3, ratio: 1.5, max: 6, mult: 1.2, branch: 'stoffwechsel', tier: 3.5, col: 2, parents: ['vatpase'] },
  { id: 'arp23', stage: 3, name: 'Arp2/3-Komplex', title: 'Phagozytose', info: 'Arp2/3 verzweigt Aktinfäden zu einem dichten Netz, das die Membran nach vorn schiebt: Die Zelle umfließt Beute und verschlingt sie. Schaltet das Kampf-Upgrade Phagozytose frei. Kreuzung aus Stoffwechsel und Kampf.', baseCost: 8000 * G3, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 3, col: 0, parents: ['vatpase', 'spektrin'] },
  { id: 'kohesin', stage: 3, name: 'Kohesin', title: 'Schwesterchromatiden', info: 'Ringförmige Proteinkomplexe halten die kopierten Chromosomen zusammen, bis sie sauber getrennt werden. Genom-Bonus ×1,049 pro Stufe.', baseCost: 30 * G3, ratio: 3, max: 5, mult: share(1.1, 2), branch: 'erbgut', tier: 4, col: 3, parents: ['nup'] },
  { id: 'separase', stage: 3, name: 'Separase', title: 'Trennt die Schwester\u00ADchromatiden', info: 'Erst wenn alle Chromosomen an der Spindel hängen, schneidet die Separase die Kohesin-Ringe auf. Dann wandern die Kopien gleichzeitig auseinander, und jede Tochterzelle bekommt ein vollständiges Genom. Genom-Bonus ×1,049 pro Stufe.', baseCost: 30 * G3, ratio: 3, max: 5, mult: share(1.1, 2), part: 'kohesin', branch: 'erbgut', tier: 8, col: 3, parents: ['kohesin'] },
  // Ebene 4
  { id: 'rnai', stage: 3, name: 'RNA-Interferenz', title: 'Virenabwehr', info: 'Doppelsträngige RNA von Viren wird zerschnitten (Dicer), die Stücke führen einen Komplex zu passender Virus-RNA (RISC). Schaden durch Viren ×0,85 pro Stufe.', baseCost: 20000 * G3, ratio: 1.7, max: 6, mult: 0.85, branch: 'kampf', tier: 4, col: 0, parents: ['arp23'] },
  { id: 'genomdup', stage: 3, name: 'Genomduplikation', title: 'Ganzes Genom verdoppelt', info: 'Manchmal verdoppelt sich das ganze Genom; die Kopien entwickeln neue Aufgaben. Schaltet den Pfad „Spezial“ aller Strukturen frei (eukaryotische Inhalte). Kreuzung aus Stoffwechsel und Erbgut.', baseCost: 250000 * G3, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 5, col: 3, parents: ['kohesin', 'tomtim'] },
  // Ebene 5
  { id: 'fas', stage: 3, name: 'Fettsäure-Synthase', title: 'Glattes ER', info: 'Ein großer Enzymkomplex baut Fettsäuren aus Acetyl-CoA. Schaltet die Struktur Glattes ER frei: eigene Lipid-Synthese. Jede weitere Stufe: Lipide des glatten ER ×1,25. Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 50000 * G3, ratio: 1.5, max: 8, mult: 1.25, branch: 'wachstum', tier: 4.5, col: 2, parents: ['m6p', 'tomtim'] },
  { id: 'mitoteil', stage: 3, name: 'Mitochondriale Teilung', title: 'Dynamin-Ringe', info: 'Mitochondrien teilen sich wie Bakterien, mit einem Ring aus Dynamin-Proteinen. Ein wachsendes Netz aus Mitochondrien veratmet mehr: Kapazität der Zellatmung ×1,5 pro Stufe.', baseCost: 30000 * G3, ratio: 1.5, max: 6, mult: 1.5, branch: 'stoffwechsel', tier: 5, col: 1, parents: ['tomtim', 'rnai'] },
  // Ebene 6
  { id: 'p450', stage: 3, name: 'Cytochrom P450', title: 'Entgiftung', info: 'Häm-Enzyme im glatten ER oxidieren Giftstoffe, damit die Zelle sie loswird. Die Zelle wagt sich in nährstoffreiche, aber giftige Lebensräume: Zuckeraufnahme der Membran ×2, dafür beginnt die Giftlast. Jede weitere Stufe: Entgiftung ×1,3.', baseCost: 350000 * G3, ratio: 1.5, max: 8, mult: 1.3, branch: 'stoffwechsel', tier: 6, col: 2, parents: ['fas', 'mitoteil'] },
  // Zählende Boni der Stufe Eukaryot (Feedback 188, eigene Vorschläge)
  { id: 'eve', stage: 3, name: 'Virus-Elemente', title: 'Endogene Virus-Elemente: Gedächtnis im Genom', info: 'Bruchstücke besiegter Viren bleiben im Genom liegen. Die Zelle bildet daraus kleine RNAs (piRNAs), die passende Viren beim nächsten Mal erkennen, wie in Stechmücken beobachtet. Jede besiegte Virus-Welle macht die Jägerzellen stärker.', baseCost: 80000 * G3, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 5, col: 0, parents: ['rnai'], count: { per: 0.001, on: 'viruses', to: ['kampf'] } },
  { id: 'metabolon', stage: 3, name: 'Metabolon', title: 'Enzyme im Verbund', info: 'Enzyme aufeinanderfolgender Schritte lagern sich zu Komplexen zusammen und reichen ihre Zwischenprodukte direkt weiter. Die Zelle lernt aus jedem fertigen Labor-Auftrag: Enzyme wachsen mit jedem Auftrag.', baseCost: 120000 * G3, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 6, col: 1, parents: ['mitoteil'], count: { per: 0.001, on: 'orders', to: ['enzym'] } }, // v0.55.0: 0,0001 → 0,001 (Aufträge zehnmal so lang),
  // v0.55.0 (Punkt 227): Vitamine (B1, B2, B5, B6, Folat, B12) kommen beim Eukaryoten großteils von außen; Transporter der Membran holen sie herein
  { id: 'vittrans', stage: 3, name: 'Vitamin-Transporter', title: 'Vitamine von außen aufnehmen', info: 'Eukaryoten bauen viele Vitamine nicht mehr selbst, sondern nehmen sie über eigene Transporter auf, etwa Riboflavin (RFVT), Folat (RFC) oder Cobalamin mit Transcobalamin. Die Synthesewege im Labor starten damit von Vorstufen. Ertrag aller Labor-Aufträge ×1,15 pro Stufe.', baseCost: 150000 * G3, ratio: 1.5, max: 8, mult: 1.15, branch: 'stoffwechsel', tier: 7, col: 0, parents: ['metabolon'] },
  { id: 'cdk', stage: 3, name: 'Cycline/CDK', title: 'Zellzyklus', info: 'Cycline und Cyclin-abhängige Kinasen (CDK) geben die Takte des Zellzyklus vor: Wachstum, Verdopplung der DNA, Teilung. Ein straffer Zyklus teilt die Zelle öfter: Biomasse ×1,3 pro Stufe.', baseCost: 120000 * G3, ratio: 1.5, max: 5, mult: 1.3, branch: 'wachstum', tier: 6, col: 3, parents: ['fas'] },
  // Kleine zählende Gene (Punkt 248)
  { id: 'integrin', stage: 3, name: 'Integrin', title: 'Halt an der Umgebung', info: 'Integrine verankern das Zytoskelett durch die Membran hindurch an der Umgebung. Die Zelle hält sich fest und zieht kräftiger. Jeder besiegte Boss macht die Jägerzellen stärker.', baseCost: 6 * G3, ratio: 2.5, max: 5, mult: 1, branch: 'kampf', tier: 6, col: 0, parents: ['spektrin'], count: { per: 0.01, on: 'bosses', to: ['kampf'] } },
  { id: 'calmodulin', stage: 3, name: 'Calmodulin', title: 'Kalzium-Signale', info: 'Calmodulin bindet Kalzium-Ionen und schaltet damit viele Enzyme gleichzeitig. Mit der Erfahrung aus dem Labor wächst alles ein wenig: Biomasse, ATP, Proteine, Enzyme, Lipide, Nukleotide und Fremdgene.', baseCost: 10 * G3, ratio: 2.5, max: 5, mult: 1, branch: 'wachstum', tier: 7, col: 2, parents: ['globine'], count: { per: 0.01, on: 'orders', to: ['biomasse', 'atp', 'protein', 'enzym', 'lipid', 'nukleotid', 'fremdgen'], every: 100 } },
  { id: 'peroxin', stage: 3, name: 'Peroxine', title: 'Bau der Peroxisomen', info: 'Peroxine bauen Peroxisomen und bringen Enzyme hinein. Dort werden sehr lange Fettsäuren gekürzt und besondere Membranlipide begonnen; das Mitochondrium verwertet die Bruchstücke. Je mehr Strukturen, desto mehr ATP und Lipide.', baseCost: 4000 * G3, ratio: 1.5, max: 5, mult: 1, branch: 'stoffwechsel', tier: 9, col: 3, parents: ['vatpase'], count: { per: 0.01, on: 'structs', to: ['atp', 'lipid'], every: 10 } },
  { id: 'ampk', stage: 3, name: 'AMPK', title: 'Energiesensor', info: 'Die AMP-aktivierte Kinase misst, wie knapp ATP ist. Bei Mangel drosselt sie teure Synthesen, fördert die Aufnahme von Zucker und den Bau neuer Mitochondrien. ATP wächst mit den gekauften Ertrag-Stufen dieser Generation.', baseCost: 160000 * G3, ratio: 1.5, max: 5, mult: 1, branch: 'stoffwechsel', tier: 7, col: 1, parents: ['metabolon'], count: { per: 0.01, on: 'yield', to: ['atp'], every: 10 } },
  { id: 'kinetochor', stage: 3, name: 'Kineto\u00ADchor', title: 'CENP-Proteine: Griff am Chromosom', info: 'CENP-Proteine bilden am Centromer das Kinetochor. Dort greifen die Mikrotubuli der Spindel an und ziehen die Chromosomen auseinander. Jede abgeschlossene Generation bringt mehr DNA beim Wechsel.', baseCost: 150000 * G3, ratio: 1.5, max: 5, mult: 1, branch: 'erbgut', tier: 7, col: 3, parents: ['cdk'], count: { per: 0.01, on: 'gens', to: ['dna'] } },
  // Spitze
  // Wurzel von Stammbaum 4 (Zellverbund). `soon` bleibt, bis die Stufe fertig ist (Schritt 3 von 3): vorher ist sie nicht erreichbar.
  { id: 'csaA', stage: 3, name: 'csaA', title: 'Contact site A: Haftprotein', info: 'csA ist ein Haftprotein auf der Oberfläche hungernder Dictyostelium-Amöben. Es bindet an das gleiche Protein der Nachbarzelle: Aus Einzelgängern wird ein Verbund, der sich die Arbeit teilt. Löst den Schritt zum Zellverbund aus. Braucht einen Sieg über das Mimivirus.', baseCost: 3e6 * G3, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 10, col: 1.5, parents: ['p450', 'genomdup'], gate: { type: 'mimi' }, soon: true },

  // ---------- Stammbaum Stufe 4 (Zellverbund), Wurzel csaA (v0.69.0: Zweig Signale) ----------
  { id: 'acaA', stage: 4, name: 'acaA', title: 'Adenylatcyclase A', info: 'Das Enzym in der Membran baut ATP zu cAMP um, dem Botenstoff der Amöben. Trifft ein cAMP-Puls auf die Zelle, wird es selbst aktiv und gibt das Signal verstärkt weiter. cAMP ×1,25 pro Stufe.', baseCost: 2 * G4, ratio: 2.2, max: 10, mult: 1.25, branch: 'signale', tier: 1, col: 1, parents: [] },
  { id: 'carA', stage: 4, name: 'carA', title: 'cAMP-Rezeptor cAR1', info: 'Der Rezeptor cAR1 in der Plasmamembran erkennt cAMP von außen. Je mehr Rezeptoren eine Zelle trägt, desto schwächere Signale reichen ihr. Stufen der Zelltypen kosten ×0,93 cAMP pro Stufe.', baseCost: 3 * G4, ratio: 2.2, max: 10, mult: 0.93, branch: 'signale', tier: 1, col: 2, parents: [] },
  { id: 'pdsA', stage: 4, name: 'pdsA', title: 'Phosphodiesterase: cAMP-Wellen', info: 'Die Phosphodiesterase baut cAMP zwischen den Zellen ab. Erst dadurch verebbt jeder Puls, und der nächste ist wieder zu erkennen: cAMP läuft in Wellen durch den Verbund und stimmt alle Zellen aufeinander ab. Alle Zelltypen ×1,1 pro Stufe.', baseCost: 20 * G4, ratio: 2.4, max: 10, mult: 1.1, branch: 'signale', tier: 2, col: 1.5, parents: ['acaA', 'carA'] },
];
/** Gene, die sich eine Wirkung teilen (Punkt 264): Original zuerst, dann seine Teil-Gene */
export const PARTS: Partial<Record<GeneId, GeneId[]>> = {};
for (const g of GENES) if (g.part) (PARTS[g.part] ??= [g.part]).push(g.id);
export const GENE = Object.fromEntries(GENES.map((g) => [g.id, g])) as Record<GeneId, GeneDef>;
/** Gene eines Stammbaums */
export const genesOf = (stage: Stage) => GENES.filter((g) => (g.stage ?? 1) === stage);

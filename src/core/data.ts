import { MILESTONES } from './milestones';

// Alle Inhalte als Datentabellen. Balancing passiert hier.

// ---------- Strukturen (Stufe 1: Prokaryot) ----------
export type StructureId = 'zytoplasma' | 'membran' | 'ribosom' | 'geissel' | 'plasmid' | 'nukleoid' | 'chaperon' | 'fettsaeure' | 'golgi' | 'globin' | 'lysosom' | 'ser';
/** Evolutionsstufe: 1 = Prokaryot, 2 = Proto-Eukaryot, 3 = Eukaryot */
export type Stage = 1 | 2 | 3;
export type SinkId = 'wachstum' | 'protein' | 'bewegung' | 'kampf' | 'synthese' | 'faltung';

/**
 * „Tor“: Bedingung aus einem anderen Bereich (Feedback 54). Ab einer bestimmten Stufe braucht ein Upgrade
 * Fortschritt in Zelle, Stoffwechsel oder Kampf. Auf dem Knopf wird die fehlende Bedingung zuerst genannt.
 */
export type Gate =
  | { type: 'wave'; level: number }
  | { type: 'enzyme'; id: EnzymeId; level: number }
  | { type: 'trait'; id: TraitId; level: number }
  | { type: 'structure'; id: StructureId; level: number }
  | { type: 'gene'; id: GeneId }
  | { type: 'boss' }
  | { type: 'alpha' }
  | { type: 'mimi' }
  /** Mindest-Generation innerhalb der Stufe `stage` (Feedback 156); Gene früherer Stufen sind nie gesperrt */
  | { type: 'generation'; level: number; stage: Stage };
/** Tor ab einer Stufe: Für Stufe `from` und höher wird `need` verlangt. */
export interface GateAt { from: number; need: Gate }

export interface StructureDef {
  id: StructureId;
  name: string;
  short: string;
  info: string;
  baseCost: number; // Biomasse (pg)
  costRatio: number;
  /** Freischalten per Klick kostet so viel Biomasse (0 = von Anfang an da) */
  unlockCost: number;
  /** Sonderpreis für das allererste Exemplar */
  firstCost?: number;
  /** Effizienz-Level möglich? (kostet Proteine) */
  eff?: { baseCost: number; ratio: number; mult: number; label: string; gates?: GateAt[] };
  /** Pfad „Sparsamkeit“: weniger ATP-Bedarf (Freischaltung per Gen relA) */
  eco?: { baseCost: number; ratio: number; mult: number; label: string; info: string };
  /** Pfad „Spezial“: eigener Effekt (Feedback 147: erst als Eukaryot, Gen Genomduplikation) */
  special?: { baseCost: number; ratio: number; mult: number; label: string; info: string; kind: BoostKind };
  /** Benannte Meilensteine bei Anzahl-Schwellen (inkl. großem Boost bei 100) */
  milestones?: Milestone[];
  /** Spezialisierung: Umbau zu einer höheren Form (gilt nur in dieser Generation) */
  spec?: Specialization;
  sink?: SinkId;
  /** ATP/s Bedarf pro Stück (wenn sink gesetzt) */
  atp?: number;
  /** Nur in diesen Stufen vorhanden (sonst in allen) */
  stages?: Stage[];
  /** Erst sichtbar mit diesem Gen (Stufe 3: Globine, Lysosomen, glattes ER) */
  gene?: GeneId;
  /** Lipide als Baumaterial ab Anzahl 10 (Stufe 2): Grundbedarf pro Stück */
  lipid?: number;
}

/** Wofür ein Boost gilt */
export type BoostKind = 'biomass' | 'amino' | 'uptake' | 'env' | 'ribo' | 'protOut' | 'plasmid' | 'nukDna' | 'loot' | 'fold' | 'lipid' | 'golgi' | 'o2' | 'hydro' | 'detox';

export const BOOST_LABEL: Record<BoostKind, string> = {
  biomass: 'Biomasse',
  amino: 'Aminosäure-Bildung',
  uptake: 'Zuckeraufnahme',
  env: 'Erreichbarer Zucker',
  ribo: 'Proteinsynthese',
  protOut: 'Proteine pro Aminosäure',
  plasmid: 'Plasmid-Bonus',
  nukDna: 'DNA-Bonus der Nukleoide',
  loot: 'Beutereste',
  fold: 'Faltung zu Enzymen',
  lipid: 'Lipid-Aufnahme',
  golgi: 'Golgi-Wirkung',
  o2: 'Sauerstoff-Aufnahme',
  hydro: 'Hydrolasen',
  detox: 'Entgiftung',
};

export interface Milestone {
  at: number;
  name: string;
  info: string;
  boosts: Partial<Record<BoostKind, number>>;
}

export interface Specialization {
  /** Bedingung aus einem anderen Bereich */
  gate?: Gate;
  name: string;
  info: string;
  /** ab dieser Anzahl möglich */
  at: number;
  biomass: number; // pg, Mindest-Belohnung (sonst Sekunden der eigenen Produktion)
  proteins: number;
  boosts: Partial<Record<BoostKind, number>>;
}

const ECO_INFO = 'Weniger ATP-Bedarf pro Stück.';

/**
 * Grundpreise der Spezialisierungen (Feedback 104, 137): in der Staffel-Reihenfolge Membran → Ribosomen →
 * Geißel → Zytoplasma kostet jede ein Vielfaches der vorigen (Proteine ×SPEC_STEP), damit nach einer Pause
 * höchstens eine neue bezahlbar ist.
 */
const SPEC_STEP = 3;
const SPEC_COST = {
  membran: { bio: 2e6, prot: 6000 },
  ribosom: { bio: 5e6, prot: 6000 * SPEC_STEP },
  geissel: { bio: 1.2e7, prot: 6000 * SPEC_STEP ** 2 },
  zytoplasma: { bio: 3e7, prot: 6000 * SPEC_STEP ** 3 },
};

export const STRUCTURES: StructureDef[] = [
  {
    id: 'zytoplasma',
    name: 'Zytoplasma',
    short: 'Grundproduktion: Biomasse und Aminosäuren',
    info: 'Im Zytoplasma laufen Glykolyse und die Synthese von Aminosäuren und Zellbausteinen. Mehr Zytoplasma bedeutet mehr Wachstum, braucht aber dauerhaft ATP.',
    baseCost: 20,
    costRatio: 1.18,
    unlockCost: 0,
    firstCost: 150,
    // billig mit flachem Anstieg, dafür Tore
    eff: { baseCost: 10, ratio: 1.7, mult: 1.2, label: 'Stoffwechsel-Enzyme', gates: [
      { from: 10, need: { type: 'enzyme', id: 'amylase', level: 2 } },
      { from: 20, need: { type: 'wave', level: 25 } },
    ] },
    eco: { baseCost: 150, ratio: 2.4, mult: 0.85, label: 'Sparsame Stoffwechselwege', info: `${ECO_INFO} Enzyme mit höherer Affinität verschwenden weniger Energie.` },
    special: {
      baseCost: 15, ratio: 2.8, mult: 1.1, kind: 'amino',
      label: 'Aminosäure-Synthese',
      info: 'Enzyme der Aminosäure-Biosynthese (z. B. Transaminasen). Verstärken nur die Bildung von Aminosäuren, nicht die Biomasse.',
    },
    milestones: MILESTONES.zytoplasma,
    spec: {
      gate: { type: 'wave', level: 10 },
      name: 'Dichtes Zytoplasma', at: 50, biomass: SPEC_COST.zytoplasma.bio, proteins: SPEC_COST.zytoplasma.prot, boosts: { biomass: 2 },
      info: 'Makromolekulares Crowding: Im dicht gepackten Zytoplasma treffen Enzyme und Substrate öfter aufeinander, Reaktionen laufen schneller.',
    },
    sink: 'wachstum',
    atp: 1,
  },
  {
    id: 'membran',
    name: 'Zellmembran',
    short: 'Transportkapazität für Zucker',
    info: 'Transporter in der Membran nehmen Zucker aus der Umgebung auf. Die Membran bestimmt, wie viel Glukose pro Sekunde in die Zelle kommt, und damit, wie viel ATP die Glykolyse liefern kann.',
    baseCost: 30,
    costRatio: 1.2,
    unlockCost: 0,
    eff: { baseCost: 12, ratio: 1.9, mult: 1.25, label: 'Transporter-Affinität', gates: [
      { from: 10, need: { type: 'wave', level: 10 } },
      { from: 20, need: { type: 'enzyme', id: 'amylase', level: 5 } },
    ] },
    special: {
      baseCost: 20, ratio: 2.2, mult: 1.2, kind: 'env',
      label: 'Bindeproteine',
      info: 'Bindeproteine fangen Zucker auch bei niedriger Konzentration ein und reichen ihn an die Transporter weiter: mehr nutzbare Nahrung.',
    },
    milestones: MILESTONES.membran,
    lipid: 60,
    spec: {
      gate: { type: 'enzyme', id: 'amylase', level: 2 },
      name: 'Doppelmembran', at: 20, biomass: SPEC_COST.membran.bio, proteins: SPEC_COST.membran.prot, boosts: { uptake: 1.5 },
      info: 'Eine äußere Membran (wie bei gramnegativen Bakterien) umschließt den Periplasma-Raum. Dort sammeln Bindeproteine Zucker und reichen ihn an die Transporter weiter.',
    },
  },
  {
    id: 'ribosom',
    name: 'Ribosomen',
    short: 'Proteinsynthese aus Aminosäuren',
    info: 'Ribosomen verknüpfen Aminosäuren zu Proteinen. Jede Peptidbindung kostet Energie (rund 4 ATP-Äquivalente). Proteine sind der Baustoff für Enzyme, Effizienz-Level und Kreaturen.',
    baseCost: 100,
    costRatio: 1.22,
    unlockCost: 200,
    // teuer mit steilem Anstieg, große Schritte
    eff: { baseCost: 40, ratio: 2.4, mult: 1.45, label: 'Translationsfaktoren', gates: [
      { from: 10, need: { type: 'enzyme', id: 'nuklease', level: 2 } },
    ] },
    eco: { baseCost: 200, ratio: 2.4, mult: 0.85, label: 'Energiesparende Translation', info: `${ECO_INFO} Weniger GTP-Verbrauch pro verknüpfter Aminosäure.` },
    special: {
      baseCost: 25, ratio: 2.2, mult: 1.15, kind: 'protOut',
      label: 'Genauere Translation',
      info: 'Weniger fehlerhafte Proteine, die wieder abgebaut werden müssen: Aus denselben Aminosäuren entstehen mehr brauchbare Proteine.',
    },
    milestones: MILESTONES.ribosom,
    lipid: 40,
    spec: {
      gate: { type: 'enzyme', id: 'nuklease', level: 1 },
      name: 'Bindungsbooster', at: 30, biomass: SPEC_COST.ribosom.bio, proteins: SPEC_COST.ribosom.prot, boosts: { ribo: 2 },
      info: 'Elongationsfaktoren (z. B. EF-Tu, EF-G) beschleunigen jeden Schritt: Beladene tRNAs kommen schneller an, das Ribosom rückt schneller weiter.',
    },
    sink: 'protein',
    atp: 2,
  },
  {
    id: 'geissel',
    name: 'Geißel',
    short: 'Chemotaxis: macht mehr Zucker erreichbar',
    info: 'Mit der Geißel schwimmt die Zelle gezielt zu Nahrungsquellen (Chemotaxis). Mehr Geißeln vergrößern das Nährstoffangebot. Der Motor läuft über den Protonengradienten; den baut die ATP-Synthase unter Gärung aus ATP auf, deshalb kostet Bewegung hier ATP.',
    baseCost: 500,
    costRatio: 1.26,
    unlockCost: 500,
    eff: { baseCost: 25, ratio: 2, mult: 1.15, label: 'Motorproteine', gates: [
      { from: 10, need: { type: 'trait', id: 'geissel', level: 5 } },
    ] },
    eco: { baseCost: 250, ratio: 2.4, mult: 0.85, label: 'Effizienter Motor', info: `${ECO_INFO} Der Geißelmotor nutzt den Protonengradienten besser.` },
    special: {
      baseCost: 30, ratio: 2.2, mult: 1.25, kind: 'loot',
      label: 'Beute-Chemotaxis',
      info: 'Die Zelle folgt den Spuren besiegter Gegner: mehr Beutereste pro Welle.',
    },
    milestones: MILESTONES.geissel,
    lipid: 80,
    spec: {
      gate: { type: 'trait', id: 'geissel', level: 10 },
      name: 'Peritriche Begeißelung', at: 25, biomass: SPEC_COST.geissel.bio, proteins: SPEC_COST.geissel.prot, boosts: { env: 1.5 },
      info: 'Geißeln über die ganze Zelloberfläche verteilt (wie bei E. coli): Sie bündeln sich zum Schwimmen und lassen die Zelle bei Bedarf schnell die Richtung wechseln.',
    },
    sink: 'bewegung',
    atp: 3,
  },
  {
    id: 'plasmid',
    name: 'Plasmide',
    short: 'Produktion ×1,05 je Plasmid (Boni addieren sich)',
    info: 'Kleine ringförmige DNA-Moleküle mit Zusatzgenen. Jedes Plasmid gibt einen kleinen Bonus auf die Produktion, kostet kein ATP, wird aber schnell teurer.',
    baseCost: 2000,
    costRatio: 2.3,
    unlockCost: 800,
    milestones: MILESTONES.plasmid,
    stages: [1],
  },
  {
    id: 'nukleoid',
    name: 'Nukleoid',
    short: 'DNA beim Generationswechsel ×1,1 je Nukleoid (Boni addieren sich)',
    info: 'Das ringförmige Chromosom liegt frei im Zytoplasma, verdichtet zum Nukleoid. Mehr Chromosomenkopien (schnell wachsende Bakterien beginnen die nächste Replikation, bevor die letzte fertig ist) steigern die DNA-Ausbeute beim Generationswechsel.',
    baseCost: 10000,
    costRatio: 3.8,
    unlockCost: 20000,
    milestones: MILESTONES.nukleoid,
    lipid: 800,
  },
  {
    id: 'chaperon',
    name: 'Chaperone',
    short: 'Falten Proteine zu aktiven Enzymen',
    info: 'GroEL/GroES bilden ein Fass mit Deckel: Ein ungefaltetes Protein wird darin eingeschlossen und kann sich ungestört in seine aktive Form falten. Jeder Durchgang kostet ATP. Im Spiel werden so Proteine zu Enzymen, mit denen du die höheren Upgrades bezahlst.',
    baseCost: 50000,
    costRatio: 1.3,
    unlockCost: 100000,
    eff: { baseCost: 400, ratio: 2, mult: 1.25, label: 'Schnellere Faltungszyklen' },
    milestones: MILESTONES.chaperon,
    sink: 'faltung',
    atp: 3,
  },
  // ---------- nur Stufe 2 (Proto-Eukaryot) ----------
  {
    id: 'fettsaeure',
    name: 'Fettsäure-Transporter',
    short: 'Nehmen Fettsäuren auf: Lipide',
    info: 'Transportproteine in der Plasmamembran (wie FATP) holen Fettsäuren aus der Umgebung. Daraus baut die Zelle Phospholipide für ihre vielen Membranen: Kernhülle, ER, Golgi.',
    baseCost: 800,
    costRatio: 1.2,
    unlockCost: 1500,
    eff: { baseCost: 60, ratio: 2, mult: 1.25, label: 'Transporter-Affinität' },
    milestones: MILESTONES.fettsaeure,
    sink: 'synthese',
    atp: 1.5,
    stages: [2, 3],
  },
  {
    id: 'golgi',
    name: 'Golgi-Apparat',
    short: 'Sortiert und exportiert Proteine: mehr Enzyme, mehr Schaden',
    info: 'Gestapelte Membransäckchen. Proteine aus dem ER werden hier verändert (z. B. mit Zuckerketten versehen), sortiert und in Vesikeln verschickt. Bessere Verarbeitung heißt mehr aktive Enzyme; ausgeschüttete Stoffe helfen den Jägerzellen.',
    baseCost: 3000,
    costRatio: 1.25,
    unlockCost: 40000,
    eff: { baseCost: 200, ratio: 2.2, mult: 1.2, label: 'Glykosylierung' },
    milestones: MILESTONES.golgi,
    sink: 'synthese',
    atp: 2,
    stages: [2, 3],
    lipid: 120,
  },
  // ---------- nur Stufe 3 (Eukaryot), jeweils mit einem Gen aus Stammbaum 3 ----------
  {
    id: 'globin',
    name: 'Globine',
    short: 'Binden Sauerstoff: mehr O₂ für die Zellatmung',
    info: 'Sauerstoffbindende Proteine mit einer Hämgruppe. Auch Einzeller haben sie: Wimpertierchen wie Tetrahymena besitzen echte Hämoglobine. Globine fangen Sauerstoff an der Membran ab und halten ihn für die Mitochondrien bereit.',
    baseCost: 300,
    costRatio: 1.15,
    unlockCost: 30000,
    eff: { baseCost: 80, ratio: 2, mult: 1.2, label: 'Häm-Affinität' },
    milestones: MILESTONES.globin,
    sink: 'synthese',
    atp: 1,
    stages: [3],
    gene: 'globine',
    lipid: 40,
  },
  {
    id: 'lysosom',
    name: 'Lysosomen',
    short: 'Bilden Hydrolasen aus Proteinen, verdauen Beute schneller',
    info: 'Saure Verdauungsbläschen. Eine Protonenpumpe (V-ATPase) hält den pH-Wert bei etwa 5, die Hydrolasen darin werden im rauen ER gebildet und im Golgi mit Mannose-6-phosphat markiert. Lysosomen bauen aufgenommene Beute zu Bausteinen ab.',
    baseCost: 5000,
    costRatio: 1.25,
    unlockCost: 80000,
    eff: { baseCost: 150, ratio: 2.1, mult: 1.2, label: 'Saurer pH' },
    milestones: MILESTONES.lysosom,
    sink: 'synthese',
    atp: 2,
    stages: [3],
    gene: 'vatpase',
    lipid: 150,
  },
  {
    id: 'ser',
    name: 'Glattes ER',
    short: 'Eigene Lipid-Synthese; mit Cytochrom P450 Entgiftung',
    info: 'Das ER ohne Ribosomen. Hier baut die Zelle aus Acetyl-CoA Fettsäuren und Phospholipide selbst auf, statt sie nur aufzunehmen. Mit Cytochrom-P450-Enzymen in seiner Membran macht es außerdem Giftstoffe unschädlich.',
    baseCost: 20000,
    costRatio: 1.25,
    unlockCost: 300000,
    eff: { baseCost: 400, ratio: 2.2, mult: 1.2, label: 'Fettsäure-Synthase-Komplexe' },
    milestones: MILESTONES.ser,
    sink: 'synthese',
    atp: 3,
    stages: [3],
    gene: 'fas',
    lipid: 300,
  },
];

/**
 * Stufe 3 (Eukaryot): Texte wie Stufe 2, dazu der Spezial-Pfad mit eukaryotischen Inhalten (Gen Genomduplikation,
 * Feedback 147). Gleiche Wirkungsart und Zahlen wie früher in Stufe 1, nur andere Biologie.
 */
export const STAGE3_SPECIAL: Partial<Record<StructureId, { label: string; info: string }>> = {
  zytoplasma: { label: 'Proteasom-Recycling', info: 'Das Proteasom zerlegt alte und markierte Proteine zu kurzen Stücken; die Aminosäuren gehen zurück in den Vorrat.' },
  membran: { label: 'Makropinozytose', info: 'Die Membran stülpt große Falten aus und schließt Flüssigkeit mit gelösten Nährstoffen ein: mehr Zucker in Reichweite.' },
  ribosom: { label: 'Polysomen', info: 'Viele Ribosomen lesen gleichzeitig dieselbe mRNA ab; jede Abschrift liefert mehrere Proteine.' },
  geissel: { label: 'Zilien-Strudel', info: 'Schlagende Zilien erzeugen einen Wasserstrom, der Beute zum Zellmund treibt, wie bei Wimpertierchen.' },
};

/**
 * Umbau der Strukturen in Stufe 2 (Proto-Eukaryot): gleiche Mechanik, eukaryotische Gegenstücke.
 * Nur Texte, Meilensteine und Spezialisierungen ändern sich; Zahlen bleiben gleich.
 */
export const STAGE2_STRUCT: Partial<Record<StructureId, Partial<StructureDef>>> = {
  zytoplasma: {
    info: 'Im Zytoplasma laufen Glykolyse und die Synthese von Aminosäuren und Zellbausteinen, nun in einer viel größeren Zelle. Ein kleiner Teil der Fettsäuren entsteht hier selbst.',
  },
  membran: {
    name: 'Plasmamembran',
    short: 'Transportkapazität für Zucker',
    info: 'Die äußere Membran der Zelle, ohne starre Zellwand. Transporter nehmen Zucker auf; die Membran ist beweglich und kann sich einstülpen.',
    spec: { gate: { type: 'enzyme', id: 'amylase', level: 2 }, name: 'Endozytose', at: 20, biomass: SPEC_COST.membran.bio, proteins: SPEC_COST.membran.prot, boosts: { uptake: 1.5 },
      info: 'Die Membran stülpt sich ein und schnürt Bläschen mit Nahrung ab (z. B. mit Clathrin). So kommt mehr Zucker in die Zelle; ein Vorläufer des späteren Verschlingens.' },
  },
  ribosom: {
    name: 'Raues ER',
    short: 'Ribosomen am ER: Proteinsynthese',
    info: 'Ribosomen (80S) sitzen auf dem rauen endoplasmatischen Retikulum, einem Membrannetz, das an die Kernhülle anschließt. Neue Proteine wandern direkt ins ER, werden dort gefaltet und weitergeschickt.',
    spec: { gate: { type: 'enzyme', id: 'nuklease', level: 1 }, name: 'Elongationsfaktoren', at: 30, biomass: SPEC_COST.ribosom.bio, proteins: SPEC_COST.ribosom.prot, boosts: { ribo: 2 },
      info: 'eEF1A bringt beladene tRNAs, eEF2 schiebt das Ribosom weiter: Jeder Schritt der Translation läuft schneller.' },
  },
  geissel: {
    name: 'Geißel (9+2)',
    short: 'Schwimmen: macht mehr Zucker erreichbar',
    info: 'Eine eukaryotische Geißel ist ganz anders gebaut als die bakterielle: ein Bündel aus 9 + 2 Mikrotubuli, von Membran umhüllt. Dynein-Motoren verbiegen es und verbrauchen dabei direkt ATP.',
    spec: { gate: { type: 'trait', id: 'geissel', level: 10 }, name: 'Zwei Geißeln', at: 25, biomass: SPEC_COST.geissel.bio, proteins: SPEC_COST.geissel.prot, boosts: { env: 1.5 },
      info: 'Viele Einzeller haben zwei Geißeln, die unterschiedlich schlagen: eine zieht, eine steuert.' },
  },
  nukleoid: {
    name: 'Zellkern',
    short: 'Biomasse und DNA beim Generationswechsel ×1,1 je Ausbaustufe (Boni addieren sich)',
    info: 'Die Kernhülle, eine Doppelmembran mit Kernporen, umschließt das Erbgut. Jede Ausbaustufe bringt mehr Kernporen und geordnetes Chromatin: mehr Genexpression und mehr DNA beim Generationswechsel.',
  },
  chaperon: {
    info: 'Im Zytoplasma der Eukaryoten faltet das Chaperonin TRiC (CCT) Proteine, ein Verwandter von GroEL mit acht verschiedenen Untereinheiten. Im Spiel werden so Proteine zu Enzymen.',
  },
};

export const STRUCT = Object.fromEntries(STRUCTURES.map((s) => [s.id, s])) as Record<StructureId, StructureDef>;

// Produktionswerte pro Stück (vor Multiplikatoren)
export const PROD = {
  zytoBiomass: 0.65, // pg/s (v0.41.0, Feedback 192: ×0,65, Ausgleich für Anabolismus und etwas langsameres Tempo)
  zytoAmino: 1.2, // Aminosäuren/s (v0.37.0: Einheit ×10, damit die Protein-Ausbeute bei 50 : 1 beginnt)
  membranTransport: 3, // Glukose/s
  riboAmino: 6, // verbrauchte Aminosäuren/s
  /** Bestes Verhältnis Aminosäuren : Protein (Obergrenze der Ausbeute, Feedback 169) */
  aminoPerProtein: 5,
  /** Startverhältnis Aminosäuren : Protein ohne Ausbeute-Faktoren (Feedback 169, Variante B) */
  aminoPerProteinStart: 50,
  /** Feedback 176: Ein Aminosäure-Vorrat wird über so viele Sekunden verteilt verbraucht (glättet den ATP-Bedarf) */
  aminoStockSec: 60,
  /** Feedback 176: bei ATP-Mangel zuerst die Proteinsynthese drosseln (1 = an) */
  atpProteinLast: 1,
  /** Untergrenze dafür: mindestens dieser Teil des gleichmäßigen Anteils (stringente Antwort drosselt, stoppt aber nicht) */
  atpProteinFloor: 0.5,
  glycolysisAtp: 2, // netto ATP pro Glukose
  envGlucose: 12, // Glukose/s im Umfeld
  envStarch: 60, // Glukose-Äquivalente/s nach Amylase
  geisselEnv: 0.5, // +50 % Nahrungsangebot pro Geißel (bei voller Energie)
  plasmidBonus: 0.05,
  nukleoidDna: 0.1,
  lootDigestRate: 0.03, // Anteil Beutereste pro Sekunde (Feedback 113: gleichmäßiger, keine ATP-Sprünge)
  nukleaseNuc: 0.5, // Nukleotide pro Beuterest
  chapProtein: 1, // Proteine/s, die ein Chaperon höchstens faltet
  enzymePerProtein: 0.5, // Enzyme pro gefaltetem Protein
  /** Enzym-Ära (Gen groEL): mehr brauchbare Proteine, weil weniger fehlgefaltet verloren gehen */
  groelProtein: 1.6,
  foldShareMax: 0.5, // höchstens dieser Anteil der neuen Proteine wird gefaltet
  zytoLipid: 0.005, // Lipide/s je Zytoplasma (Stufe 2, kleiner Teil)
  transLipid: 0.1, // Lipide/s je Fettsäure-Transporter (Stufe 2, Großteil)
  /** Upgrades in Enzymen (Sparsamkeit, Spezial, Qualitätskontrolle, Cristae; Punkt 200): Grundpreis × Faktor */
  enzymeCostFactor: 1.5, // Feedback 102: Enzym-Upgrades zu Beginn der Enzym-Ära nicht mehr wie ein Rabatt
  /** Punkt 200 (v0.45.0): Enzym-Stufen und Stoffwechsel-Upgrades in Proteinen kosten mit groEL so viel mehr (Ausgleich für Proteine ×1,6) */
  upProtGroel: 1.6,
  /**
   * ATP-Bedarf wächst mit der Arbeit (Feedback 51): Bedarf pro Stück × (Leistung pro Stück)^atpWorkExp.
   * Wer schneller Biomasse aufbaut, verbraucht auch mehr ATP.
   */
  atpWorkExp: 1,
  /** Nahrungsangebot schwankt (Nährstoffpulse): ±envSwing, Periode envPeriod s */
  envSwing: 0.25,
  envPeriod: 1200,
};

// ---------- Stoffwechsel-Upgrades (Feedback 53) ----------
export type MetaId = 'glykogen' | 'denovo' | 'aaTransport' | 'qualitaet' | 'lipidtropfen' | 'cristae' | 'anabol';
export interface MetaDef {
  id: MetaId;
  name: string;
  short: string;
  info: string;
  baseCost: number; // Proteine
  ratio: number;
  /** Höchststufe */
  max: number;
  gate?: Gate;
  stages?: Stage[];
  /** Bezahlt mit Enzymen auch außerhalb der Enzym-Ära (Mitochondrium) */
  group?: 'mito';
}
export const METAS: MetaDef[] = [
  {
    // Feedback 191 (Variante D): Biomasse-Hebel am Glied Wachstum, kostet zusätzlich ATP
    id: 'anabol', name: 'Anabolismus-Enzyme', short: 'Mehr Glukose wird zu Zellmasse, kostet ATP',
    info: 'Mehr Enzyme der Aufbauwege (Synthese von Zellwand, Membranlipiden und Speicherstoffen) setzen mehr Glukose in Zellmasse um. Aufbau kostet Energie: Jede Stufe bringt Biomasse +10 % und erhöht den ATP-Bedarf des Wachstums um 20 % (Stufen addieren sich). Ein langfristiger Hebel: Jede Stufe kostet mehr als das Doppelte der vorigen. Lohnt sich, solange ATP übrig ist.',
    baseCost: 100, ratio: 2.2, max: 40, gate: { type: 'enzyme', id: 'amylase', level: 2 }, // v0.42.0: 50 × 1,4 → 100 × 2,2 (Punkt 193)
  },
  {
    id: 'aaTransport', name: 'Aminosäure-Transporter', short: 'Aminosäuren direkt aus der Umgebung aufnehmen',
    info: 'ABC-Transporter holen freie Aminosäuren aus der Umgebung (z. B. aus zerfallenen Zellen). Jede Stufe: Aminosäure-Bildung ×1,02 (Stufen addieren sich); der Transport kostet ATP (Wachstums-Bedarf ×1,01 je Stufe).',
    baseCost: 60, ratio: 1.75, max: 25, gate: { type: 'enzyme', id: 'amylase', level: 3 }, // billig; nacheinander (Feedback 122); v0.42.0 steiler (1,55 → 1,75, Punkt 193)
  },
  {
    id: 'glykogen', name: 'Glykogenspeicher', short: 'Puffert Phasen mit knapper Nahrung',
    info: 'Überschüssige Glukose wird als Glykogen eingelagert und bei Nahrungsmangel wieder abgebaut. Viele Bakterien legen so Vorräte für schlechte Zeiten an.',
    baseCost: 400, ratio: 2.2, max: 10, gate: { type: 'enzyme', id: 'amylase', level: 4 },
  },
  {
    id: 'denovo', name: 'De-novo-Nukleotidsynthese', short: 'Nukleotide ohne Beute, langsam und ATP-hungrig',
    info: 'Die Zelle baut Purine und Pyrimidine aus Ribose-5-phosphat, Aminosäuren und CO₂ selbst auf. Je Stufe wird ein kleiner Teil der Aminosäure-Bausteine (2 je 1.000) zu Nukleotiden; das kostet viel ATP (×1,01 des Wachstums-Bedarfs je Stufe), läuft aber stetig.',
    baseCost: 800, ratio: 2.6, max: 20, gate: { type: 'structure', id: 'nukleoid', level: 1 },
  },
  {
    id: 'qualitaet', name: 'Proteinqualitätskontrolle', short: 'Mehr Enzyme pro gefaltetem Protein',
    info: 'Proteasen wie Lon und ClpXP bauen fehlgefaltete Proteine ab, bevor sie verklumpen; ihre Bausteine gehen in neue Faltungsversuche. Jede Stufe: Enzyme pro gefaltetem Protein ×1,02 (Stufen addieren sich).',
    baseCost: 600, ratio: 1.8, max: 25, gate: { type: 'structure', id: 'chaperon', level: 1 }, // v0.42.0: 1,6 → 1,8 (Punkt 193)
  },
  {
    id: 'lipidtropfen', name: 'Lipidtröpfchen', short: 'Mehr Lipide pro Sekunde',
    info: 'Fettsäuren werden als Neutralfette in Tröpfchen eingelagert, umhüllt von einer einzelnen Lipidschicht. So nimmt die Zelle mehr auf, ohne dass freie Fettsäuren die Membranen stören. Jede Stufe: Lipide ×1,1.',
    baseCost: 300, ratio: 1.9, max: 20, stages: [2, 3], gate: { type: 'structure', id: 'fettsaeure', level: 1 },
  },
  // ---------- Mitochondrium (Stufe 3): ein einzelnes, dauerhaftes Organell, Ausbau nur über Upgrades und Gene ----------
  {
    id: 'cristae', name: 'Cristae', short: 'Mehr Atmungskette: Kapazität der Zellatmung', group: 'mito',
    info: 'Die innere Mitochondrienmembran faltet sich zu Cristae. Mehr Fläche heißt mehr Atmungsketten und ATP-Synthasen: Das Mitochondrium kann mehr Glukose veratmen. Jede Stufe: Kapazität ×1,35.',
    baseCost: 400, ratio: 1.8, max: 40, stages: [3],
  },
];
export const META = Object.fromEntries(METAS.map((m) => [m.id, m])) as Record<MetaId, MetaDef>;
/** Werte der Stoffwechsel-Upgrades pro Stufe */
export const META_VAL = {
  aaPerLevel: 0.02, // +2 % der Aminosäure-Bildung pro Stufe
  aaAtpShare: 0.01, // ATP-Kosten je Stufe: Wachstums-Bedarf ×1,01
  glyStoreSeconds: 60, // Speicher pro Stufe: so viele Sekunden der Transportkapazität (Glukose)
  glyMobilize: 0.5, // höchstens so viel des ATP-Bedarfs kann aus Glykogen kommen
  nucPerLevel: 0.002, // Nukleotide/s je Stufe: 0,2 % der Aminosäure-Bildung
  qualPerLevel: 0.02, // Enzyme pro gefaltetem Protein ×1,02 je Stufe
  nucAtpShare: 0.01, // ATP-Kosten je Stufe: +1 % des ATP-Bedarfs fürs Wachstum (de novo ist teuer)
  lipidDrop: 1.1, // Lipide/s ×1,1 je Stufe Lipidtröpfchen (Feedback 124: kein Speicher-Limit mehr)
  cristae: 1.35, // Kapazität der Zellatmung je Stufe Cristae
  anabBio: 0.1, // Biomasse +10 % je Stufe Anabolismus (addiert; v0.42.0: weniger, dafür größere Stufen, Punkt 193)
  anabAtp: 0.2, // ATP-Bedarf des Wachstums +20 % je Stufe
};

/**
 * Stufe 3 (Eukaryot): Zellatmung braucht Sauerstoff (Planung Tobi, 9.12.).
 * - Sauerstoff kommt über die Plasmamembran (Diffusion, `memO2` je Stück) und über Globine (`globinO2` je Stück).
 * - Zellatmung: `o2PerGlc` Sauerstoff je veratmeter Glukose (C₆H₁₂O₆ + 6 O₂). Was nicht veratmet werden kann
 *   (zu wenig Sauerstoff oder Kapazität des Mitochondriums), wird vergoren (2 ATP).
 * - Kapazität des Mitochondriums: `mitoCap` Glukose/s × Cristae × Gene TOM/TIM und Mitochondriale Teilung × Genom-Bonus.
 * - Lipide werden nicht verbrannt (β-Oxidation gestrichen, Punkt 149): Sie sind nur Baumaterial.
 * - Sauerstoffkatastrophe: ab Welle `eventWave` der Stufe (einmal, dauerhaft) Sauerstoff der Umgebung ×`eventMult`.
 */
export const OXY = {
  memO2: 1000,
  globinO2: 40,
  o2PerGlc: 6,
  mitoCap: 400,
  eventWave: 15,
  eventMult: 2.5,
};

/**
 * Entgiftung (Stufe 3, Gen Cytochrom P450): Mit P450 erschließt die Zelle nährstoffreiche, aber giftige Lebensräume
 * (erreichbarer Zucker ×`envBonus`). Die Giftlast steigt mit der höchsten Welle stufenweise (Konkurrenten wehren sich),
 * das glatte ER entgiftet. Deckung unter 100 %: Produktion ×(`floor` + (1 − `floor`) × Deckung).
 */
export const TOX = {
  envBonus: 2,
  perSer: 1,
  floor: 0.4,
  steps: [
    { wave: 0, load: 4, name: 'Ethanol und Säuren der Nachbarn' },
    { wave: 12, load: 15, name: 'Antibiotika aus Pilzen' },
    { wave: 24, load: 60, name: 'Schwermetalle' },
    { wave: 34, load: 250, name: 'Mykotoxine' },
  ],
};

/** Lysosomen (Stufe 3): verbrauchen Proteine, bilden Hydrolasen; verdauen Beutereste schneller */
export const LYSO = { protein: 0.5, hydroPerProtein: 0.5, digestPer: 0.04 };
/** Glattes ER (Stufe 3): Lipide/s je Stück */
export const SER = { lipid: 0.4 };

/** Lipide (Stufe 2): Baumaterial, unbegrenzt wie alle Ressourcen (Feedback 124) */
export const LIPID = {
  /** Strukturen ab dieser Anzahl brauchen zusätzlich Lipide (Membranen) */
  from: 10,
  ratio: 1.12,
  /** ab 50 Stück dreifacher Lipidbedarf */
  bigFrom: 50,
  bigMult: 3,
};

/** Golgi-Apparat: Wirkung pro Stück (addiert, × Ausbau) */
export const GOLGI = { enzPer: 0.04, dmgPer: 0.03 };

// ---------- Gärungswege (Wahl) ----------
export type FermentId = 'keine' | 'milch' | 'gemischt' | 'ethanol';
/** Gärungswege mit Vor- und Nachteil (Feedback 76): growth = Biomasse-Wachstum, hp = Lebenspunkte der Jägerzellen */
export const FERMENTS: { id: FermentId; name: string; info: string; atp: number; uptake: number; damage: number; growth: number; hp: number }[] = [
  { id: 'keine', name: 'Einfache Gärung', info: 'Glykolyse mit Rückgewinnung von NAD⁺: 2 ATP pro Glukose. Kein Bonus, kein Nachteil: die sichere Wahl.', atp: 2, uptake: 1, damage: 1, growth: 1, hp: 1 },
  // Feedback 127: Milchsäure etwas schwächer, damit sie bei ATP-Mangel nicht immer gewinnt
  { id: 'milch', name: 'Milchsäuregärung', info: 'Pyruvat wird zu Lactat. Der Zucker läuft rascher durch die Glykolyse (Aufnahme ×1,2), aber das Lactat säuert die Umgebung an: Biomasse-Wachstum ×0,85. Lohnt sich, wenn die Membran der Engpass ist.', atp: 2, uptake: 1.2, damage: 1, growth: 0.85, hp: 1 },
  { id: 'gemischt', name: 'Gemischte Säuregärung', info: 'Wie bei E. coli: Ein Teil des Pyruvats wird über Acetyl-CoA zu Acetat, die Acetatkinase liefert dabei zusätzliches ATP (2,5 pro Glukose). Der Umweg bremst die Aufnahme etwas (×0,9). Lohnt sich, wenn der erreichbare Zucker der Engpass ist.', atp: 2.5, uptake: 0.9, damage: 1, growth: 1, hp: 1 },
  { id: 'ethanol', name: 'Ethanolgärung', info: 'Pyruvat wird zu Ethanol und CO₂. Ethanol schädigt Konkurrenten (Schaden der Jägerzellen ×1,3), ist aber auch für die eigenen Zellen giftig: Lebenspunkte der Jägerzellen ×0,85.', atp: 2, uptake: 1, damage: 1.3, growth: 1, hp: 0.85 },
];
export const FERMENT = Object.fromEntries(FERMENTS.map((f) => [f.id, f])) as Record<FermentId, (typeof FERMENTS)[number]>;

export const SINKS: { id: SinkId; name: string; info: string }[] = [
  { id: 'wachstum', name: 'Wachstum', info: 'Zytoplasma: Biomasse und Aminosäuren' },
  { id: 'protein', name: 'Proteinsynthese', info: 'Ribosomen: Aminosäuren → Proteine' },
  { id: 'bewegung', name: 'Bewegung', info: 'Geißeln: mehr erreichbarer Zucker' },
  { id: 'kampf', name: 'Kampf', info: 'Jägerzellen im Gefecht' },
  { id: 'synthese', name: 'Synthese & Transport', info: 'Aminosäure-Transporter, De-novo-Nukleotide, Fettsäure-Transporter und Golgi' },
  { id: 'faltung', name: 'Faltung', info: 'Chaperone falten Proteine zu Enzymen' },
];

// ---------- Enzyme ----------
// Feedback 135: Proteasen entfallen (Beute liefert nur noch Nukleotide, die Produktion bleibt gleichmäßig)
export type EnzymeId = 'amylase' | 'nuklease';
export interface EnzymeDef {
  id: EnzymeId;
  name: string;
  info: string;
  cost: number; // Proteine
  requiresWave: number; // höchste besiegte Welle
  /** Weitere Stufen (Stufe 2, 3, …): Kosten, Wirkung pro Stufe und Tore */
  lvl: { baseCost: number; ratio: number; mult: number; label: string; gates?: GateAt[] };
}
export const ENZYMES: EnzymeDef[] = [
  {
    id: 'amylase',
    name: 'Amylase',
    info: 'Wird nach außen abgegeben und spaltet Stärke zu Maltose und Glukose. Erschließt eine große, neue Zuckerquelle. Mehr Nahrung lockt allerdings Konkurrenten an.',
    cost: 1500,
    requiresWave: 0,
    lvl: { baseCost: 2500, ratio: 2.6, mult: 1.1, label: 'Stärke-Angebot', gates: [{ from: 5, need: { type: 'wave', level: 20 } }] },
  },
  {
    id: 'nuklease',
    name: 'Nukleasen',
    info: 'Bauen die Nukleinsäuren in Beuteresten zu Nukleotiden ab. Nukleotide erhöhen die DNA-Ausbeute beim Generationswechsel.',
    cost: 2500,
    requiresWave: 3,
    lvl: { baseCost: 3000, ratio: 2.6, mult: 1.15, label: 'Nukleotide aus Beute', gates: [{ from: 3, need: { type: 'structure', id: 'nukleoid', level: 3 } }] },
  },
];
export const ENZ = Object.fromEntries(ENZYMES.map((e) => [e.id, e])) as Record<EnzymeId, EnzymeDef>;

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
// v0.47.0 (Punkt 210): Lysozym ist jetzt eine Fähigkeit (siehe ABILITIES); hier bleibt nur der allgemeine Schutz.
export type CombatEnzId = 'katalase';
export const COMBAT_ENZ: { id: CombatEnzId; name: string; role: string; info: string; baseCost: number; ratio: number; mult: number }[] = [
  {
    id: 'katalase', name: 'Katalase & SOD', role: 'Schutz',
    info: 'Katalase und Superoxid-Dismutase entgiften reaktive Sauerstoffverbindungen und Gegnergifte. Erlittener Schaden ×0,92 pro Stufe.',
    baseCost: 400, ratio: 2, mult: 0.92,
  },
];

// ---------- Gegnertypen und Fähigkeiten (Punkt 210, v0.47.0) ----------
/** Gegnertypen der Stufe 1 (wie Elemente): Gram-negativ, Gram-positiv, Biofilm, Archaeon */
export type FoeType = 'gramneg' | 'grampos' | 'biofilm' | 'archaeon';
export const FOE_TYPES: FoeType[] = ['gramneg', 'grampos', 'biofilm', 'archaeon'];
export const FOE_TYPE: Record<FoeType, { name: string; sym: string; info: string }> = {
  gramneg: { name: 'Gram-negativ', sym: 'G−', info: 'Dünne Peptidoglykan-Schicht unter einer äußeren Membran. Colicine docken an deren Rezeptoren an; Lysozym kommt durch die äußere Membran kaum an die Wand.' },
  grampos: { name: 'Gram-positiv', sym: 'G+', info: 'Dicke, offen liegende Peptidoglykan-Wand ohne äußere Membran: ein leichtes Ziel für Lysozym. Colicine finden keine Rezeptoren.' },
  biofilm: { name: 'Biofilm', sym: 'Bf', info: 'Zellen in einer Schleimmatrix aus Polysacchariden, Proteinen und DNA. Dispersin löst die Matrix auf; andere Waffen bleiben darin hängen.' },
  archaeon: { name: 'Archaeon', sym: 'Ar', info: 'Kein Peptidoglykan, sondern ein S-Layer-Gitter und Membranen aus Etherlipiden. Lysozym ist wirkungslos; antimikrobielle Peptide stanzen Poren in die Membran.' },
};
/** Wirkung einer Fähigkeit gegen einen Gegnertyp: stark ×3, schwach ×0,5, wirkungslos ×0, sonst ×1 (auf den Bonus) */
export const MATCH = { strong: 3, weak: 0.5, none: 0, neutral: 1 };
export type AbilityId = 'colicin' | 'lysozym' | 'dispersin' | 'amp';
export interface AbilityDef {
  id: AbilityId; name: string; short: string; info: string; res: 'protein' | 'enzym';
  /** Freischaltung: von Anfang an, mit groEL (Enzyme), nach dem Sieg über den Boss von Welle 30 (je Generation) */
  unlock: 'start' | 'groel' | 'boss30';
  baseCost: number; ratio: number; mult: number;
  strong: FoeType[]; weak: FoeType[]; none: FoeType[];
}
/**
 * Fähigkeiten: Schaden-Bonus aus der Stufe (mult je Stufe, alle 10 Stufen ×2 wie die Merkmale); der
 * Matchup-Faktor wirkt nur auf den Bonus, nie auf den Grundschaden (1 + Faktor × (Bonus − 1)).
 * Nur Fähigkeiten auf einem der 2 Plätze wirken.
 */
export const ABILITIES: AbilityDef[] = [
  {
    id: 'colicin', name: 'Colicine', short: 'Porengift', res: 'protein', unlock: 'start',
    info: 'Bakteriozine von Escherichia coli. Sie binden an Rezeptoren der äußeren Membran Gram-negativer Bakterien und bilden Poren oder zerschneiden deren DNA.',
    baseCost: 300, ratio: 1.9, mult: 1.12, strong: ['gramneg'], weak: ['grampos'], none: [],
  },
  {
    id: 'lysozym', name: 'Lysozym', short: 'spaltet Peptidoglykan', res: 'enzym', unlock: 'groel',
    info: 'Spaltet die Zuckerketten des Peptidoglykans. Gegen die offen liegende Wand Gram-positiver Bakterien sehr wirksam; Archaeen haben gar kein Peptidoglykan.',
    baseCost: 400, ratio: 2, mult: 1.12, strong: ['grampos'], weak: ['gramneg', 'biofilm'], none: ['archaeon'],
  },
  {
    id: 'dispersin', name: 'Dispersin', short: 'löst Biofilm-Schleim', res: 'enzym', unlock: 'groel',
    info: 'Dispersin B (aus Aggregatibacter) spaltet Poly-N-Acetylglucosamin, einen Hauptbestandteil der Biofilm-Matrix. Die Zellen liegen danach frei.',
    baseCost: 400, ratio: 2, mult: 1.12, strong: ['biofilm'], weak: ['gramneg', 'grampos'], none: [],
  },
  {
    id: 'amp', name: 'Antimikrobielle Peptide', short: 'Membranporen', res: 'protein', unlock: 'boss30',
    info: 'Kurze, positiv geladene Peptide lagern sich in Membranen ein und bilden Poren. Sie wirken auch gegen die Etherlipid-Membran der Archaeen; eine dicke Peptidoglykan-Wand hält sie auf.',
    baseCost: 3000, ratio: 1.9, mult: 1.12, strong: ['archaeon'], weak: ['grampos'], none: [],
  },
];
export const ABILITY = Object.fromEntries(ABILITIES.map((a) => [a.id, a])) as Record<AbilityId, AbilityDef>;
/** Matchup-Faktor einer Fähigkeit gegen einen Typ (ohne Typ: neutral) */
export function matchOf(id: AbilityId, t: FoeType | null | undefined): number {
  if (!t) return MATCH.neutral;
  const a = ABILITY[id];
  return a.strong.includes(t) ? MATCH.strong : a.none.includes(t) ? MATCH.none : a.weak.includes(t) ? MATCH.weak : MATCH.neutral;
}
/** Wirkung als Text (Anzeige in Auswahl und Liste) */
export function matchLabel(f: number): string {
  return f >= MATCH.strong ? 'stark ×3' : f === MATCH.none ? 'wirkungslos' : f < 1 ? 'schwach ×0,5' : 'neutral';
}
/** Anzahl der Plätze für Fähigkeiten */
export const ABILITY_SLOTS = 2;
/**
 * Gegnertyp einer Welle der Stufe 1: 1–10 gemischt (Gram− und Gram+ abwechselnd), 11–20 Gram-negativ,
 * 21–30 Gram-positiv, 31–39 Biofilm, 40 Asgard-Archaeon, danach wieder gemischt (alle vier). Bosse mit eigenem Typ.
 * Stufe 2 und 3: ohne Typ (alle Fähigkeiten neutral).
 */
export function foeTypeOf(n: number, stage: Stage = 1): FoeType | null {
  if (stage !== 1) return null;
  const b = BOSS_TYPE[n];
  if (b) return b;
  if (n <= 10) return n % 2 === 1 ? 'gramneg' : 'grampos';
  if (n <= 20) return 'gramneg';
  if (n <= 30) return 'grampos';
  if (n <= 39) return 'biofilm';
  return FOE_TYPES[(n - 41) % FOE_TYPES.length];
}
/** Abschnitt der Stufe 1 (Anzeige): Wellen und Typ */
export function foeSectionOf(n: number): { from: number; to: number; label: string; type: FoeType | null } {
  if (n <= 10) return { from: 1, to: 10, label: 'Gemischt', type: null };
  if (n <= 20) return { from: 11, to: 20, label: FOE_TYPE.gramneg.name, type: 'gramneg' };
  if (n <= 30) return { from: 21, to: 30, label: FOE_TYPE.grampos.name, type: 'grampos' };
  if (n <= 39) return { from: 31, to: 39, label: FOE_TYPE.biofilm.name, type: 'biofilm' };
  if (n === 40) return { from: 40, to: 40, label: FOE_TYPE.archaeon.name, type: 'archaeon' };
  return { from: 41, to: Infinity, label: 'Gemischt', type: null };
}

export const CENZ = Object.fromEntries(COMBAT_ENZ.map((e) => [e.id, e])) as Record<CombatEnzId, (typeof COMBAT_ENZ)[number]>;

/**
 * Gestaffelte Upgrade-Pfade (Feedback 122): Sparsamkeit erst ab Ertrag-Stufe `ecoFromEff`, Spezial erst ab
 * Sparsamkeit-Stufe `specialFromEco` (Strukturen ohne Sparsamkeit: ab Ertrag-Stufe `specialFromEff`).
 */
export const PATH_STAGGER = { ecoFromEff: 5, specialFromEco: 2, specialFromEff: 8 };
/**
 * Spezialisierungen in Stufen (Feedback 114): Stufe L wirkt mit 1 + (Bonus − 1) × L (×2 → ×3 → ×4 …),
 * jede weitere Stufe kostet das `costMult`-Fache der vorigen. Der Grundpreis an Proteinen wird beim Start
 * der Generation festgelegt (aus dem Genom-Bonus) und ändert sich im Lauf nicht.
 */
export const SPEC_LVL = { costMult: 30, proteinGenomeExp: 2 };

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

/** Normale Gegner der Stufe 1 je Typ (Punkt 210) */
const ENEMY_BY_TYPE: Record<FoeType, string[]> = {
  gramneg: ['Vibrionen', 'Spirillen', 'Stäbchen-Schwarm'],
  grampos: ['Kokken-Kolonie', 'Bazillen', 'Clostridien'],
  biofilm: ['Schleim-Kolonie', 'Biofilm-Flocken', 'Matrix-Teppich'],
  archaeon: ['Methanogene', 'Halobakterien', 'Thermoplasmen'],
};
/** Bosse der Stufe 1 mit Typ (Punkt 210) */
const BOSSES: Record<number, string> = {
  5: 'Bdellovibrio (Räuberbakterium)',
  10: 'Bacillus-Kolonie',
  15: 'Myxobakterien-Schwarm',
  20: 'Pseudomonas',
  25: 'Streptomyces (Antibiotika)',
  30: 'Staphylokokken-Haufen',
  35: 'Biofilm-Konsortium',
};
const BOSS_TYPE: Record<number, FoeType> = { 5: 'gramneg', 10: 'grampos', 15: 'gramneg', 20: 'gramneg', 25: 'grampos', 30: 'grampos', 35: 'biofilm', 40: 'archaeon' };
/** Ein Satz Biologie zu jedem Boss der Stufe 1 (Anzeige „nächster Boss“) */
export const BOSS_BIO: Record<number, string> = {
  5: 'Gram-negativ. Ein Räuber, der in andere Bakterien eindringt; Colicine treffen seine äußere Membran.',
  10: 'Gram-positiv. Dicke Peptidoglykan-Wand ohne äußere Membran: Lysozym wirkt, Colicine kaum.',
  15: 'Gram-negativ. Myxobakterien jagen im Rudel und lösen Beute mit Enzymen auf.',
  20: 'Gram-negativ. Pseudomonas ist zäh und vielseitig; ihre äußere Membran schützt vor Lysozym.',
  25: 'Gram-positiv. Streptomyces bildet Antibiotika, hat aber eine offen liegende, dicke Wand.',
  30: 'Gram-positiv. Traubenförmige Haufen mit dicker Wand: Lysozym statt Colicine.',
  35: 'Biofilm. Viele Arten in einer gemeinsamen Schleimmatrix; Dispersin löst sie auf.',
  40: 'Archaeon. Keine Peptidoglykan-Wand, Lysozym wirkungslos; antimikrobielle Peptide greifen die Membran an.',
};

export interface WaveDef {
  n: number;
  name: string;
  boss: boolean;
  hp: number;
  dps: number;
  loot: number; // Beutereste
  /** Fremdgene (Feedback 136): DNA-Bruchstücke, nur für Kampf-Upgrades */
  genes: number;
  /** Stufe 3: Gegnertyp (Profil) und Größe (1 klein, 2 mittel, 3 groß; Phagozytose) */
  kind?: EnemyKind;
  /** Stufe 1: Gegnertyp für die Fähigkeiten (Punkt 210) */
  type?: FoeType;
  size?: number;
}
export type EnemyKind = 'virus' | 'bakterium' | 'myko' | 'protist';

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
/** Fremdgene einer Welle (Stufe 2: Wellenzählung der Stufe, die Merkmale beginnen dort wieder bei 0) */
function waveGenes(m: number, boss: boolean, final: boolean): number {
  return FREMD.base * Math.pow(FREMD.growth, m - 1) * (boss ? FREMD.boss : 1) * (final ? FREMD.final : 1);
}

/**
 * Endboss der Prokaryoten-Stufe (Feedback 84): ein Asgard-Archaeon. Deutlich stärker als eine normale
 * Boss-Welle, damit er erst nach etwa 10–15 Generationen fällt. Ein Sieg reicht und bleibt für immer.
 */
export const ASGARD = {
  wave: 40,
  name: 'Asgard-Archaeon',
  /** Faktor auf LP und Schaden gegenüber einer normalen Boss-Welle 40 (Stärke etwa 10–100× Welle 39) */
  strength: 8, // v0.37.0: Boss-Wellen ×6,2 statt ×2,5 (Feedback 173), Endboss gleich stark wie zuvor
  info: 'Ein Archaeon aus der Asgard-Gruppe, vermutlich nah am Vorfahren aller Eukaryoten. Lange, verzweigte Ausstülpungen wie bei Prometheoarchaeum, eine Hülle aus einem S-Layer-Gitter und Aktin-ähnliche Fäden im Inneren, aber kein Zellkern.',
};

/**
 * Stufe 2 (Proto-Eukaryot): neue Gegner, Wellen neu ab 1. Finale ist das Alphaproteobakterium:
 * Nach dem Sieg (und mit dem Gen Mitochondrium) wird es aufgenommen statt verdaut.
 */
export const ALPHA = {
  wave: 30,
  name: 'Alphaproteobakterium',
  strength: 4, // v0.37.0: wie Asgard an den größeren Boss-Sprung angepasst
  info: 'Ein frei lebendes Alphaproteobakterium, der Vorfahr der Mitochondrien. Es hat zwei Membranen, bei manchen Arten mit Einstülpungen der inneren Membran (Vorläufer der Cristae), und eine Geißel. Nach dem Sieg wird es nicht verdaut, sondern bleibt als Gast in der Zelle.',
};
/**
 * Feedback 148: Mit dem Gen Mitochondrium atmet die Zelle sofort und dauerhaft (jede weitere Generation).
 * Glukose wird vollständig zu CO₂ oxidiert: rund 30 ATP statt 2 aus der Gärung (Lehrbuch: 30–32).
 * Ohne Gärungsprodukte fallen auch deren Vor- und Nachteile weg. Biomasse ×1,5: Mehr Energie und
 * Zwischenprodukte des Citratzyklus als Bausteine. Sauerstoff braucht der Proto-Eukaryot noch nicht.
 */
export const MITO = { atp: 30, biomass: 1.5 };
/**
 * Stufe 3 (Eukaryot): Gegner mit klarem Profil (Planung Tobi, 9.12.). Stärke (Wurzel aus LP × Schaden) bleibt
 * gleich, die Verteilung ändert sich: Viren haben wenig LP und viel Schaden (Verteidigung lohnt), Mykobakterien
 * eine Wachshülle mit sehr vielen LP und wenig Schaden (Angriff lohnt).
 */
export const ENEMY3: { name: string; kind: EnemyKind; hp: number; dps: number; size: number }[] = [
  { name: 'Viren-Schwarm', kind: 'virus', hp: 0.35, dps: 2.8, size: 1 },
  { name: 'Pseudomonaden', kind: 'bakterium', hp: 0.8, dps: 1.3, size: 1 },
  { name: 'Mykobakterien', kind: 'myko', hp: 3.2, dps: 0.3, size: 2 },
  { name: 'Legionellen', kind: 'bakterium', hp: 1, dps: 1, size: 2 },
];
const BOSSES3: Record<number, { name: string; kind: EnemyKind }> = {
  5: { name: 'Marseillevirus', kind: 'virus' },
  10: { name: 'Mykobakterien-Kolonie', kind: 'myko' },
  15: { name: 'Legionellen-Biofilm', kind: 'bakterium' },
  25: { name: 'Pandoravirus', kind: 'virus' },
  30: { name: 'Naegleria (Räuber-Amöbe)', kind: 'protist' },
  35: { name: 'Mycobacterium-Kapsel', kind: 'myko' },
};
/** Profil der Bosse je Gegnertyp (gemildert gegenüber den normalen Wellen) */
const BOSS_PROFILE: Record<EnemyKind, { hp: number; dps: number }> = {
  virus: { hp: 0.5, dps: 2 },
  bakterium: { hp: 1, dps: 1 },
  myko: { hp: 2.5, dps: 0.4 },
  protist: { hp: 1.3, dps: 0.8 },
};
/** Boss in der Mitte der Stufe Eukaryot: ein Wimpertierchen, selbst ein Fresszellen-Jäger */
export const WIMPER = {
  wave: 20,
  name: 'Wimpertierchen',
  strength: 3.2, // v0.37.0: an den größeren Boss-Sprung angepasst
  info: 'Ein großer Einzeller (Ciliat) wie Paramecium oder Tetrahymena: Tausende Wimpern treiben Beute in seinen Zellmund, wo es sie per Phagozytose verschlingt. Ein Duell auf Augenhöhe.',
};
/** Finale der Stufe Eukaryot: das Mimivirus, ein Riesenvirus, das Amöben befällt */
export const MIMI = {
  wave: 40,
  name: 'Mimivirus',
  strength: 32, // v0.37.0: an den größeren Boss-Sprung angepasst
  info: 'Ein Riesenvirus, größer als manche Bakterien und mit über 1.000 Genen. Es täuscht seine Wirte: Amöben halten es für Beute, verschlingen es per Phagozytose und holen es sich so selbst in die Zelle.',
};
/** Stufe 3: Gegner so stark wie Welle n + offset der Stufe 1, Einstieg wie in Stufe 2 */
export const STAGE3_WAVE = { offset: 26, introWaves: 6 };
/**
 * Phagozytose (Gen Arp2/3, Kampf-Upgrade): Kleine Gegner (Größe ≤ erlaubte Größe) werden sofort verschlungen, wenn
 * der Schwarm mindestens `need` × 0,9^(Stufe − 1) so stark ist wie sie. Gegen große Gegner (Bosse) wirkt sie nicht.
 * Kosten: Enzyme bzw. Proteine plus Fremdgene (`fremd`).
 */
export const PHAGO = { baseCost: 600, ratio: 2, max: 25, need: 0.6, step: 0.9, fremd: { base: 90, ratio: 1.3 } };
/** Hydrolasen-Upgrades (Kampf, Stufe 3), bezahlt mit Hydrolasen */
export type HydroUpId = 'gross' | 'wachs' | 'virus';
export const HYDRO_UP: { id: HydroUpId; name: string; info: string; baseCost: number; ratio: number; max: number; mult: number; gate?: Gate }[] = [
  {
    id: 'gross', name: 'Große Nahrungsvakuole',
    info: 'Mehr Hydrolasen in den Lysosomen: Auch mittelgroße Gegner (Legionellen, Mykobakterien) lassen sich verschlingen und verdauen. Braucht Phagozytose.',
    baseCost: 2000, ratio: 1, max: 1, mult: 1, gate: { type: 'gene', id: 'arp23' },
  },
  {
    id: 'wachs', name: 'Lipasen gegen Wachs',
    info: 'Lipasen und Esterasen spalten die Mykolsäure-Wachshülle der Mykobakterien. Deren Lebenspunkte ×0,8 pro Stufe.',
    baseCost: 400, ratio: 1.8, max: 15, mult: 0.8,
  },
  {
    id: 'virus', name: 'Nukleasen im Endosom',
    info: 'Lysosomale Nukleasen zerlegen das Erbgut eingedrungener Viren, bevor es sich vermehrt. Schaden durch Viren ×0,85 pro Stufe.',
    baseCost: 600, ratio: 1.9, max: 15, mult: 0.85,
  },
];
export const HYDRO = Object.fromEntries(HYDRO_UP.map((h) => [h.id, h])) as Record<HydroUpId, (typeof HYDRO_UP)[number]>;
const ENEMY2 = ['Streptokokken-Kette', 'Staphylokokken-Traube', 'Spirochäten', 'Myxobakterien'];
const BOSSES2: Record<number, string> = {
  5: 'Streptokokken-Biofilm',
  10: 'Spirochäten-Knäuel',
  15: 'Myxobakterien-Fruchtkörper',
  20: 'Staphylokokken-Kolonie',
  25: 'Bdellovibrio-Rudel',
};
/**
 * Stufe 2: Gegner so stark wie Welle n + offset der Stufe 1 (die Gene der Bakterienzeit wirken weiter).
 * Einstieg (Feedback 141): Der Versatz wächst über die ersten `introWaves` Wellen von 0 auf den vollen Wert,
 * damit eine neue Jägerzelle ohne Merkmale Welle 1 gewinnt (vorher Welle 1 erst nach 4–11 h).
 */
export const STAGE2_WAVE = { offset: 18, introWaves: 5 };

/**
 * Wellen-Modell (Feedback 106, 108): Lebenspunkte und Schaden wachsen je Welle mit `hp` bzw. `dps`.
 * Die letzten Wellen vor dem Endboss werden zusätzlich zäher (`ramp` je Welle ab `rampFrom`), der Endboss
 * selbst liegt dann nur noch etwa 10–100-mal über der Welle davor (`ASGARD.strength`, `ALPHA.strength`).
 * Normale Bosse alle 5 Wellen: Lebenspunkte ×6,2 (v0.37.0, etwa ×10 gegenüber der Welle davor), Schaden ×1,6.
 */
export const WAVE = {
  hp: 1.62,
  dps: 1.5,
  /** Stufe 1: ab Welle 36 zusätzlich je Welle ×ramp auf LP und Schaden (bis zum Asgard-Archaeon) */
  rampFrom: 35,
  ramp: 1.5,
  /**
   * Einstieg (Feedback 141): Welle 1–3 jeder Stufe auf LP und Schaden abgeschwächt, damit eine Jägerzelle ohne
   * Merkmale Welle 1 sicher gewinnt (auch bei ATP-Mangel) und Welle 2–3 mit den ersten Merkmalen fallen.
   */
  intro: [0.5, 0.7, 0.85],
  /**
   * Feedback 173: Boss-Wellen mit festem Sprung gegenüber der Welle davor (Lebenspunkte etwa ×10 = 6,2 × 1,62),
   * unabhängig von Generation und DNA. Bosse sollen spürbar aufhalten.
   */
  bossHp: 6.2,
  bossDps: 1.6,
};
const introOf = (n: number) => WAVE.intro[n - 1] ?? 1;

/** Grundwerte einer Welle der Stufe 1 bzw. der um `offset` verschobenen Welle in Stufe 2 */
function waveCore(m: number, boss: boolean, rampWaves: number, am: number) {
  const r = Math.pow(WAVE.ramp, Math.max(0, rampWaves));
  return {
    hp: 30 * Math.pow(WAVE.hp, m - 1) * (boss ? WAVE.bossHp : 1) * r * am,
    dps: 1.5 * Math.pow(WAVE.dps, m - 1) * (boss ? WAVE.bossDps : 1) * r * am,
  };
}

export function wave(n: number, stage: Stage = 1): WaveDef {
  if (stage === 3) {
    const boss = n % 5 === 0;
    const mimi = n === MIMI.wave;
    const wim = n === WIMPER.wave;
    const m = n + STAGE3_WAVE.offset * Math.min(1, (n - 1) / STAGE3_WAVE.introWaves);
    const am = (mimi ? MIMI.strength : wim ? WIMPER.strength : 1) * introOf(n);
    const e = ENEMY3[(n - 1) % ENEMY3.length];
    const b = mimi ? { name: MIMI.name, kind: 'virus' as const } : wim ? { name: WIMPER.name, kind: 'protist' as const } : BOSSES3[n] ?? (boss ? { name: `Rivalen-Amöben ${n}`, kind: 'protist' as const } : null);
    const kind = b ? b.kind : e.kind;
    const prof = b ? BOSS_PROFILE[b.kind] : e;
    const core = waveCore(m, boss, n - (MIMI.wave - 5), am);
    return {
      n,
      name: b ? b.name : e.name,
      boss,
      hp: core.hp * prof.hp,
      dps: core.dps * prof.dps,
      loot: 3 * Math.pow(m, 1.5) * (boss ? 3 : 1) * (mimi ? 20 : 1),
      genes: waveGenes(n, boss, mimi),
      kind,
      size: boss ? 3 : e.size,
    };
  }
  if (stage === 2) {
    const boss = n % 5 === 0;
    const alpha = n === ALPHA.wave;
    const m = n + STAGE2_WAVE.offset * Math.min(1, (n - 1) / STAGE2_WAVE.introWaves);
    const am = (alpha ? ALPHA.strength : 1) * introOf(n);
    return {
      n,
      name: alpha ? ALPHA.name : BOSSES2[n] ?? (boss ? `Rivalen-Kolonie ${n}` : ENEMY2[(n - 1) % ENEMY2.length]),
      boss,
      ...waveCore(m, boss, n - (ALPHA.wave - 5), am),
      loot: 3 * Math.pow(m, 1.5) * (boss ? 3 : 1) * (alpha ? 20 : 1),
      genes: waveGenes(n, boss, alpha),
    };
  }
  const boss = n % 5 === 0;
  const asgard = n === ASGARD.wave;
  const type = foeTypeOf(n, 1)!;
  const pool = ENEMY_BY_TYPE[type];
  const name = asgard ? ASGARD.name : BOSSES[n] ?? (boss ? `Rivalen-Kolonie ${n}` : pool[Math.floor((n - 1) / 2) % pool.length]);
  const am = (asgard ? ASGARD.strength : 1) * introOf(n); // gleich auf LP und Schaden verteilt
  return {
    n,
    name,
    boss,
    ...waveCore(n, boss, n - WAVE.rampFrom, am),
    // Polynomial statt exponentiell, damit sich der Kampf nicht selbst hochschaukelt
    loot: 3 * Math.pow(n, 1.5) * (boss ? 3 : 1) * (asgard ? 20 : 1),
    genes: waveGenes(n, boss, asgard),
    type,
  };
}

// ---------- Prestige: Gene ----------
export type GeneId =
  | 'ptsG' | 'rrn' | 'amyE' | 'bacteriocin' | 'mur' | 'spo0A' | 'relA' | 'paralog'
  | 'trpL' | 'rpoS' | 'groEL' | 'dnaK' | 'rpoH' | 'isel' | 'crp' | 'ilv' | 'exo' | 'quorum' | 'dnaE' | 'tra' | 'gyrA' | 'kernhuelle' | 'operon'
  // Stufe 2 (Proto-Eukaryot), Wurzel Kernhülle
  | 'sec61' | 'fatp' | 'aktin' | 'histon' | 'copii' | 'seipin' | 'tubulin' | 'topo2' | 'srp' | 'dynein' | 'spliceo' | 'mito' | 'eukaryot' | 'cofaktor'
  // Stufe 3 (Eukaryot), Wurzel Aktomyosin
  | 'globine' | 'cox' | 'myosin' | 'telomer' | 'vatpase' | 'spektrin' | 'nup' | 'm6p' | 'tomtim' | 'arp23' | 'kohesin'
  | 'rnai' | 'genomdup' | 'fas' | 'mitoteil' | 'p450' | 'zellverbund'
  // Zählende Boni (Feedback 188)
  | 'crispr' | 'zweikomp' | 'netzwerk' | 'altspleiss' | 'bossmem' | 'endogen' | 'eve' | 'metabolon'
  // Biomasse-Gene (Feedback 191)
  | 'ftsZ' | 'tor' | 'cdk';
/** Äste des Stammbaums (Feedback 56) */
export type BranchId = 'wachstum' | 'stoffwechsel' | 'kampf' | 'erbgut';
export const BRANCHES: { id: BranchId; name: string; res: string }[] = [
  { id: 'wachstum', name: 'Wachstum', res: 'biomasse' },
  { id: 'stoffwechsel', name: 'Stoffwechsel', res: 'atp' },
  { id: 'kampf', name: 'Kampf', res: 'beutereste' },
  { id: 'erbgut', name: 'Erbgut', res: 'dna' },
];
/** Preiseinheit des Stammbaums 3 (DNA), per Simulation eingestellt */
export const G3 = 2e10;
/**
 * v0.37.0 (Feedback 171): Die DNA wächst je Generation nur noch etwa ×2–4. Darum sind die Gene der Stammbäume 2 und 3
 * um feste Faktoren billiger als bis v0.36 (gleiche Verhältnisse innerhalb des Stammbaums).
 */
export const GENE_SCALE: Record<number, number> = { 1: 1, 2: 1e-4, 3: 1e-4 };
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
  /** Zählender Bonus (Feedback 188): +per (Anteil, 0,02 = 2 %) auf `to` je Zählerstand von `on`, ohne Deckel */
  count?: { per: number; on: CounterId; to: CountTarget };
}
/** Zähler der zählenden Boni (Feedback 188) */
export type CounterId = 'foes' | 'gens' | 'yield' | 'geneLv' | 'cristae' | 'bosses' | 'viruses' | 'orders';
/** Worauf ein zählender Bonus wirkt */
export type CountTarget = 'kampf' | 'biomasse' | 'protein' | 'atp' | 'fremdgen' | 'enzym';
export const COUNTERS: Record<CounterId, { text: string; many: string; scope: 'gesamt' | 'laufend' }> = {
  foes: { text: 'besiegtem Gegnertyp', many: 'besiegte Gegnertypen', scope: 'gesamt' },
  gens: { text: 'abgeschlossener Generation', many: 'abgeschlossene Generationen', scope: 'gesamt' },
  yield: { text: 'gekaufter Ertrag-Stufe aller Strukturen', many: 'Ertrag-Stufen', scope: 'laufend' },
  geneLv: { text: 'gekaufter Gen-Stufe in den Stammbäumen', many: 'Gen-Stufen', scope: 'gesamt' },
  cristae: { text: 'Stufe Cristae (Mitochondrium)', many: 'Stufen Cristae', scope: 'laufend' },
  bosses: { text: 'besiegtem Boss', many: 'Boss-Siege', scope: 'gesamt' },
  viruses: { text: 'besiegter Virus-Welle', many: 'Siege über Virus-Wellen', scope: 'gesamt' },
  orders: { text: 'fertigem Labor-Auftrag', many: 'fertige Labor-Aufträge', scope: 'gesamt' },
};
export const COUNT_TARGET: Record<CountTarget, string> = {
  kampf: 'Kampfkraft', biomasse: 'Biomasse', protein: 'Proteine', atp: 'ATP', fremdgen: 'Fremdgene', enzym: 'Enzyme',
};
export const GENES: GeneDef[] = [
  // Ebene 1: direkt an der Wurzel
  { id: 'rrn', name: 'rrn-Operons', title: 'Ribosomale RNA', info: '×1,4 Proteinsynthese pro Stufe. E. coli hat 7 rrn-Operons.', baseCost: 15, ratio: 2.5, max: 7, mult: 1.4, branch: 'wachstum', tier: 1, col: 0, parents: [] },
  { id: 'ptsG', name: 'ptsG', title: 'Glukose-Transporter', info: '×1,4 Zuckeraufnahme der Membran pro Stufe (höchstens 6 Stufen).', baseCost: 12, ratio: 2.5, max: 6, mult: 1.4, branch: 'stoffwechsel', tier: 1, col: 1, parents: [] },
  // Zwischen Ebene 1 und 2: Kreuzung aus Wachstum und Stoffwechsel, frühestens für Generation 2 erreichbar (Feedback 87)
  { id: 'bacteriocin', name: 'Bakteriozin-Cluster', title: 'Toxin-Gene', info: '×1,25 Schaden der Jägerzellen pro Stufe.', baseCost: 15, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 1, col: 2, parents: [] },
  { id: 'dnaE', name: 'dnaE', title: 'DNA-Polymerase III', info: 'Das Hauptenzym der Replikation in Bakterien. ×1,3 DNA beim Generationswechsel pro Stufe.', baseCost: 12, ratio: 3, max: 6, mult: 1.3, branch: 'erbgut', tier: 1, col: 3, parents: [] },
  // Ebene 2
  { id: 'mur', name: 'mur-Gene', title: 'Peptidoglykan-Synthese', info: '×1,25 Lebenspunkte der Jägerzellen pro Stufe.', baseCost: 15, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 2, col: 2, parents: ['bacteriocin'] },
  { id: 'paralog', name: 'Paraloge Gene', title: 'Genduplikation', info: 'Verdoppelte Gene sind Rohstoff der Evolution: Eine Kopie behält ihre Aufgabe, die andere darf sich verändern. E. coli hat zum Beispiel zwei Gene für den Elongationsfaktor EF-Tu (tufA und tufB). Mehr und genauere Translationsfaktoren: Proteinausbeute der Ribosomen ×3 pro Stufe, bis zur Grenze von 5 Aminosäuren je Protein. Kreuzung aus Wachstum und Erbgut.', baseCost: 150, ratio: 2.5, max: 5, mult: 3, branch: 'erbgut', tier: 2, col: 3, parents: ['dnaE', 'rrn'], gate: { type: 'generation', level: 5, stage: 1 } },
  { id: 'rpoS', name: 'rpoS', title: 'Sigmafaktor σS', info: 'Der Stationärphase-Sigmafaktor schaltet ganze Genprogramme um, mit denen Zellen sich dauerhaft umbauen. Schaltet die Spezialisierungen aller Strukturen frei (Dichtes Zytoplasma, Doppelmembran, Bindungsbooster, Peritriche Begeißelung). Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 120, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 2.5, col: 0.5, parents: ['relA', 'trpL'], gate: { type: 'generation', level: 4, stage: 1 } },
  // Ebene 3
  { id: 'spo0A', name: 'spo0A', title: 'Sporulation', info: 'Als Endospore übersteht die Zelle lange Pausen: +4 h Offline-Fortschritt pro Stufe.', baseCost: 12, ratio: 3, max: 4, mult: 1, branch: 'wachstum', tier: 3.5, col: 0, parents: ['trpL'] },
  { id: 'relA', name: 'relA', title: 'Stringente Antwort', info: 'Schaltet den Pfad „Sparsamkeit“ frei: Strukturen brauchen weniger ATP. RelA steuert, wie die Zelle bei Mangel Ressourcen spart.', baseCost: 50, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 2, col: 1, parents: ['ptsG'], gate: { type: 'generation', level: 3, stage: 1 } },
  { id: 'groEL', name: 'groEL/groES', title: 'Chaperonin', info: 'Das Fass-Chaperon GroEL mit Deckel GroES faltet Proteine; weniger Proteine gehen fehlgefaltet verloren (Proteine ×1,6). Schaltet die Struktur Chaperone und die Ressource Enzyme frei (in den ersten 10 Minuten einer Generation sofort, sonst ab der nächsten). Mit Enzymen bezahlst du Sparsamkeit, Spezial-Pfade und die Proteinqualitätskontrolle; sie sind erst mit groEL kaufbar.', baseCost: 80, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 3, col: 1, parents: ['relA'], gate: { type: 'generation', level: 5, stage: 1 } },
  { id: 'dnaK', name: 'dnaK/dnaJ', title: 'Hsp70-Chaperone', info: 'Die zweite große Chaperon-Familie: DnaK und DnaJ halten frisch gebildete Ketten in Form und reichen sie an GroEL weiter. Faltung der Chaperone ×1,2 pro Stufe.', baseCost: 200, ratio: 3, max: 5, mult: 1.2, branch: 'stoffwechsel', tier: 5, col: 2.5, parents: ['groEL'] },
  { id: 'rpoH', name: 'rpoH', title: 'Hitzeschock-Sigmafaktor σ32', info: 'Schaltet bei Stress (Hitze, Kampf) alle Chaperone gleichzeitig an: Faltung ×1,1 und Lebenspunkte der Jägerzellen ×1,1 pro Stufe. Kreuzung aus Stoffwechsel und Kampf.', baseCost: 800, ratio: 3, max: 5, mult: 1.1, branch: 'kampf', tier: 6, col: 2.5, parents: ['dnaK', 'quorum'] },
  { id: 'trpL', name: 'trpL', title: 'Attenuation', info: 'Leader-Peptide wie beim trp-Operon messen, ob die Ribosomen auf Aminosäuren warten. Stocken sie, wird die Aminosäure-Synthese hochgefahren: Die Lücke zum Bedarf der Ribosomen schließt sich größtenteils, höchstens ×(1 + 2 je Stufe).', baseCost: 25, ratio: 2.5, max: 6, mult: 1, branch: 'wachstum', tier: 2, col: 0, parents: ['rrn'] },
  { id: 'amyE', name: 'amyE', title: 'Amylase-Gen', info: 'Amylase ist ab Beginn jeder Generation vorhanden. Spart die ganze erste Phase einer Generation, darum teuer.', baseCost: 300, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 4, col: 1, parents: ['groEL'] },
  { id: 'exo', name: 'Exoenzyme', title: 'Lytische Exoenzyme', info: 'Ausgeschiedene Enzyme lösen besiegte Zellen auf: ×1,25 Beutereste pro Stufe.', baseCost: 30, ratio: 2.8, max: 10, mult: 1.25, branch: 'kampf', tier: 3, col: 2, parents: ['mur'] },
  { id: 'tra', name: 'tra-Gene', title: 'Konjugation', info: 'Horizontaler Gentransfer: Plasmide werden zwischen Zellen weitergegeben. ×1,1 Plasmid-Bonus pro Stufe. Kreuzung aus Kampf und Erbgut.', baseCost: 60, ratio: 3, max: 5, mult: 1.1, branch: 'erbgut', tier: 3, col: 3, parents: ['paralog', 'mur'] },
  // Ebene 4
  { id: 'isel', name: 'IS-Elemente', title: 'Transposons', info: 'Springende Gene vergrößern und verändern das Genom: Genom-Bonus ×1,1 pro Stufe. Kreuzung aus Wachstum und Erbgut.', baseCost: 400, ratio: 3, max: 5, mult: 1.1, branch: 'wachstum', tier: 5, col: 0, parents: ['spo0A', 'paralog'] },
  { id: 'crp', name: 'crp', title: 'cAMP-Rezeptorprotein', info: 'Globaler Regulator der Katabolitrepression: Amylase und Nukleasen wirken ×1,2 stärker pro Stufe.', baseCost: 300, ratio: 3, max: 5, mult: 1.2, branch: 'stoffwechsel', tier: 5, col: 1, parents: ['amyE'] },
  { id: 'quorum', name: 'luxI/luxR', title: 'Quorum Sensing', info: 'Zellen messen ihre Dichte über Signalstoffe und greifen gemeinsam an: Jägerzellen kosten ×0,85 pro Stufe.', baseCost: 350, ratio: 3, max: 5, mult: 0.85, branch: 'kampf', tier: 4, col: 2, parents: ['exo'] },
  { id: 'gyrA', name: 'gyrA', title: 'DNA-Gyrase', info: 'Die Gyrase verdrillt die DNA (Supercoiling): Das Chromosom wird kompakter und lässt sich schneller kopieren. ×1,6 DNA beim Generationswechsel pro Stufe (großer DNA-Boost weiter oben im Baum, Feedback 110).', baseCost: 200, ratio: 3.5, max: 10, mult: 1.6, branch: 'erbgut', tier: 4, col: 3, parents: ['tra'] },
  // Ebene 5
  { id: 'ilv', name: 'ilv-Operon', title: 'Aminosäure-Synthese', info: 'Gene für den Aufbau verzweigter Aminosäuren (Isoleucin, Leucin, Valin): Aminosäure-Bildung ×1,25 pro Stufe. Kreuzung aus Stoffwechsel und Wachstum.', baseCost: 1500, ratio: 3, max: 5, mult: 1.25, branch: 'stoffwechsel', tier: 6, col: 0.5, parents: ['crp', 'isel'] },
  // Direkt vor der Kernhülle: Auto-Kauf der Strukturen (Feedback 117)
  { id: 'operon', name: 'lac-Operon', title: 'Genregulation', info: 'Operons wie das lac-Operon schalten ganze Gengruppen an, sobald ihr Substrat da ist: Die Zelle stellt ihre Ausstattung selbst ein. Schaltet den Auto-Kauf frei: Strukturen, Upgrades (Ertrag, Sparsamkeit, Spezial) und Stoffwechsel (Enzym-Stufen, Stoffwechsel-Upgrades). Schalter an jeder Zeile, etwa alle 5 Sekunden eine Stufe, die günstigste zuerst; Käufe, die gerade nichts bringen, werden übersprungen. Der Kampf bleibt Handarbeit.', baseCost: 1500, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 6, col: 1.5, parents: ['crp', 'quorum'] },
  // Spitze
  { id: 'kernhuelle', name: 'Kernhülle', title: 'Schritt zum Proto-Eukaryoten', info: 'Eine Doppelmembran umschließt das Erbgut: der Zellkern. Das große Ziel der Bakterienzeit: braucht einen Sieg über das Asgard-Archaeon (Welle 40) und viel DNA. Danach beginnt die Stufe Proto-Eukaryot.', baseCost: 3.5e6, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 8, col: 1.5, parents: ['ilv', 'quorum', 'gyrA'], gate: { type: 'boss' } }, // v0.46.0: ohne Generations-Hürde (Punkt 201); v0.47.0: 3,5e6 statt 3e5, weil die Fähigkeiten (Punkt 210) mehr Kampf-DNA bringen
  // Zählende Boni (Feedback 188): wachsen mit dem Fortschritt, ohne Deckel
  { id: 'crispr', name: 'CRISPR-Spacer', title: 'Gedächtnis gegen Feinde', info: 'Bakterien bauen kurze Stücke der DNA besiegter Phagen als Spacer in ihren CRISPR-Locus ein. Beim nächsten Angriff erkennt die Zelle den Feind daran wieder. Bei uns: Jeder besiegte Gegnertyp macht die Jägerzellen stärker.', baseCost: 400, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 5.5, col: 3, parents: ['gyrA'], gate: { type: 'generation', level: 4, stage: 1 }, count: { per: 0.01, on: 'foes', to: 'kampf' } },
  { id: 'zweikomp', name: 'Zwei\u00ADkompo\u00ADnenten', title: 'Zweikomponenten-Systeme: Genregulation', info: 'Ein Sensor in der Membran meldet Veränderungen der Umgebung an einen Regulator, der passende Gene anschaltet. Mit jeder Generation ist die Regulation besser auf die Umgebung abgestimmt: Biomasse wächst mit jeder abgeschlossenen Generation.', baseCost: 1200, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 8, col: 0, parents: ['ftsZ'], gate: { type: 'generation', level: 6, stage: 1 }, count: { per: 0.005, on: 'gens', to: 'biomasse' } },
  { id: 'ftsZ', name: 'ftsZ', title: 'Teilungsring', info: 'FtsZ ist ein Verwandter des Tubulins. Es bildet in der Zellmitte einen Ring, der sich zusammenzieht und die Zelle teilt. Mehr FtsZ heißt schnellere Teilung und schnelleres Wachstum: Biomasse ×1,3 pro Stufe.', baseCost: 2000, ratio: 3, max: 5, mult: 1.3, branch: 'wachstum', tier: 7, col: 0, parents: ['ilv'], gate: { type: 'generation', level: 5, stage: 1 } },
  { id: 'netzwerk', name: 'Stoff\u00ADwechsel-Netz\u00ADwerk', title: 'Verknüpfte Stoffwechselwege', info: 'Stoffwechselwege hängen über gemeinsame Zwischenprodukte zusammen. Je stärker die Zelle ihre Strukturen ausbaut, desto besser greifen die Wege ineinander: Biomasse wächst mit jeder gekauften Ertrag-Stufe dieser Generation.', baseCost: 1500, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 7, col: 3, parents: ['operon'], count: { per: 0.0005, on: 'yield', to: 'biomasse' } },

  // ---------- Stammbaum Stufe 2 (Proto-Eukaryot), Wurzel „Kernhülle“ ----------
  { id: 'sec61', stage: 2, name: 'Sec61', title: 'Translokon', info: 'Der Kanal in der ER-Membran, durch den neue Proteine schon während der Synthese ins ER gleiten. Proteinsynthese ×1,4 pro Stufe.', baseCost: 1.5e7, ratio: 2.5, max: 7, mult: 1.4, branch: 'wachstum', tier: 1, col: 0, parents: [] },
  { id: 'fatp', stage: 2, name: 'FATP', title: 'Fettsäure-Transportprotein', info: 'Bringt mehr Fettsäure-Transporter in die Membran. Lipid-Aufnahme ×1,25 pro Stufe.', baseCost: 1e7, ratio: 2.5, max: 10, mult: 1.25, branch: 'stoffwechsel', tier: 1, col: 1, parents: [] },
  { id: 'aktin', stage: 2, name: 'Aktin', title: 'Zytoskelett', info: 'Aktinfäden lassen die Zelle Ausstülpungen bilden und Gegner packen. Schaden der Jägerzellen ×1,25 pro Stufe.', baseCost: 1.5e7, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 1, col: 2, parents: [] },
  { id: 'histon', stage: 2, name: 'Histone', title: 'Chromatin', info: 'Histone wickeln die DNA zu Nukleosomen auf: Viel mehr Erbgut passt geordnet in den Kern. DNA beim Generationswechsel ×1,5 pro Stufe.', baseCost: 2e7, ratio: 2.5, max: 6, mult: 1.5, branch: 'erbgut', tier: 1, col: 3, parents: [] },
  { id: 'copii', stage: 2, name: 'COPII', title: 'Vesikeltransport ER → Golgi', info: 'Hüllproteine schnüren Vesikel vom ER ab und schicken Proteine zum Golgi-Apparat. Golgi-Wirkung ×1,25 pro Stufe.', baseCost: 8e7, ratio: 2.8, max: 10, mult: 1.25, branch: 'wachstum', tier: 2, col: 0, parents: ['sec61'] },
  { id: 'seipin', stage: 2, name: 'Seipin', title: 'Lipidtröpfchen', info: 'Seipin sitzt in der ER-Membran und lässt dort Lipidtröpfchen entstehen. Die Zelle kann Fettsäuren schneller einlagern: Lipide ×1,5 pro Stufe.', baseCost: 6e7, ratio: 3, max: 4, mult: 1.5, branch: 'stoffwechsel', tier: 2, col: 1, parents: ['fatp'] },
  { id: 'cofaktor', stage: 2, name: 'Cofaktor-Synthese', title: 'Synthesewege für Vitamine und Cofaktoren', info: 'Gene für die langen Synthesewege von Riboflavin, Niacin und Pantothensäure: Daraus baut die Zelle NAD⁺, FAD und Coenzym A, dazu Häm. Schaltet den Reiter Labor frei: Aufträge stellen in einigen Minuten Cofaktoren her, mit denen du im Synthese-Baum Upgrades für diese Generation kaufst.', baseCost: 5e7, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 2.5, col: 1.35, parents: ['seipin'], gate: { type: 'generation', level: 2, stage: 2 } },
  { id: 'tubulin', stage: 2, name: 'Tubulin', title: 'Mikrotubuli', info: 'Mikrotubuli geben der Zelle innen Halt und verteilen Organellen. Lebenspunkte der Jägerzellen ×1,25 pro Stufe.', baseCost: 8e7, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 2, col: 2, parents: ['aktin'] },
  { id: 'topo2', stage: 2, name: 'Topo II', title: 'Topoisomerase II: Chromosomen entwirren', info: 'Schneidet beide DNA-Stränge und führt einen anderen hindurch: Lange, lineare Chromosomen lassen sich so trennen. DNA-Bonus des Zellkerns ×1,1 pro Stufe.', baseCost: 1e8, ratio: 3, max: 5, mult: 1.1, branch: 'erbgut', tier: 2, col: 3, parents: ['histon'] },
  { id: 'srp', stage: 2, name: 'SRP', title: 'Signalerkennungspartikel', info: 'Erkennt die Signalsequenz neuer Proteine und lenkt das Ribosom zum ER. Mehr Proteine kommen richtig gefaltet an: Enzyme ×1,15 pro Stufe. Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 5e8, ratio: 3, max: 5, mult: 1.15, branch: 'wachstum', tier: 3, col: 0.5, parents: ['copii', 'seipin'] },
  { id: 'dynein', stage: 2, name: 'Dynein', title: 'Geißelmotor', info: 'Dynein-Motoren lassen die Mikrotubuli der Geißel aneinander vorbeigleiten. Wirkung der Geißeln ×1,2 pro Stufe.', baseCost: 4e8, ratio: 3, max: 5, mult: 1.2, branch: 'kampf', tier: 3, col: 2, parents: ['tubulin'] },
  { id: 'spliceo', stage: 2, name: 'Spleiß\u00ADosom', title: 'Introns herausschneiden', info: 'Schneidet Introns aus der mRNA; aus einem Gen können so mehrere Proteinvarianten entstehen. Genom-Bonus ×1,1 pro Stufe.', baseCost: 6e8, ratio: 3, max: 5, mult: 1.1, branch: 'erbgut', tier: 3, col: 3, parents: ['topo2'] },
  { id: 'mito', stage: 2, name: 'Mitochondrium', title: 'Endosymbiose', info: 'Das besiegte Alphaproteobakterium wird aufgenommen, aber nicht verdaut: Es lebt in der Zelle weiter und wird zum Mitochondrium. Braucht einen Sieg über das Alphaproteobakterium und viel DNA. Wirkt sofort und dauerhaft: Zellatmung liefert rund 30 statt 2 ATP pro Glukose, Biomasse ×1,5.', baseCost: 3e9, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 4, col: 1.5, parents: ['srp', 'dynein', 'spliceo'], gate: { type: 'alpha' } },
  // v0.45.0 (Punkt 200): 3e12 statt 1,5e12. Mit den billigeren Stoffwechsel-Upgrades kam der Eukaryot sonst schon an Tag 16 statt 22.
  // v0.47.0 (Punkt 210): 6e13 statt 1e13 (mit Fähigkeiten startet Stufe 2 mit mehr DNA; sonst Eukaryot Tag 14–20).
  // v0.46.0 (Punkt 201): 1e13. Ohne Generations-Hürde der Kernhülle bringt die längere Bakterienzeit mehr DNA mit (sonst Tag 18,6).
  { id: 'eukaryot', stage: 2, name: 'Eukaryot', title: 'Aktomyosin: Schritt zum Eukaryoten', info: 'Aktinfäden und Myosin-Motoren machen die Zelle formbar: Sie kann kriechen, Ausstülpungen bilden und Beute umfließen. Zusammen mit dem Mitochondrium ist das der Schritt zum Eukaryoten (biologisch etwa LECA, dem letzten gemeinsamen Vorfahren aller heutigen Eukaryoten). Danach beginnt jede Generation als Eukaryot, mit eigenem Stammbaum, Sauerstoff und neuen Gegnern.', baseCost: 6e13, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 5, col: 1.5, parents: ['mito'] },
  { id: 'altspleiss', stage: 2, name: 'Spleiß\u00ADvarianten', title: 'Alternatives Spleißen: mehr Proteine aus einem Gen', info: 'Werden die Exons eines Gens unterschiedlich zusammengesetzt, entstehen aus einem Gen mehrere Proteinvarianten. Je mehr Gene die Zelle besitzt, desto mehr Kombinationen gibt es: Proteine wachsen mit jeder gekauften Gen-Stufe der Stammbäume.', baseCost: 3e8, ratio: 1, max: 1, mult: 1, branch: 'wachstum', tier: 4, col: 0, parents: ['srp'], gate: { type: 'generation', level: 3, stage: 2 }, count: { per: 0.001, on: 'geneLv', to: 'protein' } },
  { id: 'bossmem', stage: 2, name: 'Epi\u00ADgenetik', title: 'Epigenetisches Gedächtnis (Boss-Erinnerung)', info: 'Chemische Markierungen an DNA und Histonen merken sich, welche Gene in einer harten Lage gebraucht wurden, und geben das an die Tochterzellen weiter. Jeder besiegte Boss hinterlässt so eine Spur: mehr Fremdgene aus allen Wellen.', baseCost: 5e8, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 4, col: 3, parents: ['dynein', 'spliceo'], gate: { type: 'generation', level: 4, stage: 2 }, count: { per: 0.002, on: 'bosses', to: 'fremdgen' } },
  { id: 'endogen', stage: 2, name: 'Gen\u00ADtransfer', title: 'Endosymbionten-Integration: Gene wandern in den Kern', info: 'Im Lauf der Evolution sind die meisten Gene des Mitochondriums in den Zellkern gewandert; die Zelle steuert ihr Organell so selbst. Jede Stufe Cristae liefert damit mehr ATP.', baseCost: 5e9, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 5, col: 3, parents: ['mito'], count: { per: 0.01, on: 'cristae', to: 'atp' } },
  { id: 'tor', stage: 2, name: 'TOR-Kinase', title: 'Wachstumsschalter', info: 'Die Kinase TOR (target of rapamycin) misst Nährstoffe und Energie. Ist genug da, schaltet sie die Zelle auf Aufbau: mehr Ribosomen, mehr Proteine und Lipide, weniger Abbau. Biomasse ×1,2 pro Stufe.', baseCost: 2e9, ratio: 3, max: 5, mult: 1.2, branch: 'wachstum', tier: 5, col: 0, parents: ['altspleiss'], gate: { type: 'generation', level: 4, stage: 2 } },

  // ---------- Stammbaum Stufe 3 (Eukaryot), Wurzel „Aktomyosin“ (Planung Tobi, 9.12.) ----------
  // Ebene 1
  { id: 'globine', stage: 3, name: 'Globine', title: 'Sauerstoffbindende Proteine', info: 'Schaltet die Struktur Globine frei, den zweiten Weg für Sauerstoff neben der Membran. Jede weitere Stufe: Sauerstoff der Globine ×1,3.', baseCost: 4 * G3, ratio: 3, max: 8, mult: 1.3, branch: 'wachstum', tier: 1, col: 0, parents: [] },
  { id: 'cox', stage: 3, name: 'Cytochrom-c-Oxidase', title: 'Komplex IV der Atmungskette', info: 'Das letzte Enzym der Atmungskette überträgt die Elektronen auf Sauerstoff. Eine dichtere Atmungskette nutzt ihn besser aus: Sauerstoff je veratmeter Glukose ×0,85 pro Stufe.', baseCost: 5 * G3, ratio: 3, max: 4, mult: 0.85, branch: 'stoffwechsel', tier: 1, col: 1, parents: [] },
  { id: 'myosin', stage: 3, name: 'Myosin II', title: 'Kontraktion', info: 'Myosin zieht an Aktinfäden: Die Jägerzellen packen kräftiger zu. Schaden ×1,25 pro Stufe.', baseCost: 3 * G3, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 1, col: 2, parents: [] },
  { id: 'telomer', stage: 3, name: 'Telomerase', title: 'Chromosomen-Enden', info: 'Lineare Chromosomen werden bei jeder Kopie an den Enden kürzer; die Telomerase verlängert sie wieder. DNA beim Generationswechsel ×1,3 pro Stufe.', baseCost: 4 * G3, ratio: 2.5, max: 6, mult: 1.3, branch: 'erbgut', tier: 1, col: 3, parents: [] },
  // Ebene 2
  { id: 'vatpase', stage: 3, name: 'V-ATPase', title: 'Protonenpumpe der Lysosomen', info: 'Pumpt Protonen in Bläschen und säuert sie an: Daraus werden Lysosomen. Schaltet die Struktur Lysosomen und die Ressource Hydrolasen frei. Jede weitere Stufe: Lysosomen ×1,2. Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 12 * G3, ratio: 3, max: 6, mult: 1.2, branch: 'stoffwechsel', tier: 2, col: 0.5, parents: ['globine', 'cox'], gate: { type: 'generation', level: 5, stage: 3 } },
  { id: 'spektrin', stage: 3, name: 'Spektrin', title: 'Membranskelett', info: 'Ein Netz aus Spektrin stützt die Membran von innen. Lebenspunkte der Jägerzellen ×1,25 pro Stufe.', baseCost: 8 * G3, ratio: 2.5, max: 50, mult: 1.25, branch: 'kampf', tier: 2, col: 2, parents: ['myosin'] },
  { id: 'nup', stage: 3, name: 'Kernporen', title: 'Nukleoporine', info: 'Große Proteinkomplexe in der Kernhülle regeln den Verkehr zwischen Kern und Zytoplasma. DNA-Bonus des Zellkerns ×1,15 pro Stufe.', baseCost: 10 * G3, ratio: 3, max: 5, mult: 1.15, branch: 'erbgut', tier: 2, col: 3, parents: ['telomer'] },
  // Ebene 3
  { id: 'm6p', stage: 3, name: 'M6P-Rezeptor', title: 'Adresse Lysosom', info: 'Im Golgi bekommen Hydrolasen eine Mannose-6-phosphat-Markierung; der Rezeptor schickt sie gezielt in die Lysosomen. Hydrolasen ×1,3 pro Stufe.', baseCost: 50 * G3, ratio: 3, max: 8, mult: 1.3, branch: 'wachstum', tier: 3, col: 0, parents: ['vatpase'] },
  { id: 'tomtim', stage: 3, name: 'TOM/TIM-Komplex', title: 'Proteinimport ins Mitochondrium', info: 'Fast alle Proteine des Mitochondriums sind im Zellkern codiert. Sie werden im Zytoplasma gebildet und durch die Komplexe TOM (äußere Membran) und TIM (innere Membran) importiert. Mehr Import heißt mehr Atmungsketten: Kapazität der Zellatmung ×1,2 pro Stufe.', baseCost: 60 * G3, ratio: 3, max: 6, mult: 1.2, branch: 'stoffwechsel', tier: 3, col: 1, parents: ['vatpase'] },
  { id: 'arp23', stage: 3, name: 'Arp2/3-Komplex', title: 'Phagozytose', info: 'Arp2/3 verzweigt Aktinfäden zu einem dichten Netz, das die Membran nach vorn schiebt: Die Zelle umfließt Beute und verschlingt sie. Schaltet das Kampf-Upgrade Phagozytose frei. Kreuzung aus Stoffwechsel und Kampf.', baseCost: 80 * G3, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 3, col: 2, parents: ['vatpase', 'spektrin'], gate: { type: 'generation', level: 8, stage: 3 } },
  { id: 'kohesin', stage: 3, name: 'Kohesin', title: 'Schwesterchromatiden', info: 'Ringförmige Proteinkomplexe halten die kopierten Chromosomen zusammen, bis sie sauber getrennt werden. Genom-Bonus ×1,1 pro Stufe.', baseCost: 60 * G3, ratio: 3, max: 5, mult: 1.1, branch: 'erbgut', tier: 3, col: 3, parents: ['nup'] },
  // Ebene 4
  { id: 'rnai', stage: 3, name: 'RNA-Interferenz', title: 'Virenabwehr', info: 'Doppelsträngige RNA von Viren wird zerschnitten (Dicer), die Stücke führen einen Komplex zu passender Virus-RNA (RISC). Schaden durch Viren ×0,85 pro Stufe.', baseCost: 800 * G3, ratio: 3, max: 6, mult: 0.85, branch: 'kampf', tier: 4, col: 2, parents: ['arp23'] },
  { id: 'genomdup', stage: 3, name: 'Genomduplikation', title: 'Ganzes Genom verdoppelt', info: 'Manchmal verdoppelt sich das ganze Genom; die Kopien entwickeln neue Aufgaben. Schaltet den Pfad „Spezial“ aller Strukturen frei (eukaryotische Inhalte). Kreuzung aus Stoffwechsel und Erbgut.', baseCost: 1500 * G3, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 4, col: 3, parents: ['kohesin', 'tomtim'], gate: { type: 'generation', level: 15, stage: 3 } },
  // Ebene 5
  { id: 'fas', stage: 3, name: 'Fettsäure-Synthase', title: 'Glattes ER', info: 'Ein großer Enzymkomplex baut Fettsäuren aus Acetyl-CoA. Schaltet die Struktur Glattes ER frei: eigene Lipid-Synthese. Jede weitere Stufe: Lipide des glatten ER ×1,25. Kreuzung aus Wachstum und Stoffwechsel.', baseCost: 300 * G3, ratio: 3, max: 8, mult: 1.25, branch: 'wachstum', tier: 5, col: 0.5, parents: ['m6p', 'tomtim'], gate: { type: 'generation', level: 10, stage: 3 } },
  { id: 'mitoteil', stage: 3, name: 'Mitochondriale Teilung', title: 'Dynamin-Ringe', info: 'Mitochondrien teilen sich wie Bakterien, mit einem Ring aus Dynamin-Proteinen. Ein wachsendes Netz aus Mitochondrien veratmet mehr: Kapazität der Zellatmung ×1,5 pro Stufe.', baseCost: 300 * G3, ratio: 3, max: 6, mult: 1.5, branch: 'stoffwechsel', tier: 5, col: 1.5, parents: ['tomtim', 'rnai'] },
  // Ebene 6
  { id: 'p450', stage: 3, name: 'Cytochrom P450', title: 'Entgiftung', info: 'Häm-Enzyme im glatten ER oxidieren Giftstoffe, damit die Zelle sie loswird. Die Zelle wagt sich in nährstoffreiche, aber giftige Lebensräume: erreichbarer Zucker ×2, dafür beginnt die Giftlast. Jede weitere Stufe: Entgiftung ×1,3.', baseCost: 600 * G3, ratio: 3, max: 8, mult: 1.3, branch: 'stoffwechsel', tier: 6, col: 1, parents: ['fas', 'mitoteil'], gate: { type: 'generation', level: 15, stage: 3 } },
  // Zählende Boni der Stufe Eukaryot (Feedback 188, eigene Vorschläge)
  { id: 'eve', stage: 3, name: 'Virus-Elemente', title: 'Endogene Virus-Elemente: Gedächtnis im Genom', info: 'Bruchstücke besiegter Viren bleiben im Genom liegen. Die Zelle bildet daraus kleine RNAs (piRNAs), die passende Viren beim nächsten Mal erkennen, wie in Stechmücken beobachtet. Jede besiegte Virus-Welle macht die Jägerzellen stärker.', baseCost: 500 * G3, ratio: 1, max: 1, mult: 1, branch: 'kampf', tier: 5, col: 3, parents: ['rnai'], gate: { type: 'generation', level: 10, stage: 3 }, count: { per: 0.001, on: 'viruses', to: 'kampf' } },
  { id: 'metabolon', stage: 3, name: 'Metabolon', title: 'Enzyme im Verbund', info: 'Enzyme aufeinanderfolgender Schritte lagern sich zu Komplexen zusammen und reichen ihre Zwischenprodukte direkt weiter. Die Zelle lernt aus jedem fertigen Labor-Auftrag: Enzyme wachsen mit jedem Auftrag.', baseCost: 400 * G3, ratio: 1, max: 1, mult: 1, branch: 'stoffwechsel', tier: 6, col: 3, parents: ['mitoteil'], gate: { type: 'generation', level: 12, stage: 3 }, count: { per: 0.0001, on: 'orders', to: 'enzym' } },
  { id: 'cdk', stage: 3, name: 'Cycline/CDK', title: 'Zellzyklus', info: 'Cycline und Cyclin-abhängige Kinasen (CDK) geben die Takte des Zellzyklus vor: Wachstum, Verdopplung der DNA, Teilung. Ein straffer Zyklus teilt die Zelle öfter: Biomasse ×1,3 pro Stufe.', baseCost: 300 * G3, ratio: 3, max: 5, mult: 1.3, branch: 'wachstum', tier: 6, col: 0, parents: ['fas'], gate: { type: 'generation', level: 12, stage: 3 } },
  // Spitze
  { id: 'zellverbund', stage: 3, name: 'Zellverbund', title: 'Nächste Stufe', info: 'Einzelne Zellen tun sich zusammen, teilen sich die Arbeit und senden Signalstoffe, wie die sozialen Amöben. Braucht einen Sieg über das Mimivirus. Kommt später.', baseCost: 1e6 * G3, ratio: 1, max: 1, mult: 1, branch: 'erbgut', tier: 7, col: 1.5, parents: ['p450', 'genomdup'], gate: { type: 'mimi' }, soon: true },
];
export const GENE = Object.fromEntries(GENES.map((g) => [g.id, g])) as Record<GeneId, GeneDef>;
/** Gene eines Stammbaums */
export const genesOf = (stage: Stage) => GENES.filter((g) => (g.stage ?? 1) === stage);

/** Investitionen in die DNA-Ausbeute (gelten für die laufende Generation) */
export const DNA_BOOST = {
  polymerase: {
    name: 'DNA-Polymerase',
    info: 'Das Enzym, das die DNA kopiert. Jede Stufe macht die Replikation schneller und genauer: mehr DNA beim Generationswechsel.',
    res: 'protein' as const,
    baseCost: 150,
    ratio: 4,
    /** Feedback 171: +x je Stufe (linear statt ×1,1 je Stufe) */
    add: 0.1,
  },
  replikation: {
    name: 'Replikation vorbereiten',
    info: 'Die Zelle legt einen Vorrat an Nukleotiden (dNTPs) für die Kopie des Chromosoms an. Jede Stufe bringt mehr DNA beim Generationswechsel.',
    res: 'nukleotid' as const,
    baseCost: 25,
    ratio: 4,
    add: 0.1,
  },
};

/**
 * Kostenkurven werden mit jeder Generation steiler (v0.22.0, Feedback 115). v0.37.0 geprüft (Feedback 170): steiler
 * (Strukturen oder nur Upgrades) verlängert die Sparphasen kaum, bremst aber den Fortschritt stark; darum unverändert.
 */
export const TEMPO = { step: 0.03, max: 1.2 };

/**
 * Feedback 171: DNA über dem Rekord dämpfen (bis ×free voll, darüber hoch exp).
 * Punkt 195 (v0.43.0): `first` = Rekord, solange noch kein Wechsel stattfand (Generation 1). Ohne ihn wuchs die
 * DNA der ersten Generation ungedämpft weiter; im Tobi-Profil (1 h aktiv am Tag) dauerte sie 4 Tage, und ihr hoher
 * Rekord zog alle weiteren Generationen auf 2 Tage. Mit 100 dämpft sie ab 200 DNA (Tobi-Profil: nach gut einem Tag).
 */
export const DNA_DAMP = { free: 2, exp: 0.3, first: 100 };
export type DnaBoostId = keyof typeof DNA_BOOST;

export const PRESTIGE = {
  minBiomass: 3e6, // 3 µg
  /** Genom-Bonus = 1 + genomeFactor × kbp^genomeExp */
  genomeFactor: 0.25,
  genomeExp: 0.3,
  /** DNA-Basis = dnaBase × (max. Biomasse / minBiomass)^dnaExp */
  dnaBase: 2,
  dnaExp: 1 / 3,
  /** Punkt 195 (v0.43.0, Tobi 15.12.): 12 h statt 8 h, damit eine Nacht durchläuft */
  offlineBaseHours: 12,
  offlinePerSpo0A: 4,
};

/**
 * Replikationszyklen (Punkt 194, v0.42.0): Bei jeder Teilung kopiert die Zelle ihr Genom. Ein Zyklus ist
 * abgeschlossen, wenn alle drei Bedingungen erfüllt sind (Höchststand der Biomasse, Zeit seit dem vorigen Zyklus,
 * Nukleotide; diese werden verbraucht). Jeder Zyklus bringt `dnaPer` auf die DNA beim Wechsel (addiert) und
 * ersetzt den früheren Faktor „Besiegte Wellen“ (+9 % je Welle).
 * Zyklus n (ab 0): Biomasse `bio × 2ⁿ` (× Maßstab der Stufe), Zeit `time × timeRatio ⁿ` s, Nukleotide
 * `nucPerBio ×` Biomasse-Schwelle (die Genomkopie wächst mit der Zelle), erst ab Zyklus `nucFrom + 1`.
 * Die Nukleotid-Produktion folgt in allen Stufen grob der Biomasse (Simulation: 4–500 % der Höchst-Biomasse
 * je Generation), darum dieser Bezug statt einer festen Kurve.
 * Punkt 195 (v0.43.0, Tobi 15.12.): Zyklen langsamer und teurer, sie geben den Takt längerer Generationen vor.
 * Erster Zyklus nach 10 min (vorher 3 min), Wartezeit stufenlos +32 % je Zyklus (vorher +10 %): Bei reiner
 * Zeitbremse Zyklus 8 nach 4,3 h, 10 nach 7,8 h, 12 nach 14,1 h, 14 erst nach 24,9 h, also nach 24 h höchstens
 * DNA ×2,95 (Tobis Ziel „nach 24 h im besten Fall ×3“). Nukleotide 1 % statt 0,5 % der Biomasse-Schwelle.
 * `dnaPer` bleibt; die Zeiten sind die Stellschraube.
 */
export const CYCLE = {
  dnaPer: 0.15,
  bio: 1e4,
  time: 600,
  timeRatio: 1.32,
  /**
   * Feedback 196 (v0.44.0, Tobi 15.12.): Ab Zyklus 17 wächst die Wartezeit nur noch um 10 % (Zyklus 17 = Zyklus 16 × 1,1).
   * Mit +32 % wurde es bei mehrtägigen Generationen zu zäh (Zyklus 17 nach 14 h, 20 nach über einem Tag). Bei reiner
   * Zeitbremse: Zyklus 16 nach 43,7 h, 17 nach 2 d 7 h, 20 nach 4 d 2 h, 24 nach 7 d 10 h; bis 24 h unverändert.
   */
  slowFrom: 17,
  timeRatioLate: 1.1,
  nucPerBio: 0.01,
  nucFrom: 3,
};

/**
 * Stufe 2 fühlt sich wie ein frischer Start an: Alle Gene der Bakterienzeit wirken weiter, darum sind
 * alle Preise (und die Schwelle für den Generationswechsel) um feste Faktoren höher (per Simulation eingestellt).
 */
export const STAGE2 = {
  // v0.37.0: Genom und DNA wachsen langsamer (Feedback 171), darum viel kleinere Faktoren als bis v0.36 (70)
  /**
   * `meta`: zusätzlicher Faktor nur für die Stoffwechsel-Upgrades (Feedback 185). Die Produktion profitiert zu
   * Beginn der Stufe von allen Genen der Bakterienzeit; ohne ihn waren in der ersten Proto-Generation fast alle
   * Stoffwechsel-Stufen kaufbar. Ein höherer Maßstab für alle Enzym-/Proteinpreise hätte auch den Kampf gebremst.
   * `upProt` (v0.45.0, Punkt 200): Faktor für Proteinpreise der Upgrades (außer Ertrag) nach groEL. Seit diese
   * Upgrades fest in Proteinen kosten, fehlt der Umweg über die viel größere Enzymproduktion von Stufe 2/3
   * (Proteine wachsen dort nur ~1/1000 so schnell). 0,01 hält den Ausbau etwa auf dem Stand von v0.44.
   */
  scale: { bio: 3, prot: 2, enz: 2, meta: 3e4, upProt: 0.01 },
  /**
   * DNA beim Generationswechsel: Eukaryoten haben ein größeres Genom (sichtbarer Faktor in der Aufschlüsselung).
   * v0.37.0: ×3 statt ×700, damit die Gene nicht gratis werden und der Stufenwechsel keinen DNA-Sprung macht (Feedback 171).
   */
  dna: 3,
};
/** Stufe 3 (Eukaryot): eigener Preis-Maßstab und DNA-Faktor (per Simulation eingestellt) */
export const STAGE3 = {
  // v0.37.0: kleinere Faktoren als bis v0.36 (Preise 3000, DNA ×30.000), passend zur gedämpften DNA (Feedback 171)
  // meta 1: jeder höhere Faktor bremste Stufe 3 deutlich (Cristae sind dort der wichtigste ATP-Hebel), Feedback 185
  // upProt 0,01: wie Stufe 2 (Punkt 200, v0.45.0)
  scale: { bio: 35, prot: 40, enz: 40, meta: 1, upProt: 0.01 },
  dna: 10,
  /**
   * ATP-Bedarf aller Verbraucher: Eine eukaryotische Zelle ist viel größer und hält viel mehr Proteine und Membranen
   * in Betrieb (Energie je Gen weit über der eines Bakteriums). Darum reicht Gärung allein nicht mehr: Ohne genug
   * Sauerstoff für das Mitochondrium fehlt ATP.
   */
  atp: 6,
};

/** Sichtbarkeit von Tabs/Systemen nach maximaler Biomasse im Run (Kampf: nach Amylase) */
export const UNLOCK = {
  generation: 3e5,
};

/** Tippen auf die Zelle = Nahrung aufnehmen */
export const TAP = {
  base: 1, // pg pro Tipp (× Genom-Multiplikator)
  rateSeconds: 1, // später: ein Tipp = so viele Sekunden Produktion
};

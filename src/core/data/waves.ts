// Gegner, Bosse und das Wellen-Modell
import { FREMD } from './combat';
import { HABITATS, type FoeHint } from './reach';
import type { Stage } from './structures';

const ENEMY_NAMES = [
  'Kokken-Kolonie',
  'Stäbchen-Schwarm',
  'Spirillen',
  'Vibrionen',
];
// Reihenfolge seit v0.47.0 (Punkt 210), in v0.48.0 ohne Gegnertypen beibehalten (Punkt 211)
const BOSSES: Record<number, string> = {
  5: 'Bdellovibrio (Räuberbakterium)',
  10: 'Bacillus-Kolonie',
  15: 'Myxobakterien-Schwarm',
  20: 'Pseudomonas',
  25: 'Streptomyces (Antibiotika)',
  30: 'Staphylokokken-Haufen',
  35: 'Biofilm-Konsortium',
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
  size?: number;
  /** Kurzer Infotext zum Gegner (Punkt 274e: Bosse, die sich aufnehmen lassen) */
  info?: string;
  /** Wehrt sich mit Giften (Punkt 283): Globine senken den Schaden, wie bei Art `gift` */
  toxic?: boolean;
  /** Zäh (Punkt 302): Profil mit mehr Lebenspunkten als üblich; dagegen wirkt die Myeloperoxidase */
  tough?: boolean;
}
export type EnemyKind = 'virus' | 'bakterium' | 'myko' | 'protist' | 'cyano'
  // Stufe 4 (Zellverbund)
  | 'schwarm' | 'pilz' | 'wurm' | 'gift' | 'amoebe';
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
  /**
   * Faktor auf LP und Schaden gegenüber einer normalen Boss-Welle 40 samt Rampe (Stärke etwa 12× Welle 39).
   * v0.49.0 (Punkt 212): Die Rampe der Wellen 31–40 trägt jetzt den größten Teil, darum hier 0,4 statt 8.
   * v0.50.0 (Punkt 213): 0,6 zur flacheren Rampe (`WAVE.rampStep` 0,3), damit der Sprung von Welle 39 auf Asgard
   * gleich bleibt (×11,8); Asgard fällt so früher, solange die Kampfkraft je Generation noch stark wächst.
   */
  strength: 0.6,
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
 * Stufe 3 (Eukaryot): Gegner mit klarem Profil (Planung Tobi, 9.12.). Stärke (Wurzel aus LP × Schaden) bleibt
 * gleich, die Verteilung ändert sich: Viren haben wenig LP und viel Schaden (Verteidigung lohnt), Mykobakterien
 * eine Wachshülle mit sehr vielen LP und wenig Schaden (Angriff lohnt).
 */
export const ENEMY3: { name: string; kind: EnemyKind; hp: number; dps: number; size: number; toxic?: boolean }[] = [
  { name: 'Viren-Schwarm', kind: 'virus', hp: 0.35, dps: 2.8, size: 1 },
  { name: 'Pseudomonaden', kind: 'bakterium', hp: 0.8, dps: 1.3, size: 1, toxic: true },
  { name: 'Mykobakterien', kind: 'myko', hp: 3.2, dps: 0.3, size: 2 },
  { name: 'Legionellen', kind: 'bakterium', hp: 1, dps: 1, size: 2, toxic: true },
];
// Punkt 274e: Welle 15 und 35 sind mögliche Endosymbionten (früher Legionellen-Biofilm und Mycobacterium-Kapsel)
const BOSSES3: Record<number, { name: string; kind: EnemyKind; info?: string }> = {
  5: { name: 'Marseillevirus', kind: 'virus' },
  10: { name: 'Mykobakterien-Kolonie', kind: 'myko' },
  15: { name: 'Cyanobakterien-Matte', kind: 'cyano', info: 'Dicht verfilzte Fäden aus Cyanobakterien, durch Schleim geschützt. Sie leben von Licht und haben einst die Luft mit Sauerstoff angereichert. Nach dem Sieg lässt sich eines von ihnen aufnehmen.' },
  25: { name: 'Pandoravirus', kind: 'virus' },
  30: { name: 'Naegleria (Räuber-Amöbe)', kind: 'protist' },
  35: { name: 'Stickstoff-Fixierer (UCYN-A)', kind: 'cyano', info: 'Winzige Cyanobakterien, die Stickstoff aus der Luft binden. UCYN-A kann keine Fotosynthese mehr und lebt eng mit einer Alge zusammen. Nach dem Sieg lässt es sich aufnehmen.' },
};
/** Profil der Bosse je Gegnertyp (gemildert gegenüber den normalen Wellen) */
const BOSS_PROFILE: Record<EnemyKind, { hp: number; dps: number }> = {
  virus: { hp: 0.5, dps: 2 },
  bakterium: { hp: 1, dps: 1 },
  myko: { hp: 2.5, dps: 0.4 },
  protist: { hp: 1.3, dps: 0.8 },
  cyano: { hp: 1.7, dps: 0.6 }, // Schleimhülle und Zusammenhalt: zäh, aber wenig Schaden
  schwarm: { hp: 0.7, dps: 1.45 },
  pilz: { hp: 2.2, dps: 0.45 },
  wurm: { hp: 0.6, dps: 1.7 },
  gift: { hp: 1.4, dps: 0.9 },
  amoebe: { hp: 1, dps: 1 },
};
/** Boss in der Mitte der Stufe Eukaryot: ein Wimpertierchen, selbst ein Fresszellen-Jäger */
export const WIMPER = {
  wave: 20,
  name: 'Wimpertierchen',
  strength: 1.5, // v0.72.0: 3,2 → 1,5, die steile Kurve davor macht es schon viel stärker
  info: 'Ein großer Einzeller (Ciliat) wie Paramecium oder Tetrahymena: Tausende Wimpern treiben Beute in seinen Zellmund, wo es sie per Phagozytose verschlingt. Manche Arten tragen Grünalgen (Chlorella) in sich, die sich nach dem Sieg aufnehmen lassen. Ein Duell auf Augenhöhe.',
};
/** Finale der Stufe Eukaryot: das Mimivirus, ein Riesenvirus, das Amöben befällt */
export const MIMI = {
  wave: 40,
  name: 'Mimivirus',
  strength: 60, // v0.72.0: 32 → 60, fällt etwa, wenn csaA bezahlbar wird
  info: 'Ein Riesenvirus, größer als manche Bakterien und mit über 1.000 Genen. Es täuscht seine Wirte: Amöben halten es für Beute, verschlingen es per Phagozytose und holen es sich so selbst in die Zelle.',
};
/**
 * Stufe 3: Gegner so stark wie Welle n + offset der Stufe 1, Einstieg wie in Stufe 2.
 * v0.66.0 (Punkt 274f): 26 → 60, introWaves 6 → 3. Ein frischer Eukaryot bringt alle Kampf-Gene mit und schaffte in
 * Stufe 2 Welle 55–60 (= Stufe-1-Welle 73–78); mit 26 fielen die ersten 34 Wellen in zwei Minuten.
 * v0.77.0 (Punkt 295): steep 3 → 2,4, weil alte Kampf-Gene nur noch halb zählen (OLD_COMBAT).
 * v0.78.0 (Punkt 302): 2,4 → 2, weil das Labor langsamer wächst und seine Boni später kommen.
 */
export const STAGE3_WAVE = { offset: 60, introWaves: 3, steepFrom: 5, steepTo: 20, steep: 2, gateMax: 10 };
/**
 * v0.77.0 (Punkte 294/295): Ab Stufe 3 zählen die Schaden- und LP-Gene früherer Stammbäume im Kampf nur halb (Exponent;
 * zwei Stufen wirken wie eine). Sie sind dann billig und multiplizieren sich, sonst hinge der Kampf fast nur an ihnen.
 */
export const OLD_COMBAT = { from: 3, pow: 0.5 };
/** Zusätzliche Wellenstufen im steilen Abschnitt der Stufe 3 */
function stage3Steep(n: number): number {
  const w = STAGE3_WAVE;
  return w.steep * Math.max(0, Math.min(n, w.steepTo) - w.steepFrom);
}
/** Welle der Stufe 1, die Welle n der Stufe 3 entspricht */
export function stage3Base(n: number): number {
  const w = STAGE3_WAVE;
  return n + w.offset * Math.min(1, (n - 1) / w.introWaves) + stage3Steep(n);
}

// ---------- Stufe 4 (Zellverbund, v0.71.0) ----------
/** Zwischenboss des Zellverbunds */
export const MYXO = {
  wave: 20,
  name: 'Myxococcus-Fruchtkörper',
  strength: 2,
  info: 'Hunderttausend Räuberbakterien der Art Myxococcus xanthus haben sich zusammengezogen und einen eigenen Fruchtkörper gebaut. Sie lösen ihre Beute gemeinsam mit Enzymen auf. Bakterien haben den Trick mit dem Verbund ganz unabhängig von den Amöben erfunden.',
};
/** Finale des Zellverbunds: der kannibalische Verwandte */
export const CAVEATUM = {
  wave: 40,
  name: 'Dictyostelium caveatum',
  strength: 30,
  info: 'Ein naher Verwandter, der andere Amöben frisst. Er folgt demselben Lockstoff cAMP, mischt sich unter den fremden Verbund und knabbert ihn von innen auf. Wenige seiner Zellen genügen, um einen ganzen Verbund zu verzehren.',
};
export interface Foe4 { name: string; kind: EnemyKind; hp: number; dps: number; size: number; info: string }
/** Vier Gegnertypen, jeder kommt mit einem Lebensraum (`foe` in HABITATS); Stärke (Wurzel aus LP × Schaden) etwa gleich */
export const ENEMY4: Record<FoeHint, Foe4> = {
  myxo: { name: 'Myxobakterien-Schwarm', kind: 'schwarm', hp: 0.5, dps: 2, size: 1, info: 'Räuberische Bakterien, die in Rudeln über den Boden gleiten. Sie umzingeln ihre Beute und lösen sie gemeinsam mit Enzymen auf.' },
  hyphen: { name: 'Pilzhyphen', kind: 'pilz', hp: 3.4, dps: 0.3, size: 3, info: 'Feine Pilzfäden wachsen langsam durch Laub und Boden und umspinnen, was im Weg liegt. Ihre Wand aus Chitin ist sehr widerstandsfähig.' },
  nematode: { name: 'Fadenwürmer', kind: 'wurm', hp: 0.4, dps: 2.5, size: 3, info: 'Kaum einen Millimeter lang, aber riesig gegen eine Amöbe. Viele Bodenwürmer fressen Bakterien und saugen dabei auch Amöben ein.' },
  pseudomonas: { name: 'Pseudomonas-Biofilm', kind: 'gift', hp: 1.6, dps: 0.9, size: 2, info: 'Bakterien in einer gemeinsamen Schleimschicht. Farbstoffe wie Pyocyanin erzeugen Sauerstoffradikale und vergiften die Fresszellen. Katalase und SOD machen diese Radikale unschädlich.' },
};
/** Reihenfolge der Plätze; was noch gesperrt ist, wird durch einen freigeschalteten Typ ersetzt */
const SLOTS4: FoeHint[] = ['myxo', 'hyphen', 'nematode', 'pseudomonas'];
/** Gegnertypen, die bis zum Lebensraum `hab` (Nummer in HABITATS) vorkommen */
export const foesAt = (hab: number): FoeHint[] => SLOTS4.filter((f) => HABITATS.findIndex((h) => h.foe === f) <= hab);
export function foe4(n: number, hab: number): Foe4 {
  const open = foesAt(hab);
  const slot = SLOTS4[(n - 1) % SLOTS4.length];
  return ENEMY4[open.includes(slot) ? slot : open[(n - 1) % open.length]];
}
const BOSSES4: Record<number, { name: string; kind: EnemyKind; info: string }> = {
  5: { name: 'Bdellovibrio-Rudel', kind: 'schwarm', info: 'Winzige Räuber, die in andere Bakterien eindringen, sie von innen auffressen und sich dort vermehren. Sie jagen dieselbe Beute wie deine Amöben.' },
  10: { name: 'Wimpertierchen-Schwarm', kind: 'protist', info: 'Ein einzelnes Wimpertierchen kennst du schon. Im Wasserfilm des Bodens weiden viele zugleich und strudeln alles in ihren Zellmund, was klein genug ist.' },
  15: { name: 'Vampirella', kind: 'amoebe', info: 'Eine leuchtend orangerote Amöbe. Sie löst ein rundes Loch in die Zellwand von Algen und Pilzen und saugt den Inhalt aus.' },
  25: { name: 'Physarum (Schleimpilz)', kind: 'amoebe', info: 'Der gelbe Rivale: eine einzige Riesenzelle mit unzähligen Kernen, die ohne Gehirn den kürzesten Weg zum Futter findet. Sie überwächst alles, was sie verdauen kann.' },
  30: { name: 'Arthrobotrys (Fangpilz)', kind: 'pilz', info: 'Ein Pilz, der aus seinen Fäden Schlingen und klebrige Netze baut. Damit fängt er Fadenwürmer, durchwächst und verdaut sie.' },
  35: { name: 'Betrüger-Verbund', kind: 'amoebe', info: 'Manche Stämme von Dictyostelium drücken sich vor der Arbeit: Sie werden fast nur Sporen und überlassen anderen das Sterben im Stiel. Gegen sie hilft, Verwandte zu erkennen.' },
};
/**
 * Stufe 4: Gegner so stark wie Welle n + offset der Stufe 1, damit der Kampf dort beginnt, wo er beim Eukaryoten
 * aufhört. Der Einstieg ist länger als in Stufe 3, weil die Schutzzellen erst eine Weile gezogen werden müssen.
 * `step`: Danach steigt die Stärke je Welle auf das 2,4-Fache statt ×1,56, weil die Schutzzellen mit jeder Generation
 * um mehrere Zehnerpotenzen stärker werden. So liegt Dictyostelium caveatum etwa zwölf Generationen nach dem Eintritt.
 */
export const STAGE4_WAVE = { offset: 76, introWaves: 14, step: 2 }; // v0.77.0: offset 97 → 76 (Punkt 295, OLD_COMBAT)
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
export const STAGE2_WAVE = { offset: 18, introWaves: 2 }; // v0.53.0 (Punkt 219): introWaves 5 → 2, die ersten Wellen der Stufe werden schneller zäh

/**
 * Wellen-Modell (Feedback 106, 108): Lebenspunkte und Schaden wachsen je Welle mit `hp` bzw. `dps`.
 * Die letzten Wellen vor dem Endboss werden zusätzlich zäher (`ramp` je Welle ab `rampFrom`), der Endboss
 * selbst liegt dann nur noch etwa 10–100-mal über der Welle davor (`ASGARD.strength`, `ALPHA.strength`).
 * Normale Bosse alle 5 Wellen: Lebenspunkte ×6,2 (v0.37.0, etwa ×10 gegenüber der Welle davor), Schaden ×1,6.
 */
export const WAVE = {
  hp: 1.62,
  dps: 1.5,
  /**
   * Stufe 1 (v0.49.0, Punkt 212): ab Welle rampFrom+1 sanft ansteigend zäher, statt ab Welle 36 sprunghaft:
   * Welle k bekommt zusätzlich ×(1 + rampStep·(k − rampFrom)) auf LP und Schaden (kumuliert bis Asgard).
   * v0.50.0 (Punkt 213): 0,3 statt 0,5. Im Ziel-Profil (6 × 10 min) wächst die Kampfkraft am Ende der Bakterienzeit
   * nur noch etwa ×2–3 je Generation; mit 0,5 blieb die höchste Welle dort drei Generationen bei 39 stehen.
   */
  rampFrom: 30,
  rampStep: 0.3,
  /** Stufe 2 und 3: die 5 Wellen vor dem Endboss je ×ramp zusätzlich */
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
function waveCore(m: number, boss: boolean, rampWaves: number, am: number, r = Math.pow(WAVE.ramp, Math.max(0, rampWaves))) {
  return {
    hp: 30 * Math.pow(WAVE.hp, m - 1) * (boss ? WAVE.bossHp : 1) * r * am,
    dps: 1.5 * Math.pow(WAVE.dps, m - 1) * (boss ? WAVE.bossDps : 1) * r * am,
  };
}

/** Zusatzfaktor der Stufe 1 ab Welle rampFrom+1 (Punkt 212): Π (1 + rampStep·j), j = 1 … n − rampFrom */
export function ramp1(n: number): number {
  let r = 1;
  for (let j = 1; j <= n - WAVE.rampFrom; j++) r *= 1 + WAVE.rampStep * j;
  return r;
}

/** `hab`: Lebensraum (Nummer in HABITATS), nur in Stufe 4 wichtig: Er bestimmt, welche Gegnertypen vorkommen */
export function wave(n: number, stage: Stage = 1, hab = 0): WaveDef {
  if (stage === 4) {
    const boss = n % 5 === 0;
    const final = n === CAVEATUM.wave, mid = n === MYXO.wave;
    const m = 1 + (n - 1) * STAGE4_WAVE.step + STAGE4_WAVE.offset * Math.min(1, (n - 1) / STAGE4_WAVE.introWaves);
    const am = (final ? CAVEATUM.strength : mid ? MYXO.strength : 1) * introOf(n);
    const e = foe4(n, hab);
    const b = !boss ? null
      : final ? { name: CAVEATUM.name, kind: 'amoebe' as const, info: CAVEATUM.info }
      : mid ? { name: MYXO.name, kind: 'schwarm' as const, info: MYXO.info }
      : BOSSES4[n] ?? { name: `Rivalen-Verbund ${n}`, kind: 'amoebe' as const, info: undefined };
    const kind = b ? b.kind : e.kind;
    const prof = b ? BOSS_PROFILE[b.kind] : e;
    const core = waveCore(m, boss, 0, am);
    return {
      n,
      name: b ? b.name : e.name,
      boss,
      hp: core.hp * prof.hp,
      dps: core.dps * prof.dps,
      loot: 3 * Math.pow(m, 1.5) * (boss ? 3 : 1) * (final ? 20 : 1),
      genes: waveGenes(n, boss, final),
      kind,
      size: boss ? 3 : e.size,
      tough: prof.hp > 1,
      info: b ? b.info : e.info,
    };
  }
  if (stage === 3) {
    const boss = n % 5 === 0;
    const mimi = n === MIMI.wave;
    const wim = n === WIMPER.wave;
    const m = stage3Base(n);
    const am = (mimi ? MIMI.strength : wim ? WIMPER.strength : 1) * introOf(n);
    const e = ENEMY3[(n - 1) % ENEMY3.length];
    const b: { name: string; kind: EnemyKind; info?: string } | null = mimi ? { name: MIMI.name, kind: 'virus' as const } : wim ? { name: WIMPER.name, kind: 'protist' as const } : BOSSES3[n] ?? (boss ? { name: `Rivalen-Amöben ${n}`, kind: 'protist' as const } : null);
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
      genes: waveGenes(n + stage3Steep(n), boss, mimi), // v0.72.0: stärkere Gegner tragen entsprechend mehr Fremdgene
      kind,
      size: boss ? 3 : e.size,
      tough: prof.hp > 1,
      info: b?.info,
      toxic: !boss && !!e.toxic,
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
  const name = asgard ? ASGARD.name : BOSSES[n] ?? (boss ? `Rivalen-Kolonie ${n}` : ENEMY_NAMES[(n - 1) % ENEMY_NAMES.length]);
  const am = (asgard ? ASGARD.strength : 1) * introOf(n); // gleich auf LP und Schaden verteilt
  return {
    n,
    name,
    boss,
    ...waveCore(n, boss, 0, am, ramp1(n)),
    // Polynomial statt exponentiell, damit sich der Kampf nicht selbst hochschaukelt
    loot: 3 * Math.pow(n, 1.5) * (boss ? 3 : 1) * (asgard ? 20 : 1),
    genes: waveGenes(n, boss, asgard),
  };
}

// DNA, Generationswechsel, Gene, Evolution, Chronik
import { markStage } from '../timeline';
import { countBonus, countParts, fmtShare } from '../counts';
import { cycleDnaMult, cycleDnaStep } from '../cycles';
import { DNA_BOOST, GENE, GENE_SCALE, PRESTIGE, PROD, STAGE2, STAGE3, STAGE4, PARTS, SYMB_DNA, WAVE_DNA, genesOf, type BranchId, type DnaBoostId, type GeneId, type Stage } from '../data';
import { D, fmt as fmtNum, fmtArea, fmtMass, type Num } from '../num';
import { CHRONICLE_MAX, newRun, noteEvent, type ChronEntry, type GameState } from '../state';
import { symbiontDnaMult, symbiontLevels, takeAllSymbionts } from '../symbionts';
import { synthMult } from '../synth';
import { genomeDnaMult, genomeSection, hasMilestone } from '../genome';
import { geneMult, scaleOf, sporeSeed, stageOf, structMult } from '../tick';
import { gateMissing } from './gates';
import { emit } from './log';
import { quote, type Quote } from './quotes';
import { rememberKnown } from './structures';

// ---------- Generationswechsel ----------

export interface DnaFactor {
  id: string;
  label: string;
  /** Basis: absoluter Wert; sonst Multiplikator */
  value: number;
  detail: string;
}

/** „12 × +11–22 %“ (Punkt 263: jeder Zyklus bringt 1 % mehr als der vorige); kurz, damit es auf dem Handy in die Zeile passt */
function cycleDetail(n: number): string {
  const p = (k: number) => Math.round(cycleDnaStep(k) * 100);
  return n <= 0 ? 'noch keiner' : n === 1 ? `1 × +${p(0)} %` : `${n} × +${p(0)}–${p(n - 1)} %`;
}

/** DNA-Faktor der Wellen (Punkt 266): jede erreichte Welle dieses Laufs, addiert */
export function waveDnaMult(s: GameState): number {
  return 1 + WAVE_DNA.per * s.run.highestWave;
}

/** Aufschlüsselung der DNA-Ausbeute: Basis aus der Biomasse × Faktoren. */
export function dnaBreakdown(s: GameState, maxBio?: Num): { total: number; raw: number; /** alle Faktoren außer der Biomasse */ mult: number; factors: DnaFactor[]; below: boolean; preview: number; previewRaw: number } {
  const r = s.run;
  const mb = maxBio ?? r.maxBiomass;
  // Basis aus der Biomasse, flacht nach oben ab (Punkt 214). Länger spielen lohnt sich, immer etwas weniger.
  // Stufe 2: Schwelle im Maßstab der Stufe, die DNA-Formel rechnet weiter wie in Stufe 1 (große Zahlen wie am Ende der Bakterienzeit)
  const below = mb.lt(minBiomassOf(s));
  const baseFor = (m: Num) => dnaBaseOf(m, stageOf(s));
  const base = below ? 0 : baseFor(mb);
  /** Ein Faktor je Gen-Gruppe (Punkt 264), Detail mit allen Stufen: „5 + 4 + 4“ */
  const geneFactorRow = (id: GeneId, label: string) => {
    const lv = (PARTS[id] ?? [id]).map((g) => s.prestige.genes[g] ?? 0);
    if (lv.some((n) => n > 0)) factors.push({ id, label, value: geneMult(s, id), detail: lv.join(' + ') });
  };
  const factors: DnaFactor[] = [
    { id: 'biomasse', label: 'Maximale Biomasse', value: base, detail: below ? `zählt erst ab ${fmtMassShort(D(minBiomassOf(s)))}` : fmtMassShort(mb) },
    // Punkt 194 (v0.42.0): Replikationszyklen statt „Besiegte Wellen“
    { id: 'zyklen', label: 'Replikationszyklen', value: cycleDnaMult(r.cycles ?? 0), detail: cycleDetail(r.cycles ?? 0) },
    // Punkt 266 (v0.63.1): jede Welle zählt, ohne Vergleich mit früheren Läufen
    { id: 'wellen', label: 'Erreichte Wellen', value: waveDnaMult(s), detail: `${r.highestWave} × +${fmtNum(WAVE_DNA.per * 100)} %` },
    { id: 'nukleoid', label: stageOf(s) >= 2 ? 'Zellkern' : 'Nukleoide', value: 1 + nukDnaPer(s) * r.structures.nukleoid.count, detail: `${r.structures.nukleoid.count} × +${fmtNum(nukDnaPer(s) * 100)} %` },
    ...dnaBoosts(s).map((id) => ({ id, label: DNA_BOOST[id].name, value: dnaBoostMult(id, r.dnaBoost[id]), detail: `Stufe ${r.dnaBoost[id]}` })),
  ];

  // Punkt 271 (v0.67.0): Ein größeres Genom heißt, bei jeder Teilung wird mehr DNA kopiert
  const sec = genomeSection(s);
  if (sec > 0) factors.push({ id: 'genom', label: 'Genomgröße', value: genomeDnaMult(sec), detail: `${sec} ${sec === 1 ? 'Abschnitt' : 'Abschnitte'} × +1 %` });

  geneFactorRow('dnaE', 'Gene dnaE/Q/N');
  geneFactorRow('gyrA', 'Gene gyrA/B');
  if (stageOf(s) === 2) factors.push({ id: 'euk', label: 'Eukaryotisches Genom', value: STAGE2.dna, detail: 'größeres Genom als ein Bakterium' });
  if (stageOf(s) === 3) factors.push({ id: 'euk', label: 'Eukaryotisches Genom', value: STAGE3.dna, detail: 'lineare Chromosomen, noch mehr DNA' });
  if (stageOf(s) === 4) factors.push({ id: 'euk', label: 'Genom der Kernzellen', value: STAGE4.dna, detail: 'viele Zellen kopieren dasselbe Genom' });
  // Punkt 282 (v0.72.0): Gene der Endosymbionten im Zellkern (offene Angebote zählen mit, der Wechsel nimmt sie auf)
  const sym = stageOf(s) >= 3 ? symbiontLevels(s, true) : 0;
  if (sym > 0) factors.push({ id: 'symb', label: 'Gene der Endosymbionten', value: symbiontDnaMult(s), detail: `${sym} × +${fmtNum(SYMB_DNA.per * 100)} %` });
  geneFactorRow('telomer', 'Telomerase, TERC');
  geneFactorRow('histon', 'Histone');
  geneFactorRow('makrozyste', 'Makrozyste');
  geneFactorRow('parasex', 'Parasexueller Zyklus');
  // Punkt 268: vier DNA-Gene der späten Stufe 2, zusammen eine Zeile
  const late = (['orc', 'porvor', 'mcm', 'kondensin'] as const).filter((g) => s.prestige.genes[g] > 0);
  if (late.length) factors.push({ id: 'chromosom', label: 'Chromosomen-Gene', value: late.reduce((a, g) => a * geneMult(s, g), 1), detail: late.map((g) => s.prestige.genes[g]).join(' + ') });
  if ((s.run.synth?.up?.methyl ?? 0) > 0) factors.push({ id: 'methyl', label: 'Methionin-Synthase (B12)', value: synthMult(s, 'methyl'), detail: `Stufe ${s.run.synth.up.methyl}` });
  // Punkt 248: zählende Gene auf die DNA, zusammen ein Faktor (1 + Summe)
  const cnt = countParts(s, 'dna');
  if (cnt.length) factors.push({ id: 'zaehl', label: 'Gene, die mitzählen', value: countBonus(s, 'dna'), detail: cnt.map((c) => `${GENE[c.id].name.replace(/\u00AD/g, '')} ${fmtShare(c.share)}`).join(' · ') });
  const mult = factors.slice(1).reduce((a, f) => a * f.value, 1);
  const raw = base * mult;
  // Punkt 214 (v0.51.0): keine Rekord-Dämpfung mehr; die Basis flacht von selbst ab (dnaBaseOf).
  // Vorschau unter der Schwelle (Feedback 177): so viel DNA gäbe es mit genau der Schwellen-Biomasse
  const pRaw = below ? baseFor(D(minBiomassOf(s))) * mult : raw;
  const preview = Math.floor(pRaw);
  return { total: Math.floor(raw), raw, mult, factors, below, preview, previewRaw: pRaw };
}

/**
 * Punkt 194: DNA beim Wechsel jetzt und nach dem nächsten Replikationszyklus (gleiche Biomasse).
 * Unter der Schwelle die Vorschau an der Schwelle.
 */
export function dnaNextCycle(s: GameState): { now: number; next: number } {
  const b = dnaBreakdown(s);
  const n = s.run.cycles ?? 0;
  const k = cycleDnaMult(n + 1) / cycleDnaMult(n);
  const rawNow = b.below ? b.previewRaw : b.raw;
  const now = b.below ? b.preview : b.total;
  const raw = rawNow * k;
  return { now, next: Math.floor(raw) };
}

/** Faktor einer DNA-Investition (Feedback 171: linear statt exponentiell; Punkt 214: ab Stufe knee flacher) */
export function dnaBoostMult(id: DnaBoostId, lvl: number): number {
  const d = DNA_BOOST[id];
  return 1 + d.add * Math.min(lvl, d.knee) + d.addLate * Math.max(0, lvl - d.knee);
}

/** Zuwachs der nächsten Stufe einer DNA-Investition */
export function dnaBoostStep(id: DnaBoostId, lvl: number): number {
  const d = DNA_BOOST[id];
  return lvl < d.knee ? d.add : d.addLate;
}

/**
 * Punkt 214 (v0.51.0): DNA-Basis aus der maximalen Biomasse, ohne Rekord-Vergleich. Bis x₀ (Stufe 1: dnaFlatFrom,
 * ab Stufe 2: dnaFlatFromEuk) wie dnaBase × x^dnaExp, darüber sinkt der Exponent mit der Größe:
 * Die Basis steigt immer weiter, nur immer langsamer.
 */
export function dnaBaseOf(m: Num, stage = 1): number {
  const x = m.div(PRESTIGE.minBiomass).toNumber();
  if (!(x > 0)) return 0;
  const x0 = stage >= 2 ? PRESTIGE.dnaFlatFromEuk : PRESTIGE.dnaFlatFrom;
  if (x <= x0) return PRESTIGE.dnaBase * Math.pow(x, PRESTIGE.dnaExp);
  const k = PRESTIGE.dnaFlat;
  return PRESTIGE.dnaBase * Math.pow(x0, PRESTIGE.dnaExp) * Math.pow(1 + Math.log(x / x0) / k, PRESTIGE.dnaExp * k);
}

/** DNA-Faktor der Stufe (eukaryotisches Genom) */
export function stageDnaOf(s: GameState): number {
  const st = stageOf(s);
  return st === 4 ? STAGE4.dna : st === 3 ? STAGE3.dna : st === 2 ? STAGE2.dna : 1;
}

/**
 * Feedback 197 (v0.44.0): Grenzertrag eines weiteren Ribosoms bei Aminosäure-Mangel mit trpL. Die Attenuation hebt
 * die Bildung mit dem Bedarf (Verhältnis hoch 0,85), darum steigt die Proteinbildung um ((n+1)/n)^0,85, solange die
 * Obergrenze ×(1 + 2·Stufe) nicht erreicht ist. null: kein trpL, kein Mangel oder Obergrenze erreicht.
 */
export function trpLRiboGain(s: GameState): { gain: number; att: number; max: number } | null {
  const lvl = Math.min(s.prestige.genes.trpL ?? 0, GENE.trpL.max);
  const n = s.run.structures.ribosom.count;
  const L = s.live;
  if (lvl <= 0 || n <= 0 || L.riboLimit !== 'amino') return null;
  const max = 1 + 2 * lvl;
  const att = L.aminoAtt ?? 1;
  if (att >= max - 1e-9) return null;
  const next = Math.min(max, att * Math.pow((n + 1) / n, 0.85));
  return { gain: next / att - 1, att, max };
}

/** DNA-Bonus pro Nukleoid (Meilensteine und Gen gyrA) */
export function nukDnaPer(s: GameState): number {
  return PROD.nukleoidDna * structMult(s, 'nukleoid', 'nukDna') * geneMult(s, 'topo2') * geneMult(s, 'nup');
}

export function dnaGain(s: GameState): number {
  return dnaBreakdown(s).total;
}

/**
 * Feedback 180: grobe Hochrechnung der DNA beim Wechsel in `sec` Sekunden, wenn die Biomasse mit der
 * aktuellen Rate weiterwächst (ohne weitere Käufe). Unter der Schwelle 0.
 */
export function dnaGainIn(s: GameState, sec: number): number {
  const r = s.run;
  const grown = r.biomass.add(s.live.biomassRate.max(0).mul(sec));
  return dnaBreakdown(s, grown.gt(r.maxBiomass) ? grown : r.maxBiomass).total;
}

function fmtMassShort(x: Num): string {
  return fmtMass(x);
}

/** Vorrat, aus dem eine DNA-Investition bezahlt wird (Punkt 265) */
const BOOST_POOL = { protein: 'proteins', nukleotid: 'nucleotides', lipid: 'lipids', enzym: 'enzStock' } as const;
export function dnaBoostStock(s: GameState, id: DnaBoostId): Num {
  return s.run[BOOST_POOL[DNA_BOOST[id].res]];
}

/** DNA-Investitionen, deren Rohstoff es schon gibt (Punkt 265): Lipide ab dem Proto-Eukaryoten, Enzyme ab groEL */
export function dnaBoosts(s: GameState): DnaBoostId[] {
  return (Object.keys(DNA_BOOST) as DnaBoostId[]).filter((id) => (id === 'membran' ? stageOf(s) >= 2 : id === 'reparatur' ? s.run.enzymeEra : true));
}

export function quoteDnaBoost(s: GameState, id: DnaBoostId): Quote {
  const d = DNA_BOOST[id];
  return quote(dnaBoostStock(s, id), d.baseCost * scaleOf(s, d.res === 'enzym' ? 'enz' : 'prot'), d.ratio, s.run.dnaBoost[id], 1);
}

export function buyDnaBoost(s: GameState, id: DnaBoostId): boolean {
  const q = quoteDnaBoost(s, id);
  if (!q.ok || !dnaBoosts(s).includes(id)) return false;
  s.run[BOOST_POOL[DNA_BOOST[id].res]] = dnaBoostStock(s, id).sub(q.cost);
  s.run.dnaBoost[id] += 1;
  emit({ a: 'dnaBoost', id, lvl: s.run.dnaBoost[id], cost: q.cost.toString(), res: DNA_BOOST[id].res });
  return true;
}

/** Schwelle für den Generationswechsel (im Maßstab der Stufe) */
export function minBiomassOf(s: GameState): number {
  return PRESTIGE.minBiomass * scaleOf(s, 'bio');
}

/** Wechsel nur, wenn die Schwelle im Moment vorhanden ist (Feedback 52). Die Ausbeute hängt am Höchststand. */
export function canPrestige(s: GameState): boolean {
  return s.run.biomass.gte(minBiomassOf(s)) && dnaGain(s) > 0;
}

export function prestige(s: GameState): number {
  const gain = dnaGain(s);
  if (gain <= 0 || !canPrestige(s)) return 0;
  takeAllSymbionts(s); // Punkt 274e: offene Angebote gehen beim Wechsel nicht verloren
  s.prestige.dna = s.prestige.dna.add(gain);
  // Rekord im Maßstab der Stufe 1 speichern, damit er über Stufenwechsel vergleichbar bleibt
  s.prestige.dnaRecord = Math.max(s.prestige.dnaRecord ?? 0, gain / stageDnaOf(s));
  s.prestige.genome = s.prestige.genome.add(gain);
  if (s.run.bestFruit.spores > 0) noteEvent(s, `Bester Fruchtkörper: ${fmtNum(s.run.bestFruit.spores)} Sporen, ${fmtArea(s.run.bestFruit.area)}`);
  // Feedback 180: Chronik
  const hist = (s.prestige.history ??= []);
  hist.push(chronicleNow(s, gain));
  if (hist.length > CHRONICLE_MAX) hist.splice(0, hist.length - CHRONICLE_MAX);
  s.prestige.generation += 1;
  rememberKnown(s);
  // Punkt 227 (v0.55.0): Das Labor bleibt (Ausbauten, Vorräte, Plätze, laufende Aufträge, Erfahrung)
  const lab = s.run.synth;
  const seed = sporeSeed(s); // v0.70.0: Startzellen und Startfläche aus dem besten Fruchtkörper
  s.run = newRun(s.prestige);
  s.run.synth = lab;
  for (const id of Object.keys(seed.cells) as (keyof typeof seed.cells)[]) s.run.cells[id] = { n: seed.cells[id], lvl: 0, seed: seed.cells[id] };
  s.run.reach = seed.area;
  emit({ a: 'prestige', lvl: s.prestige.generation, n: gain });
  return gain;
}

export function geneCost(s: GameState, id: GeneId): Num {
  const g = GENE[id];
  return D(g.baseCost * (GENE_SCALE[g.stage ?? 1] ?? 1)).mul(D(g.ratio).pow(s.prestige.genes[id]));
}

/** Frühe Phase einer Generation (erste 10 Minuten): groEL wirkt dann sofort */
export function groelNow(s: GameState): boolean {
  return s.run.time < 600;
}

/** Stammbaum: fehlende Eltern-Gene (leer = erwerbbar) */
export function geneMissingParents(s: GameState, id: GeneId): GeneId[] {
  return GENE[id].parents.filter((p) => (s.prestige.genes[p] ?? 0) <= 0);
}

/** Gen erwerbbar? (Stufe, Eltern, Endboss) – ohne DNA-Prüfung */
export function geneOpen(s: GameState, id: GeneId): boolean {
  const g = GENE[id];
  if ((g.stage ?? 1) > stageOf(s) || g.soon) return false;
  if ((s.prestige.genes[id] ?? 0) >= g.max) return false;
  return geneMissingParents(s, id).length === 0 && !gateMissing(s, g.gate) && !geneGenWait(s, id);
}

/** Feedback 172: zusätzliches Generations-Tor eines Gens (z. B. Kernhülle ab Generation 10); Text oder null */
export function geneGenWait(s: GameState, id: GeneId): string | null {
  const g = GENE[id];
  if (!g.minGen) return null;
  return gateMissing(s, { type: 'generation', level: g.minGen, stage: g.stage ?? 1 });
}

/**
 * Evolution zum Proto-Eukaryoten (Gen Kernhülle): dauerhaft. DNA, Genomgröße und alle Gene bleiben,
 * alle Anzahlen und Vorräte fallen auf 0. Ab jetzt startet jede Generation als Proto-Eukaryot.
 */
export function evolve(s: GameState): void {
  s.prestige.stage = 2;
  s.prestige.stageStart = s.prestige.generation;
  markStage(s);
  freshRunKeepChronicle(s);
}

/** Neuer Lauf in derselben Generation (Evolution): Ereignisse, Zeit und höchste Welle zählen für die Chronik weiter */
function freshRunKeepChronicle(s: GameState): void {
  const old = s.run;
  s.run = newRun(s.prestige);
  // Punkt 227 (v0.55.0): Das Labor bleibt auch über den Stufenwechsel
  s.run.synth = old.synth;
  s.run.events = [...(old.events ?? [])];
  s.run.carry = { time: (old.carry?.time ?? 0) + old.time, wave: Math.max(old.carry?.wave ?? 0, old.highestWave) };
  // Timer: Die Generation läuft weiter, auch über eine Evolution hinweg
  s.run.started = old.started;
  s.run.away = old.away ?? 0;
}

/**
 * Timer (v0.39.0): echte Laufzeit der Generation in Sekunden, inklusive aller Offline-Zeit (auch über die
 * Offline-Obergrenze hinaus). Nie kürzer als die gespielte Zeit (falls die Uhr des Geräts zurückgestellt wurde).
 */
export function runRealTime(s: GameState, now = Date.now()): number {
  const played = (s.run.carry?.time ?? 0) + s.run.time;
  if (!s.run.started) return played;
  return Math.max(played, (now - s.run.started) / 1000);
}

/** Chronik-Eintrag der laufenden Generation (auch für die Vorschau der laufenden Zeile) */
export function chronicleNow(s: GameState, dna: number): ChronEntry {
  const r = s.run;
  return {
    gen: s.prestige.generation,
    stage: stageOf(s),
    time: (r.carry?.time ?? 0) + r.time,
    wave: Math.max(r.carry?.wave ?? 0, r.highestWave),
    dna,
    events: [...(r.events ?? [])],
    real: runRealTime(s),
    away: r.away ?? 0,
  };
}
/**
 * Evolution zum Eukaryoten (Gen Aktomyosin, Wurzel von Stammbaum 3): dauerhaft. DNA, Genom, die Gene der
 * Stammbäume 1 und 2 (auch das Mitochondrium) und die Einstellungen bleiben; alle Anzahlen und Vorräte fallen auf 0.
 */
export function evolve3(s: GameState): void {
  s.prestige.stage = 3;
  s.prestige.stageStart = s.prestige.generation;
  markStage(s);
  freshRunKeepChronicle(s);
}

/**
 * Schritt zum Zellverbund (Gen csaA, Wurzel von Stammbaum 4): dauerhaft. DNA, Genomgröße und Genom-Strang, alle Gene
 * (auch das Mitochondrium), Endosymbionten, Labor und Einstellungen bleiben; alle Anzahlen und Vorräte fallen auf 0.
 */
export function evolve4(s: GameState): void {
  s.prestige.stage = 4;
  s.prestige.stageStart = s.prestige.generation;
  markStage(s);
  freshRunKeepChronicle(s);
}

export function buyGene(s: GameState, id: GeneId): boolean {
  const lvl = s.prestige.genes[id];
  if (!geneOpen(s, id)) return false;
  const c = geneCost(s, id);
  if (s.prestige.dna.lt(c)) return false;
  s.prestige.dna = s.prestige.dna.sub(c);
  s.prestige.genes[id] = lvl + 1;
  emit({ a: 'gene', id, lvl: lvl + 1, cost: c.toString(), res: 'dna' });
  if (id === 'kernhuelle' && stageOf(s) === 1) { noteEvent(s, 'Evolution: Proto-Eukaryot'); evolve(s); return true; }
  if (id === 'eukaryot' && stageOf(s) === 2) { noteEvent(s, 'Evolution: Eukaryot'); evolve3(s); return true; }
  if (id === 'csaA' && stageOf(s) === 3) { noteEvent(s, 'Evolution: Zellverbund'); evolve4(s); return true; }
  if (id === 'mito') noteEvent(s, 'Endosymbiose: Mitochondrium');
  if (id === 'amyE') s.run.enzymes.amylase = true;
  // groEL direkt nach dem Generationswechsel gekauft: gilt sofort, sonst ab der nächsten Generation
  if (id === 'groEL' && groelNow(s)) s.run.enzymeEra = true;
  return true;
}

// ---------- Gene im Paket (Punkt 272, Meilenstein Operons) ----------
/** Schritte der Evolution kauft man immer einzeln */
const NOT_IN_BUNDLE: GeneId[] = ['kernhuelle', 'mito', 'eukaryot', 'csaA'];
/** Alle bezahlbaren Stufen eines Asts in einem Stammbaum, die günstigste zuerst; auch Gene, die der Kauf erst öffnet */
export function branchPlan(s: GameState, branch: BranchId, stage: Stage): { ids: GeneId[]; cost: Num } {
  const ids: GeneId[] = [];
  let cost = D(0);
  if (!hasMilestone(s, 'operons')) return { ids, cost };
  const genes = genesOf(stage).filter((g) => g.branch === branch && !NOT_IN_BUNDLE.includes(g.id));
  const probe: GameState = { ...s, prestige: { ...s.prestige, genes: { ...s.prestige.genes } } };
  for (;;) {
    let best: { id: GeneId; c: Num } | null = null;
    for (const g of genes) {
      if (!geneOpen(probe, g.id)) continue;
      const c = geneCost(probe, g.id);
      if (!best || c.lt(best.c)) best = { id: g.id, c };
    }
    if (!best || cost.add(best.c).gt(s.prestige.dna)) return { ids, cost };
    ids.push(best.id);
    cost = cost.add(best.c);
    probe.prestige.genes[best.id] += 1;
  }
}
/** Paket kaufen; Zahl der gekauften Stufen */
export function buyBranch(s: GameState, branch: BranchId, stage: Stage): number {
  return branchPlan(s, branch, stage).ids.filter((id) => buyGene(s, id)).length;
}

/** Obergrenze der Offline-Zeit in Stunden */
export function offlineCapHours(s: GameState): number {
  return PRESTIGE.offlineBaseHours + PRESTIGE.offlinePerSpo0A * s.prestige.genes.spo0A;
}

/**
 * Punkt 212 (v0.49.0): DNA-Bedingung der großen Evolutionsschritte als fehlende Menge („Noch 727 k DNA“) statt
 * „DNA 72,9 / 800 k“; ist genug da, nur „✓ DNA“. Keine Schätzung in Generationen.
 */
export function dnaNeedText(have: Num, cost: Num): { met: boolean; text: string } {
  return have.gte(cost) ? { met: true, text: '✓ DNA' } : { met: false, text: `Noch ${fmtNum(cost.sub(have))} DNA` };
}

/**
 * Punkt 216 (v0.52.0): DNA-Balken der nächsten Evolution, zweiteilig. `have` = Anteil des Vorrats am Preis,
 * `extra` = Anteil der DNA aus dem Wechsel jetzt (gleicher Wert wie auf „Neue Generation beginnen“), gedeckelt auf
 * den Rest bis zum Preis. Ist der Wechsel noch nicht möglich, bringt er nichts (`gain` 0).
 */
export function dnaGoalBar(s: GameState, cost: Num): { have: number; extra: number; gain: number; met: boolean; enough: boolean; text: string } {
  const dna = s.prestige.dna;
  const c = cost.toNumber();
  const have = c > 0 ? Math.min(1, dna.div(cost).toNumber()) : 1;
  const met = dna.gte(cost);
  const gain = canPrestige(s) ? dnaBreakdown(s).total : 0;
  const rest = Math.max(0, cost.sub(dna).toNumber());
  const extra = c > 0 ? Math.min(gain, rest) / c : 0;
  const enough = !met && gain > 0 && gain >= rest;
  const need = dnaNeedText(dna, cost).text;
  const text = met ? need : gain <= 0 ? need : enough ? `${need} · mit Wechsel jetzt ✓ genug` : `${need} · mit Wechsel jetzt noch ${fmtNum(rest - gain)}`;
  return { have, extra, gain, met, enough, text };
}

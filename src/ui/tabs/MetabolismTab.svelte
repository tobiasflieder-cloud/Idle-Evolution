<script lang="ts">
  // Stoffwechsel als Fluss (Feedback 179): ein Bild von der Umgebung bis zum Wachstum, Engpass rot; Antippen öffnet den Ausbau.
  import { wechselText, wechselWort } from '../wechsel';
  import { store, toast, jumpTo } from '../game.svelte';
  import type { FlowNode } from '../nav';
  import { ECO, ecoMax, SINKS, ENZYMES, PROD, METAS, META_VAL, metaEff, FERMENTS, MITO, OXY, TOX, GENE, type GeneId, type SinkId, type EnzymeId, type MetaId, type FermentId } from '../../core/data';
  import {
    buyEnzyme, enzymeAvailable, enzymePreview, quoteEnzymeLevel, buyEnzymeLevel, enzymeLevelGateObj,
    quoteMeta, buyMeta, gateMissing, fermentAvailable, chooseFerment, fermentPreview, metaRes, enzymeCost, structDef, pathLock,
  } from '../../core/actions';
  import { enzymeLevel, enzymePower, stageOf, hasMito, toxinActive, toxinState, toxinStep, aminoPerProtein, cristaeMult } from '../../core/tick';
  import type { StructureId } from '../../core/data';
  import { fmt, fmtFactor, fmtRatio, fmtMass } from '../../core/num';
  import Membrane from '../components/Membrane.svelte';
  import Icon from '../components/Icon.svelte';
  import Bar from '../components/Bar.svelte';
  import Amt from '../components/Amt.svelte';
  import GateButton from '../components/GateButton.svelte';
  import BulkBar from '../components/BulkBar.svelte';
  import { sfx } from '../sound';
  import { RES, type ResId } from '../resources';
  import { synthOpen } from '../../core/synth';
  import { cycleStatus } from '../../core/cycles';
  import { energyOptions, bestEnergyOpt, type EnergyOpt, type EnergyCostRes } from '../../core/energy';
  import { countBonus } from '../../core/counts';
  import { synthMult } from '../../core/synth';

  const unitRes: Record<string, ResId> = { 'Glukose/s': 'glukose', 'ATP/s': 'atp', 'Aminosäuren/s': 'aminosaeure', 'Nukleotide/s': 'nukleotid' };

  const s = $derived(store.s);
  const L = $derived(s.live);
  /** Feedback 148: Zellatmung ersetzt die Gärung */
  const mito = $derived(hasMito(s));
  const ratio = $derived(L.atpDemand > 0 ? L.atpSupply / L.atpDemand : 1);
  const s3 = $derived(stageOf(s) >= 3);
  /** Punkt 223: Die Atmung begrenzt nur die Kapazität der Mitochondrien (ab dem Gen Mitochondrium, Stufe 2 und 3) */
  const mitoFull = $derived(mito && L.mitoCap > 0 && L.respired >= L.mitoCap * 0.98 && L.sugarUptake > L.mitoCap * 1.02);
  const tox = $derived(toxinActive(s) ? toxinState(s) : null);
  const toxNext = $derived(toxinActive(s) ? toxinStep(s) : null);

  const sinkVisible = (id: SinkId) =>
    id === 'wachstum' ||
    (id === 'protein' && s.run.structures.ribosom.count > 0) ||
    (id === 'bewegung' && s.run.structures.geissel.count > 0) ||
    (id === 'kampf' && s.run.creatures > 0) ||
    (id === 'synthese' && (s.run.meta.aaTransport > 0 || s.run.meta.denovo > 0 || (['fettsaeure', 'golgi', 'globin', 'lysosom', 'ser'] as const).some((k) => s.run.structures[k].count > 0))) ||
    (id === 'zellen' && s.live.sinkDemand.zellen > 0) ||
    (id === 'erhalt' && s.live.sinkDemand.erhalt > 0) ||
    (id === 'faltung' && s.run.structures.chaperon.count > 0);

  // ---------- Energiekette (Feedback 138): Umgebung → Aufnahme → Umwandlung → ATP ----------
  type Jump = { label: string; tab: 'zelle' | 'stoffwechsel' | 'generation' | 'labor'; focus: string };
  const short = $derived(L.atpDemand > 0 && ratio < 0.995);
  /**
   * Punkt 236 (v0.58.0): Die Empfehlung wird gerechnet statt geraten. Jeder mögliche Energie-Kauf wird auf einer Kopie
   * des Zustands ausprobiert (`energyOptions`); das Glied mit dem besten Zuwachs je Kosten gilt als Engstelle.
   */
  const opts = $derived(energyOptions(s));
  const bestOpt = $derived(bestEnergyOpt(opts));
  const pctTxt = (x: number) => `${x >= 0 ? '+' : '−'}${fmt(Math.abs(x) * 100, Math.abs(x) < 0.1 ? 1 : 0)}\u00a0%`;
  const optFx = (o: EnergyOpt) => `${pctTxt(o.gain)} ATP${o.demandGain > 0.0005 ? `, Bedarf ${pctTxt(o.demandGain)}` : ''}`;
  const limit = $derived.by((): { link: 'mem' | 'mito'; text: string; jumps: Jump[] } => {
    const link = bestOpt && bestOpt.link !== 'aufnahme' ? 'mito' : 'mem';
    const jumps: Jump[] = [];
    for (const o of opts) if (!jumps.some((j) => j.focus === o.jump.focus)) jumps.push({ label: o.label.replace(/ \+1$/, ''), tab: o.jump.tab, focus: o.jump.focus });
    if (!bestOpt) return { link, text: 'Kein Energie-Kauf möglich, der mehr ATP bringt.', jumps };
    return { link, text: `Am meisten lohnt gerade: ${bestOpt.label} (${optFx(bestOpt)}).`, jumps };
  });
  /** Neutrale Alternative: anderer Gärungsweg mit Vor- und Nachteil, wenn er spürbar mehr ATP brächte */
  const alt = $derived.by((): string | null => {
    if (!fermentAvailable(s) || mito) return null;
    const bestF = previews.reduce((a, b) => (b.p.atp > a.p.atp + 1e-9 ? b : a));
    if (bestF.f.id === (s.run.ferment ?? 'keine') || bestF.p.atp <= base.atp * 1.05) return null;
    const cur = FERMENTS.find((x) => x.id === (s.run.ferment ?? 'keine'))!;
    const f = bestF.f;
    const pro: string[] = [`ATP ${fmtFactor(bestF.p.atp / Math.max(1e-9, base.atp))}`];
    const con: string[] = [];
    const cmp = (label: string, a: number, b: number) => { const r = b / a; if (Math.abs(r - 1) >= 0.005) (r > 1 ? pro : con).push(`${label} ${fmtFactor(r)}`); };
    cmp('Aufnahme', cur.uptake, f.uptake);
    cmp('Wachstum', cur.growth, f.growth);
    cmp('Schaden', cur.damage, f.damage);
    cmp('Lebenspunkte', cur.hp, f.hp);
    return `Alternative: ${f.name}, ${pro.join(', ')}${con.length ? `, aber ${con.join(', ')}` : ''}. Ein Tausch, kein Ausbau.`;
  });
  /** Feedback 162: leuchtender Punkt am Glied, wenn in seinem Ausbau etwas bezahlbar ist */
  const metaOk = (m: (typeof METAS)[number]) => !(m.gate && gateMissing(s, m.gate)) && quoteMeta(s, m.id).n > 0 && quoteMeta(s, m.id).ok;

  // ---------- Flussbild (Feedback 179) ----------
  /** Zu welchem Glied ein Stoffwechsel-Ausbau gehört */
  const META_NODE: Record<MetaId, FlowNode> = { aaTransport: 'aufnahme', glykogen: 'energie', denovo: 'nukleotide', qualitaet: 'vorrat', lipidtropfen: 'lipide', cristae: 'energie', anabol: 'wachstum' };
  const metaVisible = (m: (typeof METAS)[number]) => m.id === 'aaTransport' || (metaInStage(m) && (m.group !== 'mito' || mito));
  const metasOf = (n: FlowNode) => METAS.filter((m) => META_NODE[m.id] === n && metaVisible(m));
  const aminoIn = $derived(L.aminoProd + L.aminoImport);
  const hasRibo = $derived(s.run.structures.ribosom.count > 0);
  const aminoShort = $derived(hasRibo && aminoIn < L.riboMax * 0.995);
  const enzCount = $derived(ENZYMES.filter((e) => s.run.enzymes[e.id]).length);
  const s2 = $derived(stageOf(s) >= 2);
  const toxShort = $derived(!!tox && tox.cover < 0.995);
  /**
   * Engpass des ganzen Stoffwechsels (Punkt 143 erweitert): zuerst fehlendes ATP (bremst alles; Glied aus der
   * Energiekette), dann Giftlast, dann Aminosäuren für die Ribosomen. Kein Mangel: null.
   */
  const bottleneck = $derived<FlowNode | null>(
    short ? ({ mem: 'aufnahme', mito: 'energie' } as const)[limit.link]
    : toxShort ? 'entgiftung'
    : aminoShort ? 'aufbau'
    : null,
  );
  /** Ohne Mangel: das Glied, das als Nächstes begrenzen würde (gelb) */
  const soft = $derived<FlowNode | null>(bottleneck ? null : ({ mem: 'aufnahme', mito: 'energie' } as const)[limit.link]);
  const bottleText = $derived(
    bottleneck === 'aufbau' ? `Engpass: Aminosäuren. Die Ribosomen könnten ${fmt(L.riboMax)}/s verarbeiten, es kommen ${fmt(aminoIn)}/s an.`
    : bottleneck === 'entgiftung' ? `Engpass: Giftlast. Die ganze Produktion läuft nur mit ${fmt((tox?.eff ?? 1) * 100, 0)} %.`
    : bottleneck ? `Engpass: Energie, nur ${fmt(ratio * 100, 0)} % des Bedarfs gedeckt. ${limit.text}`
    : 'Kein Engpass: Energie und Bausteine reichen.',
  );
  type NodeInfo = { label: string; value: string; res: ResId; sub: string; show: boolean; afford: boolean };
  /** Feedback 181: Kurzname der Upgrades eines Glieds für die Inhaltszeile im Flussbild */
  const META_SHORT: Record<MetaId, string> = { aaTransport: 'Transporter', glykogen: 'Speicher', denovo: 'Nukleotidsynthese', qualitaet: 'Qualitätskontrolle', lipidtropfen: 'Lipidtröpfchen', cristae: 'Cristae', anabol: 'Anabolismus' };
  /** Was in einem Glied steckt: Teile und Zahl der Upgrades (0 = Glied ohne Upgrades, zeigt nur seine Rate) */
  function contentOf(n: FlowNode): { parts: string[]; nUp: number } {
    const ms = metasOf(n);
    if (n === 'verdauung') return { parts: ['Enzyme'], nUp: ENZYMES.length };
    const parts = ms.map((m) => META_SHORT[m.id]);
    if (n === 'energie') parts.unshift(mito ? 'Zellatmung' : 'Gärungsweg');
    // Feedback 187: Aufbau hat keine eigenen Upgrades mehr, zeigt aber immer Hebel und Verbraucher
    if (n === 'aufbau' && hasRibo) return { parts: ['Hebel', 'Verbraucher'], nUp: 0 };
    return { parts, nUp: ms.length };
  }
  const contentLine = (n: FlowNode) => {
    const c = contentOf(n);
    if (c.nUp === 0) return c.parts.join(' · ');
    return [...c.parts.slice(0, 2), `${c.nUp} ${c.nUp === 1 ? 'Upgrade' : 'Upgrades'}`].join(' · ');
  };
  const nodes = $derived<Record<FlowNode, NodeInfo>>({
    // Punkt 223: Umgebung und Sauerstoff sind keine eigenen Glieder mehr (kein Engpass)
    umgebung: { label: 'Nahrung', value: `×${fmt(L.foodMult, 2)}`, res: 'glukose', sub: 'Faktor auf die Aufnahme', show: false, afford: false },
    verdauung: {
      label: 'Verdauung', value: enzCount > 0 ? `${enzCount} ${enzCount === 1 ? 'Enzym' : 'Enzyme'}` : 'noch keine', res: 'enzym',
      sub: s.run.enzymes.amylase ? 'Stärke → Glukose' : 'Enzyme nach außen', show: true,
      afford: ENZYMES.some((e) => s.run.enzymes[e.id] ? !enzymeLevelGateObj(s, e.id) && !!quoteEnzymeLevel(s, e.id)?.ok : enzymeAvailable(s, e.id) && s.run.proteins.gte(enzymeCost(s, e.id))),
    },
    aufnahme: { label: 'Aufnahme', value: `${fmt(L.sugarUptake)}/s`, res: 'glukose', sub: `${structDef(s, 'membran').name}${L.foodMult > 1.005 || L.foodMult < 0.995 ? ` · Nahrung ×${fmt(L.foodMult, 2)}` : ''}`, show: true, afford: metasOf('aufnahme').some(metaOk) },
    sauerstoff: { label: 'Sauerstoff', value: '', res: 'sauerstoff', sub: '', show: false, afford: false },
    energie: {
      label: 'Energie', value: `${fmt(L.atpSupply)} ATP/s`, res: 'atp',
      sub: `${mito ? 'Zellatmung' : 'Gärung'} ×${fmt(L.atpPerGlucose)} · ${fmt(L.atpSupply > 0 ? (100 * L.atpDemand) / L.atpSupply : 0, 0)} % genutzt`, show: true,
      afford: metasOf('energie').some(metaOk),
    },
    aufbau: {
      label: 'Aufbau', value: `${fmt(aminoIn)} AS/s`, res: 'aminosaeure', sub: hasRibo ? `Bedarf ${fmt(L.riboMax)}/s` : 'Zytoplasma bildet Aminosäuren', show: true,
      afford: metasOf('aufbau').some(metaOk),
    },
    nukleotide: {
      label: 'Nukleotide', value: `${fmt(L.nucleotideRate, 2)}/s`, res: 'nukleotid',
      sub: L.nucDeNovo > 0 ? `kostet ${fmt(L.nucDeNovo, 2)} AS/s` : 'für Replikation und DNA', show: true,
      afford: metasOf('nukleotide').some(metaOk),
    },
    lipide: { label: 'Lipide', value: `${fmt(L.lipidRate)}/s`, res: 'lipid', sub: 'Baustoff der Membranen', show: s2, afford: metasOf('lipide').some(metaOk) },
    entgiftung: { label: 'Entgiftung', value: `${fmt((tox?.cover ?? 1) * 100, 0)} %`, res: 'sauerstoff', sub: 'glattes ER, P450', show: !!tox, afford: false },
    ribosomen: {
      label: 'Ribosomen', value: hasRibo ? `${fmt(L.proteinRate)} Proteine/s` : 'noch keine', res: 'protein',
      sub: `Ausbeute ${fmtRatio(aminoPerProtein(s))} (bestenfalls ${fmtRatio(PROD.aminoPerProtein)})`, show: true, afford: false,
    },
    wachstum: { label: 'Wachstum', value: `${fmtMass(L.biomassRate)}/s`, res: 'biomasse', sub: 'Biomasse', show: true, afford: metasOf('wachstum').some(metaOk) },
    vorrat: {
      label: 'Kampf & Upgrades', value: fmt(s.run.proteins), res: 'protein',
      sub: s.run.enzymeEra ? `Proteine · Enzyme +${fmt(L.enzymeRate)}/s` : 'Proteine verfügbar', show: true, afford: metasOf('vorrat').some(metaOk),
    },
  });
  /** Geöffnetes Glied: gewählt, sonst der Engpass, sonst Energie */
  const open = $derived<FlowNode>(store.metaOpen && nodes[store.metaOpen]?.show ? store.metaOpen : bottleneck ?? 'energie');
  function pick(n: FlowNode) {
    store.metaOpen = n;
    const el = document.querySelector('[data-focus="ausbau"]');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // ---------- Feedback 184: „Was hilft“ am Engpass-Glied, dazu die Verbraucher der knappen Ressource ----------
  type Lever = { key: string; label: string; note?: string; go?: () => void; buy?: () => void; ok?: boolean; cost?: string; fx?: string; res?: 'protein' | 'enzym' };
  const geneLever = (id: GeneId, what: string): Lever | null => {
    const g = GENE[id];
    const lv = s.prestige.genes[id] ?? 0;
    if (!g || lv >= g.max) return null;
    return { key: 'gene-' + id, label: `Gen ${g.name} (${lv}/${g.max})`, note: `${what} · im Stammbaum, mit DNA`, go: () => jumpTo('generation', 'tree') };
  };
  const metaLever = (id: MetaId, fx: string): Lever | null => {
    const m = METAS.find((x) => x.id === id)!;
    if (!metaInStage(m)) return null;
    if (m.gate && gateMissing(s, m.gate)) return { key: 'meta-' + id, label: m.name, note: `${fx} · ${/^braucht/i.test(gateMissing(s, m.gate) ?? '') ? gateMissing(s, m.gate) : `braucht ${gateMissing(s, m.gate)}`}`, go: () => (store.metaOpen = META_NODE[id]) };
    const q = quoteMeta(s, id);
    if (q.n === 0) return null;
    return { key: 'meta-' + id, label: `${m.name} +1`, fx: metaFx(id), ok: q.ok, cost: fmt(q.cost), res: metaRes(id), buy: () => { if (buyMeta(s, id)) sfx('buy'); } };
  };
  /** Hebel eines Glieds: am Engpass, beim Aufbau immer (Feedback 187) */
  const helpNode = $derived<FlowNode | null>(bottleneck === open ? open : open === 'aufbau' && hasRibo ? 'aufbau' : null);
  const levers = $derived.by((): Lever[] => {
    const out: (Lever | null)[] = [];
    if (helpNode === 'aufbau') {
      const z = structDef(s, 'zytoplasma').name;
      out.push({ key: 'zyto', label: `Mehr ${z}`, note: 'bildet die Aminosäuren', go: () => jumpTo('zelle', 'struct-zytoplasma') });
      out.push(metaLever('aaTransport', 'holt Aminosäuren von außen'));
      out.push(geneLever('trpL', 'fährt die Synthese hoch, wenn Ribosomen warten'));
      out.push(geneLever('ilv', 'Aminosäure-Bildung ×1,25 je Stufe'));
      if (synthOpen(s)) out.push({ key: 'transam', label: 'Transaminasen', note: 'Labor: Aminosäure-Bildung +2 % je Stufe', go: () => jumpTo('labor', 'synth') });
      if (aminoPerProtein(s) > PROD.aminoPerProtein) out.push({ key: 'yield', label: `${structDef(s, 'ribosom').name}-Upgrades`, note: `sparsamer: mehr Protein je Aminosäure (jetzt ${fmtRatio(aminoPerProtein(s))})`, go: () => jumpTo('zelle', 'up-ribosom') });
      if ((s.run.meta.denovo ?? 0) > 0) out.push({ key: 'nuc', label: 'Nukleotidsynthese', note: 'zieht Aminosäuren ab; im Glied Nukleotide', go: () => (store.metaOpen = 'nukleotide') });
    } else if (helpNode === 'entgiftung') {
      out.push({ key: 'ser', label: structDef(s, 'ser').name, note: 'entgiftet (Cytochrom P450)', go: () => jumpTo('zelle', 'struct-ser') });
      out.push({ key: 'ser-up', label: `${structDef(s, 'ser').name}-Upgrades`, go: () => jumpTo('zelle', 'up-ser') });
    } else if (helpNode) {
      // Punkt 236: die Energie-Käufe stehen gerechnet in „Was bringt mehr ATP“ darüber
      if (mitoFull && s3) for (const g of ['cox', 'tomtim', 'mitoteil'] as GeneId[]) out.push(geneLever(g, 'Kapazität der Zellatmung'));
      // Sparsamkeit der größten Verbraucher (weniger ATP-Bedarf); gesperrte mit ihrer Bedingung
      const vis = SINKS.filter((x) => sinkVisible(x.id) && L.sinkDemand[x.id] > 0).sort((a, b) => L.sinkDemand[b.id] - L.sinkDemand[a.id]);
      for (const k of vis) {
        const eco = ecoOf(k.id);
        const sid = SINK_STRUCT[k.id];
        if (!eco || !sid || eco.text.startsWith('Sparsamkeit voll')) continue;
        out.push({ key: 'eco-' + k.id, label: `Sparsamkeit ${structDef(s, sid).name}`, note: `${k.name} braucht weniger ATP · ${eco.text}`, go: () => { store.upOpen = { id: sid, col: 'eco' }; jumpTo('zelle', 'up-' + sid); } });
      }
    }
    return out.filter((x): x is Lever => !!x);
  });
  /** Verbraucher der knappen Ressource mit Anteil */
  const cyc = $derived(cycleStatus(s));
  const consumers = $derived.by((): { name: string; value: string; share: number }[] => {
    if (helpNode === 'aufbau') {
      const rows = [
        { name: `${structDef(s, 'ribosom').name} (Proteine)`, v: L.riboMax, note: 'Bedarf' },
        { name: 'De-novo-Nukleotidsynthese', v: L.nucDeNovo, note: '' },
        { name: 'Aufträge im Labor', v: L.synthAa, note: '' },
      ].filter((x) => x.v > 0);
      const tot = rows.reduce((a, x) => a + x.v, 0);
      return rows.map((x) => ({ name: x.name, value: `${x.note ? x.note + ' ' : ''}${fmt(x.v, 2)} AS/s`, share: tot > 0 ? x.v / tot : 0 }));
    }
    if (helpNode && helpNode !== 'entgiftung' && !energyNode) {
      return SINKS.filter((x) => sinkVisible(x.id) && L.sinkDemand[x.id] > 0).sort((a, b) => L.sinkDemand[b.id] - L.sinkDemand[a.id])
        .map((k) => ({ name: k.name, value: `${fmt(L.sinkDemand[k.id])} ATP/s`, share: L.atpDemand > 0 ? L.sinkDemand[k.id] / L.atpDemand : 0 }));
    }
    return [];
  });
  // ---------- Punkt 236: Energiefluss mit Mengen an jedem Glied und jedem Verbraucher ----------
  const energyNode = $derived(open === 'energie' || open === 'aufnahme');
  const nadM = $derived(synthMult(s, 'nadpool'));
  const geneM = $derived(countBonus(s, 'atp'));
  const fermented = $derived(Math.max(0, L.sugarUptake - L.respired));
  const fermAtp = $derived(mito ? FERMENTS[0].atp : L.atpPerGlucose);
  const glyAtp = $derived(L.glyFlow < -0.001 ? -L.glyFlow * L.atpPerGlucose * geneM * nadM : 0);
  const bestLink = $derived(bestOpt?.link ?? 'aufnahme');
  /** Organellen im Verbraucher „Synthese & Transport“ */
  const SYN_PARTS: StructureId[] = ['fettsaeure', 'golgi', 'globin', 'lysosom', 'ser'];
  const synParts = $derived.by(() => {
    const parts = SYN_PARTS.map((id) => ({ name: structDef(s, id).name, v: L.structAtp[id] ?? 0 })).filter((x) => x.v > 0.0005);
    const rest = L.sinkDemand.synthese - parts.reduce((a, x) => a + x.v, 0);
    if (rest > 0.0005) parts.unshift({ name: 'Transporter und Nukleotidsynthese', v: rest });
    return parts;
  });
  const COST_RES: Record<EnergyCostRes, ResId> = { biomasse: 'biomasse', lipid: 'lipid', protein: 'protein', enzym: 'enzym', nad: 'cofaktor', camp: 'camp' };
  const costVal = (c: { res: EnergyCostRes; amount: number }) => (c.res === 'nad' ? `${fmt(c.amount)} NAD⁺` : fmt(c.amount));
  const secsTxt = (x: number) => (x < 90 ? `${fmt(Math.max(1, x), 0)} s` : x < 5400 ? `${fmt(x / 60, 0)} min` : x < 172800 ? `${fmt(x / 3600, 1)} h` : `${fmt(x / 86400, 0)} Tage`);
  /** Statuszeile oben im geöffneten Glied (Feedback 181) */
  const statusOf = (n: FlowNode) => `${nodes[n].value} · ${nodes[n].sub}`;

  /** Zeilen des Flussbilds (nur freigeschaltete Glieder) */
  const ROWS: FlowNode[][] = [['verdauung', 'aufnahme'], ['energie', 'aufbau'], ['lipide', 'entgiftung'], ['ribosomen', 'nukleotide'], ['wachstum', 'vorrat']];
  const rows = $derived(ROWS.map((r) => r.filter((n) => nodes[n].show)).filter((r) => r.length > 0));

  /** Verbraucher mit der zugehörigen Struktur (für Sparsamkeit) */
  const SINK_STRUCT: Partial<Record<SinkId, StructureId>> = { wachstum: 'zytoplasma', protein: 'ribosom', bewegung: 'geissel', faltung: 'chaperon' };
  const topSink = $derived(SINKS.filter((x) => sinkVisible(x.id)).reduce<SinkId | null>((a, k) => (a === null || L.sinkDemand[k.id] > L.sinkDemand[a] ? k.id : a), null));
  /** Sparsamkeit eines Verbrauchers: „Stufe 2/6“, gesperrt oder voll */
  function ecoOf(id: SinkId): { text: string; open: boolean; sid?: StructureId } | null {
    const sid = SINK_STRUCT[id];
    if (!sid || !structDef(s, sid).eco) return null;
    const lvl = s.run.structures[sid].eco ?? 0;
    if (lvl >= ecoMax()) return { text: `Sparsamkeit voll (Stufe ${lvl})`, open: false };
    const lock = pathLock(s, sid, 'eco');
    if (lock) return { text: `Sparsamkeit: ${lock}`, open: false };
    return { text: `Sparsamkeit Stufe ${lvl}, mehr möglich${lvl >= ECO.knick ? ` (ab Stufe ${ECO.knick} schwächer)` : ''}`, open: true, sid };
  }

  /** Wirksame Stufen jetzt, und was die nächste Stufe davon bringt (1, über dem Knick 1/3; Punkt 269) */
  const mEff = (id: MetaId) => metaEff(id, s.run.meta[id] ?? 0);
  const mStep = (id: MetaId) => metaEff(id, (s.run.meta[id] ?? 0) + 1) - mEff(id);
  /** Kleine Faktoren über dem Knick mit einer Stelle mehr (×1,007 statt ×1,01) */
  const fxStep = (x: number) => (x < 1.01 ? '×' + x.toLocaleString('de-DE', { maximumFractionDigits: 3 }) : fmtFactor(x));
  /** Anabolismus: eine Stufe mehr bringt so viel Biomasse/s (bei gleicher Energie) bzw. kostet so viel ATP/s */
  const anabBioStep = () => (L.biomassRate.toNumber() / (1 + META_VAL.anabBio * mEff('anabol'))) * META_VAL.anabBio;
  const anabAtpStep = () => (L.sinkDemand.wachstum / (1 + META_VAL.anabAtp * mEff('anabol'))) * META_VAL.anabAtp;
  /** Wirkung der nächsten Stufe (prozentual, wächst mit, Feedback 67) */
  function metaFx(id: MetaId): string {
    switch (id) {
      case 'aaTransport': return `Aminosäuren ${fxStep(1 + META_VAL.aaPerLevel * mStep(id))}`;
      case 'glykogen': return `+${fmt(META_VAL.glyStoreSeconds)} s Vorrat`;
      case 'denovo': return `+${fmt(L.aminoProd * META_VAL.nucPerLevel * mStep(id), 2)} Nukleotide/s`;
      case 'qualitaet': return `Enzyme ${fxStep(1 + META_VAL.qualPerLevel * mStep(id))}`;
      case 'lipidtropfen': return `Lipide ${fxStep(Math.pow(META_VAL.lipidDrop, mStep(id)))}`;
      case 'cristae': return `ATP der Atmung ${fxStep(Math.pow(META_VAL.cristae, mStep(id)))}`;
      // Feedback 191: Vorschau Biomasse-Zuwachs und ATP-Mehrbedarf
      case 'anabol': return `Biomasse +${fmtMass(anabBioStep() * mStep(id))}/s · ATP +${fmt(anabAtpStep() * mStep(id))}/s`;
    }
  }
  /** Jetziger Zustand */
  function metaNow(id: MetaId): string {
    const l = mEff(id);
    const grow = L.sinkDemand.wachstum;
    switch (id) {
      case 'aaTransport': return `Bildung ${fmtFactor(1 + META_VAL.aaPerLevel * l)}: nimmt ${fmt(L.aminoImport)} Aminosäuren/s auf · kostet ${fmt(grow * META_VAL.aaAtpShare * l)} ATP/s`;
      case 'glykogen': return `Vorrat ${fmt(s.run.glycogen)} von ${fmt(L.glyCap)} Glukose · ${L.glyFlow > 0.001 ? `lagert ${fmt(L.glyFlow)}/s ein` : L.glyFlow < -0.001 ? `baut ${fmt(-L.glyFlow)}/s ab` : 'ruht'}`;
      case 'denovo': return `Bildet ${fmt(L.nucDeNovo, 2)} Nukleotide/s · kostet ${fmt(grow * META_VAL.nucAtpShare * l)} ATP/s`;
      case 'qualitaet': return `Enzyme ${fmtFactor(1 + META_VAL.qualPerLevel * l)}: faltet ${fmt(L.foldUse)} Proteine/s → ${fmt(L.enzymeRate)} U/s Enzyme`;
      case 'lipidtropfen': return `Lipide ${fmtFactor(Math.pow(META_VAL.lipidDrop, l))}: ${fmt(L.lipidRate)} Lipide/s`;
      case 'cristae': return `ATP der Atmung ${fmtFactor(cristaeMult(s))}: ${fmt(L.respAtp)} ATP je veratmeter Glukose${L.aminoMito > 0 ? ` · Aminosäuren aus dem Citratzyklus: ${fmt(L.aminoMito)}/s (${fmt((100 * L.aminoMito) / Math.max(1e-9, L.aminoProd), 0)} % der Bildung)` : ''}`;
      case 'anabol': return `Biomasse ${fmtFactor(1 + META_VAL.anabBio * l)} · kostet ${fmt(anabAtpStep() * l)} ATP/s mehr`;
    }
  }

  const metaInStage = (m: (typeof METAS)[number]) => !m.stages || m.stages.includes(stageOf(s));

  function enzyme(id: EnzymeId) {
    const firstCombat = id === 'amylase' && s.prestige.generation === 1;
    if (!buyEnzyme(s, id)) return;
    sfx('milestone');
    if (firstCombat) toast('Die Stärkequelle lockt Konkurrenten an! Neu: Kampf', 'info');
  }

  // ---------- Gärungswege: Vorschau mit Pfeilen (Feedback 58) ----------
  type Arrow = { label: string; dir: 'up' | 'down' | 'same'; text: string };
  function arrow(label: string, now: number, then: number): Arrow {
    const r = now > 0 ? then / now : 1;
    if (Math.abs(r - 1) < 0.005) return { label, dir: 'same', text: '=' };
    const t = fmtFactor(r);
    return { label, dir: r > 1 ? 'up' : 'down', text: t };
  }
  const base = $derived(fermentPreview(s, s.run.ferment ?? 'keine'));
  const previews = $derived(FERMENTS.map((f) => ({ f, p: fermentPreview(s, f.id) })));
  const best = $derived(previews.reduce((a, b) => (b.p.atp > a.p.atp + 1e-9 ? b : a)).f.id);
  function rowFor(id: FermentId): { arrows: Arrow[]; note?: string } {
    const p = previews.find((x) => x.f.id === id)!.p;
    const f = FERMENTS.find((x) => x.id === id)!;
    const cur = FERMENTS.find((x) => x.id === (s.run.ferment ?? 'keine'))!;
    const arrows = [
      arrow('ATP', base.atp, p.atp),
      arrow('Zuckeraufnahme', cur.uptake, f.uptake),
      arrow('Wachstum', cur.growth, f.growth),
      arrow('Schaden', cur.damage, f.damage),
      arrow('Lebenspunkte', cur.hp, f.hp),
    ].filter((a) => a.dir !== 'same' || a.label === 'ATP');
    return { arrows };
  }
</script>


<!-- Flussbild (Feedback 179): jedes Glied mit Rate, Engpass rot; Antippen öffnet darunter den Ausbau -->
<div class="flowmap">
  {#each rows as r, i (r.join())}
    {#if i > 0}<div class="farr" aria-hidden="true">↓</div>{/if}
    <div class="frow" style:--n={r.length}>
      {#each r as n (n)}
        {@const x = nodes[n]}
        <button class="node" class:on={open === n} class:bad={bottleneck === n} class:lim={soft === n} style:--c={RES[x.res].color}
          aria-pressed={open === n} aria-label="{bottleneck === n ? 'Engpass: ' : ''}{x.label}: {x.value}, {x.sub}{contentLine(n) ? `. Enthält ${contentLine(n)}` : ''}" onclick={() => pick(n)}>
          <span class="nl">{bottleneck === n ? 'Engpass · ' : ''}{x.label}{#if x.afford && open !== n}<span class="dot2" aria-hidden="true"></span>{/if}</span>
          <span class="nv num">{x.value}</span>
          <span class="ns">{x.sub}</span>
          {#if contentLine(n)}<span class="nc">{contentLine(n)} ›</span>{/if}
        </button>
      {/each}
    </div>
  {/each}
  <p class="small btext" class:warn={!!bottleneck}>{bottleText}</p>
</div>

<div class="ausbau" data-focus="ausbau">
  {#key open}
  <h2 class="h sec"><Icon id={RES[nodes[open].res].icon} size={24} />{nodes[open].label}</h2>
  <!-- Feedback 181: kurze Statuszeile, darunter sofort die Upgrades des Glieds; Erklärungen einklappbar darunter -->
  <p class="statl small" class:warn={bottleneck === open}>
    <b class="num">{statusOf(open)}</b> · {bottleneck === open ? 'Engpass' : soft === open ? 'begrenzt als Nächstes' : 'kein Engpass'}
  </p>
  {#if energyNode}{@render flussS()}{@render recoS()}{/if}
  {#if helpNode && !(energyNode && levers.length === 0)}{@render helpS()}{/if}
  {#if open === 'nukleotide'}{@render nukS()}{/if}
  {#if open === 'verdauung'}
    {@render enzS()}
  {:else if open === 'energie'}
    {@render metasS('energie', 'Energie')}
    {@render fermentS()}
  {:else if open === 'ribosomen'}
    <div class="jumps">
      <button class="btn ghost small" onclick={() => jumpTo('zelle', 'struct-ribosom')}>{structDef(s, 'ribosom').name} ›</button>
      <button class="btn ghost small" onclick={() => jumpTo('zelle', 'up-ribosom')}>{structDef(s, 'ribosom').name}-Upgrades ›</button>
    </div>
  {:else if open === 'wachstum'}
    <!-- Feedback 191: Anabolismus-Enzyme als Upgrade des Wachstums -->
    {@render metasS('wachstum', 'Wachstum')}
    <div class="jumps">
      <button class="btn ghost small" onclick={() => jumpTo('zelle', 'struct-zytoplasma')}>{structDef(s, 'zytoplasma').name} ›</button>
      <button class="btn ghost small" onclick={() => jumpTo('zelle', 'up-zytoplasma')}>{structDef(s, 'zytoplasma').name}-Upgrades ›</button>
    </div>
  {:else}
    {@render metasS(open, nodes[open].label)}
  {/if}
  {@const hasUp = contentOf(open).nUp > 0}
  <details class="more" open={!hasUp}>
    <summary class="small">{hasUp ? 'Erklärung und Aufschlüsselung' : 'Aufschlüsselung'}</summary>
    {#if open === 'umgebung'}
      {@render quellenS()}
    {:else if open === 'verdauung'}
      {@render quellenS()}
    {:else if open === 'aufnahme'}
      <p class="small muted lead">Transporter in der Membran holen fertige Bausteine aus der Umgebung.</p>
      {@render chainNoteS()}
    {:else if open === 'energie'}
      {@render energieS()}
      {@render chainNoteS()}
      {@render verbrauchS()}
    {:else if open === 'entgiftung'}
      {@render toxS()}
    {:else if open === 'aufbau'}
      <p class="small muted lead">Das Zytoplasma baut Aminosäuren auf{L.aminoMito > 0 ? `, dazu kommen Mitochondrium (${fmt(L.aminoMito)}/s) und Lysosomen (${fmt(L.aminoLyso)}/s)` : ''}; die Ribosomen verknüpfen sie zu Proteinen, die Nukleotidsynthese zweigt einen Teil ab.</p>
      {@render baustoffeS()}
    {:else if open === 'nukleotide'}
      {@render baustoffeS()}
    {:else if open === 'lipide' || open === 'ribosomen' || open === 'vorrat'}
      {@render baustoffeS()}
    {:else if open === 'wachstum'}
      <Membrane>
        <p class="small">Das Zytoplasma setzt Zucker und ATP in Biomasse um: <Amt res="biomasse" value="{fmtMass(L.biomassRate)}/s" strong />. Mehr Zytoplasma, seine Upgrades, Anabolismus-Enzyme und genug ATP lassen die Zelle schneller wachsen.{#if L.bioSer > 0}{' '}Davon kommen <Amt res="biomasse" value="{fmtMass(L.bioSer)}/s" /> aus dem glatten ER, das Membranlipide baut.{/if}</p>
      </Membrane>
      {@render verbrauchS()}
    {/if}
  </details>
  {/key}
</div>

{#snippet helpS()}
  <!-- Feedback 184: alle Hebel gegen den Engpass, auch aus anderen Reitern, dazu die Verbraucher -->
  <div class="help" data-focus="help">
  <Membrane tint={bottleneck === helpNode ? 'rose' : 'paper'}>
    <h3 class="hh" class:calm={bottleneck !== helpNode}>{bottleneck === helpNode ? 'Was hilft' : 'Mehr Aminosäuren'}</h3>
    <div class="levers">
      {#each levers as l (l.key)}
        <div class="lever">
          {#if l.buy}
            <button class="btn rose pbtn" disabled={!l.ok} onclick={l.buy}>
              <span class="pl"><b>{l.label}</b>{#if l.fx} · <span class="gain">{l.fx}</span>{/if}</span>
              <span class="pc"><Amt res={l.res ?? 'protein'} value={l.cost ?? ''} /></span>
            </button>
          {:else}
            <button class="btn ghost small" onclick={l.go}>{l.label} ›</button>
          {/if}
          {#if l.note}<span class="tiny muted">{l.note}</span>{/if}
        </div>
      {:else}
        <p class="small muted">Alle Hebel sind ausgeschöpft.</p>
      {/each}
    </div>
    {#if consumers.length}
      <h4 class="hh2 small">Verbraucher</h4>
      {#each consumers as c (c.name)}
        <div class="cons small"><span class="cn">{c.name}</span><span class="num cv">{c.value} · {fmt(c.share * 100, 0)} %</span></div>
        <Bar value={c.share} color="var(--bad)" height={5} />
      {/each}
    {/if}
  </Membrane>
  </div>
{/snippet}

{#snippet nukS()}
  <!-- Feedback 187: Aminosäuren → Nukleotide → DNA beim Wechsel -->
  <Membrane tint="paper">
    <p class="small flowtxt"><Amt res="aminosaeure" value="Aminosäuren" /> → <Amt res="nukleotid" value="Nukleotide" /> → <Amt res="dna" value="DNA" /> {wechselWort(stageOf(s))}</p>
    <div class="erow small"><span>Vorrat</span><Amt res="nukleotid" value={fmt(s.run.nucleotides)} /></div>
    <div class="erow small"><span>Aus verdauter Beute</span><span class="num">{fmt(Math.max(0, L.nucleotideRate - L.nucDeNovo - L.fremdNuc), 2)}/s</span></div>
    <div class="erow small"><span>Aus abgebauten Fremdgenen</span><span class="num">{fmt(L.fremdNuc, 2)}/s</span></div>
    <div class="erow small"><span>Nukleotidsynthese</span><span class="num">{fmt(L.nucDeNovo, 2)}/s</span></div>
    <div class="erow small" class:warn={L.nucDeNovo > 0}><span>Abzug an Aminosäuren</span><span class="num">{L.nucDeNovo > 0 ? `−${fmt(L.nucDeNovo, 2)}/s` : '–'}</span></div>
    <!-- Punkt 194: Replikationszyklen verbrauchen Nukleotide beim Abschluss -->
    <h4 class="hh2 small">Verbraucher</h4>
    <div class="cons small"><span class="cn">Replikationszyklus {cyc.done + 1}</span><span class="num cv">{cyc.need.nuc.gt(0) ? `${fmt(cyc.need.nuc)} beim Abschluss` : 'braucht noch keine'}</span></div>
    <Bar value={cyc.nuc} color="var(--r-nukleotid)" height={5} />
    <p class="tiny muted">Purine bauen Glycin ganz ein und holen Stickstoff aus Glutamin und Aspartat; Pyrimidine entstehen aus Aspartat und Glutamin. Darum kostet die Nukleotidsynthese Aminosäuren. Jeder Replikationszyklus kopiert das Genom und verbraucht dabei Nukleotide; der Rest kann im Reiter Evolution in „Replikation vorbereiten“ fließen.</p>
  </Membrane>
{/snippet}

{#snippet metasS(n: FlowNode, label: string)}
  {@const ms = metasOf(n)}
  {#if ms.length > 0}
    <BulkBar kinds={['meta', 'metaE']} only={ms.map((m) => m.id)} label="{label}-Upgrades" />
    {#each ms as m (m.id)}{@render meta(m)}{/each}
  {/if}
{/snippet}

{#snippet energieS()}
  <Membrane tint="ochre" pulse>
    <div class="atp">
      <Icon id="atp" size={40} />
      <div class="grow">
        <div class="erow"><span>Bildung (Kapazität)</span><Amt res="atp" value="{fmt(L.atpSupply)}/s" size="md" strong /></div>
        <div class="erow"><span>Bedarf</span><Amt res="atp" value="{fmt(L.atpDemand)}/s" size="md" /></div>
        <div class="erow small"><span>Auslastung</span><b class="num">{fmt(L.atpSupply > 0 ? (100 * L.atpDemand) / L.atpSupply : 0, 0)} %</b></div>
        <Bar value={L.atpDemand > 0 ? Math.min(1, ratio) : 1} color={ratio >= 0.995 ? 'var(--sage)' : 'var(--bad)'} height={12} />
        <div class="status small">
          {#if L.atpDemand <= 0}
            Noch kein Verbrauch.
          {:else if ratio < 0.995}
            <div class="sline warn"><b>Deckung</b><b class="num">{fmt(ratio * 100, 0)} %</b></div>
            <div class="sline warn"><span>Es fehlen</span><b class="num">{fmt(L.atpDemand - L.atpSupply)} ATP/s</b></div>
            Alle Prozesse laufen langsamer.
          {:else if L.atpSupply - L.atpDemand > 0.05}
            <div class="sline ok"><b>Überschuss</b><b class="num">+{fmt(L.atpSupply - L.atpDemand)} ATP/s</b></div>
            Ungenutzt, du kannst mehr Prozesse betreiben.
          {:else}
            <b class="ok">Genau gedeckt:</b> alle Prozesse laufen voll.
          {/if}
        </div>
      </div>
    </div>
    <p class="small muted">
      ATP wird nicht gelagert: Es ist eine Leistung pro Sekunde und wird automatisch auf alle laufenden Prozesse verteilt.
    </p>
  </Membrane>

{/snippet}

{#snippet flussS()}
  <!-- Punkt 236: wo wie viel Energie fließt und wo die Engstelle ist (Vorlage: Energiekette Stufe 1, v0.52.0) -->
  <h3 class="h">Woher das ATP kommt</h3>
  <div data-focus="energy">
  <Membrane tint={short ? 'rose' : 'paper'}>
    <div class="flow">
      <div class="fl" class:lim={!short && bestLink === 'aufnahme'} class:bad={short && bestLink === 'aufnahme'}>
        <span class="fk">Membran-Aufnahme</span><Amt res="glukose" value="{fmt(L.sugarUptake)}/s" />
        <span class="fs tiny">Transport {fmt(L.transportCap)}/s × Nahrung ×{fmt(L.foodMult, 2)}{s.run.enzymes.amylase ? ' (Stärke durch Amylase)' : ', ohne Amylase keine Stärke'}{L.envFactor > 1.08 ? ', gerade reichlich' : L.envFactor < 0.92 ? ', gerade weniger' : ''}</span>
      </div>
      <span class="fa" aria-hidden="true">↓</span>
      {#if mito}
        <div class="fl" class:lim={!short && bestLink === 'umwandlung'} class:bad={short && bestLink === 'umwandlung'}>
          <span class="fk">Mitochondrien (Atmung)</span><Amt res="atp" value="{fmt(L.respired * L.respAtp)}/s" />
          <span class="fs tiny">veratmen {fmt(L.respired)} Glukose/s × {fmt(L.respAtp)} ATP · Kapazität {fmt(L.mitoCap)}/s = {fmt(L.sugarUptake > 0 ? (100 * L.mitoCap) / L.sugarUptake : 0, 0)} % der Aufnahme</span>
        </div>
        <div class="fl">
          <span class="fk">Gärung (Rest)</span><Amt res="atp" value="{fmt(fermented * fermAtp)}/s" />
          <span class="fs tiny">{fermented > 0.0005 ? `${fmt(fermented)} Glukose/s × ${fmt(fermAtp)} ATP` : 'alles wird veratmet'}</span>
        </div>
      {:else}
        <div class="fl" class:lim={!short && bestLink === 'umwandlung'} class:bad={short && bestLink === 'umwandlung'}>
          <span class="fk">Gärung (Glykolyse)</span><Amt res="atp" value="{fmt(L.sugarUptake * L.atpPerGlucose)}/s" />
          <span class="fs tiny">{fmt(L.sugarUptake)} Glukose/s × {fmt(L.atpPerGlucose)} ATP · {FERMENTS.find((f) => f.id === (s.run.ferment ?? 'keine'))?.name}</span>
        </div>
      {/if}
      {#if L.cells.atp > 0}
        <div class="fl"><span class="fk">Energiezellen</span><Amt res="atp" value="+{fmt(L.cells.atp)}/s" /><span class="fs tiny">veratmen eigenen Zucker, Boni schon eingerechnet</span></div>
      {/if}
      {#if glyAtp > 0}
        <div class="fl"><span class="fk">Glykogen</span><Amt res="atp" value="+{fmt(glyAtp)}/s" /><span class="fs tiny">baut {fmt(-L.glyFlow)} Glukose/s ab</span></div>
      {/if}
      {#if geneM > 1.0005 || nadM > 1.0005 || bestLink === 'bonus'}
        <div class="fl" class:lim={!short && bestLink === 'bonus'} class:bad={short && bestLink === 'bonus'}>
          <span class="fk">Boni</span><b class="num">×{fmt(geneM * nadM, 2)}</b>
          <span class="fs tiny">{[geneM > 1.0005 ? `Gene ×${fmt(geneM, 2)}` : '', `NAD⁺-Pool ×${fmt(nadM, 2)}`].filter(Boolean).join(' · ')}</span>
        </div>
      {/if}
      <span class="fa" aria-hidden="true">↓</span>
      <div class="fl out" class:bad={short}>
        <span class="fk">ATP</span><Amt res="atp" value="{fmt(L.atpSupply)}/s" strong />
        <span class="fs tiny">Bedarf {fmt(L.atpDemand)}/s · Auslastung {fmt(L.atpSupply > 0 ? (100 * L.atpDemand) / L.atpSupply : 0, 0)} %</span>
      </div>
    </div>
    <h4 class="hh2 small">Verbraucher (Bedarf)</h4>
    {#each SINKS.filter((x) => sinkVisible(x.id) && L.sinkDemand[x.id] > 0.0005).sort((a, b) => L.sinkDemand[b.id] - L.sinkDemand[a.id]) as k (k.id)}
      {@const share = L.atpDemand > 0 ? L.sinkDemand[k.id] / L.atpDemand : 0}
      <div class="cons small"><span class="cn">{k.name}{#if topSink === k.id}<span class="chip top">größter</span>{/if}</span><span class="num cv">{fmt(L.sinkDemand[k.id])} ATP/s · {fmt(share * 100, 0)} %</span></div>
      <Bar value={share} color={short ? 'var(--bad)' : 'var(--ochre)'} height={5} />
      {#if k.id === 'synthese' && synParts.length > 1}
        {#each synParts as p (p.name)}<div class="cons tiny sub"><span class="cn">{p.name}</span><span class="num cv">{fmt(p.v)} ATP/s</span></div>{/each}
      {/if}
    {/each}
    <p class="small limtext" class:warn={short}>{short ? `ATP fehlt: ${fmt(L.atpDemand - L.atpSupply)}/s. ${limit.text}` : `Kein Mangel. ${limit.text}`}</p>
    {#if alt}<p class="tiny muted alt">{alt} <button class="linkb" onclick={() => jumpTo('stoffwechsel', 'ferment')}>Gärungsweg ›</button></p>{/if}
  </Membrane>
  </div>
{/snippet}

{#snippet recoS()}
  <!-- Punkt 236: jeder Energie-Kauf als Probe-Rechnung; der beste Zuwachs je Kosten „lohnt am meisten“ -->
  <h3 class="h">Was bringt mehr ATP</h3>
  <div data-focus="energy-reco">
  <Membrane tint="paper">
    <div class="recos">
      {#each opts as o (o.id)}
        <button class="reco" class:best={bestOpt === o} onclick={() => jumpTo(o.jump.tab, o.jump.focus)}>
          <span class="rl"><b>{o.label}</b>{#if bestOpt === o}<span class="chip best">lohnt am meisten</span>{/if}<span class="go" aria-hidden="true">›</span></span>
          <span class="rf small"><span class="gain">{pctTxt(o.gain)} ATP</span>{#if o.demandGain > 0.0005}<span class="warn">&nbsp;· Bedarf {pctTxt(o.demandGain)}</span><span class="muted">&nbsp;· Deckung {pctTxt(o.net)}</span>{/if}</span>
          <span class="rc">
            {#if o.swap}<span class="tiny muted">kostenloser Tausch, kein Ausbau</span>
            {:else}{#each o.cost as c (c.res)}<Amt res={COST_RES[c.res]} value={costVal(c)} />{/each}<span class="tiny" class:ok={o.ok} class:faint={!o.ok}>{o.ok ? 'bezahlbar' : `≈ ${secsTxt(o.secs)} Einkommen`}</span>{/if}
          </span>
        </button>
      {:else}
        <p class="small muted">Gerade ist kein Energie-Kauf möglich.</p>
      {/each}
    </div>
    <p class="tiny faint">Probe-Rechnung: Jeder Kauf wird an einer Kopie der Zelle ausprobiert. „Lohnt am meisten“ ist der größte Zuwachs der Deckung je Kosten (Kosten in Zeit gerechnet: Einkommen der Währung, der Vorrat zählt wie 10 min).</p>
  </Membrane>
  </div>
{/snippet}

{#snippet chainNoteS()}
  <p class="tiny faint">Nur die Membran bestimmt die Aufnahme: Transport {fmt(L.transportCap)} Glukose/s × Nahrung {fmt(L.foodMult, 2)} (Stärke nach Amylase, Nährstoffpulse{s3 ? ', giftige Lebensräume mit P450' : ''}{s.run.reach > 0 ? ', Reichweite des Verbunds' : ''}).{#if mito}{' '}Die Mitochondrien veratmen bis {fmt(L.mitoCap)} Glukose/s mit {fmt(L.respAtp)} ATP je Glukose{L.globinMult > 1.001 ? ` (Globine ${fmtFactor(L.globinMult)})` : ''}, den Rest vergärt die Zelle (2 ATP). Ihre Kapazität ist ein Anteil der Aufnahme: Mehr Membran und Amylase vergrößern sie mit. Cristae erhöhen das ATP je Glukose{(s.run.meta.cristae ?? 0) > 0 ? ` (jetzt ${fmtFactor(cristaeMult(s))})` : ''}.{#if s3}{' '}{s.prestige.o2Event ? `Sauerstoffkatastrophe: mehr O₂ in der Umgebung, Kapazität ${fmtFactor(OXY.eventMult)}.` : `Ab Welle ${OXY.eventWave} ändert sich die Umgebung.`}{/if}{/if}{#if L.glyCap > 0}{' '}Glykogen: {fmt(s.run.glycogen)} von {fmt(L.glyCap)} Glukose{#if L.glyFlow < -0.001}, liefert gerade {fmt(-L.glyFlow * L.atpPerGlucose)} ATP/s{/if}.{/if}</p>
{/snippet}


{#snippet toxS()}
    {#if tox && toxNext}
      <h3 class="h sec"><Icon id="toxin" size={22} />Entgiftung</h3>
      <div data-focus="tox">
      <Membrane tint={tox.cover < 0.995 ? 'rose' : 'sage'}>
        <div class="erow"><span>Giftlast: {toxNext.step.name}</span><b class="num">{fmt(tox.load)}/s</b></div>
        <div class="erow small"><span>Entgiftung (glattes ER, P450)</span><b class="num">{fmt(tox.detox)}/s</b></div>
        <Bar value={tox.cover} color={tox.cover < 0.995 ? 'var(--bad)' : 'var(--sage)'} height={10} />
        <div class="sline small" class:warn={tox.cover < 0.995}><b>Deckung</b><b class="num">{fmt(tox.cover * 100, 0)} %</b></div>
        {#if tox.cover < 0.995}<p class="small warn">Ungiftiges bleibt liegen: Die ganze Produktion läuft nur mit {fmt(tox.eff * 100, 0)} %. Mehr glattes ER baut.</p>{/if}
        {#if toxNext.next}<p class="tiny muted">Angekündigt ab Welle {toxNext.next.wave}: {toxNext.next.name}, Last etwa ×{fmt(toxNext.next.load / toxNext.step.load, 1)}.</p>{/if}
        <p class="tiny faint">Mit Cytochrom P450 erschließt die Zelle nährstoffreiche, aber belastete Lebensräume (Nahrung ×{fmt(TOX.envBonus)}, wirkt auf die Aufnahme der Membran). Unter voller Deckung bremst die Giftlast alles bis auf {fmt(TOX.floor * 100, 0)} %.</p>
      </Membrane>
      </div>
    {/if}
{/snippet}

{#snippet verbrauchS()}
  <h3 class="h">Verbrauch</h3>
  <Membrane>
    {#each SINKS.filter((x) => sinkVisible(x.id)) as k (k.id)}
      {@const share = L.atpDemand > 0 ? L.sinkDemand[k.id] / L.atpDemand : 0}
      {@const eco = ecoOf(k.id)}
      <div class="sink">
        <div class="sname">
          <div class="line"><b>{k.name}{#if topSink === k.id && share > 0}<span class="chip top">größter</span>{/if}</b><span class="small muted num"><Amt res="atp" value="{fmt(L.sinkDemand[k.id])}/s" /> · {fmt(share * 100, 0)} %</span></div>
          <span class="small faint">{k.info}</span>
          <Bar value={share} color={topSink === k.id ? 'var(--r-atp)' : 'var(--ochre)'} height={7} />
          {#if eco}
            {#if eco.open && eco.sid}<button class="ecob small" onclick={() => { store.upOpen = { id: eco.sid!, col: 'eco' }; jumpTo('zelle', 'up-' + eco.sid); }}>{eco.text} ›</button>
            {:else}<span class="tiny faint">{eco.text}</span>{/if}
          {/if}
        </div>
      </div>
    {/each}
  </Membrane>

{/snippet}

{#snippet fermentS()}
  <h3 class="h sec"><Icon id="stoffwechsel" size={22} />{mito ? 'Zellatmung' : 'Gärungsweg'}</h3>
  <p class="small muted lead">{mito ? 'Das Mitochondrium verarbeitet das Pyruvat aus der Glykolyse vollständig.' : 'Eine Wahl, kein Upgrade: wie die Zelle das Pyruvat aus der Glykolyse weiterverarbeitet. Wechsel jederzeit kostenlos.'}</p>
  <div data-focus="ferment">
  <Membrane tint={mito ? 'sage' : 'ochre'}>
    {#if mito}
      <p class="small"><b>Zellatmung im Mitochondrium:</b> Pyruvat wird im Citratzyklus vollständig zu CO₂ abgebaut, die Atmungskette baut einen Protonengradienten auf, und die ATP-Synthase gewinnt daraus ATP. Rund <b class="num">{fmt(MITO.atp)}</b> statt 2 ATP pro Glukose, Biomasse <b class="num">{fmtFactor(MITO.biomass)}</b>.</p>
      {#if s3}
        <p class="tiny muted">Das Mitochondrium ist ein einzelnes, dauerhaftes Organell. Ausgebaut wird es über Cristae und Gene (Cytochrom-c-Oxidase, TOM/TIM-Komplex, Mitochondriale Teilung).</p>
      {:else}
        <p class="tiny muted">Die Gärart entfällt. Was die Mitochondrien nicht schaffen, wird nur vergoren (2 ATP); mehr Kapazität bringen Gene des Eukaryoten. Cristae holen mehr ATP aus jeder veratmeten Glukose. Sauerstoff diffundiert frei durch die Membran und ist kein Engpass.</p>
      {/if}
    {:else if !fermentAvailable(s)}
      <p class="small"><span class="need-text">Braucht Amylase</span> (Verdauung) · danach wählst du den Gärungsweg.</p>
    {:else}
      <div class="ferm">
        {#each FERMENTS as f (f.id)}
          {@const row = rowFor(f.id)}
          <button class="fopt" class:on={s.run.ferment === f.id} aria-pressed={s.run.ferment === f.id} onclick={() => chooseFerment(s, f.id)}>
            <span class="fhead"><b>{f.name}</b>{#if s.run.ferment === f.id}<span class="chip cur">gewählt</span>{/if}{#if best === f.id && s.run.ferment !== f.id}<span class="chip best">★ meiste Energie</span>{/if}</span>
            <span class="arrows small">
              {#each row.arrows as a}<span class={a.dir}>{a.label} {a.dir === 'up' ? '↑' : a.dir === 'down' ? '↓' : ''} {a.text}</span>{/each}
            </span>
            {#if row.note}<span class="small warn">{row.note}</span>{/if}
            <span class="tiny muted">{f.info}</span>
          </button>
        {/each}
      </div>
    {/if}
  </Membrane>
  </div>
{/snippet}

{#snippet enzS()}
  <p class="small muted lead">Enzyme, die die Zelle nach außen abgibt: Sie erschließen neue Nahrung und verdauen Beute.</p>
  <BulkBar kinds={['enzLvl']} />
  {#each ENZYMES as e (e.id)}
    {@const has = s.run.enzymes[e.id]}
    {@const avail = enzymeAvailable(s, e.id)}
    <div data-focus="enz-{e.id}">
    <Membrane tint={has ? 'sage' : 'paper'} dim={!avail}>
      <div class="enz">
        <Icon id="enzym" size={34} />
        <div class="grow">
          <h3>{e.name}{#if has ? !enzymeLevelGateObj(s, e.id) && !!quoteEnzymeLevel(s, e.id)?.ok : avail && s.run.proteins.gte(enzymeCost(s, e.id))}<span class="dot2" aria-label="bezahlbar"></span>{/if} {#if has}<span class="small ok">✓ Stufe {enzymeLevel(s, e.id)}</span>{/if}</h3>
          <p class="small muted">{wechselText(stageOf(s), e.info)}</p>
        </div>
      </div>
      {#if avail}
        {@const pv = enzymePreview(s, e.id)}
        <div class="effect small">
          {#each pv.lines as l}
            <div class="eline vrow">
              <span>{l.label === 'Zuckerangebot' ? 'Erreichbarer Zucker' : l.label}</span>
              {#if unitRes[l.unit]}
                {#if has}
                  <Amt res={unitRes[l.unit]} value="{fmt(l.after)}/s" strong />
                {:else}
                  <span class="num"><span class="faint">{fmt(l.before)}/s</span> → <Amt res={unitRes[l.unit]} value="{fmt(l.after)}/s" strong /></span>
                {/if}
              {:else if has}
                <b class="num">{fmt(l.after)} {l.unit}</b>
              {:else}
                <span class="num"><span class="faint">{fmt(l.before)}</span> → <b class:gain={l.after > l.before}>{fmt(l.after)}</b> {l.unit}</span>
              {/if}
            </div>
          {/each}
          {#if pv.note}<div class="faint">{pv.note}</div>{/if}
        </div>
      {/if}
      {#if has}
        {@const lv = enzymeLevel(s, e.id)}
        {@const q = quoteEnzymeLevel(s, e.id)}
        {@const gate = enzymeLevelGateObj(s, e.id)}
        {#if q && gate}
          <GateButton {gate}><Amt res="protein" value={fmt(q.cost)} /></GateButton>
        {:else if q}
          <div class="brow">
          <button class="btn rose pbtn" disabled={!q.ok} onclick={() => buyEnzymeLevel(s, e.id) && sfx('buy')}>
            <span class="pl"><b class="gain">{fmtFactor(e.lvl.mult)}</b> {e.lvl.label}</span>
            <span class="pc"><Amt res="protein" value={fmt(q.cost)} /><span class="lvl">Stufe {lv} → {lv + 1}{#if enzymePower(s, e.id) > 1} · jetzt {fmtFactor(enzymePower(s, e.id))}{/if}</span></span>
          </button>
          </div>
        {/if}
      {:else if avail}
        <button class="btn rose" disabled={s.run.proteins.lt(enzymeCost(s, e.id))} onclick={() => enzyme(e.id)}>
          Bilden · <Amt res="protein" value={fmt(enzymeCost(s, e.id))} />
        </button>
      {:else}
        <GateButton gate={{ type: 'wave', level: e.requiresWave }}><Amt res="protein" value={fmt(enzymeCost(s, e.id))} /></GateButton>
      {/if}
    </Membrane>
    </div>
  {/each}

{/snippet}

{#snippet quellenS()}
  <h3 class="h">Nährstoffquellen</h3>
  <Membrane>
    <ul class="sources small">
      <li><Icon id="glukose" size={22} /> Glukose <span class="ok">nutzbar</span></li>
      <li><Icon id="staerke" size={22} /> Stärke {#if s.run.enzymes.amylase}<span class="ok">nutzbar</span>{:else}<span class="faint">braucht Amylase</span>{/if}</li>
      <li><Icon id="beutereste" size={22} /><span class="sx">Beutereste {#if s.run.enzymes.nuklease}<span class="ok">werden zu Nukleotiden verdaut</span>{:else}<span class="faint">braucht Nukleasen</span>{/if}</span><span class="sv num"><Amt res="beutereste" value={fmt(s.run.loot)} />{#if L.lootDigest > 0}<span class="tiny">−{fmt(L.lootDigest)}/s</span>{/if}</span></li>
      <!-- sichtbar, sobald es Jägerzellen gibt, nicht erst ab Abbau > 0 (Feedback 167: Zeile springt sonst) -->
      {#if L.fremdNuc > 0 || s.run.creatures > 0}<li><Icon id="fremdgen" size={22} /><span class="sx">Fremdgene <span class:ok={L.fremdNuc > 0} class:faint={L.fremdNuc <= 0}>überzählige werden zu Nukleotiden abgebaut</span></span><span class="sv num" class:ok={L.fremdNuc > 0} class:faint={L.fremdNuc <= 0}>+{fmt(L.fremdNuc)}/s</span></li>{/if}
      {#if stageOf(s) >= 2}
        <li><Icon id="lipid" size={22} /><span class="sx">Fettsäuren {#if s.run.structures.fettsaeure.count > 0}<span class="ok">werden aufgenommen</span>{:else}<span class="faint">brauchen Fettsäure-Transporter</span>{/if}</span>{#if s.run.structures.fettsaeure.count > 0}<span class="sv num ok">{fmt(L.lipidRate)}/s</span>{/if}</li>
        {#if s3}
          <li><Icon id="sauerstoff" size={22} /><span class="sx">Sauerstoff <span class="ok">wird veratmet</span></span><span class="sv num ok">{fmt(L.o2Used)}/s</span></li>
          {#if s.run.structures.lysosom?.count > 0}<li><Icon id="hydrolase" size={22} /> Lysosomen <span class="ok">verdauen Beutereste schneller</span></li>{/if}
          <li class="faint"><Icon id="sauerstoff" size={22} /> Licht … später</li>
        {:else}
          <li class="faint"><Icon id="sauerstoff" size={22} /> Sauerstoff, Licht … später</li>
        {/if}
      {:else}
        <li class="faint"><Icon id="sauerstoff" size={22} /> Lipide, Sauerstoff, Licht … später</li>
      {/if}
    </ul>
  </Membrane>
{/snippet}

{#snippet baustoffeS()}
  <h3 class="h">Baustoffe</h3>
  <Membrane tint="rose">
    <div class="res">
      <div><Amt res="aminosaeure" value={fmt(s.run.amino)} size="md" strong /> Aminosäuren
        <span class="small num" class:gain={L.aminoProd + L.aminoImport >= L.riboMax} class:warn={L.aminoProd + L.aminoImport < L.riboMax}>Bilanz {fmt(L.aminoProd + L.aminoImport - L.riboMax)}/s</span></div>
      {#if L.aminoAtt > 1.001}<div class="small muted">Attenuation (<i>trpL</i>) fährt die Synthese gerade {fmtFactor(L.aminoAtt)} hoch.</div>{/if}
      <div><Amt res="protein" value={fmt(s.run.proteins)} size="md" strong /> Proteine <span class="small muted num">+{fmt(L.proteinRate)}/s</span></div>
      {#if stageOf(s) >= 2}
        <div><Amt res="lipid" value={fmt(s.run.lipids)} size="md" strong /> Lipide <span class="small muted num">+{fmt(L.lipidRate)}/s</span></div>
      {/if}
      {#if s3 && (s.run.structures.lysosom?.count ?? 0) > 0}
        <div><Amt res="hydrolase" value={fmt(s.run.hydrolases)} size="md" strong /> Hydrolasen <span class="small muted num">+{fmt(L.hydroRate)}/s</span></div>
      {/if}
      {#if s.run.enzymes.nuklease || s.run.meta.denovo > 0 || L.fremdNuc > 0 || s.run.creatures > 0}
        <div><Amt res="nukleotid" value={fmt(s.run.nucleotides)} size="md" strong /> Nukleotide <span class="small muted num">+{fmt(L.nucleotideRate, 2)}/s</span></div>
      {/if}
    </div>
    <p class="small muted">Aminosäuren je Protein: aktuell {fmtRatio(aminoPerProtein(s))}, bestenfalls {fmtRatio(PROD.aminoPerProtein)}{aminoPerProtein(s) <= PROD.aminoPerProtein ? ' (erreicht)' : ''}. Genauere Translation, Plasmide, Paraloge Gene und groEL verbessern das Verhältnis.{#if stageOf(s) >= 2} Lipide sind Baumaterial: Membran-Strukturen brauchen ab dem 10. Stück zusätzlich Lipide.{/if}</p>
  </Membrane>
{/snippet}

{#snippet meta(m: (typeof METAS)[number])}
  {@const lvl = s.run.meta[m.id]}
  {@const q = quoteMeta(s, m.id)}
  {@const gate = m.gate && gateMissing(s, m.gate) ? m.gate : null}
  <div data-focus="meta-{m.id}">
  <Membrane tint={lvl > 0 ? 'sage' : 'paper'} dim={!!gate}>
    <div class="enz">
      <Icon id={m.id === 'glykogen' ? 'glukose' : m.id === 'denovo' ? 'nukleotid' : m.id === 'qualitaet' ? 'chaperon' : m.id === 'lipidtropfen' ? 'lipid' : m.group === 'mito' ? 'mito' : 'aminosaeure'} size={34} />
      <div class="grow">
        <h3>{m.name}{#if !gate && q.ok && q.n > 0}<span class="dot2" aria-label="bezahlbar"></span>{/if} {#if lvl > 0}<span class="small ok">Stufe {lvl}{m.max ? `/${m.max}` : ''}</span>{/if}</h3>
        <p class="small muted">{wechselText(stageOf(s), `${m.short}. ${m.info}`)}</p>
        {#if lvl > 0}<div class="small">{metaNow(m.id)}</div>{/if}
        {#if m.knick && lvl >= m.knick}<div class="tiny faint">ab Stufe {m.knick} schwächer und teurer</div>{/if}
      </div>
    </div>
    {#if gate}
      <GateButton {gate}><Amt res={metaRes(m.id)} value={fmt(q.cost)} /></GateButton>
    {:else if q.n === 0}
      <span class="small ok">✓ voll ausgebaut</span>
    {:else}
      <div class="brow">
      <button class="btn rose pbtn" disabled={!q.ok} onclick={() => buyMeta(s, m.id) && sfx('buy')}>
        <span class="pl"><b class="gain">{metaFx(m.id)}</b></span>
        <span class="pc"><Amt res={metaRes(m.id)} value={fmt(q.cost)} /><span class="lvl">Stufe {lvl} → {lvl + 1}</span></span>
      </button>
      </div>
    {/if}
  </Membrane>
  </div>
{/snippet}

<style>
  /* Kaufknopf und Auto-Schalter nebeneinander (Punkt 206) */
  .brow { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .brow > :global(.btn) { flex: 1 1 auto; min-width: 0; }
  /* Flussbild (Feedback 179) */
  .flowmap { display: flex; flex-direction: column; gap: 2px; margin: 0 0 6px; }
  .frow { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 6px; }
  .farr { text-align: center; color: var(--ink-3); font-weight: 700; line-height: 1; height: 14px; font-size: 0.85rem; }
  .node {
    position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 0; min-width: 0; min-height: 56px;
    text-align: left; padding: 5px 9px; border-radius: 14px;
    border: 1.3px solid color-mix(in srgb, var(--c) 45%, var(--line-soft));
    background: color-mix(in srgb, var(--c) 8%, var(--paper-2)); color: var(--ink);
  }
  .node.on { border-color: var(--c); box-shadow: 0 0 0 2px color-mix(in srgb, var(--c) 35%, transparent); }
  .node.lim { border-color: var(--warn); }
  .node.bad { border: 2px solid var(--bad); background: color-mix(in srgb, var(--bad) 12%, var(--paper-2)); }
  .node.bad .nl { color: var(--bad); }
  .nl { font-size: 0.72rem; font-weight: 700; color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .nv { font-size: 0.95rem; font-weight: 700; color: var(--c); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .ns { font-size: 0.68rem; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .dot2 { display: inline-block; margin-left: 5px; width: 8px; height: 8px; border-radius: 50%; background: var(--r-atp); vertical-align: middle; }
  .btext { margin: 6px 2px 0; font-weight: 600; color: var(--good); min-height: 2.6em; }
  .btext.warn { color: var(--bad); }
  .ausbau { scroll-margin-top: 8px; }
  .h { margin: 14px 2px 8px; }
  .sec { display: flex; align-items: center; gap: 6px; }
  .lead { margin: -4px 2px 10px; }
  .atp { display: flex; gap: 12px; align-items: center; }
  .grow { flex: 1; min-width: 0; }
  .erow { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; font-weight: 600; }
  .status { margin-top: 6px; }
  .sline { display: flex; justify-content: space-between; gap: 8px; }
  .warn { color: var(--bad); }
  .flow { display: flex; flex-direction: column; gap: 2px; }
  .limit { color: var(--bad); font-weight: 600; }
  .line { display: flex; justify-content: space-between; gap: 8px; }
  .effect { background: var(--paper); border: 1px dashed var(--ink-3); border-radius: 14px; padding: 8px 10px; margin: 0 0 10px; display: grid; gap: 4px; }
  .eline { align-items: center; }
  .gain { color: var(--good); }
  .sink { display: flex; gap: 10px; align-items: center; padding: 8px 0; }
  .sink + .sink { border-top: 1px dashed var(--ink-3); }
  .sname { flex: 1; display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .res { display: flex; flex-direction: column; gap: 8px; }
  /* eine feste Zeile je Baustoff (Feedback 167) */
  .res > div { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; white-space: nowrap; overflow: hidden; }
  .enz { display: flex; gap: 10px; }
  .enz p { margin: 4px 0 8px; }
  .ok { color: var(--good); font-weight: 600; }
  .sources { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  /* Quellen: Text links (darf umbrechen), Wert rechts in fester Spalte (Feedback 167) */
  .sources li { display: flex; align-items: center; gap: 8px; }
  .sx { flex: 1; min-width: 0; }
  .sv { flex: none; min-width: 6em; display: flex; flex-direction: column; align-items: flex-end; text-align: right; white-space: nowrap; }
  .btn { display: inline-flex; align-items: center; gap: 4px; }
  .ferm { display: grid; gap: 8px; }
  .fopt { text-align: left; display: grid; gap: 3px; background: var(--paper-2); border: 1.5px solid var(--line-soft); border-radius: 16px; padding: 8px 12px; }
  .fopt.on { border-color: var(--r-atp); background: var(--ochre-soft); box-shadow: 0 0 10px color-mix(in srgb, var(--r-atp) 40%, transparent); }
  .fhead { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .chip { font-size: 0.7rem; font-weight: 700; border-radius: 99px; padding: 0 7px; border: 1px solid currentColor; }
  .chip.cur { color: var(--r-atp); }
  .chip.best { color: var(--good); }
  .arrows { display: flex; flex-wrap: wrap; gap: 2px 10px; font-weight: 700; }
  .arrows .up { color: var(--good); }
  .arrows .down { color: var(--bad); }
  .arrows .same { color: var(--ink-3); font-weight: 500; }
  .tiny { font-size: 0.75rem; line-height: 1.35; }
  .need-text { color: var(--r-atp-low); font-weight: 700; }
  .limtext { margin: 8px 0 4px; font-weight: 600; }
  .flow { display: flex; flex-direction: column; align-items: stretch; gap: 2px; }
  .fl { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 1px 8px; padding: 5px 9px; border: 1.3px solid var(--line-soft); border-radius: 12px; }
  .fl .fk { font-size: 0.8rem; font-weight: 700; color: var(--ink-2); }
  .fl .fs { grid-column: 1 / -1; color: var(--ink-3); }
  .fl.lim { border-color: var(--warn); box-shadow: 0 0 0 2px color-mix(in srgb, var(--warn) 30%, transparent); }
  .fl.bad { border-color: var(--bad); box-shadow: 0 0 0 2px color-mix(in srgb, var(--bad) 35%, transparent); }
  .fl.out { border-style: dashed; }
  .fl.out.bad { border-style: solid; }
  .fa { text-align: center; color: var(--ink-3); font-weight: 700; line-height: 1; }
  .cons.sub { padding-left: 12px; color: var(--ink-3); margin-top: 1px; }
  .recos { display: flex; flex-direction: column; gap: 6px; }
  .reco { display: flex; flex-direction: column; align-items: stretch; gap: 2px; text-align: left; padding: 7px 10px; border: 1.3px solid var(--line-soft); border-radius: 12px; background: transparent; color: inherit; font: inherit; cursor: pointer; min-height: 44px; }
  .reco.best { border-color: var(--good); box-shadow: 0 0 0 2px color-mix(in srgb, var(--good) 30%, transparent); }
  .reco .rl { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .reco .go { margin-left: auto; color: var(--ink-3); font-weight: 700; }
  .reco .rc { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .jumps { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
  .alt { margin: 0 0 6px; }
  .linkb { background: none; border: none; padding: 0; color: var(--ink-2); text-decoration: underline; font: inherit; min-height: 0; }
  .jumps .btn { min-height: 34px; padding: 3px 10px; }
  .chip.top { white-space: nowrap; margin-left: 6px; color: var(--r-atp); font-family: var(--sans); }
  .ecob { background: none; border: none; padding: 2px 0; color: var(--good); font-weight: 600; text-align: left; justify-self: start; }
  /* Inhaltszeile (Feedback 181): darf in zwei Zeilen umbrechen; ändert sich nur mit neuen Upgrades, nicht mit Werten */
  .nc { font-size: 0.66rem; font-weight: 600; line-height: 1.2; color: color-mix(in srgb, var(--c) 70%, var(--ink-2)); max-width: 100%; margin-top: 2px;
    display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .statl { margin: -4px 2px 10px; color: var(--ink-2); }
  .statl.warn b, .statl.warn { color: var(--bad); }
  .more { margin: 10px 0 4px; }
  .more > summary { cursor: pointer; color: var(--ink-2); font-weight: 600; padding: 8px 2px; min-height: 36px; list-style: none; }
  .more > summary::before { content: '▸ '; }
  .more[open] > summary::before { content: '▾ '; }
  .help { margin-bottom: 10px; }
  .hh { margin: 0 0 6px; color: var(--bad); }
  .hh.calm { color: var(--ink); }
  .flowtxt { margin: 0 0 8px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
  .hh2 { margin: 10px 0 4px; color: var(--ink-2); }
  .levers { display: flex; flex-direction: column; gap: 6px; }
  .lever { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; }
  .lever .btn { max-width: 100%; }
  .lever .btn.small { min-height: 34px; padding: 3px 10px; }
  .cons { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; }
  .cn { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cv { flex: none; }
</style>

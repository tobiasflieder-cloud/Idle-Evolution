// Was eine Struktur gerade tut, als Text für Kachel und Upgrade-Tabelle (aus dem Zellreiter, v0.73.0)
import { DIGEST, GOLGI, PROD, type StructureDef } from '../core/data';
import { nukDnaPer, trpLRiboGain } from '../core/actions';
import { fighterName, geneMult, globinDetox, golgiBonus, golgiWork, phagoSize, plasmidBonus, preyMult, stageOf, structMult } from '../core/tick';
import { fmt, fmtFactor, fmtMass } from '../core/num';
import type { GameState } from '../core/state';
import type { ResId } from './resources';
import { wechselWort } from './wechsel';

/** Was das Zytoplasma selbst bildet, ohne Fresszellen und ohne die Beiträge der Organellen (Punkt 288) */
export const zytoBio = (s: GameState) => s.live.biomassRate.sub(s.live.cells.bio).sub(s.live.bioSer);
export const zytoAmino = (s: GameState) => s.live.aminoProd - s.live.aminoMito - s.live.aminoLyso;

/** Womit die Zelle mehr Aminosäuren bildet: ab Stufe 3 auch Cristae und Lysosomen (Punkt 288) */
export const aminoHelp = (s: GameState) => (stageOf(s) >= 3 ? 'mehr Zytoplasma, Cristae, Lysosomen' : 'mehr Zytoplasma');

/** Wirkungen ohne eigene Ressource oder als Faktor (Punkt 301): Marke mit Piktogramm, Name und Wert */
export const FX = {
  enzym: { label: 'Enzyme', icon: 'enzym', c: 'r-enzym' },
  atp: { label: 'ATP', icon: 'atp', c: 'r-atp' },
  dna: { label: 'DNA', icon: 'dna', c: 'r-dna' },
  reste: { label: 'Reste', icon: 'beutereste', c: 'r-beutereste' },
  fremdgen: { label: 'Fremdgene', icon: 'fremdgen', c: 'r-fremdgen' },
  produktion: { label: 'Produktion', icon: 'plasmid', c: 'r-biomasse' },
  schaden: { label: 'Schaden', icon: 'kampf', c: 'rose' },
  gift: { label: 'Gift', icon: 'toxin', c: 'rose' },
  entgiftung: { label: 'Entgiftung', icon: 'kapsel', c: 'sage' },
  verdauung: { label: 'Verdauung', icon: 'fress', c: 'r-hydrolase' },
} as const;
export type FxId = keyof typeof FX;
export type Mark = { res: ResId; value: string } | { fx: FxId; value: string };

/** Entgiftung des glatten ER in Prozent der Giftlast, null = noch nicht aktiv */
const detoxPct = (s: GameState) => ((s.prestige.genes.p450 ?? 0) > 0 ? `${fmt(Math.min(s.live.toxCover, 9.99) * 100, 0)} %` : null);
/** Lysosomen verdauen Verschlungenes besser (nur mit Phagozytose) */
const digestPct = (s: GameState) => (phagoSize(s) > 0 ? `+${fmt(DIGEST.perLyso * (s.run.structures.lysosom?.count ?? 0) * 100, 0)} %` : null);

/**
 * Alle Wirkungen einer Struktur für die Kachel (Punkt 301, v0.78.0), in höchstens zwei Zeilen. Regel: Was in der
 * Erklärung (`effectOf`) als Wirkung steht, steht auch hier; die Erklärung sagt nur, wie es zustande kommt.
 */
export function mainEffect(s: GameState, d: StructureDef): Mark[][] {
  const L = s.live;
  const st = s.run.structures[d.id];
  switch (d.id) {
    case 'zytoplasma': return [[{ res: 'biomasse', value: `${fmtMass(zytoBio(s))}/s` }, { res: 'aminosaeure', value: `${fmt(zytoAmino(s))}/s` }], ...(L.lipidZyto > 0 ? [[{ res: 'lipid' as const, value: `${fmt(L.lipidZyto)}/s` }]] : [])];
    case 'membran': return [[{ res: 'glukose', value: `${fmt(L.sugarUptake)}/s` }]];
    case 'ribosom': return [[{ res: 'protein', value: `${fmt(L.proteinRate)}/s` }]];
    case 'geissel': { const v = fmtFactor(preyMult(s)); return [[{ fx: 'reste', value: v }], [{ fx: 'fremdgen', value: v }]]; }
    case 'plasmid': return [[{ fx: 'produktion', value: fmtFactor(1 + plasmidBonus(s)) }]];
    case 'nukleoid': return [[{ fx: 'dna', value: fmtFactor(1 + st.count * nukDnaPer(s)) }]];
    case 'chaperon': return [[{ res: 'enzym', value: `+${fmt(L.enzymeRate)}/s` }]];
    case 'fettsaeure': return [[{ res: 'lipid', value: `${fmt(L.lipidTrans)}/s` }]];
    case 'golgi': { const g = golgiBonus(s); return [[{ fx: 'enzym', value: fmtFactor(g.enz) }], [{ fx: 'schaden', value: fmtFactor(g.dmg) }]]; }
    case 'globin': return [[{ fx: 'atp', value: fmtFactor(L.globinMult) }], [{ fx: 'gift', value: fmtFactor(globinDetox(s)) }]];
    case 'lysosom': { const v = digestPct(s); return [[{ res: 'hydrolase', value: `${fmt(L.hydroRate)}/s` }, { res: 'aminosaeure', value: `${fmt(L.aminoLyso)}/s` }], ...(v ? [[{ fx: 'verdauung' as const, value: v }]] : [])]; }
    case 'ser': { const v = detoxPct(s); return [[{ res: 'lipid', value: `${fmt(L.lipidSer)}/s` }, { res: 'biomasse', value: `${fmtMass(L.bioSer)}/s` }], ...(v ? [[{ fx: 'entgiftung' as const, value: v }]] : [])]; }
  }
}

export type Seg = string | { res: ResId; value: string };
/** Hinweis: fester Satz, Live-Zahl getrennt an fester Stelle (Feedback 81); rot nur bei echten Problemen; `tip` = Ausbau-Möglichkeit, `neutral` = Info (Feedback 101) */
export type Hint = string | { text: string; label?: string; value?: string; neutral?: boolean; tip?: boolean };
/**
 * Was die Struktur gerade tut, als Satz aus Text und farbigen Kästchen.
 * Regel: ein Kästchen enthält immer nur eine Menge; Kapazitäten stehen als Text daneben.
 */
export function effectOf(s: GameState, d: StructureDef): { segs: Seg[]; hint?: Hint } {
  const stage = stageOf(s);
  const st = s.run.structures[d.id];
  const L = s.live;
  const em = d.eff ? Math.pow(d.eff.mult, st.eff) : 1;
  switch (d.id) {
    case 'zytoplasma': {
      // Bei voller Energie: die Bildung geteilt durch den Anteil, den das Wachstum an ATP bekommt
      const own = zytoBio(s);
      const full = own.toNumber() / Math.max(0.01, L.sinkEff.wachstum);
      const short = L.sinkEff.wachstum < 0.99;
      return {
        segs: ['Bildet ', { res: 'biomasse', value: `${fmtMass(own)}/s` }, ' · ', { res: 'aminosaeure', value: `${fmt(zytoAmino(s))}/s` }, ...(L.lipidZyto > 0 ? [' · ', { res: 'lipid' as const, value: `${fmt(L.lipidZyto)}/s` }] : [])],
        hint: short ? { text: 'Es fehlt ATP. Details im Stoffwechsel.', label: 'Bei voller Energie', value: `${fmtMass(full)}/s` } : undefined,
      };
    }
    case 'membran': {
      // Punkt 223: Nur die Membran treibt die Energie; die Nahrung (Stärke, Pulse) wirkt als Faktor
      return {
        segs: ['Aufgenommen: ', { res: 'glukose', value: `${fmt(L.sugarUptake)}/s` }, ` · Transport ${fmt(L.transportCap)}/s × Nahrung ${fmt(L.foodMult, 2)}`],
      };
    }
    case 'ribosom': {
      const cap = { res: 'aminosaeure' as ResId, value: `${fmt(L.riboMax)}/s` };
      const got = { res: 'aminosaeure' as ResId, value: `${fmt(L.aminoUse)}/s` };
      if (L.riboLimit === 'amino') {
        // Feedback 197: Mit trpL unter der Obergrenze zieht die Bildung mit, ein Ribosom mehr bringt noch etwas
        const tg = trpLRiboGain(s);
        return {
          segs: ['Könnten ', cap, ' verarbeiten, bekommen aber nur ', got, ' Aminosäuren.'],
          hint: tg
            ? { text: `trpL gleicht den Mangel teilweise aus (Attenuation jetzt ${fmtFactor(tg.att)}, bis ×${fmt(tg.max, 0)}).`, label: 'Ein Ribosom mehr', value: `+${fmt(tg.gain * 100, 1)} % Proteine`, neutral: true }
            : (s.prestige.genes.trpL ?? 0) > 0
              ? `Mehr Ribosomen bringen gerade nichts, trpL ist am Limit. Hilft: ${aminoHelp(s)} oder Aminosäure-Transporter.`
              : `Mehr Ribosomen bringen gerade nichts. Hilft: ${aminoHelp(s)}, Aminosäure-Transporter oder das Gen trpL.`,
        };
      }
      if (L.riboLimit === 'atp') return {
        segs: ['Könnten ', cap, ' verarbeiten, schaffen wegen ATP-Mangel nur ', got, '.'],
        hint: 'Hilft: mehr ATP erzeugen (Details im Stoffwechsel).',
      };
      return { segs: ['Arbeiten voll: ', got, ' Aminosäuren → ', { res: 'protein', value: `${fmt(L.proteinRate)}/s` }, ' Proteine'] };
    }
    case 'geissel': {
      // Punkt 223: Chemotaxis zur Beute: mehr Beutereste und Fremdgene je Sieg
      const ms = structMult(s, 'geissel', 'loot');
      const full = (1 + PROD.geisselPrey * st.count * em * geneMult(s, 'dynein')) * ms;
      return {
        segs: [`Beute je Sieg ${fmtFactor(preyMult(s))}: mehr `, { res: 'beutereste', value: 'Beutereste' }, ' und ', { res: 'fremdgen', value: 'Fremdgene' }, ms > 1 ? ` · davon ${fmtFactor(ms)} aus Meilensteinen und Spezial` : ''],
        hint: L.sinkEff.bewegung < 0.99 ? { text: 'Es fehlt ATP: Die Geißeln schlagen schwächer.', label: 'Bei voller Energie', value: fmtFactor(full) } : undefined,
      };
    }
    case 'plasmid': return { segs: [`Produktion ${fmtFactor(1 + plasmidBonus(s))}`] };
    case 'chaperon': {
      // Höchstens die Hälfte der neuen Proteine wird gefaltet (Feedback 93)
      const half = L.proteinRate * PROD.foldShareMax;
      const can = L.foldMax * L.sinkEff.faltung;
      return {
        segs: ['Falten ', { res: 'protein', value: `${fmt(L.foldUse)}/s` }, ' zu ', { res: 'enzym', value: `${fmt(L.enzymeRate)}/s` }, ` · Kapazität ${fmt(L.foldMax)}/s`, ...(L.foldUse > 0 ? [` · ${fmt(L.enzymeRate / L.foldUse, 1)} U je gefaltetem Protein`] : [])],
        hint: L.sinkEff.faltung < 0.99 && can < half * 0.98
          ? 'Es fehlt ATP: Die Chaperone arbeiten langsamer.'
          : L.foldMax < half * 0.98
            ? { text: 'So viele Proteine könnten Chaperone falten (höchstens die Hälfte der neuen). Mehr Chaperone bringen mehr Enzyme.', label: 'Ausbau möglich', value: `bis ${fmt(half)}/s (jetzt ${fmt(L.foldUse)}/s)`, tip: true }
            : half > 0 ? { text: 'Mehr Enzyme gibt es nur mit mehr Ribosomen.', label: 'Falten die Hälfte aller neuen Proteine', value: 'Höchstwert', neutral: true } : undefined,
      };
    }
    case 'nukleoid': return { segs: [`DNA ${wechselWort(stage)} ${fmtFactor(1 + st.count * nukDnaPer(s))}`] };
    case 'fettsaeure': {
      return {
        segs: ['Nehmen auf: ', { res: 'lipid', value: `${fmt(L.lipidTrans)}/s` }, ` · aus dem Zytoplasma ${fmt(L.lipidZyto)}/s`],
        hint: L.sinkEff.synthese < 0.99 ? 'Es fehlt ATP: Die Transporter arbeiten langsamer.' : undefined,
      };
    }
    case 'golgi': {
      const g = golgiBonus(s);
      return { segs: [`Enzyme ${fmtFactor(g.enz)} · Schaden der ${fighterName(stageOf(s))}n ${fmtFactor(g.dmg)}`, ` · je Stapel +${fmt(GOLGI.enzPer * golgiWork(s) * 100, 1)} % / +${fmt(GOLGI.dmgPer * golgiWork(s) * 100, 1)} %`] };
    }
    case 'globin': {
      // Punkt 223: Globine wirken immer: mehr ATP je veratmeter Glukose
      return {
        segs: ['ATP je veratmeter Glukose ', { res: 'atp', value: fmt(L.respAtp, 1) }, ` (${fmtFactor(L.globinMult)}) · Schaden giftiger Gegner ${fmtFactor(globinDetox(s))} · feste Schritte je Meilenstein`],
        hint: L.respired < L.sugarUptake * 0.98 ? { text: 'Ein Teil des Zuckers wird nur vergoren: Die Globine wirken auf den veratmeten Teil. Mehr Kapazität bringen die Gene Cytochrom-c-Oxidase, TOM/TIM und Mitochondriale Teilung.', neutral: true } : undefined,
      };
    }
    case 'lysosom':
      return {
        segs: ['Bilden ', { res: 'hydrolase', value: `${fmt(L.hydroRate)}/s` }, ' aus ', { res: 'protein', value: `${fmt(L.lysoProtein)}/s` }, ' Proteinen · Autophagie: ', { res: 'aminosaeure', value: `${fmt(L.aminoLyso)}/s` }, ` (${fmt((100 * L.aminoLyso) / Math.max(1e-9, L.aminoProd), 0)} % der Bildung)`, digestPct(s) ? ` · Verdauung verschlungener Beute ${digestPct(s)}` : ''],
        hint: L.sinkEff.synthese < 0.99 ? 'Es fehlt ATP: Die Protonenpumpen arbeiten langsamer.' : undefined,
      };
    case 'ser': {
      const cov = L.toxCover;
      return {
        segs: ['Bildet ', { res: 'lipid', value: `${fmt(L.lipidSer)}/s` }, ' · Membranen fürs Wachstum: ', { res: 'biomasse', value: `${fmtMass(L.bioSer)}/s` }, ` (${fmt((100 * L.bioSer) / Math.max(1e-9, L.biomassRate.toNumber()), 0)} % der Bildung)`, detoxPct(s) ? ` · Entgiftung ${detoxPct(s)}` : ''],
        hint: L.toxLoad > 0 && cov < 0.99 ? `Giftstoffe bremsen die Zelle auf ${fmt(L.toxEff * 100, 0)} %. Mehr glattes ER entgiftet mehr.` : undefined,
      };
    }
  }
}

/** Hinweis als ein Satz */
export function hintText(h: Hint | undefined): string {
  return !h ? '' : typeof h === 'string' ? h : `${h.label ? `${h.label}: ${h.value}. ` : ''}${h.text}`;
}
/** Echtes Problem (rot), nicht nur Info oder Tipp */
export function hintBad(h: Hint | undefined): boolean {
  return !!h && (typeof h === 'string' || (!h.neutral && !h.tip));
}
/** Echtes Problem in wenigen Wörtern für die Kachel; der ganze Satz steht in der Erklärung */
export function tileWarn(s: GameState, d: StructureDef, h: Hint | undefined): string {
  if (!hintBad(h)) return '';
  if (d.id === 'ribosom' && s.live.riboLimit === 'amino') return 'Zu wenig Aminosäuren';
  if (d.id === 'ribosom' || hintText(h).includes('fehlt ATP')) return 'Zu wenig ATP';
  return d.id === 'ser' ? 'Giftstoffe bremsen' : hintText(h);
}

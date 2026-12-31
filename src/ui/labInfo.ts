// Wirkung der Labor-Ausbauten in einer Zeile (Punkt 293, v0.76.0): Gesamtwirkung („Biomasse ×1,64“) und Zuwachs je
// Stufe („+0,7 %“). Meilensteine stehen nur in der Erklärung.
import { LAB_CAP, SYNTH_UP, isLong, nextMilestone, upMultAt, type SynthUpId } from '../core/synth';
import { fmtFactor } from '../core/num';

/** Kurze Namen für die eine Zeile; der volle Name steht in der Erklärung */
export const LAB_SHORT: Partial<Record<SynthUpId, string>> = {
  plaetze: 'Syntheseplatz', tempo: 'Synthese-Enzyme', ertrag: 'Weniger Abfall', methyl: 'Methionin-Synth.',
  glykolyse: 'Glykolyse', acetyl: 'N-Acetylierung', carboxylase: 'Acetyl-CoA-Carb.',
  pdh: 'Pyruvat-DH', acp: 'Acyl-Carrier', sdh: 'Succinat-DH', shmt: 'Serin-HMT',
};
export const labName = (id: SynthUpId): string => LAB_SHORT[id] ?? SYNTH_UP[id].name;

/** Worauf der Ausbau wirkt */
const LABEL: Record<SynthUpId, string> = {
  plaetze: 'Plätze', tempo: 'Tempo', ertrag: 'Ertrag', auto: 'startet Aufträge neu', wegBiotin: 'Auftrag Biotin', wegB6: 'Auftrag Vitamin B6', wegFolat: 'Auftrag Folat',
  glykolyse: 'Biomasse', nadpool: 'ATP', ero1: 'Enzyme', acetyl: 'Proteine', cytochrom: 'LP Jägerzellen', carboxylase: 'Lipide', transaminase: 'Aminosäuren', purin: 'Nukleotide', methyl: 'DNA',
  pdh: 'ATP, Lipide', acp: 'Lipide, Biomasse', shmt: 'Aminos., Nukl.', sdh: 'ATP, Enzyme', myoglobin: 'Kampf, ATP', nox: 'Schaden', mpo: 'gegen zähe Gegner',
};

export interface LabFx { label: string; /** Gesamtwirkung jetzt */ total: string; /** Zuwachs der nächsten Stufe */ step: string }
export function labFx(id: SynthUpId, lvl: number, fighter = 'Jägerzellen', max = SYNTH_UP[id].max): LabFx {
  const u = SYNTH_UP[id];
  const label = id === 'cytochrom' ? `LP ${fighter}` : id === 'nox' ? `Schaden ${fighter}` : LABEL[id];
  if (id === 'plaetze') return { label, total: `${1 + lvl}`, step: lvl < max ? '+1' : '' };
  if (!u.per) return { label, total: lvl > 0 ? '✓' : '', step: '' };
  const now = upMultAt(id, lvl);
  // An einem Meilenstein wäre der Schritt viel größer; hier steht der gewöhnliche Zuwachs ohne den Sprung
  const jump = nextMilestone(id, lvl) === lvl + 1 ? u.ms ?? 1 : 1;
  const step = lvl < max ? upMultAt(id, lvl + 1) / jump / now - 1 : 0;
  return { label, total: fmtFactor(now), step: step > 0 ? `+${(step * 100).toFixed(1).replace('.', ',')} %` : '' };
}

/** Erklärung des nächsten Meilensteins, z. B. „Stufe 50: ×1,2 (noch 3)“ */
export function labMilestone(id: SynthUpId, lvl: number, max = SYNTH_UP[id].max): string {
  const ms = nextMilestone(id, lvl, max);
  return ms === null ? '' : `Nächster Meilenstein: Stufe ${ms}, ${fmtFactor(SYNTH_UP[id].ms ?? 1)} (noch ${ms - lvl}).`;
}

/** Satz zur Grenze (Punkt 302) */
export function labCap(id: SynthUpId, max: number): string {
  if (!isLong(id)) return '';
  return max < LAB_CAP.top ? `Geht bis Stufe ${LAB_CAP.base}. Das Gen Enzym-Kondensate (Stammbaum 3) schaltet weitere ${LAB_CAP.top - LAB_CAP.base} Stufen frei.` : `Geht bis Stufe ${LAB_CAP.top}.`;
}

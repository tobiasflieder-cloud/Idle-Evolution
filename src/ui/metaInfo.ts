// Was ein Ausbau im Stoffwechsel-Reiter gerade leistet (Punkt 289): Mengen als farbige Kästchen, Kosten und Faktoren als Text
import { META_VAL, metaEff, type MetaId } from '../core/data';
import { cristaeMult } from '../core/tick';
import { fmt, fmtFactor, fmtMass } from '../core/num';
import type { GameState } from '../core/state';
import type { Seg } from './structInfo';

const lvlOf = (s: GameState, id: MetaId) => metaEff(id, s.run.meta[id] ?? 0);

/** Anabolismus: eine wirksame Stufe bringt so viel Biomasse/s (bei gleicher Energie) bzw. kostet so viel ATP/s */
export const anabBioStep = (s: GameState) => (s.live.biomassRate.toNumber() / (1 + META_VAL.anabBio * lvlOf(s, 'anabol'))) * META_VAL.anabBio;
export const anabAtpStep = (s: GameState) => (s.live.sinkDemand.wachstum / (1 + META_VAL.anabAtp * lvlOf(s, 'anabol'))) * META_VAL.anabAtp;

/** Jetzige Produktion: ein Kästchen je Menge. Leer, solange der Ausbau nichts leistet. */
export function metaMain(s: GameState, id: MetaId): Seg[] {
  const L = s.live;
  // Cristae: die Atmung läuft schon ohne Ausbau
  if (id === 'cristae') {
    if (L.respired <= 0) return [];
    return [{ res: 'atp', value: `${fmt(L.respired * L.respAtp)}/s` }, ...(L.aminoMito > 0 ? [{ res: 'aminosaeure', value: `${fmt(L.aminoMito)}/s` } as Seg] : [])];
  }
  const l = lvlOf(s, id);
  if (l <= 0) return [];
  switch (id) {
    case 'anabol': return [{ res: 'biomasse', value: `+${fmtMass(anabBioStep(s) * l)}/s` }];
    case 'aaTransport': return [{ res: 'aminosaeure', value: `${fmt(L.aminoImport)}/s` }];
    case 'denovo': return [{ res: 'nukleotid', value: `${fmt(L.nucSynth, 2)}/s` }];
    case 'qualitaet': return [{ res: 'enzym', value: `${fmt(L.enzymeRate)}/s` }];
    case 'lipidtropfen': return [{ res: 'lipid', value: `${fmt(L.lipidRate)}/s` }];
    case 'glykogen':
      return L.glyFlow > 0.001 ? ['lagert ein ', { res: 'glukose', value: `${fmt(L.glyFlow)}/s` }]
        : L.glyFlow < -0.001 ? ['gibt ab ', { res: 'glukose', value: `${fmt(-L.glyFlow)}/s` }]
        : ['ruht'];
  }
}

/** Faktor und Kosten als Text daneben (erst ab Stufe 1) */
export function metaNote(s: GameState, id: MetaId): string {
  const L = s.live;
  const l = lvlOf(s, id);
  if (l <= 0) return '';
  const grow = L.sinkDemand.wachstum;
  switch (id) {
    case 'aaTransport': return `Aus der Umgebung · Bildung ${fmtFactor(1 + META_VAL.aaPerLevel * l)} · kostet ${fmt(grow * META_VAL.aaAtpShare * l)} ATP/s`;
    case 'glykogen': return `Vorrat ${fmt(s.run.glycogen)} von ${fmt(L.glyCap)} Glukose`;
    case 'denovo': return `Kostet ${fmt(grow * META_VAL.nucAtpShare * l)} ATP/s und ${fmt(L.nucDeNovo, 2)} Aminosäuren/s`;
    case 'qualitaet': return `Enzyme ${fmtFactor(1 + META_VAL.qualPerLevel * l)} · faltet ${fmt(L.foldUse)} Proteine/s`;
    case 'lipidtropfen': return `Lipide ${fmtFactor(Math.pow(META_VAL.lipidDrop, l))}`;
    case 'cristae': return `ATP der Atmung ${fmtFactor(cristaeMult(s))}: ${fmt(L.respAtp)} ATP je veratmeter Glukose${L.aminoMito > 0 ? ` · Citratzyklus: ${fmt((100 * L.aminoMito) / Math.max(1e-9, L.aminoProd), 0)} % der Aminosäure-Bildung` : ''}`;
    case 'anabol': return `Biomasse ${fmtFactor(1 + META_VAL.anabBio * l)} · kostet ${fmt(anabAtpStep(s) * l)} ATP/s mehr`;
  }
}

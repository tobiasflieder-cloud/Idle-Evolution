// v0.75.1: Produktion der Stoffwechsel-Ausbauten in farbigen Kästchen (Punkt 289)
import { describe, expect, it } from 'vitest';
import { METAS, type MetaId } from '../data';
import { tick } from '../tick';
import { D } from '../num';
import { newGame, type GameState } from '../state';
import { metaMain, metaNote } from '../../ui/metaInfo';

function cell(stage: 1 | 2 | 3, lvl: number): GameState {
  const s = newGame();
  s.prestige.stage = stage;
  if (stage >= 2) s.prestige.genes.mito = 1;
  const st = s.run.structures;
  st.zytoplasma.count = 50; st.membran.count = 400; st.ribosom.count = 10; st.chaperon.count = 20;
  if (stage >= 2) st.fettsaeure.count = 10;
  st.membran.eff = 30;
  s.run.enzymeEra = true;
  s.run.biomass = D(1e20);
  for (const m of METAS) s.run.meta[m.id] = lvl;
  tick(s, 0.1); tick(s, 0.1);
  return s;
}
const res = (s: GameState, id: MetaId) => metaMain(s, id).filter((g) => typeof g !== 'string').map((g) => (g as { res: string }).res);

describe('Produktion der Ausbauten als Kästchen (Punkt 289)', () => {
  it('jeder Ausbau zeigt seine Ressource', () => {
    const s = cell(3, 5);
    expect(res(s, 'cristae')).toEqual(['atp', 'aminosaeure']);
    expect(res(s, 'anabol')).toEqual(['biomasse']);
    expect(res(s, 'aaTransport')).toEqual(['aminosaeure']);
    expect(res(s, 'denovo')).toEqual(['nukleotid']);
    expect(res(s, 'qualitaet')).toEqual(['enzym']);
    expect(res(s, 'lipidtropfen')).toEqual(['lipid']);
    for (const m of METAS) expect(metaNote(s, m.id), m.id).not.toBe('');
  });
  it('Glykogen: eingelagert, abgegeben oder ruhend', () => {
    const s = cell(1, 5);
    s.live.glyFlow = 3; expect(metaMain(s, 'glykogen')).toEqual(['lagert ein ', { res: 'glukose', value: '3/s' }]);
    s.live.glyFlow = -3; expect(metaMain(s, 'glykogen')).toEqual(['gibt ab ', { res: 'glukose', value: '3/s' }]);
    s.live.glyFlow = 0; expect(metaMain(s, 'glykogen')).toEqual(['ruht']);
  });
  it('ohne Ausbau leer, nur die Atmung läuft schon; Aminosäuren aus dem Mitochondrium erst als Eukaryot', () => {
    const s = cell(2, 0);
    for (const m of METAS) if (m.id !== 'cristae') expect(metaMain(s, m.id), m.id).toEqual([]);
    expect(res(s, 'cristae')).toEqual(['atp']);
    expect(metaMain(cell(1, 0), 'cristae')).toEqual([]);
  });
  it('Nukleotidsynthese zeigt, was wirklich im Vorrat ankommt', () => {
    const s = cell(3, 5);
    expect(s.live.nucSynth).toBeGreaterThan(0);
    expect(s.live.nucSynth).toBeLessThanOrEqual(s.live.nucleotideRate * 1.0001);
  });
});

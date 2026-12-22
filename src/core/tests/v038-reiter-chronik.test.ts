import { describe, it, expect } from 'vitest';
import { newGame, CHRONICLE_MAX } from '../state';
import { buyGene, prestige, minBiomassOf, dnaGain, dnaGainIn } from '../actions';
import { GENE, ASGARD } from '../data';
import { serialize, fromJSON } from '../save';
import { D } from '../num';
import { normTab, flowNodeFor } from '../../ui/nav';

/** Spielstand knapp über der Schwelle, damit ein Generationswechsel möglich ist */
function ready(gen = 1) {
  const s = newGame(0);
  s.prestige.generation = gen;
  const m = D(minBiomassOf(s)).mul(4);
  s.run.biomass = m;
  s.run.maxBiomass = m;
  s.run.highestWave = 7;
  s.run.time = 5 * 3600;
  return s;
}

describe('v0.38.0', () => {
  it('180: alte Reiter werden auf die neuen abgebildet', () => {
    expect(normTab('synthese')).toEqual({ tab: 'labor' });
    expect(normTab('generation')).toEqual({ tab: 'evolution', evo: 'generation' });
    expect(normTab('generation', 'tree')).toEqual({ tab: 'evolution', evo: 'stammbaum' });
    expect(normTab('optionen')).toEqual({ tab: 'optionen' });
    expect(normTab('kampf')).toEqual({ tab: 'kampf' });
    expect(normTab('gibtsnicht')).toEqual({ tab: 'zelle' });
    // Sprungziele im Stoffwechsel öffnen das passende Glied des Flussbilds (179)
    expect(flowNodeFor('enz-amylase')).toBe('verdauung');
    expect(flowNodeFor('meta-aaTransport')).toBe('aufnahme');
    expect(flowNodeFor('meta-denovo')).toBe('nukleotide');
    expect(flowNodeFor('energy')).toBe('energie');
    expect(flowNodeFor('struct-membran')).toBeNull();
  });

  it('180: Generationswechsel schreibt einen Chronik-Eintrag', () => {
    const s = ready(3);
    const gain = dnaGain(s);
    expect(gain).toBeGreaterThan(0);
    expect(prestige(s)).toBe(gain);
    expect(s.prestige.history).toHaveLength(1);
    expect(s.prestige.history[0]).toMatchObject({ gen: 3, stage: 1, time: 5 * 3600, wave: 7, dna: gain, events: [] });
    // v0.39.0: echte Dauer (Timer) mindestens die gespielte Zeit
    expect(s.prestige.history[0].real).toBeGreaterThanOrEqual(5 * 3600);
    // neue Generation beginnt mit leerer Ereignisliste
    expect(s.run.events).toEqual([]);
    // Chronik bleibt begrenzt
    for (let i = 0; i < CHRONICLE_MAX + 5; i++) {
      const b = D(minBiomassOf(s)).mul(4);
      s.run.biomass = b;
      s.run.maxBiomass = b;
      prestige(s);
    }
    expect(s.prestige.history).toHaveLength(CHRONICLE_MAX);
    expect(s.prestige.history.at(-1)!.gen).toBe(s.prestige.generation - 1);
  });

  it('180: Boss-Sieg und Evolution erscheinen im Eintrag, Zeit und Welle zählen über die Evolution weiter', () => {
    const s = ready(10);
    for (const p of GENE.kernhuelle.parents) s.prestige.genes[p] = 1;
    s.prestige.asgard = true;
    s.run.events.push(`Sieg: ${ASGARD.name}`);
    s.run.highestWave = ASGARD.wave;
    s.prestige.dna = D(1e9);
    expect(buyGene(s, 'kernhuelle')).toBe(true);
    expect(s.prestige.stage).toBe(2);
    expect(s.run.events).toEqual([`Sieg: ${ASGARD.name}`, 'Evolution: Proto-Eukaryot']);
    s.run.time = 3600;
    const m = D(minBiomassOf(s)).mul(2);
    s.run.biomass = m;
    s.run.maxBiomass = m;
    prestige(s);
    const h = s.prestige.history.at(-1)!;
    expect(h.gen).toBe(10);
    expect(h.stage).toBe(2);
    expect(h.time).toBe(6 * 3600);
    expect(h.wave).toBe(ASGARD.wave);
    expect(h.events).toContain('Evolution: Proto-Eukaryot');
  });

  it('180: alter Spielstand ohne Chronik lädt mit leerer Chronik', () => {
    const s = ready(4);
    const raw = JSON.parse(serialize(s));
    delete raw.prestige.history;
    delete raw.run.events;
    delete raw.run.carry;
    const t = fromJSON(JSON.stringify(raw));
    expect(t.prestige.history).toEqual([]);
    expect(t.run.events).toEqual([]);
    expect(t.run.carry).toEqual({ time: 0, wave: 0 });
    // Chronik übersteht Speichern und Laden
    prestige(t);
    expect(fromJSON(serialize(t)).prestige.history).toHaveLength(1);
  });

  it('180: Hochrechnung „in 1 Stunde“ wächst mit der Biomasse-Rate', () => {
    const s = ready(2);
    s.live.biomassRate = D(0);
    expect(dnaGainIn(s, 3600)).toBe(dnaGain(s));
    s.live.biomassRate = s.run.biomass.div(600);
    expect(dnaGainIn(s, 3600)).toBeGreaterThan(dnaGain(s));
  });
});

import { describe, it, expect } from 'vitest';
import { newGame, newRun, type GameState } from '../state';
import { tick } from '../tick';
import { quoteStructure, quoteCreature, structureUnlocked, unlockStructure } from '../actions';
import { fromJSON, serialize } from '../save';
import { simulateOffline } from '../offline';
import { D } from '../num';
import { FREMD } from '../data';

/** Überschuss an Fremdgenen, sonst nichts, das Nukleotide bringt */
function fremdState(on: boolean): GameState {
  const s = newGame(0);
  s.run.creatures = 1;
  s.settings.fighting = false;
  s.run.fremdgene = D(1e6);
  s.settings.restriction = on;
  return s;
}

describe('v0.33.0', () => {
  it('160: abgebaute Fremdgene werden zu Nukleotiden', () => {
    const s = fremdState(true);
    const before = s.run.fremdgene.toNumber();
    const nuc0 = s.run.nucleotides.toNumber();
    tick(s, 1);
    const gone = before - s.run.fremdgene.toNumber();
    expect(gone).toBeGreaterThan(0);
    expect(s.run.nucleotides.toNumber() - nuc0).toBeCloseTo(gone * FREMD.nucPer, 0);
    expect(s.live.fremdNuc).toBeCloseTo(gone * FREMD.nucPer, 0);
  });

  it('160: Schalter aus: kein Abbau, keine Nukleotide', () => {
    const s = fremdState(false);
    tick(s, 1);
    expect(s.run.fremdgene.toNumber()).toBe(1e6);
    expect(s.run.nucleotides.toNumber()).toBe(0);
    expect(s.live.fremdNuc).toBe(0);
  });

  it('160: auch offline', () => {
    const s = fremdState(true);
    simulateOffline(s, 3600);
    expect(s.run.fremdgene.toNumber()).toBeLessThan(1e6);
    expect(s.run.nucleotides.toNumber()).toBeGreaterThan(0);
  });

  it('163: Kaufmenge ×5 kauft fünf Stück zum Preis von fünf', () => {
    const s = newGame(0);
    s.prestige.generation = 3;
    s.run.biomass = D(1e12);
    s.run.structures.zytoplasma.count = 3;
    s.settings.buyAmount = 1;
    const one = quoteStructure(s, 'zytoplasma').cost.toNumber();
    s.settings.buyAmount = 5;
    const q5 = quoteStructure(s, 'zytoplasma');
    expect(q5.n).toBe(5);
    expect(q5.cost.toNumber()).toBeGreaterThan(5 * one * 0.999);
    s.settings.buyAmount = 10;
    expect(quoteStructure(s, 'zytoplasma').cost.toNumber()).toBeGreaterThan(q5.cost.toNumber() * 2);
    s.settings.buyFight = 5;
    expect(quoteCreature(s).n).toBe(5);
    // ältere Spielstände behalten ihre Auswahl
    const j = JSON.parse(serialize(s));
    j.settings.buyAmount = 10;
    expect(fromJSON(JSON.stringify(j)).settings.buyAmount).toBe(10);
  });

  it('164: ab Eukaryot alle bekannten Strukturen frei, neue erst nach dem ersten Freischalten', () => {
    const s = newGame(0);
    // Stufe 1: Ribosomen müssen freigekauft werden
    expect(structureUnlocked(s, 'ribosom')).toBe(false);
    s.prestige.stage = 2;
    expect(structureUnlocked(s, 'ribosom')).toBe(false);
    s.prestige.stage = 3;
    s.prestige.genes.vatpase = 1;
    expect(structureUnlocked(s, 'ribosom')).toBe(true);
    expect(structureUnlocked(s, 'golgi')).toBe(true);
    expect(structureUnlocked(s, 'plasmid')).toBe(false); // gibt es nur in Stufe 1
    expect(s.run.structures.ribosom.count).toBe(0);
    expect(structureUnlocked(s, 'lysosom')).toBe(false);
    // erstes Mal: Freikauf
    s.run.structures.zytoplasma.count = 1;
    s.run.biomass = D(1e30);
    expect(unlockStructure(s, 'lysosom')).toBe(true);
    // neue Generation: Lysosomen frei, Anzahl 0
    s.run = newRun(s.prestige);
    expect(s.run.structures.lysosom.count).toBe(0);
    expect(structureUnlocked(s, 'lysosom')).toBe(true);
    // bleibt im Spielstand
    expect(structureUnlocked(fromJSON(serialize(s)), 'lysosom')).toBe(true);
  });

  it('164: alter Spielstand ohne „known“ lädt', () => {
    const s = newGame(0);
    const j = JSON.parse(serialize(s));
    delete j.prestige.known;
    const t = fromJSON(JSON.stringify(j));
    expect(t.prestige.known.lysosom).toBe(false);
  });
});

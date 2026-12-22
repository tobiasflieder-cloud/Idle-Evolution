// v0.59.0: Auto für die Ertrag-Upgrades (Punkt 241, Gen Ras/MAPK) und Einstellung „Animationen“ (Punkt 242)
import { describe, it, expect } from 'vitest';
import { newGame, animModeOf, type GameState } from '../state';
import { D } from '../num';
import { GENES } from '../data';
import {
  autoBuy, autoEffEntries, autoEntries, autoActiveCount, autoMenuOpen, autoOn, setAuto, setAutoAll, setAutoLimit, autoLimitOf,
  effAutoUnlocked, autoKey, isEffAutoKey, AUTO,
} from '../actions';
import { fromJSON, serialize } from '../save';

function stage2(): GameState {
  const s = newGame(0);
  s.prestige.stage = 2;
  s.prestige.generation = 14;
  s.run.biomass = D(1e12);
  s.run.lipids = D(1e12);
  s.run.proteins = D(1e12);
  s.run.highestWave = 30;
  for (const id of ['zytoplasma', 'ribosom', 'membran'] as const) s.run.structures[id].count = 20;
  return s;
}

describe('v0.59.0: Auto für Ertrag (Punkt 241)', () => {
  it('neues Gen im Stammbaum des Proto-Eukaryoten, nicht cAMP, nach TOR, kurze Linie', () => {
    const g = GENES.find((x) => x.id === 'mapk')!;
    expect(g.stage).toBe(2);
    expect(g.parents).toEqual(['tor']);
    const tor = GENES.find((x) => x.id === 'tor')!;
    expect(g.col).toBe(tor.col);
    expect(g.tier).toBe(tor.tier! + 1);
    // Platz im Baum frei
    expect(GENES.filter((x) => x.stage === 2 && x.tier === g.tier && x.col === g.col)).toHaveLength(1);
  });

  it('nur mit dem Gen: ohne Ras/MAPK kein Eintrag, kein Kauf', () => {
    const s = stage2();
    setAuto(s, autoKey.eff('ribosom'), true);
    expect(effAutoUnlocked(s)).toBe(false);
    expect(autoOn(s, 'eff:ribosom')).toBe(false);
    expect(autoEffEntries(s)).toHaveLength(0);
    expect(autoMenuOpen(s)).toBe(false);
    const before = s.run.structures.ribosom.eff;
    autoBuy(s, AUTO.every);
    expect(s.run.structures.ribosom.eff).toBe(before);
  });

  it('mit dem Gen: Einträge starten aus, kaufen nur Ertrag-Pfade, zählen am Auto-Knopf', () => {
    const s = stage2();
    s.prestige.genes.mapk = 1;
    expect(autoMenuOpen(s)).toBe(true);
    const list = autoEffEntries(s);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((e) => e.key.startsWith('eff:') && !e.on)).toBe(true);
    // ohne lac-Operon keine Struktur-Einträge im Zähler
    expect(autoActiveCount(s)).toBe(0);
    setAutoAll(s, true, 'eff');
    const free = autoEffEntries(s).filter((e) => !e.lock);
    expect(free.length).toBeGreaterThan(0);
    expect(autoActiveCount(s)).toBe(free.length);
    // Strukturen bleiben unberührt
    expect(autoEntries(s).some((e) => e.on)).toBe(false);
    const counts = Object.fromEntries(Object.entries(s.run.structures).map(([k, v]) => [k, v.count]));
    const eff0 = s.run.structures.ribosom.eff;
    expect(autoBuy(s, AUTO.every)).toBeGreaterThan(0);
    expect(s.run.structures.ribosom.eff).toBe(eff0 + 1);
    for (const [k, v] of Object.entries(s.run.structures)) {
      expect(v.count).toBe(counts[k]);
      expect(v.eco ?? 0).toBe(0);
      expect(v.eff2 ?? 0).toBe(0);
    }
  });

  it('nur Ertrag-Pfade: andere Schlüssel lassen sich nicht einschalten', () => {
    const s = stage2();
    s.prestige.genes.mapk = 1;
    for (const k of ['eco:ribosom', 'special:ribosom', 'meta:glykolyse', 'kampf:jaeger', 'eff:gibtsnicht']) {
      expect(isEffAutoKey(k)).toBe(false);
      setAuto(s, k, true);
      expect(s.settings.auto?.[k]).toBeUndefined();
    }
  });

  it('Ausgabegrenze Proteine: Standard 50 %, ohne Limit gibt mehr aus', () => {
    const s = stage2();
    s.prestige.genes.mapk = 1;
    expect(autoLimitOf(s, 'protein')).toBe('half');
    setAuto(s, 'eff:ribosom', true);
    // Vorrat knapp über dem Preis einer Stufe: mit 50 % kein Kauf
    const probe = stage2();
    probe.prestige.genes.mapk = 1;
    setAuto(probe, 'eff:ribosom', true);
    const p0 = probe.run.proteins;
    autoBuy(probe, AUTO.every);
    const price = p0.sub(probe.run.proteins);
    expect(price.gt(0)).toBe(true);
    s.run.proteins = price.mul(1.5);
    const e0 = s.run.structures.ribosom.eff;
    autoBuy(s, AUTO.every);
    expect(s.run.structures.ribosom.eff).toBe(e0);
    setAutoLimit(s, 'none', 'protein');
    autoBuy(s, AUTO.every);
    expect(s.run.structures.ribosom.eff).toBe(e0 + 1);
    // Biomasse-Grenze ist davon getrennt
    expect(autoLimitOf(s)).toBe('half');
  });

  it('Schalter und Grenze bleiben im Spielstand', () => {
    const s = stage2();
    s.prestige.genes.mapk = 1;
    setAuto(s, 'eff:membran', true);
    setAutoLimit(s, 'none', 'protein');
    const t = fromJSON(serialize(s));
    expect(autoOn(t, 'eff:membran')).toBe(true);
    expect(autoLimitOf(t, 'protein')).toBe('none');
  });
});

describe('v0.59.0: Einstellung „Animationen“ (Punkt 242)', () => {
  it('Standard voll, bei „weniger Bewegung“ des Geräts reduziert, eigene Wahl gilt immer', () => {
    const s = newGame(0);
    expect(animModeOf(s.settings, false)).toBe('an');
    expect(animModeOf(s.settings, true)).toBe('reduziert');
    s.settings.anim = 'an';
    s.settings.animSet = true;
    expect(animModeOf(s.settings, true)).toBe('an');
    s.settings.anim = 'aus';
    expect(animModeOf(s.settings, false)).toBe('aus');
    s.settings.anim = 'an';
    s.settings.energySaver = true;
    expect(animModeOf(s.settings, false)).toBe('aus');
  });

  it('wird gespeichert', () => {
    const s = newGame(0);
    s.settings.anim = 'reduziert';
    s.settings.animSet = true;
    const t = fromJSON(serialize(s));
    expect(t.settings.anim).toBe('reduziert');
    expect(t.settings.animSet).toBe(true);
    // alter Spielstand ohne eigene Wahl: folgt dem Gerät
    const j = JSON.parse(serialize(newGame(0)));
    delete j.settings.animSet;
    const u = fromJSON(JSON.stringify(j));
    expect(u.settings.animSet).toBeFalsy();
    expect(animModeOf(u.settings, true)).toBe('reduziert');
  });
});

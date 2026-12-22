import { describe, it, expect } from 'vitest';
import { newGame } from '../state';
import { fromJSON, serialize } from '../save';

describe('v0.34.0', () => {
  it('166: neue Einstellung „Animationen“, Standard an; alter Spielstand lädt mit Standard', () => {
    const s = newGame(0);
    expect(s.settings.anim).toBe('an');
    const j = JSON.parse(serialize(s));
    delete j.settings.anim;
    expect(fromJSON(JSON.stringify(j)).settings.anim).toBe('an');
    j.settings.anim = 'reduziert';
    expect(fromJSON(JSON.stringify(j)).settings.anim).toBe('reduziert');
  });
});

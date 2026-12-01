// Versionsnummer und „Was ist neu“ in Spielersprache. Bei jedem Bauauftrag Version hochzählen
// (package.json) und hier sowie in CHANGELOG.md eintragen.
export const VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';
export const COMMIT = typeof __APP_COMMIT__ !== 'undefined' ? __APP_COMMIT__ : '';
export const BUILD_DATE = typeof __APP_DATE__ !== 'undefined' ? __APP_DATE__ : '';

export const WHATS_NEW: Record<string, string[]> = {
  '0.8.0': [
    'Neue Ressourcenleiste als Membran: Biomasse links groß, Baustoffe in der Mitte (wischbar), ATP rechts mit Deckungsbalken.',
    'Die Zelle bleibt oben im Zelle-Reiter stehen und wird beim Scrollen kleiner. Neue Teile ploppen kurz auf.',
    'Kompakte Strukturkarten; ein Punkt am Knopf „Upgrades“ zeigt, wenn du dir etwas leisten kannst.',
    'Gesperrte Knöpfe sagen zuerst, was noch fehlt, z. B. „Noch 15 Zytoplasma“.',
    'Kampf: Nach einer Niederlage siehst du, wann der nächste Versuch kommt.',
  ],
  '0.7.0': [
    'Neues Aussehen: Dunkelfeld-Mikroskop mit leuchtenden Farben. Das helle Papier-Design gibt es weiter in den Optionen.',
    'Upgrades (Ertrag, Sparsamkeit, Spezial) direkt auf den Strukturkarten.',
    'Meilensteine bis 1000 Stück, jeder mit eigenem biologischen Namen.',
    'Generations-Reiter: alle Effekte farbig, Gene zeigen Vorher/Nachher.',
    'Versionsnummer in den Optionen, und diese Übersicht nach jedem Update.',
  ],
};

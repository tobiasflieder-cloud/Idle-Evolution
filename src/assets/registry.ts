// Zentrale Asset-Liste. Platzhalter-SVGs können später durch fertige Grafiken
// (Leonardo/Recraft) ersetzt werden: einfach die Datei austauschen oder hier umleiten.
const files = import.meta.glob('./icons/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const ICONS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.replace('./icons/', '').replace('.svg', ''), svg]),
);

export type IconId = keyof typeof ICONS;

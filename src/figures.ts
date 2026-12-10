// Übersichtsseite aller Kampffiguren (Feedback 79), dunkel und hell nebeneinander.
import './app.css';
import appCss from './app.css?raw';
import { hunter, hunter2, hunter3, foe, boss, foeColor, FOE_NAMES, BOSS_NAMES, type HunterLook } from './ui/combatArt';

const looks: [string, HunterLook][] = [
  ['Jägerzelle, Stufe 0', { geissel: 0, zellwand: 0, toxin: 0, kapsel: 0, lysozym: 0, katalase: 0 }],
  ['Merkmale Stufe 10', { geissel: 10, zellwand: 10, toxin: 10, kapsel: 10, lysozym: 0, katalase: 0 }],
  ['Merkmale Stufe 25 + Enzyme', { geissel: 25, zellwand: 25, toxin: 15, kapsel: 25, lysozym: 3, katalase: 3 }],
];

const card = (svg: string, label: string, vb: string) =>
  `<figure><svg viewBox="${vb}" fill="none" stroke-linecap="round" stroke-linejoin="round">${svg}</svg><figcaption>${label}</figcaption></figure>`;

function section(theme: 'dark' | 'light') {
  let html = `<section data-theme="${theme}"><h2>${theme === 'dark' ? 'Dunkel' : 'Hell'}</h2><h3>Eigene Jägerzelle</h3><div class="grid">`;
  for (const [l, lk] of looks) html += card(`<g transform="translate(30 25)">${hunter(lk)}</g>`, l, '0 0 70 50');
  for (const [l, lk] of looks) html += card(`<g transform="translate(26 25)">${hunter2(lk)}</g>`, `Proto-Eukaryot: ${l}`, '0 0 70 50');
  for (const [l, lk] of looks) html += card(`<g transform="translate(28 25)">${hunter3(lk)}</g>`, `Eukaryot: ${l}`, '0 0 70 50');
  html += '</div><h3>Gegner (Welle 1 und Welle 30)</h3><div class="grid">';
  for (const n of FOE_NAMES) {
    html += card(`<g transform="translate(20 20)">${foe(n, foeColor(1, false))}</g><g transform="translate(55 20) scale(1.3)">${foe(n, foeColor(30, false))}</g>`, n, '0 0 75 40');
  }
  html += '</div><h3>Bosse</h3><div class="grid big">';
  for (const n of BOSS_NAMES) html += card(`<g transform="translate(45 40)">${boss(n, foeColor(15, true))}</g>`, n, '0 0 90 80');
  return html + '</div></section>';
}

document.getElementById('figs')!.innerHTML = `
<style>
  body { margin: 0; font: 14px system-ui, sans-serif; }
  section { padding: 16px; background: var(--paper); color: var(--ink); }
  h2, h3 { font-family: Georgia, serif; margin: 8px 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .grid.big { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
  figure { margin: 0; padding: 8px; border: 1px solid var(--line-soft); border-radius: 14px; }
  figure svg { width: 100%; height: auto; display: block; }
  figcaption { font-size: 12px; color: var(--ink-2); }
</style>
${section('dark')}${section('light')}`;
// Hell-Abschnitt: Variablen des hellen Designs auf diesen Abschnitt übertragen
const light = appCss.match(/:root\[data-theme='light'\] \{([\s\S]*?)\n\}/)?.[1] ?? '';
const st = document.createElement('style');
st.textContent = `section[data-theme="light"]{${light}}`;
document.head.appendChild(st);

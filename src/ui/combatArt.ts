// Kampffiguren im Fluoreszenz-Stil (Feedback 79). Jede Funktion liefert SVG-Markup in einem eigenen
// Koordinatensystem; die Arena setzt sie per <g transform> an ihren Platz. Leuchten wie bei den Icons:
// dieselbe Linie breiter und durchsichtig darunter, keine Filter.

export interface HunterLook {
  geissel: number; // Merkmal-Stufen
  zellwand: number;
  toxin: number;
  kapsel: number;
  lysozym: number;
  katalase: number;
}

const glow = (inner: string, color: string, w = 1.6) =>
  `<g stroke="${color}" stroke-width="${(w * 2.6).toFixed(1)}" fill="none" style="opacity:var(--icon-glow,.22)">${inner}</g>` +
  `<g stroke="${color}" stroke-width="${w}" fill="none">${inner}</g>`;

const fillShape = (d: string, color: string, op = 0.22) => d.replace('/>', ` fill="${color}" fill-opacity="${op}" stroke="none"/>`);

/**
 * Jägerzelle des Proto-Eukaryoten: runde Zelle ohne Wand mit Zellkern, Aktin-Kortex, Glykokalyx
 * als Zuckerhülle und einer langen eukaryotischen Geißel. Gleiche Merkmal-Stufen wie in Stufe 1.
 */
export function hunter2(l: HunterLook): string {
  const c = 'var(--r-biomasse)';
  const cortex = 1.3 + Math.min(2, l.zellwand * 0.08);
  let out = '';
  if (l.kapsel > 0) {
    const pad = 3 + Math.min(5, l.kapsel * 0.25);
    out += `<ellipse cx="0" cy="0" rx="${15 + pad}" ry="${11 + pad}" fill="var(--violet)" fill-opacity=".1" stroke="var(--violet)" stroke-width="1" stroke-dasharray="1.5 2.5" opacity=".8"/>`;
  }
  const len = 1 + Math.min(1, l.geissel * 0.04);
  out += glow(`<path class="flag" d="M14 0c5-6 9 6 ${12 * len} 0s9 6 ${12 * len} 0"/>`, 'var(--cell-line)', 1.4);
  const body = '<path d="M-15 0c0-8 6-12 15-11s15 5 14 12-7 10-15 10-14-3-14-11z"/>';
  out += fillShape(body, c, 0.22) + glow(body, c, cortex);
  out += fillShape('<circle cx="-3" cy="0" r="5"/>', 'var(--cell-dna)', 0.35) + glow('<circle cx="-3" cy="0" r="5"/>', 'var(--cell-dna)', 0.9);
  const t = Math.min(5, Math.ceil(l.toxin / 3));
  for (let i = 0; i < t; i++) out += `<circle cx="${5 + (i % 3) * 3}" cy="${i % 2 ? 4 : -4}" r="1.3" fill="var(--rose)"/>`;
  if (l.lysozym > 0) out += `<path d="M-6 -13.5a3 3 0 1 0 0 5l-1.6-2.5z" fill="var(--r-enzym)"/>`;
  if (l.katalase > 0) out += `<path d="M5 -15l3 1v2.5c0 1.6-1.3 2.6-3 3.2-1.7-.6-3-1.6-3-3.2V-14z" fill="var(--r-enzym)" fill-opacity=".7"/>`;
  return out;
}

/** Eigene Jägerzelle (Stäbchen), Mittelpunkt 0,0, Länge ca. 34. Merkmale wachsen mit den Stufen. */
export function hunter(l: HunterLook): string {
  const c = 'var(--r-biomasse)';
  const wall = 1.4 + Math.min(2.2, l.zellwand * 0.09);
  let out = '';
  // Kapsel als Schleimhülle
  if (l.kapsel > 0) {
    const pad = 3 + Math.min(5, l.kapsel * 0.25);
    out += `<rect x="${-17 - pad}" y="${-8 - pad}" width="${34 + 2 * pad}" height="${16 + 2 * pad}" rx="${8 + pad}" fill="var(--violet)" fill-opacity=".12" stroke="var(--violet)" stroke-width="1" stroke-dasharray="2.5 2.5" opacity=".8"/>`;
  }
  // Geißeln: Anzahl und Länge wachsen
  const n = Math.min(4, 1 + Math.floor(l.geissel / 6));
  const len = 1 + Math.min(1, l.geissel * 0.04);
  let fl = '';
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * 4;
    fl += `<path class="flag" d="M17 ${y}c4 -4 6 4 ${10 * len} 0s6 4 ${10 * len} 0"/>`;
  }
  out += glow(fl, 'var(--cell-line)', 1.2);
  // Körper mit Zellwand
  const body = '<rect x="-17" y="-8" width="34" height="16" rx="8"/>';
  out += fillShape(body, c, 0.25) + glow(body, c, wall);
  // Toxin-Bläschen
  const t = Math.min(5, Math.ceil(l.toxin / 3));
  for (let i = 0; i < t; i++) out += `<circle cx="${-10 + i * 5}" cy="${i % 2 ? 2 : -2}" r="1.5" fill="var(--rose)"/>`;
  // Lysozym (blaues Enzym) und Katalase (kleines Schild)
  if (l.lysozym > 0) out += `<path d="M-6 -11.5a3 3 0 1 0 0 5l-1.6-2.5z" fill="var(--r-enzym)"/>`;
  if (l.katalase > 0) out += `<path d="M3 -13l3 1v2.5c0 1.6-1.3 2.6-3 3.2-1.7-.6-3-1.6-3-3.2V-12z" fill="var(--r-enzym)" fill-opacity=".7"/>`;
  return out;
}

/** Farbe der Gegner: mit steigender Welle von Rosa über Rot nach Violett, Bosse kräftiger */
export function foeColor(n: number, boss: boolean): string {
  const t = Math.min(1, (n - 1) / 40);
  const hue = 345 - t * 70; // 345 (rosa) → 275 (violett)
  return `hsl(${hue.toFixed(0)} ${boss ? 95 : 85}% ${boss ? 66 : 70}%)`;
}

/** Normale Gegner (eine Figur, Mittelpunkt 0,0, Größe ca. 24) */
export function foe(name: string, color: string): string {
  if (name.startsWith('Kokken')) {
    const pts = [[-6, -4], [3, -6], [7, 3], [-2, 5], [-8, 4]];
    return pts.map(([x, y]) => fillShape(`<circle cx="${x}" cy="${y}" r="4.6"/>`, color, 0.3) + glow(`<circle cx="${x}" cy="${y}" r="4.6"/>`, color, 1.3)).join('');
  }
  if (name.startsWith('Stäbchen')) {
    return [[-4, -6, -15], [3, 0, 10], [-5, 7, 5]].map(([x, y, a]) =>
      `<g transform="translate(${x} ${y}) rotate(${a})">${fillShape('<rect x="-8" y="-3.2" width="16" height="6.4" rx="3.2"/>', color, 0.3)}${glow('<rect x="-8" y="-3.2" width="16" height="6.4" rx="3.2"/>', color, 1.3)}</g>`).join('');
  }
  if (name.startsWith('Spirillen')) {
    return glow('<path d="M-12 -3c3-6 6 6 9 0s6 6 9 0 6 6 9 0"/><path d="M-10 6c3-5 5 5 8 0s5 5 8 0 5 5 8 0"/>', color, 1.8);
  }
  if (name.startsWith('Streptokokken')) {
    // Kette aus runden Zellen
    let o = '';
    for (let i = 0; i < 5; i++) { const x = -12 + i * 6, y = Math.sin(i * 1.1) * 3; o += fillShape(`<circle cx="${x}" cy="${y.toFixed(1)}" r="3.2"/>`, color, 0.3) + glow(`<circle cx="${x}" cy="${y.toFixed(1)}" r="3.2"/>`, color, 1.1); }
    return o;
  }
  if (name.startsWith('Staphylokokken')) {
    // Traube
    const pts = [[-6, -5], [0, -6], [6, -4], [-8, 1], [-2, 0], [4, 2], [-4, 6], [2, 7], [8, 4]];
    return pts.map(([x, y]) => fillShape(`<circle cx="${x}" cy="${y}" r="3.4"/>`, color, 0.28) + glow(`<circle cx="${x}" cy="${y}" r="3.4"/>`, color, 1)).join('');
  }
  if (name.startsWith('Spirochäten')) {
    // lang und eng gewunden
    return glow('<path d="M-14 -2c1.5-3 3 3 4.5 0s3 3 4.5 0 3 3 4.5 0 3 3 4.5 0 3 3 4.5 0 3 3 4.5 0"/><path d="M-12 6c1.5-3 3 3 4.5 0s3 3 4.5 0 3 3 4.5 0 3 3 4.5 0 3 3 4.5 0"/>', color, 1.3);
  }
  if (name.startsWith('Myxobakterien')) {
    // Stäbchen, die gemeinsam gleiten
    return [[-7, -6, 20], [2, -4, 10], [-4, 2, 15], [5, 4, 5], [-2, 9, 18]].map(([x, y, a]) =>
      `<g transform="translate(${x} ${y}) rotate(${a})">${glow('<rect x="-5" y="-1.6" width="10" height="3.2" rx="1.6"/>', color, 1.1)}</g>`).join('');
  }
  if (name.startsWith('Vibrionen')) {
    const v = '<path d="M-8 4c-2-6 2-11 8-11 3 0 5 1 6 3-3-1-6 0-7 3s0 6 3 7c-4 2-8 1-10-2z"/>';
    return fillShape(v, color, 0.3) + glow(v, color, 1.4) + glow('<path d="M6 -4c3-2 5 2 8 0"/>', color, 1);
  }
  // Rivalen-Kolonie (allgemein)
  const blob = '<path d="M-11 0c0-7 6-11 11-10s11 4 11 10-5 10-11 10-11-3-11-10z"/>';
  return fillShape(blob, color, 0.25) + glow(blob, color, 1.5) + `<circle cx="-3" cy="-2" r="2" fill="${color}"/><circle cx="4" cy="3" r="2" fill="${color}"/>`;
}

/** Bosse (Mittelpunkt 0,0, Größe ca. 60) */
export function boss(name: string, color: string): string {
  if (name.startsWith('Bdellovibrio')) {
    const b = '<path d="M-10 6c-4-8 2-16 12-15 5 0 8 2 9 5-5-2-10 0-11 4s1 8 5 9c-6 3-12 1-15-3z"/>';
    return `<g transform="scale(1.6)">${fillShape(b, color, 0.3)}${glow(b, color, 1.4)}${glow('<path class="flag" d="M10 -6c5-4 8 4 13 0s8 4 13 0"/>', color, 1.1)}</g>`;
  }
  if (name.startsWith('Myxobakterien')) {
    let o = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 10 + (i % 3) * 7;
      const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.7 - 4;
      o += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 57).toFixed(0)})">${glow('<rect x="-5" y="-1.8" width="10" height="3.6" rx="1.8"/>', color, 1.1)}</g>`;
    }
    return o + glow('<path d="M-6 22c0-10 3-16 6-18 3 2 6 8 6 18"/>', color, 1.6);
  }
  if (name.startsWith('Streptomyces')) {
    const hy = '<path d="M-26 20c6-8 10-14 18-18M-8 2c4-8 10-12 18-14M-8 2c8 2 14 8 18 16M10 -12c6-2 10-8 12-14M10 -12c4 4 10 6 16 4"/>';
    let dots = '';
    for (let i = 0; i < 14; i++) dots += `<circle class="cloud" style="animation-delay:${(-i * 0.3).toFixed(1)}s" cx="${(-20 + (i * 37) % 50).toFixed(0)}" cy="${(-22 + (i * 23) % 44).toFixed(0)}" r="1.5" fill="var(--r-atp)"/>`;
    return glow(hy, color, 2) + dots;
  }
  if (name.startsWith('Bakteriophagen')) {
    const head = '<path d="M0 -30l12 7v14l-12 7-12-7v-14z"/>';
    const tail = '<path d="M0 -2v22M-4 0h8M-4 6h8M-4 12h8M-4 18h8"/><path d="M-8 20h16"/><path d="M-6 20l-8 10M6 20l8 10M-3 20l-3 12M3 20l3 12"/>';
    return fillShape(head, color, 0.3) + glow(head, color, 1.8) + glow(tail, color, 1.4);
  }
  if (name.startsWith('Biofilm')) {
    const m = '<path d="M-30 14c-2-14 8-24 18-22 4-10 20-10 24 0 10-2 20 8 16 22z"/>';
    let o = fillShape(m, color, 0.18) + glow(m, color, 1.6);
    const cells = [[-14, 4], [-4, -4], [8, 2], [18, 8], [0, 9], [-20, 10]];
    for (const [x, y] of cells) o += glow(`<rect x="${x - 4}" y="${y - 2}" width="8" height="4" rx="2"/>`, 'var(--r-glukose)', 1);
    return o;
  }
  if (name.startsWith('Cyanobakterien')) {
    let o = '';
    for (let row = 0; row < 3; row++) {
      let fil = '';
      for (let k = 0; k < 7; k++) fil += `<rect x="${-28 + k * 8}" y="${-16 + row * 12 + (k % 2)}" width="7" height="6" rx="2.5"/>`;
      o += fillShape(fil.replace(/\/>/g, '/>'), 'var(--r-biomasse)', 0.2) + glow(fil, row === 1 ? 'var(--r-biomasse)' : color, 1.2);
    }
    return o;
  }
  if (name.startsWith('Asgard')) return asgard();
  if (name.startsWith('Alphaproteobakterium')) return alpha();
  if (name.startsWith('Streptokokken')) {
    let o = '';
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) {
      const x = -24 + i * 8 + (k % 2) * 4, y = -18 + k * 11 + Math.sin(i) * 2;
      o += fillShape(`<circle cx="${x}" cy="${y.toFixed(1)}" r="3.6"/>`, color, 0.25) + glow(`<circle cx="${x}" cy="${y.toFixed(1)}" r="3.6"/>`, color, 1.1);
    }
    const m = '<path d="M-32 18c-2-12 6-28 32-30 26 2 34 18 32 30z"/>';
    return fillShape(m, color, 0.1) + o;
  }
  if (name.startsWith('Spirochäten')) {
    let o = '';
    for (let k = 0; k < 6; k++) { const a = k * 30; o += `<g transform="rotate(${a})">${glow('<path d="M-26 0c2-4 4 4 6 0s4 4 6 0 4 4 6 0 4 4 6 0 4 4 6 0 4 4 6 0 4 4 6 0 4 4 6 0"/>', color, 1.3)}</g>`; }
    return o;
  }
  if (name.startsWith('Myxobakterien-Fruchtkörper')) {
    // Fruchtkörper: Stiel mit Sporenköpfchen
    const stalk = '<path d="M-3 28c0-14 1-26 3-34 2 8 3 20 3 34z"/>';
    let o = fillShape(stalk, color, 0.25) + glow(stalk, color, 1.4);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; o += fillShape(`<circle cx="${(Math.cos(a) * 9).toFixed(1)}" cy="${(-14 + Math.sin(a) * 7).toFixed(1)}" r="4.2"/>`, color, 0.3) + glow(`<circle cx="${(Math.cos(a) * 9).toFixed(1)}" cy="${(-14 + Math.sin(a) * 7).toFixed(1)}" r="4.2"/>`, color, 1.1); }
    return o;
  }
  if (name.startsWith('Staphylokokken')) return `<g transform="scale(2.4)">${foe('Staphylokokken', color)}</g>`;
  if (name.startsWith('Bdellovibrio-Rudel')) return `<g transform="translate(-14 -6)">${boss('Bdellovibrio', color)}</g><g transform="translate(18 14) scale(.7)">${boss('Bdellovibrio', color)}</g>`;
  // Allgemeiner Boss: große Rivalen-Kolonie
  return `<g transform="scale(2.4)">${foe('Rivalen', color)}</g>`;
}

/** Alle Gegnerformen für die Übersichtsseite */
export const FOE_NAMES = ['Kokken-Kolonie', 'Stäbchen-Schwarm', 'Spirillen', 'Vibrionen', 'Rivalen-Kolonie', 'Streptokokken-Kette', 'Staphylokokken-Traube', 'Spirochäten', 'Myxobakterien'];
export const BOSS_NAMES = [
  'Bdellovibrio (Räuberbakterium)', 'Myxobakterien-Schwarm', 'Streptomyces (Antibiotika)',
  'Bakteriophagen T4', 'Biofilm-Konsortium', 'Cyanobakterien-Matte', 'Rivalen-Kolonie 35', 'Asgard-Archaeon',
  'Streptokokken-Biofilm', 'Spirochäten-Knäuel', 'Myxobakterien-Fruchtkörper', 'Staphylokokken-Kolonie', 'Bdellovibrio-Rudel', 'Alphaproteobakterium',
];

/**
 * Endboss Asgard-Archaeon (Feedback 84), passend zum Porträt: runde Zelle mit S-Layer-Gitter,
 * Aktin-ähnlichen Fäden innen (blau, kein Zellkern) und langen, verzweigten Ausstülpungen
 * wie bei Prometheoarchaeum. Die Ausstülpungen tragen die Klasse „prot“ und schwingen sanft.
 */
export function asgard(): string {
  const mag = 'var(--r-dna)';
  let prot = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const c = Math.cos(a), sn = Math.sin(a);
    const x0 = c * 20, y0 = sn * 20, x1 = c * 34, y1 = sn * 34, x2 = c * 44, y2 = sn * 44;
    const bx = x1 + -sn * 6, by = y1 + c * 6;
    prot += `<g class="prot" style="animation-delay:${(-i * 0.4).toFixed(1)}s"><path d="M${x0.toFixed(1)} ${y0.toFixed(1)}Q${(x1 + sn * 4).toFixed(1)} ${(y1 - c * 4).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}M${x1.toFixed(1)} ${y1.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}"/></g>`;
  }
  let lattice = '';
  for (let k = -2; k <= 2; k++) lattice += `<path d="M${-18 + Math.abs(k) * 2} ${k * 7}h${36 - Math.abs(k) * 4}"/>`;
  for (let k = -2; k <= 2; k++) lattice += `<path d="M${k * 7} ${-18 + Math.abs(k) * 2}v${36 - Math.abs(k) * 4}"/>`;
  const fil = '<path d="M-8 -4c4-6 8 6 12 0s6 6 4 10M-6 6c4-4 6 2 10-2M-2 -9c2 4 6 2 8 6"/>';
  return glow(prot, mag, 1.4) +
    fillShape('<circle cx="0" cy="0" r="20"/>', mag, 0.18) + glow('<circle cx="0" cy="0" r="20"/>', mag, 2) +
    `<g opacity=".35">${glow(lattice, mag, 0.6)}</g>` +
    glow(fil, 'var(--r-aminosaeure)', 1.1);
}

/**
 * Finale der Stufe 2: Alphaproteobakterium (passend zum Porträt, orange-rot wie eine MitoTracker-Färbung):
 * Stäbchen mit Doppelmembran, Einstülpungen der inneren Membran (Vorläufer der Cristae) und einer Geißel.
 */
export function alpha(): string {
  const c = 'var(--r-glukose)';
  const outer = '<rect x="-30" y="-15" width="60" height="30" rx="15"/>';
  const inner = '<rect x="-26" y="-11" width="52" height="22" rx="11"/>';
  const cristae = '<path d="M-18 -11v9M-10 11v-9M-2 -11v9M6 11v-9M14 -11v9"/>';
  return glow('<path class="prot" d="M30 0c6-8 10 8 16 0s10 8 16 0"/>', c, 1.4) +
    fillShape(outer, c, 0.16) + glow(outer, c, 1.8) + glow(inner, c, 1.1) + glow(cristae, c, 1.1);
}

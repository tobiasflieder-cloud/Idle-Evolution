import { CAVEATUM, MYXO } from '../core/data';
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

/**
 * Jägerzelle des Eukaryoten (Stufe 3): amöboide Zelle mit Scheinfüßchen (Aktin), Zellkern, einem Mitochondrium
 * und Lysosomen (rosa Bläschen). Die Scheinfüßchen tragen die Klasse „prot“ und strecken sich sanft.
 */
export function hunter3(l: HunterLook): string {
  const c = 'var(--r-biomasse)';
  const cortex = 1.3 + Math.min(2, l.zellwand * 0.08);
  let out = '';
  if (l.kapsel > 0) {
    const pad = 3 + Math.min(5, l.kapsel * 0.25);
    out += `<ellipse cx="0" cy="0" rx="${17 + pad}" ry="${12 + pad}" fill="var(--violet)" fill-opacity=".1" stroke="var(--violet)" stroke-width="1" stroke-dasharray="1.5 2.5" opacity=".8"/>`;
  }
  // Scheinfüßchen nach vorn (zum Gegner), Länge wächst mit der Beweglichkeit
  const len = 1 + Math.min(0.8, l.geissel * 0.03);
  out += `<g class="prot">${fillShape(`<path d="M10 -6c${6 * len} -4 ${12 * len} -2 ${12 * len} 2s-${6 * len} 4 -${12 * len} 2z"/>`, c, 0.22)}${glow(`<path d="M10 -6c${6 * len} -4 ${12 * len} -2 ${12 * len} 2s-${6 * len} 4 -${12 * len} 2"/>`, c, 1.1)}</g>`;
  out += `<g class="prot" style="animation-delay:-2s">${glow(`<path d="M8 6c${5 * len} 2 ${9 * len} 6 ${8 * len} 9"/>`, c, 1.1)}</g>`;
  const body = '<path d="M-16 1c-2-8 5-13 13-12 5-4 14-1 15 6 2 6-1 12-8 13-6 4-15 3-18-2-3-1-3-3-2-5z"/>';
  out += fillShape(body, c, 0.22) + glow(body, c, cortex);
  out += fillShape('<circle cx="-5" cy="-1" r="4.6"/>', 'var(--cell-dna)', 0.35) + glow('<circle cx="-5" cy="-1" r="4.6"/>', 'var(--cell-dna)', 0.9);
  out += glow('<rect x="0" y="3" width="8" height="4" rx="2"/>', 'var(--r-glukose)', 0.8);
  for (const [x, y] of [[3, -6], [-10, 6], [6, -1]]) out += `<circle cx="${x}" cy="${y}" r="1.4" fill="var(--r-hydrolase)"/>`;
  const t = Math.min(5, Math.ceil(l.toxin / 3));
  for (let i = 0; i < t; i++) out += `<circle cx="${-12 + i * 3}" cy="${i % 2 ? -6 : -8}" r="1.1" fill="var(--rose)"/>`;
  if (l.lysozym > 0) out += `<path d="M-6 -14.5a3 3 0 1 0 0 5l-1.6-2.5z" fill="var(--r-enzym)"/>`;
  if (l.katalase > 0) out += `<path d="M5 -16l3 1v2.5c0 1.6-1.3 2.6-3 3.2-1.7-.6-3-1.6-3-3.2V-15z" fill="var(--r-enzym)" fill-opacity=".7"/>`;
  return out;
}

/**
 * Schutzzelle des Zellverbunds (Stufe 4, v0.71.0): die Amöbe der Stufe 3, dazu Bläschen mit aufgesammelten Giften
 * (violett) und ausgeworfene DNA-Fäden, mit denen Sentinel-Zellen Bakterien fangen.
 */
export function hunter4(l: HunterLook): string {
  const net = '<path d="M-14 -9c-6 -4 -9 1 -14 -4M-16 4c-6 0 -8 6 -14 3M-10 11c-3 5 -9 3 -12 7M-24 -10l-3 16M-20 3l-2 9"/>';
  let out = `<g class="prot" style="animation-delay:-1s" opacity=".75">${glow(net, 'var(--cell-dna)', 0.8)}</g>` + hunter3(l);
  for (const [x, y] of [[-1, -8], [-12, -4], [9, 5]]) out += `<circle cx="${x}" cy="${y}" r="1.7" fill="var(--violet)" fill-opacity=".85"/>`;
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
  // ---------- Stufe 3 ----------
  if (name.startsWith('Viren')) {
    // viele kleine Ikosaeder-Kapside
    let o = '';
    for (const [x, y] of [[-8, -6], [2, -8], [9, -1], [-3, 2], [5, 7], [-10, 6]]) {
      const h = `<path d="M${x} ${y - 3.4}l3 1.7v3.4l-3 1.7-3-1.7v-3.4z"/>`;
      o += fillShape(h, color, 0.3) + glow(h, color, 0.9);
    }
    return o;
  }
  if (name.startsWith('Pseudomonaden')) {
    // Stäbchen mit einer polaren Geißel
    return [[-4, -6, -10], [4, 5, 8]].map(([x, y, a]) =>
      `<g transform="translate(${x} ${y}) rotate(${a})">${fillShape('<rect x="-7" y="-3" width="14" height="6" rx="3"/>', color, 0.3)}${glow('<rect x="-7" y="-3" width="14" height="6" rx="3"/>', color, 1.2)}${glow('<path class="flag" d="M7 0c3-3 5 3 8 0"/>', color, 0.9)}</g>`).join('');
  }
  if (name.startsWith('Mykobakterien')) {
    // dicke Wachshülle (doppelte Linie), in Strängen zusammengelagert
    return [[-5, -5, 12], [4, 1, 6], [-3, 7, 16]].map(([x, y, a]) =>
      `<g transform="translate(${x} ${y}) rotate(${a})">${fillShape('<rect x="-8" y="-3" width="16" height="6" rx="3"/>', color, 0.3)}${glow('<rect x="-9.5" y="-4.5" width="19" height="9" rx="4.5"/>', color, 1.8)}${glow('<rect x="-8" y="-3" width="16" height="6" rx="3"/>', color, 0.8)}</g>`).join('');
  }
  if (name.startsWith('Legionellen')) {
    // schlanke Stäbchen, teils in einer Vakuole
    const vac = '<ellipse cx="0" cy="0" rx="13" ry="9"/>';
    return glow(vac, color, 0.8) + [[-4, -2, 20], [4, 3, -10]].map(([x, y, a]) =>
      `<g transform="translate(${x} ${y}) rotate(${a})">${fillShape('<rect x="-6" y="-2" width="12" height="4" rx="2"/>', color, 0.3)}${glow('<rect x="-6" y="-2" width="12" height="4" rx="2"/>', color, 1.1)}</g>`).join('');
  }
  if (name.startsWith('Vibrionen')) {
    const v = '<path d="M-8 4c-2-6 2-11 8-11 3 0 5 1 6 3-3-1-6 0-7 3s0 6 3 7c-4 2-8 1-10-2z"/>';
    return fillShape(v, color, 0.3) + glow(v, color, 1.4) + glow('<path d="M6 -4c3-2 5 2 8 0"/>', color, 1);
  }
  // ---------- Stufe 4 ----------
  if (name.startsWith('Pilzhyphen')) {
    // verzweigte Fäden mit Querwänden
    return glow('<path d="M-14 9c6-2 8-9 14-10s8-6 13-8M-3 1c4 3 6 7 13 7M-9 6c-1-6 0-10 3-15"/>', color, 2.4) +
      glow('<path d="M-9 4.500l2 3M1 -3l2 4M6 4.500l-1 4M-9 -2l3.5 1"/>', color, 0.8);
  }
  if (name.startsWith('Fadenwürmer')) {
    // spitz zulaufender, geschlängelter Wurm mit Schlund
    const w = '<path d="M-14 5c4-9 9-9 13-3s8 5 13-5c1-1 2.5 0 2 1.5-4 11-11 12-16 6s-6-3-9 2c-1 1.5-4 0-3-1.500z"/>';
    return `<g class="prot">${fillShape(w, color, 0.3)}${glow(w, color, 1.3)}${glow('<path d="M12 -2c-2 4-4 5-7 5"/>', color, 0.7)}<circle cx="8" cy="2" r="1.1" fill="${color}"/></g>`;
  }
  if (name.startsWith('Pseudomonas-Biofilm')) {
    // Stäbchen in Schleim, dazu grünblaues Pyocyanin
    const m = '<path d="M-14 8c-2-8 4-15 12-15s15 5 15 15z"/>';
    let o = fillShape(m, color, 0.16) + glow(m, color, 1.1);
    for (const [x, y, a] of [[-6, 3, 10], [1, -2, -20], [6, 4, 15]]) o += `<g transform="translate(${x} ${y}) rotate(${a})">${glow('<rect x="-4" y="-1.6" width="8" height="3.2" rx="1.6"/>', color, 1)}</g>`;
    for (const [x, y] of [[-10, -9], [3, -11], [12, -7]]) o += `<circle class="cloud" cx="${x}" cy="${y}" r="1.4" fill="var(--r-camp)"/>`;
    return o;
  }
  // Rivalen-Kolonie (allgemein)
  const blob = '<path d="M-11 0c0-7 6-11 11-10s11 4 11 10-5 10-11 10-11-3-11-10z"/>';
  return fillShape(blob, color, 0.25) + glow(blob, color, 1.5) + `<circle cx="-3" cy="-2" r="2" fill="${color}"/><circle cx="4" cy="3" r="2" fill="${color}"/>`;
}

/** Bosse (Mittelpunkt 0,0, Größe ca. 60) */
export function boss(name: string, color: string): string {
  // ---------- Stufe 4 (zuerst, weil manche Namen wie die früherer Bosse beginnen) ----------
  if (name === MYXO.name) return myxo();
  if (name === CAVEATUM.name) return caveatum();
  if (name === 'Bdellovibrio-Rudel') return [[-20, -14, 0.62, -12], [14, -18, 0.55, 14], [-6, 8, 0.7, 4], [20, 16, 0.6, -20]].map(([x, y, k, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${boss('Bdellovibrio', color)}</g>`).join('');
  if (name === 'Wimpertierchen-Schwarm') return [[-16, -16, 0.55, -10], [18, -4, 0.62, 14], [-12, 16, 0.6, 6]].map(([x, y, k, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${wimper()}</g>`).join('');
  if (name === 'Vampirella') {
    // orangerote Kugel mit feinen, strahlenförmigen Scheinfüßchen
    const c = 'hsl(18 95% 62%)';
    let rays = '';
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = 30 + (i % 3) * 4; rays += `<path d="M${(Math.cos(a) * 17).toFixed(1)} ${(Math.sin(a) * 17).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}"/>`; }
    const b = '<circle cx="0" cy="0" r="18"/>';
    return `<g class="prot">${glow(rays, c, 0.8)}</g>` + fillShape(b, c, 0.4) + glow(b, c, 1.8) + glow('<circle cx="-5" cy="-3" r="4"/><circle cx="6" cy="4" r="5"/><circle cx="4" cy="-8" r="2.5"/>', c, 0.8);
  }
  if (name.startsWith('Physarum')) {
    // gelbes Adernetz, vorn ein Fächer
    const c = 'hsl(50 95% 60%)';
    const fan = '<path d="M6 -26c14 2 26 12 26 26s-12 24-26 26c5-8 7-17 7-26s-2-18-7-26z"/>';
    return fillShape(fan, c, 0.35) + glow(fan, c, 1.6) +
      glow('<path d="M13 0c-14 0-24 2-44-2"/>', c, 3.4) +
      glow('<path d="M9 -16c-10 4-14 10-24 14M9 16c-8-4-14-10-22-15M-15 -2c-6-8-10-10-16-16M-13 1c-6 6-8 12-16 17"/>', c, 2) +
      glow('<path d="M13 -10c6-2 10-4 14-4M14 2c6 0 10 1 16 1M12 12c6 2 9 4 13 5"/>', c, 0.9);
  }
  if (name.startsWith('Arthrobotrys')) {
    // Fäden mit dreizelligen Fangschlingen, eine hält einen Wurm
    const c = 'hsl(38 60% 74%)';
    let rings = '';
    for (const [x, y] of [[-16, -10], [12, 4], [-6, 18]]) rings += `<circle cx="${x}" cy="${y}" r="7"/>`;
    return glow('<path d="M-34 8c12-4 20-8 34-8s22-8 34-14M-16 -3c-2 10 4 14 10 16M12 -3c4 10 10 16 18 20"/>', c, 2.2) + glow(rings, c, 2.6) +
      `<g class="prot">${glow('<path d="M-30 -20c6-2 8 6 14 10s10 4 12 12"/>', color, 2.6)}</g>`;
  }
  if (name === 'Betrüger-Verbund' || name.startsWith('Rivalen-Verbund')) {
    // Fruchtkörper der Rivalen: dünner Stiel, großer Sporenkopf
    const c = name === 'Betrüger-Verbund' ? 'hsl(285 70% 72%)' : color;
    return [[-18, 26, 34, 6], [0, 28, 48, 9], [18, 26, 30, 6]].map(([x, y, h, r]) =>
      glow(`<path d="M${x} ${y}q3 ${-h / 2} 0 ${-h}"/>`, c, 2) + fillShape(`<circle cx="${x}" cy="${y - h}" r="${r}"/>`, c, 0.4) + glow(`<circle cx="${x}" cy="${y - h}" r="${r}"/>`, c, 1.4)).join('') +
      glow('<path d="M-30 28c10-4 50-4 60 0"/>', c, 1.4);
  }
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
  if (name.startsWith('Stickstoff-Fixierer')) {
    // UCYN-A: Trauben kleiner, runder Zellen
    let o = '';
    for (const [x, y] of [[-16, -8], [0, -16], [16, -8], [-8, 6], [9, 7], [-22, 10], [23, 11], [0, 21]]) {
      o += fillShape(`<circle cx="${x}" cy="${y}" r="7.5"/>`, color, 0.28) + glow(`<circle cx="${x}" cy="${y}" r="7.5"/>`, color, 1.4) + glow(`<path d="M${x - 4} ${y - 2}q4 -3 8 0M${x - 4} ${y + 2}q4 -3 8 0"/>`, 'var(--r-aminosaeure)', 0.9);
    }
    return o;
  }
  if (name.startsWith('Asgard')) return asgard();
  if (name.startsWith('Wimpertierchen')) return wimper();
  if (name.startsWith('Mimivirus')) return mimi();
  if (name.startsWith('Marseillevirus') || name.startsWith('Pandoravirus')) {
    const pandora = name.startsWith('Pandora');
    const shape = pandora ? '<ellipse cx="0" cy="0" rx="26" ry="16"/>' : '<path d="M0 -24l21 12v24l-21 12-21-12v-24z"/>';
    return fillShape(shape, color, 0.22) + glow(shape, color, 1.8) + (pandora ? glow('<path d="M24 -4v8"/>', color, 2.4) : glow('<path d="M0 -24v48M-21 -12l42 24M21 -12l-42 24"/>', color, 0.6));
  }
  if (name.startsWith('Mykobakterien-Kolonie') || name.startsWith('Mycobacterium')) return `<g transform="scale(2.2)">${foe('Mykobakterien', color)}</g>`;
  if (name.startsWith('Legionellen')) return `<g transform="scale(2.2)">${foe('Legionellen', color)}</g>`;
  if (name.startsWith('Naegleria') || name.startsWith('Rivalen-Amöben')) return `<g transform="scale(2)">${hunter3({ geissel: 10, zellwand: 0, toxin: 0, kapsel: 0, lysozym: 0, katalase: 0 }).replace(/var\(--r-biomasse\)/g, color)}</g>`;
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
export const FOE_NAMES = ['Kokken-Kolonie', 'Stäbchen-Schwarm', 'Spirillen', 'Vibrionen', 'Rivalen-Kolonie', 'Streptokokken-Kette', 'Staphylokokken-Traube', 'Spirochäten', 'Myxobakterien', 'Viren-Schwarm', 'Pseudomonaden', 'Mykobakterien', 'Legionellen', 'Pilzhyphen', 'Fadenwürmer', 'Pseudomonas-Biofilm'];
export const BOSS_NAMES = [
  'Bdellovibrio (Räuberbakterium)', 'Myxobakterien-Schwarm', 'Streptomyces (Antibiotika)',
  'Bakteriophagen T4', 'Biofilm-Konsortium', 'Cyanobakterien-Matte', 'Rivalen-Kolonie 35', 'Asgard-Archaeon',
  'Streptokokken-Biofilm', 'Spirochäten-Knäuel', 'Myxobakterien-Fruchtkörper', 'Staphylokokken-Kolonie', 'Bdellovibrio-Rudel', 'Alphaproteobakterium',
  'Marseillevirus', 'Mykobakterien-Kolonie', 'Wimpertierchen', 'Pandoravirus', 'Naegleria (Räuber-Amöbe)', 'Stickstoff-Fixierer (UCYN-A)', 'Mimivirus',
  'Wimpertierchen-Schwarm', 'Vampirella', MYXO.name, 'Physarum (Schleimpilz)', 'Arthrobotrys (Fangpilz)', 'Betrüger-Verbund', CAVEATUM.name,
];

/** Zwischenboss der Stufe 4: Fruchtkörper von Myxococcus (passend zum Porträt): Kuppel voller runder Sporen, am Fuß gleitende Stäbchen */
export function myxo(): string {
  const c = 'hsl(28 90% 64%)';
  const dome = '<path d="M-20 22c-8-18 2-44 20-44s28 26 20 44z"/>';
  let sp = '';
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 17 * Math.sqrt(i / 26); sp += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r * 1.1 - 2).toFixed(1)}" r="2.4"/>`; }
  let rods = '';
  for (let i = 0; i < 9; i++) rods += `<rect x="${-38 + i * 8}" y="${22 + (i % 3) * 3}" width="8" height="2.6" rx="1.3"/>`;
  return fillShape(dome, c, 0.2) + glow(dome, c, 1.8) + glow(sp, c, 0.8) + `<g class="prot">${glow(rods, 'hsl(345 85% 72%)', 1)}</g>`;
}

/** Finale der Stufe 4: Dictyostelium caveatum (passend zum Porträt): violette Amöbe mit langen Armen, in ihr verschluckte grüne Amöben */
export function caveatum(): string {
  const c = 'hsl(288 80% 66%)', prey = 'var(--r-biomasse)';
  let arms = '', inner = '';
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.15, x = Math.cos(a), y = Math.sin(a), r = 34 + (i % 3) * 4;
    arms += `<path d="M${(x * 18).toFixed(1)} ${(y * 18).toFixed(1)}Q${(x * 27 - y * 4).toFixed(1)} ${(y * 27 + x * 4).toFixed(1)} ${(x * r).toFixed(1)} ${(y * r).toFixed(1)}"/>`;
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 60;
    const e = `<ellipse cx="0" cy="-13" rx="3.6" ry="2.4"/>`;
    inner += `<g transform="rotate(${a})">${fillShape(e, prey, 0.45)}${glow(e, prey, 0.9)}</g>`;
  }
  const body = '<circle cx="0" cy="0" r="19.5"/>', nuc = '<circle cx="0" cy="0" r="6.5"/>';
  return `<g class="prot">${glow(arms, c, 3)}</g>` + fillShape(body, c, 0.28) + glow(body, c, 2) + fillShape(nuc, 'var(--cell-dna)', 0.45) + glow(nuc, 'var(--cell-dna)', 1) + inner;
}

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
 * Zwischenboss der Stufe 3: Wimpertierchen (Ciliat, passend zum Porträt): großer, länglicher Einzeller mit
 * dichtem Wimpernkleid, Zellmund und Großkern. Die Wimpern schlagen (Klasse „prot“).
 */
export function wimper(): string {
  const c = 'var(--r-aminosaeure)';
  const body = '<path d="M-32 2c-2-12 14-20 32-19s34 8 32 19-16 17-32 16-34-5-32-16z"/>';
  let cil = '';
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const x = Math.cos(a) * 32, y = Math.sin(a) * 17;
    cil += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(a) * 5).toFixed(1)} ${(Math.sin(a) * 5).toFixed(1)}"/>`;
  }
  return `<g class="prot">${glow(cil, c, 0.8)}</g>` + fillShape(body, c, 0.16) + glow(body, c, 1.8) +
    fillShape('<ellipse cx="-4" cy="0" rx="9" ry="5"/>', 'var(--cell-dna)', 0.35) + glow('<ellipse cx="-4" cy="0" rx="9" ry="5"/>', 'var(--cell-dna)', 1) +
    glow('<path d="M14 4c4-2 8 0 10 4"/>', c, 1.2) + glow('<circle cx="-20" cy="-4" r="3"/><circle cx="18" cy="-6" r="2.4"/>', c, 0.8);
}

/**
 * Finale der Stufe 3: Mimivirus (passend zum Porträt): großes Ikosaeder-Kapsid mit dichtem Fasermantel
 * und dem „Stargate“, einer sternförmigen Öffnung an einer Ecke, durch die das Erbgut austritt.
 */
export function mimi(): string {
  const c = 'var(--r-dna)';
  const cap = '<path d="M0 -26l23 13v26l-23 13-23-13v-26z"/>';
  let fib = '';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r0 = 24, r1 = 33;
    fib += `<path d="M${(Math.cos(a) * r0).toFixed(1)} ${(Math.sin(a) * r0).toFixed(1)}L${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}"/>`;
  }
  return `<g class="prot" opacity=".7">${glow(fib, c, 0.7)}</g>` + fillShape(cap, c, 0.18) + glow(cap, c, 2) +
    glow('<path d="M0 -26v52M-23 -13l46 26M23 -13l-46 26"/>', c, 0.5) + glow('<path d="M0 -30l2 4 4 0-3 3 1 4-4-2-4 2 1-4-3-3 4 0z"/>', 'var(--r-atp)', 1);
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

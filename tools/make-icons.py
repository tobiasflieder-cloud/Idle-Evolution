# Aufruf: python3 tools/make-icons.py src/assets/icons
# Erzeugt die Fluoreszenz-Icons (viewBox 32x32). Leuchten: dieselbe Form breiter und transparent darunter.
import os, sys
OUT = sys.argv[1]
SW = 1.8

def icon(color, body, fill_parts='', glow=True):
    """body: Linienelemente (ohne Farbe); fill_parts: halbtransparente Flächen"""
    g = f'<g stroke="{color}" stroke-width="{SW*2.6:.1f}" style="opacity:var(--icon-glow,.22)">{body}</g>' if glow else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">'
            f'{fill_parts}{g}<g stroke="{color}" stroke-width="{SW}">{body}</g></svg>')

def fill(color, d, op=.22):
    return d.replace('/>', f' fill="{color}" fill-opacity="{op}" stroke="none"/>')

C = {
 'bio': 'var(--r-biomasse)', 'atp': 'var(--r-atp)', 'glu': 'var(--r-glukose)', 'ami': 'var(--r-aminosaeure)',
 'pro': 'var(--r-protein)', 'enz': 'var(--r-enzym)', 'loot': 'var(--r-beutereste)', 'nuc': 'var(--r-nukleotid)',
 'dna': 'var(--r-dna)', 'fg': 'var(--r-fremdgen)', 'line': 'var(--cell-line)', 'ribo': 'var(--cell-ribo)', 'cdna': 'var(--cell-dna)',
 'ochre': 'var(--ochre)', 'violet': 'var(--violet)', 'rose': 'var(--rose)', 'blue': 'var(--blue)', 'cur': 'currentColor',
}

def hexagon(cx, cy, r):
    import math
    pts = [(cx + r*math.cos(math.pi/6 + k*math.pi/3), cy + r*math.sin(math.pi/6 + k*math.pi/3)) for k in range(6)]
    return 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z', pts

I = {}

# Biomasse: Zelle im Teilungsbeginn (zwei verbundene Zellkörper) – wachsende Masse
I['biomasse'] = icon(C['bio'],
  '<path d="M9 9c5-4 14-4 14 4 0 3-2 4-2 4s3 1 3 5c0 7-11 8-16 4C3 22 3 13 9 9z"/><path d="M12 15c2 1 5 1 7-1"/>',
  fill(C['bio'], '<path d="M9 9c5-4 14-4 14 4 0 3-2 4-2 4s3 1 3 5c0 7-11 8-16 4C3 22 3 13 9 9z"/>'))

# ATP: Adenin (Ring) – Ribose (Fünfeck) – drei Phosphate
I['atp'] = icon(C['atp'],
  '<circle cx="6.5" cy="11" r="3.5"/><path d="M8.5 14.5l2.5 3.5"/><path d="M11 18l3-2.5 3 2.5-1.2 3.5h-3.6z"/>'
  '<path d="M17 18h2"/><circle cx="21" cy="18" r="2"/><path d="M23 18h.5"/><circle cx="25.5" cy="18" r="2"/><path d="M27.5 18h.5"/><circle cx="29" cy="18" r="1.6"/>',
  fill(C['atp'], '<circle cx="21" cy="18" r="2"/>', .4) + fill(C['atp'], '<circle cx="25.5" cy="18" r="2"/>', .4) + fill(C['atp'], '<circle cx="29" cy="18" r="1.6"/>', .4))

# Glukose: Sechsring mit Sauerstoff im Ring
d, pts = hexagon(16, 16, 9)
ox, oy = pts[5]
I['glukose'] = icon(C['glu'], f'<path d="{d}"/><circle cx="{ox:.2f}" cy="{oy:.2f}" r="2.2"/><path d="M{pts[1][0]:.2f} {pts[1][1]:.2f}v4"/>',
  fill(C['glu'], f'<path d="{d}"/>'))

# Stärke: Kette aus Sechsringen
parts = ''; fills = ''
for i, (x, y) in enumerate([(7, 18), (16, 13), (25, 18)]):
    d, p = hexagon(x, y, 4.6)
    parts += f'<path d="{d}"/>'; fills += fill(C['glu'], f'<path d="{d}"/>', .18)
parts += '<path d="M11 16l1-1M20.5 15l1 1"/>'
I['staerke'] = icon(C['glu'], parts, fills)

# Aminosäure: Baustein mit Amino- und Carboxylgruppe und Seitenkette
I['aminosaeure'] = icon(C['ami'],
  '<circle cx="16" cy="16" r="4.5"/><path d="M11.5 16H5M20.5 16H27M16 20.5V27"/><circle cx="4.5" cy="16" r="1.6"/><circle cx="27.5" cy="16" r="1.6"/><path d="M14 27h4"/>',
  fill(C['ami'], '<circle cx="16" cy="16" r="4.5"/>', .35))

# Protein: gefaltete Perlenkette
chain = 'M5 24c0-5 6-5 6-10s-5-6-3-9 7 0 8 4 1 8 5 8 7-4 6-8'
beads = ''.join(f'<circle cx="{x}" cy="{y}" r="1.7"/>' for x, y in [(5, 24), (11, 14), (8, 5), (16, 9), (21, 17), (27, 9)])
I['protein'] = icon(C['pro'], f'<path d="{chain}"/>{beads}', ''.join(fill(C['pro'], f'<circle cx="{x}" cy="{y}" r="1.7"/>', .6) for x, y in [(5, 24), (11, 14), (8, 5), (16, 9), (21, 17), (27, 9)]))

# Enzym: Protein mit Bindungstasche und Substrat
enz = 'M24 9.5A10 10 0 1 0 24 22.5L17 18.5a3 3 0 0 1 0-5z'
I['enzym'] = icon(C['enz'], f'<path d="{enz}"/><circle cx="25" cy="16" r="2.6"/>', fill(C['enz'], f'<path d="{enz}"/>', .25) + fill(C['enz'], '<circle cx="25" cy="16" r="2.6"/>', .5))

# DNA: Doppelhelix mit Basenpaaren
I['dna'] = icon(C['dna'],
  '<path d="M10 3c0 7 12 7 12 13s-12 6-12 13"/><path d="M22 3c0 7-12 7-12 13s12 6 12 13"/><path d="M12 7h8M14 11.5h4M14 20.5h4M12 25h8"/>')

# Fremdgene (Feedback 136): abgerissenes DNA-Stück einer fremden Zelle, Bruchkanten gezackt, wird aufgenommen
I['fremdgen'] = icon(C['fg'],
  '<path d="M9 7c0 5 9 5 9 10s-9 5-9 8"/><path d="M18 7c0 5-9 5-9 10s9 5 9 8"/><path d="M11 11h5M12.5 20.5h2"/>'
  '<path d="M7 5.5l2 1.5 2-1.6 2 1.6 2-1.6 2 1.6 2-1.5"/><path d="M7 26.5l2-1.5 2 1.6 2-1.6 2 1.6 2-1.6 2 1.5"/>'
  '<path d="M23 12.5h5.5M26 9.5l2.6 3-2.6 3"/>')

# Nukleotid: Phosphat – Zucker (Fünfeck) – Base
I['nukleotid'] = icon(C['nuc'],
  '<circle cx="6" cy="9" r="3"/><path d="M8.5 11l3 2.5"/><path d="M12 13.5l4-3 4 3-1.5 4.5h-5z"/><path d="M20 13.5l3 0"/><rect x="23" y="9" width="6" height="9" rx="1.5"/>',
  fill(C['nuc'], '<rect x="23" y="9" width="6" height="9" rx="1.5"/>', .35) + fill(C['nuc'], '<circle cx="6" cy="9" r="3"/>', .35))

# Beutereste: zerfallene Zelle mit Bruchstücken
I['beutereste'] = icon(C['loot'],
  '<path d="M7 13c1-5 6-8 11-7"/><path d="M22 8c3 2 4 6 3 9"/><path d="M23 21c-2 4-7 6-12 4"/><path d="M8 22c-2-2-2-4-1.5-6"/><circle cx="15" cy="15" r="1.3"/><circle cx="19" cy="18" r="1"/><path d="M12 18l1.5 1"/>',
  fill(C['loot'], '<circle cx="15" cy="15" r="2"/>', .35))

# Zytoplasma: Zellinneres mit Makromolekülen
I['zytoplasma'] = icon(C['bio'],
  '<rect x="3" y="8" width="26" height="16" rx="8"/><circle cx="10" cy="14" r="1.4"/><circle cx="16" cy="19" r="1.4"/><circle cx="21" cy="13" r="1.4"/><circle cx="24" cy="18.5" r="1"/><circle cx="12" cy="19" r="1"/>',
  fill(C['bio'], '<rect x="3" y="8" width="26" height="16" rx="8"/>', .18))

# Zellmembran: Lipid-Doppelschicht mit Transporter
heads = ''.join(f'<circle cx="{x}" cy="8" r="1.8"/><circle cx="{x}" cy="24" r="1.8"/><path d="M{x-.6} 10v4M{x+.6} 10v4M{x-.6} 18v4M{x+.6} 18v4"/>' for x in (4, 9, 23, 28))
I['membran'] = icon(C['line'], heads + '<rect x="12.5" y="5" width="7" height="22" rx="3.5"/><path d="M16 9v14"/>',
  fill('var(--r-glukose)', '<rect x="12.5" y="5" width="7" height="22" rx="3.5"/>', .3))

# Ribosom: große und kleine Untereinheit mit mRNA
I['ribosom'] = icon(C['ribo'],
  '<path d="M6 15c0-6 4.5-9 10-9s10 3 10 9z"/><path d="M9 19h14c0 4-3 6-7 6s-7-2-7-6z"/><path d="M2 17.2h28" stroke-dasharray="1.5 2.2"/>',
  fill(C['ribo'], '<path d="M6 15c0-6 4.5-9 10-9s10 3 10 9z"/>', .3) + fill(C['ribo'], '<path d="M9 19h14c0 4-3 6-7 6s-7-2-7-6z"/>', .2))

# Geißel: Motor in der Membran + Filament
I['geissel'] = icon(C['line'],
  '<path d="M3 11v10M7 11v10"/><circle cx="5" cy="16" r="2.4"/><path d="M7.5 16H10c3-6 5 6 8 0s5 6 8 0 3-3 4-2"/>',
  fill(C['line'], '<circle cx="5" cy="16" r="2.4"/>', .35))

# Plasmid: DNA-Ring mit Genmarkierungen
I['plasmid'] = icon(C['cdna'],
  '<circle cx="16" cy="16" r="10"/>',
  '<path d="M8.5 9.3A10 10 0 0 1 16 6" stroke="var(--r-nukleotid)" stroke-width="3.6"/><path d="M26 16a10 10 0 0 1-4 8" stroke="var(--r-atp)" stroke-width="3.6"/><path d="M8 22a10 10 0 0 1-2-4" stroke="var(--r-nukleotid)" stroke-width="3.6"/>')

# Nukleoid: verdrillte DNA-Schleife (Supercoil)
I['nukleoid'] = icon(C['cdna'],
  '<path d="M6 16c0-6 5-9 9-6s2 8 6 9 6-3 5-7-6-6-10-3-7 9-4 12 9 2 10-1"/>',
  fill(C['cdna'], '<circle cx="16" cy="16" r="11"/>', .1))

# Gen: DNA-Abschnitt mit markiertem Gen
I['gen'] = icon(C['dna'],
  '<path d="M3 12c4-4 6 4 10 0s6 4 10 0 4 0 6 0M3 20c4 4 6-4 10 0s6-4 10 0 4 0 6 0"/><rect x="11" y="9" width="10" height="14" rx="2"/>',
  fill(C['dna'], '<rect x="11" y="9" width="10" height="14" rx="2"/>', .3))

# Generation: Zellteilung mit Septum
I['generation'] = icon(C['cur'],
  '<path d="M16 7.5C14 5.5 11 5 9 5 4.5 5 2 9 2 16s2.5 11 7 11c2 0 5-.5 7-2.5 2 2 5 2.5 7 2.5 4.5 0 7-4 7-11S27.5 5 23 5c-2 0-5 .5-7 2.5z"/><path d="M16 8v16"/><path d="M7 14c1 2 3 2 4 0M21 14c1 2 3 2 4 0"/>')

# Zelle (Tab): Stäbchenbakterium mit Nukleoid
I['zelle'] = icon(C['cur'],
  '<rect x="2" y="9" width="28" height="14" rx="7"/><path d="M10 16c2-3 4 3 6 0s4 3 6 0"/>')

# Stoffwechsel (Tab): Kreislauf mit Energie
I['stoffwechsel'] = icon(C['cur'],
  '<path d="M26 12A11 11 0 0 0 7 9"/><path d="M7 4v5h5"/><path d="M6 20a11 11 0 0 0 19 3"/><path d="M25 28v-5h-5"/><path d="M17 9l-4 7h6l-4 7"/>')

# Kampf (Tab): Jägerzelle greift Kokke an
I['kampf'] = icon(C['cur'],
  '<rect x="2" y="12" width="15" height="9" rx="4.5"/><path d="M17 16.5h3"/><circle cx="25" cy="16.5" r="4.5"/><path d="M21 9l1.5 2M27 9.5l-1 2M23 23.5l.5 2"/>')

# Optionen (Tab): Zahnrad
import math
pts = []
for k in range(16):
    a = k * math.pi / 8
    r = 12 if k % 2 == 0 else 9.5
    pts.append((16 + r*math.cos(a), 16 + r*math.sin(a)))
gear = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
I['optionen'] = icon(C['cur'], f'<path d="{gear}"/><circle cx="16" cy="16" r="3.5"/>')

# Jägerzelle: Stäbchen mit Pili und Geißel
I['jaeger'] = icon(C['bio'],
  '<rect x="4" y="11" width="18" height="10" rx="5"/><path d="M22 16c2-3 3 3 5 0s2 2 3 1"/><path d="M8 11l-1-3M13 11V8M18 11l1-3M8 21l-1 3M13 21v3M18 21l1 3"/>',
  fill(C['bio'], '<rect x="4" y="11" width="18" height="10" rx="5"/>', .25))

# Zellwand: Peptidoglykan-Netz (Zuckerketten quer vernetzt)
I['zellwand'] = icon(C['ochre'],
  '<path d="M3 9h26M3 16h26M3 23h26"/><path d="M8 9v7M18 9v7M13 16v7M23 16v7"/><circle cx="8" cy="9" r="1"/><circle cx="18" cy="16" r="1"/><circle cx="13" cy="23" r="1"/>')

# Toxin (Bakteriozin): Zelle gibt Toxine ab, Pore in fremder Membran
I['toxin'] = icon(C['rose'],
  '<circle cx="9" cy="16" r="6"/><path d="M24 4v10M24 18v10M27 4v10M27 18v10"/><path d="M15.5 14l3-1.5M15.5 18l3 1.5M16 16h3"/>',
  fill(C['rose'], '<circle cx="9" cy="16" r="6"/>', .25))

# Kapsel: Zelle in Schleimhülle
I['kapsel'] = icon(C['violet'],
  '<rect x="7" y="11" width="18" height="10" rx="5"/><rect x="2.5" y="6" width="27" height="20" rx="10" stroke-dasharray="2.5 2.5"/>',
  fill(C['violet'], '<rect x="2.5" y="6" width="27" height="20" rx="10"/>', .15))

# Sauerstoff: O2 mit Doppelbindung
I['sauerstoff'] = icon(C['blue'],
  '<circle cx="9" cy="16" r="5.5"/><circle cx="23" cy="16" r="5.5"/><path d="M14.5 14h3M14.5 18h3"/>',
  fill(C['blue'], '<circle cx="9" cy="16" r="5.5"/>', .2) + fill(C['blue'], '<circle cx="23" cy="16" r="5.5"/>', .2))

# Chaperon (GroEL/GroES): Fass aus zwei Ringen mit Deckel, darin ein faltendes Protein
I['chaperon'] = icon(C['enz'],
  '<rect x="8" y="9" width="16" height="9" rx="3"/><rect x="8" y="18" width="16" height="9" rx="3"/><path d="M10 6.5h12"/><path d="M13 13c2-2 4 2 6 0M13 22c2 2 4-2 6 0"/>',
  fill(C['enz'], '<rect x="8" y="9" width="16" height="18" rx="3"/>', .2))

for k, v in I.items():
    open(os.path.join(OUT, k + '.svg'), 'w').write(v + '\n')
print(len(I), 'Icons')

# Übersichtsseite (public/icons.html): alle Icons nebeneinander, dunkel und hell, in drei Größen
import re
css = open(os.path.join(os.path.dirname(__file__), '..', 'src', 'app.css')).read()
dark = re.search(r':root \{(.*?)\n\}', css, re.S).group(1)
light = re.search(r":root\[data-theme='light'\] \{(.*?)\n\}", css, re.S).group(1)
cells = ''.join(
    f'<figure>{"".join(f"<span style=\'width:{s}px;height:{s}px\'>{v}</span>" for s in (16, 24, 48))}<figcaption>{k}</figcaption></figure>'
    for k, v in sorted(I.items()))
html = f'''<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Icon-Übersicht</title><style>
.dark{{{dark}}} .light{{{light}}}
body{{margin:0;font:14px system-ui,sans-serif}}
section{{padding:16px;background:var(--paper);color:var(--ink)}}
h2{{margin:0 0 12px;font-family:Georgia,serif}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px}}
figure{{margin:0;padding:10px;border:1px solid var(--line-soft);border-radius:14px;display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px}}
figure span{{display:inline-flex}} figure svg{{width:100%;height:100%}}
figcaption{{flex-basis:100%;font-size:12px;color:var(--ink-2)}}
</style></head><body>
<section class="dark"><h2>Dunkel (Standard)</h2><div class="grid">{cells}</div></section>
<section class="light"><h2>Hell</h2><div class="grid">{cells}</div></section>
</body></html>'''
os.makedirs(os.path.join(OUT, '..', '..', '..', 'public'), exist_ok=True)
open(os.path.join(OUT, '..', '..', '..', 'public', 'icons.html'), 'w').write(html)
print('Übersicht: public/icons.html')

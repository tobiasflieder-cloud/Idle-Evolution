#!/usr/bin/env node
// Auswertung eines exportierten Spielprotokolls (Feedback 118).
// Aufruf: npm run analyze -- idle-evolution-protokoll-2026-12-07.json
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Aufruf: npm run analyze -- <protokoll.json>');
  process.exit(1);
}
const data = JSON.parse(readFileSync(file, 'utf8'));
const E = (data.entries ?? data).slice().sort((a, b) => a.t - b.t);
if (!E.length) { console.log('Protokoll ist leer.'); process.exit(0); }

const BUYS = new Set(['struct', 'unlock', 'path-eff', 'path-eco', 'path-special', 'spec', 'enzyme', 'enzLvl', 'meta', 'creature', 'trait', 'cenz', 'dnaBoost', 'gene', 'bulk']);
const isBuy = (e) => e.k === 'act' && BUYS.has(e.a) && !e.bulk;
const fmtT = (ms) => { const s = Math.round(ms / 1000); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`; };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const median = (a) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

// ---------- Sitzungen: zwischen „open“ und „close“ ----------
const sessions = [];
let cur = null;
for (const e of E) {
  if (e.k === 'open') { if (cur) { cur.end = cur.last; sessions.push(cur); } cur = { start: e.t, last: e.t, away: e.away ?? 0, events: [] }; }
  else if (cur) { cur.events.push(e); cur.last = e.t; if (e.k === 'close') { cur.end = e.t; sessions.push(cur); cur = null; } }
}
if (cur) { cur.end = cur.last; sessions.push(cur); }
const activeMs = sessions.reduce((a, s) => a + (s.end - s.start), 0);

// ---------- Klicks ----------
const taps = E.filter((e) => e.k === 'snap').reduce((a, e) => a + (e.taps ?? 0), 0);
const buys = E.filter(isBuy);
const tabs = E.filter((e) => e.k === 'tab').length;
const wins = E.filter((e) => e.k === 'win').length;
const other = E.filter((e) => e.k === 'mode' || (e.k === 'act' && String(e.a).startsWith('combat-')) || (e.k === 'act' && (e.a === 'bossStart' || e.a === 'ferment'))).length;
const clicks = taps + buys.length + tabs + wins + other;

console.log(`Protokoll ${file}`);
console.log(`  Zeitraum: ${new Date(E[0].t).toLocaleString('de-DE')} – ${new Date(E.at(-1).t).toLocaleString('de-DE')} · ${E.length} Einträge · App-Version ${data.version ?? '?'}`);
// Versionen (Feedback 144): `v` an jedem open-Eintrag, `update` beim Versionswechsel; ältere Einträge ohne `v`
{
  const seen = [];
  for (const e of E) if (e.k === 'open' && e.v && seen.at(-1) !== e.v) seen.push(e.v);
  const ups = E.filter((e) => e.k === 'update');
  const snapsN = E.filter((e) => e.k === 'snap').length;
  console.log(`  Versionen: ${seen.length ? seen.join(' → ') : 'nicht vermerkt (Protokoll vor v0.24.0)'} · Schnappschüsse: ${snapsN}`);
  for (const u of ups) console.log(`    Update ${u.from} → ${u.to} am ${new Date(u.t).toLocaleString('de-DE')}`);
}
console.log(`  Sitzungen: ${sessions.length} · aktiv insgesamt ${fmtT(activeMs)} · Ø Sitzung ${fmtT(activeMs / Math.max(1, sessions.length))}`);
console.log(`  Klicks: ${clicks} (${buys.length} Käufe, ${taps} Tipps auf die Zelle, ${tabs} Reiterwechsel, ${wins} Fenster geöffnet, ${other} sonstige)`);
console.log(`  Klicks pro aktiver Minute: ${(clicks / Math.max(1, activeMs / 60000)).toFixed(1)} · Käufe pro aktiver Minute: ${(buys.length / Math.max(1, activeMs / 60000)).toFixed(1)}`);
console.log(`  Fensterwechsel pro Kauf (Reiter + Fenster): ${((tabs + wins) / Math.max(1, buys.length)).toFixed(2)}`);

// ---------- Käufe pro Rückkehr und Zeit bis zum nächsten Kauf ----------
// Rückkehr = Sitzung nach mindestens 5 min Pause. „Schub“ = Käufe bis zur ersten Lücke von über 60 s.
const returns = [];
for (const s of sessions) {
  if (s.away < 300) continue;
  const b = s.events.filter(isBuy);
  let n = 0, last = s.start, i = 0;
  for (; i < b.length; i++) { if (b[i].t - last > 60000 && n > 0) break; n++; last = b[i].t; }
  const next = b[i] ? b[i].t - last : null;
  returns.push({ away: s.away, n, wait: next });
}
console.log(`  Rückkehren nach Pause (≥ 5 min): ${returns.length}`);
for (const [lo, hi, name] of [[300, 1800, '5–30 min'], [1800, 7200, '30 min–2 h'], [7200, Infinity, 'über 2 h']]) {
  const g = returns.filter((r) => r.away >= lo && r.away < hi);
  if (!g.length) continue;
  const waits = g.filter((r) => r.wait != null).map((r) => r.wait);
  console.log(`    Pause ${name}: ${g.length}× · Käufe im ersten Schub Median ${median(g.map((r) => r.n))} (max ${Math.max(...g.map((r) => r.n))}) · danach bis zum nächsten Kauf Median ${waits.length ? fmtT(median(waits)) : '–'}`);
}

// ---------- Was wird gekauft? ----------
const byKind = {};
for (const b of buys) byKind[b.a] = (byKind[b.a] ?? 0) + 1;
const bulkInner = E.filter((e) => e.k === 'act' && e.bulk).length;
console.log('  Käufe nach Art:');
for (const [k, v] of Object.entries(byKind).sort((a, b) => b[1] - a[1])) console.log(`    ${k.padEnd(14)} ${String(v).padStart(6)}  (${pct(v, buys.length)} %)`);
if (bulkInner) console.log(`    davon über „Alle +1“ ausgelöst: ${bulkInner} Einzelstufen`);
const modes = {};
for (const b of buys) if (b.mode) modes[b.mode] = (modes[b.mode] ?? 0) + 1;
if (Object.keys(modes).length) console.log(`  Kaufmenge (Strukturen/Jägerzellen): ${Object.entries(modes).map(([m, v]) => `×${m}: ${v}`).join(' · ')}`);
const topIds = {};
for (const b of buys) if (b.id) topIds[`${b.a}:${b.id}`] = (topIds[`${b.a}:${b.id}`] ?? 0) + 1;
console.log(`  Häufigste Einzelkäufe: ${Object.entries(topIds).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(' · ')}`);

// ---------- Fenster und Reiter ----------
const winNames = {};
for (const e of E) if (e.k === 'win') winNames[e.name || '?'] = (winNames[e.name || '?'] ?? 0) + 1;
console.log(`  Häufigste Fenster: ${Object.entries(winNames).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(' · ') || '–'}`);
const tabNames = {};
for (const e of E) if (e.k === 'tab') tabNames[e.id] = (tabNames[e.id] ?? 0) + 1;
console.log(`  Reiterwechsel: ${Object.entries(tabNames).map(([k, v]) => `${k} ${v}`).join(' · ') || '–'}`);

// ---------- Verlauf je Generation (aus den Schnappschüssen) ----------
const snaps = E.filter((e) => e.k === 'snap');
const gens = new Map();
for (const s of snaps) {
  const key = `${s.stage ?? 1}-${s.gen}`;
  const g = gens.get(key) ?? { stage: s.stage ?? 1, gen: s.gen, first: s.t, last: s.t, rt: 0, wave: 0, str: 0, bio: 0, dna: 0, fg: 0 };
  g.last = s.t; g.rt = Math.max(g.rt, s.rt ?? 0); g.wave = Math.max(g.wave, s.wave ?? 0); g.str = Math.max(g.str, s.str ?? 0); g.bio = Math.max(g.bio, s.bio ?? 0); g.dna = Math.max(g.dna, s.dna ?? 0); g.fg = Math.max(g.fg, s.fg ?? 0);
  gens.set(key, g);
}
const e = (x) => (x >= 1e3 ? x.toExponential(2) : String(Math.round(x)));
console.log('  Generationen (Schnappschüsse):');
for (const g of gens.values()) console.log(`    Stufe ${g.stage} · Gen. ${g.gen}: Laufzeit bis ${fmtT(g.rt * 1000)} · höchste Welle ${g.wave} · Kampfkraft ${e(g.str)} · Biomasse ${e(g.bio)} pg · DNA-Vorrat ${e(g.dna)}${g.fg ? ` · Fremdgene-Vorrat bis ${e(g.fg)}` : ''}`);
// Fremdgene (v0.23.0): ausgegeben für Merkmale und Kampf-Enzyme
const fgSpent = E.filter((x) => x.k === 'act' && x.fg).reduce((a, x) => a + Number(x.fg), 0);
if (fgSpent) console.log(`  Fremdgene ausgegeben: ${e(fgSpent)} (Merkmale und Kampf-Enzyme)`);
const prest = E.filter((x) => x.k === 'act' && x.a === 'prestige');
if (prest.length) console.log(`  Generationswechsel: ${prest.map((p) => `Gen. ${p.lvl} (+${e(p.n)} DNA)`).join(' · ')}`);
const bosses = E.filter((x) => x.k === 'bossWait' || (x.k === 'act' && x.a === 'bossStart'));
if (bosses.length) console.log(`  Boss-Pausen: ${bosses.filter((x) => x.k === 'bossWait').length} · Boss gestartet: ${bosses.filter((x) => x.k === 'act').length}`);

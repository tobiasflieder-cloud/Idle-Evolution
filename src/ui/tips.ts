// Mini-Tutorial: kurze Hinweise, die genau einmal erscheinen, wenn sie gebraucht werden.
// Tipp 1 („Tippe auf die Zelle“) ist die Startkarte im Zellen-Reiter.
import type { GameState } from '../core/state';
import { ENZ } from '../core/data';
import { combatUnlocked, structureUnlocked, dnaGain } from '../core/actions';
import { stageOf } from '../core/tick';

export interface TipDef {
  id: string;
  text: string;
  /** CSS-Selektor des Elements, das kurz pulsiert */
  target: string;
  when: (s: GameState) => boolean;
}

const running = (s: GameState) => s.run.structures.zytoplasma.count > 0;

export const TIPS: TipDef[] = [
  {
    id: 'zytoplasma',
    text: 'Der Stoffwechsel läuft! Dein Zytoplasma baut jetzt von selbst Biomasse auf. Oben stehen alle Ressourcen: Tippe eine an, um Details zu sehen.',
    target: '.resbar .bar',
    when: running,
  },
  {
    id: 'atp',
    text: 'ATP ist kein Vorrat, sondern Leistung pro Sekunde. Sie wird automatisch auf alle Prozesse verteilt; reicht sie nicht, läuft alles langsamer. Woran es fehlt, zeigt der Stoffwechsel.',
    target: '[data-tab="stoffwechsel"]',
    when: (s) => running(s) && s.live.atpDemand > 0 && s.live.atpSupply < s.live.atpDemand * 0.99,
  },
  {
    id: 'ribosomen',
    text: 'Neue Strukturen schaltest du mit Biomasse frei. Ribosomen verknüpfen Aminosäuren zu Proteinen.',
    target: '[data-tip="unlock-ribosom"]',
    when: (s) => running(s) && !structureUnlocked(s, 'ribosom') && s.run.biomass.gte(200),
  },
  {
    id: 'proteine',
    text: 'Die ersten Proteine! Mit ihnen bezahlst du Effizienz-Level und Enzyme.',
    target: '[data-res="protein"]',
    when: (s) => s.run.proteins.gt(0.5),
  },
  {
    id: 'amylase',
    text: 'Enzyme erschließen neue Nährstoffe: Die Amylase spaltet Stärke aus der Umgebung in Zucker. Du findest sie im Stoffwechsel.',
    target: '[data-tab="stoffwechsel"]',
    when: (s) => !s.run.enzymes.amylase && s.run.proteins.gte(ENZ.amylase.cost * 0.5),
  },
  {
    id: 'kampf',
    text: 'Die Stärkequelle lockt Konkurrenten an. Jägerzellen kämpfen automatisch gegen Wellen. Ihre Beute liefert Nukleotide für die Replikation und Fremdgene, mit denen du die Jägerzellen verbesserst.',
    target: '[data-tab="kampf"]',
    when: combatUnlocked,
  },
  // Punkt 210 (v0.47.0): Fähigkeiten und Gegnertypen kurz erklären
  {
    id: 'faehigkeiten',
    text: 'Fähigkeiten wirken je nach Gegnertyp: stark ×3, schwach ×0,5 oder gar nicht. Das Symbol am Gegner (G− Gram-negativ, G+ Gram-positiv) zeigt den Typ. Nur die 2 belegten Plätze wirken: Colicine treffen Gram-negative Bakterien.',
    target: '[data-focus="abilities"]',
    when: (s) => s.run.creatures > 0 && s.run.highestWave >= 2 && stageOf(s) === 1,
  },
  {
    id: 'abschnitt',
    text: 'Neuer Abschnitt: Ab Welle 11 kommen nur noch Gram-negative Bakterien, danach Gram-positive, Biofilme und das Asgard-Archaeon. Belege die Plätze passend, bevor du den nächsten Boss startest.',
    target: '[data-focus="abilities"]',
    when: (s) => s.run.highestWave >= 11 && stageOf(s) === 1,
  },
  {
    id: 'generation',
    text: 'Ein Generationswechsel ist möglich. Alles wird zurückgesetzt außer der DNA. Mit ihr kaufst du Gene, die jede neue Generation stärker machen.',
    target: '[data-tab="evolution"]',
    when: (s) => dnaGain(s) > 0,
  },
];

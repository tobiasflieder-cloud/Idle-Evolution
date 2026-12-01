// Benannte Meilensteine der Strukturen. Kette bis 1000 Stück, große Boosts bei 100, 500 und 1000.
// Plasmide und Nukleoid sind teuer und haben deshalb eine eigene, kürzere Kette.
import type { Milestone, StructureId } from './data';

const m = (at: number, name: string, info: string, boosts: Milestone['boosts']): Milestone => ({ at, name, info, boosts });

export const MILESTONES: Record<StructureId, Milestone[]> = {
  zytoplasma: [
    m(10, 'Glykolyse-Enzymkomplexe', 'Die Enzyme der Glykolyse lagern sich zusammen; Zwischenprodukte wandern direkt weiter.', { biomass: 1.5 }),
    m(25, 'Metabolon', 'Enzyme aufeinanderfolgender Schritte arbeiten im Verbund, auch bei der Aminosäure-Synthese.', { amino: 1.5 }),
    m(50, 'Stoffwechsel-Netzwerk', 'Abbau- und Aufbauwege greifen eng ineinander.', { biomass: 1.5, amino: 1.5 }),
    m(100, 'Hochleistungs-Zytoplasma', 'Das ganze Zytoplasma ist auf Aufbau getrimmt.', { amino: 3 }),
    m(150, 'Pentosephosphatweg', 'Liefert NADPH und Ribose-5-phosphat für den Aufbau von Aminosäuren und Nukleotiden.', { amino: 1.3 }),
    m(200, 'Allosterische Regulation', 'Endprodukte bremsen ihre eigene Herstellung (Rückkopplung): Nichts wird auf Vorrat verschwendet.', { biomass: 1.3 }),
    m(300, 'Glykogen-Speicher', 'Überschüssiger Zucker wird als Glykogen eingelagert und bei Bedarf wieder abgebaut.', { biomass: 1.3 }),
    m(400, 'Anaplerotische Reaktionen', 'Füllen Zwischenprodukte des Stoffwechsels wieder auf, die für Aminosäuren abgezweigt wurden.', { amino: 1.3 }),
    m(500, 'Optimierter Kohlenstofffluss', 'Jeder Zweig des Stoffwechsels bekommt genau so viel Kohlenstoff, wie er braucht.', { biomass: 3 }),
    m(750, 'Substrat-Kanalisierung', 'Zwischenprodukte werden durch Tunnel im Enzymkomplex direkt weitergereicht, ohne ins Zytoplasma zu diffundieren.', { amino: 1.5 }),
    m(1000, 'Wachstum am Limit', 'Der Stoffwechsel arbeitet nahe an seiner theoretischen Höchstrate.', { biomass: 5, amino: 5 }),
  ],
  membran: [
    m(10, 'Porine', 'Kanalproteine lassen kleine Moleküle wie Zucker leichter passieren.', { uptake: 1.25 }),
    m(25, 'ABC-Transporter', 'Transporter, die Zucker unter ATP-Verbrauch auch gegen ein Gefälle in die Zelle pumpen.', { uptake: 1.5 }),
    m(50, 'Phosphotransferase-System', 'Zucker wird beim Transport gleich phosphoryliert und kann die Zelle nicht mehr verlassen.', { uptake: 1.25 }),
    m(100, 'Transporter-Teppich', 'Die Membran ist dicht mit Transportern besetzt.', { uptake: 2 }),
    m(150, 'Membran-Mikrodomänen', 'Transporter und Enzyme sammeln sich in Inseln der Membran und arbeiten dort zusammen.', { uptake: 1.2 }),
    m(200, 'Protonen-Symporter', 'Symporter nehmen Zucker zusammen mit Protonen auf und nutzen so den Protonengradienten.', { uptake: 1.2 }),
    m(300, 'Angepasste Membranfluidität', 'Die Zelle stellt die Fettsäuren ihrer Membran so ein, dass Transporter optimal beweglich bleiben.', { uptake: 1.2 }),
    m(400, 'Zuckersensoren', 'Zweikomponentensysteme melden, welcher Zucker draußen vorhanden ist; passende Transporter werden gebildet.', { env: 1.2 }),
    m(500, 'Hochaffine Transporter', 'Transporter binden Zucker selbst bei winzigen Konzentrationen.', { uptake: 2 }),
    m(750, 'Sec-Sekretionssystem', 'Exoenzyme werden durch die Membran ausgeschleust und spalten Nährstoffe in der Umgebung.', { env: 1.5 }),
    m(1000, 'Transport am Diffusionslimit', 'Jedes Zuckermolekül, das die Zelle trifft, wird aufgenommen.', { uptake: 3 }),
  ],
  ribosom: [
    m(10, 'Shine-Dalgarno-Erkennung', 'Ribosomen finden den Startpunkt auf der mRNA schneller.', { ribo: 1.3 }),
    m(25, 'Polysomen', 'Mehrere Ribosomen lesen gleichzeitig dieselbe mRNA ab.', { ribo: 2 }),
    m(50, 'Gekoppelte Transkription und Translation', 'Bei Bakterien beginnen Ribosomen schon an der mRNA, während sie noch abgelesen wird.', { ribo: 1.5 }),
    m(100, 'Ribosomen-Fabrik', 'Ein großer Teil der Zellmasse besteht jetzt aus Ribosomen.', { protOut: 3 }),
    m(150, 'Chaperone', 'GroEL und GroES helfen neuen Proteinen beim Falten; weniger landet fehlgefaltet im Abfall.', { protOut: 1.3 }),
    m(200, 'Angepasster tRNA-Vorrat', 'Für häufige Codons stehen genug beladene tRNAs bereit.', { ribo: 1.3 }),
    m(300, 'Trigger-Faktor', 'Ein Chaperon direkt am Ausgang des Ribosoms faltet Proteine schon während der Synthese.', { protOut: 1.3 }),
    m(400, 'Ribosomen-Recycling', 'Fertige Ribosomen werden sofort getrennt und für die nächste mRNA frei.', { ribo: 1.3 }),
    m(500, 'Maximale Elongationsrate', 'Rund 20 Aminosäuren pro Sekunde und Ribosom: das Tempo schnell wachsender Bakterien.', { ribo: 3 }),
    m(750, 'Protein-Qualitätskontrolle', 'Proteasen wie Lon und ClpXP bauen fehlerhafte Proteine ab; ihre Aminosäuren werden wiederverwertet.', { protOut: 1.5 }),
    m(1000, 'Ribosomen-Überfluss', 'Bei schnellem Wachstum besitzt E. coli bis zu etwa 70.000 Ribosomen.', { protOut: 5 }),
  ],
  geissel: [
    m(10, 'Chemorezeptoren', 'Rezeptor-Cluster an der Zellspitze spüren kleinste Änderungen der Zuckerkonzentration.', { env: 1.25 }),
    m(25, 'Schwärmen', 'Viele Zellen bewegen sich gemeinsam über Oberflächen und erschließen neue Nahrung.', { env: 1.5 }),
    m(50, 'Run and Tumble', 'Die Zelle schwimmt geradeaus, solange es besser wird, und taumelt in eine neue Richtung, wenn nicht.', { env: 1.25 }),
    m(100, 'Schwarm-Navigation', 'Die Zelle findet zielsicher jede Nahrungsquelle.', { env: 2 }),
    m(150, 'Adaptation durch Methylierung', 'CheR und CheB stellen die Rezeptoren ständig neu ein; so bleibt die Zelle bei jeder Konzentration empfindlich.', { env: 1.2 }),
    m(200, 'Phasenvariation', 'Die Zelle wechselt zwischen Flagellin-Varianten und ist für Gegner schwerer zu fassen.', { loot: 1.3 }),
    m(300, 'Verstärkter Motor', 'Mehr Stator-Einheiten (MotA/MotB) treiben jeden Geißelmotor an.', { env: 1.2 }),
    m(400, 'Energietaxis', 'Die Zelle schwimmt dorthin, wo ihr Stoffwechsel am meisten Energie gewinnt.', { env: 1.2 }),
    m(500, 'Kollektive Chemotaxis', 'Zellen verstärken gegenseitig ihre Lockstoff-Signale und wandern als Front.', { env: 2 }),
    m(750, 'Beute-Witterung', 'Rezeptoren erkennen Abbauprodukte toter Zellen und führen zu Beuteresten.', { loot: 1.5 }),
    m(1000, 'Navigation am Limit', 'Keine Nahrungsquelle in Reichweite bleibt unentdeckt.', { env: 3 }),
  ],
  plasmid: [
    m(3, 'Kopienzahl-Kontrolle', 'Plasmide regeln ihre eigene Kopienzahl und gehen bei der Teilung nicht verloren.', { plasmid: 1.2 }),
    m(5, 'Konjugation', 'Plasmide werden über einen Pilus an Nachbarzellen weitergegeben; nützliche Gene verbreiten sich.', { plasmid: 1.5 }),
    m(10, 'Toxin-Antitoxin-Systeme', 'Zellen, die das Plasmid verlieren, sterben ab: Das Plasmid bleibt stabil in der Population.', { plasmid: 1.2 }),
    m(15, 'Integrons', 'Plasmide sammeln Genkassetten und setzen nützliche Gene neu zusammen.', { plasmid: 1.3 }),
    m(20, 'Mobiles Genom', 'Ein großer Vorrat an Zusatzgenen, der zwischen Zellen ausgetauscht wird.', { plasmid: 1.5 }),
  ],
  nukleoid: [
    m(3, 'Topoisomerasen', 'Enzyme entwirren die DNA, damit sie gelesen und kopiert werden kann.', { nukDna: 1.1 }),
    m(5, 'Nukleoid-assoziierte Proteine', 'Proteine wie HU und H-NS falten das Chromosom geordnet und erleichtern die Replikation.', { nukDna: 1.2 }),
    m(10, 'Supercoiling-Kontrolle', 'Die Verdrillung der DNA wird fein eingestellt und steuert, welche Gene aktiv sind.', { nukDna: 1.1 }),
    m(15, 'Mehrfache Replikationsgabeln', 'Bei schnellem Wachstum startet eine neue Runde der Replikation, bevor die alte fertig ist.', { nukDna: 1.3 }),
    m(20, 'Chromosomen-Segregation', 'Das ParABS-System verteilt die Kopien sauber auf beide Tochterzellen.', { nukDna: 1.3 }),
  ],
};

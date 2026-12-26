// v0.70.0: Im Zellverbund heißt der Generationswechsel „Sporen keimen“. Die übrigen Stufen bleiben bei „Wechsel“.
/** „beim Wechsel“ bzw. „beim Keimen“ */
export const wechselWort = (stage: number): string => (stage >= 4 ? 'beim Keimen' : 'beim Wechsel');
/** v0.71.0: Im Zellverbund kämpfen Schutzzellen statt Jägerzellen; feste Texte aus den Daten (Gene, Strukturen, Labor) an die Stufe anpassen */
export function wechselText(stage: number, text: string): string {
  return stage >= 4 ? text.replace(/beim (Generationsw|W)echsel/g, 'beim Keimen der Sporen').replace(/Jägerzelle/g, 'Schutzzelle') : text;
}

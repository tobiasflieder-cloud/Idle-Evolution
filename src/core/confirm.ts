/**
 * Punkt 217 (v0.52.0): DNA-Ausgaben in zwei Schritten. Der erste Tipp merkt den Kauf vor (der Knopf wird zu
 * „Bestätigen · X DNA“, daneben „Rückgängig“), erst der zweite Tipp auf denselben Kauf führt ihn aus.
 * „Rückgängig“, ein Tipp woanders oder ein Reiterwechsel brechen ab. Kein Zeitlimit.
 */
export interface Pending { key: string | null }

/** Tipp auf einen DNA-Kauf. Gibt true zurück, wenn gekauft wurde. */
export function confirmTap(p: Pending, key: string, buy: () => boolean): boolean {
  if (p.key !== key) { p.key = key; return false; }
  p.key = null;
  return buy();
}

/** Vorgemerkten Kauf verwerfen */
export function confirmCancel(p: Pending): void { p.key = null; }

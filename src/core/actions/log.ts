// Spielprotokoll-Haken: jede Spieleraktion als Ereignis

// ---------- Spielprotokoll (Feedback 118): jede Spieleraktion als Ereignis ----------
/** Ereignis einer Spieleraktion: a = Art, id, neue Stufe, Anzahl, Kosten (als Text) und Währung */
export interface ActionEvent { a: string; id?: string; lvl?: number; n?: number; cost?: string; res?: string; mode?: string; bulk?: string; /** Fremdgene (Feedback 136) */ fg?: string }
let actionHook: ((e: ActionEvent) => void) | null = null;
let bulkCtx: string | null = null;
/** Die Oberfläche hängt hier das Protokoll an; der Kern bleibt ohne Abhängigkeit (Simulation: kein Haken). */
export function setActionHook(fn: ((e: ActionEvent) => void) | null) { actionHook = fn; }
/** Während des Auto-Kaufs keine Spieleraktionen ins Protokoll (wie bisher bei den Strukturen, Punkt 206) */
let autoCtx = false;
/** Käufe bis zum Zurücksetzen (null) als Teil von „Alle +1“ protokollieren */
export function setBulkCtx(id: string | null) { bulkCtx = id; }
/** Auto-Käufe nicht einzeln protokollieren */
export function setAutoCtx(on: boolean) { autoCtx = on; }
export function emit(e: ActionEvent) { if (actionHook && !autoCtx) actionHook(bulkCtx ? { ...e, bulk: bulkCtx } : e); }
/** Kampf-Einstellungen und Wellenwahl fürs Protokoll */
export function logCombat(what: string, value?: number) { emit({ a: 'combat-' + what, lvl: value }); }
